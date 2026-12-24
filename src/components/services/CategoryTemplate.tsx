import { JsonLd } from '@/components/seo/JsonLd';
import { HeroMedia, PageBooking } from '@/components/pages/parts';
import { IndexList } from '@/components/ui/Cards';
import { Alternating, Band, heroTitleSize, PageHero } from '@/components/ui/Layout';
import { ltr } from '@/components/ui/ltr';
import { Breadcrumbs } from '@/components/ui/Navigation';
import { Niche, nicheOf } from '@/components/ui/Niche';
import { TextLink } from '@/components/ui/TextLink';
import { t } from '@/i18n/fa';
import { getServiceTree } from '@/lib/data/catalog';
import { getClinic } from '@/lib/data/globals';
import { buildPath, PAGE_PATHS } from '@/lib/paths';
import { breadcrumbNode, faqPageNode, itemListNode, jsonLdGraph } from '@/lib/seo/jsonld';
import { whatsappHref } from '@/lib/whatsapp';
import type { ServiceCategory } from '@/payload-types';

import { firstVisitGuidePath } from './data';
import { FaqBlock } from './sections';
import { paragraphs } from './view';

/**
 * T-category (docs/ia.md): hero (A, no CTA), its services (C), the short guide text from the
 * category intro (K, with the pricing page and the first-visit guide), FAQ (I), booking (J).
 */
export async function CategoryTemplate({ category }: { category: ServiceCategory }) {
  const [tree, clinic, guide] = await Promise.all([
    getServiceTree(),
    getClinic(),
    firstVisitGuidePath(),
  ]);
  const path = buildPath('service-categories', category) as string;
  const services = tree.find((c) => c.id === category.id)?.services ?? [];
  const intro = paragraphs(category.intro);
  const faqs = (category.faqs ?? []).map(({ question, answer }) => ({ question, answer }));
  const title = category.h1 || category.title;
  const whatsapp = whatsappHref(clinic.phones);
  const crumbs = [
    { label: t('services.crumb.home'), href: '/' },
    { label: t('services.crumb.hub'), href: PAGE_PATHS['services-hub'] },
    { label: category.title, href: path },
  ];
  return (
    <div data-page-type="category">
      <PageHero
        titleSize={heroTitleSize(title)}
        breadcrumbs={<Breadcrumbs items={crumbs} />}
        title={ltr(title)}
        summary={category.summary ? ltr(category.summary) : undefined}
        media={<HeroMedia media={category.heroMedia} niche={nicheOf(category.key)} />}
      />
      <Alternating
        sections={[
          services.length
            ? (tone) => (
                <Band id="services" family="C" title={t('services.category.list')} tone={tone}>
                  <IndexList
                    items={services.map((service) => ({
                      key: service.id,
                      href: service.path,
                      title: service.navLabel,
                      line: service.summary ? ltr(service.summary) : undefined,
                      media: (
                        <Niche
                          name={nicheOf(service.key, category.key)}
                          sizes="4.5rem"
                          sill
                          className="mb-1 transition-transform duration-(--dur-3) group-hover/item:-translate-y-1 [&>.sill]:-inset-x-1! [&>.sill]:h-2!"
                        />
                      ),
                    }))}
                  />
                </Band>
              )
            : null,
          intro.length
            ? (tone) => (
                <Band id="intro" family="K" title={t('services.category.intro')} tone={tone} split>
                  <div className="grid max-w-measure gap-4 text-body">
                    {intro.map((p, i) => (
                      <p key={i}>{ltr(p)}</p>
                    ))}
                    <ul className="-ms-2 flex flex-wrap gap-x-4">
                      <li>
                        <TextLink standalone href={PAGE_PATHS.pricing}>
                          {t('services.category.pricing')}
                        </TextLink>
                      </li>
                      {guide ? (
                        <li>
                          <TextLink standalone href={guide}>
                            {t('services.category.guide')}
                          </TextLink>
                        </li>
                      ) : null}
                    </ul>
                  </div>
                </Band>
              )
            : null,
          faqs.length
            ? (tone) => (
                <FaqBlock
                  faqs={faqs}
                  clinic={clinic}
                  whatsapp={whatsapp}
                  booking={PAGE_PATHS.booking}
                  tone={tone}
                />
              )
            : null,
        ]}
      />
      <PageBooking clinic={clinic} />
      <JsonLd
        data={jsonLdGraph(
          breadcrumbNode(crumbs.map((c) => ({ name: c.label, path: c.href }))),
          itemListNode(services.map((s) => ({ name: s.navLabel, path: s.path }))),
          faqPageNode(faqs),
        )}
      />
    </div>
  );
}
