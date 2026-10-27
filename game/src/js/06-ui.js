// Menús, tienda, Kikin Drops, Camino de Trofeos, logros, ajustes y controles táctiles.

const ACHIEVEMENTS = [
  { id: 'primer', name: 'Mi Primer Video', desc: 'Completa el nivel 1-1.', reward: 20 },
  { id: 'mundo1', name: 'Pradera conquistada', desc: 'Completa el Mundo 1. ¡Desbloquea a Kikin Hámster!', reward: 50 },
  { id: 'mundo2', name: 'Explorador de cuevas', desc: 'Completa el Mundo 2.', reward: 75 },
  { id: 'verity', name: '¡Sobreviví a Verity!', desc: 'Derrota a Verity Gigante.', reward: 150 },
  { id: 'mundo4', name: 'Rey del desierto', desc: 'Escapa de la tormenta del nivel 4-3.', reward: 75 },
  { id: 'yeti', name: 'Domador de yetis', desc: 'Derrota al Yeti Gigante.', reward: 120 },
  { id: 'campeon', name: '¡Campeón de la Arena!', desc: 'Derrota al Mega Robot. Desbloquea a Kikin Robot.', reward: 250 },
  { id: 'subs100', name: '100 suscriptores', desc: 'Consigue 100 subs en total.', goal: 100, stat: 'totalSubs', reward: 25 },
  { id: 'subs500', name: '500 suscriptores', desc: 'Consigue 500 subs en total.', goal: 500, stat: 'totalSubs', reward: 50 },
  { id: 'subs1000', name: '¡1K!', desc: 'Consigue 1000 subs en total, como las visitas del primer video.', goal: 1000, stat: 'totalSubs', reward: 100 },
  { id: 'stomp25', name: 'Aplastador', desc: 'Aplasta 25 enemigos saltando encima.', goal: 25, stat: 'stomps', reward: 30 },
  { id: 'kills100', name: 'Exterminador', desc: 'Derrota 100 enemigos.', goal: 100, stat: 'kills', reward: 60 },
  { id: 'disparos100', name: 'Gatillo fácil', desc: 'Derrota 100 enemigos a disparos.', goal: 100, stat: 'shotKills', reward: 50 },
  { id: 'laser10', name: 'Ojos de hámster', desc: 'Elimina 10 enemigos con rayos.', goal: 10, stat: 'laserKills', reward: 40 },
  { id: 'super10', name: '¡Súper!', desc: 'Usa el SÚPER 10 veces.', goal: 10, stat: 'supers', reward: 40 },
  { id: 'diam10', name: 'Minero', desc: 'Encuentra 10 diamantes.', goal: 10, stat: 'diamonds', reward: 40 },
  { id: 'diamAll', name: 'Coleccionista', desc: 'Encuentra todos los diamantes.', goal: TOTAL_DIAMONDS, stat: 'diamonds', reward: 200 },
  { id: 'gemas50', name: 'Atrapagemas', desc: 'Consigue 50 gemas en total.', goal: 50, stat: 'gemsTotal', reward: 40 },
  { id: 'cubos3', name: 'Cubo a cubo', desc: 'Consigue 3 cubos de poder en un mismo nivel.', reward: 40 },
  { id: 'arbusto', name: 'Emboscada', desc: 'Derrota a un enemigo mientras estás escondido en un arbusto.', reward: 30 },
  { id: 'drop10', name: 'Abrecajas', desc: 'Abre 10 Kikin Drops.', goal: 10, stat: 'dropsOpened', reward: 40 },
  { id: 'legendaria', name: '¡LEGENDARIA!', desc: 'Consigue un Kikin Drop legendario.', goal: 1, stat: 'legendaries', reward: 100 },
  { id: 'trofeos100', name: '100 trofeos', desc: 'Llega a 100 trofeos.', goal: 100, stat: 'trophies', reward: 50 },
  { id: 'trofeos300', name: '300 trofeos', desc: 'Llega a 300 trofeos.', goal: 300, stat: 'trophies', reward: 120 },
  { id: 'nodmg', name: 'Intocable', desc: 'Completa un nivel sin recibir daño.', reward: 40 },
  { id: 'speed', name: 'Speedrunner', desc: 'Completa el 1-1 en menos de 50 segundos.', reward: 40 },
  { id: 'inf500', name: 'Corredor', desc: 'Recorre 500 m en el Modo Infinito.', reward: 40 },
  { id: 'inf2000', name: 'Imparable', desc: 'Recorre 2000 m en el Modo Infinito.', reward: 120 },
  { id: 'skin', name: 'Con estilo', desc: 'Compra una skin en la tienda.', reward: 20 },
  { id: 'allskins', name: 'Fashion Kikin', desc: 'Consigue todas las skins.', reward: 200 },
  { id: 'dash100', name: 'Turbo', desc: 'Usa el dash 100 veces.', goal: 100, stat: 'dashes', reward: 30 },
  { id: 'deaths10', name: 'Nunca te rindas', desc: 'Muere 10 veces. ¡Sigue intentándolo!', goal: 10, stat: 'deaths', reward: 15 },
  { id: 'daily3', name: 'Fan fiel', desc: 'Reclama la recompensa diaria 3 días seguidos.', reward: 50 },
  { id: 'tnt5', name: '¡Boom, como en Minecraft!', desc: 'Haz explotar 5 bloques de TNT.', goal: 5, stat: 'tnt', reward: 30 },
  { id: 'cofres10', name: 'Saqueador de cofres', desc: 'Abre 10 cofres.', goal: 10, stat: 'chests', reward: 40 },
  { id: 'notas', name: 'Investigador de Verity', desc: 'Encuentra las 9 notas del diario de Verity.', reward: 150 },
  { id: 'pin', name: '¡GG!', desc: 'Usa un pin, como en Brawl Stars.', reward: 10 },
  { id: 'trompeta', name: '¡Trompetazo!', desc: 'Toca a Kikin el elefante en el menú 10 veces.', goal: 10, stat: 'trumpets', reward: 15 },
  { id: 'estelar5', name: 'Jugador Estelar', desc: 'Consigue 5 veces el título de Jugador Estelar.', goal: 5, stat: 'starPlayer', reward: 60 },
];

// Frases amarillas del título, como en la pantalla de inicio de Minecraft.
const SPLASHES = [
  '¡Ahora en 2.5D!', '¡Sobreviví al mod Verity!', '¡Hecho de bloques!', '¡Abre tus Kikin Drops!', '¡Como Brawl Stars, pero con Kikin!',
  '¡No mires a los lados!', '¡74 suscriptores y subiendo!', '¡Suscríbete!', '¡Atrapagemas!', '¡Sssss... BOOM!', '¡Diamantes!',
  '¡Verity te está mirando!', '¡GG!', '¡También con mando!', '¡1K visitas!', '¡Activa la campanita!', '¡Cuidado con la TNT!', '¡Jugador Estelar!',
];

const TROPHY_ROAD = [
  { t: 10, r: { type: 'drop', rarity: 0 } },
  { t: 25, r: { type: 'subs', n: 100 } },
  { t: 50, r: { type: 'gems', n: 15 } },
  { t: 75, r: { type: 'drop', rarity: 1 } },
  { t: 100, r: { type: 'skin', id: 'vaquero' } },
  { t: 140, r: { type: 'gems', n: 25 } },
  { t: 180, r: { type: 'drop', rarity: 2 } },
  { t: 220, r: { type: 'subs', n: 400 } },
  { t: 260, r: { type: 'skin', id: 'cuervo' } },
  { t: 300, r: { type: 'drop', rarity: 3 } },
  { t: 360, r: { type: 'gems', n: 50 } },
  { t: 420, r: { type: 'drop', rarity: 4 } },
];

const Ach = {
  progress(a) {
    if (a.stat === 'totalSubs') return Save.data.totalSubs;
    if (a.stat === 'trophies') return Save.data.trophies;
    if (a.stat === 'diamonds') return Save.diamondCount();
    if (a.stat) return Save.data.stats[a.stat] || 0;
    return null;
  },
  unlock(id) {
    if (Save.data.ach[id]) return;
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) return;
    Save.data.ach[id] = Date.now();
    Save.addSubs(a.reward);
    Sound.play('ach');
    UI.toast('LOGRO: ' + a.name, '+' + a.reward + ' subs');
    for (const s of SKINS) {
      if (s.unlock === id && !Save.data.skins.includes(s.id)) {
        Save.data.skins.push(s.id);
        UI.toast('¡SKIN DESBLOQUEADA!', s.name + ' ya está en la tienda');
      }
    }
    Save.save();
    this.check();
  },
  check() {
    for (const a of ACHIEVEMENTS) if (!Save.data.ach[a.id] && a.goal && this.progress(a) >= a.goal) this.unlock(a.id);
    if (!Save.data.ach.allskins && SKINS.every((s) => Save.data.skins.includes(s.id))) this.unlock('allskins');
  },
};

const UI = {
  cur: null,
  settingsFrom: 'title',
  isTouch: false,
  icons: {},
  touchState: '',
  drop: null,

  $(s) { return document.querySelector(s); },
  el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  },
  img(key) { return '<img class="subicon px" src="' + this.icons[key] + '" alt="">'; },

  init() {
    this.isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    for (const k of ['sub', 'diamond', 'heart', 'key', 'laser', 'gem', 'cube', 'trophy']) this.icons[k] = ICONS[k].toDataURL();
    document.querySelectorAll('img[data-icon]').forEach((img) => { img.src = this.icons[img.dataset.icon]; });
    this.$('#logo-avatar').getContext('2d').drawImage(hamsterCanvas(128, true), 0, 0);
    // Kikin el elefante en el título: tócalo y suelta un trompetazo.
    const mascot = this.$('#mascot');
    mascot.addEventListener('click', () => {
      Sound.resume(); Sound.play('trumpet'); vibrate(30);
      Save.data.stats.trumpets++; Ach.check(); Save.save();
      mascot.classList.remove('hop'); void mascot.offsetWidth; mascot.classList.add('hop');
    });
    mascot.addEventListener('animationend', () => mascot.classList.remove('hop'));

    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ui]');
      if (!b) return;
      Sound.resume();
      Sound.play('click');
      this.action(b.dataset.ui, b);
    });
    this.$('#btn-pause').addEventListener('click', () => { Sound.resume(); this.pause(); });
    drawPin(this.$('#btn-pin canvas').getContext('2d'), 'feliz', 20, 18, 14);
    this.$('#btn-pin').addEventListener('click', () => { Sound.resume(); Game.showPin(); });
    const unlockAudio = () => Sound.resume();
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' && e.code !== 'KeyP') return;
      if (Game.state === 'pause' && this.cur === 'pause') this.resume();
      else if (this.cur && this.cur !== 'title' && Game.state !== 'play') this.back();
    });
    this.$('#drop-stage').addEventListener('click', () => this.tapDrop());
    this.initTouch();
    this.applyControls();
    window.addEventListener('resize', () => this.checkRotate());
  },

  action(name) {
    switch (name) {
      case 'play': {
        const i = LEVELS.findIndex((L, idx) => this.unlocked(idx) && !(Save.data.levels[L.id] && Save.data.levels[L.id].done));
        if (i >= 0) Game.startLevel(i); else this.showLevels();
        break;
      }
      case 'levels': this.showLevels(); break;
      case 'endless': Game.startEndless(); break;
      case 'shop': this.showShop(); break;
      case 'drops': this.showDrops(); break;
      case 'trophy': this.showTrophies(); break;
      case 'diary': this.showDiary(); break;
      case 'ach': this.showAch(); break;
      case 'settings': this.settingsFrom = 'title'; this.showSettings(); break;
      case 'settings-pause': this.settingsFrom = 'pause'; this.showSettings(); break;
      case 'channel': openUrl(CHANNEL_URL); break;
      case 'back': this.back(); break;
      case 'resume': this.resume(); break;
      case 'restart': this.restart(); break;
      case 'quit': this.title(); break;
      case 'fullscreen': this.fullscreen(); break;
      default: break;
    }
  },

  show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === 'scr-' + id));
    this.cur = id;
    // Con un panel abierto, los avisos salen abajo para no tapar el título.
    this.$('#toasts').classList.toggle('low', ['done', 'popup', 'confirm', 'pause'].includes(id));
    this.syncHud();
  },

  hideScreens() {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('on'));
    this.cur = null;
    this.$('#toasts').classList.remove('low');
    this.syncHud();
  },

  back() {
    if (this.cur === 'settings' && this.settingsFrom === 'pause' && Game.state === 'pause') { this.show('pause'); return; }
    this.title();
  },

  refreshWallet() {
    this.$('#title-subs').textContent = Save.data.subs;
    this.$('#title-gems').textContent = Save.data.gems;
    this.$('#title-trophies').textContent = Save.data.trophies;
    const n = Save.data.drops.length;
    const b = this.$('#drops-n');
    b.textContent = n; b.style.display = n ? 'inline-block' : 'none';
  },

  drawMascot() {
    const cv = this.$('#mascot'), g = cv.getContext('2d');
    if (this.mascotSkin === Save.data.skin && this.mascotMode === R3D.ok) return;
    this.mascotSkin = Save.data.skin; this.mascotMode = R3D.ok;
    g.clearRect(0, 0, cv.width, cv.height);
    const snap = R3D.ok ? R3D.snapshot(Save.data.skin, 3) : null;
    cv.classList.toggle('pixel', !snap);
    if (snap) {
      // Recorta los bordes vacíos para que el elefante llene el lienzo.
      const d = snap.getContext('2d').getImageData(0, 0, snap.width, snap.height).data;
      let x0 = snap.width, y0 = snap.height, x1 = 0, y1 = 0;
      for (let y = 0; y < snap.height; y++) for (let x = 0; x < snap.width; x++) {
        if (d[(y * snap.width + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 <= x0) return;
      const sw = x1 - x0 + 1, sh = y1 - y0 + 1, k = Math.min(cv.width / sw, cv.height / sh);
      g.drawImage(snap, x0, y0, sw, sh, (cv.width - sw * k) / 2, cv.height - sh * k, sw * k, sh * k);
      return;
    }
    g.imageSmoothingEnabled = false;
    g.drawImage(skinFrames(Save.data.skin).idle0, 0, 0, 16, 24, 16, 16, 160, 240);
  },

  title() {
    Save.save();
    Game.toMenu();
    this.refreshWallet();
    this.drawMascot();
    this.$('#splash').textContent = choice(SPLASHES);
    this.show('title');
    const r = this.claimDaily();
    if (r) {
      this.popup('¡RECOMPENSA DIARIA!', '<p>Gracias por volver a jugar.</p><p><b style="color:#fff;font-size:20px">+' + r.amount + ' subs</b> y un <b style="color:#5ee06a">KIKIN DROP</b></p><p>Racha: ' + r.streak + (r.streak === 1 ? ' día' : ' días seguidos') + '</p>', 'sub', () => this.title());
    }
  },

  claimDaily() {
    const d = Save.data.daily, today = todayKey();
    if (d.last === today) return null;
    d.streak = d.last === todayKey(-1) ? d.streak + 1 : 1;
    d.last = today;
    const amount = 20 + Math.min(d.streak, 7) * 10;
    Save.addSubs(amount);
    Save.addDrop(d.streak >= 5 ? 1 : 0);
    Save.save();
    if (d.streak >= 3) Ach.unlock('daily3');
    return { amount, streak: d.streak };
  },

  onGameStart() {
    Input.clear();
    this.touchState = '';
    this.hideScreens();
  },

  pause() {
    if (Game.state !== 'play') return;
    Game.state = 'pause';
    Input.clear();
    const info = Game.mode === 'endless'
      ? 'Modo Infinito · ' + Game.endless.dist + ' m'
      : Game.def.id + ' · ' + Game.def.name + ' · Diamantes ' + Game.run.diamonds.filter(Boolean).length + '/3';
    this.$('#pause-info').textContent = info + ' · Ataque: ' + ATTACKS[Game.attack].name;
    this.show('pause');
    Save.save();
  },

  resume() {
    if (Game.state !== 'pause') return;
    Input.clear();
    Game.state = 'play';
    this.hideScreens();
  },

  restart() {
    if (Game.mode === 'endless') Game.startEndless();
    else Game.startLevel(Game.levelIndex);
  },

  unlocked(i) {
    if (i === 0) return true;
    const prev = Save.data.levels[LEVELS[i - 1].id];
    return !!(prev && prev.done);
  },

  diaImgs(states) {
    return states.map((s) => '<img class="px ' + (s === 2 ? 'got' : s ? '' : 'off') + '" src="' + this.icons.diamond + '" alt="">').join('');
  },

  showLevels() {
    const list = this.$('#lv-list');
    list.innerHTML = '';
    for (const w of [1, 2, 3, 4, 5, 6]) {
      const lvs = LEVELS.filter((L) => L.world === w && !L.boss);
      const got = lvs.reduce((n, L) => n + ((Save.data.levels[L.id] || {}).diamonds || []).filter(Boolean).length, 0);
      const sec = this.el('div', 'world', '<h3>Mundo ' + w + ' · ' + WORLD_INFO[w].name + '<span class="wprog">' + this.img('diamond') + got + '/' + lvs.length * 3 + '</span></h3>');
      const cards = this.el('div', 'cards');
      LEVELS.forEach((L, i) => {
        if (L.world !== w) return;
        const info = Save.data.levels[L.id];
        const open = this.unlocked(i);
        const b = this.el('button', 'card w' + Math.min(w, 3) + (open ? '' : ' locked'));
        if (w >= 4) b.style.background = { 4: 'linear-gradient(160deg,#8a5a24,#2a1a0a)', 5: 'linear-gradient(160deg,#3a6a9a,#101e2e)', 6: 'linear-gradient(160deg,#6a2fd0,#1a0a3a)' }[w];
        const mods = (L.mods || []).map((m) => ({ lluvia: 'LLUVIA', tormenta: 'VIENTO', gas: L.gasName || 'GAS', gemas: 'GEMAS', nieve: 'NIEVE', noche: 'NOCHE' }[m])).filter(Boolean);
        const dias = L.boss ? '<span style="font-size:12px;color:#ffe14a;font-weight:800">JEFE FINAL</span>' : this.diaImgs(info ? info.diamonds : [0, 0, 0]);
        b.innerHTML = '<div class="num">' + L.id + '</div><div class="nm">' + L.name + (mods.length ? ' · <span style="color:#ffd23f">' + mods.join(' · ') + '</span>' : '') + '</div><div class="dias">' + dias + '</div>' +
          (info && info.done ? '<div class="best">✓ ' + fmtTime(info.best) + '</div>' : '');
        if (open) b.addEventListener('click', () => { Sound.resume(); Sound.play('click'); Game.startLevel(i); });
        cards.appendChild(b);
      });
      sec.appendChild(cards);
      list.appendChild(sec);
    }
    this.$('#lv-dias').innerHTML = this.img('diamond') + ' ' + Save.diamondCount() + '/' + TOTAL_DIAMONDS;
    this.show('levels');
  },

  skinPreview(s) {
    const snap = R3D.ok ? R3D.snapshot(s.id) : null;
    const cv = this.el('canvas', snap ? '' : 'px');
    if (snap) {
      cv.width = snap.width; cv.height = snap.height;
      cv.getContext('2d').drawImage(snap, 0, 0);
      cv.style.width = '45px'; cv.style.height = '60px';
    } else {
      cv.width = 16; cv.height = 24;
      const g = cv.getContext('2d');
      if (s.id === 'arcoiris') g.filter = 'hue-rotate(90deg)';
      if (s.id === 'fantasma') g.globalAlpha = 0.75;
      g.drawImage(skinFrames(s.id).idle0, 0, 0);
    }
    return cv;
  },

  showShop() {
    const grid = this.$('#shop-grid');
    grid.innerHTML = '';
    this.$('#shop-subs').textContent = Save.data.subs;
    this.$('#shop-gems').textContent = Save.data.gems;
    for (const s of SKINS) {
      const owned = Save.data.skins.includes(s.id), eq = Save.data.skin === s.id;
      const card = this.el('div', 'skin' + (eq ? ' eq' : ''));
      const gems = s.currency === 'gems';
      const info = this.el('div', 'info', '<div class="nm">' + s.name + '</div><div class="atk">Ataque: ' + ATTACKS[s.attack].name + (s.brawl ? '<span class="tag">BRAWL</span>' : '') + '</div><div class="ds">' + s.desc + '</div>');
      const btn = this.el('button', 'btn');
      if (eq) { btn.textContent = 'EQUIPADA'; btn.disabled = true; btn.classList.add('green'); }
      else if (owned) { btn.textContent = 'EQUIPAR'; btn.onclick = () => { Save.data.skin = s.id; Save.save(); Sound.play('click'); this.showShop(); }; }
      else if (s.unlock) { btn.textContent = { mundo1: 'COMPLETA EL MUNDO 1', verity: 'VENCE A VERITY', campeon: 'VENCE AL MEGA ROBOT' }[s.unlock] || 'BLOQUEADA'; btn.disabled = true; }
      else {
        btn.innerHTML = 'COMPRAR · ' + s.price + ' ' + this.img(gems ? 'gem' : 'sub');
        btn.classList.add('primary');
        if ((gems ? Save.data.gems : Save.data.subs) < s.price) btn.disabled = true;
        btn.onclick = () => this.buy(s);
      }
      info.appendChild(btn);
      card.appendChild(this.skinPreview(s)); card.appendChild(info);
      grid.appendChild(card);
    }
    this.show('shop');
  },

  buy(s) {
    const gems = s.currency === 'gems';
    const wallet = gems ? 'gems' : 'subs';
    if (Save.data[wallet] < s.price) { Sound.play('error'); return; }
    Save.data[wallet] -= s.price;
    Save.data.skins.push(s.id);
    Save.data.skin = s.id;
    Sound.play('buy');
    Ach.unlock('skin');
    Ach.check();
    Save.save();
    this.showShop();
  },

  // ---------- Kikin Drops: toca la caja para subir su rareza ----------
  rewardFor(r) {
    const roll = Math.random();
    const locked = SKINS.filter((s) => !Save.data.skins.includes(s.id) && !s.unlock);
    const brawl = locked.filter((s) => s.brawl);
    const pickSkin = () => (brawl.length && Math.random() < 0.6 ? choice(brawl) : choice(locked));
    switch (r) {
      case 0: return roll < 0.7 ? { type: 'subs', n: irand(20, 40) } : { type: 'gems', n: irand(1, 3) };
      case 1: return roll < 0.6 ? { type: 'subs', n: irand(60, 100) } : { type: 'gems', n: irand(4, 8) };
      case 2: return roll < 0.5 ? { type: 'subs', n: irand(150, 220) } : { type: 'gems', n: irand(10, 15) };
      case 3: return locked.length && roll < 0.45 ? { type: 'skin', id: pickSkin().id } : roll < 0.75 ? { type: 'gems', n: irand(20, 30) } : { type: 'subs', n: irand(300, 400) };
      default: return locked.length ? { type: 'skin', id: pickSkin().id } : { type: 'gems', n: 60 };
    }
  },

  giveReward(rw) {
    if (rw.type === 'subs') Save.addSubs(rw.n);
    else if (rw.type === 'gems') Save.addGems(rw.n);
    else if (rw.type === 'drop') Save.addDrop(rw.rarity || 0);
    else if (rw.type === 'skin' && !Save.data.skins.includes(rw.id)) Save.data.skins.push(rw.id);
    Save.save();
    Ach.check();
  },

  rewardHTML(rw) {
    if (rw.type === 'subs') return '<div class="reward">' + this.img('sub') + '+' + rw.n + ' subs</div>';
    if (rw.type === 'gems') return '<div class="reward">' + this.img('gem') + '+' + rw.n + ' gemas</div>';
    if (rw.type === 'drop') return '<div class="reward"><img src="' + dropIcon(RARITIES[rw.rarity || 0].color, 48).toDataURL() + '" alt="">Kikin Drop ' + RARITIES[rw.rarity || 0].name + '</div>';
    const s = SKINS.find((x) => x.id === rw.id);
    return '<div class="reward" id="rw-skin">¡Skin ' + (s ? s.name : rw.id) + '!</div>';
  },

  showDrops() {
    this.drop = null;
    this.renderDrop();
    this.show('drops');
  },

  renderDrop() {
    const st = this.$('#drop-stage');
    const left = Save.data.drops.length;
    this.$('#drops-left').textContent = left + (left === 1 ? ' caja' : ' cajas');
    st.innerHTML = '';
    const d = this.drop;
    if (!d) {
      if (!left) {
        st.appendChild(this.el('p', '', 'No tienes Kikin Drops.<br>Consíguelos completando niveles, en el Camino de Trofeos, en el Modo Infinito y con la recompensa diaria.'));
        return;
      }
      const R = RARITIES[Save.data.drops[0]];
      const cv = dropIcon(R.color, 190);
      const c = this.el('canvas'); c.width = 190; c.height = 190; c.getContext('2d').drawImage(cv, 0, 0);
      c.style.setProperty('--glow', R.color);
      st.appendChild(c);
      st.appendChild(this.el('div', 'drop-name', '<span style="color:' + R.color + '">' + R.name + '</span>'));
      st.appendChild(this.el('p', '', 'Toca para empezar a abrirla. ¡Cada toque puede subir su rareza!'));
      return;
    }
    const R = RARITIES[d.rarity];
    const c = this.el('canvas', d.anim || ''); c.width = 190; c.height = 190;
    c.getContext('2d').drawImage(dropIcon(R.color, 190), 0, 0);
    c.style.setProperty('--glow', R.color);
    st.appendChild(c);
    st.appendChild(this.el('div', 'drop-name', '<span style="color:' + R.color + '">' + R.name + '</span>'));
    if (!d.reward) {
      const dots = this.el('div', 'drop-dots');
      for (let i = 0; i < 4; i++) dots.appendChild(this.el('i', i < d.taps ? 'on' : ''));
      st.appendChild(dots);
      st.appendChild(this.el('p', '', '¡Toca, toca, toca!'));
    } else {
      st.insertAdjacentHTML('beforeend', this.rewardHTML(d.reward));
      if (d.reward.type === 'skin') {
        const s = SKINS.find((x) => x.id === d.reward.id);
        const slot = this.$('#rw-skin');
        if (s && slot) slot.prepend(this.skinPreview(s));
      }
      st.appendChild(this.el('p', '', Save.data.drops.length ? 'Toca para abrir la siguiente.' : 'Toca para terminar.'));
    }
  },

  tapDrop() {
    Sound.resume();
    let d = this.drop;
    if (!d) {
      if (!Save.data.drops.length) return;
      this.drop = d = { rarity: Save.data.drops.shift(), taps: 0, reward: null, anim: '' };
      Save.save();
    } else if (d.reward) {
      this.drop = null;
      if (!Save.data.drops.length) { this.title(); return; }
      this.renderDrop();
      return;
    }
    d.taps++;
    const chance = [0.45, 0.35, 0.25, 0.15][d.rarity] || 0;
    if (d.rarity < 4 && Math.random() < chance) { d.rarity++; d.anim = 'up'; Sound.play('dropUp'); vibrate(40); }
    else { d.anim = 'tap'; Sound.play('dropTap'); }
    if (d.taps >= 4) {
      d.reward = this.rewardFor(d.rarity);
      this.giveReward(d.reward);
      Save.data.stats.dropsOpened++;
      if (d.rarity === 4) Save.data.stats.legendaries++;
      Sound.play(d.rarity >= 3 ? 'legendary' : 'dropOpen');
      Ach.check();
      Save.save();
    }
    this.renderDrop();
  },

  // ---------- Camino de Trofeos ----------
  showTrophies() {
    const list = this.$('#trophy-list');
    list.innerHTML = '';
    const tr = Save.data.trophies;
    this.$('#trophy-count').textContent = tr;
    let prev = 0;
    TROPHY_ROAD.forEach((m, i) => {
      const got = Save.data.trophyClaimed.includes(i);
      const reached = tr >= m.t;
      const row = this.el('div', 'troad' + (got ? ' got' : ''));
      const pr = clamp((tr - prev) / (m.t - prev), 0, 1);
      row.innerHTML = '<div class="tt">' + this.img('trophy') + m.t + '</div><div class="rw">' + this.rewardHTML(m.r).replace('class="reward"', 'style="display:flex;align-items:center;gap:8px"') + '<div class="bar"><i style="width:' + Math.round(pr * 100) + '%"></i></div></div>';
      const b = this.el('button', 'btn small' + (reached && !got ? ' primary' : ''), got ? '✓' : reached ? 'RECLAMAR' : 'FALTAN ' + (m.t - tr));
      b.disabled = got || !reached;
      b.onclick = () => {
        Save.data.trophyClaimed.push(i);
        this.giveReward(m.r);
        Sound.play('trophy');
        this.toast('¡RECOMPENSA DE TROFEOS!', m.r.type === 'skin' ? 'Nueva skin' : m.r.type === 'drop' ? 'Kikin Drop' : '+' + m.r.n);
        this.showTrophies();
      };
      row.appendChild(b);
      list.appendChild(row);
      prev = m.t;
    });
    this.show('trophy');
  },

  showAch() {
    const list = this.$('#ach-list');
    list.innerHTML = '';
    let done = 0;
    for (const a of ACHIEVEMENTS) {
      const ok = !!Save.data.ach[a.id];
      if (ok) done++;
      const row = this.el('div', 'ach' + (ok ? ' done' : ''));
      let bar = '';
      if (a.goal && !ok) {
        const pr = Math.min(1, (Ach.progress(a) || 0) / a.goal);
        bar = '<div class="bar"><i style="width:' + Math.round(pr * 100) + '%"></i></div>';
      }
      row.innerHTML = '<div class="ic">' + (ok ? '★' : '?') + '</div><div class="tx"><div class="nm">' + a.name + '</div><div class="ds">' + a.desc + '</div>' + bar + '</div><div class="rw">+' + a.reward + '</div>';
      list.appendChild(row);
    }
    this.$('#ach-count').textContent = done + '/' + ACHIEVEMENTS.length;
    this.show('ach');
  },

  showSettings() {
    const S = Save.data.settings;
    const list = this.$('#set-list');
    list.innerHTML = '';
    const toggle = (label, key, after) => {
      const row = this.el('div', 'set', '<span>' + label + '</span>');
      const sw = this.el('div', 'switch' + (S[key] ? ' on' : ''));
      sw.onclick = () => { S[key] = !S[key]; sw.classList.toggle('on', S[key]); Save.save(); Sound.applySettings(); if (after) after(); Sound.play('click'); };
      row.appendChild(sw);
      list.appendChild(row);
    };
    const seg = (label, key, opts, after) => {
      const row = this.el('div', 'set', '<span>' + label + '</span>');
      const sg = this.el('div', 'seg');
      opts.forEach(([v, l]) => {
        const b = this.el('button', S[key] === v ? 'on' : '', l);
        b.onclick = () => { S[key] = v; Save.save(); if (after) after(); this.showSettings(); };
        sg.appendChild(b);
      });
      row.appendChild(sg); list.appendChild(row);
    };
    seg('Gráficos', 'graphics', [['3d', '2.5D'], ['2d', 'Clásico 2D']], () => applyGraphics());
    if (S.graphics !== '2d') seg('Calidad 2.5D', 'quality', [['auto', 'Auto'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']], () => applyGraphics());
    toggle('Música', 'music');
    toggle('Efectos de sonido', 'sfx');
    toggle('Vibración', 'vibrate', () => vibrate(60));
    toggle('Temblor de pantalla', 'shake');
    seg('Controles táctiles', 'controls', [['auto', 'Auto'], ['on', 'Siempre'], ['off', 'Nunca']]);
    const range = (label, key, min, max, step) => {
      const row = this.el('div', 'set', '<span>' + label + '</span>');
      const r = this.el('input');
      Object.assign(r, { type: 'range', min, max, step, value: S[key] });
      r.oninput = () => { S[key] = parseFloat(r.value); this.applyControls(); };
      r.onchange = () => Save.save();
      row.appendChild(r); list.appendChild(row);
    };
    range('Tamaño de botones', 'ctrlScale', 0.7, 1.5, 0.05);
    range('Opacidad de botones', 'ctrlAlpha', 0.2, 1, 0.05);
    const fs = this.el('div', 'set', '<span>Pantalla completa</span>');
    const fb = this.el('button', 'btn small', 'ACTIVAR');
    fb.onclick = () => this.fullscreen();
    fs.appendChild(fb); list.appendChild(fs);
    const rs = this.el('div', 'set', '<span>Borrar progreso</span>');
    const rb = this.el('button', 'btn small primary', 'BORRAR');
    rb.onclick = () => this.confirmReset();
    rs.appendChild(rb); list.appendChild(rs);
    list.appendChild(this.el('div', 'help',
      '<b>Teclado:</b> ← → o A/D moverse · Espacio/W saltar · J/C/F atacar · Q/E/V SÚPER · Shift/X dash · ↓/S golpe al suelo (y bajar de plataformas) · G/T pin · Esc pausa. ' +
      '<b>Mando:</b> A saltar, X atacar, Y/LB súper, B dash. ' +
      '<b>Combate:</b> tienes 3 disparos que se recargan solos. Al golpear enemigos se llena el SÚPER. ' +
      '<b>Gráficos:</b> en «Auto» la calidad baja sola si el móvil va lento; si aun así va a tirones, elige «Clásico 2D». ' +
      'Juego fan hecho para el canal de YouTube <b>@KikinJuega_YT</b>.'));
    list.appendChild(this.el('div', 'refs',
      '<b>Referencias y homenajes:</b> ' +
      '<b>Minecraft</b> (Mojang Studios): el mundo de bloques, zombis, esqueletos, arañas, explotones que hacen «sssss», TNT, cofres, diamantes y antorchas. ' +
      '<b>Brawl Stars</b> (Supercell): gemas, cubos de poder, Súper, trofeos, Kikin Drops, pines, Jugador Estelar y los modos Atrapagemas y Supervivencia. ' +
      '<b>Mod Verity</b> de Minecraft: Verity y su sonrisa, como en el primer video del canal. ' +
      'KikinJuega: La Aventura es un juego fan sin relación oficial con Mojang, Microsoft ni Supercell. Los personajes son dibujos propios inspirados en esos juegos.'));
    this.show('settings');
  },

  confirmReset() {
    const p = this.$('#confirm-panel');
    p.innerHTML = '<h2>¿BORRAR TODO?</h2><p>Perderás niveles, subs, gemas, skins, trofeos y logros. No se puede deshacer.</p>';
    const row = this.el('div', 'row');
    const no = this.el('button', 'btn', 'CANCELAR');
    const yes = this.el('button', 'btn primary', 'SÍ, BORRAR');
    no.onclick = () => this.showSettings();
    yes.onclick = () => { Save.reset(); this.applyControls(); Sound.applySettings(); applyGraphics(); this.toast('Progreso borrado', 'Empiezas de cero'); this.title(); };
    row.appendChild(no); row.appendChild(yes); p.appendChild(row);
    this.show('confirm');
  },

  popup(title, html, icon, onClose, btnText) {
    const p = this.$('#popup-panel');
    p.innerHTML = '';
    if (icon) {
      const img = this.el('img', 'popup-icon px');
      img.src = typeof icon === 'string' ? this.icons[icon] : icon.toDataURL();
      p.appendChild(img);
    }
    p.appendChild(this.el('h2', '', title));
    p.appendChild(this.el('div', '', html));
    const b = this.el('button', 'btn primary', btnText || '¡GENIAL!');
    b.onclick = () => { Sound.play('click'); onClose(); };
    p.appendChild(b);
    this.show('popup');
  },

  notePopup(idx, first) {
    Game.state = 'popup';
    Input.clear();
    const found = NOTES.filter((n, i) => Save.data.notes[i]).length;
    this.popup(first ? '¡NOTA ENCONTRADA!' : 'NOTA DEL DIARIO', '<div class="note-card">' + NOTES[idx].text + '</div><p>Diario de Verity: ' + found + '/' + NOTES.length + (first ? ' · +10 subs' : '') + '</p>', noteSprite(), () => {
      Input.clear();
      Game.state = 'play';
      this.hideScreens();
    }, 'SEGUIR');
  },

  showDiary() {
    const list = this.$('#diary-list');
    list.innerHTML = '';
    const found = NOTES.filter((n, i) => Save.data.notes[i]).length;
    this.$('#diary-count').textContent = found + '/' + NOTES.length;
    list.appendChild(this.el('p', '', 'Kikin instaló el MOD VERITY en Minecraft... y algo salió del juego. Encuentra las notas escondidas por los niveles para descubrir la historia.'));
    NOTES.forEach((n, i) => {
      list.appendChild(Save.data.notes[i]
        ? this.el('div', 'note-card', n.text)
        : this.el('div', 'note-card missing', 'Nota ' + (i + 1) + ': ??? — escondida en el nivel ' + n.lv));
    });
    if (Save.data.ach.campeon) list.appendChild(this.el('div', 'note-card', '<b>' + FINAL_NOTE + '</b>'));
    this.show('diary');
  },

  abilityPopup(a) {
    const info = ABILITY_INFO[a];
    Game.state = 'popup';
    Input.clear();
    this.popup('¡' + info.name + '!', '<p>' + info.desc + '</p>', orbSprite(info.color, 0), () => {
      Input.clear();
      Game.state = 'play';
      this.hideScreens();
    });
  },

  rewardsLine(r, column) {
    let h = '';
    if (r.trophies) h += '<div class="reward">' + this.img('trophy') + '+' + r.trophies + ' trofeos</div>';
    for (const d of r.drops || []) h += this.rewardHTML({ type: 'drop', rarity: d });
    if (column) return '<div class="rewards">' + (h || '<span class="none">Esta vez no hay premios extra. ¡Busca los diamantes!</span>') + '</div>';
    return h ? '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' + h + '</div>' : '';
  },

  showComplete(r) {
    const p = this.$('#done-panel');
    const states = r.run.diamonds.map((d, i) => (d ? 2 : r.info.diamonds[i] ? 1 : 0));
    const next = Game.levelIndex + 1 < LEVELS.length ? Game.levelIndex + 1 : -1;
    const badges = (r.star ? '<span class="badge gold">★ JUGADOR ESTELAR ★ +5</span>' : '') +
      (r.record ? '<span class="badge gold">¡NUEVO RÉCORD!</span>' : '') +
      (r.run.damage === 0 ? '<span class="badge">¡SIN DAÑO!</span>' : '');
    p.classList.add('wide');
    p.innerHTML = '<h2>¡VICTORIA!</h2><p>Nivel completado · ' + r.def.id + ' · ' + r.def.name + '</p>' +
      (badges ? '<div class="badges">' + badges + '</div>' : '') +
      '<div class="done-grid"><div class="done-col">' +
      (r.def.boss ? '' : '<div class="big-dias">' + this.diaImgs(states) + '</div>') +
      '<div class="stats"><span>Subs conseguidos</span><b>+' + r.run.subs + '</b><span>Tiempo</span><b>' + fmtTime(r.time) + '</b>' +
      '<span>Enemigos</span><b>' + r.run.kills + '</b><span>Caídas</span><b>' + r.run.deaths + '</b>' +
      (r.run.gems ? '<span>Gemas</span><b>+' + r.run.gems + '</b>' : '') + '</div></div>' +
      '<div class="done-col">' + this.rewardsLine(r, true) + '</div></div>';
    const row = this.el('div', 'row');
    const menu = this.el('button', 'btn', 'MENÚ');
    menu.onclick = () => this.title();
    const again = this.el('button', 'btn', 'REPETIR');
    again.onclick = () => Game.startLevel(Game.levelIndex);
    row.appendChild(menu); row.appendChild(again);
    if (next >= 0) {
      const nb = this.el('button', 'btn primary', 'SIGUIENTE ▶');
      nb.onclick = () => Game.startLevel(next);
      row.appendChild(nb);
    }
    p.appendChild(row);
    this.show('done');
  },

  showEnding(r) {
    const p = this.$('#done-panel');
    p.classList.remove('wide');
    p.innerHTML = '<h2>¡CAMPEÓN DE LA ARENA!</h2>' +
      '<p>Kikin sobrevivió a Verity, al Yeti Gigante y al Mega Robot.<br>¡El canal ya pasó de los mil suscriptores! ¡Gracias por jugar!</p>' +
      '<div class="stats"><span>Tiempo del jefe</span><b>' + fmtTime(r.time) + '</b><span>Diamantes totales</span><b>' + Save.diamondCount() + '/' + TOTAL_DIAMONDS + '</b><span>Trofeos</span><b>' + Save.data.trophies + '</b></div>' +
      this.rewardsLine(r) +
      '<span class="badge gold">SKIN «KIKIN ROBOT» DESBLOQUEADA</span>' +
      '<div class="note-card">' + FINAL_NOTE + '</div>' +
      '<p>Sigue jugando en el Modo Infinito, abre tus Kikin Drops o busca los diamantes que te faltan.</p>';
    const row = this.el('div', 'row');
    const menu = this.el('button', 'btn', 'MENÚ');
    menu.onclick = () => this.title();
    const yt = this.el('button', 'btn yt', 'SUSCRÍBETE ▶');
    yt.onclick = () => openUrl(CHANNEL_URL);
    row.appendChild(menu); row.appendChild(yt);
    p.appendChild(row);
    this.show('done');
  },

  showEndlessOver(r) {
    const p = this.$('#done-panel');
    p.classList.remove('wide');
    p.innerHTML = '<h2>' + (r.caught ? '¡VERITY TE ATRAPÓ!' : '¡FIN DE LA CARRERA!') + '</h2>' +
      '<div class="stats"><span>Distancia</span><b>' + r.dist + ' m</b><span>Subs conseguidos</span><b>+' + r.subs + '</b><span>Récord</span><b>' + r.best + ' m</b></div>' +
      this.rewardsLine(r) +
      (r.newBest ? '<span class="badge gold">¡NUEVO RÉCORD!</span>' : '');
    const row = this.el('div', 'row');
    const menu = this.el('button', 'btn', 'MENÚ');
    menu.onclick = () => this.title();
    const again = this.el('button', 'btn primary', 'OTRA VEZ');
    again.onclick = () => Game.startEndless();
    row.appendChild(menu); row.appendChild(again);
    p.appendChild(row);
    this.show('done');
  },

  toast(title, sub) {
    const t = this.el('div', 'toast', '<b>' + title + '</b><span>' + sub + '</span>');
    this.$('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3100);
  },

  fullscreen() {
    const d = document.documentElement;
    const req = d.requestFullscreen || d.webkitRequestFullscreen;
    if (!req) return;
    try {
      const pr = req.call(d);
      if (pr && pr.then) pr.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {});
    } catch (e) { /* sin pantalla completa */ }
  },

  checkRotate() {
    const portrait = this.isTouch && !window.KikinAndroid && window.innerHeight > window.innerWidth * 1.05;
    this.$('#rotate').classList.toggle('show', portrait);
    if (portrait && Game.state === 'play') this.pause();
  },

  // ---------- Controles táctiles ----------
  touchEnabled() {
    const c = Save.data.settings.controls;
    return c === 'on' || (c === 'auto' && this.isTouch);
  },

  applyControls() {
    const S = Save.data.settings;
    const base = Math.min(window.innerHeight * 0.16, 80);
    document.documentElement.style.setProperty('--tb', Math.round(base * S.ctrlScale) + 'px');
    document.documentElement.style.setProperty('--ta', S.ctrlAlpha);
    this.syncHud();
  },

  syncHud() {
    const playing = Game.state === 'play' && !this.cur;
    this.$('#touch').classList.toggle('show', playing && this.touchEnabled());
    this.$('#btn-pause').classList.toggle('show', playing);
    this.$('#btn-pin').classList.toggle('show', playing);
  },

  // Muestra solo los botones de los poderes que tienes.
  syncTouch() {
    if (Game.state !== 'play' || !Game.player) return;
    const p = Game.player;
    const st = (Game.has('dash') ? 'd' : '') + (Game.has('pound') ? 'p' : '') + (p.superCharge >= 1 ? 's' : '');
    if (st === this.touchState) return;
    this.touchState = st;
    this.$('.tb[data-act=dash]').classList.toggle('hide', !Game.has('dash'));
    this.$('.tb[data-act=down]').classList.toggle('hide', !Game.has('pound'));
    this.$('.tb[data-act=super]').classList.toggle('ready', p.superCharge >= 1);
  },

  initTouch() {
    const root = this.$('#touch');
    const buttons = root.querySelectorAll('[data-act]');
    const update = (e) => {
      const t = {};
      for (const touch of e.touches) {
        const el = document.elementFromPoint(touch.clientX, touch.clientY);
        const b = el && el.closest && el.closest('[data-act]');
        if (b && !b.classList.contains('hide')) t[b.dataset.act] = true;
      }
      for (const a in t) if (!Input.touch[a]) Input.press(a);
      Input.touch = t;
      buttons.forEach((b) => b.classList.toggle('on', !!t[b.dataset.act]));
    };
    for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
      root.addEventListener(ev, (e) => { e.preventDefault(); Sound.resume(); update(e); }, { passive: false });
    }
    root.addEventListener('mousedown', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      Input.press(b.dataset.act);
      Input.touch = { [b.dataset.act]: true };
      b.classList.add('on');
    });
    window.addEventListener('mouseup', () => { Input.touch = {}; buttons.forEach((b) => b.classList.remove('on')); });
  },
};

// Botón atrás y pausa del APK (MainActivity.java llama a estas funciones).
window.kikinBack = function () {
  if (Game.state === 'play') { UI.pause(); return true; }
  if (UI.cur === 'pause') { UI.resume(); return true; }
  if (UI.cur === 'popup' && Game.state === 'popup') return true;
  if (UI.cur && UI.cur !== 'title') { UI.back(); return true; }
  return false;
};
window.kikinPause = function () {
  if (Game.state === 'play') UI.pause();
  Save.save();
};
