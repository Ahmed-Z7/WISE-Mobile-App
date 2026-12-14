import { render } from 'preact';
import './fonts.css';
import './theme.css';
import { useStore, set, get, effectiveStatus } from './data/store';
import './data/actions';
import { Icon } from './ui/icons';
import { Home } from './screens/Home';
import { Activity } from './screens/Activity';
import { Insights } from './screens/Insights';
import { Settings, InstallerSheet } from './screens/Settings';
import { UnitSheet, RoomSheet } from './screens/Sheets';
import { Emergency } from './ui/Emergency';
import { Onboarding } from './ui/Onboarding';
import { goTab } from './nav';
import { start } from './boot';

const TABS = [['home', 'Home', 'House'], ['activity', 'Activity', 'History'], ['insights', 'Insights', 'ChartLine'], ['settings', 'Settings', 'Settings']];

function App() {
  const s = useStore();
  const units = s.order.map(id => s.units[id]);
  const dangers = units.filter(u => effectiveStatus(u, s.now) === 'danger');
  const unacked = dangers.filter(u => !s.acked[u.id]).sort((a, b) => b.since - a.since);
  const seen = s.lastSeenEvents || 0;
  const badge = s.events.filter(e => e.t > seen && e.kind === 'status' && (e.to === 'danger' || e.to === 'warning')).length;
  const Screen = { home: Home, activity: Activity, insights: Insights, settings: Settings }[s.tab] || Home;
  const reduce = s.settings.reduceMotion;
  if (s.tab === 'activity' && badge) setTimeout(() => set({ lastSeenEvents: Date.now() }), 0);

  return (
    <div class={'app' + (dangers.length ? ' alarm' : '') + (reduce ? ' reduce' : '')}>
      <Screen />
      <nav class="tabbar" aria-label="Main">
        {TABS.map(([k, l, ic]) => (
          <button key={k} class={'tab' + (s.tab === k ? ' on' : '')} onClick={() => goTab(k)} aria-current={s.tab === k ? 'page' : undefined}>
            <Icon name={ic} size={22} stroke={s.tab === k ? 2 : 1.7} />{l}
            {k === 'activity' && badge > 0 && s.tab !== 'activity' && <span class="badge">{badge > 9 ? '9+' : badge}</span>}
          </button>
        ))}
      </nav>
      {s.sheet?.type === 'unit' && <UnitSheet id={s.sheet.id} key={'u' + s.sheet.id} />}
      {s.sheet?.type === 'room' && <RoomSheet id={s.sheet.id} key={'r' + s.sheet.id} />}
      {s.sheet?.type === 'installer' && <InstallerSheet key="inst" />}
      {s.toast && <div class="toast" key={s.toast.id}><Icon name={s.toast.icon} size={17} color="#4FC3FF" />{s.toast.text}</div>}
      {unacked.length > 0 && s.settings.onboarded && <Emergency units={unacked} key={unacked[0].id} />}
      {!s.settings.onboarded && <Onboarding reduceMotion={reduce} />}
    </div>
  );
}

set({ lastSeenEvents: Date.now() });
if (get().settings.onboarded) start();
render(<App />, document.getElementById('root'));
