'use client';

import { ConfirmationModal, toast, useModal } from '@payloadcms/ui';
import { useRouter } from 'next/navigation';
import { type ReactNode, useRef, useState } from 'react';

import { adminText } from '@/i18n/fa-admin';

import styles from './bookings.module.css';
import { errorMessage } from './format';
import { CALL_LIST_ID } from './tabs';

const TIMEOUT_MS = 15_000;

/**
 * «تماس گرفته شد»: after a confirm step (it cannot go back to «جدید»), one PATCH as the signed-in
 * user on the endpoint RowActions uses, so access, the history note and the audit log are the
 * record's own. Its `where` names the status too: a request a colleague has already moved on (an
 * appointment, spam) matches nothing and is not pulled back to «تماس گرفته شد».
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
  const { openModal } = useModal();
  const confirmSlug = `called-${id}`;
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
    const where = new URLSearchParams({
      depth: '0',
      'where[and][0][id][equals]': String(id),
      'where[and][1][status][equals]': 'new',
    });
    try {
      const response = await fetch(`/api/bookings?${where}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'contacted' }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) {
        const { docs } = (await response.json()) as { docs: unknown[] };
        if (docs.length > 0) toast.success(adminText('admin.calls.done', { name }));
        else toast.info(adminText('admin.calls.moved'));
        leave();
        return;
      }
      toast.error(
        response.status === 401 || response.status === 403
          ? adminText('admin.calls.session')
          : errorMessage(await response.json().catch(() => null)),
      );
    } catch {
      toast.error(adminText('admin.network'));
    }
    busy.current = false;
    setPending(false);
  };

  return (
    <>
      <button
        type="button"
        className={`${styles.callAction} ${styles.called}`}
        aria-label={adminText('admin.calls.calledAria', { name })}
        aria-busy={pending}
        disabled={pending}
        title={adminText('admin.calls.called')}
        onClick={() => openModal(confirmSlug)}
      >
        {icon}
      </button>
      <ConfirmationModal
        body={adminText('admin.calls.confirm', { name })}
        confirmingLabel={adminText('admin.bulk.pending')}
        confirmLabel={adminText('admin.calls.called')}
        heading={adminText('admin.calls.called')}
        modalSlug={confirmSlug}
        onConfirm={save}
      />
    </>
  );
}
