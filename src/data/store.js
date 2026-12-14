// Single app store: units, readings, events, commands, connection, settings.
import { useEffect, useState } from 'preact/hooks';
import { HAZARDS, inferHazard, inferRoom, pickMetric, statusFromValue } from './hazards';

const LS = 'wise.v4.';
const load = (k, d) => { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch {} };

export const DEFAULT_CONN = {
  url: 'https://wkftolfskwmlczssgfcs.supabase.co',
  key: 'sb_publishable_7GE5DdtuD59AVe53RkyxAg_CN4gz_Vr',
  table: 'sensor_readings', commandsTable: 'device_commands',
  unitCol: '', statusCol: '', tsCol: '', poll: 5000, offlineMin: 20,
};

const state = {
  ready: false,
  mode: load('mode', 'live'),                 // 'live' | 'demo'
  conn: { state: 'idle', msg: '' },           // idle | connecting | live | polling | error
  units: {},                                  // id -> unit
  order: [],
  events: load('events', []),                 // {id,t,unit,kind:'status'|'command'|'system',from,to,text}
  commands: [],                               // {id,unit,command,state:'sending'|'sent'|'confirmed'|'failed',t,msg}
  acked: {},                                  // unit -> ts of acknowledged danger
  settings: Object.assign({ sound: true, vibrate: true, notify: true, homeName: 'My home', onboarded: false, reduceMotion: false }, load('settings', {})),
  connCfg: Object.assign({}, DEFAULT_CONN, load('conn', {})),
  overrides: load('overrides', {}),           // unit -> {hazard, room, name}
  lastUpdate: 0,
  sheet: null,                                // {type:'unit'|'room', id}
  tab: 'home',
  now: Date.now(),
};

const subs = new Set();
let scheduled = false;
export function emit() {
  if (scheduled) return; scheduled = true;
  requestAnimationFrame(() => { scheduled = false; subs.forEach(f => f()); });
}
export const get = () => state;
export function set(patch) { Object.assign(state, patch); emit(); }

export function useStore(sel) {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force(x => x + 1); subs.add(f); return () => subs.delete(f); }, []);
  return sel ? sel(state) : state;
}

export function setSettings(p) { state.settings = { ...state.settings, ...p }; save('settings', state.settings); emit(); }
export function setConnCfg(p) { state.connCfg = { ...state.connCfg, ...p }; save('conn', state.connCfg); emit(); }
export function setMode(m) { state.mode = m; save('mode', m); emit(); }
export function setOverride(unit, p) {
  state.overrides[unit] = { ...(state.overrides[unit] || {}), ...p }; save('overrides', state.overrides);
  const u = state.units[unit]; if (u) { if (p.hazard) u.hazard = p.hazard; if (p.room) u.room = p.room; if (p.name !== undefined) u.name = p.name; }
  emit();
}

// ---------- events ----------
export function logEvent(e) {
  state.events.unshift({ id: Math.random().toString(36).slice(2), t: Date.now(), ...e });
  if (state.events.length > 400) state.events.length = 400;
  save('events', state.events); emit();
}
export function clearEvents() { state.events = []; save('events', []); emit(); }

// ---------- readings ----------
const listeners = { status: new Set() };
export const onStatusChange = f => { listeners.status.add(f); return () => listeners.status.delete(f); };

function ensureUnit(id, metrics, roomHint) {
  let u = state.units[id];
  if (u) return u;
  const o = state.overrides[id] || {};
  const hazard = o.hazard || inferHazard(id, metrics);
  const roomGuess = inferRoom(id, roomHint) || HAZARDS[hazard].room;
  u = state.units[id] = { id, name: o.name || '', hazard, room: o.room || roomGuess, status: 'safe', value: null, metric: null,
    lastTs: 0, since: Date.now(), history: [], metrics: {}, battery: null, rssi: null, count: { safe: 0, warning: 0, danger: 0 } };
  state.order.push(id);
  return u;
}

/** rows: normalized, any order. live=false while seeding history (no alerts fired). */
export function ingest(rows, live = true) {
  rows.sort((a, b) => a.ts - b.ts);
  for (const r of rows) {
    const u = ensureUnit(r.unit, r.metrics, r.room);
    if (r.ts < u.lastTs) continue;
    u.metric = u.metric && r.metrics[u.metric] != null ? u.metric : pickMetric(u.hazard, r.metrics);
    const v = u.metric ? r.metrics[u.metric] : null;
    const st = r.status || statusFromValue(u.hazard, v);
    u.metrics = r.metrics; u.value = v; u.lastTs = r.ts;
    const b = Object.keys(r.metrics).find(k => /batt/i.test(k)); if (b) u.battery = r.metrics[b];
    const q = Object.keys(r.metrics).find(k => /rssi|signal/i.test(k)); if (q) u.rssi = r.metrics[q];
    u.history.push({ t: r.ts, v, s: st }); if (u.history.length > 240) u.history.shift();
    u.count[st]++;
    if (st !== u.status) {
      const from = u.status; u.status = st; u.since = r.ts;
      if (st !== 'danger') delete state.acked[u.id];
      if (live) {
        logEvent({ unit: u.id, kind: 'status', from, to: st, value: v, hazard: u.hazard, room: u.room });
        listeners.status.forEach(f => f(u, from, st));
      }
    }
  }
  state.lastUpdate = Date.now();
  emit();
}

export function resetUnits() { state.units = {}; state.order = []; state.acked = {}; state.commands = []; emit(); }

export function effectiveStatus(u, now = state.now) {
  if (state.mode === 'live' && u.lastTs && now - u.lastTs > state.connCfg.offlineMin * 60000) return 'offline';
  return u.status;
}
export function ack(unitIds) { unitIds.forEach(id => { state.acked[id] = Date.now(); }); emit(); }

setInterval(() => { state.now = Date.now(); emit(); }, 1000);
