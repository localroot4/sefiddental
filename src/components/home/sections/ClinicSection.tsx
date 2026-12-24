import { ClinicPhoto } from '@/components/ui/ClinicPhoto';
import { cx } from '@/components/ui/cx';
import { TextLink } from '@/components/ui/TextLink';
import { t } from '@/i18n/fa';
import type { ClinicPhotoKey } from '@/lib/clinicPhotos';
import { PAGE_PATHS } from '@/lib/paths';

/** Under the wide room: a square and a wide one of the same height. */
const PHOTOS: ReadonlyArray<{
  photo: Extract<ClinicPhotoKey, 'reception' | 'lounge'>;
  sizes: string;
  img: string;
}> = [
  {
    photo: 'reception',
    sizes: '(min-width: 744px) 30vw, 94vw',
    img: 'aspect-[4/3] md:aspect-square',
  },
  { photo: 'lounge', sizes: '(min-width: 744px) 60vw, 94vw', img: 'aspect-[2/1]' },
];

/**
 * The clinic's rooms (family R), right under the promise: the real place before any service. The
 * reader walks in through the niche's own arch: the treatment room shows in an oak-rimmed arch that
 * opens to the full measure while the stage stays (`.portal`, globals.css; CSS alone, and without
 * scroll-driven animations the photo is simply open).
 */
export function ClinicSection() {
  return (
    <section data-home-section="clinic" data-family="R" aria-labelledby="home-clinic-title">
      <div className="portal">
        <div className="portal-stage mx-auto w-full max-w-content px-gutter">
          <h2 id="home-clinic-title" className="font-display text-display-2 font-bold">
            {t('home.clinic.heading')}
          </h2>
          <figure className="portal-figure">
            <span className="portal-view">
              <span aria-hidden="true" className="portal-rim" />
              <span className="portal-photo">
                <ClinicPhoto
                  photo="room"
                  sizes="(min-width: 1360px) 79rem, 94vw"
                  className="block size-full object-cover"
                />
              </span>
            </span>
            <figcaption className="mt-3 font-semibold">{t('home.clinic.room')}</figcaption>
          </figure>
        </div>
      </div>
      <div className="mx-auto w-full max-w-content px-gutter pt-6 md:pt-8">
        <ul className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          {PHOTOS.map(({ photo, sizes, img }) => (
            <li key={photo} className="rise">
              <figure>
                <span className="block overflow-clip rounded-card">
                  <ClinicPhoto
                    photo={photo}
                    sizes={sizes}
                    className={cx('block w-full object-cover', img)}
                  />
                </span>
                <figcaption className="mt-3 font-semibold">{t(`home.clinic.${photo}`)}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <TextLink standalone href={PAGE_PATHS.address} className="mt-4 -ms-2">
          {t('nav.address')}
        </TextLink>
      </div>
    </section>
  );
}
