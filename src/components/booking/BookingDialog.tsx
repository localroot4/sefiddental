import { BOOKING_DIALOG_ID } from '@/components/chrome/ids';
import { IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { t } from '@/i18n/fa';
import { getClinic, getFeatures } from '@/lib/data/globals';
import { log } from '@/lib/log/logger';

import { BookingFormBody } from './BookingFormBody';
import { BookingFormIslandDeferred } from './BookingFormIslandDeferred';

const CLOSE = { command: 'close', commandfor: BOOKING_DIALOG_ID } as const;

/**
 * The booking dialog (conversion.md 5, freeze G7) for a page without an inline booking form:
 * the 404 and system pages, privacy, the success page, the emergency page, articles. Never on
 * home or on a page with a booking block (one form instance per page). The chrome's booking route
 * opens it from any «رزرو نوبت» link (`data-booking-cta`) with the link's service and tier, locks
 * the page scroll and moves focus (field, or heading on touch); Esc and «بستن» close it and focus
 * returns to the link (src/components/chrome/bookingRoute.ts, dialogs.ts). The closed-hours sheet
 * pattern: a bottom sheet under 1024 px, centered from 1024 px, never taller than the screen,
 * scrolling inside. The form's success state shows in place. Without JavaScript it never opens:
 * the links navigate to /رزرو-نوبت. With the database down it renders nothing, so the branded 404
 * still answers (CC-7) and its links navigate. Its island loads after `load`
 * (BookingFormIslandDeferred): until then, or if it fails to load, the links navigate too.
 */
export async function BookingDialog(props: {
  /** Off on the emergency page, which is where the link goes. */
  emergencyLink?: boolean;
}) {
  try {
    // The form's own reads: cached, so the form below reads them again for free.
    await Promise.all([getClinic(), getFeatures()]);
  } catch (err) {
    log.warn({ msg: 'booking_dialog_unavailable', err });
    return null;
  }
  return (
    <dialog
      id={BOOKING_DIALOG_ID}
      aria-labelledby="bk-dialog-title"
      data-booking-dialog=""
      className="mx-0 mt-auto mb-0 max-h-[100dvh] w-full max-w-none translate-y-full overflow-y-auto overscroll-contain rounded-t-card border border-b-0 border-line bg-surface-raised scroll-pt-16 scroll-pb-[calc(var(--space-6)+env(safe-area-inset-bottom))] px-6 pt-0 text-ink shadow-floating transition-[translate,opacity,display,overlay] transition-discrete duration-(--dur-3) backdrop:bg-backdrop open:translate-y-0 starting:open:translate-y-full lg:m-auto lg:max-h-[calc(100dvh-var(--space-12))] lg:max-w-[36rem] lg:translate-y-0 lg:rounded-card lg:scroll-pb-24 lg:border-b lg:opacity-0 lg:open:opacity-100 lg:starting:open:opacity-0"
    >
      {/* Sticky, so «بستن» stays in reach while the form scrolls inside a phone-high sheet; the sheet's
          scroll padding keeps a focused control below it. */}
      <div className="sticky top-0 z-10 -mx-6 flex justify-end bg-surface-raised px-3 pt-3">
        <IconButton label={t('booking.close')} icon={<Icon name="close" />} {...CLOSE} />
      </div>
      <BookingFormBody
        variant="full"
        instance="dialog"
        plain
        emergencyLink={props.emergencyLink}
        Island={BookingFormIslandDeferred}
      />
      {/* The sheet's bottom padding, sticky: content scrolls under it and fades out, so no control
          ever sits on the edge and a cut one shows there is more below. Clicks pass through it, and
          the sheet's scroll padding of the same height keeps a focused control above it; on a desktop
          that padding also clears the submit button, which stays in sight there. */}
      <div
        aria-hidden="true"
        className="pointer-events-none sticky bottom-0 -mx-6 h-[calc(var(--space-6)+env(safe-area-inset-bottom))] bg-linear-to-t from-surface-raised to-transparent lg:h-6"
      />
    </dialog>
  );
}
