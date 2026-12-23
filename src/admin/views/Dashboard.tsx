import type { DashboardViewServerProps } from '@payloadcms/next/views';
import { Gutter } from '@payloadcms/ui';
import Link from 'next/link';
import type { ServerProps } from 'payload';
import { Suspense } from 'react';

import { hasRole } from '@/access/roles';
import { CallList } from '@/admin/bookings/CallList';
import { BookingsToday } from '@/admin/components/BookingsToday';
import { BookingsTrend } from '@/admin/components/BookingsTrend';
import { ContentCalendar } from '@/admin/components/ContentCalendar';
import { ContentGapsSummary } from '@/admin/components/ContentGapsSummary';
import { Glyph } from '@/admin/components/Glyph';
import { KeepFresh } from '@/admin/components/KeepFresh';
import { SeoHealth } from '@/admin/components/SeoHealth';
import { greetingKey, quickActions } from '@/admin/dashboard';
import { adminText } from '@/i18n/fa-admin';
import { CLINIC_TZ, formatJalali, zonedDateKey } from '@/lib/jalali';

import styles from './Dashboard.module.css';

/** A panel's place while its read is in flight: the same frame, grey bars, no layout jump. */
function PanelSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className={styles.skeleton} aria-busy="true">
      <span className="sr-only">{adminText('admin.home.loading')}</span>
      <span className={styles.skeletonHeading} />
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className={styles.skeletonLine} />
      ))}
    </div>
  );
}

/**
 * `admin.components.views.dashboard`, «امروز»: the greeting with today's Jalali date, the day's
 * numbers, then the call list beside the week and the next publications. Each widget checks its
 * own role and TOTP session and streams in behind a skeleton; this view only lays them out. The
 * collections are in the navigation (Nav.tsx), one press away, so Payload's cards are not here.
 */
export function Dashboard(props: DashboardViewServerProps) {
  const { payload, permissions, user } = props;
  const now = new Date();
  const name = (user as { name?: string } | undefined)?.name?.trim();
  const greeting = adminText(greetingKey(now));
  const actions = quickActions(user, Boolean(permissions?.collections?.articles?.create));
  const widget = { payload, user, i18n: props.i18n, permissions } as ServerProps;

  return (
    <Gutter className={`dashboard ${styles.root}`}>
      <header className={styles.head}>
        <div className={styles.hello}>
          <h1 className={styles.greeting}>
            {name ? adminText('admin.home.hello', { greeting, name }) : greeting}
          </h1>
          <p className={styles.date}>
            <time dateTime={zonedDateKey(now, CLINIC_TZ)}>
              {formatJalali(now, 'EEEE d MMMM yyyy')}
            </time>
          </p>
        </div>
        {actions.length > 0 ? (
          <nav aria-label={adminText('admin.home.actions')} className={styles.actions}>
            {actions.map((action) => (
              <Link
                key={action.href}
                className={action.primary ? `${styles.action} ${styles.primary}` : styles.action}
                href={action.href}
                prefetch={false}
              >
                <Glyph name={action.icon} />
                {action.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>

      <Suspense fallback={<PanelSkeleton rows={2} />}>
        <BookingsToday {...widget} />
      </Suspense>

      <div className={styles.grid}>
        <Suspense fallback={<PanelSkeleton rows={6} />}>
          <CallList {...widget} />
        </Suspense>
        <div className={styles.side}>
          <Suspense fallback={<PanelSkeleton rows={4} />}>
            <BookingsTrend {...widget} now={now} />
          </Suspense>
          <Suspense fallback={<PanelSkeleton rows={2} />}>
            <ContentCalendar {...widget} />
          </Suspense>
        </div>
      </div>

      <div className={styles.pair}>
        <Suspense fallback={<PanelSkeleton />}>
          <SeoHealth {...widget} />
        </Suspense>
        <Suspense fallback={hasRole(user as object, 'admin') ? <PanelSkeleton rows={2} /> : null}>
          <ContentGapsSummary {...widget} />
        </Suspense>
      </div>
      <KeepFresh />
    </Gutter>
  );
}
