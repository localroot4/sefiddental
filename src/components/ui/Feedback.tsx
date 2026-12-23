import type { ReactNode } from 'react';

import { cx } from './cx';
import { Icon } from './Icon';

/**
 * The panel of content still to come: a dentist's missing photo (MediaPlaceholder) and the empty
 * states. Here, not in Media.tsx, so the island-safe HoursBadge (which imports Skeleton) never
 * reaches the message table.
 */
export const PLACEHOLDER_SURFACE = 'bg-surface-sunken';

/**
 * Skeleton bars (DESIGN.md Skeletons): sunken surface, 8 px radius, an opacity pulse that stops
 * under reduced motion. Shapes match the final layout; the container names what is loading.
 */
export function Skeleton(props: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx('block animate-pulse rounded-badge bg-line', props.className)}
    />
  );
}

/**
 * Empty state (DESIGN.md): one sentence that names the next step and one action, on the
 * placeholder panel with no outline.
 */
export function EmptyState(props: { children: ReactNode; action?: ReactNode }) {
  return (
    <div
      className={cx(
        'grid content-center justify-items-center gap-3 rounded-card px-6 py-12 text-center',
        PLACEHOLDER_SURFACE,
      )}
    >
      <Icon name="info" size="custom" className="size-[2rem] text-ink-faint" />
      <p className="text-small text-ink-muted">{props.children}</p>
      {props.action}
    </div>
  );
}

/**
 * The drawn success check (conversion.md 5.4 item 1): circle, then the tick 60% into the circle's
 * draw; already drawn under reduced motion (the durations become 0). 64 px, 48 px when compact.
 */
export function SuccessCheck(props: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx('shrink-0 text-success', props.compact ? 'size-12' : 'size-16')}
    >
      <circle
        cx="32"
        cy="32"
        r="29"
        pathLength={1}
        className="animate-draw [stroke-dasharray:1] [stroke-dashoffset:1]"
      />
      <path
        d="M20 33l8 8 16-17"
        pathLength={1}
        className="animate-draw [animation-delay:calc(var(--dur-4)*.6)] [stroke-dasharray:1] [stroke-dashoffset:1]"
      />
    </svg>
  );
}
