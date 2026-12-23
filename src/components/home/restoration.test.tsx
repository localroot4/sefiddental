import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TIER_INPUT } from '@/components/booking/fields';
import { RestorationTiers } from '@/components/services/RestorationTiers';
import { track } from '@/lib/track/track';
import type { Service, ServiceTier } from '@/payload-types';

import { HomeBookingPrefill } from './HomeBookingPrefill';
import { RestorationSection } from './sections/RestorationSection';

vi.mock('@/lib/track/track', () => ({ track: vi.fn() }));

const service = { key: 'restoration', bookingGroup: 'restore' } as Service;
const TIERS = (['standard', 'vip', 'cip'] as const).map(
  (key) => ({ key, name: key.toUpperCase(), description: `${key} line`, service }) as ServiceTier,
);

afterEach(() => vi.mocked(track).mockClear());

describe('the restoration levels (F24, CV9)', () => {
  it('RS1 a niche, a name and a booking link per level, in order; none is chosen for the visitor', () => {
    const { container } = render(
      <RestorationSection tiers={TIERS} path="/x" copy={{ heading: 'h', intro: null }} />,
    );
    expect([...container.querySelectorAll('h3')].map((el) => el.textContent)).toEqual([
      'STANDARD',
      'VIP',
      'CIP',
    ]);
    expect(container.querySelectorAll('picture')).toHaveLength(3);
    const links = [...container.querySelectorAll<HTMLAnchorElement>('a[data-booking-cta]')];
    expect(links.map((a) => new URL(a.href).search)).toEqual([
      '?service=restoration&tier=standard',
      '?service=restoration&tier=vip',
      '?service=restoration&tier=cip',
    ]);
    // The booking route reads the choice from the link (CB11).
    expect(links.map((a) => a.dataset.tier)).toEqual(['standard', 'vip', 'cip']);
    expect(links.map((a) => a.dataset.bookingGroup)).toEqual(['restore', 'restore', 'restore']);
    expect(container.querySelector('input, [aria-current], [data-checked]')).toBeNull();
    expect(container.querySelector('[style]')).toBeNull();
  });

  it('RS2 a press on a level link sends tier_select with its tier; other links send nothing', () => {
    const { container } = render(
      <>
        <HomeBookingPrefill />
        <RestorationSection tiers={TIERS} path="/x" copy={null} />
      </>,
    );
    container.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(container.querySelector('a[href^="/x"]')!);
    expect(track).not.toHaveBeenCalled();
    fireEvent.click(container.querySelector('a[data-tier="vip"]')!);
    expect(vi.mocked(track).mock.calls).toEqual([
      ['tier_select', { location: 'tier', tier: 'vip' }],
    ]);
  });

  it("RS3 the service page's comparison sends tier_select once per change by the user", () => {
    render(
      <>
        <HomeBookingPrefill />
        <RestorationTiers service={service} tiers={TIERS} />
        <input type="radio" name="other" value="x" aria-label="other" />
      </>,
    );
    const cip = document.querySelector(`input[name="${TIER_INPUT}"][value="cip"]`)!;
    // A script's change is untrusted and no choice.
    cip.dispatchEvent(new Event('change', { bubbles: true }));
    fireEvent.click(document.querySelector('input[name="other"]')!);
    expect(track).not.toHaveBeenCalled();
    fireEvent.click(cip);
    expect(vi.mocked(track).mock.calls).toEqual([
      ['tier_select', { location: 'tier', tier: 'cip' }],
    ]);
  });

  it('RS4 a tier CTA carries its tier for the chrome route and booking_open (CB11, TL3)', () => {
    render(<RestorationTiers service={service} tiers={TIERS} />);
    const vip = [...document.querySelectorAll('a')].find((a) => a.href.includes('tier=vip'))!;
    expect(vip.hasAttribute('data-booking-cta')).toBe(true);
    expect(new URL(vip.href).searchParams.get('service')).toBe('restoration');
    expect(vip.getAttribute('data-tier')).toBe('vip');
  });
});
