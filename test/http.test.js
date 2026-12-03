import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { apply } from '../index.js';

function setup(context) {
  const home = mkdtempSync(join(tmpdir(), 'dsh-diet-http-'));
  const cleanups = [];
  context.after(async () => {
    try {
      for (const cleanup of cleanups.reverse()) await cleanup();
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });

  return async (connection = {}) => {
    const effects = [];
    let route;
    apply({
      dshHomePath: (...parts) => join(home, ...parts),
      connection,
      effect: register => effects.push(register()),
      webServer: { register: registered => { route = registered; } },
    });
    assert.equal(route.kind, 'exact');
    assert.equal(route.path, '/api/dsh-diet');
    assert.equal(route.auth, 'required');

    const server = createServer((request, response) => {
      const role = request.headers['x-test-principal'] ?? 'owner';
      const peer = role === 'absent' ? undefined : { principal: { kind: role } };
      route.handler(request, response, peer).catch(error => response.destroy(error));
    });
    server.listen(0, '127.0.0.1');
    const listening = once(server, 'listening');
    let stopped;
    const stop = () => stopped ??= (async () => {
      try {
        await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      } finally {
        for (const dispose of effects.reverse()) dispose?.();
      }
    })();
    cleanups.push(stop);
    await listening;
    const base = `http://127.0.0.1:${server.address().port}${route.path}`;
    const request = ({ query, gate = '1', headers, ...options } = {}) => {
      const url = new URL(base);
      for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, value);
      return fetch(url, {
        ...options, headers: { ...(gate === null ? {} : { 'x-dsh-diet': gate }), ...headers },
      });
    };
    const post = input => request({
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input),
    });
    return { request, post, stop };
  };
}

async function expectJson(response, status, body) {
  assert.equal(response.status, status);
  assert.match(response.headers.get('content-type'), /^application\/json\b/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  const actual = await response.json();
  if (body !== undefined) assert.deepEqual(actual, body);
  return actual;
}

test('fallback authorization requires an owner and the diet header for journal and assets', async context => {
  const { request } = await setup(context)();
  for (const options of [
    { headers: { 'x-test-principal': 'absent' } },
    { headers: { 'x-test-principal': 'guest' } },
    { gate: null },
    { gate: '0' },
    { gate: null, query: { asset: 'catalog.json' } },
  ]) {
    await expectJson(await request(options), 403, { error: 'forbidden' });
  }
  await expectJson(await request(), 200);
});

test('index authorization honors trust, the authorizer response, and the diet header', async context => {
  let authorizerCalls = 0;
  const { request } = await setup(context)({
    isTrusted: request => request.headers['x-test-trusted'] === 'yes',
    authorizeIndex(request, response) {
      authorizerCalls++;
      if (request.headers['x-test-authorized'] === 'yes') return true;
      response.writeHead(401);
      response.end('Index authorization required');
      return false;
    },
  });
  await expectJson(await request({ headers: { 'x-test-authorized': 'yes' } }), 403, { error: 'forbidden' });
  assert.equal(authorizerCalls, 0);
  const denied = await request({ headers: { 'x-test-trusted': 'yes' } });
  assert.equal(denied.status, 401);
  assert.equal(await denied.text(), 'Index authorization required');
  const headers = { 'x-test-trusted': 'yes', 'x-test-authorized': 'yes', 'x-test-principal': 'absent' };
  await expectJson(await request({ headers, gate: null }), 403, { error: 'forbidden' });
  await expectJson(await request({ headers }), 200);
});

test('the asset whitelist serves the catalog, vessel metadata, and PNG with their media types', async context => {
  const { request } = await setup(context)();
  async function asset(name, mediaType) {
    const response = await request({ query: { asset: name } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), mediaType);
    assert.equal(response.headers.get('cache-control'), 'private, max-age=3600');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    return response;
  }

  const catalog = await (await asset('catalog.json', 'application/json')).json();
  assert.ok(catalog.items.some(item => item.id === 'starter_sloop' && item.price === 0));
  const vessel = await (await asset('starter_sloop/vessel.json', 'application/json')).json();
  assert.equal(vessel.id, 'starter_sloop');
  const sprite = await asset('starter_sloop/spritesheet.png', 'image/png');
  assert.equal(Buffer.from(await sprite.arrayBuffer()).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');

  for (const name of ['', 'CATALOG.json', 'vessels/starter_sloop/vessel.json', 'unknown/vessel.json', 'starter_sloop/other.png']) {
    await expectJson(await request({ query: { asset: name } }), 404, { error: 'asset_not_found' });
  }
});

test('HTTP rejects unsupported methods, content types, oversized bodies, and invalid requests', async context => {
  const { request, post } = await setup(context)();
  const method = await request({ method: 'PUT' });
  assert.equal(method.headers.get('allow'), 'GET, POST');
  await expectJson(method, 405, { error: 'method_not_allowed' });
  await expectJson(await request({ method: 'POST', body: '{}' }), 415, { error: 'invalid_content_type' });

  const headers = { 'content-type': 'application/json' };
  const payload = JSON.stringify({ action: 'crew_mark_read', threadId: 'deck' });
  await expectJson(await request({ method: 'POST', headers, body: payload.padEnd(16_384) }), 200, { ok: true });
  await expectJson(await request({ method: 'POST', headers, body: payload.padEnd(16_385) }), 413, { error: 'body_too_large' });
  await expectJson(await request({ method: 'POST', headers, body: '{' }), 422, { error: 'invalid_request' });
  await expectJson(await post({ action: 'checkin', mode: 'unknown', text: 'Soup' }), 422, { error: 'invalid_request' });
  await expectJson(await request({ query: { from: '2026-02-30' } }), 422, { error: 'invalid_request' });
});

test('HTTP check-in returns voyage progress and a fresh plugin instance reads the saved timeline', async context => {
  const start = setup(context);
  const first = await start();
  const initial = await expectJson(await first.request(), 200);
  assert.match(initial.today, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(initial.to, initial.today);
  assert.deepEqual(initial.entries, []);
  assert.equal(initial.voyage.position, 0);
  assert.deepEqual(initial.unread, { deck: 0, captain: 0, coach: 0, chef: 0 });
  assert.deepEqual(initial.modes.meal, { kind: 'meal', range: [1, 2], coins: 8 });
  assert.deepEqual(initial.milestones.at(-1), { day: 120, id: 'newLand' });

  const date = initial.today;
  const checkin = await expectJson(await first.post({ action: 'checkin', mode: 'meal', date, text: 'Soup' }), 200);
  assert.ok([1, 2].includes(checkin.roll));
  assert.deepEqual(checkin, {
    ok: true, roll: checkin.roll, moved: checkin.roll, coinsEarned: 8, milestones: [],
    voyage: { ...initial.voyage, position: checkin.roll, coins: 8, streak: 1, lastCheckinDate: date, animation: 'sailing' },
  });
  await expectJson(await first.post({ action: 'crew_mark_read', threadId: 'deck' }), 200, { ok: true });

  const query = { from: date, to: date };
  const saved = await expectJson(await first.request({ query }), 200);
  assert.equal(saved.entries.length, 1);
  const { id, ...entry } = saved.entries[0];
  assert.ok(id);
  assert.deepEqual(entry, { date, kind: 'meal', description: 'Soup', mode: 'meal', dice: checkin.roll, coins: 8 });
  assert.deepEqual(saved.voyage, checkin.voyage);
  assert.deepEqual(saved.unread, { deck: 0, captain: 1, coach: 1, chef: 1 });
  assert.equal(saved.threads.deck.length, 4);
  assert.ok(saved.threads.deck.every(message => message.isRead));
  await first.stop();

  const restarted = await start();
  const persisted = await expectJson(await restarted.request({ query }), 200);
  assert.deepEqual(persisted, { ...saved, today: persisted.today });
});
