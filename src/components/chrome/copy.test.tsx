import { afterEach, describe, expect, it, vi } from 'vitest';

import { setupCopy } from './copy';

describe('copy button', () => {
  afterEach(() => vi.useRealTimers());

  const setup = (writeText: (text: string) => Promise<void>) => {
    vi.useFakeTimers();
    document.body.innerHTML = '<button data-copy="تهران، خیابان">کپی</button>';
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    return { button: document.querySelector('button')!, stop: setupCopy(document) };
  };

  it('CP1 copies the text of the button and says so for a moment', async () => {
    const writeText = vi.fn(async () => {});
    const { button, stop } = setup(writeText);
    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledExactlyOnceWith('تهران، خیابان');
    expect(button.hasAttribute('data-copied')).toBe(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(button.hasAttribute('data-copied')).toBe(false);
    stop();
  });

  it('CP2 claims nothing when the clipboard refuses', async () => {
    const { button, stop } = setup(async () => Promise.reject(new Error('denied')));
    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(button.hasAttribute('data-copied')).toBe(false);
    stop();
  });
});
