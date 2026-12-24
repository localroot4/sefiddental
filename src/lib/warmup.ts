import http from 'node:http';

import { PAGE_PATHS } from '@/lib/paths';

/** The pages most visits start on; the rest shares their code and their cached reads. */
const PATHS = ['/', PAGE_PATHS['services-hub'], PAGE_PATHS.booking];
const TIMEOUT_MS = 30_000;

const visit = (origin: string, site: URL, path: string) =>
  new Promise<number>((resolve) => {
    const request = http.get(
      new URL(path, origin),
      {
        // As the web server in front sends it, so the canonical-host rule answers with the page.
        headers: { host: site.host, 'x-forwarded-proto': site.protocol.slice(0, -1) },
        timeout: TIMEOUT_MS,
      },
      (response) => {
        response.resume();
        response.on('end', () => resolve(response.statusCode ?? 0));
        response.on('error', () => resolve(0));
      },
    );
    request.on('timeout', () => request.destroy());
    request.on('error', () => resolve(0));
  });

/**
 * Opens the first pages once after a start, one after the other, so the code and the content are in
 * memory before the first visitor comes. A page that fails here counts as 0.
 */
export async function warmUp(
  origin: string,
  siteUrl: string,
): Promise<Array<[path: string, status: number]>> {
  const site = new URL(siteUrl);
  const seen: Array<[path: string, status: number]> = [];
  for (const path of PATHS) seen.push([path, await visit(origin, site, path)]);
  return seen;
}
