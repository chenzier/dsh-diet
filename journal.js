import { randomInt, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { advanceVoyage, changeVessel, crewReply, modes, resolveEncounter, threadIds } from './voyage.js';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const idPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const dayMs = 86_400_000;
const kinds = new Set(['meal', 'activity', 'training', 'rest', 'weight']);
const levels = new Set(['light', 'normal', 'full']);

export class InvalidJournalRequest extends Error {}

export function localToday(now = new Date()) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('-');
}

function parseDay(value) {
  if (typeof value !== 'string' || !datePattern.test(value)) throw new InvalidJournalRequest();
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new InvalidJournalRequest();
  return date.getTime();
}

function text(raw, required) {
  if (typeof raw !== 'string') throw new InvalidJournalRequest();
  const value = raw.trim();
  if (value.length > 2000 || (required && !value)) throw new InvalidJournalRequest();
  return value;
}

function validateEntry(input, today) {
  const { date, kind } = input;
  parseDay(date);
  if (date > today || !kinds.has(kind)) throw new InvalidJournalRequest();
  if (kind === 'weight') {
    const { weight_kg } = input;
    if (!Number.isFinite(weight_kg) || weight_kg <= 0) throw new InvalidJournalRequest();
    return { date, kind, weight_kg, note: text(input.note ?? '', false) };
  }
  const description = text(input.description ?? '', kind === 'meal' || kind === 'activity');
  if (kind === 'training') {
    if (!levels.has(input.level)) throw new InvalidJournalRequest();
    return { date, kind, description, level: input.level };
  }
  return { date, kind, description };
}

function ensureColumn(db, table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some(item => item.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function openJournal(filename, { rollInt = randomInt } = {}) {
  const db = new DatabaseSync(filename);
  try {
    db.exec(`
      PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS entries (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        detail TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS entries_date ON entries (date, created_at, id);
      CREATE TABLE IF NOT EXISTS voyage_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        total_days INTEGER NOT NULL DEFAULT 120,
        position INTEGER NOT NULL DEFAULT 0,
        coins INTEGER NOT NULL DEFAULT 0,
        streak INTEGER NOT NULL DEFAULT 0,
        last_checkin_date TEXT,
        current_vessel TEXT NOT NULL DEFAULT 'starter_sloop',
        owned_vessels_json TEXT NOT NULL DEFAULT '["starter_sloop"]',
        animation TEXT NOT NULL DEFAULT 'waiting',
        next_roll_bonus INTEGER NOT NULL DEFAULT 0,
        collected_relics_json TEXT NOT NULL DEFAULT '[]',
        pending_encounter_json TEXT
      );
      INSERT OR IGNORE INTO voyage_state (id) VALUES (1);
      CREATE TABLE IF NOT EXISTS crew_messages (
        id TEXT PRIMARY KEY,
        thread_id TEXT NOT NULL,
        sender TEXT NOT NULL,
        msg_type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS crew_messages_thread ON crew_messages (thread_id, created_at);
    `);
    ensureColumn(db, 'voyage_state', 'next_roll_bonus', 'INTEGER NOT NULL DEFAULT 0');
    ensureColumn(db, 'voyage_state', 'collected_relics_json', `TEXT NOT NULL DEFAULT '[]'`);
    ensureColumn(db, 'voyage_state', 'pending_encounter_json', 'TEXT');
  } catch (error) {
    db.close();
    throw error;
  }

  const list = db.prepare('SELECT id, detail FROM entries WHERE date BETWEEN ? AND ? ORDER BY date DESC, created_at DESC, id DESC');
  const insert = db.prepare('INSERT INTO entries (id, date, created_at, detail) VALUES (?, ?, ?, ?)');
  const update = db.prepare('UPDATE entries SET date = ?, detail = ? WHERE id = ?');
  const remove = db.prepare('DELETE FROM entries WHERE id = ?');
  const findEntry = db.prepare('SELECT detail FROM entries WHERE id = ?');
  const recent = db.prepare('SELECT detail FROM entries ORDER BY date DESC, created_at DESC, rowid DESC LIMIT 20');
  const readState = db.prepare(`SELECT total_days AS totalDays, position, coins, streak,
    last_checkin_date AS lastCheckinDate, current_vessel AS currentVessel,
    owned_vessels_json AS ownedJson, animation,
    next_roll_bonus AS nextRollBonus,
    collected_relics_json AS relicsJson,
    pending_encounter_json AS encounterJson
    FROM voyage_state WHERE id = 1`);
  const writeState = db.prepare(`UPDATE voyage_state SET position = ?, coins = ?, streak = ?, last_checkin_date = ?,
    current_vessel = ?, owned_vessels_json = ?, animation = ?,
    next_roll_bonus = ?, collected_relics_json = ?, pending_encounter_json = ? WHERE id = 1`);
  const readMessages = db.prepare(`SELECT id, sender, msg_type AS type, payload_json AS payload,
    created_at AS createdAt, is_read AS isRead FROM crew_messages WHERE thread_id = ? ORDER BY created_at, rowid`);
  const writeMessage = db.prepare('INSERT INTO crew_messages VALUES (?, ?, ?, ?, ?, ?, ?)');
  const markRead = db.prepare('UPDATE crew_messages SET is_read = 1 WHERE thread_id = ? AND is_read = 0');

  function getVoyage() {
    const { ownedJson, relicsJson, encounterJson, ...voyage } = readState.get();
    return {
      ...voyage,
      ownedVessels: JSON.parse(ownedJson || '["starter_sloop"]'),
      collectedRelics: JSON.parse(relicsJson || '[]'),
      pendingEncounter: encounterJson ? JSON.parse(encounterJson) : null,
    };
  }

  function saveVoyage(voyage) {
    writeState.run(
      voyage.position,
      voyage.coins,
      voyage.streak,
      voyage.lastCheckinDate,
      voyage.currentVessel,
      JSON.stringify(voyage.ownedVessels),
      voyage.animation,
      voyage.nextRollBonus || 0,
      JSON.stringify(voyage.collectedRelics || []),
      voyage.pendingEncounter ? JSON.stringify(voyage.pendingEncounter) : null,
    );
  }

  function addEntry(entry) {
    insert.run(randomUUID(), entry.date, Date.now(), JSON.stringify(entry));
  }

  function addMessage(thread, sender, type, payload) {
    writeMessage.run(randomUUID(), thread, sender, type, JSON.stringify(payload), Date.now(), Number(sender === 'user'));
  }

  function transaction(work) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function voyageChange(input, today, options = {}) {
    const { action, mode, vesselId, threadId } = input;
    const voyage = getVoyage();
    if (action === 'checkin') {
      if (typeof mode !== 'string' || !Object.hasOwn(modes, mode)) throw new InvalidJournalRequest();
      const rawText = input.text === undefined ? '' : text(input.text, false);
      const description = rawText || modes[mode].defaultText;
      const entry = validateEntry({ ...modes[mode], date: input.date ?? today, description }, today);
      const result = advanceVoyage(voyage, mode, entry.date, rollInt);
      addEntry({ ...entry, mode, dice: result.roll, coins: result.coinsEarned });
      saveVoyage(result.voyage);
      const payload = {
        mode, text: description, roll: result.roll, moved: result.moved,
        buffUsed: result.buffUsed, coins: result.coinsEarned,
        position: result.voyage.position, totalDays: voyage.totalDays,
        milestones: result.milestones,
      };
      // Only ping the deck group and the single most relevant specialist (no 4-badge spam)
      const specialist = mode === 'meal' ? 'chef' : 'coach';
      addMessage('deck', 'user', 'card', payload);
      addMessage(specialist, 'user', 'card', payload);
      const capReply = crewReply('captain', result.voyage, [entry], description);
      const specReply = crewReply(specialist, result.voyage, [entry], description);
      addMessage('deck', 'captain', 'text', capReply);
      addMessage(specialist, specialist, 'text', specReply);
      return result;
    }
    if (action === 'resolve_encounter') {
      const resolved = resolveEncounter(voyage, input.choiceIndex);
      if (!resolved) throw new InvalidJournalRequest();
      saveVoyage(resolved.voyage);
      addMessage('deck', 'captain', 'text', { text: resolved.outcome.text, en: resolved.outcome.en });
      return resolved;
    }
    if (action === 'rest') {
      const entry = validateEntry({ kind: 'rest', date: input.date ?? today, description: input.note ?? '' }, today);
      const resting = { ...voyage, animation: 'resting' };
      addEntry(entry);
      saveVoyage(resting);
      const reply = crewReply('captain', resting, [], '休息');
      addMessage('deck', 'captain', 'text', reply);
      return { voyage: resting };
    }
    if (action === 'vessel_buy' || action === 'vessel_equip') {
      const updated = changeVessel(voyage, action, vesselId);
      if (!updated) throw new InvalidJournalRequest();
      saveVoyage(updated);
      return { voyage: updated };
    }
    if (!threadIds.includes(threadId)) throw new InvalidJournalRequest();
    if (action === 'crew_mark_read') {
      markRead.run(threadId);
      return {};
    }
    if (action === 'crew_send') {
      const message = text(input.text, true);
      const role = threadId === 'deck'
        ? /餐|食|吃|火锅|外卖|饭|meal|food/i.test(message) ? 'chef'
          : /练|运动|跑|拉伸|膝盖|train|workout/i.test(message) ? 'coach' : 'captain'
        : threadId;
      addMessage(threadId, 'user', 'text', { text: message });
      const reply = options.replyOverride
        ? { text: options.replyOverride, en: options.replyOverride, source: 'llm' }
        : crewReply(role, voyage, recent.all().map(row => JSON.parse(row.detail)), message);
      addMessage(threadId, role, 'text', reply);
      return { role, reply };
    }
    throw new InvalidJournalRequest();
  }

  return {
    close: () => db.close(),
    snapshotForLlm(threadId) {
      return {
        voyage: getVoyage(),
        recentEntries: recent.all().slice(0, 6).map(row => JSON.parse(row.detail)),
        recentMessages: readMessages.all(threadId).slice(-6).map(m => ({
          sender: m.sender,
          payload: JSON.parse(m.payload),
        })),
      };
    },
    timeline({ today, from, to = today }) {
      const end = parseDay(to);
      from ??= new Date(end - dayMs * 6).toISOString().slice(0, 10);
      const start = parseDay(from);
      if (start > end || to > today || end - start > dayMs * 90) throw new InvalidJournalRequest();
      const entries = list.all(from, to).map(row => ({ id: row.id, ...JSON.parse(row.detail) }));
      const threads = Object.fromEntries(threadIds.map(thread => [thread, readMessages.all(thread).map(message => ({
        ...message, payload: JSON.parse(message.payload), isRead: Boolean(message.isRead),
      }))]));
      const unread = Object.fromEntries(threadIds.map(thread => [thread, threads[thread].filter(message => !message.isRead).length]));
      return { today, from, to, entries, voyage: getVoyage(), threads, unread };
    },
    change(input, today, options = {}) {
      if (!input || typeof input !== 'object' || typeof input.action !== 'string') throw new InvalidJournalRequest();
      if (!['add', 'edit', 'delete'].includes(input.action)) return transaction(() => voyageChange(input, today, options));
      const { action, id } = input;
      if (action !== 'add' && (typeof id !== 'string' || !idPattern.test(id))) throw new InvalidJournalRequest();
      if (action === 'delete') {
        if (!remove.run(id).changes) throw new InvalidJournalRequest();
        return;
      }
      const entry = validateEntry(input, today);
      if (action === 'add') {
        addEntry(entry);
      } else {
        transaction(() => {
          const row = findEntry.get(id);
          if (!row) throw new InvalidJournalRequest();
          const { dice, coins, mode } = JSON.parse(row.detail);
          update.run(entry.date, JSON.stringify({ ...entry, dice, coins, mode }), id);
        });
      }
    },
  };
}
