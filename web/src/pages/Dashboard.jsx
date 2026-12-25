import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n';
import { HouseView } from '../ui/HouseView';
import { Status } from '../ui/Status';
import { Trend } from '../ui/Trend';
import { Link } from '../router';
import { Icon } from '../../../src/ui/icons';
import { HAZARDS } from '../../../src/data/hazards';
import { KINDS, kindName, roomName, reading, alarmName } from '../terms';
import { useHome, wake, trigger, settle, openValve, closeValve } from '../home';

export default function Dashboard() {
  useEffect(wake, []);
  const home = useHome(), [kind, setKind] = useState('gas'), u = home.by[kind], w = home.worst;
  useEffect(() => { if (w?.status === 'danger') setKind(w.kind); }, [w?.kind, w?.status]);
  return (
    <div class="dash">
      <div class="dash-top">
        <div><h1 class={w?.status || 'safe'} aria-live="polite">{w ? t(`${alarmName(w.kind)} في ${roomName(w.room)}`, `${alarmName(w.kind)} in the ${roomName(w.room).toLowerCase()}`) : t('البيت أمان', 'All safe at home')}</h1>
          <p>{t('بيت تجريبي بيتحرك مباشر. اعمل المشكلة بنفسك من هنا:', 'A demo home, running live. Cause a problem yourself:')}</p></div>
        <div class="drills">{KINDS.map(k => <button key={k} type="button" disabled={home.by[k].status === 'danger'} onClick={() => { setKind(k); trigger(k); }}><Icon name={HAZARDS[k].icon} size={18} />{alarmName(k)}</button>)}</div>
      </div>
      <div class="dash-grid">
        <div class="dash-house night"><HouseView onPick={r => setKind(KINDS.find(k => HAZARDS[k].room === r) || kind)} scene={{ view: 'home', az: -0.7, spin: true, ...home.scene }} label={t('حالة كل أوضة في البيت', 'The state of every room')}
          labels={home.units.map(x => ({ id: x.kind, text: kindName(x.kind), status: x.status }))} /></div>
        <ul class="dash-units">{home.units.map(x => <li key={x.kind}><button type="button" aria-pressed={kind === x.kind} class={x.status} onClick={() => setKind(x.kind)}>
          <Icon name={HAZARDS[x.kind].icon} size={22} /><span><b>{kindName(x.kind)}</b><small>{roomName(x.room)}</small></span><strong dir="auto">{reading(x.kind, x.value)}</strong><Status is={x.status} /></button></li>)}</ul>
        <section class="dash-unit"><header><h2>{kindName(kind)}</h2><Status is={u.status} /></header>
          <Trend kind={kind} history={u.history} />
          {u.valve ? <div class="valve"><p><b>{t('المحبس', 'Valve')}</b> {u.busy ? t('الأمر رايح…', 'Sending…') : u.valve === 'closed' ? t('مقفول', 'Closed') : t('مفتوح', 'Open')}</p>
            {u.valve === 'closed' ? <button type="button" class="btn" disabled={u.busy || u.status !== 'safe'} onClick={() => openValve(kind)}>{u.status !== 'safe' ? t('مقفول لحد ما الخطر يعدي', 'Locked until the danger passes') : t('افتح المحبس', 'Open the valve')}</button> : <button type="button" class="btn danger" disabled={u.busy} onClick={() => closeValve(kind)}>{t('اقفل المحبس', 'Close the valve')}</button>}
          </div> : u.status !== 'safe' ? <div class="valve"><p>{t('الوحدة دي بتنبّه، ومالهاش محبس.', 'This unit warns; it has no valve.')}</p><button type="button" class="btn" onClick={() => settle(kind)}>{t('حلّ المشكلة', 'Fix the problem')}</button></div> : null}
        </section>
      </div>
      <p class="dash-foot"><Link to="activity" class="more">{t('كل اللي حصل متسجّل في سجل البيت', 'Everything that happened is in the activity log')}</Link></p>
    </div>
  );
}
