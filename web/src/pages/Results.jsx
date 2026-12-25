import { useEffect, useRef, useState } from 'preact/hooks';
import { t, num } from '../i18n';
import { Head } from '../ui/Head';

/** Five panes, five seconds: how long the prototype had to answer. */
function Five() {
  const [ms, setMs] = useState(null), raf = useRef();
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const run = () => { const t0 = performance.now(); const step = n => { const d = Math.min(5000, n - t0); setMs(d); if (d < 5000) raf.current = requestAnimationFrame(step); }; cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(step); };
  return (
    <div class="five">
      <div dir="ltr" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ '--k': Math.min(1, Math.max(0, (ms ?? 0) / 1000 - i)) }} />)}</div>
      <button type="button" class="btn" onClick={run}>{ms == null ? t('عدّ الخمس ثواني', 'Count the five seconds') : ms < 5000 ? <span dir="ltr">{num(ms / 1000, 1)} s</span> : t('خلصت. عدّ تاني', 'Done. Count again')}</button>
    </div>
  );
}

export default function Results() {
  return <>
    <Head title={t('الرد كان أسرع من خمس ثواني.', 'It answered in under five seconds.')} text={t('دي أقصى مدة من لحظة ما الوحدة تلقط الخطر لحد ما ترد، في تجارب الفريق على البروتوتايب.', 'That is the longest it took from sensing danger to responding, in the team’s own prototype tests.')}><Five /></Head>
    <section class="wrap facts">
      <div><b dir="ltr">20</b><h2>{t('تجربة', 'trials')}</h2><p>{t('عملناها بإيدينا على البروتوتايب.', 'Run by the team on the prototype.')}</p></div>
      <div><b dir="ltr">0</b><h2>{t('إنذار كاذب', 'false alarms')}</h2><p>{t('ولا مرة ضرب من غير سبب في التجارب دي.', 'It never sounded without cause during these trials.')}</p></div>
      <div><b dir="ltr">97%</b><h2>{t('نجاح القفل', 'actuator success')}</h2><p>{t('الموتور لف وقفل زي ما اتطلب منه.', 'The motor turned and closed as commanded.')}</p></div>
      <div><b dir="ltr">100%</b><h2>{t('وصول الرسايل', 'messages delivered')}</h2><p>{t('كل تنبيه اتبعت، وصل.', 'Every alert that was sent arrived.')}</p></div>
    </section>
    <section class="night band"><div class="wrap split">
      <h2 class="big">{t('الأرقام دي بداية، مش شهادة.', 'These numbers are a start, not a certificate.')}</h2>
      <div><p>{t('عشرين تجربة على ترابيزة مش زي سنة في بيت. قبل ما نقول إن WISE جاهز لبيتك، لسه محتاجين:', 'Twenty trials on a bench are not a year in a home. Before we call WISE ready for yours, we still need:')}</p>
        <ul class="ticks"><li>{t('تجارب محكومة بأجهزة قياس معايرة وتركيزات غاز معروفة', 'Controlled tests with calibrated instruments and known gas concentrations')}</li><li>{t('تركيب في بيوت حقيقية لفترة طويلة', 'Long installations in real homes')}</li><li>{t('محبس غاز معتمد مكان الموتور التجريبي', 'A certified gas valve in place of the test motor')}</li><li>{t('مراجعة وشهادات سلامة من جهة مستقلة', 'Independent safety review and certification')}</li></ul></div>
    </div></section>
  </>;
}
