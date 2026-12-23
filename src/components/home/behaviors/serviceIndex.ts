/**
 * The service index ([data-service-index]): the row under the pointer or the focus carries
 * `data-on`, and its niche wipes up over the last one (`data-was`; `.service-stage`, globals.css).
 */
export function setupServiceIndex(root: ParentNode): () => void {
  const index = root.querySelector<HTMLElement>('[data-service-index]');
  if (!index) return () => {};
  const rows = [...index.querySelectorAll<HTMLElement>('li')];
  const images = [...index.querySelectorAll<HTMLElement>('[data-stage]')];
  let current = 0;
  const pick = (event: Event) => {
    const row = event.target instanceof Element ? event.target.closest('li') : null;
    const next = row ? rows.indexOf(row) : -1;
    if (next < 0 || next === current) return;
    images.forEach((img) => img.removeAttribute('data-was'));
    images[current]?.removeAttribute('data-on');
    images[current]?.setAttribute('data-was', '');
    rows[current]?.removeAttribute('data-on');
    // The next image starts from its hidden state even when it was the last one a moment ago.
    void images[next]?.offsetWidth;
    images[next]?.setAttribute('data-on', '');
    rows[next]?.setAttribute('data-on', '');
    current = next;
  };
  index.addEventListener('pointerover', pick);
  index.addEventListener('focusin', pick);
  return () => {
    index.removeEventListener('pointerover', pick);
    index.removeEventListener('focusin', pick);
  };
}
