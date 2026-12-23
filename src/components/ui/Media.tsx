import type { ReactNode } from 'react';

import { t } from '@/i18n/fa';
import { DEMO_PHOTOS, DEMO_WIDTHS, demoPhotoUrl, type DemoPhotoKey } from '@/lib/demoPhotos';
import { readEnv } from '@/lib/env';

import { cx } from './cx';
import { PLACEHOLDER_SURFACE } from './Feedback';
import { Icon } from './Icon';

/**
 * A photo in the niche's arch on its oak ledge, 4:5: the inner heroes' media beside `Niche`, which
 * draws the same shape around a render. The `<img>` inside fills it.
 */
export function NicheFrame(props: { children: ReactNode; className?: string }) {
  return (
    <div className={cx(HERO_NICHE, props.className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-niche bg-surface-sunken">
        {props.children}
      </div>
      <span aria-hidden="true" className="sill" />
    </div>
  );
}

/** The box of an inner hero's niche: at the end side, never taller than the first screen. */
export const HERO_NICHE =
  'relative mb-8 w-full max-w-[min(20rem,48svh)] justify-self-center md:max-w-[min(27rem,56svh)] md:justify-self-end';

/** `sizes` of an image in HERO_NICHE. */
export const HERO_SIZES = '(min-width: 744px) 27rem, 20rem';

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
