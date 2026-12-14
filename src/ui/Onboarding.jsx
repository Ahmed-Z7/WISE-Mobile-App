import { useState } from 'preact/hooks';
import { setSettings } from '../data/store';
import { HAZARDS } from '../data/hazards';
import { requestAlerts } from '../data/actions';
import { switchMode } from '../boot';
import { Icon } from './icons';
import { House3D } from './House3D';

const PREVIEW = [
  { id: 'a', room: 'kitchen', status: 'safe', text: 'Kitchen', value: '185 ppm' },
  { id: 'b', room: 'bathroom', status: 'safe', text: 'Bath', value: 'Dry' },
  { id: 'c', room: 'living', status: 'safe', text: 'Living', value: '110 ppm' },
  { id: 'd', room: 'bedroom', status: 'safe', text: 'Bedroom', value: '28.5 °C' },
  { id: 'e', room: 'utility', status: 'safe', text: 'Utility', value: '3.6 A' },
];
const WHAT = { gas: 'Closes the gas valve on a leak', water: 'Closes the water valve on a leak', fire: 'Warns on smoke or flame', temp: 'Flags overheating rooms', power: 'Warns on electrical overload' };

export function Onboarding({ reduceMotion }) {
  const [i, setI] = useState(0);
  const finish = async mode => { await requestAlerts(); switchMode(mode); setSettings({ onboarded: true }); };
  return (
    <div class="onb">
      <div style={{ flex: 'none' }}><img class="onb-logo" src="./wise_logo.png" alt="WISE" /></div>
      {i === 0 && <>
        <House3D units={PREVIEW} interactive={false} reduceMotion={reduceMotion} showHint={false} showLegend={false} />
        <div class="slide">
          <h1>Smart safety.<br />A smarter home.</h1>
          <p>WISE watches your home for gas, water, smoke, heat and electrical faults — and acts before you have to.</p>
        </div>
      </>}
      {i === 1 && <div class="slide" style={{ marginTop: 36 }}>
        <h1>Five units.<br />One calm view.</h1>
        <div class="guardians">
          {Object.entries(HAZARDS).map(([k, H]) => <div class="guardian" key={k} style={{ '--a': H.accent }}><div class="tile"><Icon name={H.icon} size={19} /></div><div><b>{H.label}</b>{WHAT[k]}</div></div>)}
        </div>
        <div class="facts">
          <div class="card fact"><b>&lt;5 s</b><span>detection to action</span></div>
          <div class="card fact"><b>0</b><span>false alarms in 20 trials</span></div>
          <div class="card fact"><b>97%</b><span>actuator success</span></div>
        </div>
      </div>}
      {i === 2 && <div class="slide" style={{ marginTop: 36 }}>
        <h1>Works even<br />without internet.</h1>
        <p>Each unit acts on its own the moment it detects danger. This app shows you what happened and lets you act from anywhere.</p>
        <div class="card list" style={{ marginTop: 26 }}>
          {[['BellRing', 'Alerts on this phone', 'We will ask to send you notifications'], ['Lock', 'Valves under your thumb', 'Hold to close — no accidental taps'], ['Phone', 'Help one tap away', 'Fire 180 · Gas 129 · Ambulance 123']].map(([ic, b, sm]) =>
            <div class="row" key={b}><div class="ri" style={{ color: 'var(--cyan)' }}><Icon name={ic} size={20} /></div><div class="rt"><b>{b}</b><small>{sm}</small></div></div>)}
        </div>
      </div>}
      <div class="grow" />
      <div class="dots">{[0, 1, 2].map(k => <i key={k} class={k === i ? 'on' : ''} />)}</div>
      {i < 2
        ? <div style={{ display: 'flex', gap: 10 }}>
            <button class="btn ghost" onClick={() => setI(2)}>Skip</button>
            <button class="btn primary" style={{ flex: 1 }} onClick={() => setI(i + 1)}>Continue</button>
          </div>
        : <div style={{ display: 'grid', gap: 10 }}>
            <button class="btn primary block" onClick={() => finish('live')}><Icon name="Cloud" size={18} />Connect to my home</button>
            <button class="btn ghost block" onClick={() => finish('demo')}><Icon name="FlaskConical" size={18} />Explore the demo home</button>
          </div>}
    </div>
  );
}
