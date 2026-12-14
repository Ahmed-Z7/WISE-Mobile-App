// Navigation with Android back support: tabs and sheets push history entries; hardware back pops them.
import { get, set } from './data/store';

let toastTimer = 0;
export function toast(text, icon = 'Info', ms = 2600) {
  set({ toast: { text, icon, id: Date.now() } });
  clearTimeout(toastTimer); toastTimer = setTimeout(() => set({ toast: null }), ms);
}

export function openSheet(sheet) {
  const had = !!get().sheet;
  set({ sheet });
  if (!had) history.pushState({ w: 'sheet' }, '');
}
let ignorePop = false;
/** Called by the Sheet once its close animation ends. */
export function finishSheet() {
  if (history.state && history.state.w === 'sheet') { ignorePop = true; history.back(); }
  set({ sheet: null });
}
/** Animate the open sheet closed (or drop it if not mounted). */
export function closeSheet() {
  if (!get().sheet) return;
  const el = document.querySelector('[data-sheet]');
  if (el && el.__close) el.__close(); else finishSheet();
}
export function goTab(tab) {
  const s = get(); if (s.tab === tab) { document.querySelector('.screen')?.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (s.sheet) set({ sheet: null });
  if (s.tab === 'home' && tab !== 'home') history.pushState({ w: 'tab' }, '');
  if (tab === 'home' && history.state && history.state.w === 'tab') { history.back(); return; }
  set({ tab });
}
window.addEventListener('popstate', () => {
  if (ignorePop) { ignorePop = false; return; }
  const s = get();
  if (s.sheet) { closeSheet(); return; }
  if (s.tab !== 'home') set({ tab: 'home' });
});
