import type { ReactNode } from 'react';

import { DentistCard } from '@/components/ui/Cards';
import { ButtonLink } from '@/components/ui/Button';
import { Picture } from '@/components/ui/Picture';
import { t } from '@/i18n/fa';
import { buildPath, PAGE_PATHS } from '@/lib/paths';
import type { Doctor, Service } from '@/payload-types';

import { HomeSection, media, type Copy } from './HomeSection';

type HomeDoctor = Omit<Doctor, 'services'> & { services: Service[] };

/** The heading with the link to every dentist, beside the portraits (family F). */
export function DentistsLayout(props: { scene?: string; copy: Copy; children: ReactNode }) {
  return (
    <HomeSection
      scene={props.scene}
      section="dentists"
      family="F"
      copy={props.copy}
      beside={
        <ButtonLink variant="secondary" href={PAGE_PATHS['dentists-hub']}>
          {t('home.dentists.all')}
        </ButtonLink>
      }
    >
      <ul className="grid grid-cols-2 gap-4 md:gap-6">{props.children}</ul>
    </HomeSection>
  );
}

/** The dentists: hidden until one is published. */
export function DentistsSection(props: { doctors: HomeDoctor[]; copy: Copy }) {
  if (props.doctors.length === 0) return null;
  return (
    <DentistsLayout scene="dentists" copy={props.copy}>
      {props.doctors.map((doctor) => {
        const photo = media(doctor.photo);
        return (
          <li key={doctor.id}>
            <DentistCard
              name={`${t('home.dentists.title')} ${doctor.name}`}
              specialty={doctor.specialty}
              councilLabel={t('ui.dentist.council')}
              councilNumber={doctor.councilNumber}
              href={buildPath('doctors', doctor) ?? undefined}
              media={
                photo ? (
                  <Picture
                    media={photo}
                    crop="portrait"
                    sizes="(min-width: 1024px) 24rem, (min-width: 744px) 45vw, 50vw"
                  />
                ) : null
              }
            />
          </li>
        );
      })}
    </DentistsLayout>
  );
}
