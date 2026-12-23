import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { CatalogCategory } from '@/lib/data/catalog';
import { PAGE_PATHS } from '@/lib/paths';

import { ServicesSection } from './ServicesSection';

const ACCENTS = ['cosmetic', 'surgery', 'restorative', 'ortho', 'kids'] as const;

const tree: CatalogCategory[] = ACCENTS.map((accent, i) => ({
  id: i + 1,
  key: accent,
  title: `دسته ${i + 1}`,
  navLabel: `دسته ${i + 1}`,
  summary: null,
  icon: null,
  accent,
  standalone: false,
  path: `/خدمات/${accent}`,
  services: [
    { id: i + 10, key: `s${i}`, navLabel: 'خدمت', summary: null, path: '/x', priority: 0 },
  ],
}));

const copy = { heading: 'خدمات', intro: 'پنج دستهٔ درمان.' };

function render(props: Parameters<typeof ServicesSection>[0]): HTMLElement {
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<ServicesSection {...props} />);
  return host;
}

describe('ServicesSection', () => {
  it('renders nothing without a linkable category', () => {
    expect(render({ tree: [{ ...tree[0]!, path: null }], copy }).innerHTML).toBe('');
  });

  it('is one link per group with its services named, then «همهٔ خدمات», in catalogue order', () => {
    const host = render({ tree, copy });
    const hrefs = [...host.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([...tree.map((c) => c.path), PAGE_PATHS['services-hub']]);
    expect(host.querySelectorAll('ul h3')).toHaveLength(5);
    expect(host.querySelector('ul a')?.textContent).toContain('خدمت');
    expect(host.querySelector('h2')?.id).toBe('home-services-title');
    expect(host.querySelector('[style]')).toBeNull();
  });

  it('opens on the first group: its row and its image are on, one of each, in the server HTML', () => {
    const host = render({ tree, copy });
    const on = (selector: string) =>
      [...host.querySelectorAll(selector)].map((el) => el.hasAttribute('data-on'));
    expect(on('li')).toEqual([true, false, false, false, false]);
    expect(on('[data-stage]')).toEqual([true, false, false, false, false]);
    // The big image repeats the row's own picture, so readers skip it.
    expect(host.querySelector('.service-stage')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('has no heading and no dangling label when the section has no copy', () => {
    const host = render({ tree, copy: null });
    expect(host.querySelector('h2')).toBeNull();
    expect(host.querySelector('section')?.hasAttribute('aria-labelledby')).toBe(false);
  });
});
