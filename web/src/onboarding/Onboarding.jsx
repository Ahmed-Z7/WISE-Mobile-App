import { useEffect, useRef, useState } from 'preact/hooks';
import { t, useLang, setLang, num } from '../i18n';
import { HouseView, calm } from '../ui/HouseView';
import { Icon } from '../../../src/ui/icons';
import { FILMS, img } from '../media';
import { CostAsk, Saved } from '../ui/CostAsk';
import * as sound from '../sound';
import './onboarding.css';

const BASE = import.meta.env.BASE_URL;
const NIGHT = { gas: 0, fire: 0, water: 0, spark: 0, heat: 0, gasClosed: false, waterClosed: false, units: {}, links: 0, cut: [], spin: true, az: -0.7 };

/** One scene per idea. `beats` advance on their own; the visitor moves between scenes. */
const SCENES = [
  { id: 'milk', tone: 'cream', beats: [0], stage: () => ({ ...NIGHT, view: 'stove', az: -0.95, flame: 1, milk: 0.3, dark: 0 }) },
  { id: 'omraneya', tone: 'black', beats: [0] },
  { id: 'why', tone: 'black', beats: [0, 1900, 1900] },
  {
    id: 'story', tone: 'night', beats: [0, 3600, 3400, 4200, 3600, 1500],
    stage: b => ([
      { ...NIGHT, view: 'stove', az: -0.95, flame: 1, milk: 0.42, dark: 0.35 },
      { ...NIGHT, view: 'stove', az: -0.95, flame: 0.7, milk: 1, dark: 0.4 },
      { ...NIGHT, view: 'stove', az: -0.95, flame: 0, milk: 1, dark: 0.5, gas: 0.35 },
      { ...NIGHT, view: 'kitchen', milk: 1, dark: 0.55, gas: 1 },
      { ...NIGHT, view: 'home', milk: 1, dark: 0.6, gas: 1, spark: 1 },
      { ...NIGHT, view: 'home', milk: 1, dark: 1, gas: 0, fire: 0 },
    ][b]),
  },
  { id: 'cost', tone: 'black', beats: [0] },
  { id: 'numbers', tone: 'cloud', beats: [0] },
  { id: 'meet', tone: 'night', beats: [0], stage: () => ({ ...NIGHT, view: 'home', links: 1 }) },
  {
    id: 'replay', tone: 'night', beats: [0, 3000, 3000, 2600, 3200],
    stage: b => ([
      { ...NIGHT, view: 'stove', az: -0.95, flame: 0, milk: 1, dark: 0.3, gas: 0.3 },
      { ...NIGHT, view: 'kitchen', milk: 1, dark: 0.3, gas: 0.6, units: { gas: 'warning' }, links: 1 },
      { ...NIGHT, view: 'kitchen', milk: 1, dark: 0.3, gas: 0.6, units: { gas: 'danger' }, links: 1, gasClosed: true },
      { ...NIGHT, view: 'home', milk: 1, dark: 0.15, gas: 0.25, units: { gas: 'danger' }, links: 1, gasClosed: true },
      { ...NIGHT, view: 'home', milk: 1, links: 1, gasClosed: true },
    ][b]),
  },
  {
    id: 'units', tone: 'night', beats: [0, 3600, 3600, 3600, 3600],
    stage: b => ({ ...NIGHT, links: 1, view: ['kitchen', 'bathroom', 'living', 'bedroom', 'utility'][b], units: { [['gas', 'water', 'fire', 'temp', 'power'][b]]: 'warning' } }),
  },
  { id: 'brain', tone: 'night', beats: [0], stage: () => ({ ...NIGHT, view: 'hub', links: 1 }) },
  {
    id: 'talk', tone: 'night', beats: [0, 3000, 3400, 3600, 3600],
    stage: b => ([
      { ...NIGHT, links: 1, view: 'home' },
      { ...NIGHT, links: 1, view: 'bathroom', water: 0.6, units: { water: 'danger' } },
      { ...NIGHT, links: 1, view: 'home', water: 0.6, waterClosed: true, units: { water: 'danger', power: 'warning' } },
      { ...NIGHT, links: 1, view: 'home', water: 0.6, waterClosed: true, units: { water: 'danger', power: 'warning' }, cut: ['bathroom'] },
      { ...NIGHT, links: 1, view: 'home', water: 1, waterClosed: true, units: { water: 'danger', power: 'warning' }, cut: ['living', 'kitchen', 'bedroom', 'bathroom', 'utility'] },
    ][b]),
  },
  { id: 'control', tone: 'black', beats: [0] },
  { id: 'ask', tone: 'cloud', beats: [0] },
  { id: 'value', tone: 'night', beats: [0] },
  { id: 'proof', tone: 'black', beats: [0] },
  { id: 'enter', tone: 'night', beats: [0], stage: () => ({ ...NIGHT, view: 'home', links: 1, az: -0.45 }) },
];

const NEXT = {
  milk: () => t('إزاي يعني؟', 'How is that possible?'),
  omraneya: () => t('كان إيه السبب؟', 'What went wrong?'),
  why: () => t('نرجع لكيلو اللبن', 'Back to the milk'),
  story: () => t('والخسارة؟', 'And the damage?'),
  cost: () => t('ده مش بيت واحد', 'It is not just one home'),
  numbers: () => t('طيب والحل؟', 'So what can be done?'),
  meet: () => t('عيد الليلة، بس بوجود WISE', 'Replay that night, with WISE'),
  replay: () => t('الوحدات دي إيه؟', 'What are these units?'),
  units: () => t('ومين بيقرر؟', 'And who decides?'),
  brain: () => t('آمن بس؟', 'Only safe?'),
  talk: () => t('وأنا أتحكم إزاي؟', 'How do I control it?'),
  control: () => t('والسمارت ده بكام؟', 'What does smart cost?'),
  ask: () => t('وWISE؟', 'And WISE?'),
  value: () => t('ده شغال بجد؟', 'Does it really work?'),
  proof: () => t('كمّل', 'Continue'),
  enter: () => t('ادخل الموقع', 'Enter the site'),
};

/** A number that climbs to its value when its scene opens. */
export function Climb({ to, from = 0, ms = 1800 }) {
  const [n, set] = useState(calm() ? to : from);
  useEffect(() => {
    if (calm()) return; let raf; const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms); set(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [to]);
  return <span dir="ltr">{num(Math.round(n))}</span>;
}

/** A tower at night. One window on the seventh floor is awake, then it is not. */
function Tower() {
  const cols = 9, rows = 13, on = i => (i * 7919 + 13) % 11 < 2, hero = 6 * cols + 5;
  return (
    <svg class="tower" viewBox="0 0 360 560" aria-hidden="true">
      <path d="M22 40h316v520H22z" fill="#0A1020" /><path d="M338 40l22 26v494h-22z" fill="#060A15" /><path d="M22 40h316v7H22z" fill="#141D33" />
      {Array.from({ length: cols * rows }, (_, i) => {
        const x = 40 + (i % cols) * 32.5, y = 66 + Math.floor(i / cols) * 37.5;
        return <g key={i}><rect x={x} y={y} width="20" height="23" fill={i === hero ? '#FFC46B' : on(i) ? '#39476A' : '#101930'} class={i === hero ? 'awake' : ''} /><path d={`M${x + 10} ${y}v23M${x} ${y + 11}h20`} stroke="#0A1020" stroke-width="1.6" /></g>;
      })}
    </svg>
  );
}

function Copy({ id, beat, picked, onPick }) {
  switch (id) {
    case 'milk': return <>
      <h1>{t('تعرف إن كيلو لبن ممكن يكلّفك أكتر من 87 ألف جنيه؟', 'Did you know a kilo of milk can cost you more than EGP 87,000?')}</h1>
    </>;
    case 'omraneya': return <>
      <h1>{t('العمرانية، الجيزة. يوليو 2026.', 'Al-Omraneya, Giza. July 2026.')}</h1>
      <p>{t('شقة في أبراج المحمودية ولعت والأسرة جواها. خمسة ماتوا، وطفلة اتصابت.', 'A flat in the Mahmoudiya towers caught fire with a family inside. Five people died and a child was injured.')}</p>
      <p class="quiet">{t('المشروع ده بدأ من سؤال واحد: كان ممكن حد يعرف بدري؟', 'This project began with one question: could someone have known sooner?')}</p>
      <small>{t('إعادة تمثيل بالرسوم، ومش كل تفاصيلها دقيقة. المصدر: اليوم السابع، 9 يوليو 2026. المعاينة الأولية رجّحت تسرب غاز.', 'Animated re-creation; not every detail is accurate. Source: Youm7, 9 July 2026. The first inspection pointed to a likely gas leak.')}</small>
    </>;
    case 'why': return <div class="lines">
      <h1 class={beat >= 0 ? 'in' : ''}>{t('المشكلة عمرها ما كانت الكهربا.', 'The problem was never electricity.')}</h1>
      <h1 class={beat >= 1 ? 'in' : ''}>{t('ولا كانت النار.', 'Nor was it fire.')}</h1>
      <h1 class={beat >= 2 ? 'in' : ''}>{t('المشكلة في الدقايق اللي قبلها، لما الخطر يبدأ ومحدش ياخد باله.', 'It is the minutes before, when danger starts and nobody notices.')}</h1>
    </div>;
    case 'story': return <>
      <h1 key={beat}>{[
        t('أسرة سابت كيلو لبن على النار، ونسيته.', 'A family left a kilo of milk on the stove, and forgot it.'),
        t('اللبن فار، واتدلق على البوتاجاز.', 'The milk boiled over onto the burner.'),
        t('وطفّى النار. بس الغاز فضل شغال.', 'It put the flame out. The gas kept flowing.'),
        t('الغاز ملا الشقة. من غير صوت.', 'Gas filled the flat, without a sound.'),
        t('واحتكاك كهربي بسيط…', 'Then one small electrical spark…'),
        t('والبيت كله ولع.', 'And the whole home was on fire.'),
      ][beat]}</h1>
      <small>{t('مشهد توضيحي', 'Illustrative scene')}</small>
    </>;
    case 'cost': return <>
      <p class="lead">{t('كيلو اللبن كلّفهم', 'That kilo of milk cost them')}</p>
      <p class="giant"><Climb to={87000} ms={2600} /> <span>{t('جنيه', 'EGP')}</span></p>
      <p>{t('أضرار بس، من غير تكلفة التصليح.', 'In damage alone, before any repairs.')}</p>
    </>;
    case 'numbers': return <>
      <h1>{t('51,029 حريقة في مصر في سنة واحدة.', '51,029 fires in Egypt in a single year.')}</h1>
      <Fires />
      <small>{t('المصدر: الجهاز المركزي للتعبئة العامة والإحصاء، تقرير حوادث الحريق 2025', 'Source: CAPMAS, Annual Report of Fire Accidents in Egypt, 2025')}</small>
    </>;
    case 'meet': return <>
      <img class="onb-mark" src={`${BASE}logo.png`} alt="WISE" />
      <h1>{t('بيت يحس بالخطر قبلك، ويتصرف.', 'A home that senses danger before you do, and acts.')}</h1>
      <p>{t('خمس وحدات صغيرة بتراقب الغاز والمية والدخان والحرارة والكهربا، من غير تكسير ولا سلوك جديدة.', 'Five small units watch gas, water, smoke, heat and electricity, with no rebuilding and no rewiring.')}</p>
    </>;
    case 'replay': return <>
      <h1 key={beat}>{[
        t('نفس الليلة. نفس كيلو اللبن.', 'The same night. The same milk.'),
        t('وحدة الغاز بتلقط أول تسريب.', 'The gas unit catches the first trace.'),
        t('وبتقفل المحبس بنفسها.', 'It closes the valve by itself.'),
        t('والموبايل بيقولك فورًا.', 'Your phone tells you at once.'),
        t('وخلصت على كده. لبن على البوتاجاز، وبس.', 'And that is all. Milk on the stove, nothing more.'),
      ][beat]}</h1>
      {beat >= 2 && <p>{t('في تجارب البروتوتايب، الرد كان في أقل من 5 ثواني.', 'In prototype tests, the response took under 5 seconds.')}</p>}
    </>;
    case 'units': return <>
      <h1 key={beat}>{[
        t('الغاز: في المطبخ، بيشم التسريب ويقفل المحبس.', 'Gas: in the kitchen. It smells the leak and closes the valve.'),
        t('المية: في الحمام، بيحس بأول نقطة ويقفل المية.', 'Water: in the bathroom. It feels the first drops and shuts the water.'),
        t('الدخان والنار: بيشوف اللي يبدأ وانت نايم.', 'Smoke and fire: it sees what starts while you sleep.'),
        t('الحرارة: بتعرف إن الأوضة بتسخن زيادة.', 'Temperature: it knows when a room is getting too hot.'),
        t('الكهربا: بتقيس السحب وتنبّهك لو زاد.', 'Electricity: it measures the load and warns you when it climbs.'),
      ][beat]}</h1>
    </>;
    case 'brain': return <>
      <h1>{t('القرار بيتاخد جوه بيتك، مش على الإنترنت.', 'The decision is made inside your home, not on the internet.')}</h1>
      <p>{t('كل الوحدات بتكلم جهاز صغير في البيت. لو النت قطع، البيت برضه بيحمي نفسه، والموبايل بيعرف أول ما النت يرجع.', 'Every unit talks to one small box at home. If the internet drops, the home still protects itself, and your phone catches up when it returns.')}</p>
    </>;
    case 'talk': return <>
      <h1 key={beat}>{[
        t('مش بس آمن. بيتك بقى سمارت.', 'Not only safe. Your home is smart now.'),
        t('مية بتسرّب في الحمام.', 'Water is leaking in the bathroom.'),
        t('وحدة المية بتقفل المحبس، وتكلم وحدة الكهربا.', 'The water unit closes the valve and calls the electricity unit.'),
        t('والكهربا بتتفصل عن الحمام بس.', 'Power goes off in the bathroom only.'),
        t('ولو التسريب كبير، بتتفصل عن الشقة كلها.', 'If the leak is big, it goes off in the whole flat.'),
      ][beat]}</h1>
      <small>{t('مشهد توضيحي', 'Illustrative scene')}</small>
    </>;
    case 'control': return <>
      <h1>{t('والبيت كله في موبايلك.', 'And the whole home is on your phone.')}</h1>
      <p>{t('اقفل الغاز والمية، وتابع النار والحرارة والكهربا، وانت في أي مكان.', 'Close the gas and water, and follow fire, heat and electricity, wherever you are.')}</p>
      <p class="quiet">{t('وقريب: وحدة تتحكم في إضاءة البيت.', 'Coming soon: a unit for the lights.')}</p>
    </>;
    case 'ask': return <CostAsk picked={picked} onPick={onPick} heading="h1" />;
    case 'value': return <>
      <h1>{t('بيتك بقى آمن، وسمارت، من غير ما نكسر حيطة.', 'Your home is safe and smart, without a broken wall.')}</h1>
      <p>{t('أجهزة صغيرة متنقلة، ووفّرنالك:', 'Small portable devices that save you:')}</p>
      <Saved />
    </>;
    case 'proof': return <>
      <h1>{t('ده البروتوتايب، وهو شغال.', 'This is the prototype, running.')}</h1>
      <div class="onb-three">
        {[['oled-warmup', t('بيتعلم هوا البيت', 'Learning the normal air')], ['oled-safe', t('كله تمام', 'All clear')], ['oled-danger', t('لقط الغاز وقفل المحبس', 'Gas found, valve closed')]].map(([f, c]) => <figure key={f}><img src={`${BASE}img/${f}.webp`} alt="" /><figcaption>{c}</figcaption></figure>)}
      </div>
      <p>{t('الأول على مستوى الجمهورية وأحسن كود في مسابقة Next Era، والتالت في E-gnite من جامعة النيل.', 'First place nationwide and Best Coding Award at Next Era, and third at Nile University’s E-gnite.')}</p>
    </>;
    default: return <>
      <h1>{t('اتفضل، البيت بيتك.', 'Come in. Make yourself at home.')}</h1>
      <p>{t('شوف البيت من جوه، وجرّب تعمل تسريب غاز بنفسك، واعرف كل قطعة شغالة إزاي.', 'Look around the house, trigger a gas leak yourself, and see how every part works.')}</p>
    </>;
  }
}

/** Each square is a hundred fires; the blue ones started in homes. */
function Fires() {
  const total = 510, homes = 186;
  return <>
    <div class="fires" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} class={i < homes ? 'home' : ''} style={{ '--i': i }} />)}</div>
    <p class="fires-key"><b>{t('18,554 منهم في مباني سكنية.', '18,554 of them in residential buildings.')}</b> {t('كل مربع يساوي 100 حريقة، والأزرق هو البيوت.', 'Each square is 100 fires; blue ones were homes.')}</p>
  </>;
}

export default function Onboarding({ onDone }) {
  const lang = useLang();
  const [at, setAt] = useState(0), [beat, setBeat] = useState(0), [quiet, setQuiet] = useState(false), [pour, setPour] = useState(false), [leaving, setLeaving] = useState(false), [ended, setEnded] = useState(false), [picked, setPicked] = useState(null);
  const house = useRef(), film = useRef(), scene = SCENES[at], last = scene.beats.length - 1;
  const [stage, setStage] = useState(() => SCENES[0].stage(0));

  useEffect(() => { if (scene.stage) setStage(scene.stage(beat)); }, [at, beat]);
  // Beats play by themselves; with reduced motion they still advance, only without movement.
  useEffect(() => { if (beat >= last) return; const id = setTimeout(() => setBeat(b => b + 1), scene.beats[beat + 1]); return () => clearTimeout(id); }, [at, beat]);
  useEffect(() => {
    sound.bed('boil', scene.id === 'story' && beat < 2);
    sound.bed('gas', (scene.id === 'story' && beat >= 2 && beat < 5) || (scene.id === 'replay' && beat < 2));
    if (scene.id === 'story' && beat === 4) sound.spark();
    if (scene.id === 'story' && beat === 5) { sound.thud(); house.current?.boom(); }
    if ((scene.id === 'replay' || scene.id === 'talk') && beat === 1) sound.alarm();
    if (scene.id === 'replay' && beat === 4) sound.good();
  }, [at, beat]);
  useEffect(() => () => sound.hush(), []);

  const leave = () => { sound.hush(); setLeaving(true); setTimeout(onDone, calm() ? 0 : 520); };
  const jump = i => { setEnded(false); setBeat(0); setAt(i); };
  const next = () => {
    sound.unlock(); sound.tap();
    if (pour || leaving) return;
    if (beat < last) return setBeat(b => b + 1);
    if (scene.id === 'ask' && picked === null) return setPicked(-1);
    if (at === SCENES.length - 1) return leave();
    if (at === 0 && !calm()) { setStage(s => ({ ...s, milk: 1 })); setPour(true); setTimeout(() => jump(1), 1500); setTimeout(() => setPour(false), 2700); return; }
    jump(at + 1);
  };
  const back = () => { if (pour) return; if (at > 0) jump(at - 1); };
  useEffect(() => {
    const key = e => {
      if (e.key === 'Escape') return leave();
      if (e.target.closest?.('button') && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const fwd = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight', bwd = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === fwd || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); } else if (e.key === bwd) back();
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  });

  return (
    <div class={`onb tone-${scene.tone} at-${scene.id} ${leaving ? 'leaving' : ''} ${scene.id === 'story' && beat === 5 ? 'burnt' : ''}`}>
      <div class={`onb-stage ${scene.stage ? 'on' : ''}`}>
        <HouseView scene={stage} onReady={h => { house.current = h; }} label={t('نموذج ثلاثي الأبعاد لبيت WISE', 'A 3D model of the WISE home')} />
      </div>
      {scene.id === 'omraneya' && (FILMS.omraneya
        ? <div class="onb-film"><video ref={film} src={FILMS.omraneya.src} poster={FILMS.omraneya.poster} autoplay={!calm()} controls={calm()} muted playsinline onEnded={() => setEnded(true)} onPlay={() => setEnded(false)} />
          {ended && <button type="button" onClick={() => film.current.play()}><Icon name="RotateCcw" size={18} />{t('شوفه تاني', 'Watch again')}</button>}</div>
        : <Tower />)}
      {pour && <div class="pour" aria-hidden="true"><svg viewBox="0 0 1200 160" preserveAspectRatio="none"><path d="M0 160V70c70-60 130-50 190 0s120 60 190 6 130-70 210-10 120 60 200 0 130-54 200 6 130 40 210-12v100z" /></svg></div>}

      {scene.id === 'control' && <img class="onb-phone" src={img('app-home')} alt="" />}
      {scene.id === 'talk' && beat >= 3 && <div class="push" key={beat}><Icon name="BellRing" size={22} /><div><b>{t('تسريب مية في الحمام', 'Water leak in the bathroom')}</b><span>{beat === 3 ? t('المحبس اتقفل، والكهربا اتفصلت عن الحمام', 'Valve closed, bathroom power off') : t('المحبس اتقفل، والكهربا اتفصلت عن الشقة', 'Valve closed, power off in the flat')}</span></div></div>}

      <header class="onb-top">
        <img src={`${BASE}logo.png`} alt="WISE" />
        <div>
          <button type="button" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'English' : 'عربي'}</button>
          <button type="button" class="icon" aria-label={quiet ? t('شغّل الصوت', 'Sound on') : t('اكتم الصوت', 'Mute')} onClick={() => { sound.unlock(); sound.mute(!quiet); setQuiet(!quiet); }}><Icon name={quiet ? 'VolumeX' : 'Volume2'} size={20} /></button>
          <button type="button" onClick={leave}>{t('تخطي', 'Skip')}</button>
        </div>
      </header>
      <main class="onb-copy" key={scene.id} aria-live="polite"><Copy id={scene.id} beat={beat} picked={picked} onPick={i => { sound.unlock(); sound.tap(); setPicked(i); }} /></main>
      {scene.id === 'replay' && beat >= 3 && <div class={`push ${beat >= 4 ? 'done' : ''}`}><Icon name={beat >= 4 ? 'ShieldCheck' : 'BellRing'} size={22} /><div><b>{beat >= 4 ? t('البيت أمان', 'All safe at home') : t('تسريب غاز في المطبخ', 'Gas leak in the kitchen')}</b><span>{beat >= 4 ? t('الغاز رجع لمعدله الطبيعي', 'Gas is back to normal') : t('المحبس اتقفل', 'The valve is closed')}</span></div></div>}
      <footer class="onb-foot">
        <button type="button" class="onb-back" onClick={back} disabled={!at}>{t('رجوع', 'Back')}</button>
        <div class="onb-dots" role="progressbar" aria-valuemin="1" aria-valuemax={SCENES.length} aria-valuenow={at + 1}>{SCENES.map((s, i) => <i key={s.id} class={i < at ? 'was' : i === at ? 'is' : ''} />)}</div>
        <button type="button" class="onb-next" onClick={next}>{scene.id === 'ask' && picked === null ? t('قولي الرقم', 'Tell me') : NEXT[scene.id]()}</button>
      </footer>
    </div>
  );
}
