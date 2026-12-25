import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { t, useLang, num } from '../i18n';
import { go } from '../router';
import { calm } from '../ui/HouseView';
import { Icon } from '../../../src/ui/icons';
import { STEPS } from './steps';
import './tour.css';

const visible = sel => [...document.querySelectorAll(sel)].find(e => e.getClientRects().length);

/** Offered every time the opening story ends; the visitor decides. */
export function TourOffer({ onYes, onNo }) {
  return (
    <aside class="tour offer" aria-label={t('جولة في الموقع', 'Site tour')}>
      <h2>{t('تحب آخدك في لفة؟', 'Want a quick look around?')}</h2>
      <p>{t(`${num(STEPS.length)} محطة على أهم حاجة في الموقع. وتقدر تبدأها في أي وقت من زرار «جولة» فوق.`, `${STEPS.length} stops at the best parts of the site. You can also start it any time from “Tour” at the top.`)}</p>
      <div class="tour-foot"><button type="button" onClick={onNo}>{t('هلف لوحدي', 'I’ll explore alone')}</button><button type="button" class="btn" onClick={onYes}>{t('يلا بينا', 'Show me')}</button></div>
    </aside>
  );
}

export function Tour({ page, onEnd }) {
  const lang = useLang(), [i, setI] = useState(0), [found, setFound] = useState(false), ring = useRef(), card = useRef(), title = useRef();
  const step = STEPS[i], away = page !== step.at, last = i === STEPS.length - 1;

  useEffect(() => { if (page !== step.at) go(step.at); title.current?.focus({ preventScroll: true }); }, [i]);

  // Bring the part into view once it is on the page, then keep the ring on it while things move.
  useLayoutEffect(() => {
    setFound(false); if (away) return;
    let raf, el, shown = false;
    const show = () => {
      if (getComputedStyle(el).position !== 'fixed' && !el.closest('.bar')) {
        // Scroll only as far as it takes to clear the card; a part taller than that space starts under the top bar.
        const r = el.getBoundingClientRect(), y = r.top + scrollY, bar = 84, floor = innerHeight - card.current.offsetHeight - 44;
        scrollTo({ top: Math.max(0, r.height <= floor - bar ? y + r.height - floor : y - bar), behavior: calm() ? 'auto' : 'smooth' });
      } else scrollTo({ top: 0 });
      shown = true; setFound(true);
    };
    const follow = () => {
      if (!el?.isConnected || !el.getClientRects().length) el = visible(step.on);
      if (el && ring.current) {
        if (!shown) show();
        const r = el.getBoundingClientRect(), pad = 8, x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
        ring.current.style.cssText = `left:${x}px;top:${y}px;width:${Math.min(innerWidth - 4, r.right + pad) - x}px;height:${Math.max(0, r.bottom + pad - y)}px`;
      }
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow); return () => cancelAnimationFrame(raf);
  }, [i, away, lang]);

  const next = () => (away ? go(step.at) : last ? onEnd() : setI(i + 1)), back = () => i && setI(i - 1);
  useEffect(() => {
    const key = e => {
      if (e.key === 'Escape') return onEnd();
      if (e.target.closest?.('input, video, .explore, [role=tab]')) return;
      const fwd = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight', bwd = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === fwd) next(); else if (e.key === bwd) back();
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  });

  return <>
    <div ref={ring} class={`tour-ring ${found && !away ? 'on' : ''}`} aria-hidden="true" />
    <aside ref={card} class="tour" role="dialog" aria-label={t('جولة في الموقع', 'Site tour')}>
      <button type="button" class="tour-x" aria-label={t('اقفل الجولة', 'Close the tour')} onClick={onEnd}><Icon name="X" size={20} /></button>
      <h2 ref={title} tabindex="-1">{away ? t('الجولة مستنياك', 'The tour is waiting') : step.title()}</h2>
      <p>{away ? t('لف براحتك، ولما تحب نكمّل من مكان ما وقفنا.', 'Look around as long as you like, then pick up where we stopped.') : step.text()}</p>
      <div class="tour-bar" role="progressbar" aria-valuemin="1" aria-valuemax={STEPS.length} aria-valuenow={i + 1}><i style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} /></div>
      <div class="tour-foot">
        <button type="button" onClick={back} disabled={!i}>{t('رجوع', 'Back')}</button>
        <span>{t(`${num(i + 1)} من ${num(STEPS.length)}`, `${i + 1} of ${STEPS.length}`)}</span>
        <button type="button" class="btn" onClick={next}>{away ? t('كمّل الجولة', 'Resume') : last ? t('خلصنا', 'Finish') : t('اللي بعده', 'Next')}</button>
      </div>
    </aside>
  </>;
}
