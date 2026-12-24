// The moving parts of the home page in a real browser: the tooth a drag turns, the two sticky scenes
// (the implant, the digital method), the service index, the photo in its arch; and what a visitor gets without motion,
// on a data saver or without JavaScript. Pure logic: src/components/home/behaviors/*.test.tsx.
import { expect, test, type Page, type TestInfo } from '@playwright/test';

function only(testInfo: TestInfo, ...projects: string[]): void {
  test.skip(!projects.includes(testInfo.project.name), `runs in ${projects.join(', ')}`);
}

const SEQUENCE = '[data-niche-sequence="seq"]';
const IMPLANT = '[data-niche-sequence="assembly"]';

/** The paths of the frame files the page has asked for. */
const frameRequests = (page: Page) => {
  const seen: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (/^\/niche\/(turn|seq|assembly)-(\d+)\//.test(pathname)) seen.push(pathname);
  });
  return seen;
};

/** Scrolls so that `progress` (0 to 1) of the sticky travel is behind the reader. */
const scrollInto = (page: Page, progress: number, scene = SEQUENCE) =>
  page.locator(scene).evaluate((el, p) => {
    const rect = el.getBoundingClientRect();
    const top = rect.top + scrollY + (rect.height - innerHeight) * p;
    window.scrollTo({ top, behavior: 'instant' });
  }, progress);

const hash = (page: Page, canvas: string) =>
  page.locator(canvas).evaluate((el) => (el as HTMLCanvasElement).toDataURL().length);

/** Layout shifts from the navigation on. */
const recordShifts = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    new PerformanceObserver((list) => {
      type Shift = PerformanceEntry & { value: number; hadRecentInput: boolean };
      for (const e of list.getEntries() as Shift[]) if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });

async function scrollDown(page: Page): Promise<void> {
  const step = Math.round(page.viewportSize()!.height * 0.6);
  for (let y = 0; ; y += step) {
    const end = await page.evaluate((top) => {
      window.scrollTo({ top, behavior: 'instant' });
      return top >= document.documentElement.scrollHeight - innerHeight;
    }, y);
    await page.waitForTimeout(60);
    if (end) return;
  }
}

test('T-HS1 the tooth: its frames come after load, a drag turns it, the page scroll is never held', async ({
  page,
}, testInfo) => {
  only(testInfo, 'desktop-light', 'phone-light');
  const frames = frameRequests(page);
  await page.goto('/');
  await page.waitForLoadState('load');
  expect(frames).toEqual([]);
  const tooth = page.locator('[data-niche-spin]');
  await expect(tooth).toHaveAttribute('data-ready', '', { timeout: 20_000 });
  expect(new Set(frames).size).toBe(48);
  const canvas = '[data-niche-spin] canvas';
  await expect(page.locator(canvas)).toBeVisible();
  // The greeting turn comes to rest.
  await page.waitForTimeout(1500);
  const rest = await hash(page, canvas);
  await tooth.scrollIntoViewIfNeeded();
  const box = (await tooth.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => hash(page, canvas)).not.toBe(rest);
  await expect(tooth).toHaveCSS('touch-action', 'pan-y pinch-zoom');
});

test('T-HS2 the digital method: the stage stays, the steps change in order and back, without a layout shift', async ({
  page,
  browserName,
}, testInfo) => {
  only(testInfo, 'desktop-light', 'tablet-dark', 'phone-light');
  await recordShifts(page);
  await page.goto('/');
  await page.waitForLoadState('load');
  const section = page.locator(SEQUENCE);
  await expect(section).toHaveAttribute('data-live', '');
  const steps = section.locator('[data-step]');
  const on = () =>
    steps.evaluateAll((els) => els.flatMap((el, i) => (el.hasAttribute('data-on') ? [i] : [])));
  await scrollInto(page, 0.02);
  const stage = section.locator('canvas');
  await expect.poll(on).toEqual([0]);
  const top = (await stage.locator('xpath=..').boundingBox())!.y;
  for (const [progress, step] of [
    [0.36, 1],
    [0.6, 2],
    [0.9, 3],
    [0.36, 1],
  ] as const) {
    await scrollInto(page, progress);
    await expect.poll(on, `${progress}`).toEqual([step]);
    await expect(steps.nth(step).locator('h3')).toBeInViewport();
    const box = (await stage.locator('xpath=..').boundingBox())!;
    expect(Math.abs(box.y - top), 'the stage holds').toBeLessThanOrEqual(1);
  }
  await expect(stage).toBeVisible();
  // The frames are what the reader sees: nothing lies over the canvas.
  const box = (await stage.boundingBox())!;
  expect(
    await page.evaluate(
      ([x, y]) => document.elementFromPoint(x!, y!)?.tagName,
      [box.x + box.width / 2, box.y + box.height / 2],
    ),
  ).toBe('CANVAS');
  if (browserName === 'chromium') {
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(
      0.01,
    );
  }
});

test('T-HS2b a reload or Back returns to the same place under the scene', async ({
  page,
  browserName,
}, testInfo) => {
  only(testInfo, 'desktop-light', 'tablet-dark', 'phone-light');
  // nsDocShell::ShouldDiscardLayoutState: a `no-store` page, as ours is for its nonce, keeps none.
  test.skip(browserName === 'firefox', 'Firefox restores no scroll place on `no-store` pages');
  await page.goto('/');
  await expect(page.locator(SEQUENCE)).toHaveAttribute('data-live', '');
  const below = page.locator('[data-scene="first-visit"]');
  const top = async () => Math.round((await below.boundingBox())!.y);
  await below.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForTimeout(300);
  const before = await top();
  const same = async (after: string) => {
    await expect(page.locator(SEQUENCE)).toHaveAttribute('data-live', '');
    await expect
      .poll(async () => Math.abs((await top()) - before), { message: after })
      .toBeLessThanOrEqual(8);
  };
  await page.reload();
  await same('reload');
  await page.goto('/qa/not-found');
  await page.goBack();
  await same('back');
});

test('T-HS3 a load and a full scroll shift nothing and end with every section visible', async ({
  page,
  browserName,
}, testInfo) => {
  only(testInfo, 'desktop-light', 'tablet-light', 'phone-dark');
  test.skip(browserName !== 'chromium', 'layout-shift entries are Chromium only');
  await recordShifts(page);
  await page.goto('/');
  await page.waitForLoadState('load');
  await page.evaluate(() => document.fonts.ready);
  await scrollDown(page);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(
    0.01,
  );
  // Behind the reader nothing is left faded.
  const faded = await page.locator('.rise').evaluateAll((els) =>
    els
      .filter((el) => el.getBoundingClientRect().bottom < innerHeight * 0.4)
      .filter((el) => getComputedStyle(el).opacity !== '1')
      .map((el) => el.textContent?.slice(0, 30)),
  );
  expect(faded).toEqual([]);
});

test('T-HS4 reduced motion: no frames, the four steps as a list with their pictures, no animation', async ({
  page,
}, testInfo) => {
  only(testInfo, 'desktop-light', 'phone-dark');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const frames = frameRequests(page);
  await page.goto('/');
  await page.waitForLoadState('load');
  const section = page.locator(SEQUENCE);
  await expect(section).not.toHaveAttribute('data-live');
  await scrollDown(page);
  await page.waitForTimeout(1500);
  expect(frames).toEqual([]);
  await expect(page.locator(IMPLANT)).not.toHaveAttribute('data-live');
  await expect(page.locator(`${IMPLANT} .asm-model img`)).toBeVisible();
  const stills = section.locator('[data-step] img');
  await expect(stills).toHaveCount(4);
  for (const still of await stills.all()) {
    await still.scrollIntoViewIfNeeded();
    await expect(still).toBeVisible();
    await expect
      .poll(() => still.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === 'running').length,
  );
  expect(running).toBe(0);
});

test('T-HS5 a data saver or a 2G line gets the pictures and the steps, never the frames', async ({
  page,
}, testInfo) => {
  only(testInfo, 'phone-light');
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'connection', {
      configurable: true,
      get: () => ({ saveData: true, effectiveType: '4g' }),
    });
  });
  const frames = frameRequests(page);
  await page.goto('/');
  await page.waitForLoadState('load');
  await scrollInto(page, 0.6);
  const steps = page.locator(`${SEQUENCE} [data-step]`);
  await expect(steps.nth(2)).toHaveAttribute('data-on', '');
  await expect(steps.nth(2).locator('img')).toBeVisible();
  await page.waitForTimeout(1200);
  expect(frames).toEqual([]);
});

test('T-HS6 without JavaScript every section, step and picture is there', async ({
  browser,
}, testInfo) => {
  only(testInfo, 'desktop-light', 'phone-light');
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('[data-niche-spin] img')).toBeVisible();
  await expect(page.locator(`${SEQUENCE} [data-step] h3`)).toHaveCount(4);
  for (const title of await page.locator(`${SEQUENCE} [data-step] h3`).all()) {
    await title.scrollIntoViewIfNeeded();
    await expect(title).toBeInViewport();
  }
  await context.close();
});

test('T-HS7 the service index: the pointed and the focused row bring their own picture', async ({
  page,
}, testInfo) => {
  only(testInfo, 'desktop-light');
  await page.goto('/');
  await page.waitForLoadState('load');
  const rows = page.locator('[data-service-index] li');
  const shown = () =>
    page
      .locator('[data-stage]')
      .evaluateAll((els) => els.flatMap((el, i) => (el.hasAttribute('data-on') ? [i] : [])));
  expect(await shown()).toEqual([0]);
  await rows.nth(3).hover();
  await expect.poll(shown).toEqual([3]);
  await rows.nth(1).locator('a').focus();
  await expect.poll(shown).toEqual([1]);
});

test('T-HS8 the service index follows the scroll, its pictures loaded before they are shown', async ({
  page,
}, testInfo) => {
  only(testInfo, 'desktop-light');
  await page.goto('/');
  await page.waitForLoadState('load');
  const rows = page.locator('[data-service-index] li');
  const stages = page.locator('[data-stage]');
  await page.mouse.move(2, 2);
  for (const i of [2, 4, 1]) {
    await rows.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(stages.nth(i)).toHaveAttribute('data-on', '');
    await expect
      .poll(() =>
        stages
          .nth(i)
          .locator('img')
          .evaluate((el) => (el as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  // All five are there by now, so a pointer never finds an empty niche.
  expect(
    await stages
      .locator('img')
      .evaluateAll((els) => (els as HTMLImageElement[]).filter((el) => !el.naturalWidth).length),
  ).toBe(0);
});

test('T-HS9 the clinic photo opens from an arch to its full measure and never moves the page', async ({
  page,
}, testInfo) => {
  only(testInfo, 'desktop-light', 'phone-light');
  await page.goto('/');
  const figure = page.locator('.portal');
  const photo = page.locator('.portal-photo');
  // How much of each side the arch hides (its second inset), 0 when the photo is fully open or the
  // browser has no scroll-driven animations.
  const hidden = () =>
    photo.evaluate((el) => {
      const [insets] = getComputedStyle(el).clipPath.replace('inset(', '').split(' round ');
      return Math.max(0, ...(insets ?? '').split(' ').map((v) => parseFloat(v) || 0));
    });
  if (await page.evaluate(() => CSS.supports('animation-timeline: view()'))) {
    expect(await hidden()).toBeGreaterThan(10);
  }
  // A scroll timeline moves with the next frame, not with the scroll call. Without scroll-driven
  // animations there is no clip at all.
  await figure.evaluate((el) => el.scrollIntoView({ block: 'end', behavior: 'instant' }));
  await expect.poll(hidden).toBe(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
});

test('T-HS11 the implant: the scroll puts its three parts in, in order and back', async ({
  page,
}, testInfo) => {
  only(testInfo, 'desktop-light', 'tablet-dark', 'phone-light');
  const frames = frameRequests(page);
  await page.goto('/');
  await page.waitForLoadState('load');
  const section = page.locator(IMPLANT);
  await expect(section).toHaveAttribute('data-live', '');
  const steps = section.locator('[data-step]');
  const on = () =>
    steps.evaluateAll((els) => els.flatMap((el, i) => (el.hasAttribute('data-on') ? [i] : [])));
  for (const [progress, step] of [
    [0.05, 0],
    [0.52, 1],
    [0.9, 2],
    [0.05, 0],
  ] as const) {
    await scrollInto(page, progress, IMPLANT);
    await expect.poll(on, `${progress}`).toEqual([step]);
    await expect(steps.nth(step).locator('h3')).toBeInViewport();
  }
  const stage = section.locator('canvas');
  await expect(stage).toBeVisible();
  await expect
    .poll(() => new Set(frames.filter((path) => path.includes('/assembly-'))).size)
    .toBe(48);
  // The drawing changes with the scroll, and the still picture under it is gone.
  const start = await hash(page, `${IMPLANT} canvas`);
  await scrollInto(page, 0.95, IMPLANT);
  await expect.poll(() => hash(page, `${IMPLANT} canvas`)).not.toBe(start);
  await expect(section.locator('.asm-model img')).toBeHidden();
});

test('T-HS10 the picked service opens with its niche moving to its place; reduced motion skips it', async ({
  page,
  browserName,
}, testInfo) => {
  only(testInfo, 'desktop-light');
  test.skip(browserName !== 'chromium', 'page-to-page transitions are progressive enhancement');
  await page.addInitScript(() => {
    addEventListener('pagereveal', (event) => {
      const { viewTransition } = event as Event & { viewTransition?: { ready: Promise<void> } };
      const names = document.documentElement.dataset;
      names.vt = '';
      void viewTransition?.ready.then(() => {
        names.vt = document
          .getAnimations()
          .map((a) => (a.effect as KeyframeEffect).pseudoElement)
          .join(' ');
      });
    });
  });
  const open = async () => {
    await page.goto('/');
    await page.waitForLoadState('load');
    const row = page.locator('[data-service-index] li').nth(1);
    await row.scrollIntoViewIfNeeded();
    await row.hover();
    await row.locator('a').click();
    await page.waitForURL((url) => url.pathname !== '/');
    await page.waitForLoadState('load');
    return page.locator('html');
  };
  await expect(await open()).toHaveAttribute('data-vt', /group\(niche\)/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(await open()).toHaveAttribute('data-vt', '');
});
