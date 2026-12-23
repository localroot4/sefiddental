import { adminText } from '@/i18n/fa-admin';
import { toPersianDigits } from '@/lib/digits';

/** «مقاله» to «مقالهٔ», so the label reads right before a describing word. */
const ezafe = (label: string) => label.replace(/ه$/, 'هٔ');

/** What stands for a document without a title: «مقالهٔ شمارهٔ ۷», or «مقالهٔ تازه» before a save. */
export function fallbackTitle(label: string, id?: number | string | null): string {
  return id === undefined || id === null || id === ''
    ? adminText('admin.title.fresh', { label: ezafe(label) })
    : adminText('admin.title.numbered', { label: ezafe(label), id: toPersianDigits(String(id)) });
}
