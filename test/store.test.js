import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { dietDomainSpec } from '../src/host/domain-schema.js';
import { migrateLegacySqlite } from '../src/host/migrate-legacy-sqlite.js';
import { createStore } from '../src/host/store.js';
import { InvalidJournalRequest } from '../src/host/validation.js';
import { mockStorageDomain } from './helpers/mock-storage-domain.js';

const today = '2026-12-03';
const rollInt = minimum => minimum;

test('manual entry CRUD validates input and leaves the voyage untouched', async () => {
  const domain = await mockStorageDomain().open(dietDomainSpec);
  const store = createStore(domain);
  const initial = store.getVoyage();
  await assert.rejects(store.change({ action: 'add', kind: 'meal', date: '2026-02-30', description: 'Soup' }, today), InvalidJournalRequest);
  await assert.rejects(store.change({ action: 'add', kind: 'weight', date: today, weight_kg: 0 }, today), InvalidJournalRequest);
  await assert.rejects(store.change({ action: 'add', kind: 'meal', date: today, description: 'x'.repeat(2001) }, today), InvalidJournalRequest);
  assert.throws(() => store.timeline({ today, from: '2026-01-01' }), InvalidJournalRequest);
  await store.change({ action: 'add', kind: 'meal', date: today, description: ' Soup ' }, today);
  const entry = store.timeline({ today }).entries[0];
  assert.equal(entry.description, 'Soup');
  await store.change({ action: 'edit', id: entry.id, date: today, kind: 'weight', weight_kg: 70.5, note: ' Morning ' }, today);
  const updated = store.timeline({ today }).entries[0];
  assert.deepEqual(updated, { id: entry.id, createdAt: entry.createdAt, date: today, kind: 'weight', weight_kg: 70.5, note: 'Morning' });
  await store.change({ action: 'delete', id: entry.id }, today);
  assert.deepEqual(store.timeline({ today }).entries, []);
  assert.deepEqual(store.getVoyage(), initial);
  await domain.close();
});

test('concurrent rest and an interrupted check-in recover without doubling rewards or journal records', async () => {
  const storage = mockStorageDomain();
  let domain = await storage.open(dietDomainSpec);
  let store = createStore(domain, { rollInt });
  await Promise.all(Array.from({ length: 5 }, () => store.change({ action: 'rest' }, today)));
  assert.equal(store.getVoyage().nextRollBonus, 1);
  assert.equal(store.timeline({ today }).entries.length, 1);
  storage.failTableWrite();
  await assert.rejects(store.change({ action: 'checkin', mode: 'training_normal' }, today), /simulated storage failure/);
  await domain.close();

  domain = await storage.open(dietDomainSpec);
  store = createStore(domain, { rollInt });
  await store.drain();
  await store.drain();
  const recovered = store.timeline({ today });
  assert.equal(recovered.voyage.position, 3);
  assert.equal(recovered.voyage.coins, 20);
  assert.equal(recovered.voyage.nextRollBonus, 0);
  assert.equal(recovered.threads.coach.length, 2);
  assert.equal(recovered.entries.length, 2);
  await assert.rejects(store.change({ action: 'checkin', mode: 'training_normal' }, today), InvalidJournalRequest);
  await domain.close();
});

test('persisted field validation rejects malformed voyages, diary entries, and messages', () => {
  const { global, tables } = dietDomainSpec;
  assert.equal(global.schema.safeParse(null).success, false);
  assert.equal(global.schema.safeParse({ ...global.initial, nextRollBonus: 4 }).success, false);
  assert.equal(global.schema.safeParse({ ...global.initial, chapterGoal: { ...global.initial.chapterGoal, targetPosition: 15 } }).success, false);
  assert.equal(tables.entries.valueSchema.safeParse({ id: randomUUID(), date: today, kind: 'training', createdAt: 0, level: 'other' }).success, false);
  assert.equal(tables.messages.valueSchema.safeParse({ id: randomUUID(), threadId: 'deck', sender: 'user', type: 'text', payload: {}, createdAt: 0, isRead: true }).success, false);
});

test('legacy migration resumes after an interrupted import and leaves the SQLite bytes intact', async context => {
  const folder = mkdtempSync(join(tmpdir(), 'dsh-diet-migration-'));
  context.after(() => rmSync(folder, { recursive: true, force: true }));
  const filename = join(folder, 'journal.sqlite');
  const legacy = new DatabaseSync(filename);
  const entryId = randomUUID();
  const messageId = randomUUID();
  legacy.exec(`
    CREATE TABLE voyage_state (id INTEGER PRIMARY KEY, total_days INTEGER, position INTEGER, coins INTEGER, streak INTEGER,
      last_checkin_date TEXT, current_vessel TEXT, owned_vessels_json TEXT, animation TEXT);
    INSERT INTO voyage_state VALUES (1, 120, 19, 24, 2, '2026-12-03', 'starter_sloop', '["starter_sloop"]', 'sailing');
    CREATE TABLE entries (id TEXT PRIMARY KEY, date TEXT, created_at INTEGER, detail TEXT);
    CREATE TABLE crew_messages (id TEXT PRIMARY KEY, thread_id TEXT, sender TEXT, msg_type TEXT, payload_json TEXT,
      created_at INTEGER, is_read INTEGER);
  `);
  legacy.prepare('INSERT INTO entries VALUES (?, ?, ?, ?)').run(entryId, today, 100, JSON.stringify({
    date: today, kind: 'meal', description: 'Noodles', mode: 'meal', dice: 2, coins: 10,
  }));
  legacy.prepare('INSERT INTO crew_messages VALUES (?, ?, ?, ?, ?, ?, ?)').run(messageId, 'deck', 'captain', 'text', '{"text":"Ahoy"}', 110, 0);
  legacy.close();
  const checksum = () => createHash('sha256').update(readFileSync(filename)).digest('hex');
  const original = checksum();

  const storage = mockStorageDomain();
  let domain = await storage.open(dietDomainSpec);
  storage.failTableWrite();
  await assert.rejects(migrateLegacySqlite(domain, filename), /simulated storage failure/);
  await domain.close();
  domain = await storage.open(dietDomainSpec);
  assert.equal(await migrateLegacySqlite(domain, filename), true);
  assert.equal(await migrateLegacySqlite(domain, filename), false);
  await domain.close();

  domain = await storage.open(dietDomainSpec);
  const { entries, threads, voyage } = createStore(domain).timeline({ today });
  assert.deepEqual(entries.map(entry => [entry.id, entry.description, entry.mode]), [[entryId, 'Noodles', 'meal']]);
  assert.deepEqual(threads.deck.map(message => [message.id, message.payload.text]), [[messageId, 'Ahoy']]);
  assert.equal(voyage.position, 19);
  assert.equal(voyage.coins, 24);
  assert.equal(voyage.chapterGoal.targetPosition, 33);
  assert.ok(voyage.migratedFromSqliteAt > 0);
  assert.equal(checksum(), original);
  await domain.close();
});

test('timeline median stays below the 5 ms budget with 300 entries and 200 messages', async context => {
  const domain = await mockStorageDomain().open(dietDomainSpec);
  const entries = domain.table('entries');
  const messages = domain.table('messages');
  for (let index = 0; index < 300; index++) {
    const id = randomUUID();
    await entries.put(id, { id, date: today, kind: 'meal', description: 'Noodles', createdAt: index });
  }
  for (let index = 0; index < 200; index++) {
    const id = randomUUID();
    await messages.put(id, { id, threadId: 'deck', sender: 'captain', type: 'text', payload: { text: 'Ahoy' }, createdAt: index, isRead: false });
  }
  const store = createStore(domain);
  const timings = [];
  for (let index = 0; index < 100; index++) {
    const start = performance.now();
    const result = store.timeline({ today });
    timings.push(performance.now() - start);
    assert.equal(result.entries.length, 300);
    assert.equal(result.unread.deck, 200);
  }
  timings.sort((left, right) => left - right);
  const median = (timings[49] + timings[50]) / 2;
  context.diagnostic(`in-memory timeline median ${median.toFixed(3)} ms over 100 reads`);
  assert.ok(median < 5, 'timeline exceeded 5 ms median');
  await domain.close();
});
