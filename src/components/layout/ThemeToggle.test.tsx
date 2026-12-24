import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ThemeButton } from '@/components/chrome/ThemeButton';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { THEME_STORAGE_KEY } from '@/lib/theme/themeInitScript';

function mockSystemDark(dark: boolean) {
  const listeners = new Set<() => void>();
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: dark,
      addEventListener: (_: string, cb: () => void) => listeners.add(cb),
      removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
    })),
  );
  return listeners;
}

describe('ThemeToggle (spec 5.5)', () => {
  let sendBeacon: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    sendBeacon = vi.fn(() => true);
    Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('TT1 follows the system preference until the visitor chooses', () => {
    mockSystemDark(true);
    render(<ThemeButton />);
    const button = screen.getByRole('button', { name: 'پوستهٔ تیره' });
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('TT6 opens the new theme from the button where the browser can, and cleans up after it', async () => {
    mockSystemDark(false);
    let end = () => {};
    const start = vi.fn((update: () => void) => {
      update();
      return { finished: new Promise<void>((resolve) => (end = resolve)) };
    });
    Object.defineProperty(document, 'startViewTransition', { value: start, configurable: true });
    try {
      render(<ThemeButton />);
      act(() => screen.getByRole('button').click());
      const root = document.documentElement;
      expect(root.dataset.theme).toBe('dark');
      expect(root.dataset.themeShift).toBe('');
      expect(root.style.getPropertyValue('--theme-x')).toBe('0px');
      // A second press during the shift: the theme changes, no second shift starts under the first.
      act(() => screen.getByRole('button').click());
      expect(root.dataset.theme).toBe('light');
      expect(start).toHaveBeenCalledTimes(1);
      act(() => screen.getByRole('button').click());
      await act(async () => end());
      expect(root.dataset.themeShift).toBeUndefined();
      // Reduced motion: the theme changes at once.
      mockSystemDark(true);
      act(() => screen.getByRole('button').click());
      expect(start).toHaveBeenCalledTimes(1);
      expect(root.dataset.theme).toBe('light');
    } finally {
      delete (document as { startViewTransition?: unknown }).startViewTransition;
    }
  });

  it('TT2 click flips the theme, stores it, flips aria-pressed and sends theme_toggle', async () => {
    mockSystemDark(false);
    render(<ThemeButton />);
    const button = screen.getByRole('button', { name: 'پوستهٔ تیره' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    act(() => button.click());
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    const body = JSON.parse(await (sendBeacon.mock.calls[0]?.[1] as Blob).text()) as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({ event: 'theme_toggle', location: 'header' });
    act(() => button.click());
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  it('TT3 re-applies a stored choice the attribute lost (dev Strict Mode)', () => {
    mockSystemDark(false);
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    render(<ThemeButton />);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true');
  });

  it('TT4 a 44 px target with both icons hidden from assistive technology', () => {
    mockSystemDark(false);
    const { container } = render(<ThemeButton />);
    const button = container.querySelector('button');
    expect(button?.className).toContain('size-target');
    expect(button?.getAttribute('type')).toBe('button');
    expect(container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2);
  });

  it('TT5 the island takes its label and icons from the parent (no strings or icon code inside)', () => {
    mockSystemDark(false);
    render(
      <ThemeToggle label="label">
        <span data-testid="icon" />
      </ThemeToggle>,
    );
    expect(screen.getByRole('button', { name: 'label' })).toBeTruthy();
    expect(screen.getByTestId('icon')).toBeTruthy();
  });
});
