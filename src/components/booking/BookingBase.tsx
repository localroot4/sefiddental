import { ClinicPhoto } from '@/components/ui/ClinicPhoto';
import { cx } from '@/components/ui/cx';
import { DirectionsLinks, PhoneNumber } from '@/components/ui/Contact';
import { HoursTable } from '@/components/ui/Hours';
import { Icon } from '@/components/ui/Icon';
import { Section } from '@/components/ui/Layout';
import { Picture } from '@/components/ui/Picture';
import { t } from '@/i18n/fa';
import { toClinicHours } from '@/lib/data/clinicHours';
import type { EventLocation } from '@/lib/events/allowlist';
import type { ClinicPhotoKey } from '@/lib/clinicPhotos';
import { hoursTableNote } from '@/lib/hoursState';
import type { Clinic } from '@/payload-types';

import { BookingForm } from './BookingForm';
import type { BookingFormProps } from './BookingFormBody';

/**
 * The page's green foot (family J): the full booking form in a panel, beside the clinic's address,
 * hours, phones and directions on the ground; the footer's rounded top follows on the same green.
 * Every «رزرو نوبت» of the page scrolls here (the chrome's booking route), and the sticky bar
 * steps aside while it is in view (conversion.md 4). The panel sits beside the `deep` scope, so it
 * keeps the page's own colours. The static map shows once the clinic has one; until
 * then, beside the tall form, a photo of the waiting room. Under 1024 px the footer comes right
 * after the form with the same address, phones and hours, so only the way there stays here.
 */
export function BookingBase(props: {
  clinic: Clinic;
  form?: Pick<BookingFormProps, 'service' | 'dentist' | 'emergencyLink'>;
  /** Off on the address page, which has the map and the directions at its top. */
  map?: boolean;
  location?: EventLocation;
  /** Another room where the page already shows the waiting room. */
  photo?: ClinicPhotoKey;
}) {
  const { clinic } = props;
  const hours = toClinicHours(clinic);
  const map = clinic.maps?.staticMap;
  const withMap = props.map !== false;
  const wayThere =
    withMap && Object.values(clinic.maps ?? {}).some((value) => typeof value !== 'number' && value);
  return (
    <Section labelledBy="bk-block-title" tone="deep">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:gap-16 xl:gap-24">
        <BookingForm variant="full" instance="block" {...props.form} />
        <div
          data-tone="deep"
          className={cx('grid content-start gap-8', !wayThere && 'max-lg:hidden')}
        >
          <h2 className="font-display text-heading font-bold max-lg:hidden">
            {t('booking.visitHeading')}
          </h2>
          <div className="grid content-start gap-4">
            <p className="flex gap-3 max-lg:hidden">
              <Icon name="map-pin" className="mt-[.2em] text-oak" />
              <span>{clinic.address.fullFa}</span>
            </p>
            <p className="flex gap-3 max-lg:hidden">
              <Icon name="phone" className="mt-[.2em] text-oak" />
              <span className="flex flex-wrap gap-x-6">
                {[clinic.phones.landline, clinic.phones.mobile].map((phone) =>
                  phone ? <PhoneNumber key={phone} e164={phone} /> : null,
                )}
              </span>
            </p>
            {withMap ? (
              <DirectionsLinks
                maps={clinic.maps}
                location={props.location ?? 'block'}
                className="[&_svg]:text-oak"
              />
            ) : null}
          </div>
          <div className="max-lg:hidden">
            <HoursTable hours={hours} note={hoursTableNote(hours)} />
          </div>
          {withMap && typeof map === 'object' && map ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-card">
              <Picture
                media={map}
                sizes="(min-width: 1024px) 34rem, (min-width: 744px) 90vw, 100vw"
              />
            </div>
          ) : (
            <div className="hidden lg:block">
              <ClinicPhoto
                photo={props.photo ?? 'lounge'}
                sizes="34rem"
                className="aspect-[4/3] w-full rounded-card object-cover"
              />
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
