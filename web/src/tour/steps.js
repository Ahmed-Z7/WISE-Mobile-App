// The guided tour, in walking order. `at` is the page, `on` the part of it that lights up (the first match on screen).
import { t } from '../i18n';

const step = (at, on, ar, en, arText, enText) => ({ at, on, title: () => t(ar, en), text: () => t(arText, enText) });
export const STEPS = [
  step('home', '.bar nav, .panes', 'من هنا توصل لأي صفحة', 'Every page starts here', 'صفحات الموقع كلها متقسمة فوق في خمس مجموعات. والمربعات الزرقا بتفتحها كلها مرة واحدة.', 'All pages sit in five groups up here. The blue squares open them all at once.'),
  step('home', '.page-home .split', 'الحكاية في سطرين', 'The story in two lines', 'منين جه WISE، ومعاها فيديو دقيقة مي بتشرح فيه المشروع.', 'Where WISE came from, with a one-minute film of Mai explaining it.'),
  step('problem', '.page-problem .share', 'الأرقام في مصر', 'The numbers in Egypt', 'كام حريقة بدأت في بيوت، وتحتها الحرايق سنة بسنة. كلها أرقام رسمية.', 'How many fires began in homes, with the yearly count below. All official figures.'),
  step('how', '.walk-stage', 'من التسريب لحد القفل', 'From leak to closed valve', 'انزل بالراحة في الصفحة دي، والبيت بيتغير مع كل خطوة.', 'Scroll slowly on this page and the house changes with each step.'),
  step('smart', '.leak', 'آمن، وسمارت كمان', 'Safe, and smart too', 'غيّر حجم التسريب، وشوف الوحدات بتكلم بعضها والكهربا بتتفصل عن أنهي أوض.', 'Change the size of the leak and see the units talk, and which rooms lose power.'),
  step('house', '.explore-pick', 'جرّب بنفسك', 'Try it yourself', 'اختار الغاز مثلًا، وبعدين دوس «سيّب غاز» وشوف المحبس بيقفل لوحده.', 'Pick gas, press “Leak some gas”, and watch the valve close by itself.'),
  step('prototype', '.bench', 'الجهاز الحقيقي', 'The real device', 'دوس على أي نقطة في الصورة تعرف القطعة دي بتعمل إيه.', 'Tap any point on the photo to learn what that part does.'),
  step('prototype', '.page-prototype .film', 'البروتوتايب وهو شغال', 'The prototype at work', 'الشرح كامل في دقيقتين، بصوت مي.', 'The full explanation in two minutes, in Mai’s voice.'),
  step('technology', '.path', 'رحلة القراية', 'The path of a reading', 'من الحساس، للجهاز الرئيسي، لحد موبايلك.', 'From the sensor to the gateway to your phone.'),
  step('dashboard', '.drills', 'لوحة البيت', 'The live dashboard', 'اعمل أي مشكلة من الزراير دي، وشوف البيت بيرد إزاي.', 'Cause any problem with these buttons and see how the home responds.'),
  step('activity', '.log-tools', 'سجل البيت', 'The activity log', 'أي حاجة عملتها في اللوحة بتتسجّل هنا بالوقت.', 'Whatever you did on the dashboard is recorded here with its time.'),
  step('emergency', '.calls', 'وقت الخطر', 'In an emergency', 'أرقام الطوارئ في مصر، وتحتها تعمل إيه في كل حالة.', 'Emergency numbers in Egypt, with what to do in each case below.'),
  step('results', '.facts', 'النتايج', 'The results', 'نتايج التجارب، وتحتها اللي لسه ناقص.', 'What the trials showed, with what is still missing below.'),
  step('achievements', '.podium .first', 'الجوايز', 'The awards', 'اللي كسبه WISE في Next Era، وبعدها E-gnite من جامعة النيل.', 'What WISE won at Next Era, with Nile University’s E-gnite after it.'),
  step('app', '.app-hero .row', 'نزّل التطبيق', 'Get the app', 'لأندرويد، وفيه بيت تجريبي تلعب فيه من غير أي أجهزة.', 'For Android, with a demo home to explore without any hardware.'),
];
