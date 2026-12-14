// UI strings and formatters. English today; add a locale by copying `en`.
const en = {
  allSafe: 'All safe at home',
  warningIn: (h, r) => [`${h} warning in the `, r],
  dangerIn: (h, r) => [`${h} in the `, r],
  offlineUnits: n => `${n} unit${n > 1 ? 's' : ''} not reporting`,
  waiting: 'Waiting for your units',
  connecting: 'Connecting to your home',
  noUnits: 'No units have reported yet',
};
export const t = en;

export function ago(ts, now = Date.now()) {
  if (!ts) return 'never';
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s} s ago`;
  const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}
export const clock = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
export function dayLabel(ts, now = Date.now()) {
  const d = new Date(ts), n = new Date(now);
  const k = x => x.getFullYear() * 400 + x.getMonth() * 32 + x.getDate();
  if (k(d) === k(n)) return 'Today';
  n.setDate(n.getDate() - 1); if (k(d) === k(n)) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' });
}
export function dur(ms) {
  const m = Math.round(ms / 60000);
  if (m < 1) return '<1 min'; if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60); return `${h} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim();
}
