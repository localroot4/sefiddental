/**
 * The service index ([data-service-index]): the row that crosses the middle of the screen, or the
 * one under the pointer or the focus, carries `data-on`, and its niche wipes up over the last one
 * (`data-was`; `.service-stage`, globals.css).
 */
export function setupServiceIndex(root: ParentNode): () => void {
  const index = root.querySelector<HTMLElement>('[data-service-index]');
  if (!index) return () => {};
  const rows = [...index.querySelectorAll<HTMLElement>('li')];
  const images = [...index.querySelectorAll<HTMLElement>('[data-stage]')];
  let current = 0;
  const show = (next: number) => {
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
  const pick = (event: Event) => {
    const row = event.target instanceof Element ? event.target.closest('li') : null;
    if (row) show(rows.indexOf(row));
  };
  const middle = new IntersectionObserver(
    (entries) => {
      // A row the reader points at or tabs to wins over the scroll.
      if (rows.some((row) => row.matches(':hover') || row.contains(document.activeElement))) return;
      const row = entries.findLast((entry) => entry.isIntersecting)?.target;
      if (row) show(rows.indexOf(row as HTMLElement));
    },
    { rootMargin: '-50% 0px' },
  );
  rows.forEach((row) => middle.observe(row));
  // A clipped image never counts as near, so its lazy load would only start once it is picked.
  // The stage has no size below 1024 px, so nothing is loaded there.
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      index.querySelectorAll<HTMLImageElement>('[data-stage] img').forEach((img) => {
        img.loading = 'eager';
      });
      near.disconnect();
    },
    { rootMargin: '100% 0px' },
  );
  const stage = images[0]?.parentElement;
  if (stage) near.observe(stage);
  index.addEventListener('pointerover', pick);
  index.addEventListener('focusin', pick);
  return () => {
    middle.disconnect();
    near.disconnect();
    index.removeEventListener('pointerover', pick);
    index.removeEventListener('focusin', pick);
  };
}
