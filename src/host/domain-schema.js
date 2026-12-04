import { hasText, isObject, settings, theme, validEncounter } from './config.js';
import { idPattern, localToday, parseDay, validateEntry } from './validation.js';
import { catalog, newVoyage, threadIds, totalDays } from './voyage.js';

const integer = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 && value <= max;
const listOf = (value, predicate) => Array.isArray(value) && value.every(predicate);
const vesselIds = catalog.map(vessel => vessel.id);
const relicIds = theme.relics.map(relic => relic.id);
const encounterIds = theme.encounters.map(encounter => encounter.id);

function schema(label, validate) {
  const parse = value => {
    try {
      if (isObject(value) && validate(value)) return value;
    } catch (cause) {
      throw new Error(`Invalid dsh-diet ${label}`, { cause });
    }
    throw new Error(`Invalid dsh-diet ${label}`);
  };
  return {
    parse,
    safeParse(value) {
      try { return { success: true, data: parse(value) }; }
      catch (error) { return { success: false, error }; }
    },
  };
}

function validVoyage(voyage) {
  const { chapterGoal: goal, pendingEncounter: encounter } = voyage;
  if (!isObject(goal) || !settings.allowedChapterPeriods.includes(goal.periodDays) || !integer(goal.chapterIndex)
    || !integer(goal.startPosition, voyage.position) || !integer(goal.targetPosition, totalDays)
    || goal.targetPosition !== Math.min(totalDays, goal.startPosition + goal.periodDays)
    || !listOf(goal.completedChapters, index => integer(index) && index < goal.chapterIndex)) return false;
  parseDay(goal.startDate);
  for (const date of [voyage.lastCheckinDate, voyage.lastActiveDate]) if (date !== null) parseDay(date);
  if (voyage.lastRestDate != null) parseDay(voyage.lastRestDate);
  return voyage.themeId === theme.id && voyage.totalDays === totalDays && integer(voyage.position, totalDays)
    && integer(voyage.coins) && integer(voyage.streak) && vesselIds.includes(voyage.currentVessel)
    && listOf(voyage.ownedVessels, id => vesselIds.includes(id)) && voyage.ownedVessels.includes(voyage.currentVessel)
    && ['waiting', 'sailing', 'resting', 'celebrating'].includes(voyage.animation)
    && integer(voyage.nextRollBonus, settings.restRule.maxRollBonus)
    && listOf(voyage.collectedRelics, id => relicIds.includes(id))
    && listOf(voyage.seenEncounterIds, id => encounterIds.includes(id))
    && (encounter === null || (validEncounter(encounter) && integer(encounter.position, totalDays)
      && encounter.choices.every((choice, index) => choice.index === index)))
    && (voyage.migratedFromSqliteAt === null || integer(voyage.migratedFromSqliteAt))
    && (voyage.migrationInProgress === undefined || voyage.migrationInProgress === true)
    && (voyage.pendingWrites === undefined || listOf(voyage.pendingWrites, write => isObject(write) && isObject(write.record)
      && ((write.table === 'entries' && validEntry(write.record)) || (write.table === 'messages' && validMessage(write.record)))));
}

function validEntry(entry) {
  validateEntry(entry, '9999-12-31');
  return typeof entry.id === 'string' && idPattern.test(entry.id) && integer(entry.createdAt)
    && (entry.mode === undefined || entry.mode === 'meal' || Object.hasOwn(settings.modes, entry.mode))
    && (entry.dice === undefined || integer(entry.dice, 6))
    && (entry.coins === undefined || integer(entry.coins))
    && (entry.chapterIndex === undefined || integer(entry.chapterIndex));
}

function validMessage(message) {
  const { id, threadId, sender, type, payload, createdAt, isRead } = message;
  if (typeof id !== 'string' || !idPattern.test(id) || !threadIds.includes(threadId)
    || !['user', 'captain', 'coach', 'chef'].includes(sender) || !integer(createdAt)
    || typeof isRead !== 'boolean' || !hasText(payload, ['text'])
    || (payload.en !== undefined && typeof payload.en !== 'string')
    || (payload.source !== undefined && !['llm', 'offline'].includes(payload.source))) return false;
  if (type === 'text') return true;
  return type === 'card' && sender === 'user' && (payload.mode === 'meal' || Object.hasOwn(settings.modes, payload.mode))
    && integer(payload.roll, 6) && integer(payload.moved, totalDays) && integer(payload.coins)
    && (payload.buffUsed === undefined || integer(payload.buffUsed))
    && integer(payload.position, totalDays) && payload.totalDays === totalDays
    && listOf(payload.milestones, port => isObject(port) && integer(port.day, totalDays) && typeof port.id === 'string');
}

export const dietDomainSpec = {
  name: 'dsh_diet', version: 1,
  global: { initial: newVoyage(localToday()), schema: schema('voyage', validVoyage) },
  tables: {
    entries: { valueSchema: schema('entry', validEntry) },
    messages: { valueSchema: schema('message', validMessage) },
  },
};
