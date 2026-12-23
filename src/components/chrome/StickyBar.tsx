import { Icon } from '@/components/ui/Icon';
import { cx } from '@/components/ui/cx';
import { t } from '@/i18n/fa';
import { PAGE_PATHS } from '@/lib/paths';
import { telHref } from '@/lib/phone';

// Icon beside label; the bar's 12 px padding leaves 48 px cells.
const CELL =
  'flex min-w-0 items-center justify-center gap-2 rounded-control border-[1.5px] px-4 text-small leading-[1.2] font-semibold whitespace-nowrap transition-[background-color,scale] active:scale-[.98]';
const HEIGHT = 'h-[calc(var(--sticky-bar-h)+env(safe-area-inset-bottom))]';

/**
 * The phone and tablet sticky bar (conversion.md 4): «تماس» | «رزرو نوبت». The spacer before it keeps the end of the page
 * clear of the bar, hidden or not, and matches the footer's ground. Hidden from 1024 px, while a
 * dialog is open (CSS: html's `data-modal` from dialogs.ts; `:has()`
 * only without JavaScript), and as ChromeScripts decides (`data-hidden`,
 * inert).
 */
export function StickyBar(props: { phone: string }) {
  return (
    <>
      {/* The footer's own ground under it. */}
      <div aria-hidden="true" className={cx(HEIGHT, 'bg-deep lg:hidden')} />
      <nav
        aria-label={t('nav.quick')}
        data-sticky-bar=""
        data-call-sheet=""
        className={cx(
          HEIGHT,
          'fixed inset-x-0 bottom-0 z-40 grid grid-cols-[auto_1fr] gap-2 border-t border-line bg-surface-raised px-gutter pt-3 pb-[calc(var(--space-3)+env(safe-area-inset-bottom))] transition-transform duration-(--dur-3) data-hidden:translate-y-[120%] lg:hidden',
          'in-data-modal:translate-y-[120%] noscript:[body:has(dialog[open])_&]:translate-y-[120%]',
        )}
      >
        <a
          href={telHref(props.phone)}
          data-track="call_click"
          data-location="sticky"
          className={cx(CELL, 'border-line-strong text-ink hover:bg-brand-soft')}
        >
          <Icon name="phone" size="sm" />
          {t('nav.quickCall')}
        </a>
        <a
          href={PAGE_PATHS.booking}
          data-booking-cta=""
          data-track="booking_open"
          data-location="sticky"
          className={cx(CELL, 'border-transparent bg-brand text-on-brand hover:bg-brand-strong')}
        >
          {t('nav.book')}
        </a>
      </nav>
    </>
  );
}
