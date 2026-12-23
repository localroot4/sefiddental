// Frame rate of the home page through a wheel scroll under 4x and 6x CPU throttling: numbers for a
// report (annotation and attachment), and a floor that a page which stops drawing would miss.
import { expect, test } from '@playwright/test';

import { collectGarbage, throttleCpu } from '../helpers/cpu';

const DURATION = 6000;

for (const rate of [4, 6] as const) {
  test(`T-PF${rate} home keeps drawing through a scroll under ${rate}x CPU throttling`, async ({
    page,
  }, testInfo) => {
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    await collectGarbage(page);
    const restore = await throttleCpu(page, rate);
    const sampling = page.evaluate(
      (duration) =>
        new Promise<number[]>((resolve) => {
          const deltas: number[] = [];
          const start = performance.now();
          let last = start;
          const tick = (now: number) => {
            deltas.push(now - last);
            last = now;
            if (now - start < duration) requestAnimationFrame(tick);
            else resolve(deltas.slice(1).sort((a, b) => a - b));
          };
          requestAnimationFrame(tick);
        }),
      DURATION,
    );
    for (const end = Date.now() + DURATION; Date.now() < end;) {
      await page.mouse.wheel(0, 160);
      await page.waitForTimeout(50);
    }
    const deltas = await sampling;
    await restore();
    const at = (q: number) => deltas[Math.floor((deltas.length - 1) * q)]!;
    const stats = {
      frames: deltas.length,
      medianFps: Math.round(1000 / at(0.5)),
      p95Ms: Math.round(at(0.95)),
      worstMs: Math.round(at(1)),
    };
    testInfo.annotations.push({ type: `frames ${rate}x`, description: JSON.stringify(stats) });
    await testInfo.attach(`frames-${rate}x.json`, {
      body: JSON.stringify(stats, null, 2),
      contentType: 'application/json',
    });
    expect(stats.medianFps).toBeGreaterThan(20);
  });
}
