// Starts the data source for the current mode and switches between live and demo.
import { get, set, setMode, resetUnits, logEvent } from './data/store';
import { startLive, stopLive } from './data/supabase';
import { startDemo, stopDemo } from './data/demo';

export function start() {
  const { mode } = get();
  stopLive(); stopDemo(); resetUnits();
  if (mode === 'demo') { set({ conn: { state: 'live', msg: 'Demo home' } }); startDemo(); }
  else startLive();
}

export function switchMode(mode) {
  if (get().mode === mode) { start(); return; }
  setMode(mode);
  logEvent({ kind: 'system', icon: mode === 'demo' ? 'FlaskConical' : 'Cloud', text: mode === 'demo' ? 'Switched to the demo home' : 'Connected to your home', sub: mode === 'demo' ? 'Simulated units · no real devices' : 'Live readings from your units' });
  start();
}

// Keep watching in the background on Android (cordova-plugin-background-mode, shipped in the shell).
document.addEventListener('deviceready', () => {
  const bm = window.cordova && window.cordova.plugins && window.cordova.plugins.backgroundMode;
  if (!bm) return;
  try {
    bm.setDefaults({ title: 'WISE Home is watching your home', text: 'You will be alerted the moment something is wrong.', icon: 'icon', color: '020C1F', resume: true, hidden: false, silent: false });
    bm.enable();
    bm.on('activate', () => { try { bm.disableWebViewOptimizations(); } catch {} });
  } catch {}
}, false);
