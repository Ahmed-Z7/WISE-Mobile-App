import { t, num } from '../i18n';
import { Head } from '../ui/Head';

const TOTAL = [[2023, 45435], [2024, 46925], [2025, 51029]];
const ELECTRIC = [[2020, 10576, 20.4], [2021, 10863, 21.1], [2022, 9407, 19.1], [2023, 8346, 18.4], [2024, 8428, 18.0], [2025, 9153, 17.9]];

function Bars({ data, label, note }) {
  const top = Math.max(...data.map(d => d[1]));
  return (
    <figure class="bars">
      <figcaption>{label}</figcaption>
      <div dir="ltr">{data.map(([year, n, share], i) => <div key={year} tabindex="0" class={i === data.length - 1 ? 'now' : ''}><b>{num(n)}</b><i style={{ height: `calc((100% - 30px) * ${n / top})` }} /><span>{year}</span>{share && <em>{share}%</em>}</div>)}</div>
      {note && <p class="fine">{note}</p>}
    </figure>
  );
}

export default function Problem() {
  return <>
    <Head title={t('في 2025 حصلت 51,029 حريقة في مصر.', 'Egypt had 51,029 fires in 2025.')} text={t('أكتر من تلتهم بدأ في مكان المفروض إنه أأمن مكان: البيت.', 'More than a third began in the place that should be safest: a home.')} />
    <section class="wrap">
      <div class="share" role="img" aria-label={t('36.4% من الحرايق في مباني سكنية', '36.4% of fires were in residential buildings')}>
        <div style={{ flexGrow: 364 }} class="on"><b dir="ltr">18,554</b><span>{t('في مباني سكنية، 36.4%', 'in residential buildings, 36.4%')}</span></div>
        <div style={{ flexGrow: 636 }}><b dir="ltr">32,475</b><span>{t('في أماكن تانية', 'everywhere else')}</span></div>
      </div>
      <div class="cols2">
        <Bars data={TOTAL} label={t('عدد الحرايق في السنة', 'Fires per year')} note={t('زيادة 12.3% في سنتين.', 'Up 12.3% in two years.')} />
        <Bars data={ELECTRIC} label={t('حرايق سببها الكهربا، ونسبتها من الكل', 'Fires caused by electricity, and their share of all fires')} note={t('في 2025، حوالي حريقة من كل ست حرايق سببها ماس أو شرر كهربي.', 'In 2025, more than one fire in six came from a short circuit or an electrical spark.')} />
      </div>
      <p class="lives">{t('السنة دي راح فيها 180 شخص، واتصاب 738.', 'That year, 180 people died and 738 were injured.')}</p>
      <p class="fine">{t('المصدر: الجهاز المركزي للتعبئة العامة والإحصاء، التقرير السنوي لحوادث الحريق، 2025 والسنين اللي قبلها.', 'Source: CAPMAS, Annual Report of Fire Accidents in Egypt, 2025 and earlier years.')}</p>
    </section>
    <section class="night band"><div class="wrap">
      <h2 class="big">{t('المشكلة مش في الكهربا ولا في النار. المشكلة إن محدش عرف بدري.', 'The problem is not electricity or fire. It is that nobody knew in time.')}</h2>
      <div class="cols3">
        <div><h3>{t('كل جهاز لوحده', 'Every device alone')}</h3><p>{t('حساس دخان هنا ومفتاح مية هناك، ومفيش حاجة شايفة البيت كله.', 'A smoke alarm here, a water switch there, and nothing that sees the whole home.')}</p></div>
        <div><h3>{t('بينبّه ومابيتصرفش', 'Warns but does not act')}</h3><p>{t('الصفارة بتضرب، بس الغاز لسه شغال لحد ما حد يوصل للمحبس.', 'The alarm rings, but gas keeps flowing until someone reaches the valve.')}</p></div>
        <div><h3>{t('ولو محدش في البيت؟', 'And if nobody is home?')}</h3><p>{t('صفارة في شقة فاضية محدش هيسمعها. لازم حاجة تقفل، وتبعتلك.', 'Nobody hears an alarm in an empty flat. Something has to close the valve and reach you.')}</p></div>
      </div>
    </div></section>
    <section class="wrap"><blockquote>{t('«بنكتشف الحمل الزايد أو تسريب المية بعد ما الضرر يكون حصل.»', '“We only discover electrical overloads or water leaks when the damage is already done.”')}<cite>{t('من كلام الناس اللي قابلناهم، في أكتر من 27 مقابلة', 'From the people we spoke to, across more than 27 interviews')}</cite></blockquote></section>
  </>;
}
