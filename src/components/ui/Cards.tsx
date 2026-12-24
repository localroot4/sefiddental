import { Children, type ReactNode } from 'react';

import { toPersianDigits } from '@/lib/persianText';

import { cx } from './cx';
import { Icon } from './Icon';

/**
 * The link's ::after covers its positioned ancestor, with the card's radius, and carries its ring
 * (the card itself would need `:has()`, which makes every DOM insertion restyle the whole page).
 */
export const STRETCHED =
  "after:absolute after:-inset-px after:rounded-card after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus";

/**
 * A list of pages (services, guides): the title, one line and an arrow that moves on hover, in two
 * columns from 744 px, or as many as `columns`. A hairline over each row, no boxes, so any count
 * fills its lines. The whole row is the link.
 */
export function IndexList(props: {
  items: Array<{
    key: string | number;
    href: string;
    title: ReactNode;
    line?: ReactNode;
    /** A small picture before the title (a niche). */
    media?: ReactNode;
  }>;
  columns?: 1 | 2 | 3;
}) {
  return (
    <ul
      className={cx(
        'grid',
        props.columns === 3
          ? 'gap-x-8 md:grid-cols-3 lg:gap-x-12'
          : props.columns !== 1 && 'gap-x-16 md:grid-cols-2 lg:gap-x-24',
      )}
    >
      {props.items.map((item) => (
        <li
          key={item.key}
          className={cx(
            'group/item relative grid content-start items-start gap-x-6 border-t border-line py-6',
            item.media ? 'grid-cols-[4.5rem_minmax(0,1fr)_auto]' : 'grid-cols-[minmax(0,1fr)_auto]',
          )}
        >
          {item.media}
          <div className="grid gap-1">
            <h3 className="font-display text-heading font-bold transition-colors group-hover/item:text-brand-strong">
              <a href={item.href} className={STRETCHED}>
                {item.title}
              </a>
            </h3>
            {item.line ? <p className="text-small text-ink-muted">{item.line}</p> : null}
          </div>
          {/* As tall as the title's first line: titles and arrows of a row share one line. */}
          <span className="flex h-[1lh] items-center text-heading">
            <Icon
              name="arrow-forward"
              className="text-brand transition-[translate] duration-(--dur-3) group-hover/item:-translate-x-1"
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Dentist card: the 4:5 portrait, then the name, the specialty and the council number as an LTR
 * island. The whole card links to the profile when it has one. Never an invented name.
 */
export function DentistCard(props: {
  name: ReactNode;
  specialty?: ReactNode;
  councilLabel?: ReactNode;
  councilNumber?: string | null;
  media: ReactNode;
  href?: string;
  /** One of two in a row: the portrait turns square from 1024 px, where 4:5 outgrows the screen. */
  pair?: boolean;
}) {
  return (
    <article className="group/dentist relative grid content-start gap-4">
      <div
        className={cx(
          'relative aspect-[4/5] overflow-hidden rounded-card bg-surface-sunken',
          props.pair && 'lg:aspect-square [&_img]:object-top',
        )}
      >
        {props.media}
      </div>
      <div className="grid gap-1">
        <h3
          className={cx(
            'font-display text-heading font-bold',
            props.href && 'transition-colors group-hover/dentist:text-brand-strong',
          )}
        >
          {props.href ? (
            <a href={props.href} className={STRETCHED}>
              {props.name}
            </a>
          ) : (
            props.name
          )}
        </h3>
        {props.specialty ? <p className="text-small text-ink-muted">{props.specialty}</p> : null}
        {props.councilNumber ? (
          <p className="text-caption text-ink-muted">
            {props.councilLabel} <bdi dir="ltr">{toPersianDigits(props.councilNumber)}</bdi>
          </p>
        ) : null}
      </div>
    </article>
  );
}

/**
 * Family F: a native snap carousel under 1024 px (bleeding into the gutters, the tier scroller
 * values) and from 1024 a grid of as many columns as cards, up to four; two cards fit side by side
 * from 744. Focusable with a name so keyboard users can scroll.
 * A single card shows no peek of a next one: it takes the row up to 24rem.
 */
export function CardRail(props: { label: string; children: ReactNode }) {
  const count = Children.toArray(props.children).length;
  return (
    <div
      role="region"
      aria-label={props.label}
      tabIndex={0}
      className={cx(
        '-mx-gutter grid snap-x snap-mandatory grid-flow-col gap-3 overflow-x-auto scroll-px-gutter px-gutter pt-1 pb-3 lg:mx-0 lg:grid-flow-row lg:gap-6 lg:overflow-visible lg:px-0 [&>*]:snap-start',
        count === 1 ? 'auto-cols-[min(100%,24rem)]' : 'auto-cols-[min(84%,20rem)]',
        count === 2
          ? 'md:mx-0 md:grid-flow-row md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0'
          : count === 4
            ? 'lg:grid-cols-4'
            : 'lg:grid-cols-3',
      )}
    >
      {props.children}
    </div>
  );
}
