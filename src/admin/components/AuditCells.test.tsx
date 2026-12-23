import type { DefaultServerCellComponentProps } from 'payload';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ChangedFieldsCell, EntityCell } from './AuditCells';

const payload = {
  config: {
    collections: [{ slug: 'users', labels: { plural: 'کاربران' } }],
    globals: [{ slug: 'features', label: 'ویژگی‌ها' }],
  },
};
const props = (cellData: unknown) =>
  ({ cellData, payload }) as unknown as DefaultServerCellComponentProps;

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
    expect(fields(['status', 'seo.title'])).toBe('<bdi dir="ltr">status, seo.title</bdi>');
  });
});
