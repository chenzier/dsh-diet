import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { InvalidJournalRequest, openJournal } from '../journal.js';

const today = '2026-12-03';
const starter = 'starter_sloop';
const initialVoyage = {
  totalDays: 120, position: 0, coins: 0, streak: 0, lastCheckinDate: null,
  currentVessel: starter, ownedVessels: [starter], animation: 'waiting',
  nextRollBonus: 0, collectedRelics: [], pendingEncounter: null,
};

function novemberDay(day) {
  return `2026-11-${String(day).padStart(2, '0')}`;
}

function setup(context, rollInt) {
  const journal = openJournal(':memory:', { rollInt });
  context.after(() => journal.close());
  return {
    change: (input, options) => journal.change(input, today, options),
    timeline: options => journal.timeline({ today, ...options }),
  };
}

test('opens an existing entries-only database and preserves its records across reopen', context => {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-diet-migration-'));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  const filename = join(directory, 'journal.sqlite');
  const id = 'b03e7e00-38fd-4551-9b4d-4deafaaf3570';
  const legacy = { date: today, kind: 'weight', weight_kg: 72.5, note: 'Morning' };
  const database = new DatabaseSync(filename);
  try {
    database.exec(`CREATE TABLE entries (
      id TEXT PRIMARY KEY, date TEXT NOT NULL, created_at INTEGER NOT NULL, detail TEXT NOT NULL
    )`);
    database.prepare('INSERT INTO entries VALUES (?, ?, ?, ?)').run(id, today, 1, JSON.stringify(legacy));
  } finally {
    database.close();
  }

  const journal = openJournal(filename, { rollInt: minimum => minimum });
  try {
    const timeline = journal.timeline({ today });
    assert.deepEqual(timeline.entries, [{ id, ...legacy }]);
    assert.deepEqual(timeline.voyage, initialVoyage);
    assert.deepEqual(timeline.threads, { deck: [], captain: [], coach: [], chef: [] });
    journal.change({ action: 'checkin', mode: 'meal', text: 'Soup' }, today);
  } finally {
    journal.close();
  }

  const reopened = openJournal(filename);
  try {
    const timeline = reopened.timeline({ today });
    assert.equal(timeline.entries.length, 2);
    assert.deepEqual(timeline.entries.find(entry => entry.id === id), { id, ...legacy });
    assert.equal(timeline.voyage.position, 1);
    assert.equal(timeline.voyage.coins, 10);
    assert.equal(timeline.unread.chef, 1);
    assert.ok(timeline.voyage.pendingEncounter);
  } finally {
    reopened.close();
  }
});

test('timeline and entry validation enforce date and text boundaries', context => {
  const { change, timeline } = setup(context);
  for (const [date, description] of [['2026-09-04', 'Window start'], ['2026-11-27', 'Week start'], [today, 'x'.repeat(2000)]]) {
    change({ action: 'add', kind: 'meal', date, description: ` ${description} ` });
  }
  assert.equal(timeline().from, '2026-11-27');
  assert.deepEqual(timeline().entries.map(entry => entry.date), [today, '2026-11-27']);
  assert.equal(timeline().entries[0].description.length, 2000);
  assert.equal(timeline({ from: '2026-09-04' }).entries.at(-1).description, 'Window start');
  assert.deepEqual(timeline({ to: '2026-11-27' }).entries.map(entry => entry.date), ['2026-11-27']);

  for (const options of [
    { from: '2026-09-03' }, { to: '2026-12-04' },
    { from: today, to: '2026-11-27' }, { to: '2026-02-30' },
  ]) {
    assert.throws(() => timeline(options), InvalidJournalRequest, JSON.stringify(options));
  }
  const before = timeline();
  for (const input of [
    { date: '2026-02-30' }, { date: '2026-12-04' }, { description: '  ' },
    { description: 'x'.repeat(2001) }, { kind: 'weight', weight_kg: 0 },
    { kind: 'weight', weight_kg: '72' }, { kind: 'training', level: 'extreme' },
  ]) {
    assert.throws(() => change({ action: 'add', kind: 'meal', date: today, description: 'Soup', ...input }),
      InvalidJournalRequest, JSON.stringify(input).slice(0, 100));
  }
  assert.deepEqual(timeline(), before);
});

test('each check-in mode uses its inclusive dice range, supports optional text, and awards its stated coins', context => {
  let chooseUpperBound = false;
  const { change, timeline } = setup(context, (minimum, maximum) => chooseUpperBound ? maximum - 1 : minimum);
  const rules = [
    ['meal', 'meal', undefined, 1, 2, 10],
    ['training_light', 'training', 'light', 1, 3, 12],
    ['training_normal', 'training', 'normal', 2, 5, 20],
    ['training_full', 'training', 'full', 4, 6, 30],
  ];
  let day = 1;
  for (const [mode, kind, level, minimum, maximum, coins] of rules) {
    for (const pickUpper of [false, true]) {
      chooseUpperBound = pickUpper;
      const text = `${mode} ${pickUpper ? 'maximum' : 'minimum'}`;
      const date = novemberDay(day++);
      const result = change({ action: 'checkin', mode, date, text });
      const roll = pickUpper ? maximum : minimum;
      assert.equal(result.roll, roll);
      assert.equal(result.moved, roll);
      assert.equal(result.coinsEarned, coins);
      const { id, ...entry } = timeline({ from: date, to: date }).entries[0];
      assert.ok(id);
      assert.deepEqual(entry, { date, kind, description: text, ...(level && { level }), mode, dice: roll, coins });
    }
  }
  // Zero-typing check-in uses mode default text cleanly
  const quick = change({ action: 'checkin', mode: 'training_light', date: today, text: '' });
  assert.ok(quick.roll >= 1 && quick.roll <= 3);
  assert.equal(timeline().entries[0].description, '轻度活动了一下');
});

test('landing on an encounter tile allows 2-choice resolution, relic collection, and lucky roll buff', context => {
  const { change, timeline } = setup(context, minimum => minimum);
  // Position 0 -> roll 1 -> tile 1 (bottle)
  const first = change({ action: 'checkin', mode: 'meal', text: 'Eggs' });
  assert.equal(first.voyage.position, 1);
  assert.equal(first.encounter.tileType, 'bottle');

  // Choice 0: fish it out -> grants first relic
  const resolved = change({ action: 'resolve_encounter', choiceIndex: 0 });
  assert.ok(resolved.outcome.newRelic);
  assert.equal(resolved.voyage.collectedRelics.length, 1);
  assert.equal(resolved.voyage.pendingEncounter, null);

  // Position 1 -> roll 1 -> tile 2 (island), Choice 1 grants nextRollBonus +1
  const second = change({ action: 'checkin', mode: 'meal', text: 'Rice' });
  assert.equal(second.voyage.position, 2);
  assert.equal(second.encounter.tileType, 'island');
  const buffed = change({ action: 'resolve_encounter', choiceIndex: 1 });
  assert.equal(buffed.voyage.nextRollBonus, 1);

  // Next roll consumes buff (+1) and moves 2 spaces instead of 1
  const third = change({ action: 'checkin', mode: 'meal', text: 'Soup' });
  assert.equal(third.buffUsed, 1);
  assert.equal(third.moved, 2);
  assert.equal(timeline().voyage.nextRollBonus, 0);
});

test('crossing a waypoint announces it once and movement caps at New Land', context => {
  let roll = 6;
  let day = 1;
  const { change, timeline } = setup(context, () => roll);
  const checkin = () => change({ action: 'checkin', mode: 'training_full', date: novemberDay(day++), text: 'Workout' });
  for (let count = 0; count < 4; count++) assert.deepEqual(checkin().milestones, []);
  roll = 4;
  assert.equal(checkin().voyage.position, 28);
  roll = 6;
  const crossing = checkin();
  assert.equal(crossing.voyage.position, 34);
  assert.deepEqual(crossing.milestones, [{ day: 30, id: 'openSea' }]);
  const reached = [];
  for (let count = 0; count < 14; count++) reached.push(...checkin().milestones);
  assert.deepEqual(reached, [{ day: 60, id: 'midHarbor' }, { day: 90, id: 'tradeWinds' }]);
  assert.equal(timeline().voyage.position, 118);
  const arrival = checkin();
  assert.equal(arrival.roll, 6);
  assert.equal(arrival.moved, 2);
  assert.deepEqual(arrival.milestones, [{ day: 120, id: 'newLand' }]);
  const afterArrival = checkin();
  assert.equal(afterArrival.moved, 0);
  assert.deepEqual(afterArrival.milestones, []);
  assert.equal(timeline().voyage.position, 120);
});

test('buys and equips a vessel once, with failed actions leaving the journal unchanged', context => {
  const { change, timeline } = setup(context, minimum => minimum);
  const vesselId = 'dragon_prow';
  const buy = { action: 'vessel_buy', vesselId };
  const equip = { action: 'vessel_equip', vesselId };
  let day = 1;
  const checkin = text => change({ action: 'checkin', mode: 'meal', date: novemberDay(day++), text });
  const readJournal = () => timeline({ from: '2026-11-01' });
  for (let count = 0; count < 7; count++) checkin('Soup');
  const before = readJournal();
  assert.equal(before.voyage.coins, 70);
  assert.throws(() => change(buy), InvalidJournalRequest);
  assert.throws(() => change(equip), InvalidJournalRequest);
  assert.deepEqual(readJournal(), before);

  checkin('Salad');
  const purchased = change(buy).voyage;
  assert.equal(purchased.coins, 0);
  assert.deepEqual(purchased.ownedVessels, [starter, vesselId]);
  assert.equal(purchased.currentVessel, starter);
  const equipped = change(equip).voyage;
  assert.deepEqual(equipped, { ...purchased, currentVessel: vesselId });

  for (let count = 0; count < 8; count++) checkin('Rice');
  const after = readJournal();
  assert.equal(after.voyage.coins, 80);
  assert.throws(() => change(buy), InvalidJournalRequest);
  assert.deepEqual(readJournal(), after);
});

test('check-in cards ping only relevant threads and crew_send supports LLM replyOverride', context => {
  const { change, timeline } = setup(context, minimum => minimum);
  change({ action: 'checkin', mode: 'meal', text: 'Noodles' });
  const checkedIn = timeline();
  // No 4-thread spam: meal pings deck (captain) and chef only
  assert.deepEqual(checkedIn.unread, { deck: 1, captain: 0, coach: 0, chef: 1 });
  const [card] = checkedIn.threads.deck;
  assert.equal(card.sender, 'user');
  assert.equal(card.type, 'card');
  assert.equal(card.isRead, true);

  change({ action: 'crew_mark_read', threadId: 'deck' });
  assert.equal(timeline().unread.deck, 0);

  change({ action: 'crew_send', threadId: 'chef', text: '晚上吃点啥？' }, { replyOverride: '一碗热番茄鸡蛋面就很舒服！' });
  const last = timeline().threads.chef.at(-1);
  assert.equal(last.sender, 'chef');
  assert.equal(last.payload.source, 'llm');
  assert.equal(last.payload.text, '一碗热番茄鸡蛋面就很舒服！');
});
