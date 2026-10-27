// Dibujo: vista clásica 2D (para móviles lentos) y la interfaz (HUD), que se usa en las dos vistas.

Object.assign(Game, {
  weather: [],

  drawStars(ctx, x, y, t) {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.12 + i * 2.09;
      ctx.fillStyle = i === 1 ? '#ffffff' : '#ffe14a';
      ctx.fillRect(Math.round(x + Math.cos(a) * 8) - 1, Math.round(y + Math.sin(a) * 3) - 1, 2, 2);
    }
  },

  drawBg(ctx, world, camX, camY, L) {
    const B = bgLayers(world);
    const maxY = Math.max(0, L.h * TILE - VH);
    const vy = Math.round((maxY - camY) * 0.25);
    const rep = (img, f, y) => {
      const w = img.width;
      const off = -(((camX * f) % w) + w) % w;
      for (let x = Math.round(off); x < VW; x += w) ctx.drawImage(img, x, y);
    };
    const night = this.mods.has('noche');
    const sky = night ? ['#060a1e', '#1a2a4a'] : SKY[world] || SKY[1];
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    if (world === 1) {
      ctx.fillStyle = '#fff6a0'; ctx.fillRect(Math.round(VW * 0.78 - camX * 0.02), 22 + vy * 0.3, 22, 22);
      const cw = B.clouds.width;
      const off = -(((camX * 0.12 + this.frame * 0.08) % cw) + cw) % cw;
      for (let x = Math.round(off); x < VW; x += cw) ctx.drawImage(B.clouds, x, Math.round(vy * 0.4));
      rep(B.far, 0.25, Math.round(vy * 0.6));
      rep(B.near, 0.5, Math.round(vy));
    } else if (world === 3) {
      ctx.fillStyle = '#1c1222'; ctx.fillRect(0, 0, VW, VH);
      rep(B.near, 0.5, Math.round(vy) - 20);
    } else {
      if (night) for (let i = 0; i < 30; i++) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.floor(hash2(i, 1) * VW), Math.floor(hash2(i, 2) * 100), 1, 1); }
      if (world === 4) { ctx.fillStyle = '#fff2b0'; ctx.fillRect(Math.round(VW * 0.7 - camX * 0.02), 30, 26, 26); }
      rep(B.far, 0.2, Math.round(vy * 0.5) - 10);
      rep(B.near, 0.45, Math.round(vy) - 10);
    }
  },

  drawTiles(ctx, L, camX, camY, collectLava, onlyBush) {
    const x0 = Math.floor(camX / TILE), x1 = Math.floor((camX + VW) / TILE);
    const y0 = Math.max(0, Math.floor(camY / TILE)), y1 = Math.min(L.h - 1, Math.floor((camY + VH) / TILE));
    const lf = Math.floor(this.frame / 8) % 4, bf = Math.floor(this.frame / 16) % 2;
    if (collectLava) this.lavaLights.length = 0;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const t = L.get(tx, ty);
        if (!t || (onlyBush ? t !== T.BUSH : t === T.BUSH)) continue;
        const theme = tx >= 0 && tx < L.w ? L.theme[tx] || L.world : L.world;
        const A = tileAtlas(theme);
        const h = hash2(tx, ty);
        let img;
        switch (t) {
          case T.GROUND: img = SOLID[L.get(tx, ty - 1)] ? A['g' + Math.floor(h * 3)] : A['gt' + Math.floor(h * 3)]; break;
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
          case T.ICE: img = A.ice; break;
          case T.QSAND: img = A.qsand; break;
          case T.CACTUS: img = A.cactus; break;
          case T.BUSH: img = A.bush; break;
          case T.PAD: img = A.pad; break;
          case T.TNT: img = A.tnt; break;
          default: continue;
        }
        const bump = this.bumps[tx + ',' + ty];
        const oy = bump ? -Math.round(Math.sin((bump / 8) * Math.PI) * 4) : 0;
        const sx = tx * TILE - camX, sy = ty * TILE - camY + oy;
        if (t === T.BUSH && this.player && this.player.hidden) ctx.globalAlpha = 0.75;
        ctx.drawImage(img, sx, sy);
        ctx.globalAlpha = 1;
        if (t === T.GROUND && theme === 1 && L.get(tx, ty - 1) === T.AIR) {
          if (h < 0.1) { ctx.fillStyle = h < 0.05 ? '#ff5a7a' : '#ffe14a'; ctx.fillRect(sx + 6, sy - 4, 3, 3); }
          else if (h < 0.28) { ctx.fillStyle = '#4fa82e'; ctx.fillRect(sx + 3, sy - 2, 1, 2); ctx.fillRect(sx + 5, sy - 3, 1, 3); ctx.fillRect(sx + 11, sy - 2, 1, 2); }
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
      if (!pk.side) {
        // Asoma por detrás del suelo: solo se ve la parte que queda por encima del bloque.
        const top = Math.round(pk.ty * TILE - camY), rise = Math.min(1, e * 1.6) * 12;
        ctx.save(); ctx.beginPath(); ctx.rect(Math.round(pk.tx * TILE - camX) - 2, top - 16, 20, 16); ctx.clip();
        ctx.drawImage(head, Math.round(pk.tx * TILE + 1 - camX), Math.round(top + 3 - rise));
        ctx.restore();
        continue;
      }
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
    ctx.drawImage(head, x - 44, Math.round(py + Math.sin(this.frame * 0.08) * 4), 56, 52);
  },

  drawGas2D(ctx, camX) {
    const G = this.gas;
    if (!G) return;
    const x = Math.round(G.x - camX);
    if (x < -40) return;
    const col = this.def.world === 4 ? '200,150,70' : '70,220,90';
    ctx.fillStyle = 'rgba(' + col + ',0.42)';
    ctx.fillRect(0, 0, Math.max(0, x), VH);
    for (let y = 0; y < VH; y += 8) {
      const w = 10 + Math.sin(y * 0.1 + this.frame * 0.05) * 8;
      ctx.fillRect(x, y, w, 8);
    }
  },

  drawWeather2D(ctx) {
    const kind = this.mods.has('nieve') ? 'snow' : this.mods.has('lluvia') ? 'rain' : this.mods.has('tormenta') ? 'sand' : null;
    if (!kind) return;
    if (this.weather.length < 90) for (let i = 0; i < 90; i++) this.weather.push({ x: rand(0, VW), y: rand(0, VH), s: rand(0.6, 1.4) });
    ctx.fillStyle = kind === 'snow' ? 'rgba(255,255,255,0.85)' : kind === 'rain' ? 'rgba(170,200,255,0.6)' : 'rgba(240,200,130,0.5)';
    for (const w of this.weather) {
      const vx = kind === 'snow' ? Math.sin(this.frame * 0.02 + w.s * 5) * 0.4 : kind === 'rain' ? -0.8 : this.wind * 4 - 2.5;
      const vy = kind === 'snow' ? 0.6 * w.s : kind === 'rain' ? 5 * w.s : 0.5;
      w.x = (w.x + vx + VW) % VW; w.y = (w.y + vy + VH) % VH;
      if (kind === 'rain') ctx.fillRect(w.x, w.y, 1, 4); else ctx.fillRect(w.x, w.y, kind === 'snow' ? 2 : 1, kind === 'snow' ? 2 : 1);
    }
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
      ctx.globalAlpha = this.portalOpen ? 0.4 : 0.15; ctx.drawImage(glowSprite('#b060ff'), Math.round(ex.x - 20 - camX), Math.round(ex.y - 12 - camY), 66, 64); ctx.globalAlpha = this.portalOpen ? 1 : 0.4;
      ctx.drawImage(portalFrame(Math.floor(ex.t / 5) % 8), Math.round(ex.x - camX), Math.round(ex.y - camY));
      ctx.globalAlpha = 1;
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
    this.drawTiles(ctx, L, camX, camY, false, true);
    for (const pr of this.projs) pr.draw(ctx, cam);
    for (const q of this.parts) {
      ctx.globalAlpha = Math.min(1, (q.life / q.max) * 1.5);
      ctx.fillStyle = q.c;
      if (q.streak) ctx.fillRect(Math.round(q.x - camX), Math.round(q.y - camY), 10, 1);
      else ctx.fillRect(Math.round(q.x - camX), Math.round(q.y - camY), q.s, q.s);
    }
    ctx.globalAlpha = 1;
    for (const r of this.rings) {
      ctx.strokeStyle = r.c; ctx.globalAlpha = 1 - r.t / 18; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r.x - camX, r.y - camY, r.r, r.r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    this.drawGas2D(ctx, camX);
    if (this.mode === 'endless') this.drawEndlessChaser(ctx, camX, camY);
    this.drawDark(ctx, world, camX, camY);
    this.drawWeather2D(ctx);
    if (this.flashT > 0) { ctx.fillStyle = 'rgba(220,220,255,' + (this.flashT / 14) * 0.4 + ')'; ctx.fillRect(0, 0, VW, VH); }
    if (this.superFlash > 0) { ctx.fillStyle = 'rgba(255,240,180,' + (this.superFlash / 18) * 0.35 + ')'; ctx.fillRect(0, 0, VW, VH); }
  },

  drawDark(ctx, world, camX, camY) {
    let dark = WORLD_INFO[world].dark;
    if (this.mods.has('noche')) dark = Math.max(dark, 0.7);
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
    for (const it of this.items) if (it.kind === 'diamond' || it.kind === 'power' || it.kind === 'orb' || it.kind === 'gem') light(it.x + it.w / 2, it.y + it.h / 2, 26);
    for (const pr of this.projs) if (pr.owner === 'player') light(pr.x + 5, pr.y + 1, 30);
    if (this.boss) light(this.boss.x + this.boss.w / 2, this.boss.y + 10, 50);
    lg.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.light, 0, 0);
  },

  renderMenu(ctx) {
    const D = this.demo;
    const L = D.L, maxX = L.w * TILE - VW;
    if (D.x > maxX) D.x = 0;
    const camX = Math.round(D.x), camY = L.h * TILE - VH;
    const prevMods = this.mods; this.mods = new Set();
    this.drawBg(ctx, 1, camX, camY, L);
    this.drawTiles(ctx, L, camX, camY, false);
    this.mods = prevMods;
    const t = this.frame % 600;
    if (t < 160) {
      const k = Math.sin((t / 160) * Math.PI);
      ctx.drawImage(sprite('vhead', 14, 13, (g) => drawVerityHead(g, 0, 0)), Math.round(VW - k * 30), Math.round(VH * 0.55), 28, 26);
    }
  },

  render(main, W, H) {
    const inGame = this.state !== 'menu' && this.state !== 'boot' && this.player;
    if (R3D.active) {
      R3D.render(this);
      main.clearRect(0, 0, W, H);
      if (inGame) this.drawHUD(main, W, H);
      return;
    }
    const ctx = this.bctx;
    ctx.imageSmoothingEnabled = false;
    if (inGame) this.renderGame(ctx); else this.renderMenu(ctx);
    main.imageSmoothingEnabled = false;
    main.drawImage(this.buf, 0, 0, VW, VH, 0, 0, Math.ceil(VW * (H / VH)), H);
    if (inGame) this.drawHUD(main, W, H);
  },

  drawHUD(g, W, H) {
    const u = H / 300;
    const p = this.player;
    const font = (s) => 'bold ' + Math.round(s) + 'px "Trebuchet MS", Verdana, sans-serif';
    const text = (s, x, y, size, color, align) => {
      g.font = font(size); g.textAlign = align || 'left'; g.textBaseline = 'middle';
      g.lineWidth = Math.max(2, size * 0.22); g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineJoin = 'round';
      g.strokeText(s, x, y); g.fillStyle = color || '#fff'; g.fillText(s, x, y);
    };
    const bar = (x, y, w, h, k, c, bg) => {
      g.fillStyle = bg || 'rgba(0,0,0,0.65)'; g.fillRect(x - u, y - u, w + 2 * u, h + 2 * u);
      g.fillStyle = c; g.fillRect(x, y, w * clamp(k, 0, 1), h);
    };
    g.imageSmoothingEnabled = false;
    const L = 10 * u;
    // Fondo suave detrás de los marcadores para que se lean sobre cielos claros.
    const panel = (x, y, w, h) => {
      g.fillStyle = 'rgba(0,0,0,0.32)'; g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, 6 * u); else g.rect(x, y, w, h);
      g.fill();
    };
    panel(L - 5 * u, 4 * u, Math.max(98 * u, (p.maxHp * 11 + (p.shield ? 12 : 0) + (p.cubes ? 26 : 0) + 6) * u), (p.power || this.keys > 0 ? 60 : 44) * u);
    for (let i = 0; i < p.maxHp; i++) g.drawImage(i < p.hp ? ICONS.heart : ICONS.heartEmpty, L + i * 11 * u, 8 * u, 9 * u, 9 * u);
    let hx = L + p.maxHp * 11 * u + 2 * u;
    if (p.shield) { g.drawImage(ICONS.shield, hx, 7.5 * u, 9 * u, 10 * u); hx += 12 * u; }
    if (p.cubes) { g.drawImage(ICONS.cube, hx, 8 * u, 9 * u, 9 * u); text('x' + p.cubes, hx + 11 * u, 12.5 * u, 8 * u, '#7dff8a'); }
    g.drawImage(ICONS.sub, L, 21 * u, 12 * u, 10 * u);
    text(String(Save.data.subs), L + 15 * u, 26.5 * u, 10 * u, '#ffffff');
    g.font = font(10 * u);
    const gx = L + 20 * u + g.measureText(String(Save.data.subs)).width;
    g.drawImage(ICONS.gem, gx, 21 * u, 10 * u, 10 * u);
    text(String(Save.data.gems), gx + 13 * u, 26.5 * u, 10 * u, '#e0b0ff');
    // medidor de SÚPER
    const sy = 37 * u;
    bar(L, sy, 52 * u, 5 * u, p.superCharge, p.superCharge >= 1 ? (this.frame % 20 < 10 ? '#ffe14a' : '#ff9a2e') : '#e0b020');
    text(p.superCharge >= 1 ? '¡SÚPER! (Q)' : 'SÚPER', L + 56 * u, sy + 2.5 * u, 7 * u, p.superCharge >= 1 ? '#ffe14a' : '#cccccc');
    let y = 50 * u;
    if (this.keys > 0) { g.drawImage(ICONS.key, L, y - 3 * u, 11 * u, 6 * u); text('x' + this.keys, L + 14 * u, y, 9 * u, '#ffd23f'); y += 12 * u; }
    if (p.power) {
      const info = POWER_INFO[p.power.type], ic = ICONS[info.icon];
      g.drawImage(ic, L, y - 5 * u, ic.width * u, ic.height * u);
      bar(L + 15 * u, y - 2 * u, 40 * u, 4 * u, p.power.time / p.power.max, info.color);
    }
    const cx = W / 2;
    if (this.mode === 'endless') {
      text(this.endless.dist + ' m', cx, 14 * u, 15 * u, '#ffffff', 'center');
      text('Récord: ' + Math.max(Save.data.endlessBest, this.endless.dist) + ' m', cx, 28 * u, 8 * u, '#ffd23f', 'center');
    } else {
      if (!this.def.boss) {
        for (let i = 0; i < 3; i++) {
          const info = Save.data.levels[this.def.id];
          g.globalAlpha = this.run.diamonds[i] ? 1 : info && info.diamonds[i] ? 0.45 : 0.18;
          g.drawImage(ICONS.diamond, cx - 20 * u + i * 14 * u, 6 * u, 11 * u, 10 * u);
        }
        g.globalAlpha = 1;
      }
      text(this.def.id + ' · ' + fmtTime(this.run.frames), cx, this.def.boss ? 12 * u : 24 * u, 9 * u, '#ffffff', 'center');
      if (this.gemGoal) {
        g.drawImage(ICONS.gem, cx - 22 * u, 31 * u, 12 * u, 12 * u);
        text(this.run.gems + ' / ' + this.gemGoal, cx - 6 * u, 37 * u, 11 * u, this.portalOpen ? '#7dff8a' : '#e0b0ff');
      }
    }
    if (this.gas && this.player.cx - this.gas.x < 140) {
      const danger = this.player.cx < this.gas.x;
      text((danger ? '¡ESTÁS EN EL ' : '¡CUIDADO! ') + this.gas.name + (danger ? '!' : ' →'), cx, 46 * u, 9 * u, danger ? '#ff5a5a' : '#b8ff9a', 'center');
    }
    const B = this.boss;
    if (B && B.state !== 'dead') {
      const bw = Math.min(W * 0.5, 200 * u), bx = cx - bw / 2, by = 22 * u;
      text(B.name, cx, by, 8 * u, '#ffe14a', 'center');
      bar(bx, by + 6 * u, bw, 4 * u, B.hp / B.maxHp, '#e63a3a');
    }
    // vida de los enemigos y munición del jugador (como en Brawl)
    for (const e of this.enemies) {
      if (!e.alive || e.hpShow <= 0 || e.maxHp <= 1) continue;
      const s = this.toScreen(e.cx, e.y - 5, W, H);
      bar(s.x - 10 * u, s.y - 2 * u, 20 * u, 2.5 * u, e.hp / e.maxHp, e.harmless ? '#ffd23f' : '#ff4a4a');
    }
    if (!p.dead && !p.exiting) {
      const s = this.toScreen(p.cx, p.y - 6, W, H);
      const sw = 7 * u, gap = 1.2 * u;
      for (let i = 0; i < 3; i++) {
        const x = s.x - (sw * 3 + gap * 2) / 2 + i * (sw + gap);
        const k = i < p.ammo ? 1 : i === p.ammo ? p.reloadT / 46 : 0;
        bar(x, s.y, sw, 2.2 * u, k, i < p.ammo ? '#ff9a1a' : 'rgba(255,154,26,0.45)');
      }
      if (p.hidden) text('ESCONDIDO', s.x, s.y - 6 * u, 6 * u, '#7dff8a', 'center');
      if (this.pin) {
        const k = Math.min(1, this.pin.t / 6) * (this.pin.t > 95 ? Math.max(0, (110 - this.pin.t) / 15) : 1);
        if (k > 0) drawPin(g, this.pin.id, s.x, s.y - 20 * u, 12 * u * k);
      }
    }
    for (const t of this.texts) {
      g.globalAlpha = Math.min(1, t.life / 20);
      const s = this.toScreen(t.x, t.y, W, H);
      text(t.text, s.x, s.y, 7 * u, t.color, 'center');
    }
    g.globalAlpha = 1;
    if (this.nearSign && !p.dead) this.drawBubble(g, W, u, this.nearSign.text, font);
    const bn = this.bannerObj;
    if (bn) {
      const a = Math.min(1, bn.t / 12, (bn.max - bn.t) / 20);
      g.globalAlpha = Math.max(0, a);
      const sc = 1 + Math.max(0, 1 - bn.t / 10) * 0.3;
      text(bn.title, cx, H * 0.4, 20 * u * sc, bn.color, 'center');
      if (bn.sub) text(bn.sub, cx, H * 0.4 + 18 * u, 9 * u, '#ffffff', 'center');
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
    const bx = W / 2 - bw / 2, by = 54 * u;
    g.fillStyle = 'rgba(12,12,18,0.88)';
    g.strokeStyle = '#3ddc5a'; g.lineWidth = 2 * u;
    g.beginPath();
    if (g.roundRect) g.roundRect(bx, by, bw, bh, 6 * u); else g.rect(bx, by, bw, bh);
    g.fill(); g.stroke();
    if (this._faceSkin !== this.skin) { this._faceIcon = eleFace(this.skin, 36); this._faceSkin = this.skin; }
    g.drawImage(this._faceIcon, bx + pad, by + bh / 2 - av / 2, av, av);
    g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle';
    lines.forEach((ln, i) => g.fillText(ln, bx + pad * 2 + av, by + pad + size * 0.65 + i * size * 1.3 + (bh - pad * 2 - lines.length * size * 1.3) / 2));
  },
});
