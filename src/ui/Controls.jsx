import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './icons';
import { STATUS } from '../data/hazards';

export function Chip({ status, lg }) {
  const S = STATUS[status];
  return <span class={'chip' + (lg ? ' lg' : '')} style={{ '--c': S.color }}><Icon name={S.icon} size={lg ? 15 : 13} stroke={2.2} />{S.label}</span>;
}

export function Switch({ on, onChange, label }) {
  return <button class={'switch' + (on ? ' on' : '')} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}

/** Bottom sheet with drag-to-dismiss on the handle. */
export function Sheet({ onClose, children, label }) {
  const [closing, setClosing] = useState(false);
  const ref = useRef(), drag = useRef(null);
  const close = () => { if (closing) return; setClosing(true); setTimeout(onClose, 200); };
  useEffect(() => { ref.current.__close = close; });
  const down = e => { drag.current = { y: e.clientY, dy: 0 }; e.currentTarget.setPointerCapture(e.pointerId); ref.current.style.animation = 'none'; };
  const move = e => { if (!drag.current) return; const dy = Math.max(0, e.clientY - drag.current.y); drag.current.dy = dy; ref.current.style.transform = `translateY(${dy}px)`; };
  const up = () => {
    if (!drag.current) return; const { dy } = drag.current; drag.current = null;
    if (dy > 90) { ref.current.style.transition = 'transform 200ms ease-in'; ref.current.style.transform = 'translateY(100%)'; setTimeout(onClose, 190); }
    else { ref.current.style.transition = 'transform 220ms cubic-bezier(.2,.8,.2,1)'; ref.current.style.transform = ''; setTimeout(() => ref.current && (ref.current.style.transition = ''), 240); }
  };
  return (
    <>
      <div class={'scrim' + (closing ? ' closing' : '')} onClick={close} />
      <div class={'sheet' + (closing ? ' closing' : '')} ref={ref} role="dialog" aria-modal="true" aria-label={label} data-sheet>
        <div class="grab" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        <div class="sheet-body">{typeof children === 'function' ? children(close) : children}</div>
      </div>
    </>
  );
}

/** Hold-to-confirm: an irreversible physical action needs intent, not a stray tap. */
export function HoldButton({ label, icon = 'Lock', onConfirm, color, busy, done, ms = 800 }) {
  const fill = useRef(), raf = useRef(0), start = useRef(0);
  const [holding, setHolding] = useState(false);
  const stop = () => { cancelAnimationFrame(raf.current); setHolding(false); if (fill.current) { fill.current.style.transition = 'transform 180ms'; fill.current.style.transform = 'scaleX(0)'; } };
  const begin = e => {
    if (busy || done) return; e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    setHolding(true); start.current = performance.now(); fill.current.style.transition = 'none';
    navigator.vibrate && navigator.vibrate(10);
    const tick = () => {
      const k = Math.min(1, (performance.now() - start.current) / ms);
      fill.current.style.transform = `scaleX(${k})`;
      if (k >= 1) { stop(); navigator.vibrate && navigator.vibrate([20, 40, 30]); onConfirm(); return; }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return (
    <button class={'hold' + (busy ? ' busy' : '') + (done ? ' done' : '')} style={color ? { '--hc': color } : null}
      onPointerDown={begin} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={e => e.preventDefault()}
      onKeyDown={e => { if (e.key === 'Enter' && !busy && !done) onConfirm(); }} aria-label={label}>
      <i class="fill" ref={fill} />
      <Icon name={done ? 'Check' : icon} size={19} stroke={2.2} />
      <span>{holding ? 'Keep holding…' : label}</span>
    </button>
  );
}
