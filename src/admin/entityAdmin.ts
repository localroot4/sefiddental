import type { CollectionConfig, Field, GlobalConfig } from 'payload';

import { JALALI_CELL, JALALI_HINT } from '@/fields/factories';

const JALALI_DAY_CELL = '/admin/components/JalaliDateCell#JalaliDayCell';
const JALALI_DAY_HINT = '/admin/components/JalaliDateCell#JalaliDayHint';
const TITLE_CELL = '/admin/components/DocumentTitle#TitleCell';
const DOCUMENT_TITLE = '/admin/components/DocumentTitle#DocumentTitle';

/**
 * Admin components every entity gets, on copies of its fields: each date shows in Jalali in lists
 * and under its picker, and the title column names a row without a title. A field's own Cell or
 * hint stays. Names, types and everything the database sees are untouched.
 */
function withCells(fields: Field[], title?: string): Field[] {
  return fields.map((field): Field => {
    if (field.type === 'tabs') {
      return {
        ...field,
        tabs: field.tabs.map((tab) => ({ ...tab, fields: withCells(tab.fields, title) })),
      };
    }
    if (field.type === 'array' || field.type === 'group') {
      return { ...field, fields: withCells(field.fields) } as Field;
    }
    if (field.type === 'row' || field.type === 'collapsible') {
      return { ...field, fields: withCells(field.fields, title) };
    }
    if (field.type === 'date') {
      const day = field.admin?.date?.pickerAppearance === 'dayOnly';
      return {
        ...field,
        admin: {
          ...field.admin,
          components: {
            Cell: day ? JALALI_DAY_CELL : JALALI_CELL,
            afterInput: [day ? JALALI_DAY_HINT : JALALI_HINT],
            ...field.admin?.components,
          },
        },
      };
    }
    if (field.type === 'text' && field.name === title) {
      return {
        ...field,
        admin: {
          ...field.admin,
          components: { Cell: TITLE_CELL, ...field.admin?.components },
        },
      };
    }
    return field;
  });
}

/** No API tab anywhere (H32): Payload has no per-role switch for it. */
export function collectionAdmin(collection: CollectionConfig): CollectionConfig {
  const { admin } = collection;
  return {
    ...collection,
    fields: withCells(collection.fields, admin?.useAsTitle),
    admin: {
      ...admin,
      hideAPIURL: true,
      components: {
        ...admin?.components,
        edit: {
          ...admin?.components?.edit,
          beforeDocumentControls: [
            ...(admin?.components?.edit?.beforeDocumentControls ?? []),
            DOCUMENT_TITLE,
          ],
        },
      },
    },
  };
}

export function globalAdmin(global: GlobalConfig): GlobalConfig {
  return {
    ...global,
    fields: withCells(global.fields),
    admin: { ...global.admin, hideAPIURL: true },
  };
}
