import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { CatalogCategory } from '@/lib/data/catalog';

import { AssemblySection } from './AssemblySection';

const tree = (key: string) =>
  [
    { key: 'surgery', services: [{ key, navLabel: 'ایمپلنت دندان', path: '/خدمات/ایمپلنت' }] },
  ] as unknown as CatalogCategory[];

describe('the implant, part by part', () => {
  it('AS1 shows only while the implant service is published', () => {
    expect(renderToStaticMarkup(<AssemblySection tree={tree('crown')} />)).toBe('');
    expect(renderToStaticMarkup(<AssemblySection tree={[]} />)).toBe('');
  });

  it('AS2 is complete without scripts: the exploded view, three parts in order, the link', () => {
    const root = document.createElement('div');
    root.innerHTML = renderToStaticMarkup(<AssemblySection tree={tree('implant')} />);
    expect([...root.querySelectorAll('ol h3')].map((h) => h.textContent)).toEqual([
      'پایهٔ تیتانیومی',
      'اتصال',
      'روکش',
    ]);
    expect(root.querySelector('a')!.getAttribute('href')).toBe('/خدمات/ایمپلنت');
    expect(root.querySelector('img')!.getAttribute('loading')).toBe('lazy');
    expect(root.querySelector('[role="img"]')!.getAttribute('aria-label')).toBeTruthy();
    expect(root.querySelector('[data-live]')).toBeNull();
    expect(root.querySelector('canvas')!.hasAttribute('hidden')).toBe(true);
  });
});
