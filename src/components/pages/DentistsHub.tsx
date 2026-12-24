import { JsonLd } from '@/components/seo/JsonLd';
import { RichBody } from '@/components/services/RichBody';
import { headingAnchors } from '@/components/services/view';
import { ButtonLink } from '@/components/ui/Button';
import { Alternating, Band, heroTitleSize, PageHero } from '@/components/ui/Layout';
import { Breadcrumbs } from '@/components/ui/Navigation';
import { t } from '@/i18n/fa';
import { getDoctors } from '@/lib/data/content';
import { getClinic } from '@/lib/data/globals';
import { DEMO_DOCTORS } from '@/lib/demoContent';
import { readEnv } from '@/lib/env';
import { buildPath, PAGE_PATHS } from '@/lib/paths';
import { breadcrumbNode, itemListNode, jsonLdGraph } from '@/lib/seo/jsonld';
import type { Page } from '@/payload-types';

import { DentistList } from './lists';
import { HeroMedia, PageBooking } from './parts';
import { contentBodies, dentistName } from './view';

/**
 * T-dentists-hub (docs/ia.md): hero (A), the dentists (F) or, before the client publishes one,
 * an empty state that names no one (freeze F9), how the team works when the page has that text
 * (K), booking (J). Exception: DEMO_CONTENT on the client preview only (docs/deploy.md 2.3),
 * labelled, refused on the live site.
 */
export async function DentistsHub({ page }: { page: Page }) {
  const [published, clinic] = await Promise.all([getDoctors(), getClinic()]);
  // Demo cards (DEMO_CONTENT) until a dentist is published: no profile, so no link, JSON-LD
  // entry or booking binding.
  const doctors = published.length === 0 && readEnv().demoContent ? DEMO_DOCTORS : published;
  const crumbs = [
    { label: t('pages.crumb.home'), href: '/' },
    { label: t('pages.dentists.crumb'), href: PAGE_PATHS['dentists-hub'] },
  ];
  const bodies = contentBodies(page.blocks);
  const { ids } = headingAnchors(bodies);
  return (
    <div data-page-type="dentists_hub">
      <PageHero
        titleSize={heroTitleSize(page.title)}
        breadcrumbs={<Breadcrumbs items={crumbs} />}
        title={page.title}
        // The lead introduces the dentists by name and council number; until one is published
        // it would promise what the empty state or the demo cards below cannot show.
        summary={published.length ? (page.lead ?? undefined) : undefined}
        actions={
          <ButtonLink
            size="lg"
            href={PAGE_PATHS.booking}
            track={{ event: 'booking_open', location: 'hero' }}
            data-booking-cta=""
          >
            {t('pages.book')}
          </ButtonLink>
        }
        media={<HeroMedia media={page.heroMedia} photo="chair" />}
      />
      <Alternating
        sections={[
          (tone) => (
            <Band id="dentists" family="F" title={t('pages.dentists.list')} tone={tone}>
              <DentistList doctors={doctors} />
            </Band>
          ),
          bodies.length
            ? (tone) => (
                <Band id="team" family="K" tone={tone}>
                  <div className="grid gap-8">
                    {bodies.map((body, i) => (
                      <RichBody key={i} data={body} ids={ids} />
                    ))}
                  </div>
                </Band>
              )
            : null,
        ]}
      />
      <PageBooking clinic={clinic} photo="reception" />
      <JsonLd
        data={jsonLdGraph(
          breadcrumbNode(crumbs.map((c) => ({ name: c.label, path: c.href }))),
          itemListNode(
            published.flatMap((doctor) => {
              const path = buildPath('doctors', doctor);
              return path ? [{ name: dentistName(doctor.name), path }] : [];
            }),
          ),
        )}
      />
    </div>
  );
}
