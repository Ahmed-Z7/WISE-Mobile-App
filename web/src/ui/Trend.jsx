import { useEffect, useRef, useState } from 'preact/hooks';
import { HAZARDS, isWet } from '../../../src/data/hazards';
import { t } from '../i18n';
import { reading, statusName } from '../terms';

const clock = ts => new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** Two hours of one unit, with its limits drawn in. Hover or drag to read any moment. */
export function Trend({ kind, history, height = 190 }) {
  const [at, setAt] = useState(null), [W, setW] = useState(560), box = useRef(), H = HAZARDS[kind], L = 30, R = 8, T = 14, B = 26;
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(Math.max(220, Math.round(e.contentRect.width)))); ro.observe(box.current); return () => ro.disconnect(); }, []);
  const pts = history.filter(p => p.v != null).slice(-120);
  if (pts.length < 2) return <div class="trend" ref={box}><p class="empty">{t('لسه بنجمع قراءات', 'Collecting readings')}</p></div>;
  const vs = pts.map(p => (H.binary ? +isWet(p.v) : p.v)), top = H.binary ? 1.15 : Math.max(H.danger * 1.12, ...vs);
  // Points are spaced evenly: the demo mixes fifteen-minute history with live two-second readings.
  const x = i => L + (i / (pts.length - 1)) * (W - L - R), y = v => T + (1 - v / top) * (height - T - B);
  const line = vs.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const move = e => { const b = e.currentTarget.getBoundingClientRect(); setAt(Math.min(pts.length - 1, Math.max(0, Math.round((((e.clientX - b.left) / b.width) * W - L) / (W - L - R) * (pts.length - 1))))); };
  const limits = H.binary ? [[1, t('فيه مية', 'Wet'), 'danger']] : [[H.warn, `${t('تحذير', 'Warning')} ${H.warn}`, 'warning'], [H.danger, `${t('خطر', 'Danger')} ${H.danger}`, 'danger']];
  const p = at != null && pts[at];
  return (
    <div class="trend" dir="ltr" ref={box}>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={t('قراءات آخر ساعتين', 'Readings, last two hours')} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}>
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} class="axis" /><text x={L - 8} y={y(0) + 4} text-anchor="end">0</text>
        {limits.map(([v, label, s]) => <g key={s} class={`limit ${s}`}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text x={L + 4} y={y(v) - 6}>{label}</text></g>)}
        <path d={line} class="line" />
        <text x={L} y={height - 6}>{clock(pts[0].t)}</text><text x={W - R} y={height - 6} text-anchor="end">{clock(pts.at(-1).t)}</text>
        {p && <g><line x1={x(at)} x2={x(at)} y1={T} y2={y(0)} class="cross" /><circle cx={x(at)} cy={y(vs[at])} r="5" class="dot" /></g>}
      </svg>
      {p && <div class="tip" dir="auto" style={{ left: `${Math.min(84, Math.max(16, (x(at) / W) * 100))}%` }}><b dir="ltr">{reading(kind, p.v)}</b> {clock(p.t)} · {statusName(p.s)}</div>}
    </div>
  );
}
