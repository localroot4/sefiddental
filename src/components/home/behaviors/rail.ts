/** A mouse drags a [data-rail] row along; touch, wheel and keys scroll it natively. */
export function setupRails(root: ParentNode): () => void {
  const off = new AbortController();
  const { signal } = off;
  for (const rail of root.querySelectorAll<HTMLElement>('[data-rail]')) {
    let grab: { x: number; left: number } | null = null;
    rail.addEventListener(
      'pointerdown',
      (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        grab = { x: event.clientX, left: rail.scrollLeft };
        rail.setPointerCapture(event.pointerId);
        rail.setAttribute('data-drag', '');
      },
      { signal },
    );
    rail.addEventListener(
      'pointermove',
      (event) => {
        if (grab) rail.scrollLeft = grab.left - (event.clientX - grab.x);
      },
      { signal },
    );
    const release = () => {
      grab = null;
      rail.removeAttribute('data-drag');
    };
    rail.addEventListener('pointerup', release, { signal });
    rail.addEventListener('pointercancel', release, { signal });
    rail.addEventListener('dragstart', (event) => event.preventDefault(), { signal });
  }
  return () => off.abort();
}
