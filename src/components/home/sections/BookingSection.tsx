import { BookingBase } from '@/components/booking/BookingBase';
import type { Clinic } from '@/payload-types';

/** The home booking block (family J); no contextual emergency link here, by the client's wish. */
export function BookingSection(props: { clinic: Clinic }) {
  return (
    <div data-scene="booking" data-home-section="booking" data-family="J" data-sticky-hide="">
      <BookingBase
        clinic={props.clinic}
        form={{ emergencyLink: false }}
        photo="entrance"
        location="section"
      />
    </div>
  );
}
