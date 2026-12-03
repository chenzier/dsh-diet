import { readFileSync } from 'node:fs';

export const modes = {
  training_light: { kind: 'training', level: 'light', range: [1, 3], coins: 12, defaultText: '轻度活动了一下', defaultEn: 'Light movement session' },
  training_normal: { kind: 'training', level: 'normal', range: [2, 5], coins: 20, defaultText: '完成一次常规训练', defaultEn: 'Regular training session' },
  training_full: { kind: 'training', level: 'full', range: [4, 6], coins: 30, defaultText: '完成一次完整训练', defaultEn: 'Full training session' },
  meal: { kind: 'meal', range: [1, 2], coins: 10, defaultText: '认真吃了一顿饭', defaultEn: 'Logged a meal' },
};

export const milestones = [
  { day: 0, id: 'harbor' },
  { day: 30, id: 'openSea' },
  { day: 60, id: 'midHarbor' },
  { day: 90, id: 'tradeWinds' },
  { day: 120, id: 'newLand' },
];

export const totalDays = milestones.at(-1).day;
export const starterVessel = 'starter_sloop';
export const threadIds = ['deck', 'captain', 'coach', 'chef'];
export const catalog = JSON.parse(readFileSync(new URL('./assets/catalog.json', import.meta.url), 'utf8')).items;
export const vessels = new Map(catalog.map(vessel => [vessel.id, vessel]));

export const relics = [
  { id: 'star_shell', icon: '🐚', rarity: 'common', name: '星辉贝壳', en: 'Starlit Shell', desc: '潮汐退去时留在浅滩的微光贝壳。', descEn: 'A faint glowing shell left by the tide.' },
  { id: 'wind_compass', icon: '🧭', rarity: 'common', name: '海风罗盘', en: 'Breeze Compass', desc: '总是指向最让你舒服的节奏。', descEn: 'Always points toward a steady pace.' },
  { id: 'warm_teapot', icon: '🫖', rarity: 'common', name: '暖灯茶壶', en: 'Lantern Teapot', desc: '夜航时给甲板添一口热茶。', descEn: 'Keeps the deck warm on quiet nights.' },
  { id: 'salt_journal', icon: '📜', rarity: 'common', name: '盐雾手记', en: 'Salt-Mist Note', desc: '漂流瓶里夹着前人的短诗。', descEn: 'A short poem tucked inside a drift bottle.' },
  { id: 'jade_glass', icon: '💎', rarity: 'uncommon', name: '翡翠海玻璃', en: 'Sea-Jade Glass', desc: '被海浪打磨圆润的碧绿玻璃。', descEn: 'Smooth emerald glass polished by waves.' },
  { id: 'whale_carving', icon: '🐋', rarity: 'uncommon', name: '白鲸木雕', en: 'Beluga Carving', desc: '海上浮市老木匠留下的小护符。', descEn: 'A small charm carved at the floating market.' },
  { id: 'lantern_feather', icon: '🪶', rarity: 'uncommon', name: '夜灯海鸥羽', en: 'Lantern Gull Feather', desc: '在迷雾灯塔顶捡到的银白羽毛。', descEn: 'A silver feather found atop the fog lighthouse.' },
  { id: 'coral_key', icon: '🗝️', rarity: 'rare', name: '珊瑚小钥匙', en: 'Coral Key', desc: '据说能打开中途港湾的旧木箱。', descEn: 'Said to open an old chest at Midway Haven.' },
  { id: 'monsoon_bell', icon: '🔔', rarity: 'rare', name: '季风铜铃', en: 'Monsoon Bell', desc: '起风时会发出清脆的响声。', descEn: 'Chimes softly whenever a tailwind rises.' },
  { id: 'moon_astrolabe', icon: '🌙', rarity: 'rare', name: '月影星盘', en: 'Moon Astrolabe', desc: '在信风尽头观测星轨的黄铜盘。', descEn: 'Brass disc for reading stars at Trade Winds End.' },
  { id: 'aurora_bottle', icon: '✨', rarity: 'epic', name: '极光玻璃瓶', en: 'Aurora Bottle', desc: '封存着一小缕海上极光。', descEn: 'Holds a tiny ribbon of sea aurora.' },
  { id: 'newland_seal', icon: '🏅', rarity: 'epic', name: '新大陆火漆印', en: 'New Land Seal', desc: '抵达新大陆的航海纪念印章。', descEn: 'Commemorative seal of reaching New Land.' },
];

// Deterministic board tiles so the map shows upcoming encounters before rolling.
// Spaces 1..6 are dense so the very first check-in always lands on something fun.
const tileCycle = ['bottle', 'island', 'current', 'lighthouse', 'market', 'storm'];
export const boardTiles = (() => {
  const map = new Map();
  const early = { 1: 'bottle', 2: 'island', 3: 'current', 4: 'bottle', 5: 'lighthouse', 6: 'island' };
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

const encounterDefs = {
  bottle: {
    icon: '🍾',
    title: '漂流瓶奇遇', enTitle: 'Glowing Drift Bottle',
    story: '船舷旁漂来一只塞着蜡封纸卷的玻璃瓶，海浪正把它推向船尾。',
    enStory: 'A wax-sealed glass bottle bobs beside the hull on the gentle swell.',
    choices: [
      { label: '捞起拆开看看', enLabel: 'Fish it out', hint: '随机获得图鉴或 +15 金币', enHint: 'Relic or +15 coins', effect: 'relic_or_coins' },
      { label: '顺着洋流直行', enLabel: 'Ride the breeze', hint: '额外前进 2 格', enHint: '+2 bonus spaces', effect: 'boost_2' },
    ],
  },
  island: {
    icon: '🏝️',
    title: '无名小岛登陆', enTitle: 'Uncharted Cove',
    story: '前方出现一座长满椰树的小沙洲，浅滩上有闪光的东西，树荫下也适合歇脚。',
    enStory: 'A quiet sandy cove appears ahead, glinting shells along the shore.',
    choices: [
      { label: '上岸寻宝', enLabel: 'Explore the shore', hint: '必定收获一枚图鉴 + 8 金币', enHint: 'Collect a relic + 8 coins', effect: 'relic_plus_coins' },
      { label: '在树荫补给整备', enLabel: 'Restock supplies', hint: '下次掷骰 +1 幸运加成', enHint: 'Next roll +1 buff', effect: 'lucky_buff' },
    ],
  },
  current: {
    icon: '🌊',
    title: '青色顺风洋流', enTitle: 'Emerald Tailwind Current',
    story: '一条温暖的洋流在海面泛起银光，拉满帆可以借风冲刺，或者顺手撒网。',
    enStory: 'A warm ribbon of current shimmers ahead—ride it fast or cast a quick net.',
    choices: [
      { label: '拉满帆借风冲刺', enLabel: 'Ride the current', hint: '立刻再前行 3 格！', enHint: 'Surge +3 spaces!', effect: 'boost_3' },
      { label: '顺手撒一网捞宝', enLabel: 'Cast a net', hint: '直接获得 +24 金币', enHint: 'Gain +24 coins', effect: 'coins_24' },
    ],
  },
  lighthouse: {
    icon: '🗼',
    title: '迷雾灯塔', enTitle: 'Mist Lighthouse',
    story: '礁石上的老灯塔正微微闪烁，守塔人朝你的小船挥手示意。',
    enStory: 'An old reef lighthouse flickers softly; the keeper waves to your ship.',
    choices: [
      { label: '点亮主灯祈愿顺风', enLabel: 'Light the beacon', hint: '下次掷骰 +2 幸运加成', enHint: 'Next roll +2 buff', effect: 'lucky_buff_2' },
      { label: '交换一张海图明信片', enLabel: 'Trade a postcard', hint: '收获图鉴 + 10 金币', enHint: 'Relic + 10 coins', effect: 'relic_plus_coins' },
    ],
  },
  market: {
    icon: '🏮',
    title: '海上浮市小摊', enTitle: 'Floating Sea Market',
    story: '几艘挂着暖黄灯笼的木筏聚在一起，摊主摆出了稀奇玩意和热腾腾的鱼汤。',
    enStory: 'Lantern-lit rafts gather in calm water, trading curios and hot broth.',
    choices: [
      { label: '花 15 金币淘一件奇物', enLabel: 'Buy curio (15 coins)', hint: '必得未拥有图鉴（不足则免费送茶）', enHint: 'New relic (or free tea)', effect: 'buy_relic' },
      { label: '喝碗免费热鱼汤', enLabel: 'Free hot broth', hint: '+12 金币并获下次 +1 骰子', enHint: '+12 coins & +1 next roll', effect: 'soup_buff' },
    ],
  },
  storm: {
    icon: '⛈️',
    title: '一阵清爽阵雨', enTitle: 'Passing Sea Squall',
    story: '远方飘来一片雨云，风浪大了一点，但云层后已经透出彩虹。',
    enStory: 'A brisk raincloud sweeps by, with a bright rainbow peeking behind it.',
    choices: [
      { label: '迎风破浪穿过去', enLabel: 'Sail straight through', hint: '额外前行 2 格 + 20 金币', enHint: '+2 spaces & +20 coins', effect: 'brave_storm' },
      { label: '稳稳绕开雨云', enLabel: 'Steer around calmly', hint: '+14 金币与下次 +1 骰子', enHint: '+14 coins & +1 next roll', effect: 'calm_storm' },
    ],
  },
  port: {
    icon: '⚓',
    title: '抵达重要港湾！', enTitle: 'Major Waypoint Reached!',
    story: '港口灯火通明，岸边钟声敲响，欢迎你这一段稳稳当当的真实航程。',
    enStory: 'Harbor lanterns glow and the bell rings to welcome your steady voyage.',
    choices: [
      { label: '领取港湾纪念印章', enLabel: 'Claim harbor seal', hint: '必得图鉴 + 35 金币', enHint: 'Relic + 35 coins', effect: 'port_celebrate' },
      { label: '整备新航线再出发', enLabel: 'Prep next leg', hint: '+25 金币 + 下次掷骰 +2', enHint: '+25 coins & +2 next roll', effect: 'port_boost' },
    ],
  },
};

export function createEncounter(position, tileType) {
  const def = encounterDefs[tileType];
  if (!def) return null;
  return {
    tileType,
    position,
    icon: def.icon,
    title: def.title,
    enTitle: def.enTitle,
    story: def.story,
    enStory: def.enStory,
    choices: def.choices.map((c, idx) => ({
      index: idx,
      label: c.label,
      enLabel: c.enLabel,
      hint: c.hint,
      enHint: c.enHint,
      effect: c.effect,
    })),
  };
}

function pickNextRelic(collected) {
  const owned = new Set(collected || []);
  return relics.find(r => !owned.has(r.id)) ?? null;
}

export function advanceVoyage(voyage, mode, date, randomInt) {
  const rule = modes[mode];
  const baseRoll = randomInt(rule.range[0], rule.range[1] + 1);
  const buffUsed = voyage.nextRollBonus || 0;
  const roll = Math.min(6, baseRoll + buffUsed);
  const steps = baseRoll + buffUsed;
  const position = Math.min(voyage.totalDays, voyage.position + steps);
  const moved = position - voyage.position;
  const reached = milestones.filter(point => point.day > voyage.position && point.day <= position);
  const coinsEarned = rule.coins;
  const elapsed = (Date.parse(date) - Date.parse(voyage.lastCheckinDate)) / 86_400_000;
  const streak = !voyage.lastCheckinDate ? 1 : elapsed === 1 ? voyage.streak + 1 : elapsed > 1 ? 1 : voyage.streak;
  const lastCheckinDate = !voyage.lastCheckinDate || date > voyage.lastCheckinDate ? date : voyage.lastCheckinDate;

  const landedType = reached.length ? 'port' : tileByDay.get(position) ?? null;
  const pendingEncounter = landedType ? createEncounter(position, landedType) : null;

  return {
    roll,
    baseRoll,
    buffUsed,
    moved,
    coinsEarned,
    milestones: reached,
    encounter: pendingEncounter,
    voyage: {
      ...voyage,
      position,
      coins: voyage.coins + coinsEarned,
      streak,
      lastCheckinDate,
      animation: 'sailing',
      nextRollBonus: 0,
      pendingEncounter,
    },
  };
}

export function resolveEncounter(voyage, choiceIndex) {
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
    voyage: {
      ...voyage,
      position,
      coins,
      nextRollBonus,
      collectedRelics: collected,
      animation: bonusSteps > 0 ? 'sailing' : 'celebrating',
      pendingEncounter: null,
    },
  };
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

export function crewReply(role, voyage, recent, intent = '') {
  const position = voyage.position;
  const next = milestones.find(point => point.day > position);
  const remaining = next ? next.day - position : 0;
  const latest = recent[0];
  const text = intent || latest?.description || '';
  const seed = `${role}:${position}:${voyage.coins}:${text}`;

  if (/累|不想|休息|躺|困|tired|rest/i.test(text)) {
    if (role === 'chef') {
      return pickVariant(seed, [
        { text: '累了就别折腾复杂菜，热汤面、鸡蛋或者顺口的外卖都算好好照顾自己。', en: 'On tired days, a warm bowl of noodles or easy takeout counts as taking care of yourself.' },
        { text: '电量见底的时候吃点温热好消化的，今晚厨房不查作业。', en: 'Warm, easy food works best when your battery is low. Kitchen is off duty tonight.' },
      ]);
    }
    if (role === 'coach') {
      return pickVariant(seed, [
        { text: '主动喊停本身就很专业。肌肉和精力都是歇出来的，今天抛锚不算偷懒。', en: 'Calling a rest day takes discipline. Recovery is where strength actually happens.' },
        { text: '体感发沉就降档，哪怕只伸个懒腰喝杯水，明天状态会好很多。', en: 'When you feel heavy, downshift. Even a stretch and water sets up a better tomorrow.' },
      ]);
    }
    return pickVariant(seed, [
      { text: '海面正好无风，抛锚歇一歇。船会稳稳停在第 ' + position + ' 格等你。', en: `Calm waters ahead. Anchor at space ${position} and take a breather.` },
      { text: '航行不是赶路比赛，今天睡个好觉比多走两格更值。', en: 'A voyage is not a race. Good rest beats forcing two extra spaces.' },
    ]);
  }

  if (role === 'chef') {
    if (/火锅|烧烤|炸鸡|奶茶|麦当劳|汉堡|披萨|外卖/i.test(text)) {
      return pickVariant(seed, [
        { text: `「${text}」听着就解馋！快乐补给也是能量，下一顿顺手配点清爽蔬菜或白开水就很平衡。`, en: `“${text}” sounds delicious! Enjoy it—pair the next meal with greens or water.` },
        { text: `暴风雨夜特批补给：「${text}」。吃开心了别有负罪感，咱们看的是整个月的节奏。`, en: `Storm-night special ration: “${text}”. Zero guilt—we look at the whole month.` },
      ]);
    }
    if (latest?.kind === 'meal' || /吃|饭|早餐|午餐|晚餐|面|沙拉|蛋|鸡/i.test(text)) {
      return pickVariant(seed, [
        { text: `收下这顿「${text}」。吃得饱又顺口，甲板灯笼都亮了一分。`, en: `Logged “${text}”. Good fuel keeps the deck lantern warm.` },
        { text: `「${text}」记进航海食谱了！这顿吃完精力感觉怎么样？`, en: `Added “${text}” to the galley log. How did your energy feel afterward?` },
      ]);
    }
    return pickVariant(seed, [
      { text: '今天吃过什么顺口的？不用算克重，随口报菜名就行。', en: 'Had anything tasty today? No need to weigh it—just name the dish.' },
      { text: '如果晚上不知道吃啥，一拳蛋白质加一份热菜永远是最稳的懒人公式。', en: 'Unsure about dinner? One palm of protein plus a warm veggie never fails.' },
    ]);
  }

  if (role === 'coach') {
    if (/跑|走|散步|骑|游|练|俯卧撑|拉伸|深蹲|核心|健身/i.test(text)) {
      return pickVariant(seed, [
        { text: `「${text}」完成得很扎实！记得喝两口水，肩颈和腿顺手拉 30 秒。`, en: `Solid work on “${text}”! Grab some water and do a quick 30-second stretch.` },
        { text: `记下了「${text}」。保持这种“做完有点爽但不透支”的强度，最容易连着坚持。`, en: `Logged “${text}”. Finishing energized rather than wrecked is the sweet spot.` },
      ]);
    }
    return pickVariant(seed, [
      { text: '今天如果想动一动又不想太累，10 分钟快走或一组拉伸就能直接掷骰起航。', en: 'Want to move without draining yourself? A 10-minute walk or stretch earns a roll.' },
      { text: `目前连续航行 ${voyage.streak} 天。记住：小步不断档，比偶尔猛练一天强十倍。`, en: `Current streak: ${voyage.streak} days. Small consistent steps beat occasional burnout.` },
    ]);
  }

  return pickVariant(seed, [
    {
      text: next
        ? `现在停在第 ${position} 格，前面 ${remaining} 格就是下一座大港。看看海图上亮着的奇遇格，挑个好风向再掷骰！`
        : '新大陆就在脚下，图鉴柜里已经攒下不少故事了，继续按你的节奏记日常吧。',
      en: next
        ? `Anchored at space ${position}, ${remaining} spaces from the next port. Check the glowing encounter tiles ahead!`
        : 'New Land reached! Keep logging stories at your own pace.',
    },
    {
      text: `船舱里现在有 ${voyage.coins} 金币、${(voyage.collectedRelics || []).length} 件航海图鉴。每一次真实小行动都在点亮海图。`,
      en: `Cargo hold: ${voyage.coins} coins and ${(voyage.collectedRelics || []).length} relics. Every small action lights up the chart.`,
    },
  ]);
}
