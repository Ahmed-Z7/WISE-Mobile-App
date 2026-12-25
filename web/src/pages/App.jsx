import { t } from '../i18n';
import { APK, img } from '../media';
import { Icon } from '../../../src/ui/icons';
import { Link } from '../router';

const SHOTS = [['app-home', () => t('البيت كله، وكل أوضة بحالتها', 'The whole home, room by room')], ['app-alert', () => t('وقت الخطر: قفل واتصال', 'In danger: close and call')], ['app-insights', () => t('الأسبوع كان ماشي إزاي', 'How the week went')]];

export default function App() {
  return <>
    <section class="night app-hero"><div class="wrap split">
      <div><h1>{t('بيتك في جيبك.', 'Your home in your pocket.')}</h1><p>{t('WISE Home بيوريك كل وحدة، وبينبّهك وقت الخطر، وبيقفل المحبس من أي مكان. ولو معندكش الوحدات، جرّب البيت التجريبي اللي جواه.', 'WISE Home shows every unit, alerts you in danger and closes the valve from anywhere. No units yet? Explore the demo home inside it.')}</p>
        <div class="row"><a class="btn" href={APK} download><Icon name="Download" size={20} />{t('نزّل لأندرويد', 'Download for Android')}</a><span class="fine" dir="ltr">4.0 · 4.6 MB · APK</span></div></div>
      <div class="phones">{SHOTS.map(([f, c]) => <figure key={f}><img src={img(f)} alt="" /><figcaption>{c()}</figcaption></figure>)}</div>
    </div></section>
    <section class="wrap">
      <h2>{t('التسطيب في تلات خطوات', 'Install in three steps')}</h2>
      <ol class="plan ink"><li><b>{t('نزّل الملف', 'Download the file')}</b><p>{t('من الزرار اللي فوق، على موبايل أندرويد. لو عندك نسخة قديمة اسمها HIVE، امسحها الأول.', 'Use the button above on an Android phone. If you have the old app called HIVE, uninstall it first.')}</p></li><li><b>{t('اسمح بالتسطيب', 'Allow the install')}</b><p>{t('الموبايل هيسألك علشان التطبيق مش من المتجر. وافق للمتصفح بس.', 'Your phone will ask because the app is not from a store. Allow it for your browser only.')}</p></li><li><b>{t('اختار البيت', 'Choose a home')}</b><p>{t('وصّل بيتك لو عندك الوحدات، أو ادخل البيت التجريبي.', 'Connect yours if you have the units, or enter the demo home.')}</p></li></ol>
      <p>{t('على آيفون؟ مفيش نسخة لسه، بس', 'On iPhone? There is no version yet, but')} <Link to="dashboard" class="more">{t('لوحة البيت هنا بتوريك نفس الفكرة', 'the dashboard here shows the same idea')}</Link></p>
    </section>
  </>;
}
