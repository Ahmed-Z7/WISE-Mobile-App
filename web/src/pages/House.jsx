import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n';
import { HouseView } from '../ui/HouseView';
import { Status } from '../ui/Status';
import { Icon } from '../../../src/ui/icons';
import { HAZARDS } from '../../../src/data/hazards';
import { KINDS, ABOUT, kindName, roomName, reading, alarmName } from '../terms';
import { useHome, wake, trigger, settle, openValve } from '../home';

const TEST = { gas: () => t('سيّب غاز', 'Leak some gas'), water: () => t('سيّب مية', 'Spill some water'), fire: () => t('ولّع دخان', 'Start some smoke'), temp: () => t('سخّن الأوضة', 'Heat the room'), power: () => t('زوّد الحمل', 'Overload the circuit') };

export default function House() {
  useEffect(wake, []);
  const home = useHome(), [kind, setKind] = useState(null), [busy, setBusy] = useState(null);
  const u = kind && home.by[kind], hub = kind === 'hub';
  useEffect(() => { if (busy && home.by[busy].status === 'danger') setBusy(null); }, [home.by[busy]?.status]);
  const pick = room => setKind(KINDS.find(k => HAZARDS[k].room === room) || null);
  return (
    <section class="explore night">
      <HouseView onPick={pick} label={t('البيت ثلاثي الأبعاد، اسحب علشان تلف', '3D house, drag to turn')}
        scene={{ az: -0.7, spin: !kind, ...home.scene, view: hub ? 'hub' : u ? u.room : 'home' }}
        labels={[...home.units.filter(x => !kind || x.kind === kind).map(x => ({ id: x.kind, text: kindName(x.kind), value: reading(x.kind, x.value), status: x.status })), ...(!kind || hub ? [{ id: 'hub', text: t('الجهاز الرئيسي', 'Gateway') }] : [])]} />
      <div class="explore-side">
        <h1>{hub ? t('الجهاز الرئيسي', 'The gateway') : u ? kindName(kind) : t('ادخل البيت.', 'Step inside.')}</h1>
        {!kind && <p>{t('اختار وحدة، أو دوس على أي أوضة. وبعدين اعمل المشكلة بنفسك وشوف البيت هيعمل إيه.', 'Choose a unit or tap any room. Then cause the problem yourself and watch what the home does.')}</p>}
        {hub && <><p>{t('علبة صغيرة فيها Raspberry Pi. كل الوحدات بتكلمها على شبكة البيت، وهي اللي بتقرر وتسجّل وتبعت للموبايل.', 'A small box with a Raspberry Pi inside. Every unit talks to it over the home network; it decides, records and tells your phone.')}</p><p class="spec">{t('مكانها جنب لوحة الكهربا', 'It sits by the electrical panel')}</p></>}
        {u && <>
          <p class="where">{roomName(u.room)} <Status is={u.status} /></p>
          <p class="big-read" dir="ltr" aria-live="polite">{reading(kind, u.value)}</p>
          <p>{ABOUT[kind].does()}</p><p class="spec">{ABOUT[kind].part()}</p>
          <div class="row">
            {u.status === 'safe' && u.valve !== 'closed' && <button type="button" class="btn danger" disabled={busy === kind} onClick={() => { setBusy(kind); trigger(kind); }}>{busy === kind ? t('بيبدأ…', 'Starting…') : TEST[kind]()}</button>}
            {u.status !== 'safe' && !u.valve && <button type="button" class="btn" onClick={() => settle(kind)}>{t('حلّ المشكلة', 'Fix the problem')}</button>}
            {u.valve === 'closed' && <button type="button" class="btn" disabled={u.status !== 'safe' || u.busy} onClick={() => openValve(kind)}>{u.status !== 'safe' ? t('ممنوع يتفتح دلوقتي', 'Cannot be opened yet') : t('افتح المحبس', 'Open the valve')}</button>}
          </div>
          {u.status === 'danger' && <p class="note" role="status"><Icon name="Siren" size={18} />{alarmName(kind)}. {u.valve === 'closed' ? t('المحبس اتقفل لوحده.', 'The valve closed by itself.') : u.valve ? t('المحبس بيتقفل…', 'Closing the valve…') : t('الصفارة شغالة والتنبيه وصل الموبايل.', 'The buzzer is on and the phone has been told.')}</p>}
          {u.status === 'warning' && u.valve === 'closed' && <p class="note" role="status"><Icon name="Lock" size={18} />{t('المحبس اتقفل لوحده، والقراية بتنزل.', 'The valve closed by itself and the reading is falling.')}</p>}
          {u.status === 'safe' && u.valve === 'closed' && <p class="note" role="status"><Icon name="ShieldCheck" size={18} />{t('الخطر عدّى، والمحبس لسه مقفول لحد ما تفتحه انت.', 'The danger has passed. The valve stays closed until you open it.')}</p>}
        </>}
      </div>
      <div class="explore-pick" role="group" aria-label={t('الوحدات', 'Units')}>
        <button type="button" aria-pressed={!kind} onClick={() => setKind(null)}><Icon name="House" size={20} />{t('البيت كله', 'Whole home')}</button>
        {KINDS.map(k => <button key={k} type="button" aria-pressed={kind === k} class={home.by[k].status} onClick={() => setKind(k)}><Icon name={HAZARDS[k].icon} size={20} />{kindName(k)}</button>)}
        <button type="button" aria-pressed={hub} onClick={() => setKind('hub')}><Icon name="Router" size={20} />{t('الجهاز الرئيسي', 'Gateway')}</button>
      </div>
    </section>
  );
}
