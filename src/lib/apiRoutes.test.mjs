import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server.js';
import './testRouteHooks.mjs';

// Bez vlastní adresy by supabase.ts použil produkční projekt.
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.invalid';
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'test-key';

const keepalive = await import('../app/api/keepalive/route.ts');
const admin = await import('../app/api/admin/route.ts');

const realFetch = globalThis.fetch;
const realError = console.error;
afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
  delete process.env.CRON_SECRET;
});

/** Nahradí síť; vrací seznam volaných adres. */
function mockFetch(respond) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push(String(url));
    return respond(String(url), init);
  };
  return calls;
}

const cron = (headers = {}) =>
  keepalive.GET(new NextRequest('http://localhost/api/keepalive', { headers }));

test('keepalive: bez nastaveného CRON_SECRET cron funguje dál a volá health()', async () => {
  const calls = mockFetch(() => Response.json(true));
  const res = await cron();
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
  assert.deepEqual(calls, ['https://test.invalid/rest/v1/rpc/health']);
});

test('keepalive: nastavený CRON_SECRET se vyžaduje', async () => {
  process.env.CRON_SECRET = 'cron-test';
  const calls = mockFetch(() => Response.json(true));
  assert.equal((await cron()).status, 401);
  assert.equal((await cron({ authorization: 'Bearer jiny' })).status, 401);
  assert.equal(calls.length, 0);
  assert.equal((await cron({ authorization: 'Bearer cron-test' })).status, 200);
});

test('keepalive: selhání databáze je 502 bez textu chyby', async () => {
  console.error = () => {};
  for (const respond of [
    () => Response.json({ message: 'permission denied for table profiles' }, { status: 401 }),
    () => Response.json({ message: 'Could not find the function public.health' }, { status: 404 }),
    () => new Response('<html>Project paused</html>'),
    () => {
      throw new Error('getaddrinfo ENOTFOUND tajny-host');
    },
  ]) {
    mockFetch(respond);
    const res = await cron();
    assert.equal(res.status, 502);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.doesNotMatch(JSON.stringify(body), /permission|health|tajny-host|paused/);
  }
});

const postAdmin = (body, extra = {}) =>
  admin.POST(
    new NextRequest('http://localhost/api/admin', {
      method: 'POST',
      headers: { authorization: 'Bearer token' },
      body,
      ...extra,
    })
  );

test('admin: tělo do 4 kB projde beze změny, větší skončí 413 a nikam se nepošle', async () => {
  let sent;
  const calls = mockFetch((_url, init) => {
    sent = init.body;
    return Response.json({ users: [] });
  });
  const small = JSON.stringify({ action: 'create', username: 'řehoř' });
  assert.equal((await postAdmin(small)).status, 200);
  assert.equal(sent, small);
  assert.equal((await postAdmin('x'.repeat(4096))).status, 200);
  assert.equal(calls.length, 2);

  // 'ž' má 2 bajty: rozhoduje velikost v bajtech, ne počet znaků
  const res = await postAdmin('ž'.repeat(2049));
  assert.equal(res.status, 413);
  assert.match((await res.json()).error, /velký/);
  assert.equal(calls.length, 2);
});

test('admin: nekonečné tělo bez Content-Length se přestane číst', async () => {
  mockFetch(() => Response.json({}));
  let chunks = 0;
  const body = new ReadableStream({
    pull(controller) {
      if (++chunks > 1000) controller.close();
      else controller.enqueue(new Uint8Array(1024));
    },
  });
  assert.equal((await postAdmin(body, { duplex: 'half' })).status, 413);
  assert.ok(chunks < 20, `přečteno ${chunks} kB`);
});
