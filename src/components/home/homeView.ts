import type { IconName } from '@/components/ui/icons';
import { t } from '@/i18n/fa';
import { hoursSummary, type ClinicHours } from '@/lib/hoursState';
import { toPersianDigits } from '@/lib/persianText';
import type { Page } from '@/payload-types';

// Pure view helpers of the home page (homeView.test.ts); the readers are in homeData.ts.

/** The heading and intro of one home section (pages.sections), or null when the editor left it out. */
export function sectionCopy(page: Page | null, key: NonNullable<Page['sections']>[number]['key']) {
  const row = page?.sections?.find((s) => s.key === key);
  return row ? { heading: row.heading, intro: row.intro ?? null } : null;
}

/** H1 subtext (freeze F7): the free-consultation sentence first while the flag is on. */
export function heroSubtext(page: Page | null, freeConsultation: boolean): string {
  return [freeConsultation ? t('content.freeConsultation') : '', page?.hero?.subtext ?? '']
    .filter(Boolean)
    .join(' ');
}

export type TrustFact = { icon: IconName; value: string; caption?: string };

/**
 * The fact row under the hero (family B): verified facts only; a fact whose source is off or empty
 * drops and the row keeps one cell per fact (freeze F8). The same-session caption waits for the
 * client (C23, R2).
 */
export function trustFacts(input: {
  freeConsultation: boolean;
  hours: ClinicHours;
  callbackMinutes: number | null | undefined;
  insurers: string[];
}): TrustFact[] {
  const facts: TrustFact[] = [];
  if (input.freeConsultation) facts.push({ icon: 'check-circle', value: t('home.trust.free') });
  // «هر روز ۱۰ تا ۲۰، به‌جز تعطیلات رسمی.»: the value before the comma, the exception after.
  const summary = hoursSummary(input.hours);
  if (summary) {
    const [value = '', caption] = summary.replace(/\.$/, '').split('، ');
    facts.push({ icon: 'clock', value, caption });
  }
  if (input.callbackMinutes) {
    facts.push({
      icon: 'phone',
      value: `${t('home.trust.callbackBefore')} ${toPersianDigits(String(input.callbackMinutes))} ${t('home.trust.callbackAfter')}`,
      caption: t('home.trust.callbackCaption'),
    });
  }
  if (input.insurers.length > 0) {
    facts.push({
      icon: 'address-book',
      value: t('home.trust.insurance'),
      caption: input.insurers.join('، '),
    });
  }
  return facts;
}
