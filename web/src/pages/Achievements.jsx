import { t } from '../i18n';
import { Head } from '../ui/Head';
import { Icon } from '../../../src/ui/icons';

export default function Achievements() {
  return <>
    <Head title={t('الأول على مستوى الجمهورية.', 'First place, nationwide.')} text={t('WISE اتعرض قدام لجان تحكيم، ودي النتيجة لحد دلوقتي.', 'WISE has stood in front of judges. This is where it landed so far.')} />
    <section class="wrap podium">
      <article class="first"><Icon name="Trophy" size={46} /><h2 dir="ltr">Next Era</h2><p>{t('مسابقة شركة', 'A competition by')} <span dir="ltr">Techvers</span></p>
        <ul><li><b>{t('المركز الأول', 'First place')}</b><span>{t('على مستوى الجمهورية', 'nationwide')}</span></li><li><b dir="ltr">Best Coding Award</b><span>{t('جايزة أحسن كود', 'for the best code')}</span></li><li><b>{t('تدريب أسبوعين', 'Two-week internship')}</b><span>{t('جوه الشركة', 'at the company')}</span></li></ul></article>
      <article><Icon name="Medal" size={40} /><b>{t('المركز التالت', 'Third place')}</b><h2 dir="ltr">E-gnite</h2><p>{t('مسابقة جامعة النيل، وجايزة 10,000 جنيه.', 'Nile University’s competition, with an EGP 10,000 prize.')}</p></article>
      <article><Icon name="FlaskConical" size={40} /><b>{t('مشروع بحثي', 'Research project')}</b><h2 dir="ltr">ISEF · EBED</h2><p>{t('مشارك في فئة الأنظمة المدمجة.', 'Entered in the Embedded Systems category.')}</p></article>
    </section>
    <section class="night band"><div class="wrap"><h2 class="big">{t('وأهم من الجوايز: أكتر من 27 مقابلة مع ناس عندهم نفس المشكلة.', 'What matters more than the awards: over 27 interviews with people who live with this problem.')}</h2><p>{t('منهم أكتر من 15 طلبوا يبقوا على قايمة أول ناس تجرب WISE.', 'More than 15 of them asked to be among the first to try WISE.')}</p></div></section>
  </>;
}
