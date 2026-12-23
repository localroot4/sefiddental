import { DrizzleQueryError } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubSiteEnv } from './testEnv';

describe('alertCaughtError', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('CE1 one alert with the name and code of a failed query, never its bound values (S3)', async () => {
    stubSiteEnv({ NODE_ENV: 'production' });
    const writes: string[] = [];
    vi.spyOn(process.stdout, 'write').mockImplementation((chunk: string | Uint8Array) => {
      writes.push(String(chunk));
      return true;
    });
    const { alertCaughtError } = await import('./caughtError');
    const cause = Object.assign(new Error('terminated'), { code: '57P01' });
    const error = new DrizzleQueryError('insert into "bookings"', ['علی رضایی'], cause);
    const request = new Request('https://sefiddental.ir/api/booking?utm=x', {
      method: 'POST',
      headers: { 'x-request-id': 'req-caught-1' },
    });
    alertCaughtError(error, request);
    alertCaughtError(error, request);

    const lines = writes.map((w) => JSON.parse(w) as Record<string, unknown>);
    expect(lines.filter((l) => l.msg === 'error_alert')).toEqual([
      expect.objectContaining({
        reqId: 'req-caught-1',
        routePath: '/api/booking',
        errName: 'DrizzleQueryError',
      }),
    ]);
    expect(lines.find((l) => l.msg === 'request_error')?.err).toMatchObject({
      message: 'code 57P01',
    });
    expect(writes.join('')).not.toMatch(/علی|insert into|utm/);
  });
});
