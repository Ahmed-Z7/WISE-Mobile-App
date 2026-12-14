// Turns any reasonable telemetry row into {key, unit, ts, status|null, metrics, topic}.
const UNIT_C = ['node_id', 'unit', 'unit_id', 'device', 'device_id', 'sensor', 'sensor_id', 'name', 'node', 'topic'];
const STAT_C = ['status', 'state', 'level', 'alert_level', 'severity', 'alert', 'condition', 'alarm'];
const TS_C = ['created_at', 'timestamp', 'ts', 'time', 'inserted_at', 'recorded_at', 'updated_at', 'date'];
const SKIP = new Set([...UNIT_C, ...STAT_C, ...TS_C, 'id', 'uuid', 'room', 'location']);

function flat(obj, pre = '', out = {}) {
  for (const [k, v] of Object.entries(obj || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, pre + k + '.', out);
    else if (typeof v === 'string' && /^\s*\{/.test(v)) { try { flat(JSON.parse(v), pre + k + '.', out); } catch { out[pre + k] = v; } }
    else out[pre + k] = v;
  }
  return out;
}

export function normStatus(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'boolean') return v ? 'danger' : 'safe';
  if (typeof v === 'number') return v >= 2 ? 'danger' : v === 1 ? 'warning' : 'safe';
  const s = String(v).toLowerCase().trim();
  if (/unsafe|danger|critical|alarm|emergency|fire|leak detected|^leak|high/.test(s)) return 'danger';
  if (/warn|caution|elevated|abnormal|medium/.test(s)) return 'warning';
  if (/safe|^ok$|normal|secure|clear|dry|^low|good/.test(s)) return 'safe';
  return null;
}

function parseTs(v) {
  if (v == null) return null;
  if (typeof v === 'number') return v < 1e12 ? v * 1000 : v;
  const t = Date.parse(v); return Number.isNaN(t) ? null : t;
}

const pick = (row, list, forced) => {
  if (forced && forced in row) return forced;
  const keys = Object.keys(row);
  for (const c of list) { const k = keys.find(k => k.toLowerCase() === c || k.toLowerCase().endsWith('.' + c)); if (k) return k; }
  return null;
};

export function normalize(raw, map = {}) {
  const row = flat(raw);
  const uk = pick(row, UNIT_C, map.unitCol), sk = pick(row, STAT_C, map.statusCol), tk = pick(row, TS_C, map.tsCol);
  let unit = uk ? String(row[uk]) : 'unit';
  if (uk && /topic/i.test(uk)) unit = unit.split('/').filter(Boolean).slice(-2).join('/') || unit;
  const metrics = {};
  for (const [k, v] of Object.entries(row)) {
    if (SKIP.has(k.toLowerCase().split('.').pop()) || k === uk || k === sk || k === tk) continue;
    const n = typeof v === 'number' ? v : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim()) ? +v : null;
    if (n != null) metrics[k.split('.').pop()] = n;
    else if (typeof v === 'boolean') metrics[k.split('.').pop()] = v ? 1 : 0;
  }
  const ts = parseTs(tk ? row[tk] : null) || Date.now();
  const key = raw.id != null ? 'id:' + raw.id : `${unit}|${ts}|${JSON.stringify(metrics)}`;
  return { key, unit, ts, status: sk ? normStatus(row[sk]) : null, metrics, room: row.room || row.location || null };
}
