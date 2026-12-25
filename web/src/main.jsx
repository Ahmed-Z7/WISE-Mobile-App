import { render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import '@fontsource-variable/sora';
import '@fontsource-variable/inter';
import './site.css';
import { t, useLang, setLang, recall, remember } from './i18n';
import { Link, useRoute, go } from './router';
import { PAGES, GROUPS } from './pages';
import { Icon } from '../../src/ui/icons';
import Onboarding from './onboarding/Onboarding';
import { Tour, TourOffer } from './tour/Tour';
import { Jump } from './ui/Jump';

const BASE = import.meta.env.BASE_URL, SEEN = 'wise.site.seen';

/** The five groups in the top bar. One opens at a time; Escape, a choice or a tap elsewhere closes it. */
function Groups({ at }) {
  const [open, setOpen] = useState(null), nav = useRef();
  useEffect(() => setOpen(null), [at]);
  useEffect(() => {
    if (!open) return;
    const out = e => { if (!nav.current.contains(e.target)) setOpen(null); };
    const esc = e => { if (e.key === 'Escape') { nav.current.querySelector('[aria-expanded=true]')?.focus(); setOpen(null); } };
    addEventListener('pointerdown', out); addEventListener('focusin', out); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', out); removeEventListener('focusin', out); removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <nav ref={nav} aria-label={t('صفحات الموقع', 'Site pages')}>{GROUPS.map(g => <div key={g.id} class={open === g.id ? 'open' : ''}>
      <button type="button" class={g.pages.some(p => p.id === at) ? 'here' : ''} aria-expanded={open === g.id} aria-controls={`group-${g.id}`} onClick={() => setOpen(open === g.id ? null : g.id)}>{g.name()}<Icon name="ChevronDown" size={16} /></button>
      <ul id={`group-${g.id}`} hidden={open !== g.id}>{g.pages.map(p => <li key={p.id}><Link to={p.id} aria-current={at === p.id ? 'page' : undefined} onClick={() => setOpen(null)}><b>{p.name()}</b><span>{p.about()}</span></Link></li>)}</ul>
    </div>)}</nav>
  );
}

function Header({ at, onReplay, onTour }) {
  const lang = useLang(), [open, setOpen] = useState(false), button = useRef();
  useEffect(() => {
    document.body.classList.toggle('locked', open);
    const esc = e => { if (e.key === 'Escape' && open) { setOpen(false); button.current.focus(); } };
    addEventListener('keydown', esc); return () => { removeEventListener('keydown', esc); document.body.classList.remove('locked'); };
  }, [open]);
  return <>
    <header class="bar">
      <Link to="home" class="bar-logo" onClick={() => setOpen(false)}><img src={`${BASE}logo.png`} alt="WISE" /></Link>
      <Groups at={at} />
      <div class="bar-end">
        <button type="button" class="tour-go" onClick={() => { setOpen(false); onTour(); }}><Icon name="MapPin" size={18} />{t('جولة', 'Tour')}</button>
        <button type="button" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'English' : 'عربي'}</button>
        <button type="button" ref={button} class={`panes ${open ? 'open' : ''}`} aria-expanded={open} aria-controls="all-pages" aria-label={open ? t('اقفل القايمة', 'Close menu') : t('كل الصفحات', 'All pages')} onClick={() => setOpen(!open)}><i /><i /><i /><i /></button>
      </div>
    </header>
    <div id="all-pages" class={`menu ${open ? 'open' : ''}`} inert={!open}>
      <Link to="home" class="menu-home" aria-current={at === 'home' ? 'page' : undefined} onClick={() => setOpen(false)}>{t('الرئيسية', 'Home')}</Link>
      <div class="menu-groups">{GROUPS.map(g => <section key={g.id}><h2>{g.name()}</h2><ul>{g.pages.map(p => <li key={p.id}><Link to={p.id} aria-current={at === p.id ? 'page' : undefined} onClick={() => setOpen(false)}><b>{p.name()}</b><span>{p.about()}</span></Link></li>)}</ul></section>)}</div>
      <button type="button" class="btn ghost" onClick={() => { setOpen(false); onReplay(); }}><Icon name="Play" size={18} />{t('شوف الحكاية من الأول', 'Watch the story again')}</button>
    </div>
  </>;
}

function Footer({ onReplay, onTour }) {
  return (
    <footer class="foot">
      <img src={`${BASE}logo.png`} alt="WISE" />
      <p>{t('نظام أمان ذكي للبيت، من تصميم وتنفيذ مي محمد.', 'A smart safety system for the home, designed and built by Mai Mohamed.')}</p>
      <ul>{PAGES.map(p => <li key={p.id}><Link to={p.id}>{p.name()}</Link></li>)}<li><button type="button" onClick={onReplay}>{t('الحكاية من الأول', 'The opening story')}</button></li><li><button type="button" onClick={onTour}>{t('جولة في الموقع', 'Site tour')}</button></li></ul>
      <p class="fine">{t('البيت اللي في الموقع تجريبي، ومش متوصل بأي بيت حقيقي. WISE بيساعدك تتصرف بدري، ومش بديل عن الدفاع المدني (180) ولا طوارئ الغاز (129).', 'The home on this site is a demo and is not connected to any real house. WISE helps you act early; it does not replace Civil Defence (180) or Gas Emergency (129).')}</p>
    </footer>
  );
}

function Site() {
  const id = useRoute(), lang = useLang();
  const [intro, setIntro] = useState(() => id === 'home' || new URLSearchParams(location.search).has('intro')); // the story opens the site, every visit
  const [tour, setTour] = useState(null); // null, 'offer' or 'on'
  const i = PAGES.findIndex(p => p.id === id), page = PAGES[i] || PAGES[0], next = PAGES[(Math.max(i, 0) + 1) % PAGES.length], first = useRef(true);
  useLayoutEffect(() => { scrollTo(0, 0); if (first.current) { first.current = false; return; } document.getElementById('main')?.focus({ preventScroll: true }); }, [id]);
  useEffect(() => { document.title = page.id === 'home' ? t('WISE · بيت يحس بالخطر قبلك', 'WISE · A home that senses danger first') : `${page.name()} · WISE`; }, [id, lang]);
  const replay = () => { setTour(null); go('home'); setIntro(true); }, start = () => setTour('on');
  if (intro) return <Onboarding onDone={() => { setIntro(false); if (!recall(SEEN)) setTour('offer'); remember(SEEN, '1'); scrollTo(0, 0); }} />;
  const View = page.view;
  return <>
    <a class="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main').focus(); }}>{t('روح للمحتوى', 'Skip to content')}</a>
    <Header at={page.id} onReplay={replay} onTour={start} />
    <main id="main" tabindex="-1" key={page.id} class={`page page-${page.id}`}><View onReplay={replay} />
      <Link to={next.id} class="next"><span>{t('الصفحة اللي بعدها', 'Next page')}</span><b>{next.name()}</b><em>{next.about()}</em></Link>
    </main>
    <Footer onReplay={replay} onTour={start} />
    {!tour && <Jump page={page.id} />}
    {tour === 'offer' && <TourOffer onYes={start} onNo={() => setTour(null)} />}
    {tour === 'on' && <Tour page={page.id} onEnd={() => setTour(null)} />}
  </>;
}
render(<Site />, document.getElementById('root'));
