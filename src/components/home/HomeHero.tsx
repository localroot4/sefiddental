import { preload } from 'react-dom';

import { BookingForm } from '@/components/booking/BookingForm';
import { Icon } from '@/components/ui/Icon';
import { t } from '@/i18n/fa';
import { IMAGE_VERSION } from '@/lib/imageVersion';

import type { TrustFact } from './homeView';

const HERO = '/niche/hero';
const srcSet = (ext: 'avif' | 'webp') =>
  `${HERO}-720.${ext}${IMAGE_VERSION} 720w, ${HERO}-1200.${ext}${IMAGE_VERSION} 1200w`;
const SIZES = '(min-width: 1024px) 36rem, (min-width: 744px) 46vw, (min-width: 420px) 25rem, 92vw';
// The niche's opening inside the render (design/renders/niche.py): the frames and the light fill it.
const OPENING = 'absolute top-0 left-[5.78%] h-[93.93%] w-[88.44%] rounded-niche';

/**
 * The hero: the promise and one phone field beside a tooth in its lit niche, and the fact row
 * under them. The still is server HTML and the page's LCP image; `nicheSpin.ts` puts the turntable
 * frames over it after load (a drag turns the tooth) and moves the light with a fine pointer.
 */
export function HomeHero(props: { title: string; subtext: string; facts: TrustFact[] }) {
  preload(`${HERO}-720.avif${IMAGE_VERSION}`, {
    as: 'image',
    imageSrcSet: srcSet('avif'),
    imageSizes: SIZES,
    fetchPriority: 'high',
    type: 'image/avif',
  });
  return (
    <div className="mx-auto w-full max-w-content px-gutter">
      <section
        data-scene="hero"
        data-home-section="hero"
        data-family="M"
        aria-labelledby="hero-h1"
        className="grid gap-6 pt-6 md:grid-cols-2 md:items-center md:gap-8 md:py-12 lg:min-h-[min(calc(100svh-var(--nav-h)),53.75rem)] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,.88fr)] lg:gap-16 lg:pt-4 lg:pb-12"
      >
        <div className="grid min-w-0 content-start">
          <h1 id="hero-h1" className="font-display text-hero font-bold">
            {props.title}
          </h1>
          {props.subtext ? (
            <p id="hero-sub" className="mt-4 max-w-[40ch] text-body-lg text-ink-muted md:mt-6">
              {props.subtext}
            </p>
          ) : null}
          <BookingForm variant="compact" instance="hero" className="mt-6 md:mt-8" />
        </div>
        <div
          data-niche-spin=""
          className="group/spin relative aspect-[700/824] w-[min(100%,25rem)] touch-pan-y touch-pinch-zoom justify-self-center select-none md:w-[min(100%,64.5svh,36rem)] md:justify-self-end data-ready:cursor-grab data-ready:active:cursor-grabbing"
        >
          {/* The lamp is on the picture: WebKit composites an img with its own layer without
              painting it, and an image never painted is not its LCP. */}
          <picture className="niche-lamp block size-full">
            <source type="image/avif" srcSet={srcSet('avif')} sizes={SIZES} />
            <img
              src={`${HERO}-720.webp${IMAGE_VERSION}`}
              srcSet={srcSet('webp')}
              sizes={SIZES}
              alt={t('home.hero.alt')}
              width={700}
              height={824}
              fetchPriority="high"
              draggable={false}
              className="size-full object-contain"
            />
          </picture>
          <canvas data-niche-canvas="" aria-hidden="true" hidden className={OPENING} />
          <span
            data-niche-light=""
            aria-hidden="true"
            className={`${OPENING} niche-light pointer-events-none opacity-0 transition-opacity duration-(--dur-4) group-hover/spin:opacity-100`}
          />
        </div>
      </section>
      {props.facts.length > 0 ? (
        <ul
          data-scene="trust"
          data-home-section="trust"
          data-family="B"
          aria-label={t('home.trust.label')}
          className="mt-8 grid grid-cols-2 gap-x-4 gap-y-6 border-line py-8 md:mt-0 md:border-t lg:flex lg:justify-between lg:gap-8"
        >
          {props.facts.map((fact) => (
            <li key={fact.value} className="grid content-start gap-1 md:flex md:gap-3">
              <Icon name={fact.icon} size="custom" className="size-[1.75rem] text-brand" />
              <div>
                <p className="leading-[1.7] font-bold">{fact.value}</p>
                {fact.caption ? (
                  <p className="max-w-[26ch] text-caption text-ink-muted">{fact.caption}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
