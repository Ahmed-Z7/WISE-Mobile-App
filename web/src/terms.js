// The vocabulary of the home in both languages, in one place.
import { t, num } from './i18n';
import { HAZARDS, isWet } from '../../src/data/hazards';

export const KINDS = ['gas', 'water', 'fire', 'temp', 'power'];
export const UNIT_OF = { gas: 'GAS-01', water: 'WTR-01', fire: 'FIR-01', temp: 'TMP-01', power: 'PWR-01' };
export const roomName = id => ({ living: t('الصالة', 'Living room'), kitchen: t('المطبخ', 'Kitchen'), bedroom: t('أوضة النوم', 'Bedroom'), bathroom: t('الحمام', 'Bathroom'), utility: t('لوحة الكهربا', 'Electrical panel') }[id] || id);
export const kindName = id => ({ gas: t('الغاز', 'Gas'), water: t('تسريب المية', 'Water leak'), fire: t('الدخان والنار', 'Smoke and fire'), temp: t('الحرارة', 'Temperature'), power: t('الكهربا', 'Electricity') }[id]);
export const alarmName = id => ({ gas: t('تسريب غاز', 'Gas leak'), water: t('تسريب مية', 'Water leak'), fire: t('دخان', 'Smoke detected'), temp: t('سخونة زيادة', 'Overheating'), power: t('حمل كهربا زايد', 'Electrical overload') }[id]);
export const statusName = id => ({ safe: t('أمان', 'Safe'), warning: t('تحذير', 'Warning'), danger: t('خطر', 'Danger'), offline: t('مش متصل', 'Offline') }[id]);
export const reading = (kind, v) => {
  if (v == null) return '';
  if (HAZARDS[kind].binary) return isWet(v) ? t('فيه مية', 'Wet') : t('ناشف', 'Dry');
  return `${num(v, Math.abs(v) >= 100 ? 0 : 1)} ${HAZARDS[kind].unit}`;
};

/** What each unit does, for the house, prototype and technology pages. */
export const ABOUT = {
  gas: {
    does: () => t('بتشم الغاز في الهوا قبل ما ريحته توصلك. لو النسبة عدّت الحد، بتقفل المحبس وتشغّل الصفارة.', 'It senses gas in the air before you can smell it. Past the limit, it closes the valve and sounds the buzzer.'),
    part: () => t('حساس MQ-2 وموتور صغير على المحبس', 'MQ-2 sensor and a small motor on the valve'),
  },
  water: {
    does: () => t('بتحس بأول مية على الأرض، وتقفل محبس المية قبل ما توصل للجيران.', 'It feels the first water on the floor and shuts the supply before it reaches the neighbours.'),
    part: () => t('مجس على الأرض وموتور على محبس المية', 'Floor probe and a motor on the water valve'),
  },
  fire: {
    does: () => t('بتراقب الدخان واللهب طول الليل، وتصحّي البيت من أول الدخان.', 'It watches for smoke and flame all night and wakes the house at the first smoke.'),
    part: () => t('حساس دخان وحساس لهب', 'Smoke sensor and flame sensor'),
  },
  temp: {
    does: () => t('بتلاحظ إن مكان بيسخن بشكل مش طبيعي، زي دفاية اتنست.', 'It notices a place getting hotter than it should, like a heater left on.'),
    part: () => t('حساس حرارة', 'Temperature sensor'),
  },
  power: {
    does: () => t('بتقيس الكهربا اللي بيسحبها البيت، وتنبّهك لما الحمل يزيد عن الطبيعي.', 'It measures the current your home draws and warns you when the load climbs past normal.'),
    part: () => t('مشبك بيقيس التيار من بره السلك', 'Clamp that reads current from outside the wire'),
  },
};
