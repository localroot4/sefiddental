'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const REFRESH_MS = 60_000;
const PROBE_MS = 5_000;

/**
 * The minutes left, the counts and new requests grow stale on a page left open: read again every
 * minute while it is on screen, and when the reader comes back to it. The health check goes first:
 * a refresh the server cannot answer (a deploy, a phone still offline after a call) makes Next load
 * the whole page anew, and an error page would replace the list for good.
 */
export function KeepFresh() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      fetch('/api/health', {
        method: 'HEAD',
        cache: 'no-store',
        signal: AbortSignal.timeout(PROBE_MS),
      }).then(
        (response) => {
          if (response.ok) router.refresh();
        },
        () => {}, // Unreachable: the next minute tries again.
      );
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [router]);
  return null;
}
