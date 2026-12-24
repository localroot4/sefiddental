import { IMAGE_VERSION } from '@/lib/imageVersion';

import { cx } from './cx';

/**
 * The niche set (design/renders, public/niche): one object in a lit green niche, 4:5, on an oak
 * sill. One image per service group and one that is true for each service, one per restoration level, one per workflow step.
 */
export type NicheName =
  | 'cosmetic'
  | 'implant'
  | 'care'
  | 'ortho'
  | 'child'
  | 'smile'
  | 'diastema'
  | 'gum'
  | 'denture'
  | 'shade'
  | 'wisdom'
  | 'crown'
  | 'canal'
  | 'scaling'
  | 'level1'
  | 'level2'
  | 'level3'
  | 'step1'
  | 'step2'
  | 'step3'
  | 'step4';

const OF: Record<string, NicheName> = {
  cosmetic: 'cosmetic',
  surgery: 'implant',
  'surgery-replacement': 'implant',
  restorative: 'care',
  ortho: 'ortho',
  orthodontics: 'ortho',
  kids: 'child',
  pediatric: 'child',
  'ceramic-laminate': 'cosmetic',
  'composite-veneer': 'smile',
  'smile-design': 'smile',
  diastema: 'diastema',
  bleaching: 'shade',
  'gum-lift': 'gum',
  implant: 'implant',
  overdenture: 'denture',
  'oral-surgery': 'wisdom',
  extraction: 'wisdom',
  'gum-surgery': 'gum',
  restoration: 'care',
  'inlay-onlay': 'level2',
  crown: 'crown',
  scaling: 'scaling',
  'root-canal': 'canal',
};

/** The niche of a service or a group by its key; a service without its own takes its group's. */
export const nicheOf = (key: string | null | undefined, group?: string | null): NicheName =>
  OF[key ?? ''] ?? OF[group ?? ''] ?? 'care';

const LEVELS: readonly NicheName[] = ['level1', 'level2', 'level3'];

/**
 * The niche of the n-th restoration level.
 * shortcut: three levels have an image; render a niche for a fourth before the clinic adds one.
 */
export const tierNiche = (index: number): NicheName | undefined => LEVELS[index];

const srcSet = (name: NicheName, ext: 'avif' | 'webp') =>
  [480, name.startsWith('step') ? 800 : 960]
    .map((width) => `/niche/${name}-${width}.${ext}${IMAGE_VERSION} ${width}w`)
    .join(', ');

/**
 * One niche image in the niche's own arch. `sizes` is the drawn width; `sill` lays the oak ledge
 * under it. Decorative without `alt`: a title beside it says what the group is.
 */
export function Niche(props: {
  name: NicheName;
  sizes: string;
  sill?: boolean;
  /** The page's LCP image: eager, at high priority. */
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  /** What the object is, where the picture stands for the page (its header); none beside a title. */
  alt?: string;
}) {
  return (
    <span className={cx('relative block', props.className)}>
      <picture>
        <source type="image/avif" srcSet={srcSet(props.name, 'avif')} sizes={props.sizes} />
        <img
          src={`/niche/${props.name}-480.webp${IMAGE_VERSION}`}
          srcSet={srcSet(props.name, 'webp')}
          sizes={props.sizes}
          alt={props.alt ?? ''}
          width={480}
          height={600}
          loading={props.priority ? 'eager' : 'lazy'}
          fetchPriority={props.priority ? 'high' : undefined}
          decoding={props.priority ? 'sync' : 'async'}
          className={cx('block aspect-[4/5] w-full rounded-niche object-cover', props.imgClassName)}
        />
      </picture>
      {props.sill ? <span aria-hidden="true" className="sill" /> : null}
    </span>
  );
}
