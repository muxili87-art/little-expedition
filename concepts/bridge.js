// Combat Game-Feel V1:
// - Official Godot 8x4 baked sheets including new Cavalry 'down' animation
// - +15% unit scale, rich double-layer contact shadows, crisp faction contrast
// - Cohesive 3x3 / 3x2 squad formation marching (auto-narrows on Stone vs Wood bridges)
// - 5-class distinct painterly procedural attack VFX (slash arc, pike thrust, arrow volley, cavalry dust/charge, mage shards)
// - Living environment (water-masked river shimmer, camp smoke, slow cloud shadow, breeze leaves, castle gate debris/fire)
// - 2.5s Castle Siege Climax & Capture Finale (camera focus + gate breach + rising Blue banner, tap to skip)
const canvas = $('canvas'), ctx = canvas.getContext('2d')
ctx.scale(3, 3)

const CELL = 160, FRAMES = 8, FOOT_Y = 0.9
const JOB_KEYS = ['infantry', 'pike', 'archer', 'cavalry', 'mage', 'heavy', 'gunner', 'assassin', 'priest']
const GOBLIN_JOB_KEYS = ['goblin_infantry', 'goblin_pike', 'goblin_archer', 'goblin_cavalry', 'goblin_mage', 'goblin_guard', 'goblin_berserker', 'goblin_strong', 'goblin_chief']
const enemyFaction = new URLSearchParams(location.search).get('enemyFaction') || 'red'
const isFortBattle = new URLSearchParams(location.search).get('fort') === '1'
const mission = new URLSearchParams(location.search)
const campaignMode = mission.get('mode') === 'campaign'
const terrain = campaignMode ? window.frontiers?.[Number(mission.get('region'))] || {} : {}
const defenderTower = !campaignMode || isFortBattle || mission.get('outpost') === '1'
const enemySquads = Math.max(2, parseInt(new URLSearchParams(location.search).get('enemySquads') || '5', 10))
const enemyLv = Math.max(1, Math.min(6, parseInt(mission.get('enemyLv') || '1', 10)))
const battleIsDefense = mission.get('defense') === '1'
// Real Sandbox Garrison Pool: map city's exact squad count = opening 2 squads + remaining reinforcement squads!
const defenseWavesTotal = Math.max(2, enemySquads - 1)
const siegeWavesTotal = Math.max(1, enemySquads - 2)
let defenseWavesSpawned = 0
let siegeWavesSpawned = 0
// ONLY standalone Interest Card trial (!campaignMode) has the Royal Cavalry rescue — NEVER in regular campaign!
const isFirstBattle = !campaignMode
// 100% WYSIWYG Faction Identities (EXACT match with Barracks Codex — ZERO hidden arbitrary multipliers!)
const FACTION_BATTLE_TRAITS = {
  red:     { hp: 1.00, dmg: 1.00, armorBonus: 0.04, speedMul: 1.00, inf: 9,  cav: 5, mag: 6 },
  goblin:  { hp: 1.00, dmg: 1.00, armorBonus: 0.00, speedMul: 1.10, inf: 12, cav: 7, mag: 8 },
  undead:  { hp: 1.12, dmg: 1.00, armorBonus: 0.00, speedMul: 0.96, inf: 9,  cav: 5, mag: 6 },
  shadow:  { hp: 1.00, dmg: 1.12, armorBonus: 0.00, speedMul: 1.08, inf: 8,  cav: 6, mag: 6 },
  neutral: { hp: 1.00, dmg: 1.00, armorBonus: 0.00, speedMul: 1.00, inf: 8,  cav: 4, mag: 5 },
}
const activeEnemyTrait = FACTION_BATTLE_TRAITS[enemyFaction] || FACTION_BATTLE_TRAITS.neutral
const enemyLvMult = 1 + (enemyLv - 1) * 0.14
let cavalryRescueTriggered = false
const siegeSmokeImg = new Image()
siegeSmokeImg.src = '../art/vfx/vfx_siege_smoke_4x4.png?v=1'
let fortCdRed = 2.4, fortCdBlue = 2.2, fortToggle = 0
let totalBlueSpawned = 0

window.getBlueSurvivorRatio = () => {
  const alive = troops.filter(u => u.alive && u.side === 0).length
  if (totalBlueSpawned <= 0) return 0.78
  return Math.max(0.20, Math.min(1.0, alive / Math.max(12, totalBlueSpawned)))
}
window.getBattleStats = () => ({
  killed: killedCount,
  elapsed: Math.max(1, Math.round(elapsed)),
  deployed: totalBlueSpawned,
  survivorPct: Math.round(window.getBlueSurvivorRatio() * 100),
  enemySquadsDefeated: Math.floor(killedCount / Math.max(6, activeEnemyTrait.inf)),
})
const nightUnits = window.nightRoster?.[enemyFaction]
const nightImages = nightUnits?.map(unit=>{
  const im=new Image()
  im.src='command/godot/'+unit.skin+'.png'
  return im
})
const sheets = [0, 1].map(side => {
  return JOB_KEYS.map((k, job) => {
    if (side === 1 && nightUnits) {
      const idx = nightUnits.findIndex(u => u.id === job)
      if (idx >= 0) return nightImages[idx]
      const slotIdx = nightUnits.findIndex(u => u.slot === (job % 5))
      return nightImages[Math.max(0, slotIdx)]
    }
    const im = new Image()
    if (side === 1 && enemyFaction === 'goblin') {
      im.src = `command/godot/${GOBLIN_JOB_KEYS[job] || 'goblin_infantry'}.png?v=1`
    } else {
      const sname = side === 0 ? 'blue' : 'red'
      im.src = `command/godot/${k}_${sname}.png?v=cavdown1`
    }
    return im
  })
})
const FACTION_FLAG_MAP = {
  blue: '../art/hud_v6/flags/flag_blue.png',
  red: '../art/hud_v6/flags/flag_red.png',
  goblin: '../art/hud_v6/flags/flag_goblin.png',
  undead: '../art/hud_v6/flags/flag_undead.png',
  shadow: '../art/hud_v6/flags/flag_shadow.png',
}
const bridgeFlags = [0, 1].map(side => {
  const im = new Image()
  im.src = side === 0 ? FACTION_FLAG_MAP.blue : (FACTION_FLAG_MAP[enemyFaction] || FACTION_FLAG_MAP.red)
  return im
})
const vfxSheets = [
  'command/vfx_flipbook_4x4.png?v=1',
  'command/vfx_flipbook_classes2_4x4.png?v=1',
  'command/vfx_flipbook_support_4x4.png?v=1',
].map(src => { const im = new Image(); im.src = src; return im })

// Pre-bake Red-Faction tinted VFX sheets ONCE on load so render loop uses ZERO ctx.filter (silky 60fps!)
const vfxSheetsRed = [null, null, null]
vfxSheets.forEach((im, idx) => {
  im.addEventListener('load', () => {
    const oc = document.createElement('canvas')
    oc.width = im.width; oc.height = im.height
    const octx = oc.getContext('2d')
    // Row-by-row crimson/ember tint baked once into offscreen canvas
    for (let r = 0; r < 4; r++) {
      octx.save()
      if (idx === 0 && r === 2) octx.filter = 'hue-rotate(158deg) saturate(1.55) brightness(1.05)'
      else if (idx === 0 && r === 1) octx.filter = 'sepia(1) hue-rotate(-48deg) saturate(3.4) brightness(1.05)'
      else octx.filter = 'hue-rotate(-32deg) saturate(1.75)'
      octx.drawImage(im, 0, r * 256, 1024, 256, 0, r * 256, 1024, 256)
      octx.restore()
    }
    vfxSheetsRed[idx] = oc
  })
})

let flipFx = [] // { sh, row, x, y, sz, ang, side, age, life }
function spawnFlip(sh, row, x, y, sz, life = 0.28, ang = 0, side = 0) {
  if (flipFx.length > 36) flipFx.shift()
  flipFx.push({ sh, row, x, y, sz, ang, side, age: 0, life })
}
window.GODOT_SHEETS = sheets
window.GODOT_JOB_KEYS = JOB_KEYS

// ZERO ctx.filter in drawPose -> eliminates 100+ offscreen filter flushes per frame!
function drawPose(actor, row, col, size, x, y, opacity = 1) {
  const im = (actor.side === 1 && actor.skinId != null && nightImages?.[actor.skinId]) || sheets[actor.side][actor.job] || sheets[actor.side][0]
  size *= (actor.side === 1 && actor.skinId != null && nightUnits?.[actor.skinId]?.scale) || 1
  if (!im.naturalWidth) return
  ctx.save()
  ctx.globalAlpha = opacity
  ctx.translate(x, y)
  if (actor.facing < 0) ctx.scale(-1, 1)
  ctx.drawImage(im, col * CELL, row * CELL, CELL, CELL, -size * 0.5, -size * FOOT_Y, size, size)
  if (actor.hitFlash > 0.06) {
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = opacity * 0.36
    ctx.drawImage(im, col * CELL, row * CELL, CELL, CELL, -size * 0.5, -size * FOOT_Y, size, size)
  }
  ctx.restore()
}

// Tuned from Workbench: scaleMul = 1.20
const drawSize = u => u.size * 1.20 * (0.90 + Math.max(0, Math.min(1, (u.y - 115) / 220)) * 0.14) * 0.88 * (u.scaleJit || 1)

// Full 9-class battle stats synced with Godot sheets & Barracks!
const UNIT_STATS = [
  { name: '剑士',     hp: 185, dmg: 15, armor: 0.18, range: 17, speed: 25, cd: 0.96, kind: 'melee',    size: 22, trait: '均衡前排 · 稳固推线' },
  { name: '枪兵',     hp: 175, dmg: 14, armor: 0.15, range: 22, speed: 24, cd: 0.98, kind: 'pike',     size: 23, trait: '克制骑兵 (×1.65伤害)' },
  { name: '弓手',     hp: 96,  dmg: 13, armor: 0.00, range: 78, speed: 21, cd: 1.16, kind: 'arrow',    size: 22, trait: '齐射箭雨 · 桥头压制' },
  { name: '骑兵',     hp: 255, dmg: 23, armor: 0.15, range: 20, speed: 42, cd: 0.94, kind: 'rider',    size: 31, trait: '马蹄扬尘 · 冲锋击退' },
  { name: '法师',     hp: 108, dmg: 22, armor: 0.00, range: 75, speed: 21, cd: 1.38, kind: 'arcane',   size: 22, trait: '奥术冰爆 · 无视护甲' },
  { name: '重甲骑士', hp: 310, dmg: 24, armor: 0.36, range: 20, speed: 18, cd: 1.12, kind: 'heavy',    size: 27, trait: '钢铁壁垒 · 巨剑横扫' },
  { name: '火枪手',   hp: 102, dmg: 26, armor: 0.04, range: 82, speed: 20, cd: 1.28, kind: 'gunner',   size: 22, trait: '火药破甲 · 穿透重甲' },
  { name: '影刃刺客', hp: 128, dmg: 29, armor: 0.06, range: 18, speed: 39, cd: 0.78, kind: 'assassin', size: 22, trait: '极速突袭 · 斩杀后排' },
  { name: '圣光牧师', hp: 118, dmg: 13, armor: 0.05, range: 76, speed: 20, cd: 1.32, kind: 'priest',   size: 22, trait: '圣光涌动 · 群体治疗' },
]
window.UNIT_STATS = UNIT_STATS

// 7 Pixel-Calibrated Biome Lane Topologies (measured on 260x462 logical canvas grid!)
const BIOME_PATHS = {
  bridge: [
    [[72, 344], [108, 300], [66, 260], [64, 208], [94, 166], [134, 150], [156, 114]],
    [[72, 344], [122, 304], [156, 275], [182, 232], [202, 204], [192, 162], [156, 114]]
  ],
  goblin: [
    [[84, 368], [92, 332], [58, 304], [26, 260], [34, 214], [52, 166], [96, 134], [142, 92]],
    [[84, 368], [136, 354], [186, 332], [202, 290], [228, 250], [228, 200], [186, 152], [142, 92]]
  ],
  red: [
    [[86, 368], [110, 326], [46, 290], [26, 240], [42, 186], [92, 154], [152, 108]],
    [[86, 368], [132, 326], [198, 294], [228, 244], [218, 190], [184, 150], [152, 108]]
  ],
  undead: [
    [[116, 366], [90, 336], [62, 290], [92, 256], [138, 224], [182, 190], [158, 150], [156, 110]],
    [[116, 366], [164, 342], [196, 304], [216, 260], [234, 212], [218, 166], [156, 110]]
  ],
  shadow: [
    [[84, 368], [62, 326], [42, 272], [38, 214], [76, 174], [116, 146], [154, 106]],
    [[84, 368], [98, 324], [74, 276], [122, 242], [176, 206], [168, 156], [154, 106]]
  ],
  harbor: [
    [[86, 368], [76, 324], [52, 270], [42, 220], [72, 174], [116, 144], [150, 114]],
    [[86, 368], [154, 346], [202, 316], [224, 272], [230, 222], [220, 176], [176, 146], [150, 114]]
  ],
  defense: [
    [[78, 344], [96, 314], [116, 282], [126, 248], [90, 226], [52, 198], [56, 168], [106, 134], [142, 102]],
    [[78, 344], [96, 314], [116, 282], [126, 248], [176, 232], [210, 200], [194, 162], [156, 134], [142, 102]]
  ]
}
const BIOME_WIDTHS = {
  bridge:  [15, 11],
  goblin:  [14, 9],
  red:     [14, 14],
  undead:  [12, 8],
  shadow:  [9, 13],
  harbor:  [14, 8],
  defense: [10.5, 10.5],
}
const activeBiomeKey = window._battleBiomeKey || 'bridge'
const paths = BIOME_PATHS[activeBiomeKey] || BIOME_PATHS.bridge
const laneWidths = BIOME_WIDTHS[activeBiomeKey] || [14, 11]

const CASTLE_POS = [
  { x: paths[0][0][0], y: paths[0][0][1] },
  { x: paths[0][paths[0].length - 1][0], y: paths[0][paths[0].length - 1][1] }
]

const BRIDGES = [
  { lane: 0, name: '石桥', x: 72,  y: 198, prog: 0, owner: -1 },
  { lane: 1, name: '木桥', x: 188, y: 224, prog: 0, owner: -1 }
]

// Water-only river clipping polygons (never overlap bridge decks!)
const RIVER_WATER_POLYS = [
  [[0, 146], [56, 168], [32, 204], [0, 192]],
  [[96, 178], [166, 204], [148, 248], [76, 222]],
  [[212, 226], [260, 244], [260, 294], [194, 266]],
]

let squads = []
let nextSquadId = 1
let troops = []
let corpses = []
let shots = []
let sparks = []
let slashes = []   // Swordsman curved arcs & Spearman linear thrusts
let dustPuffs = [] // Marching / cavalry hoof dust & gate breach smoke
let debris = []    // Castle gate wood/stone chips
let floaters = []
let smokePuffs = []
let leaves = Array.from({ length: 6 }, () => ({
  x: Math.random() * 260, y: 70 + Math.random() * 300,
  vx: 6 + Math.random() * 5, vy: 1.8 + Math.random() * 2.5,
  ph: Math.random() * 6.28
}))

let redCastleHp = 1150, redCastleMax = 1150
let blueCastleHp = 1000, blueCastleMax = 1000
let battleOver = false
let battlePaused = false
let elapsed = 0, prev = 0
let enemyWaveTimer = 6.5
let telegraph = null
let waveIdx = 0
let killedCount = 0
let trauma = 0

// Camera state (restrained: slight deploy pull-out, smooth siege climax zoom-in!)
const cam = { zoom: 1, targetZoom: 1, x: 130, y: 231, targetX: 130, targetY: 231 }
let deployPulseT = 0

// 2.5-second Castle Siege Climax & Capture Finale
let finale = null // { active, t, won, flagY, done }

function addTrauma(v) { trauma = Math.min(1, trauma + v) }

function addFloater(x, y, text, color = '#ffe57a') {
  if (floaters.length > 12) floaters.shift()
  floaters.push({ x, y, text, color, age: 0, life: 0.85 })
}

function pathPoint(lane, prog) {
  const pts = paths[lane]
  const maxI = pts.length - 1
  const clamped = Math.max(0, Math.min(maxI, prog))
  const k = Math.min(maxI - 1, Math.floor(clamped))
  const v = clamped - k
  const p = pts[k], q = pts[k + 1]
  const dx = q[0] - p[0], dy = q[1] - p[1]
  const len = Math.hypot(dx, dy) || 1
  return {
    x: p[0] + dx * v,
    y: p[1] + dy * v,
    dx, dy,
    nx: -dy / len, // perpendicular right vector for clean 3x3 rank offsets!
    ny: dx / len
  }
}

function isOnBridge(u) {
  if (activeBiomeKey === 'defense') return u.y >= 274 && u.y <= 348
  return u.lane === 0 ? (u.y >= 172 && u.y <= 228) : (u.y >= 202 && u.y <= 254)
}

// Universal polyline corridor clamp: GUARANTEES soldiers NEVER step off-road into lava, water, or cliffs on ANY map!
function followBridge(u) {
  const pts = paths[u.lane] || paths[0]
  const halfW = laneWidths[u.lane] || 12
  let bestD2 = Infinity, cx = u.x, cy = u.y
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], ay = pts[i][1]
    const bx = pts[i + 1][0], by = pts[i + 1][1]
    const dx = bx - ax, dy = by - ay
    const len2 = dx * dx + dy * dy || 1
    const t = Math.max(0, Math.min(1, ((u.x - ax) * dx + (u.y - ay) * dy) / len2))
    const px = ax + dx * t, py = ay + dy * t
    const d2 = (u.x - px) ** 2 + (u.y - py) ** 2
    if (d2 < bestD2) { bestD2 = d2; cx = px; cy = py }
  }
  const d = Math.sqrt(bestD2)
  if (d > halfW && d > 0.001) {
    u.x = cx + ((u.x - cx) / d) * halfW
    u.y = cy + ((u.y - cy) / d) * halfW
  }
}

function squad(side, lane, job, n, at, isMilitia = false) {
  const base = UNIT_STATS[job] || UNIT_STATS[0]
  const ranged = base.kind === 'arrow' || base.kind === 'arcane' || base.kind === 'gunner' || base.kind === 'priest'
  const damage = ranged ? terrain[base.kind === 'arcane' ? 'arcane' : 'arrow'] : job < 2 ? terrain.melee : 1
  const eTrait = side === 1 ? activeEnemyTrait : { hp: 1, dmg: 1, armorBonus: 0, speedMul: 1 }
  const eScale = side === 1 ? enemyLvMult : 1.0
  const mHp = isMilitia ? 0.68 : 1.0
  const mDmg = isMilitia ? 0.76 : 1.0
  const st = {
    ...base,
    hp: base.hp * eTrait.hp * eScale * mHp,
    dmg: base.dmg * (damage || 1) * eTrait.dmg * eScale * mDmg,
    armor: isMilitia ? 0.04 : Math.min(0.55, base.armor + (side === 1 ? (eTrait.armorBonus + (enemyLv - 1) * 0.01) : 0)),
    speed: base.speed * (eTrait.speedMul || 1) * (job === 3 ? terrain.rider || 1 : 1),
    range: base.range * (ranged ? terrain.range || 1 : 1)
  }
  const gRank = (side === 0 && typeof rank === 'function') ? rank(st.name) : 0
  const mult = 1 + gRank * 0.14
  const maxI = paths[lane].length - 1
  const baseProg = side === 0 ? 0.08 : (maxI - 0.08)

  // Clean 3x3 formation (3x2 for Cavalry, auto-narrows on Wood Bridge!)
  const cols = job === 3 ? Math.min(3, n) : (lane === 1 ? Math.min(2, n) : Math.min(3, n))
  const variants = side===1 && nightUnits ? nightUnits.filter(u=>u.slot===job) : null
  const sqId = nextSquadId++
  const sq = { id: sqId, side, lane, job, prog: baseProg, speed: st.speed }
  squads.push(sq)
  if (side === 0) totalBlueSpawned += n

  if (side === 0 && elapsed > 0.2) {
    deployPulseT = 0.55
    // Subtle marching dust burst at Blue Gate on deploy
    for (let d = 0; d < 6; d++) {
      dustPuffs.push({
        x: 72 + (Math.random() - 0.5) * 24, y: 342 + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 10, vy: -8 - Math.random() * 8,
        r: 2.5 + Math.random() * 2.5, age: 0, life: 0.55
      })
    }
  }

  for (let i = 0; i < n; i++) {
    const rIdx = Math.floor(i / cols)
    const cIdx = i % cols
    const rowCols = Math.min(cols, n - rIdx * cols)
    const colSlot = cIdx - (rowCols - 1) * 0.5
    const latStep = job === 3 ? 13.5 : (lane === 1 ? 8.5 : 9.8)
    const progOff = rIdx * (job === 3 ? 0.22 : 0.17)
    const myProg = Math.max(0, Math.min(maxI, baseProg + (side === 0 ? -progOff : progOff)))
    const pt = pathPoint(lane, myProg)

    const unit = variants?.[i % variants.length]
    const stats = unit ? {...st, hp:unit.hp, dmg:unit.dmg*(damage||1), armor:unit.armor/100,
      speed:unit.speed*(st.speed/base.speed), size:job===3 && enemyFaction==='shadow'?23:st.size} : st
    troops.push({
      squadId: sqId, skinId:unit?.id,
      side, lane, job,
      rIdx, colSlot, latStep, progOff,
      phase: i * 0.73 + Math.random() * 0.8,
      swing: 0,
      prog: myProg,
      delay: Math.max(0, (at || elapsed) - elapsed) + rIdx * 0.20,
      x: pt.x + pt.nx * colSlot * latStep,
      y: pt.y + pt.ny * colSlot * latStep,
      hp: stats.hp * mult,
      maxHp: stats.hp * mult,
      dmg: stats.dmg * mult,
      armor: stats.armor,
      range: stats.range,
      speed: stats.speed * (0.97 + Math.random() * 0.06),
      scaleJit: 0.97 + Math.random() * 0.06,
      cd: Math.random() * 0.30,
      cdMax: stats.cd,
      kind: stats.kind,
      size: stats.size,
      facing: side === 0 ? 1 : -1,
      flipCd: 0, vx: 0, vy: 0,
      animRow: 1,
      animFrame: Math.random() * 8,
      atkVis: 0,
      hitFlash: 0,
      slowT: 0,
      runTime: 0,
      chargeReady: job === 3,
      alive: true
    })
  }
}

function triggerSiegeFinale(won) {
  if (battleOver) return
  battleOver = true
  if (!won) {
    if (typeof window.onBattleEnd === 'function') window.onBattleEnd(false, { elapsed, killed: killedCount })
    return
  }
  finale = { active: true, t: 0, won: true, done: false }
  addTrauma(0.45)
  // Hand-drawn Siege Gate Breach Flipbook Explosion!
  spawnFlip(2, 1, 156, 104, 58, 0.56, 0)
  spawnFlip(2, 1, 146, 110, 42, 0.50, 0.2)
  addFloater(156, 86, '城门告破！', '#ffe67a')
}

// Allow tapping canvas during the 2.5s finale to skip straight to reward fan
canvas.addEventListener('pointerdown', () => {
  if (finale && finale.active && !finale.done && finale.t > 0.35) {
    finale.done = true
    finale.active = false
    if (typeof window.onBattleEnd === 'function') window.onBattleEnd(true, { elapsed, killed: killedCount })
  }
})

function resetBattle() {
  totalBlueSpawned = 0
  fortCdRed = 2.4; fortCdBlue = 2.2; fortToggle = 0
  squads = []; troops = []; corpses = []; shots = []; sparks = []; slashes = []; flipFx = []
  dustPuffs = []; debris = []; floaters = []; smokePuffs = []
  redCastleHp = redCastleMax
  blueCastleHp = blueCastleMax
  battleOver = false
  battlePaused = false
  finale = null
  elapsed = 0
  enemyWaveTimer = 6.5
  telegraph = null
  waveIdx = 0
  defenseWavesSpawned = 0
  siegeWavesSpawned = 0
  totalBlueSpawned = 0
  killedCount = 0
  trauma = 0
  cam.zoom = cam.targetZoom = 1
  cam.x = cam.targetX = 130
  cam.y = cam.targetY = 231
  for (const b of BRIDGES) { b.prog = 0; b.owner = -1 }
  window.manaRateMult = 1.0

  // Balanced 9-man (3x3) opening formations!
  const initBlue = [
    [0, 0, 9, 2.30], [0, 2, 6, 1.35],
    [1, 1, 9, 2.20], [1, 3, 4, 1.10]
  ]
  const initRed = [
    [0, 0, 9, 3.70], [0, 2, 6, 4.60],
    [1, 1, 9, 3.80], [1, 4, 5, 4.80]
  ]
  for (const [lane, job, n, prog] of initBlue) {
    const before = troops.length
    squad(0, lane, job, n, 0)
    const sq = squads[squads.length - 1]
    sq.prog = prog
    for (let i = before; i < troops.length; i++) {
      const u = troops[i]; u.delay = 0
      u.prog = Math.max(0, prog - u.progOff)
      const pt = pathPoint(lane, u.prog)
      u.x = pt.x + pt.nx * u.colSlot * u.latStep
      u.y = pt.y + pt.ny * u.colSlot * u.latStep
    }
  }
  for (const [lane, job, n, prog] of initRed) {
    const before = troops.length
    squad(1, lane, job, n, 0)
    const sq = squads[squads.length - 1]
    sq.prog = prog
    for (let i = before; i < troops.length; i++) {
      const u = troops[i]; u.delay = 0
      u.prog = Math.min(paths[lane].length - 1, prog + u.progOff)
      const pt = pathPoint(lane, u.prog)
      u.x = pt.x + pt.nx * u.colSlot * u.latStep
      u.y = pt.y + pt.ny * u.colSlot * u.latStep
    }
  }
}
window.resetBattle = resetBattle
window.setBattlePaused = v => { battlePaused = !!v }
window.forceVictoryDemo = () => {
  if (!battleOver) {
    redCastleHp = 0
    triggerSiegeFinale(true)
  }
}

function damageUnit(u, rawDmg, ignoreArmor, attackerKind, attacker = null) {
  if (!u.alive) return
  let dmg = rawDmg
  let isCounter = false
  if (attackerKind === 'pike' && u.kind === 'rider') { dmg *= 1.65; isCounter = true }
  if (attackerKind === 'rider' && (u.kind === 'arrow' || u.kind === 'arcane')) { dmg *= 1.55; isCounter = true }

  if (attacker && attacker.kind === 'rider' && attacker.chargeReady && attacker.runTime > 0.45) {
    attacker.chargeReady = false
    dmg *= 1.45
    const ang = Math.atan2(u.y - attacker.y, u.x - attacker.x)
    u.x += Math.cos(ang) * 9
    u.y += Math.sin(ang) * 9
    followBridge(u)
    spawnFlip(0, 3, u.x, u.y - 8, 28, 0.34, 0, attacker.side)
    addFloater(u.x, u.y - 18, '冲锋!', '#ffd866')
  } else if (isCounter && Math.random() < 0.42) {
    spawnFlip(2, 3, u.x, u.y - 9, 20, 0.24, 0, attacker ? attacker.side : 0)
    addFloater(u.x, u.y - 16, '克制!', '#ffeb82')
  }

  if (!ignoreArmor) dmg *= (1 - u.armor)
  u.hp -= dmg
  u.hitFlash = 0.14
  if (u.hp <= 0) {
    u.alive = false
    if (u.side === 1 && typeof window.onEnemyKill === 'function') window.onEnemyKill()
    if (u.side === 1) killedCount++
    if (corpses.length < 60) {
      if (corpses.length >= 45) corpses.shift()
      corpses.push({
        x: u.x, y: u.y, side: u.side, job: u.job, skinId:u.skinId,
        size: drawSize(u), facing: u.facing, age: 0, life: 8.0
      })
    }
  }
}

function drawCastleHpBar(x, y, hp, maxHp, isRed) {
  const w = 52, h = 5.5
  ctx.fillStyle = 'rgba(20,12,8,0.86)'
  ctx.fillRect(x - w / 2 - 1.2, y - 1.2, w + 2.4, h + 2.4)
  ctx.strokeStyle = '#d4a652'
  ctx.lineWidth = 0.9
  ctx.strokeRect(x - w / 2 - 1.2, y - 1.2, w + 2.4, h + 2.4)
  const r = Math.max(0, hp / maxHp)
  ctx.fillStyle = isRed ? '#d9382e' : '#2d7de0'
  ctx.fillRect(x - w / 2, y, w * r, h)
  ctx.fillStyle = isRed ? '#ff7c70' : '#7ac4ff'
  ctx.fillRect(x - w / 2, y, w * r, 1.8)
}

// Universal Dual-Lane Asymmetric Waves (works cleanly across all 7 biome maps!)
const WAVE_SCRIPTS = [
  { lane: 1, job: 3, n: 5, label: '敌军骑兵突袭右路！下枪兵克制' },
  { lane: 0, job: 0, n: 9, label: '敌军步兵列阵推进左路！' },
  { lane: 1, job: 2, n: 9, label: '敌军弓阵压制右路！下骑兵突袭' },
  { lane: 0, job: 4, n: 6, label: '敌军法师支援左路！' },
]

resetBattle()

function battle(t) {
  if (document.hidden) {
    prev = t
    requestAnimationFrame(battle)
    return
  }
  const dt = battlePaused ? 0 : Math.min(0.05, (t - (prev || t)) / 1000)
  prev = t
  trauma = Math.max(0, trauma - dt * 1.8)
  deployPulseT = Math.max(0, deployPulseT - dt)

  // Clean 1.0s gate-collapse beat (troops stay naturally where they fought, NO center teleport, NO rising flag!)
  if (finale && finale.active) {
    finale.t += dt
    for (const u of troops) {
      if (u.alive) u.moving = false
    }
    if (finale.t >= 1.05 && !finale.done) {
      finale.done = true
      finale.active = false
      if (typeof window.onBattleEnd === 'function') window.onBattleEnd(true, { elapsed, killed: killedCount })
    }
  } else {
    cam.targetZoom = 1.0
    cam.targetX = 130
    cam.targetY = 231
  }

  // Smooth camera lerp
  cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, dt * 4.5)
  cam.x += (cam.targetX - cam.x) * Math.min(1, dt * 4.5)
  cam.y += (cam.targetY - cam.y) * Math.min(1, dt * 4.5)

  if (!battlePaused && !battleOver) {
    elapsed += dt
    window.elapsed = elapsed

    // Smart Counter-Wave Director (FINITE garrison wave budget in BOTH Defense and Siege campaign modes!)
    const canSpawnEnemyWave = battleIsDefense
      ? (defenseWavesSpawned < defenseWavesTotal)
      : (!campaignMode || siegeWavesSpawned < siegeWavesTotal)
    if (telegraph) {
      telegraph.t -= dt
      if (telegraph.t <= 0) {
        squad(1, telegraph.lane, telegraph.job, telegraph.n, elapsed)
        if (battleIsDefense) defenseWavesSpawned++
        else if (campaignMode) siegeWavesSpawned++
        telegraph = null
      }
    } else if (canSpawnEnemyWave) {
      enemyWaveTimer -= dt
      const maxRedField = Math.min(62, 34 + enemySquads * 3)
      if (enemyWaveTimer <= 0 && troops.filter(u => u.alive && u.side === 1).length < maxRedField) {
        const bUnits = troops.filter(u => u.alive && u.side === 0)
        const bRiders = bUnits.filter(u => u.kind === 'rider').length
        const bRanged = bUnits.filter(u => u.kind === 'arrow' || u.kind === 'arcane').length
        const bMelee  = bUnits.filter(u => u.kind === 'melee' || u.kind === 'pike').length
        const eInf = activeEnemyTrait.inf || 9
        const eCav = activeEnemyTrait.cav || 5
        const eMag = activeEnemyTrait.mag || 6
        let nextWave
        if (bRiders >= 4) {
          nextWave = { lane: 0, job: 1, n: eInf, label: '敌军洞察冲锋 · 派出枪兵方阵反骑！' }
        } else if (bRanged >= 6) {
          nextWave = { lane: 1, job: 3, n: eCav, label: '敌军铁骑绕道侧翼 · 突袭我方后排！' }
        } else if (bMelee >= 12) {
          nextWave = { lane: 0, job: 4, n: eMag, label: '敌军法师团集结 · 施放范围破阵！' }
        } else {
          const base = WAVE_SCRIPTS[waveIdx % WAVE_SCRIPTS.length]
          const sz = base.job === 3 ? eCav : (base.job === 4 ? eMag : eInf)
          nextWave = { ...base, n: sz }
        }
        waveIdx++
        enemyWaveTimer = battleIsDefense
          ? Math.max(4.2, 5.8 - enemySquads * 0.15)
          : Math.max(6.8, 11.5 - enemySquads * 0.35 - (isFortBattle ? 1.2 : 0))
        telegraph = { ...nextWave, t: battleIsDefense ? 1.4 : 2.3 }
        if (typeof window.showWaveAlert === 'function') window.showWaveAlert(
          battleIsDefense
            ? `守城第 ${defenseWavesSpawned + 1}/${defenseWavesTotal} 波：${nextWave.label.replace(/^⚠ /, '')}`
            : (nightUnits ? `${nightUnits.find(u=>u.slot===nextWave.job).name}增援前线` : nextWave.label)
        )
      }
    }

    const aliveBlue = [], aliveRed = []
    for (const u of troops) {
      if (!u.alive) continue
      if (u.delay > 0) { u.delay -= dt; continue }
      if (u.side === 0) aliveBlue.push(u)
      else aliveRed.push(u)
    }
    // Defense Battle fast victory: once all assault waves have arrived and been wiped out, immediately win!
    if (battleIsDefense && defenseWavesSpawned >= defenseWavesTotal && !telegraph && aliveRed.length === 0 && elapsed > 6) {
      triggerSiegeFinale(true)
    }

    // Bridge capture +25% mana mechanic removed for clean, consistent battle pacing
    window.manaRateMult = 1.0

    // Advance Squad Formation Anchors smoothly (only when squad is not heavily stalled in combat)
    const sqMap = new Map()
    for (const sq of squads) sqMap.set(sq.id, sq)
    for (const sq of squads) {
      const members = troops.filter(u => u.alive && u.delay <= 0 && u.squadId === sq.id)
      if (!members.length) continue
      const marchingCount = members.filter(u => u.animRow === 1).length
      if (marchingCount >= members.length * 0.45) {
        const maxI = paths[sq.lane].length - 1
        const step = (sq.speed / 48) * dt * (sq.side === 0 ? 1 : -1)
        sq.prog = Math.max(0, Math.min(maxI, sq.prog + step))
      }
    }

    // Step all troops
    for (const u of troops) {
      if (!u.alive || u.delay > 0) continue
      u.lastX = u.x; u.lastY = u.y
      u.cd = Math.max(0, u.cd - dt)
      u.atkVis = Math.max(0, u.atkVis - dt)
      u.hitFlash = Math.max(0, u.hitFlash - dt)
      u.slowT = Math.max(0, u.slowT - dt)
      u.flipCd = Math.max(0, (u.flipCd || 0) - dt)

      const enemies = u.side === 0 ? aliveRed : aliveBlue
      const enemyCastle = CASTLE_POS[1 - u.side]
      let target = null, bestD = 9999
      for (const e of enemies) {
        const d = Math.hypot(e.x - u.x, e.y - u.y)
        if (d < bestD && d < 90) { bestD = d; target = e }
      }
      const distCastle = Math.hypot(enemyCastle.x - u.x, enemyCastle.y - u.y)
      const hitCastle = (!target || distCastle < bestD) && distCastle <= Math.max(u.range, 26)

      const engaging = hitCastle || (target && bestD <= u.range)
      if (engaging && u.cd <= 0 && !u.swing) {
        u.swing = 0.18
        u.atkVis = 0.46
      }
      if (!engaging && u.swing) { u.swing = 0; u.atkVis = 0 }
      if (u.swing > 0) u.swing = Math.max(0, u.swing - dt)

      if (hitCastle) {
        u.runTime = 0
        u.facing = (enemyCastle.x - u.x) >= 0 ? 1 : -1
        if (u.cd <= 0 && !u.swing) {
          u.cd = u.cdMax
          u.atkVis = 0.28
          u.animRow = 2
          const dmg = u.dmg * 1.15
          addTrauma(0.08)
          if (u.side === 0) {
            redCastleHp = Math.max(0, redCastleHp - dmg)
            sparks.push({ x: enemyCastle.x + (Math.random() - 0.5) * 18, y: enemyCastle.y - 6, age: 0, life: 0.26 })
            // Wood/stone debris chips on gate hit!
            for (let k = 0; k < 2; k++) {
              debris.push({
                x: enemyCastle.x + (Math.random() - 0.5) * 14, y: enemyCastle.y - 5,
                vx: (Math.random() - 0.5) * 28, vy: -14 - Math.random() * 16,
                sz: 1.4 + Math.random() * 1.2, col: k ? '#b7a98e' : '#78502c', age: 0, life: 0.45
              })
            }
            if (Math.random() < 0.22) addFloater(enemyCastle.x, enemyCastle.y - 20, '破城!', '#ffd26a')
            if (redCastleHp <= 0 && !battleOver) triggerSiegeFinale(true)
          } else {
            blueCastleHp = Math.max(0, blueCastleHp - dmg)
            sparks.push({ x: enemyCastle.x + (Math.random() - 0.5) * 18, y: enemyCastle.y - 6, age: 0, life: 0.26 })
            // Interest Card First-Battle Rescue: if player is about to lose first battle, Royal Cavalry arrives!
            if (isFirstBattle && !cavalryRescueTriggered && blueCastleHp < blueCastleMax * 0.42 && !battleOver) {
              cavalryRescueTriggered = true
              blueCastleHp = Math.min(blueCastleMax, blueCastleHp + 280)
              squad(0, 0, 3, 6, elapsed)
              squad(0, 1, 3, 6, elapsed)
              squad(0, 0, 0, 9, elapsed)
              if (typeof window.showWaveAlert === 'function') window.showWaveAlert('王室重骑兵援军杀到！全军反击！')
            }
            if (blueCastleHp <= 0 && !battleOver) triggerSiegeFinale(false)
          }
        } else if (u.atkVis <= 0) {
          u.animRow = 0
        }
      } else if (target && bestD <= u.range) {
        if (Math.abs(target.x - u.x) > 3) u.facing = Math.sign(target.x - u.x)
        if (u.cd <= 0 && !u.swing) {
          u.cd = u.cdMax
          u.atkVis = 0.28
          u.animRow = 2
          if (u.kind === 'arrow' || u.kind === 'arcane' || u.kind === 'gunner' || u.kind === 'priest') {
            if (u.kind === 'priest') {
              // Heal lowest-HP nearby ally within range!
              const allies = u.side === 0 ? aliveBlue : aliveRed
              let hurt = null, lowR = 0.96
              for (const a of allies) {
                if (!a.alive || a.hp >= a.maxHp) continue
                if (Math.hypot(a.x - u.x, a.y - u.y) <= u.range + 16) {
                  const r = a.hp / a.maxHp
                  if (r < lowR) { lowR = r; hurt = a }
                }
              }
              if (hurt) {
                hurt.hp = Math.min(hurt.maxHp, hurt.hp + u.dmg * 1.9)
                spawnFlip(2, 0, hurt.x, hurt.y - 8, 22, 0.30, 0, u.side)
                if (Math.random() < 0.35) addFloater(hurt.x, hurt.y - 16, '圣疗+', '#9dffb8')
              }
            }
            shots.push({
              x: u.x, y: u.y - 10, tx: target.x, ty: target.y - 7,
              side: u.side, magic: u.kind === 'arcane' || u.kind === 'gunner', dmg: u.dmg,
              target, age: 0, life: u.kind === 'gunner' ? 0.22 : 0.34
            })
          } else {
            const ignoreArm = u.kind === 'assassin' && (target.kind === 'arrow' || target.kind === 'arcane' || target.kind === 'priest')
            damageUnit(target, u.dmg, ignoreArm, u.kind, u)
            if (u.kind === 'heavy') {
              // Heavy Knight cleave hits up to 2 adjacent enemies
              const foes = u.side === 0 ? aliveRed : aliveBlue
              let cleaved = 0
              for (const f of foes) {
                if (f === target || !f.alive) continue
                if (Math.hypot(f.x - target.x, f.y - target.y) <= 16) {
                  damageUnit(f, u.dmg * 0.55, false, 'heavy', u)
                  if (++cleaved >= 2) break
                }
              }
            }
            const ang = Math.atan2(target.y - u.y, target.x - u.x)
            const mx = (u.x + target.x) * 0.5, my = (u.y + target.y) * 0.5 - 8
            if (u.kind === 'melee' || u.kind === 'heavy' || u.kind === 'assassin') spawnFlip(0, 0, mx, my, u.kind === 'heavy' ? 28 : 22, 0.24, ang, u.side)
            else if (u.kind === 'pike') spawnFlip(0, 1, mx, my, 24, 0.22, ang, u.side)
            else if (u.kind === 'rider') spawnFlip(0, 3, mx, my, 24, 0.28, 0, u.side)
          }
        } else if (u.atkVis <= 0) {
          u.animRow = 0
        }
      } else {
        u.runTime += dt
        const spd = u.speed * (u.slowT > 0 ? 0.62 : 1.0)
        let wantVx = 0, wantVy = 0
        if (target && bestD < 44) {
          const ahead = (u.side ? aliveRed : aliveBlue).some(v => v !== u && v.alive &&
            Math.abs(v.x - u.x) < 7 && (v.y - u.y) * (u.side ? 1 : -1) > 0 && Math.abs(v.y - u.y) < 11)
          const advance = ahead ? 0.22 : 1
          const ang = Math.atan2(target.y - u.y, target.x - u.x)
          wantVx = Math.cos(ang) * spd * advance
          wantVy = Math.sin(ang) * spd * advance
        } else {
          const sq = sqMap.get(u.squadId)
          const maxI = paths[u.lane].length - 1
          const desiredProg = sq
            ? Math.max(0, Math.min(maxI, sq.prog + (u.side === 0 ? -u.progOff : u.progOff)))
            : Math.max(0, Math.min(maxI, u.prog + (spd / 48) * dt * (u.side === 0 ? 1 : -1)))
          u.prog = desiredProg
          const pt = pathPoint(u.lane, u.prog)
          const bridgeCompress = isOnBridge(u) ? (u.lane === 1 ? 0.62 : 0.78) : 1.0
          const gx = pt.x + pt.nx * u.colSlot * u.latStep * bridgeCompress
          const gy = pt.y + pt.ny * u.colSlot * u.latStep * bridgeCompress
          const dx = gx - u.x, dy = gy - u.y, distG = Math.hypot(dx, dy)
          if (distG > 1.2) {
            const s = Math.min(spd * 1.10, distG * 4.5)
            wantVx = (dx / distG) * s
            wantVy = (dy / distG) * s
          }
        }
        // Soft velocity-based separation (zero hard position-bouncing = ZERO crowd jitter!)
        const allies = u.side === 0 ? aliveBlue : aliveRed
        let sepX = 0, sepY = 0
        for (const b of allies) {
          if (b === u || !b.alive) continue
          const dx = u.x - b.x, dy = (u.y - b.y) * 1.2
          if (Math.abs(dx) > 15 || Math.abs(dy) > 15) continue
          const d = Math.hypot(dx, dy) || 0.01
          const lim = (u.job === 3 || b.job === 3) ? 14 : 9.5
          if (d < lim - 0.8) {
            const push = (lim - d) / lim
            sepX += (dx / d) * push * spd * 1.3
            sepY += (dy / d) * push * spd * 1.1
          }
        }
        const blend = Math.min(1, dt * 7.5)
        u.vx += ((wantVx + sepX) - u.vx) * blend
        u.vy += ((wantVy + sepY) - u.vy) * blend
        const curSpd = Math.hypot(u.vx, u.vy)
        if (curSpd > spd * 1.25) {
          u.vx = (u.vx / curSpd) * spd * 1.25
          u.vy = (u.vy / curSpd) * spd * 1.25
        }
        u.x += u.vx * dt
        u.y += u.vy * dt
        followBridge(u)
        if (Math.abs(u.vx) > 2.6 && u.flipCd <= 0) {
          const nf = Math.sign(u.vx)
          if (nf !== u.facing) { u.facing = nf; u.flipCd = 0.24 }
        }
        u.animRow = 1
        u.moving = curSpd > 1.8
        if (u.moving) u.phase += dt * (u.job === 3 ? 11.5 : 8.5)
        else u.animFrame = (u.animFrame + dt * 4.5) % FRAMES

        if (u.job === 3 && u.moving && Math.random() < 0.24 && dustPuffs.length < 48) {
          dustPuffs.push({
            x: u.x - u.facing * 5, y: u.y,
            vx: -u.facing * 5, vy: -3 - Math.random() * 3,
            r: 2.0 + Math.random() * 1.5, age: 0, life: 0.36
          })
        }
      }
    }

    // (Hard position-push loop removed — damped steering velocity above eliminates crowd vibration!)

    if (troops.length > 96) troops = troops.filter(u => u.alive)

    // Step projectiles
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]
      s.age += dt
      if (s.age >= s.life) {
        if (s.magic) {
          const enemies = s.side === 0 ? aliveRed : aliveBlue
          for (const e of enemies) {
            if (e.alive && Math.hypot(e.x - s.tx, e.y - s.ty) < 25) {
              e.slowT = 1.6
              damageUnit(e, s.dmg, true, 'arcane')
            }
          }
          // Blue Mage = ice-blue crystal burst; Red Mage = blazing crimson-fire burst!
          spawnFlip(0, 2, s.tx, s.ty, 30, 0.34, 0, s.side)
        } else if (s.musket) {
          // Armor-piercing fortress musket shot + slight knockback!
          if (s.target && s.target.alive) {
            damageUnit(s.target, s.dmg, true, 'musket')
            s.target.y += (s.side === 1 ? 3.5 : -3.5)
          }
          smokePuffs.push({ x: s.tx, y: s.ty, vx: 1.5, vy: -4, r: 9, row: 3, age: 0, life: 0.45 })
        } else {
          if (s.target && s.target.alive) damageUnit(s.target, s.dmg, false, 'arrow')
          spawnFlip(1, 0, s.tx, s.ty, 24, 0.28, 0, s.side)
        }
        shots.splice(i, 1)
      }
    }

    // === INTERACTIVE FORTRESS BATTLEMENT DEFENSE (Mixed Archer Volley + Musket Fire!) ===
    fortCdRed -= dt
    if (defenderTower && fortCdRed <= 0 && redCastleHp > 0 && aliveBlue.length) {
      const threats = aliveBlue.filter(u => Math.hypot(u.x - 150, u.y - 82) < (isFortBattle ? 128 : 102))
      if (threats.length) {
        fortCdRed = isFortBattle ? 1.85 : 2.6
        const volleyN = isFortBattle ? 3 : 2
        for (let k = 0; k < Math.min(volleyN, threats.length); k++) {
          const tgt = threats[(k + fortToggle) % threats.length]
          const isMusket = ((k + fortToggle) % 2 === 1)
          const ox = 122 + (k * 26) % 56
          const oy = 62 + (k % 2) * 8
          shots.push({
            x: ox, y: oy, tx: tgt.x, ty: tgt.y - 5,
            target: tgt, dmg: isMusket ? (isFortBattle ? 26 : 19) : (isFortBattle ? 15 : 11),
            side: 1, magic: false, musket: isMusket,
            age: 0, life: isMusket ? 0.16 : 0.38
          })
          if (isMusket) {
            // Parapet muzzle flash + hand-drawn gunpowder smoke puff!
            sparks.push({ x: ox, y: oy, age: 0, life: 0.14 })
            smokePuffs.push({ x: ox, y: oy - 2, vx: 3, vy: -6, r: 10, row: 1, age: 0, life: 0.55 })
          }
        }
        fortToggle++
      }
    }
    fortCdBlue -= dt
    if (fortCdBlue <= 0 && blueCastleHp > 0 && aliveRed.length) {
      const threats = aliveRed.filter(u => Math.hypot(u.x - 74, u.y - 365) < 105)
      if (threats.length) {
        fortCdBlue = 1.05
        const tgt = threats[fortToggle % threats.length]
        const isMusket = (fortToggle % 2 === 1)
        const ox = 56 + (fortToggle % 3) * 18, oy = 354
        shots.push({
          x: ox, y: oy, tx: tgt.x, ty: tgt.y - 5,
          target: tgt, dmg: isMusket ? 20 : 12,
          side: 0, magic: false, musket: isMusket,
          age: 0, life: isMusket ? 0.16 : 0.38
        })
        if (isMusket) {
          sparks.push({ x: ox, y: oy, age: 0, life: 0.14 })
          smokePuffs.push({ x: ox, y: oy - 2, vx: 2, vy: -5, r: 9, row: 1, age: 0, life: 0.55 })
        }
        fortToggle++
      }
    }

    // Hand-drawn Flow Siege Smoke & Fire Plumes (replaces old black/orange vector circles!)
    const redRatio = redCastleHp / redCastleMax
    if (redRatio < 0.72 && Math.random() < (redRatio < 0.35 ? 0.14 : 0.07) && smokePuffs.length < 22) {
      smokePuffs.push({
        x: 150 + (Math.random() - 0.5) * 42, y: 74 + (Math.random() - 0.5) * 18,
        vy: -5 - Math.random() * 4, vx: 2.5 + Math.random() * 2,
        r: redRatio < 0.35 ? 24 : 18,
        row: redRatio < 0.35 && Math.random() < 0.45 ? 0 : (Math.random() < 0.6 ? 2 : 1),
        age: 0, life: 1.05 + Math.random() * 0.35
      })
    }
    if (Math.random() < 0.025 && smokePuffs.length < 22) {
      const tentX = Math.random() < 0.5 ? 40 : 168
      const tentY = tentX === 40 ? 298 : 356
      smokePuffs.push({
        x: tentX, y: tentY, vy: -4, vx: 1.8, r: 10, row: 2, camp: true, age: 0, life: 1.4
      })
    }
  }

  // === RENDER ===
  ctx.clearRect(0, 0, 260, 462)
  ctx.save()
  // Camera transform (gentle deploy pulse & smooth siege climax focus!)
  ctx.translate(130, 231)
  ctx.scale(cam.zoom, cam.zoom)
  ctx.translate(-cam.x, -cam.y)
  if (trauma > 0.01) {
    const mag = trauma * trauma * 1.25
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2)
  }

  // 1. Living Multi-Layer Watercolor River (strictly clipped to water, NEVER crosses bridges!)
  ctx.save()
  ctx.beginPath()
  for (const poly of RIVER_WATER_POLYS) {
    ctx.moveTo(poly[0][0], poly[0][1])
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1])
    ctx.closePath()
  }
  ctx.clip()

  // Layer A: Soft sunlit turquoise-white flowing caustic ribbons
  ctx.globalCompositeOperation = 'screen'
  for (let i = 0; i < 10; i++) {
    const p = ((t * 0.00011 + i * 0.105) % 1)
    const rx = -10 + p * 276
    const ry = 160 + p * 102 + Math.sin(t * 0.0018 + i * 1.9) * 6 + ((i % 3) - 1) * 9
    const w = 16 + (i % 3) * 7
    const g = ctx.createRadialGradient(rx, ry, 1, rx, ry, w)
    g.addColorStop(0, 'rgba(195, 244, 255, 0.24)')
    g.addColorStop(0.55, 'rgba(130, 224, 245, 0.12)')
    g.addColorStop(1, 'rgba(130, 224, 245, 0)')
    ctx.fillStyle = g
    ctx.save()
    ctx.translate(rx, ry)
    ctx.rotate(0.35)
    ctx.scale(1.6, 0.48)
    ctx.beginPath(); ctx.arc(0, 0, w, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }

  // Layer B: Soft curved organic water-foam swells around bridge arches & pilings
  const pilings = [[96, 196], [108, 206], [156, 226], [188, 240], [218, 246]]
  for (let i = 0; i < pilings.length; i++) {
    const [px, py] = pilings[i]
    const ph = ((t * 0.00065 + i * 0.23) % 1)
    const alpha = Math.sin(ph * Math.PI) * 0.26
    ctx.strokeStyle = `rgba(225, 250, 255, ${alpha.toFixed(3)})`
    ctx.lineWidth = 1.0
    ctx.beginPath()
    ctx.ellipse(px + ph * 6, py + ph * 2.5, 4 + ph * 8, 1.8 + ph * 3.5, 0.35, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Layer C: Delicate twinkling sunlit diamond glints drifting downstream
  for (let i = 0; i < 14; i++) {
    const p = ((t * 0.00013 + i * 0.074) % 1)
    const sx = 4 + p * 248
    const sy = 164 + p * 96 + Math.sin(i * 3.1) * 11
    const twinkle = Math.max(0, Math.sin(t * 0.006 + i * 2.7))
    if (twinkle < 0.25) continue
    const r = 0.9 + twinkle * 1.4
    ctx.fillStyle = `rgba(255, 255, 240, ${(twinkle * 0.55).toFixed(3)})`
    ctx.beginPath()
    ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * 0.7, sy)
    ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * 0.7, sy)
    ctx.closePath(); ctx.fill()
  }
  ctx.restore()

  // (Bridge pedestal flags removed per art review for a cleaner hand-drawn battlefield)

  // 3. Dust Puffs (under feet)
  for (let i = dustPuffs.length - 1; i >= 0; i--) {
    const d = dustPuffs[i]
    d.age += dt
    if (d.age >= d.life) { dustPuffs.splice(i, 1); continue }
    d.x += d.vx * dt; d.y += d.vy * dt
    const a = (1 - d.age / d.life) * 0.42
    ctx.fillStyle = `rgba(232, 208, 162, ${a.toFixed(2)})`
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r + d.age * 3.5, 0, Math.PI * 2); ctx.fill()
  }

  // 4. Persistent Fallen Corpses (7.5s fade — includes official Godot Cavalry 'down'!)
  for (let i = corpses.length - 1; i >= 0; i--) {
    const c = corpses[i]
    c.age += dt
    if (c.age >= c.life) { corpses.splice(i, 1); continue }
    const col = Math.min(FRAMES - 1, Math.floor(c.age / 0.56 * FRAMES))
    const fade = c.age > c.life - 1.5 ? Math.max(0, (c.life - c.age) / 1.5) : 0.92
    drawPose(c, 3, col, c.size, c.x, c.y, fade)
  }

  // 5. Living Soldiers Y-Sorted (+15% larger, grounded double contact shadows!)
  const drawList = troops.filter(u => u.alive && u.delay <= 0).sort((a, b) => a.y - b.y)
  ctx.globalAlpha = 1
  for (const u of drawList) {
    const size = drawSize(u)
    const row = u.atkVis > 0 ? 2 : u.moving ? 1 : 0
    const col = row === 2 ? Math.min(7, Math.floor((0.46 - u.atkVis) * 8 / 0.46))
      : Math.floor(row === 1 ? u.phase : u.animFrame) % FRAMES
    const recoil = Math.sin(Math.PI * u.hitFlash / 0.16)
    const dir = u.side ? 1 : -1

    // Rich grounded double-layer oval contact shadow
    const sw = size * (u.job === 3 ? 0.36 : 0.26)
    const sh = size * 0.085
    ctx.fillStyle = 'rgba(32, 16, 6, 0.16)'
    ctx.beginPath(); ctx.ellipse(u.x, u.y + 0.5, sw * 1.25, sh * 1.25, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(32, 16, 6, 0.36)'
    ctx.beginPath(); ctx.ellipse(u.x, u.y, sw, sh, 0, 0, Math.PI * 2); ctx.fill()

    drawPose(u, row, col, size, u.x - u.facing * recoil, u.y - dir * recoil)

    if (u.hp < u.maxHp * 0.42 || (u.hp < u.maxHp * 0.78 && u.hitFlash > 0)) {
      const bw = 9, bh = 1.3
      ctx.fillStyle = 'rgba(0,0,0,0.68)'
      ctx.fillRect(u.x - bw / 2, u.y - size * 0.84 - 2, bw, bh)
      ctx.fillStyle = u.side === 0 ? '#57e368' : '#ff4d42'
      ctx.fillRect(u.x - bw / 2, u.y - size * 0.84 - 2, bw * Math.max(0, u.hp / u.maxHp), bh)
    }
  }

  // 6. Hand-Drawn 4x4 Flipbook VFX (ZERO ctx.filter per frame -> uses pre-baked vfxSheetsRed!)
  for (let i = flipFx.length - 1; i >= 0; i--) {
    const fx = flipFx[i]
    fx.age += dt
    if (fx.age >= fx.life) { flipFx.splice(i, 1); continue }
    const im = (fx.side === 1 && vfxSheetsRed[fx.sh]) ? vfxSheetsRed[fx.sh] : vfxSheets[fx.sh]
    if (!im || !(im.naturalWidth || im.width)) continue
    const col = Math.min(3, Math.floor((fx.age / fx.life) * 4))
    ctx.save()
    ctx.globalAlpha = 0.86
    ctx.translate(fx.x, fx.y)
    if (fx.ang) ctx.rotate(fx.ang)
    ctx.drawImage(im, col * 256, fx.row * 256, 256, 256, -fx.sz * 0.5, -fx.sz * 0.5, fx.sz, fx.sz)
    ctx.restore()
  }

  // 7. Projectiles (Archers: feathered volley arrows; Muskets: bright gold tracer; Mages: glowing arcane bolts!)
  for (const s of shots) {
    const u = Math.min(1, s.age / s.life)
    const cx = s.x + (s.tx - s.x) * u
    const cy = s.y + (s.ty - s.y) * u - Math.sin(u * Math.PI) * (s.musket ? 1.5 : (s.magic ? 7 : 18))
    if (s.musket) {
      const dx = (s.tx - s.x) * 0.22, dy = (s.ty - s.y) * 0.22
      ctx.strokeStyle = 'rgba(255, 226, 130, 0.92)'
      ctx.lineWidth = 1.8
      ctx.beginPath(); ctx.moveTo(cx - dx, cy - dy); ctx.lineTo(cx, cy); ctx.stroke()
      ctx.fillStyle = '#fffdf0'
      ctx.beginPath(); ctx.arc(cx, cy, 1.5, 0, Math.PI * 2); ctx.fill()
    } else if (s.magic) {
      ctx.fillStyle = s.side ? 'rgba(255,106,61,0.34)' : 'rgba(82,209,255,0.34)'
      ctx.beginPath(); ctx.arc(cx, cy, 4.4, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = s.side ? '#ff6a3d' : '#52d1ff'
      ctx.beginPath(); ctx.arc(cx, cy, 2.3, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath(); ctx.arc(cx, cy, 1.0, 0, Math.PI * 2); ctx.fill()
    } else {
      const dx = (s.tx - s.x) * 0.11, dy = (s.ty - s.y) * 0.11
      ctx.strokeStyle = '#5c3c1e'
      ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.moveTo(cx - dx, cy - dy); ctx.lineTo(cx, cy); ctx.stroke()
      // Pale feather fletching at arrow tail
      ctx.strokeStyle = s.side ? '#ffb696' : '#fff4cf'
      ctx.lineWidth = 1.3
      ctx.beginPath(); ctx.moveTo(cx - dx, cy - dy); ctx.lineTo(cx - dx * 0.65, cy - dy * 0.65); ctx.stroke()
    }
  }

  // 8. Debris Chips & Arcane Shards
  for (let i = debris.length - 1; i >= 0; i--) {
    const db = debris[i]
    db.age += dt
    if (db.age >= db.life) { debris.splice(i, 1); continue }
    db.vy += 65 * dt
    db.x += db.vx * dt; db.y += db.vy * dt
    ctx.globalAlpha = Math.max(0, 1 - db.age / db.life)
    ctx.fillStyle = db.col
    ctx.fillRect(db.x - db.sz * 0.5, db.y - db.sz * 0.5, db.sz, db.sz)
  }
  ctx.globalAlpha = 1

  // 9. Hit Sparks
  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i]
    sp.age += dt
    if (sp.age >= sp.life) { sparks.splice(i, 1); continue }
    const a = 1 - sp.age / sp.life
    ctx.fillStyle = `rgba(255,235,155,${a.toFixed(2)})`
    ctx.beginPath(); ctx.arc(sp.x, sp.y, 1.4 + (1 - a) * 3.8, 0, Math.PI * 2); ctx.fill()
  }

  // 10. Hand-Drawn Flow Siege Smoke/Fire Flipbook (vfx_siege_smoke_4x4.png — ZERO vector circles!)
  const hasSiegeSmoke = siegeSmokeImg.complete && siegeSmokeImg.naturalWidth > 0
  const scw = hasSiegeSmoke ? siegeSmokeImg.naturalWidth / 4 : 336
  const sch = hasSiegeSmoke ? siegeSmokeImg.naturalHeight / 4 : 189
  for (let i = smokePuffs.length - 1; i >= 0; i--) {
    const sm = smokePuffs[i]
    sm.age += dt
    if (sm.age >= sm.life) { smokePuffs.splice(i, 1); continue }
    sm.x += sm.vx * dt; sm.y += sm.vy * dt
    const p = sm.age / sm.life
    const a = Math.sin(p * Math.PI) * (sm.camp ? 0.36 : 0.92)
    if (hasSiegeSmoke && a > 0.01) {
      const row = sm.row ?? 2
      const col = Math.min(3, Math.floor(p * 4))
      const dw = sm.r * (1.55 + p * 0.55)
      const dh = dw * (sch / scw)
      ctx.save()
      ctx.globalAlpha = a
      ctx.drawImage(
        siegeSmokeImg,
        col * scw, row * sch, scw, sch,
        sm.x - dw * 0.5, sm.y - dh * 0.72, dw, dh
      )
      ctx.restore()
    }
  }

  // 11. Subtle Drifting Cloud Shadow & Breeze Leaves
  const cloudX = ((t * 0.008) % 380) - 60
  ctx.fillStyle = 'rgba(20, 32, 48, 0.055)'
  ctx.beginPath(); ctx.ellipse(cloudX, 195, 78, 34, -0.25, 0, Math.PI * 2); ctx.fill()

  ctx.fillStyle = 'rgba(218, 232, 134, 0.52)'
  for (const lf of leaves) {
    lf.x += lf.vx * dt; lf.y += (lf.vy + Math.sin(t * 0.003 + lf.ph) * 2.2) * dt
    if (lf.x > 268) { lf.x = -8; lf.y = 70 + Math.random() * 290 }
    ctx.beginPath(); ctx.ellipse(lf.x, lf.y, 1.7, 0.85, lf.ph + t * 0.002, 0, Math.PI * 2); ctx.fill()
  }

  // 12.5 Dynamic Random Battle Weather Overlay (rain / snow / mist)
  const bw = window._battleWeather
  if (bw === 'rain') {
    ctx.save()
    ctx.strokeStyle = 'rgba(195,228,255,0.34)'; ctx.lineWidth = 0.65
    for (let i = 0; i < 36; i++) {
      const rx = ((i * 37.3 + t * 0.08) % 276) - 8
      const ry = ((i * 53.7 + t * 0.28) % 440) - 10
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3.5, ry + 11); ctx.stroke()
    }
    ctx.restore()
  } else if (bw === 'snow') {
    ctx.save()
    ctx.fillStyle = 'rgba(244,250,255,0.72)'
    for (let i = 0; i < 34; i++) {
      const sx = ((i * 41.1 + Math.sin(t * 0.0012 + i) * 14 + t * 0.012) % 268) - 4
      const sy = ((i * 29.3 + t * 0.032) % 430) - 4
      ctx.beginPath(); ctx.arc(sx, sy, 0.9 + (i % 3) * 0.45, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()
  } else if (bw === 'mist') {
    ctx.save()
    for (let i = 0; i < 4; i++) {
      const mx = ((i * 95 + t * 0.008) % 340) - 40
      const my = 120 + i * 62
      const g = ctx.createRadialGradient(mx, my, 4, mx, my, 58)
      g.addColorStop(0, 'rgba(232,240,248,0.16)')
      g.addColorStop(1, 'rgba(232,240,248,0)')
      ctx.fillStyle = g
      ctx.fillRect(mx - 58, my - 58, 116, 116)
    }
    ctx.restore()
  }

  // 13. Crisp Counter & Siege Callouts
  ctx.font = '900 7.4px "PingFang SC",system-ui,sans-serif'
  ctx.textAlign = 'center'
  for (let i = floaters.length - 1; i >= 0; i--) {
    const fl = floaters[i]
    fl.age += dt
    if (fl.age >= fl.life) { floaters.splice(i, 1); continue }
    const a = Math.min(1, (1 - fl.age / fl.life) * 1.6)
    const fy = fl.y - fl.age * 16
    ctx.save()
    ctx.globalAlpha = a
    ctx.strokeStyle = 'rgba(32,16,4,0.88)'; ctx.lineWidth = 2.0
    ctx.strokeText(fl.text, fl.x, fy)
    ctx.fillStyle = fl.color
    ctx.fillText(fl.text, fl.x, fy)
    ctx.restore()
  }

  // 14. Castle HP Bars (hidden once finale begins!)
  if (!finale) {
    drawCastleHpBar(175, 42, redCastleHp, redCastleMax, true)
    if (blueCastleHp < blueCastleMax) {
      drawCastleHpBar(72, 326, blueCastleHp, blueCastleMax, false)
    }
  }

  ctx.restore()
  requestAnimationFrame(battle)
}
requestAnimationFrame(battle)
