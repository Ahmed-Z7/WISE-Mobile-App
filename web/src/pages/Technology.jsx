import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n';
import { Head } from '../ui/Head';
import { calm } from '../ui/HouseView';
import { Icon } from '../../../src/ui/icons';

const PATH = [
  { icon: 'Cpu', local: true, name: () => t('الوحدة', 'The unit'), tech: 'ESP32', text: () => t('بتقرا الحساس، وتشيل التشويش، وتقارن بالطبيعي بتاع المكان.', 'Reads the sensor, removes the noise and compares it to the normal of that spot.') },
  { icon: 'Radio', local: true, name: () => t('الرسالة', 'The message'), tech: 'MQTT · Mosquitto', text: () => t('رسالة صغيرة بتتبعت على واي فاي البيت، وليها تأكيد استلام.', 'A small message sent over the home Wi-Fi, with confirmed delivery.') },
  { icon: 'Server', local: true, name: () => t('الجهاز الرئيسي', 'The gateway'), tech: 'Raspberry Pi · Node-RED', text: () => t('بيقرر، ويبعت أمر القفل للمحبس، ويسجّل عنده نسخة.', 'Decides, sends the close command to the valve and keeps its own record.') },
  { icon: 'Cloud', local: false, name: () => t('السحابة', 'The cloud'), tech: 'Supabase', text: () => t('بتحفظ القراءات وتوصلها للموبايل في نفس اللحظة.', 'Stores the readings and pushes them to the phone live.') },
  { icon: 'Smartphone', local: false, name: () => t('الموبايل', 'The phone'), tech: 'WISE Home', text: () => t('بيعرض البيت، وينبّهك، وبيرجّع أمر القفل في نفس الطريق.', 'Shows the home, alerts you, and sends a close command back down the same path.') },
];
/** One second of a jumpy probe: raw, then what survives the median and the moving average. */
const RAW = [40, 42, 39, 88, 41, 40, 43, 12, 42, 41, 40, 90, 42, 43, 41, 44, 48, 55, 20, 70, 84, 96, 108, 60, 122, 128, 131, 133, 134, 135];
const med = RAW.map((_, i) => { const w = RAW.slice(Math.max(0, i - 4), i + 1).sort((a, b) => a - b); return w[Math.floor(w.length / 2)]; });
const smooth = med.reduce((a, v, i) => (a.push(i ? a[i - 1] + 0.4 * (v - a[i - 1]) : v), a), []);
const pathOf = a => a.map((v, i) => `${i ? 'L' : 'M'}${(i / 29) * 600} ${170 - v}`).join('');

export default function Technology() {
  const [at, setAt] = useState(0), [auto, setAuto] = useState(!calm()), step = PATH[at];
  useEffect(() => { if (!auto) return; const id = setTimeout(() => setAt(i => (i + 1) % PATH.length), 2600); return () => clearTimeout(id); }, [auto, at]);
  return <>
    <Head title={t('قراية واحدة، من الحساس لحد جيبك.', 'One reading, from the sensor to your pocket.')} text={t('امشي مع القراية خطوة خطوة. التلات محطات الأولى جوه بيتك، وبيشتغلوا من غير إنترنت.', 'Follow the reading. The first three stops are inside your home and work without the internet.')} />
    <section class="wrap">
      <div class="path" style={{ '--at': at }}>
        <span class="path-home">{t('جوه البيت، من غير إنترنت', 'Inside the home, no internet needed')}</span><span class="path-out">{t('محتاج إنترنت', 'Needs internet')}</span>
        {PATH.map((p, i) => <button key={i} type="button" class={`${i === at ? 'on' : ''} ${p.local ? 'local' : ''}`} aria-pressed={i === at} onClick={() => { setAuto(false); setAt(i); }}><Icon name={p.icon} size={26} /><b>{p.name()}</b></button>)}
      </div>
      <div class="path-text" key={at} aria-live={auto ? 'off' : 'polite'}><h2>{step.name()} <small dir="ltr">{step.tech}</small></h2><p>{step.text()}</p></div>
    </section>

    <section class="night band"><div class="wrap split">
      <div><h2>{t('إزاي مابيكدبش؟', 'How does it avoid crying wolf?')}</h2>
        <p>{t('الحساسات بتنط: نقطة عرق، شرارة، سلك اتهز. فالوحدة مابتصدقش قراية واحدة. بتاخد الأوسط من كذا قراية، وتنعّم الخط، وتقارنه بالطبيعي اللي اتعلمته أول ما اشتغلت.', 'Sensors jump: a splash, a spark, a shaken wire. So the unit never trusts one reading. It takes the middle of several, smooths the line, and compares it to the normal it learned at start-up.')}</p></div>
      <figure class="noise"><svg viewBox="0 0 600 180" role="img" aria-label={t('القراية الخام والقراية بعد التنضيف', 'Raw and filtered readings')}><line x1="0" x2="600" y1="90" y2="90" class="lim" /><path d={pathOf(RAW)} class="raw" /><path d={pathOf(smooth)} class="clean" /></svg>
        <figcaption><span class="k-raw">{t('اللي الحساس قاله', 'What the sensor said')}</span><span class="k-clean">{t('اللي الوحدة صدقته', 'What the unit believed')}</span><span class="k-lim">{t('حد الخطر', 'Danger limit')}</span></figcaption><p class="fine">{t('رسم توضيحي للطريقة، مش قياس مسجّل.', 'An illustration of the method, not a recorded measurement.')}</p></figure>
    </div></section>

    <section class="wrap">
      <h2>{t('اللي موجود دلوقتي، واللي جاي.', 'What exists today, and what comes next.')}</h2>
      <div class="cols2 now-next">
        <div><h3><Icon name="CircleCheck" size={20} />{t('شغال في البروتوتايب', 'Working in the prototype')}</h3><ul>
          <li>{t('خمس وحدات ESP32 بشاشة وصفارة وريلاي', 'Five ESP32 units with a screen, buzzer and relay')}</li>
          <li>{t('قفل محبس الغاز والمية بموتور', 'Motor shut-off for gas and water')}</li>
          <li>{t('القرار جوه البيت من غير إنترنت', 'Decisions made at home, without the internet')}</li>
          <li>{t('تطبيق أندرويد بيقرا ويقفل من بعيد', 'An Android app that reads and closes remotely')}</li>
        </ul></div>
        <div><h3><Icon name="Wrench" size={20} />{t('مخطط، ولسه ماتعملش', 'Planned, not built yet')}</h3><ul>
          <li>{t('وحدة تتحكم في إضاءة البيت من الموبايل', 'A unit to control the lights from the phone')}</li>
          <li>{t('طريق احتياطي بين الوحدات لو الجهاز الرئيسي وقف', 'A backup link between units if the gateway stops')}</li>
          <li>{t('وحدة إنذار مستقلة بشريحة موبايل وبطارية', 'A separate alarm unit with its own SIM and battery')}</li>
          <li>{t('ذكاء اصطناعي على الوحدة يفرّق بين الطبخ والحريق', 'On-device AI that tells cooking from fire')}</li>
          <li>{t('حساسات صناعية معايرة وشهادات سلامة', 'Calibrated industrial sensors and safety certification')}</li>
        </ul></div>
      </div>
    </section>
  </>;
}
