import type { Payload } from 'payload';

import { PREFERRED_TIME_OPTIONS, TRIAGE_OPTIONS } from '@/collections/Bookings';
import { BOOKING_GROUP_OPTIONS } from '@/fields/factories';
import { adminText } from '@/i18n/fa-admin';
import { formatNumberFa } from '@/lib/persianText';
import type { Booking } from '@/payload-types';

export const CALL_LIST_ROWS = 8;

const SELECT = {
  name: true,
  phone: true,
  kind: true,
  triage: true,
  bookingGroup: true,
  preferredTime: true,
  callbackDueAt: true,
  urgencyRank: true,
} as const;

export type CallRow = Pick<Booking, 'id' | keyof typeof SELECT>;

/**
 * The requests nobody has called yet: emergencies first (urgencyRank, as in the bookings list),
 * then by deadline; within a rank those without one come last, oldest first (the databases disagree
 * on where a sort puts empty values, so they are read apart). One row more than the list shows says
 * that there are more. Access is overridden: callers check isVerifiedStaff first.
 */
export async function loadCallList(payload: Payload): Promise<CallRow[]> {
  const read = (dated: boolean) =>
    payload.find({
      collection: 'bookings',
      where: { and: [{ status: { equals: 'new' } }, { callbackDueAt: { exists: dated } }] },
      select: SELECT,
      sort: ['urgencyRank', dated ? 'callbackDueAt' : 'createdAt'],
      limit: CALL_LIST_ROWS + 1,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    });
  const [dated, undated] = await Promise.all([read(true), read(false)]);
  const rank = (row: CallRow) => row.urgencyRank ?? 1;
  return [...dated.docs, ...undated.docs]
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, CALL_LIST_ROWS + 1);
}

const HOUR = 60;
const DAY = 24 * HOUR;

/** «۱۴ دقیقه گذشته», «۲ ساعت مانده»; how far the deadline is, in its largest whole unit. */
export function deadline(due: string | null | undefined, now: Date) {
  const at = due ? Date.parse(due) : NaN;
  if (Number.isNaN(at)) return { text: adminText('admin.calls.noDeadline'), late: false };
  const minutes = Math.floor(Math.abs(at - now.getTime()) / 60_000);
  // The same edge as the «گذشته» mark of the list (format.ts isOverdue).
  const late = at <= now.getTime();
  if (minutes < 1) return { text: adminText('admin.calls.now'), late };
  const [n, unit] =
    minutes < HOUR
      ? ([minutes, 'admin.calls.minutes'] as const)
      : minutes < DAY
        ? ([Math.floor(minutes / HOUR), 'admin.calls.hours'] as const)
        : ([Math.floor(minutes / DAY), 'admin.calls.days'] as const);
  const span = adminText(unit, { n: formatNumberFa(n) });
  return { text: adminText(late ? 'admin.calls.late' : 'admin.calls.left', { span }), late };
}

const labelOf = (options: ReadonlyArray<{ label: string; value: string }>, value: unknown) =>
  options.find((option) => option.value === value)?.label;

/** What the call is about: the symptoms of an emergency, else the chosen group; then the hour. */
export function callAbout(row: CallRow): string {
  const symptoms = (row.triage ?? []).map((value) => labelOf(TRIAGE_OPTIONS, value));
  const about = symptoms.length > 0 ? symptoms : [labelOf(BOOKING_GROUP_OPTIONS, row.bookingGroup)];
  return [...about, labelOf(PREFERRED_TIME_OPTIONS, row.preferredTime)].filter(Boolean).join('، ');
}
