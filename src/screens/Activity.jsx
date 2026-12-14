import { useState } from 'preact/hooks';
import { useStore, clearEvents } from '../data/store';
import { HAZARDS, ROOM_BY, STATUS, formatValue } from '../data/hazards';
import { Icon } from '../ui/icons';
import { TopBar } from './Home';
import { openSheet } from '../nav';
import { clock, dayLabel } from '../i18n';

const FILTERS = [['all', 'All'], ['alerts', 'Alerts'], ['valve', 'Valve'], ['system', 'System']];

function describe(e, s) {
  const u = s.units[e.unit];
  const hz = e.hazard || u?.hazard || 'gas', H = HAZARDS[hz];
  const room = ROOM_BY[e.room || u?.room]?.name || '';
  if (e.kind === 'status') {
    const S = STATUS[e.to] || STATUS.safe;
    const title = e.to === 'danger' ? H.alarm : e.to === 'warning' ? H.rising : e.to === 'safe' ? 'Back to safe' : 'Unit offline';
    return { icon: e.to === 'safe' ? 'CircleCheck' : H.icon, c: S.color, title: `${title}${room ? ' · ' + room : ''}`,
      sub: `${e.value != null ? formatValue(hz, e.value) + ' · ' : ''}${e.unit}` };
  }
  if (e.kind === 'command') {
    const ok = e.to === 'confirmed', bad = e.to === 'failed';
    return { icon: e.command === 'open_valve' ? 'LockOpen' : 'Lock', c: bad ? STATUS.danger.color : ok ? STATUS.safe.color : '#4FC3FF',
      title: `${e.command === 'open_valve' ? 'Valve opened' : 'Valve closed'}${bad ? ' — failed' : ''}`,
      sub: `${room ? room + ' · ' : ''}${ok && e.ms ? 'confirmed in ' + (e.ms / 1000).toFixed(1) + ' s' : (e.text || '').split('—').pop().trim()}` };
  }
  return { icon: e.icon || 'Info', c: '#7F90B3', title: e.text, sub: e.sub || '' };
}

export function Activity() {
  const s = useStore();
  const [f, setF] = useState('all');
  const list = s.events.filter(e => f === 'all' ? true : f === 'alerts' ? e.kind === 'status' && (e.to === 'danger' || e.to === 'warning')
    : f === 'valve' ? e.kind === 'command' : e.kind === 'system');
  const groups = [];
  list.forEach(e => { const d = dayLabel(e.t, s.now); const g = groups[groups.length - 1]; if (g && g.d === d) g.items.push(e); else groups.push({ d, items: [e] }); });
  const alerts24 = s.events.filter(e => e.kind === 'status' && (e.to === 'danger' || e.to === 'warning') && s.now - e.t < 864e5).length;
  return (
    <div class="screen enter" key="activity">
      <TopBar />
      <div class="screen-title"><h1>Activity</h1><span class="dim" style={{ fontSize: 13 }}>{alerts24} alert{alerts24 === 1 ? '' : 's'} in 24 h</span></div>
      <div class="filters">{FILTERS.map(([k, l]) => <button key={k} class={'choice' + (f === k ? ' on' : '')} onClick={() => setF(k)}>{l}</button>)}</div>
      {groups.map(g => (
        <div key={g.d}>
          <div class="eyebrow day">{g.d}</div>
          <div>{g.items.map(e => {
            const d = describe(e, s);
            return (
              <div class="ev" key={e.id} onClick={() => s.units[e.unit] && openSheet({ type: 'unit', id: e.unit })} role={s.units[e.unit] ? 'button' : undefined}>
                <div class="dot" style={{ '--c': d.c }}><Icon name={d.icon} size={18} stroke={2} /></div>
                <div style={{ minWidth: 0 }}><div class="t">{d.title}</div><div class="s">{d.sub}</div></div>
                <time>{clock(e.t)}</time>
              </div>
            );
          })}</div>
        </div>
      ))}
      {!list.length && <div class="empty">
        <div class="ei"><Icon name="ShieldCheck" size={30} /></div>
        <h3>{f === 'all' ? 'Nothing has happened yet' : 'Nothing here'}</h3>
        <div style={{ fontSize: 13.5 }}>Every alert, recovery and valve action is recorded here with its time and reading.</div>
      </div>}
      {s.events.length > 0 && <div style={{ textAlign: 'center', marginTop: 24 }}>
        <button class="link" style={{ color: 'var(--text-3)' }} onClick={() => confirm('Clear all activity on this phone?') && clearEvents()}><Icon name="Trash2" size={15} />Clear activity on this phone</button>
      </div>}
    </div>
  );
}
