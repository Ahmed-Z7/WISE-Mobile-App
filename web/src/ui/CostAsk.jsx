import { t } from '../i18n';

const RANGES = [() => t('أقل من 20 ألف جنيه', 'Under EGP 20,000'), () => t('من 20 لـ 80 ألف', 'EGP 20,000 to 80,000'), () => t('أكتر من 80 ألف', 'Over EGP 80,000')];
export const SOURCE = 'https://www.aseskahraba.com/en/blog/smart-home-cost-egypt/';

/** Asks before it tells. `picked` is null until the visitor answers; -1 means they went straight to the number. */
export function CostAsk({ picked, onPick, heading: H = 'h2' }) {
  if (picked === null) return (
    <div class="ask">
      <H>{t('تفتكر تحويل شقتك لبيت سمارت يتكلف كام؟', 'What would it cost to make your flat a smart home?')}</H>
      <div class="ask-options">{RANGES.map((r, i) => <button key={i} type="button" onClick={() => onPick(i)}>{r()}</button>)}</div>
    </div>
  );
  return (
    <div class="ask told" aria-live="polite">
      <H>{picked === 2 ? t('بالظبط. النظام السلكي الاحترافي بيتكلف', 'Exactly. A professional wired system costs') : picked === -1 ? t('النظام السلكي الاحترافي بيتكلف', 'A professional wired system costs') : t('أكتر من كده. النظام السلكي الاحترافي بيتكلف', 'More than that. A professional wired system costs')}</H>
      <p class="ask-sum"><span>{t('من 80 لـ 400 ألف', 'EGP 80,000 to 400,000')}</span> <em>{t('جنيه، وساعات أكتر', 'and sometimes more')}</em></p>
      <p>{t('وفوقهم سلوك جديدة في الحيطان وتأسيس من الأول.', 'Plus new cable in the walls, planned from the rough-in stage.')}</p>
      <small>{t('سعر أنظمة KNX للفيلات والوحدات الكبيرة في مصر. الأنظمة اللاسلكية البسيطة أقل من كده. المصدر: ', 'KNX systems for villas and large units in Egypt; simple wireless kits cost less. Source: ')}<a href={SOURCE} target="_blank" rel="noreferrer">{t('أسس كهربا، فبراير 2026', 'Ases Kahraba, February 2026')}</a></small>
    </div>
  );
}

/** What visitors save, in three words. */
export const Saved = () => <ul class="saved">
  <li><b>{t('وقت', 'Time')}</b><span>{t('أجهزة صغيرة بتتركب في مكانها، من غير تشطيب من جديد.', 'Small devices fitted in place, with no refinishing.')}</span></li>
  <li><b>{t('مجهود', 'Effort')}</b><span>{t('الوحدات بتتفاهم وتتصرف لوحدها، وانت بتتابع من الموبايل.', 'The units talk and act by themselves while you follow on your phone.')}</span></li>
  <li><b>{t('فلوس', 'Money')}</b><span>{t('جزء صغير من تكلفة النظام السلكي، ولو نقلت خدها معاك.', 'A small part of the cost of a wired system, and it moves house with you.')}</span></li>
</ul>;
