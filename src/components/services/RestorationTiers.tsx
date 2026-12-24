import { TIER_INPUT } from '@/components/booking/fields';
import { ButtonLink } from '@/components/ui/Button';
import { ltr } from '@/components/ui/ltr';
import { Niche, tierNiche } from '@/components/ui/Niche';
import { TierComparison, type TierColumn } from '@/components/ui/Tiers';
import { t } from '@/i18n/fa';
import { PAGE_PATHS } from '@/lib/paths';
import type { Service, ServiceTier } from '@/payload-types';

import { priceFromFa } from './view';

/** The anchor of the restoration tiers; /vip lands on it (freeze F24). */
export const TIERS_ANCHOR = 'سطح-ترمیم';

/** «رزرو نوبت، سطح VIP»: the button says what it books. */
const tierCta = (tier?: ServiceTier) =>
  `${t('services.book')}${tier ? `، ${t('services.tiers.level')} ${tier.name}` : ''}`;

/**
 * The restoration tiers with the visitor's choice (freeze G13): the comparison in choice mode and
 * one primary «رزرو نوبت» under it that carries the chosen tier, `?service=…&tier=…` (none until
 * a choice, F24). Every link is real; with JavaScript, the chrome's booking route puts the tier
 * into the page's booking block before it scrolls there. The restoration page shows every row;
 * `summary` (the pricing page) keeps the description and the price only.
 */
export function RestorationTiers(props: {
  service: { key: string; bookingGroup?: Service['bookingGroup'] | null };
  tiers: ServiceTier[];
  summary?: boolean;
}) {
  const { service } = props;
  const booking = `${PAGE_PATHS.booking}?service=${encodeURIComponent(service.key)}`;
  return (
    <TierComparison
      label={t('services.tiers.rail')}
      tiers={props.tiers.map((tier, i): TierColumn => {
        const price = priceFromFa(tier.priceFrom);
        const niche = tierNiche(i);
        return {
          key: tier.key,
          media: niche ? (
            <Niche
              name={niche}
              sizes="(min-width: 744px) 24rem, 84vw"
              imgClassName="aspect-[4/4.6] object-[50%_38%]"
            />
          ) : null,
          name: ltr(tier.name),
          summary: ltr(tier.description),
          rows: [
            ...(tier.materials && !props.summary
              ? [{ term: t('services.tiers.materials'), value: ltr(tier.materials) }]
              : []),
            ...(tier.highlights?.length && !props.summary
              ? [{ term: t('services.tiers.highlights'), value: ltr(tier.highlights.join('، ')) }]
              : []),
            ...(price ? [{ term: t('services.tiers.price'), value: price }] : []),
          ],
        };
      })}
      choice={{
        name: TIER_INPUT,
        legend: t('pages.tiers.legend'),
        badge: t('pages.tiers.chosen'),
        action: (key) => (
          <ButtonLink
            size="lg"
            href={key ? `${booking}&tier=${encodeURIComponent(key)}` : booking}
            track={{ event: 'booking_open', location: 'tier', serviceKey: service.key }}
            data-booking-cta=""
            data-booking-group={service.bookingGroup ?? undefined}
            data-tier={key ?? undefined}
          >
            {key ? tierCta(props.tiers.find((tier) => tier.key === key)) : t('services.book')}
          </ButtonLink>
        ),
      }}
    />
  );
}
