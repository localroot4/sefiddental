import type { ReactNode } from 'react';

import { formatNumberFa } from '@/lib/persianText';

import { cx } from './cx';
import { Icon } from './Icon';

export type FactItem = { value: ReactNode; caption?: ReactNode };

/**
 * Fact (DESIGN.md Fact, b.html): the value in body 600, then a caption line in ink-muted. `number` is the display-2 variant for verified statistics only (gap 15).
 */
export function Fact(props: FactItem & { number?: boolean; className?: string }) {
  return (
    <div className={cx('grid content-start gap-[2px]', props.className)}>
      <p
        className={
          props.number
            ? 'font-display text-display-2 font-bold text-ink'
            : 'text-body leading-[1.5] font-semibold text-ink'
        }
      >
        {props.value}
      </p>
      {props.caption ? <p className="text-caption text-ink-muted">{props.caption}</p> : null}
    </div>
  );
}

// Exactly as many cells as facts (freeze F8): 2 columns on phones and tablets, where an odd last
// fact takes the whole row; from 1024 one row up to four, five and six facts in rows of three.
const COLUMNS = [
  '',
  'lg:grid-cols-1',
  'lg:grid-cols-2',
  'lg:grid-cols-3',
  'lg:grid-cols-4',
  'lg:grid-cols-3',
  'lg:grid-cols-3',
];

/** Fact row (family B): only the facts that exist render; none renders nothing. */
export function FactsRow(props: {
  facts: FactItem[];
  label?: string;
  number?: boolean;
  className?: string;
}) {
  const facts = props.facts.slice(0, 6);
  if (facts.length === 0) return null;
  return (
    <ul
      aria-label={props.label}
      className={cx('grid grid-cols-2 gap-x-6 gap-y-4', COLUMNS[facts.length], props.className)}
    >
      {facts.map((fact, i) => (
        <li key={i} className="grid last:odd:col-span-2 lg:last:odd:col-span-1">
          <Fact {...fact} number={props.number} />
        </li>
      ))}
    </ul>
  );
}

export type FaqEntry = { question: ReactNode; answer: ReactNode; open?: boolean };

/**
 * FAQ: native `<details>`, a tall summary, the chevron turns and the answer opens smoothly where
 * the browser can animate `::details-content` (`.faq`, globals.css). Works without JavaScript. The page adds the FAQPage JSON-LD.
 */
export function FaqList(props: { items: FaqEntry[]; className?: string }) {
  if (props.items.length === 0) return null;
  return (
    // self-start: in a grid row beside a taller column the top rule sits right over the first item.
    <div className={cx('self-start border-t border-line', props.className)}>
      {props.items.map((item, i) => (
        <details key={i} open={item.open} className="faq group border-b border-line">
          <summary className="flex min-h-[4.5rem] cursor-pointer list-none items-center justify-between gap-4 py-4 text-body-lg leading-[1.7] font-semibold transition-colors hover:text-brand-strong [&::-webkit-details-marker]:hidden">
            {item.question}
            <Icon
              name="caret-down"
              className="text-brand transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="max-w-measure pb-6 text-ink-muted">{item.answer}</div>
        </details>
      ))}
    </div>
  );
}

export type StepEntry = { title: ReactNode; text?: ReactNode };

/**
 * Steps in a real order under big numerals: side by side from 1024 px (rows of three past five
 * steps, two by two on tablets), or one under the other with `stacked`, for a reading column.
 */
export function NumberedSteps(props: {
  items: StepEntry[];
  stacked?: boolean;
  className?: string;
}) {
  if (props.items.length === 0) return null;
  const wide = !props.stacked;
  return (
    <ol
      className={cx(
        'grid gap-8',
        wide && 'md:grid-cols-2',
        wide &&
          (props.items.length > 5
            ? 'lg:grid-cols-3 lg:gap-12'
            : 'lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none'),
        props.className,
      )}
    >
      {props.items.map((step, i) => (
        <li
          key={i}
          className={cx(
            'rise grid grid-cols-[3rem_minmax(0,1fr)] content-start gap-x-4',
            wide && 'lg:block',
          )}
        >
          <span
            aria-hidden="true"
            className={cx(
              'row-span-2 font-display text-[3rem] leading-none font-bold text-brand',
              wide && 'lg:text-[3.5rem]',
            )}
          >
            {formatNumberFa(i + 1)}
          </span>
          <h3 className={cx('font-display text-heading font-bold', wide && 'lg:mt-4')}>
            {step.title}
          </h3>
          {step.text ? <p className="mt-1 text-small text-ink-muted">{step.text}</p> : null}
        </li>
      ))}
    </ol>
  );
}

/**
 * Quote (studio decision, design-components Q-11): a short patient quote with its attribution,
 * under the brand's bar motif. Only consented, real quotes; at most three lines of body.
 */
export function Quote(props: { children: ReactNode; cite: ReactNode; className?: string }) {
  return (
    <figure
      className={cx(
        "grid content-start gap-3 pt-4 before:block before:h-[2px] before:w-8 before:bg-brand before:content-['']",
        props.className,
      )}
    >
      <blockquote className="text-body-lg text-ink">{props.children}</blockquote>
      <figcaption className="text-small text-ink-muted">{props.cite}</figcaption>
    </figure>
  );
}
