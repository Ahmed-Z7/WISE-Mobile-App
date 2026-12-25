import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n';
import { Head } from '../ui/Head';
import { HouseView } from '../ui/HouseView';
import { CostAsk, Saved } from '../ui/CostAsk';
import { Icon } from '../../../src/ui/icons';
import { Link } from '../router';
import { img } from '../media';

const ALL = ['living', 'kitchen', 'bedroom', 'bathroom', 'utility'];
/** Three sizes of the same leak; the bigger it is, the more of the home loses power. */
const LEAKS = [
  { id: 'small', name: () => t('شوية مية على الأرض', 'A little water'), cut: ['bathroom'], power: () => t('وحدة الكهربا بتفصل الحمام بس', 'The electricity unit cuts the bathroom only') },
  { id: 'spread', name: () => t('المية وصلت للأوضة', 'It reached the bedroom'), cut: ['bathroom', 'bedroom'], power: () => t('وحدة الكهربا بتفصل الحمام والأوضة', 'The electricity unit cuts the bathroom and bedroom') },
  { id: 'flood', name: () => t('المية في الشقة كلها', 'Water everywhere'), cut: ALL, power: () => t('وحدة الكهربا بتفصل الشقة كلها', 'The electricity unit cuts the whole flat') },
];

function Leak() {
  const [size, setSize] = useState(0), [at, setAt] = useState(0), leak = LEAKS[size];
  useEffect(() => { if (at >= 3) return; const id = setTimeout(() => setAt(at + 1), 1700); return () => clearTimeout(id); }, [at, size]);
  const steps = [['Droplet', t('وحدة المية بتحس بالتسريب', 'The water unit feels the leak')], ['Lock', t('بتقفل المحبس وتكلم وحدة الكهربا', 'It closes the valve and calls the electricity unit')], ['Zap', leak.power()], ['Smartphone', t('وموبايلك بيقولك إيه اللي حصل', 'And your phone tells you what happened')]];
  return (
    <section class="wrap leak">
      <div class="leak-house night"><HouseView label={t('الأوض اللي اتفصلت عنها الكهربا بتضلم', 'Rooms that lose power go dark')} scene={{ view: 'home', az: -0.7, spin: true, links: 1, water: at < 3 ? 0.5 + size * 0.25 : 0.3, waterClosed: at >= 1, units: { water: 'danger', power: at >= 1 ? 'warning' : 'safe' }, cut: at >= 2 ? leak.cut : [] }} /></div>
      <div>
        <h2>{t('تسريب في الحمام. مين يتصرف؟', 'A leak in the bathroom. Who acts?')}</h2>
        <div class="tabs" role="group" aria-label={t('حجم التسريب', 'Size of the leak')}>{LEAKS.map((l, i) => <button key={l.id} type="button" aria-pressed={size === i} onClick={() => { setSize(i); setAt(0); }}>{l.name()}</button>)}</div>
        <ol class="relay" aria-live="polite">{steps.map(([icon, text], i) => <li key={i} class={i <= at ? 'on' : ''}><Icon name={icon} size={22} />{text}</li>)}</ol>
        <p class="fine">{t('محاكاة على البيت التجريبي.', 'A simulation on the demo home.')}</p>
      </div>
    </section>
  );
}

export default function Smart() {
  const [picked, setPicked] = useState(null);
  return <>
    <Head title={t('بيتك آمن، وبقى سمارت كمان.', 'Your home is safe, and now it is smart.')} text={t('وحدات WISE مش أجهزة إنذار لوحدها. بتكلم بعضها، وبتتصرف مع بعض، وانت شايف كل ده من موبايلك.', 'WISE units are not separate alarms. They talk to each other, act together, and you see it all on your phone.')} />
    <Leak />
    <section class="night band"><div class="wrap split phone-split">
      <div><h2>{t('البيت كله في موبايلك.', 'The whole home on your phone.')}</h2>
        <ul class="can">
          <li><Icon name="Lock" size={22} /><div><b>{t('اتحكم في الغاز والمية', 'Control gas and water')}</b><span>{t('اقفل المحبس وافتحه من أي مكان.', 'Close and open the valves from anywhere.')}</span></div></li>
          <li><Icon name="Eye" size={22} /><div><b>{t('تابع النار والحرارة والكهربا', 'Follow fire, heat and electricity')}</b><span>{t('القراية قدامك لحظة بلحظة، والتنبيه بيوصلك فورًا.', 'Live readings, and an alert the moment something changes.')}</span></div></li>
          <li class="soon"><Icon name="Lamp" size={22} /><div><b>{t('قريب: إضاءة البيت', 'Coming soon: lighting')}</b><span>{t('وحدة جديدة تولّع وتطفي النور من نفس التطبيق.', 'A new unit to switch the lights from the same app.')}</span></div></li>
        </ul>
        <div class="row"><Link to="dashboard" class="btn">{t('جرّب لوحة البيت', 'Try the dashboard')}</Link><Link to="app" class="more">{t('نزّل التطبيق', 'Get the app')}</Link></div></div>
      <img class="phone-one" src={img('app-home')} alt={t('شاشة البيت في تطبيق WISE Home', 'The home screen of the WISE Home app')} />
    </div></section>
    <section class="wrap cost"><CostAsk picked={picked} onPick={setPicked} /></section>
    <section class="wrap"><h2>{t('وWISE؟ من غير ما نكسر حيطة.', 'And WISE? Not one broken wall.')}</h2><p class="saved-lead">{t('أجهزة صغيرة متنقلة، بتخلي البيت اللي انت ساكن فيه آمن وسمارت، ووفّرنالك:', 'Small portable devices make the home you already live in safe and smart, and save you:')}</p><Saved /></section>
  </>;
}
