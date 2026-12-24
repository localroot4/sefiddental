import type { CollectionConfig, Field } from 'payload';
import { fa } from '@payloadcms/translations/languages/fa';
// Payload's own copy, on purpose: the hook under test patches the locale Payload formats with.
import { format, formatDistance } from 'date-fns';
import { faIR } from 'date-fns/locale/fa-IR';
import { describe, expect, it, vi } from 'vitest';

import { ADMIN_DATE_FORMAT, withJalaliDates } from './dates';
import { collectionAdmin } from './entityAdmin';
import { fallbackTitle } from './titles';

// Media and Users read the environment while their module loads.
vi.stubEnv('DATABASE_URL', 'file:./.data/test.db');
vi.stubEnv('PAYLOAD_SECRET', 'p'.repeat(43));
const { collections } = await import('@/collections');
const { globals } = await import('@/globals');

/** Every named field below `fields`, through tabs, rows, groups and arrays. */
function flat(fields: Field[]): Array<Extract<Field, { name: string }>> {
  return fields.flatMap((field) => {
    const own = 'name' in field ? [field as Extract<Field, { name: string }>] : [];
    if (field.type === 'tabs') return field.tabs.flatMap((tab) => flat(tab.fields));
    return 'fields' in field && Array.isArray(field.fields) ? [...own, ...flat(field.fields)] : own;
  });
}
const components = (field: Field) =>
  (field.admin as { components?: { Cell?: unknown; afterInput?: unknown } } | undefined)
    ?.components;

describe('shared admin components of every entity (entityAdmin.ts)', () => {
  it('EA1 every date shows in Jalali, in lists and under its picker', () => {
    const dates = [...collections, ...globals].flatMap((entity) =>
      flat(entity.fields)
        .filter((field) => field.type === 'date')
        .map((field) => [`${entity.slug}.${field.name}`, components(field)] as const),
    );
    expect(dates.length).toBeGreaterThan(8);
    for (const [name, slots] of dates) {
      expect(slots?.Cell, name).toMatch(/Jalali|CallbackDueCell/);
      expect(String(slots?.afterInput), name).toMatch(/Jalali(Date|Day)Hint/);
    }
  });

  it('EA2 every collection the panel lists names a row and a document without a title', () => {
    for (const { slug, admin, fields } of collections) {
      if (admin?.hidden === true) continue;
      expect(admin?.useAsTitle, slug).toBeTruthy();
      expect(String(admin?.components?.edit?.beforeDocumentControls), slug).toContain(
        'DocumentTitle#DocumentTitle',
      );
      const title = flat(fields).find((field) => field.name === admin?.useAsTitle)!;
      if (title.type === 'text') expect(components(title)?.Cell, slug).toContain('#TitleCell');
    }
  });

  it('EA3 a field’s own cell stays, and the source config is not changed', () => {
    const source: CollectionConfig = {
      slug: 'x',
      admin: { useAsTitle: 'title' },
      fields: [
        { name: 'title', type: 'text', admin: { components: { Cell: '/own#Cell' } } },
        { name: 'at', type: 'date' },
      ],
    };
    const before = JSON.stringify(source);
    const out = collectionAdmin(source);
    expect(components(out.fields[0]!)?.Cell).toBe('/own#Cell');
    expect(JSON.stringify(source)).toBe(before);
    expect(out.fields.map((f) => ('name' in f ? [f.name, f.type] : f.type))).toEqual([
      ['title', 'text'],
      ['at', 'date'],
    ]);
  });
});

describe('names and dates of Payload’s own screens', () => {
  it('TI1 a document without a title is «مقالهٔ شمارهٔ ۷», a new one «مقالهٔ تازه»', () => {
    expect(fallbackTitle('مقاله', 7)).toBe('مقالهٔ شمارهٔ ۷');
    expect(fallbackTitle('پزشک', '12')).toBe('پزشک شمارهٔ ۱۲');
    expect(fallbackTitle('مقاله')).toBe('مقالهٔ تازه');
    expect(fa.translations.general.untitled).toBe('بدون عنوان'); // what DocumentTitle looks for
  });

  it('JD1 Payload’s own date pattern prints Jalali; the pickers’ patterns stay Gregorian', () => {
    const at = new Date('2026-10-18T08:30:00.000Z');
    const picker = format(at, 'd MMMM yyyy', { locale: faIR });
    withJalaliDates(faIR);
    withJalaliDates(undefined); // the locale loads late in the browser
    expect(format(at, ADMIN_DATE_FORMAT, { locale: faIR })).toBe('۲۶ مهر ۱۴۰۵، ۱۲:۰۰');
    expect(format(at, 'd MMMM yyyy', { locale: faIR })).toBe(picker);
    expect(picker).toContain('2026');
  });

  it('JD2 «۱۴ ساعت پیش» has Persian digits, however often the locale is set', () => {
    withJalaliDates(faIR);
    withJalaliDates(faIR);
    const at = new Date('2026-10-18T08:30:00.000Z');
    const later = new Date('2026-10-18T22:30:00.000Z');
    expect(formatDistance(at, later, { locale: faIR })).toBe('حدود ۱۴ ساعت');
  });
});
