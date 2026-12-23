import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { HomeHero } from './HomeHero';
import type { TrustFact } from './homeView';

// The booking island's data readers need Payload; these tests need only its place.
vi.mock('@/components/booking/BookingForm', () => ({ BookingForm: () => <form /> }));

const FACTS: TrustFact[] = [
  { icon: 'check-circle', value: 'یک' },
  { icon: 'clock', value: 'دو', caption: 'شرح' },
];

function page(facts = FACTS): HTMLElement {
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(<HomeHero title="عنوان" subtext="شرح" facts={facts} />);
  return root;
}

describe('home hero markup', () => {
  it('HH1 the H1, the subtext and the booking form come before the picture', () => {
    const root = page();
    const order = [...root.querySelectorAll('h1, #hero-sub, form, picture')].map((el) =>
      el.tagName.toLowerCase(),
    );
    expect(order).toEqual(['h1', 'p', 'form', 'picture']);
    expect(root.querySelector('[style]')).toBeNull();
  });

  it('HH2 the still is the LCP image in the server HTML: eager, high priority, named; the canvas waits hidden', () => {
    const img = page().querySelector('[data-niche-spin] img')!;
    expect(img.getAttribute('fetchpriority')).toBe('high');
    expect(img.hasAttribute('loading')).toBe(false);
    expect(img.getAttribute('alt')).toBeTruthy();
    const canvas = page().querySelector('[data-niche-spin] canvas')!;
    expect(canvas.hasAttribute('hidden')).toBe(true);
    expect(canvas.getAttribute('aria-hidden')).toBe('true');
  });

  it('HH3 one list item per fact, a caption only where there is one; no fact, no list', () => {
    const items = [...page().querySelectorAll('[data-home-section="trust"] > li')];
    expect(items.map((li) => li.querySelectorAll('p').length)).toEqual([1, 2]);
    expect(page([]).querySelector('[data-home-section="trust"]')).toBeNull();
  });
});

describe('viewport units', () => {
  it('U-PH16 the home components and the site CSS size nothing in dvh or bare vh (svh or lvh only)', () => {
    // A dvh or vh box resizes as the phone toolbar hides, so the page under it would jump;
    // comments may still name the units.
    const dir = path.resolve('src/components/home');
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
      .map((file) => path.join(dir, file));
    const offenders = [...files, path.resolve('src/app/globals.css')].flatMap((file) =>
      readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(^|[^:])\/\/.*$/gm, '$1')
        .split('\n')
        .filter((line) => /\d(?:\.\d+)?d?vh\b|\bh-dvh\b/.test(line))
        .map((line) => `${path.relative(process.cwd(), file)}: ${line.trim()}`),
    );
    expect(offenders).toEqual([]);
  });
});
