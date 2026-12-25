import { useState } from 'preact/hooks';
import { t, num } from '../i18n';
import { Head } from '../ui/Head';
import { Link } from '../router';

const N = 48, ISSUES = { 11: ['A-304', () => t('تسريب مية', 'Water leak')], 29: ['B-507', () => t('حمل كهربا زايد', 'Electrical overload')], 40: ['C-102', () => t('غاز، والمحبس اتقفل', 'Gas, valve closed')] };

export default function Business() {
  const [flat, setFlat] = useState(40);
  return <>
    <Head title={t('كمباوند كامل، ومفيش شقة لوحدها.', 'A whole compound, and no flat on its own.')} text={t('للمطورين وشركات إدارة المباني: كل شقة بتحمي نفسها، والأمن شايف الصورة كلها.', 'For developers and property managers: every flat protects itself, and security sees the whole picture.')} />
    <section class="wrap split">
      <div class="block" dir="ltr" role="group" aria-label={t('مثال لمبنى فيه 48 شقة', 'Example building with 48 flats')}>{Array.from({ length: N }, (_, i) => ISSUES[i] ? <button key={i} type="button" class={`hot ${flat === i ? 'on' : ''}`} aria-label={`${ISSUES[i][0]}: ${ISSUES[i][1]()}`} onClick={() => setFlat(i)} /> : <i key={i} />)}</div>
      <div><h2><span dir="ltr">{ISSUES[flat][0]}</span>: {ISSUES[flat][1]()}</h2><p>{t(`تلات شبابيك من ${num(N)} محتاجين حد يبص عليهم، والباقي أمان. دوس على أي شبّاك منوّر.`, `Three windows out of ${num(N)} need a look. The rest are safe. Tap any lit window.`)}</p><p class="fine">{t('شاشة الكمباوند تصور للمرحلة الجاية، ولسه ماتبنتش.', 'The compound view is a concept for the next stage and is not built yet.')}</p></div>
    </section>
    <section class="wrap cols3">
      <div><h3>{t('المطوّر العقاري', 'Developers')}</h3><p>{t('أمان مركّب من أول يوم، وميزة حقيقية وانت بتسلّم الوحدة.', 'Safety installed from day one, and a real advantage at handover.')}</p></div>
      <div><h3>{t('إدارة المبنى', 'Property managers')}</h3><p>{t('تسريب بيتقفل في وقته بدل ما ينزل على تلات أدوار.', 'A leak closed in time instead of one that runs through three floors.')}</p></div>
      <div><h3>{t('الساكن', 'Residents')}</h3><p>{t('بيته في موبايله، والمحبس بيتقفل حتى وهو مسافر.', 'Their home on their phone, and a valve that closes while they travel.')}</p></div>
    </section>
    <section class="night band"><div class="wrap">
      <h2>{t('التجربة بتمشي إزاي', 'How a pilot runs')}</h2>
      <ol class="plan"><li><b>{t('معاينة', 'Survey')}</b><p>{t('نشوف مكان الغاز والمية ولوحة الكهربا، ونحدد عدد الوحدات.', 'We check the gas, water and electrical points and set the number of units.')}</p></li><li><b>{t('تركيب', 'Install')}</b><p>{t('الوحدات بتتركب من غير تكسير، وبتتوصل بشبكة البيت.', 'Units go up without breaking walls and join the home network.')}</p></li><li><b>{t('متابعة', 'Follow up')}</b><p>{t('بنقيس الأداء مع الوقت، ونظبط الحدود على كل بيت.', 'We measure performance over time and tune the limits to each home.')}</p></li></ol>
      <p>{t('الخطوة الجاية عندنا 10 تركيبات تجريبية في بيوت حقيقية.', 'Our next step is ten pilot installations in real homes.')} <Link to="team" class="more">{t('مين ورا WISE', 'Who is behind WISE')}</Link></p>
    </div></section>
  </>;
}
