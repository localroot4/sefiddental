/*
 * The demo portraits of the client preview (DEMO_CONTENT, src/lib/env.ts, refused on the live
 * site): the clinic's own photos of its two dentists while their names and their consent are still
 * to come. Self-hosted under /demo-photos (scripts/clinic-photos.mjs). Every other photo slot
 * shows a niche (src/components/ui/Niche.tsx) or an empty room (src/lib/clinicPhotos.ts), on every
 * environment. No imports: the encoder reads this file.
 */

/** 4:5 files at these widths. */
export const DEMO_WIDTHS = [640, 1080] as const;

/** Each photo with its Persian alt (ends in «عکس نمایشی»). */
export const DEMO_PHOTOS = {
  'dentist-1': { alt: 'پرترهٔ دندانپزشک کلینیک با روپوش آبی؛ عکس نمایشی' },
  'dentist-2': { alt: 'پرترهٔ دندانپزشک کلینیک با روپوش سبز و لوپ؛ عکس نمایشی' },
} as const;

export type DemoPhotoKey = keyof typeof DEMO_PHOTOS;

export const demoPhotoUrl = (key: DemoPhotoKey, width: number, ext: 'avif' | 'webp') =>
  `/demo-photos/${key}-p${width}.${ext}`;
