import { t } from '@/i18n/fa';
import type { Clinic } from '@/payload-types';

/** wa.me link with a prefill of conversion.md 8 (no personal data), the generic one by default. */
export const whatsappLink = (e164: string, text: string = t('nav.whatsappText')): string =>
  `https://wa.me/${e164.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

/** The clinic's WhatsApp link, or null until the number is verified (F12). */
export function whatsappHref(
  phones: Pick<Clinic['phones'], 'whatsapp' | 'whatsappVerified'>,
  text?: string,
): string | null {
  return phones.whatsappVerified && phones.whatsapp ? whatsappLink(phones.whatsapp, text) : null;
}
