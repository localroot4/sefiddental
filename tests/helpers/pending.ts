import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * The cases page ships with the first consented before/after pair (docs/content/gaps.md 6): the
 * checks that list it start by themselves once its route is in the source tree.
 */
export const casesRouteExists = (): boolean =>
  existsSync(path.resolve('src/app/(site)/r/cases/page.tsx'));
