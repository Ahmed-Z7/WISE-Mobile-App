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
import { PAGES } from './pages';
import { Icon } from '../../src/ui/icons';
import Onboarding from './onboarding/Onboarding';

const BASE = import.meta.env.BASE_URL, SEEN = 'wise.site.seen';
const BAR = ['problem', 'how', 'house', 'prototype', 'dashboard', 'team'];

function Header({ at, onReplay }) {
  const lang = useLang(), [open, setOpen] = useState(false), button = useRef();
  useEffect(() => {
    document.body.classList.toggle('locked', open);
    const esc = e => { if (e.key === 'Escape' && open) { setOpen(false); button.current.focus(); } };
    addEventListener('keydown', esc); return () => { removeEventListener('keydown', esc); document.body.classList.remove('locked'); };
  }, [open]);
  return <>
    <header class="bar">
      <Link to="home" class="bar-logo" onClick={() => setOpen(false)}><img src={`${BASE}logo.png`} alt="WISE" /></Link>
      <nav aria-label={t('الصفحات الأساسية', 'Main pages')}>{PAGES.filter(p => BAR.includes(p.id)).map(p => <Link key={p.id} to={p.id} aria-current={at === p.id ? 'page' : undefined}>{p.name()}</Link>)}</nav>
      <div class="bar-end">
        <button type="button" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'English' : 'عربي'}</button>
        <button type="button" ref={button} class={`panes ${open ? 'open' : ''}`} aria-expanded={open} aria-controls="all-pages" aria-label={open ? t('اقفل القايمة', 'Close menu') : t('كل الصفحات', 'All pages')} onClick={() => setOpen(!open)}><i /><i /><i /><i /></button>
      </div>
    </header>
    <div id="all-pages" class={`menu ${open ? 'open' : ''}`} inert={!open}>
      <ul>{PAGES.map(p => <li key={p.id}><Link to={p.id} aria-current={at === p.id ? 'page' : undefined} onClick={() => setOpen(false)}><b>{p.name()}</b><span>{p.about()}</span></Link></li>)}</ul>
      <button type="button" class="btn ghost" onClick={() => { setOpen(false); onReplay(); }}><Icon name="Play" size={18} />{t('شوف الحكاية من الأول', 'Watch the story again')}</button>
    </div>
  </>;
}

function Footer({ onReplay }) {
  return (
    <footer class="foot">
      <img src={`${BASE}logo.png`} alt="WISE" />
      <p>{t('نظام أمان ذكي للبيت، من تصميم وتنفيذ مي محمد وأحمد علي.', 'A smart safety system for the home, designed and built by Mai Mohamed and Ahmed Ali.')}</p>
      <ul>{PAGES.map(p => <li key={p.id}><Link to={p.id}>{p.name()}</Link></li>)}<li><button type="button" onClick={onReplay}>{t('الحكاية من الأول', 'The opening story')}</button></li></ul>
      <p class="fine">{t('البيت اللي في الموقع تجريبي، ومش متوصل بأي بيت حقيقي. WISE بيساعدك تتصرف بدري، ومش بديل عن الدفاع المدني (180) ولا طوارئ الغاز (129).', 'The home on this site is a demo and is not connected to any real house. WISE helps you act early; it does not replace Civil Defence (180) or Gas Emergency (129).')}</p>
    </footer>
  );
}

function Site() {
  const id = useRoute(), lang = useLang();
  const [intro, setIntro] = useState(() => new URLSearchParams(location.search).has('intro') || (id === 'home' && !recall(SEEN)));
  const i = PAGES.findIndex(p => p.id === id), page = PAGES[i] || PAGES[0], next = PAGES[(Math.max(i, 0) + 1) % PAGES.length], first = useRef(true);
  useLayoutEffect(() => { scrollTo(0, 0); if (first.current) { first.current = false; return; } document.getElementById('main')?.focus({ preventScroll: true }); }, [id]);
  useEffect(() => { document.title = page.id === 'home' ? t('WISE · بيت يحس بالخطر قبلك', 'WISE · A home that senses danger first') : `${page.name()} · WISE`; }, [id, lang]);
  const replay = () => { go('home'); setIntro(true); };
  if (intro) return <Onboarding onDone={() => { remember(SEEN, '1'); setIntro(false); scrollTo(0, 0); }} />;
  const View = page.view;
  return <>
    <a class="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main').focus(); }}>{t('روح للمحتوى', 'Skip to content')}</a>
    <Header at={page.id} onReplay={replay} />
    <main id="main" tabindex="-1" key={page.id} class={`page page-${page.id}`}><View onReplay={replay} />
      <Link to={next.id} class="next"><span>{t('الصفحة اللي بعدها', 'Next page')}</span><b>{next.name()}</b><em>{next.about()}</em></Link>
    </main>
    <Footer onReplay={replay} />
  </>;
}
render(<Site />, document.getElementById('root'));
