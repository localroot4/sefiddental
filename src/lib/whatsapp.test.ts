import { describe, expect, it } from 'vitest';

import { whatsappHref } from './whatsapp';

const PHONES = { whatsapp: '+989205451054', whatsappVerified: true };
const textOf = (href: string | null) => decodeURIComponent(href!.split('text=')[1]!);

describe('whatsappHref', () => {
  it('WA1 waits for the verified number (F12)', () => {
    expect(whatsappHref({ ...PHONES, whatsappVerified: false })).toBeNull();
    expect(whatsappHref({ whatsapp: null, whatsappVerified: true })).toBeNull();
  });

  it('WA2 carries the generic prefill or the given one, URL-encoded, and no personal data', () => {
    expect(whatsappHref(PHONES)).toMatch(/^https:\/\/wa\.me\/989205451054\?text=[^ ]+$/);
    expect(textOf(whatsappHref(PHONES))).toBe(
      'سلام، از سایت کلینیک سفید پیام می‌دهم. سؤالی دربارهٔ نوبت دارم.',
    );
    expect(textOf(whatsappHref(PHONES, 'سلام & درود؟'))).toBe('سلام & درود؟');
  });
});
