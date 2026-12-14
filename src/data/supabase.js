// Live connection: initial history over REST, then Supabase Realtime, with REST polling as fallback.
import { createClient } from '@supabase/supabase-js';
import { get, set, ingest, logEvent, emit } from './store';
import { normalize } from './normalize';

let client = null, channel = null, pollTimer = null, rtTimer = null, orderCol = null, seen = new Set(), running = false;

const cfg = () => get().connCfg;
const H = () => ({ apikey: cfg().key, Authorization: 'Bearer ' + cfg().key });
const base = () => cfg().url.replace(/\/+$/, '') + '/rest/v1/';
const setConn = (state, msg) => set({ conn: { state, msg } });
const map = () => ({ unitCol: cfg().unitCol, statusCol: cfg().statusCol, tsCol: cfg().tsCol });

function take(rows, live) {
  const fresh = [];
  for (const raw of rows) { const r = normalize(raw, map()); if (seen.has(r.key)) continue; seen.add(r.key); fresh.push(r); }
  if (seen.size > 5000) seen = new Set([...seen].slice(-2500));
  if (fresh.length) ingest(fresh, live);
}

async function fetchRows(limit) {
  const cands = orderCol ? [orderCol] : [cfg().tsCol, 'created_at', 'timestamp', 'ts', 'id'].filter(Boolean);
  let lastErr = '';
  for (const c of [...cands, null]) {
    const url = base() + encodeURIComponent(cfg().table) + `?select=*&limit=${limit}` + (c ? `&order=${c}.desc` : '');
    const r = await fetch(url, { headers: H(), cache: 'no-store' });
    if (r.ok) { orderCol = c; return r.json(); }
    let body = {}; try { body = await r.json(); } catch {}
    lastErr = `HTTP ${r.status}${body.message ? ' · ' + body.message : ''}`;
    if (r.status === 401 || r.status === 403 || r.status === 404 || /relation|does not exist|schema cache/i.test(body.message || '')) break;
  }
  throw new Error(lastErr || 'Request failed');
}

function startPolling() {
  clearInterval(pollTimer);
  pollTimer = setInterval(async () => {
    try { take(await fetchRows(60), true); if (get().conn.state !== 'live') setConn('polling', 'Live · refresh every ' + Math.round(cfg().poll / 1000) + ' s'); }
    catch (e) { setConn('error', e.message); }
  }, Math.max(2000, cfg().poll));
}

export async function startLive() {
  stopLive(); running = true; seen = new Set(); orderCol = null;
  setConn('connecting', 'Connecting to your home…');
  try {
    take(await fetchRows(400), false);
    setConn('polling', 'Live');
  } catch (e) {
    setConn('error', /Failed to fetch|NetworkError|Load failed/i.test(e.message) ? 'No connection to the WISE cloud' : e.message);
  }
  if (!running) return;
  startPolling();
  try {
    client = client || createClient(cfg().url, cfg().key, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 20 } } });
    channel = client.channel('wise-readings')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: cfg().table }, p => take([p.new], true))
      .subscribe(st => {
        if (st === 'SUBSCRIBED') { setConn('live', 'Live · realtime'); clearInterval(pollTimer); pollTimer = setInterval(() => fetchRows(60).then(r => take(r, true)).catch(() => {}), 30000); }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') { if (running) startPolling(); }
      });
    rtTimer = setTimeout(() => { if (get().conn.state !== 'live' && running) startPolling(); }, 8000);
  } catch { /* realtime unavailable: polling continues */ }
}

export function stopLive() {
  running = false; clearInterval(pollTimer); clearTimeout(rtTimer);
  if (channel && client) { try { client.removeChannel(channel); } catch {} }
  if (client) { try { client.realtime.disconnect(); } catch {} }
  channel = null; client = null;
}

// ---------- commands ----------
export async function sendCommandLive(cmd) {
  const url = base() + encodeURIComponent(cfg().commandsTable);
  const r = await fetch(url, { method: 'POST', headers: { ...H(), 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({ unit: cmd.unit, command: cmd.command, status: 'pending' }) });
  if (!r.ok) {
    let b = {}; try { b = await r.json(); } catch {}
    if (r.status === 404 || /schema cache|does not exist/i.test(b.message || '')) throw new Error('Valve control is not set up on the gateway yet (installer: run docs/supabase_setup.sql).');
    throw new Error(`Could not send (HTTP ${r.status})`);
  }
  const [row] = await r.json();
  return row;
}

export async function pollCommand(id) {
  const r = await fetch(base() + encodeURIComponent(cfg().commandsTable) + `?id=eq.${encodeURIComponent(id)}&select=*`, { headers: H(), cache: 'no-store' });
  if (!r.ok) return null; const [row] = await r.json(); return row || null;
}
