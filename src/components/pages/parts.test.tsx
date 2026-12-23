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
  it('PB1 under 1024 px the footer right below has the address and the hours: the column stays only for the way there', () => {
    const column = (maps: object) =>
      aside(
        renderToStaticMarkup(<PageBooking clinic={{ ...CLINIC, maps } as unknown as Clinic} />),
      )?.split(' ');
    expect(column({})).toContain('max-lg:hidden');
    const there = column({ neshan: 'https://neshan.org/maps/x' });
    expect(there).toContain('grid');
    expect(there).not.toContain('max-lg:hidden');
  });

  it('PB2 a room photo fills the column until the clinic has a map; the address page shows no map twice', () => {
    const src = (props: Partial<Parameters<typeof PageBooking>[0]>) =>
      /<img[^>]*src="([^"]+)"/.exec(
        renderToStaticMarkup(<PageBooking clinic={CLINIC} {...props} />),
      )?.[1];
    expect(src({})).toContain('reception');
    expect(src({ photo: 'room' })).toContain('room');
    const map = { url: '/api/media/file/map.webp', width: 800, height: 600, alt: 'نقشه' };
    const clinic = { ...CLINIC, maps: { staticMap: map } } as unknown as Clinic;
    expect(src({ clinic })).toContain('map.webp');
    expect(src({ clinic, map: false })).toContain('reception');
  });

  it('PB3 the address page, which has the address and the hours above, does not repeat them', () => {
    const html = (map?: boolean) => renderToStaticMarkup(<PageBooking clinic={CLINIC} map={map} />);
    expect(html()).toContain(CLINIC.address.fullFa);
    expect(html()).toContain('<table');
    expect(html(false)).not.toContain(CLINIC.address.fullFa);
    expect(html(false)).not.toContain('<table');
  });
});
