/*
 * The clinic's own photos of its rooms, with nobody in them, so they need no consent and show on
 * every environment (public/photos, written by scripts/clinic-photos.mjs from
 * content/photos/clinic). Photos with a patient or a dentist stay in src/lib/demoPhotos.ts until
 * the clinic confirms the consent. No imports: the encoder reads this file.
 */
export const CLINIC_PHOTOS = {
  reception: { ratio: [4, 5], widths: [560], alt: 'پیشخوان چوبی پذیرش با دیوار سبز و گلدان' },
  lounge: { ratio: [3, 2], widths: [640, 860], alt: 'سالن انتظار با نیمکت چوبی دورتادور و گلدان' },
  chair: { ratio: [4, 5], widths: [480, 850], alt: 'صندلی دندانپزشک کنار یونیت آبی در اتاق درمان' },
  room: { ratio: [3, 2], widths: [640, 1280], alt: 'یونیت دندانپزشکی کنار پنجره در اتاق درمان' },
  desk: {
    ratio: [3, 2],
    widths: [640, 1280],
    alt: 'میز سبز کلینیک با عروسک‌ها و مدل دندان روی قفسه',
  },
  tray: { ratio: [3, 2], widths: [640, 1280], alt: 'ابزار دندانپزشکی در سینی فلزی از نزدیک' },
  entrance: { ratio: [4, 5], widths: [430], alt: 'در ورودی کلینیک با تابلوی سفید بالای آن' },
} as const satisfies Record<
  string,
  { ratio: readonly [number, number]; widths: readonly number[]; alt: string }
>;

export type ClinicPhotoKey = keyof typeof CLINIC_PHOTOS;
