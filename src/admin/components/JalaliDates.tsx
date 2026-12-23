'use client';

import { useTranslation } from '@payloadcms/ui';
import type { ReactNode } from 'react';

import { withJalaliDates } from '@/admin/dates';

/** `admin.components.providers`: the browser's half of withJalaliDates; the config does the server. */
export function JalaliDates({ children }: { children?: ReactNode }) {
  const { i18n } = useTranslation();
  // During render, above the page: Payload loads the locale late, then renders the dates.
  withJalaliDates(i18n.dateFNS);
  return children;
}
