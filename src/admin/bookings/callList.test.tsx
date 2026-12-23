import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Payload } from 'payload';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CallList, CallListBody } from './CallList';
import { CALL_LIST_ROWS, callAbout, type CallRow, deadline, loadCallList } from './callList';
import { CalledButton } from './CalledButton';

const h = vi.hoisted(() => ({
  refresh: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));
vi.mock('@payloadcms/ui', () => ({ toast: h.toast }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: h.refresh }) }));

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.unstubAllGlobals());

const NOW = new Date('2026-10-15T08:00:00.000Z');
const inMinutes = (n: number) => new Date(NOW.getTime() + n * 60_000).toISOString();
const row = (id: number, over: Partial<CallRow> = {}): CallRow =>
  ({
    id,
    name: `بیمار ${id}`,
    phone: '+989123456789',
    kind: 'regular',
    triage: null,
    bookingGroup: 'implant',
    preferredTime: null,
    callbackDueAt: inMinutes(id),
    ...over,
  }) as CallRow;
const text = (html: string) => html.replace(/<[^>]+>/g, ' ');

type Find = { where: { and: Array<Record<string, { equals?: string; exists?: boolean }>> } };

describe('dashboard call list', () => {
  it('CA1 by deadline, the ones without a deadline last; only new requests, only the needed fields', async () => {
    const find = vi.fn(async ({ where }: Find) => ({
      docs: where.and[1]!.callbackDueAt!.exists
        ? [row(1), row(2)]
        : [row(9, { callbackDueAt: null })],
    }));
    const rows = await loadCallList({ find } as unknown as Payload);
    expect(rows.map((r) => r.id)).toEqual([1, 2, 9]);
    for (const [args] of find.mock.calls) {
      expect(args.where.and[0]).toEqual({ status: { equals: 'new' } });
      expect(args).toMatchObject({ limit: CALL_LIST_ROWS, select: { phone: true } });
    }
    const [dated, undated] = find.mock.calls.map(
      ([args]) => (args as unknown as { sort: string }).sort,
    );
    expect([dated, undated]).toEqual(['callbackDueAt', 'createdAt']);
    // A full list of deadlines leaves no room for the rest.
    const many = Array.from({ length: CALL_LIST_ROWS }, (_, i) => row(i + 1));
    const full = vi.fn(async ({ where }: Find) => ({
      docs: where.and[1]!.callbackDueAt!.exists ? many : [row(99)],
    }));
    expect((await loadCallList({ find: full } as unknown as Payload)).map((r) => r.id)).toEqual(
      many.map((r) => r.id),
    );
  });

  it('CA2 the time left or past, in its largest unit; late from the deadline itself on', () => {
    const at = (n: number) => deadline(inMinutes(n), NOW);
    expect(at(-14)).toEqual({ text: '۱۴ دقیقه گذشته', late: true });
    expect(at(4)).toEqual({ text: '۴ دقیقه مانده', late: false });
    expect(at(0)).toEqual({ text: 'همین حالا', late: true });
    expect(at(-60).text).toBe('۱ ساعت گذشته');
    expect(at(59).text).toBe('۵۹ دقیقه مانده');
    expect(at(-3 * 1440).text).toBe('۳ روز گذشته');
    expect(deadline(null, NOW)).toEqual({ text: 'بدون مهلت', late: false });
    expect(deadline('broken', NOW).text).toBe('بدون مهلت');
  });

  it('CA3 a row: name, reason, masked number, call link, «تماس گرفته شد»; urgent ones say so', () => {
    const urgent = row(1, {
      kind: 'emergency',
      triage: ['swelling'],
      callbackDueAt: inMinutes(-14),
    });
    const html = renderToStaticMarkup(
      <CallListBody rows={[urgent, row(2, { name: ' ', phone: 'broken' })]} now={NOW} />,
    );
    expect(text(html)).toContain('فوری، ۱۴ دقیقه گذشته');
    expect(text(html)).toContain('ورم لثه یا صورت');
    expect(html).toContain('href="tel:+989123456789"');
    expect(html).toContain('<bdi dir="ltr">۰۹۱۲ *** ۶۷۸۹</bdi>');
    expect(html).toContain('aria-label="تماس با بیمار 1"');
    // No name, and a number that cannot be called: no call link, no empty link text.
    expect(text(html)).toContain('بدون نام');
    expect(html.match(/href="tel:/g)).toHaveLength(1);
    expect(html).toContain('href="/giris/collections/bookings/2"');
    expect(callAbout(row(3, { bookingGroup: null }))).toBe('');
  });

  it('CA4 a failed read is «نامشخص», never «nobody waits»; nothing before the TOTP code', async () => {
    expect(text(renderToStaticMarkup(<CallListBody rows={null} now={NOW} />))).toContain('نامشخص');
    const quiet = text(renderToStaticMarkup(<CallListBody rows={[]} now={NOW} />));
    expect(quiet).toContain('کسی منتظر تماس نیست.');
    const find = vi.fn(async () => {
      throw new Error('database down');
    });
    const payload = {
      config: { custom: { totp: { pluginOptions: { forceSetup: true, collection: 'users' } } } },
      find,
    };
    const list = (user: object | null) =>
      CallList({ payload, user } as unknown as Parameters<typeof CallList>[0]);
    const editor = { id: 2, role: 'editor', collection: 'users' };
    expect(await list({ ...editor, _strategy: 'local-jwt', hasTotp: true })).toBeNull();
    expect(await list(null)).toBeNull();
    expect(find).not.toHaveBeenCalled();
    const broken = renderToStaticMarkup((await list({ ...editor, _strategy: 'totp' }))!);
    expect(text(broken)).toContain('نامشخص');
    expect(text(broken)).not.toContain('کسی منتظر تماس نیست');
  });
});

describe('«تماس گرفته شد»', () => {
  /** Answers the status read, then the save. */
  const server = (status: string, save = () => Response.json({ doc: {} })) => {
    const fetch = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'PATCH' ? save() : Response.json({ id: 5, status }),
    );
    vi.stubGlobal('fetch', fetch);
    return {
      fetch,
      saves: () => fetch.mock.calls.filter(([, init]) => init?.method === 'PATCH'),
    };
  };
  const button = () => screen.getByRole<HTMLButtonElement>('button');
  const show = () =>
    render(
      <>
        <h2 id="call-list" tabIndex={-1}>
          فهرست
        </h2>
        <CalledButton id={5} name="مریم" icon={null} />
      </>,
    );

  it('CB1 one save as the signed-in user, even on a double click; then the list refreshes', async () => {
    const api = server('new');
    show();
    // Both clicks in one batch: React has not rendered the disabled button between them.
    act(() => {
      button().click();
      button().click();
    });
    await waitFor(() => expect(h.toast.success).toHaveBeenCalledOnce());
    expect(api.saves()).toHaveLength(1);
    const [url, init] = api.saves()[0]!;
    expect(url).toBe('/api/bookings/5?depth=0');
    expect(init).toMatchObject({ credentials: 'same-origin', body: '{"status":"contacted"}' });
    expect(h.refresh).toHaveBeenCalledOnce();
    expect(document.activeElement?.id).toBe('call-list');
    // Busy until the refreshed list drops the row.
    expect(button().disabled).toBe(true);
  });

  it('CB2 a request someone already moved on is not saved over; the list refreshes', async () => {
    const api = server('scheduled');
    show();
    fireEvent.click(button());
    await waitFor(() => expect(h.toast.info).toHaveBeenCalledOnce());
    expect(api.saves()).toHaveLength(0);
    expect(h.toast.success).not.toHaveBeenCalled();
    expect(h.refresh).toHaveBeenCalledOnce();
  });

  it('CB3 a failed save says what happened and what to do, and can be tried again', async () => {
    const refusal = { errors: [{ message: 'ذخیره نشد.' }] };
    const cases: Array<[() => Response, RegExp]> = [
      [() => Response.json(refusal, { status: 400 }), /ذخیره نشد/],
      [() => Response.json({}, { status: 403 }), /وارد شوید/],
      [() => new Response('<html>', { status: 502 }), /دوباره بزنید/],
      [
        () => {
          throw new TypeError('network');
        },
        /اتصال را بررسی کنید/,
      ],
    ];
    show();
    for (const [save, message] of cases) {
      const api = server('new', save);
      h.toast.error.mockClear();
      fireEvent.click(button());
      await waitFor(() =>
        expect(h.toast.error).toHaveBeenCalledWith(expect.stringMatching(message)),
      );
      expect(api.saves()).toHaveLength(1);
      await waitFor(() => expect(button().disabled).toBe(false));
    }
    expect(h.refresh).not.toHaveBeenCalled();
    expect(h.toast.success).not.toHaveBeenCalled();
  });
});
