import { Icon } from '@/components/ui/Icon';
import { Niche, nicheOf } from '@/components/ui/Niche';
import { cx } from '@/components/ui/cx';
import { t } from '@/i18n/fa';
import type { NavLink as NavLinkData, NavTree } from '@/lib/data/catalog';

import { MEGA_ID } from './ids';
import { pageLink } from './links';
import { NavLink, SectionButton } from './NavLink';

/** Desktop nav item: 44 px tall, the active bar under it (aria-current, DESIGN.md 3.5); a border,
 * so forced colors keep it. */
export const NAV_ITEM =
  "relative inline-flex min-h-target items-center gap-1 whitespace-nowrap rounded-control px-3 text-small font-medium text-ink transition-colors hover:bg-brand-soft [&[aria-current]]:after:absolute [&[aria-current]]:after:inset-x-3 [&[aria-current]]:after:bottom-[2px] [&[aria-current]]:after:border-b-2 [&[aria-current]]:after:border-brand [&[aria-current]]:after:content-['']";

const ROW = 'inline-flex min-h-target items-center rounded-control px-3 -mx-3 transition-colors';
// The current page reads in weight and color, not only to screen readers (aria-current).
const CURRENT = '[&[aria-current]]:font-semibold [&[aria-current]]:text-brand-strong';
const LINK = `${ROW} ${CURRENT} text-small text-ink hover:bg-brand-soft hover:text-brand-strong`;

/** One service group: its niche, its name (the group's page) and its services. */
function Group(props: { group: NavLinkData; items: NavLinkData[] }) {
  const id = `${MEGA_ID}-${props.group.key}`;
  return (
    <div className="grid min-w-0 content-start">
      <a
        id={id}
        href={props.group.path}
        className="mb-1 grid min-h-target gap-6 rounded-control font-display text-body font-bold text-ink transition-colors hover:text-brand-strong"
      >
        <Niche
          name={nicheOf(props.group.key)}
          sizes="7rem"
          sill
          className="ms-1 w-[7rem] [&>.sill]:-inset-x-1! [&>.sill]:h-3!"
        />
        {props.group.label}
      </a>
      {props.items.length ? (
        <ul aria-labelledby={id} className="grid">
          {props.items.map((item) => (
            <li key={item.key}>
              <NavLink href={item.path} className={LINK}>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/**
 * «خدمات» and its panel (nav spec 1.3, F21): a disclosure button that opens a Popover API panel,
 * so click, Esc and light dismiss work without script; ChromeScripts adds hover intent. One column
 * per service group, each under its niche with its services, then the standalone services together
 * in the last one; under them the secondary row. Labels and order come from Payload.
 */
export function MegaMenu(props: {
  nav: NavTree;
  /** The hubs with published content (JURY 4): an empty hub is no menu item. */
  hubs: { guides: boolean; articles: boolean };
}) {
  const row = [
    pageLink('services-hub'),
    ...(props.hubs.guides ? [pageLink('guide-hub')] : []),
    ...(props.hubs.articles ? [pageLink('articles')] : []),
    pageLink('about'),
  ];
  const urgent = pageLink('emergency');
  return (
    <li className="group/mega">
      <SectionButton
        section={pageLink('services-hub').href}
        popover={MEGA_ID}
        className={cx(NAV_ITEM, 'cursor-pointer')}
      >
        {t('nav.services')}
        <Icon
          name="caret-down"
          size="custom"
          // aria-expanded from ChromeScripts (megaMenu.ts); `:has()` only without JavaScript.
          className="size-[1.125rem] text-brand transition-transform [[aria-expanded=true]>&]:rotate-180 noscript:group-has-[:popover-open]/mega:rotate-180"
        />
      </SectionButton>
      <div
        id={MEGA_ID}
        popover="auto"
        className="inset-x-0 top-nav bottom-auto m-0 max-h-[calc(100dvh-var(--nav-h))] w-full max-w-none -translate-y-2 overflow-y-auto border-0 border-b border-line bg-surface p-0 text-ink opacity-0 shadow-floating transition-[opacity,translate,display,overlay] transition-discrete duration-(--dur-3) open:translate-y-0 open:opacity-100 starting:open:-translate-y-2 starting:open:opacity-0"
      >
        <div className="mx-auto w-full max-w-content px-gutter pt-6 pb-3">
          {/* The columns come in one after the other, from the button's side (`.mega-cols`). */}
          <div className="mega-cols grid auto-cols-fr grid-flow-col gap-6 xl:gap-8">
            {props.nav.groups.map((group) => (
              <Group key={group.key} group={group} items={group.items} />
            ))}
            {props.nav.others.length ? (
              <div className="grid content-start gap-6">
                {props.nav.others.map((item) => (
                  <Group key={item.key} group={item} items={[]} />
                ))}
              </div>
            ) : null}
          </div>
          <ul className="mt-3 flex flex-wrap items-center gap-x-8 border-t border-line pt-3">
            {row.map((link) => (
              <li key={link.href}>
                <NavLink href={link.href} className={cx(LINK, 'font-medium')}>
                  {link.label}
                </NavLink>
              </li>
            ))}
            <li className="ms-auto">
              <a
                href={urgent.href}
                className={cx(
                  ROW,
                  'gap-2 text-small font-semibold text-warning hover:bg-brand-soft',
                )}
              >
                <Icon name="warning" size="sm" />
                {urgent.label}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </li>
  );
}
