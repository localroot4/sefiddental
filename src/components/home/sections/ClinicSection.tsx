import { ClinicPhoto } from '@/components/ui/ClinicPhoto';
import { cx } from '@/components/ui/cx';
import { TextLink } from '@/components/ui/TextLink';
import { t } from '@/i18n/fa';
import type { ClinicPhotoKey } from '@/lib/clinicPhotos';
import { PAGE_PATHS } from '@/lib/paths';

/** The wide room first, then a square and a wide one of the same height. */
const PHOTOS: ReadonlyArray<{
  photo: Extract<ClinicPhotoKey, 'room' | 'reception' | 'lounge'>;
  sizes: string;
  item?: string;
  img: string;
}> = [
  {
    photo: 'room',
    sizes: '(min-width: 1360px) 79rem, 94vw',
    item: 'md:col-span-2',
    img: 'aspect-[4/3] md:aspect-[2/1]',
  },
  {
    photo: 'reception',
    sizes: '(min-width: 744px) 30vw, 94vw',
    img: 'aspect-[4/3] md:aspect-square',
  },
  { photo: 'lounge', sizes: '(min-width: 744px) 60vw, 94vw', img: 'aspect-[2/1]' },
];

/**
 * The clinic's rooms (family R), right under the promise: the real place before any service. The
 * wide photo opens to the full measure as it comes up (`.photo-open`, globals.css).
 */
export function ClinicSection() {
  return (
    <section
      data-home-section="clinic"
      data-family="R"
      aria-labelledby="home-clinic-title"
      className="mx-auto w-full max-w-content px-gutter pt-12 md:pt-16"
    >
      <h2 id="home-clinic-title" className="rise font-display text-display-2 font-bold">
        {t('home.clinic.heading')}
      </h2>
      <ul className="mt-6 grid gap-6 md:mt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-y-8">
        {PHOTOS.map(({ photo, sizes, item, img }) => (
          <li key={photo} className={item}>
            <figure>
              <span
                className={cx('block overflow-clip rounded-card', photo === 'room' && 'photo-open')}
              >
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
    </section>
  );
}
