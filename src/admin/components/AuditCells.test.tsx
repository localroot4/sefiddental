import type { DefaultServerCellComponentProps } from 'payload';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ActorCell, ChangedFieldsCell, EntityCell, EventCodeCell } from './AuditCells';

const payload = {
  config: {
    collections: [
      {
        slug: 'users',
        labels: { plural: 'کاربران' },
        flattenedFields: [
          { name: 'name', label: 'نام' },
          { name: 'role', label: 'نقش' },
          { name: 'email', label: 'ایمیل' },
          { name: 'seo', label: 'سئو', type: 'group' },
        ],
      },
    ],
    globals: [{ slug: 'features', label: 'ویژگی‌ها' }],
  },
};
const props = (cellData: unknown, more: object = {}) =>
  ({ cellData, payload, ...more }) as unknown as DefaultServerCellComponentProps;

describe('audit log cells', () => {
  it('AC1 names the collection or global; an unknown slug stays; no `[]` without changed fields', () => {
    const entity = (slug: string) => renderToStaticMarkup(<EntityCell {...props(slug)} />);
    expect(entity('users')).toBe('<span>کاربران</span>');
    expect(entity('features')).toBe('<span>ویژگی‌ها</span>');
    expect(entity('gone')).toBe('<span>gone</span>');
    const fields = (value: unknown) =>
      renderToStaticMarkup(<ChangedFieldsCell {...props(value)} />);
    expect(fields([])).toBe('');
    expect(fields(null)).toBe('');
  });

  it('AC2 names the changed fields as the form does; past three it counts them; paths on hover', () => {
    const fields = (value: string[], entitySlug = 'users') =>
      renderToStaticMarkup(<ChangedFieldsCell {...props(value, { rowData: { entitySlug } })} />);
    expect(fields(['name', 'seo.title', 'seo.description'])).toBe(
      '<span title="name, seo.title, seo.description">نام، سئو</span>',
    );
    expect(fields(['name', 'role', 'email', 'seo.title'])).toContain('>۴ فیلد<');
    expect(fields(['_status'])).toContain('>وضعیت انتشار<');
    expect(fields(['old'], 'gone')).toContain('>old<');
  });

  it('AC3 the system’s own labels read in words; a person’s name stays', () => {
    const actor = (value: string) => renderToStaticMarkup(<ActorCell {...props(value)} />);
    expect(actor('سارا')).toBe('<span>سارا</span>');
    expect(actor('system:seed')).toBe('<span title="system:seed">دادهٔ اولیهٔ سایت</span>');
    expect(actor('system:job:newTask')).toBe('<span title="system:job:newTask">سیستم</span>');
  });

  it('AC4 daily counter codes read in words; a service key stays', () => {
    const code = (name: string, value: string) =>
      renderToStaticMarkup(<EventCodeCell {...props(value, { field: { name } })} />);
    expect(code('location', 'none')).toBe('<span title="none">بدون محل</span>');
    expect(code('pageType', 'home')).toBe('<span title="home">خانه</span>');
    expect(code('serviceKey', 'none')).toContain('>بدون خدمت<');
    expect(code('serviceKey', 'implant')).toBe('<span>implant</span>');
  });
});
