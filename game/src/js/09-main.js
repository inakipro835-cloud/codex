// Arranque y bucle principal (60 actualizaciones por segundo).

function applyGraphics() {
  const want = Save.data.settings.graphics !== '2d';
  const c3 = document.getElementById('game3d');
  if (want && !R3D.ok) R3D.init(c3);
  R3D.active = want && R3D.ok;
  const q = { alta: 0, media: 1, baja: 2 }[Save.data.settings.quality];
  if (R3D.ok && q !== undefined && q !== R3D.quality) { R3D.quality = q; R3D.applyQuality(); }
  c3.style.display = R3D.active ? 'block' : 'none';
  if (R3D.active && Game.level && Game.state !== 'menu') R3D.setLevel(Game.level);
  if (R3D.active && Game.state === 'menu') R3D.L = null;
}

(function boot() {
  Save.load();
  const canvas = document.getElementById('game');
  const main = canvas.getContext('2d');
  let W = 0, H = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.floor(window.innerWidth * dpr));
    H = Math.max(1, Math.floor(window.innerHeight * dpr));
    canvas.width = W; canvas.height = H;
    VW = Math.max(240, Math.ceil(W / (H / VH)));
    if (!Game.buf) {
      [Game.buf, Game.bctx] = mkCanvas(VW, VH);
      [Game.light, Game.lctx] = mkCanvas(VW, VH);
    } else {
      Game.buf.width = VW; Game.light.width = VW;
    }
    Game.bctx.imageSmoothingEnabled = false;
    main.imageSmoothingEnabled = false;
    R3D.resize(window.innerWidth, window.innerHeight, W, H);
    if (Game.player && Game.state !== 'menu') Game.updateCamera(true);
    UI.applyControls();
    UI.checkRotate();
  }

  Input.init();
  UI.init();
  applyGraphics();
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { window.kikinPause(); Sound.suspend(); }
  });

  Game.toMenu();
  UI.title();

  let last = performance.now(), acc = 0, slow = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1;
    // Calidad automática: si la vista 2.5D va a tirones, baja su resolución.
    if (R3D.active && Game.state === 'play' && Save.data.settings.quality === 'auto') {
      slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 90 && R3D.quality < 2) { R3D.quality++; R3D.applyQuality(); slow = 0; }
    }
    acc += dt;
    let steps = 0;
    while (acc >= 1 / 60 && steps < 4) {
      Input.update();
      Game.update();
      acc -= 1 / 60;
      steps++;
    }
    if (steps === 4) acc = 0;
    UI.syncTouch();
    try {
      Game.render(main, W, H);
    } catch (e) {
      // Si la vista 2.5D falla en este móvil, sigue con la vista clásica.
      if (R3D.active) { console.error(e); R3D.active = false; document.getElementById('game3d').style.display = 'none'; }
      else throw e;
    }
  }
  requestAnimationFrame(loop);
})();
