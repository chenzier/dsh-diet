import { randomInt, randomUUID } from 'node:crypto';
import { settings } from './config.js';
import { dayMs, idPattern, InvalidJournalRequest, parseDay, text, validateEntry } from './validation.js';
import { advanceVoyage, applyRest, changeVessel, crewReply, crewRole, resolveEncounter, setChapterPeriod, threadIds } from './voyage.js';

const records = table => Array.from(table.entries(), ([, value]) => value);

export function crewInput(input) {
  if (!threadIds.includes(input.threadId)) throw new InvalidJournalRequest();
  return text(input.text, true);
}

export function createStore(domain, { rollInt = randomInt } = {}) {
  const entries = domain.table('entries');
  const messages = domain.table('messages');
  let writeChain = Promise.resolve();

  const getVoyage = () => domain.global.get();
  const orderedEntries = () => records(entries).sort((left, right) => right.date.localeCompare(left.date)
    || right.createdAt - left.createdAt || right.id.localeCompare(left.id));
  const orderedMessages = () => records(messages).sort((left, right) => left.createdAt - right.createdAt);

  async function recoverWrites() {
    const { pendingWrites, ...voyage } = getVoyage();
    if (!pendingWrites) return;
    for (const { table, record } of pendingWrites) await domain.table(table).put(record.id, record);
    await domain.global.set(voyage);
  }

  async function entryChange(input, today) {
    const { id } = input;
    if (typeof id !== 'string' || !idPattern.test(id)) throw new InvalidJournalRequest();
    const existing = entries.get(id);
    if (!existing) throw new InvalidJournalRequest();
    if (input.action === 'delete') { await entries.delete(id); return; }
    const { date, kind, description, weight_kg, note, level, ...metadata } = existing;
    await entries.put(id, { ...metadata, ...validateEntry(input, today) });
  }

  async function change(input, today, { replyOverride } = {}, writes) {
    if (!input || typeof input.action !== 'string') throw new InvalidJournalRequest();
    const voyage = getVoyage();

    function putEntry(entry) {
      writes.push({ table: 'entries', record: { ...entry, id: randomUUID(), createdAt: Date.now() } });
    }

    function putMessage(threadId, sender, type, payload) {
      const record = { id: randomUUID(), threadId, sender, type, payload, createdAt: Date.now(), isRead: sender === 'user' };
      writes.push({ table: 'messages', record });
    }

    function chapterAnnouncement(result) {
      const chapter = result.chapterClears.at(-1);
      if (chapter) putMessage('deck', 'captain', 'text', { text: chapter.clearZh, en: chapter.clearEn });
    }

    switch (input.action) {
      case 'add':
        putEntry(validateEntry(input, today));
        return {};
      case 'edit': case 'delete':
        return entryChange(input, today);
      case 'checkin': {
        if (voyage.pendingEncounter || (input.mode !== undefined && !Object.hasOwn(settings.modes, input.mode))) throw new InvalidJournalRequest();
        const mode = 'training_normal';
        const rule = settings.modes[mode];
        const date = input.date ?? today;
        const description = text(input.text ?? '', false) || (input.locale === 'en' ? rule.defaultEn : rule.defaultText);
        const entry = validateEntry({ date, kind: rule.kind, level: rule.level, description }, today);
        const result = advanceVoyage(voyage, mode, date, rollInt);
        const { roll, moved, buffUsed, coinsEarned: coins, milestones } = result;
        putEntry({ ...entry, mode, dice: roll, coins, chapterIndex: voyage.chapterGoal.chapterIndex });
        const payload = { mode, text: description, roll, moved, buffUsed, coins, milestones, position: result.voyage.position, totalDays: voyage.totalDays };
        for (const [thread, role] of [['deck', 'captain'], ['coach', 'coach']]) {
          putMessage(thread, 'user', 'card', payload);
          putMessage(thread, role, 'text', crewReply(role, result.voyage, [entry], description, result.chapterClears.length ? 'chapterClear' : 'checkin'));
        }
        chapterAnnouncement(result);
        return result;
      }
      case 'rest': {
        const date = input.date ?? today;
        const entry = validateEntry({ date, kind: 'rest', description: input.note ?? '' }, today);
        const updated = applyRest(voyage, date);
        if (updated !== voyage) {
          putEntry(entry);
          putMessage('deck', 'captain', 'text', crewReply('captain', updated, [entry], '', 'rest'));
        }
        return { voyage: updated };
      }
      case 'resolve_encounter': {
        const result = resolveEncounter(voyage, input.choiceIndex, today);
        if (!result) throw new InvalidJournalRequest();
        putMessage('deck', 'captain', 'text', { text: result.outcome.text, en: result.outcome.en });
        chapterAnnouncement(result);
        return result;
      }
      case 'vessel_buy': case 'vessel_equip': {
        const updated = changeVessel(voyage, input.action, input.vesselId);
        if (!updated) throw new InvalidJournalRequest();
        return { voyage: updated };
      }
      case 'set_chapter_period': {
        const updated = setChapterPeriod(voyage, input.periodDays, today);
        return { voyage: updated };
      }
      case 'crew_mark_read': {
        if (!threadIds.includes(input.threadId)) throw new InvalidJournalRequest();
        for (const message of records(messages)) {
          if (message.threadId === input.threadId && !message.isRead) {
            writes.push({ table: 'messages', record: { ...message, isRead: true } });
          }
        }
        return {};
      }
      case 'crew_send': {
        const message = crewInput(input);
        const { threadId } = input;
        const role = crewRole(threadId, message);
        const reply = replyOverride ? { text: replyOverride, en: replyOverride, source: 'llm' }
          : crewReply(role, voyage, orderedEntries().slice(0, 1), message);
        putMessage(threadId, 'user', 'text', { text: message });
        putMessage(threadId, role, 'text', reply);
        return { role, reply };
      }
      default: throw new InvalidJournalRequest();
    }
  }

  function enqueue(operation) {
    const result = writeChain.then(operation);
    writeChain = result.catch(() => {});
    return result;
  }

  return {
    getVoyage,
    drain: () => enqueue(recoverWrites),
    snapshotForLlm(threadId) {
      return {
        voyage: getVoyage(), recentEntries: orderedEntries().slice(0, 6),
        recentMessages: orderedMessages().filter(message => message.threadId === threadId).slice(-6),
      };
    },
    timeline({ today, from, to = today }) {
      const end = parseDay(to);
      from ??= new Date(end - dayMs * 6).toISOString().slice(0, 10);
      const start = parseDay(from);
      if (start > end || to > today || end - start > dayMs * 90) throw new InvalidJournalRequest();
      const threads = Object.fromEntries(threadIds.map(thread => [thread, []]));
      const unread = Object.fromEntries(threadIds.map(thread => [thread, 0]));
      for (const message of orderedMessages()) {
        threads[message.threadId].push(message);
        if (!message.isRead) unread[message.threadId]++;
      }
      return {
        today, from, to, entries: orderedEntries().filter(entry => entry.date >= from && entry.date <= to),
        voyage: getVoyage(), threads, unread,
      };
    },
    change(input, today, options) {
      return enqueue(async () => {
        await recoverWrites();
        const previous = getVoyage();
        const writes = [];
        const result = await change(input, today, options, writes);
        const voyage = result?.voyage ?? previous;
        if (writes.length + Number(voyage !== previous) > 1) {
          await domain.global.set({ ...voyage, pendingWrites: writes });
          await recoverWrites();
        } else if (writes.length) {
          const [{ table, record }] = writes;
          await domain.table(table).put(record.id, record);
        } else if (voyage !== previous) {
          await domain.global.set(voyage);
        }
        return result;
      });
    },
  };
}
