import { BookingBase } from '@/components/booking/BookingBase';
import { ClinicPhoto } from '@/components/ui/ClinicPhoto';
import { HERO_NICHE, HERO_SIZES, NicheFrame } from '@/components/ui/Media';
import { Niche, type NicheName } from '@/components/ui/Niche';
import { Picture } from '@/components/ui/Picture';
import type { ClinicPhotoKey } from '@/lib/clinicPhotos';
import type { Clinic, Media } from '@/payload-types';

import { mediaOf } from './view';

/**
 * The inner heroes' media (family A), the page's LCP image: the photo the clinic set for the page,
 * else a niche of its service group or one of the clinic's own room photos in the same arch.
 */
export function HeroMedia(
  props: { media?: number | Media | null } & ({ niche: NicheName } | { photo: ClinicPhotoKey }),
) {
  const media = mediaOf(props.media);
  if (!media && 'niche' in props) {
    return <Niche name={props.niche} sizes={HERO_SIZES} sill priority className={HERO_NICHE} />;
  }
  return (
    <NicheFrame>
      {media ? (
        <Picture media={media} crop="portrait" priority sizes={HERO_SIZES} />
      ) : 'photo' in props ? (
        <ClinicPhoto
          photo={props.photo}
          sizes={HERO_SIZES}
          priority
          className="size-full object-cover"
        />
      ) : null}
    </NicheFrame>
  );
}

/**
 * The booking block of an inner page (family J; J-form on the address page, which shows the map
 * and the directions above). The sticky bar steps aside while it is in view (conversion.md 4), and
 * the page's «رزرو نوبت» links scroll here (the chrome's booking route).
 */
export function PageBooking(props: {
  clinic: Clinic;
  map?: boolean;
  photo?: ClinicPhotoKey;
  service?: string;
  dentist?: string;
}) {
  return (
    <div
      data-section="booking"
      data-family={props.map === false ? 'J-form' : 'J'}
      data-sticky-hide=""
    >
      <BookingBase
        clinic={props.clinic}
        map={props.map}
        photo={props.photo}
        form={{ service: props.service, dentist: props.dentist }}
      />
    </div>
  );
}
