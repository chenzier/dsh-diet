import { existsSync } from 'node:fs';
import { settings, theme } from './config.js';
import { dietDomainSpec } from './domain-schema.js';
import { localToday } from './validation.js';
import { newVoyage } from './voyage.js';

export async function migrateLegacySqlite(domain, filename) {
  const entries = domain.table('entries');
  const messages = domain.table('messages');
  const current = domain.global.get();
  if (current.migratedFromSqliteAt !== null || (!current.migrationInProgress && (entries.size || messages.size))) return false;
  if (!existsSync(filename)) {
    if (current.migrationInProgress) throw new Error('Legacy journal is missing during dsh-diet migration');
    return false;
  }

  const { DatabaseSync } = await import('node:sqlite');
  const legacy = new DatabaseSync(filename, { readOnly: true });
  try {
    const tables = new Set(legacy.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(row => row.name));
    const entryRows = tables.has('entries') ? legacy.prepare('SELECT * FROM entries ORDER BY rowid').all() : [];
    const messageRows = tables.has('crew_messages') ? legacy.prepare('SELECT * FROM crew_messages ORDER BY rowid').all() : [];
    const state = tables.has('voyage_state') ? legacy.prepare('SELECT * FROM voyage_state WHERE id = 1').get() : undefined;
    const migratedEntries = entryRows.map(row => dietDomainSpec.tables.entries.valueSchema.parse({
      ...JSON.parse(row.detail), id: row.id, date: row.date, createdAt: row.created_at,
    }));
    const migratedMessages = messageRows.map(row => dietDomainSpec.tables.messages.valueSchema.parse({
      id: row.id, threadId: row.thread_id, sender: row.sender, type: row.msg_type,
      payload: JSON.parse(row.payload_json), createdAt: row.created_at, isRead: Boolean(row.is_read),
    }));
    const voyage = newVoyage(localToday(), state?.position ?? 0);
    if (state) {
      const legacyRestDates = migratedEntries.filter(entry => entry.kind === 'rest').map(entry => entry.date);
      const activityDates = [...legacyRestDates, ...migratedEntries.filter(entry => entry.mode).map(entry => entry.date)];
      const pending = JSON.parse(state.pending_encounter_json ?? 'null');
      const match = pending && theme.encounters.find(encounter => encounter.tileType === pending.tileType && encounter.title === pending.title);
      const fallback = pending && theme.encounters.find(encounter => encounter.tileType === pending.tileType);
      Object.assign(voyage, {
        coins: state.coins, streak: state.streak, lastCheckinDate: state.last_checkin_date,
        lastActiveDate: [...activityDates, state.last_checkin_date].filter(Boolean).sort().at(-1) ?? null,
        lastRestDate: legacyRestDates.sort().at(-1) ?? null,
        currentVessel: state.current_vessel, ownedVessels: JSON.parse(state.owned_vessels_json), animation: state.animation,
        nextRollBonus: Math.min(settings.restRule.maxRollBonus, state.next_roll_bonus ?? 0),
        collectedRelics: JSON.parse(state.collected_relics_json ?? '[]'),
        pendingEncounter: pending && { ...pending, id: match?.id ?? `legacy_${pending.tileType}`, cameoRole: match?.cameoRole ?? fallback?.cameoRole },
        seenEncounterIds: match ? [match.id] : [],
      });
    }
    voyage.migratedFromSqliteAt = Date.now();
    dietDomainSpec.global.schema.parse(voyage);

    if (!current.migrationInProgress) await domain.global.set({ ...current, migrationInProgress: true });
    for (const entry of migratedEntries) if (!entries.get(entry.id)) await entries.put(entry.id, entry);
    for (const message of migratedMessages) if (!messages.get(message.id)) await messages.put(message.id, message);
    await domain.global.set(voyage);
    return true;
  } finally {
    legacy.close();
  }
}
