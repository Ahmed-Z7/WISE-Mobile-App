// Demo mode: a faithful simulator of the five WISE units + gateway, for presentations without hardware.
import { ingest, get } from './store';

const UNITS = [
  { node_id: 'GAS-01', key: 'gas_ppm', base: 185, noise: 12, valve: true },
  { node_id: 'WTR-01', key: 'water_raw', base: 0, noise: 0, valve: true },
  { node_id: 'FIR-01', key: 'smoke', base: 110, noise: 10 },
  { node_id: 'TMP-01', key: 'temperature', base: 28.5, noise: 0.4 },
  { node_id: 'PWR-01', key: 'current_a', base: 3.6, noise: 0.5 },
];
let timer = null, t0 = 0, incident = null, vals = {};
const valveClosed = {};

function row(u, v, ts) {
  const m = { [u.key]: v, battery: 86 + (u.node_id.charCodeAt(0) % 9), rssi: -52 - (u.node_id.charCodeAt(1) % 12) };
  if (u.valve) m.valve = valveClosed[u.node_id] ? 1 : 0;
  return { key: u.node_id + ts, unit: u.node_id, ts, status: null, metrics: m };
}

function value(u, ts) {
  const prev = vals[u.node_id] ?? u.base;
  let target = u.base + Math.sin(ts / 60000 + u.base) * u.noise;
  if (incident && incident.unit === u.node_id) {
    const k = Math.min(1, (ts - incident.start) / incident.ramp);
    if (!valveClosed[u.node_id]) target = incident.from + (incident.peak - incident.from) * k;
    else target = u.base;
  }
  let v = prev + (target - prev) * (incident && incident.unit === u.node_id ? 0.55 : 0.3) + (Math.random() - 0.5) * u.noise * 0.6;
  if (u.key === 'water_raw') v = incident && incident.unit === u.node_id && !valveClosed[u.node_id] && ts - incident.start > 3000 ? 4095 : 0;
  v = Math.max(0, Math.round(v * 10) / 10);
  vals[u.node_id] = v; return v;
}

export function startDemo() {
  stopDemo(); vals = {}; incident = null; t0 = Date.now(); for (const k in valveClosed) delete valveClosed[k];
  // seed 2 hours of history at 15-minute cadence + recent 2 s cadence
  const seed = [];
  for (let i = 48; i > 0; i--) { const ts = t0 - i * 150000; UNITS.forEach(u => seed.push(row(u, value(u, ts), ts))); }
  ingest(seed, false);
  timer = setInterval(() => { const ts = Date.now(); ingest(UNITS.map(u => row(u, value(u, ts), ts)), true); }, 2000);
}
export function stopDemo() { clearInterval(timer); timer = null; }

/** Scripted drills used in presentations. */
export function drill(kind = 'gas') {
  const u = { gas: 'GAS-01', water: 'WTR-01', fire: 'FIR-01', temp: 'TMP-01', power: 'PWR-01' }[kind];
  const peak = { gas: 720, water: 4095, fire: 760, temp: 66, power: 13.5 }[kind];
  valveClosed[u] = false;
  incident = { unit: u, start: Date.now(), ramp: 14000, from: vals[u] ?? 0, peak };
}
export function demoCommand(unit, command) {
  valveClosed[unit] = command === 'close_valve';
  if (command === 'open_valve' && incident && incident.unit === unit) incident = null;
  if (command === 'close_valve') setTimeout(() => { if (incident && incident.unit === unit) incident = null; }, 9000);
}
export const demoRunning = () => !!timer;
export const valveState = unit => (valveClosed[unit] ? 'closed' : 'open');
export { get };
