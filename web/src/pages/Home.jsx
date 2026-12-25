import { useEffect } from 'preact/hooks';
import { t } from '../i18n';
import { Link } from '../router';
import { HouseView } from '../ui/HouseView';
import { Film } from '../ui/Film';
import { Saved } from '../ui/CostAsk';
import { FILMS, APK } from '../media';
import { Icon } from '../../../src/ui/icons';
import { HAZARDS } from '../../../src/data/hazards';
import { KINDS, kindName, reading, ABOUT } from '../terms';
import { useHome, wake } from '../home';

export default function Home({ onReplay }) {
  useEffect(wake, []);
  const home = useHome();
  return <>
    <section class="hero night">
      <HouseView scene={{ view: 'home', spin: true, az: -0.7, zoom: 0.94, ...home.scene }} label={t('نموذج ثلاثي الأبعاد لبيت فيه وحدات WISE', '3D model of a home with WISE units')}
        labels={home.units.map(u => ({ id: u.kind, text: kindName(u.kind), value: reading(u.kind, u.value), status: u.status }))} />
      <div class="hero-copy">
        <h1>{t('بيت يحس بالخطر قبلك.', 'A home that senses danger before you do.')}</h1>
        <p>{t('WISE بيراقب الغاز والمية والدخان والحرارة والكهربا، وبيقفل المحبس بنفسه، وبعدين يقولك.', 'WISE watches gas, water, smoke, heat and electricity, closes the valve by itself, then tells you.')}</p>
        <div class="row"><Link to="house" class="btn">{t('جرّب البيت بنفسك', 'Try the house')}</Link><a class="btn ghost" href={APK} download><Icon name="Download" size={18} />{t('نزّل التطبيق', 'Get the app')}</a></div>
      </div>
    </section>

    <section class="wrap split">
      <div>
        <h2>{t('كيلو لبن، و87 ألف جنيه.', 'A kilo of milk, and EGP 87,000.')}</h2>
        <p>{t('لبن اتنسى على النار، فار وطفّى الشعلة، والغاز ساب من غير ما حد يحس. المشكلة ماكانتش النار نفسها، كانت الدقايق اللي قبلها.', 'Milk was left on the stove, boiled over and put out the flame, and gas leaked without anyone noticing. The fire was not the real problem. The minutes before it were.')}</p>
        <div class="row"><button type="button" class="btn" onClick={onReplay}><Icon name="Play" size={18} />{t('شوف الحكاية', 'Watch the story')}</button><Link to="problem" class="more">{t('الأرقام في مصر', 'The numbers in Egypt')}</Link></div>
      </div>
      <Film film={FILMS.mai} title={t('مي بتشرح WISE قدام البروتوتايب', 'Mai presents WISE with the prototype')} length="1:01" />
    </section>

    <section class="wrap">
      <h2>{t('خمس وحدات، كل واحدة عينها على حاجة.', 'Five units, each watching one thing.')}</h2>
      <ul class="kinds">{KINDS.map(k => <li key={k}><Icon name={HAZARDS[k].icon} size={26} /><h3>{kindName(k)}</h3><p>{ABOUT[k].does()}</p></li>)}</ul>
    </section>

    <section class="wrap smart-home">
      <h2>{t('آمن، وسمارت كمان. ومن غير ما نكسر حيطة.', 'Safe, and smart too. Without breaking a wall.')}</h2>
      <p class="saved-lead">{t('لو المية سرّبت في الحمام، وحدة المية بتقفل المحبس وتكلم وحدة الكهربا تفصل المكان. وانت بتتابع من موبايلك.', 'If water leaks in the bathroom, the water unit closes the valve and tells the electricity unit to cut power there. You follow it on your phone.')}</p>
      <Saved />
      <div class="row"><Link to="smart" class="btn">{t('شوف الوحدات بتتفاهم إزاي', 'See how the units work together')}</Link></div>
    </section>

    <section class="night band">
      <div class="wrap proof">
        <p><b dir="ltr">20</b>{t('تجربة على البروتوتايب', 'prototype trials')}</p>
        <p><b dir="ltr">&lt; 5 s</b>{t('من اكتشاف الخطر للرد', 'from detection to response')}</p>
        <p><b dir="ltr">0</b>{t('إنذار كاذب في التجارب دي', 'false alarms in those trials')}</p>
        <p><Link to="results" class="more">{t('التفاصيل، واللي لسه ناقص', 'Details, and what is still missing')}</Link></p>
      </div>
    </section>
  </>;
}
