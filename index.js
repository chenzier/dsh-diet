import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { InvalidJournalRequest, localToday, openJournal } from './journal.js';
import { boardTiles, catalog, milestones, modes, relics, threadIds } from './voyage.js';

export const inject = ['webServer', 'connection', 'dshHomePath'];

const maxBody = 16_384;
const assetTypes = new Map([['catalog.json', 'application/json'], ...catalog.flatMap(({ id }) => [
  [`${id}/vessel.json`, 'application/json'], [`${id}/spritesheet.png`, 'image/png'],
])]);

function llmConfig() {
  const apiKey = process.env.DSH_DIET_LLM_API_KEY || process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const isDeepSeek = Boolean(!process.env.DSH_DIET_LLM_BASE_URL && process.env.DEEPSEEK_API_KEY && !process.env.OPENAI_API_KEY);
  const baseUrl = (process.env.DSH_DIET_LLM_BASE_URL || process.env.OPENAI_BASE_URL || (isDeepSeek ? 'https://api.deepseek.com/v1' : 'https://api.openai.com/v1')).replace(/\/$/, '');
  const model = process.env.DSH_DIET_LLM_MODEL || (isDeepSeek ? 'deepseek-chat' : 'gpt-4o-mini');
  return { apiKey, baseUrl, model };
}

const rolePrompts = {
  captain: '你是健怡的「船长」，温和、幽默、看重长期航行节奏，从不羞辱或催促。回复控制在 2-3 句以内，像微信老友。',
  coach: '你是健怡的「健身教练」，务实、懂恢复、鼓励小步行动，绝不给极端训练要求。回复控制在 2-3 句以内，像微信私教搭子。',
  chef: '你是健怡的「营养厨子」，接地气、懂家常菜和外卖搭配，绝不算苛刻卡路里或制造进食愧疚。回复控制在 2-3 句以内。',
  deck: '你是健怡甲板上的「船长」，正在搭子群里回应用户的日常动态，语气轻松有画面感。回复控制在 2-3 句以内。',
};

async function tryLlmReply(threadId, userText, snapshot) {
  const cfg = llmConfig();
  if (!cfg) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const { voyage, recentEntries, recentMessages } = snapshot;
    const contextLines = [
      `当前航程：第 ${voyage.position}/${voyage.totalDays} 格，金币 ${voyage.coins}，连续 ${voyage.streak} 天，已收集图鉴 ${voyage.collectedRelics.length} 件。`,
      recentEntries.length ? `最近记录：${recentEntries.map(e => `${e.date} ${e.kind} ${e.description || e.weight_kg || ''}`).join('；')}` : '',
    ].filter(Boolean).join('\n');

    const messages = [
      { role: 'system', content: `${rolePrompts[threadId] || rolePrompts.captain}\n${contextLines}` },
      ...recentMessages.map(m => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.payload.text || '',
      })).filter(m => m.content),
      { role: 'user', content: userText },
    ];

    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({ model: cfg.model, messages, max_tokens: 180, temperature: 0.7 }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const reply = json?.choices?.[0]?.message?.content?.trim();
    return reply || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function apply(ctx) {
  const directory = ctx.dshHomePath('storages', 'dsh-diet');
  let journal;
  ctx.effect(() => () => journal?.close());

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/api/dsh-diet',
    auth: 'required',
    async handler(request, response, peer) {
      if (typeof ctx.connection.authorizeIndex === 'function') {
        if (!ctx.connection.isTrusted(request)) return respond(response, 403, { error: 'forbidden' });
        if (!ctx.connection.authorizeIndex(request, response)) return;
      } else if (peer?.principal.kind !== 'owner') {
        return respond(response, 403, { error: 'forbidden' });
      }
      if (request.headers['x-dsh-diet'] !== '1') {
        return respond(response, 403, { error: 'forbidden' });
      }
      try {
        if (request.method === 'GET') {
          const params = new URL(request.url, 'http://local').searchParams;
          if (params.has('asset')) return serveAsset(response, params.get('asset'));
          const timeline = getJournal().timeline({
            today: localToday(), from: params.get('from') ?? undefined, to: params.get('to') ?? undefined,
          });
          return respond(response, 200, {
            ...timeline,
            modes,
            milestones,
            boardTiles,
            relics,
            llmEnabled: Boolean(llmConfig()),
          });
        }
        if (request.method === 'POST') {
          if (request.headers['content-type'] !== 'application/json') {
            return respond(response, 415, { error: 'invalid_content_type' });
          }
          const data = await readBody(request);
          if (data === undefined) return respond(response, 413, { error: 'body_too_large' });
          const body = parseJson(data);
          let replyOverride = null;
          if (body?.action === 'crew_send' && threadIds.includes(body.threadId) && typeof body.text === 'string' && body.text.trim()) {
            const snapshot = getJournal().snapshotForLlm(body.threadId);
            replyOverride = await tryLlmReply(body.threadId, body.text.trim(), snapshot);
          }
          const result = getJournal().change(body, localToday(), { replyOverride });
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

  function getJournal() {
    if (!journal) {
      mkdirSync(directory, { recursive: true, mode: 0o700 });
      journal = openJournal(join(directory, 'journal.sqlite'));
    }
    return journal;
  }
}

function serveAsset(response, name) {
  const type = assetTypes.get(name);
  if (!type) return respond(response, 404, { error: 'asset_not_found' });
  const file = new URL(`./assets/${name === 'catalog.json' ? name : `vessels/${name}`}`, import.meta.url);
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
