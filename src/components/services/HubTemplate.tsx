import { JsonLd } from '@/components/seo/JsonLd';
import { PageBooking } from '@/components/pages/parts';
import { STRETCHED } from '@/components/ui/Cards';
import { Alternating, Band, PageHero } from '@/components/ui/Layout';
import { ltr } from '@/components/ui/ltr';
import { Breadcrumbs } from '@/components/ui/Navigation';
import { Niche, nicheOf } from '@/components/ui/Niche';
import { TextLink } from '@/components/ui/TextLink';
import { t } from '@/i18n/fa';
import { getServiceTree } from '@/lib/data/catalog';
import { getClinic } from '@/lib/data/globals';
import { PAGE_PATHS } from '@/lib/paths';
import { formatNumberFa } from '@/lib/persianText';
import { breadcrumbNode, faqPageNode, itemListNode, jsonLdGraph } from '@/lib/seo/jsonld';
import type { Page } from '@/payload-types';

import { FaqBlock } from './sections';
import { whatsappHref } from './view';

/**
 * T-services-hub (docs/ia.md): compact hero (A, no CTA; the niches right under it are its picture), the groups' niches on one shelf (C), every
 * service by group (K), FAQ when the page has one (I), booking without a service (J).
 */
export async function HubTemplate({ page }: { page: Page }) {
  const [tree, clinic] = await Promise.all([getServiceTree(), getClinic()]);
  const groups = tree.filter((category) => category.path);
  const faqs = (page.blocks ?? []).flatMap((block) =>
    block.blockType === 'faq'
      ? (block.items ?? []).map(({ question, answer }) => ({ question, answer }))
      : [],
  );
  const whatsapp =
    clinic.phones.whatsappVerified && clinic.phones.whatsapp
      ? whatsappHref(clinic.phones.whatsapp)
      : null;
  const crumbs = [
    { label: t('services.crumb.home'), href: '/' },
    { label: t('services.crumb.hub'), href: PAGE_PATHS['services-hub'] },
  ];
  const services = groups.flatMap((group) => group.services);
  return (
    <div data-page-type="services_hub">
      <PageHero
        breadcrumbs={<Breadcrumbs items={crumbs} />}
        title={ltr(page.title)}
        summary={page.lead ? ltr(page.lead) : undefined}
        compact
      />
      <Alternating
        sections={[
          groups.length
            ? (tone) => (
                <Band id="groups" family="C" title={t('services.hub.groups')} tone={tone}>
                  <ul
                    tabIndex={0}
                    aria-labelledby="groups-title"
                    className="snap-row grid auto-cols-[44%] grid-flow-col gap-6 pb-2 max-lg:-mx-gutter max-lg:snap-x max-lg:scroll-px-gutter max-lg:overflow-x-auto max-lg:px-gutter max-md:auto-cols-[64%] lg:auto-cols-fr lg:gap-8"
                  >
                    {groups.map((group) => (
                      <li
                        key={group.key}
                        className="group/tile relative grid content-start gap-1 max-lg:snap-start"
                      >
                        <Niche
                          name={nicheOf(group.key)}
                          sizes="(min-width: 1024px) 16rem, (min-width: 744px) 44vw, 64vw"
                          sill
                          className="mb-8 transition-transform duration-(--dur-3) group-hover/tile:-translate-y-1"
                        />
                        <h3 className="font-display text-heading font-bold transition-colors group-hover/tile:text-brand-strong">
                          <a href={group.path as string} className={STRETCHED}>
                            {group.title}
                          </a>
                        </h3>
                        {group.standalone ? null : (
                          <p className="text-small text-ink-muted">
                            {formatNumberFa(group.services.length)} {t('services.hub.unit')}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </Band>
              )
            : null,
          services.length
            ? (tone) => (
                <Band id="list" family="K" title={t('services.hub.list')} tone={tone}>
                  <div className="grid gap-12 lg:gap-16">
                    {groups.map((group) =>
                      group.services.length ? (
                        <section
                          key={group.key}
                          aria-labelledby={`hub-group-${group.key}`}
                          className="grid gap-4 border-t border-line pt-6 lg:grid-cols-[minmax(0,.7fr)_minmax(0,1.3fr)] lg:gap-16 xl:gap-24"
                        >
                          <h3
                            id={`hub-group-${group.key}`}
                            className="font-display text-heading font-bold"
                          >
                            {group.title}
                          </h3>
                          <ul className="grid gap-x-12 gap-y-4 md:grid-cols-2">
                            {group.services.map((service) => (
                              <li key={service.id} className="grid content-start">
                                <TextLink
                                  standalone
                                  href={service.path}
                                  className="-ms-2 justify-self-start"
                                >
                                  {service.navLabel}
                                </TextLink>
                                {service.summary ? (
                                  <p className="text-small text-ink-muted">
                                    {ltr(service.summary)}
                                  </p>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        </section>
                      ) : null,
                    )}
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
