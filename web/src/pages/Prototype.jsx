import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n';
import { Head } from '../ui/Head';
import { Film } from '../ui/Film';
import { FILMS, img } from '../media';
import { calm } from '../ui/HouseView';
import { Link } from '../router';
import { Icon } from '../../../src/ui/icons';

// x, y in percent of the photo.
const BOARD = {
  gas: { photo: 'gas', name: () => t('وحدة الغاز', 'Gas unit'), parts: [
    [21, 67, () => t('حساس الغاز MQ-2', 'MQ-2 gas sensor'), () => t('العلبة المعدن دي بتشم الغاز والدخان. جواها سطح بيسخن، ومقاومته بتتغير لما الغاز يلمسه.', 'This metal can smells gas and smoke. A heated surface inside changes its resistance when gas touches it.')],
    [29, 27, () => t('المخ: ESP32', 'The brain: ESP32'), () => t('كمبيوتر صغير بيقرا الحساس، ويقارن بالطبيعي، ويبعت على الواي فاي.', 'A tiny computer that reads the sensor, compares it to normal and sends the result over Wi-Fi.')],
    [73, 33, () => t('الشاشة', 'The screen'), () => t('بتكتب حالة الوحدة والقراية: WARMUP ثم SAFE، ولو فيه خطر DANGER.', 'It shows the state and the reading: WARMUP, then SAFE, or DANGER when something is wrong.')],
    [55, 9, () => t('الصفارة', 'The buzzer'), () => t('بتضرب في المكان نفسه، حتى لو موبايلك بعيد.', 'It sounds on the spot, even when your phone is far away.')],
    [74, 8, () => t('الريلاي', 'The relay'), () => t('مفتاح كهربي الوحدة بتفتحه وتقفله، علشان تفصل حاجة أكبر منها.', 'An electric switch the unit controls, so it can cut something much bigger than itself.')],
    [36, 4, () => t('اللمبات', 'The lights'), () => t('لون لكل حالة، علشان تعرف من بعيد من غير ما تقرا.', 'A colour for each state, so you can tell from across the room.')],
    [88, 37, () => t('مخرج المحبس', 'Valve output'), () => t('هنا بيتوصل الموتور اللي بيلف المحبس.', 'The motor that turns the valve connects here.')],
  ] },
  water: { photo: 'water', name: () => t('وحدة المية', 'Water unit'), parts: [
    [88, 80, () => t('مجس المية', 'The water probe'), () => t('طرفين على الأرض. المية بتوصل بينهم، فالوحدة بتعرف إن فيه تسريب.', 'Two legs on the floor. Water bridges them, and the unit knows there is a leak.')],
    [30, 19, () => t('المخ: ESP32', 'The brain: ESP32'), () => t('بيدي المجس نبضة ويقرا الرد. وأول 10 ثواني بيتعلم فيهم شكل الأرض الناشفة.', 'It pulses the probe and reads the answer. The first 10 seconds teach it what dry looks like.')],
    [22, 54, () => t('الشاشة', 'The screen'), () => t('بتوضح الحالة والقراية في نفس اللحظة.', 'It shows the state and the reading live.')],
    [66, 53, () => t('الريلاي', 'The relay'), () => t('بيفصل اللي متوصل عليه وقت الخطر، زي طلمبة المية.', 'It cuts whatever is wired to it in danger, such as a water pump.')],
    [24, 74, () => t('أطراف التوصيل', 'Terminals'), () => t('مكان توصيل الكهربا والموتور من غير لحام.', 'Power and the motor connect here without soldering.')],
  ] },
  gateway: { photo: 'gateway', name: () => t('الجهاز الرئيسي', 'Gateway'), parts: [
    [29, 34, () => t('المعالج', 'The processor'), () => t('بيستقبل كل الوحدات مع بعض، وياخد القرار جوه البيت.', 'It listens to every unit at once and decides inside the home.')],
    [79, 22, () => t('منفذ الشبكة', 'Network port'), () => t('توصيلة سلك لراوتر البيت، ومتاح كمان الواي فاي.', 'A wired link to the home router; Wi-Fi works too.')],
    [30, 6, () => t('أطراف التحكم', 'Control pins'), () => t('مكان لتوصيل حاجات تانية في المستقبل.', 'Room to connect more in the future.')],
  ] },
};
const STATES = [
  ['oled-warmup', 'WARMUP', () => t('أول ما تشتغل، الحساس بيسخن وبيتعلم الهوا الطبيعي في المكان.', 'On start, the sensor warms up and learns the normal air around it.')],
  ['oled-safe', 'SAFE', () => t('القراية قريبة من الطبيعي. الوحدة بتبص وساكتة.', 'The reading is close to normal. The unit watches quietly.')],
  ['oled-danger', 'DANGER', () => t('قرّبنا غاز. القراية نطت، والصفارة ضربت.', 'We brought gas close. The reading jumped and the buzzer sounded.')],
  ['servo', () => t('والمحبس بيلف', 'The valve turns'), () => t('الموتور ده في البروتوتايب مكان المحبس، وبيلف 90 درجة ويقفل.', 'In the prototype this motor stands in for the valve. It turns 90 degrees and closes.')],
];

export default function Prototype() {
  const [board, setBoard] = useState('gas'), [at, setAt] = useState(0), [auto, setAuto] = useState(!calm());
  const B = BOARD[board], part = B.parts[at];
  // Tours the parts by itself until the visitor takes over.
  useEffect(() => { if (!auto) return; const id = setTimeout(() => setAt(i => (i + 1) % B.parts.length), 4200); return () => clearTimeout(id); }, [auto, at, board]);
  const pick = i => { setAuto(false); setAt(i); };
  return <>
    <Head title={t('دي الوحدة، قطعة قطعة.', 'The unit, part by part.')} text={t('كل نقطة على الصورة بتشرح جزء. دوس على اللي يعجبك.', 'Every point on the photo explains a part. Tap any of them.')} />
    <section class="wrap">
      <div class="tabs" role="tablist">{Object.entries(BOARD).map(([id, b]) => <button key={id} type="button" role="tab" aria-selected={board === id} onClick={() => { setBoard(id); setAt(0); }}>{b.name()}</button>)}</div>
      <div class="bench">
        <div class="bench-photo" dir="ltr" key={board}>
          <img src={img(B.photo)} alt={B.name()} />
          <span class="lens" style={{ left: `${part[0]}%`, top: `${part[1]}%` }} aria-hidden="true" />
          {B.parts.map(([x, y, name], i) => <button key={i} type="button" class={i === at ? 'on' : ''} style={{ left: `${x}%`, top: `${y}%` }} aria-label={name()} aria-pressed={i === at} onClick={() => pick(i)}><i /></button>)}
        </div>
        <div class="bench-list">
          <div class="bench-now" key={board + at} aria-live={auto ? 'off' : 'polite'}><h2>{part[2]()}</h2><p>{part[3]()}</p></div>
          <ul>{B.parts.map(([, , name], i) => <li key={i}><button type="button" aria-pressed={i === at} onClick={() => pick(i)}>{name()}</button></li>)}</ul>
          <button type="button" class="more" onClick={() => setAuto(!auto)}>{auto ? t('وقّف الجولة', 'Pause the tour') : t('كمّل الجولة لوحدها', 'Play the tour')}</button>
        </div>
      </div>
      <div class="others">{['smoke', 'pair-a', 'pair-b'].map(p => <img key={p} src={img(p)} alt="" loading="lazy" />)}<p>{t('والتلاتة الباقيين: الدخان والنار، الحرارة، والكهربا. نفس اللوحة ونفس الطريقة، والحساس بس هو اللي بيختلف.', 'The other three: smoke and fire, temperature, and electricity. Same board, same method; only the sensor changes.')}</p></div>
    </section>

    <section class="night band"><div class="wrap">
      <h2>{t('شوفها وهي بتلقط الغاز.', 'Watch it catch gas.')}</h2>
      <p>{t('اللقطات دي من تصوير البروتوتايب الحقيقي.', 'These frames come from footage of the real prototype.')}</p>
      <ol class="states">{STATES.map(([f, name, text]) => <li key={f}><img src={img(f)} alt="" loading="lazy" /><h3>{typeof name === 'string' ? <span dir="ltr">{name}</span> : name()}</h3><p>{text()}</p></li>)}</ol>
    </div></section>

    <section class="wrap split">
      <Film film={FILMS.prototype} title={t('البروتوتايب بالكامل، بصوت مي', 'The full prototype, narrated by Mai')} length="2:11" />
      <div><h2>{t('الشرح كله في دقيقتين.', 'The whole explanation in two minutes.')}</h2><p>{t('إزاي الوحدة بتبدأ، وبتعمل إيه لما تلقط غاز، وإزاي وحدة الكهربا بتقيس التيار، وكل ده بيوصل للموبايل إزاي. في الفيلم، وحدة الكهربا متجربة بحمل متحكم فيه مش بجهاز بيت حقيقي.', 'How a unit starts, what it does when it finds gas, how the electrical unit measures current, and how it all reaches the phone. In the film, the electrical unit is shown with a controlled test signal, not a real appliance.')}</p>
        <Link to="house" class="more"><Icon name="House" size={18} />{t('شوف كل وحدة في مكانها في البيت', 'See each unit in its place at home')}</Link></div>
    </section>
  </>;
}
