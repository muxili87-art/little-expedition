// 《小小远征团》Commercial-Safe Orchestral BGM Player (HTML5 Audio)
// All 10 tracks by Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0 (CC-BY 4.0)

export const BGM_TRACKS = [
  { id: 0, name: '圣辉十字军', orig: 'Crusade',              src: '../audio/01_crusade.mp3',              tag: '史诗铜管 · 军鼓合唱', mood: '攻城主力' },
  { id: 1, name: '五军之战',   orig: 'Five Armies',          src: '../audio/02_five_armies.mp3',          tag: '电影交响 · 宏大战鼓', mood: '史诗决战' },
  { id: 2, name: '领主行纪',   orig: 'Lord of the Land',     src: '../audio/03_lord_of_the_land.mp3',     tag: '中世纪鲁特琴 · 长笛', mood: '大地图绝配' },
  { id: 3, name: '决战交锋',   orig: 'Clash Defiant',        src: '../audio/04_clash_defiant.mp3',        tag: '高燃快节奏 · 冲锋',   mood: '实时战斗' },
  { id: 4, name: '盛宴领主',   orig: 'Master of the Feast',  src: '../audio/05_master_of_the_feast.mp3',  tag: '欢快酒馆 · 中世纪',   mood: '轻松明快' },
  { id: 5, name: '孤城死守',   orig: 'Volatile Reaction',    src: '../audio/06_volatile_reaction.mp3',    tag: '紧迫弦乐 · 密集战鼓', mood: '守城反击' },
  { id: 6, name: '吟游诗社',   orig: 'Minstrel Guild',       src: '../audio/07_minstrel_guild.mp3',       tag: '温暖竖琴 · 木管乐',   mood: '兵营养成' },
  { id: 7, name: '疾风奇袭',   orig: 'Movement Proposition', src: '../audio/08_movement_proposition.mp3', tag: '紧凑快节拍 · 突袭',   mood: '双路奇袭' },
  { id: 8, name: '赤焰战歌',   orig: 'Firesong',             src: '../audio/09_firesong.mp3',             tag: '恢弘奇幻 · 史诗主调', mood: '大陆征途' },
  { id: 9, name: '翡翠民谣',   orig: 'Folk Round',           src: '../audio/10_folk_round.mp3',           tag: '清脆拨弦 · 绘本风',   mood: '密林冒险' },
]

const STORE_KEY = 'expedition.bgm.track.v3'
let audioEl = null
let currentTrackId = localStorage.getItem(STORE_KEY) !== null ? Number(localStorage.getItem(STORE_KEY)) : 2
if (Number.isNaN(currentTrackId) || currentTrackId < 0 || currentTrackId >= BGM_TRACKS.length) currentTrackId = 2
let isMuted = false
let isPlaying = false
let volume = 0.55

function ensureAudio() {
  if (!audioEl) {
    audioEl = new Audio()
    audioEl.loop = true
    audioEl.preload = 'auto'
    audioEl.volume = isMuted ? 0 : volume
  }
  return audioEl
}

export function playBgm(trackId = currentTrackId) {
  currentTrackId = Math.max(0, Math.min(BGM_TRACKS.length - 1, trackId))
  try { localStorage.setItem(STORE_KEY, String(currentTrackId)) } catch {}
  const tr = BGM_TRACKS[currentTrackId]
  const el = ensureAudio()
  const targetUrl = new URL(tr.src, location.href).href
  if (el.src !== targetUrl) {
    el.pause()
    el.src = tr.src
    el.currentTime = 0
  }
  isMuted = false
  el.muted = false
  el.volume = volume
  const p = el.play()
  if (p && typeof p.catch === 'function') p.catch(() => {})
  isPlaying = true
}

export function stopBgm() {
  if (audioEl) audioEl.pause()
  isPlaying = false
}

export function setBgmMuted(muted) {
  isMuted = !!muted
  const el = ensureAudio()
  el.muted = isMuted
  el.volume = isMuted ? 0 : volume
  if (isMuted) {
    el.pause()
    isPlaying = false
  } else {
    playBgm(currentTrackId)
  }
}

export function setBgmVolume(v) {
  volume = Math.max(0, Math.min(1, v))
  if (audioEl && !isMuted) audioEl.volume = volume
}

export function getBgmState() {
  return { trackId: currentTrackId, isMuted, isPlaying, volume }
}
