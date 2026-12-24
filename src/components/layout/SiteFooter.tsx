import type { ReactNode } from 'react';

import { pageLink, type ChromeLink } from '@/components/chrome/links';
import { SocialLinks } from '@/components/chrome/social';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { DirectionsLinks, PhoneNumber } from '@/components/ui/Contact';
import { Icon } from '@/components/ui/Icon';
import { cx } from '@/components/ui/cx';
import { t } from '@/i18n/fa';
import type { FooterData, MapProvider } from '@/lib/data/footer';

/** Jalali year in Persian digits for Asia/Tehran (a number only: no month or weekday names). */
function jalaliYear(now: Date): string {
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-arabext', {
    year: 'numeric',
    timeZone: 'Asia/Tehran',
  })
    .formatToParts(now)
    .filter((part) => part.type === 'year')
    .map((part) => part.value)
    .join('');
}

// DirectionsLinks reads the clinic global's field names.
const MAP_FIELD = {
  google: 'googleMapsUrl',
  neshan: 'neshanUrl',
  balad: 'baladUrl',
  waze: 'wazeUrl',
} as const satisfies Record<MapProvider, string>;

const LINK =
  '-mx-2 inline-flex min-h-target items-center px-2 text-small text-ink-muted transition-colors hover:text-ink';

function Group(props: { title: string; links: (ChromeLink & { urgent?: boolean })[] }) {
  return (
    // From 744 px the content shows whether or not the <details> is open; where the browser has
    // no ::details-content the summary stays and the group works as a disclosure (Q-16).
    <details className="group border-b border-line md:border-0 md:supports-[selector(::details-content)]:details-content:[content-visibility:visible]">
      <summary
        className={cx(
          'flex min-h-target cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden',
          'md:supports-[selector(::details-content)]:hidden',
        )}
      >
        {props.title}
        <Icon name="caret-down" className="text-brand transition-transform group-open:rotate-180" />
      </summary>
      <h2 className="hidden min-h-target items-center font-semibold text-ink md:supports-[selector(::details-content)]:flex">
        {props.title}
      </h2>
      <ul className="grid pb-3 md:pb-0">
        {props.links.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              className={
                link.urgent
                  ? '-mx-2 inline-flex min-h-target items-center px-2 text-small font-semibold text-warning hover:underline'
                  : LINK
              }
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Line(props: { icon: 'map-pin' | 'phone' | 'clock'; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-small text-ink-muted">
      <Icon name={props.icon} size="sm" className="mt-[.2rem] text-oak" />
      <span>{props.children}</span>
    </p>
  );
}

/**
 * The site footer: the same green ground as the booking block above it (`data-tone="deep"`), its
 * rounded top laid over that block's foot (Section tone `deep`), so the two read as one base. The
 * clinic block (always open; the sticky bar hides over it), then «خدمات پرطرفدار», «کلینیک» and
 * «راهنما» as disclosures on phones and open columns from 744 px, then socials, legal lines once
 * provided and the copyright. Every value comes from FooterData; with the database down it is the
 * fallback. The phones here are NAP: they dial without the closed-hours sheet (C13).
 */
export function SiteFooter(props: { contact: FooterData; now?: Date }) {
  const { contact } = props;
  const firstVisit = contact.guides.find((guide) => guide.key === 'guide-first-visit');
  const hours = contact.hours ?? contact.hoursNote; // R3: the note only for an irregular week
  const maps = Object.fromEntries(contact.maps.map((m) => [MAP_FIELD[m.provider], m.url]));
  const { licenseNumber, technicalSupervisor } = contact.legal;
  return (
    <footer data-tone="deep" className="relative mt-auto rounded-t-base bg-deep text-ink">
      <div className="mx-auto w-full max-w-content px-gutter pt-12 md:pt-16">
        <div className="grid gap-8 pb-12 md:grid-cols-3 lg:grid-cols-[1.7fr_1fr_1fr_1fr] lg:gap-12">
          <div data-sticky-hide="" className="grid content-start gap-3 md:col-span-3 lg:col-span-1">
            <p className="flex min-h-target items-center font-display text-heading font-bold">
              {contact.name}
            </p>
            {contact.line ? (
              <p className="max-w-[34ch] text-small text-ink-muted">{contact.line}</p>
            ) : null}
            {contact.address ? <Line icon="map-pin">{contact.address}</Line> : null}
            {contact.phones.landline || contact.phones.mobile ? (
              <Line icon="phone">
                <span className="-my-2 flex flex-wrap gap-x-4">
                  {[contact.phones.landline, contact.phones.mobile].map((phone) =>
                    phone ? (
                      <PhoneNumber
                        key={phone}
                        e164={phone}
                        link
                        standalone
                        track={{ event: 'call_click', location: 'footer' }}
                        className="-mx-2 text-small"
                      />
                    ) : null,
                  )}
                </span>
              </Line>
            ) : null}
            {hours ? <Line icon="clock">{hours}</Line> : null}
            <DirectionsLinks maps={maps} location="footer" />
          </div>
          <Group
            title={t('nav.footerPopular')}
            links={[
              ...contact.popular.map((service) => ({ href: service.path, label: service.label })),
              pageLink('services-hub'),
            ]}
          />
          <Group
            title={t('nav.footerClinic')}
            links={[
              ...(contact.hubs.dentists ? [pageLink('dentists-hub')] : []),
              pageLink('pricing'),
              pageLink('about'),
              pageLink('address'),
            ]}
          />
          <Group
            title={t('nav.footerGuide')}
            links={[
              ...(contact.guides.length ? [pageLink('guide-hub')] : []),
              ...(firstVisit ? [pageLink('guide-first-visit', firstVisit.path)] : []),
              ...(contact.hubs.articles ? [pageLink('articles')] : []),
              { ...pageLink('emergency'), urgent: true },
              pageLink('privacy'),
            ]}
          />
        </div>
        {/* The sign over the door, as wide as the page. */}
        <BrandLogo
          label={contact.name}
          className="footer-mark mb-12 block h-auto w-full text-ink md:mb-16"
        />
        <div className="flex flex-col gap-3 border-t border-line py-6 text-caption text-ink-muted md:flex-row md:items-center md:gap-8">
          <p>
            © {jalaliYear(props.now ?? new Date())} {contact.name}
          </p>
          <p className="flex flex-wrap gap-x-6 empty:hidden">
            {licenseNumber ? (
              <span>
                {t('nav.footerLicense')} <span dir="ltr">{licenseNumber}</span>
              </span>
            ) : null}
            {technicalSupervisor ? (
              <span>
                {t('nav.footerSupervisor')} {technicalSupervisor}
              </span>
            ) : null}
          </p>
          <div className="flex flex-wrap items-center gap-1 empty:hidden md:ms-auto">
            <SocialLinks social={contact.social} whatsapp={contact.whatsapp} location="footer" />
          </div>
        </div>
      </div>
    </footer>
  );
}
