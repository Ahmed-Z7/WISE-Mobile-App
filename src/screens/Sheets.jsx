import { useState } from 'preact/hooks';
import { useStore, effectiveStatus, setOverride, get } from '../data/store';
import { HAZARDS, ROOMS, ROOM_BY, STATUS, formatValue } from '../data/hazards';
import { unitName, sendCommand, valveOf } from '../data/actions';
import { Icon } from '../ui/icons';
import { Chip, HoldButton, Sheet } from '../ui/Controls';
import { LineChart } from '../ui/Charts';
import { finishSheet, openSheet } from '../nav';
import { ago, clock } from '../i18n';

function ValveBlock({ u, s }) {
  const H = HAZARDS[u.hazard];
  const valve = valveOf(u.id);
  const cmd = s.commands.find(c => c.unit === u.id);
  const busy = cmd && (cmd.state === 'sending' || cmd.state === 'sent');
  const closed = valve === 'closed';
  const what = u.hazard === 'gas' ? 'gas' : 'water';
  const step = (k, label, st) => <span class={'s ' + st}><Icon name={st === 'ok' ? 'CircleCheck' : st === 'bad' ? 'TriangleAlert' : 'Clock'} size={13} stroke={2.2} />{label}</span>;
  return (
    <div class="card block">
      <div class="valve-state">
        <h3><Icon name={closed ? 'Lock' : 'LockOpen'} size={18} />{what === 'gas' ? 'Gas' : 'Water'} valve</h3>
        <span class="chip" style={{ '--c': closed ? STATUS.safe.color : valve === 'open' ? '#4FC3FF' : '#7F90B3' }}>{closed ? 'Closed' : valve === 'open' ? 'Open' : 'Unknown'}</span>
      </div>
      <p class="note">{closed ? `The ${what} supply is shut. Open it again only after the cause is fixed.` : `Closing shuts the ${what} supply at the unit. The unit also closes it on its own when it detects a leak — this works even without internet.`}</p>
      {closed
        ? <HoldButton label={busy ? 'Opening…' : `Hold to open ${what} valve`} icon="LockOpen" color="#1A4A8F" busy={busy} onConfirm={() => sendCommand(u.id, 'open_valve')} />
        : <HoldButton label={busy ? 'Closing…' : `Hold to close ${what} valve`} busy={busy} color={u.eff === 'safe' ? '#1A4A8F' : undefined} onConfirm={() => sendCommand(u.id, 'close_valve')} />}
      {cmd && <div class="steps" aria-live="polite">
        {step(0, 'Sent', cmd.state === 'sending' ? 'on' : 'ok')}<i class="bar" />
        {step(1, cmd.state === 'failed' ? 'Failed' : 'Confirmed by gateway', cmd.state === 'confirmed' ? 'ok' : cmd.state === 'failed' ? 'bad' : cmd.state === 'sent' ? 'on' : '')}
        <span class="dim" style={{ marginLeft: 'auto' }}>{clock(cmd.t)}{cmd.ms && cmd.state === 'confirmed' ? ` · ${(cmd.ms / 1000).toFixed(1)} s` : ''}</span>
      </div>}
      {cmd && cmd.state === 'failed' && <p class="note" style={{ color: 'var(--warn)', marginBottom: 0 }}>{cmd.msg}</p>}
    </div>
  );
}

function Setup({ u }) {
  const [name, setName] = useState(u.name || '');
  return (
    <div class="card block">
      <h3><Icon name="Wrench" size={17} />Setup</h3>
      <div class="field"><label>Room</label>
        <div class="choices">{ROOMS.map(r => <button key={r.id} class={'choice' + (u.room === r.id ? ' on' : '')} onClick={() => setOverride(u.id, { room: r.id })}><Icon name={r.icon} size={15} />{r.short}</button>)}</div>
      </div>
      <div class="field"><label>What it watches</label>
        <div class="choices">{Object.entries(HAZARDS).map(([k, H]) => <button key={k} class={'choice' + (u.hazard === k ? ' on' : '')} onClick={() => setOverride(u.id, { hazard: k })}><Icon name={H.icon} size={15} />{H.label}</button>)}</div>
      </div>
      <div class="field"><label>Name</label>
        <input class="input" value={name} placeholder={HAZARDS[u.hazard].device} maxLength={28}
          onInput={e => setName(e.currentTarget.value)} onBlur={() => setOverride(u.id, { name: name.trim() })} />
      </div>
    </div>
  );
}

export function UnitSheet({ id }) {
  const s = useStore();
  const raw = s.units[id];
  if (!raw) return null;
  const u = { ...raw, eff: effectiveStatus(raw, s.now) };
  const H = HAZARDS[u.hazard], R = ROOM_BY[u.room];
  const cadence = u.eff === 'danger' || u.eff === 'warning' ? 'every 3 s' : 'every 15 min';
  return (
    <Sheet onClose={finishSheet} label={unitName(u)}>
      {close => <>
        <div class="sheet-head" style={{ '--a': H.accent }}>
          <div class="tile"><Icon name={H.icon} size={24} /></div>
          <div style={{ minWidth: 0 }}><h2>{unitName(u)}</h2><p>{R?.name} · <span class="mono">{u.id}</span></p></div>
          <button class="sheet-close" onClick={close} aria-label="Close"><Icon name="X" size={20} /></button>
        </div>
        <div class="big-reading">
          <div class="v" style={{ color: u.eff === 'danger' || u.eff === 'warning' ? STATUS[u.eff].color : undefined }}>
            {H.binary ? formatValue(u.hazard, u.value) : <>{formatValue(u.hazard, u.value).replace(' ' + H.unit, '')}<small>{H.unit}</small></>}
          </div>
          <Chip status={u.eff} lg />
        </div>
        <div style={{ marginTop: 18 }}><LineChart history={u.history} hazard={u.hazard} height={190} /></div>
        <div class="stats">
          <div class="stat"><div class="k"><Icon name="Clock" size={12} />Last report</div><div class="v">{ago(u.lastTs, s.now)}</div></div>
          <div class="stat"><div class="k"><Icon name="Battery" size={12} />Battery</div><div class="v">{u.battery != null ? Math.round(u.battery) + '%' : '—'}</div></div>
          <div class="stat"><div class="k"><Icon name="Signal" size={12} />Signal</div><div class="v">{u.rssi != null ? Math.round(u.rssi) + ' dBm' : '—'}</div></div>
        </div>
        <p class="dim" style={{ fontSize: 12.5, margin: '12px 2px 0' }}>
          {H.binary ? 'Reports dry or leak.' : `Warning at ${H.warn} ${H.unit}, danger at ${H.danger} ${H.unit}.`} Reports {cadence} while {u.eff === 'danger' || u.eff === 'warning' ? 'abnormal' : 'normal'}.
        </p>
        {H.valve && <ValveBlock u={u} s={s} />}
        <Setup u={u} />
      </>}
    </Sheet>
  );
}

export function RoomSheet({ id }) {
  const s = useStore();
  const R = ROOM_BY[id]; if (!R) return null;
  const units = s.order.map(k => s.units[k]).filter(u => u.room === id).map(u => ({ ...u, eff: effectiveStatus(u, s.now) }));
  const st = units.length ? units.reduce((w, u) => (STATUS[u.eff].rank > STATUS[w].rank ? u.eff : w), 'safe') : null;
  return (
    <Sheet onClose={finishSheet} label={R.name}>
      {close => <>
        <div class="sheet-head" style={{ '--a': '#4FC3FF' }}>
          <div class="tile"><Icon name={R.icon} size={24} /></div>
          <div><h2>{R.name}</h2><p>{units.length ? `${units.length} unit${units.length > 1 ? 's' : ''} watching` : 'No units in this room'}</p></div>
          <button class="sheet-close" onClick={close} aria-label="Close"><Icon name="X" size={20} /></button>
        </div>
        {st && <div style={{ marginBottom: 14 }}><Chip status={st} lg /></div>}
        <div class="card list">
          {units.map(u => (
            <button class="row" key={u.id} onClick={() => openSheet({ type: 'unit', id: u.id })}>
              <div class="ri" style={{ color: HAZARDS[u.hazard].accent }}><Icon name={HAZARDS[u.hazard].icon} size={20} /></div>
              <div class="rt"><b>{unitName(u)}</b><small>{formatValue(u.hazard, u.value)} · {ago(u.lastTs, s.now)}</small></div>
              <div class="rv"><Chip status={u.eff} /><Icon name="ChevronRight" size={18} /></div>
            </button>
          ))}
          {!units.length && <div class="row"><div class="rt"><small>Move a unit here from its setup panel. Units in other rooms:</small></div></div>}
          {!units.length && s.order.map(k => s.units[k]).map(u => (
            <button class="row" key={u.id} onClick={() => setOverride(u.id, { room: id })}>
              <div class="ri" style={{ color: HAZARDS[u.hazard].accent }}><Icon name={HAZARDS[u.hazard].icon} size={20} /></div>
              <div class="rt"><b>{unitName(u)}</b><small>in {ROOM_BY[u.room]?.name}</small></div>
              <div class="rv" style={{ color: 'var(--cyan)' }}>Move here</div>
            </button>
          ))}
        </div>
      </>}
    </Sheet>
  );
}
