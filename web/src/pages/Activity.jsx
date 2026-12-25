import { useEffect, useState } from 'preact/hooks';
import { t, getLang, num } from '../i18n';
import { Icon } from '../../../src/ui/icons';
import { HAZARDS, STATUS } from '../../../src/data/hazards';
import { kindName, roomName, reading, alarmName, KINDS, UNIT_OF } from '../terms';
import { useHome, wake, trigger } from '../home';

const kindOf = e => e.hazard || KINDS.find(k => UNIT_OF[k] === e.unit);
const day = ts => { const d = new Date(ts), n = new Date(), gap = Math.round((new Date(n).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5); return gap <= 0 ? t('النهارده', 'Today') : gap === 1 ? t('امبارح', 'Yesterday') : d.toLocaleDateString(getLang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); };

function line(e) {
  const k = kindOf(e);
  if (e.kind === 'command') return { icon: e.command === 'close_valve' ? 'Lock' : 'LockOpen', tone: 'act', title: e.command === 'close_valve' ? t(`محبس ${k === 'gas' ? 'الغاز' : 'المية'} اتقفل`, `${k === 'gas' ? 'Gas' : 'Water'} valve closed`) : t(`محبس ${k === 'gas' ? 'الغاز' : 'المية'} اتفتح`, `${k === 'gas' ? 'Gas' : 'Water'} valve opened`), more: e.ms ? t(`التأكيد وصل في ${num(e.ms / 1000, 1)} ثانية`, `Confirmed in ${num(e.ms / 1000, 1)} s`) : '' };
  const more = `${roomName(e.room)} · \u2066${reading(k, e.value)}\u2069`;
  if (e.to === 'safe') return { icon: STATUS.safe.icon, tone: 'safe', title: t(`${kindName(k)}: رجع أمان`, `${kindName(k)}: back to safe`), more };
  return { icon: STATUS[e.to].icon, tone: e.to, title: e.to === 'danger' ? alarmName(k) : t(`${kindName(k)}: القراية بتعلى`, `${kindName(k)}: rising`), more };
}

export default function Activity() {
  useEffect(wake, []);
  const { events } = useHome(), [only, setOnly] = useState('all');
  const list = events.filter(e => (e.kind === 'status' || e.kind === 'command') && kindOf(e) && (only === 'all' || (only === 'danger' ? e.to === 'danger' : e.kind === 'command')));
  const days = []; list.forEach(e => { const d = day(e.t); if (days.at(-1)?.d !== d) days.push({ d, rows: [] }); days.at(-1).rows.push(e); });
  return (
    <section class="wrap log">
      <h1>{t('كل اللي حصل في البيت.', 'Everything that happened at home.')}</h1>
      <p>{t('كل تحذير، وكل مرة المحبس اتقفل، وكل مرة رجع أمان. الأيام اللي فاتت أمثلة، واللي النهارده بيتسجّل وانت قاعد.', 'Every warning, every valve closure, every return to safe. Earlier days are sample entries; today is recorded as you use the site.')}</p>
      <div class="log-tools"><div class="tabs" role="group" aria-label={t('فلتر', 'Filter')}>{[['all', t('الكل', 'All')], ['danger', t('الخطر بس', 'Danger only')], ['valve', t('المحابس', 'Valves')]].map(([id, l]) => <button key={id} type="button" aria-pressed={only === id} onClick={() => setOnly(id)}>{l}</button>)}</div>
        <button type="button" class="btn ghost-ink" onClick={() => trigger('gas')}>{t('اعمل تسريب وشوفه بيتسجّل', 'Trigger a leak and see it logged')}</button></div>
      {!days.length && <p class="empty">{t('مفيش حاجة هنا. وده خبر حلو.', 'Nothing here, which is good news.')}</p>}
      {days.map(({ d, rows }) => <section key={d}><h2>{d}</h2><ol>{rows.map(e => { const l = line(e); return <li key={e.id} class={l.tone}><time dir="ltr">{new Date(e.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time><Icon name={l.icon} size={20} /><div><b>{l.title}</b><span>{l.more}</span></div></li>; })}</ol></section>)}
    </section>
  );
}
