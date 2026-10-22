// Arranque y bucle principal (60 actualizaciones por segundo).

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
    if (Game.player && Game.state !== 'menu') Game.updateCamera(true);
    UI.applyControls();
    UI.checkRotate();
  }

  Input.init();
  UI.init();
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { window.kikinPause(); Sound.suspend(); }
  });

  Game.toMenu();
  UI.title();

  let last = performance.now(), acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1;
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
    Game.render(main, W, H);
  }
  requestAnimationFrame(loop);
})();
