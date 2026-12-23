import type { CollectionSlug, Payload, PayloadRequest } from 'payload';

import { jalaliDateTime } from '@/admin/dates';
import { fallbackTitle } from '@/admin/titles';
import { adminText } from '@/i18n/fa-admin';
import { type DateKey, zonedDateKey } from '@/lib/jalali';
import { ADMIN_ROUTE } from '@/lib/paths';

/**
 * The editorial calendar (H12, H13): Payload's own `schedulePublish` jobs plus the articles
 * published lately, grouped by Tehran day. A failed job stays listed until its document is as the
 * job wanted it, so the block message is never lost.
 */
export const CALENDAR_PATH = `${ADMIN_ROUTE}/content-calendar`;
export const DAYS_AHEAD = 60;
export const DAYS_BACK = 30;
const DAY_MS = 86_400_000;

export type CalendarKind = 'scheduled' | 'published' | 'failed';

export interface CalendarItem {
  kind: CalendarKind;
  at: string;
  collection: string;
  id: string;
  title: string;
  href: string;
  unpublish?: boolean;
  message?: string;
}

export interface CalendarDay {
  key: DateKey;
  items: CalendarItem[];
}

/** The fields of a `payload-jobs` row the calendar reads. */
export interface JobRow {
  id: number | string;
  input?: {
    type?: string | null;
    doc?: { relationTo: string; value: unknown } | null;
    user?: { value: unknown } | null;
  } | null;
  waitUntil?: string | null;
  completedAt?: string | null;
  hasError?: boolean | null;
  error?: unknown;
  updatedAt?: string | null;
}

export interface DocInfo {
  title: string;
  published: boolean;
}

export type DocKey = `${string}:${string}`;
export const docKey = (collection: string, id: unknown): DocKey => `${collection}:${String(id)}`;

const href = (collection: string, id: unknown) =>
  `${ADMIN_ROUTE}/collections/${collection}/${encodeURIComponent(String(id))}`;

/** The job's block message (src/admin/schedulePublish.ts); an English line becomes a Persian one. */
export function failureMessage(error: unknown): string {
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === 'string' && message.trim() && !/[A-Za-z]{3}/.test(message)
    ? message
    : adminText('admin.calendar.failedNoMessage');
}

/** Pending publishes up to 60 days ahead, and failed ones whose document is still as before. */
export function scheduleItems(
  jobs: readonly JobRow[],
  docs: ReadonlyMap<DocKey, DocInfo>,
  now: Date,
): CalendarItem[] {
  const horizon = now.getTime() + DAYS_AHEAD * DAY_MS;
  return jobs.flatMap((job): CalendarItem[] => {
    const target = job.input?.doc;
    const doc = target ? docs.get(docKey(target.relationTo, target.value)) : undefined;
    if (!target || !doc || job.completedAt) return [];
    const at = job.waitUntil ?? job.updatedAt;
    if (!at) return [];
    const item = {
      at,
      collection: target.relationTo,
      id: String(target.value),
      title: doc.title,
      href: href(target.relationTo, target.value),
      unpublish: job.input?.type === 'unpublish',
    };
    if (job.hasError) {
      const resolved = item.unpublish ? !doc.published : doc.published;
      return resolved ? [] : [{ kind: 'failed', ...item, message: failureMessage(job.error) }];
    }
    return Date.parse(at) <= horizon ? [{ kind: 'scheduled', ...item }] : [];
  });
}

/** Articles published in the last 30 days. */
export function publishedItems(
  articles: ReadonlyArray<{
    id: number | string;
    title?: string | null;
    publishedAt?: string | null;
  }>,
  now: Date,
): CalendarItem[] {
  const from = now.getTime() - DAYS_BACK * DAY_MS;
  return articles.flatMap((article): CalendarItem[] => {
    const at = article.publishedAt ? Date.parse(article.publishedAt) : NaN;
    if (!(at >= from && at <= now.getTime())) return [];
    return [
      {
        kind: 'published',
        at: article.publishedAt as string,
        collection: 'articles',
        id: String(article.id),
        title: article.title || fallbackTitle('مقاله', article.id),
        href: href('articles', article.id),
      },
    ];
  });
}

/** Items by Tehran calendar day, oldest day first, by time within a day. */
export function groupByDay(items: readonly CalendarItem[]): CalendarDay[] {
  const days = new Map<DateKey, CalendarItem[]>();
  for (const item of [...items].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    const key = zonedDateKey(new Date(item.at));
    days.set(key, [...(days.get(key) ?? []), item]);
  }
  return [...days].map(([key, dayItems]) => ({ key, items: dayItems }));
}

export interface DraftRow {
  id: number | string;
  title: string;
  reviewState: string;
}

export interface CalendarData {
  items: CalendarItem[];
  drafts: DraftRow[];
}

const titleOf = (payload: Payload, collection: string, doc: Record<string, unknown>) => {
  const config = payload.collections[collection as CollectionSlug]?.config;
  const value = config?.admin?.useAsTitle ? doc[config.admin.useAsTitle] : undefined;
  if (typeof value === 'string' && value) return value;
  return fallbackTitle(String(config?.labels?.singular ?? ''), doc.id as number | string);
};

/** Title and status of the documents the jobs name. */
async function docsOf(
  payload: Payload,
  jobs: readonly JobRow[],
  req?: PayloadRequest,
): Promise<Map<DocKey, DocInfo>> {
  const ids = new Map<string, string[]>();
  for (const job of jobs) {
    if (!job.input?.doc) continue;
    const { relationTo, value } = job.input.doc;
    ids.set(relationTo, [...new Set([...(ids.get(relationTo) ?? []), String(value)])]);
  }
  const docs = new Map<DocKey, DocInfo>();
  for (const [collection, list] of ids) {
    // The latest version: a scheduled document is a draft until the job runs.
    const found = await payload.find({
      collection: collection as CollectionSlug,
      where: { id: { in: list } },
      draft: true,
      depth: 0,
      pagination: false,
      overrideAccess: true,
      req,
    });
    for (const doc of found.docs as unknown as Array<Record<string, unknown>>) {
      docs.set(docKey(collection, doc.id), {
        title: titleOf(payload, collection, doc),
        published: doc._status === 'published',
      });
    }
  }
  return docs;
}

/** The schedules still waiting under one account, as «title» (what, when), soonest first. */
export async function pendingSchedulesOf(
  req: PayloadRequest,
  userId: number | string,
): Promise<string[]> {
  const { docs: rows } = await req.payload.find({
    collection: 'payload-jobs',
    where: {
      and: [
        { taskSlug: { equals: 'schedulePublish' } },
        { completedAt: { exists: false } },
        { hasError: { not_equals: true } },
      ],
    },
    depth: 0,
    pagination: false,
    sort: 'waitUntil',
    overrideAccess: true,
    req,
  });
  const jobs = (rows as unknown as JobRow[]).filter(
    (job) => String(job.input?.user?.value) === String(userId),
  );
  const docs = await docsOf(req.payload, jobs, req);
  return jobs.flatMap(({ input, waitUntil }) => {
    const doc = input?.doc && docs.get(docKey(input.doc.relationTo, input.doc.value));
    if (!doc) return [];
    const what = input.type === 'unpublish' ? 'لغو انتشار' : 'انتشار';
    return [`«${doc.title}» (${what}، ${jalaliDateTime(waitUntil) ?? 'همین حالا'})`];
  });
}

/**
 * Reads the calendar for a viewer who sees `visible` collections (Payload's visible entities),
 * with access overridden: the caller checks the TOTP-verified staff user first.
 */
export async function loadCalendar(
  payload: Payload,
  visible: readonly string[],
  now = new Date(),
): Promise<CalendarData> {
  // shortcut: the first 500 schedule jobs and 100 drafts; page them if the clinic ever has more.
  const jobs = (
    await payload.find({
      collection: 'payload-jobs',
      where: { taskSlug: { equals: 'schedulePublish' } },
      depth: 0,
      limit: 500,
      sort: 'waitUntil',
      overrideAccess: true,
    })
  ).docs as unknown as JobRow[];
  const seen = jobs.filter((job) => job.input?.doc && visible.includes(job.input.doc.relationTo));
  const docs = await docsOf(payload, seen);
  if (!visible.includes('articles')) {
    return { items: scheduleItems(seen, docs, now), drafts: [] };
  }
  const since = new Date(now.getTime() - DAYS_BACK * DAY_MS).toISOString();
  const [published, drafts] = await Promise.all([
    payload.find({
      collection: 'articles',
      where: { publishedAt: { greater_than_equal: since }, _status: { equals: 'published' } },
      depth: 0,
      pagination: false,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'articles',
      where: { _status: { equals: 'draft' } },
      draft: true,
      depth: 0,
      limit: 100,
      sort: '-updatedAt',
      overrideAccess: true,
    }),
  ]);
  return {
    items: [...scheduleItems(seen, docs, now), ...publishedItems(published.docs as never, now)],
    drafts: (drafts.docs as unknown as Array<Record<string, unknown>>).map((doc) => ({
      id: doc.id as number | string,
      title: titleOf(payload, 'articles', doc),
      reviewState: String(doc.reviewState ?? ''),
    })),
  };
}
