import { useState } from 'preact/hooks';
import { t } from '../i18n';
import { Icon } from '../../../src/ui/icons';
import { HAZARDS, GUIDE } from '../../../src/data/hazards';
import { KINDS, alarmName } from '../terms';

const STEPS = {
  gas: ['ماتولعش ولا تطفيش أي نور أو جهاز.', 'افتح الشبابيك والأبواب لو تقدر بسرعة.', 'اطلع من البيت، وكلم طوارئ الغاز 129 من بره.'],
  water: ['ابعد عن المية اللي جنب الفيش والأجهزة.', 'افصل كهربا المكان المبلول من اللوحة لو ده أمان.', 'دوّر تحت الحوض والسخان على مكان التسريب.'],
  fire: ['اطلع فورًا، واقفل الأبواب وراك.', 'انزل تحت مستوى الدخان، وماتركبش الأسانسير.', 'كلم المطافي 180 أول ما تبقى بره.'],
  temp: ['شوف لو فيه دفاية أو مكوة أو بوتاجاز اتنسى شغال.', 'اقفل مصدر الحرارة وهوّي الأوضة.', 'لو شفت دخان أو نار، اطلع وكلم 180.'],
  power: ['افصل الدايرة اللي عليها الحمل من اللوحة.', 'شيل فيش الدفايات والغلايات والأجهزة التقيلة.', 'لو فيشة سخنة أو ريحتها شياط، سيبها مفصولة وكلم 180.'],
};
const CALLS = [['180', 'Flame', () => t('المطافي', 'Fire')], ['129', 'Fuel', () => t('طوارئ الغاز', 'Gas emergency')], ['123', 'Ambulance', () => t('الإسعاف', 'Ambulance')]];

export default function Emergency() {
  const [kind, setKind] = useState('gas');
  return <>
    <section class="sos"><div class="wrap">
      <h1>{t('فيه خطر دلوقتي؟ اتصل.', 'In danger now? Call.')}</h1>
      <div class="calls">{CALLS.map(([n, icon, name]) => <a key={n} href={`tel:${n}`}><Icon name={icon} size={28} /><b dir="ltr">{n}</b><span>{name()}</span></a>)}</div>
      <p>{t('أرقام الطوارئ في مصر، احفظهم على موبايلك.', 'Emergency numbers in Egypt. Save them on your phone.')}</p>
    </div></section>
    <section class="wrap">
      <h2>{t('إيه اللي بيحصل؟', 'What is happening?')}</h2>
      <div class="tabs" role="tablist">{KINDS.map(k => <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)}><Icon name={HAZARDS[k].icon} size={18} />{alarmName(k)}</button>)}</div>
      <ol class="steps" key={kind}>{STEPS[kind].map((s, i) => <li key={i}>{t(s, GUIDE[kind][i])}</li>)}</ol>
      <p class="fine">{t('الخطوات دي هي نفسها اللي بتظهر في التطبيق وقت الخطر، ومعاها زرار قفل المحبس.', 'These are the same steps the app shows during an alarm, next to the button that closes the valve.')}</p>
    </section>
  </>;
}
