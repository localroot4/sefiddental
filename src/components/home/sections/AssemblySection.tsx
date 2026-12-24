import { TextLink } from '@/components/ui/TextLink';
import { t } from '@/i18n/fa';
import type { CatalogCategory } from '@/lib/data/catalog';
import { IMAGE_VERSION } from '@/lib/imageVersion';

/** In the order they go in: the scene marks them one after the other. */
const PARTS = ['screw', 'post', 'crown'] as const;

/**
 * The implant put together (family S): a cut jaw model on the page's own ground, the three parts
 * named beside it. The server HTML is the exploded view with its list; nicheSequence.ts makes it a
 * sticky stage where the scroll turns the screw in, sets the post and the crown (`.asm`,
 * globals.css). Shown while the implant service is published, and links to it; `own` is that
 * service's page itself.
 */
export function AssemblySection(props: { tree: CatalogCategory[]; own?: boolean }) {
  const service = props.tree.flatMap((c) => c.services).find((s) => s.key === 'implant');
  if (!service?.path) return null;
  const src = (ext: string, width: number) =>
    `/niche/assembly-still-${width}.${ext}${IMAGE_VERSION}`;
  const srcSet = (ext: string) => `${src(ext, 480)} 480w, ${src(ext, 800)} 800w`;
  const sizes = '(min-width: 1024px) 38rem, (min-width: 744px) 24rem, 80vw';
  return (
    <div data-scene="implant" data-home-section="implant" data-family="S">
      <section
        data-niche-sequence="assembly"
        aria-labelledby="home-implant-title"
        className="asm bg-surface-sunken"
      >
        <div className="asm-stage mx-auto w-full max-w-content px-gutter">
          <div className="asm-head">
            <h2 id="home-implant-title" className="font-display text-display-2 font-bold">
              {t('home.implant.heading')}
            </h2>
            <p className="mt-3 max-w-[34ch] text-body-lg text-ink-muted">
              {t('home.implant.lead')}
            </p>
            {props.own ? null : (
              <TextLink standalone href={service.path} className="mt-2 -ms-2">
                {service.navLabel}
              </TextLink>
            )}
          </div>
          <div className="asm-model" role="img" aria-label={t('home.implant.label')}>
            <picture>
              <source type="image/avif" srcSet={srcSet('avif')} sizes={sizes} />
              <img
                src={src('webp', 480)}
                srcSet={srcSet('webp')}
                sizes={sizes}
                alt=""
                width={480}
                height={600}
                loading="lazy"
                decoding="async"
              />
            </picture>
            <canvas data-niche-canvas="" aria-hidden="true" hidden />
          </div>
          <ol className="asm-parts">
            {PARTS.map((part, i) => (
              <li key={part} data-step="" data-on={i === 0 ? '' : undefined}>
                <h3 className="font-display text-heading font-bold">{t(`home.implant.${part}`)}</h3>
                <p className="max-w-[32ch] text-ink-muted">{t(`home.implant.${part}Text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
