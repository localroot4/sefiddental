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
 * columns from 744 px (`columns={1}` keeps one). A hairline over each row, no boxes, so any count
 * fills its lines. The whole row is the link.
 */
export function IndexList(props: {
  items: Array<{ key: string | number; href: string; title: ReactNode; line?: ReactNode }>;
  headingLevel?: 'h2' | 'h3';
  columns?: 1 | 2;
  className?: string;
}) {
  const Heading = props.headingLevel ?? 'h3';
  return (
    <ul
      className={cx(
        'grid gap-x-16',
        props.columns !== 1 && 'md:grid-cols-2 lg:gap-x-24',
        props.className,
      )}
    >
      {props.items.map((item) => (
        <li
          key={item.key}
          className="group/item relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 border-t border-line py-6"
        >
          <div className="grid gap-1">
            <Heading className="font-display text-heading font-bold transition-colors group-hover/item:text-brand-strong">
              <a href={item.href} className={STRETCHED}>
                {item.title}
              </a>
            </Heading>
            {item.line ? <p className="text-small text-ink-muted">{item.line}</p> : null}
          </div>
          <Icon
            name="arrow-forward"
            className="text-brand transition-[translate] duration-(--dur-3) group-hover/item:-translate-x-1"
          />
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
  headingLevel?: 'h2' | 'h3';
  className?: string;
}) {
  const Heading = props.headingLevel ?? 'h3';
  return (
    <article className={cx('group/dentist relative grid content-start gap-4', props.className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-surface-sunken">
        {props.media}
      </div>
      <div className="grid gap-1">
        <Heading className="font-display text-heading font-bold transition-colors group-hover/dentist:text-brand-strong">
          {props.href ? (
            <a href={props.href} className={STRETCHED}>
              {props.name}
            </a>
          ) : (
            props.name
          )}
        </Heading>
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
 * values) and a grid from 1024. Focusable with a name so keyboard users can scroll.
 * A single card shows no peek of a next one: it takes the row up to 24rem.
 */
export function CardRail(props: { label: string; children: ReactNode; className?: string }) {
  const single = Children.toArray(props.children).length === 1;
  return (
    <div
      role="region"
      aria-label={props.label}
      tabIndex={0}
      className={cx(
        '-mx-gutter grid snap-x snap-mandatory grid-flow-col gap-3 overflow-x-auto scroll-px-gutter px-gutter pt-1 pb-3 lg:mx-0 lg:grid-flow-row lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] lg:gap-6 lg:overflow-visible lg:px-0 [&>*]:snap-start',
        single ? 'auto-cols-[min(100%,24rem)]' : 'auto-cols-[min(84%,20rem)]',
        props.className,
      )}
    >
      {props.children}
    </div>
  );
}
