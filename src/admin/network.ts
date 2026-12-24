import { adminText } from '@/i18n/fa-admin';

const urlOf = (input: RequestInfo | URL): string =>
  typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;

/**
 * Payload shows a failed save with the browser's own words («Failed to fetch») and has no slot for
 * the text. A REST call that never got an answer rejects with the panel's Persian message instead;
 * answers, aborts and the framework's own requests pass through unchanged.
 */
export function withPersianNetworkError(original: typeof fetch): typeof fetch {
  return async (input, init) => {
    try {
      return await original(input, init);
    } catch (cause) {
      if (cause instanceof TypeError && /(^|\/\/[^/]+)\/api\//.test(urlOf(input))) {
        throw new TypeError(adminText('admin.network'), { cause });
      }
      throw cause;
    }
  };
}
