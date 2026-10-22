// Motor del juego: carga de niveles, reglas, cámara y dibujo.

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
  endless: null, spawnIdx: 0, demo: null, skin: 'clasico', flashT: 0, peekT: 400, thunderT: 600, doorMsgT: 0,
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
    this.peekT = 400; this.thunderT = irand(500, 900); this.flashT = 0; this.doorMsgT = 0;
    this.run = { subs: 0, diamonds: [false, false, false], deaths: 0, damage: 0, frames: 0, kills: 0 };
    this.abil = new Set([...(L.def.abil || []), ...Save.data.abilities]);
    this.skin = Save.data.skin;
    this.diamondIdx = 0;
    this.player = null;
    for (const s of L.spawns) this.spawn(s);
    if (!this.player) this.player = new Player(32, 100);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (L.get(x, y) === T.POWER) this.powerBlocks.push([x, y]);
    this.torches = L.decor.filter((d) => d.kind === 'torch');
    this.checkpoint = { x: this.player.x, y: this.player.y };
    this.updateCamera(true);
  },

  spawn(s) {
    const cx = s.x * TILE + 8, cy = s.y * TILE + 8, by = (s.y + 1) * TILE;
    const it = (kind, extra) => this.items.push(new Item(kind, cx, cy, extra));
    switch (s.ch) {
      case 'P': this.player = new Player(cx - 5, by - 22); break;
      case 'o': it('sub'); break;
      case 'O': it('bigsub'); break;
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
      case 'z': this.enemies.push(new Zombie(cx, by)); break;
      case 'x': this.enemies.push(new Exploton(cx, by)); break;
      case 'b': this.enemies.push(new Bat(cx, by)); break;
      case 's': this.enemies.push(new Spider(cx, by)); break;
      case 'k': this.enemies.push(new Skeleton(cx, by)); break;
      case 'g': this.enemies.push(new Gelatina(cx, by)); break;
      case 'V': this.enemies.push(new Verity(cx, by)); break;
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
    Object.assign(p, { dead: false, x: c.x, y: c.y, vx: 0, vy: 0, hp: p.maxHp, invuln: 90, power: null, shield: false, pounding: false, dashT: 0, riding: null, facing: 1, wallLock: 0 });
    for (const e of this.enemies) if (e.isVerity) e.reset();
    this.projs = [];
    if (this.boss) {
      for (const [x, y] of this.def.boss.gate) this.level.set(x, y, T.AIR);
      this.boss = null; this.arena = null;
      this.resetPowerBlocks();
      Sound.music(this.def.music);
    }
    this.updateCamera(true);
  },

  addSubs(n, x, y) {
    Save.addSubs(n);
    this.run.subs += n;
    this.floatText(x, y - 6, '+' + n, '#ffffff');
  },

  collect(it) {
    it.taken = true;
    const p = this.player, cx = it.x + it.w / 2, cy = it.y + it.h / 2;
    switch (it.kind) {
      case 'sub': this.addSubs(1, cx, cy); Sound.play('coin'); this.burst(cx, cy, 5, '#ff4040', 1); break;
      case 'bigsub': this.addSubs(5, cx, cy); Sound.play('bigcoin'); this.burst(cx, cy, 10, '#ffc62e', 1.5); break;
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
    }
  },

  givePower(type) {
    const p = this.player, info = POWER_INFO[type];
    if (type === 'shield') p.shield = true;
    else p.power = { type, time: info.time, max: info.time };
    Sound.play('power');
    this.banner(info.name.toUpperCase(), type === 'laser' ? 'Pulsa LÁSER para disparar' : type === 'magnet' ? 'Atrae los subs' : type === 'shield' ? 'Te protege de un golpe' : '¡Más rápido!', 110, info.color);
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
    } else {
      this.bumps[key] = 6;
      Sound.play('bump');
    }
    for (const e of this.enemies) {
      if (e.alive && !e.isVerity && e.onGround && Math.abs(e.cx - (tx * TILE + 8)) < 14 && Math.abs(e.y + e.h - ty * TILE) < 2) e.kill('bump');
    }
  },

  resetPowerBlocks() {
    if (!this.def.boss) return;
    for (const [x, y] of this.powerBlocks) if (this.level.get(x, y) === T.USED) this.level.set(x, y, T.POWER);
  },

  breakTile(tx, ty) {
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

  explosion(x, y, r) {
    Sound.play('explode'); this.shake(9); vibrate(120);
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, s = rand(0.5, 3.2);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: irand(20, 40), max: 40, c: choice(['#ffd24a', '#ff8a1a', '#ff5a1a', '#777777', '#ffffff']), s: choice([2, 3, 4]), g: 0.05 });
    }
    this.ring(x, y, '#ffb040', r);
    const p = this.player;
    if (!p.dead && Math.hypot(p.cx - x, p.cy - y) < r) p.hurt(x);
    for (const e of this.enemies) if (e.alive && !e.isVerity && Math.hypot(e.cx - x, e.cy - y) < r) e.kill('boom');
    const R = Math.ceil(r / TILE);
    const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
    for (let ty = cy - R; ty <= cy + R; ty++) for (let tx = cx - R; tx <= cx + R; tx++) {
      if (Math.hypot(tx * TILE + 8 - x, ty * TILE + 8 - y) < r) this.breakTile(tx, ty);
    }
  },

  shockwave(x, y) {
    this.ring(x, y, '#e0c0ff', 40);
    this.dust(x - 8, y); this.dust(x + 8, y);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (Math.abs(e.cx - x) < 48 && Math.abs(e.y + e.h - y) < 10) {
        if (e.isVerity) e.hitBy('stomp'); else e.kill('stomp');
      }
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
  ghost(p) { this.ghosts.push({ x: p.x - 3, y: p.y - 2, img: skinFrames(this.skin)[p.pose()], flip: p.facing < 0, life: 12 }); },
  floatText(x, y, text, color) { this.texts.push({ x, y, text, color, life: 55 }); },
  shake(m) { if (!Save.data.settings.shake) return; this.shakeMag = Math.max(this.shakeMag, m); this.shakeT = 14; },
  banner(title, sub, time, color) { this.bannerObj = { title, sub: sub || '', t: 0, max: time || 120, color: color || '#ffffff' }; },
  drawStars(ctx, x, y, t) {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.12 + i * 2.09;
      ctx.fillStyle = i === 1 ? '#ffffff' : '#ffe14a';
      ctx.fillRect(Math.round(x + Math.cos(a) * 8) - 1, Math.round(y + Math.sin(a) * 3) - 1, 2, 2);
    }
  },

  // ---------- Fin de nivel ----------
  finishLevel() {
    const p = this.player;
    if (p.exiting || p.dead) return;
    p.exiting = 1; p.vx = 0; p.vy = 0;
    Sound.play('win');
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
    if (def.id === '1-1') Ach.unlock('primer');
    if (def.id === '1-3') Ach.unlock('mundo1');
    if (def.id === '2-3') Ach.unlock('mundo2');
    if (this.run.damage === 0) Ach.unlock('nodmg');
    if (def.speedGoal && t < def.speedGoal) Ach.unlock('speed');
    Ach.check();
    Save.save();
    const result = { def, run: this.run, info, first, record: record && !first, newDiamonds, time: t };
    if (def.boss) UI.showEnding(result); else UI.showComplete(result);
  },

  startBoss() {
    const b = this.def.boss;
    for (const [x, y] of b.gate) { this.level.set(x, y, T.ALT); this.burst(x * TILE + 8, y * TILE + 8, 10, '#aaaaaa', 2); }
    this.boss = new Boss({ x0: b.x0, x1: b.x1, floorY: this.bossTrigger.y });
    this.arena = { x0: b.x0 * TILE, x1: b.x1 * TILE };
    Sound.music('boss'); Sound.play('door'); this.shake(6);
    this.banner('VERITY GIGANTE', '¡Salta sobre ella cuando quede mareada!', 180, '#ffe14a');
  },

  bossDefeated() {
    const b = this.boss;
    this.bossDone = true;
    this.boss = null;
    this.exits.push({ x: (b.x0 + b.x1) / 2 - 13, y: b.floor - 40, w: 26, h: 40, t: 0 });
    for (const pr of this.projs) pr.dead = true;
    Sound.music('menu');
    this.banner('¡VERITY DERROTADA!', '¡Entra al portal!', 220, '#ffe14a');
    Save.data.stats.bossWins++;
    Ach.unlock('verity');
    Save.save();
  },

  endlessOver() {
    this.state = 'done';
    const E = this.endless;
    const newBest = E.dist > Save.data.endlessBest;
    if (newBest) Save.data.endlessBest = E.dist;
    Save.data.stats.playFrames += this.run.frames;
    Ach.check();
    Save.save();
    UI.showEndlessOver({ dist: E.dist, subs: this.run.subs, best: Save.data.endlessBest, newBest, caught: E.caught });
  },

  // ---------- Bucle ----------
  update() {
    this.frame++;
    if (this.state === 'menu' && this.demo) { this.demo.x += 0.45; return; }
    if (this.state !== 'play') return;
    if (Input.pressed('pause')) { UI.pause(); return; }
    const p = this.player, L = this.level;
    if (!p.exiting && !p.dead) this.run.frames++;

    for (const q of this.plats) q.update();
    if (p.riding && p.riding.active && !p.dead) { p.x += p.riding.dx; p.y += p.riding.dy; }
    p.update();
    if (this.state !== 'play') return;

    for (const e of this.enemies) {
      if (!e.alive) { if (e.dying > 0) e.dying--; continue; }
      e.update();
      if (!e.alive || p.dead || p.exiting || !overlap(p, e)) continue;
      if (e.isVerity) {
        if (!e.harmful || p.dashT > 0) continue;
        if (p.vy > 0 && p.prevY + p.h <= e.y + 8) { e.hitBy('stomp'); p.vy = -7; p.noCut = true; continue; }
        p.hurt(e.cx);
        continue;
      }
      if (p.dashT > 0) { e.kill('dash'); continue; }
      const stomp = p.pounding || (p.vy > 0 && p.prevY + p.h <= e.y + 6);
      if (stomp && e.stompable) {
        e.kill('stomp');
        p.vy = Input.down('jump') ? -8.4 : -6.2; p.noCut = true; p.pounding = false;
        p.combo++;
        if (p.combo > 1) { this.addSubs(p.combo, e.cx, e.y - 6); this.floatText(e.cx, e.y - 16, 'COMBO x' + p.combo, '#ffd23f'); }
      } else if (p.invuln === 0) {
        p.hurt(e.cx);
      }
    }
    this.enemies = this.enemies.filter((e) => e.alive || e.dying > 0 || (e.isVerity && !e.gone));

    if (this.boss) {
      const B = this.boss;
      B.update();
      if (this.boss && !p.dead && !p.exiting) {
        const hb = B.hitbox();
        if (B.state !== 'hide' && B.state !== 'dead' && B.state !== 'intro' && overlap(p, hb)) {
          if (B.vulnerable()) {
            if (p.pounding || (p.vy > 0 && p.prevY + p.h <= hb.y + 12)) { B.damage(); p.vy = -8; p.noCut = true; p.pounding = false; }
          } else if (B.harmful() && p.dashT === 0) p.hurt(B.x + B.w / 2);
        }
      }
    }
    if (this.bossTrigger && !this.boss && !this.bossDone && !p.dead && p.x > this.bossTrigger.x + 8) this.startBoss();

    for (const pr of this.projs) pr.update();
    this.projs = this.projs.filter((pr) => !pr.dead);

    for (const it of this.items) {
      it.update();
      if (!it.taken && it.kind !== 'pop' && it.rise <= 0 && !p.dead && !p.exiting && overlap(p, it)) this.collect(it);
    }
    this.items = this.items.filter((it) => !it.taken || it.kind === 'pop' && it.t <= 28);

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
    if (this.parts.length > 400) this.parts.splice(0, this.parts.length - 400);
    for (const r of this.rings) { r.t++; r.r += (r.max - r.r) * 0.2; }
    this.rings = this.rings.filter((r) => r.t < 18);
    for (const g of this.ghosts) g.life--;
    this.ghosts = this.ghosts.filter((g) => g.life > 0);
    for (const t of this.texts) { t.life--; t.y -= 0.4; }
    this.texts = this.texts.filter((t) => t.life > 0);
    if (this.bannerObj && ++this.bannerObj.t > this.bannerObj.max) this.bannerObj = null;
    if (this.shakeT > 0) { this.shakeT--; if (this.shakeT === 0) this.shakeMag = 0; }
    if (this.doorMsgT > 0) this.doorMsgT--;
    if (this.flashT > 0) this.flashT--;
    if (this.frame % 300 === 0) Ach.check();

    this.updateCamera(false);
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
    if (th !== E.theme) { E.theme = th; this.banner(WORLD_INFO[th].name.toUpperCase(), E.dist + ' m', 120); }
    const minX = this.cam.x - 320;
    this.enemies = this.enemies.filter((e) => e.x > minX);
    this.items = this.items.filter((i) => i.x > minX);
    this.plats = this.plats.filter((q) => q.bx > minX);
    if (E.dist >= 500) Ach.unlock('inf500');
    if (E.dist >= 2000) Ach.unlock('inf2000');
  },

  updatePeeks() {
    const L = this.level;
    if (L.world === 3 && !this.boss && this.mode === 'level') {
      if (--this.peekT <= 0) {
        this.peekT = irand(420, 900);
        for (let tries = 0; tries < 40; tries++) {
          const tx = irand(Math.floor(this.cam.x / TILE) + 1, Math.floor((this.cam.x + VW) / TILE) - 1);
          const ty = irand(Math.floor(this.cam.y / TILE) + 2, Math.floor((this.cam.y + VH) / TILE) - 2);
          if (!L.solid(tx, ty) || !L.solid(tx, ty - 1)) continue;
          const side = !L.solid(tx - 1, ty) ? -1 : !L.solid(tx + 1, ty) ? 1 : 0;
          if (!side || Math.abs(tx * TILE - this.player.cx) < 56) continue;
          this.peeks.push({ tx, ty, side, t: 0 });
          Sound.play('heartbeat');
          break;
        }
      }
      if (--this.thunderT <= 0) { this.thunderT = irand(900, 1600); this.flashT = 14; Sound.play('thunder'); }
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

  // ---------- Dibujo ----------
  drawBg(ctx, world, camX, camY, L) {
    const B = bgLayers(world);
    const maxY = Math.max(0, L.h * TILE - VH);
    const vy = Math.round((maxY - camY) * 0.25);
    const rep = (img, f, y) => {
      const w = img.width;
      let off = -(((camX * f) % w) + w) % w;
      for (let x = Math.round(off); x < VW; x += w) ctx.drawImage(img, x, y);
    };
    if (world === 1) {
      const g = ctx.createLinearGradient(0, 0, 0, VH);
      g.addColorStop(0, '#58b0ff'); g.addColorStop(1, '#cdefff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = '#fff6a0'; ctx.fillRect(Math.round(VW * 0.78 - camX * 0.02), 22 + vy * 0.3, 22, 22);
      ctx.fillStyle = '#ffe85a'; ctx.fillRect(Math.round(VW * 0.78 - camX * 0.02) + 3, 25 + vy * 0.3, 16, 16);
      const cw = B.clouds.width;
      let off = -(((camX * 0.12 + this.frame * 0.08) % cw) + cw) % cw;
      for (let x = Math.round(off); x < VW; x += cw) ctx.drawImage(B.clouds, x, Math.round(vy * 0.4));
      rep(B.far, 0.25, Math.round(vy * 0.6));
      rep(B.near, 0.5, Math.round(vy));
    } else if (world === 2) {
      const g = ctx.createLinearGradient(0, 0, 0, VH);
      g.addColorStop(0, '#100c16'); g.addColorStop(1, '#221a2c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
      rep(B.far, 0.2, Math.round(vy * 0.5));
      rep(B.near, 0.45, Math.round(vy));
    } else {
      ctx.fillStyle = '#1c1222'; ctx.fillRect(0, 0, VW, VH);
      rep(B.near, 0.5, Math.round(vy) - 20);
    }
  },

  drawTiles(ctx, L, camX, camY, collectLava) {
    const x0 = Math.floor(camX / TILE), x1 = Math.floor((camX + VW) / TILE);
    const y0 = Math.max(0, Math.floor(camY / TILE)), y1 = Math.min(L.h - 1, Math.floor((camY + VH) / TILE));
    const lf = Math.floor(this.frame / 8) % 4, bf = Math.floor(this.frame / 16) % 2;
    if (collectLava) this.lavaLights.length = 0;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const t = L.get(tx, ty);
        if (!t) continue;
        const theme = tx >= 0 && tx < L.w ? L.theme[tx] || L.world : L.world;
        const A = tileAtlas(theme);
        const h = hash2(tx, ty);
        let img;
        switch (t) {
          case T.GROUND: {
            const up = L.get(tx, ty - 1);
            img = SOLID[up] ? A['g' + Math.floor(h * 3)] : A['gt' + Math.floor(h * 3)];
            break;
          }
          case T.ALT: img = A['a' + Math.floor(h * 2)]; break;
          case T.BREAK: img = A.brk; break;
          case T.PLAT: img = A.plat; break;
          case T.SPIKE: img = A.spk; break;
          case T.SPIKE_D: img = A.spkd; break;
          case T.LAVA: {
            const top = L.get(tx, ty - 1) !== T.LAVA;
            img = top ? A['lavat' + lf] : A['lava' + lf];
            if (top && collectLava && tx % 2 === 0) this.lavaLights.push(tx * TILE + 8, ty * TILE + 4);
            break;
          }
          case T.SLIME: img = A.slime; break;
          case T.BONUS: img = A['bon' + bf]; break;
          case T.POWER: img = A['pow' + bf]; break;
          case T.USED: img = A.used; break;
          case T.DOOR: img = A.door; break;
          case T.GLASS: img = A.glass; break;
          default: continue;
        }
        const bump = this.bumps[tx + ',' + ty];
        const oy = bump ? -Math.round(Math.sin((bump / 8) * Math.PI) * 4) : 0;
        const sx = tx * TILE - camX, sy = ty * TILE - camY + oy;
        ctx.drawImage(img, sx, sy);
        // detalles automáticos
        if (t === T.GROUND && theme === 1 && !SOLID[L.get(tx, ty - 1)] && L.get(tx, ty - 1) === T.AIR) {
          if (h < 0.1) { ctx.fillStyle = h < 0.05 ? '#ff5a7a' : '#ffe14a'; ctx.fillRect(sx + 6, sy - 4, 3, 3); ctx.fillStyle = '#3e8a2a'; ctx.fillRect(sx + 7, sy - 1, 1, 1); }
          else if (h < 0.28) { ctx.fillStyle = '#4fa82e'; ctx.fillRect(sx + 3, sy - 2, 1, 2); ctx.fillRect(sx + 5, sy - 3, 1, 3); ctx.fillRect(sx + 11, sy - 2, 1, 2); }
        }
        if ((t === T.ALT || t === T.GROUND) && theme === 2 && L.get(tx, ty + 1) === T.AIR && h > 0.82) {
          ctx.fillStyle = '#4a4652'; ctx.fillRect(sx + 6, sy + 16, 4, 3); ctx.fillRect(sx + 7, sy + 19, 2, 3);
        }
      }
    }
  },

  drawDecor(ctx, camX, camY) {
    for (const d of this.level.decor) {
      const x = d.x * TILE - camX, y = d.y * TILE - camY;
      if (x < -16 || x > VW || y < -16 || y > VH) continue;
      if (d.kind === 'torch') {
        ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x + 7, y + 7, 2, 7);
        const f = (this.frame + d.x * 7) % 12 < 6;
        ctx.fillStyle = '#ff8a1a'; ctx.fillRect(x + 6, y + 3 + (f ? 0 : 1), 4, 4);
        ctx.fillStyle = '#ffe14a'; ctx.fillRect(x + 7, y + 4 + (f ? 0 : 1), 2, 2);
      } else if (d.kind === 'web') {
        ctx.fillStyle = 'rgba(230,230,240,0.5)';
        for (let i = 0; i < 12; i++) { ctx.fillRect(x + i, y + i, 1, 1); ctx.fillRect(x + 15 - i, y + i, 1, 1); }
        ctx.fillRect(x + 7, y, 1, 14); ctx.fillRect(x, y + 6, 16, 1);
      }
    }
  },

  drawPeeks(ctx, camX, camY) {
    const head = sprite('vhead', 14, 13, (g) => drawVerityHead(g, 0, 0));
    for (const pk of this.peeks) {
      const e = Math.sin((pk.t / 120) * Math.PI);
      const out = Math.min(1, e * 1.6) * 9;
      const x = pk.side < 0 ? pk.tx * TILE + 2 - out : pk.tx * TILE + 16 - 12 + out;
      ctx.save();
      if (pk.side > 0) { ctx.translate(Math.round(x - camX) + 14, Math.round(pk.ty * TILE - 1 - camY)); ctx.scale(-1, 1); ctx.drawImage(head, 0, 0); }
      else ctx.drawImage(head, Math.round(x - camX), Math.round(pk.ty * TILE - 1 - camY));
      ctx.restore();
    }
  },

  drawEndlessChaser(ctx, camX, camY) {
    const E = this.endless;
    const x = Math.round(E.wallX - camX);
    if (x < -80) return;
    const g = ctx.createLinearGradient(x - 120, 0, x + 30, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(Math.min(0, x - 120), 0, Math.max(0, x + 30 - Math.min(0, x - 120)), VH);
    const head = sprite('vhead', 14, 13, (gg) => drawVerityHead(gg, 0, 0));
    const py = clamp(this.player.cy - camY - 26, 10, VH - 70);
    const bob = Math.sin(this.frame * 0.08) * 4;
    ctx.drawImage(head, x - 44, Math.round(py + bob), 56, 52);
  },

  renderGame(ctx) {
    const L = this.level;
    let shx = 0, shy = 0;
    if (this.shakeT > 0) { shx = rand(-1, 1) * this.shakeMag * (this.shakeT / 14); shy = rand(-1, 1) * this.shakeMag * (this.shakeT / 14); }
    const camX = Math.round(this.cam.x + shx), camY = Math.round(this.cam.y + shy);
    this.camR.x = camX; this.camR.y = camY;
    const cam = this.camR;
    const world = this.mode === 'endless' ? this.endless.theme : L.world;
    this.drawBg(ctx, world, camX, camY, L);
    this.drawPeeks(ctx, camX, camY);
    this.drawTiles(ctx, L, camX, camY, true);
    this.drawDecor(ctx, camX, camY);
    for (const s of this.signs) ctx.drawImage(signSprite(), Math.round(s.x - camX), Math.round(s.y - camY));
    for (const f of this.flags) ctx.drawImage(flagSprite(f.active, Math.floor(f.t / 8) % 4), Math.round(f.x - camX), Math.round(f.y - camY));
    for (const ex of this.exits) {
      ctx.globalAlpha = 0.4; ctx.drawImage(glowSprite('#b060ff'), Math.round(ex.x - 20 - camX), Math.round(ex.y - 12 - camY), 66, 64); ctx.globalAlpha = 1;
      ctx.drawImage(portalFrame(Math.floor(ex.t / 5) % 8), Math.round(ex.x - camX), Math.round(ex.y - camY));
    }
    for (const it of this.items) it.draw(ctx, cam);
    for (const q of this.plats) q.draw(ctx, cam);
    for (const e of this.enemies) {
      if (e.alive) { e.draw(ctx, cam); continue; }
      if (e.dying <= 0) continue;
      const k = e.dying / 24;
      const bx = Math.round(e.cx - camX), by = Math.round(e.y + e.h - camY);
      ctx.save(); ctx.globalAlpha = k; ctx.translate(bx, by); ctx.scale(1 + (1 - k) * 0.6, k); ctx.translate(-bx, -by);
      e.draw(ctx, cam); ctx.restore();
    }
    if (this.boss) this.boss.draw(ctx, cam);
    for (const g of this.ghosts) { ctx.globalAlpha = (g.life / 12) * 0.45; drawSpr(ctx, g.img, g.x - camX, g.y - camY, g.flip); }
    ctx.globalAlpha = 1;
    if (!(this.player.dead && this.player.y > L.h * TILE + 40)) this.player.draw(ctx, cam);
    for (const pr of this.projs) pr.draw(ctx, cam);
    for (const q of this.parts) {
      ctx.globalAlpha = Math.min(1, (q.life / q.max) * 1.5);
      ctx.fillStyle = q.c; ctx.fillRect(Math.round(q.x - camX), Math.round(q.y - camY), q.s, q.s);
    }
    ctx.globalAlpha = 1;
    for (const r of this.rings) {
      ctx.strokeStyle = r.c; ctx.globalAlpha = 1 - r.t / 18; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r.x - camX, r.y - camY, r.r, r.r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (this.mode === 'endless') this.drawEndlessChaser(ctx, camX, camY);
    this.drawDark(ctx, world, camX, camY);
    if (this.flashT > 0) { ctx.fillStyle = 'rgba(220,220,255,' + (this.flashT / 14) * 0.4 + ')'; ctx.fillRect(0, 0, VW, VH); }
  },

  drawDark(ctx, world, camX, camY) {
    let dark = WORLD_INFO[world].dark;
    if (this.mode === 'endless') dark *= 0.8;
    if (!dark) return;
    const lg = this.lctx;
    lg.globalCompositeOperation = 'source-over';
    lg.clearRect(0, 0, VW, VH);
    lg.fillStyle = 'rgba(3,2,10,' + dark + ')';
    lg.fillRect(0, 0, VW, VH);
    lg.globalCompositeOperation = 'destination-out';
    const light = (x, y, r) => {
      const sx = x - camX, sy = y - camY;
      if (sx < -r || sy < -r || sx > VW + r || sy > VH + r) return;
      lg.drawImage(LIGHT, sx - r, sy - r, r * 2, r * 2);
    };
    const p = this.player;
    light(p.cx, p.cy, (this.skin === 'hamster' ? 125 : 95) + Math.sin(this.frame * 0.1) * 3);
    for (const t of this.torches) light(t.x * TILE + 8, t.y * TILE + 5, 60 + ((this.frame + t.x * 13) % 20 < 10 ? 2 : 0));
    for (let i = 0; i < this.lavaLights.length; i += 2) light(this.lavaLights[i], this.lavaLights[i + 1], 44);
    for (const ex of this.exits) light(ex.x + 13, ex.y + 20, 70);
    for (const f of this.flags) if (f.active) light(f.x + 6, f.y + 8, 40);
    for (const it of this.items) if (it.kind === 'diamond' || it.kind === 'power' || it.kind === 'orb') light(it.x + it.w / 2, it.y + it.h / 2, 26);
    for (const pr of this.projs) if (pr.kind === 'laser') light(pr.x + 5, pr.y + 1, 30);
    if (this.boss) light(this.boss.x + this.boss.w / 2, this.boss.y + 10, 50);
    lg.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.light, 0, 0);
    if (this.skin === 'hamster' && !p.dead) {
      ctx.globalAlpha = 0.6 + Math.sin(this.frame * 0.15) * 0.2;
      const ex = p.facing > 0 ? p.x - 3 + 7 : p.x - 3 + 8;
      ctx.drawImage(glowSprite('#ff2020'), Math.round(ex - 8 - camX), Math.round(p.y + 2 - 8 + 4 - camY), 16, 16);
      ctx.globalAlpha = 1;
    }
  },

  renderMenu(ctx) {
    const D = this.demo;
    const L = D.L, maxX = L.w * TILE - VW;
    if (D.x > maxX) D.x = 0;
    const camX = Math.round(D.x), camY = L.h * TILE - VH;
    this.drawBg(ctx, 1, camX, camY, L);
    this.drawTiles(ctx, L, camX, camY, false);
    const ex = L.spawns.filter((s) => s.ch === 'E');
    for (const e of ex) ctx.drawImage(portalFrame(Math.floor(this.frame / 5) % 8), e.x * TILE + 8 - 13 - camX, (e.y + 1) * TILE - 40 - camY);
    const t = this.frame % 600;
    if (t < 160) {
      const k = Math.sin((t / 160) * Math.PI);
      const head = sprite('vhead', 14, 13, (g) => drawVerityHead(g, 0, 0));
      ctx.drawImage(head, Math.round(VW - k * 30), Math.round(VH * 0.55), 28, 26);
    }
  },

  render(main, W, H) {
    const ctx = this.bctx;
    ctx.imageSmoothingEnabled = false;
    if (this.state === 'menu' || this.state === 'boot' || !this.player) this.renderMenu(ctx);
    else this.renderGame(ctx);
    main.imageSmoothingEnabled = false;
    const S = H / VH;
    main.drawImage(this.buf, 0, 0, VW, VH, 0, 0, Math.ceil(VW * S), H);
    if (this.state !== 'menu' && this.state !== 'boot' && this.player) this.drawHUD(main, W, H, S);
  },

  drawHUD(g, W, H, S) {
    const u = H / 300;
    const p = this.player;
    const font = (s) => 'bold ' + Math.round(s) + 'px "Trebuchet MS", Verdana, sans-serif';
    const text = (s, x, y, size, color, align) => {
      g.font = font(size); g.textAlign = align || 'left'; g.textBaseline = 'middle';
      g.lineWidth = Math.max(2, size * 0.22); g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineJoin = 'round';
      g.strokeText(s, x, y); g.fillStyle = color || '#fff'; g.fillText(s, x, y);
    };
    g.imageSmoothingEnabled = false;
    const L = 10 * u;
    for (let i = 0; i < p.maxHp; i++) g.drawImage(i < p.hp ? ICONS.heart : ICONS.heartEmpty, L + i * 11 * u, 8 * u, 9 * u, 9 * u);
    let hx = L + p.maxHp * 11 * u + 2 * u;
    if (p.shield) { g.drawImage(ICONS.shield, hx, 7.5 * u, 9 * u, 10 * u); hx += 12 * u; }
    g.drawImage(ICONS.sub, L, 21 * u, 12 * u, 10 * u);
    text(String(Save.data.subs), L + 15 * u, 26.5 * u, 11 * u, '#ffffff');
    let y = 40 * u;
    if (this.keys > 0) { g.drawImage(ICONS.key, L, y - 3 * u, 11 * u, 6 * u); text('x' + this.keys, L + 14 * u, y, 9 * u, '#ffd23f'); y += 12 * u; }
    if (p.power) {
      const info = POWER_INFO[p.power.type], ic = ICONS[info.icon];
      g.drawImage(ic, L, y - 5 * u, ic.width * u, ic.height * u);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(L + 15 * u, y - 2 * u, 40 * u, 4 * u);
      g.fillStyle = info.color; g.fillRect(L + 15 * u, y - 2 * u, 40 * u * (p.power.time / p.power.max), 4 * u);
    }
    const cx = W / 2;
    if (this.mode === 'endless') {
      text(this.endless.dist + ' m', cx, 14 * u, 15 * u, '#ffffff', 'center');
      text('Récord: ' + Math.max(Save.data.endlessBest, this.endless.dist) + ' m', cx, 28 * u, 8 * u, '#ffd23f', 'center');
    } else {
      if (!this.def.boss) {
        for (let i = 0; i < 3; i++) {
          const got = this.run.diamonds[i];
          const info = Save.data.levels[this.def.id];
          const old = info && info.diamonds[i];
          g.globalAlpha = got ? 1 : old ? 0.45 : 0.18;
          g.drawImage(ICONS.diamond, cx - 20 * u + i * 14 * u, 6 * u, 11 * u, 10 * u);
        }
        g.globalAlpha = 1;
      }
      text(this.def.id + ' · ' + fmtTime(this.run.frames), cx, this.def.boss ? 12 * u : 23 * u, 7.5 * u, '#dddddd', 'center');
    }
    const B = this.boss;
    if (B && B.state !== 'dead') {
      const bw = Math.min(W * 0.5, 200 * u), bx = cx - bw / 2, by = 22 * u;
      text('VERITY GIGANTE', cx, by, 8 * u, '#ffe14a', 'center');
      g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(bx, by + 6 * u, bw, 6 * u);
      g.fillStyle = '#e63a3a'; g.fillRect(bx + u, by + 7 * u, (bw - 2 * u) * (B.hp / B.maxHp), 4 * u);
    }
    // textos flotantes
    for (const t of this.texts) {
      g.globalAlpha = Math.min(1, t.life / 20);
      text(t.text, (t.x - this.camR.x) * S, (t.y - this.camR.y) * S, 7 * u, t.color, 'center');
    }
    g.globalAlpha = 1;
    // cartel cercano
    if (this.nearSign && !p.dead) this.drawBubble(g, W, u, this.nearSign.text, font);
    // aviso grande
    const bn = this.bannerObj;
    if (bn) {
      const a = Math.min(1, bn.t / 12, (bn.max - bn.t) / 20);
      g.globalAlpha = Math.max(0, a);
      const sc = 1 + Math.max(0, 1 - bn.t / 10) * 0.3;
      text(bn.title, cx, H * 0.3, 20 * u * sc, bn.color, 'center');
      if (bn.sub) text(bn.sub, cx, H * 0.3 + 18 * u, 9 * u, '#ffffff', 'center');
      g.globalAlpha = 1;
    }
  },

  drawBubble(g, W, u, msg, font) {
    const size = 8.5 * u, pad = 8 * u, av = 26 * u;
    g.font = font(size);
    const maxW = Math.min(W * 0.62, 330 * u);
    const words = msg.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (g.measureText(test).width > maxW - av - pad * 3 && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    const bw = maxW, bh = Math.max(av + pad * 2, lines.length * size * 1.3 + pad * 2);
    const bx = W / 2 - bw / 2, by = 40 * u;
    g.fillStyle = 'rgba(12,12,18,0.88)';
    g.strokeStyle = '#3ddc5a'; g.lineWidth = 2 * u;
    g.beginPath();
    if (g.roundRect) g.roundRect(bx, by, bw, bh, 6 * u); else g.rect(bx, by, bw, bh);
    g.fill(); g.stroke();
    if (!this._hamsterIcon) this._hamsterIcon = hamsterCanvas(64, true);
    g.drawImage(this._hamsterIcon, bx + pad, by + bh / 2 - av / 2, av, av);
    g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle';
    lines.forEach((ln, i) => g.fillText(ln, bx + pad * 2 + av, by + pad + size * 0.65 + i * size * 1.3 + (bh - pad * 2 - lines.length * size * 1.3) / 2));
  },
};
