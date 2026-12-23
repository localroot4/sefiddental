import { DentistsLayout } from '@/components/home/sections/DentistsSection';
import type { Copy } from '@/components/home/sections/HomeSection';
import { DentistCard } from '@/components/ui/Cards';
import { MediaPlaceholder } from '@/components/ui/Media';
import { t } from '@/i18n/fa';
import { DEMO_DOCTOR_PHOTOS, DEMO_DOCTORS } from '@/lib/demoContent';

/**
 * The home dentists of the client preview (DEMO_CONTENT; getHomeData picks them while none is
 * published): the same section with a photo in each slot, and without what a demo item must not
 * carry: a scene id (homeEvents.ts sends `scene_view` for each one), the section intro and a
 * council line. The specialty line says that it is a demo.
 */
export function DemoDentistsSection(props: { copy: Copy }) {
  return (
    <DentistsLayout copy={props.copy ? { heading: props.copy.heading, intro: null } : null}>
      {DEMO_DOCTORS.map((doctor, i) => (
        <li key={doctor.id}>
          <DentistCard
            name={`${t('home.dentists.title')} ${doctor.name}`}
            specialty={doctor.specialty}
            media={
              <MediaPlaceholder caption={t('pages.photo.dentist')} demo={DEMO_DOCTOR_PHOTOS[i]} />
            }
          />
        </li>
      ))}
    </DentistsLayout>
  );
}
