import type { ReactNode } from 'react';

import { t } from '@/i18n/fa';
import { formatJalali } from '@/lib/jalali';
import { toPersianDigits } from '@/lib/persianText';

import { Icon } from './Icon';
import { TextLink } from './TextLink';

export type TocItem = { id: string; label: ReactNode };

/**
 * Table of contents (family K): a closed disclosure over the text on phones and tablets, sticky at
 * the start side from 1024 px, where toc.ts marks the section on screen with `aria-current`.
 */
function Toc(props: { items: TocItem[] }) {
  const list = (
    <ol className="-mx-3 grid">
      {props.items.map((item) => (
        <li key={item.id}>
          <a
            href={`#${item.id}`}
            className="flex min-h-target items-center rounded-control px-3 py-2 text-small text-ink-muted transition-colors hover:text-ink aria-[current]:bg-brand-soft aria-[current]:font-semibold aria-[current]:text-brand-strong"
          >
            {item.label}
          </a>
        </li>
      ))}
    </ol>
  );
  return (
    <>
      <nav aria-label={t('ui.article.toc')} className="mb-8 lg:hidden">
        <details className="faq group border-y border-line">
          <summary className="flex min-h-target-lg cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
            {t('ui.article.toc')}
            <Icon
              name="caret-down"
              className="text-brand transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="pb-3">{list}</div>
        </details>
      </nav>
      <nav
        aria-label={t('ui.article.toc')}
        data-toc=""
        className="hidden self-start lg:sticky lg:top-[calc(var(--nav-h)+var(--space-6))] lg:block"
      >
        <p className="mb-2 font-semibold">{t('ui.article.toc')}</p>
        {list}
      </nav>
    </>
  );
}

/** A long text (family K) with its contents list beside it, once it has two headings or more. */
export function Reading(props: { toc: TocItem[]; children: ReactNode }) {
  const body = (
    <div className="grid max-w-measure min-w-0 content-start gap-12">{props.children}</div>
  );
  if (props.toc.length < 2) return body;
  return (
    <div className="grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-24">
      <Toc items={props.toc} />
      {body}
    </div>
  );
}

/**
 * Updated date and reading time («به‌روزرسانی: دوشنبه ۲۰ مهر ۱۴۰۵ · زمان مطالعه: ۴ دقیقه»), the
 * date in Jalali with a UTC `datetime`; then the medical reviewer line when there is one.
 */
export function ArticleMeta(props: {
  updatedAt?: string | Date | null;
  readingMinutes?: number | null;
  reviewer?: ReactNode;
}) {
  const updated = props.updatedAt ? new Date(props.updatedAt) : null;
  const valid = updated && !Number.isNaN(updated.getTime()) ? updated : null;
  return (
    <div className="grid content-start gap-1 text-caption text-ink-muted">
      {valid || props.readingMinutes ? (
        <p>
          {valid ? (
            <>
              {t('ui.article.updated')}{' '}
              <time dateTime={valid.toISOString()}>{formatJalali(valid, 'EEEE d MMMM yyyy')}</time>
            </>
          ) : null}
          {valid && props.readingMinutes ? ' · ' : null}
          {props.readingMinutes
            ? `${t('ui.article.readingTime')} ${toPersianDigits(String(props.readingMinutes))} ${t('ui.article.minutes')}`
            : null}
        </p>
      ) : null}
      {props.reviewer ? (
        <p>
          {t('ui.article.reviewedBy')}{' '}
          <span className="font-semibold text-ink">{props.reviewer}</span>
        </p>
      ) : null}
    </div>
  );
}

/**
 * The sources (copy-guidelines: every service page and article lists its sources) in a closed
 * disclosure, numbered in Persian digits. Titles are often Latin, so each title is isolated.
 */
export function SourceList(props: { id?: string; items: Array<{ label: string; href?: string }> }) {
  if (props.items.length === 0) return null;
  return (
    <details id={props.id} className="faq group border-y border-line">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold transition-colors hover:text-brand-strong [&::-webkit-details-marker]:hidden">
        <h2>{t('ui.article.sources')}</h2>
        <Icon name="caret-down" className="text-brand transition-transform group-open:rotate-180" />
      </summary>
      <ol className="grid gap-2 ps-6 pb-6 text-small text-ink-muted [list-style-type:persian]">
        {props.items.map((item, i) => (
          <li key={i}>
            <bdi>
              {item.href ? (
                <a
                  href={item.href}
                  rel="noopener"
                  className="break-words text-brand-strong underline decoration-line-strong underline-offset-[.22em]"
                >
                  {item.label}
                </a>
              ) : (
                item.label
              )}
            </bdi>
          </li>
        ))}
      </ol>
    </details>
  );
}

/**
 * Author or reviewer box (DESIGN.md 7, article parts): the role, the name (a link to a dentist's
 * profile; a staff author has none), an optional round photo and a Jalali date line.
 */
export function PersonBox(props: {
  role: string;
  name: string;
  href?: string | null;
  photo?: ReactNode;
  date?: { label: string; value: string };
}) {
  const date = props.date ? new Date(props.date.value) : null;
  return (
    <div className="flex items-center gap-4 rounded-card border border-line p-4">
      {props.photo ? (
        <span className="relative size-14 shrink-0 overflow-hidden rounded-control bg-surface-sunken">
          {props.photo}
        </span>
      ) : null}
      <div className="grid min-w-0 text-small">
        <span className="text-caption text-ink-muted">{props.role}</span>
        {props.href ? (
          <TextLink standalone href={props.href} className="-ms-2 justify-self-start">
            {props.name}
          </TextLink>
        ) : (
          <span className="flex min-h-target items-center font-semibold">{props.name}</span>
        )}
        {date && !Number.isNaN(date.getTime()) ? (
          <span className="text-caption text-ink-muted">
            {props.date!.label}{' '}
            <time dateTime={date.toISOString()}>{formatJalali(date, 'd MMMM yyyy')}</time>
          </span>
        ) : null}
      </div>
    </div>
  );
}
