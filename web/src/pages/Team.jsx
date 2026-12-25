import { t } from '../i18n';
import { Film } from '../ui/Film';
import { FILMS } from '../media';
import { Head } from '../ui/Head';
import { Link } from '../router';

export default function Team() {
  return <>
    <Head title={t('اتنين، وسؤال واحد.', 'Two people, one question.')} text={t('كان ممكن حد يعرف بدري؟ من السؤال ده بدأ WISE.', 'Could someone have known sooner? WISE began there.')} />
    <section class="wrap split">
      <Film film={FILMS.mai} title={t('مي محمد بتقدّم WISE', 'Mai Mohamed presents WISE')} length="1:01" />
      <div class="people"><div><h2>{t('مي محمد', 'Mai Mohamed')}</h2><p>{t('صاحبة المشروع', 'Project owner')}</p></div><div><h2>{t('أحمد علي', 'Ahmed Ali')}</h2><p>{t('شريك في الفريق', 'Team member')}</p></div></div>
    </section>
    <section class="night band"><div class="wrap"><h2 class="big">{t('بيت أمان مش رفاهية.', 'A safe home is not a luxury.')}</h2><p>{t('لو عندك مبنى تحب نجرب فيه، أو بتشتغل في السلامة أو الغاز أو الكهربا وعندك ملاحظة، كلامك هيفرق.', 'If you have a building where we could run a pilot, or you work in safety, gas or electricity and have a note for us, it will make a difference.')}</p><div class="row"><Link to="business" class="btn">{t('شوف التجربة بتمشي إزاي', 'See how a pilot runs')}</Link><Link to="app" class="btn ghost">{t('نزّل التطبيق', 'Get the app')}</Link></div></div></section>
  </>;
}
