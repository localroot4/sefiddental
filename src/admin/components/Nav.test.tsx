import { readFileSync } from 'node:fs';
import path from 'node:path';

import { fireEvent, render, screen } from '@testing-library/react';
import type { Payload } from 'payload';
import type { ComponentProps, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ADMIN_ROUTE } from '@/lib/paths';

import { GLYPHS } from './glyphs';
import { Nav, navGroups } from './Nav';
import { NavMenu } from './NavMenu';

// Media and Users read the environment while their module loads.
vi.stubEnv('DATABASE_URL', 'file:./.data/test.db');
vi.stubEnv('PAYLOAD_SECRET', 'p'.repeat(43));
const { collections } = await import('@/collections');
const { globals } = await import('@/globals');

const route = vi.hoisted(() => ({ pathname: '/giris' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
vi.mock('@payloadcms/ui', () => ({
  Link: ({ children, prefetch: _, ...props }: { children: ReactNode; prefetch?: boolean }) => (
    <a {...props}>{children}</a>
  ),
}));

const i18n = { t: (key: string) => key, language: 'fa' };
const ADMIN = { id: 1, role: 'admin', collection: 'users', _strategy: 'totp' };
const EDITOR = { ...ADMIN, id: 2, role: 'editor' };
const slugs = (list: ReadonlyArray<{ slug: string }>) => list.map(({ slug }) => slug);
const readAll = (list: string[]) => Object.fromEntries(list.map((slug) => [slug, { read: true }]));

/** What Payload hands the Nav; `visible` and `readable` default to every entity. */
function props(
  user: object | null,
  { visible = slugs(collections), readable = slugs(collections), count = 3 as number | Error } = {},
) {
  const payload = {
    config: {
      collections,
      globals,
      admin: { routes: { account: '/account', logout: '/logout' } },
      custom: { totp: { pluginOptions: { forceSetup: true, collection: 'users' } } },
    },
    count: vi.fn(async () => {
      if (count instanceof Error) throw count;
      return { totalDocs: count };
    }),
  };
  return {
    i18n,
    payload: payload as unknown as Payload & { count: typeof payload.count },
    permissions: { collections: readAll(readable), globals: readAll(slugs(globals)) },
    user,
    visibleEntities: { collections: visible, globals: ['clinic'] },
  } as never as Parameters<typeof Nav>[0] & { payload: typeof payload };
}
const ids = (p: ReturnType<typeof props>) =>
  navGroups(p.payload.config as never, p).flatMap((g) => g.items.map((item) => item.id));
const html = async (p: ReturnType<typeof props>) => {
  const node = await Nav(p);
  return node ? renderToStaticMarkup(node) : '';
};

describe('admin navigation (docs/admin/ui.md)', () => {
  beforeEach(() => {
    route.pathname = ADMIN_ROUTE;
  });

  it('NV1 lists an entity only when it is visible and readable, like Payload’s own navigation', () => {
    const all = ids(props(ADMIN));
    expect(all).toContain('nav-bookings');
    expect(all).toContain('nav-users');
    expect(all).toContain('nav-global-clinic');
    // Readable but hidden, and visible but not readable.
    expect(all).not.toContain('nav-global-notifier');
    const readable = slugs(collections).filter((slug) => slug !== 'users');
    expect(ids(props(ADMIN, { readable }))).not.toContain('nav-users');
    const visible = slugs(collections).filter((slug) => slug !== 'services');
    expect(ids(props(ADMIN, { visible }))).not.toContain('nav-services');
  });

  it('NV2 the calendar for staff inside «محتوا», the system status for admins inside «سیستم»', () => {
    const inGroup = (user: object | null, label: string) =>
      navGroups(props(user).payload.config as never, props(user))
        .find((g) => g.label === label)
        ?.items.map((item) => item.id);
    expect(inGroup(ADMIN, 'محتوا')).toContain('nav-content-calendar');
    expect(inGroup(ADMIN, 'سیستم')).toContain('nav-system-status');
    expect(ids(props(EDITOR))).toContain('nav-content-calendar');
    expect(ids(props(EDITOR))).not.toContain('nav-system-status');
    expect(ids(props(null))).not.toContain('nav-content-calendar');
    expect(ids(props({ ...EDITOR, role: 'none' }))).not.toContain('nav-content-calendar');
  });

  it('NV3 the badge: the waiting count, «نامشخص» when unread, none at zero or before the code', async () => {
    expect(await html(props(ADMIN))).toContain('۳ درخواست منتظر تماس');
    expect(await html(props(ADMIN, { count: new Error('database down') }))).toContain('نامشخص');
    expect(await html(props(ADMIN, { count: 0 }))).not.toContain('منتظر تماس');
    const unverified = props({ ...ADMIN, _strategy: 'local-jwt', hasTotp: true });
    expect(await html(unverified)).not.toContain('منتظر تماس');
    expect(unverified.payload.count).not.toHaveBeenCalled();
    expect(await html(props(null))).toBe('');
  });

  it('NV4 one current item: the page or its parent; the dashboard only on itself', async () => {
    const current = async () =>
      [...(await html(props(ADMIN))).matchAll(/<a [^>]*aria-current="page"[^>]*>/g)].map(
        ([tag]) => /href="([^"]+)"/.exec(tag)?.[1],
      );
    // Once in the rail, once in the bottom bar.
    expect(await current()).toEqual([ADMIN_ROUTE, ADMIN_ROUTE]);
    route.pathname = `${ADMIN_ROUTE}/collections/service-tiers/4`;
    expect(await current()).toEqual([
      `${ADMIN_ROUTE}/collections/service-tiers`,
      // «محتوا» in the bar stands for its group.
      `${ADMIN_ROUTE}/collections/articles`,
    ]);
    route.pathname = `${ADMIN_ROUTE}/collections/services`;
    expect((await current())[0]).toBe(`${ADMIN_ROUTE}/collections/services`);
  });

  it('NV5 the glyphs equal the installed Phosphor files', () => {
    for (const [name, d] of Object.entries(GLYPHS)) {
      const file = `node_modules/@phosphor-icons/core/assets/regular/${name}.svg`;
      expect(readFileSync(path.resolve(file), 'utf8'), name).toContain(`<path d="${d}"/>`);
    }
  });

  it('NV6 phones: «همه» opens the list, takes focus and blocks the page; Escape gives both back', () => {
    vi.stubGlobal('matchMedia', () => ({
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const item = (label: string) => ({ href: `/giris/${label}`, label, icon: null });
    const menu: ComponentProps<typeof NavMenu> = {
      brand: 'پنل',
      today: { href: '/giris', label: 'امروز', icon: null },
      groups: [{ label: 'محتوا', items: [item('مقالات')] }],
      bar: [item('مقالات')],
      personal: [],
      allIcon: null,
      closeIcon: null,
    };
    const { rerender } = render(<div className="template-default__wrap" />);
    rerender(
      <>
        <NavMenu {...menu} />
        <div className="template-default__wrap" />
      </>,
    );
    const page = document.querySelector('.template-default__wrap')!;
    const all = screen.getByRole('button', { name: 'همه' });
    expect(all.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(all);
    expect(all.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'بستن' }));
    expect(page.hasAttribute('inert')).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(all.getAttribute('aria-expanded')).toBe('false');
    expect(page.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(all);
    vi.unstubAllGlobals();
  });
});
