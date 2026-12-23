import type { Payload, Where } from 'payload';

import { asJobRunner } from '@/access/totp';
import { log } from '@/lib/log/logger';

/** The tick's answer (freeze section 6). */
export interface CronSummary {
  ranJobs: number;
  failed: number;
  remaining: number;
  scheduled: number;
  durationMs: number;
}

export const CRON_JOB_LIMIT = 20;
const ERROR_MAX = 200;
/** Far above the longest job: mail, the slowest, gives up on a silent host in about a minute. */
const STUCK_JOB_MS = 15 * 60_000;
const STUCK_JOB_TRIES = 5;

/**
 * Frees jobs whose process died mid-run: Payload never picks up a row left `processing`, so its
 * notification or scheduled publish would be lost. A claim moves `updatedAt`, so a freed or
 * running job no longer matches and a second pass changes nothing. A job that keeps killing its
 * process ends as failed. One that died after its send but before its delete is sent again.
 */
async function freeStuckJobs(payload: Payload, nowMs: number): Promise<void> {
  const stuck: Where[] = [
    { processing: { equals: true } },
    { completedAt: { exists: false } },
    { hasError: { not_equals: true } },
    { updatedAt: { less_than: new Date(nowMs - STUCK_JOB_MS).toISOString() } },
  ];
  const { docs } = await payload.find({
    collection: 'payload-jobs',
    where: { and: stuck },
    limit: CRON_JOB_LIMIT,
    depth: 0,
  });
  for (const job of docs) {
    const totalTried = (job.totalTried ?? 0) + 1;
    const failed = totalTried >= STUCK_JOB_TRIES;
    await payload.update({
      collection: 'payload-jobs',
      // The same test again: another process may have freed and claimed it since the read.
      where: { and: [{ id: { equals: job.id } }, ...stuck] },
      data: {
        processing: false,
        totalTried,
        ...(failed ? { hasError: true, error: { message: 'the process died in every run' } } : {}),
      },
      depth: 0,
    });
    log.warn({ msg: 'cron_job_freed', jobId: job.id, task: job.taskSlug, totalTried, failed });
  }
}

/**
 * One scheduler tick (freeze decision 6): queue due schedules, free the jobs a dead process left,
 * run up to 20 jobs of every queue, then record the run in the `system-state` global for the
 * status view. Runs inside a route handler, so revalidateTag in the jobs' hooks works. A failure
 * is recorded, then rethrown for the caller to log.
 */
export async function runCronTick(
  payload: Payload,
  now: () => number = Date.now,
): Promise<CronSummary> {
  const started = now();
  let summary: Omit<CronSummary, 'durationMs'> = {
    ranJobs: 0,
    failed: 0,
    remaining: 0,
    scheduled: 0,
  };
  let failure: unknown = null;
  try {
    const schedules = await payload.jobs.handleSchedules({ allQueues: true });
    await freeStuckJobs(payload, started);
    const run = await asJobRunner(() =>
      payload.jobs.run({ allQueues: true, limit: CRON_JOB_LIMIT }),
    );
    const results = Object.values(run.jobStatus ?? {});
    summary = {
      ranJobs: results.length,
      failed: results.filter((result) => result.status !== 'success').length,
      remaining: run.remainingJobsFromQueried,
      scheduled: schedules.queued.length,
    };
    if (schedules.errored.length > 0) {
      log.warn({ msg: 'cron_schedule_errored', count: schedules.errored.length });
    }
  } catch (error) {
    failure = error;
  }
  const durationMs = now() - started;
  const message = failure instanceof Error ? failure.message : failure ? String(failure) : null;

  await payload.updateGlobal({
    slug: 'system-state',
    data: {
      lastCronRunAt: new Date(started).toISOString(),
      lastCronRanJobs: summary.ranJobs,
      lastCronFailed: summary.failed,
      lastCronDurationMs: durationMs,
      lastCronError: message === null ? null : message.slice(0, ERROR_MAX),
    },
    context: { skipRevalidate: true, skipAudit: true },
  });

  if (failure !== null) throw failure;
  log.info({ msg: 'cron_tick', ...summary, durationMs });
  return { ...summary, durationMs };
}
