import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { t } from '@/i18n/fa';
import type { Testimonial } from '@/payload-types';

import { VoicesSection } from './VoicesSection';

const voice = (id: number, quote: string | null) =>
  ({ id, patientLabel: `بیمار ${id}`, quote, poster: null, service: null }) as unknown as Omit<
    Testimonial,
    'service'
  > & { service: null };

describe('the patients’ voices', () => {
  it('VS1 a focusable named row with each published voice, its consent line and its words; no video', () => {
    const { container, getByRole } = render(
      <VoicesSection
        testimonials={[voice(1, 'یک'), voice(2, 'دو')]}
        copy={{ heading: 'h', intro: null }}
      />,
    );
    const row = getByRole('region', { name: t('home.voices.rail') });
    expect(row.getAttribute('tabindex')).toBe('0');
    expect(row.children).toHaveLength(2);
    expect(row.textContent).toContain('یک');
    expect(container.querySelector('video, [style]')).toBeNull();
  });

  it('VS2 no voice with words or a poster: no section at all, no demo in its place', () => {
    const html = (list: Parameters<typeof VoicesSection>[0]['testimonials']) =>
      render(<VoicesSection testimonials={list} copy={null} />).container.innerHTML;
    expect(html([])).toBe('');
    expect(html([voice(1, null)])).toBe('');
  });
});
