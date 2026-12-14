import { useState } from 'preact/hooks';
import { useStore, setSettings, setConnCfg, DEFAULT_CONN, logEvent, get } from '../data/store';
import { HAZARDS, ROOM_BY } from '../data/hazards';
import { unitName, requestAlerts, notify, chime } from '../data/actions';
import { drill } from '../data/demo';
import { Icon } from '../ui/icons';
import { Switch, Sheet } from '../ui/Controls';
import { TopBar } from './Home';
import { openSheet, finishSheet, toast, goTab } from '../nav';
import { switchMode, start } from '../boot';

function Row({ icon, title, sub, children, onClick }) {
  const T = onClick ? 'button' : 'div';
  return (
    <T class="row" onClick={onClick}>
      <div class="ri"><Icon name={icon} size={20} /></div>
      <div class="rt"><b>{title}</b>{sub && <small>{sub}</small>}</div>
      <div class="rv">{children}{onClick && !children && <Icon name="ChevronRight" size={18} />}</div>
    </T>
  );
}

export function Settings() {
  const s = useStore(), st = s.settings;
  const [editName, setEditName] = useState(false);
  const runDrill = k => {
    if (s.mode !== 'demo') switchMode('demo');
    setTimeout(() => {
      drill(k);
      logEvent({ kind: 'system', icon: 'Play', text: `Drill started · ${HAZARDS[k].alarm.toLowerCase()}`, sub: 'Demo home' });
      toast(`Drill started — watch the ${ROOM_BY[HAZARDS[k].room].name.toLowerCase()}`, 'Play'); goTab('home');
    }, s.mode !== 'demo' ? 600 : 0);
  };
  return (
    <div class="screen enter" key="settings">
      <TopBar />
      <div class="screen-title"><h1>Settings</h1></div>

      <div class="eyebrow group-label">Home</div>
      <div class="card list">
        {editName
          ? <div class="row"><div class="ri"><Icon name="House" size={20} /></div>
              <input class="input" autoFocus defaultValue={st.homeName} maxLength={24} onBlur={e => { setSettings({ homeName: e.currentTarget.value.trim() || 'My home' }); setEditName(false); }}
                onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} /></div>
          : <Row icon="House" title="Home name" onClick={() => setEditName(true)}>{st.homeName}<Icon name="Pencil" size={15} /></Row>}
        <Row icon={s.mode === 'demo' ? 'FlaskConical' : 'Cloud'} title="Data source" sub={s.mode === 'demo' ? 'Demo home · simulated units' : 'Your home · live from the WISE cloud'}>
          <Switch on={s.mode === 'live'} label="Use live data" onChange={on => switchMode(on ? 'live' : 'demo')} />
        </Row>
      </div>

      <div class="eyebrow group-label">Alerts</div>
      <div class="card list">
        <Row icon="Bell" title="Notifications" sub="Even when the app is closed"><Switch on={st.notify} label="Notifications" onChange={async v => { setSettings({ notify: v }); if (v && !(await requestAlerts())) toast('Allow notifications for WISE Home in Android settings', 'BellRing', 3600); }} /></Row>
        <Row icon="Volume2" title="Alarm sound" sub="Siren while a danger is active"><Switch on={st.sound} label="Alarm sound" onChange={v => setSettings({ sound: v })} /></Row>
        <Row icon="Vibrate" title="Vibration"><Switch on={st.vibrate} label="Vibration" onChange={v => setSettings({ vibrate: v })} /></Row>
        <Row icon="BellRing" title="Send a test alert" onClick={async () => { await requestAlerts(); chime(); notify('WISE test alert', 'Alerts are working on this phone.', 'info'); toast('Test alert sent', 'Check'); }} />
      </div>

      <div class="eyebrow group-label">Demo & drills</div>
      <div class="card">
        <p class="dim" style={{ fontSize: 13, margin: 0, padding: '14px 16px 12px' }}>Run a realistic incident on the demo home — for presentations and family training. Real units are not affected.</p>
        <div class="drills">
          {Object.entries(HAZARDS).map(([k, H]) => <button key={k} class="drill" style={{ '--a': H.accent }} onClick={() => runDrill(k)}><Icon name={H.icon} size={20} />{k === 'temp' ? 'Heat' : k === 'power' ? 'Power' : k === 'fire' ? 'Fire' : H.label.split(' ')[0]}</button>)}
        </div>
      </div>

      <div class="eyebrow group-label">Units & rooms</div>
      <div class="card list">
        {s.order.map(id => s.units[id]).map(u => <Row key={u.id} icon={HAZARDS[u.hazard].icon} title={unitName(u)} sub={`${ROOM_BY[u.room]?.name} · ${u.id}`} onClick={() => openSheet({ type: 'unit', id: u.id })} />)}
        {!s.order.length && <Row icon="Radio" title="No units yet" sub="They appear after their first report" />}
      </div>

      <div class="eyebrow group-label">Accessibility</div>
      <div class="card list">
        <Row icon="Eye" title="Reduce motion" sub="Still 3D view, no pulsing"><Switch on={st.reduceMotion} label="Reduce motion" onChange={v => setSettings({ reduceMotion: v })} /></Row>
      </div>

      <div class="eyebrow group-label">Installer</div>
      <div class="card list">
        <Row icon="Wrench" title="Gateway & cloud" sub="For the person who installed WISE" onClick={() => openSheet({ type: 'installer' })} />
        <Row icon="RotateCcw" title="Show the welcome tour" onClick={() => setSettings({ onboarded: false })} />
      </div>

      <div class="eyebrow group-label">About</div>
      <div class="card" style={{ padding: 20 }}>
        <img src="./wise_logo.png" alt="WISE" style={{ height: 30, display: 'block' }} />
        <div style={{ font: '600 15px var(--display)', marginTop: 14 }}>Wireless Intelligent Safe Ecosystem</div>
        <div class="muted" style={{ fontSize: 13.5, marginTop: 6 }}>Safer homes, without rebuilding. Five wireless units watch for gas, water, smoke, heat and electrical faults — and act on their own.</div>
        <div class="stats" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div class="stat"><div class="k">Team</div><div class="v" style={{ fontFamily: 'var(--sans)', fontSize: 13.5 }}>Ahmed Ali · Mai Mohamed</div></div>
          <div class="stat"><div class="k">ISEF category</div><div class="v">EBED</div></div>
        </div>
        <div class="dim" style={{ fontSize: 12, marginTop: 14, display: 'flex', justifyContent: 'space-between' }}><span>WISE Home 4.0</span><span>Smart. Safe. Connected.</span></div>
      </div>
    </div>
  );
}

export function InstallerSheet() {
  const s = useStore();
  const [c, setC] = useState({ ...s.connCfg });
  const [test, setTest] = useState(null);
  const f = (k, label, mono = true, ph = '') => (
    <div class="field"><label>{label}</label><input class={'input' + (mono ? ' mono' : '')} value={c[k]} placeholder={ph} spellcheck={false} autocapitalize="off"
      onInput={e => setC({ ...c, [k]: e.currentTarget.value })} /></div>
  );
  const run = async () => {
    setTest({ state: 'run' });
    try {
      const r = await fetch(c.url.replace(/\/+$/, '') + '/rest/v1/' + encodeURIComponent(c.table) + '?select=*&limit=1', { headers: { apikey: c.key, Authorization: 'Bearer ' + c.key } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const rows = await r.json();
      setTest({ state: 'ok', msg: rows.length ? 'Connected · columns: ' + Object.keys(rows[0]).slice(0, 8).join(', ') : 'Connected · table is empty' });
    } catch (e) { setTest({ state: 'bad', msg: /fetch|network/i.test(e.message) ? 'No connection to this address' : e.message }); }
  };
  return (
    <Sheet onClose={finishSheet} label="Gateway & cloud">
      {close => <>
        <div class="sheet-head" style={{ '--a': '#4FC3FF' }}>
          <div class="tile"><Icon name="Server" size={24} /></div>
          <div><h2>Gateway & cloud</h2><p>Installer settings</p></div>
          <button class="sheet-close" onClick={close} aria-label="Close"><Icon name="X" size={20} /></button>
        </div>
        <div class="card block" style={{ marginTop: 0 }}>
          <h3><Icon name="Database" size={17} />Cloud database</h3>
          {f('url', 'Project URL')}
          {f('key', 'Publishable key')}
          {f('table', 'Readings table')}
          {f('commandsTable', 'Commands table (valves)')}
        </div>
        <div class="card block">
          <h3><Icon name="Cpu" size={17} />Column mapping</h3>
          <p class="note" style={{ marginBottom: 0 }}>Leave empty to detect automatically.</p>
          {f('unitCol', 'Unit column', true, 'auto')}
          {f('statusCol', 'Status column', true, 'auto')}
          {f('tsCol', 'Time column', true, 'auto')}
          <div class="field"><label>Mark a unit offline after (minutes)</label>
            <input class="input mono" type="number" min="1" value={c.offlineMin} onInput={e => setC({ ...c, offlineMin: Math.max(1, +e.currentTarget.value || 20) })} /></div>
        </div>
        {test && <p class="note" style={{ margin: '14px 2px 0', color: test.state === 'ok' ? 'var(--safe)' : test.state === 'bad' ? 'var(--warn)' : 'var(--text-2)' }}>
          {test.state === 'run' ? 'Testing…' : test.msg}</p>}
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button class="btn ghost" style={{ flex: 1 }} onClick={run}>Test</button>
          <button class="btn primary" style={{ flex: 2 }} onClick={() => { setConnCfg(c); if (get().mode === 'live') start(); toast('Saved · reconnecting', 'Check'); close(); }}>Save & reconnect</button>
        </div>
        <button class="link" style={{ marginTop: 8, color: 'var(--text-3)' }} onClick={() => setC({ ...DEFAULT_CONN })}><Icon name="RotateCcw" size={14} />Restore defaults</button>
      </>}
    </Sheet>
  );
}
