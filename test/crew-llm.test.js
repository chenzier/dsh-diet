import assert from 'node:assert/strict';
import test from 'node:test';
import { attachCrewLlm } from '../src/host/crew-llm.js';
import { crew } from '../src/host/config.js';
import { newVoyage } from '../src/host/voyage.js';

const snapshot = {
  voyage: newVoyage('2026-12-03'), recentEntries: [{ kind: 'training', description: '慢跑' }],
  recentMessages: [{ sender: 'coach', payload: { text: '下午好。' } }],
};

function setup(stream, timeoutMs) {
  let mount, cleanup;
  const service = attachCrewLlm({ inject: (names, attach) => {
    assert.deepEqual(names, ['llm', 'agentDefaultModel']);
    mount = selection => attach({
      llm: { stream }, agentDefaultModel: { currentSelection: () => selection }, effect: register => { cleanup = register(); },
    });
  } }, { timeoutMs });
  return { ...service, mount, detach: () => cleanup() };
}

test('collects stream deltas and complete blocks once and includes selected crew and voyage context', async () => {
  const service = setup(async function *(request) {
    assert.equal(request.provider, 'p');
    assert.equal(request.model, 'm');
    assert.ok(request.messages[0].content[0].text.includes(crew.coach.systemPrompt));
    assert.ok(request.messages[0].content[0].text.includes(crew.coach.personality.subtitle.zh));
    assert.match(request.messages[0].content[0].text, /Chapter goal: 14 days/);
    assert.ok(request.messages.every(item => item.id && item.source?.kind));
    const [instructions, latest] = request.messages;
    assert.equal(request.messages.length, 2);
    assert.equal(instructions.role, 'system');
    assert.equal(latest.role, 'user');
    assert.deepEqual(latest.content.map(block => block.text), [
      'Recent log entries: [{"kind":"training","description":"慢跑"}]',
      'Recent chat transcript: [{"speaker":"coach","text":"下午好。"}]',
      'Current request:\n跑步',
    ]);
    yield { type: 'text-delta', text: '慢' };
    yield { type: 'text-delta', text: '一点。' };
    yield { type: 'block-end', block: { type: 'text', text: '慢一点。' } };
    yield { type: 'block-end', block: { type: 'text', text: '今天刚好。' } };
    yield { type: 'finish', reason: { kind: 'stop' } };
  });
  assert.equal(await service.replyWithCrewLlm('deck', '跑步', snapshot), null);
  service.mount({ provider: 'p', model: 'm' });
  assert.equal(await service.replyWithCrewLlm('deck', '跑步', snapshot), '慢一点。今天刚好。');
  service.detach();
  assert.equal(service.getLlmStatus().available, false);
});

test('errors, timeout, and a detached service fall back offline', async () => {
  const error = setup(async function *() {
    yield { type: 'text-delta', text: 'partial' };
    yield { type: 'finish', reason: { kind: 'error' } };
  });
  error.mount({ provider: 'p', model: 'm' });
  assert.equal(await error.replyWithCrewLlm('captain', 'hello', snapshot), null);
  const hung = setup(() => new Promise(() => {}), 5);
  hung.mount({ provider: 'p', model: 'm' });
  assert.equal(await hung.replyWithCrewLlm('captain', 'hello', snapshot), null);
  const turn = hung.replyWithCrewLlm('captain', 'hello', snapshot);
  hung.detach();
  assert.equal(await turn, null);
});
