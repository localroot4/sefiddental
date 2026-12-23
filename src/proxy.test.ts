import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextRequest, type NextFetchEvent } from 'next/server';

const ev = { waitUntil: () => undefined } as unknown as NextFetchEvent;
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ADMIN_ROUTE } from '@/lib/paths';

// next@16.4.0 ships the matcher helper as unstable_doesMiddlewareMatch; the docs at the tag
// name it unstable_doesProxyMatch, which the package does not export.

const BASE_ENV = {
  NODE_ENV: 'test',
  DATABASE_URL: 'file:./.data/test.db',
  PAYLOAD_SECRET: 'p'.repeat(43),
};

async function loadProxy(extra: Record<string, string> = {}) {
  vi.resetModules();
  for (const [key, value] of Object.entries({ ...BASE_ENV, ...extra })) vi.stubEnv(key, value);
  return import('./proxy');
}

describe('proxy', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    // Page requests read the proxy config from the internal route: offline here, so the empty
    // view answers at once (getProxyConfig never throws).
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline in unit tests');
      }),
    );
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('PX1 matcher skips build assets, public static files and media files', async () => {
    const { config } = await loadProxy();
    const runs = (url: string) => unstable_doesMiddlewareMatch({ config, url });
    expect(runs('/')).toBe(true);
    expect(runs(`${ADMIN_ROUTE}/login`)).toBe(true);
    expect(runs('/api/users/login')).toBe(true);
    expect(runs('/api/media/file/photo.webp')).toBe(false);
    expect(runs('/_next/static/chunks/app.js')).toBe(false);
    expect(runs('/brand/favicon.svg')).toBe(false);
    expect(runs('/fonts/Vazirmatn-wght.woff2')).toBe(false);
    expect(runs('/niche/hero-720.avif')).toBe(false);
    expect(runs('/photos/lounge-640.avif')).toBe(false);
    // The demo portraits pass the proxy: PX20 closes them.
    expect(runs('/demo-photos/dentist-1-p640.webp')).toBe(true);
  });

  it('PX2 first-user routes return 404 unless ALLOW_FIRST_USER=true', async () => {
    const blocked = await loadProxy({ ALLOW_FIRST_USER: 'false' });
    const page = await blocked.proxy(
      new NextRequest(`http://localhost${ADMIN_ROUTE}/create-first-user`),
      ev,
    );
    expect(page.status).toBe(404);
    const api = await blocked.proxy(
      new NextRequest('http://localhost/api/users/first-register', { method: 'POST' }),
      ev,
    );
    expect(api.status).toBe(404);

    const allowed = await loadProxy({ ALLOW_FIRST_USER: 'true' });
    const open = await allowed.proxy(
      new NextRequest(`http://localhost${ADMIN_ROUTE}/create-first-user`),
      ev,
    );
    expect(open.headers.get('x-middleware-next')).toBe('1');
  });

  it('PX5 first-user block matches the routed form of the path, for every method', async () => {
    const { proxy } = await loadProxy({ ALLOW_FIRST_USER: 'false' });
    for (const [method, path] of [
      ['POST', '/api/users/first-register/'],
      ['POST', '/api/users/first%2Dregister'],
      ['POST', '/api/users/first%2dregister'],
      ['POST', '/api/users/FIRST-REGISTER'],
      ['POST', '/api/users//first-register//'],
      ['GET', '/api/users/first-register'],
      ['GET', `${ADMIN_ROUTE}/create-first-user/`],
      ['GET', `${ADMIN_ROUTE}/create%2Dfirst-user`],
      ['GET', `${ADMIN_ROUTE.toUpperCase()}/Create-First-User`],
    ] as const) {
      const res = await proxy(new NextRequest(`http://localhost${path}`, { method }), ev);
      expect(res.status, `${method} ${path}`).toBe(404);
    }
    const login = await proxy(new NextRequest(`http://localhost${ADMIN_ROUTE}/login`), ev);
    expect(login.headers.get('x-middleware-next')).toBe('1');
    const malformed = await proxy(
      new NextRequest('http://localhost/api/users/first%E0register'),
      ev,
    );
    expect(malformed.headers.get('x-middleware-next')).toBe('1');
  });

  it('PX3 admin requests carry x-pathname; client copies of proxy headers are dropped', async () => {
    const { proxy } = await loadProxy();
    const admin = await proxy(new NextRequest(`http://localhost${ADMIN_ROUTE}/setup-totp`), ev);
    expect(admin.headers.get('x-middleware-request-x-pathname')).toBe(`${ADMIN_ROUTE}/setup-totp`);
    expect(admin.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);

    const site = await proxy(
      new NextRequest('http://localhost/', {
        headers: {
          'x-pathname': ADMIN_ROUTE,
          'x-nonce': 'forged',
          'x-request-id': 'forged-id-123',
        },
      }),
      ev,
    );
    expect(site.headers.get('x-middleware-request-x-pathname')).toBeNull();
    expect(site.headers.get('x-middleware-request-x-nonce')).not.toBe('forged'); // fresh nonce (X18)
    expect(site.headers.get('x-request-id')).not.toBe('forged-id-123');
  });

  it('PX4 a trusted proxy may supply the request id', async () => {
    const { proxy } = await loadProxy({ TRUST_PROXY_HEADERS: 'true' });
    const res = await proxy(
      new NextRequest('http://localhost/', { headers: { 'x-request-id': 'edge-req-12345' } }),
      ev,
    );
    expect(res.headers.get('x-request-id')).toBe('edge-req-12345');
  });
  it('PX6 the auth limiter counts every routed spelling of the login path in one bucket', async () => {
    const { proxy } = await loadProxy();
    const spellings = [
      '/api/users/login',
      '/api/users/login/',
      '/api/users/LOGIN',
      '/api/users/log%69n',
    ];
    for (let i = 0; i < 10; i += 1) {
      const path = spellings[i % spellings.length];
      const res = await proxy(new NextRequest(`http://localhost${path}`, { method: 'POST' }), ev);
      expect(res.status, `request ${i + 1} ${path}`).toBe(200);
    }
    const limited = await proxy(
      new NextRequest('http://localhost/api/users/log%69n', { method: 'POST' }),
      ev,
    );
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
    const page = await proxy(new NextRequest(`http://localhost${ADMIN_ROUTE}/login`), ev);
    expect(page.headers.get('x-middleware-next')).toBe('1');
  });

  it('PX7 pages get a nonce CSP and the security headers; the nonce reaches the request', async () => {
    const { proxy } = await loadProxy();
    const res = await proxy(new NextRequest('http://localhost/'), ev);
    const csp = res.headers.get('content-security-policy') ?? '';
    const nonce = res.headers.get('x-middleware-request-x-nonce') ?? '';
    expect(nonce.length).toBeGreaterThan(10);
    expect(csp).toContain(`'nonce-${nonce}'`);
    expect(csp).not.toContain('unsafe-inline');
    expect(res.headers.get('x-middleware-request-content-security-policy')).toBe(csp);
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('PX8 maintenance answers 503 on pages and lets health and the admin through', async () => {
    const { proxy } = await loadProxy({ MAINTENANCE_MODE: 'on' });
    const page = await proxy(new NextRequest('http://localhost/'), ev);
    expect(page.status).toBe(503);
    expect(page.headers.get('retry-after')).toBe('900');
    const health = await proxy(new NextRequest('http://localhost/api/health'), ev);
    expect(health.headers.get('x-middleware-next')).toBe('1');
    const admin = await proxy(new NextRequest(`http://localhost${ADMIN_ROUTE}`), ev);
    expect(admin.headers.get('x-middleware-next')).toBe('1');
    // The old mount point is an ordinary page: the 503 like any other.
    expect((await proxy(new NextRequest('http://localhost/admin'), ev)).status).toBe(503);
  });

  it('PX16 the old /admin paths get exactly the treatment of an unknown page', async () => {
    const { proxy } = await loadProxy({ ALLOW_FIRST_USER: 'false' });
    // Header names and values, with the per-request nonce and request id masked.
    const shape = (res: Response) =>
      [...res.headers.entries()]
        .map(([name, value]) => [
          name,
          value
            .replace(/'nonce-[^']+'/g, 'NONCE')
            .replace(/^[A-Za-z0-9+/=]{20,}$/, 'NONCE')
            .replace(/^[0-9a-f-]{36}$/, 'ID'),
        ])
        .sort();
    const unknown = await proxy(new NextRequest('http://localhost/no-such-page'), ev);
    expect(unknown.headers.get('x-middleware-next')).toBe('1');
    for (const path of ['/admin', '/admin/login', '/admin/create-first-user', '/admin/x/y']) {
      const res = await proxy(new NextRequest(`http://localhost${path}`), ev);
      expect(res.status, path).toBe(unknown.status);
      expect(shape(res), path).toEqual(shape(unknown));
      expect(res.headers.get('x-middleware-request-x-pathname'), path).toBeNull();
    }
  });

  it('PX9 redirect rows from the proxy config answer before the canonical step', async () => {
    const { proxy } = await loadProxy({ SITE_URL: 'http://localhost' });
    const body = {
      v: 1,
      generatedAt: '2026-10-13T00:00:00.000Z',
      redirects: [
        ['/vip', '/خدمات', 301],
        ['/old-page', null, 410],
      ],
      ga4MeasurementId: null,
    };
    const fetchMock = vi.fn(async (input: string | URL | Request) =>
      String(input).endsWith('/proxy-config') ? Response.json(body) : new Response(null),
    );
    vi.stubGlobal('fetch', fetchMock);
    const hit = await proxy(new NextRequest('http://localhost/VIP/?utm_source=x&a=1'), ev);
    expect(hit.status).toBe(301);
    expect(decodeURIComponent(hit.headers.get('location') ?? '')).toBe(
      'http://localhost/خدمات?utm_source=x',
    );
    const gone = await proxy(new NextRequest('http://localhost/old-page'), ev);
    expect(gone.status).toBe(410);
  });
  it('PX14 Payload e-mail verification is a plain 404 for every method (SEC-S4)', async () => {
    const { proxy } = await loadProxy();
    for (const [method, path] of [
      ['POST', '/api/users/verify/abc'],
      ['GET', '/api/users/verify/x'],
      ['POST', '/API/users/verify/%61'],
    ] as const) {
      const res = await proxy(new NextRequest(`http://localhost${path}`, { method }), ev);
      expect(res.status, `${method} ${path}`).toBe(404);
    }
  });

  it('PX20 the demo portraits are a 404 unless DEMO_CONTENT is on; the clinic photos never are', async () => {
    const get = async (demo: string, path: string) =>
      (await loadProxy({ DEMO_CONTENT: demo })).proxy(
        new NextRequest(`http://localhost${path}`),
        ev,
      );
    for (const path of [
      '/demo-photos/dentist-1-p640.webp',
      '/Demo-Photos//dentist-1-p640.webp',
      '/demo%2Dphotos/dentist-1-p640.webp',
    ]) {
      expect((await get('', path)).status, path).toBe(404);
    }
    const open = await get('true', '/demo-photos/dentist-1-p640.webp');
    expect(open.headers.get('x-middleware-next')).toBe('1');
    expect((await get('', '/demo-photo')).status).toBe(200);
  });

  it('PX15 in maintenance a forged session cookie opens no site route (SF-2)', async () => {
    const { proxy } = await loadProxy({ MAINTENANCE_MODE: 'on' });
    const res = await proxy(
      new NextRequest('http://localhost/api/events', {
        method: 'POST',
        headers: { cookie: 'payload-token=x' },
      }),
      ev,
    );
    expect(res.status).toBe(503);
  });

  it('PX13 a canonical 301 is never stored by a shared cache (CSP-2)', async () => {
    const { proxy } = await loadProxy({
      NODE_ENV: 'production',
      NEXT_PHASE: 'phase-production-build',
      SITE_URL: 'https://sefiddental.ir',
      TRUST_PROXY_HEADERS: 'true',
    });
    const ask = (headers: Record<string, string>) =>
      proxy(new NextRequest('http://localhost:3000/x/', { headers }), ev);
    const hop = await ask({ host: 'sefiddental.ir', 'x-forwarded-proto': 'https' });
    expect(hop.status).toBe(301);
    expect(hop.headers.get('cache-control')).toBe('no-store');
    const own = await proxy(
      new NextRequest('http://localhost:3000/x', {
        headers: {
          host: 'sefiddental.ir',
          'x-forwarded-proto': 'https',
          'x-forwarded-host': 'www.sefiddental.ir',
        },
      }),
      ev,
    );
    expect(own.status).not.toBe(301);
  });

  it('PX10 booking and emergency pages set the form cookie on every view, and the sid header', async () => {
    const { proxy } = await loadProxy();
    const fresh = await proxy(
      new NextRequest(`http://localhost${encodeURI('/رزرو-نوبت')}`, {
        headers: { 'x-sefid-form-sid': 'forged' },
      }),
      ev,
    );
    const sid = fresh.headers.get('x-middleware-request-x-sefid-form-sid') ?? '';
    expect(sid).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const cookie = fresh.headers.get('set-cookie') ?? '';
    expect(cookie).toContain(`__Host-sefid-form=${sid}`);
    expect(cookie.toLowerCase()).toContain('httponly');
    expect(cookie.toLowerCase()).toContain('secure');

    const known = 'k'.repeat(43);
    const again = await proxy(
      new NextRequest(`http://localhost${encodeURI('/اورژانس')}`, {
        headers: { cookie: `__Host-sefid-form=${known}` },
      }),
      ev,
    );
    expect(again.headers.get('x-middleware-request-x-sefid-form-sid')).toBe(known);
    // The same sid with a new Max-Age: the cookie must outlive the token this view renders.
    const renewed = again.headers.get('set-cookie') ?? '';
    expect(renewed).toContain(`__Host-sefid-form=${known}`);
    expect(renewed).toContain('Max-Age=86400');

    const home = await proxy(
      new NextRequest('http://localhost/', { headers: { 'x-sefid-form-sid': 'forged' } }),
      ev,
    );
    expect(home.headers.get('x-middleware-request-x-sefid-form-sid')).toBeNull();
    expect(home.headers.get('set-cookie')).toBeNull();
  });

  it('PX11 Persian pages and dynamic routes render from ASCII folders, which are closed directly', async () => {
    const { proxy } = await loadProxy({ SITE_URL: 'http://localhost' });
    const service = await proxy(
      new NextRequest(`http://localhost${encodeURI('/خدمات/ترمیم-دندان')}?utm_source=x`),
      ev,
    );
    const target = new URL(service.headers.get('x-middleware-rewrite') ?? 'http://x/');
    expect(decodeURIComponent(target.pathname)).toBe('/r/services/ترمیم-دندان');
    expect(target.search).toBe('?utm_source=x');
    expect(service.headers.get('x-middleware-request-x-nonce')).toBeTruthy();
    expect(service.headers.get('content-security-policy')).toContain("'strict-dynamic'");

    const direct = await proxy(new NextRequest('http://localhost/r/services/x'), ev);
    expect(new URL(direct.headers.get('x-middleware-rewrite') ?? 'http://x/').pathname).toBe('/r');

    const rewrite = async (path: string) =>
      new URL(
        (await proxy(new NextRequest(`http://localhost${path}`), ev)).headers.get(
          'x-middleware-rewrite',
        ) ?? 'http://x/',
      ).pathname;
    expect(await rewrite(encodeURI('/خدمات'))).toBe('/r/services');
    expect(await rewrite(encodeURI('/درباره-ما') + '?a=1')).toBe('/r/about');
    expect(await rewrite('/r/services')).toBe('/r');
    const home = await proxy(new NextRequest('http://localhost/'), ev);
    expect(home.headers.get('x-middleware-rewrite')).toBeNull();
    expect(home.headers.get('x-middleware-next')).toBe('1');
  });

  it('PX16 an unpublished slug renders the 404 document; published slugs and other rows pass', async () => {
    const { proxy } = await loadProxy({ SITE_URL: 'http://localhost' });
    const body = {
      v: 1,
      generatedAt: '2026-10-15T00:00:00.000Z',
      redirects: [['/خدمات/نام-قدیمی', '/خدمات/ترمیم-دندان', 301]],
      ga4MeasurementId: null,
      slugs: { services: ['ترمیم-دندان'], doctors: [] },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(body)),
    );
    const rewrite = async (path: string, method = 'GET') => {
      const res = await proxy(
        new NextRequest(`http://localhost${encodeURI(path)}`, { method }),
        ev,
      );
      return decodeURIComponent(
        new URL(res.headers.get('x-middleware-rewrite') ?? 'http://x/').pathname,
      );
    };
    expect(await rewrite('/خدمات/no-such-service')).toBe('/r');
    expect(await rewrite('/خدمات/ترمیم-دندان')).toBe('/r/services/ترمیم-دندان');
    // A HEAD reaches the page (its own 404); a second miss inside the 2 s refresh floor gets the
    // 404 document from the latest fetch, never the page's error shell.
    expect(await rewrite('/خدمات/no-such-service', 'HEAD')).toBe('/r/services/no-such-service');
    expect(await rewrite('/خدمات/دیگری')).toBe('/r');
    // An empty set (no published dentist) refuses every slug: the page would 404 with the shell.
    expect(await rewrite('/پزشکان/دکتر-الف')).toBe('/r');
    // The redirects table answers first: a renamed slug still 301s to its new path.
    const moved = await proxy(
      new NextRequest(`http://localhost${encodeURI('/خدمات/نام-قدیمی')}`),
      ev,
    );
    expect(moved.status).toBe(301);
    expect(decodeURIComponent(moved.headers.get('location') ?? '')).toBe(
      'http://localhost/خدمات/ترمیم-دندان',
    );
  });

  it('PX12 QA routes answer the 404 document unless QA_ROUTES=1', async () => {
    const off = await (
      await loadProxy({ SITE_URL: 'http://localhost' })
    ).proxy(new NextRequest('http://localhost/qa/not-found'), ev);
    expect(new URL(off.headers.get('x-middleware-rewrite') ?? 'http://x/').pathname).toBe('/r');

    const on = await (
      await loadProxy({ SITE_URL: 'http://localhost', QA_ROUTES: '1' })
    ).proxy(new NextRequest('http://localhost/qa/not-found'), ev);
    expect(on.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('PX17 a POST of exactly the booking or emergency page reaches its API route; others pass', async () => {
    const { proxy } = await loadProxy({ SITE_URL: 'http://localhost' });
    const target = async (method: string, path: string) => {
      const res = await proxy(
        new NextRequest(`http://localhost${path}`, {
          method,
          body: method === 'POST' ? 'phone=1' : null,
        }),
        ev,
      );
      const rewrite = res.headers.get('x-middleware-rewrite');
      return rewrite === null
        ? null
        : decodeURIComponent(new URL(rewrite).pathname + new URL(rewrite).search);
    };
    expect(await target('POST', encodeURI('/رزرو-نوبت'))).toBe('/api/booking');
    expect(await target('POST', `${encodeURI('/رزرو-نوبت')}?service=implant`)).toBe(
      '/api/booking?service=implant',
    );
    expect(await target('POST', encodeURI('/اورژانس'))).toBe('/api/emergency');
    expect(await target('GET', encodeURI('/رزرو-نوبت'))).toBe('/r/booking');
    expect(await target('POST', encodeURI('/رزرو-نوبت/ثبت-شد'))).toBe('/r/booking/success');
    expect(await target('POST', '/')).toBeNull();

    // The answer of the API route keeps API headers: no page CSP nonce, no form cookie.
    const res = await proxy(
      new NextRequest(`http://localhost${encodeURI('/رزرو-نوبت')}`, {
        method: 'POST',
        body: 'a=1',
      }),
      ev,
    );
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(res.headers.get('x-middleware-request-x-nonce')).toBeNull();
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(res.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('PX18 maintenance keeps blocking both form posts and their API routes', async () => {
    const { proxy } = await loadProxy({ MAINTENANCE_MODE: 'on' });
    for (const path of [
      encodeURI('/رزرو-نوبت'),
      encodeURI('/اورژانس'),
      '/api/booking',
      '/api/emergency',
    ]) {
      const res = await proxy(
        new NextRequest(`http://localhost${path}`, {
          method: 'POST',
          body: 'phone=1',
          headers: { cookie: 'payload-token=forged' },
        }),
        ev,
      );
      expect(res.status, path).toBe(503);
      expect(res.headers.get('x-middleware-rewrite'), path).toBeNull();
    }
  });

  it('PX19 a flash is opened once on the GET of its page, handed over in a header, then deleted', async () => {
    const secret = 'f'.repeat(48);
    const { proxy } = await loadProxy({ SITE_URL: 'http://localhost', FORM_TOKEN_SECRET: secret });
    const { sealFlash, readFlash } = await import('@/lib/http/flash');
    const flash = {
      form: 'booking' as const,
      to: '/رزرو-نوبت/ثبت-شد',
      outcome: 'success' as const,
      at: Date.now(),
      callback: 'پذیرش امروز از ساعت ۱۰ با شما تماس می\u200Cگیرد.',
      masked: '۰۹۱۲ *** ۶۷۸۹',
    };
    const get = (path: string, cookie: string, headers: Record<string, string> = {}) =>
      proxy(
        new NextRequest(`http://localhost${encodeURI(path)}`, {
          headers: { cookie: `__Host-sefid-flash=${cookie}`, ...headers },
        }),
        ev,
      );

    const hit = await get('/رزرو-نوبت/ثبت-شد', sealFlash(secret, flash));
    const header = hit.headers.get('x-middleware-request-x-sefid-flash');
    expect(readFlash(new Headers({ 'x-sefid-flash': header ?? '' }))).toEqual(flash);
    expect(hit.headers.get('set-cookie')).toMatch(/^__Host-sefid-flash=; Path=\/; .*Max-Age=0/);
    expect(hit.headers.get('set-cookie')).toMatch(/Secure/);

    // Another page leaves it for its own page; a forged or foreign one is deleted unread.
    const other = await get('/درباره-ما', sealFlash(secret, flash));
    expect(other.headers.get('x-middleware-request-x-sefid-flash')).toBeNull();
    expect(other.headers.get('set-cookie')).toBeNull();
    const forged = await get('/رزرو-نوبت/ثبت-شد', sealFlash('x'.repeat(48), flash));
    expect(forged.headers.get('x-middleware-request-x-sefid-flash')).toBeNull();
    expect(forged.headers.get('set-cookie')).toMatch(/Max-Age=0/);
    // An old flash is gone; a client's own header never reaches the render.
    const old = await get(
      '/رزرو-نوبت/ثبت-شد',
      sealFlash(secret, { ...flash, at: Date.now() - 11 * 60_000 }),
    );
    expect(old.headers.get('x-middleware-request-x-sefid-flash')).toBeNull();
    const spoof = await proxy(
      new NextRequest(`http://localhost${encodeURI('/رزرو-نوبت/ثبت-شد')}`, {
        headers: { 'x-sefid-flash': header ?? 'x' },
      }),
      ev,
    );
    expect(spoof.headers.get('x-middleware-request-x-sefid-flash')).toBeNull();
  });
});
