import { logRequestError } from '@/lib/log/requestError';

/**
 * What a log line may say about an error: its name and the driver's code. A failed query's
 * message, stack and params carry the bound values, a name or a note among them (S3). A class
 * that keeps the name 'Error' (DrizzleQueryError) is named by its constructor; the server bundle
 * is not minified (next.config serverMinification: false).
 */
export function errorFields(error: unknown): { errName: string; code?: string | number } {
  const own = error as { name?: unknown; code?: unknown; cause?: { code?: unknown } } | null;
  const code = own?.cause?.code ?? own?.code;
  const name = typeof own?.name === 'string' ? own.name : typeof error;
  return {
    errName: name === 'Error' && error instanceof Error ? error.constructor.name : name,
    ...(typeof code === 'string' || typeof code === 'number' ? { code } : {}),
  };
}

/**
 * Alerts about an error a route handler answers itself: Next's onRequestError never sees it.
 * Only the fields of errorFields go on, as the alert path logs the whole error it is given.
 */
export function alertCaughtError(error: unknown, request: Request): void {
  const { errName, code } = errorFields(error);
  const safe = new Error(code === undefined ? '' : `code ${code}`);
  safe.name = errName;
  const path = new URL(request.url).pathname;
  logRequestError(
    safe,
    {
      path,
      method: request.method,
      headers: { 'x-request-id': request.headers.get('x-request-id') ?? undefined },
    },
    { routePath: path, routeType: 'route' },
  );
}
