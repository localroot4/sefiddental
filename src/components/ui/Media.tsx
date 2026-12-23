import type { ReactNode } from 'react';

import { t } from '@/i18n/fa';
import { DEMO_PHOTOS, DEMO_WIDTHS, demoPhotoUrl, type DemoPhotoKey } from '@/lib/demoPhotos';
import { readEnv } from '@/lib/env';

import { cx } from './cx';
import { PLACEHOLDER_SURFACE } from './Feedback';
import { Icon } from './Icon';

/** The box of an inner hero's media: at the end side, never taller than the first screen. */
const HERO_BOX =
  'relative w-full justify-self-center md:max-w-[min(27rem,56svh)] md:justify-self-end';

/**
 * The 4:5 frame of an inner hero's photo, in the card radius: the arch and the ledge belong to the
 * renders (`Niche`). On a phone it is as wide as the text. The `<img>` inside fills it.
 */
export function HeroPhoto(props: { children: ReactNode }) {
  return (
    <div
      className={cx(
        HERO_BOX,
        'aspect-[4/5] max-w-[26rem] overflow-hidden rounded-card bg-surface-sunken',
      )}
    >
      {props.children}
    </div>
  );
}

/** The ledge of an inner page: 12 px past the niche on each side. Its end, not the niche's, is on
 * the grid edge, so the niche stands 12 px in. */
export const LEDGE = '[&>.sill]:-inset-x-3!';

/** An inner hero's niche. */
export const HERO_NICHE = `${HERO_BOX} mb-8 max-w-[min(20rem,48svh)] md:me-3 ${LEDGE}`;

/** `sizes` of an image in an inner hero. */
export const HERO_SIZES = '(min-width: 744px) 27rem, (min-width: 480px) 26rem, 92vw';

/** A plain 16:9 media frame in the card radius (an article's cover). */
export function MediaFrame(props: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        'relative aspect-video overflow-hidden rounded-card bg-surface-sunken',
        props.className,
      )}
    >
      {props.children}
    </div>
  );
}

/**
 * Whether this is the client preview (DEMO_CONTENT). Unset is off, so readEnv parses the flag only
 * when it is set: a page or a test without the full environment never needs it.
 */
export function onPreview(): boolean {
  return Boolean(process.env.DEMO_CONTENT) && readEnv().demoContent;
}

const srcSet = (key: DemoPhotoKey, ext: 'avif' | 'webp') =>
  DEMO_WIDTHS.map((w) => `${demoPhotoUrl(key, w, ext)} ${w}w`).join(', ');

/**
 * A dentist's missing portrait: a calm panel that fills its positioned frame. On the client
 * preview a demo dentist shows the `demo` photo instead, and a real one the caption «جای عکس: …»,
 * so the clinic knows which photo goes there; elsewhere the panel is decorative and keeps the
 * caption in `data-photo-slot` for QA.
 */
export function MediaPlaceholder(props: { caption: string; demo?: DemoPhotoKey; sizes?: string }) {
  if (props.demo && onPreview()) {
    const sizes = props.sizes ?? '(min-width: 1024px) 26rem, 84vw';
    const largest = DEMO_WIDTHS[DEMO_WIDTHS.length - 1] as number;
    return (
      <picture data-demo-photo={props.demo} className="absolute inset-0 block">
        <source type="image/avif" srcSet={srcSet(props.demo, 'avif')} sizes={sizes} />
        <img
          src={demoPhotoUrl(props.demo, largest, 'webp')}
          srcSet={srcSet(props.demo, 'webp')}
          sizes={sizes}
          alt={DEMO_PHOTOS[props.demo].alt}
          width={largest}
          height={(largest * 5) / 4}
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
        />
      </picture>
    );
  }
  return (
    <div
      data-photo-slot={props.caption}
      className={cx(
        'absolute inset-0 grid grid-rows-[minmax(0,1fr)_auto] gap-3 p-4 text-caption text-ink-muted',
        PLACEHOLDER_SURFACE,
      )}
    >
      <Icon name="image" size="custom" className="size-12 place-self-center text-ink-faint" />
      {onPreview() ? (
        <p className="max-w-[30ch]">
          <span className="font-semibold text-brand-strong">{t('ui.placeholder.prefix')}</span>{' '}
          {props.caption}
        </p>
      ) : null}
    </div>
  );
}
