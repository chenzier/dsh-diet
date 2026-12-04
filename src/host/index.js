import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { crew, settings, theme } from './config.js';
import { attachCrewLlm } from './crew-llm.js';
import { dietDomainSpec } from './domain-schema.js';
import { migrateLegacySqlite } from './migrate-legacy-sqlite.js';
import { assetsPath } from './paths.js';
import { createStore, crewInput } from './store.js';
import { InvalidJournalRequest, localToday } from './validation.js';
import { boardTiles, catalog, milestones, modes, relics } from './voyage.js';

export const inject = ['webServer', 'connection', 'dshHomePath', 'storageDomain'];

const maxBody = 16_384;
const assetTypes = new Map([['catalog.json', 'application/json'], ...catalog.flatMap(({ id }) => [
  [`${id}/vessel.json`, 'application/json'], [`${id}/spritesheet.png`, 'image/png'],
])]);
const crewMetadata = Object.fromEntries(Object.entries(crew).map(([role, { systemPrompt, offlineReplies, ...metadata }]) => [role, metadata]));
const { encounters, ...themeMetadata } = theme;


export function apply(ctx) {
  const legacyFile = join(ctx.dshHomePath('storages', 'dsh-diet'), 'journal.sqlite');
  const crewLlm = attachCrewLlm(ctx);
  const threadTurns = new Map();
  let opening;
  let closed = false;
  ctx.effect(() => async () => {
    closed = true;
    const opened = await opening?.catch(() => null);
    if (opened) {
      try { await opened.store.drain(); }
      finally { await opened.domain.close(); }
    }
  });

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/api/dsh-diet',
    auth: 'required',
    async handler(request, response, peer) {
      if (typeof ctx.connection.authorizeIndex === 'function') {
        if (!ctx.connection.isTrusted(request)) return respond(response, 403, { error: 'forbidden' });
        if (!ctx.connection.authorizeIndex(request, response)) return;
      } else if (peer?.principal?.kind !== 'owner') {
        return respond(response, 403, { error: 'forbidden' });
      }
      if (request.headers['x-dsh-diet'] !== '1') {
        return respond(response, 403, { error: 'forbidden' });
      }
      try {
        if (request.method === 'GET') {
          const params = new URL(request.url, 'http://local').searchParams;
          if (params.has('asset')) return serveAsset(response, params.get('asset'));
          const { store } = await openStore();
          await store.drain();
          const timeline = store.timeline({
            today: localToday(), from: params.get('from') ?? undefined, to: params.get('to') ?? undefined,
          });
          const llmStatus = crewLlm.getLlmStatus();
          return respond(response, 200, {
            ...timeline,
            modes,
            milestones,
            boardTiles,
            relics,
            theme: themeMetadata,
            crew: crewMetadata,
            allowedChapterPeriods: settings.allowedChapterPeriods,
            llmStatus,
            llmEnabled: llmStatus.available,
          });
        }
        if (request.method === 'POST') {
          if (request.headers['content-type'] !== 'application/json') {
            return respond(response, 415, { error: 'invalid_content_type' });
          }
          const data = await readBody(request);
          if (data === undefined) return respond(response, 413, { error: 'body_too_large' });
          const body = parseJson(data);
          const { store } = await openStore();
          const result = body?.action === 'crew_send' ? await sendCrew(store, body) : await store.change(body, localToday());
          return respond(response, 200, { ok: true, ...result });
        }
        response.setHeader('allow', 'GET, POST');
        return respond(response, 405, { error: 'method_not_allowed' });
      } catch (error) {
        if (error instanceof InvalidJournalRequest) {
          return respond(response, 422, { error: 'invalid_request' });
        }
        return respond(response, 503, { error: 'journal_unavailable' });
      }
    },
  }));

  function openStore() {
    if (closed) throw new Error('dsh-diet is closed');
    opening ??= (async () => {
      const domain = await ctx.storageDomain.open(dietDomainSpec);
      try {
        await migrateLegacySqlite(domain, legacyFile);
        const store = createStore(domain);
        await store.drain();
        return { domain, store };
      } catch (error) {
        await domain.close();
        throw error;
      }
    })().catch(error => {
      opening = undefined;
      throw error;
    });
    return opening;
  }

  async function sendCrew(store, body) {
    const text = crewInput(body);
    const { threadId } = body;
    const previous = threadTurns.get(threadId) ?? Promise.resolve();
    const turn = previous.catch(() => {}).then(async () => {
      await store.drain();
      const snapshot = store.snapshotForLlm(threadId);
      const replyOverride = await crewLlm.replyWithCrewLlm(threadId, text, snapshot);
      return store.change(body, localToday(), { replyOverride });
    });
    threadTurns.set(threadId, turn);
    try { return await turn; }
    finally { if (threadTurns.get(threadId) === turn) threadTurns.delete(threadId); }
  }
}

function serveAsset(response, name) {
  const type = assetTypes.get(name);
  if (!type) return respond(response, 404, { error: 'asset_not_found' });
  const file = name === 'catalog.json' ? assetsPath(name) : assetsPath('vessels', name);
  const data = readFileSync(file);
  response.writeHead(200, {
    'content-type': type,
    'cache-control': 'private, max-age=3600',
    'x-content-type-options': 'nosniff',
  });
  response.end(data);
}

function parseJson(data) {
  try {
    return JSON.parse(data);
  } catch {
    throw new InvalidJournalRequest();
  }
}

async function readBody(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBody) {
      request.resume();
      return undefined;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function respond(response, status, data) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  response.end(JSON.stringify(data));
}
