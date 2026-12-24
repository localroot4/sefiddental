/** The section on screen: the last heading above 30% of the viewport, else the first. */
export function currentIndex(tops: number[], viewport: number): number {
  return Math.max(
    0,
    tops.findLastIndex((top) => top <= viewport * 0.3),
  );
}

/**
 * Marks the link of the section on screen in a page's contents list (`data-toc`, ui/Article.tsx)
 * with `aria-current`. The observer fires as a heading crosses the reading line, a jump over it
 * included (the root reaches far above the screen, so only that line has two sides); the list is a
 * plain list of anchors without it.
 */
export function setupToc(doc: Document): () => void {
  const view = doc.defaultView;
  const links = [...doc.querySelectorAll<HTMLAnchorElement>('[data-toc] a[href^="#"]')];
  const entries = links.flatMap((link) => {
    const target = doc.getElementById(decodeURIComponent(link.hash.slice(1)));
    return target ? [{ link, target }] : [];
  });
  if (!view || entries.length === 0 || !('IntersectionObserver' in view)) return () => {};
  const mark = () => {
    const current = currentIndex(
      entries.map(({ target }) => target.getBoundingClientRect().top),
      view.innerHeight,
    );
    entries.forEach(({ link }, i) => {
      if (i === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };
  const observer = new view.IntersectionObserver(mark, { rootMargin: '1000000px 0px -70% 0px' });
  entries.forEach(({ target }) => observer.observe(target));
  return () => observer.disconnect();
}
