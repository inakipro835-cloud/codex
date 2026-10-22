// Entidades: Kikin, enemigos, objetos, plataformas, proyectiles y el jefe final.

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
      for (let ty = y0; ty <= y1; ty++) if (L.solid(tx, ty)) { e.x = tx * TILE - e.w; e.hitR = true; e.vx = 0; break; }
    } else {
      const tx = Math.floor(e.x / TILE);
      for (let ty = y0; ty <= y1; ty++) if (L.solid(tx, ty)) { e.x = (tx + 1) * TILE; e.hitL = true; e.vx = 0; break; }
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
        if (!e.groundTile || t === T.SLIME) e.groundTile = t;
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

// ---------- Kikin ----------
class Player {
  constructor(x, y) {
    Object.assign(this, {
      x, y, w: 10, h: 22, vx: 0, vy: 0, facing: 1, onGround: false, hp: 3, maxHp: 3, invuln: 0,
      coyote: 0, jumpBuf: 0, airJumps: 0, dashT: 0, dashCD: 0, canDash: true, pounding: false,
      wallLock: 0, wallDir: 0, noCut: false, power: null, shield: false, dead: false, deadT: 0,
      anim: 0, fireCD: 0, combo: 0, dropT: 0, riding: null, exiting: 0, prevY: y, fallSpeed: 0,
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
    if (this.fireCD > 0) this.fireCD--;
    if (this.dropT > 0) this.dropT--;
    if (this.power && this.power.max && --this.power.time <= 0) this.power = null;

    const dir = (Input.down('right') ? 1 : 0) - (Input.down('left') ? 1 : 0);
    const turbo = this.power && this.power.type === 'turbo';
    const maxSpd = turbo ? 3.4 : 2.4;
    if (Input.pressed('jump')) this.jumpBuf = 8; else if (this.jumpBuf > 0) this.jumpBuf--;

    if (Input.pressed('dash') && G.has('dash') && this.canDash && this.dashCD <= 0 && !this.pounding) {
      if (dir) this.facing = dir;
      this.dashT = 13; this.canDash = false; this.dashCD = 24; this.vy = 0;
      Sound.play('dash'); Save.data.stats.dashes++;
      G.burst(this.cx, this.cy, 6, '#ffffff', 1.5);
    }
    if (Input.pressed('down')) {
      const under = L.get(Math.floor(this.cx / TILE), Math.floor((this.y + this.h + 1) / TILE));
      if (this.onGround && (under === T.PLAT || this.riding)) {
        this.dropT = 14; this.y += 1;
      } else if (!this.onGround && G.has('pound') && !this.pounding && this.dashT === 0) {
        this.pounding = true; this.vy = -2.5; this.vx = 0;
        Sound.play('dash');
      }
    }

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
      const acc = this.onGround ? 0.45 : 0.32;
      if (dir !== 0 && this.wallLock === 0) {
        if (sign(this.vx) === dir && Math.abs(this.vx) >= maxSpd) {
          this.vx = dir * Math.max(maxSpd, Math.abs(this.vx) - 0.25);
        } else {
          this.vx += dir * acc;
          if (sign(this.vx) === dir && Math.abs(this.vx) > maxSpd) this.vx = dir * maxSpd;
        }
        this.facing = dir;
      } else if (this.wallLock === 0) {
        const fr = this.onGround ? 0.4 : 0.1;
        this.vx = Math.abs(this.vx) <= fr ? 0 : this.vx - sign(this.vx) * fr;
      }
      const grav = this.vy < 0 && !Input.down('jump') && !this.noCut ? 1.0 : 0.45;
      this.vy += grav;
      if (this.vy >= 0) this.noCut = false;
      this.wallDir = 0;
      if (G.has('wall') && !this.onGround && this.vy > 0) {
        if (dir > 0 && L.solidRect(this.x + this.w, this.y + 3, 2, this.h - 8)) this.wallDir = 1;
        else if (dir < 0 && L.solidRect(this.x - 2, this.y + 3, 2, this.h - 8)) this.wallDir = -1;
      }
      const maxFall = this.wallDir ? 1.6 : 9;
      if (this.vy > maxFall) this.vy = maxFall;
      if (this.wallDir && this.anim % 6 === 0) G.dust(this.wallDir > 0 ? this.x + this.w : this.x, this.y + 6);
    }

    if (this.onGround) { this.coyote = 7; this.airJumps = G.has('double') ? 1 : 0; this.canDash = true; }
    else if (this.coyote > 0) this.coyote--;

    if (this.jumpBuf > 0 && this.dashT === 0 && !this.pounding) {
      let wallSide = 0;
      if (G.has('wall') && !this.onGround && this.coyote === 0) {
        if (L.solidRect(this.x + this.w, this.y + 3, 3, this.h - 8)) wallSide = 1;
        else if (L.solidRect(this.x - 3, this.y + 3, 3, this.h - 8)) wallSide = -1;
      }
      if (this.coyote > 0) {
        this.vy = turbo ? -8.2 : -7.6; this.coyote = 0; this.jumpBuf = 0; this.onGround = false;
        Sound.play('jump'); Save.data.stats.jumps++;
        G.dust(this.cx, this.y + this.h);
      } else if (wallSide) {
        this.vx = -wallSide * 3.0; this.vy = -7.4; this.facing = -wallSide; this.wallLock = 9; this.jumpBuf = 0;
        this.airJumps = G.has('double') ? 1 : 0; this.canDash = true;
        Sound.play('walljump');
        G.burst(wallSide > 0 ? this.x + this.w : this.x, this.cy, 5, '#dddddd', 1.2);
      } else if (this.airJumps > 0) {
        this.airJumps--; this.vy = -6.6; this.jumpBuf = 0;
        Sound.play('djump');
        G.ring(this.cx, this.y + this.h, '#9ae8ff');
      }
    }

    if (this.power && this.power.type === 'laser' && Input.down('fire') && this.fireCD <= 0) {
      this.fireCD = 14;
      G.projs.push(new Proj('laser', this.facing > 0 ? this.x + this.w - 2 : this.x - 8, this.y + 3, this.facing * 6.5, 0, 'player'));
      Sound.play('laser');
    }

    const fallSpeed = this.vy;
    const wasPound = this.pounding;
    moveBody(this, L, G.plats);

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
          this.pounding = false;
          G.shake(5); Sound.play('pound'); vibrate(40);
          G.shockwave(this.cx, this.y + this.h);
        }
      } else if (fallSpeed > 4.5) {
        G.dust(this.cx - 4, this.y + this.h); G.dust(this.cx + 4, this.y + this.h);
        Sound.play('land');
      }
      if (this.onGround && this.groundTile === T.SLIME) {
        this.vy = wasPound ? -13 : Input.down('jump') ? -12 : -10.5;
        this.noCut = true; this.onGround = false; this.pounding = false;
        this.airJumps = G.has('double') ? 1 : 0; this.canDash = true;
        Sound.play('bounce'); G.burst(this.cx, this.y + this.h, 8, '#6fd877', 2);
      }
      if (this.onGround) this.combo = 0;
    }

    const hz = G.hazardAt(this);
    if (hz === 'lava') { G.burst(this.cx, this.y + this.h, 16, '#ff8a1a', 2.5); this.die(); return; }
    if (hz === 'spike') {
      if (this.hurt(this.cx - this.facing * 4) || this.invuln > 0) { this.vy = -6.5; this.noCut = true; }
    }
    if (this.y > L.h * TILE + 40) this.die(true);
  }

  hurt(srcX) {
    if (this.dead || this.invuln > 0 || this.dashT > 0 || this.exiting) return false;
    const G = Game;
    if (this.shield) {
      this.shield = false; this.invuln = 70;
      Sound.play('break'); G.burst(this.cx, this.cy, 16, '#7fb8ff', 2.5);
      return false;
    }
    this.hp--; G.run.damage++;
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
    if (skin === 'fantasma') ctx.globalAlpha = 0.7;
    if (skin === 'arcoiris') ctx.filter = 'hue-rotate(' + ((this.anim * 6) % 360) + 'deg)';
    if (this.exiting) {
      const k = Math.max(0, 1 - this.exiting / 50);
      ctx.translate(sx + 8, sy + 12); ctx.rotate(this.exiting * 0.25); ctx.scale(k, k); ctx.translate(-8, -12);
      ctx.drawImage(img, 0, 0);
    } else if (this.facing < 0) {
      ctx.translate(sx + 16, sy); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0);
    } else {
      ctx.drawImage(img, sx, sy);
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
    Object.assign(this, { x: x - w / 2, y: y - h, w, h, vx: 0, vy: 0, alive: true, dying: 0, gone: false, facing: -1, stompable: true, onGround: false, color: '#ffffff' });
    this.t = Math.floor(Math.random() * 100);
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  kill(how) {
    if (!this.alive) return;
    this.alive = false; this.dying = 24;
    Game.burst(this.cx, this.cy, 10, this.color, 2);
    Sound.play(how === 'stomp' ? 'stomp' : 'kill');
    const st = Save.data.stats;
    st.kills++; Game.run.kills++;
    if (how === 'stomp') st.stomps++;
    if (how === 'laser') st.laserKills++;
    if (Math.random() < 0.5) Game.dropCoin(this.cx, this.y);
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
}

class Zombie extends Enemy {
  constructor(x, y) { super(x, y, 10, 22); this.color = '#5f9e48'; }
  update() {
    this.t++;
    const { dx, dy, p } = this.playerDelta();
    const chase = Math.abs(dx) < 120 && Math.abs(dy) < 40 && !p.dead;
    if (chase) this.facing = sign(dx) || this.facing;
    this.vx = this.facing * (chase ? 0.85 : 0.45);
    if (this.onGround && this.edgeAhead()) { if (chase) this.vx = 0; else this.facing *= -1; }
    this.physics();
    if (this.hitL || this.hitR) this.facing *= -1;
  }
  draw(ctx, cam) { drawSpr(ctx, zombieFrame(Math.floor(this.t / 12) % 2), this.x - 3 - cam.x, this.y - 2 - cam.y, this.facing < 0); }
}

class Exploton extends Enemy {
  constructor(x, y) { super(x, y, 12, 14); this.color = '#4cb544'; this.fuse = 0; }
  update() {
    this.t++;
    const { dx, dy, p } = this.playerDelta();
    if (this.fuse > 0) {
      this.vx = 0;
      if (this.fuse % 8 === 0) Sound.play('fuse');
      if (--this.fuse === 0) { this.alive = false; this.gone = true; Game.explosion(this.cx, this.cy, 42); return; }
    } else {
      const near = Math.abs(dx) < 150 && Math.abs(dy) < 60 && !p.dead;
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
    if (sc !== 1) {
      ctx.save(); ctx.translate(Math.round(sx + 7), Math.round(sy + 16)); ctx.scale(sc, sc);
      drawSpr(ctx, explotonFrame(Math.floor(this.t / 8) % 2), -7, -16, this.facing < 0);
      ctx.restore();
    } else drawSpr(ctx, explotonFrame(Math.floor(this.t / 8) % 2), sx, sy, this.facing < 0);
    if (this.fuse > 0 && Math.floor(this.fuse / 4) % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(Math.round(sx + 1), Math.round(sy + 3), 12, 12);
    }
  }
}

class Bat extends Enemy {
  constructor(x, y) { super(x, y - 4, 12, 8); this.hx = this.x; this.hy = this.y; this.color = '#5a4270'; this.chase = false; }
  update() {
    this.t++;
    const { dx, dy, p } = this.playerDelta();
    const d = Math.max(1, Math.hypot(dx, dy));
    if (!p.dead && d < 115) this.chase = true;
    if (this.chase && (d > 230 || p.dead)) this.chase = false;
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
  draw(ctx, cam) { drawSpr(ctx, batFrame(Math.floor(this.t / 6) % 2), this.x - 2 - cam.x, this.y - 1 - cam.y, this.facing < 0); }
}

class Spider extends Enemy {
  constructor(x, y) {
    super(x, y, 12, 8);
    this.anchorY = y - TILE; this.hangY = this.anchorY + 6; this.y = this.hangY;
    this.state = 'hang'; this.color = '#5a4a60';
  }
  update() {
    this.t++;
    const { dx, p } = this.playerDelta();
    if (this.state === 'hang') {
      this.y = this.hangY + Math.sin(this.t * 0.05) * 3;
      if (!p.dead && Math.abs(dx) < 28 && p.y > this.y) { this.state = 'drop'; this.vy = 1; }
      return;
    }
    if (this.onGround) {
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
    if (this.onGround) this.state = 'walk';
    drawSpr(ctx, spiderFrame(this.onGround ? Math.floor(this.t / 6) % 2 : 0), this.x - 2 - cam.x, this.y - 1 - cam.y, this.facing < 0);
  }
}

class Skeleton extends Enemy {
  constructor(x, y) { super(x, y, 10, 22); this.hx = this.x; this.cd = 80 + Math.random() * 60; this.color = '#e8e8de'; }
  update() {
    this.t++;
    const { dx, dy, p } = this.playerDelta();
    this.facing = sign(dx) || this.facing;
    const tx = this.hx + Math.sin(this.t * 0.02) * 14;
    this.vx = clamp((tx - this.x) * 0.1, -0.5, 0.5);
    if (this.onGround && this.edgeAhead()) this.vx = 0;
    if (--this.cd <= 0 && Math.abs(dx) < 230 && Math.abs(dy) < 50 && !p.dead) {
      this.cd = 120 + Math.random() * 40;
      Game.projs.push(new Proj('arrow', this.cx + this.facing * 8 - 5, this.y + 9, this.facing * 2.8, 0, 'enemy'));
      Sound.play('shoot');
    }
    this.physics();
  }
  draw(ctx, cam) { drawSpr(ctx, skeletonFrame(Math.abs(this.vx) > 0.1 ? Math.floor(this.t / 10) % 2 : 0), this.x - 3 - cam.x, this.y - 2 - cam.y, this.facing < 0); }
}

class Gelatina extends Enemy {
  constructor(x, y) { super(x, y, 12, 10); this.cd = 40 + Math.random() * 40; this.color = '#50c85a'; }
  update() {
    this.t++;
    const { dx, p } = this.playerDelta();
    if (this.onGround) {
      this.vx *= 0.8;
      if (--this.cd <= 0) {
        const near = Math.abs(dx) < 170 && !p.dead;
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

class Verity extends Enemy {
  constructor(x, y) {
    super(x, y, 12, 24);
    this.sx = this.x; this.sy = this.y;
    this.state = 'hidden'; this.stompable = false; this.isVerity = true;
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
    this.stun = how === 'laser' ? 130 : 100;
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
class Proj {
  constructor(kind, x, y, vx, vy, owner) {
    Object.assign(this, { kind, x, y, vx, vy, owner, dead: false, t: 0 });
    this.w = kind === 'smile' ? 8 : 10; this.h = kind === 'smile' ? 8 : 3;
    this.life = kind === 'laser' ? 50 : 320;
  }
  update() {
    const G = Game, L = G.level;
    this.t++;
    if (this.kind === 'smile') this.vy += 0.15;
    this.x += this.vx; this.y += this.vy;
    if (--this.life <= 0) { this.dead = true; return; }
    const tx = Math.floor((this.x + this.w / 2) / TILE), ty = Math.floor((this.y + this.h / 2) / TILE);
    const t = L.get(tx, ty);
    if (SOLID[t]) {
      if (this.kind === 'laser' && t === T.BREAK) G.breakTile(tx, ty);
      this.dead = true;
      G.burst(this.x + this.w / 2, this.y + this.h / 2, 4, this.kind === 'laser' ? '#ff5050' : '#cccccc', 1.2);
      return;
    }
    if (this.owner === 'player') {
      for (const e of G.enemies) {
        if (!e.alive || !overlap(this, e)) continue;
        if (e.isVerity) { if (e.state === 'chase') { e.hitBy('laser'); this.dead = true; } }
        else { e.kill('laser'); this.dead = true; }
        if (this.dead) return;
      }
      if (G.boss && G.boss.hitTest(this)) { G.boss.laserHit(); this.dead = true; }
    } else {
      const p = G.player;
      if (!p.dead && overlap(this, p) && p.dashT === 0) {
        if (p.hurt(this.x)) this.dead = true; else if (p.invuln === 0) this.dead = true;
      }
    }
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
    if (this.kind === 'laser') {
      ctx.fillStyle = '#ff2020'; ctx.fillRect(x, y, this.w, this.h);
      ctx.fillStyle = '#ffd0d0'; ctx.fillRect(x + 1, y + 1, this.w - 2, 1);
    } else if (this.kind === 'arrow') {
      ctx.fillStyle = '#8a5a2a'; ctx.fillRect(x, y + 1, this.w, 1);
      ctx.fillStyle = '#cccccc'; ctx.fillRect(this.vx > 0 ? x + this.w - 2 : x, y, 2, 3);
      ctx.fillStyle = '#eeeeee'; ctx.fillRect(this.vx > 0 ? x : x + this.w - 2, y, 2, 1);
    } else {
      ctx.fillStyle = '#d8c860'; ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = '#0b0b0b'; ctx.fillRect(x + 1, y + 2, 2, 2); ctx.fillRect(x + 5, y + 2, 2, 2);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y + 5, 6, 2);
    }
  }
}

// ---------- Objetos ----------
const ITEM_SIZE = { sub: [12, 10], bigsub: [14, 11], diamond: [11, 10], heart: [10, 9], power: [12, 12], key: [11, 6], orb: [16, 16], pop: [12, 10] };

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
      if (this.t > 600) this.taken = true;
    }
    if ((this.kind === 'sub' || this.kind === 'bigsub') && p.power && p.power.type === 'magnet' && !p.dead) {
      const dx = p.cx - (this.x + this.w / 2), dy = p.cy - (this.y + this.h / 2);
      const d = Math.hypot(dx, dy);
      if (d < 100) { this.x += (dx / d) * 4; this.y += (dy / d) * 4; this.phys = false; this.by = this.y; }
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
        if (this.t % 40 < 6) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 2 + (this.t % 7), y + 2, 1, 1); }
        break;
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
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 3, y + 7, 4, 1); ctx.fillRect(x + 9, y + 4, 1, 5);
    } else {
      for (let i = 0; i < 3; i++) ctx.drawImage(A.plat, 0, 0, 16, 8, x + i * 16, y, 16, 8);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 22, y + 2, 4, 2);
    }
  }
}

// ---------- Jefe final: Verity Gigante ----------
class Boss {
  constructor(arena) {
    this.x0 = arena.x0 * TILE; this.x1 = arena.x1 * TILE; this.floor = arena.floorY;
    this.w = 52; this.h = 40; this.hp = 6; this.maxHp = 6;
    this.x = (this.x0 + this.x1) / 2 - this.w / 2; this.y = this.floor;
    this.state = 'intro'; this.t = 0; this.side = 1; this.dir = -1; this.flash = 0; this.anim = 0;
    this.lx = 0; this.tx = 0;
  }
  get phase() { return this.hp > 4 ? 1 : this.hp > 2 ? 2 : 3; }
  set(s) { this.state = s; this.t = 0; }
  hitbox() { return { x: this.x + 4, y: this.y + 6, w: this.w - 8, h: this.h - 6 }; }
  harmful() { return this.state === 'charge' || this.state === 'peek' || this.state === 'leap'; }
  vulnerable() { return this.state === 'stun'; }
  hitTest(r) { return this.state !== 'hide' && this.state !== 'dead' && overlap(r, this.hitbox()); }
  damage() {
    const G = Game;
    this.hp--; this.flash = 40; this.set('hurt');
    Sound.play('bosshit'); G.shake(10); vibrate(120);
    G.burst(this.x + this.w / 2, this.y + 10, 20, '#ffe14a', 3);
    if (this.hp <= 0) Sound.play('roar');
  }
  laserHit() {
    if (this.vulnerable()) this.damage();
    else Game.burst(this.x + this.w / 2, this.y + this.h / 2, 4, '#ff5050', 1.5);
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
          this.dir = -this.side;
          this.y = this.floor - this.h;
          this.set('peek');
          Sound.play('laugh');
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
        const spd = 2.6 + this.phase * 0.6;
        this.x += this.dir * spd;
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
        if (this.t > (this.phase === 3 ? 120 : 165)) this.set(this.phase >= 2 ? 'leap' : 'hide');
        break;
      case 'hurt':
        if (this.t > 50) this.set(this.hp <= 0 ? 'dead' : this.phase >= 2 ? 'leap' : 'hide');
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
            G.projs.push(new Proj('smile', this.x + this.w / 2 - 4, this.y + 4, Math.cos(a) * 3.4, Math.sin(a) * 4.4, 'enemy'));
          }
        }
        if (this.t > 85) this.set('hide');
        break;
      }
      case 'dead':
        if (this.t % 6 === 0) {
          G.burst(this.x + rand(0, this.w), this.y + rand(0, this.h), 10, choice(['#ffe14a', '#ffffff', '#ff8a1a']), 3);
          Sound.play('explode'); G.shake(6);
        }
        this.y += 0.3;
        if (this.t === 130) G.bossDefeated();
        break;
    }
  }
  draw(ctx, cam) {
    if (this.state === 'dead' && this.t > 130) return;
    const img = verityCrawlFrame(Math.floor(this.anim / (this.state === 'charge' ? 5 : 14)) % 2);
    const x = Math.round(this.x - 8 - cam.x), y = Math.round(this.y - 8 - cam.y);
    ctx.save();
    ctx.beginPath();
    const clipX0 = this.x0 - cam.x, clipW = this.x1 - this.x0;
    ctx.rect(clipX0, -100, clipW, this.floor - cam.y + 100);
    ctx.clip();
    if ((this.flash > 0 && Math.floor(this.flash / 3) % 2) || (this.state === 'dead' && this.t % 8 < 4)) ctx.globalAlpha = 0.45;
    const flip = this.dir < 0;
    if (flip) { ctx.translate(x + 68, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, 68, 48); }
    else ctx.drawImage(img, x, y, 68, 48);
    ctx.restore();
    if (this.state === 'stun') Game.drawStars(ctx, this.x + this.w / 2 - cam.x + (flip ? -10 : 10), this.y - 2 - cam.y, this.t);
  }
}
