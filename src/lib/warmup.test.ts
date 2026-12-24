import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';

import { warmUp } from './warmup';

let server: http.Server | undefined;
afterEach(() => server?.close());

const listen = (handler: http.RequestListener) =>
  new Promise<string>((resolve) => {
    server = http.createServer(handler).listen(0, '127.0.0.1', () => {
      resolve(`http://127.0.0.1:${(server!.address() as AddressInfo).port}`);
    });
  });

describe('warm-up after a start', () => {
  it('WU1 opens the first pages under the public host, one after the other', async () => {
    let open = 0;
    const seen: string[] = [];
    const origin = await listen((request, response) => {
      expect(++open).toBe(1);
      const { host, 'x-forwarded-proto': proto } = request.headers;
      seen.push(`${proto}://${host}${decodeURI(request.url!)}`);
      setTimeout(() => {
        open--;
        response.end('ok');
      }, 5);
    });
    expect(await warmUp(origin, 'https://clinic.example')).toEqual([
      ['/', 200],
      ['/خدمات', 200],
      ['/رزرو-نوبت', 200],
    ]);
    expect(seen[0]).toBe('https://clinic.example/');
    expect(seen).toHaveLength(3);
  });

  it('WU2 a dead server is reported as 0 and never thrown', async () => {
    const origin = await listen((request) => request.socket.destroy());
    expect((await warmUp(origin, 'https://clinic.example')).map(([, status]) => status)).toEqual([
      0, 0, 0,
    ]);
  });
});
