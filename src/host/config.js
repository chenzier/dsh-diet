import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assetsPath, configPath } from './paths.js';

export const crewRoles = ['captain', 'coach', 'chef'];
export const catalog = JSON.parse(readFileSync(assetsPath('catalog.json'), 'utf8')).items;
const modes = ['training_light', 'training_normal', 'training_full'];
const tiles = ['bottle', 'island', 'current', 'lighthouse', 'market', 'storm', 'port'];
const intents = ['rest', 'checkin', 'meal', 'chapterClear', 'general'];
export const effects = [
  'relic_or_coins', 'relic_plus_coins', 'boost_2', 'boost_3', 'coins_24', 'lucky_buff',
  'lucky_buff_2', 'buy_relic', 'soup_buff', 'brave_storm', 'calm_storm', 'port_celebrate', 'port_boost',
];

export const isText = value => typeof value === 'string' && value.trim().length > 0;
export const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export const hasText = (value, fields) => isObject(value) && fields.every(field => isText(value[field]));
const localized = value => hasText(value, ['zh', 'en']);
const nonNegative = value => Number.isSafeInteger(value) && value >= 0;
const uniqueBy = (records, field) => new Set(records.map(record => record[field])).size === records.length;

export function validChoice(choice) {
  return hasText(choice, ['label', 'enLabel', 'hint', 'enHint']) && effects.includes(choice.effect);
}

export function validEncounter(encounter) {
  return hasText(encounter, ['id', 'icon', 'title', 'enTitle', 'story', 'enStory'])
    && tiles.includes(encounter.tileType) && crewRoles.includes(encounter.cameoRole)
    && Array.isArray(encounter.choices) && encounter.choices.length === 2 && encounter.choices.every(validChoice);
}

function validateSettings(settings) {
  if (settings.grandGoalDays !== 120 || settings.defaultTheme !== 'naval'
    || settings.defaultChapterPeriodDays !== 14 || !Array.isArray(settings.allowedChapterPeriods)
    || settings.allowedChapterPeriods.length !== 2 || ![14, 30].every(period => settings.allowedChapterPeriods.includes(period))) {
    throw new Error('invalid voyage or chapter defaults');
  }
  const rest = settings.restRule;
  if (rest?.preserveStreak !== true || rest.nextRollBonusGrant !== 1 || rest.maxRollBonus !== 3) {
    throw new Error('invalid zero-loss rest rule');
  }
  if (!isObject(settings.modes) || Object.keys(settings.modes).length !== modes.length) throw new Error('invalid exercise modes');
  for (const mode of modes) {
    const rule = settings.modes[mode];
    if (!hasText(rule, ['defaultText', 'defaultEn']) || rule.kind !== 'training' || `training_${rule.level}` !== mode
      || !Array.isArray(rule.range) || rule.range.length !== 2 || !rule.range.every(Number.isInteger)
      || rule.range[0] < 1 || rule.range[1] > 6 || rule.range[0] > rule.range[1] || !nonNegative(rule.coins)) {
      throw new Error(`invalid mode ${mode}`);
    }
  }
}

function validateTheme(theme, settings) {
  if (theme.id !== settings.defaultTheme || !localized(theme.name)) throw new Error('invalid theme identity');
  const { milestones, chapters, relics, encounters, tileCycle, earlyTiles, vessels } = theme;
  if (!Array.isArray(milestones) || milestones.length !== 5 || !milestones.every((port, index) =>
    hasText(port, ['id', 'zh', 'en']) && (localized(port.flavor) || isText(port.flavor)) && port.day === index * 30)
    || !uniqueBy(milestones, 'id')) throw new Error('invalid grand ports');
  if (!Array.isArray(chapters) || !chapters.length || !chapters.every(chapter =>
    hasText(chapter, ['id', 'zh', 'en', 'introZh', 'introEn', 'clearZh', 'clearEn']) && nonNegative(chapter.rewardCoins))
    || !uniqueBy(chapters, 'id')) throw new Error('invalid chapters');
  if (!Array.isArray(relics) || relics.length !== 12 || !relics.every(relic =>
    hasText(relic, ['id', 'icon', 'name', 'en', 'desc', 'descEn']) && ['common', 'uncommon', 'rare', 'epic'].includes(relic.rarity))
    || !uniqueBy(relics, 'id')) throw new Error('invalid relics');
  if (!Array.isArray(encounters) || encounters.length < 30 || !encounters.every(validEncounter) || !uniqueBy(encounters, 'id')
    || !tiles.every(tile => encounters.filter(encounter => encounter.tileType === tile).length >= 2)) {
    throw new Error('invalid encounter definitions, tile coverage, or choice effects');
  }
  if (!Array.isArray(tileCycle) || !tileCycle.length || !tileCycle.every(tile => tiles.includes(tile) && tile !== 'port')
    || !isObject(earlyTiles) || Object.keys(earlyTiles).length !== 6
    || ![1, 2, 3, 4, 5, 6].every(day => tiles.includes(earlyTiles[day]))) throw new Error('invalid board tiles');
  if (!isObject(vessels) || Object.keys(vessels).length !== catalog.length || !catalog.every(({ id }) =>
    localized(vessels[id]?.displayName) && localized(vessels[id]?.description))) throw new Error('invalid vessel copy');
}

function validateCrew(member, role) {
  const { personality, offlineReplies } = member;
  if (member.id !== role || !isText(member.systemPrompt)
    || !['name', 'code', 'roleLabel', 'quickPrompt'].every(field => localized(member[field]))
    || !localized(personality?.subtitle) || !['traits', 'speakingStyle', 'taboos', 'banter'].every(field => personality[field])) {
    throw new Error('invalid crew identity or personality');
  }
  for (const intent of intents) {
    const replies = offlineReplies?.[intent];
    if (!Array.isArray(replies) || replies.length < 4 || !replies.every(reply => hasText(reply, ['text', 'en']))
      || !uniqueBy(replies, 'text') || !uniqueBy(replies, 'en')) throw new Error(`invalid offline replies for ${intent}`);
  }
}

export function loadConfig(directory = configPath()) {
  function load(path, validate) {
    try {
      const value = JSON.parse(readFileSync(join(directory, path), 'utf8'));
      if (!isObject(value)) throw new Error('expected a JSON object');
      validate(value);
      return value;
    } catch (cause) {
      throw new Error(`Invalid dsh-diet config ${path}: ${cause.message}`, { cause });
    }
  }

  const settings = load('settings.json', validateSettings);
  const theme = load(`themes/${settings.defaultTheme}.json`, value => validateTheme(value, settings));
  const crew = Object.fromEntries(crewRoles.map(role => [role, load(`crew/${role}.json`, value => validateCrew(value, role))]));
  return { settings, theme, crew };
}

export const { settings, theme, crew } = loadConfig();
