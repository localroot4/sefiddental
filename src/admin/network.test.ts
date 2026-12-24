import { describe, expect, it } from 'vitest';

import { adminText } from '@/i18n/fa-admin';

import { withPersianNetworkError } from './network';

const failing = (error: unknown) => withPersianNetworkError(async () => Promise.reject(error));

describe('the message of a lost connection', () => {
  it('NW1 a REST call without an answer rejects with the Persian message, relative or absolute', async () => {
    const lost = failing(new TypeError('Failed to fetch'));
    for (const url of ['/api/pages/3?depth=0', 'http://localhost/api/pages/3']) {
      await expect(lost(url, { method: 'PATCH' }), url).rejects.toThrow(adminText('admin.network'));
    }
  });

  it('NW2 aborts, framework requests and answers stay as they are', async () => {
    const abort = new DOMException('stop', 'AbortError');
    await expect(failing(abort)('/api/pages/3')).rejects.toBe(abort);
    const lost = new TypeError('Failed to fetch');
    await expect(failing(lost)('/giris/collections/pages?_rsc=1')).rejects.toBe(lost);
    const answer = new Response(null, { status: 500 });
    expect(await withPersianNetworkError(async () => answer)('/api/pages/3')).toBe(answer);
  });
});
