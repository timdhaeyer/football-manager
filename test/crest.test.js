import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ensureSourceCrest, storeOpponentCrest, storeSourceCrest } from '../js/platform/crest.js';

test('rejects untrusted persisted crest URLs before cache or network access', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('Untrusted crest URLs must not be fetched');
  });
  const url = 'https://attacker.example/crest.jpg';

  assert.equal(await storeSourceCrest(url), false);
  assert.equal(await ensureSourceCrest(url), false);
  assert.equal(await storeOpponentCrest(url), false);
  assert.equal(fetch.mock.callCount(), 0);
});

test('does not follow redirects when downloading allowed crest URLs', async (t) => {
  const descriptors = new Map(
    ['self', 'caches'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  const cache = { match: async () => null, put: async () => {} };
  const cacheApi = {
    delete: async () => true,
    open: async () => cache,
    match: async () => null,
  };
  Object.defineProperty(globalThis, 'self', { value: globalThis, configurable: true });
  Object.defineProperty(globalThis, 'caches', { value: cacheApi, configurable: true });
  t.after(() => {
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 200 }));
  const url = 'https://belgianfootball.s3.eu-central-1.amazonaws.com/s3fs-public/rbfa/img/logos/clubs/example.jpg';

  assert.equal(await storeSourceCrest(url), true);
  assert.equal(await storeOpponentCrest(url), true);
  assert.deepEqual(fetch.mock.calls.map(({ arguments: [, options] }) => options.redirect), ['error', 'error']);
});
