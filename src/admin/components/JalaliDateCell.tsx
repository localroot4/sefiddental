'use client';

import { useFormFields } from '@payloadcms/ui';
import type { DefaultCellComponentProps } from 'payload';

import { jalaliDateTime, jalaliDay } from '@/admin/dates';
import { adminText } from '@/i18n/fa-admin';

const cellOf = (text: string | null) => (text ? <span>{text}</span> : null);

/**
 * H35: a date column in Jalali for the editor's lists (the pickers stay Gregorian, G15). Same
 * shape as the bookings cells; the year is shown because these lists span years.
 */
export function JalaliDateCell({ cellData }: DefaultCellComponentProps) {
  return cellOf(jalaliDateTime(cellData));
}

/** The same for a field that holds a day. */
export function JalaliDayCell({ cellData }: DefaultCellComponentProps) {
  return cellOf(jalaliDay(cellData));
}

function Hint({ path, format }: { path: string; format: (value: unknown) => string | null }) {
  const value = useFormFields(([fields]) => fields[path]?.value);
  const text = format(value);
  return text ? (
    <p className="field-description">{adminText('admin.date.hint', { date: text })}</p>
  ) : null;
}

/** H35: under a Gregorian date picker, the chosen date in Jalali as the editor types. */
export function JalaliDateHint({ path }: { path: string }) {
  return <Hint path={path} format={jalaliDateTime} />;
}

/** The same for a field that holds a day. */
export function JalaliDayHint({ path }: { path: string }) {
  return <Hint path={path} format={jalaliDay} />;
}
