import { useState } from 'preact/hooks';
import { useStore, effectiveStatus } from '../data/store';
import { HAZARDS, ROOM_BY, STATUS } from '../data/hazards';
import { unitName } from '../data/actions';
import { Icon } from '../ui/icons';
import { LineChart } from '../ui/Charts';
import { TopBar } from './Home';

export function Insights() {
  const s = useStore();
  const units = s.order.map(id => s.units[id]);
  const [sel, setSel] = useState(null);
  const cur = s.units[sel] || units[0];

  const tot = units.reduce((a, u) => { a.safe += u.count.safe; a.warning += u.count.warning; a.danger += u.count.danger; return a; }, { safe: 0, warning: 0, danger: 0 });
  const n = tot.safe + tot.warning + tot.danger;
  const safePct = n ? (tot.safe / n) * 100 : null;
  const week = s.events.filter(e => e.kind === 'status' && (e.to === 'danger' || e.to === 'warning') && s.now - e.t < 7 * 864e5);
  const dangers = week.filter(e => e.to === 'danger').length;
  const conf = s.events.filter(e => e.kind === 'command' && e.to === 'confirmed' && e.ms);
  const avg = conf.length ? conf.reduce((a, e) => a + e.ms, 0) / conf.length / 1000 : null;
  const online = units.filter(u => effectiveStatus(u, s.now) !== 'offline').length;

  return (
    <div class="screen enter" key="insights">
      <TopBar />
      <div class="screen-title"><h1>Insights</h1></div>
      <div class="kpis">
        <div class="card kpi"><div class="k">Readings in safe range</div><div class="v">{safePct == null ? '—' : safePct >= 99.95 ? '100' : safePct.toFixed(1)}<small>%</small></div><div class="d">{n} readings on this phone</div></div>
        <div class="card kpi"><div class="k">Alerts · 7 days</div><div class="v">{week.length}</div><div class="d">{dangers} danger · {week.length - dangers} warning</div></div>
        <div class="card kpi"><div class="k">Valve response</div><div class="v">{avg == null ? '—' : avg.toFixed(1)}{avg != null && <small>s</small>}</div><div class="d">{conf.length ? `average of ${conf.length} command${conf.length > 1 ? 's' : ''}` : 'no valve commands yet'}</div></div>
        <div class="card kpi"><div class="k">Units reporting</div><div class="v">{online}<small>/{units.length}</small></div><div class="d">silent after {s.connCfg.offlineMin} min = offline</div></div>
      </div>

      <div class="section">
        <div class="section-head"><h2>Time in each state</h2></div>
        <div class="card share">
          <div class="legend">{['safe', 'warning', 'danger'].map(k => <span key={k} style={{ '--c': STATUS[k].color }}><i />{STATUS[k].label}</span>)}</div>
          {units.map(u => {
            const c = u.count, m = c.safe + c.warning + c.danger || 1;
            const pct = k => (c[k] / m) * 100;
            return (
              <div class="share-row" key={u.id}>
                <div class="top"><b style={{ fontWeight: 500 }}>{ROOM_BY[u.room]?.short} · {unitName(u)}</b><span>{pct('safe').toFixed(0)}% safe</span></div>
                <div class="bar3" role="img" aria-label={`${pct('safe').toFixed(0)}% safe, ${pct('warning').toFixed(0)}% warning, ${pct('danger').toFixed(0)}% danger`}>
                  {['safe', 'warning', 'danger'].map(k => c[k] ? <i key={k} style={{ width: pct(k) + '%', background: STATUS[k].color }} /> : null)}
                </div>
              </div>
            );
          })}
          {!units.length && <div class="dim" style={{ fontSize: 13 }}>No readings yet.</div>}
        </div>
      </div>

      {cur && <div class="section">
        <div class="section-head"><h2>Trend</h2></div>
        <div class="filters">{units.map(u => <button key={u.id} class={'choice' + (cur.id === u.id ? ' on' : '')} onClick={() => setSel(u.id)}>
          <Icon name={HAZARDS[u.hazard].icon} size={15} color={HAZARDS[u.hazard].accent} />{ROOM_BY[u.room]?.short}</button>)}</div>
        <div class="card" style={{ padding: '14px 10px 8px 4px', marginTop: 4 }}><LineChart history={cur.history} hazard={cur.hazard} height={200} /></div>
      </div>}

      <div class="section">
        <div class="section-head"><h2>Prototype validation</h2></div>
        <div class="card list">
          {[['FlaskConical', '20 test trials', 'gas, water, smoke and heat scenarios'], ['ShieldCheck', '0 false alarms', 'across all trials'],
            ['Lock', '97% actuator success', 'valve and relay commands'], ['Timer', 'Under 5 s', 'from detection to action']].map(([i, b, sm]) => (
            <div class="row" key={b}><div class="ri" style={{ color: 'var(--cyan)' }}><Icon name={i} size={19} /></div><div class="rt"><b>{b}</b><small>{sm}</small></div></div>
          ))}
        </div>
      </div>
    </div>
  );
}
