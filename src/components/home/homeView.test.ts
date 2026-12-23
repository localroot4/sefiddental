import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { t } from '@/i18n/fa';
import type { ClinicHours } from '@/lib/hoursState';
import type { Page } from '@/payload-types';

import { heroSubtext, sectionCopy, trustFacts } from './homeView';

const EVERY_DAY = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'] as const;
const HOURS: ClinicHours = {
  timezone: 'Asia/Tehran',
  weekly: [{ days: [...EVERY_DAY], open: '10:00', close: '20:00' }],
  holidays: [],
  noteFa: '',
};
const INSURERS = ['بیمه ایران', 'بیمه کارآفرین', 'بیمه پاسارگاد', 'بیمه البرز', 'بیمه ما'];

const page = (data: Partial<Page>) => data as Page;

describe('home hero copy (freeze F6, F7)', () => {
  it('HV1 the free-consultation sentence is t(content.freeConsultation), first, only with the flag', () => {
    const home = page({ hero: { subtext: 'دندانپزشکی دیجیتال برای بزرگسالان و کودکان.' } });
    expect(heroSubtext(home, true)).toBe(
      `${t('content.freeConsultation')} دندانپزشکی دیجیتال برای بزرگسالان و کودکان.`,
    );
    expect(heroSubtext(home, false)).toBe('دندانپزشکی دیجیتال برای بزرگسالان و کودکان.');
    expect(heroSubtext(null, true)).toBe(t('content.freeConsultation'));
  });

  it('HV2 the seeded subtext renders in at most 19 words with the flag on (F7)', () => {
    const seed = parse(readFileSync('src/seed/data/pages.yaml', 'utf8')) as {
      pages: Array<{ key: string; subtext?: string; title: string }>;
    };
    const home = seed.pages.find((p) => p.key === 'home');
    const rendered = heroSubtext(page({ hero: { subtext: home?.subtext } }), true);
    expect(rendered.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(19);
    // F6: the fallback H1 until gap 28 closes, never the unverified «اولین» slogan.
    expect(home?.title).not.toContain('اولین');
  });

  it('HV3 sectionCopy reads one pages.sections row by key, null when missing', () => {
    const home = page({
      sections: [{ key: 'faq', heading: 'پرسش‌های پرتکرار', intro: null }],
    });
    expect(sectionCopy(home, 'faq')).toEqual({ heading: 'پرسش‌های پرتکرار', intro: null });
    expect(sectionCopy(home, 'services')).toBeNull();
    expect(sectionCopy(null, 'faq')).toBeNull();
  });
});

describe('the fact row (freeze F8)', () => {
  it('TB1 four verified facts in order, digits Persian, no same-session caption', () => {
    const facts = trustFacts({
      freeConsultation: true,
      hours: HOURS,
      callbackMinutes: 10,
      insurers: INSURERS,
    });
    expect(facts).toEqual([
      { icon: 'check-circle', value: 'مشاورهٔ اول رایگان' },
      { icon: 'clock', value: 'هر روز ۱۰ تا ۲۰', caption: 'به‌جز تعطیلات رسمی' },
      { icon: 'phone', value: 'تماس پذیرش تا ۱۰ دقیقه', caption: 'معمولاً، در ساعات کاری' },
      {
        icon: 'address-book',
        value: 'همکاری با بیمه‌ها',
        caption: 'بیمه ایران، بیمه کارآفرین، بیمه پاسارگاد، بیمه البرز، بیمه ما',
      },
    ]);
    expect(JSON.stringify(facts)).not.toContain('همان جلسه');
    // Unconfirmed until gap 51 closes.
    expect(JSON.stringify(facts)).not.toMatch(/طرف قرارداد|سایر بیمه/);
  });

  it('TB2 a fact whose source is off or empty drops; no empty cells', () => {
    const facts = trustFacts({
      freeConsultation: false,
      hours: { ...HOURS, weekly: [{ days: ['sat'], open: '10:00', close: '20:00' }] },
      callbackMinutes: null,
      insurers: [],
    });
    expect(facts).toEqual([]);
  });
});
