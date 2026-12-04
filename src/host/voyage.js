import { catalog, crew, settings, theme } from './config.js';
import { dayMs, InvalidJournalRequest } from './validation.js';

export const { modes, grandGoalDays: totalDays } = settings;
export const { milestones, relics, tileCycle } = theme;
export const starterVessel = 'starter_sloop';
export const threadIds = ['deck', 'captain', 'coach', 'chef'];
export { catalog };
const vessels = new Map(catalog.map(vessel => [vessel.id, vessel]));
export const boardTiles = (() => {
  const map = new Map();
  const early = theme.earlyTiles;
  for (const [pos, type] of Object.entries(early)) map.set(Number(pos), type);
  for (let day = 8; day < totalDays; day += 3) {
    if (milestones.some(m => m.day === day)) continue;
    map.set(day, tileCycle[(day / 3 | 0) % tileCycle.length]);
  }
  for (const m of milestones) {
    if (m.day > 0) map.set(m.day, 'port');
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([day, type]) => ({ day, type }));
})();

const tileByDay = new Map(boardTiles.map(t => [t.day, t.type]));

export function createEncounter(position, tileType, seen = []) {
  const pool = theme.encounters.filter(encounter => encounter.tileType === tileType);
  if (!pool.length) return { encounter: null, seenEncounterIds: seen };
  const unseen = pool.find(encounter => !seen.includes(encounter.id));
  const selected = unseen ?? pool[0];
  const retained = unseen ? seen : seen.filter(id => !pool.some(encounter => encounter.id === id));
  return {
    encounter: { ...selected, position, choices: selected.choices.map((choice, index) => ({ ...choice, index })) },
    seenEncounterIds: [...retained, selected.id],
  };
}

function pickNextRelic(collected) {
  const owned = new Set(collected || []);
  return relics.find(r => !owned.has(r.id)) ?? null;
}

export function advanceVoyage(voyage, mode, date, randomInt) {
  if (!Object.hasOwn(modes, mode)) throw new InvalidJournalRequest();
  const rule = modes[mode];
  const baseRoll = randomInt(rule.range[0], rule.range[1] + 1);
  const buffUsed = voyage.nextRollBonus || 0;
  const roll = Math.min(6, baseRoll + buffUsed);
  const steps = baseRoll + buffUsed;
  const position = Math.min(voyage.totalDays, voyage.position + steps);
  const moved = position - voyage.position;
  const reached = milestones.filter(point => point.day > voyage.position && point.day <= position);
  const coinsEarned = rule.coins;
  let streak = voyage.streak;
  if (!voyage.lastCheckinDate || date > voyage.lastCheckinDate) {
    streak = voyage.lastActiveDate && date <= voyage.lastActiveDate ? streak + 1
      : Date.parse(date) - Date.parse(voyage.lastActiveDate) === dayMs ? streak + 1 : 1;
  }
  const lastCheckinDate = !voyage.lastCheckinDate || date > voyage.lastCheckinDate ? date : voyage.lastCheckinDate;

  const landedType = reached.length ? 'port' : moved > 0 ? tileByDay.get(position) : null;
  const { encounter: pendingEncounter, seenEncounterIds } = createEncounter(position, landedType, voyage.seenEncounterIds);
  const updated = completeChapters({
    ...voyage, position, coins: voyage.coins + coinsEarned, streak, lastCheckinDate,
    lastActiveDate: latestDate(date, voyage.lastActiveDate), animation: 'sailing',
    nextRollBonus: 0, pendingEncounter, seenEncounterIds,
  }, date);

  return {
    roll,
    baseRoll,
    buffUsed,
    moved,
    coinsEarned: updated.voyage.coins - voyage.coins,
    milestones: reached,
    encounter: pendingEncounter,
    ...updated,
  };
}

export function resolveEncounter(voyage, choiceIndex, date = voyage.lastActiveDate) {
  const enc = voyage.pendingEncounter;
  if (!enc || !Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= enc.choices.length) return null;
  const choice = enc.choices[choiceIndex];
  const collected = [...(voyage.collectedRelics || [])];
  let coins = voyage.coins;
  let position = voyage.position;
  let nextRollBonus = voyage.nextRollBonus || 0;
  let bonusSteps = 0;
  let bonusCoins = 0;
  let newRelic = null;

  const grantRelic = () => {
    const picked = pickNextRelic(collected);
    if (picked) {
      collected.push(picked.id);
      newRelic = picked;
    } else {
      bonusCoins += 20;
      coins += 20;
    }
  };

  switch (choice.effect) {
    case 'relic_or_coins':
      grantRelic();
      if (!newRelic) { bonusCoins += 15; coins += 15; }
      break;
    case 'relic_plus_coins':
      grantRelic();
      bonusCoins += 8;
      coins += 8;
      break;
    case 'boost_2':
      bonusSteps = Math.min(voyage.totalDays - position, 2);
      position += bonusSteps;
      break;
    case 'boost_3':
      bonusSteps = Math.min(voyage.totalDays - position, 3);
      position += bonusSteps;
      break;
    case 'coins_24':
      bonusCoins += 24;
      coins += 24;
      break;
    case 'lucky_buff':
      nextRollBonus += 1;
      break;
    case 'lucky_buff_2':
      nextRollBonus += 2;
      break;
    case 'buy_relic':
      if (coins >= 15) {
        coins -= 15;
        bonusCoins -= 15;
        grantRelic();
      } else {
        nextRollBonus += 1;
      }
      break;
    case 'soup_buff':
      bonusCoins += 12;
      coins += 12;
      nextRollBonus += 1;
      break;
    case 'brave_storm':
      bonusSteps = Math.min(voyage.totalDays - position, 2);
      position += bonusSteps;
      bonusCoins += 20;
      coins += 20;
      break;
    case 'calm_storm':
      bonusCoins += 14;
      coins += 14;
      nextRollBonus += 1;
      break;
    case 'port_celebrate':
      grantRelic();
      bonusCoins += 35;
      coins += 35;
      break;
    case 'port_boost':
      bonusCoins += 25;
      coins += 25;
      nextRollBonus += 2;
      break;
    default:
      break;
  }

  nextRollBonus = Math.min(settings.restRule.maxRollBonus, nextRollBonus);
  const parts = [];
  const enParts = [];
  if (newRelic) { parts.push(`收获图鉴「${newRelic.icon} ${newRelic.name}」`); enParts.push(`Found ${newRelic.icon} ${newRelic.en}`); }
  if (bonusSteps > 0) { parts.push(`顺风再进 ${bonusSteps} 格`); enParts.push(`+${bonusSteps} spaces`); }
  if (bonusCoins > 0) { parts.push(`+${bonusCoins} 金币`); enParts.push(`+${bonusCoins} coins`); }
  if (bonusCoins < 0) { parts.push(`花费 ${-bonusCoins} 金币`); enParts.push(`spent ${-bonusCoins} coins`); }
  if (nextRollBonus > (voyage.nextRollBonus || 0)) { parts.push(`下次掷骰 +${nextRollBonus} 幸运加成`); enParts.push(`next roll +${nextRollBonus}`); }

  const outcome = {
    title: enc.title,
    choiceLabel: choice.label,
    text: `${enc.icon} ${enc.title}：选择了「${choice.label}」，${parts.join('，') || '稳稳收好这份见闻'}！`,
    en: `${enc.icon} ${enc.enTitle}: chose “${choice.enLabel}” (${enParts.join(', ') || 'logged the moment'}).`,
    newRelic,
    bonusSteps,
    bonusCoins,
    nextRollBonus,
  };

  return {
    outcome,
    ...completeChapters({
      ...voyage,
      position,
      coins,
      nextRollBonus,
      collectedRelics: collected,
      animation: bonusSteps > 0 ? 'sailing' : 'celebrating',
      pendingEncounter: null,
    }, date),
  };
}

function latestDate(date, previous) {
  return previous && previous > date ? previous : date;
}

export function applyRest(voyage, date) {
  if ((voyage.lastRestDate && date <= voyage.lastRestDate) || (voyage.lastActiveDate && date < voyage.lastActiveDate)) return voyage;
  const { nextRollBonusGrant, maxRollBonus } = settings.restRule;
  return {
    ...voyage, lastActiveDate: date, lastRestDate: date, animation: 'resting',
    nextRollBonus: Math.min(maxRollBonus, voyage.nextRollBonus + nextRollBonusGrant),
  };
}

export function initChapterGoal(date, startPosition = 0, periodDays = settings.defaultChapterPeriodDays) {
  return {
    periodDays, chapterIndex: 0, startPosition, startDate: date,
    targetPosition: Math.min(totalDays, startPosition + periodDays), completedChapters: [],
  };
}

export function newVoyage(date, position = 0) {
  return {
    themeId: theme.id, totalDays, position, coins: 0, streak: 0,
    lastCheckinDate: null, lastActiveDate: null, lastRestDate: null, currentVessel: starterVessel,
    ownedVessels: [starterVessel], animation: 'waiting', nextRollBonus: 0,
    collectedRelics: [], seenEncounterIds: [], pendingEncounter: null,
    chapterGoal: initChapterGoal(date, position), migratedFromSqliteAt: null,
  };
}

export function setChapterPeriod(voyage, periodDays, date) {
  if (!settings.allowedChapterPeriods.includes(periodDays)) throw new InvalidJournalRequest();
  const goal = voyage.chapterGoal;
  if (periodDays === goal.periodDays) return voyage;
  return {
    ...voyage,
    chapterGoal: {
      ...initChapterGoal(date, voyage.position, periodDays),
      chapterIndex: goal.chapterIndex, completedChapters: goal.completedChapters,
    },
  };
}

function completeChapters(voyage, date) {
  let goal = voyage.chapterGoal;
  let coins = voyage.coins;
  const chapterClears = [];
  while (goal.startPosition < goal.targetPosition && voyage.position >= goal.targetPosition) {
    const chapter = theme.chapters[goal.chapterIndex % theme.chapters.length];
    chapterClears.push({ ...chapter, chapterIndex: goal.chapterIndex, targetPosition: goal.targetPosition });
    coins += chapter.rewardCoins;
    goal = {
      ...initChapterGoal(latestDate(date, goal.startDate), goal.targetPosition, goal.periodDays),
      chapterIndex: goal.chapterIndex + 1, completedChapters: [...goal.completedChapters, goal.chapterIndex],
    };
  }
  return { voyage: { ...voyage, coins, chapterGoal: goal, animation: chapterClears.length ? 'celebrating' : voyage.animation }, chapterClears };
}

export function changeVessel(voyage, action, vesselId) {
  const vessel = vessels.get(vesselId);
  if (!vessel) return null;
  const owned = voyage.ownedVessels.includes(vesselId);
  if (action === 'vessel_equip') return owned ? { ...voyage, currentVessel: vesselId } : null;
  if (owned || voyage.coins < vessel.price) return null;
  return { ...voyage, coins: voyage.coins - vessel.price, ownedVessels: [...voyage.ownedVessels, vesselId] };
}

function pickVariant(seed, list) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return list[hash % list.length];
}

export function crewRole(threadId, message) {
  if (threadId !== 'deck') return threadId;
  if (/餐|食|吃|火锅|外卖|饭|meal|food/i.test(message)) return 'chef';
  if (/练|运动|跑|拉伸|膝盖|train|workout/i.test(message)) return 'coach';
  return 'captain';
}

export function crewReply(role, voyage, recent, intent = '', explicitKind) {
  const latest = recent[0];
  const text = intent || latest?.description || '';
  let key = explicitKind;
  if (!key) {
    if (/累|不想|休息|躺|困|tired|rest/i.test(text)) key = 'rest';
    else if (/餐|食|吃|饭|外卖|meal|food/i.test(text) || (!intent && latest?.kind === 'meal')) key = 'meal';
    else if (/跑|走|骑|游|练|拉伸|workout|training|run|walk/i.test(text)) key = 'checkin';
    else key = 'general';
  }
  const seed = [role, voyage.position, voyage.coins, voyage.lastActiveDate, text].join(':');
  return { ...pickVariant(seed, crew[role].offlineReplies[key]), source: 'offline' };
}
