import { adminText } from '@/i18n/fa-admin';
import { formatJalali, formatTimeFa } from '@/lib/jalali';
import { toPersianDigits } from '@/lib/persianText';

const instant = (value: unknown): Date | null => {
  const at = typeof value === 'string' || value instanceof Date ? new Date(value) : null;
  return at && !Number.isNaN(at.getTime()) ? at : null;
};

/** «۲۶ مهر ۱۴۰۵، ۱۰:۱۲», Tehran time; null for an empty or broken value. */
export function jalaliDateTime(value: unknown): string | null {
  const at = instant(value);
  return (
    at &&
    adminText('admin.cell.dayTime', {
      date: formatJalali(at, 'd MMMM yyyy'),
      time: formatTimeFa(at),
    })
  );
}

/** «۲۶ مهر ۱۴۰۵» for a field that holds a day, not a time. */
export function jalaliDay(value: unknown): string | null {
  const at = instant(value);
  return at && formatJalali(at, 'd MMMM yyyy');
}

/**
 * `admin.dateFormat`: the pattern Payload formats its own dates with (document header, versions,
 * schedule list). No other pattern in the admin equals it, so withJalaliDates can tell those dates
 * from the date pickers', which stay Gregorian. Without the hook it still reads as a numeric date.
 */
export const ADMIN_DATE_FORMAT = 'yyyy/MM/dd HH:mm';

type Part = { isToken: boolean; value: string };
type Locale = {
  localize: { preprocessor?: ((date: Date, parts: Part[]) => Part[]) | undefined };
  formatDistance?: (...args: never[]) => string;
};

const seen = new WeakSet<object>();

/**
 * Payload has one formatter for its own dates (date-fns with this locale object) and no slot to
 * replace it. date-fns offers `localize.preprocessor` for exactly this kind of locale change; the
 * locale is one shared object, so setting it once per runtime (server and browser) is enough.
 * Its «حدود 14 ساعت پیش» gets Persian digits here too.
 */
export function withJalaliDates(locale: unknown): void {
  const shared = locale as Locale | undefined;
  if (!shared?.localize || seen.has(shared)) return;
  seen.add(shared);
  const { formatDistance } = shared;
  if (formatDistance) shared.formatDistance = (...args) => toPersianDigits(formatDistance(...args));
  shared.localize.preprocessor = (date, parts) => {
    if (parts.map((part) => part.value).join('') !== ADMIN_DATE_FORMAT) return parts;
    const text = jalaliDateTime(new Date(date.getTime()));
    return text ? [{ isToken: false, value: text }] : parts;
  };
}
