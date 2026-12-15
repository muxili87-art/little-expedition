// 《小小远征团》四循环核心状态与规则引擎（唯一货币：金币）
// 1. 战斗循环：大地图攻城战用金币招兵（首战体验关用声望）
// 2. 成长循环：战斗胜利随机掉卡 -> 攒够卡牌 + 金币升级士兵（受研究/王都等级上限约束）
// 3. 战略循环：占城收金币 -> 城池建设/升级（风车经济 / 堡垒军事 / 晶塔研究）
// 4. 世界循环：4 大 AI 势力每回合自主发展、互相攻伐、动态改写大陆格局

export const UNIT_DEFS = [
  {
    id: 0, key: 'infantry', name: '剑士', role: '前排均衡 · 破枪手',
    portrait: './command/hero0.png', bust: { src: '../art/continent_v2/blue_bust_0.png', size: 'cover', pos: 'center center' }, gradeBg: './command/bg_grade_0.jpg',
    goldCost: 28,
    base: { hp: 145, dmg: 19, armor: 0.14, speed: 25 },
    perLv: { hp: 24, dmg: 3.5, armor: 0.02 },
    strongVs: ['枪兵', '轻装步兵'], weakVs: ['弓手', '法师'],
    tip: '造价低、抗线稳，短兵贴身克制长枪阵。'
  },
  {
    id: 1, key: 'pike', name: '枪兵', role: '反骑专家 · 桥头防线',
    portrait: './command/hero1.png', bust: { src: '../art/continent_v2/blue_bust_1.png', size: 'cover', pos: 'center center' }, gradeBg: './command/bg_grade_1.jpg',
    goldCost: 32,
    base: { hp: 160, dmg: 22, armor: 0.18, speed: 24 },
    perLv: { hp: 28, dmg: 4.0, armor: 0.02 },
    strongVs: ['骑兵 (+65%)'], weakVs: ['剑士', '弓手'],
    tip: '长枪拒马可瞬间瓦解骑兵冲锋，守石桥利器。'
  },
  {
    id: 2, key: 'archer', name: '弓手', role: '远程压制 · 齐射箭雨',
    portrait: './command/hero2.png', bust: { src: '../art/continent_v2/blue_bust_2.png', size: 'cover', pos: 'center center' }, gradeBg: './command/bg_grade_2.jpg',
    goldCost: 34,
    base: { hp: 96, dmg: 14, armor: 0.02, speed: 21 },
    perLv: { hp: 16, dmg: 3.0, armor: 0.01 },
    strongVs: ['剑士', '枪兵'], weakVs: ['骑兵', '法师'],
    tip: '在木桥或后排持续倾泻箭雨，怕骑兵贴脸冲锋。'
  },
  {
    id: 3, key: 'cavalry', name: '骑兵', role: '高速突袭 · 切后排',
    portrait: './command/hero3.png', bust: { src: '../art/continent_v2/blue_bust_3.png', size: 'cover', pos: 'center center' }, gradeBg: './command/bg_grade_3.jpg',
    goldCost: 52,
    base: { hp: 190, dmg: 26, armor: 0.16, speed: 42 },
    perLv: { hp: 32, dmg: 5.0, armor: 0.02 },
    strongVs: ['弓手 (+55%)', '法师 (+55%)'], weakVs: ['枪兵'],
    tip: '冲锋首击自带击退与破阵伤害，专克远程脆皮。'
  },
  {
    id: 4, key: 'mage', name: '法师', role: '范围法术 · 破密集阵',
    portrait: './command/hero4.png', bust: { src: '../art/continent_v2/blue_bust_4.png', size: 'cover', pos: 'center center' }, gradeBg: './command/bg_grade_4.jpg',
    goldCost: 52,
    base: { hp: 92, dmg: 24, armor: 0.02, speed: 21 },
    perLv: { hp: 15, dmg: 4.8, armor: 0.01 },
    strongVs: ['密集步兵群', '高甲重阵'], weakVs: ['骑兵', '暗影刺客'],
    tip: '奥术弹附带范围溅射，桥头人越多威力越恐怖。'
  },
  {
    id: 5, key: 'heavy', name: '重甲骑士', role: '钢铁壁垒 · 巨剑横扫',
    portrait: './command/godot/heavy_blue.png', spriteThumb: true, bust: { src: '../art/continent_v2/blue_bust_5.png', size: 'cover', pos: 'center center' }, gradeBg: './command/bg_grade_3.jpg',
    goldCost: 62,
    base: { hp: 260, dmg: 30, armor: 0.34, speed: 18 },
    perLv: { hp: 42, dmg: 5.5, armor: 0.03 },
    strongVs: ['剑士', '枪兵', '弓手'], weakVs: ['法师', '火枪手'],
    tip: '超高护甲与重剑范围劈砍，正面推进的绝对城墙。'
  },
  {
    id: 6, key: 'gunner', name: '火枪手', role: '破甲齐射 · 爆发输出',
    portrait: './command/godot/gunner_blue.png', spriteThumb: true, bust: { src: '../art/continent_v2/blue_bust_6.png', size: 'cover', pos: 'center center' }, gradeBg: './command/bg_grade_2.jpg',
    goldCost: 46,
    base: { hp: 98, dmg: 28, armor: 0.04, speed: 20 },
    perLv: { hp: 16, dmg: 5.2, armor: 0.01 },
    strongVs: ['重甲骑士', '盾卫'], weakVs: ['暗影刺客', '骑兵'],
    tip: '火药穿透重甲，瞬间打残高甲前排。'
  },
  {
    id: 7, key: 'assassin', name: '影刃刺客', role: '极速切入 · 斩杀后排',
    portrait: './command/godot/assassin_blue.png', spriteThumb: true, bust: { src: '../art/continent_v2/blue_bust_7.png', size: 'cover', pos: 'center center' }, gradeBg: './command/bg_grade_4.jpg',
    goldCost: 50,
    base: { hp: 118, dmg: 34, armor: 0.06, speed: 38 },
    perLv: { hp: 18, dmg: 6.2, armor: 0.01 },
    strongVs: ['法师 (+65%)', '牧师', '火枪手'], weakVs: ['重甲骑士', '枪兵'],
    tip: '双匕高速突袭，专克敌方法师与治疗后排。'
  },
  {
    id: 8, key: 'priest', name: '圣光牧师', role: '群体治疗 · 持久续航',
    portrait: './command/godot/priest_blue.png', spriteThumb: true, bust: { src: '../art/continent_v2/blue_bust_8.png', size: 'cover', pos: 'center center' }, gradeBg: './command/bg_grade_1.jpg',
    goldCost: 46,
    base: { hp: 112, dmg: 14, armor: 0.05, speed: 20 },
    perLv: { hp: 20, dmg: 3.2, armor: 0.01 },
    strongVs: ['重甲骑士', '剑士'], weakVs: ['暗影刺客', '骑兵'],
    tip: '持续释放范围圣光治疗，让前排军团几乎打不死。'
  }
]

import './night-roster.js'
export const FACTION_CODEX = {
  blue: {
    key: 'blue', name: '蓝国', fullName: '蓝色王国（我方）', color: '#3b73b8',
    unlocked: true, tagline: '均衡精锐 · 攻守兼备的远征军团',
  },
  red: {
    key: 'red', name: '赤焰', fullName: '赤焰帝国', color: '#b83c2e',
    unlocked: true, tagline: '赤焰高地 · 正面推进',
    units: [
      { id: 0, name: '赤焰剑士', tag: '前排', hp: 150, dmg: 20, armor: 15, speed: 25, bust: { src: '../art/continent_v2/roster_red.jpg', size: '300% 300%', pos: '0% 0%' }, desc: '帝国主力步兵，阵型扎实、推进稳健。', counters: ['弓手', '法师'] },
      { id: 1, name: '赤焰枪兵', tag: '反骑', hp: 165, dmg: 23, armor: 18, speed: 24, bust: { src: '../art/continent_v2/roster_red.jpg', size: '300% 300%', pos: '50% 0%' }, desc: '长矛拒马克制我方骑兵冲锋。', counters: ['剑士', '弓手'] },
      { id: 2, name: '赤焰弓手', tag: '远程', hp: 98, dmg: 15, armor: 2, speed: 21, bust: { src: '../art/continent_v2/roster_red.jpg', size: '300% 300%', pos: '100% 0%' }, desc: '后排齐射持续消耗我方前排。', counters: ['骑兵', '法师'] },
      { id: 3, name: '赤焰骑兵', tag: '突袭', hp: 198, dmg: 27, armor: 16, speed: 42, bust: { src: '../art/continent_v2/roster_red.jpg', size: '300% 300%', pos: '0% 50%' }, desc: '高速冲锋撕裂我方远程阵型。', counters: ['枪兵'] },
      { id: 4, name: '赤焰法师', tag: '法术', hp: 96, dmg: 25, armor: 2, speed: 21, bust: { src: '../art/continent_v2/roster_red.jpg', size: '300% 300%', pos: '50% 50%' }, desc: '火球溅射重创桥头密集步兵。', counters: ['骑兵', '暗影刺客'] },
      { id: 5, name: '帝国重甲', tag: '重甲', hp: 275, dmg: 31, armor: 36, speed: 18, bust: { src: '../art/continent_v2/roster_red.jpg', size: '300% 300%', pos: '100% 50%' }, desc: '厚重板甲正面推进，普通弓箭难破防。', counters: ['法师', '火枪手'] },
      { id: 6, name: '帝国火枪', tag: '破甲', hp: 100, dmg: 29, armor: 4, speed: 20, bust: { src: '../art/continent_v2/roster_red.jpg', size: '300% 300%', pos: '0% 100%' }, desc: '火药齐射穿透高护甲前排。', counters: ['骑兵', '暗影刺客'] },
      { id: 7, name: '赤影刺客', tag: '刺杀', hp: 120, dmg: 34, armor: 6, speed: 38, bust: { src: '../art/continent_v2/roster_red.jpg', size: '300% 300%', pos: '50% 100%' }, desc: '极速绕后斩杀我方脆皮输出。', counters: ['重甲骑士', '枪兵'] },
      { id: 8, name: '帝国祭司', tag: '治疗', hp: 118, dmg: 14, armor: 5, speed: 20, bust: { src: '../art/continent_v2/roster_red.jpg', size: '300% 300%', pos: '100% 100%' }, desc: '持续为帝国前排回复生命。', counters: ['骑兵', '暗影刺客'] },
    ]
  },
  goblin: {
    key: 'goblin', name: '哥布林', fullName: '哥布林军团', color: '#4d8a4b',
    unlocked: true, tagline: '翠影密林 · 野猪冲阵',
    units: [
      { id: 0, name: '哥布林新兵', tag: '人海', hp: 95, dmg: 14, armor: 4, speed: 28, bust: { src: '../art/continent_v2/roster_goblin.jpg?v=3', size: '300% 300%', pos: '0% 0%' }, desc: '基础近战，数量众多、成群结队。', counters: ['法师', '剑士'] },
      { id: 1, name: '哥布林枪兵', tag: '反骑', hp: 118, dmg: 18, armor: 8, speed: 26, bust: { src: '../art/continent_v2/roster_goblin.jpg?v=3', size: '300% 300%', pos: '50% 0%' }, desc: '长柄武器专克我方骑兵冲锋。', counters: ['剑士', '弓手'] },
      { id: 2, name: '哥布林剑士', tag: '快攻', hp: 125, dmg: 21, armor: 10, speed: 29, bust: { src: '../art/continent_v2/roster_goblin.jpg?v=3', size: '300% 300%', pos: '100% 0%' }, desc: '进阶弯刀近战，攻速极快。', counters: ['弓手', '重甲骑士'] },
      { id: 3, name: '哥布林盾兵', tag: '抗线', hp: 195, dmg: 15, armor: 26, speed: 22, bust: { src: '../art/continent_v2/roster_goblin.jpg?v=3', size: '300% 300%', pos: '0% 50%' }, desc: '举大木盾高防御，保护后排同伴。', counters: ['法师', '火枪手'] },
      { id: 4, name: '哥布林射手', tag: '远程', hp: 82, dmg: 14, armor: 2, speed: 24, bust: { src: '../art/continent_v2/roster_goblin.jpg?v=3', size: '300% 300%', pos: '50% 50%' }, desc: '丛林持续箭雨骚扰。', counters: ['骑兵', '法师'] },
      { id: 5, name: '哥布林法师', tag: '法术', hp: 88, dmg: 23, armor: 2, speed: 22, bust: { src: '../art/continent_v2/roster_goblin.jpg?v=3', size: '300% 300%', pos: '100% 50%' }, desc: '紫焰水晶法杖，造成范围法术伤害。', counters: ['骑兵', '暗影刺客'] },
      { id: 6, name: '哥布林狂战', tag: '爆发', hp: 148, dmg: 32, armor: 4, speed: 32, bust: { src: '../art/continent_v2/roster_goblin.jpg?v=3', size: '300% 300%', pos: '0% 100%' }, desc: '高攻击低防御，狂暴冲锋突击。', counters: ['弓手', '枪兵'] },
      { id: 7, name: '野猪骑兵', tag: '冲锋', hp: 185, dmg: 26, armor: 14, speed: 40, bust: { src: '../art/continent_v2/roster_goblin.jpg?v=3', size: '300% 300%', pos: '50% 100%' }, desc: '驾驭铁甲野猪高速冲撞，扰乱阵线。', counters: ['枪兵'] },
      { id: 8, name: '哥布林酋长', tag: '首领', hp: 360, dmg: 38, armor: 22, speed: 21, bust: { src: '../art/continent_v2/roster_goblin.jpg?v=3', size: '300% 300%', pos: '100% 100%' }, desc: '精英首领，高生命高伤害，可召唤援军。', counters: ['法师', '火枪手', '重甲骑士'] },
    ]
  },
  undead: {
    key: 'undead', name: '亡灵', fullName: '亡灵军团', color: '#7c5d99',
    unlocked: true, tagline: '灰烬荒原 · 重甲推进', units: globalThis.nightRoster.undead
  },
  shadow: {
    key: 'shadow', name: '暗影', fullName: '暗影军团', color: '#4c4f6b',
    unlocked: true, tagline: '霜雪山口 · 快速突袭', units: globalThis.nightRoster.shadow
  }
}

// Complete 9-Unit Goblin Legion Registry (all 9 baked from official Godot scenes!)
export const GOBLIN_ROSTER = [
  { key: 'goblin_infantry',  name: '弯刀哥布林', role: '轻装冲锋' },
  { key: 'goblin_pike',      name: '长矛哥布林', role: '反骑长矛' },
  { key: 'goblin_archer',    name: '哥布林弓手', role: '丛林暗箭' },
  { key: 'goblin_cavalry',   name: '野猪骑兵',   role: '冲撞破阵' },
  { key: 'goblin_mage',      name: '哥布林萨满', role: '图腾法术' },
  { key: 'goblin_guard',     name: '哥布林盾卫', role: '木盾抗线' },
  { key: 'goblin_berserker', name: '哥布林狂战', role: '双斧狂暴' },
  { key: 'goblin_strong',    name: '巨力哥布林', role: '重锤砸地' },
  { key: 'goblin_chief',     name: '哥布林酋长', role: '战吼统帅' },
]

// Card copy requirements & Gold cost per level (Lv1白 -> Lv2绿 -> Lv3蓝 -> Lv4紫 -> Lv5橙 -> Lv6红)
export const CARD_REQ = [0, 2, 4, 6, 8, 12, 999]
export const UPGRADE_GOLD = [0, 35, 65, 110, 165, 240, 999]
export const GRADE_NAMES = ['白', '绿', '蓝', '紫', '橙', '红']

export const BUILDING_DEFS = {
  windmill: {
    name: '风车农庄', tag: '经济', cost: 45, income: 24,
    desc: '稳定产出 +24 金/回合，无防御、不加带兵上限。'
  },
  depot: {
    name: '前线兵站', tag: '补给', cost: 50, income: 10,
    desc: '远征团上限 +6 队，支持就地招兵与伤兵免费瞬愈。'
  },
  fort: {
    name: '石砌堡垒', tag: '防线', cost: 55, income: 12,
    desc: '免费守军翻倍 + 守城箭塔火枪齐射，重创偷家敌军。'
  },
  spire: {
    name: '奥术晶塔', tag: '科技', cost: 65, income: 14,
    desc: '全军兵卡等级上限 +1（最高 Lv.5），满级后可改建返 50% 金。'
  },
  watchtower: {
    name: '烽火哨塔', tag: '前哨', cost: 35, income: 12,
    desc: '基础前哨据点，可随时改建为四大主力建筑。'
  }
}

export const UNIT_UPKEEP = [2, 2, 3, 5, 5, 6, 4, 4, 4] // Per-squad per-turn gold upkeep

export function getUnitStats(uDef, lv) {
  const step = Math.max(0, lv - 1)
  return {
    hp: Math.round(uDef.base.hp + uDef.perLv.hp * step),
    dmg: Math.round((uDef.base.dmg + uDef.perLv.dmg * step) * 10) / 10,
    armor: Math.round((uDef.base.armor + uDef.perLv.armor * step) * 100),
    speed: uDef.base.speed,
    goldCost: uDef.goldCost,
    upkeep: UNIT_UPKEEP[uDef.id] || 2,
  }
}

export function createInitialGameState(cities) {
  const blueCities = cities.filter(c => c.owner === 'blue')
  const startCity = blueCities.find(c => !c.cap) || blueCities[0] || cities[0]
  // Initialize 2 building slots on Capitals, 1 slot on normal cities
  for (const c of cities) {
    if (!c.slots) {
      c.slots = c.cap ? ['depot', 'windmill'] : [c.b && BUILDING_DEFS[c.b] ? c.b : 'watchtower']
    }
  }
  return {
    turn: 1,
    gold: 135, // 唯一货币：金币
    units: UNIT_DEFS.map((u, idx) => ({
      id: u.id,
      lv: 1,
      cards: idx < 2 ? 2 : (idx < 5 ? 1 : 0),
      unlocked: idx < 5,
    })),
    // Unique Main Expedition Army stationed physically on the map!
    expedition: {
      cityId: startCity.id,
      squads: { 0: 3, 1: 2, 2: 2, 3: 1, 4: 1 }, // 9 starter squads across 5 base classes
      deckOrder: [0, 1, 2, 3, 4, 5, 6, 7, 8],   // Adjustable 9-class card deck draw order!
      wounded: {}, // Wounded squads recover after 1 turn in friendly city or instantly at Depot
      marchPlan: null, // { targetId, path: [nextId, ..., targetId] }
    },
    warAlerts: [], // [{ id, attacker, fromId, toId, turnsLeft, enemyPower }]
    factionLv: { red: 1, goblin: 1, undead: 1, shadow: 1, neutral: 1 }, // Visible continent tech evolution (Lv.1 -> Lv.6)
    eliminatedFactions: [], // Track fallen kingdoms for Mount & Blade-style exile announcements!
    log: ['蓝国远征团集结于双桥前哨，规划行军与建城统一大陆！'],
    citiesRef: cities,
  }
}

export const FACTION_FALL_LORE = {
  red:    { title: '赤焰帝国 已从 圣辉大陆 消失', desc: '赤焰的战旗在焦土废墟中倒下，帝国残部四散流亡，中部平原从此易主。' },
  goblin: { title: '哥布林军团 已从 圣辉大陆 消失', desc: '西部密林的号角归于沉寂，散落的哥布林部族逃入深山荒野，再难成军。' },
  undead: { title: '亡灵军团 已从 圣辉大陆 消失', desc: '北境霜骨王庭的幽火彻底熄灭，游荡的亡骨尘归尘土归土，极北重见天光。' },
  shadow: { title: '暗影军团 已从 圣辉大陆 消失', desc: '东山深渊的暗影裂隙轰然闭合，影之军势销声匿迹，大陆重归宁静。' },
}

export function checkNewlyEliminatedFactions(state) {
  const newlyFallen = []
  for (const fk of ['red', 'goblin', 'undead', 'shadow']) {
    if (state.eliminatedFactions.includes(fk)) continue
    const left = state.citiesRef.some(c => c.owner === fk)
    if (!left) {
      state.eliminatedFactions.push(fk)
      newlyFallen.push(fk)
    }
  }
  return newlyFallen
}

export function getCityBuildings(c) {
  if (Array.isArray(c.slots)) return c.slots
  return [c.b || 'watchtower']
}

export function getMaxUnitLevel(state) {
  let spires = 0
  for (const c of state.citiesRef) {
    if (c.owner !== 'blue') continue
    for (const bk of getCityBuildings(c)) if (bk === 'spire') spires++
  }
  return Math.min(6, 2 + spires)
}

export function getMaxExpeditionSquads(state) {
  let depots = 0
  for (const c of state.citiesRef) {
    if (c.owner !== 'blue') continue
    for (const bk of getCityBuildings(c)) if (bk === 'depot') depots++
  }
  return 30 + depots * 6
}

export function moveDeckOrder(state, unitId, delta) {
  const order = state.expedition.deckOrder || (state.expedition.deckOrder = [0,1,2,3,4,5,6,7,8])
  const idx = order.indexOf(unitId)
  if (idx < 0) return false
  const next = idx + delta
  if (next < 0 || next >= order.length) return false
  ;[order[idx], order[next]] = [order[next], order[idx]]
  return true
}

export function getTotalSquads(state) {
  return Object.values(state.expedition.squads).reduce((a, b) => a + (b || 0), 0)
}

export function getTotalWounded(state) {
  return Object.values(state.expedition.wounded).reduce((a, b) => a + (b || 0), 0)
}

export function getArmyUpkeep(state) {
  let cost = 0
  for (const [uid, cnt] of Object.entries(state.expedition.squads)) {
    cost += (UNIT_UPKEEP[+uid] || 2) * (cnt || 0)
  }
  return cost
}

// BFS Supply Line Check: returns Set of Blue city IDs connected via Blue roads to Blue Capital!
export function getSuppliedBlueCityIds(state) {
  const cap = state.citiesRef.find(c => c.owner === 'blue' && c.cap)
  const supplied = new Set()
  if (!cap) return supplied
  const q = [cap.id]
  supplied.add(cap.id)
  while (q.length) {
    const cur = q.shift()
    for (const nid of state.citiesRef[cur].neighbors) {
      if (!supplied.has(nid) && state.citiesRef[nid]?.owner === 'blue') {
        supplied.add(nid)
        q.push(nid)
      }
    }
  }
  return supplied
}

export function isCitySupplied(state, cityId) {
  return getSuppliedBlueCityIds(state).has(cityId)
}

export function getTurnGoldIncome(state) {
  const supplied = getSuppliedBlueCityIds(state)
  let total = 0
  for (const c of state.citiesRef) {
    if (c.owner !== 'blue') continue
    const baseTax = c.cap ? 22 : 10
    let bInc = 0
    for (const bk of getCityBuildings(c)) bInc += (BUILDING_DEFS[bk]?.income || 0)
    const cityGross = baseTax + bInc
    // Isolated enclaves disconnected from Capital lose 50% gold production!
    total += supplied.has(c.id) ? cityGross : Math.round(cityGross * 0.5)
  }
  return total
}

export function getNetTurnGold(state) {
  const gross = getTurnGoldIncome(state)
  const upkeep = getArmyUpkeep(state)
  return gross - upkeep
}

// BFS shortest road path from fromId -> toId (returns array excluding fromId, ending at toId)
export function findShortestPath(cities, fromId, toId) {
  if (fromId === toId) return []
  const q = [[fromId]]
  const vis = new Set([fromId])
  while (q.length) {
    const path = q.shift()
    const cur = path[path.length - 1]
    for (const nxt of (cities[cur]?.neighbors || [])) {
      if (vis.has(nxt)) continue
      const np = path.concat(nxt)
      if (nxt === toId) return np.slice(1)
      vis.add(nxt)
      q.push(np)
    }
  }
  return null
}

// Transparent Forced March gold cost: scales with distance (hops) AND army size!
export function getForcedMarchCost(state, distHops) {
  const hops = Math.max(1, distHops)
  const squads = Math.max(1, getTotalSquads(state))
  return Math.round(10 + hops * (8 + Math.floor(squads * 1.8)))
}

// Remodel building in slotIdx (50% refund of old building cost; already-upgraded unit levels NEVER downgrade!)
export function remodelCityBuilding(state, city, newKey, slotIdx = 0) {
  const bd = BUILDING_DEFS[newKey]
  if (!bd) return { ok: false, reason: '未知建筑' }
  if (!Array.isArray(city.slots)) city.slots = city.cap ? ['depot', 'windmill'] : [city.b || 'watchtower']
  const oldKey = city.slots[slotIdx]
  if (oldKey === newKey) return { ok: false, reason: '已是该建筑' }
  const refund = oldKey && BUILDING_DEFS[oldKey] ? Math.floor(BUILDING_DEFS[oldKey].cost * 0.5) : 0
  const netCost = Math.max(0, bd.cost - refund)
  if (state.gold < netCost) return { ok: false, reason: `金币不足（改建净耗 ${netCost} 金）` }
  state.gold -= netCost
  city.slots[slotIdx] = newKey
  if (!city.cap) city.b = newKey
  if (newKey === 'fort') city.tr += 12
  return { ok: true, netCost, refund, newKey }
}

export function recruitmentQuote(state, unitId) {
  const uDef = UNIT_DEFS[unitId]
  const curCity = state.citiesRef[state.expedition.cityId]
  const hasSupply = curCity && curCity.owner === 'blue' && (curCity.cap || getCityBuildings(curCity).includes('depot'))
  const cost = hasSupply ? uDef.goldCost : Math.ceil(uDef.goldCost * 1.25)
  return { cost, hasSupply }
}

// Recruit 1 entity squad into the unique Expedition Army (must be at Capital or Depot city, or costs +25% field surcharge)
export function recruitExpeditionSquad(state, unitId) {
  const uDef = UNIT_DEFS[unitId]
  const uSt = state.units[unitId]
  if (!uDef || !uSt?.unlocked) return { ok: false, reason: '兵种尚未解锁' }
  const curTotal = getTotalSquads(state)
  const maxTotal = getMaxExpeditionSquads(state)
  if (curTotal >= maxTotal) return { ok: false, reason: `远征团已满编 (${curTotal}/${maxTotal})，建前线兵站扩容` }
  const {cost, hasSupply} = recruitmentQuote(state, unitId)
  if (state.gold < cost) return { ok: false, reason: `金币不足（需 ${cost} 金）` }
  state.gold -= cost
  state.expedition.squads[unitId] = (state.expedition.squads[unitId] || 0) + 1
  return { ok: true, cost, hasSupply }
}

// Heal all wounded squads back into active duty (free at Depot/Capital, or automatic on next turn)
export function healAllWounded(state) {
  let healed = 0
  for (const [uid, cnt] of Object.entries(state.expedition.wounded)) {
    if (!cnt) continue
    state.expedition.squads[uid] = (state.expedition.squads[uid] || 0) + cnt
    healed += cnt
    state.expedition.wounded[uid] = 0
  }
  return healed
}

// After battle: survivors stay active; 55% of lost squads become wounded (dramatically softens wipeout punishment!)
export function applyBattleCasualties(state, survivorRatio = 0.72) {
  const ratio = Math.max(0.15, Math.min(1, survivorRatio))
  let lostTotal = 0, woundedTotal = 0
  for (const [uid, cnt] of Object.entries(state.expedition.squads)) {
    if (!cnt) continue
    const kept = Math.max(cnt > 0 && ratio > 0.3 ? 1 : 0, Math.round(cnt * ratio))
    const lost = Math.max(0, cnt - kept)
    const toWounded = Math.round(lost * 0.55)
    state.expedition.squads[uid] = kept
    if (toWounded > 0) {
      state.expedition.wounded[uid] = (state.expedition.wounded[uid] || 0) + toWounded
      woundedTotal += toWounded
    }
    lostTotal += lost
  }
  // Never leave player completely zeroed out: keep at least 2 starter swordsmen squads
  if (getTotalSquads(state) < 2) state.expedition.squads[0] = 2
  return { lostTotal, woundedTotal }
}

export function canUpgradeUnit(state, unitId) {
  const u = state.units[unitId]
  const maxLv = getMaxUnitLevel(state)
  if (u.lv >= 6) return { ok: false, reason: '已达最高红阶 Lv.6' }
  if (u.lv >= maxLv) return { ok: false, reason: `需建造奥术晶塔解锁 Lv.${u.lv + 1}` }
  const reqC = CARD_REQ[u.lv]
  const reqG = UPGRADE_GOLD[u.lv]
  if (u.cards < reqC) return { ok: false, reason: `卡牌不足 (${u.cards}/${reqC})` }
  if (state.gold < reqG) return { ok: false, reason: `金币不足 (需 ${reqG} 金)` }
  return { ok: true, reqC, reqG }
}

export function performUnitUpgrade(state, unitId) {
  const chk = canUpgradeUnit(state, unitId)
  if (!chk.ok) return chk
  const u = state.units[unitId]
  u.cards -= chk.reqC
  state.gold -= chk.reqG
  u.lv += 1
  if (!u.unlocked) u.unlocked = true
  return { ok: true, newLv: u.lv }
}

export const FACTION_AI_TRAITS = {
  red:    { name: '赤焰帝国', grow: 1.05, capMul: 1.10, aggro: 1.05, style: '重装推进', squadInf: 9,  squadCav: 5, squadMag: 6, armorBonus: 4,  hpPct: 0,  dmgPct: 0  },
  goblin: { name: '哥布林军团', grow: 1.35, capMul: 1.18, aggro: 1.25, style: '12人狂潮', squadInf: 12, squadCav: 7, squadMag: 8, armorBonus: 0,  hpPct: 0,  dmgPct: 0  },
  undead: { name: '亡灵军团', grow: 1.12, capMul: 1.14, aggro: 0.96, style: '亡骨高血', squadInf: 9,  squadCav: 5, squadMag: 6, armorBonus: 0,  hpPct: 12, dmgPct: 0  },
  shadow: { name: '暗影军团', grow: 1.08, capMul: 1.08, aggro: 1.18, style: '高伤奇袭', squadInf: 8,  squadCav: 6, squadMag: 6, armorBonus: 0,  hpPct: 0,  dmgPct: 12 },
  neutral:{ name: '中立守军', grow: 1.00, capMul: 1.00, aggro: 0.90, style: '地方武装', squadInf: 8,  squadCav: 4, squadMag: 5, armorBonus: 0,  hpPct: 0,  dmgPct: 0  },
}

// 100% WYSIWYG evolved unit stats (EXACT same formula used in Barracks Codex & Battlefield!)
export function getEvolvedEnemyStats(fk, unit, lv = 1) {
  const tr = FACTION_AI_TRAITS[fk] || FACTION_AI_TRAITS.neutral
  const mult = 1 + Math.max(0, lv - 1) * 0.14
  return {
    hp: Math.round(unit.hp * (1 + tr.hpPct / 100) * mult),
    dmg: Math.round(unit.dmg * (1 + tr.dmgPct / 100) * mult * 10) / 10,
    armor: Math.min(55, Math.round((unit.armor || 0) + tr.armorBonus + Math.max(0, lv - 1) * 1)),
    speed: unit.speed,
    squadSize: tr.squadInf,
  }
}

export function applyPartialSiegeDamage(state, targetCityId, squadsDefeated = 0) {
  const c = state.citiesRef[targetCityId]
  if (!c || c.owner === 'blue' || squadsDefeated <= 0) return 0
  const trDrop = Math.min(Math.max(0, c.tr - 3), squadsDefeated * 3)
  c.tr = Math.max(3, c.tr - trDrop)
  return Math.round(trDrop / 3)
}

export function getNemesisInfo(state) {
  const blueCount = state.citiesRef.filter(c => c.owner === 'blue').length
  let nemesis = null, maxScore = -1
  for (const fk of ['red', 'goblin', 'undead', 'shadow']) {
    const owned = state.citiesRef.filter(c => c.owner === fk)
    if (!owned.length) continue
    const sc = owned.length * 10 + owned.reduce((s, c) => s + c.tr, 0) * 0.25
    if (sc > maxScore) { maxScore = sc; nemesis = fk }
  }
  const unlockedBlue = state.units.filter(u => u.unlocked)
  const avgBlueLv = unlockedBlue.length
    ? unlockedBlue.reduce((s, u) => s + u.lv, 0) / unlockedBlue.length
    : 1
  return { nemesis, blueCount, avgBlueLv }
}

// Retreat from active battle incurs ~25% squad attrition (at least 2 squads when army > 3, prevents free scouting/retreat!)
export function applyRetreatPenalty(state) {
  let lost = 0, wounded = 0
  const total = getTotalSquads(state)
  let budget = Math.min(Math.max(0, total - 2), Math.max(1, Math.round(total * 0.25)))
  const keys = Object.keys(state.expedition.squads).filter(k => (state.expedition.squads[k] || 0) > 0)
  for (let pass = 0; pass < 3 && budget > 0; pass++) {
    for (const uid of keys) {
      if (budget <= 0) break
      if ((state.expedition.squads[uid] || 0) <= 0) continue
      state.expedition.squads[uid] -= 1
      budget -= 1
      if ((lost + wounded) % 2 === 0) {
        state.expedition.wounded[uid] = (state.expedition.wounded[uid] || 0) + 1
        wounded += 1
      } else {
        lost += 1
      }
    }
  }
  return { lost, wounded }
}

export const DEF_RECRUIT_COSTS = [0, 30, 75, 140]

export function getDefenseGarrisonSquads(state, cityId) {
  const c = state.citiesRef[cityId]
  // Exact match with world-map displayed garrison squads (tr / 4)
  const totalLocal = Math.max(2, Math.round((c?.tr || 12) / 4))
  const sq = [0, 0, 0, 0, 0, 0, 0, 0, 0]
  // Distribute local garrison across Swordsmen, Spearmen, Archers (and Cavalry if fort/cap)
  const hasFort = c && (c.cap || getCityBuildings(c).includes('fort'))
  for (let i = 0; i < totalLocal; i++) {
    const slot = hasFort ? [0, 1, 2, 3, 1, 2][i % 6] : [0, 1, 2, 0, 2][i % 5]
    sq[slot] += 1
  }
  // ONLY if Expedition Main Army is physically stationed in THIS city do they join the defense!
  const hasMainArmy = state.expedition.cityId === cityId
  if (hasMainArmy) {
    for (let i = 0; i < 9; i++) sq[i] += (state.expedition.squads[i] || 0)
  }
  return { sq, localCount: totalLocal, hasMainArmy }
}

export function resolveCityDefense(state, defEv, won) {
  const src = state.citiesRef[defEv.fromId]
  const dst = state.citiesRef[defEv.toId]
  if (!dst) return { lootGold: 0 }
  if (won) {
    if (src) src.tr = Math.max(6, src.tr - Math.floor(defEv.enemyPower * 0.65))
    dst.tr = Math.max(8, dst.tr - Math.floor(defEv.enemyPower * (defEv.hadFort ? 0.18 : 0.30)))
    const lootGold = 32
    state.gold += lootGold
    return { lootGold, won: true }
  } else {
    dst.owner = defEv.attacker
    dst.tr = Math.max(8, Math.floor(defEv.enemyPower * 0.62))
    if (state.expedition.cityId === dst.id) {
      const cap = state.citiesRef.find(x => x.owner === 'blue' && x.cap) || state.citiesRef.find(x => x.owner === 'blue')
      if (cap) state.expedition.cityId = cap.id
    }
    return { lootGold: 0, won: false }
  }
}

// Random card drops + loot gold after winning a battle!
export function rollVictoryRewards(state, targetCity, usedMilitia = false) {
  const rawGold = (targetCity?.cap ? 85 : 42) + Math.floor(Math.random() * 18)
  const lootGold = usedMilitia ? Math.round(rawGold * 0.8) : rawGold
  const drops = []
  const dropCount = targetCity?.cap ? 4 : 3
  for (let i = 0; i < dropCount; i++) {
    const uid = Math.floor(Math.random() * UNIT_DEFS.length)
    state.units[uid].cards += 1
    if (state.units[uid].cards >= 1) state.units[uid].unlocked = true
    const existing = drops.find(d => d.id === uid)
    if (existing) existing.count += 1
    else drops.push({ id: uid, count: 1 })
  }
  state.gold += lootGold
  return { lootGold, drops, usedMilitia }
}

// World Loop: Net Gold (Tax - Upkeep), Wounded Recovery, Expedition Auto-March, War Alerts & Fortress Attrition!
export function stepWorldTurn(state) {
  state.turn += 1
  const gross = getTurnGoldIncome(state)
  const upkeep = getArmyUpkeep(state)
  const net = gross - upkeep
  // Soft floor protection: never drop below 0 gold (avoids dead-loop bankruptcy!)
  state.gold = Math.max(0, state.gold + net)

  // Recover wounded squads if Expedition is stationed in a Blue city
  const expCity = state.citiesRef[state.expedition.cityId]
  let healed = 0
  if (expCity && expCity.owner === 'blue' && getTotalWounded(state) > 0) {
    healed = healAllWounded(state)
  }

  // Advance Regular March Plan by 1 road hop!
  let arrivedEnemyCityId = null
  let marchStep = null
  if (state.expedition.marchPlan && state.expedition.marchPlan.path.length > 0) {
    const fromId = state.expedition.cityId
    const nextId = state.expedition.marchPlan.path.shift()
    const nextCity = state.citiesRef[nextId]
    marchStep = { fromId, toId: nextId }
    if (nextCity.owner === 'blue') {
      state.expedition.cityId = nextId
      if (state.expedition.marchPlan.path.length === 0) state.expedition.marchPlan = null
    } else {
      // Arrived at enemy/neutral target city -> trigger campaign battle!
      arrivedEnemyCityId = nextId
      state.expedition.marchPlan = null
    }
  }

  // Blue garrisons: supplied cities recover; isolated enclaves (no road to Capital) suffer -20% garrison attrition!
  const suppliedIds = getSuppliedBlueCityIds(state)
  let isolatedCount = 0
  for (const c of state.citiesRef) {
    if (c.owner === 'blue') {
      if (!suppliedIds.has(c.id)) {
        isolatedCount++
        const loss = Math.max(1, Math.round(c.tr * 0.2))
        c.tr = Math.max(2, c.tr - loss)
      } else {
        const hasFort = getCityBuildings(c).includes('fort')
        const capMax = c.cap ? 52 : (hasFort ? 44 : 24)
        c.tr = Math.min(capMax, c.tr + (hasFort ? 5 : 2))
      }
    }
  }

  // Step existing War Alerts targeting Blue cities -> queue for interactive player City Defense!
  const alertEvents = []
  const pendingDefenses = []
  for (let i = state.warAlerts.length - 1; i >= 0; i--) {
    const al = state.warAlerts[i]
    const src = state.citiesRef[al.fromId]
    const dst = state.citiesRef[al.toId]
    if (!src || !dst || src.owner !== al.attacker || dst.owner !== 'blue') {
      state.warAlerts.splice(i, 1)
      continue
    }
    al.turnsLeft -= 1
    if (al.turnsLeft <= 0) {
      const hasFort = getCityBuildings(dst).includes('fort')
      pendingDefenses.push({
        fromId: al.fromId, toId: al.toId, attacker: al.attacker,
        enemyPower: al.enemyPower, dstName: dst.name, hadFort: hasFort
      })
      state.warAlerts.splice(i, 1)
    }
  }

  // 4 AI Factions evolve organically + Visible Tech Level + Rational Strategic Frontline Redeployment!
  const aiFactions = ['red', 'goblin', 'undead', 'shadow']
  const aiEvents = [...alertEvents]
  if (!state.factionLv) state.factionLv = { red: 1, goblin: 1, undead: 1, shadow: 1, neutral: 1 }
  const { nemesis, blueCount, avgBlueLv } = getNemesisInfo(state)
  let nemesisAlert = null

  for (const fac of aiFactions) {
    const owned = state.citiesRef.filter(c => c.owner === fac)
    if (!owned.length) continue
    const trait = FACTION_AI_TRAITS[fac] || FACTION_AI_TRAITS.red
    const isNem = fac === nemesis

    // Organic Faction Tech Evolution (visible directly in Barracks Codex!)
    const baseTargetLv = Math.min(6, 1 + Math.floor(state.turn / 6) + (owned.length >= 7 ? 1 : 0))
    const nemTargetLv = (isNem && blueCount >= 5) ? Math.min(6, Math.max(baseTargetLv, Math.round(avgBlueLv))) : baseTargetLv
    if (nemTargetLv > (state.factionLv[fac] || 1)) {
      state.factionLv[fac] = nemTargetLv
      nemesisAlert = `${trait.name} 军事科技演进至 Lv.${nemTargetLv}（图鉴已同步最新战力）！`
    }

    for (const c of owned) {
      const capMax = Math.round((c.cap ? 52 : (c.b === 'fort' ? 38 : 26)) * trait.capMul)
      const baseGrow = (c.cap ? 4.2 : 2.2) * trait.grow
      c.tr = Math.min(capMax, c.tr + Math.max(2, Math.round(baseGrow)))
    }

    // Rational Strategic Redeployment: Nemesis shifts surplus troops from safe rear cities to border cities facing Blue!
    if (isNem && blueCount >= 4 && state.turn % 3 === 0) {
      const frontCities = owned.filter(c => c.neighbors.some(nid => state.citiesRef[nid]?.owner === 'blue'))
      const rearCities = owned.filter(c => !frontCities.includes(c) && c.tr > 14)
      if (frontCities.length && rearCities.length) {
        const donor = rearCities[0], recv = frontCities[0]
        const transfer = Math.min(9, Math.floor(donor.tr * 0.35))
        donor.tr -= transfer
        recv.tr = Math.min(54, recv.tr + transfer)
        if (!nemesisAlert) nemesisAlert = `宿敌【${trait.name}】调遣后方精锐驰援前线【${recv.name}】！`
      }
    }

    let bestMove = null, bestScore = -999
    for (const src of owned) {
      if (src.tr < (fac === 'goblin' ? 14 : 16)) continue
      for (const nid of src.neighbors) {
        const dst = state.citiesRef[nid]
        if (dst.owner === fac) continue
        if (dst.owner === 'blue' && dst.cap && state.turn < 5) continue
        if (dst.owner === 'blue' && state.warAlerts.some(a => a.toId === dst.id)) continue
        const adv = src.tr - dst.tr
        const neutralBonus = dst.owner === 'neutral' ? 8 : 0
        const traitBias = fac === 'shadow' ? Math.max(0, 22 - dst.tr) * 0.6 : (isNem && dst.owner === 'blue' ? 4 : 0)
        const score = adv * trait.aggro + neutralBonus + traitBias + Math.random() * 6
        if (score > bestScore && adv > -3) {
          bestScore = score
          bestMove = { src, dst }
        }
      }
    }
    if (bestMove) {
      const { src, dst } = bestMove
      if (dst.owner === 'blue') {
        const enemyPower = Math.max(15, Math.floor(src.tr * 0.80))
        // Flow safety valve: when player has <= 2 cities, always give 2 turns warning!
        const warnTurns = (state.turn <= 3 || blueCount <= 2) ? 2 : (fac === 'shadow' || fac === 'goblin' ? 1 : 2)
        state.warAlerts.push({
          id: `${state.turn}-${fac}-${dst.id}`,
          attacker: fac, fromId: src.id, toId: dst.id,
          turnsLeft: warnTurns,
          enemyPower, dstName: dst.name
        })
      } else {
        const atkPower = Math.floor(src.tr * (0.65 * trait.aggro))
        src.tr = Math.max(6, src.tr - Math.floor(atkPower * 0.48))
        const won = atkPower + Math.random() * 6 >= dst.tr
        if (won) {
          dst.owner = fac
          // Undead raises fallen defenders after winning!
          const bonus = fac === 'undead' ? 5 : 0
          dst.tr = Math.max(10, Math.floor(atkPower * 0.72) + bonus)
          if (dst.b === 'camp') dst.b = Math.random() < 0.5 ? 'fort' : 'watchtower'
        } else {
          dst.tr = Math.max(5, dst.tr - Math.floor(atkPower * 0.55))
        }
        aiEvents.push({ fromId: src.id, toId: dst.id, attacker: fac, won, dstName: dst.name })
      }
    }
  }

  return { income: gross, upkeep, net, healed, marchStep, arrivedEnemyCityId, aiEvents, nemesisAlert, pendingDefenses, isolatedCount }
}
