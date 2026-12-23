import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubSiteEnv } from '@/lib/http/testEnv';

const nodemailerAdapter = vi.hoisted(() => vi.fn(async (_options: unknown) => () => ({})));
vi.mock('@payloadcms/email-nodemailer', () => ({ nodemailerAdapter }));

describe('payload.config email', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('PC1 a silent SMTP host cannot hold the boot, nor one send the cron tick', async () => {
    stubSiteEnv({
      SMTP_HOST: 'mail.example.test',
      SMTP_PORT: '587',
      SMTP_FROM: 'no-reply@example.test',
    });
    await import('./payload.config');
    expect(nodemailerAdapter).toHaveBeenCalledTimes(1);
    const options = nodemailerAdapter.mock.calls[0]?.[0] as {
      skipVerify?: boolean;
      transportOptions: Record<string, number>;
    };
    expect(options.skipVerify).toBe(true);
    for (const limit of ['connectionTimeout', 'greetingTimeout', 'socketTimeout']) {
      expect(options.transportOptions[limit], limit).toBeLessThanOrEqual(20_000);
    }
  }, 60_000);
});
