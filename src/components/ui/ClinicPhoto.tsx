import { CLINIC_PHOTOS, type ClinicPhotoKey } from '@/lib/clinicPhotos';
import { IMAGE_VERSION } from '@/lib/imageVersion';

/**
 * One of the clinic's own room photos (src/lib/clinicPhotos.ts): `<picture>` with AVIF, then
 * WebP, at its own ratio; `className` sizes and rounds the `<img>`.
 */
export function ClinicPhoto(props: {
  photo: ClinicPhotoKey;
  sizes: string;
  /** The page's LCP image: eager, at high priority. */
  priority?: boolean;
  className?: string;
}) {
  const { ratio, widths, alt } = CLINIC_PHOTOS[props.photo];
  const width = widths[widths.length - 1] as number;
  const srcSet = (ext: 'avif' | 'webp') =>
    widths.map((w) => `/photos/${props.photo}-${w}.${ext}${IMAGE_VERSION} ${w}w`).join(', ');
  return (
    <picture data-clinic-photo={props.photo} className="contents">
      <source type="image/avif" srcSet={srcSet('avif')} sizes={props.sizes} />
      <img
        src={`/photos/${props.photo}-${width}.webp${IMAGE_VERSION}`}
        srcSet={srcSet('webp')}
        sizes={props.sizes}
        alt={alt}
        width={width}
        height={Math.round((width * ratio[1]) / ratio[0])}
        loading={props.priority ? 'eager' : 'lazy'}
        fetchPriority={props.priority ? 'high' : undefined}
        decoding={props.priority ? 'sync' : 'async'}
        className={props.className}
      />
    </picture>
  );
}
