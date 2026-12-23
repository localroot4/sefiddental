import { GLYPHS, type GlyphName } from './glyphs';

/** One Phosphor glyph, sized by the text beside it (1.4em) and hidden from screen readers. */
export function Glyph({ name, className }: { name: GlyphName; className?: string }) {
  return (
    <svg
      viewBox="0 0 256 256"
      width="1.4em"
      height="1.4em"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d={GLYPHS[name]} />
    </svg>
  );
}
