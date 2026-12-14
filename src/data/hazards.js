// Hazard types, rooms, inference and thresholds — the single source of domain knowledge.

export const STATUS = {
  safe:    { label: 'Safe',    icon: 'CircleCheck',   color: '#1FC98E', rank: 0 },
  warning: { label: 'Warning', icon: 'TriangleAlert', color: '#F5A524', rank: 1 },
  danger:  { label: 'Danger',  icon: 'Siren',         color: '#F0453A', rank: 2 },
  offline: { label: 'Offline', icon: 'WifiOff',       color: '#7F90B3', rank: -1 },
};

export const HAZARDS = {
  gas:   { label: 'Gas',          icon: 'Fuel',        accent: '#9BE15D', unit: 'ppm', warn: 300, danger: 600, valve: true,  room: 'kitchen', device: 'Gas sensor', alarm: 'Gas leak', rising: 'Gas rising', call: 129,
           metric: /ppm|gas|mq|lpg|co\b|value|reading|raw/i, words: 'gas leak' },
  water: { label: 'Water leak',   icon: 'Droplet',     accent: '#38A4FF', unit: '',    warn: 1,   danger: 1,   valve: true,  room: 'bathroom', binary: true, device: 'Leak sensor', alarm: 'Water leak', rising: 'Moisture', call: null,
           metric: /water|leak|wet|raw|value|reading/i, words: 'water leak' },
  fire:  { label: 'Smoke & fire', icon: 'Flame',       accent: '#FF7A1A', unit: 'ppm', warn: 300, danger: 600, valve: false, room: 'living', device: 'Smoke & flame', alarm: 'Smoke detected', rising: 'Smoke rising', call: 180,
           metric: /smoke|flame|fire|mq|value|reading|raw/i, words: 'smoke or fire' },
  temp:  { label: 'Temperature',  icon: 'Thermometer', accent: '#FF4D6D', unit: '°C',  warn: 45,  danger: 60,  valve: false, room: 'bedroom', device: 'Heat sensor', alarm: 'Overheating', rising: 'Heat rising', call: 180,
           metric: /temp|heat|°c|celsius/i, words: 'overheating' },
  power: { label: 'Electrical',   icon: 'Zap',         accent: '#FFC21A', unit: 'A',   warn: 8,   danger: 12,  valve: false, room: 'utility', device: 'Load monitor', alarm: 'Electrical overload', rising: 'High load', call: 180,
           metric: /current|amp|power|load|watt|value|reading/i, words: 'electrical overload' },
};

export const ROOMS = [
  { id: 'living',   name: 'Living room', short: 'Living', icon: 'Sofa',       x: 0,   z: 0,   w: 3.4, d: 2.4 },
  { id: 'kitchen',  name: 'Kitchen', short: 'Kitchen',     icon: 'CookingPot', x: 3.4, z: 0,   w: 2.6, d: 2.4 },
  { id: 'bedroom',  name: 'Bedroom', short: 'Bedroom',     icon: 'Bed',        x: 0,   z: 2.4, w: 2.6, d: 1.8 },
  { id: 'bathroom', name: 'Bathroom', short: 'Bath',    icon: 'Bath',       x: 2.6, z: 2.4, w: 1.6, d: 1.8 },
  { id: 'utility',  name: 'Utility & panel', short: 'Utility', icon: 'PlugZap', x: 4.2, z: 2.4, w: 1.8, d: 1.8 },
];
export const ROOM_BY = Object.fromEntries(ROOMS.map(r => [r.id, r]));
const ROOM_RULES = [['kitchen', /kitchen|kit\b|cook|\bk[-_ ]/i], ['bathroom', /bath|wc|toilet|shower/i], ['bedroom', /bed|sleep/i],
  ['living', /living|lounge|salon|hall/i], ['utility', /utility|panel|meter|board|garage/i]];
export function inferRoom(id, hint) {
  const s = `${hint || ''} ${id}`;
  for (const [r, re] of ROOM_RULES) if (re.test(s)) return r;
  return null;
}

const RULES = [
  ['fire',  /fire|flame|smoke|fir[-_ ]?\d/i],
  ['water', /water|leak|spill|flood|wtr|\bk[-_ ]?w\b|\bw[-_ ]?\d/i],
  ['gas',   /gas|lpg|mq[-_ ]?\d?|\bg[-_ ]?\d/i],
  ['temp',  /temp|heat|therm|dht|ds18|tmp|\bt[-_ ]?\d/i],
  ['power', /current|power|elec|amp|load|acs|panel|pwr|socket|\bc[-_ ]?\d/i],
];

export function inferHazard(id, metrics = {}) {
  const s = id + ' ' + Object.keys(metrics).join(' ');
  for (const [h, re] of RULES) if (re.test(s)) return h;
  return 'gas';
}

export function pickMetric(hazard, metrics) {
  const keys = Object.keys(metrics).filter(k => typeof metrics[k] === 'number' && !/batt|rssi|signal|id$|^id|uptime|valve|relay/i.test(k));
  const re = HAZARDS[hazard].metric;
  return keys.find(k => re.test(k)) || keys[0] || null;
}

// Leak sensors report 0/1 or a raw ADC value (0–4095); small raw values are noise.
export const isWet = v => v === 1 || v >= 500;

// Status from value when the row carries no explicit status.
export function statusFromValue(hazard, v) {
  const H = HAZARDS[hazard];
  if (v == null || Number.isNaN(v)) return 'safe';
  if (H.binary) return isWet(v) ? 'danger' : 'safe';
  if (v >= H.danger) return 'danger';
  if (v >= H.warn) return 'warning';
  return 'safe';
}

export function formatValue(hazard, v) {
  if (v == null) return '—';
  const H = HAZARDS[hazard];
  if (H.binary) return isWet(v) ? 'Leak' : 'Dry';
  const n = Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
  return `${n}${H.unit ? ' ' + H.unit : ''}`;
}

export const worst = list => list.reduce((w, s) => (STATUS[s].rank > STATUS[w].rank ? s : w), 'safe');

// What to do, per hazard — shown on the emergency screen. Short, imperative, in order.
export const GUIDE = {
  gas:   ['Don\'t switch lights or appliances on or off.', 'Open windows and doors if you can do it quickly.', 'Leave the home and call Gas Emergency 129 from outside.'],
  water: ['Stay clear of water near sockets and appliances.', 'Switch off power to the wet area at the panel if it is safe.', 'Check under sinks and the heater for the source.'],
  fire:  ['Leave now and close doors behind you.', 'Stay low under smoke. Don\'t use the lift.', 'Call Fire 180 once you are outside.'],
  temp:  ['Check the room for a heater, iron or stove left on.', 'Switch off the heat source and ventilate the room.', 'If you see smoke or flame, leave and call 180.'],
  power: ['Switch off the overloaded circuit at the panel.', 'Unplug heaters, kettles and other heavy loads.', 'If a socket is hot or smells of burning, leave it off and call 180.'],
};
