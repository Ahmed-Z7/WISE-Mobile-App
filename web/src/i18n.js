// Arabic first, English one tap away. Copy lives beside the screen that uses it: t('عربي', 'English').
import { useEffect, useState } from 'preact/hooks';

const KEY = 'wise.site.lang';
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
export const remember = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
export const recall = read;

let lang = read(KEY) || 'ar';
const subs = new Set();
const apply = () => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; };
apply();

export const t = (ar, en) => (lang === 'ar' ? ar : en);
export const getLang = () => lang;
export const setLang = next => { lang = next; remember(KEY, next); apply(); subs.forEach(f => f()); };
export function useLang() {
  const [, redraw] = useState(0);
  useEffect(() => { const f = () => redraw(n => n + 1); subs.add(f); return () => subs.delete(f); }, []);
  return lang;
}
export const num = (n, digits = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits });
export const time = ts => new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
