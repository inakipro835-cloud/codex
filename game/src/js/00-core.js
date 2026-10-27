// Núcleo: constantes, utilidades, guardado y controles.

const TILE = 16;
const VH = 240;          // alto lógico de la pantalla (15 bloques)
let VW = 480;            // ancho lógico, depende de la pantalla
const CHANNEL_URL = 'https://www.youtube.com/@KikinJuega_YT';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

function hash2(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function mulberry32(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function todayKey(offsetDays) {
  const d = new Date(Date.now() + (offsetDays || 0) * 86400000);
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

function fmtTime(frames) {
  const s = frames / 60;
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1);
}

function vibrate(ms) {
  if (!Save.data || !Save.data.settings.vibrate) return;
  try {
    if (window.KikinAndroid) window.KikinAndroid.vibrate(ms);
    else if (navigator.vibrate) navigator.vibrate(ms);
  } catch (e) { /* sin vibración */ }
}

function openUrl(url) {
  try {
    if (window.KikinAndroid) window.KikinAndroid.openUrl(url);
    else window.open(url, '_blank', 'noopener');
  } catch (e) { /* nada */ }
}

// ---------- Guardado ----------
const SAVE_KEY = 'kikinjuega_save_v1';

const Save = {
  data: null,
  defaults() {
    return {
      subs: 0,
      totalSubs: 0,
      levels: {},            // id -> { done, diamonds:[bool,bool,bool], best }
      abilities: [],
      skins: ['clasico'],
      skin: 'clasico',
      ach: {},
      stats: { stomps: 0, kills: 0, laserKills: 0, shotKills: 0, deaths: 0, jumps: 0, dashes: 0, playFrames: 0, bossWins: 0, supers: 0, gemsTotal: 0, dropsOpened: 0, bushKills: 0, legendaries: 0, chests: 0, tnt: 0, starPlayer: 0, pins: 0, trumpets: 0 },
      settings: { music: true, sfx: true, vibrate: true, shake: true, controls: 'auto', ctrlScale: 1, ctrlAlpha: 0.6, graphics: '3d', quality: 'auto' },
      gems: 0,               // gemas (moneda especial)
      trophies: 0,
      trophyClaimed: [],
      drops: [],             // Kikin Drops sin abrir (rareza inicial)
      notes: [],             // notas del diario de Verity encontradas
      daily: { last: '', streak: 0 },
      endlessBest: 0,
    };
  },
  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { d = null; }
    const def = this.defaults();
    const data = Object.assign(def, d || {});
    data.stats = Object.assign(this.defaults().stats, (d && d.stats) || {});
    data.settings = Object.assign(this.defaults().settings, (d && d.settings) || {});
    data.daily = Object.assign(this.defaults().daily, (d && d.daily) || {});
    this.data = data;
  },
  save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* sin almacenamiento */ }
  },
  reset() {
    this.data = this.defaults();
    this.save();
  },
  addSubs(n) {
    this.data.subs += n;
    if (n > 0) this.data.totalSubs += n;
  },
  addGems(n) {
    this.data.gems += n;
    if (n > 0) this.data.stats.gemsTotal += n;
  },
  addDrop(rarity) {
    this.data.drops.push(rarity || 0);
  },
  levelInfo(id) {
    if (!this.data.levels[id]) this.data.levels[id] = { done: false, diamonds: [false, false, false], best: 0 };
    return this.data.levels[id];
  },
  diamondCount() {
    let n = 0;
    for (const id in this.data.levels) for (const d of this.data.levels[id].diamonds) if (d) n++;
    return n;
  },
};

// ---------- Controles (teclado, táctil y mando) ----------
const Input = {
  actions: ['left', 'right', 'up', 'down', 'jump', 'dash', 'fire', 'super', 'emote', 'pause'],
  keyMap: {
    ArrowLeft: ['left'], KeyA: ['left'],
    ArrowRight: ['right'], KeyD: ['right'],
    ArrowUp: ['up', 'jump'], KeyW: ['up', 'jump'],
    ArrowDown: ['down'], KeyS: ['down'],
    Space: ['jump'], KeyK: ['jump'], KeyZ: ['jump'],
    ShiftLeft: ['dash'], ShiftRight: ['dash'], KeyX: ['dash'], KeyL: ['dash'],
    KeyJ: ['fire'], KeyC: ['fire'], KeyF: ['fire'],
    KeyQ: ['super'], KeyE: ['super'], KeyV: ['super'],
    KeyG: ['emote'], KeyT: ['emote'],
    Escape: ['pause'], KeyP: ['pause'],
  },
  codes: new Set(),
  touch: {},
  pad: {},
  latch: {},
  cur: {},
  prev: {},
  usingPad: false,

  init() {
    window.addEventListener('keydown', (e) => {
      const acts = this.keyMap[e.code];
      if (!acts) return;
      if (Game.state === 'play' || Game.state === 'menu-demo') e.preventDefault();
      if (!this.codes.has(e.code)) for (const a of acts) this.latch[a] = true;
      this.codes.add(e.code);
    });
    window.addEventListener('keyup', (e) => { this.codes.delete(e.code); });
    window.addEventListener('blur', () => { this.codes.clear(); this.touch = {}; });
  },

  press(a) { this.latch[a] = true; },

  pollPad() {
    this.pad = {};
    if (!navigator.getGamepads) return;
    let pads;
    try { pads = navigator.getGamepads(); } catch (e) { return; }
    for (const gp of pads) {
      if (!gp) continue;
      const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const p = this.pad;
      if (ax < -0.4 || b(14)) p.left = true;
      if (ax > 0.4 || b(15)) p.right = true;
      if (ay < -0.6 || b(12)) p.up = true;
      if (ay > 0.5 || b(13)) p.down = true;
      if (b(0)) p.jump = true;
      if (b(1) || b(5) || b(7)) p.dash = true;
      if (b(2) || b(6)) p.fire = true;
      if (b(3) || b(4)) p.super = true;
      if (b(9)) p.pause = true;
      if (b(8)) p.emote = true;
      if (Object.keys(p).length) this.usingPad = true;
    }
  },

  update() {
    this.pollPad();
    const held = {};
    for (const code of this.codes) for (const a of this.keyMap[code]) held[a] = true;
    this.prev = this.cur;
    const c = {};
    for (const a of this.actions) c[a] = !!(held[a] || this.touch[a] || this.pad[a] || this.latch[a]);
    this.latch = {};
    this.cur = c;
  },
  down(a) { return !!this.cur[a]; },
  pressed(a) { return !!this.cur[a] && !this.prev[a]; },
  clear() { this.cur = {}; this.prev = {}; this.latch = {}; this.touch = {}; },
};
