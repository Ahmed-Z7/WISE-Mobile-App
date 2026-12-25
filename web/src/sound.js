// Small synthesised cues for the story. Nothing plays before the first tap, and everything respects mute.
let ac, out, muted = false; const live = {};
export function unlock() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.7; out.connect(ac.destination); } ac.resume(); } catch { ac = null; } }
export function mute(on) { muted = on; if (ac) out.gain.setTargetAtTime(on ? 0 : 0.7, ac.currentTime, 0.05); }
const env = (peak, sec, at = 0) => { const g = ac.createGain(), n = ac.currentTime + at; g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(peak, n + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, n + sec); g.connect(out); return g; };
const beep = (hz, sec, peak = 0.1, at = 0, type = 'sine', to) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(hz, ac.currentTime + at); if (to) o.frequency.exponentialRampToValueAtTime(to, ac.currentTime + at + sec); o.connect(env(peak, sec, at)); o.start(ac.currentTime + at); o.stop(ac.currentTime + at + sec + 0.05); };
function noise() { const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; return s; }
export const tap = () => ac && beep(520, 0.09, 0.05, 0, 'triangle');
export const alarm = () => ac && [0, 0.24, 0.48].forEach(d => beep(980, 0.16, 0.08, d, 'square'));
export const good = () => ac && [523, 659, 784].forEach((f, i) => beep(f, 0.5, 0.07, i * 0.11));
export const spark = () => ac && [0, 0.07, 0.19].forEach(d => beep(2600, 0.03, 0.08, d, 'sawtooth', 300));
export const thud = () => { if (!ac) return; beep(90, 1.6, 0.5, 0, 'sine', 28); };
/** Looping beds: boil, gas. */
export function bed(name, on) {
  if (!ac) return;
  if (!on) { const x = live[name]; if (x) { x.g.gain.setTargetAtTime(0, ac.currentTime, 0.15); x.s.stop(ac.currentTime + 1); delete live[name]; } return; }
  if (live[name]) return;
  const s = noise(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = name === 'gas' ? 'highpass' : 'lowpass'; f.frequency.value = name === 'gas' ? 4200 : 420; g.gain.value = 0; g.gain.setTargetAtTime(name === 'gas' ? 0.025 : 0.09, ac.currentTime, 0.4);
  s.connect(f); f.connect(g); g.connect(out); s.start(); live[name] = { s, g };
}
export const hush = () => Object.keys(live).forEach(k => bed(k, false));
