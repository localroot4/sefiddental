import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { IMAGE_VERSION } from '@/lib/imageVersion';
import { track } from '@/lib/track/track';

import { frameUrl, loadOrder, nearest, wantsFrames } from './frames';
import { progressOf, setupNicheSequence, stepAt } from './nicheSequence';
import { setupNicheSpin } from './nicheSpin';
import { setupSceneView } from './sceneView';
import { setupServiceIndex } from './serviceIndex';

vi.mock('@/lib/track/track', () => ({ track: vi.fn() }));

/** jsdom has neither: every observer stays here, for a test to fire. */
class Observer {
  static all: Observer[] = [];
  seen = new Set<Element>();
  constructor(public fire: (entries: Array<{ isIntersecting: boolean; target: Element }>) => void) {
    Observer.all.push(this);
  }
  observe = (el: Element) => void this.seen.add(el);
  unobserve = (el: Element) => void this.seen.delete(el);
  disconnect = () => this.seen.clear();
}
const seeAll = () =>
  Observer.all.forEach((o) => {
    if (o.seen.size) o.fire([...o.seen].map((target) => ({ isIntersecting: true, target })));
  });

let reduced = false;
let stop = () => {};
let ticks: FrameRequestCallback[] = [];
/** Runs the frame loop `n` times. */
const frames = (n: number) => {
  for (let i = 0; i < n; i++) ticks.splice(0).forEach((tick) => tick(0));
};
/** The urls drawn on the canvas, in order. */
let drawn: string[] = [];
const loaded: string[] = [];

beforeEach(() => {
  reduced = false;
  ticks = [];
  drawn = [];
  loaded.length = 0;
  Observer.all = [];
  vi.stubGlobal('IntersectionObserver', Observer);
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
  vi.stubGlobal('requestAnimationFrame', (tick: FrameRequestCallback) => ticks.push(tick));
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      naturalWidth = 480;
      naturalHeight = 600;
      decode = () => {
        loaded.push(this.src);
        return Promise.resolve();
      };
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    clearRect: () => {},
    drawImage: (img: { src: string }) => drawn.push(img.src),
  } as never);
  HTMLElement.prototype.setPointerCapture = vi.fn();
});
afterEach(() => {
  stop();
  stop = () => {};
  document.body.innerHTML = '';
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.mocked(track).mockClear();
});

const pointer = (
  type: string,
  init: MouseEventInit & { pointerType?: string; pointerId?: number } = {},
) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, ...init });
  Object.defineProperty(event, 'pointerType', { value: init.pointerType ?? 'mouse' });
  Object.defineProperty(event, 'pointerId', { value: init.pointerId ?? 1 });
  return event;
};

describe('frame sets', () => {
  it('FR1 no frames for reduced motion, data saver or a 2G line', () => {
    const win = (reduce: boolean, connection?: object) =>
      ({ matchMedia: () => ({ matches: reduce }), navigator: { connection } }) as unknown as Window;
    expect(wantsFrames(win(false))).toBe(true);
    expect(wantsFrames(win(false, { effectiveType: '4g' }))).toBe(true);
    expect(wantsFrames(win(true))).toBe(false);
    expect(wantsFrames(win(false, { saveData: true }))).toBe(false);
    expect(wantsFrames(win(false, { effectiveType: 'slow-2g' }))).toBe(false);
  });

  it('FR2 the small set until the box needs more than 600 real pixels; density counts up to 2', () => {
    expect(frameUrl('turn', 300, 1)(7)).toBe(`/niche/turn-480/007.webp${IMAGE_VERSION}`);
    expect(frameUrl('seq', 320, 2)(63)).toBe(`/niche/seq-800/063.webp${IMAGE_VERSION}`);
    expect(frameUrl('seq', 300, 3)(0)).toBe(`/niche/seq-480/000.webp${IMAGE_VERSION}`);
  });

  it('FR3 the load order covers every frame once, coarse first; the closest loaded one stands in', () => {
    const order = loadOrder(64);
    expect(order.slice(0, 9)).toEqual([0, 8, 16, 24, 32, 40, 48, 56, 4]);
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i));
    expect(nearest([undefined, 'b', undefined, undefined, 'e'], 3)).toBe('e');
    expect(nearest([undefined, 'b'], 1)).toBe('b');
    expect(nearest([undefined, undefined], 1)).toBeNull();
  });
});

describe('the sticky scenes', () => {
  const page = (steps = 4, set = 'seq') => {
    document.body.innerHTML = `<div data-niche-sequence="${set}"><canvas data-niche-canvas hidden></canvas>${'<li data-step></li>'.repeat(steps)}</div>`;
    const section = document.querySelector<HTMLElement>('[data-niche-sequence]')!;
    const at = (top: number) =>
      (section.getBoundingClientRect = () => ({ top, height: 768 * 4 }) as DOMRect);
    at(2000);
    return { section, at };
  };
  const live = (section: Element) => section.hasAttribute('data-live');

  it('SQ1 the step and the place in the section', () => {
    expect([0, 0.24, 0.25, 0.47, 0.48, 0.72, 0.73, 1].map((p) => stepAt(p))).toEqual([
      0, 0, 1, 1, 2, 2, 3, 3,
    ]);
    expect(progressOf({ top: 100, height: 3000 }, 1000)).toBe(0);
    expect(progressOf({ top: -1000, height: 3000 }, 1000)).toBe(0.5);
    expect(progressOf({ top: -9000, height: 3000 }, 1000)).toBe(1);
    // A section no taller than the screen has nothing to travel.
    expect(progressOf({ top: -10, height: 500 }, 1000)).toBe(1);
  });

  it('SQ2 stays the plain list under reduced motion or without four steps', () => {
    reduced = true;
    let { section } = page();
    stop = setupNicheSequence(document);
    expect(live(section)).toBe(false);
    reduced = false;
    ({ section } = page(3));
    stop = setupNicheSequence(document);
    expect(live(section)).toBe(false);
    expect(Observer.all).toHaveLength(0);
  });

  it('SQ4 a reader who lands below the scene finds it at its last frame, not running through', async () => {
    const { section, at } = page();
    at(-768 * 3);
    stop = setupNicheSequence(document);
    expect(live(section)).toBe(true);
    await act(async () => seeAll());
    frames(1);
    expect(drawn).toEqual([`/niche/seq-480/063.webp${IMAGE_VERSION}`]);
  });

  it('SQ3 follows the scroll: marks the step, draws its frame, and gives the list back on stop', async () => {
    const { section, at } = page();
    stop = setupNicheSequence(document);
    expect(live(section)).toBe(true);
    expect(loaded).toHaveLength(0); // nothing before the section comes near
    await act(async () => seeAll());
    expect(loaded).toHaveLength(64);
    at(-768 * 3 * 0.6);
    frames(80);
    const steps = [...section.querySelectorAll('[data-step]')];
    expect(steps.map((step) => step.hasAttribute('data-on'))).toEqual([false, false, true, false]);
    expect(steps.map((step) => step.hasAttribute('data-past'))).toEqual([true, true, false, false]);
    expect(section.querySelector('canvas')!.hidden).toBe(false);
    // The stylesheet reads both: the still hides, and the rail marks its step.
    expect(section.hasAttribute('data-drawn')).toBe(true);
    expect(section.getAttribute('data-at')).toBe('2');
    expect(drawn.at(-1)).toBe(`/niche/seq-480/040.webp${IMAGE_VERSION}`);
    at(-768 * 3);
    frames(80);
    expect(drawn.at(-1)).toBe(`/niche/seq-480/063.webp${IMAGE_VERSION}`);
    stop();
    expect(live(section)).toBe(false);
    expect(section.hasAttribute('data-drawn') || section.hasAttribute('data-at')).toBe(false);
  });
});

describe('the implant and the digital method on one page', () => {
  it('SQ5 each scene draws its own set and marks its own steps', async () => {
    const scene = (set: string, steps: number) =>
      `<div data-niche-sequence="${set}"><canvas data-niche-canvas hidden></canvas>${'<li data-step></li>'.repeat(steps)}</div>`;
    document.body.innerHTML = scene('assembly', 3) + scene('seq', 4);
    const [implant, method] = document.querySelectorAll<HTMLElement>('[data-niche-sequence]');
    const place = (el: HTMLElement, top: number) =>
      (el.getBoundingClientRect = () => ({ top, height: 768 * 3 }) as DOMRect);
    place(implant!, -768 * 2 * 0.5);
    place(method!, 768 * 2);
    stop = setupNicheSequence(document);
    await act(async () => seeAll());
    expect(loaded.filter((src) => src.includes('/assembly-480/'))).toHaveLength(48);
    expect(loaded.filter((src) => src.includes('/seq-480/'))).toHaveLength(64);
    frames(2);
    const on = (el: HTMLElement) =>
      [...el.querySelectorAll('[data-step]')].map((step) => step.hasAttribute('data-on'));
    expect(on(implant!)).toEqual([false, true, false]);
    expect(on(method!)).toEqual([true, false, false, false]);
    expect(implant!.style.getPropertyValue('--wf')).toBe('0.5000');
    place(implant!, -768 * 2);
    frames(80);
    expect(on(implant!)).toEqual([false, false, true]);
    expect(drawn).toContain(`/niche/assembly-480/047.webp${IMAGE_VERSION}`);
  });
});

describe('the hero tooth', () => {
  const page = () => {
    document.body.innerHTML =
      '<div data-niche-spin><canvas data-niche-canvas hidden></canvas><i data-niche-light></i></div>';
    return document.querySelector<HTMLElement>('[data-niche-spin]')!;
  };
  const start = async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    stop = setupNicheSpin(document);
    await vi.advanceTimersByTimeAsync(1000);
  };

  it('SP1 turns a little once every frame is there, then follows a drag, nine pixels a frame', async () => {
    const box = page();
    await start();
    expect(box.hasAttribute('data-ready')).toBe(true);
    expect(loaded).toHaveLength(48);
    frames(200);
    expect(drawn.length).toBeGreaterThan(3); // the greeting turn, which comes to rest
    expect(ticks).toHaveLength(0);
    const rest = Number(drawn.at(-1)!.match(/(\d+)\.webp/)![1]);
    box.dispatchEvent(pointer('pointerdown', { clientX: 100 }));
    box.dispatchEvent(pointer('pointermove', { clientX: 190 }));
    frames(1);
    const turned = Number(drawn.at(-1)!.match(/(\d+)\.webp/)![1]);
    expect((turned - rest + 48) % 48).toBe(10);
    // Past the last frame it goes round.
    box.dispatchEvent(pointer('pointermove', { clientX: 100 - 9 * 48 }));
    frames(1);
    expect(Number(drawn.at(-1)!.match(/(\d+)\.webp/)![1])).toBe(rest);
  });

  it('SP5 turns with the page scroll while it is in view, 48 pixels a frame', async () => {
    const box = page();
    await start();
    frames(200);
    const frame = () => Number(drawn.at(-1)!.match(/(\d+)\.webp/)![1]);
    const rest = frame();
    seeAll();
    box.getBoundingClientRect = () => ({ top: -480 }) as DOMRect;
    frames(3);
    expect((frame() - rest + 48) % 48).toBe(10);
    // Out of view the loop ends.
    Observer.all.forEach((o) => o.fire([{ isIntersecting: false, target: box }]));
    frames(3);
    expect(ticks).toHaveLength(0);
  });

  it('SP2 no frames under reduced motion: the still stays and a drag does nothing', async () => {
    reduced = true;
    const box = page();
    await start();
    box.dispatchEvent(pointer('pointerdown', { clientX: 100 }));
    box.dispatchEvent(pointer('pointermove', { clientX: 190 }));
    frames(5);
    expect([loaded.length, drawn.length, box.hasAttribute('data-ready')]).toEqual([0, 0, false]);
    expect(box.setPointerCapture).not.toHaveBeenCalled();
  });

  it('SP4 a tooth held still before the release stays; a second finger does not take it', async () => {
    const box = page();
    await start();
    frames(200);
    const at = (type: string, clientX: number, timeStamp: number, pointerId = 1) => {
      const event = pointer(type, { clientX, pointerId });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      box.dispatchEvent(event);
    };
    at('pointerdown', 100, 0);
    at('pointermove', 190, 10);
    frames(1);
    const held = drawn.at(-1);
    at('pointerdown', 400, 20, 2);
    at('pointermove', 500, 30, 2);
    at('pointerup', 500, 40, 2);
    frames(1);
    expect(drawn.at(-1)).toBe(held);
    at('pointerup', 190, 900);
    frames(20);
    expect(drawn.at(-1)).toBe(held);
  });

  it('SP3 a missing frame keeps the still; the light follows a mouse, not a finger', async () => {
    vi.stubGlobal(
      'Image',
      class {
        src = '';
        decode = () => Promise.reject(new Error('404'));
      },
    );
    const box = page();
    await start();
    expect(box.hasAttribute('data-ready')).toBe(false);
    const light = box.querySelector('i')!;
    light.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect;
    box.dispatchEvent(pointer('pointermove', { clientX: 50, clientY: 50, pointerType: 'touch' }));
    expect(light.style.getPropertyValue('--x')).toBe('');
    box.dispatchEvent(pointer('pointermove', { clientX: 50, clientY: 50 }));
    expect([light.style.getPropertyValue('--x'), light.style.getPropertyValue('--y')]).toEqual([
      '25%',
      '50%',
    ]);
  });
});

describe('the smaller behaviours', () => {
  it('SI1 the pointed or focused row brings its image over the last one', () => {
    document.body.innerHTML = `<div data-service-index>
      <ul><li data-on><a href="/a">a</a></li><li><a href="/b">b</a></li></ul>
      <div><i data-stage data-on></i><i data-stage></i></div></div>`;
    stop = setupServiceIndex(document);
    const state = () =>
      [...document.querySelectorAll('li, [data-stage]')].map((el) =>
        el.hasAttribute('data-on') ? 'on' : el.hasAttribute('data-was') ? 'was' : '',
      );
    const [a, b] = document.querySelectorAll('a');
    b!.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(state()).toEqual(['', 'on', 'was', 'on']);
    a!.dispatchEvent(new Event('focusin', { bubbles: true }));
    expect(state()).toEqual(['on', '', 'on', 'was']);
    // Between the rows nothing changes.
    document.querySelector('ul')!.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(state()).toEqual(['on', '', 'on', 'was']);
  });

  it('SI2 the row at the middle of the screen is shown; the hidden pictures load when the stage is near', () => {
    document.body.innerHTML = `<div data-service-index>
      <ul><li data-on></li><li><a href="/b">b</a></li><li></li></ul>
      <div id="stage"><i data-stage data-on><img loading="lazy"></i><i data-stage><img loading="lazy"></i><i data-stage></i></div></div>`;
    stop = setupServiceIndex(document);
    const [middle, near] = Observer.all;
    const rows = [...document.querySelectorAll('li')];
    middle!.fire([
      { isIntersecting: false, target: rows[0]! },
      { isIntersecting: true, target: rows[2]! },
    ]);
    const on = () => rows.map((row) => row.hasAttribute('data-on'));
    expect(on()).toEqual([false, false, true]);
    // A focused row stays, whatever the scroll brings to the middle.
    document.querySelector('a')!.focus();
    middle!.fire([{ isIntersecting: true, target: rows[2]! }]);
    expect(on()).toEqual([false, true, false]);
    const loading = () => [...document.images].map((img) => img.getAttribute('loading'));
    near!.fire([{ isIntersecting: false, target: document.querySelector('#stage')! }]);
    expect(loading()).toEqual(['lazy', 'lazy']);
    near!.fire([{ isIntersecting: true, target: document.querySelector('#stage')! }]);
    expect([...document.images].map((img) => img.loading)).toEqual(['eager', 'eager']);
  });

  it('SV1 scene_view goes out once per section, with its scene id', () => {
    document.body.innerHTML = '<div data-scene="services"></div><div data-scene="faq"></div>';
    stop = setupSceneView(document);
    seeAll();
    seeAll();
    expect(vi.mocked(track).mock.calls).toEqual([
      ['scene_view', { location: 'services' }],
      ['scene_view', { location: 'faq' }],
    ]);
  });
});
