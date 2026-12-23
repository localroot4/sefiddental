'use client';

import { toast } from '@payloadcms/ui';
import { useRouter } from 'next/navigation';
import { type ReactNode, useRef, useState } from 'react';

import { adminText } from '@/i18n/fa-admin';

import styles from './bookings.module.css';
import { errorMessage } from './format';
import { CALL_LIST_ID } from './tabs';

const TIMEOUT_MS = 15_000;

/**
 * «تماس گرفته شد»: the save RowActions uses, one PATCH as the signed-in user, so access, the
 * history note and the audit log are the record's own. It reads the status first: a request a
 * colleague has already moved on (an appointment, spam) is not pulled back to «تماس گرفته شد».
 */
export function CalledButton({
  id,
  name,
  icon,
}: {
  id: number | string;
  name: string;
  icon: ReactNode;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  // State arrives with the next render; a double click is faster.
  const busy = useRef(false);

  const save = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    // The row leaves with the refreshed list, so the button stays busy and focus goes to the list.
    const leave = () => {
      router.refresh();
      document.getElementById(CALL_LIST_ID)?.focus();
    };
    const url = `/api/bookings/${encodeURIComponent(String(id))}?depth=0`;
    const send = (init: RequestInit = {}) =>
      fetch(url, {
        credentials: 'same-origin',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        ...init,
      });
    try {
      let response = await send();
      if (response.ok) {
        const { status } = (await response.json()) as { status: string };
        if (status !== 'new') {
          toast.info(adminText('admin.calls.moved'));
          leave();
          return;
        }
        response = await send({
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'contacted' }),
        });
      }
      if (response.ok) {
        toast.success(adminText('admin.calls.done', { name }));
        leave();
        return;
      }
      toast.error(
        response.status === 401 || response.status === 403
          ? adminText('admin.calls.session')
          : response.status === 404
            ? adminText('admin.calls.gone')
            : errorMessage(await response.json().catch(() => null)),
      );
    } catch {
      toast.error(adminText('admin.network'));
    }
    busy.current = false;
    setPending(false);
  };

  return (
    <button
      type="button"
      className={`${styles.callAction} ${styles.called}`}
      aria-label={adminText('admin.calls.calledAria', { name })}
      aria-busy={pending}
      disabled={pending}
      title={adminText('admin.calls.called')}
      onClick={() => void save()}
    >
      {icon}
    </button>
  );
}
