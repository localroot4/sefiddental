import type { Doctor } from '@/payload-types';

import { DEMO_PHOTOS } from './demoPhotos';

/*
 * Demo content of the client preview (DEMO_CONTENT, src/lib/env.ts, refused on the live site):
 * stand-ins for the dentists and the digital workflow steps, so the preview looks complete before
 * the clinic sends them. Nothing is stored: the home view model and the dentists hub show these
 * only while nothing of that kind is published. Each one says what it is («فرضی», «طرح نمایشی»;
 * never «نمونه», which reads as a real case) and has no council number, degree, profile, JSON-LD or
 * booking binding. Cases and patient voices have no stand-in: those sections wait for real ones.
 */

/** Every demo line a visitor reads (the copy test of src/i18n/fa.test.ts reads them). */
export const DEMO_COPY = {
  label: 'طرح نمایشی',
  specialty: 'طرح نمایشی؛ نام و تخصص دندانپزشک اینجا می‌آید',
} as const;

/**
 * The clinic's two dentists (their own photos, names still to come) in the fields DentistList reads; the site adds
 * «دکتر» to the name. The empty slug gives no profile path, so no link, JSON-LD entry or booking
 * binding; the empty council number hides the council line; no photo shows the placeholder.
 */
export const DEMO_DOCTORS: Array<
  Pick<Doctor, 'id' | 'name' | 'slug' | 'specialty' | 'councilNumber'> & { photo: null }
> = ['۱', '۲'].map((digit, i) => ({
  id: -(i + 1),
  name: `فرضی ${digit}`,
  slug: '',
  specialty: DEMO_COPY.specialty,
  councilNumber: '',
  photo: null,
}));

/** The photo of each demo dentist, by position. */
export const DEMO_DOCTOR_PHOTOS = ['dentist-1', 'dentist-2'] as const;

/**
 * The home workflow while no `workflow` block is published (gap 48): four steps in the fields
 * WorkflowSection reads, each line saying the clinic's own text goes there, and the section's
 * heading when the page has no `workflow` row.
 */
export const DEMO_WORKFLOW_HEADING = 'روش دیجیتال درمان';
export const DEMO_WORKFLOW = [
  'اسکن و تصویر سه‌بعدی',
  'طراحی روی صفحه',
  'ساخت در لابراتوار',
  'لبخند نهایی',
].map((title) => ({
  title,
  text: `${DEMO_COPY.label}؛ شرح این گام به زبان کلینیک اینجا می‌آید.`,
}));

/** Every visible demo string, for the copy test. */
export function demoCopy(): string[] {
  return [
    ...Object.values(DEMO_COPY),
    ...DEMO_DOCTORS.map((d) => d.name),
    DEMO_WORKFLOW_HEADING,
    ...DEMO_WORKFLOW.flatMap((s) => [s.title, s.text]),
    ...Object.values(DEMO_PHOTOS).map((p) => p.alt),
  ];
}
