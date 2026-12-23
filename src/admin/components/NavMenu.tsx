'use client';

import { Link } from '@payloadcms/ui';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { adminText } from '@/i18n/fa-admin';

import styles from './Nav.module.css';

export interface NavMenuItem {
  id?: string;
  href: string;
  label: string;
  icon: ReactNode;
  badge?: { count: string; label: string };
}
export interface NavMenuGroup {
  label: string;
  items: NavMenuItem[];
}

const PANEL_ID = 'admin-nav';

/** The rail's own breakpoint (Nav.module.css). */
const DESKTOP = '(min-width: 1024px)';

/** The page itself or one below it; the dashboard is the root of every page, so only itself. */
const isCurrent = (pathname: string, href: string, home: string) =>
  pathname === href || (href !== home && pathname.startsWith(`${href}/`));

/**
 * The navigation's client half: marks the current page, and below 1024 px opens the list as a
 * full-screen sheet from the bottom bar's last button.
 */
export function NavMenu({
  brand,
  today,
  groups,
  bar,
  personal,
  allIcon,
  closeIcon,
}: {
  brand: ReactNode;
  today: NavMenuItem;
  groups: NavMenuGroup[];
  bar: NavMenuItem[];
  personal: NavMenuItem[];
  allIcon: ReactNode;
  closeIcon: ReactNode;
}) {
  const pathname = usePathname() ?? '';
  // The page the sheet was opened on: a new page closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpenOn(null);
    opener.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    closer.current?.focus();
    // The page behind the sheet takes no focus, touch or scroll.
    const page = document.querySelector('.template-default__wrap');
    page?.setAttribute('inert', '');
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpenOn(null);
      opener.current?.focus();
    };
    const wide = window.matchMedia(DESKTOP);
    const onWide = () => setOpenOn(null);
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      page?.removeAttribute('inert');
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [open]);

  const link = (item: NavMenuItem, className: string, current: boolean) => (
    <Link
      id={item.id}
      className={className}
      href={item.href}
      prefetch={false}
      aria-current={current ? 'page' : undefined}
      // A link to the page already shown does not change the path: close the sheet here.
      onClick={() => setOpenOn(null)}
    >
      {item.icon}
      <span className={styles.label}>{item.label}</span>
      {item.badge ? (
        <span className={styles.badge}>
          <span aria-hidden="true">{item.badge.count}</span>
          <span className="sr-only">{item.badge.label}</span>
        </span>
      ) : null}
    </Link>
  );
  const row = (item: NavMenuItem) => (
    <li key={item.href}>{link(item, styles.link!, isCurrent(pathname, item.href, today.href))}</li>
  );
  // The bar's «محتوا» stands for its whole group.
  const inGroupOf = (item: NavMenuItem) =>
    groups
      .find((group) => group.items.some((other) => other.href === item.href))
      ?.items.some((other) => isCurrent(pathname, other.href, today.href)) ??
    isCurrent(pathname, item.href, today.href);

  return (
    <>
      <nav
        id={PANEL_ID}
        className={open ? `${styles.panel} ${styles.open}` : styles.panel}
        aria-label={adminText('admin.nav.label')}
      >
        <div className={styles.head}>
          <Link className={styles.brand} href={today.href} prefetch={false}>
            {brand}
          </Link>
          <button
            ref={closer}
            type="button"
            className={styles.close}
            aria-label={adminText('admin.nav.close')}
            onClick={close}
          >
            {closeIcon}
          </button>
        </div>
        <ul className={styles.list}>{row(today)}</ul>
        {groups.map((group, i) => (
          <div key={group.label} className={`nav-group ${styles.group}`}>
            <p id={`nav-group-${i}`} className={`nav-group__label ${styles.groupLabel}`}>
              {group.label}
            </p>
            <ul className={styles.list} aria-labelledby={`nav-group-${i}`}>
              {group.items.map(row)}
            </ul>
          </div>
        ))}
        <ul className={`${styles.list} ${styles.personal}`}>{personal.map(row)}</ul>
      </nav>
      <nav className={styles.bar} aria-label={adminText('admin.nav.bar')} data-admin-bar="">
        {bar.map((item) => (
          <div key={item.href} className={styles.barCell}>
            {link({ ...item, id: undefined }, styles.barItem!, !open && inGroupOf(item))}
          </div>
        ))}
        <div className={styles.barCell}>
          <button
            ref={opener}
            type="button"
            className={styles.barItem}
            aria-expanded={open}
            aria-controls={PANEL_ID}
            onClick={() => (open ? close() : setOpenOn(pathname))}
          >
            {allIcon}
            <span className={styles.label}>{adminText('admin.nav.all')}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
