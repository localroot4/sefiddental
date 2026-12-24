import type { CollectionConfig, Field } from 'payload';
import { select } from 'payload/shared';

import { isAdmin, isAdminField, isStaff, isStaffField, updateLiveOrAdmin } from '@/access/roles';
import { exportBookingsCsv } from '@/admin/bookings/exportEndpoint';
import { bookingWorkflow, rerankPhone } from '@/admin/bookings/workflow';
import { BOOKING_GROUP_OPTIONS, withRules } from '@/fields/factories';
import {
  BOOKING_STATUS_LABELS,
  bookingRules,
  normalizeBooking,
  phoneSearch,
} from '@/hooks/booking';
import { contentHooks } from '@/hooks/compose';
import { ADMIN_MESSAGES as M } from '@/i18n/fa-admin';
import { BOOKING_MESSAGES as B } from '@/i18n/fa-booking';

const readOnlyField = { readOnly: true } as const;

export const PREFERRED_TIME_OPTIONS = [
  { label: 'صبح', value: 'morning' },
  { label: 'عصر', value: 'evening' },
  { label: 'فرقی ندارد', value: 'any' },
];
const never = () => false;

export const TRIAGE_OPTIONS = [
  { label: 'درد شدیدی که با مسکن آرام نمی‌شود', value: 'severe_pain' },
  { label: 'ورم لثه یا صورت', value: 'swelling' },
  { label: 'دندان شکسته یا ضربه به دندان', value: 'broken' },
  { label: 'دندانی که کامل از جا درآمده است', value: 'avulsion' },
  { label: 'خونریزی کم بعد از کشیدن دندان که هنوز ادامه دارد', value: 'bleeding' },
];

// Fields the admin list never offers as a filter: free text, hashes, generated or nested data.
const noFilter = { disableListFilter: true } as const;

// HMAC of the sending browser's form sid (S4), so only that browser sees the neutral answer.
// Never shown in the admin; editors get neither the value nor the field.
const sidHashField = (): Field => ({
  name: 'sidHash',
  type: 'text',
  label: B['booking.sidHash.label'],
  access: { read: isAdminField, create: never, update: never },
  admin: { hidden: true, ...noFilter },
});

/** D-7: the native bulk editor offers the status only; everything else is per record. */
const statusOnlyBulkEdit = (fields: Field[]): Field[] =>
  fields.map((field) => {
    if (field.type === 'collapsible') return { ...field, fields: statusOnlyBulkEdit(field.fields) };
    return 'name' in field && field.name === 'status'
      ? field
      : ({ ...field, admin: { ...field.admin, disableBulkEdit: true } } as Field);
  });

/**
 * spec-data 2.14. Operational data: no versions (they would copy phone numbers); the audit log
 * records every change by field path and labels the row '#id', never the phone or name.
 * Admin workflow (freeze G15, admin-notify.md 4): urgency order, tabs, contact links, restore,
 * bulk spam and the admin-only CSV export at /api/bookings/export.
 */
export const Bookings: CollectionConfig = {
  slug: 'bookings',
  labels: { singular: 'درخواست نوبت', plural: 'درخواست‌های نوبت' },
  admin: {
    group: 'نوبت‌ها',
    useAsTitle: 'listTitle',
    description: M['admin.bookings.description'],
    defaultColumns: [
      'listTitle',
      'contact',
      'kind',
      'status',
      'callbackDueAt',
      'bookingGroup',
      'receivedAt',
      'flags',
      'rowActions',
    ],
    listSearchableFields: ['phoneNational', 'name'],
    components: {
      beforeListTable: [
        '/admin/bookings/BookingTabs#BookingTabs',
        '/admin/bookings/BulkSpam#BulkSpam',
      ],
    },
  },
  // Urgency rank (emergency, new, contacted, scheduled, suspicious, closed), newest first inside.
  defaultSort: ['urgencyRank', '-createdAt'],
  disableDuplicate: true,
  trash: true,
  indexes: [
    { fields: ['phone', 'createdAt'] },
    { fields: ['ipHash', 'createdAt'] },
    { fields: ['status', 'createdAt'] },
  ],
  access: { read: isStaff, create: isStaff, update: updateLiveOrAdmin, delete: isAdmin },
  endpoints: [{ path: '/export', method: 'get', handler: exportBookingsCsv }],
  hooks: {
    beforeOperation: [phoneSearch],
    ...contentHooks('bookings', {
      beforeValidate: [normalizeBooking],
      beforeChange: [bookingRules, bookingWorkflow],
      afterChange: [rerankPhone],
      revalidate: false,
      audit: { label: (doc) => `#${String(doc.id)}`, statusField: 'status' },
    }),
  },
  fields: statusOnlyBulkEdit([
    // The call, the status, the callback due and the notes first: Payload stacks sidebar fields
    // after every main field under 1024 px, three screens down on a phone.
    {
      name: 'contact',
      type: 'ui',
      label: M['admin.contact.label'],
      admin: {
        components: {
          Cell: '/admin/bookings/contact#ContactCell',
          Field: '/admin/bookings/contact#ContactField',
        },
      },
    },
    {
      name: 'status',
      type: 'select',
      label: 'وضعیت',
      required: true,
      index: true,
      defaultValue: 'new',
      options: Object.entries(BOOKING_STATUS_LABELS).map(([value, label]) => ({ value, label })),
      admin: { description: M['admin.bookings.statusHelp'] },
    },
    {
      name: 'callbackDueAt',
      type: 'date',
      label: 'مهلت تماس',
      index: true,
      admin: {
        // Payload's default "MMM d, yyy h:mm a" cuts the Persian month name with a tatweel.
        date: {
          pickerAppearance: 'dayAndTime',
          timeFormat: 'HH:mm',
          displayFormat: 'd MMMM yyyy، HH:mm',
        },
        description: M['admin.bookings.callbackDueHelp'],
        components: { Cell: '/admin/bookings/cells#CallbackDueCell' },
      },
    },
    {
      name: 'emergencyOutcome',
      type: 'select',
      label: 'نتیجهٔ تماس فوری',
      index: true,
      options: [
        { label: 'واقعاً فوری بود', value: 'truly_urgent' },
        { label: 'فوری نبود', value: 'not_urgent' },
      ],
      admin: {
        condition: (data) => data?.kind === 'emergency',
        description: 'پس از تماس ثبت کنید. برای آمار سوءاستفاده از مسیر فوری لازم است.',
      },
    },
    {
      name: 'adminNotes',
      type: 'array',
      label: 'یادداشت‌های پذیرش',
      labels: { singular: 'یادداشت', plural: 'یادداشت‌ها' },
      admin: {
        ...noFilter,
        description:
          'یادداشت‌های پذیرش. یادداشت‌های قبلی ویرایش نمی‌شوند؛ یادداشت تازه اضافه کنید.',
      },
      fields: [
        { name: 'text', type: 'textarea', label: 'یادداشت', required: true, maxLength: 1000 },
        {
          name: 'author',
          type: 'relationship',
          relationTo: 'users',
          label: 'نویسنده',
          admin: readOnlyField,
        },
        { name: 'at', type: 'date', label: 'زمان', admin: readOnlyField },
      ],
    },
    {
      name: 'receivedAt',
      type: 'ui',
      label: M['admin.receivedAt.label'],
      admin: { components: { Cell: '/admin/bookings/cells#ReceivedAtCell' } },
    },
    {
      name: 'rowActions',
      type: 'ui',
      label: M['admin.rowActions.label'],
      admin: { components: { Cell: '/admin/bookings/RowActions#RowActions' } },
    },
    {
      name: 'phone',
      type: 'text',
      label: 'شمارهٔ موبایل',
      required: true,
      index: true,
      validate: (value: unknown) =>
        typeof value === 'string' && /^\+989\d{9}$/.test(value)
          ? true
          : 'شمارهٔ موبایل معتبر نیست.',
      access: { create: isStaffField, update: isAdminField },
      admin: {
        ...noFilter,
        className: 'ltr-input',
        description: 'شمارهٔ موبایل به شکل بین‌المللی. با دکمهٔ تماس شماره بگیرید.',
      },
    },
    {
      name: 'phoneNational',
      type: 'text',
      label: 'شماره',
      required: true,
      index: true,
      access: { update: isAdminField },
      admin: {
        ...readOnlyField,
        className: 'ltr-input',
        description: 'همان شماره به شکل ۰۹…؛ جست‌وجو با رقم فارسی یا انگلیسی کار می‌کند.',
      },
    },
    {
      name: 'name',
      type: 'text',
      label: 'نام',
      maxLength: 80,
      admin: { description: 'نام بیمار، اگر وارد کرده است.' },
    },
    {
      name: 'kind',
      type: 'select',
      label: 'نوع',
      required: true,
      index: true,
      defaultValue: 'regular',
      options: [
        { label: 'عادی', value: 'regular' },
        { label: 'فوری', value: 'emergency' },
      ],
      access: { update: isAdminField },
      admin: {
        description: 'نوع درخواست.',
        components: { Cell: '/admin/bookings/cells#KindCell' },
      },
    },
    {
      name: 'bookingGroup',
      type: 'select',
      label: 'گروه',
      index: true,
      options: BOOKING_GROUP_OPTIONS,
      admin: { description: 'گزینه‌ای که بیمار در فرم انتخاب کرد.' },
    },
    {
      name: 'service',
      type: 'relationship',
      relationTo: 'services',
      label: 'خدمت',
      index: true,
      admin: { description: 'خدمت دقیق، اگر صفحه آن را می‌دانست.' },
    },
    {
      name: 'tier',
      type: 'text',
      label: 'سطح',
      maxLength: 30,
      admin: {
        description: 'سطح ترمیمی که بیمار در صفحهٔ خدمت انتخاب کرد.',
        components: { Cell: '/admin/bookings/cells#TierCell' },
      },
    },
    {
      name: 'doctor',
      type: 'relationship',
      relationTo: 'doctors',
      label: 'پزشک',
      admin: { description: 'پزشکی که بیمار از صفحهٔ او آمده است.' },
    },
    {
      name: 'preferredTime',
      type: 'select',
      label: 'زمان دلخواه',
      options: PREFERRED_TIME_OPTIONS,
      admin: { description: 'زمان دلخواه بیمار.' },
    },
    {
      name: 'note',
      type: 'textarea',
      label: 'توضیح بیمار',
      maxLength: 500,
      admin: { ...noFilter, description: 'توضیح بیمار.' },
    },
    {
      name: 'triage',
      type: 'select',
      hasMany: true,
      label: 'نشانه‌ها',
      options: TRIAGE_OPTIONS,
      validate: withRules(select, (value, { data }) =>
        data.kind === 'emergency' && (!Array.isArray(value) || value.length === 0)
          ? 'برای درخواست فوری، دست‌کم یک نشانه لازم است.'
          : true,
      ),
      access: { update: isAdminField },
      admin: { description: 'نشانه‌هایی که بیمار علامت زد.' },
    },
    {
      name: 'duplicateSubmissions',
      type: 'array',
      label: 'درخواست‌های تکراری',
      labels: { singular: 'درخواست تکراری', plural: 'درخواست‌های تکراری' },
      access: { create: never, update: never },
      admin: {
        ...readOnlyField,
        ...noFilter,
        description: M['admin.duplicates.help'],
        // Inside the array block: a ui field gets no field spacing and reads as the next field's.
        components: { afterInput: ['/admin/bookings/duplicates#DuplicatesEmpty'] },
      },
      fields: [
        { name: 'at', type: 'date', label: M['admin.duplicates.at'] },
        { name: 'name', type: 'text', label: M['admin.duplicates.name'] },
        { name: 'note', type: 'textarea', label: M['admin.duplicates.note'] },
        { name: 'serviceKey', type: 'text', label: M['admin.duplicates.serviceKey'] },
        { name: 'preferredTime', type: 'text', label: M['admin.duplicates.preferredTime'] },
        { name: 'sourceUrl', type: 'text', label: M['admin.duplicates.sourceUrl'] },
        // Labels as on the row; staff read the boxes, not codes.
        {
          name: 'triage',
          type: 'select',
          hasMany: true,
          label: M['admin.duplicates.triage'],
          options: TRIAGE_OPTIONS,
        },
        // The per-IP rule counts appended requests too (they add no row). Admins only: an editor
        // gets neither the value nor the field (Payload drops fields without read access).
        {
          name: 'ipHash',
          type: 'text',
          index: true,
          label: M['admin.duplicates.ipHash'],
          access: { read: isAdminField },
        },
        sidHashField(),
      ],
    },
    {
      // S10: requests past the 20 entries above; the handler adds 1 per request, in SQL.
      name: 'appendsDropped',
      type: 'number',
      label: B['booking.appendsDropped.label'],
      defaultValue: 0,
      access: { create: never, update: never },
      admin: {
        ...readOnlyField,
        ...noFilter,
        description: B['booking.appendsDropped.help'],
        condition: (data) => Number(data?.appendsDropped ?? 0) > 0,
      },
    },
    {
      name: 'flags',
      type: 'select',
      hasMany: true,
      label: 'علامت‌ها',
      options: [
        { label: 'تله', value: 'honeypot' },
        { label: 'ارسال خیلی سریع', value: 'too_fast' },
        { label: 'توکن نامعتبر', value: 'bad_token' },
        { label: 'محدودیت آی‌پی', value: 'ip_rate' },
        { label: 'محدودیت فوری آی‌پی', value: 'emergency_ip_rate' },
        { label: 'بازگردانده‌شده', value: 'restored' },
        { label: 'اولویت فوری برداشته شد', value: 'emergency_priority_removed' },
        { label: 'ثبت دستی', value: 'manual' },
      ],
      admin: {
        position: 'sidebar',
        description:
          'علامت‌های سیستم. «اولویت فوری برداشته شد» یعنی درخواست‌های فوری بعدی این شماره عادی حساب می‌شوند.',
      },
    },
    {
      name: 'heardFrom',
      type: 'select',
      label: 'آشنایی از',
      index: true,
      options: [
        { label: 'جست‌وجوی گوگل', value: 'google' },
        { label: 'نقشه: نشان، بلد، گوگل‌مپ', value: 'maps' },
        { label: 'اینستاگرام', value: 'instagram' },
        { label: 'معرفی دوستان و آشنایان', value: 'referral' },
        { label: 'بیمار قبلی کلینیک', value: 'returning' },
        { label: 'تابلوی کلینیک', value: 'signage' },
        { label: 'سایت نوبت‌دهی', value: 'directory' },
        { label: 'سایر', value: 'other' },
      ],
      admin: { position: 'sidebar', description: 'پاسخ بیمار به «از کجا با ما آشنا شدید؟».' },
    },
    {
      name: 'urgencyRank',
      type: 'number',
      label: 'ترتیب فوریت',
      index: true,
      admin: { hidden: true, ...noFilter },
    },
    {
      name: 'handledBy',
      type: 'relationship',
      relationTo: 'users',
      label: 'پیگیری‌کننده',
      admin: {
        ...readOnlyField,
        position: 'sidebar',
        description: 'نخستین کسی که وضعیت را از «جدید» تغییر داد.',
      },
    },
    {
      name: 'handledAt',
      type: 'date',
      label: 'زمان پیگیری',
      admin: { ...readOnlyField, position: 'sidebar', description: 'زمان نخستین پیگیری.' },
    },
    {
      // What the site recorded about the form: for the admin, never needed on a call.
      type: 'collapsible',
      label: M['admin.bookings.technical'],
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'listTitle',
          type: 'text',
          label: 'عنوان',
          admin: {
            ...readOnlyField,
            ...noFilter,
            description: 'عنوان فهرست؛ شماره کامل فقط داخل پرونده دیده می‌شود.',
          },
        },
        {
          name: 'serviceKey',
          type: 'text',
          label: 'شناسهٔ خدمت',
          validate: (value: unknown) =>
            value === null ||
            value === undefined ||
            (typeof value === 'string' && /^[a-z0-9-]+$/.test(value))
              ? true
              : 'شناسهٔ خدمت فقط حروف کوچک لاتین، رقم و خط تیره دارد.',
          admin: { description: 'شناسهٔ خدمت در لحظهٔ ثبت (حتی اگر خدمت بعداً حذف شود).' },
        },
        {
          name: 'formLocation',
          type: 'select',
          label: M['admin.bookings.formLocation'],
          options: (['hero', 'block', 'dialog', 'page', 'emergency', 'admin'] as const).map(
            (value) => ({ value, label: M[`admin.formLocation.${value}`] }),
          ),
          access: { update: isAdminField },
          admin: { description: 'فرمی که درخواست از آن آمد.' },
        },
        {
          name: 'sourceUrl',
          type: 'text',
          label: 'صفحهٔ ارسال',
          maxLength: 300,
          validate: (value: unknown) =>
            value === null ||
            value === undefined ||
            (typeof value === 'string' && value.startsWith('/'))
              ? true
              : 'فقط مسیر صفحه، با / شروع شود.',
          access: { update: isAdminField },
          admin: {
            ...noFilter,
            className: 'ltr-input',
            description: 'صفحه‌ای که فرم از آن ارسال شد.',
          },
        },
        {
          name: 'utm',
          type: 'group',
          label: 'کمپین',
          access: { update: isAdminField },
          admin: { ...noFilter, description: 'پارامترهای کمپین، اگر بود.' },
          // H34: utm_source and the rest, under Persian names.
          fields: (
            [
              ['source', 'منبع'],
              ['medium', 'رسانه'],
              ['campaign', 'نام کمپین'],
              ['term', 'کلیدواژه'],
              ['content', 'محتوا'],
            ] as const
          ).map(([name, label]) => ({ name, label, type: 'text' as const, maxLength: 100 })),
        },
        {
          name: 'device',
          type: 'select',
          label: 'دستگاه',
          options: [
            { label: 'موبایل', value: 'mobile' },
            { label: 'تبلت', value: 'tablet' },
            { label: 'دسکتاپ', value: 'desktop' },
            { label: 'نامشخص', value: 'unknown' },
          ],
          access: { update: isAdminField },
          admin: { description: 'نوع دستگاه (بدون ذخیرهٔ اطلاعات کامل مرورگر).' },
        },
        {
          name: 'ipHash',
          type: 'text',
          label: 'اثر آی‌پی',
          index: true,
          validate: (value: unknown) =>
            value === null ||
            value === undefined ||
            (typeof value === 'string' && /^[a-f0-9]{64}$/.test(value))
              ? true
              : 'اثر آی‌پی نامعتبر است.',
          access: { read: isAdminField, update: never },
          admin: {
            readOnly: true,
            ...noFilter,
            description: 'اثر یک‌طرفهٔ آی‌پی برای محدودیت‌ها. خود آی‌پی ذخیره نمی‌شود.',
          },
        },
        sidHashField(),
      ],
    },
  ]),
};
