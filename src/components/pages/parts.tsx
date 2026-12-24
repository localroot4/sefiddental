import { BookingBase } from '@/components/booking/BookingBase';
import { ClinicPhoto } from '@/components/ui/ClinicPhoto';
import { HERO_NICHE, HERO_SIZES, HeroPhoto } from '@/components/ui/Media';
import { Niche, type NicheName } from '@/components/ui/Niche';
import { Picture } from '@/components/ui/Picture';
import { t, type MessageKey } from '@/i18n/fa';
import type { ClinicPhotoKey } from '@/lib/clinicPhotos';
import type { Clinic, Media } from '@/payload-types';

import { mediaOf } from './view';

/**
 * The inner heroes' media (family A), the page's LCP image: the photo the clinic set for the page,
 * else a niche of its service on the oak ledge, or one of the clinic's own room photos.
 */
export function HeroMedia(
  props: { media?: number | Media | null } & ({ niche: NicheName } | { photo: ClinicPhotoKey }),
) {
  const media = mediaOf(props.media);
  if (!media && 'niche' in props) {
    return (
      <Niche
        name={props.niche}
        sizes={HERO_SIZES}
        sill
        priority
        alt={t(`niche.${props.niche}` as MessageKey)}
        // `niche-hero`: the page-to-page transition carries it (globals.css); once per page.
        className={`niche-hero ${HERO_NICHE}`}
      />
    );
  }
  return (
    <HeroPhoto>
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
    </HeroPhoto>
  );
}

/**
 * The booking block of an inner page (family J; J-form on the address page, which shows the
 * address, the hours and the way there above). The sticky bar steps aside while it is in view (conversion.md 4), and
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
