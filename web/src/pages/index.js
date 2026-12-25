// Every page of the site, in reading order. The menu, the footer and the "next page" link all follow this list.
import { t } from '../i18n';
import Home from './Home'; import Problem from './Problem'; import How from './How'; import Smart from './Smart'; import House from './House';
import Prototype from './Prototype'; import Technology from './Technology'; import Dashboard from './Dashboard'; import Activity from './Activity';
import Insights from './Insights'; import Emergency from './Emergency'; import Results from './Results'; import Achievements from './Achievements';
import Business from './Business'; import App from './App'; import Team from './Team';

const page = (id, view, ar, en, arAbout, enAbout) => ({ id, view, name: () => t(ar, en), about: () => t(arAbout, enAbout) });
export const PAGES = [
  page('home', Home, 'الرئيسية', 'Home', 'WISE في دقيقة', 'WISE in a minute'),
  page('problem', Problem, 'المشكلة', 'The problem', 'أرقام الحرايق في مصر، ومنين بتيجي', 'Fires in Egypt, in numbers'),
  page('how', How, 'إزاي بيشتغل', 'How it works', 'من أول تسريب لحد ما المحبس يقفل', 'From the first trace to a closed valve'),
  page('smart', Smart, 'آمن وسمارت', 'Safe and smart', 'الوحدات بتكلم بعضها، من غير تكسير', 'Units that talk to each other, no broken walls'),
  page('house', House, 'البيت من جوه', 'Inside the house', 'لف في البيت وجرّب كل خطر', 'Walk around and trigger every hazard'),
  page('prototype', Prototype, 'البروتوتايب', 'The prototype', 'كل قطعة في الوحدة وبتعمل إيه', 'Every part and what it does'),
  page('technology', Technology, 'التكنولوجيا', 'Technology', 'القراية بتمشي في أنهي طريق', 'The path of a single reading'),
  page('dashboard', Dashboard, 'لوحة البيت', 'Home dashboard', 'البيت كله في شاشة واحدة', 'The whole home on one screen'),
  page('activity', Activity, 'سجل البيت', 'Activity', 'كل تنبيه وكل حركة محبس', 'Every alert and valve action'),
  page('insights', Insights, 'قراءات وتحليل', 'Insights', 'البيت كان عامل إيه الأسبوع ده', 'How the home did this week'),
  page('emergency', Emergency, 'وقت الخطر', 'In an emergency', 'تعمل إيه، وتكلم مين', 'What to do and who to call'),
  page('results', Results, 'نتايج التجارب', 'Test results', '20 تجربة، وإيه اللي لسه ناقص', '20 trials, and what is still missing'),
  page('achievements', Achievements, 'الجوايز', 'Awards', 'Next Era وE-gnite، وإيه اللي كسبناه', 'What WISE won at Next Era and E-gnite'),
  page('business', Business, 'للكمباوندات والشركات', 'For developers', 'WISE في مشروع سكني كامل', 'WISE across a residential project'),
  page('app', App, 'تطبيق الموبايل', 'Phone app', 'نزّل WISE Home على أندرويد', 'Get WISE Home for Android'),
  page('team', Team, 'مي محمد', 'Mai Mohamed', 'صاحبة WISE، وليه عملته', 'Who made WISE, and why'),
];

/** The top bar and the menu show every page under one of these. Pages keep the reading order above. */
const group = (id, ar, en, pages) => ({ id, name: () => t(ar, en), pages: pages.map(p => PAGES.find(x => x.id === p)) });
export const GROUPS = [
  group('idea', 'الفكرة', 'The idea', ['problem', 'how', 'smart']),
  group('device', 'البيت والبروتوتايب', 'House and prototype', ['house', 'prototype', 'technology']),
  group('live', 'لوحة البيت', 'Live home', ['dashboard', 'activity', 'insights', 'emergency']),
  group('proof', 'النتايج والجوايز', 'Results and awards', ['results', 'achievements']),
  group('about', 'عن WISE', 'About WISE', ['business', 'app', 'team']),
];
