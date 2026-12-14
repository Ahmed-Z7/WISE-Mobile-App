// Sparkline (unit cards) and LineChart (unit detail, insights) — thin marks, recessive axes, touch scrub tooltip.
import { useEffect, useRef, useState } from 'preact/hooks';
import { HAZARDS, STATUS, isWet, formatValue } from '../data/hazards';
import { clock } from '../i18n';

const val = (hazard, v) => (HAZARDS[hazard].binary ? (isWet(v) ? 1 : 0) : v);

export function Sparkline({ history, hazard, color, width = 120, height = 28 }) {
  const pts = history.slice(-40).filter(p => p.v != null);
  if (pts.length < 2) return <svg class="spark" width={width} height={height} />;
  const H = HAZARDS[hazard];
  const vs = pts.map(p => val(hazard, p.v));
  let lo = Math.min(...vs), hi = Math.max(...vs, H.binary ? 1 : H.warn * 0.6);
  if (H.binary) lo = 0;
  const span = hi - lo || 1;
  const x = i => (i / (pts.length - 1)) * (width - 4) + 2, y = v => height - 3 - ((v - lo) / span) * (height - 6);
  const d = vs.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
  return (
    <svg class="spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={d} fill="none" stroke={color} stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" opacity=".9" />
      <circle cx={x(vs.length - 1)} cy={y(vs[vs.length - 1])} r="2.6" fill={color} />
    </svg>
  );
}

function useWidth() {
  const ref = useRef(); const [w, setW] = useState(320);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width))); ro.observe(ref.current); return () => ro.disconnect(); }, []);
  return [ref, w];
}

const RANGES = [[15 * 60e3, '15 min'], [2 * 3600e3, '2 h']];

export function LineChart({ history, hazard, height = 180 }) {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState(null);
  const last = history.length ? history[history.length - 1].t : 0;
  const [range, setRange] = useState(() => history.some(p => p.t > last - RANGES[0][0] && p.s !== 'safe') ? RANGES[0][0] : RANGES[1][0]);
  const H = HAZARDS[hazard];
  const pts = history.filter(p => p.v != null && p.t >= last - range);
  const chips = (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 6 }}>
      <div class="range" role="tablist" aria-label="Time range">{RANGES.map(([r, l]) => <button key={l} class={range === r ? 'on' : ''} role="tab" aria-selected={range === r} onClick={() => { setRange(r); setHover(null); }}>{l}</button>)}</div>
    </div>
  );
  const padL = 34, padR = 8, padT = 12, padB = 22, w = Math.max(100, W), ih = height - padT - padB, iw = w - padL - padR;
  if (pts.length < 2) return <>{chips}<div ref={ref} class="chart-wrap" style={{ height }}><div class="empty" style={{ padding: '60px 0' }}>Not enough readings in this range yet</div></div></>;
  const vs = pts.map(p => val(hazard, p.v));
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t || t0 + 1;
  let lo, hi;
  if (H.binary) { lo = 0; hi = 1; }
  else { lo = Math.min(0, ...vs); hi = Math.max(...vs, H.danger * 1.08); }
  const x = t => padL + ((t - t0) / (t1 - t0 || 1)) * iw;
  const y = v => padT + ih - ((v - lo) / (hi - lo || 1)) * ih;
  const step = H.binary;
  let d = '';
  pts.forEach((p, i) => {
    const X = x(p.t).toFixed(1), Y = y(vs[i]).toFixed(1);
    if (!i) d = `M${X} ${Y}`; else d += step ? `H${X}V${Y}` : `L${X} ${Y}`;
  });
  const area = d + `V${padT + ih}H${padL}Z`;
  const ticks = H.binary ? [[0, 'Dry'], [1, 'Leak']] : [0, 0.5, 1].map(k => { const v = lo + (hi - lo) * k; return [v, Math.round(v)]; });
  const gid = 'g' + hazard;

  const onPt = e => {
    const r = ref.current.getBoundingClientRect(); const px = e.clientX - r.left;
    const t = t0 + ((px - padL) / iw) * (t1 - t0);
    let best = 0; pts.forEach((p, i) => { if (Math.abs(p.t - t) < Math.abs(pts[best].t - t)) best = i; });
    setHover(best);
  };
  const hp = hover != null ? pts[hover] : null;

  return (<>
    {chips}
    <div ref={ref} class="chart-wrap" style={{ height, touchAction: 'pan-y' }}
      onPointerDown={onPt} onPointerMove={e => (e.pointerType === 'mouse' || e.buttons) && onPt(e)} onPointerLeave={() => setHover(null)} onPointerUp={() => setTimeout(() => setHover(null), 1400)}>
      <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} role="img" aria-label={`${H.label} readings`}>
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4FC3FF" stop-opacity=".22" /><stop offset="1" stop-color="#4FC3FF" stop-opacity="0" /></linearGradient>
        </defs>
        {!H.binary && <>
          <rect x={padL} y={y(hi)} width={iw} height={Math.max(0, y(H.danger) - y(hi))} fill={STATUS.danger.color} opacity=".07" />
          <rect x={padL} y={y(H.danger)} width={iw} height={Math.max(0, y(H.warn) - y(H.danger))} fill={STATUS.warning.color} opacity=".06" />
          <line x1={padL} x2={w - padR} y1={y(H.warn)} y2={y(H.warn)} stroke={STATUS.warning.color} stroke-dasharray="3 4" opacity=".55" />
          <line x1={padL} x2={w - padR} y1={y(H.danger)} y2={y(H.danger)} stroke={STATUS.danger.color} stroke-dasharray="3 4" opacity=".6" />
          <text x={w - padR - 2} y={y(H.warn) - 5} text-anchor="end" font-size="10" fill={STATUS.warning.color} font-family="Inter">Warning {H.warn}</text>
          <text x={w - padR - 2} y={y(H.danger) - 5} text-anchor="end" font-size="10" fill={STATUS.danger.color} font-family="Inter">Danger {H.danger}</text>
        </>}
        {ticks.map(([v, l]) => <g key={v}>
          <line x1={padL} x2={w - padR} y1={y(v)} y2={y(v)} stroke="#92ACD6" opacity=".08" />
          <text x={padL - 8} y={y(v) + 3.5} text-anchor="end" font-size="10" fill="#6E7F9E" font-family="JetBrains Mono">{l}</text>
        </g>)}
        <path d={area} fill={`url(#${gid})`} />
        <path d={d} fill="none" stroke="#4FC3FF" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        <text x={padL} y={height - 6} font-size="10" fill="#6E7F9E" font-family="JetBrains Mono">{clock(t0)}</text>
        <text x={w - padR} y={height - 6} text-anchor="end" font-size="10" fill="#6E7F9E" font-family="JetBrains Mono">{clock(t1)}</text>
        {hp && <g>
          <line x1={x(hp.t)} x2={x(hp.t)} y1={padT} y2={padT + ih} stroke="#C7CDD6" opacity=".35" />
          <circle cx={x(hp.t)} cy={y(vs[hover])} r="5" fill="#4FC3FF" stroke="#061632" stroke-width="2" />
        </g>}
      </svg>
      {hp && <div class="chart-tip" style={{ left: Math.min(w - 60, Math.max(60, x(hp.t))) + 'px' }}>
        {formatValue(hazard, hp.v)}<small>{clock(hp.t)} · {STATUS[hp.s]?.label}</small>
      </div>}
    </div>
  </>);
}
