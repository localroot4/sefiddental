import { ltr } from '@/components/ui/ltr';
import { Niche, tierNiche } from '@/components/ui/Niche';
import { TextLink } from '@/components/ui/TextLink';
import { t } from '@/i18n/fa';
import { PAGE_PATHS } from '@/lib/paths';
import type { ServiceTier } from '@/payload-types';

import { HomeSection, type Copy } from './HomeSection';

/**
 * The restoration levels (family D) on one oak shelf: the same crown with each level's finish, a
 * line, and a booking link that carries the level to the booking form (C15). None is preselected
 * or recommended (F24). Phones: a snap row, each level on its own sill.
 * shortcut: a level without an image is left out; render a niche for a fourth before adding one.
 */
export function RestorationSection(props: {
  tiers: ServiceTier[];
  path: string | null;
  copy: Copy;
}) {
  const tiers = props.tiers.flatMap((tier, i) => {
    const niche = tierNiche(i);
    return niche ? [{ ...tier, niche }] : [];
  });
  if (tiers.length === 0) return null;
  const service = typeof tiers[0]?.service === 'object' ? tiers[0].service : null;
  return (
    <HomeSection
      scene="restoration"
      section="restoration"
      family="D"
      copy={props.copy}
      tone="raised"
    >
      <ul
        tabIndex={0}
        aria-labelledby={props.copy ? 'home-restoration-title' : undefined}
        className="snap-row relative grid auto-cols-[78%] grid-flow-col gap-6 max-md:-mx-gutter max-md:snap-x max-md:snap-mandatory max-md:overflow-x-auto max-md:px-gutter md:auto-cols-fr md:gap-8 lg:gap-16"
      >
        {tiers.map((tier) => (
          <li key={tier.key} className="max-md:snap-center">
            <div className="shelf relative">
              <Niche
                name={tier.niche}
                sizes="(min-width: 744px) 26rem, 78vw"
                imgClassName="aspect-[4/4.6] object-[50%_38%]"
              />
            </div>
            <div className="mt-12 grid justify-items-start gap-1 md:mt-16">
              <h3 className="font-display text-heading font-bold">{ltr(tier.name)}</h3>
              <p className="max-w-[36ch] text-ink-muted">{ltr(tier.description)}</p>
              <TextLink
                standalone
                href={`${PAGE_PATHS.booking}?service=${service?.key ?? 'restoration'}&tier=${tier.key}`}
                track={{ event: 'booking_open', location: 'tier', serviceKey: service?.key }}
                data-booking-cta=""
                data-booking-group={service?.bookingGroup ?? undefined}
                data-tier={tier.key}
                data-tier-pick=""
                className="mt-2 -ms-2"
              >
                {t('home.book')} {ltr(tier.name)}
              </TextLink>
            </div>
          </li>
        ))}
      </ul>
      {props.path ? (
        <TextLink standalone href={`${props.path}#سطح-ترمیم`} className="mt-6 -ms-2">
          {t('home.restoration.compare')}
        </TextLink>
      ) : null}
    </HomeSection>
  );
}
