// Browser launch profiles shared by playwright.config.ts and scripts/check-bundle.mjs. Plain
// erasable TypeScript without path aliases: Node imports it directly (type stripping).
import type { LaunchOptions } from '@playwright/test';

/**
 * The container ships Chromium 1194 at a fixed path, while Playwright 1.64 expects revision
 * 1248, so local runs point PW_CHROMIUM_EXECUTABLE at the container binary (freeze decision 13).
 * CI leaves it unset and uses the browser `npx playwright install chromium` downloads.
 */
export function chromiumExecutable(): string | undefined {
  const value = process.env.PW_CHROMIUM_EXECUTABLE?.trim();
  return value ? value : undefined;
}

/** Default launch: the container or CI Chromium, nothing else changed. */
export function defaultLaunch(): LaunchOptions {
  return { executablePath: chromiumExecutable() };
}
