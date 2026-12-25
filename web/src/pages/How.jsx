import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { Head } from '../ui/Head';
import { HouseView } from '../ui/HouseView';
import { Link } from '../router';

const calmHome = { gas: 0, water: 0, fire: 0, heat: 0, spark: 0, gasClosed: false, waterClosed: false, links: 0, milk: 0, flame: 0, units: {}, spin: true, dark: 0 };
const STEPS = [
  { scene: { view: 'kitchen', links: 0.4 }, title: () => t('بيراقب طول الوقت', 'It keeps watching'), text: () => t('كل وحدة بتقرا اللي حواليها. في العادي بتبعت تقرير كل 15 دقيقة، ولو حاجة اتغيرت بتبعت كل 3 ثواني.', 'Each unit reads its surroundings. Normally it reports every 15 minutes; when something changes, every 3 seconds.') },
  { scene: { view: 'stove', gas: 0.5, milk: 1, units: { gas: 'warning' }, links: 0.6 }, title: () => t('بيلقط أول تسريب', 'It catches the first trace'), text: () => t('اللبن فار وطفّى الشعلة. الوحدة بتقارن الهوا دلوقتي بالهوا الطبيعي اللي اتعلمته، فبتعرف إن فيه حاجة غلط.', 'The milk boiled over and put the flame out. The unit compares the air to the normal it has learned, so it knows something is wrong.') },
  { scene: { view: 'hub', gas: 0.7, milk: 1, units: { gas: 'danger' }, links: 1 }, title: () => t('القرار جوه البيت', 'The decision is made at home'), text: () => t('الجهاز الرئيسي في البيت بياخد القرار فورًا، من غير ما يستنى الإنترنت.', 'The gateway inside the home decides at once, without waiting for the internet.') },
  { scene: { view: 'kitchen', gas: 0.4, milk: 1, units: { gas: 'danger' }, links: 1, gasClosed: true }, title: () => t('المحبس بيتقفل', 'The valve closes'), text: () => t('موتور صغير بيلف المحبس، والصفارة بتشتغل، والشاشة بتكتب DANGER. ومش هيفتح تاني طول ما الغاز لسه عالي.', 'A small motor turns the valve, the buzzer sounds and the screen reads DANGER. It will not reopen while gas is still high.') },
  { scene: { view: 'home', milk: 1, links: 1, gasClosed: true }, title: () => t('وانت بتعرف', 'And you know'), text: () => t('التنبيه بيوصل موبايلك: الخطر إيه، وفين، واتقفل ولا لأ. وتقدر تقفل المحبس بنفسك من أي مكان.', 'Your phone gets the alert: what it is, where, and whether it is closed. You can also close a valve yourself from anywhere.') },
];

export default function How() {
  const [at, setAt] = useState(0), list = useRef();
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setAt(+e.target.dataset.i)), { rootMargin: '-45% 0px -45% 0px' });
    [...list.current.children].forEach(c => io.observe(c)); return () => io.disconnect();
  }, []);
  return <>
    <Head title={t('يلقط، يقرر، يقفل، يبلّغ.', 'Sense, decide, close, tell.')} text={t('انزل بالراحة، والبيت هيوريك كل خطوة وهي بتحصل.', 'Scroll slowly and the house will show each step as it happens.')} />
    <section class="walk night">
      <div class="walk-stage"><HouseView scene={{ ...calmHome, ...STEPS[at].scene }} label={t('البيت بيتغير مع كل خطوة', 'The house changes with each step')} /></div>
      <ol ref={list}>{STEPS.map((s, i) => <li key={i} data-i={i} class={i === at ? 'on' : ''}><div><h2>{s.title()}</h2><p>{s.text()}</p></div></li>)}</ol>
    </section>
    <section class="wrap cols2">
      <div><h2>{t('ولو النت قطع؟', 'What if the internet drops?')}</h2><p>{t('الوحدات والجهاز الرئيسي على شبكة البيت. القفل والصفارة بيشتغلوا عادي، والتنبيه بيوصل موبايلك أول ما النت يرجع.', 'The units and the gateway share the home network. The valve and buzzer still work, and your phone is told once the internet returns.')}</p></div>
      <div><h2>{t('وممكن حد يفتح المحبس بالغلط؟', 'Could someone reopen it by mistake?')}</h2><p>{t('القفل مسموح من بعيد في أي وقت. الفتح لأ، طول ما فيه تسريب شغال.', 'Closing remotely is always allowed. Opening is refused while a leak is active.')}</p><Link to="house" class="more">{t('جرّبها في البيت', 'Try it in the house')}</Link></div>
    </section>
  </>;
}
