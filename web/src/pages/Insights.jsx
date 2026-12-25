import { useEffect } from 'preact/hooks';
import { t, num } from '../i18n';
import { Trend } from '../ui/Trend';
import { Status } from '../ui/Status';
import { HAZARDS } from '../../../src/data/hazards';
import { kindName, roomName, reading } from '../terms';
import { useHome, wake } from '../home';

export default function Insights() {
  useEffect(wake, []);
  const { units, events } = useHome();
  const all = units.flatMap(u => u.history), safe = all.length ? (all.filter(p => p.s === 'safe').length / all.length) * 100 : 100;
  const alerts = events.filter(e => e.kind === 'status' && e.to !== 'safe'), closes = events.filter(e => e.kind === 'command' && e.command === 'close_valve' && e.ms);
  const mean = closes.length ? closes.reduce((a, e) => a + e.ms, 0) / closes.length / 1000 : null;
  return (
    <section class="wrap insights">
      <h1>{t(`في آخر ساعتين، البيت كان أمان ${num(safe, safe > 99.9 ? 0 : 1)}% من الوقت.`, `Over the last two hours, home was safe ${num(safe, safe > 99.9 ? 0 : 1)}% of the time.`)}</h1>
      <p>{t(`في الأسبوع ده فيه ${num(alerts.length)} تنبيه`, `This week had ${num(alerts.length)} alerts`)}{mean != null && t(`، والمحبس اتقفل في ${num(mean, 1)} ثانية في المتوسط`, `, and valves closed in ${num(mean, 1)} s on average`)}. {t('دي أرقام البيت التجريبي، مش نتايج اختبار.', 'These figures belong to the demo home and are not test results.')}</p>
      <div class="insight-list">{units.map(u => {
        const vs = u.history.map(p => p.v).filter(v => v != null), max = vs.length ? Math.max(...vs) : null;
        return <article key={u.kind}><header><h2>{kindName(u.kind)}</h2><Status is={u.status} /></header>
          <dl><div><dt>{t('دلوقتي', 'Now')}</dt><dd dir="auto">{reading(u.kind, u.value)}</dd></div><div><dt>{t('أعلى قراية', 'Highest')}</dt><dd dir="auto">{reading(u.kind, max)}</dd></div><div><dt>{t('المكان', 'Room')}</dt><dd>{roomName(u.room)}</dd></div></dl>
          <Trend kind={u.kind} history={u.history} height={HAZARDS[u.kind].binary ? 130 : 190} /></article>;
      })}</div>
    </section>
  );
}
