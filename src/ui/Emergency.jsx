// Full-screen response for an active danger: what, where, the one action, who to call. Siren until acknowledged.
import { useEffect, useState } from 'preact/hooks';
import { useStore, ack } from '../data/store';
import { HAZARDS, ROOM_BY, GUIDE, formatValue } from '../data/hazards';
import { unitName, sendCommand, valveOf, siren } from '../data/actions';
import { Icon } from './icons';
import { HoldButton } from './Controls';
import { clock } from '../i18n';

const CALLS = [['180', 'Fire'], ['129', 'Gas'], ['123', 'Ambulance']];

export function Emergency({ units }) {
  const s = useStore();
  const [muted, setMuted] = useState(false);
  const u = units[0];
  useEffect(() => { siren(!muted); return () => siren(false); }, [muted]);
  const H = HAZARDS[u.hazard], R = ROOM_BY[u.room];
  const valve = H.valve ? valveOf(u.id) : null;
  const cmd = s.commands.find(c => c.unit === u.id);
  const busy = cmd && (cmd.state === 'sending' || cmd.state === 'sent');
  const primary = String(H.call || 180);
  return (
    <div class="emergency" role="alertdialog" aria-labelledby="em-title">
      <div class="top">
        <span class="eyebrow" style={{ color: '#FFB3AD' }}>{s.mode === 'demo' ? 'Drill · demo home' : 'Danger'} · {clock(u.since)}</span>
        <button class="icon-btn" onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute alarm' : 'Mute alarm'}><Icon name={muted ? 'VolumeX' : 'Volume2'} size={20} /></button>
      </div>
      <div class="pulse"><Icon name={H.icon} size={40} stroke={2} /></div>
      <h1 id="em-title">{H.alarm}<br />in the {R?.name.toLowerCase()}</h1>
      <div class="where">{unitName(u)} · {u.id}{units.length > 1 ? ` · +${units.length - 1} more` : ''}</div>
      <div class="reading"><b class="mono">{formatValue(u.hazard, u.value)}</b>{!H.binary && <span style={{ color: '#FFB3AD' }}>danger above {H.danger} {H.unit}</span>}</div>

      {H.valve && <div style={{ marginTop: 22 }}>
        <HoldButton label={valve === 'closed' ? `${u.hazard === 'gas' ? 'Gas' : 'Water'} valve closed` : busy ? 'Closing valve…' : `Hold to close ${u.hazard === 'gas' ? 'gas' : 'water'} valve`}
          done={valve === 'closed'} busy={busy} color="#fff" onConfirm={() => sendCommand(u.id, 'close_valve')} />
        {valve !== 'closed' && <style>{'.emergency .hold:not(.done):not(.busy){color:#12060B}.emergency .hold .fill{background:rgba(240,69,58,.35)}'}</style>}
      </div>}

      <ol>{GUIDE[u.hazard].map(g => <li key={g}>{g}</li>)}</ol>

      <div class="calls">
        {CALLS.map(([n, l]) => <a key={n} class={'call' + (n === primary ? ' primary' : '')} href={'tel:' + n}><b>{n}</b>{l}</a>)}
      </div>
      <div class="grow" />
      <button class="btn ghost block" style={{ marginTop: 18, borderColor: 'rgba(255,255,255,.2)', background: 'rgba(255,255,255,.06)' }}
        onClick={() => { ack(units.map(x => x.id)); siren(false); }}>
        <Icon name="Check" size={18} />I'm handling it — hide
      </button>
    </div>
  );
}
