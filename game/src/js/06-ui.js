// Menús, tienda, logros, ajustes y controles táctiles.

const ACHIEVEMENTS = [
  { id: 'primer', name: 'Mi Primer Video', desc: 'Completa el nivel 1-1.', reward: 20 },
  { id: 'mundo1', name: 'Pradera conquistada', desc: 'Completa el Mundo 1. ¡Desbloquea a Kikin Hámster!', reward: 50 },
  { id: 'mundo2', name: 'Explorador de cuevas', desc: 'Completa el Mundo 2.', reward: 75 },
  { id: 'verity', name: '¡Sobreviví a Verity!', desc: 'Derrota a Verity Gigante.', reward: 150 },
  { id: 'subs100', name: '100 suscriptores', desc: 'Consigue 100 subs en total.', goal: 100, stat: 'totalSubs', reward: 25 },
  { id: 'subs500', name: '500 suscriptores', desc: 'Consigue 500 subs en total.', goal: 500, stat: 'totalSubs', reward: 50 },
  { id: 'subs1000', name: '¡1K!', desc: 'Consigue 1000 subs en total, como las visitas del primer video.', goal: 1000, stat: 'totalSubs', reward: 100 },
  { id: 'stomp25', name: 'Aplastador', desc: 'Aplasta 25 enemigos saltando encima.', goal: 25, stat: 'stomps', reward: 30 },
  { id: 'kills100', name: 'Exterminador', desc: 'Derrota 100 enemigos.', goal: 100, stat: 'kills', reward: 60 },
  { id: 'laser10', name: 'Ojos de hámster', desc: 'Elimina 10 enemigos con el láser.', goal: 10, stat: 'laserKills', reward: 40 },
  { id: 'diam10', name: 'Minero', desc: 'Encuentra 10 diamantes.', goal: 10, stat: 'diamonds', reward: 40 },
  { id: 'diamAll', name: 'Coleccionista', desc: 'Encuentra todos los diamantes.', goal: TOTAL_DIAMONDS, stat: 'diamonds', reward: 150 },
  { id: 'nodmg', name: 'Intocable', desc: 'Completa un nivel sin recibir daño.', reward: 40 },
  { id: 'speed', name: 'Speedrunner', desc: 'Completa el 1-1 en menos de 50 segundos.', reward: 40 },
  { id: 'inf500', name: 'Corredor', desc: 'Recorre 500 m en el Modo Infinito.', reward: 40 },
  { id: 'inf2000', name: 'Imparable', desc: 'Recorre 2000 m en el Modo Infinito.', reward: 120 },
  { id: 'skin', name: 'Con estilo', desc: 'Compra una skin en la tienda.', reward: 20 },
  { id: 'allskins', name: 'Fashion Kikin', desc: 'Consigue todas las skins.', reward: 200 },
  { id: 'dash100', name: 'Turbo', desc: 'Usa el dash 100 veces.', goal: 100, stat: 'dashes', reward: 30 },
  { id: 'deaths10', name: 'Nunca te rindas', desc: 'Muere 10 veces. ¡Sigue intentándolo!', goal: 10, stat: 'deaths', reward: 15 },
  { id: 'daily3', name: 'Fan fiel', desc: 'Reclama la recompensa diaria 3 días seguidos.', reward: 50 },
];

const Ach = {
  progress(a) {
    if (a.stat === 'totalSubs') return Save.data.totalSubs;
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

  $(s) { return document.querySelector(s); },
  el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  },

  init() {
    this.isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    for (const k of ['sub', 'diamond', 'heart', 'key', 'laser']) this.icons[k] = ICONS[k].toDataURL();
    document.querySelectorAll('img[data-icon]').forEach((img) => { img.src = this.icons[img.dataset.icon]; });
    const av = this.$('#logo-avatar');
    av.getContext('2d').drawImage(hamsterCanvas(128, true), 0, 0);

    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ui]');
      if (!b) return;
      Sound.resume();
      Sound.play('click');
      this.action(b.dataset.ui, b);
    });
    this.$('#btn-pause').addEventListener('click', () => { Sound.resume(); this.pause(); });
    const unlockAudio = () => Sound.resume();
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' && e.code !== 'KeyP') return;
      if (Game.state === 'pause' && this.cur === 'pause') this.resume();
      else if (this.cur && this.cur !== 'title' && Game.state !== 'play') this.back();
    });
    this.initTouch();
    this.applyControls();
    window.addEventListener('resize', () => this.checkRotate());
  },

  action(name, el) {
    switch (name) {
      case 'play': {
        const i = LEVELS.findIndex((L, idx) => this.unlocked(idx) && !(Save.data.levels[L.id] && Save.data.levels[L.id].done));
        if (i >= 0) Game.startLevel(i); else this.showLevels();
        break;
      }
      case 'levels': this.showLevels(); break;
      case 'endless': Game.startEndless(); break;
      case 'shop': this.showShop(); break;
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
    this.syncHud();
  },

  hideScreens() {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('on'));
    this.cur = null;
    this.syncHud();
  },

  back() {
    if (this.cur === 'settings' && this.settingsFrom === 'pause' && Game.state === 'pause') { this.show('pause'); return; }
    this.title();
  },

  title() {
    Save.save();
    Game.toMenu();
    this.$('#title-subs').textContent = Save.data.subs;
    this.show('title');
    const r = this.claimDaily();
    if (r) {
      this.popup('¡RECOMPENSA DIARIA!', '<p>Gracias por volver a jugar.</p><p><b style="color:#fff;font-size:20px">+' + r.amount + ' subs</b></p><p>Racha: ' + r.streak + (r.streak === 1 ? ' día' : ' días seguidos') + '</p>', 'sub', () => this.title());
    }
  },

  claimDaily() {
    const d = Save.data.daily, today = todayKey();
    if (d.last === today) return null;
    d.streak = d.last === todayKey(-1) ? d.streak + 1 : 1;
    d.last = today;
    const amount = 20 + Math.min(d.streak, 7) * 10;
    Save.addSubs(amount);
    Save.save();
    if (d.streak >= 3) Ach.unlock('daily3');
    return { amount, streak: d.streak };
  },

  onGameStart() {
    Input.clear();
    this.hideScreens();
  },

  pause() {
    if (Game.state !== 'play') return;
    Game.state = 'pause';
    Input.clear();
    const info = Game.mode === 'endless'
      ? 'Modo Infinito · ' + Game.endless.dist + ' m'
      : Game.def.id + ' · ' + Game.def.name + ' · Diamantes ' + Game.run.diamonds.filter(Boolean).length + '/3';
    this.$('#pause-info').textContent = info;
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

  diaImgs(states, cls) {
    return states.map((s) => '<img class="px ' + (s === 2 ? 'got' : s ? '' : 'off') + (cls ? ' ' + cls : '') + '" src="' + this.icons.diamond + '" alt="">').join('');
  },

  showLevels() {
    const list = this.$('#lv-list');
    list.innerHTML = '';
    for (const w of [1, 2, 3]) {
      const sec = this.el('div', 'world', '<h3>Mundo ' + w + ' · ' + WORLD_INFO[w].name + '</h3>');
      const cards = this.el('div', 'cards');
      LEVELS.forEach((L, i) => {
        if (L.world !== w) return;
        const info = Save.data.levels[L.id];
        const open = this.unlocked(i);
        const b = this.el('button', 'card w' + w + (open ? '' : ' locked'));
        const dias = L.boss ? '<span style="font-size:12px;color:#ffe14a;font-weight:800">JEFE FINAL</span>' : this.diaImgs(info ? info.diamonds : [0, 0, 0]);
        b.innerHTML = '<div class="num">' + L.id + '</div><div class="nm">' + L.name + '</div><div class="dias">' + dias + '</div>' +
          (info && info.done ? '<div class="best">✓ ' + fmtTime(info.best) + '</div>' : '');
        if (open) b.addEventListener('click', () => { Sound.resume(); Sound.play('click'); Game.startLevel(i); });
        cards.appendChild(b);
      });
      sec.appendChild(cards);
      list.appendChild(sec);
    }
    this.$('#lv-dias').innerHTML = '<img class="subicon px" src="' + this.icons.diamond + '" alt=""> ' + Save.diamondCount() + '/' + TOTAL_DIAMONDS;
    this.show('levels');
  },

  showShop() {
    const grid = this.$('#shop-grid');
    grid.innerHTML = '';
    this.$('#shop-subs').textContent = Save.data.subs;
    for (const s of SKINS) {
      const owned = Save.data.skins.includes(s.id), eq = Save.data.skin === s.id;
      const card = this.el('div', 'skin' + (eq ? ' eq' : ''));
      const cv = this.el('canvas', 'px');
      cv.width = 16; cv.height = 24;
      const g = cv.getContext('2d');
      if (s.id === 'arcoiris') g.filter = 'hue-rotate(90deg)';
      if (s.id === 'fantasma') g.globalAlpha = 0.75;
      g.drawImage(skinFrames(s.id).idle0, 0, 0);
      const info = this.el('div', 'info', '<div class="nm">' + s.name + '</div><div class="ds">' + s.desc + '</div>');
      const btn = this.el('button', 'btn');
      if (eq) { btn.textContent = 'EQUIPADA'; btn.disabled = true; btn.classList.add('green'); }
      else if (owned) { btn.textContent = 'EQUIPAR'; btn.onclick = () => { Save.data.skin = s.id; Save.save(); Sound.play('click'); this.showShop(); }; }
      else if (s.unlock) { btn.textContent = s.unlock === 'mundo1' ? 'COMPLETA EL MUNDO 1' : 'VENCE A VERITY'; btn.disabled = true; }
      else {
        btn.innerHTML = 'COMPRAR · ' + s.price;
        btn.classList.add('primary');
        if (Save.data.subs < s.price) btn.disabled = true;
        btn.onclick = () => this.buy(s);
      }
      info.appendChild(btn);
      card.appendChild(cv); card.appendChild(info);
      grid.appendChild(card);
    }
    this.show('shop');
  },

  buy(s) {
    if (Save.data.subs < s.price) { Sound.play('error'); return; }
    Save.data.subs -= s.price;
    Save.data.skins.push(s.id);
    Save.data.skin = s.id;
    Sound.play('buy');
    Ach.unlock('skin');
    Ach.check();
    Save.save();
    this.showShop();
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
    toggle('Música', 'music');
    toggle('Efectos de sonido', 'sfx');
    toggle('Vibración', 'vibrate', () => vibrate(60));
    toggle('Temblor de pantalla', 'shake');
    const seg = this.el('div', 'set', '<span>Controles táctiles</span>');
    const sg = this.el('div', 'seg');
    [['auto', 'Auto'], ['on', 'Siempre'], ['off', 'Nunca']].forEach(([v, l]) => {
      const b = this.el('button', S.controls === v ? 'on' : '', l);
      b.onclick = () => { S.controls = v; Save.save(); this.showSettings(); };
      sg.appendChild(b);
    });
    seg.appendChild(sg); list.appendChild(seg);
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
      '<b>Teclado:</b> ← → o A/D moverse · Espacio/W saltar · Shift/X dash · ↓/S golpe al suelo (y bajar de plataformas) · J/C láser · Esc pausa. ' +
      '<b>Mando:</b> compatible (A saltar, B dash, X láser). ' +
      '<b>Partida:</b> se guarda sola en este dispositivo. ' +
      'Juego fan hecho para el canal de YouTube <b>@KikinJuega_YT</b>.'));
    this.show('settings');
  },

  confirmReset() {
    const p = this.$('#confirm-panel');
    p.innerHTML = '<h2>¿BORRAR TODO?</h2><p>Perderás niveles, subs, skins y logros. No se puede deshacer.</p>';
    const row = this.el('div', 'row');
    const no = this.el('button', 'btn', 'CANCELAR');
    const yes = this.el('button', 'btn primary', 'SÍ, BORRAR');
    no.onclick = () => this.showSettings();
    yes.onclick = () => { Save.reset(); this.applyControls(); Sound.applySettings(); this.toast('Progreso borrado', 'Empiezas de cero'); this.title(); };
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

  showComplete(r) {
    const p = this.$('#done-panel');
    const states = r.run.diamonds.map((d, i) => (d ? 2 : r.info.diamonds[i] ? 1 : 0));
    const next = Game.levelIndex + 1 < LEVELS.length ? Game.levelIndex + 1 : -1;
    p.innerHTML = '<h2>¡NIVEL COMPLETADO!</h2><p>' + r.def.id + ' · ' + r.def.name + '</p>' +
      '<div class="big-dias">' + this.diaImgs(states) + '</div>' +
      '<div class="stats"><span>Subs conseguidos</span><b>+' + r.run.subs + '</b><span>Tiempo</span><b>' + fmtTime(r.time) + '</b>' +
      '<span>Enemigos</span><b>' + r.run.kills + '</b><span>Caídas</span><b>' + r.run.deaths + '</b></div>' +
      (r.record ? '<span class="badge gold">¡NUEVO RÉCORD!</span>' : '') +
      (r.run.damage === 0 ? '<span class="badge">¡SIN DAÑO!</span>' : '');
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
    p.innerHTML = '<h2>¡SOBREVIVISTE A VERITY!</h2>' +
      '<p>Kikin escapó de la mansión y el canal llegó a los mil suscriptores.<br>¡Gracias por jugar!</p>' +
      '<div class="stats"><span>Tiempo del jefe</span><b>' + fmtTime(r.time) + '</b><span>Diamantes totales</span><b>' + Save.diamondCount() + '/' + TOTAL_DIAMONDS + '</b></div>' +
      '<span class="badge gold">SKIN «KIKIN VERITY» DESBLOQUEADA</span>' +
      '<p>Sigue jugando en el Modo Infinito o busca los diamantes que te faltan.</p>';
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
    p.innerHTML = '<h2>' + (r.caught ? '¡VERITY TE ATRAPÓ!' : '¡FIN DE LA CARRERA!') + '</h2>' +
      '<div class="stats"><span>Distancia</span><b>' + r.dist + ' m</b><span>Subs conseguidos</span><b>+' + r.subs + '</b><span>Récord</span><b>' + r.best + ' m</b></div>' +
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
    const base = Math.min(window.innerHeight * 0.17, 84);
    document.documentElement.style.setProperty('--tb', Math.round(base * S.ctrlScale) + 'px');
    document.documentElement.style.setProperty('--ta', S.ctrlAlpha);
    this.syncHud();
  },

  syncHud() {
    const playing = Game.state === 'play' && !this.cur;
    this.$('#touch').classList.toggle('show', playing && this.touchEnabled());
    this.$('#btn-pause').classList.toggle('show', playing);
  },

  // Muestra solo los botones de los poderes que tienes.
  syncTouch() {
    if (Game.state !== 'play' || !Game.player) return;
    const p = Game.player;
    const st = (Game.has('dash') ? 'd' : '') + (Game.has('pound') ? 'p' : '') + (p.power && p.power.type === 'laser' ? 'l' : '');
    if (st === this.touchState) return;
    this.touchState = st;
    this.$('.tb[data-act=dash]').classList.toggle('hide', !Game.has('dash'));
    this.$('.tb[data-act=down]').classList.toggle('hide', !Game.has('pound'));
    this.$('.tb[data-act=fire]').classList.toggle('hide', !(p.power && p.power.type === 'laser'));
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
