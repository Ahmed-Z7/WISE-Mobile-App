// The demo home behind the house, dashboard, activity and insights pages. One home, shared by all of them.
import { useStore, get, set, onStatusChange } from '../../src/data/store';
import { startDemo, demoRunning, drill, demoCommand } from '../../src/data/demo';
import { sendCommand, valveOf } from '../../src/data/actions';
import { HAZARDS } from '../../src/data/hazards';
import { KINDS, UNIT_OF } from './terms';

const DAY = 864e5, at = (daysAgo, h, m) => { const d = new Date(Date.now() - daysAgo * DAY); d.setHours(h, m, 0, 0); return d.getTime(); };
/** A believable week, so the log and the insights open with something to read. Labelled as sample data on both pages. */
const week = () => [
  [1, 21, 14, 'gas', 'warning', 338], [1, 21, 19, 'gas', 'safe', 204],
  [2, 7, 42, 'water', 'danger', 4095], [2, 7, 43, 'water', 'close', 1240], [2, 8, 5, 'water', 'safe', 0], [2, 8, 20, 'water', 'open', 1310],
  [4, 15, 31, 'power', 'warning', 9.2], [4, 15, 48, 'power', 'safe', 4.1],
  [6, 13, 6, 'temp', 'warning', 46.5], [6, 13, 30, 'temp', 'safe', 31.2],
].map(([d, h, m, kind, to, v], i) => {
  const base = { id: 'sample' + i, t: at(d, h, m), unit: UNIT_OF[kind], hazard: kind, room: HAZARDS[kind].room };
  return to === 'close' || to === 'open' ? { ...base, kind: 'command', command: `${to}_valve`, to: 'confirmed', ms: v } : { ...base, kind: 'status', to, value: v };
});

const pending = {};
export function wake() {
  if (demoRunning()) return;
  set({ mode: 'demo', events: week(), settings: { ...get().settings, sound: false, vibrate: false, notify: false } });
  startDemo();
}
// The real units act on their own; so does the demo home.
onStatusChange((u, from, to) => {
  if (to !== 'danger') return;
  clearTimeout(pending[u.id]);
  if (HAZARDS[u.hazard].valve) pending[u.id] = setTimeout(() => sendCommand(u.id, 'close_valve'), 1800);
  else pending[u.id] = setTimeout(() => demoCommand(u.id, 'open_valve'), 20000);
});

export const trigger = kind => drill(kind);
export const settle = kind => demoCommand(UNIT_OF[kind], 'open_valve');
export const openValve = kind => sendCommand(UNIT_OF[kind], 'open_valve');
export const closeValve = kind => sendCommand(UNIT_OF[kind], 'close_valve');

/** Everything the pages need to know about the home right now. */
export function useHome() {
  const s = useStore();
  const units = KINDS.map(kind => {
    const u = s.units[UNIT_OF[kind]];
    return { kind, id: UNIT_OF[kind], status: u?.status || 'safe', value: u?.value ?? null, history: u?.history || [], battery: u?.battery, room: HAZARDS[kind].room, valve: HAZARDS[kind].valve ? valveOf(UNIT_OF[kind]) : null, busy: s.commands.some(c => c.unit === UNIT_OF[kind] && (c.state === 'sending' || c.state === 'sent')) };
  });
  const by = Object.fromEntries(units.map(u => [u.kind, u])), hot = k => by[k].status === 'danger';
  const worst = units.find(u => u.status === 'danger') || units.find(u => u.status === 'warning');
  return {
    units, by, worst, events: s.events,
    scene: {
      links: 1, milk: 0, flame: 0, dark: 0, units: Object.fromEntries(units.map(u => [u.kind, u.status])),
      gas: by.gas.status === 'safe' ? 0 : Math.min(1, (by.gas.value || 0) / 720), water: hot('water') ? 1 : 0, fire: hot('fire') ? 1 : 0, heat: by.temp.status === 'safe' ? 0 : hot('temp') ? 1 : 0.5, spark: hot('power') ? 1 : 0,
      gasClosed: by.gas.valve === 'closed', waterClosed: by.water.valve === 'closed',
      cut: hot('water') ? ['bathroom'] : [], // water near sockets: the electricity unit drops that room
    },
  };
}
