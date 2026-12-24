import type { DefaultNodeTypes, SerializedBlockNode } from '@payloadcms/richtext-lexical';
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical';
import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react';

import { alertBoxClass } from '@/components/ui/Alert';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/Icon';
import { MediaFrame } from '@/components/ui/Media';
import { ltr } from '@/components/ui/ltr';
import { Picture } from '@/components/ui/Picture';
import { mediaPath } from '@/lib/data/mediaPath';
import { log } from '@/lib/log/logger';
import { buildPath, type PathCollection, type PathDoc } from '@/lib/paths';
import type { Media } from '@/payload-types';

// Lexical text format bits (bold 1, italic 2); the editor offers no other inline format.
const BOLD = 1;
const ITALIC = 2;

// Body links look like TextLink: brand-strong, underlined on the line-strong hairline.
const PROSE =
  'max-w-measure text-body text-ink [&_a]:font-medium [&_a]:text-brand-strong [&_a]:underline [&_a]:decoration-line-strong [&_a]:decoration-1 [&_a]:underline-offset-[.22em] [&_a:hover]:decoration-current [&_em]:not-italic [&_em]:font-semibold [&_h2]:mt-12 [&_h2]:mb-4 [&_h2]:font-display [&_h2]:text-[clamp(1.5rem,1.2rem+1.2vw,2.15rem)] [&_h2]:leading-(--leading-heading) [&_h2]:font-bold [&_h2:first-child]:mt-0 [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-body-lg [&_h3]:font-semibold [&_h4]:mt-4 [&_h4]:mb-2 [&_h4]:font-semibold [&_img]:rounded-card [&_li]:mb-1 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:ps-6 [&_p]:mb-4 [&_p:last-child]:mb-0 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:ps-6';

/**
 * A rich-text body block as server HTML: Payload's JSX converters without the inline styles the
 * CSP blocks (text align, indent, nested list items, strikethrough), the H2s carrying the ids of
 * the in-page nav, internal links on their public paths, and Latin words as LTR islands.
 * shortcut: uploads keep Payload's default converter; move them to Picture when an article shows
 * inline photos. A linked document's slug change refreshes the page: the readers tag the link targets' collections (published.ts).
 */
export function RichBody(props: { data: SerializedEditorState; ids: Map<object, string> }) {
  const converters: JSXConvertersFunction<DefaultNodeTypes | ArticleBlockNode> = ({
    defaultConverters,
  }) => ({
    ...defaultConverters,
    blocks: {
      callout: ({ node }) => callout(node.fields),
      table: ({ node }) => table(node.fields),
      video: ({ node }) => video(node.fields),
    },
    // Nothing for the visitor, instead of Payload's «unknown node».
    unknown: ({ node }) => {
      const { fields } = node as { fields?: { blockType?: string } };
      log.warn({ node: node.type, block: fields?.blockType }, 'rich text: no converter');
      return null;
    },
    heading: ({ node, nodesToJSX }) => {
      const Tag = node.tag === 'h3' || node.tag === 'h4' ? node.tag : 'h2';
      return <Tag id={props.ids.get(node)}>{nodesToJSX({ nodes: node.children })}</Tag>;
    },
    link: ({ node, nodesToJSX }) => {
      const children = nodesToJSX({ nodes: node.children });
      const href =
        node.fields.linkType === 'internal' ? internalHref(node.fields.doc) : node.fields.url;
      // A link to an unpublished or deleted document keeps its words and drops the dead link.
      if (!href) return <>{children}</>;
      const newTab = node.fields.newTab === true;
      return (
        <a
          href={href}
          target={newTab ? '_blank' : undefined}
          rel={newTab ? 'noopener noreferrer' : undefined}
        >
          {children}
        </a>
      );
    },
    listitem: ({ node, nodesToJSX }) => (
      <li value={node.value}>{nodesToJSX({ nodes: node.children })}</li>
    ),
    text: ({ node }) => {
      let out = ltr(node.text);
      if (node.format & BOLD) out = <strong>{out}</strong>;
      if (node.format & ITALIC) out = <em>{out}</em>;
      return out;
    },
  });
  return (
    <RichText
      data={props.data}
      converters={converters}
      disableIndent
      disableTextAlign
      className={PROSE}
    />
  );
}

// The article blocks as they lie in the body JSON (src/blocks/articleBlocks.ts).
type CalloutFields = { tone?: string | null; text: string };
type TableFields = { caption: string; head: string[]; rows: Array<{ cells: string[] }> };
type VideoFields = { poster?: Media | number | null; summary: string };
type ArticleBlockNode =
  | SerializedBlockNode<CalloutFields & { blockType: 'callout' }>
  | SerializedBlockNode<TableFields & { blockType: 'table' }>
  | SerializedBlockNode<VideoFields & { blockType: 'video' }>;

/** The Alert box without its live-region role: this text is part of the article. */
function callout({ tone, text }: CalloutFields) {
  const warns = tone === 'warning';
  return (
    <div role="note" className={cx('my-6', alertBoxClass(warns ? 'warning' : 'info'))}>
      <Icon
        name={warns ? 'warning' : 'info'}
        className={cx('mt-[.2em]', warns ? 'text-warning' : 'text-info')}
      />
      <p className={warns ? 'font-semibold' : undefined}>{ltr(text)}</p>
    </div>
  );
}

/** Four columns do not fit a phone: the table scrolls in its own box, by keyboard too. */
function table({ caption, head, rows }: TableFields) {
  return (
    <div role="region" aria-label={caption} tabIndex={0} className="my-6 overflow-x-auto">
      <table className="w-full border-collapse text-small">
        <caption className="pb-3 text-start font-semibold">{ltr(caption)}</caption>
        <thead>
          <tr className="border-b border-line-strong">
            {head.map((cell, i) => (
              <th key={i} scope="col" className="min-w-32 py-3 pe-4 text-start font-semibold">
                {ltr(cell)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-line">
              {row.cells.map((cell, j) => (
                <td key={j} className="py-3 pe-4 align-top">
                  {ltr(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * The rule of the testimonials (VoicesSection): a video plays only with Persian captions (WCAG
 * 1.2.2) and the block has no captions file, so the poster and the written summary stand for it.
 */
function video({ poster, summary }: VideoFields) {
  const image = poster && typeof poster === 'object' && mediaPath(poster.url) ? poster : null;
  return (
    <figure className="my-6 grid gap-3">
      {image ? (
        <MediaFrame>
          <Picture media={image} sizes="(min-width: 744px) 42rem, 100vw" />
        </MediaFrame>
      ) : null}
      <figcaption className="text-small text-ink-muted">{ltr(summary)}</figcaption>
    </figure>
  );
}

/** The public path of an internal link's document, or null while it is unpopulated or a draft. */
function internalHref(
  doc: { relationTo: string; value: unknown } | null | undefined,
): string | null {
  if (!doc || typeof doc.value !== 'object' || doc.value === null) return null;
  if ('_status' in doc.value && doc.value._status !== 'published') return null;
  return buildPath(doc.relationTo as PathCollection, doc.value as PathDoc);
}
