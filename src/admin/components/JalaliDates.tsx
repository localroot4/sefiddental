'use client';

import { useTranslation } from '@payloadcms/ui';
import { type ReactNode, useEffect } from 'react';

import { withJalaliDates } from '@/admin/dates';
import { withPersianNetworkError } from '@/admin/network';

/** `admin.components.providers`: the browser's half of withJalaliDates; the config does the server.
 * Also the one place that wraps the panel's fetch, for the message of a lost connection. */
export function JalaliDates({ children }: { children?: ReactNode }) {
  const { i18n } = useTranslation();
  // During render, above the page: Payload loads the locale late, then renders the dates.
  withJalaliDates(i18n.dateFNS);
  useEffect(() => {
    const original = window.fetch;
    window.fetch = withPersianNetworkError(original);
    return () => {
      window.fetch = original;
    };
  }, []);
  return children;
}
