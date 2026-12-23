import { BrandLogo } from '@/components/layout/BrandLogo';
import { ButtonLink, IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Niche, nicheOf } from '@/components/ui/Niche';
import { cx } from '@/components/ui/cx';
import { t } from '@/i18n/fa';
import type { NavTree } from '@/lib/data/catalog';
import type { FooterData } from '@/lib/data/footer';
import { PAGE_PATHS } from '@/lib/paths';
import { telHref } from '@/lib/phone';

import { DRAWER_ID } from './ids';
import { pageLink, type ChromeLink } from './links';
import { NavLink } from './NavLink';
import { SocialLinks } from './social';

// Invoker Commands: React 19.3 has no prop for them, so they pass as plain attributes.
export const OPEN_DRAWER = { command: 'show-modal', commandfor: DRAWER_ID } as const;
const CLOSE_DRAWER = { command: 'close', commandfor: DRAWER_ID } as const;

// A group row carries its niche; the pages after them are plain 48 px rows.
// The current page reads in weight and color, not only to screen readers (aria-current).
const CURRENT = '[&[aria-current]]:font-semibold [&[aria-current]]:text-brand-strong';
const ROW = `flex min-h-12 items-center gap-3 rounded-control px-2 text-ink transition-colors hover:bg-brand-soft ${CURRENT}`;
const GROUP = `${ROW} py-2 font-display text-body-lg font-bold`;
const SUB_ROW = `flex min-h-12 items-center rounded-control ps-[4.75rem] pe-2 text-body text-ink-muted transition-colors hover:bg-brand-soft hover:text-ink ${CURRENT}`;

const Thumb = (props: { group: string }) => (
  <Niche name={nicheOf(props.group)} sizes="3.5rem" className="w-[3.25rem] shrink-0" />
);

function Rows(props: { links: ChromeLink[] }) {
  return (
    <ul className="mt-3 border-t border-line pt-3">
      {props.links.map((link) => (
        <li key={link.href}>
          <NavLink href={link.href} className={ROW}>
            {link.label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/**
 * The phone drawer (nav spec 1.4): a full-screen modal <dialog> the menu button opens with
 * Invoker Commands (ChromeScripts covers browsers without them, focus, Tab wrap and focus
 * return). Order: booking and call, the service groups as <details>, the decision pages, the
 * information pages, the emergency link, then the socials.
 */
export function Drawer(props: { nav: NavTree; contact: FooterData }) {
  const { nav, contact } = props;
  return (
    <dialog
      id={DRAWER_ID}
      aria-label={t('nav.drawer')}
      className="m-0 h-[100dvh] max-h-none w-full max-w-none overflow-hidden bg-surface p-0 text-ink opacity-0 transition-[opacity,display,overlay] transition-discrete backdrop:bg-backdrop open:opacity-100 starting:open:opacity-0 lg:hidden"
    >
      <div className="flex h-(--header-h) items-center justify-between gap-3 px-gutter">
        {/* A plain link like every row: a next/link to the same path would leave the modal open. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see the line above */}
        <a href="/" className="inline-flex min-h-target items-center text-ink">
          <BrandLogo label={t('brand.homeLink')} className="h-8 w-auto" />
        </a>
        <IconButton
          label={t('nav.menuClose')}
          icon={<Icon name="close" />}
          // Focus target of showModal() (nav spec 1.4), with or without the script.
          autoFocus
          {...CLOSE_DRAWER}
        />
      </div>
      <nav
        aria-label={t('nav.primary')}
        className="h-[calc(100dvh-var(--header-h))] overflow-y-auto overscroll-contain px-gutter pt-2 pb-12"
      >
        <div data-call-sheet="" className="grid grid-cols-2 gap-3">
          <ButtonLink
            href={PAGE_PATHS.booking}
            size="lg"
            fullWidth
            data-booking-cta=""
            track={{ event: 'booking_open', location: 'drawer' }}
          >
            {t('nav.book')}
          </ButtonLink>
          <ButtonLink
            href={telHref(contact.phones.landline)}
            variant="secondary"
            size="lg"
            fullWidth
            track={{ event: 'call_click', location: 'drawer' }}
          >
            {t('call.label')}
          </ButtonLink>
        </div>
        <ul className="mt-6 grid gap-1">
          {nav.groups.map((group) => (
            <li key={group.key}>
              {group.items.length > 0 ? (
                <details className="group">
                  <summary
                    className={cx(
                      GROUP,
                      'cursor-pointer list-none [&::-webkit-details-marker]:hidden',
                    )}
                  >
                    <Thumb group={group.key} />
                    {group.label}
                    <Icon
                      name="caret-down"
                      size="sm"
                      className="ms-auto text-brand transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <ul className="pb-2">
                    {group.items.map((item) => (
                      <li key={item.key}>
                        <NavLink href={item.path} className={SUB_ROW}>
                          {item.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : (
                // Database down: the category page itself (NAV_FALLBACK has no services).
                <NavLink href={group.path} className={GROUP}>
                  <Thumb group={group.key} />
                  {group.label}
                </NavLink>
              )}
            </li>
          ))}
          {nav.others.map((item) => (
            <li key={item.key}>
              <NavLink href={item.path} className={GROUP}>
                <Thumb group={item.key} />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
        {/* A hub with nothing published is no menu item (JURY 4); it returns with its content. */}
        <Rows
          links={[
            pageLink('services-hub'),
            ...(contact.hubs.dentists ? [pageLink('dentists-hub')] : []),
            pageLink('pricing'),
          ]}
        />
        <Rows
          links={[
            ...(contact.guides.length > 0 ? [pageLink('guide-hub')] : []),
            ...(contact.hubs.articles ? [pageLink('articles')] : []),
            pageLink('about'),
            pageLink('address'),
          ]}
        />
        <a href={PAGE_PATHS.emergency} className={cx(ROW, 'mt-3 font-semibold text-warning')}>
          <Icon name="warning" size="sm" />
          {t('urgent.label')}
        </a>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 empty:hidden">
          <SocialLinks social={contact.social} whatsapp={contact.whatsapp} location="drawer" />
        </div>
      </nav>
    </dialog>
  );
}
