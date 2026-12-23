/**
 * A keyboard focus inside a snap row (the service groups, the tier cards, the restoration levels)
 * centres the focused card in the row. The browser's own focus scroll leaves a link that shows in
 * part where it is, and a mandatory snap can settle on a neighbour's position. Keyboard focus only:
 * a tap's focus must not move the card under the finger before the click completes.
 */
export function setupSnapFocus(doc: Document): () => void {
  const onFocus = (event: FocusEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
    const view = doc.defaultView;
    if (!view) return;
    for (let card: HTMLElement = target; card.parentElement; card = card.parentElement) {
      const row = card.parentElement;
      if (
        !['', 'none'].includes(view.getComputedStyle(row).scrollSnapType) &&
        row.scrollWidth > row.clientWidth
      ) {
        card.scrollIntoView({ inline: 'center', block: 'nearest' });
        return;
      }
    }
  };
  doc.addEventListener('focusin', onFocus);
  return () => doc.removeEventListener('focusin', onFocus);
}
