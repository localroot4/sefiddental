import Link from 'next/link';
import type { ServerProps } from 'payload';

import { Glyph } from '@/admin/components/Glyph';
import dashboard from '@/admin/components/dashboard.module.css';
import { widgetRead } from '@/admin/widgets';
import { adminText } from '@/i18n/fa-admin';
import { ADMIN_ROUTE } from '@/lib/paths';
import { formatNumberFa } from '@/lib/persianText';
import { maskPhone, parseIranPhone, telHref } from '@/lib/phone';

import styles from './bookings.module.css';
import { CALL_LIST_ROWS, callAbout, type CallRow, deadline, loadCallList } from './callList';
import { CalledButton } from './CalledButton';
import { isVerifiedStaff } from './counts';
import { CALL_LIST_ID, cond, listHref } from './tabs';

function Row({ row, now }: { row: CallRow; now: Date }) {
  const named = row.name?.trim();
  // «با این بیمار تماس گرفته‌اید؟»: «بدون نام» is a label, not a person in a sentence.
  const name = named || adminText('admin.calls.thisPatient');
  const parsed = parseIranPhone(row.phone, { accept: 'mobile' });
  const about = callAbout(row);
  const due = deadline(row.callbackDueAt, now);
  const urgent = row.kind === 'emergency';
  const tone = urgent ? styles.urgent : due.late ? styles.late : '';
  return (
    <li className={styles.call}>
      <div className={styles.callWho}>
        <Link
          className={styles.callName}
          href={`${ADMIN_ROUTE}/collections/bookings/${row.id}`}
          prefetch={false}
        >
          {named || adminText('admin.calls.noName')}
        </Link>
        <p className={styles.callAbout}>
          {about}
          {about && parsed.ok ? '، ' : null}
          {parsed.ok ? <bdi dir="ltr">{maskPhone(parsed.e164)}</bdi> : null}
        </p>
      </div>
      <span className={`${styles.due} ${tone}`}>
        {urgent ? adminText('admin.calls.urgent', { due: due.text }) : due.text}
      </span>
      <div className={styles.callActions}>
        {parsed.ok ? (
          <a
            className={styles.callAction}
            href={telHref(parsed.e164)}
            aria-label={adminText('admin.calls.callAria', { name })}
            title={adminText('admin.calls.call')}
          >
            <Glyph name="phone" />
          </a>
        ) : null}
        <CalledButton id={row.id} name={name} icon={<Glyph name="check" />} />
      </div>
    </li>
  );
}

/** The widget body; null is a failed read. Presentational, so tests render it from rows. */
export function CallListBody({ rows, now }: { rows: CallRow[] | null; now: Date }) {
  return (
    <section aria-labelledby={CALL_LIST_ID} className={styles.today}>
      <div className={styles.panelHead}>
        {/* Takes the focus when a called row leaves the list (CalledButton). */}
        <h2 id={CALL_LIST_ID} className={styles.todayHeading} tabIndex={-1}>
          {adminText('admin.calls.heading')}
        </h2>
        <Link
          className={styles.panelLink}
          href={listHref(cond(0, 'status', 'equals', ['new']), 'urgencyRank')}
          prefetch={false}
          aria-label={adminText('admin.calls.allAria')}
        >
          {adminText('admin.nav.all')}
        </Link>
      </div>
      {rows === null ? (
        <p className={dashboard.error}>{adminText('admin.home.failed')}</p>
      ) : rows.length === 0 ? (
        <p className={styles.empty}>{adminText('admin.calls.empty')}</p>
      ) : (
        <>
          <ul className={styles.calls}>
            {rows.slice(0, CALL_LIST_ROWS).map((row) => (
              <Row key={row.id} row={row} now={now} />
            ))}
          </ul>
          {rows.length > CALL_LIST_ROWS ? (
            <p className={styles.callAbout}>
              {adminText('admin.calls.more', { n: formatNumberFa(CALL_LIST_ROWS) })}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

/** The dashboard's call list for TOTP-verified staff; masked numbers, the full one in the link. */
export async function CallList({ payload, user }: ServerProps) {
  if (!(await isVerifiedStaff(payload, user))) return null;
  const rows = await widgetRead('calls', () => loadCallList(payload));
  return <CallListBody rows={rows} now={new Date()} />;
}
