import { afterEach, describe, expect, it, vi } from 'vitest';

import { currentIndex, setupToc } from './toc';

afterEach(() => vi.unstubAllGlobals());

describe('the contents list', () => {
  it('TO1 the section on screen: the last heading over the reading line, else the first', () => {
    expect(currentIndex([500, 900], 1000)).toBe(0);
    expect(currentIndex([-800, 300, 900], 1000)).toBe(1);
    expect(currentIndex([-800, -300, -10], 1000)).toBe(2);
  });

  it('TO2 marks the one link of the section on screen, also for a Persian id', () => {
    let fire = () => {};
    let margin = '';
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: () => void, options: IntersectionObserverInit) {
          fire = callback;
          margin = options.rootMargin ?? '';
        }
        observe() {}
        disconnect() {}
      },
    );
    document.body.innerHTML = `<nav data-toc><a href="#a">1</a><a href="#${encodeURIComponent('هزینه')}">2</a></nav>
      <h2 id="a">a</h2><h2 id="هزینه">b</h2>`;
    const tops = [-400, 100];
    document.querySelectorAll('h2').forEach((h, i) => {
      h.getBoundingClientRect = () => ({ top: tops[i] }) as DOMRect;
    });
    const stop = setupToc(document);
    // Everything above the reading line counts as seen: a jump past a heading still fires.
    expect(parseInt(margin)).toBeGreaterThan(100_000);
    const current = () =>
      [...document.querySelectorAll('a')].map((a) => a.getAttribute('aria-current'));
    fire();
    expect(current()).toEqual([null, 'true']);
    tops.splice(0, 2, 100, 900);
    fire();
    expect(current()).toEqual(['true', null]);
    stop();
  });
});
