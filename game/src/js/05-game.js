// Motor del juego: carga de niveles, reglas, combate y cámara.

const SUPER_KIND = { blaster: 'bullet', escopeta: 'pellet', rayo: 'ray', bomba: 'bomb', dagas: 'dagger', puno: null };
const SUPER_COLOR = { blaster: '#ffe14a', escopeta: '#ff9a2e', rayo: '#5ae0ff', bomba: '#ff5a3a', dagas: '#7dff5a', puno: '#ffffff' };

const Game = {
  state: 'boot',  // boot | menu | play | pause | popup | done
  mode: 'level',  // level | endless
  levelIndex: 0,
  level: null, def: null, player: null,
  enemies: [], items: [], plats: [], projs: [], parts: [], rings: [], texts: [], ghosts: [], peeks: [],
  flags: [], signs: [], exits: [], torches: [], lavaLights: [],
  cam: { x: 0, y: 0 }, camR: { x: 0, y: 0 }, shakeT: 0, shakeMag: 0, frame: 0,
  abil: new Set(), keys: 0, checkpoint: null, run: null,
  boss: null, bossTrigger: null, bossDone: false, arena: null,
  bannerObj: null, nearSign: null, bumps: {}, powerBlocks: [], powerIdx: 0,
  endless: null, spawnIdx: 0, demo: null, skin: 'clasico', attack: 'blaster', flashT: 0, superFlash: 0,
  peekT: 400, thunderT: 600, doorMsgT: 0,
  mods: new Set(), wind: 0, windT: 0, windDir: -1, gas: null, gemGoal: 0, portalOpen: true,
  buf: null, bctx: null, light: null, lctx: null,

  has(a) { return this.abil.has(a); },

  // ---------- Carga ----------
  startLevel(i) {
    this.mode = 'level';
    this.levelIndex = i;
    this.load(buildLevel(LEVELS[i]));
    Sound.music(this.def.music);
    this.state = 'play';
    UI.onGameStart();
    this.banner(this.def.id + '  ' + this.def.name, WORLD_INFO[this.def.world].name, 160);
  },

  startEndless() {
    this.mode = 'endless';
    const L = Endless.create();
    this.load(L);
    this.spawnIdx = L.spawns.length;
    const p = this.player;
    this.endless = { wallX: p.x - 260, speed: 1.05, dist: 0, startX: p.x, theme: 1, caught: false };
    Sound.music('endless');
    this.state = 'play';
    UI.onGameStart();
    this.banner('MODO INFINITO', '¡Corre, que viene Verity!', 160, '#ffe14a');
  },

  load(L) {
    this.level = L; this.def = L.def;
    this.enemies = []; this.items = []; this.plats = []; this.projs = []; this.parts = []; this.rings = [];
    this.texts = []; this.ghosts = []; this.peeks = []; this.flags = []; this.signs = []; this.exits = [];
    this.keys = 0; this.boss = null; this.bossTrigger = null; this.bossDone = false; this.arena = null;
    this.bannerObj = null; this.bumps = {}; this.powerBlocks = []; this.powerIdx = 0; this.nearSign = null;
    this.peekT = 400; this.thunderT = irand(500, 900); this.flashT = 0; this.superFlash = 0; this.doorMsgT = 0;
    this.run = { subs: 0, diamonds: [false, false, false], deaths: 0, damage: 0, frames: 0, kills: 0, gems: 0 };
    this.pin = null; this.hitStop = 0;
    this.abil = new Set([...(L.def.abil || []), ...Save.data.abilities]);
    this.skin = Save.data.skin;
    const sk = SKINS.find((s) => s.id === this.skin) || SKINS[0];
    this.attack = sk.attack || 'blaster';
    this.mods = new Set(L.def.mods || []);
    this.wind = 0; this.windT = 0; this.windDir = -1;
    this.gemGoal = this.mods.has('gemas') ? L.def.gemGoal || 10 : 0;
    this.portalOpen = !this.gemGoal;
    this.diamondIdx = 0;
    this.player = null;
    for (const s of L.spawns) this.spawn(s);
    if (!this.player) this.player = new Player(32, 100);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (L.get(x, y) === T.POWER) this.powerBlocks.push([x, y]);
    this.torches = L.decor.filter((d) => d.kind === 'torch');
    this.checkpoint = { x: this.player.x, y: this.player.y };
    this.gas = this.mods.has('gas') ? { x: this.player.x - 280, speed: 0.62, hurtT: 0, name: L.def.gasName || 'GAS' } : null;
    L.onChange = (x, y) => { if (R3D.active) R3D.dirty(x, y); };
    this.updateCamera(true);
    if (R3D.active) R3D.setLevel(L);
  },

  spawn(s) {
    const cx = s.x * TILE + 8, cy = s.y * TILE + 8, by = (s.y + 1) * TILE;
    const it = (kind, extra) => this.items.push(new Item(kind, cx, cy, extra));
    const en = (E) => this.enemies.push(new E(cx, by));
    switch (s.ch) {
      case 'P': this.player = new Player(cx - 5, by - 22); break;
      case 'o': it('sub'); break;
      case 'O': it('bigsub'); break;
      case 'e': it('gem'); break;
      case 'D': {
        const idx = this.diamondIdx++;
        const info = Save.data.levels[this.def.id];
        it('diamond', { idx, old: !!(info && info.diamonds[idx]) });
        break;
      }
      case 'H': it('heart'); break;
      case 'K': it('key'); break;
      case 'A': it('orb', { ability: this.def.orb || 'double' }); break;
      case 'C': this.flags.push({ x: cx - 2, y: by - 28, w: 12, h: 28, active: false, t: 0 }); break;
      case 'E': this.exits.push({ x: cx - 13, y: by - 40, w: 26, h: 40, t: 0 }); break;
      case 'T': this.signs.push({ x: cx - 7, y: by - 14, w: 14, h: 14, text: s.text }); break;
      case 'M': this.plats.push(new Platform('h', cx, by, this.plats.length)); break;
      case 'N': this.plats.push(new Platform('v', cx, by, this.plats.length)); break;
      case 'F': this.plats.push(new Platform('fall', cx, by, this.plats.length)); break;
      case 'z': en(Zombie); break;
      case 'x': en(Exploton); break;
      case 'b': en(Bat); break;
      case 's': en(Spider); break;
      case 'k': en(Skeleton); break;
      case 'g': en(Gelatina); break;
      case 'V': en(Verity); break;
      case 'h': en(Fantasma); break;
      case 'm': en(Momia); break;
      case 'c': en(Escorpion); break;
      case 'u': en(Buitre); break;
      case 'n': en(Muneco); break;
      case 'p': en(Pinguino); break;
      case 'y': en(YetiMini); break;
      case 'r': en(Robot); break;
      case 't': en(Torreta); break;
      case 'd': en(Dron); break;
      case 'Z': this.enemies.push(new Carambano(cx, by)); break;
      case 'X': en(Caja); break;
      case 'q': en(Cofre); break;
      case 'note': it('note', { idx: s.note, old: !!Save.data.notes[s.note] }); break;
      case 'W': this.bossTrigger = { x: cx, y: by }; break;
      default: break;
    }
  },

  toMenu() {
    this.state = 'menu';
    if (!this.demo) this.demo = { L: buildLevel(LEVELS[0]), x: 40 };
    Sound.music('menu');
  },

  // ---------- Reglas ----------
  respawn() {
    if (this.mode === 'endless') { this.endlessOver(); return; }
    const p = this.player, c = this.checkpoint;
    Object.assign(p, { dead: false, x: c.x, y: c.y, vx: 0, vy: 0, hp: p.maxHp, invuln: 90, power: null, shield: false, pounding: false, dashT: 0, riding: null, facing: 1, wallLock: 0, ammo: 3 });
    for (const e of this.enemies) if (e.isVerity) e.reset();
    this.projs = [];
    if (this.boss) {
      for (const [x, y] of this.def.boss.gate) this.level.set(x, y, T.AIR);
      this.boss = null; this.arena = null;
      this.enemies = this.enemies.filter((e) => e.kind !== 'carambano' || e.state === 'hang');
      this.resetPowerBlocks();
      Sound.music(this.def.music);
    }
    if (this.gas) this.gas.x = Math.min(this.gas.x, c.x - 240);
    this.updateCamera(true);
  },

  addSubs(n, x, y) {
    Save.addSubs(n);
    this.run.subs += n;
    this.floatText(x, y - 6, '+' + n, '#ffffff');
  },

  addSuper(v) {
    const p = this.player;
    if (!p || p.superCharge >= 1) return;
    p.superCharge = Math.min(1, p.superCharge + v);
    if (p.superCharge >= 1) { Sound.play('superReady'); this.floatText(p.cx, p.y - 14, '¡SÚPER LISTO!', '#ffe14a'); }
  },

  collect(it) {
    it.taken = true;
    const p = this.player, cx = it.x + it.w / 2, cy = it.y + it.h / 2;
    switch (it.kind) {
      case 'sub': this.addSubs(1, cx, cy); Sound.play('coin'); this.burst(cx, cy, 5, '#ff4040', 1); break;
      case 'bigsub': this.addSubs(5, cx, cy); Sound.play('bigcoin'); this.burst(cx, cy, 10, '#ffc62e', 1.5); break;
      case 'gem':
        Save.addGems(1); this.run.gems++;
        Sound.play('gem'); this.burst(cx, cy, 10, '#c77dff', 1.6);
        this.floatText(cx, cy - 6, this.gemGoal ? this.run.gems + '/' + this.gemGoal : '+1 gema', '#e0b0ff');
        this.addSuper(0.05);
        if (this.gemGoal && !this.portalOpen && this.run.gems >= this.gemGoal) {
          this.portalOpen = true;
          Sound.play('orb'); this.banner('¡PORTAL ABIERTO!', '¡Ya tienes las ' + this.gemGoal + ' gemas!', 140, '#c77dff');
        }
        break;
      case 'cube':
        p.cubes++; p.maxHp = Math.min(6, p.maxHp + 1); p.hp = Math.min(p.maxHp, p.hp + 1);
        Sound.play('cube'); this.burst(cx, cy, 16, '#3fdc5a', 2);
        this.banner('¡CUBO DE PODER!', '+1 vida y más daño (' + p.cubes + ')', 90, '#5ee06a');
        if (p.cubes >= 3) Ach.unlock('cubos3');
        break;
      case 'diamond':
        this.run.diamonds[it.idx] = true;
        Sound.play('diamond'); this.burst(cx, cy, 16, '#4ee6e6', 2);
        this.floatText(cx, cy - 8, '¡DIAMANTE!', '#7ff6ff');
        break;
      case 'heart':
        if (p.hp < p.maxHp) p.hp++; else this.addSubs(3, cx, cy);
        Sound.play('heart'); this.burst(cx, cy, 8, '#ff2e4d', 1.5);
        break;
      case 'key': this.keys++; Sound.play('key'); this.floatText(cx, cy - 8, '¡LLAVE!', '#ffd23f'); break;
      case 'power': this.givePower(it.type); break;
      case 'orb': this.unlockAbility(it.ability); break;
      case 'note': {
        const first = !Save.data.notes[it.idx];
        Save.data.notes[it.idx] = true; Save.save();
        Sound.play('page'); this.burst(cx, cy, 12, '#ffe680', 1.5);
        if (first) this.addSubs(10, cx, cy);
        if (NOTES.every((n, i) => Save.data.notes[i])) Ach.unlock('notas');
        UI.notePopup(it.idx, first);
        break;
      }
    }
  },

  showPin() {
    const p = this.player;
    if (!p || p.dead) return;
    this.pin = { id: PINS[(this.pinIdx = ((this.pinIdx || 0) + 1) % PINS.length)], t: 0 };
    Sound.play('pin');
    Save.data.stats.pins++;
    Ach.unlock('pin');
  },

  givePower(type) {
    const p = this.player, info = POWER_INFO[type];
    if (type === 'shield') p.shield = true;
    else p.power = { type, time: info.time, max: info.time };
    Sound.play('power');
    this.banner(info.name.toUpperCase(), type === 'laser' ? 'Tus disparos atraviesan y hacen más daño' : type === 'magnet' ? 'Atrae los subs y las gemas' : type === 'shield' ? 'Te protege de un golpe' : '¡Más rápido!', 110, info.color);
    this.burst(p.cx, p.cy, 14, info.color, 2);
  },

  unlockAbility(a) {
    this.abil.add(a);
    if (!Save.data.abilities.includes(a)) Save.data.abilities.push(a);
    Save.save();
    Sound.play('orb'); this.shake(4);
    this.burst(this.player.cx, this.player.cy, 24, ABILITY_INFO[a].color, 3);
    UI.abilityPopup(a);
  },

  // ---------- Combate ----------
  playerAttack(p) {
    const type = this.attack, f = p.facing;
    const laser = p.power && p.power.type === 'laser';
    const dmg = 1 + Math.floor(p.cubes / 2) + (laser ? 1 : 0);
    const x = f > 0 ? p.x + p.w - 2 : p.x - 6, y = p.y + 8;
    const shoot = (kind, vx, vy, extra) => this.projs.push(new Proj(kind, x, y, vx, vy, 'player', Object.assign({ dmg, pierce: laser }, extra)));
    switch (type) {
      case 'escopeta':
        for (const a of [-0.24, 0, 0.24]) shoot('pellet', f * 5.6 * Math.cos(a), 5.6 * Math.sin(a));
        Sound.play('pellet'); break;
      case 'rayo': shoot('ray', f * 8, 0, { pierce: true }); Sound.play('ray'); break;
      case 'bomba': shoot('bomb', f * 3.2 + p.vx * 0.4, -4.2, { grav: 0.25, boom: 30 }); Sound.play('throw'); break;
      case 'puno':
        shoot('punch', 0, 0, { follow: true, pierce: true, dmg: dmg + 1 });
        if (p.onGround) p.vx += f * 1.4;
        Sound.play('punch'); break;
      case 'dagas':
        for (const a of [-0.13, 0, 0.13]) shoot('dagger', f * 7 * Math.cos(a), 7 * Math.sin(a));
        Sound.play('dagger'); break;
      default: shoot('bullet', f * 6.5, 0); Sound.play('shot');
    }
    p.shootAnim = 10;
  },

  superAttack(p) {
    const color = SUPER_COLOR[this.attack] || '#ffe14a';
    Sound.play('super'); Sound.play('trumpet'); this.shake(12); vibrate(160);
    p.trumpetT = 45;
    Save.data.stats.supers++;
    p.invuln = Math.max(p.invuln, 50);
    this.superFlash = 18;
    this.ring(p.cx, p.y + p.h, color, 130); this.ring(p.cx, p.y + p.h, '#ffffff', 80);
    this.burst(p.cx, p.cy, 40, color, 4);
    const radius = this.attack === 'puno' ? 170 : 130;
    for (const e of this.enemies) if (e.alive && Math.hypot(e.cx - p.cx, e.cy - p.cy) < radius) this.hitEnemy(e, 4, 'super');
    if (this.boss && Math.abs(this.boss.cx - p.cx) < radius + 40) this.boss.hit(8, 'super');
    const kind = SUPER_KIND[this.attack];
    if (kind) {
      const n = kind === 'bomb' ? 6 : 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        this.projs.push(new Proj(kind, p.cx - 3, p.cy - 2, Math.cos(a) * 5.5, Math.sin(a) * 5.5, 'player', { dmg: 2, pierce: kind !== 'bomb', life: 34, grav: kind === 'bomb' ? 0.12 : 0, boom: 26 }));
      }
    }
    this.breakRect(p.cx - 40, p.cy - 40, 80, 80);
    this.banner('¡SÚPER!', ATTACKS[this.attack].name, 60, color);
    Ach.check();
  },

  hitEnemy(e, dmg, how) {
    if (!e.alive || e.ignoreHits) return;
    if (e.kind === 'cofre') { e.open(); return; }
    if (e.isVerity) { e.hitBy(how === 'stomp' ? 'stomp' : 'laser'); this.addSuper(0.05); return; }
    if (e.intangible && e.intangible()) return;
    if ((how === 'dash' || how === 'stomp') && e.hitCD > 0) return;
    if (how === 'dash' || how === 'stomp') e.hitCD = 14;
    e.hp -= dmg; e.flash = 10; e.hpShow = 150;
    if (!e.flyer && !e.harmless && e.kind !== 'torreta') e.vx += sign(e.cx - this.player.cx) * 1.2;
    if (!e.noStats) this.addSuper(0.06 * dmg);
    this.floatText(e.cx + rand(-4, 4), e.y - 2, '-' + dmg, dmg >= 3 ? '#ffd23f' : '#ffffff');
    if (e.hp <= 0) {
      e.kill(how);
      if (!e.noStats) this.addSuper(0.08);
      if (this.player.hidden && !e.noStats) { Save.data.stats.bushKills++; Ach.unlock('arbusto'); }
    } else Sound.play('bump');
  },

  bumpTile(tx, ty) {
    const L = this.level, t = L.get(tx, ty);
    const key = tx + ',' + ty;
    if (t === T.BONUS) {
      L.set(tx, ty, T.USED); this.bumps[key] = 8;
      this.items.push(new Item('pop', tx * TILE + 8, ty * TILE - 6));
      this.addSubs(1, tx * TILE + 8, ty * TILE - 4);
      Sound.play('coin');
    } else if (t === T.POWER) {
      L.set(tx, ty, T.USED); this.bumps[key] = 8;
      const list = this.def.powers && this.def.powers.length ? this.def.powers : ['laser'];
      const type = list[this.powerIdx++ % list.length];
      this.items.push(new Item('power', tx * TILE + 8, ty * TILE + 8, { type, rise: 16 }));
      Sound.play('bump');
    } else if (t === T.TNT) {
      this.igniteTile(tx, ty, 50);
    } else {
      this.bumps[key] = 6;
      Sound.play('bump');
    }
    for (const e of this.enemies) {
      if (e.alive && !e.isVerity && e.onGround && Math.abs(e.cx - (tx * TILE + 8)) < 14 && Math.abs(e.y + e.h - ty * TILE) < 2) this.hitEnemy(e, 3, 'bump');
    }
  },

  resetPowerBlocks() {
    if (!this.def.boss) return;
    for (const [x, y] of this.powerBlocks) if (this.level.get(x, y) === T.USED) this.level.set(x, y, T.POWER);
  },

  // La TNT (como en Minecraft) se enciende y explota poco después.
  igniteTile(tx, ty, fuse) {
    if (this.level.get(tx, ty) !== T.TNT) return false;
    this.level.set(tx, ty, T.AIR);
    this.enemies.push(new TntPrimed(tx, ty, fuse || 60));
    Sound.play('fuse');
    return true;
  },

  breakTile(tx, ty, chain) {
    if (this.level.get(tx, ty) === T.TNT) return this.igniteTile(tx, ty, chain ? irand(12, 26) : 50);
    if (this.level.get(tx, ty) !== T.BREAK) return false;
    this.level.set(tx, ty, T.AIR);
    for (let i = 0; i < 8; i++) {
      this.parts.push({ x: tx * TILE + rand(2, 14), y: ty * TILE + rand(2, 14), vx: rand(-1.8, 1.8), vy: rand(-3.5, -0.5), life: irand(24, 40), max: 40, c: choice(['#9a9a9a', '#6e6e6e', '#b5b5b5']), s: 3, g: 0.22 });
    }
    Sound.play('break'); this.shake(2);
    if (Math.random() < 0.15) this.dropCoin(tx * TILE + 8, ty * TILE + 4);
    return true;
  },

  breakRect(x, y, w, h) {
    let n = 0;
    for (let ty = Math.floor(y / TILE); ty <= Math.floor((y + h - 0.01) / TILE); ty++)
      for (let tx = Math.floor(x / TILE); tx <= Math.floor((x + w - 0.01) / TILE); tx++)
        if (this.breakTile(tx, ty)) n++;
    return n;
  },

  breakRow(xa, xb, row) {
    let n = 0;
    for (let tx = Math.floor(xa / TILE); tx <= Math.floor(xb / TILE); tx++) if (this.breakTile(tx, row)) n++;
    return n;
  },

  tryDoor(p, side) {
    const L = this.level;
    const tx = Math.floor((side > 0 ? p.x + p.w + 1 : p.x - 1) / TILE);
    let found = -1;
    for (let ty = Math.floor(p.y / TILE); ty <= Math.floor((p.y + p.h - 1) / TILE); ty++) if (L.get(tx, ty) === T.DOOR) found = ty;
    if (found < 0) return;
    if (this.keys <= 0) {
      if (this.doorMsgT <= 0) { this.floatText(p.cx, p.y - 6, 'Necesitas una LLAVE', '#ffd23f'); this.doorMsgT = 100; Sound.play('error'); }
      return;
    }
    let ty = found;
    while (L.get(tx, ty - 1) === T.DOOR) ty--;
    while (L.get(tx, ty) === T.DOOR) {
      L.set(tx, ty, T.AIR);
      this.burst(tx * TILE + 8, ty * TILE + 8, 8, '#8a5a2a', 1.5);
      ty++;
    }
    this.keys--;
    Sound.play('door'); this.shake(3);
  },

  touchesTile(e, type) {
    const L = this.level;
    const x0 = Math.floor((e.x - 1) / TILE), x1 = Math.floor((e.x + e.w + 1) / TILE);
    const y0 = Math.floor((e.y - 1) / TILE), y1 = Math.floor((e.y + e.h + 1) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (L.get(tx, ty) === type) return true;
    return false;
  },

  hazardAt(e) {
    const L = this.level;
    let res = null;
    const x0 = Math.floor(e.x / TILE), x1 = Math.floor((e.x + e.w - 0.01) / TILE);
    const y0 = Math.floor(e.y / TILE), y1 = Math.floor((e.y + e.h - 0.01) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const t = L.get(tx, ty);
        if (t === T.LAVA) {
          const top = L.get(tx, ty - 1) === T.LAVA ? 0 : 5;
          if (overlap(e, { x: tx * TILE, y: ty * TILE + top, w: TILE, h: TILE - top })) return 'lava';
        } else if (t === T.SPIKE) {
          if (overlap(e, { x: tx * TILE + 2, y: ty * TILE + 9, w: 12, h: 7 })) res = 'spike';
        } else if (t === T.SPIKE_D) {
          if (overlap(e, { x: tx * TILE + 2, y: ty * TILE, w: 12, h: 7 })) res = 'spike';
        }
      }
    }
    return res;
  },

  explosion(x, y, r, owner, dmg) {
    Sound.play('explode'); this.shake(owner === 'player' ? 5 : 9); vibrate(100);
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, s = rand(0.5, 3.2);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: irand(20, 40), max: 40, c: choice(['#ffd24a', '#ff8a1a', '#ff5a1a', '#777777', '#ffffff']), s: choice([2, 3, 4]), g: 0.05 });
    }
    this.ring(x, y, '#ffb040', r);
    const p = this.player;
    if (owner !== 'player' && !p.dead && Math.hypot(p.cx - x, p.cy - y) < r) p.hurt(x);
    for (const e of this.enemies) if (e.alive && !e.isVerity && Math.hypot(e.cx - x, e.cy - y) < r) this.hitEnemy(e, dmg || 3, 'boom');
    if ((owner === 'player' || owner === 'tnt') && this.boss) {
      const B = this.boss;
      if (Math.abs(B.cx - x) < r + B.w / 2 && Math.abs(B.y + B.h / 2 - y) < r + B.h / 2) B.hit(dmg || 2, 'shot');
    }
    const R = Math.ceil(r / TILE);
    const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
    for (let ty = cy - R; ty <= cy + R; ty++) for (let tx = cx - R; tx <= cx + R; tx++) {
      if (Math.hypot(tx * TILE + 8 - x, ty * TILE + 8 - y) < r) this.breakTile(tx, ty, true);
    }
  },

  shockwave(x, y) {
    this.ring(x, y, '#e0c0ff', 40);
    this.dust(x - 8, y); this.dust(x + 8, y);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (Math.abs(e.cx - x) < 48 && Math.abs(e.y + e.h - y) < 10) this.hitEnemy(e, 2, 'stomp');
    }
  },

  dropCoin(x, y) {
    this.items.push(new Item('sub', x, y, { phys: true, vx: rand(-1, 1), vy: -3.5 }));
  },

  // ---------- Efectos ----------
  burst(x, y, n, c, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rand(0.3, 1) * spd;
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.4, life: irand(16, 32), max: 32, c, s: Math.random() < 0.3 ? 2 : 1, g: 0.08 });
    }
  },
  dust(x, y) {
    for (let i = 0; i < 3; i++) this.parts.push({ x: x + rand(-3, 3), y: y - 1, vx: rand(-0.6, 0.6), vy: rand(-0.6, -0.1), life: 18, max: 18, c: 'rgba(225,225,225,0.8)', s: 2, g: -0.01 });
  },
  spark(x, y, c) { this.parts.push({ x, y, vx: 0, vy: -0.3, life: 14, max: 14, c, s: 1, g: 0 }); },
  ring(x, y, c, r) { this.rings.push({ x, y, c, r: 2, max: r || 18, t: 0 }); },
  ghost(p) { this.ghosts.push({ x: p.x - 3, y: p.y - 2, img: skinFrames(this.skin)[p.pose()], flip: p.facing < 0, life: 12, cx: p.cx, by: p.y + p.h, facing: p.facing }); },
  floatText(x, y, text, color) { this.texts.push({ x, y, text, color, life: 55 }); },
  shake(m) { if (!Save.data.settings.shake) return; this.shakeMag = Math.max(this.shakeMag, m); this.shakeT = 14; },
  banner(title, sub, time, color) { this.bannerObj = { title, sub: sub || '', t: 0, max: time || 120, color: color || '#ffffff' }; },

  // ---------- Fin de nivel ----------
  finishLevel() {
    const p = this.player;
    if (p.exiting || p.dead) return;
    p.exiting = 1; p.vx = 0; p.vy = 0; p.trumpetT = 50;
    Sound.play('trumpet'); Sound.play('win');
    for (const e of this.enemies) if (e.isVerity) e.leave();
  },

  completeLevel() {
    this.state = 'done';
    const def = this.def, info = Save.levelInfo(def.id);
    const first = !info.done;
    info.done = true;
    let newDiamonds = 0;
    this.run.diamonds.forEach((d, i) => { if (d && !info.diamonds[i]) { info.diamonds[i] = true; newDiamonds++; } });
    const t = this.run.frames;
    const record = !info.best || t < info.best;
    if (record) info.best = t;
    Save.data.stats.playFrames += t;
    // Jugador estelar (como en Brawl Stars): sin daño o con los 3 diamantes en la misma partida.
    const star = this.run.damage === 0 || (!def.boss && this.run.diamonds.every(Boolean));
    if (star) Save.data.stats.starPlayer++;
    let trophies = (first ? 10 : 1) + newDiamonds * 3 + (def.boss && first ? 20 : 0) + (star ? 5 : 0);
    Save.data.trophies += trophies;
    const drops = [];
    if (first) drops.push(def.boss ? 2 : 0);
    if (newDiamonds === 3 || (first && this.run.damage === 0)) drops.push(1);
    drops.forEach((r) => Save.addDrop(r));
    if (def.id === '1-1') Ach.unlock('primer');
    if (def.id === '1-3') Ach.unlock('mundo1');
    if (def.id === '2-3') Ach.unlock('mundo2');
    if (def.id === '4-3') Ach.unlock('mundo4');
    if (this.run.damage === 0) Ach.unlock('nodmg');
    if (def.speedGoal && t < def.speedGoal) Ach.unlock('speed');
    Ach.check();
    Save.save();
    const result = { def, run: this.run, info, first, record: record && !first, newDiamonds, time: t, trophies, drops, star };
    if (def.final) UI.showEnding(result); else UI.showComplete(result);
  },

  startBoss() {
    const b = this.def.boss;
    for (const [x, y] of b.gate) { this.level.set(x, y, T.ALT); this.burst(x * TILE + 8, y * TILE + 8, 10, '#aaaaaa', 2); }
    const B = BOSS_TYPES[b.type || 'verity'];
    this.boss = new B({ x0: b.x0, x1: b.x1, floorY: this.bossTrigger.y });
    this.arena = { x0: b.x0 * TILE, x1: b.x1 * TILE };
    Sound.music('boss'); Sound.play('door'); this.shake(6);
    const tips = { verity: '¡Salta sobre ella cuando quede mareada!', yeti: '¡Dispárale y esquiva sus bolas de nieve!', robot: '¡Salta su láser y destruye sus cohetes!' };
    this.banner(this.boss.name, tips[this.boss.type] || '', 180, '#ffe14a');
  },

  bossDefeated() {
    const b = this.boss;
    this.bossDone = true;
    this.boss = null;
    this.exits.push({ x: (b.x0 + b.x1) / 2 - 13, y: b.floor - 40, w: 26, h: 40, t: 0 });
    for (const pr of this.projs) pr.dead = true;
    for (const e of this.enemies) if (e.alive && (e.kind === 'dron' || e.kind === 'carambano')) { e.alive = false; e.gone = true; this.burst(e.cx, e.cy, 8, '#ffffff', 2); }
    Sound.music('menu');
    this.banner('¡' + b.name + ' DERROTADO!', '¡Entra al portal!', 220, '#ffe14a');
    Save.data.stats.bossWins++;
    Ach.unlock({ verity: 'verity', yeti: 'yeti', robot: 'campeon' }[b.type] || 'verity');
    Save.save();
  },

  endlessOver() {
    this.state = 'done';
    const E = this.endless;
    const newBest = E.dist > Save.data.endlessBest;
    if (newBest) Save.data.endlessBest = E.dist;
    Save.data.stats.playFrames += this.run.frames;
    const trophies = Math.min(30, Math.floor(E.dist / 100));
    Save.data.trophies += trophies;
    const drops = [];
    if (E.dist >= 500) drops.push(E.dist >= 1500 ? 2 : E.dist >= 1000 ? 1 : 0);
    drops.forEach((r) => Save.addDrop(r));
    Ach.check();
    Save.save();
    UI.showEndlessOver({ dist: E.dist, subs: this.run.subs, best: Save.data.endlessBest, newBest, caught: E.caught, trophies, drops });
  },

  // ---------- Bucle ----------
  update() {
    this.frame++;
    if (this.state === 'menu' && this.demo) { this.demo.x += 0.45; return; }
    if (this.state !== 'play') return;
    if (Input.pressed('pause')) { UI.pause(); return; }
    // Mini pausa al eliminar a un enemigo para que el golpe se sienta.
    if (this.hitStop > 0) { this.hitStop--; return; }
    if (Input.pressed('emote')) this.showPin();
    if (this.pin && ++this.pin.t > 110) this.pin = null;
    const p = this.player;
    if (!p.exiting && !p.dead) this.run.frames++;

    this.updateMods();
    for (const q of this.plats) q.update();
    if (p.riding && p.riding.active && !p.dead) { p.x += p.riding.dx; p.y += p.riding.dy; }
    p.update();
    if (this.state !== 'play') return;

    this.updateEnemies();
    this.updateBoss();
    if (this.bossTrigger && !this.boss && !this.bossDone && !p.dead && p.x > this.bossTrigger.x + 8) this.startBoss();

    for (const pr of this.projs) pr.update();
    this.projs = this.projs.filter((pr) => !pr.dead);

    for (const it of this.items) {
      it.update();
      if (!it.taken && it.kind !== 'pop' && it.rise <= 0 && !p.dead && !p.exiting && overlap(p, it)) this.collect(it);
    }
    this.items = this.items.filter((it) => !it.taken || (it.kind === 'pop' && it.t <= 28));

    for (const f of this.flags) {
      f.t++;
      if (!f.active && !p.dead && overlap(p, f)) {
        f.active = true;
        this.checkpoint = { x: f.x, y: f.y + f.h - p.h };
        Sound.play('checkpoint');
        this.banner('¡PUNTO DE CONTROL!', '', 80, '#5ee06a');
        this.burst(f.x + 6, f.y + 6, 14, '#5ee06a', 2);
        for (const e of this.enemies) if (e.isVerity && e.sx < f.x) e.leave();
        if (p.hp < p.maxHp) p.hp = p.maxHp;
        Save.save();
      }
    }
    for (const ex of this.exits) {
      ex.t++;
      if (!p.exiting && !p.dead && overlap(p, { x: ex.x + 6, y: ex.y + 8, w: 14, h: 32 })) {
        if (!this.portalOpen) {
          if (this.doorMsgT <= 0) { this.floatText(p.cx, p.y - 8, 'Faltan ' + (this.gemGoal - this.run.gems) + ' gemas', '#e0b0ff'); this.doorMsgT = 90; Sound.play('error'); }
          continue;
        }
        p.x = ex.x + 13 - p.w / 2;
        this.finishLevel();
      }
    }
    if (p.exiting > 55 && this.state === 'play') { this.completeLevel(); return; }

    this.nearSign = null;
    for (const s of this.signs) if (Math.abs(s.x + 7 - p.cx) < 22 && Math.abs(s.y + 7 - p.cy) < 30) this.nearSign = s;

    if (this.mode === 'endless') this.updateEndless();
    this.updatePeeks();

    for (const k in this.bumps) if (--this.bumps[k] <= 0) delete this.bumps[k];
    for (const q of this.parts) { q.x += q.vx; q.y += q.vy; q.vy += q.g; q.life--; }
    this.parts = this.parts.filter((q) => q.life > 0);
    if (this.parts.length > 500) this.parts.splice(0, this.parts.length - 500);
    for (const r of this.rings) { r.t++; r.r += (r.max - r.r) * 0.2; }
    this.rings = this.rings.filter((r) => r.t < 18);
    for (const g of this.ghosts) g.life--;
    this.ghosts = this.ghosts.filter((g) => g.life > 0);
    for (const t of this.texts) { t.life--; t.y -= 0.4; }
    this.texts = this.texts.filter((t) => t.life > 0);
    if (this.texts.length > 40) this.texts.splice(0, this.texts.length - 40);
    if (this.bannerObj && ++this.bannerObj.t > this.bannerObj.max) this.bannerObj = null;
    if (this.shakeT > 0) { this.shakeT--; if (this.shakeT === 0) this.shakeMag = 0; }
    if (this.doorMsgT > 0) this.doorMsgT--;
    if (this.flashT > 0) this.flashT--;
    if (this.superFlash > 0) this.superFlash--;
    if (this.frame % 300 === 0) Ach.check();

    this.updateCamera(false);
  },

  updateEnemies() {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive) { if (e.dying > 0) e.dying--; continue; }
      e.update();
      if (e.tick) e.tick();
      if (e.hitCD > 0) e.hitCD--;
      if (!e.alive || p.dead || p.exiting || !overlap(p, e)) continue;
      const fromTop = p.pounding || (p.vy > 0 && p.prevY + p.h <= e.y + 6);
      if (e.harmless) {
        if (e.kind === 'cofre') { e.open(); continue; }
        if (e.ignoreHits) continue;
        if (p.dashT > 0) this.hitEnemy(e, 3, 'dash');
        else if (fromTop) { this.hitEnemy(e, 2, 'stomp'); p.vy = -6; p.noCut = true; p.pounding = false; }
        continue;
      }
      if (e.kind === 'carambano') {
        if (e.harmful) { p.hurt(e.cx); e.alive = false; e.gone = true; this.burst(e.cx, e.cy, 10, '#e8faff', 2); Sound.play('freeze'); }
        continue;
      }
      if (e.intangible && e.intangible()) continue;
      if (e.isVerity) {
        if (!e.harmful || p.dashT > 0) continue;
        if (p.vy > 0 && p.prevY + p.h <= e.y + 8) { e.hitBy('stomp'); p.vy = -7; p.noCut = true; continue; }
        p.hurt(e.cx);
        continue;
      }
      if (p.dashT > 0) { this.hitEnemy(e, 3, 'dash'); continue; }
      if (fromTop && e.stompable) {
        this.hitEnemy(e, 2, 'stomp');
        p.vy = Input.down('jump') ? -8.4 : -6.2; p.noCut = true; p.pounding = false;
        p.combo++;
        if (p.combo > 1) { this.addSubs(p.combo, e.cx, e.y - 6); this.floatText(e.cx, e.y - 16, 'COMBO x' + p.combo, '#ffd23f'); }
      } else if (p.invuln === 0) {
        p.hurt(e.cx);
      }
    }
    this.enemies = this.enemies.filter((e) => e.alive || e.dying > 0 || (e.isVerity && !e.gone));
  },

  updateBoss() {
    const B = this.boss, p = this.player;
    if (!B) return;
    B.update();
    if (!this.boss || p.dead || p.exiting) return;
    if (B.stompCD > 0) B.stompCD--;
    const hb = B.hitbox();
    if (B.state === 'dead' || B.state === 'intro' || B.state === 'hide' || !overlap(p, hb)) return;
    const fromTop = p.pounding || (p.vy > 0 && p.prevY + p.h <= hb.y + 12);
    if (fromTop && B.vulnerableTop()) {
      if (!B.stompCD) { B.hit(B.stompDamage(), 'stomp'); B.stompCD = 20; }
      p.vy = -8; p.noCut = true; p.pounding = false;
    } else if (B.harmful() && p.dashT === 0) p.hurt(B.cx);
  },

  // Modificadores del nivel: viento, gas venenoso, clima.
  updateMods() {
    const p = this.player;
    if (this.mods.has('tormenta') || this.mods.has('viento')) {
      this.windT++;
      const cycle = this.windT % 420;
      if (cycle === 250) { this.windDir = Math.random() < 0.7 ? -1 : 1; this.floatText(p.cx, p.y - 16, '¡RÁFAGA!', '#ffe6b0'); Sound.play('wind'); }
      const k = cycle >= 290 && cycle < 400 ? Math.sin(((cycle - 290) / 110) * Math.PI) : 0;
      this.wind = this.windDir * 0.85 * k;
      if (k > 0.2 && this.frame % 2 === 0) {
        this.parts.push({ x: this.cam.x + (this.windDir > 0 ? -10 : VW + 10), y: this.cam.y + rand(10, VH - 10), vx: this.windDir * rand(5, 8), vy: rand(-0.3, 0.3), life: 70, max: 70, c: 'rgba(255,240,210,0.55)', s: 1, g: 0, streak: true });
      }
    } else this.wind = 0;
    const G = this.gas;
    if (G && !p.dead && !p.exiting) {
      if (this.run.frames > 90) G.x += G.speed;
      G.x = Math.max(G.x, this.cam.x - 200);
      if (p.cx < G.x) {
        if (++G.hurtT >= 75) { G.hurtT = 0; p.invuln = 0; if (p.hurt(G.x - 200)) { p.vx = 3; Sound.play('gas'); } }
      } else G.hurtT = 45;
      for (const e of this.enemies) if (e.alive && !e.isVerity && !e.noStats && e.cx < G.x - 20 && this.frame % 60 === 0) this.hitEnemy(e, 1, 'gas');
    }
  },

  updateEndless() {
    const L = this.level, E = this.endless, p = this.player;
    Endless.extend(L, Math.floor((this.cam.x + VW) / TILE) + 48);
    while (this.spawnIdx < L.spawns.length) this.spawn(L.spawns[this.spawnIdx++]);
    if (!p.dead) {
      E.dist = Math.max(E.dist, Math.floor((p.x - E.startX) / TILE));
      E.speed = Math.min(2.25, 1.05 + E.dist / 900);
      E.wallX = Math.max(E.wallX + E.speed, this.cam.x - 150);
      if (p.x < E.wallX + 30) { E.caught = true; p.die(); Sound.play('verity'); }
    } else {
      E.wallX += 1;
    }
    const th = Endless.themeAt(Math.floor(p.cx / TILE));
    if (th !== E.theme) {
      E.theme = th; this.banner(WORLD_INFO[th].name.toUpperCase(), E.dist + ' m', 120);
      if (R3D.active) R3D.setEnv(th);
    }
    const minX = this.cam.x - 320;
    this.enemies = this.enemies.filter((e) => e.x > minX);
    this.items = this.items.filter((i) => i.x > minX);
    this.plats = this.plats.filter((q) => q.bx > minX);
    if (E.dist >= 500) Ach.unlock('inf500');
    if (E.dist >= 2000) Ach.unlock('inf2000');
  },

  updatePeeks() {
    const L = this.level;
    // Verity se asoma por las esquinas: mucho en la mansión y, a veces, en los demás mundos.
    if (!this.boss && this.mode === 'level') {
      if (--this.peekT <= 0) {
        this.peekT = L.world === 3 ? irand(420, 900) : irand(1300, 2600);
        // Busca esquinas de pared visibles (bloque sólido con aire a un lado) o,
        // en zonas abiertas, un trozo de suelo por detrás del que asomar la cabeza.
        const walls = [], floors = [];
        const x0 = Math.floor(this.cam.x / TILE) + 1, x1 = Math.floor((this.cam.x + VW) / TILE) - 1;
        const y0 = Math.floor(this.cam.y / TILE) + 2, y1 = Math.floor((this.cam.y + VH) / TILE) - 1;
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
          if (!L.solid(tx, ty) || Math.abs(tx * TILE + 8 - this.player.cx) < 56) continue;
          if (L.solid(tx, ty - 1)) {
            if (L.get(tx - 1, ty) === T.AIR) walls.push({ tx, ty, side: -1 });
            else if (L.get(tx + 1, ty) === T.AIR) walls.push({ tx, ty, side: 1 });
          } else if (L.get(tx, ty - 1) === T.AIR && L.get(tx, ty - 2) === T.AIR) floors.push({ tx, ty, side: 0 });
        }
        const spots = walls.length && (!floors.length || Math.random() < 0.6) ? walls : floors;
        if (spots.length) {
          this.peeks.push(Object.assign(choice(spots), { t: 0 }));
          Sound.play('heartbeat');
        }
      }
      if (L.world === 3 && --this.thunderT <= 0) { this.thunderT = irand(900, 1600); this.flashT = 14; Sound.play('thunder'); }
    }
    for (const pk of this.peeks) pk.t++;
    this.peeks = this.peeks.filter((pk) => pk.t < 120);
  },

  updateCamera(instant) {
    const p = this.player, L = this.level;
    let tx = p.cx + p.facing * 36 - VW / 2;
    let ty = p.cy - VH * 0.56;
    if (this.arena) {
      const a = this.arena;
      if (a.x1 - a.x0 + 32 <= VW) tx = (a.x0 + a.x1) / 2 - VW / 2;
      else tx = clamp(tx, a.x0 - 16, a.x1 + 16 - VW);
    } else {
      tx = clamp(tx, 0, Math.max(0, L.w * TILE - VW));
    }
    ty = clamp(ty, 0, Math.max(0, L.h * TILE - VH));
    if (instant) { this.cam.x = tx; this.cam.y = ty; }
    else { this.cam.x = lerp(this.cam.x, tx, 0.14); this.cam.y = lerp(this.cam.y, ty, 0.1); }
  },

  // Posición en pantalla (píxeles del canvas) de un punto del mundo.
  toScreen(x, y, W, H) {
    if (R3D.active) return R3D.project(x, y);
    const S = H / VH;
    return { x: (x - this.camR.x) * S, y: (y - this.camR.y) * S };
  },
};
