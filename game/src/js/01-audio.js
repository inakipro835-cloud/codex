// Sonido: efectos y música chiptune generados con WebAudio (sin archivos).

const Sound = (() => {
  let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
  let current = null, currentName = '', step = 0, nextTime = 0, timer = null;

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.13; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.32; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applySettings();
    return true;
  }

  function resume() {
    if (!init()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!timer) timer = setInterval(schedule, 25);
  }

  function suspend() {
    if (ctx && ctx.state === 'running') ctx.suspend();
  }

  function applySettings() {
    if (!ctx || !Save.data) return;
    musicBus.gain.value = Save.data.settings.music ? 0.13 : 0;
    sfxBus.gain.value = Save.data.settings.sfx ? 0.32 : 0;
  }

  function tone(type, f0, f1, dur, vol, delay, bus) {
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.5, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, type, freq, delay, bus, freqEnd) {
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type || 'lowpass';
    f.frequency.setValueAtTime(freq || 2000, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus || sfxBus);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  const SFX = {
    jump() { tone('square', 260, 560, 0.14, 0.32); },
    djump() { tone('square', 420, 900, 0.14, 0.28); tone('sine', 900, 1400, 0.1, 0.2, 0.03); },
    walljump() { tone('square', 330, 700, 0.12, 0.3); noise(0.06, 0.2, 'highpass', 3000); },
    coin() { tone('square', 988, 988, 0.07, 0.25); tone('square', 1319, 1319, 0.16, 0.25, 0.07); },
    bigcoin() { [784, 988, 1175, 1568].forEach((f, i) => tone('square', f, f, 0.1, 0.25, i * 0.06)); },
    diamond() { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone('triangle', f, f, 0.18, 0.35, i * 0.05)); },
    heart() { [523, 659, 784].forEach((f, i) => tone('sine', f, f, 0.15, 0.35, i * 0.07)); },
    power() { [392, 523, 659, 784, 1047].forEach((f, i) => tone('square', f, f * 1.01, 0.1, 0.22, i * 0.05)); },
    orb() { [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.25, 0.3, i * 0.07)); },
    hurt() { tone('sawtooth', 420, 90, 0.28, 0.35); noise(0.15, 0.25, 'lowpass', 1200); },
    stomp() { tone('triangle', 240, 60, 0.16, 0.5); noise(0.08, 0.3, 'lowpass', 900); },
    kill() { tone('square', 600, 150, 0.12, 0.2); },
    laser() { tone('sawtooth', 1500, 280, 0.12, 0.18); },
    explode() { noise(0.6, 0.7, 'lowpass', 1800, 0, null, 80); tone('sine', 120, 30, 0.5, 0.6); },
    dash() { noise(0.18, 0.35, 'bandpass', 1200, 0, null, 4000); },
    pound() { tone('sine', 160, 40, 0.3, 0.6); noise(0.2, 0.4, 'lowpass', 700); },
    break() { noise(0.18, 0.45, 'lowpass', 2500, 0, null, 300); tone('square', 200, 80, 0.1, 0.15); },
    bump() { tone('square', 180, 120, 0.08, 0.25); },
    bounce() { tone('sine', 200, 900, 0.22, 0.4); },
    die() { [523, 440, 349, 262, 196].forEach((f, i) => tone('square', f, f * 0.97, 0.14, 0.25, i * 0.1)); },
    checkpoint() { [659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, 0.14, 0.3, i * 0.06)); },
    key() { tone('square', 1319, 1319, 0.08, 0.2); tone('square', 1760, 1760, 0.14, 0.2, 0.08); },
    door() { tone('sawtooth', 110, 60, 0.35, 0.25); noise(0.3, 0.2, 'lowpass', 500); },
    win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone('square', f, f, 0.16, 0.25, i * 0.1)); },
    fuse() { noise(0.12, 0.18, 'highpass', 5000); },
    shoot() { tone('triangle', 700, 300, 0.1, 0.2); noise(0.05, 0.1, 'highpass', 4000); },
    verity() {
      tone('sawtooth', 70, 55, 1.4, 0.18); tone('sawtooth', 73, 52, 1.4, 0.16);
      noise(1.2, 0.12, 'bandpass', 600, 0, null, 2400);
      [987, 932, 880].forEach((f, i) => tone('sine', f, f * 0.98, 0.4, 0.06, 0.3 + i * 0.25));
    },
    laugh() { [0, 0.16, 0.32, 0.48].forEach((d) => tone('square', 520, 380, 0.12, 0.12, d)); },
    heartbeat() { tone('sine', 70, 45, 0.12, 0.5); tone('sine', 70, 45, 0.12, 0.4, 0.18); },
    roar() { tone('sawtooth', 160, 50, 1.0, 0.35); tone('square', 110, 40, 1.0, 0.2); noise(0.9, 0.3, 'lowpass', 900, 0, null, 120); },
    bosshit() { tone('square', 300, 60, 0.3, 0.35); noise(0.2, 0.3, 'lowpass', 2000); },
    click() { tone('square', 660, 660, 0.04, 0.15); },
    buy() { [784, 1047, 1319, 1568].forEach((f, i) => tone('square', f, f, 0.09, 0.22, i * 0.05)); },
    error() { tone('square', 200, 150, 0.15, 0.2); },
    ach() { [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.14, 0.3, i * 0.08)); },
    land() { noise(0.05, 0.15, 'lowpass', 600); },
    shot() { tone('square', 900, 420, 0.07, 0.16); noise(0.04, 0.12, 'highpass', 3000); },
    pellet() { noise(0.12, 0.35, 'lowpass', 2600, 0, null, 400); tone('square', 320, 120, 0.08, 0.2); },
    ray() { tone('sawtooth', 1800, 500, 0.16, 0.16); tone('sine', 2400, 1200, 0.12, 0.1); },
    throw() { tone('triangle', 300, 700, 0.12, 0.25); },
    punch() { noise(0.1, 0.45, 'lowpass', 900); tone('square', 160, 60, 0.12, 0.3); },
    dagger() { noise(0.06, 0.2, 'highpass', 5000); tone('triangle', 1200, 1600, 0.05, 0.12); },
    reload() { tone('square', 500, 700, 0.04, 0.06); },
    empty() { tone('square', 140, 120, 0.05, 0.12); },
    superReady() { [784, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.12, 0.25, i * 0.06)); },
    super() { tone('sawtooth', 120, 900, 0.5, 0.3); noise(0.7, 0.45, 'bandpass', 600, 0, null, 3000); [523, 784, 1047, 1568].forEach((f, i) => tone('square', f, f, 0.12, 0.18, 0.2 + i * 0.06)); },
    gem() { [1319, 1760, 2349].forEach((f, i) => tone('sine', f, f, 0.12, 0.3, i * 0.04)); },
    cube() { [392, 523, 784, 1047].forEach((f, i) => tone('square', f, f, 0.08, 0.22, i * 0.04)); noise(0.2, 0.15, 'highpass', 4000); },
    crate() { noise(0.18, 0.4, 'lowpass', 1400, 0, null, 200); tone('square', 220, 90, 0.1, 0.2); },
    dropTap() { tone('square', 600, 900, 0.08, 0.2); },
    dropUp() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, 0.12, 0.28, i * 0.05)); },
    dropOpen() { noise(0.4, 0.35, 'bandpass', 800, 0, null, 5000); [784, 988, 1175, 1568, 1976].forEach((f, i) => tone('square', f, f, 0.12, 0.2, 0.15 + i * 0.07)); },
    legendary() { [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone('square', f, f * 1.01, 0.2, 0.22, i * 0.09)); },
    wind() { noise(1.6, 0.22, 'bandpass', 500, 0, null, 1400); },
    robot() { tone('square', 220, 180, 0.1, 0.15); tone('square', 330, 260, 0.1, 0.12, 0.1); },
    freeze() { [2093, 1760, 1568].forEach((f, i) => tone('sine', f, f, 0.1, 0.18, i * 0.04)); },
    crack() { noise(0.25, 0.4, 'highpass', 1800); tone('triangle', 1400, 300, 0.2, 0.2); },
    snow() { noise(0.1, 0.25, 'lowpass', 1200); },
    gas() { tone('sine', 90, 70, 0.3, 0.3); },
    chest() { tone('square', 200, 160, 0.08, 0.2); [659, 784, 988, 1319].forEach((f, i) => tone('triangle', f, f, 0.1, 0.25, 0.08 + i * 0.05)); },
    page() { noise(0.15, 0.2, 'highpass', 3000); tone('sine', 880, 1100, 0.2, 0.15, 0.05); },
    pin() { tone('square', 988, 1319, 0.08, 0.2); tone('square', 1568, 1568, 0.08, 0.15, 0.08); },
    trophy() { [659, 880, 1109, 1319].forEach((f, i) => tone('triangle', f, f, 0.14, 0.3, i * 0.07)); },
    // Trompetazo de elefante: sierra con vibrato filtrada como una trompa.
    trumpet() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 1250; f.Q.value = 1.4;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.55, t + 0.05);
      g.gain.setValueAtTime(0.48, t + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      f.connect(g); g.connect(sfxBus);
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 7; lg.gain.value = 16; lfo.connect(lg);
      for (const [type, det] of [['sawtooth', 1], ['square', 1.012]]) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(320 * det, t);
        o.frequency.linearRampToValueAtTime(640 * det, t + 0.12);
        o.frequency.linearRampToValueAtTime(580 * det, t + 0.55);
        o.frequency.exponentialRampToValueAtTime(300 * det, t + 0.85);
        lg.connect(o.frequency);
        o.connect(f); o.start(t); o.stop(t + 0.9);
      }
      lfo.start(t); lfo.stop(t + 0.9);
      noise(0.22, 0.1, 'bandpass', 900, 0.01);
    },
    thunder() { noise(1.6, 0.45, 'lowpass', 500, 0, null, 60); noise(0.3, 0.25, 'highpass', 2000); },
  };

  function play(name) {
    if (!ctx || !Save.data.settings.sfx) return;
    const f = SFX[name];
    if (f) f();
  }

  // ---- Música ----
  const NOTES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function midi(tok) {
    const m = /^([a-g])(#?)(\d)$/.exec(tok);
    if (!m) return null;
    return 12 * (+m[3] + 1) + NOTES[m[1]] + (m[2] ? 1 : 0);
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Cada pista: tokens separados por espacios. "." silencio, "-" mantiene la nota anterior.
  const TRACKS = {
    menu: {
      bpm: 118,
      lines: [
        { wave: 'square', vol: 0.5, notes: 'e5 . g5 . c6 - b5 . a5 . g5 . e5 - . . f5 . a5 . d6 - c6 . b5 . g5 . d5 - . . e5 . g5 . c6 - d6 . e6 . d6 . c6 . a5 . g5 . e5 . f5 . d5 . c5 - - - . . . .' },
        { wave: 'triangle', vol: 0.9, notes: 'c3 . . . g3 . . . a2 . . . e3 . . . f2 . . . c3 . . . g2 . . . b2 . . . c3 . . . g3 . . . a2 . . . e3 . . . f2 . . . g2 . . . c3 . . . c3 . . .' },
        { wave: 'hat', vol: 0.25, notes: 'x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x .' },
      ],
    },
    w1: {
      bpm: 140,
      lines: [
        { wave: 'square', vol: 0.45, notes: 'c5 . e5 . g5 . e5 . a5 . g5 . e5 . c5 . d5 . f5 . a5 . f5 . g5 - - - . . . . e5 . g5 . c6 . g5 . a5 . c6 . d6 . c6 . b5 . g5 . a5 . b5 . c6 - - - . . . .' },
        { wave: 'triangle', vol: 0.9, notes: 'c3 . c3 . g2 . g2 . a2 . a2 . e2 . e2 . f2 . f2 . c3 . c3 . g2 . g2 . g2 . b2 . c3 . c3 . e3 . e3 . f2 . f2 . a2 . a2 . g2 . g2 . b2 . b2 . c3 . g2 . c3 . . .' },
        { wave: 'kick', vol: 0.5, notes: 'x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . x . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . x .' },
        { wave: 'hat', vol: 0.2, notes: '. . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x .' },
      ],
    },
    w2: {
      bpm: 104,
      lines: [
        { wave: 'square', vol: 0.35, notes: 'a4 . . c5 . . e5 . d5 . . c5 . . b4 . a4 . . e4 . . a4 . g4 . . e4 - - - . f4 . . a4 . . c5 . b4 . . g4 . . e4 . g#4 . . b4 . . e5 . d5 . . b4 - - - .' },
        { wave: 'triangle', vol: 0.9, notes: 'a2 - - - - - - - a2 - - - - - - - f2 - - - - - - - g2 - - - - - - - d2 - - - - - - - f2 - - - - - - - e2 - - - - - - - e2 - - - - - - -' },
        { wave: 'hat', vol: 0.12, notes: 'x . . . . . x . . . x . . . . . x . . . . . x . . . x . . . . . x . . . . . x . . . x . . . . . x . . . . . x . . . x . . . . .' },
      ],
    },
    w3: {
      bpm: 84,
      lines: [
        { wave: 'sine', vol: 0.55, notes: 'e5 . . b4 . . g5 . f#5 . . e5 . . . . d#5 . . b4 . . a5 . g5 . . f#5 . . . . e5 . . b4 . . c6 . b5 . . a5 . . g5 . f#5 . . d#5 . . b4 . . e5 - - - . . .' },
        { wave: 'triangle', vol: 0.8, notes: 'e2 - - - - - - - - - - - - - - - b1 - - - - - - - - - - - - - - - c2 - - - - - - - - - - - - - - - b1 - - - - - - - - - - - - - - -' },
        { wave: 'square', vol: 0.12, notes: '. . . . . . . . e4 . . . . . . . . . . . . . . . d#4 . . . . . . . . . . . . . . . g4 . . . . . . . . . . . . . . . f#4 . . . . . . .' },
      ],
    },
    boss: {
      bpm: 160,
      lines: [
        { wave: 'square', vol: 0.4, notes: 'e5 e5 . e5 . d5 e5 . g5 . . f#5 . e5 d5 . c5 c5 . c5 . b4 c5 . d5 . . e5 . b4 . . e5 e5 . e5 . d5 e5 . g5 . . a5 . g5 f#5 . e5 . d#5 . b4 . d#5 . e5 - - - . . . .' },
        { wave: 'triangle', vol: 0.9, notes: 'e2 . e3 . e2 . e3 . e2 . e3 . e2 . e3 . c2 . c3 . c2 . c3 . d2 . d3 . d2 . d3 . e2 . e3 . e2 . e3 . e2 . e3 . e2 . e3 . c2 . c3 . b1 . b2 . e2 . e3 . e2 . e3 .' },
        { wave: 'kick', vol: 0.55, notes: 'x . . . x . . . x . . . x . x . x . . . x . . . x . . . x . x . x . . . x . . . x . . . x . x . x . . . x . . . x . . . x x x x' },
        { wave: 'hat', vol: 0.18, notes: '. x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x . x' },
      ],
    },
    w4: {
      bpm: 124,
      lines: [
        { wave: 'square', vol: 0.4, notes: 'e5 . f5 . g#5 . a5 . g#5 . f5 . e5 - - . d5 . e5 . f5 . e5 . d5 . c5 . b4 - - . e5 . f5 . g#5 . b5 . a5 . g#5 . a5 . f5 . e5 . d5 . e5 - - - . . . .' },
        { wave: 'triangle', vol: 0.9, notes: 'e2 . . e3 . . e2 . e2 . . e3 . . e2 . d2 . . d3 . . d2 . c2 . . c3 . b1 . . . e2 . . e3 . . e2 . e2 . . e3 . . e2 . f2 . . f3 . e2 . . . e2 . e3 . . .' },
        { wave: 'kick', vol: 0.5, notes: 'x . . x . . x . x . . x . . x . x . . x . . x . x . . x . . x . x . . x . . x . x . . x . . x . x . . x . . x . x . . x . x x' },
        { wave: 'hat', vol: 0.16, notes: '. . x . x . . x . . x . x . . x . . x . x . . x . . x . x . . x . . x . x . . x . . x . x . . x . . x . x . . x . . x . x . . x' },
      ],
    },
    w5: {
      bpm: 112,
      lines: [
        { wave: 'triangle', vol: 0.6, notes: 'b5 . f#5 . d5 . f#5 . a5 . e5 . c#5 . e5 . g5 . d5 . b4 . d5 . f#5 - - - . . . . b5 . f#5 . d5 . f#5 . c#6 . a5 . e5 . a5 . d6 . b5 . g5 . e5 . f#5 - - - . . . .' },
        { wave: 'sine', vol: 0.8, notes: 'b2 - - - - - - - a2 - - - - - - - g2 - - - - - - - f#2 - - - - - - - b2 - - - - - - - a2 - - - - - - - g2 - - - - - - - f#2 - - - - - - -' },
        { wave: 'hat', vol: 0.1, notes: 'x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . . .' },
      ],
    },
    w6: {
      bpm: 132,
      lines: [
        { wave: 'square', vol: 0.42, notes: 'g5 . g5 . a5 . b5 . d6 . b5 . a5 . g5 . e5 . g5 . a5 - - . . . c6 . b5 . a5 . g5 . a5 . b5 . d6 - . e6 . d6 . b5 . a5 . g5 . a5 . b5 . g5 - - - . . . .' },
        { wave: 'triangle', vol: 0.9, notes: 'g2 . d3 . g2 . d3 . e2 . b2 . e2 . b2 . c3 . g3 . c3 . g3 . d3 . a3 . d3 . a3 . g2 . d3 . g2 . d3 . e2 . b2 . e2 . b2 . c3 . g3 . d3 . a3 . g2 . d3 . g2 . . .' },
        { wave: 'kick', vol: 0.55, notes: 'x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . x . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . x x' },
        { wave: 'hat', vol: 0.2, notes: '. . x . . . x . . . x . . . x x . . x . . . x . . . x . . . x x . . x . . . x . . . x . . . x x . . x . . . x . . . x . . . x x' },
      ],
    },
    endless: {
      bpm: 150,
      lines: [
        { wave: 'square', vol: 0.4, notes: 'g4 . b4 . d5 . g5 . f#5 . d5 . b4 . d5 . e5 . c5 . e5 . g5 . f#5 . e5 . d5 - - - a4 . c5 . e5 . a5 . g5 . e5 . c5 . e5 . f#5 . d5 . a4 . d5 . g5 - - - . . . .' },
        { wave: 'triangle', vol: 0.9, notes: 'g2 . g3 . g2 . g3 . g2 . g3 . g2 . g3 . c3 . c3 . c3 . c3 . d3 . d3 . d3 . d3 . a2 . a3 . a2 . a3 . a2 . a3 . a2 . a3 . d3 . d3 . d3 . d3 . g2 . g3 . g2 . .' },
        { wave: 'kick', vol: 0.5, notes: 'x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . x . x . . . x . . . x . . . x . . . x . . . x . . . x . . . x . x .' },
        { wave: 'hat', vol: 0.18, notes: '. . x . . . x . . . x . . . x x . . x . . . x . . . x . . . x x . . x . . . x . . . x . . . x x . . x . . . x . . . x . . . x x' },
      ],
    },
  };

  const parsed = {};
  function parse(name) {
    if (parsed[name]) return parsed[name];
    const def = TRACKS[name];
    if (!def) return null;
    let len = 0;
    const lines = def.lines.map((l) => {
      const toks = l.notes.trim().split(/\s+/);
      len = Math.max(len, toks.length);
      const ev = [];
      for (let i = 0; i < toks.length; i++) {
        const t = toks[i];
        if (t === '.' || t === '-') { ev.push(null); continue; }
        let n = 1;
        while (toks[i + n] === '-') n++;
        ev.push({ m: t === 'x' ? 0 : midi(t), len: n });
      }
      return { wave: l.wave, vol: l.vol, ev };
    });
    parsed[name] = { stepDur: 60 / def.bpm / 4, len, lines };
    return parsed[name];
  }

  function playStep(trk, i, t) {
    for (const l of trk.lines) {
      const e = l.ev[i % l.ev.length];
      if (!e) continue;
      const dur = trk.stepDur * e.len;
      if (l.wave === 'hat') {
        const s = ctx.createBufferSource(); s.buffer = noiseBuf;
        const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
        const g = ctx.createGain();
        g.gain.setValueAtTime(l.vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        s.connect(f); f.connect(g); g.connect(musicBus); s.start(t, Math.random() * 0.5); s.stop(t + 0.06);
      } else if (l.wave === 'kick') {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
        g.gain.setValueAtTime(l.vol * 1.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.15);
      } else if (e.m) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = l.wave; o.frequency.setValueAtTime(hz(e.m), t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(l.vol, t + 0.01);
        g.gain.setValueAtTime(l.vol, t + Math.max(0.02, dur * 0.7));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.98);
        o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur);
      }
    }
  }

  function schedule() {
    if (!ctx || !current || ctx.state !== 'running') return;
    if (nextTime < ctx.currentTime - 0.5) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.15) {
      playStep(current, step, nextTime);
      nextTime += current.stepDur;
      step = (step + 1) % current.len;
    }
  }

  function music(name) {
    if (name === currentName) return;
    currentName = name;
    current = name ? parse(name) : null;
    step = 0;
    if (ctx) nextTime = ctx.currentTime + 0.08;
  }

  return { init, resume, suspend, play, music, applySettings };
})();
