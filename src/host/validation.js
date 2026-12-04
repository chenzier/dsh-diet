const datePattern = /^\d{4}-\d{2}-\d{2}$/;
export const idPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export const dayMs = 86_400_000;
const kinds = new Set(['meal', 'activity', 'training', 'rest', 'weight']);
const levels = new Set(['light', 'normal', 'full']);

export class InvalidJournalRequest extends Error {}

export function localToday(now = new Date()) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('-');
}

export function parseDay(value) {
  if (typeof value !== 'string' || !datePattern.test(value)) throw new InvalidJournalRequest();
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new InvalidJournalRequest();
  return date.getTime();
}

export function text(raw, required) {
  if (typeof raw !== 'string') throw new InvalidJournalRequest();
  const value = raw.trim();
  if (value.length > 2000 || (required && !value)) throw new InvalidJournalRequest();
  return value;
}

export function validateEntry(input, today) {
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
    const level = input.level ?? 'normal';
    if (!levels.has(level)) throw new InvalidJournalRequest();
    return { date, kind, description, level };
  }
  return { date, kind, description };
}
