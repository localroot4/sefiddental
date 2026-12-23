import type { GlobalConfig } from 'payload';

import { globalAdmin } from '@/admin/entityAdmin';

import { Clinic } from './Clinic';
import { Features, Notifier, SeoDefaults, SystemState } from './Settings';

/** The four content globals plus the cron bookkeeping global (freeze decision 18); no API tab (H32). */
export const globals: GlobalConfig[] = [Clinic, SeoDefaults, Features, Notifier, SystemState].map(
  globalAdmin,
);
