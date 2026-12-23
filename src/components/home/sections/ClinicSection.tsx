import { ClinicPhoto } from '@/components/ui/ClinicPhoto';
import { cx } from '@/components/ui/cx';
import { t } from '@/i18n/fa';
import type { ClinicPhotoKey } from '@/lib/clinicPhotos';

// Tall photos stand in the niche's arch, wide ones in the card radius: the row has a rhythm.
const PHOTOS: ReadonlyArray<{ photo: ClinicPhotoKey; tall?: boolean }> = [
  { photo: 'reception', tall: true },
  { photo: 'lounge' },
  { photo: 'chair', tall: true },
  { photo: 'desk' },
  { photo: 'room' },
];

/**
 * The clinic's rooms (family F-rail): a native snap row that runs to both edges of the screen,
 * drawn along with a mouse as well (rail.ts). Focusable, so the arrow keys scroll it.
 */
export function ClinicSection() {
  return (
    <section
      data-home-section="clinic"
      data-family="R"
      aria-labelledby="home-clinic-title"
      className="pt-section"
    >
      <div className="mx-auto w-full max-w-content px-gutter">
        <h2 id="home-clinic-title" className="rise font-display text-display-2 font-bold">
          {t('home.clinic.heading')}
        </h2>
      </div>
      <ul
        data-rail=""
        tabIndex={0}
        aria-label={t('home.clinic.rail')}
        className="snap-row mt-8 flex snap-x gap-4 overflow-x-auto px-[max(var(--gutter),calc((100vw-var(--container))/2+var(--gutter)))] pb-2 select-none md:mt-12 md:gap-6 pointer-fine:cursor-grab pointer-fine:snap-none data-drag:cursor-grabbing"
      >
        {PHOTOS.map(({ photo, tall }) => (
          <li key={photo} className="shrink-0 snap-center">
            <figure className="grid gap-3">
              <ClinicPhoto
                photo={photo}
                sizes={tall ? '28rem' : '(min-width: 744px) 52rem, 38rem'}
                className={cx(
                  // On a phone every photo fits the screen, with its caption.
                  'h-[min(58svh,98vw)] w-auto md:h-[clamp(18rem,58svh,34rem)] max-w-none object-cover',
                  tall ? 'aspect-[4/5] rounded-niche' : 'aspect-[6/7] rounded-card md:aspect-[3/2]',
                )}
              />
              <figcaption className="font-semibold">
                {t(`home.clinic.${photo as 'lounge'}`)}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
