import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import type { Clinic } from '@/payload-types';

import { PageBooking } from './parts';

vi.mock('@/components/booking/BookingForm', () => ({
  BookingForm: () => <form data-booking-form="block" />,
}));

const CLINIC = {
  phones: { landline: '+982155101054' },
  address: { fullFa: 'تهران، خانی‌آباد نو' },
  maps: {},
  hours: { weekly: [], holidays: [] },
} as unknown as Clinic;

// The column beside the form: the map, the address and the hours.
const aside = (markup: string) =>
  markup.match(
    /<form data-booking-form="block"><\/form><div data-tone="deep" class="([^"]+)"/,
  )?.[1];

describe('content pages booking block (family J)', () => {
  it('PB1 the address and the hours sit side by side on tablets (screens 11)', () => {
    const page = aside(renderToStaticMarkup(<PageBooking clinic={CLINIC} />));
    expect(page?.split(' ')).toContain('md:max-lg:grid-cols-2');
  });

  it('PB2 a room photo fills the column until the clinic has a map; the address page shows no map twice', () => {
    const src = (props: Partial<Parameters<typeof PageBooking>[0]>) =>
      /<img[^>]*src="([^"]+)"/.exec(
        renderToStaticMarkup(<PageBooking clinic={CLINIC} {...props} />),
      )?.[1];
    expect(src({})).toContain('lounge');
    expect(src({ photo: 'reception' })).toContain('reception');
    const map = { url: '/api/media/file/map.webp', width: 800, height: 600, alt: 'نقشه' };
    const clinic = { ...CLINIC, maps: { staticMap: map } } as unknown as Clinic;
    expect(src({ clinic })).toContain('map.webp');
    expect(src({ clinic, map: false })).toContain('lounge');
  });
});
