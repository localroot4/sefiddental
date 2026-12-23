import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import { IMAGE_VERSION } from './imageVersion';

it('IV1 the images carry the hash of their files, in the code and in the CSS', () => {
  const hash = createHash('sha256');
  for (const dir of ['public/niche', 'public/photos']) {
    const files = readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => `${entry.parentPath}/${entry.name}`)
      .sort();
    for (const file of files) hash.update(file).update(readFileSync(file));
  }
  const version = `?v=${hash.digest('hex').slice(0, 8)}`;
  expect(IMAGE_VERSION, 'write this value in imageVersion.ts and globals.css').toBe(version);
  const css = readFileSync('src/app/globals.css', 'utf8').match(
    /(?<=url\(')\/(?:niche|photos)\/[^']+/g,
  );
  expect(css?.every((url) => url.endsWith(version))).toBe(true);
});
