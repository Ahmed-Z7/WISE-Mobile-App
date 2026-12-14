import { useStore, effectiveStatus } from '../data/store';
import { switchMode } from '../boot';
import { HAZARDS, ROOM_BY, STATUS, formatValue, worst } from '../data/hazards';
import { unitName, sendCommand, valveOf } from '../data/actions';
import { Icon } from '../ui/icons';
import { Chip, HoldButton } from '../ui/Controls';
import { Sparkline } from '../ui/Charts';
import { House3D } from '../ui/House3D';
import { openSheet } from '../nav';
import { ago, clock, dur } from '../i18n';

export function ConnPill() {
  const s = useStore();
  if (s.mode === 'demo') return <span class="conn demo"><i />Demo home</span>;
  const c = s.conn.state;
  const label = c === 'live' ? 'Live' : c === 'polling' ? 'Live' : c === 'connecting' ? 'Connecting' : c === 'error' ? 'Offline' : 'Idle';
  return <span class={'conn ' + c} title={s.conn.msg}><i />{label}</span>;
}

export function TopBar() {
  const s = useStore();
  return (
    <div class="topbar">
      <div class="brand"><img src="./wise_logo.png" alt="WISE" /><span class="home">{s.settings.homeName}</span></div>
      <ConnPill />
    </div>
  );
}

function Hero({ units, s }) {
  const sts = units.map(u => u.eff);
  const w = units.length ? worst(sts.filter(x => x !== 'offline')) : null;
  const hot = units.filter(u => u.eff === w && (w === 'danger' || w === 'warning')).sort((a, b) => b.since - a.since);
  const offline = sts.filter(x => x === 'offline').length;
  let title, status = w || 'offline';
  if (!units.length) {
    title = s.mode === 'live' && s.conn.state === 'connecting' ? 'Connecting to your home' : s.conn.state === 'error' ? "Can't reach your home right now" : 'Waiting for your units';
  } else if (offline === units.length) { title = 'Your units are not reporting'; status = 'offline'; }
  else if (w === 'safe') title = 'All safe at home';
  else if (hot.length > 1) title = <>{hot.length} {w === 'danger' ? 'dangers' : 'warnings'} at <em>home</em></>;
  else {
    const H = HAZARDS[hot[0].hazard];
    title = <>{w === 'danger' ? H.alarm : H.rising} in the <em>{ROOM_BY[hot[0].room]?.name.toLowerCase()}</em></>;
  }
  const S = STATUS[status];
  return (
    <section class="hero" style={{ '--accent': S.color }} aria-live="polite">
      <div class="hero-row">
        <h1>{title}</h1>
        <div class={'ring ' + status} style={{ '--c': S.color }}><Icon name={status === 'safe' ? 'ShieldCheck' : S.icon} size={24} stroke={2} /></div>
      </div>
      <div class="hero-sub">
        {units.length ? <Chip status={status} /> : null}
        {units.length ? <span><b>{units.length - offline}</b> of {units.length} units reporting</span> : <span>{s.conn.msg || 'Units appear here as soon as they report.'}</span>}
        {s.lastUpdate ? <span class="dim">Updated {ago(s.lastUpdate, s.now)}</span> : null}
      </div>
    </section>
  );
}

function Incident({ u, s }) {
  const H = HAZARDS[u.hazard], R = ROOM_BY[u.room];
  const valve = H.valve ? valveOf(u.id) : null;
  const cmd = s.commands.find(c => c.unit === u.id);
  const busy = cmd && (cmd.state === 'sending' || cmd.state === 'sent');
  const closed = valve === 'closed' || (cmd && cmd.state === 'confirmed' && cmd.command === 'close_valve');
  return (
    <div class={'incident ' + u.eff} style={{ '--c': STATUS[u.eff].color }}>
      <div class="incident-head">
        <div class="ic"><Icon name={H.icon} size={21} stroke={2} /></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3>{R?.name} · <span class="mono">{formatValue(u.hazard, u.value)}</span></h3>
          <p>{unitName(u)} · since {clock(u.since)} ({dur(s.now - u.since)})</p>
        </div>
      </div>
      <div class="actions">
        {H.valve ? <HoldButton label={closed ? 'Valve closed' : busy ? 'Closing valve…' : `Hold to close ${u.hazard === 'gas' ? 'gas' : 'water'} valve`}
          busy={busy} done={closed} color={u.eff === 'warning' ? '#C77F0A' : undefined} onConfirm={() => sendCommand(u.id, 'close_valve')} />
          : <button class="btn ghost block" onClick={() => openSheet({ type: 'unit', id: u.id })}><Icon name="Activity" size={18} />See readings</button>}
        {H.valve && <button class="btn ghost" style={{ height: 56, width: 56, padding: 0, flex: 'none' }} aria-label="Details" onClick={() => openSheet({ type: 'unit', id: u.id })}><Icon name="ChevronRight" /></button>}
      </div>
    </div>
  );
}

export function UnitCard({ u, now }) {
  const H = HAZARDS[u.hazard], S = STATUS[u.eff], R = ROOM_BY[u.room];
  return (
    <button class={'card unit ' + u.eff} style={{ '--a': H.accent }} onClick={() => openSheet({ type: 'unit', id: u.id })}>
      <div class="tile"><Icon name={H.icon} size={21} /></div>
      <div style={{ minWidth: 0 }}>
        <div class="name">{unitName(u)}</div>
        <div class="meta"><span>{R?.name}</span><span>·</span><span>{u.eff === 'offline' ? 'last seen ' + ago(u.lastTs, now) : ago(u.lastTs, now)}</span></div>
      </div>
      <div class="right">
        <span class="val" style={{ color: u.eff === 'safe' || u.eff === 'offline' ? undefined : S.color }}>{formatValue(u.hazard, u.value)}</span>
        <Chip status={u.eff} />
      </div>
      <div class="unit-spark"><Sparkline history={u.history} hazard={u.hazard} color={u.eff === 'safe' ? '#4FC3FF' : S.color} width={260} height={26} /></div>
    </button>
  );
}

function SystemCard({ s, units }) {
  const reporting = units.filter(u => u.eff !== 'offline').length;
  const cloudOk = s.mode === 'demo' || s.conn.state === 'live' || s.conn.state === 'polling';
  const rows = [
    ['Router', 'Gateway', s.mode === 'demo' ? 'Simulated' : units.length ? (reporting ? 'Online' : 'Silent') : '—', reporting > 0],
    ['Cloud', 'Cloud link', s.mode === 'demo' ? 'Simulated' : s.conn.state === 'live' ? 'Realtime' : s.conn.state === 'polling' ? 'Refreshing' : s.conn.state === 'error' ? 'Unreachable' : 'Connecting', cloudOk],
    ['Timer', 'Reporting', units.some(u => u.eff === 'danger' || u.eff === 'warning') ? 'every 3 s' : 'every 15 min', true],
  ];
  return (
    <div class="card list">
      {rows.map(([i, k, v, ok]) => (
        <div class="row" key={k}>
          <div class="ri"><Icon name={i} size={19} /></div>
          <div class="rt"><b>{k}</b></div>
          <div class="rv" style={{ color: ok ? 'var(--text-2)' : 'var(--warn)' }}>{v}</div>
        </div>
      ))}
    </div>
  );
}

export function Home() {
  const s = useStore();
  const units = s.order.map(id => s.units[id]).map(u => ({ ...u, eff: effectiveStatus(u, s.now) }));
  const sorted = [...units].sort((a, b) => STATUS[b.eff].rank - STATUS[a.eff].rank);
  const hot = sorted.filter(u => u.eff === 'danger' || u.eff === 'warning');
  const tags = units.map(u => ({ id: u.id, room: u.room, status: u.eff, text: ROOM_BY[u.room]?.short || u.room, value: formatValue(u.hazard, u.value) }));
  return (
    <div class="screen enter" key="home">
      <TopBar />
      <Hero units={units} s={s} />
      {hot.slice(0, 2).map(u => <Incident key={u.id} u={u} s={s} />)}
      <House3D units={tags} reduceMotion={s.settings.reduceMotion} onRoom={id => openSheet({ type: 'room', id })} />
      <div class="section" style={{ marginTop: 16 }}>
        <div class="section-head"><h2>Units</h2><span class="dim" style={{ fontSize: 13 }}>{units.length} installed</span></div>
        <div class="units">{sorted.map(u => <UnitCard key={u.id} u={u} now={s.now} />)}</div>
        {!units.length && <div class="card empty" style={{ padding: 32 }}>
          <div class="ei" style={{ color: 'var(--cyan)', background: 'rgba(79,195,255,.1)' }}><Icon name="Radio" size={28} /></div>
          <h3>No units yet</h3>
          <div style={{ fontSize: 13.5 }}>Units appear here after their first report. Want to see how WISE works?</div>
          <button class="btn ghost" style={{ marginTop: 16 }} onClick={() => switchMode('demo')}>Open the demo home</button>
        </div>}
      </div>
      <div class="section">
        <div class="section-head"><h2>System</h2></div>
        <SystemCard s={s} units={units} />
      </div>
    </div>
  );
}
