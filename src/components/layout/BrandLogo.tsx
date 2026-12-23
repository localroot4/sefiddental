import { createHash } from 'node:crypto';

import { BRAND_LOCKUP, LOCKUP_SPRITE } from '@/lib/system-pages/staticPage';

// The sprite is a static file (scripts/sync-public-assets.mjs): inline path data rode in every
// page twice, in the HTML and in the hydration payload. /brand/* is cached for a week, so the
// query changes with the drawing.
const href = `/brand/lockup.svg?v=${createHash('sha256').update(LOCKUP_SPRITE).digest('hex').slice(0, 8)}#lockup`;
// The symbol maps its own viewBox onto the box `<use>` gives it, which starts at 0 0: the outer
// viewBox keeps the size only, or its offset crops the top and the start of the drawing.
const [, , width, height] = BRAND_LOCKUP.viewBox.split(' ');
/**
 * Brand lockup without the Latin line: the wordmark follows the theme's ink (currentColor reaches
 * the sprite through `<use>`), the mark keeps the logo teal. Server component.
 */
export function BrandLogo(props: { className?: string; label: string }) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={props.label}
      className={props.className}
    >
      <use href={href} width={width} height={height} />
    </svg>
  );
}
