import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n';
import { calm } from './HouseView';
import { Icon } from '../../../src/ui/icons';

const BAR = 68;
/** The first part of the page that starts below the top of the screen. */
const below = () => [...document.querySelectorAll('#main > *, #main .walk li')].find(e => !e.matches('.walk') && e.getClientRects().length && e.getBoundingClientRect().top > BAR + 40);

/** One button that walks down the page, part by part, so nothing below stays unseen. */
export function Jump({ page }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const look = () => { const next = document.querySelector('#main > .next'); setOn(!!next && next.getBoundingClientRect().top > innerHeight - 60); };
    const id = setTimeout(look, 300); look(); addEventListener('scroll', look, { passive: true }); addEventListener('resize', look);
    return () => { clearTimeout(id); removeEventListener('scroll', look); removeEventListener('resize', look); };
  }, [page]);
  return <button type="button" class={`jump ${on ? '' : 'off'}`} onClick={() => { const e = below(); if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY - BAR, behavior: calm() ? 'auto' : 'smooth' }); }}><span>{t('الجزء اللي بعده', 'Next part')}</span><Icon name="ChevronDown" size={20} /></button>;
}
