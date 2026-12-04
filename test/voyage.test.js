import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { loadConfig, theme } from '../src/host/config.js';
import { configPath } from '../src/host/paths.js';
import { InvalidJournalRequest } from '../src/host/validation.js';
import { advanceVoyage, applyRest, createEncounter, newVoyage, resolveEncounter, setChapterPeriod } from '../src/host/voyage.js';

const date = day => `2026-12-${String(day).padStart(2, '0')}`;
const minimum = first => first;

test('config identifies invalid JSON and invalid encounter effects', () => {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-diet-config-'));
  try {
    cpSync(configPath(), directory, { recursive: true });
    const broken = structuredClone(theme);
    broken.encounters[0].choices[0].effect = 'unknown';
    writeFileSync(join(directory, 'themes', 'naval.json'), JSON.stringify(broken));
    assert.throws(() => loadConfig(directory), /themes\/naval\.json.*choice effects/);
    writeFileSync(join(directory, 'settings.json'), '{');
    assert.throws(() => loadConfig(directory), /settings\.json/);
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

test('exercise modes roll in range, while meal cannot roll', () => {
  const voyage = newVoyage(date(1));
  for (const [mode, low, high, coins] of [['training_light', 1, 3, 12], ['training_normal', 2, 5, 20], ['training_full', 4, 6, 30]]) {
    const result = advanceVoyage(voyage, mode, date(1), (min, max) => {
      assert.deepEqual([min, max], [low, high + 1]);
      return max - 1;
    });
    assert.equal(result.roll, high);
    assert.equal(result.coinsEarned, coins);
    assert.ok(result.encounter);
  }
  assert.throws(() => advanceVoyage(voyage, 'meal', date(1), minimum), InvalidJournalRequest);
});

test('rest leaves progress and streak intact and charges the next roll at most once a day to +3', () => {
  let { voyage } = advanceVoyage(newVoyage(date(1)), 'training_light', date(1), minimum);
  for (const day of [2, 2, 3, 4, 5]) {
    voyage = applyRest(voyage, date(day));
    assert.equal(voyage.nextRollBonus, Math.min(3, day - 1));
    assert.equal(voyage.position, 1);
    assert.equal(voyage.streak, 1);
    assert.equal(voyage.coins, 12);
  }
  const next = advanceVoyage(voyage, 'training_light', date(6), minimum);
  assert.equal(next.voyage.streak, 2);
  assert.equal(next.voyage.nextRollBonus, 0);
  assert.equal(next.moved, 4);
});

test('exercise and encounter boosts both clear chapters and carry over progress', () => {
  for (const periodDays of [14, 30]) {
    const origin = setChapterPeriod(newVoyage(date(1)), periodDays, date(1));
    const result = advanceVoyage({ ...origin, position: periodDays - 1 }, 'training_normal', date(2), minimum);
    assert.equal(result.voyage.position, periodDays + 1);
    assert.equal(result.chapterClears[0].targetPosition, periodDays);
    assert.equal(result.voyage.coins, 20 + result.chapterClears[0].rewardCoins);
    assert.deepEqual(result.voyage.chapterGoal.completedChapters, [0]);
    assert.equal(result.voyage.chapterGoal.targetPosition, periodDays * 2);
    const { encounter } = createEncounter(periodDays - 1, 'current');
    const index = encounter.choices.findIndex(choice => choice.effect.startsWith('boost_'));
    const resolved = resolveEncounter({ ...origin, position: periodDays - 1, pendingEncounter: encounter }, index, date(2));
    assert.equal(resolved.chapterClears[0].targetPosition, periodDays);
    assert.equal(resolved.voyage.pendingEncounter, null);
  }
});

test('encounters exhaust each tile pool before repeating', () => {
  let seen = [];
  let previous;
  for (let index = 0; index < 30; index++) {
    const pool = theme.encounters.filter(encounter => encounter.tileType === 'bottle');
    const { encounter, seenEncounterIds } = createEncounter(index, 'bottle', seen);
    assert.notEqual(encounter.id, previous);
    assert.equal(seen.includes(encounter.id), seen.length === pool.length);
    previous = encounter.id;
    seen = seenEncounterIds;
  }
});

test('a 30-day voyage with mixed workouts and consecutive rest days clears two chapters', () => {
  let voyage = newVoyage(date(1));
  let previous;
  for (let day = 1; day <= 30; day++) {
    if ([2, 3].includes(day % 5)) {
      const rest = applyRest(voyage, date(day));
      assert.equal(rest.position, voyage.position);
      assert.equal(rest.streak, voyage.streak);
      voyage = rest;
      continue;
    }
    const result = advanceVoyage(voyage, 'training_normal', date(day), minimum);
    assert.equal(result.voyage.streak, voyage.streak + 1);
    assert.equal(result.voyage.position - voyage.position, 2 + result.buffUsed);
    voyage = result.voyage;
    if (result.encounter) {
      assert.notEqual(result.encounter.id, previous);
      previous = result.encounter.id;
      voyage = resolveEncounter(voyage, 0, date(day)).voyage;
    }
  }
  assert.deepEqual(voyage.chapterGoal.completedChapters.slice(0, 2), [0, 1]);
});
