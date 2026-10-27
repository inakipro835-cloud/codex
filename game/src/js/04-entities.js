// Entidades: Kikin, enemigos, objetos, plataformas, proyectiles y jefes.

function drawSpr(ctx, img, x, y, flip) {
  x = Math.round(x); y = Math.round(y);
  if (flip) {
    ctx.save();
    ctx.translate(x + img.width, y);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(img, x, y);
  }
}

// Mueve un cuerpo con colisiones contra los bloques (y plataformas móviles).
function moveBody(e, L, plats) {
  e.hitL = e.hitR = e.hitUp = false;
  e.onGround = false;
  e.groundTile = 0;
  e.upTiles = null;
  e.riding = null;
  if (e.vx !== 0) {
    e.x += e.vx;
    const y0 = Math.floor(e.y / TILE), y1 = Math.floor((e.y + e.h - 0.01) / TILE);
    if (e.vx > 0) {
      const tx = Math.floor((e.x + e.w - 0.01) / TILE);
      for (let ty = y0; ty <= y1; ty++) if (L.solid(tx, ty)) { e.x = tx * TILE - e.w; e.hitR = true; e.hitTile = L.get(tx, ty); e.vx = 0; break; }
    } else {
      const tx = Math.floor(e.x / TILE);
      for (let ty = y0; ty <= y1; ty++) if (L.solid(tx, ty)) { e.x = (tx + 1) * TILE; e.hitL = true; e.hitTile = L.get(tx, ty); e.vx = 0; break; }
    }
  }
  const prevBottom = e.y + e.h;
  e.y += e.vy;
  const x0 = Math.floor(e.x / TILE), x1 = Math.floor((e.x + e.w - 0.01) / TILE);
  if (e.vy > 0) {
    const ty = Math.floor((e.y + e.h - 0.01) / TILE);
    for (let tx = x0; tx <= x1; tx++) {
      const t = L.get(tx, ty);
      if (SOLID[t] || (t === T.PLAT && !e.dropT && prevBottom <= ty * TILE + 0.5)) {
        e.y = ty * TILE - e.h; e.vy = 0; e.onGround = true;
        if (!e.groundTile || t === T.SLIME || t === T.PAD || t === T.CACTUS) e.groundTile = t;
      }
    }
    if (!e.onGround && plats && !e.dropT) {
      for (const p of plats) {
        if (!p.active) continue;
        if (e.x + e.w > p.x + 1 && e.x < p.x + p.w - 1 && prevBottom <= Math.max(p.y, p.prevY) + 1 && e.y + e.h >= p.y) {
          e.y = p.y - e.h; e.vy = 0; e.onGround = true; e.riding = p; break;
        }
      }
    }
  } else if (e.vy < 0) {
    const ty = Math.floor(e.y / TILE);
    for (let tx = x0; tx <= x1; tx++) {
      if (L.solid(tx, ty)) { e.y = (ty + 1) * TILE; e.vy = 0; e.hitUp = true; e.upTiles = [x0, x1, ty]; break; }
    }
  }
}

function tileIn(e, L, type) {
  const x0 = Math.floor(e.x / TILE), x1 = Math.floor((e.x + e.w - 0.01) / TILE);
  const y0 = Math.floor(e.y / TILE), y1 = Math.floor((e.y + e.h - 0.01) / TILE);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (L.get(tx, ty) === type) return true;
  return false;
}

// ---------- Kikin ----------
class Player {
  constructor(x, y) {
    Object.assign(this, {
      kind: 'player',
      x, y, w: 10, h: 22, vx: 0, vy: 0, facing: 1, onGround: false, hp: 3, maxHp: 3, invuln: 0,
      coyote: 0, jumpBuf: 0, airJumps: 0, dashT: 0, dashCD: 0, canDash: true, pounding: false,
      wallLock: 0, wallDir: 0, noCut: false, power: null, shield: false, dead: false, deadT: 0,
      anim: 0, combo: 0, dropT: 0, riding: null, exiting: 0, prevY: y,
      ammo: 3, reloadT: 0, attackCD: 0, superCharge: 0, shootAnim: 0, cubes: 0, hidden: false, inSand: false, cactusCD: 0,
    });
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  update() {
    const G = Game, L = G.level;
    this.anim++;
    if (this.dead) {
      this.vy = Math.min(this.vy + 0.35, 8);
      this.y += this.vy;
      if (--this.deadT <= 0) G.respawn();
      return;
    }
    if (this.exiting) { this.exiting++; return; }
    this.prevY = this.y;
    if (this.invuln > 0) this.invuln--;
    if (this.dashCD > 0) this.dashCD--;
    if (this.dropT > 0) this.dropT--;
    if (this.shootAnim > 0) this.shootAnim--;
    if (this.trumpetT > 0) this.trumpetT--;
    this.squash = (this.squash || 0) * 0.78;
    if (this.cactusCD > 0) this.cactusCD--;
    if (this.power && this.power.max && --this.power.time <= 0) this.power = null;
    this.inSand = tileIn(this, L, T.QSAND);
    this.hidden = tileIn(this, L, T.BUSH);

    const dir = (Input.down('right') ? 1 : 0) - (Input.down('left') ? 1 : 0);
    const turbo = this.power && this.power.type === 'turbo';
    const maxSpd = this.inSand ? 0.9 : turbo ? 3.4 : 2.4;
    if (Input.pressed('jump')) this.jumpBuf = 8; else if (this.jumpBuf > 0) this.jumpBuf--;

    // Ataque con munición (3 cargas que se recargan solas) y SÚPER.
    const laser = this.power && this.power.type === 'laser';
    if (this.ammo < 3) {
      if (++this.reloadT >= (laser ? 28 : 46)) { this.ammo++; this.reloadT = 0; }
    } else this.reloadT = 0;
    if (this.attackCD > 0) this.attackCD--;
    if (Input.down('fire') && this.attackCD <= 0 && !this.pounding) {
      if (this.ammo >= 1) { this.ammo--; this.attackCD = 12; G.playerAttack(this); }
      else if (Input.pressed('fire')) { Sound.play('empty'); this.attackCD = 8; }
    }
    if (Input.pressed('super') && this.superCharge >= 1) { this.superCharge = 0; G.superAttack(this); }

    if (Input.pressed('dash') && G.has('dash') && this.canDash && this.dashCD <= 0 && !this.pounding && !this.inSand) {
      if (dir) this.facing = dir;
      this.dashT = 13; this.canDash = false; this.dashCD = 24; this.vy = 0;
      Sound.play('dash'); Save.data.stats.dashes++;
      G.burst(this.cx, this.cy, 6, '#ffffff', 1.5);
    }
    if (Input.pressed('down')) {
      const under = L.get(Math.floor(this.cx / TILE), Math.floor((this.y + this.h + 1) / TILE));
      if (this.onGround && (under === T.PLAT || this.riding)) {
        this.dropT = 14; this.y += 1;
      } else if (!this.onGround && G.has('pound') && !this.pounding && this.dashT === 0 && !this.inSand) {
        this.pounding = true; this.vy = -2.5; this.vx = 0;
        Sound.play('dash');
      }
    }

    const ice = this.onGround && this.groundTile === T.ICE;
    if (this.dashT > 0) {
      this.dashT--;
      this.vx = this.facing * 5.4; this.vy = 0;
      G.breakRect(this.facing > 0 ? this.x + this.w : this.x - 4, this.y + 1, 4, this.h - 2);
      if (this.anim % 2 === 0) G.ghost(this);
      if (this.dashT === 0) this.vx = this.facing * maxSpd;
    } else if (this.pounding) {
      this.vx = 0;
      this.vy = Math.min(this.vy + 0.9, 10);
      if (this.anim % 2 === 0) G.ghost(this);
    } else {
      if (this.wallLock > 0) this.wallLock--;
      const acc = ice ? 0.1 : this.onGround ? 0.45 : 0.32;
      if (dir !== 0 && this.wallLock === 0) {
        if (sign(this.vx) === dir && Math.abs(this.vx) >= maxSpd) {
          this.vx = dir * Math.max(maxSpd, Math.abs(this.vx) - 0.25);
        } else {
          this.vx += dir * acc;
          if (sign(this.vx) === dir && Math.abs(this.vx) > maxSpd) this.vx = dir * maxSpd;
        }
        this.facing = dir;
      } else if (this.wallLock === 0) {
        const fr = ice ? 0.025 : this.onGround ? 0.4 : 0.1;
        this.vx = Math.abs(this.vx) <= fr ? 0 : this.vx - sign(this.vx) * fr;
      }
      let grav = this.vy < 0 && !Input.down('jump') && !this.noCut ? 1.0 : 0.45;
      if (this.inSand) grav = 0.12;
      this.vy += grav;
      if (this.vy >= 0) this.noCut = false;
      this.wallDir = 0;
      if (G.has('wall') && !this.onGround && this.vy > 0) {
        if (dir > 0 && L.solidRect(this.x + this.w, this.y + 3, 2, this.h - 8)) this.wallDir = 1;
        else if (dir < 0 && L.solidRect(this.x - 2, this.y + 3, 2, this.h - 8)) this.wallDir = -1;
      }
      const maxFall = this.inSand ? 0.45 : this.wallDir ? 1.6 : 9;
      if (this.vy > maxFall) this.vy = maxFall;
      if (this.wallDir && this.anim % 6 === 0) G.dust(this.wallDir > 0 ? this.x + this.w : this.x, this.y + 6);
      if (ice && Math.abs(this.vx) > 1.2 && this.anim % 4 === 0) G.spark(this.cx, this.y + this.h, '#e8faff');
    }

    if (this.onGround) { this.coyote = 7; this.airJumps = G.has('double') ? 1 : 0; this.canDash = true; }
    else if (this.coyote > 0) this.coyote--;

    if (this.jumpBuf > 0 && this.dashT === 0 && !this.pounding) {
      let wallSide = 0;
      if (G.has('wall') && !this.onGround && this.coyote === 0 && !this.inSand) {
        if (L.solidRect(this.x + this.w, this.y + 3, 3, this.h - 8)) wallSide = 1;
        else if (L.solidRect(this.x - 3, this.y + 3, 3, this.h - 8)) wallSide = -1;
      }
      if (this.inSand) {
        this.vy = -3.8; this.jumpBuf = 0; this.coyote = 0;
        Sound.play('snow'); G.burst(this.cx, this.y + this.h, 5, '#d8b070', 1.2);
      } else if (this.coyote > 0) {
        this.vy = turbo ? -8.2 : -7.6; this.coyote = 0; this.jumpBuf = 0; this.onGround = false;
        this.squash = -0.22;
        Sound.play('jump'); Save.data.stats.jumps++;
        G.dust(this.cx, this.y + this.h);
      } else if (wallSide) {
        this.vx = -wallSide * 3.0; this.vy = -7.4; this.facing = -wallSide; this.wallLock = 9; this.jumpBuf = 0;
        this.airJumps = G.has('double') ? 1 : 0; this.canDash = true;
        Sound.play('walljump');
        G.burst(wallSide > 0 ? this.x + this.w : this.x, this.cy, 5, '#dddddd', 1.2);
      } else if (this.airJumps > 0) {
        this.airJumps--; this.vy = -6.6; this.jumpBuf = 0; this.squash = -0.18;
        Sound.play('djump');
        G.ring(this.cx, this.y + this.h, '#9ae8ff');
      }
    }

    const fallSpeed = this.vy;
    const wasPound = this.pounding;
    const wind = G.wind || 0;
    this.vx += wind;
    moveBody(this, L, G.plats);
    if (this.vx !== 0) this.vx -= wind;

    if (this.hitR || this.hitL) G.tryDoor(this, this.hitR ? 1 : -1);
    if (this.hitUp && this.upTiles) {
      const [a, b, ty] = this.upTiles;
      const mid = Math.floor(this.cx / TILE);
      G.bumpTile(L.solid(mid, ty) ? mid : (L.solid(a, ty) ? a : b), ty);
    }

    if (this.onGround) {
      if (wasPound) {
        const row = Math.floor((this.y + this.h + 1) / TILE);
        if (G.breakRow(this.x - 8, this.x + this.w + 8, row)) {
          this.onGround = false; this.vy = 6;
        } else {
          this.pounding = false; this.squash = 0.4;
          G.shake(5); Sound.play('pound'); vibrate(40);
          G.shockwave(this.cx, this.y + this.h);
        }
      } else if (fallSpeed > 4.5) {
        G.dust(this.cx - 4, this.y + this.h); G.dust(this.cx + 4, this.y + this.h);
        Sound.play('land');
      }
      if (!wasPound && fallSpeed > 2.5) this.squash = Math.max(this.squash, Math.min(0.3, fallSpeed * 0.035));
      if (this.onGround && (this.groundTile === T.SLIME || this.groundTile === T.PAD)) {
        const pad = this.groundTile === T.PAD;
        this.vy = pad ? -13.5 : wasPound ? -13 : Input.down('jump') ? -12 : -10.5;
        if (pad) this.vx += this.facing * 1.5;
        this.noCut = true; this.onGround = false; this.pounding = false;
        this.airJumps = G.has('double') ? 1 : 0; this.canDash = true;
        Sound.play('bounce'); G.burst(this.cx, this.y + this.h, 10, pad ? '#ffe680' : '#6fd877', 2);
        if (pad) G.ring(this.cx, this.y + this.h, '#ffe680', 26);
      }
      if (this.onGround) this.combo = 0;
    }

    // Cactus: pincha al tocarlo por cualquier lado.
    if (this.cactusCD === 0 && (this.groundTile === T.CACTUS || ((this.hitL || this.hitR) && this.hitTile === T.CACTUS) || L.solidRect(this.x - 1, this.y - 1, this.w + 2, this.h + 2) && G.touchesTile(this, T.CACTUS))) {
      this.cactusCD = 30;
      if (this.hurt(this.cx - this.facing * 8)) Sound.play('crack');
      this.vy = Math.min(this.vy, -4.5);
    }

    const hz = G.hazardAt(this);
    if (hz === 'lava') { G.burst(this.cx, this.y + this.h, 16, '#ff8a1a', 2.5); this.die(); return; }
    if (hz === 'spike') {
      if (this.hurt(this.cx - this.facing * 4) || this.invuln > 0) { this.vy = -6.5; this.noCut = true; }
    }
    if (this.y > L.h * TILE + 40) this.die(true);
  }

  hurt(srcX, dmg) {
    if (this.dead || this.invuln > 0 || this.dashT > 0 || this.exiting) return false;
    const G = Game;
    if (this.shield) {
      this.shield = false; this.invuln = 70;
      Sound.play('break'); G.burst(this.cx, this.cy, 16, '#7fb8ff', 2.5);
      return false;
    }
    this.hp -= dmg || 1; G.run.damage++;
    this.invuln = 100;
    this.vx = this.cx < srcX ? -2.6 : 2.6; this.vy = -4.5;
    this.pounding = false; this.dashT = 0;
    Sound.play('hurt'); G.shake(6); vibrate(90);
    if (this.hp <= 0) this.die();
    return true;
  }

  die(fell) {
    if (this.dead) return;
    const G = Game;
    this.dead = true; this.deadT = 80;
    this.vy = fell ? 0 : -6; this.vx = 0;
    this.power = null; this.pounding = false; this.dashT = 0;
    Sound.play('die'); G.shake(8); vibrate(200);
    Save.data.stats.deaths++; G.run.deaths++;
    G.banner('¡HAS MUERTO!', G.mode === 'endless' ? '' : 'Reapareciendo en el punto de control...', 75, '#ff4a4a');
  }

  pose() {
    if (this.dead || this.invuln > 88) return 'hurt';
    if (this.dashT > 0) return 'dash';
    if (this.pounding) return 'pound';
    if (!this.onGround) return this.wallDir ? 'wall' : this.vy < 0 ? 'jump' : 'fall';
    if (Math.abs(this.vx) > 0.3) return 'run' + (Math.floor(this.anim / 5) % 4);
    return this.anim % 220 < 8 ? 'idle1' : 'idle0';
  }

  draw(ctx, cam) {
    if (this.invuln > 0 && !this.dead && Math.floor(this.invuln / 4) % 2 === 0) return;
    const skin = Game.skin;
    const img = skinFrames(skin)[this.pose()];
    const sx = Math.round(this.x - 3 - cam.x), sy = Math.round(this.y - 2 - cam.y);
    ctx.save();
    if (skin === 'fantasma' || this.hidden) ctx.globalAlpha = this.hidden ? 0.45 : 0.7;
    if (skin === 'arcoiris') ctx.filter = 'hue-rotate(' + ((this.anim * 6) % 360) + 'deg)';
    if (this.exiting) {
      const k = Math.max(0, 1 - this.exiting / 50);
      ctx.translate(sx + 8, sy + 12); ctx.rotate(this.exiting * 0.25); ctx.scale(k, k); ctx.translate(-8, -12);
      ctx.drawImage(img, 0, 0);
    } else {
      const q = this.squash || 0;
      ctx.translate(sx + 8, sy + 24); ctx.scale((1 + q * 0.6) * (this.facing < 0 ? -1 : 1), 1 - q);
      ctx.drawImage(img, -8, -24);
    }
    ctx.restore();
    if (this.shield && !this.exiting) {
      ctx.strokeStyle = 'rgba(120,180,255,' + (0.6 + Math.sin(this.anim * 0.2) * 0.25) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(sx + 8, sy + 12, 15, 0, Math.PI * 2); ctx.stroke();
    }
    if (this.power && this.power.type === 'turbo' && this.anim % 3 === 0 && !this.exiting) Game.spark(this.cx - this.facing * 6, this.cy + rand(-6, 8), '#ffe23f');
  }
}

// ---------- Enemigos ----------
class Enemy {
  constructor(x, y, w, h) {
    Object.assign(this, { x: x - w / 2, y: y - h, w, h, vx: 0, vy: 0, alive: true, dying: 0, gone: false, facing: -1, stompable: true, onGround: false, color: '#ffffff', hp: 1, maxHp: 1, flash: 0, hpShow: 0, kind: 'enemy' });
    this.t = Math.floor(Math.random() * 100);
  }
  setHp(n) { this.hp = n; this.maxHp = n; return this; }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  kill(how) {
    if (!this.alive) return;
    this.alive = false; this.dying = 24;
    Game.burst(this.cx, this.cy, 12, this.color, 2);
    if (this.noStats) return;
    Game.hitStop = Math.max(Game.hitStop || 0, 3);
    Sound.play(how === 'stomp' ? 'stomp' : 'kill');
    const st = Save.data.stats;
    st.kills++; Game.run.kills++;
    if (how === 'stomp') st.stomps++;
    if (how === 'laser') st.laserKills++;
    if (how === 'shot') st.shotKills++;
    if (this.dropsGem || (Game.def.mods || []).includes('gemas')) Game.items.push(new Item('gem', this.cx, this.cy, { phys: true, vy: -3 }));
    else if (Math.random() < 0.5) Game.dropCoin(this.cx, this.y);
  }
  physics() {
    this.vy = Math.min(this.vy + 0.4, 8);
    moveBody(this, Game.level, null);
    if (this.y > Game.level.h * TILE + 32) { this.alive = false; this.gone = true; }
  }
  edgeAhead() {
    const fx = this.facing > 0 ? this.x + this.w + 1 : this.x - 1;
    const t = Game.level.get(Math.floor(fx / TILE), Math.floor((this.y + this.h + 2) / TILE));
    return !(SOLID[t] || t === T.PLAT);
  }
  playerDelta() {
    const p = Game.player;
    return { dx: p.cx - this.cx, dy: p.cy - this.cy, p };
  }
  // ¿Ve al jugador? Los arbustos te esconden.
  sees(rx, ry) {
    const p = Game.player;
    return !p.dead && !p.hidden && Math.abs(p.cx - this.cx) < rx && Math.abs(p.cy - this.cy) < ry;
  }
  tick() {
    if (this.flash > 0) this.flash--;
    if (this.hpShow > 0) this.hpShow--;
  }
  drawSpr2(ctx, img, ox, oy, cam) {
    if (this.flash > 0 && this.flash % 4 < 2) ctx.globalAlpha = 0.5;
    drawSpr(ctx, img, this.x + ox - cam.x, this.y + oy - cam.y, this.facing < 0);
    ctx.globalAlpha = 1;
  }
}

class Zombie extends Enemy {
  constructor(x, y) { super(x, y, 10, 22); this.color = '#5f9e48'; this.kind = 'zombi'; }
  update() {
    this.t++;
    const { dx } = this.playerDelta();
    const chase = this.sees(120, 40);
    if (chase) this.facing = sign(dx) || this.facing;
    this.vx = this.facing * (chase ? 0.85 : 0.45);
    if (this.onGround && this.edgeAhead()) { if (chase) this.vx = 0; else this.facing *= -1; }
    this.physics();
    if (this.hitL || this.hitR) this.facing *= -1;
  }
  draw(ctx, cam) { this.drawSpr2(ctx, zombieFrame(Math.floor(this.t / 12) % 2), -3, -2, cam); }
}

class Momia extends Enemy {
  constructor(x, y) { super(x, y, 10, 22); this.setHp(3); this.color = '#d8cfb0'; this.kind = 'momia'; }
  update() {
    this.t++;
    const { dx } = this.playerDelta();
    const chase = this.sees(140, 40);
    if (chase) this.facing = sign(dx) || this.facing;
    this.vx = this.facing * (chase ? 0.6 : 0.3);
    if (this.onGround && this.edgeAhead()) { if (chase) this.vx = 0; else this.facing *= -1; }
    this.physics();
    if (this.hitL || this.hitR) this.facing *= -1;
  }
  draw(ctx, cam) { this.drawSpr2(ctx, EXTRA_SPR.momia(Math.floor(this.t / 16) % 2), -3, -2, cam); }
}

class Exploton extends Enemy {
  constructor(x, y) { super(x, y, 12, 14); this.color = '#4cb544'; this.fuse = 0; this.kind = 'exploton'; }
  update() {
    this.t++;
    const { dx, dy, p } = this.playerDelta();
    if (this.fuse > 0) {
      this.vx = 0;
      if (this.fuse % 8 === 0) Sound.play('fuse');
      if (--this.fuse === 0) { this.alive = false; this.gone = true; Game.explosion(this.cx, this.cy, 42); return; }
    } else {
      const near = this.sees(150, 60);
      if (near) { this.facing = sign(dx) || 1; this.vx = this.facing * 0.7; } else this.vx = this.facing * 0.3;
      if (this.onGround && this.edgeAhead()) { if (near) this.vx = 0; else this.facing *= -1; }
      if (Math.abs(dx) < 26 && Math.abs(dy) < 26 && !p.dead) this.fuse = 52;
    }
    this.physics();
    if (this.hitL || this.hitR) this.facing *= -1;
  }
  draw(ctx, cam) {
    const sx = this.x - 1 - cam.x, sy = this.y - 2 - cam.y;
    const sc = this.fuse > 0 ? 1 + (52 - this.fuse) / 160 : 1;
    ctx.save(); ctx.translate(Math.round(sx + 7), Math.round(sy + 16)); ctx.scale(sc, sc);
    drawSpr(ctx, explotonFrame(Math.floor(this.t / 8) % 2), -7, -16, this.facing < 0);
    ctx.restore();
    if (this.fuse > 0 && Math.floor(this.fuse / 4) % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(Math.round(sx + 1), Math.round(sy + 3), 12, 12);
    }
  }
}

class Bat extends Enemy {
  constructor(x, y) { super(x, y - 4, 12, 8); this.hx = this.x; this.hy = this.y; this.color = '#5a4270'; this.chase = false; this.kind = 'bat'; this.flyer = true; }
  update() {
    this.t++;
    const { dx, dy, p } = this.playerDelta();
    const d = Math.max(1, Math.hypot(dx, dy));
    if (this.sees(115, 115) && d < 115) this.chase = true;
    if (this.chase && (d > 230 || p.dead || p.hidden)) this.chase = false;
    if (this.chase) {
      this.vx = lerp(this.vx, (dx / d) * 1.15, 0.05);
      this.vy = lerp(this.vy, (dy / d) * 1.15 + Math.sin(this.t * 0.2) * 0.5, 0.05);
    } else {
      const tx = this.hx + Math.sin(this.t * 0.03) * 28, ty = this.hy + Math.sin(this.t * 0.08) * 6;
      this.vx = (tx - this.x) * 0.05; this.vy = (ty - this.y) * 0.05;
    }
    this.x += this.vx; this.y += this.vy;
    this.facing = this.vx >= 0 ? 1 : -1;
  }
  draw(ctx, cam) { this.drawSpr2(ctx, batFrame(Math.floor(this.t / 6) % 2), -2, -1, cam); }
}

class Buitre extends Enemy {
  constructor(x, y) { super(x, y - 4, 14, 8); this.hx = this.x; this.hy = this.y; this.color = '#5a3a2a'; this.state = 'fly'; this.kind = 'buitre'; this.flyer = true; this.cd = 60; }
  update() {
    this.t++;
    const { dx, dy, p } = this.playerDelta();
    if (this.state === 'fly') {
      const tx = this.hx + Math.sin(this.t * 0.02) * 46, ty = this.hy + Math.sin(this.t * 0.05) * 5;
      this.vx = (tx - this.x) * 0.04; this.vy = (ty - this.y) * 0.04;
      if (--this.cd <= 0 && !p.dead && !p.hidden && Math.abs(dx) < 70 && dy > 10 && dy < 170) {
        this.state = 'dive'; const d = Math.hypot(dx, dy); this.vx = (dx / d) * 3.2; this.vy = (dy / d) * 3.2; Sound.play('throw');
      }
    } else if (this.state === 'dive') {
      if (Game.level.solidRect(this.x, this.y + this.h, this.w, 2) || this.y > this.hy + 180) { this.state = 'back'; }
    } else {
      this.vx = (this.hx - this.x) * 0.03; this.vy = -1.6;
      if (this.y <= this.hy) { this.state = 'fly'; this.cd = 90; }
    }
    this.x += this.vx; this.y += this.vy;
    this.facing = this.vx >= 0 ? 1 : -1;
  }
  draw(ctx, cam) { this.drawSpr2(ctx, EXTRA_SPR.buitre(this.state === 'dive' ? 1 : Math.floor(this.t / 8) % 2), -1, -1, cam); }
}

class Spider extends Enemy {
  constructor(x, y) {
    super(x, y, 12, 8);
    this.anchorY = y - TILE; this.hangY = this.anchorY + 6; this.y = this.hangY;
    this.state = 'hang'; this.color = '#5a4a60'; this.kind = 'spider';
  }
  update() {
    this.t++;
    const { dx, p } = this.playerDelta();
    if (this.state === 'hang') {
      this.y = this.hangY + Math.sin(this.t * 0.05) * 3;
      if (!p.dead && !p.hidden && Math.abs(dx) < 28 && p.y > this.y) { this.state = 'drop'; this.vy = 1; }
      return;
    }
    if (this.onGround) {
      this.state = 'walk';
      this.facing = sign(dx) || this.facing;
      this.vx = this.facing * 0.9;
      if (this.edgeAhead()) this.vx = 0;
    }
    this.physics();
  }
  draw(ctx, cam) {
    if (this.state !== 'walk' && !this.onGround) {
      ctx.fillStyle = 'rgba(230,230,240,0.7)';
      ctx.fillRect(Math.round(this.cx - cam.x), Math.round(this.anchorY - cam.y), 1, Math.max(0, Math.round(this.y - this.anchorY)));
    }
    this.drawSpr2(ctx, spiderFrame(this.onGround ? Math.floor(this.t / 6) % 2 : 0), -2, -1, cam);
  }
}

class Escorpion extends Enemy {
  constructor(x, y) { super(x, y, 14, 8); this.setHp(2); this.color = '#a8482a'; this.state = 'walk'; this.timer = 0; this.kind = 'escorpion'; }
  update() {
    this.t++;
    const { dx } = this.playerDelta();
    if (this.state === 'walk') {
      this.vx = this.facing * 0.4;
      if (this.onGround && this.edgeAhead()) this.facing *= -1;
      if (this.sees(130, 22)) { this.facing = sign(dx) || 1; this.state = 'aim'; this.timer = 22; this.vx = 0; }
    } else if (this.state === 'aim') {
      this.vx = 0;
      if (--this.timer <= 0) { this.state = 'dash'; this.timer = 32; Sound.play('dash'); }
    } else if (this.state === 'dash') {
      this.vx = this.facing * 3.2;
      if (this.onGround && this.edgeAhead()) this.vx = 0;
      if (--this.timer <= 0 || this.vx === 0) { this.state = 'rest'; this.timer = 60; }
    } else {
      this.vx = 0;
      if (--this.timer <= 0) this.state = 'walk';
    }
    this.physics();
    if (this.hitL || this.hitR) { this.facing *= -1; if (this.state === 'dash') { this.state = 'rest'; this.timer = 50; } }
  }
  draw(ctx, cam) { this.drawSpr2(ctx, EXTRA_SPR.escorpion(this.state === 'aim' ? 1 : Math.floor(this.t / 8) % 2), -1, -1, cam); }
}

class Skeleton extends Enemy {
  constructor(x, y) { super(x, y, 10, 22); this.hx = this.x; this.cd = 80 + Math.random() * 60; this.color = '#e8e8de'; this.kind = 'skeleton'; this.setHp(2); }
  update() {
    this.t++;
    const { dx } = this.playerDelta();
    this.facing = sign(dx) || this.facing;
    const tx = this.hx + Math.sin(this.t * 0.02) * 14;
    this.vx = clamp((tx - this.x) * 0.1, -0.5, 0.5);
    if (this.onGround && this.edgeAhead()) this.vx = 0;
    if (--this.cd <= 0 && this.sees(230, 50)) {
      this.cd = 120 + Math.random() * 40;
      Game.projs.push(new Proj('arrow', this.cx + this.facing * 8 - 5, this.y + 9, this.facing * 2.8, 0, 'enemy'));
      Sound.play('shoot');
    }
    this.physics();
  }
  draw(ctx, cam) { this.drawSpr2(ctx, skeletonFrame(Math.abs(this.vx) > 0.1 ? Math.floor(this.t / 10) % 2 : 0), -3, -2, cam); }
}

class Gelatina extends Enemy {
  constructor(x, y) { super(x, y, 12, 10); this.cd = 40 + Math.random() * 40; this.color = '#50c85a'; this.kind = 'gelatina'; }
  update() {
    this.t++;
    const { dx } = this.playerDelta();
    if (this.onGround) {
      this.vx *= 0.8;
      if (--this.cd <= 0) {
        const near = this.sees(170, 80);
        this.facing = near ? sign(dx) || 1 : Math.random() < 0.5 ? -1 : 1;
        this.vx = this.facing * (near ? 1.4 : 0.7);
        this.vy = near ? -5.5 : -3.5;
        this.cd = 60 + Math.random() * 40;
      }
    }
    this.physics();
    if (this.hitL || this.hitR) this.facing *= -1;
  }
  draw(ctx, cam) {
    const img = slimeFrame();
    const sq = this.onGround ? 1 - Math.max(0, Math.sin(this.t * 0.15)) * 0.12 : 1 + Math.min(0.25, Math.abs(this.vy) * 0.05);
    const w = 12 / sq, h = 10 * sq;
    ctx.drawImage(img, Math.round(this.cx - w / 2 - cam.x), Math.round(this.y + this.h - h - cam.y), Math.round(w), Math.round(h));
  }
}

class Muneco extends Enemy {
  constructor(x, y) { super(x, y, 12, 22); this.setHp(3); this.cd = 60 + Math.random() * 40; this.color = '#ffffff'; this.kind = 'muneco'; }
  update() {
    this.t++;
    const { dx, dy } = this.playerDelta();
    this.facing = sign(dx) || this.facing;
    if (--this.cd <= 0 && this.sees(210, 90)) {
      this.cd = 110;
      const t = clamp(Math.abs(dx) / 3, 18, 60);
      Game.projs.push(new Proj('snow', this.cx - 3, this.y + 4, dx / t, (dy - 8) / t - 0.5 * 0.2 * t, 'enemy', { grav: 0.2 }));
      Sound.play('throw');
    }
    this.physics();
  }
  draw(ctx, cam) { this.drawSpr2(ctx, EXTRA_SPR.muneco(), -1, 0, cam); }
}

class Pinguino extends Enemy {
  constructor(x, y) { super(x, y, 12, 12); this.setHp(2); this.color = '#1c1c2a'; this.kind = 'pinguino'; }
  update() {
    this.t++;
    if (this.sees(160, 30) && Math.abs(this.vx) < 0.5) this.facing = sign(Game.player.cx - this.cx) || this.facing;
    this.vx = this.facing * 2.1;
    this.physics();
    if (this.hitL || this.hitR) { this.facing *= -1; Sound.play('bump'); }
    if (this.onGround && this.t % 5 === 0) Game.spark(this.cx, this.y + this.h, '#e8faff');
  }
  draw(ctx, cam) { this.drawSpr2(ctx, EXTRA_SPR.pinguino(Math.floor(this.t / 6) % 2), 0, 0, cam); }
}

class YetiMini extends Enemy {
  constructor(x, y) { super(x, y, 16, 26); this.setHp(6); this.color = '#f4f8ff'; this.kind = 'yeti'; this.cd = 120; }
  update() {
    this.t++;
    const { dx } = this.playerDelta();
    const chase = this.sees(170, 60);
    if (chase) this.facing = sign(dx) || this.facing;
    if (this.onGround) {
      this.vx = this.facing * (chase ? 0.85 : 0.35);
      if (this.edgeAhead()) { if (chase) this.vx = 0; else this.facing *= -1; }
      if (--this.cd <= 0 && chase) { this.vy = -6.5; this.vx = this.facing * 1.6; this.cd = 150; this.jumping = true; Sound.play('roar'); }
    }
    const wasAir = !this.onGround;
    this.physics();
    if (this.onGround && wasAir && this.jumping) { this.jumping = false; Game.shake(5); Game.ring(this.cx, this.y + this.h, '#e8f4ff', 34); Sound.play('pound'); }
    if (this.hitL || this.hitR) this.facing *= -1;
  }
  draw(ctx, cam) {
    const img = EXTRA_SPR.yeti(Math.floor(this.t / 14) % 2);
    ctx.save(); if (this.flash > 0 && this.flash % 4 < 2) ctx.globalAlpha = 0.5;
    const x = Math.round(this.x - 4 - cam.x), y = Math.round(this.y - 3 - cam.y);
    if (this.facing < 0) { ctx.translate(x + 24, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, 24, 30); } else ctx.drawImage(img, x, y, 24, 30);
    ctx.restore();
  }
}

class Robot extends Enemy {
  constructor(x, y) { super(x, y, 12, 20); this.setHp(3); this.color = '#a8b0bc'; this.kind = 'robot'; this.cd = 70; this.burst = 0; this.dropsGem = true; }
  update() {
    this.t++;
    const { dx } = this.playerDelta();
    const see = this.sees(190, 40);
    if (see) { this.facing = sign(dx) || this.facing; this.vx = 0; }
    else { this.vx = this.facing * 0.5; if (this.onGround && this.edgeAhead()) this.facing *= -1; }
    if (see && --this.cd <= 0) { this.burst = 2; this.cd = 100; }
    if (this.burst > 0 && this.t % 12 === 0) {
      this.burst--;
      Game.projs.push(new Proj('elaser', this.cx + this.facing * 6 - 5, this.y + 6, this.facing * 3.6, 0, 'enemy'));
      Sound.play('robot');
    }
    this.physics();
    if (this.hitL || this.hitR) this.facing *= -1;
  }
  draw(ctx, cam) { this.drawSpr2(ctx, EXTRA_SPR.robot(Math.abs(this.vx) > 0.1 ? Math.floor(this.t / 10) % 2 : 0), -3, -4, cam); }
}

class Torreta extends Enemy {
  constructor(x, y) { super(x, y, 14, 14); this.setHp(4); this.color = '#5a6270'; this.kind = 'torreta'; this.cd = 60; this.aim = 0; this.dropsGem = true; }
  update() {
    this.t++;
    const { dx, dy } = this.playerDelta();
    this.facing = sign(dx) || this.facing;
    this.aim = Math.atan2(dy, dx);
    if (--this.cd <= 0 && this.sees(230, 130)) {
      this.cd = 72;
      const d = Math.max(1, Math.hypot(dx, dy));
      Game.projs.push(new Proj('ebullet', this.cx - 3, this.y + 3, (dx / d) * 2.6, (dy / d) * 2.6, 'enemy'));
      Sound.play('shot');
    }
    this.physics();
  }
  draw(ctx, cam) { this.drawSpr2(ctx, EXTRA_SPR.torreta(), 0, 0, cam); }
}

class Dron extends Enemy {
  constructor(x, y) { super(x, y - 6, 12, 8); this.setHp(2); this.color = '#5a6270'; this.kind = 'dron'; this.flyer = true; this.cd = 90; this.hx = this.x; this.hy = this.y; this.dropsGem = true; }
  update() {
    this.t++;
    const { dx, dy, p } = this.playerDelta();
    const see = this.sees(200, 160);
    const tx = see ? p.cx - this.w / 2 + Math.sin(this.t * 0.03) * 20 : this.hx + Math.sin(this.t * 0.02) * 30;
    const ty = see ? p.y - 52 + Math.sin(this.t * 0.07) * 5 : this.hy;
    this.vx = clamp((tx - this.x) * 0.03, -1.4, 1.4); this.vy = clamp((ty - this.y) * 0.04, -1.2, 1.2);
    this.x += this.vx; this.y += this.vy;
    this.facing = sign(dx) || this.facing;
    if (see && --this.cd <= 0 && Math.abs(dx) < 30 && dy > 0) {
      this.cd = 110;
      Game.projs.push(new Proj('dbomb', this.cx - 3, this.y + this.h, 0, 1, 'enemy', { grav: 0.18 }));
      Sound.play('throw');
    }
  }
  draw(ctx, cam) { this.drawSpr2(ctx, EXTRA_SPR.dron(Math.floor(this.t / 3) % 2), -1, 0, cam); }
}

class Fantasma extends Enemy {
  constructor(x, y) { super(x, y - 4, 12, 14); this.setHp(2); this.color = '#eef3ff'; this.kind = 'fantasma'; this.flyer = true; this.stompable = true; }
  intangible() { return this.t % 260 > 180; }
  update() {
    this.t++;
    const { dx, dy, p } = this.playerDelta();
    const d = Math.max(1, Math.hypot(dx, dy));
    if (!p.dead && !p.hidden && d < 200) { this.vx = lerp(this.vx, (dx / d) * 0.7, 0.03); this.vy = lerp(this.vy, (dy / d) * 0.7, 0.03); }
    else { this.vx *= 0.95; this.vy = Math.sin(this.t * 0.04) * 0.3; }
    this.x += this.vx; this.y += this.vy;
    this.facing = this.vx >= 0 ? 1 : -1;
  }
  draw(ctx, cam) {
    ctx.globalAlpha = this.intangible() ? 0.15 : 0.85;
    drawSpr(ctx, EXTRA_SPR.fantasma(), this.x - cam.x, this.y + Math.sin(this.t * 0.08) * 2 - cam.y, this.facing < 0);
    ctx.globalAlpha = 1;
  }
}

class Carambano extends Enemy {
  constructor(x, y, falling) {
    super(x, y, 6, 14);
    this.y = y - TILE; this.kind = 'carambano'; this.color = '#bfeaff'; this.noStats = true; this.stompable = false;
    this.state = falling ? 'fall' : 'hang'; this.timer = 0;
  }
  get harmful() { return this.state === 'fall'; }
  update() {
    this.t++;
    const p = Game.player;
    if (this.state === 'hang') {
      if (!p.dead && Math.abs(p.cx - this.cx) < 22 && p.y > this.y) { this.state = 'shake'; this.timer = 22; Sound.play('crack'); }
    } else if (this.state === 'shake') {
      if (--this.timer <= 0) this.state = 'fall';
    } else {
      this.vy = Math.min(this.vy + 0.35, 7);
      this.y += this.vy;
      if (Game.level.solidRect(this.x, this.y, this.w, this.h) || this.y > Game.level.h * TILE) {
        this.alive = false; this.dying = 0; this.gone = true;
        Game.burst(this.cx, this.y + this.h, 10, '#e8faff', 2); Sound.play('freeze');
      }
    }
  }
  draw(ctx, cam) { drawSpr(ctx, EXTRA_SPR.carambano(), this.x - 1 + (this.state === 'shake' ? (this.t % 4 < 2 ? -1 : 1) : 0) - cam.x, this.y - cam.y, false); }
}

class Caja extends Enemy {
  constructor(x, y) { super(x, y, 14, 14); this.setHp(3); this.kind = 'caja'; this.color = '#b07a3e'; this.noStats = true; this.harmless = true; }
  update() { this.t++; this.physics(); }
  kill(how) {
    if (!this.alive) return;
    this.alive = false; this.dying = 20;
    Game.burst(this.cx, this.cy, 16, '#b07a3e', 2.5); Sound.play('crate');
    Game.items.push(new Item('cube', this.cx, this.cy - 4, { phys: true, vy: -3.5 }));
  }
  draw(ctx, cam) {
    if (this.flash > 0 && this.flash % 4 < 2) ctx.globalAlpha = 0.6;
    ctx.drawImage(tileAtlas(6).crate, Math.round(this.x - 1 - cam.x), Math.round(this.y - 2 - cam.y));
    ctx.globalAlpha = 1;
  }
}

// Cofre (como los de Minecraft): se abre al tocarlo o golpearlo.
class Cofre extends Enemy {
  constructor(x, y) { super(x, y, 14, 12); this.kind = 'cofre'; this.color = '#a8743a'; this.noStats = true; this.harmless = true; this.opened = false; this.openT = 0; }
  get ignoreHits() { return this.opened; }
  update() { this.t++; if (this.opened && this.openT < 20) this.openT++; this.physics(); }
  open() {
    if (this.opened) return;
    this.opened = true; this.hp = 1;
    const G = Game;
    Sound.play('chest');
    G.burst(this.cx, this.y, 14, '#ffd23f', 2);
    for (let i = 0; i < 5; i++) G.items.push(new Item('sub', this.cx, this.y - 4, { phys: true, vx: rand(-1.6, 1.6), vy: rand(-5, -3) }));
    if (Math.random() < 0.4) G.items.push(new Item('gem', this.cx, this.y - 6, { phys: true, vy: -5 }));
    Save.data.stats.chests++;
    G.floatText(this.cx, this.y - 10, '¡COFRE!', '#ffd23f');
  }
  kill() { this.open(); }
  draw(ctx, cam) { ctx.drawImage(chestSprite(this.opened), Math.round(this.x - 1 - cam.x), Math.round(this.y - 2 - cam.y)); }
}

// TNT encendida: parpadea y explota (también te hace daño a ti).
class TntPrimed extends Enemy {
  constructor(tx, ty, fuse) {
    super(tx * TILE + 8, (ty + 1) * TILE, 16, 16);
    this.kind = 'tnt'; this.color = '#d8281e'; this.noStats = true; this.harmless = true; this.ignoreHits = true; this.fuse = fuse || 60; this.stompable = false;
  }
  update() {
    this.t++;
    if (this.fuse % 10 === 0) Sound.play('fuse');
    if (--this.fuse <= 0) {
      this.alive = false; this.gone = true;
      Save.data.stats.tnt++;
      Game.explosion(this.cx, this.cy, 46, 'tnt', 4);
      return;
    }
    this.physics();
  }
  draw(ctx, cam) {
    const A = tileAtlas(1);
    const s = 1 + (this.fuse < 20 ? (20 - this.fuse) / 60 : 0);
    const x = Math.round(this.cx - 8 * s - cam.x), y = Math.round(this.y + this.h - 16 * s - cam.y);
    ctx.drawImage(A.tnt, x, y, 16 * s, 16 * s);
    if (Math.floor(this.fuse / 6) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x, y, 16 * s, 16 * s); }
  }
}

class Verity extends Enemy {
  constructor(x, y) {
    super(x, y, 12, 24);
    this.sx = this.x; this.sy = this.y;
    this.state = 'hidden'; this.stompable = false; this.isVerity = true; this.kind = 'verity';
    this.stun = 0; this.chaseT = 0; this.beat = 0; this.emerge = 0; this.color = '#d8c860';
  }
  reset() {
    if (this.state === 'gone') return;
    this.x = this.sx; this.y = this.sy; this.state = 'hidden';
    this.vx = this.vy = 0; this.chaseT = 0; this.stun = 0;
  }
  get harmful() { return this.state === 'chase' && this.stun === 0; }
  update() {
    const { dx, dy, p } = this.playerDelta();
    this.t++;
    if (this.state === 'gone') return;
    if (this.state === 'hidden') {
      if (!p.dead && p.x > this.sx + 40 && Math.abs(p.y - this.sy) < 150) {
        this.state = 'emerge'; this.emerge = 0;
        Sound.play('verity'); Game.banner('¡VERITY!', 'Corre...', 90, '#ffe14a'); Game.shake(4); vibrate(150);
      }
      return;
    }
    if (this.state === 'emerge') { if (++this.emerge >= 50) this.state = 'chase'; return; }
    if (this.state === 'leave') { if (--this.emerge <= 0) this.state = 'gone'; return; }
    if (this.stun > 0) {
      this.stun--; this.vx *= 0.92; this.vy *= 0.92;
      this.x += this.vx; this.y += this.vy;
      return;
    }
    this.chaseT++;
    const d = Math.max(1, Math.hypot(dx, dy));
    const spd = Math.min(1.75, 1.25 + this.chaseT / 2400);
    this.vx = lerp(this.vx, (dx / d) * spd, 0.06);
    this.vy = lerp(this.vy, (dy / d) * spd, 0.06);
    if (p.dead) { this.vx *= 0.8; this.vy *= 0.8; }
    this.x += this.vx; this.y += this.vy;
    this.facing = this.vx >= 0 ? 1 : -1;
    if (d < 140 && ++this.beat >= 45) { this.beat = 0; Sound.play('heartbeat'); }
  }
  hitBy(how) {
    if (this.state !== 'chase' || this.stun > 0) return;
    this.stun = how === 'stomp' ? 100 : 130;
    this.vx = sign(this.cx - Game.player.cx || 1) * 2.5; this.vy = -1;
    Sound.play('laugh'); Game.burst(this.cx, this.cy, 8, '#ffe14a', 2);
  }
  leave() {
    if (this.state === 'chase' || this.state === 'emerge') { this.state = 'leave'; this.emerge = 40; Sound.play('laugh'); }
    else if (this.state === 'hidden') this.state = 'gone';
  }
  draw(ctx, cam) {
    if (this.state === 'hidden' || this.state === 'gone') return;
    let a = 1, offY = 0;
    if (this.state === 'emerge') { a = this.emerge / 50; offY = (1 - a) * 24; }
    if (this.state === 'leave') a = this.emerge / 40;
    if (this.stun > 0 && Math.floor(this.stun / 5) % 2) a *= 0.5;
    const jit = this.state === 'chase' && this.t % 30 < 3 ? 1 : 0;
    ctx.globalAlpha = a;
    drawSpr(ctx, verityFrame(Math.floor(this.t / 20) % 2), this.x - 3 - cam.x + jit, this.y - 4 - cam.y + offY, this.facing < 0);
    ctx.globalAlpha = 1;
    if (this.stun > 0) Game.drawStars(ctx, this.cx - cam.x, this.y - 6 - cam.y, this.t);
  }
}

// ---------- Proyectiles ----------
const PROJ_DEF = {
  bullet: { w: 6, h: 4, life: 48 }, pellet: { w: 5, h: 4, life: 22 }, ray: { w: 14, h: 3, life: 34 },
  bomb: { w: 7, h: 7, life: 120 }, punch: { w: 18, h: 16, life: 8 }, dagger: { w: 8, h: 3, life: 26 },
  arrow: { w: 10, h: 3, life: 320 }, smile: { w: 8, h: 8, life: 320 }, snow: { w: 6, h: 6, life: 200 },
  bigsnow: { w: 12, h: 12, life: 240 }, elaser: { w: 10, h: 3, life: 120 }, ebullet: { w: 5, h: 5, life: 160 },
  dbomb: { w: 6, h: 6, life: 160 }, rocket: { w: 10, h: 6, life: 300 },
};

class Proj {
  constructor(kind, x, y, vx, vy, owner, opts) {
    const d = PROJ_DEF[kind] || PROJ_DEF.bullet;
    Object.assign(this, { kind, x, y, vx, vy, owner, dead: false, t: 0, w: d.w, h: d.h, life: d.life, dmg: 1, pierce: false, grav: 0, boom: 0, hits: null });
    Object.assign(this, opts || {});
    if (this.pierce) this.hits = new Set();
  }
  explode() {
    this.dead = true;
    Game.explosion(this.x + this.w / 2, this.y + this.h / 2, this.boom || 30, this.owner, this.dmg + 1);
  }
  update() {
    const G = Game, L = G.level, p = G.player;
    this.t++;
    if (this.follow) {
      this.x = p.facing > 0 ? p.x + p.w - 2 : p.x - this.w + 2; this.y = p.y + 3;
    } else {
      if (this.grav) this.vy += this.grav;
      if (this.kind === 'rocket' && !p.dead) {
        const a = Math.atan2(p.cy - this.y, p.cx - this.x), cur = Math.atan2(this.vy, this.vx);
        let da = a - cur; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        const na = cur + clamp(da, -0.04, 0.04), sp = 2.4;
        this.vx = Math.cos(na) * sp; this.vy = Math.sin(na) * sp;
        if (this.t % 3 === 0) G.spark(this.x + this.w / 2, this.y + this.h / 2, '#ffb040');
      }
      this.x += this.vx; this.y += this.vy;
    }
    if (--this.life <= 0) { if (this.kind === 'bomb') this.explode(); else this.dead = true; return; }
    const tx = Math.floor((this.x + this.w / 2) / TILE), ty = Math.floor((this.y + this.h / 2) / TILE);
    const t = L.get(tx, ty);
    if (SOLID[t] && !this.follow) {
      if (this.owner === 'player' && (t === T.BREAK || t === T.TNT)) G.breakTile(tx, ty);
      if (this.kind === 'bomb' || this.kind === 'dbomb' || this.kind === 'rocket') { this.explode(); return; }
      this.dead = true;
      G.burst(this.x + this.w / 2, this.y + this.h / 2, 4, this.owner === 'player' ? '#ffe680' : '#cccccc', 1.2);
      return;
    }
    if (this.owner === 'player') {
      if (this.follow) G.breakRect(this.x, this.y, this.w, this.h);
      for (const e of G.enemies) {
        if (!e.alive || !overlap(this, e) || (this.hits && this.hits.has(e))) continue;
        if (this.kind === 'bomb') { this.explode(); return; }
        G.hitEnemy(e, this.dmg, this.kind === 'ray' ? 'laser' : 'shot', this);
        if (this.hits) this.hits.add(e); else { this.dead = true; return; }
      }
      // Los disparos destruyen cohetes enemigos.
      for (const q of G.projs) {
        if (q.owner === 'enemy' && q.kind === 'rocket' && !q.dead && overlap(this, q)) { q.explode(); if (!this.pierce) { this.dead = true; return; } }
      }
      if (G.boss && G.boss.hitTest(this) && !(this.hits && this.hits.has(G.boss))) {
        if (this.kind === 'bomb') { this.explode(); return; }
        G.boss.hit(this.dmg, 'shot');
        if (this.hits) this.hits.add(G.boss); else this.dead = true;
      }
    } else if (!p.dead && overlap(this, p) && p.dashT === 0) {
      if (this.kind === 'dbomb' || this.kind === 'rocket') { this.explode(); return; }
      if (p.hurt(this.x)) this.dead = true; else if (p.invuln === 0) this.dead = true;
      if (this.kind === 'snow' || this.kind === 'bigsnow') { Game.burst(this.x, this.y, 8, '#ffffff', 1.5); Sound.play('snow'); }
    }
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
    const box = (c, dx, dy, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + dx, y + dy, w, h); };
    switch (this.kind) {
      case 'bullet': box('#ffe680', 0, 0, 6, 4); box('#ffffff', 1, 1, 3, 2); break;
      case 'pellet': box('#ffb040', 0, 0, 5, 4); break;
      case 'ray': box(this.dmg > 1 ? '#ff4040' : '#5ae0ff', 0, 0, this.w, 3); box('#ffffff', 1, 1, this.w - 2, 1); break;
      case 'dagger': box('#d8d8e8', 0, 1, 8, 1); box('#7dff5a', this.vx > 0 ? 6 : 0, 0, 2, 3); break;
      case 'bomb': case 'dbomb': box('#1c1c1c', 0, 0, this.w, this.h); box('#ff8a1a', 2, -2, 2, 2); break;
      case 'punch': ctx.globalAlpha = 0.35; box('#ffffff', 0, 2, this.w, this.h - 4); ctx.globalAlpha = 1; break;
      case 'arrow': box('#8a5a2a', 0, 1, this.w, 1); box('#cccccc', this.vx > 0 ? this.w - 2 : 0, 0, 2, 3); break;
      case 'smile': box('#d8c860', 0, 0, 8, 8); box('#0b0b0b', 1, 2, 2, 2); box('#0b0b0b', 5, 2, 2, 2); box('#ffffff', 1, 5, 6, 2); break;
      case 'snow': case 'bigsnow': box('#ffffff', 0, 0, this.w, this.h); box('#d8e8f8', 1, this.h - 2, this.w - 2, 2); break;
      case 'elaser': box('#ff2020', 0, 0, this.w, 3); break;
      case 'ebullet': box('#ff5050', 0, 0, 5, 5); break;
      case 'rocket': box('#c8ccd4', 0, 1, 10, 4); box('#ff3030', this.vx > 0 ? 8 : 0, 0, 2, 6); break;
      default: box('#ffffff', 0, 0, this.w, this.h);
    }
  }
}

// ---------- Objetos ----------
const ITEM_SIZE = { sub: [12, 10], bigsub: [14, 11], diamond: [11, 10], heart: [10, 9], power: [12, 12], key: [11, 6], orb: [16, 16], pop: [12, 10], gem: [10, 10], cube: [10, 10], note: [10, 12] };

class Item {
  constructor(kind, cx, cy, extra) {
    const [w, h] = ITEM_SIZE[kind];
    Object.assign(this, { kind, w, h, x: cx - w / 2, y: cy - h / 2, t: Math.floor(Math.random() * 60), taken: false, vx: 0, vy: 0, phys: false, rise: 0 });
    Object.assign(this, extra || {});
    this.by = this.y;
  }
  update() {
    this.t++;
    const p = Game.player;
    if (this.kind === 'pop') {
      this.y -= Math.max(0, 3 - this.t * 0.12);
      if (this.t > 28) this.taken = true;
      return;
    }
    if (this.rise > 0) { this.rise -= 0.5; this.y -= 0.5; this.by = this.y; return; }
    if (this.phys) {
      this.vy = Math.min(this.vy + 0.25, 5);
      moveBody(this, Game.level, null);
      if (this.onGround) { this.vx *= 0.85; if (Math.abs(this.vx) < 0.05) this.phys = this.t < 300; }
      if (this.t > 900 && this.kind === 'sub') this.taken = true;
    }
    if ((this.kind === 'sub' || this.kind === 'bigsub' || this.kind === 'gem') && p.power && p.power.type === 'magnet' && !p.dead) {
      const dx = p.cx - (this.x + this.w / 2), dy = p.cy - (this.y + this.h / 2);
      const d = Math.hypot(dx, dy);
      if (d < 100) { this.x += (dx / d) * 4; this.y += (dy / d) * 4; this.phys = false; this.by = this.y; }
    } else if ((this.kind === 'sub' || this.kind === 'bigsub') && !p.dead && !p.exiting) {
      // La trompa de Kikin aspira los subs que pasan muy cerca.
      const dx = p.cx - (this.x + this.w / 2), dy = p.cy - (this.y + this.h / 2);
      const d = Math.hypot(dx, dy);
      if (d < 30 && d > 1) { this.x += (dx / d) * 2.6; this.y += (dy / d) * 2.6; this.phys = false; this.by = this.y; }
    }
  }
  draw(ctx, cam) {
    const bob = this.phys || this.kind === 'pop' ? 0 : Math.round(Math.sin(this.t * 0.08) * 1.5);
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y) + bob;
    switch (this.kind) {
      case 'sub': case 'bigsub': case 'pop': {
        const img = this.kind === 'bigsub' ? ICONS.bigsub : ICONS.sub;
        const s = Math.abs(Math.cos(this.t * 0.06));
        const w = Math.max(2, Math.round(img.width * (0.35 + s * 0.65)));
        if (this.kind === 'pop') ctx.globalAlpha = Math.max(0, 1 - this.t / 30);
        ctx.drawImage(img, x + Math.round((this.w - w) / 2), y, w, img.height);
        ctx.globalAlpha = 1;
        break;
      }
      case 'diamond':
        if (this.old) ctx.globalAlpha = 0.45;
        ctx.drawImage(ICONS.diamond, x, y);
        ctx.globalAlpha = 1;
        break;
      case 'gem': ctx.drawImage(ICONS.gem, x, y); break;
      case 'note':
        ctx.globalAlpha = 0.4 + Math.sin(this.t * 0.1) * 0.15; ctx.drawImage(glowSprite('#ffe680'), x - 10, y - 10, 30, 32); ctx.globalAlpha = 1;
        ctx.drawImage(noteSprite(), x, y); break;
      case 'cube': ctx.drawImage(ICONS.cube, x, y); break;
      case 'heart': ctx.drawImage(ICONS.heart, x + 1, y + 1); break;
      case 'key': ctx.drawImage(ICONS.key, x, y); break;
      case 'power': {
        const ic = ICONS[POWER_INFO[this.type].icon];
        ctx.globalAlpha = 0.35 + Math.sin(this.t * 0.15) * 0.15;
        ctx.drawImage(glowSprite(POWER_INFO[this.type].color), x - 10, y - 10, 32, 32);
        ctx.globalAlpha = 1;
        ctx.drawImage(ic, x + Math.round((12 - ic.width) / 2), y + Math.round((12 - ic.height) / 2));
        break;
      }
      case 'orb': {
        const c = ABILITY_INFO[this.ability].color;
        ctx.globalAlpha = 0.5;
        ctx.drawImage(glowSprite(c), x - 16, y - 16, 48, 48);
        ctx.globalAlpha = 1;
        ctx.drawImage(orbSprite(c, Math.floor(this.t / 6) % 6), x, y);
        break;
      }
    }
  }
}

// ---------- Plataformas móviles y bloques que caen ----------
class Platform {
  constructor(kind, cx, bottom, idx) {
    this.kind = kind;
    if (kind === 'fall') { this.w = 16; this.h = 16; this.bx = cx - 8; }
    else { this.w = 48; this.h = 8; this.bx = cx - 24; }
    this.by = bottom - 16;
    this.x = this.bx; this.y = this.by; this.prevX = this.x; this.prevY = this.y; this.dx = 0; this.dy = 0;
    this.t = 0; this.phase = (idx % 2) * Math.PI; this.active = true; this.state = 'idle'; this.timer = 0; this.vy = 0;
  }
  update() {
    this.prevX = this.x; this.prevY = this.y; this.t++;
    if (this.kind === 'h') this.x = this.bx + Math.sin(this.t * 0.02 + this.phase) * 64;
    else if (this.kind === 'v') this.y = this.by + Math.sin(this.t * 0.025 + this.phase) * 32;
    else {
      const p = Game.player;
      if (this.state === 'idle') {
        if (p.riding === this) { this.state = 'shake'; this.timer = 28; }
      } else if (this.state === 'shake') {
        if (--this.timer <= 0) { this.state = 'fall'; this.vy = 0; }
      } else if (this.state === 'fall') {
        this.vy = Math.min(this.vy + 0.35, 7); this.y += this.vy;
        if (this.y > Game.level.h * TILE + 32) { this.state = 'gone'; this.active = false; this.timer = 220; }
      } else if (this.state === 'gone') {
        if (--this.timer <= 0 && !overlap(p, { x: this.bx, y: this.by, w: 16, h: 16 })) {
          this.state = 'idle'; this.active = true; this.x = this.bx; this.y = this.by; this.prevY = this.y;
          Game.burst(this.x + 8, this.y + 8, 6, '#d8c9a0', 1);
        }
      }
    }
    this.dx = this.x - this.prevX; this.dy = this.y - this.prevY;
  }
  draw(ctx, cam) {
    if (!this.active) return;
    const A = tileAtlas(Game.level.theme[clamp(Math.floor(this.bx / TILE), 0, Game.level.w - 1)] || Game.level.world);
    let x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
    if (this.kind === 'fall') {
      if (this.state === 'shake') x += (this.t % 4 < 2 ? -1 : 1);
      ctx.drawImage(A.a0, x, y);
      ctx.fillStyle = 'rgba(255,220,150,0.25)'; ctx.fillRect(x, y, 16, 16);
    } else {
      for (let i = 0; i < 3; i++) ctx.drawImage(A.plat, 0, 0, 16, 8, x + i * 16, y, 16, 8);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 22, y + 2, 4, 2);
    }
  }
}

// ---------- Jefes ----------
class BossBase {
  constructor(arena, w, h, hp, name) {
    this.x0 = arena.x0 * TILE; this.x1 = arena.x1 * TILE; this.floor = arena.floorY;
    this.w = w; this.h = h; this.hp = hp; this.maxHp = hp; this.name = name;
    this.x = (this.x0 + this.x1) / 2 - w / 2; this.y = this.floor - h;
    this.state = 'intro'; this.t = 0; this.anim = 0; this.flash = 0; this.dir = -1; this.vy = 0;
  }
  get cx() { return this.x + this.w / 2; }
  get phase() { return this.hp > this.maxHp * 0.66 ? 1 : this.hp > this.maxHp * 0.33 ? 2 : 3; }
  set(s) { this.state = s; this.t = 0; }
  hitbox() { return { x: this.x + 4, y: this.y + 6, w: this.w - 8, h: this.h - 6 }; }
  hitTest(r) { return this.state !== 'dead' && this.state !== 'hide' && overlap(r, this.hitbox()); }
  canTake() { return this.state !== 'intro' && this.state !== 'dead'; }
  stompDamage() { return 3; }
  hit(dmg, how) {
    const G = Game;
    if (!this.canTake(how)) { G.burst(this.cx, this.y + this.h / 2, 4, '#ffffff', 1.5); return false; }
    this.hp = Math.max(0, this.hp - dmg); this.flash = 12;
    G.floatText(this.cx + rand(-10, 10), this.y - 4, '-' + dmg, '#ffe14a');
    G.addSuper(0.04 * dmg);
    Sound.play('bosshit');
    if (this.hp <= 0) { this.set('dead'); Sound.play('roar'); G.shake(12); }
    return true;
  }
  updateDead() {
    const G = Game;
    if (this.t % 6 === 0) {
      G.burst(this.x + rand(0, this.w), this.y + rand(0, this.h), 10, choice(['#ffe14a', '#ffffff', '#ff8a1a']), 3);
      Sound.play('explode'); G.shake(6);
    }
    this.y += 0.3;
    if (this.t === 130) G.bossDefeated();
  }
  harmful() { return false; }
  vulnerableTop() { return true; }
}

class VerityBoss extends BossBase {
  constructor(arena) {
    super(arena, 52, 40, 30, 'VERITY GIGANTE');
    this.type = 'verity'; this.y = this.floor; this.side = 1;
  }
  harmful() { return this.state === 'charge' || this.state === 'peek' || this.state === 'leap'; }
  canTake(how) { return this.state === 'stun' || this.state === 'hurt' || how === 'super'; }
  stompDamage() { return 6; }
  vulnerableTop() { return this.state === 'stun'; }
  hit(dmg, how) {
    const wasStun = this.state === 'stun';
    const ok = super.hit(dmg, how);
    if (ok && how === 'stomp' && wasStun && this.hp > 0) { this.set('hurt'); Game.shake(10); vibrate(120); }
    return ok;
  }
  update() {
    const G = Game, p = G.player;
    this.t++; this.anim++;
    if (this.flash > 0) this.flash--;
    switch (this.state) {
      case 'intro':
        this.y = this.floor - Math.min(1, this.t / 90) * this.h;
        if (this.t === 1) { Sound.play('roar'); G.shake(10); }
        if (this.t % 10 === 0 && this.t < 90) { G.shake(3); G.dust(this.x + rand(0, this.w), this.floor); }
        if (this.t > 150) this.set('hide');
        break;
      case 'hide':
        this.y = this.floor - this.h + Math.min(1, this.t / 30) * this.h;
        if (this.t > 55) {
          this.side = p.cx < (this.x0 + this.x1) / 2 ? 1 : -1;
          this.dir = -this.side; this.y = this.floor - this.h;
          this.set('peek'); Sound.play('laugh');
        }
        break;
      case 'peek': {
        const k = Math.min(1, this.t / 30);
        this.x = this.side > 0 ? this.x1 - this.w * k : this.x0 - this.w + this.w * k;
        if (this.t % 12 === 0) G.shake(2);
        if (this.t > (this.phase === 3 ? 42 : 62)) { this.set('charge'); Sound.play('roar'); }
        break;
      }
      case 'charge': {
        this.x += this.dir * (2.6 + this.phase * 0.6);
        if (this.anim % 6 === 0) G.dust(this.x + (this.dir > 0 ? 4 : this.w - 4), this.floor);
        const hitWall = this.dir > 0 ? this.x + this.w >= this.x1 : this.x <= this.x0;
        if (hitWall) {
          this.x = clamp(this.x, this.x0, this.x1 - this.w);
          this.set('stun'); G.shake(8); Sound.play('pound'); vibrate(60);
          G.resetPowerBlocks();
        }
        break;
      }
      case 'stun':
        if (this.t > (this.phase === 3 ? 130 : 175)) this.set(this.phase >= 2 ? 'leap' : 'hide');
        break;
      case 'hurt':
        if (this.t > 50) this.set(this.phase >= 2 ? 'leap' : 'hide');
        break;
      case 'leap': {
        if (this.t === 1) { this.lx = this.x; this.tx = (this.x0 + this.x1) / 2 - this.w / 2; }
        const k = Math.min(1, this.t / 50);
        this.x = lerp(this.lx, this.tx, k);
        this.y = this.floor - this.h - Math.sin(k * Math.PI) * 70;
        if (this.t === 50) {
          G.shake(8); Sound.play('pound'); Sound.play('laugh');
          const n = this.phase === 3 ? 5 : 3;
          for (let i = 0; i < n; i++) {
            const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.5;
            G.projs.push(new Proj('smile', this.x + this.w / 2 - 4, this.y + 4, Math.cos(a) * 3.4, Math.sin(a) * 4.4, 'enemy', { grav: 0.15 }));
          }
        }
        if (this.t > 85) this.set('hide');
        break;
      }
      case 'dead': this.updateDead(); break;
    }
  }
  draw(ctx, cam) {
    if (this.state === 'dead' && this.t > 130) return;
    const img = verityCrawlFrame(Math.floor(this.anim / (this.state === 'charge' ? 5 : 14)) % 2);
    const x = Math.round(this.x - 8 - cam.x), y = Math.round(this.y - 8 - cam.y);
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.x0 - cam.x, -100, this.x1 - this.x0, this.floor - cam.y + 100);
    ctx.clip();
    if ((this.flash > 0 && Math.floor(this.flash / 3) % 2) || (this.state === 'dead' && this.t % 8 < 4)) ctx.globalAlpha = 0.45;
    const flip = this.dir < 0;
    if (flip) { ctx.translate(x + 68, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, 68, 48); }
    else ctx.drawImage(img, x, y, 68, 48);
    ctx.restore();
    if (this.state === 'stun') Game.drawStars(ctx, this.x + this.w / 2 - cam.x + (flip ? -10 : 10), this.y - 2 - cam.y, this.t);
  }
}

class YetiBoss extends BossBase {
  constructor(arena) {
    super(arena, 40, 46, 40, 'YETI GIGANTE');
    this.type = 'yeti'; this.y = this.floor - 220; this.vx = 0;
  }
  harmful() { return this.state !== 'stun' && this.state !== 'dead' && this.state !== 'intro'; }
  stompDamage() { return this.state === 'stun' ? 6 : 3; }
  update() {
    const G = Game, p = G.player;
    this.t++; this.anim++;
    if (this.flash > 0) this.flash--;
    const ground = this.floor - this.h;
    switch (this.state) {
      case 'intro':
        this.vy = Math.min(this.vy + 0.4, 9); this.y += this.vy;
        if (this.y >= ground) { this.y = ground; this.vy = 0; if (!this.landed) { this.landed = true; G.shake(12); Sound.play('pound'); Sound.play('roar'); } }
        if (this.t > 120) this.set('walk');
        break;
      case 'walk': {
        this.dir = sign(p.cx - this.cx) || this.dir;
        this.x += this.dir * (0.8 + this.phase * 0.25);
        this.x = clamp(this.x, this.x0, this.x1 - this.w);
        if (this.anim % 18 === 0) { G.shake(1); G.dust(this.cx, this.floor); }
        if (this.t > 100) this.set(choice(this.phase === 3 ? ['throw', 'jump', 'charge'] : this.phase === 2 ? ['throw', 'jump'] : ['throw', 'throw', 'jump']));
        break;
      }
      case 'throw':
        this.dir = sign(p.cx - this.cx) || this.dir;
        if (this.t === 30 || (this.phase >= 2 && this.t === 50) || (this.phase === 3 && this.t === 70)) {
          const dx = p.cx - this.cx, tt = clamp(Math.abs(dx) / 3.2, 20, 70);
          G.projs.push(new Proj('bigsnow', this.cx - 6, this.y + 4, dx / tt, (p.cy - this.y - 4) / tt - 0.5 * 0.2 * tt, 'enemy', { grav: 0.2 }));
          Sound.play('throw');
        }
        if (this.t > 90) this.set('walk');
        break;
      case 'jump':
        if (this.t === 20) { this.vy = -9; this.vx = (p.cx - this.cx) / 40; Sound.play('roar'); }
        if (this.t > 20) {
          this.vy += 0.45; this.y += this.vy; this.x = clamp(this.x + this.vx, this.x0, this.x1 - this.w);
          if (this.y >= ground) {
            this.y = ground; G.shake(12); Sound.play('pound'); vibrate(80);
            G.ring(this.cx, this.floor, '#e8f4ff', 90);
            if (p.onGround && !p.dead && Math.abs(p.cx - this.cx) < 90) p.hurt(this.cx);
            const n = 2 + this.phase;
            for (let i = 0; i < n; i++) G.enemies.push(new Carambano(rand(this.x0 + 16, this.x1 - 16), this.floor - 7 * TILE, true));
            this.set('walk');
          }
        }
        break;
      case 'charge':
        if (this.t < 30) { this.dir = sign(p.cx - this.cx) || this.dir; if (this.t % 6 === 0) G.dust(this.cx, this.floor); break; }
        this.x += this.dir * 3.6;
        if (this.anim % 4 === 0) G.dust(this.cx, this.floor);
        if (this.x <= this.x0 || this.x + this.w >= this.x1) {
          this.x = clamp(this.x, this.x0, this.x1 - this.w);
          this.set('stun'); G.shake(10); Sound.play('pound'); G.resetPowerBlocks();
        }
        break;
      case 'stun':
        if (this.t > 150) this.set('walk');
        break;
      case 'dead': this.updateDead(); break;
    }
  }
  draw(ctx, cam) {
    if (this.state === 'dead' && this.t > 130) return;
    const img = EXTRA_SPR.yeti(Math.floor(this.anim / 12) % 2);
    ctx.save();
    if (this.flash > 0 && this.flash % 4 < 2) ctx.globalAlpha = 0.5;
    const x = Math.round(this.x - 6 - cam.x), y = Math.round(this.y - 8 - cam.y);
    if (this.dir < 0) { ctx.translate(x + 52, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, 52, 78 * 0.7); }
    else ctx.drawImage(img, x, y, 52, 78 * 0.7);
    ctx.restore();
    if (this.state === 'stun') Game.drawStars(ctx, this.cx - cam.x, this.y - 4 - cam.y, this.t);
  }
}

class RobotBoss extends BossBase {
  constructor(arena) {
    super(arena, 48, 52, 50, 'MEGA ROBOT');
    this.type = 'robot'; this.y = this.floor - 260;
  }
  harmful() { return this.state !== 'dead' && this.state !== 'intro'; }
  beam() {
    if (this.state !== 'laser' || this.t < 45) return null;
    const y = this.y + 12;
    return this.dir > 0 ? { x: this.x + this.w, y, w: this.x1 - this.x - this.w, h: 10 } : { x: this.x0, y, w: this.x - this.x0, h: 10 };
  }
  update() {
    const G = Game, p = G.player;
    this.t++; this.anim++;
    if (this.flash > 0) this.flash--;
    const ground = this.floor - this.h;
    switch (this.state) {
      case 'intro':
        this.y = Math.min(ground, this.y + 2.2);
        if (this.t % 3 === 0) G.spark(this.cx + rand(-12, 12), this.y + this.h, '#ffb040');
        if (this.y >= ground && !this.landed) { this.landed = true; G.shake(12); Sound.play('pound'); Sound.play('robot'); }
        if (this.t > 150) this.set('walk');
        break;
      case 'walk':
        this.dir = sign(p.cx - this.cx) || this.dir;
        this.x = clamp(this.x + this.dir * (0.6 + this.phase * 0.2), this.x0, this.x1 - this.w);
        if (this.anim % 20 === 0) Sound.play('robot');
        if (this.t > 90) {
          const opts = this.phase === 1 ? ['laser', 'rockets'] : this.phase === 2 ? ['laser', 'rockets', 'summon'] : ['laser', 'rockets', 'summon', 'jump'];
          this.set(choice(opts));
        }
        break;
      case 'laser': {
        if (this.t === 1) this.dir = sign(p.cx - this.cx) || this.dir;
        if (this.t === 45) { Sound.play('ray'); G.shake(6); }
        const b = this.beam();
        if (b && !p.dead && overlap(p, b)) p.hurt(this.cx);
        if (b && this.t % 4 === 0) G.spark(b.x + Math.random() * b.w, b.y + 5, '#ff5050');
        if (this.t > 95) this.set('walk');
        break;
      }
      case 'rockets':
        if (this.t % 26 === 1 && this.t < 26 * (this.phase + 1)) {
          G.projs.push(new Proj('rocket', this.cx - 5, this.y, this.dir * 1.2, -2.2, 'enemy', { boom: 26 }));
          Sound.play('shoot');
        }
        if (this.t > 26 * (this.phase + 1) + 30) this.set('walk');
        break;
      case 'summon':
        if (this.t === 30) {
          for (let i = 0; i < 2; i++) { const d = new Dron(this.cx + (i ? 30 : -30), this.y); d.dropsGem = false; G.enemies.push(d); }
          Sound.play('robot'); G.burst(this.cx, this.y, 14, '#ffb040', 2);
        }
        if (this.t > 60) this.set('walk');
        break;
      case 'jump':
        if (this.t === 15) { this.vy = -9.5; this.tx = this.cx < (this.x0 + this.x1) / 2 ? this.x1 - this.w - 8 : this.x0 + 8; this.lx = this.x; }
        if (this.t > 15) {
          this.vy += 0.42; this.y += this.vy;
          this.x = lerp(this.lx, this.tx, Math.min(1, (this.t - 15) / 44));
          if (this.y >= ground) {
            this.y = ground; G.shake(12); Sound.play('pound');
            G.ring(this.cx, this.floor, '#ffb040', 100);
            if (p.onGround && !p.dead && Math.abs(p.cx - this.cx) < 100) p.hurt(this.cx);
            this.set('walk');
          }
        }
        break;
      case 'dead': this.updateDead(); break;
    }
  }
  draw(ctx, cam) {
    if (this.state === 'dead' && this.t > 130) return;
    const img = EXTRA_SPR.robot(Math.floor(this.anim / 14) % 2);
    ctx.save();
    if (this.flash > 0 && this.flash % 4 < 2) ctx.globalAlpha = 0.5;
    const x = Math.round(this.x - 10 - cam.x), y = Math.round(this.y - 6 - cam.y);
    if (this.dir < 0) { ctx.translate(x + 64, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, 64, 64); }
    else ctx.drawImage(img, x, y, 64, 64);
    ctx.restore();
    const b = this.beam();
    if (this.state === 'laser' && this.t < 45 && this.t % 6 < 3) {
      ctx.fillStyle = 'rgba(255,60,60,0.5)';
      const yy = this.y + 16 - cam.y;
      ctx.fillRect(this.dir > 0 ? this.x + this.w - cam.x : this.x0 - cam.x, yy, this.dir > 0 ? this.x1 - this.x - this.w : this.x - this.x0, 1);
    }
    if (b) { ctx.fillStyle = '#ff3030'; ctx.fillRect(b.x - cam.x, b.y - cam.y, b.w, b.h); ctx.fillStyle = '#ffd0d0'; ctx.fillRect(b.x - cam.x, b.y + 3 - cam.y, b.w, 4); }
  }
}

const BOSS_TYPES = { verity: VerityBoss, yeti: YetiBoss, robot: RobotBoss };
