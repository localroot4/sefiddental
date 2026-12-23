// Home (docs/ia.md T-home): the sections in reading order. The server HTML is the complete page;
// HomeScripts adds the turning tooth, the sticky workflow scene and the pointer touches to it.
import type { Metadata } from 'next';

import { DemoDentistsSection } from '@/components/demo/DemoSections';
import { HomeBookingPrefill } from '@/components/home/HomeBookingPrefill';
import { HomeHero } from '@/components/home/HomeHero';
import { HomeScripts } from '@/components/home/HomeScripts';
import { BookingSection } from '@/components/home/sections/BookingSection';
import { CasesSection } from '@/components/home/sections/CasesSection';
import { ClinicSection } from '@/components/home/sections/ClinicSection';
import { DentistsSection } from '@/components/home/sections/DentistsSection';
import { FaqSection } from '@/components/home/sections/FaqSection';
import { JourneySection } from '@/components/home/sections/JourneySection';
import { RestorationSection } from '@/components/home/sections/RestorationSection';
import { ServicesSection } from '@/components/home/sections/ServicesSection';
import { VoicesSection } from '@/components/home/sections/VoicesSection';
import { WorkflowSection } from '@/components/home/sections/WorkflowSection';
import { getHomeData, getHomePage } from '@/components/home/homeData';
import { heroSubtext, sectionCopy, trustFacts } from '@/components/home/homeView';
import { JsonLd } from '@/components/seo/JsonLd';
import { t } from '@/i18n/fa';
import { DEMO_WORKFLOW, DEMO_WORKFLOW_HEADING } from '@/lib/demoContent';
import { faqPageNode, jsonLdGraph } from '@/lib/seo/jsonld';
import { buildMetadata } from '@/lib/seo/metadata';
import { getSiteInputs, pageSeoFrom } from '@/lib/seo/siteInputs';
import type { Page } from '@/payload-types';

export async function generateMetadata(): Promise<Metadata> {
  const [page, { seo }] = await Promise.all([getHomePage(), getSiteInputs()]);
  return buildMetadata(
    { path: '/', title: page?.title ?? seo.siteName, seo: pageSeoFrom(page?.seo), kind: 'home' },
    seo,
  );
}

type Blocks = NonNullable<Page['blocks']>;

function block<T extends Blocks[number]['blockType']>(page: Page | null, type: T) {
  return page?.blocks?.find(
    (b): b is Extract<Blocks[number], { blockType: T }> => b.blockType === type,
  );
}

export default async function HomePage() {
  const data = await getHomeData();
  const { page, features, clinic } = data;
  const free = features.freeConsultation !== false;
  const steps = (block(page, 'steps')?.items ?? []).map(({ title, text }) => ({ title, text }));
  const faqs = (block(page, 'faq')?.items ?? []).map(({ question, answer }) => ({
    question,
    answer,
  }));
  const whatsapp =
    clinic.phones.whatsappVerified && clinic.phones.whatsapp
      ? `https://wa.me/${clinic.phones.whatsapp.replace(/^\+/, '')}?text=${encodeURIComponent(t('home.whatsappText'))}`
      : null;
  return (
    <>
      <div data-page-type="home">
        <HomeHero
          title={page?.title ?? clinic.nameFa}
          subtext={heroSubtext(page, free)}
          facts={trustFacts({
            freeConsultation: free,
            hours: data.hours,
            callbackMinutes: clinic.reception.callbackMinutes,
            insurers: data.insurers,
          })}
        />
        <ServicesSection tree={data.tree} copy={sectionCopy(page, 'services')} />
        <RestorationSection
          tiers={data.tiers}
          path={data.restoration?.path ?? null}
          copy={sectionCopy(page, 'restoration')}
        />
        {data.demo.workflow ? (
          <WorkflowSection
            items={DEMO_WORKFLOW}
            copy={sectionCopy(page, 'workflow') ?? { heading: DEMO_WORKFLOW_HEADING, intro: null }}
          />
        ) : (
          <WorkflowSection
            items={block(page, 'workflow')?.items ?? []}
            copy={sectionCopy(page, 'workflow')}
          />
        )}
        <CasesSection cases={data.cases} copy={sectionCopy(page, 'compare')} />
        <ClinicSection />
        {data.demo.dentists ? (
          <DemoDentistsSection copy={sectionCopy(page, 'dentists')} />
        ) : (
          <DentistsSection doctors={data.doctors} copy={sectionCopy(page, 'dentists')} />
        )}
        <VoicesSection testimonials={data.testimonials} copy={sectionCopy(page, 'voices')} />
        <div data-scene="first-visit">
          <JourneySection
            steps={steps}
            guidePath={data.firstVisitGuide}
            copy={sectionCopy(page, 'journey')}
          />
          <FaqSection
            faqs={faqs}
            copy={sectionCopy(page, 'faq')}
            phone={clinic.phones.landline}
            whatsapp={whatsapp}
          />
        </div>
        <BookingSection clinic={clinic} />
      </div>
      <HomeScripts />
      <HomeBookingPrefill />
      <JsonLd data={faqs.length ? jsonLdGraph(faqPageNode(faqs)) : null} />
    </>
  );
}
