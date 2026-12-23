import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeader } from '@/components/ui/Layout';
import { ltr } from '@/components/ui/ltr';
import { Niche, nicheOf } from '@/components/ui/Niche';
import { TextLink } from '@/components/ui/TextLink';
import { t } from '@/i18n/fa';
import type { CatalogCategory } from '@/lib/data/catalog';
import { PAGE_PATHS } from '@/lib/paths';

import type { Copy } from './HomeSection';

/**
 * The service groups as an index (family C): one link per group, its services under its name. On
 * phones and tablets each row carries its own niche; from 1024 px one niche stands beside the list
 * and shows the group under the pointer or the focus (serviceIndex.ts sets `data-on`, the image
 * wipes up in globals.css); the first group is on in the server HTML.
 */
export function ServicesSection(props: { tree: CatalogCategory[]; copy: Copy }) {
  const groups = props.tree.filter((c) => c.path);
  if (groups.length === 0) return null;
  const id = 'home-services-title';
  return (
    <div data-scene="services" data-home-section="services" data-family="C">
      <Section labelledBy={props.copy ? id : undefined}>
        <div
          data-service-index=""
          className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,.75fr)] lg:gap-16 xl:gap-24"
        >
          <div className="min-w-0">
            {props.copy ? (
              <SectionHeader
                id={id}
                title={ltr(props.copy.heading)}
                lead={props.copy.intro ? ltr(props.copy.intro) : undefined}
                className="mb-6 md:mb-8"
              />
            ) : null}
            <ul>
              {groups.map((group, i) => (
                <li
                  key={group.key}
                  data-on={i === 0 ? '' : undefined}
                  className="group/row border-b border-line"
                >
                  <a
                    href={group.path as string}
                    className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-4 rounded-control py-4 md:grid-cols-[8rem_minmax(0,1fr)] md:gap-x-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:py-6"
                  >
                    <Niche
                      name={nicheOf(group.key)}
                      sizes="(min-width: 744px) 8rem, 6.5rem"
                      className="lg:hidden"
                    />
                    <span className="grid gap-1 transition-transform duration-(--dur-3) lg:group-data-on/row:-translate-x-3">
                      <h3 className="font-display text-heading font-bold transition-colors lg:text-[clamp(1.5rem,1rem+1.2vw,2rem)] lg:group-data-on/row:text-brand-strong">
                        {group.title}
                      </h3>
                      <span className="text-small text-ink-muted">
                        {group.standalone
                          ? (group.summary ?? group.services[0]?.summary)
                          : group.services.map((s) => s.navLabel).join('، ')}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="hidden size-[3.25rem] place-items-center rounded-control border-[1.5px] border-line text-ink transition-colors duration-(--dur-3) group-data-on/row:border-transparent group-data-on/row:bg-brand group-data-on/row:text-on-brand lg:grid"
                    >
                      <Icon name="arrow-forward" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <TextLink standalone href={PAGE_PATHS['services-hub']} className="mt-4 -ms-2">
              {t('home.services.all')}
            </TextLink>
          </div>
          <div
            aria-hidden="true"
            className="service-stage sticky top-[calc(var(--nav-h)+var(--space-8))] hidden aspect-[4/5] w-full max-w-[calc((100svh-var(--nav-h)-var(--space-24))*.8)] self-start justify-self-end lg:block"
          >
            {groups.map((group, i) => (
              <span
                key={group.key}
                data-stage={i}
                data-on={i === 0 ? '' : undefined}
                className="absolute inset-0"
              >
                <Niche name={nicheOf(group.key)} sizes="32rem" />
              </span>
            ))}
            <span className="sill" />
          </div>
        </div>
      </Section>
    </div>
  );
}
