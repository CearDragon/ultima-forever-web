import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import playersOnline from '../api/players-online/index.js';

test('player count API returns the count and reports upstream failures', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let errors = 0;
  const context = { log: { error: () => { errors++; } } };

  globalThis.fetch = async (url) => {
    assert.equal(url, 'http://134.33.230.12:8080/who');
    return { ok: true, json: async () => ({ online: 2, players: [{ name: 'one' }, { name: 'two' }] }) };
  };
  await playersOnline(context);
  assert.deepEqual(context.res, { status: 200, headers: { 'Cache-Control': 'no-store' }, body: { online: 2 } });

  globalThis.fetch = async () => ({ ok: true, json: async () => ({ online: 0 }) });
  await playersOnline(context);
  assert.equal(context.res.body.online, 0);

  for (const fetchResponse of [
    async () => ({ ok: false, status: 503 }),
    async () => ({ ok: true, json: async () => ({ online: -1 }) }),
    async () => ({ ok: true, json: async () => { throw new Error('Bad JSON'); } }),
    async () => { throw new Error('Network error'); },
  ]) {
    globalThis.fetch = fetchResponse;
    await playersOnline(context);
    assert.equal(context.res.status, 502);
    assert.deepEqual(context.res.body, { error: 'Player count unavailable' });
  }
  assert.equal(errors, 4);
});

test('indicator displays and refreshes the count, then shows failures', async () => {
  const source = await readFile(new URL('../time-of-legends/players-online.js', import.meta.url), 'utf8');
  const indicator = { textContent: 'Loading...' };
  let nextUpdate;
  let response = { ok: true, json: async () => ({ online: 42 }) };
  const sandbox = {
    document: { getElementById: () => indicator },
    fetch: async (url) => {
      assert.equal(url, '/api/players-online');
      return response;
    },
    AbortSignal,
    console: { error: () => {} },
    setTimeout: (callback, delay) => {
      assert.equal(delay, 60000);
      nextUpdate = callback;
    },
  };
  vm.runInNewContext(source, sandbox);
  await new Promise(setImmediate);
  assert.equal(indicator.textContent, '42');

  response = { ok: true, json: async () => ({ online: 0 }) };
  await nextUpdate();
  assert.equal(indicator.textContent, '0');

  response = { ok: false, status: 502 };
  await nextUpdate();
  assert.equal(indicator.textContent, 'Unavailable');

  response = { ok: true, json: async () => ({ online: '3' }) };
  await nextUpdate();
  assert.equal(indicator.textContent, 'Unavailable');
});
