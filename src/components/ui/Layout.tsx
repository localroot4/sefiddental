import { Fragment, type ReactNode } from 'react';

import { cx } from './cx';

const TONE = {
  plain: '',
  sunken: 'bg-surface-sunken',
  raised: 'bg-surface-raised',
  soft: 'bg-brand-soft',
  // The page's green foot (the booking block): it runs under the footer's rounded top, so the two
  // are one ground. Always the last section. Its texts take `data-tone="deep"`, its panels do not.
  deep: 'base-led relative -mb-(--radius-base) rounded-t-base bg-deep pb-[calc(var(--section-y)*.75+var(--radius-base))]',
} as const;

/**
 * A page section: the section rhythm (`--section-y`), the 1360 px content container with the
 * gutter, and an accessible name from its heading.
 */
export function Section(props: {
  labelledBy?: string;
  tone?: keyof typeof TONE;
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={props.id}
      aria-labelledby={props.labelledBy}
      className={cx('py-section', TONE[props.tone ?? 'plain'], props.className)}
    >
      <div className="mx-auto w-full max-w-content px-gutter">{props.children}</div>
    </section>
  );
}

/**
 * Section heading: an H2 in display-2 with an optional lead under it (stacked, never a split
 * header) and one optional action (a «همهٔ …» link) at the end side from 744 px.
 */
export function SectionHeader(props: {
  id: string;
  title: ReactNode;
  lead?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        'rise mb-8 grid gap-4 md:mb-12 md:flex md:items-end md:justify-between md:gap-8',
        props.className,
      )}
    >
      <div className="grid max-w-measure gap-3">
        <h2 id={props.id} className="font-display text-display-2 font-bold">
          {props.title}
        </h2>
        {props.lead ? <p className="text-body-lg text-ink-muted">{props.lead}</p> : null}
      </div>
      {props.action ? <div className="shrink-0">{props.action}</div> : null}
    </div>
  );
}

export type Tone = 'plain' | 'soft';

/** Runs a soft band on under the rounded top corners of the green ground that follows it. */
export const SoftFoot = () => (
  <div aria-hidden="true" className="-mb-(--radius-base) h-(--radius-base) bg-brand-soft" />
);

/**
 * The sections that have content, in order, on alternating plain and soft grounds, so two
 * neighbours never share a tone whatever subset of a template renders. The booking block follows.
 */
export function Alternating(props: { sections: Array<((tone: Tone) => ReactNode) | null> }) {
  const shown = props.sections.filter((render) => render !== null);
  return (
    <>
      {shown.map((render, i) => (
        <Fragment key={i}>{render(i % 2 === 0 ? 'plain' : 'soft')}</Fragment>
      ))}
      {shown.length > 0 && shown.length % 2 === 0 ? <SoftFoot /> : null}
    </>
  );
}

/**
 * One section of an inner template: an H2 from its `id` (or none when the content brings its own
 * H2s), its layout family on `data-family` for the e2e checks, an action link. `split` keeps the
 * heading, and `beside` under it, at the start side of the content from 1024 px, sticky.
 */
export function Band(props: {
  id: string;
  family: string;
  title?: ReactNode;
  action?: ReactNode;
  tone?: Tone;
  anchor?: string;
  split?: boolean;
  beside?: ReactNode;
  children: ReactNode;
}) {
  const titleId = props.title ? `${props.id}-title` : undefined;
  const header = titleId ? (
    <SectionHeader
      id={titleId}
      title={props.title}
      action={props.action}
      className={props.split ? 'lg:mb-6 lg:block' : undefined}
    />
  ) : null;
  return (
    <div data-section={props.id} data-family={props.family}>
      <Section id={props.anchor} labelledBy={titleId} tone={props.tone}>
        {props.split ? (
          <div className="grid lg:grid-cols-[minmax(0,.7fr)_minmax(0,1.3fr)] lg:gap-16 xl:gap-24">
            <div className="lg:sticky lg:top-[calc(var(--nav-h)+var(--space-8))] lg:self-start">
              {header}
              {props.beside}
            </div>
            <div className="min-w-0">{props.children}</div>
          </div>
        ) : (
          <>
            {header}
            {props.children}
          </>
        )}
      </Section>
    </div>
  );
}

// Headlines take at most two lines at 1440 px: display-1 holds about 34 characters in the hero's
// text column; a longer H1 takes the hero size.
const LONG_TITLE = 34;

/** The PageHero `titleSize` for an H1 text: display-2 when display-1 would wrap past two lines. */
export const heroTitleSize = (title: string): 'display-1' | 'display-2' =>
  [...title].length > LONG_TITLE ? 'display-2' : 'display-1';

/**
 * Inner-page hero, family A: the breadcrumb, the H1 with one sentence and the actions at the start
 * side, and `media` (a niche on its oak ledge, or a photo in HeroPhoto) at the end side, under the
 * text on phones, so the actions stay in the first screen.
 * `compact` (hubs, long texts) has no media and a display-2 H1. A hairline closes it, because the
 * first section shares its ground. One H1 per page: this one.
 */
export function PageHero(props: {
  breadcrumbs?: ReactNode;
  label?: ReactNode;
  title: ReactNode;
  /** Display-1 by default; display-2 for a long H1 (heroTitleSize). Ignored when `compact`. */
  titleSize?: 'display-1' | 'display-2';
  summary?: ReactNode;
  actions?: ReactNode;
  /** Under the CTAs, e.g. the quiet «درد شدید دارید؟» link of the root-canal page. */
  note?: ReactNode;
  media?: ReactNode;
  compact?: boolean;
}) {
  const split = Boolean(props.media) && !props.compact;
  return (
    <header className="mx-auto w-full max-w-content px-gutter pt-4">
      {props.breadcrumbs}
      <div
        className={cx(
          'grid gap-8 border-b border-line pt-4 pb-12 md:pb-16',
          split &&
            'md:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)] md:items-center md:gap-12 lg:gap-24 lg:pt-2',
        )}
      >
        <div className="grid justify-items-start gap-4 md:gap-6">
          {props.label ? (
            <p className="text-small font-semibold text-brand-strong">{props.label}</p>
          ) : null}
          <h1
            className={cx(
              'font-display font-bold',
              props.compact || props.titleSize === 'display-2'
                ? 'text-display-2'
                : 'text-display-1',
            )}
          >
            {props.title}
          </h1>
          {props.summary ? (
            <p className="max-w-[48ch] text-body-lg text-ink-muted">{props.summary}</p>
          ) : null}
          {props.actions ? (
            // The sticky bar steps aside while the same buttons are on screen here.
            <div data-sticky-hide="" className="mt-2 flex w-full flex-wrap gap-3 max-md:[&>*]:grow">
              {props.actions}
            </div>
          ) : null}
          {props.note}
        </div>
        {split ? props.media : null}
      </div>
    </header>
  );
}
