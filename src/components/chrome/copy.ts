// How long the button says that it copied.
const DONE_MS = 2500;

/**
 * Copy buttons (`data-copy`, ui/Contact.tsx): a press puts the attribute's text on the clipboard and
 * sets `data-copied` for a moment, which swaps the label; the button is a live region, so the swap
 * is announced. Without a clipboard (an insecure origin, a denied permission) nothing is claimed.
 */
export function setupCopy(doc: Document, win: Window = window): () => void {
  const timers = new Map<HTMLElement, number>();
  const onClick = (event: MouseEvent) => {
    const button =
      event.target instanceof Element ? event.target.closest<HTMLElement>('[data-copy]') : null;
    if (!button) return;
    win.navigator.clipboard?.writeText(button.dataset.copy ?? '').then(
      () => {
        button.setAttribute('data-copied', '');
        win.clearTimeout(timers.get(button));
        timers.set(
          button,
          win.setTimeout(() => button.removeAttribute('data-copied'), DONE_MS),
        );
      },
      () => {},
    );
  };
  doc.addEventListener('click', onClick);
  return () => {
    doc.removeEventListener('click', onClick);
    timers.forEach((timer) => win.clearTimeout(timer));
  };
}
