'use client';

import { useLayoutEffect, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';

import {
  applyStoredTheme,
  isDarkNow,
  isDarkOnServer,
  setTheme,
  subscribeTheme,
} from '@/lib/theme/themeStore';
import { track } from '@/lib/track/track';

/**
 * Light/dark toggle (spec 5.5): `aria-pressed` is true in dark. The label and the two icons come
 * from the server parent (ThemeIcons), so the island ships no strings and no icon code; the icon
 * morph follows CSS (the `dark:` variant), so the server HTML is right before hydration. The new
 * theme opens in a circle from the button where the browser can (`data-theme-shift`, globals.css).
 */
export function ThemeToggle(props: { label: string; children: ReactNode }) {
  const dark = useSyncExternalStore(subscribeTheme, isDarkNow, isDarkOnServer);
  useLayoutEffect(applyStoredTheme, []);

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const next = isDarkNow() ? 'light' : 'dark';
    const root = document.documentElement;
    if (
      'startViewTransition' in document &&
      !('themeShift' in root.dataset) && // a second press during the shift changes at once
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
      root.style.setProperty('--theme-x', `${left + width / 2}px`);
      root.style.setProperty('--theme-y', `${top + height / 2}px`);
      root.dataset.themeShift = '';
      void document
        .startViewTransition(() => setTheme(next))
        .finished.finally(() => delete root.dataset.themeShift);
    } else setTheme(next);
    track('theme_toggle', { to: next, location: 'header' });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={props.label}
      aria-pressed={dark}
      className="relative inline-grid size-target place-items-center rounded-control text-ink transition-[background-color,scale] hover:bg-brand-soft active:scale-[.98]"
    >
      {props.children}
    </button>
  );
}
