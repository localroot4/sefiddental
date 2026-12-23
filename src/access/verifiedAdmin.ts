import type { PayloadRequest } from 'payload';
import { totpAccess } from 'payload-totp';

import { hasRole } from './roles';

/**
 * An admin whose session passed the TOTP code. The plugin wraps collections and globals only, so
 * every custom endpoint and view checks it itself: `(await verifiedAdmin({ req })) === true`.
 */
export const verifiedAdmin = totpAccess(({ req }: { req: PayloadRequest }) =>
  hasRole(req.user, 'admin'),
);
