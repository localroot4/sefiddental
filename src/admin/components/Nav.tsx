import { EntityType, formatAdminURL, groupNavItems } from '@payloadcms/ui/shared';
import type { PayloadRequest, SanitizedConfig, ServerProps } from 'payload';

import { hasRole } from '@/access/roles';
import { bookingCounts, isVerifiedStaff } from '@/admin/bookings/counts';
import { CALENDAR_PATH } from '@/admin/calendar';
import { withJalaliDates } from '@/admin/dates';
import { adminText } from '@/i18n/fa-admin';
import { ADMIN_ROUTE } from '@/lib/paths';
import { formatNumberFa } from '@/lib/persianText';

import { Glyph } from './Glyph';
import type { GlyphName } from './glyphs';
import { Icon } from './Icon';
import { NavMenu, type NavMenuGroup, type NavMenuItem } from './NavMenu';

/** One glyph per entity; a new entity without one shows a plain page. */
const GLYPH: Record<string, GlyphName> = {
  bookings: 'calendar-check',
  pages: 'file-text',
  'service-categories': 'squares-four',
  services: 'tooth',
  'service-tiers': 'stack',
  doctors: 'stethoscope',
  articles: 'article',
  'article-categories': 'folders',
  tags: 'tag',
  media: 'images',
  testimonials: 'chat-text',
  cases: 'arrows-left-right',
  insurances: 'shield-check',
  'financing-options': 'credit-card',
  clinic: 'map-pin',
  'seo-defaults': 'magnifying-glass',
  features: 'toggle-right',
  notifier: 'bell',
  redirects: 'signpost',
  'events-daily': 'chart-bar',
  'audit-log': 'clock-counter-clockwise',
  users: 'users-three',
};

const CONTENT_GROUP = 'محتوا';
const SYSTEM_GROUP = 'سیستم';

type Props = ServerProps & { req?: PayloadRequest };

/**
 * The groups the viewer may open: the visible entities, filtered by Payload's own groupNavItems on
 * the read permission exactly as its default navigation does, then the two custom views inside
 * their groups (each view checks its role and TOTP session again).
 */
export function navGroups(
  config: Pick<SanitizedConfig, 'collections' | 'globals'>,
  { i18n, permissions, user, visibleEntities }: Props,
): NavMenuGroup[] {
  const groups: NavMenuGroup[] = groupNavItems(
    [
      ...config.collections
        .filter(({ slug }) => visibleEntities?.collections.includes(slug))
        .map((entity) => ({ type: EntityType.collection as const, entity })),
      ...config.globals
        .filter(({ slug }) => visibleEntities?.globals.includes(slug))
        .map((entity) => ({ type: EntityType.global as const, entity })),
    ],
    permissions as never,
    i18n,
  ).map((group) => ({
    label: String(group.label),
    items: group.entities.map(({ slug, type, label }) => ({
      id: type === EntityType.global ? `nav-global-${slug}` : `nav-${slug}`,
      href: formatAdminURL({ adminRoute: ADMIN_ROUTE, path: `/${type}/${slug}` }),
      label: String(label),
      icon: <Glyph name={GLYPH[slug] ?? 'file'} />,
    })),
  }));
  const add = (label: string, item: NavMenuItem) => {
    const group = groups.find((g) => g.label === label);
    if (group) group.items.push(item);
    else groups.push({ label, items: [item] });
  };
  if (hasRole(user, 'admin', 'editor')) {
    add(CONTENT_GROUP, {
      id: 'nav-content-calendar',
      href: CALENDAR_PATH,
      label: adminText('admin.calendar.title'),
      icon: <Glyph name="calendar-dots" />,
    });
  }
  if (hasRole(user, 'admin')) {
    add(SYSTEM_GROUP, {
      id: 'nav-system-status',
      href: `${ADMIN_ROUTE}/system-status`,
      label: adminText('admin.home.action.status'),
      icon: <Glyph name="pulse" />,
    });
  }
  return groups;
}

/**
 * `admin.components.Nav`: an always-open side rail from 1024 px, a bottom bar with the full list
 * behind «همه» below it (docs/admin/ui.md).
 */
export async function Nav(props: Props) {
  const { payload, user } = props;
  if (!user) return null;
  // The locale of the page bundle: `onInit` may have set another bundle's copy.
  withJalaliDates(props.i18n?.dateFNS);
  const groups = navGroups(payload.config, props);
  const items = groups.flatMap((group) => group.items);
  const bookings = items.find((item) => item.id === 'nav-bookings');
  if (bookings && (await isVerifiedStaff(payload, user))) {
    const { waiting } = await bookingCounts(payload, ['waiting']);
    // A failed count is «نامشخص», never a missing badge that reads as «nothing waits».
    if (waiting !== 0) {
      const count = waiting === null ? adminText('admin.unknown') : formatNumberFa(waiting);
      bookings.badge = { count, label: adminText('admin.nav.waiting', { n: count }) };
    }
  }
  const content =
    items.find((item) => item.id === 'nav-articles') ??
    groups.find((group) => group.label === CONTENT_GROUP)?.items[0];
  const today: NavMenuItem = {
    href: ADMIN_ROUTE,
    label: adminText('admin.nav.today'),
    icon: <Glyph name="house" />,
  };
  return (
    <NavMenu
      brand={
        <>
          <Icon />
          {adminText('admin.nav.brand')}
        </>
      }
      today={today}
      groups={groups}
      bar={[
        today,
        ...(bookings ? [{ ...bookings, label: adminText('admin.nav.bookings') }] : []),
        ...(content ? [{ ...content, label: CONTENT_GROUP }] : []),
      ]}
      personal={[
        {
          href: `${ADMIN_ROUTE}${payload.config.admin.routes.account}`,
          label: adminText('admin.nav.account'),
          icon: <Glyph name="user-circle" />,
        },
        {
          href: `${ADMIN_ROUTE}${payload.config.admin.routes.logout}`,
          label: adminText('admin.nav.logout'),
          icon: <Glyph name="sign-out" />,
        },
      ]}
      allIcon={<Glyph name="list" />}
      closeIcon={<Glyph name="x" />}
    />
  );
}
