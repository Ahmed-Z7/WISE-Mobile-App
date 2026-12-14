// Commands (valve control) and alerts (notification, siren, vibration) — shared by live and demo.
import { get, emit, logEvent, onStatusChange, effectiveStatus } from './store';
import { HAZARDS, ROOM_BY, STATUS, formatValue } from './hazards';
import { sendCommandLive, pollCommand } from './supabase';
import { demoCommand } from './demo';

export const unitName = u => u.name || HAZARDS[u.hazard].device;
export const unitLabel = u => `${ROOM_BY[u.room]?.name || 'Home'} · ${unitName(u)}`;

// ---------- valve commands ----------
export function valveOf(unit) {
  const c = get().commands.find(c => c.unit === unit && c.state === 'confirmed');
  const u = get().units[unit];
  const k = u && Object.keys(u.metrics).find(k => /valve/i.test(k));
  // A confirmation newer than the last reading wins until the unit reports again.
  if (c && (k == null || c.doneAt > u.lastTs)) return c.command === 'close_valve' ? 'closed' : 'open';
  if (k != null) return u.metrics[k] ? 'closed' : 'open';
  return 'unknown';
}

export async function sendCommand(unit, command) {
  const s = get();
  const cmd = { id: 'c' + Date.now(), unit, command, state: 'sending', t: Date.now(), msg: '' };
  s.commands.unshift(cmd); emit();
  const label = command === 'close_valve' ? 'Close valve' : 'Open valve';
  const done = (state, msg) => { cmd.state = state; cmd.msg = msg || ''; cmd.ms = Date.now() - cmd.t; cmd.doneAt = Date.now(); emit();
    logEvent({ unit, kind: 'command', to: state, command, ms: state === 'confirmed' ? cmd.ms : null, text: `${label} — ${state === 'confirmed' ? 'confirmed by gateway' : state === 'failed' ? 'failed: ' + cmd.msg : state}` }); };
  if (s.mode === 'demo') {
    cmd.state = 'sent'; emit();
    setTimeout(() => { demoCommand(unit, command); done('confirmed'); }, 1200);
    return cmd;
  }
  try {
    const row = await sendCommandLive({ unit, command });
    cmd.state = 'sent'; cmd.remoteId = row?.id; emit();
    const until = Date.now() + 30000;
    const tick = async () => {
      if (!cmd.remoteId) return done('sent');
      const r = await pollCommand(cmd.remoteId).catch(() => null);
      const st = String(r?.status || '').toLowerCase();
      if (/done|ok|ack|success|executed/.test(st)) return done('confirmed');
      if (/fail|error/.test(st)) return done('failed', r?.error || 'gateway reported an error');
      if (Date.now() > until) return done('failed', 'no confirmation from the gateway in 30 s');
      setTimeout(tick, 1500);
    };
    setTimeout(tick, 1200);
  } catch (e) { done('failed', e.message); }
  return cmd;
}

// ---------- alerts ----------
let ac = null, sirenNodes = null;
export function audio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} return ac; }
export function siren(on) {
  const a = audio(); if (!a) return;
  if (on && !sirenNodes && get().settings.sound) {
    const o = a.createOscillator(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain();
    o.type = 'triangle'; o.frequency.value = 820; l.frequency.value = 1.6; lg.gain.value = 260; l.connect(lg); lg.connect(o.frequency);
    g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.18, a.currentTime + 0.3);
    o.connect(g); g.connect(a.destination); o.start(); l.start(); sirenNodes = { o, l, g };
  } else if (!on && sirenNodes) {
    const { o, l, g } = sirenNodes; sirenNodes = null;
    try { g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.25); o.stop(a.currentTime + 0.3); l.stop(a.currentTime + 0.3); } catch {}
  }
}
export function chime() {
  const a = audio(); if (!a || !get().settings.sound) return;
  [660, 880].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.value = 0.0001;
    o.connect(g); g.connect(a.destination); const t = a.currentTime + i * 0.16; g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.start(t); o.stop(t + 0.32); });
}

let LN = null;
const native = () => { try { if (LN === null) LN = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.registerPlugin('LocalNotifications') : false; } catch { LN = false; } return LN || null; };
export async function requestAlerts() {
  audio();
  try {
    const n = native();
    if (n) {
      const p = await n.requestPermissions();
      try { await n.createChannel({ id: 'wise-danger', name: 'Danger alarms', importance: 5, visibility: 1, vibration: true, lights: true });
            await n.createChannel({ id: 'wise-warning', name: 'Warnings', importance: 4, vibration: true });
            await n.createChannel({ id: 'wise-info', name: 'Status updates', importance: 3 }); } catch {}
      return p.display === 'granted';
    }
    if ('Notification' in window) return (await Notification.requestPermission()) === 'granted';
  } catch {}
  return false;
}
let nid = 1;
export async function notify(title, body, level) {
  if (!get().settings.notify) return;
  try {
    const n = native();
    if (n) await n.schedule({ notifications: [{ id: (Date.now() % 2e9) + nid++, title, body, channelId: level === 'danger' ? 'wise-danger' : level === 'warning' ? 'wise-warning' : 'wise-info', extra: { level } }] });
    else if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body, icon: './wise_logo.png' });
  } catch {}
}

onStatusChange((u, from, to) => {
  const where = ROOM_BY[u.room]?.name || 'your home';
  if (to === 'danger') {
    notify(`${HAZARDS[u.hazard].alarm} — ${where}`, `${unitLabel(u)}: ${formatValue(u.hazard, u.value)}. Open WISE to act.`, 'danger');
    if (get().settings.vibrate && navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 800]);
  } else if (to === 'warning') {
    notify(`${HAZARDS[u.hazard].rising} — ${where}`, `${unitLabel(u)} is reading ${formatValue(u.hazard, u.value)}.`, 'warning'); chime();
    if (get().settings.vibrate && navigator.vibrate) navigator.vibrate(200);
  } else if (to === 'safe' && from !== 'safe') {
    notify(`Back to safe — ${where}`, `${unitLabel(u)} is back to normal.`, 'safe');
  }
});

export function activeDangers() {
  const s = get();
  return s.order.map(id => s.units[id]).filter(u => effectiveStatus(u) === 'danger' && !s.acked[u.id]);
}
export { STATUS };
