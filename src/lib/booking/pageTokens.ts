import {
  claimsExpired,
  csrfFor,
  isWellFormedSid,
  issueTimeToken,
  MIN_AGE_MS,
} from '@/lib/formTokens';

/**
 * Tokens the booking and emergency pages render for the no-JS post, from the sid the proxy hands
 * over in `x-sefid-form-sid`. After a 419 (flash `renewTs`) the time token is renewed pre-aged,
 * so the visitor's next press is not flagged (D-K5); otherwise it is fresh. The old token may
 * belong to a form cookie that is gone, so its MAC is not checked: a bot that forges an old time
 * skips the 2 s trap here (exception to D-K5), never the honeypot or the limits; without it a real
 * patient without JavaScript would be flagged. Null without a sid.
 */
export function pageFormTokens(input: {
  sid: string | null | undefined;
  secrets: readonly string[];
  nowMs: number;
  ttlMs: number;
  renewTs?: string;
}): { csrf: string; ts: string } | null {
  const { sid, secrets } = input;
  if (!isWellFormedSid(sid ?? undefined)) return null;
  const [current] = secrets;
  if (!current) throw new Error('pageFormTokens: FORM_TOKEN_SECRET is not configured');
  const expired =
    input.renewTs !== undefined && claimsExpired(input.renewTs, input.nowMs, input.ttlMs);
  return {
    csrf: csrfFor(current, sid as string),
    ts: issueTimeToken(current, sid as string, input.nowMs, {
      preAgedMs: expired ? MIN_AGE_MS : 0,
    }),
  };
}
