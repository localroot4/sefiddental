'use client';

import { useEffect } from 'react';

import { track } from '@/lib/track/track';

/** The tier radios of a service page (RestorationTiers). */
const TIER_INPUT = 'restoration-tier';

/**
 * Sends `tier_select` with the chosen tier (CV9): a change of a tier radio by the user (a script's
 * `change` is no choice), or a click on a level's own booking link ([data-tier-pick]). The chrome's
 * booking route (src/components/chrome/bookingRoute.ts, `prefill`) fills a CTA's choice into the
 * form it routes to.
 */
export function HomeBookingPrefill(): null {
  useEffect(() => {
    const onChange = (event: Event) => {
      const input = event.target;
      if (event.isTrusted && input instanceof HTMLInputElement && input.name === TIER_INPUT) {
        track('tier_select', { location: 'tier', tier: input.value });
      }
    };
    const onClick = (event: Event) => {
      const link =
        event.target instanceof Element ? event.target.closest('[data-tier-pick]') : null;
      const tier = link?.getAttribute('data-tier');
      if (tier) track('tier_select', { location: 'tier', tier });
    };
    document.addEventListener('change', onChange);
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('change', onChange);
      document.removeEventListener('click', onClick, true);
    };
  }, []);
  return null;
}
