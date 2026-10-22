// Arte: todo se dibuja con código en pixel art (bloques, personajes, fondos).

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
}

function px(g, c, x, y, w, h) {
  g.fillStyle = c;
  g.fillRect(x, y, w || 1, h || 1);
}

// Dibuja un mapa de caracteres: cada letra es un color de la paleta ('.' = vacío).
function drawMap(g, rows, pal, ox, oy) {
  for (let y = 0; y < rows.length; y++) {
    const r = rows[y];
    for (let x = 0; x < r.length; x++) {
      const c = pal[r[x]];
      if (c) px(g, c, (ox || 0) + x, (oy || 0) + y);
    }
  }
}

function mapCanvas(rows, pal) {
  const w = Math.max(...rows.map((r) => r.length));
  const [c, g] = mkCanvas(w, rows.length);
  drawMap(g, rows, pal);
  return c;
}

function speckle(g, x0, y0, w, h, cols, seed) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const r = hash2(x + seed * 97, y + seed * 131);
      px(g, cols[Math.floor(r * cols.length)], x0 + x, y0 + y);
    }
  }
}

const SKINS = [
  { id: 'clasico', name: 'Kikin Clásico', price: 0, desc: 'El Kikin de siempre, listo para la aventura.' },
  { id: 'hamster', name: 'Kikin Hámster', price: 0, unlock: 'mundo1', desc: '¡El de la foto del canal! Sus ojos rojos iluminan más en la oscuridad.' },
  { id: 'zombi', name: 'Kikin Zombi', price: 120, desc: 'Huele un poco raro, pero corre igual.' },
  { id: 'ninja', name: 'Kikin Ninja', price: 250, desc: 'Silencioso, rápido y con cinta roja.' },
  { id: 'fantasma', name: 'Kikin Fantasma', price: 400, desc: 'Medio transparente. ¡Buuu!' },
  { id: 'dorado', name: 'Kikin Dorado', price: 600, desc: 'Brilla como un trofeo de YouTube.' },
  { id: 'diamante', name: 'Kikin Diamante', price: 800, desc: 'Hecho de diamante puro.' },
  { id: 'verity', name: 'Kikin Verity', price: 0, unlock: 'verity', desc: 'Esa sonrisa... Se desbloquea venciendo a Verity Gigante.' },
  { id: 'arcoiris', name: 'Kikin Arcoíris', price: 1200, desc: 'Todos los colores a la vez.' },
];

const SKIN_PAL = {
  clasico: { skin: '#dadada', skin2: '#bcbcbc', hair: '#7a7a7a', hair2: '#5c5c5c', shirt: '#8e8e8e', shirt2: '#747474', pants: '#b4b4b4', pants2: '#999999', shoes: '#4e4e4e', eye: '#1c1c1c', eyeW: '#ffffff', mouth: '#9a7272' },
  hamster: { skin: '#9a6234', skin2: '#7b4b25', hair: '#7b4b25', hair2: '#5b3517', shirt: '#2c2c34', shirt2: '#1d1d23', pants: '#2c2c34', pants2: '#1d1d23', shoes: '#101012', eye: '#ff2626', eyeW: '#ffb4b4', mouth: '#4a2a12', feature: 'hamster' },
  zombi: { skin: '#5f9e48', skin2: '#4a8239', hair: '#3d6b2f', hair2: '#2e5424', shirt: '#2aa1a6', shirt2: '#1f8489', pants: '#3c3f9c', pants2: '#2e317e', shoes: '#4a4a4a', eye: '#0e0e0e', eyeW: '#26401e', mouth: '#2e5424' },
  ninja: { skin: '#e2b68c', skin2: '#c99a70', hair: '#1c1c21', hair2: '#111115', shirt: '#22222a', shirt2: '#16161b', pants: '#22222a', pants2: '#16161b', shoes: '#0b0b0d', eye: '#111111', eyeW: '#ffffff', mouth: '#1c1c21', feature: 'ninja' },
  fantasma: { skin: '#f4f8ff', skin2: '#d6e0f0', hair: '#e8eef8', hair2: '#c8d4e8', shirt: '#eef3fb', shirt2: '#cfd9ea', pants: '#e2e9f5', pants2: '#c4cfe2', shoes: '#aab6cc', eye: '#2a3550', eyeW: '#2a3550', mouth: '#7a88a8', feature: 'ghost' },
  dorado: { skin: '#ffd95e', skin2: '#e6b83a', hair: '#d49a1c', hair2: '#b07c10', shirt: '#f5c542', shirt2: '#d6a42a', pants: '#e6b83a', pants2: '#c79a20', shoes: '#946e10', eye: '#563a00', eyeW: '#fff6cc', mouth: '#b07c10', feature: 'shine' },
  diamante: { skin: '#aaf5f5', skin2: '#70dede', hair: '#3fc9c9', hair2: '#22a7a7', shirt: '#5ee0e0', shirt2: '#2fc3c3', pants: '#3fb7c9', pants2: '#2a96a8', shoes: '#1d7984', eye: '#0b4a52', eyeW: '#ffffff', mouth: '#22a7a7', feature: 'shine' },
  verity: { skin: '#d9c75a', skin2: '#baa844', hair: '#d9c75a', hair2: '#baa844', shirt: '#cdbb52', shirt2: '#b2a03f', pants: '#baa844', pants2: '#9d8c35', shoes: '#887829', eye: '#0b0b0b', eyeW: '#0b0b0b', mouth: '#ffffff', feature: 'verity' },
  arcoiris: { skin: '#f0d2b0', skin2: '#d8b690', hair: '#ff4fa3', hair2: '#d93686', shirt: '#ff3b3b', shirt2: '#ff9a1f', pants: '#2f7bff', pants2: '#7a3bff', shoes: '#18b85a', eye: '#1c1c1c', eyeW: '#ffffff', mouth: '#a06060', feature: 'rainbow' },
};

// ---------- Personaje (16x24) ----------
const POSES = {
  idle0: {}, idle1: { blink: true },
  run0: { ll: 2, la: 1, ra: -1 }, run1: {}, run2: { rl: 2, la: -1, ra: 1 }, run3: {},
  jump: { ll: 2, rl: 1, la: -3, ra: -3 }, fall: { la: -2, ra: -1 },
  wall: { ra: -4, la: 1 }, dash: { la: 2, ra: 2, ll: 1, rl: 1 },
  pound: { ll: 3, rl: 3, la: -4, ra: -4 }, hurt: { la: -2, ra: -2, eyes: 'x' },
};

function drawKikin(g, s, o) {
  const P = (c, x, y, w, h) => px(g, c, x, y, w, h);
  const ll = o.ll || 0, rl = o.rl || 0, la = o.la || 0, ra = o.ra || 0;
  // piernas
  P(s.pants2, 4, 16, 4, 6 - ll); P(s.shoes, 4, 22 - ll, 4, 2);
  P(s.pants, 8, 16, 4, 6 - rl); P(s.shoes, 8, 22 - rl, 4, 2);
  // brazo de atrás
  if (!o.noArms) { P(s.shirt2, 2, 8 + la, 2, 6); P(s.skin2, 2, 14 + la, 2, 2); }
  // cuerpo
  P(s.shirt, 4, 8, 8, 8); P(s.shirt2, 4, 8, 1, 8); P(s.shirt2, 4, 14, 8, 2);
  // cabeza
  P(s.skin, 4, 0, 8, 8); P(s.skin2, 4, 7, 8, 1);
  const f = s.feature;
  if (f === 'verity') {
    P(s.skin2, 4, 0, 1, 8);
    P(s.eye, 6, 2, 2, 2); P(s.eye, 9, 2, 2, 3);
    P('#2b2400', 5, 5, 7, 3); P('#ffffff', 6, 5, 5, 2);
    P('#8a8a7a', 7, 5, 1, 2); P('#8a8a7a', 9, 5, 1, 2);
    P('#2b2400', 4, 4, 1, 1); P('#2b2400', 11, 4, 1, 1);
  } else {
    P(s.hair, 4, 0, 8, 2); P(s.hair2, 4, 0, 8, 1); P(s.hair, 4, 2, 2, 3);
    if (f === 'ninja') {
      P(s.hair, 4, 0, 8, 8); P(s.skin, 6, 3, 6, 3);
      P('#d32f2f', 4, 2, 8, 1); P('#d32f2f', 2, 2, 2, 1); P('#d32f2f', 1, 3, 2, 1);
    }
    if (f === 'hamster') {
      P(s.skin, 4, 0, 8, 7); P(s.skin2, 4, 0, 8, 1);
      P('#d39a8a', 5, 0, 1, 1); P('#d39a8a', 10, 0, 1, 1);
      P('#bf8a55', 4, 4, 2, 3); P('#bf8a55', 10, 4, 2, 3);
    }
    if (o.eyes === 'x') {
      P(s.eye, 6, 3); P(s.eye, 7, 4); P(s.eye, 6, 5);
      P(s.eye, 10, 3); P(s.eye, 9, 4); P(s.eye, 10, 5);
    } else if (o.blink) {
      P(s.skin2, 6, 4, 2, 1); P(s.skin2, 9, 4, 2, 1);
    } else {
      P(s.eyeW, 6, 4); P(s.eye, 7, 4); P(s.eyeW, 9, 4); P(s.eye, 10, 4);
    }
    if (f === 'hamster') {
      P(s.mouth, 7, 6, 4, 1); P('#ffffff', 8, 7, 2, 1);
    } else if (f !== 'ninja') {
      P(s.mouth, 8, 6, 2, 1);
    }
  }
  if (f === 'hamster') {
    P('#eeeeee', 6, 8, 4, 2); P('#2f9e44', 7, 8, 2, 6); P('#237a34', 7, 8, 2, 1);
  }
  if (f === 'shine') { P('rgba(255,255,255,0.8)', 10, 1, 1, 2); P('rgba(255,255,255,0.6)', 10, 9, 1, 3); }
  // brazo de delante
  if (!o.noArms) { P(s.shirt, 12, 8 + ra, 2, 6); P(s.skin, 12, 14 + ra, 2, 2); }
}

const _skinCache = {};
function skinFrames(id) {
  if (_skinCache[id]) return _skinCache[id];
  const s = SKIN_PAL[id] || SKIN_PAL.clasico;
  const out = {};
  for (const name in POSES) {
    const [c, g] = mkCanvas(16, 24);
    drawKikin(g, s, POSES[name]);
    out[name] = c;
  }
  _skinCache[id] = out;
  return out;
}

// ---------- Enemigos ----------
const _spr = {};
function sprite(key, w, h, fn) {
  if (_spr[key]) return _spr[key];
  const [c, g] = mkCanvas(w, h);
  fn(g);
  _spr[key] = c;
  return c;
}

const ZOMBI_PAL = SKIN_PAL.zombi;
const SKELE_PAL = { skin: '#e8e8de', skin2: '#c8c8bc', hair: '#e8e8de', hair2: '#d0d0c4', shirt: '#d6d6ca', shirt2: '#a8a89c', pants: '#c6c6ba', pants2: '#a4a498', shoes: '#8c8c80', eye: '#151515', eyeW: '#151515', mouth: '#3a3a34' };

function zombieFrame(f) {
  return sprite('zombi' + f, 16, 24, (g) => {
    drawKikin(g, ZOMBI_PAL, Object.assign({ noArms: true }, f ? { ll: 2 } : { rl: 2 }));
    px(g, ZOMBI_PAL.shirt2, 9, 10, 6, 2); px(g, ZOMBI_PAL.skin2, 14, 10, 2, 2);
    px(g, ZOMBI_PAL.shirt, 9, 8, 6, 2); px(g, ZOMBI_PAL.skin, 14, 8, 2, 2);
  });
}

function skeletonFrame(f) {
  return sprite('skel' + f, 16, 24, (g) => {
    drawKikin(g, SKELE_PAL, Object.assign({ noArms: true }, f === 1 ? { ll: 1 } : {}));
    px(g, '#8c8c80', 5, 9, 6, 1); px(g, '#8c8c80', 5, 11, 6, 1); px(g, '#8c8c80', 5, 13, 6, 1);
    px(g, SKELE_PAL.skin2, 11, 9, 3, 2);
    // arco
    px(g, '#7a4a1e', 14, 4, 1, 1); px(g, '#7a4a1e', 15, 5, 1, 10); px(g, '#7a4a1e', 14, 15, 1, 1);
    px(g, '#dddddd', 14, 5, 1, 10);
  });
}

function explotonFrame(f) {
  return sprite('expl' + f, 14, 16, (g) => {
    const G = ['#3f9e3a', '#4cb544', '#358a31', '#5ac950'];
    for (let y = 2; y < 14; y++) {
      for (let x = 0; x < 14; x++) {
        const dx = x - 6.5, dy = y - 8;
        if (dx * dx / 44 + dy * dy / 36 <= 1) px(g, G[Math.floor(hash2(x, y) * 4)], x, y);
      }
    }
    px(g, '#1d4a1b', 3, 6, 3, 3); px(g, '#1d4a1b', 8, 6, 3, 3);
    px(g, '#ffffff', 4, 7); px(g, '#ffffff', 9, 7);
    px(g, '#1d4a1b', 2, 5, 3, 1); px(g, '#1d4a1b', 9, 5, 3, 1);
    px(g, '#1d4a1b', 5, 11, 4, 1); px(g, '#1d4a1b', 4, 12); px(g, '#1d4a1b', 9, 12);
    px(g, '#777777', 6, 0, 2, 3); px(g, f ? '#ffd23f' : '#ff7a1a', 6, 0, 2, 1);
    px(g, '#2c6e28', f ? 2 : 3, 14, 3, 2); px(g, '#2c6e28', f ? 9 : 8, 14, 3, 2);
  });
}

function batFrame(f) {
  return sprite('bat' + f, 16, 10, (g) => {
    const c = '#3b2a4a', c2 = '#2a1d36';
    px(g, c, 6, 3, 4, 5); px(g, c2, 6, 2, 1, 1); px(g, c2, 9, 2, 1, 1);
    px(g, '#ff3030', 7, 4); px(g, '#ff3030', 8, 4);
    if (f === 0) {
      px(g, c2, 1, 1, 5, 2); px(g, c2, 0, 0, 2, 2); px(g, c2, 10, 1, 5, 2); px(g, c2, 14, 0, 2, 2);
      px(g, c, 2, 3, 4, 1); px(g, c, 10, 3, 4, 1);
    } else {
      px(g, c2, 1, 5, 5, 2); px(g, c2, 0, 7, 2, 2); px(g, c2, 10, 5, 5, 2); px(g, c2, 14, 7, 2, 2);
      px(g, c, 2, 4, 4, 1); px(g, c, 10, 4, 4, 1);
    }
  });
}

function spiderFrame(f) {
  return sprite('spider' + f, 16, 10, (g) => {
    const c = '#1e1a22', c2 = '#3a3240';
    for (let i = 0; i < 3; i++) {
      const o = (i + f) % 2;
      px(g, c2, 0, 3 + i * 2 + o, 4, 1); px(g, c2, 12, 3 + i * 2 + (1 - o), 4, 1);
      px(g, c2, 0, 4 + i * 2 + o, 1, 2); px(g, c2, 15, 4 + i * 2 + (1 - o), 1, 2);
    }
    px(g, c, 3, 2, 10, 6); px(g, c2, 4, 3, 3, 2);
    px(g, '#ff2020', 9, 4); px(g, '#ff2020', 11, 4); px(g, '#ff8080', 10, 5);
  });
}

function slimeFrame() {
  return sprite('gelatina', 12, 10, (g) => {
    px(g, 'rgba(80,200,90,0.85)', 0, 0, 12, 10);
    px(g, 'rgba(40,140,55,0.9)', 3, 3, 6, 5);
    px(g, 'rgba(200,255,200,0.8)', 1, 1, 3, 1);
    px(g, '#0d2a10', 3, 3, 2, 2); px(g, '#0d2a10', 8, 3, 2, 2); px(g, '#0d2a10', 5, 7, 2, 1);
  });
}

// Verity: cabeza enorme, sonrisa de dientes y brazos largos.
function drawVerityHead(g, ox, oy) {
  const Y = '#d8c860', Y2 = '#b8a840', Y3 = '#ece08a';
  for (let y = 0; y < 13; y++) {
    for (let x = 0; x < 14; x++) {
      const corner = (y < 2 || y > 10) && (x < 2 || x > 11);
      if (corner && !((y === 1 || y === 11) && (x === 1 || x === 12))) continue;
      let c = Y;
      if (x < 3 || y > 10) c = Y2;
      if (x > 9 && y < 4) c = Y3;
      px(g, c, ox + x, oy + y);
    }
  }
  px(g, '#0b0b0b', ox + 2, oy + 4, 3, 3); px(g, '#0b0b0b', ox + 8, oy + 3, 3, 4);
  px(g, '#ffffff', ox + 3, oy + 5); px(g, '#ffffff', ox + 9, oy + 5);
  px(g, '#2b2400', ox + 1, oy + 7, 12, 4);
  px(g, '#ffffff', ox + 2, oy + 8, 10, 2);
  for (let i = 0; i < 4; i++) px(g, '#9a9a8a', ox + 4 + i * 2, oy + 8, 1, 2);
  px(g, '#2b2400', ox + 0, oy + 6); px(g, '#2b2400', ox + 13, oy + 6);
}

function verityFrame(f) {
  return sprite('verity' + f, 18, 30, (g) => {
    const B = '#c4b450', B2 = '#a8983c';
    drawVerityHead(g, 2, 0);
    px(g, B2, 8, 13, 2, 3);
    px(g, B, 6, 15, 6, 8); px(g, B2, 6, 15, 1, 8);
    for (let i = 0; i < 6; i++) px(g, 'rgba(196,180,80,' + (0.9 - i * 0.15) + ')', 7, 23 + i, 4 - (i >> 1), 1);
    const reach = f === 0 ? 0 : 1;
    px(g, B, 11, 16 - reach, 6, 2); px(g, B2, 16, 15 - reach, 2, 1); px(g, B2, 16, 18 - reach, 2, 1); px(g, B2, 17, 16 - reach, 1, 2);
    px(g, B2, 4, 16, 2, 9 + reach); px(g, B2, 3, 25 + reach, 1, 2); px(g, B2, 6, 25 + reach, 1, 2);
  });
}

function verityCrawlFrame(f) {
  return sprite('vcrawl' + f, 34, 24, (g) => {
    const B = '#c4b450', B2 = '#a8983c';
    // cuerpo tumbado detrás de la cabeza
    px(g, B2, 0, 12 + f, 4, 3); px(g, B, 2, 11, 14, 6); px(g, B2, 2, 15, 14, 2);
    // brazos hacia delante tocando el suelo
    px(g, B, 14, 15, 18, 2); px(g, B2, 30 - f * 2, 17, 2, 7); px(g, B2, 29 - f * 2, 22, 5, 2);
    px(g, B2, 8, 16, 2, 8); px(g, B2, 7, 22, 5, 2);
    drawVerityHead(g, 16, 1);
  });
}

// ---------- Objetos ----------
const ICONS = {
  sub: mapCanvas([
    '..########..', '.#rrrrrrrr#.', '#rrrrwrrrrr#', '#rrrrwwrrrr#', '#rrrrwwwrrr#',
    '#rrrrwwwrrr#', '#rrrrwwrrrr#', '#rrrrwrrrrr#', '.#rrrrrrrr#.', '..########..',
  ], { '#': '#8a0000', r: '#ff1f1f', w: '#ffffff' }),
  bigsub: mapCanvas([
    '..##########..', '.#yyyyyyyyyy#.', '#yyyyywyyyyyy#', '#yyyyywwyyyyy#', '#yyyyywwwyyyy#', '#yyyyywwwwyyy#',
    '#yyyyywwwyyyy#', '#yyyyywwyyyyy#', '#yyyyywyyyyyy#', '.#yyyyyyyyyy#.', '..##########..',
  ], { '#': '#8a5a00', y: '#ffc62e', w: '#ffffff' }),
  diamond: mapCanvas([
    '...#####...', '..#ccwcc#..', '.#cwwcccc#.', '#ccwcccccd#', '#cccccccdd#',
    '.#cccccdd#.', '..#cccdd#..', '...#cdd#...', '....#d#....', '.....#.....',
  ], { '#': '#0e5a66', c: '#4ee6e6', w: '#e8ffff', d: '#20a8b8' }),
  heart: mapCanvas([
    '.##.##.', '#ww#rr#', '#wrrrr#', '#rrrrr#', '.#rrr#.', '..#r#..', '...#...',
  ], { '#': '#5a0010', r: '#ff2e4d', w: '#ffb3c0' }),
  heartEmpty: mapCanvas([
    '.##.##.', '#..#..#', '#.....#', '#.....#', '.#...#.', '..#.#..', '...#...',
  ], { '#': '#5a0010' }),
  key: mapCanvas([
    '.###.......', '#yyy#......', '#y.y######.', '#y.yyyyyyy#', '#yyy##y#y#.', '.###..#.#..',
  ], { '#': '#7a5a00', y: '#ffd23f' }),
  laser: mapCanvas([
    '.####..####.', '#rrrr##rrrr#', '#rwwr##rwwr#', '#rrrr##rrrr#', '.####..####.',
  ], { '#': '#5a0000', r: '#ff2a2a', w: '#fff0f0' }),
  magnet: mapCanvas([
    'gg....gg', 'rr....bb', 'rr....bb', 'rr....bb', 'rr....bb', 'rrr..bbb', '.rrrbbb.', '..rrbb..',
  ], { g: '#e6e6e6', r: '#ff3b3b', b: '#3b7bff' }),
  shield: mapCanvas([
    '.########.', '#bbbbbbbb#', '#bwwbbbbb#', '#bwbbbbbb#', '#bbbbbbbb#',
    '.#bbbbbb#.', '.#bbbbbb#.', '..#bbbb#..', '...#bb#...', '....##....',
  ], { '#': '#0b2e6b', b: '#3d8bff', w: '#cfe3ff' }),
  turbo: mapCanvas([
    '....###', '...#yy#', '..#yy#.', '.#yy#..', '#yyyyy#', '.##yy#.', '..#yy#.', '.#yy#..', '#yy#...', '##.....',
  ], { '#': '#7a4a00', y: '#ffe23f' }),
  skull: mapCanvas([
    '.#####.', '#wwwww#', '#w#w#w#', '#wwwww#', '.#w#w#.', '..###..',
  ], { '#': '#222222', w: '#eeeeee' }),
};

const POWER_INFO = {
  laser: { name: 'Ojos Láser', icon: 'laser', time: 900, color: '#ff3030' },
  magnet: { name: 'Imán de Subs', icon: 'magnet', time: 1200, color: '#ff5a5a' },
  shield: { name: 'Escudo', icon: 'shield', time: 0, color: '#3d8bff' },
  turbo: { name: 'Turbo', icon: 'turbo', time: 720, color: '#ffe23f' },
};

const ABILITY_INFO = {
  double: { name: 'DOBLE SALTO', desc: 'Pulsa SALTAR otra vez en el aire para saltar de nuevo.', color: '#4fd8ff' },
  dash: { name: 'DASH', desc: 'Pulsa DASH para lanzarte hacia delante. Rompe bloques agrietados, derrota enemigos y te hace invencible un instante.', color: '#ff9a2e' },
  wall: { name: 'SALTO EN PARED', desc: 'Pégate a una pared en el aire para deslizarte y pulsa SALTAR para rebotar.', color: '#5ee06a' },
  pound: { name: 'GOLPE AL SUELO', desc: 'En el aire pulsa ▼ para caer en picado. Rompe bloques agrietados debajo y aplasta enemigos.', color: '#c77dff' },
};

function signSprite() {
  return sprite('sign', 14, 14, (g) => {
    px(g, '#5a3a1a', 6, 8, 2, 6);
    px(g, '#5a3a1a', 0, 0, 14, 9); px(g, '#b8864a', 1, 1, 12, 7); px(g, '#a0723a', 1, 6, 12, 2);
    px(g, '#3a2410', 3, 3, 8, 1); px(g, '#3a2410', 3, 5, 6, 1);
  });
}

function flagSprite(active, f) {
  return sprite('flag' + (active ? 1 : 0) + f, 14, 28, (g) => {
    px(g, '#5a5a5a', 1, 0, 2, 28); px(g, '#9a9a9a', 1, 0, 1, 28); px(g, '#ffd23f', 0, 0, 4, 2);
    const c1 = active ? '#2fbf4f' : '#9a9a9a', c2 = active ? '#1f8f39' : '#7a7a7a';
    for (let x = 0; x < 10; x++) {
      const off = Math.round(Math.sin((x + f * 2) * 0.8) * 1);
      px(g, x % 3 === 0 ? c2 : c1, 3 + x, 3 + off, 1, 8);
    }
    if (active) { px(g, '#ffffff', 5, 5, 1, 4); px(g, '#ffffff', 6, 6, 1, 1); px(g, '#ffffff', 7, 5, 1, 1); px(g, '#ffffff', 7, 8, 1, 1); px(g, '#ffffff', 9, 5, 1, 3); px(g, '#ffffff', 8, 8, 1, 1); }
  });
}

function portalFrame(f) {
  return sprite('portal' + f, 26, 40, (g) => {
    px(g, '#1a0f26', 0, 0, 26, 40);
    px(g, '#2c1a40', 1, 1, 24, 38);
    for (let y = 4; y < 36; y++) {
      for (let x = 4; x < 22; x++) {
        const v = Math.sin((x * 0.6 + y * 0.35) + f * 0.8) + Math.sin(y * 0.5 - f * 0.6 + x * 0.2);
        const c = v > 1 ? '#e0a0ff' : v > 0 ? '#a648ff' : v > -1 ? '#7a22d6' : '#5410a8';
        px(g, c, x, y);
      }
    }
    for (let i = 0; i < 6; i++) px(g, '#ffffff', 4 + Math.floor(hash2(i, f) * 18), 4 + Math.floor(hash2(f, i) * 32));
  });
}

function orbSprite(color, f) {
  return sprite('orb' + color + f, 16, 16, (g) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d < 6.5) px(g, d < 3 ? '#ffffff' : color, x, y);
      else if (d < 7.6 && ((Math.atan2(y - 7.5, x - 7.5) * 3 + f) % 2 + 2) % 2 < 1) px(g, '#ffffff', x, y);
    }
  });
}

// ---------- Bloques ----------
const WORLD_INFO = {
  1: { name: 'Pradera Pixel', dark: 0 },
  2: { name: 'Cuevas Oscuras', dark: 0.86 },
  3: { name: 'Mansión de Verity', dark: 0.8 },
};

const T = { AIR: 0, GROUND: 1, ALT: 2, BREAK: 3, PLAT: 4, SPIKE: 5, SPIKE_D: 6, LAVA: 7, SLIME: 8, BONUS: 9, USED: 10, DOOR: 11, GLASS: 12, POWER: 13 };
const SOLID = new Uint8Array(16);
[T.GROUND, T.ALT, T.BREAK, T.SLIME, T.BONUS, T.USED, T.DOOR, T.GLASS, T.POWER].forEach((t) => { SOLID[t] = 1; });

const GLYPH_Q = ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'];
const GLYPH_E = ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'];

const _atlas = {};
function tileAtlas(world) {
  if (_atlas[world]) return _atlas[world];
  const A = {};
  const tile = (name, fn) => { const [c, g] = mkCanvas(16, 16); fn(g); A[name] = c; };
  let P;
  if (world === 1) {
    P = {
      dirt: ['#8b5a2b', '#7a4e24', '#96643a', '#8b5a2b', '#6b4421'],
      grass: ['#5fbf3a', '#4fa82e', '#6fd44a', '#5fbf3a'],
      stone: ['#8a8a8a', '#7c7c7c', '#969696', '#8a8a8a', '#6e6e6e'],
      plank: ['#b8945a', '#a8844c', '#c49e62'], plankDark: '#7a5a30',
    };
  } else if (world === 2) {
    P = {
      dirt: ['#4a4652', '#423e4a', '#55515e', '#4a4652', '#3a3642'],
      grass: ['#6a6676', '#5e5a6a', '#76728a'],
      stone: ['#5e5c66', '#54525c', '#6a6872', '#5e5c66', '#46444e'],
      plank: ['#6e5236', '#5e4428', '#7a5c3c'], plankDark: '#3e2a16',
    };
  } else {
    P = {
      dirt: ['#3c2a2e', '#34242a', '#46323a', '#3c2a2e', '#2c1e22'],
      grass: ['#6a3e2a', '#5a3220', '#784a32'],
      stone: ['#5a5464', '#4e4858', '#666070', '#5a5464', '#44404e'],
      plank: ['#5a3a2a', '#4a2e20', '#664434'], plankDark: '#2a160e',
    };
  }
  for (let v = 0; v < 3; v++) {
    tile('g' + v, (g) => {
      if (world === 3) {
        px(g, '#20141a', 0, 0, 16, 16);
        for (let r = 0; r < 4; r++) {
          const off = r % 2 ? 4 : 0;
          for (let b = -1; b < 3; b++) {
            const x = b * 8 + off;
            speckle(g, x + 1, r * 4 + 1, 7, 3, P.dirt, v * 10 + r * 3 + b);
          }
        }
      } else {
        speckle(g, 0, 0, 16, 16, P.dirt, v + 1);
        for (let i = 0; i < 3; i++) px(g, P.dirt[4], Math.floor(hash2(v, i) * 14), Math.floor(hash2(i, v + 5) * 14), 2, 1);
      }
    });
    tile('gt' + v, (g) => {
      g.drawImage(A['g' + v], 0, 0);
      if (world === 3) {
        px(g, '#1a0c08', 0, 0, 16, 6);
        speckle(g, 0, 0, 16, 5, P.grass, v + 20);
        px(g, '#8a5a40', 0, 0, 16, 1);
        px(g, '#2a160e', (v * 5) % 16, 0, 1, 5);
        px(g, '#2a160e', (v * 5 + 9) % 16, 0, 1, 5);
      } else {
        for (let x = 0; x < 16; x++) {
          const d = 3 + Math.floor(hash2(x, v + 40) * 3);
          for (let y = 0; y < d; y++) px(g, P.grass[Math.floor(hash2(x + 3, y + v * 7) * P.grass.length)], x, y);
        }
        px(g, world === 1 ? '#8fe86a' : '#8a86a0', 0, 0, 16, 1);
      }
    });
  }
  for (let v = 0; v < 2; v++) {
    tile('a' + v, (g) => {
      if (world === 1) {
        speckle(g, 0, 0, 16, 16, P.stone, v + 7);
      } else if (world === 2) {
        px(g, '#2e2c34', 0, 0, 16, 16);
        const rocks = [[1, 1, 6, 5], [8, 0, 7, 6], [0, 7, 5, 8], [6, 7, 9, 4], [6, 12, 9, 4]];
        rocks.forEach((r, i) => { speckle(g, r[0], r[1], r[2], r[3], P.stone, v * 5 + i); px(g, '#7a7884', r[0], r[1], r[2], 1); });
      } else {
        px(g, '#2a2630', 0, 0, 16, 16);
        for (let r = 0; r < 2; r++) {
          const off = r % 2 ? 4 : 0;
          for (let b = -1; b < 2; b++) speckle(g, b * 8 + off + 1, r * 8 + 1, 7, 7, P.stone, v * 9 + r * 2 + b);
        }
      }
    });
  }
  tile('brk', (g) => {
    g.drawImage(A.a0, 0, 0);
    const c = world === 1 ? '#3c3c3c' : '#151418';
    const cr = [[2, 3], [3, 4], [4, 4], [5, 5], [6, 6], [6, 7], [7, 8], [9, 8], [10, 9], [11, 10], [12, 10], [13, 11], [8, 2], [8, 3], [9, 4], [5, 9], [4, 10], [4, 11], [3, 12], [11, 4], [12, 3]];
    cr.forEach(([x, y]) => px(g, c, x, y));
    px(g, 'rgba(255,255,255,0.15)', 0, 0, 16, 1);
  });
  tile('plat', (g) => {
    speckle(g, 0, 0, 16, 5, P.plank, 3);
    px(g, P.plankDark, 0, 5, 16, 1); px(g, P.plankDark, 7, 0, 1, 5);
    px(g, 'rgba(255,255,255,0.25)', 0, 0, 16, 1);
    px(g, P.plankDark, 2, 6, 2, 3); px(g, P.plankDark, 12, 6, 2, 3);
  });
  tile('spk', (g) => {
    for (let i = 0; i < 3; i++) {
      const x0 = i * 5 + 1;
      for (let y = 0; y < 8; y++) {
        const hw = Math.floor(y / 3.2);
        px(g, '#c8ccd4', x0 + 2 - hw, 8 + y, hw * 2 + 1, 1);
        px(g, '#8a8e98', x0 + 2 + hw, 8 + y, 1, 1);
      }
      px(g, '#ffffff', x0 + 2, 8, 1, 1);
    }
    px(g, '#5a5e68', 0, 15, 16, 1);
  });
  tile('spkd', (g) => { g.translate(0, 16); g.scale(1, -1); g.drawImage(A.spk, 0, 0); });
  for (let f = 0; f < 4; f++) {
    tile('lava' + f, (g) => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const v = Math.sin(x * 0.7 + f * 1.6 + y * 0.3) + Math.sin(y * 0.9 - f * 1.2 + x * 0.25);
        px(g, v > 1.1 ? '#ffd24a' : v > 0 ? '#ff8a1a' : v > -1 ? '#e8521a' : '#c23412', x, y);
      }
    });
    tile('lavat' + f, (g) => {
      g.drawImage(A['lava' + f], 0, 0);
      for (let x = 0; x < 16; x++) {
        const h = 3 + Math.round(Math.sin(x * 0.8 + f * 1.57) * 1.5);
        g.clearRect(x, 0, 1, h);
        px(g, '#ffe27a', x, h, 1, 1);
      }
    });
  }
  tile('slime', (g) => {
    px(g, '#3fae4a', 0, 0, 16, 16); px(g, '#6fd877', 1, 1, 14, 14); px(g, '#4cc057', 4, 4, 8, 8);
    px(g, '#a8f0ae', 2, 2, 4, 1); px(g, '#a8f0ae', 2, 3, 1, 2); px(g, '#2d8a36', 0, 15, 16, 1);
  });
  for (let f = 0; f < 2; f++) {
    ['bon', 'pow'].forEach((k) => {
      tile(k + f, (g) => {
        px(g, '#7a4a00', 0, 0, 16, 16); px(g, f ? '#ffcf3a' : '#f2b422', 1, 1, 14, 14);
        px(g, '#ffe68a', 1, 1, 14, 1); px(g, '#c88a10', 1, 14, 14, 1);
        px(g, '#7a4a00', 2, 2); px(g, '#7a4a00', 13, 2); px(g, '#7a4a00', 2, 13); px(g, '#7a4a00', 13, 13);
        drawMap(g, k === 'bon' ? GLYPH_Q : GLYPH_E, { '#': k === 'bon' ? '#7a3a00' : '#c0101a' }, 6, 4);
      });
    });
  }
  tile('used', (g) => {
    px(g, '#3a2a1a', 0, 0, 16, 16); px(g, '#8a6a4a', 1, 1, 14, 14); px(g, '#6e5236', 1, 13, 14, 2);
    px(g, '#3a2a1a', 2, 2); px(g, '#3a2a1a', 13, 2); px(g, '#3a2a1a', 2, 13); px(g, '#3a2a1a', 13, 13);
  });
  tile('door', (g) => {
    px(g, '#3a2210', 0, 0, 16, 16); speckle(g, 1, 0, 14, 16, ['#8a5a2a', '#7a4e22', '#946234'], 9);
    px(g, '#3a2210', 5, 0, 1, 16); px(g, '#3a2210', 10, 0, 1, 16);
    px(g, '#555555', 1, 3, 14, 2); px(g, '#555555', 1, 11, 14, 2);
    px(g, '#ffd23f', 6, 6, 4, 4); px(g, '#3a2210', 7, 7, 2, 2);
  });
  tile('glass', (g) => {
    px(g, '#d8f0ff', 0, 0, 16, 16); px(g, 'rgba(120,180,220,0.5)', 1, 1, 14, 14);
    px(g, '#ffffff', 3, 3, 1, 4); px(g, '#ffffff', 4, 2, 2, 1);
  });
  _atlas[world] = A;
  return A;
}

// ---------- Luz ----------
const LIGHT = (() => {
  const [c, g] = mkCanvas(128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.75)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return c;
})();

function glowSprite(color) {
  return sprite('glow' + color, 64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
}

// ---------- Fondos ----------
const _bg = {};
function bgLayers(world) {
  if (_bg[world]) return _bg[world];
  const L = {};
  const W = 512, H = VH;
  if (world === 1) {
    let [c, g] = mkCanvas(1024, 120);
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(hash2(i, 1) * 960), y = 10 + Math.floor(hash2(i, 2) * 70);
      const w = 32 + Math.floor(hash2(i, 3) * 48);
      px(g, 'rgba(255,255,255,0.92)', x, y, w, 10); px(g, 'rgba(255,255,255,0.92)', x + 8, y - 6, w - 20, 6);
      px(g, 'rgba(220,235,250,0.9)', x, y + 8, w, 2);
    }
    L.clouds = c;
    [c, g] = mkCanvas(W, H);
    let h = 150;
    for (let x = 0; x < W; x += 8) {
      h += Math.round((hash2(x, 9) - 0.5) * 3) * 8;
      h = clamp(h, 110, 180);
      px(g, '#8fd07c', x, h, 8, H - h); px(g, '#a4dc90', x, h, 8, 4);
    }
    L.far = c;
    [c, g] = mkCanvas(W, H);
    for (let i = 0; i < 7; i++) {
      const x = Math.floor(i * 74 + hash2(i, 4) * 30), th = 30 + Math.floor(hash2(i, 5) * 30);
      const base = 200;
      px(g, '#4a7a34', x + 10, base - th, 6, th);
      px(g, '#3e8a36', x, base - th - 22, 26, 24); px(g, '#4f9e42', x + 2, base - th - 20, 22, 6);
    }
    px(g, '#5aa84a', 0, 196, W, H - 196);
    L.near = c;
  } else if (world === 2) {
    let [c, g] = mkCanvas(W, H);
    for (let x = 0; x < W; x += 8) {
      const t = 20 + Math.floor(hash2(x, 1) * 40), b = 170 + Math.floor(hash2(x, 2) * 40);
      px(g, '#221c2a', x, 0, 8, t); px(g, '#221c2a', x, b, 8, H - b);
      if (hash2(x, 3) > 0.8) px(g, '#221c2a', x + 2, t, 4, 16 + Math.floor(hash2(x, 4) * 24));
    }
    L.far = c;
    [c, g] = mkCanvas(W, H);
    for (let x = 0; x < W; x += 8) {
      const t = 6 + Math.floor(hash2(x, 6) * 24), b = 196 + Math.floor(hash2(x, 7) * 30);
      px(g, '#2e263a', x, 0, 8, t); px(g, '#2e263a', x, b, 8, H - b);
      if (hash2(x, 8) > 0.86) {
        const cy = b - 8, cc = hash2(x, 9) > 0.5 ? '#6fe0ff' : '#c27fff';
        px(g, cc, x + 2, cy, 3, 8); px(g, cc, x + 5, cy + 3, 2, 5); px(g, '#ffffff', x + 3, cy + 1, 1, 2);
      }
    }
    L.near = c;
  } else {
    let [c, g] = mkCanvas(W, H);
    px(g, '#1c1222', 0, 0, W, H);
    for (let x = 0; x < W; x += 16) { px(g, '#22162a', x, 0, 8, H); }
    for (let y = 0; y < H; y += 24) for (let x = (y / 24) % 2 * 8; x < W; x += 16) px(g, '#2a1c32', x + 3, y + 8, 2, 2);
    for (let i = 0; i < 3; i++) {
      const x = 40 + i * 170;
      px(g, '#3a2a1a', x, 50, 52, 80); px(g, '#0a1030', x + 4, 54, 44, 72);
      px(g, '#3a2a1a', x + 24, 54, 4, 72); px(g, '#3a2a1a', x + 4, 88, 44, 4);
      px(g, '#d8dcff', x + 32, 62, 8, 8); px(g, '#ffffff', x + 10, 60, 1, 1); px(g, '#ffffff', x + 16, 100, 1, 1);
      const px2 = x + 100;
      px(g, '#8a6a1a', px2, 70, 30, 36); px(g, '#2a2018', px2 + 3, 73, 24, 30);
      px(g, '#d8c860', px2 + 8, 78, 14, 12); px(g, '#0b0b0b', px2 + 10, 81, 3, 3); px(g, '#0b0b0b', px2 + 17, 81, 3, 3);
      px(g, '#ffffff', px2 + 10, 86, 10, 2);
    }
    px(g, '#140c18', 0, 200, W, H - 200);
    L.near = c;
  }
  _bg[world] = L;
  return L;
}

// ---------- El hámster del canal (logo e icono) ----------
function drawHamsterAvatar(g, opts) {
  const o = opts || {};
  const F = ['#9a6234', '#8f5a2f', '#a56a3a'], F2 = '#6e4220', CH = '#c4935e';
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const inHead = ((x - 16) / 11.5) ** 2 + ((y - 14) / 11) ** 2 <= 1;
      const inEarL = ((x - 7) ** 2 + (y - 5) ** 2) <= 9;
      const inEarR = ((x - 25) ** 2 + (y - 5) ** 2) <= 9;
      const inChL = ((x - 9) / 6) ** 2 + ((y - 18) / 5) ** 2 <= 1;
      const inChR = ((x - 23) / 6) ** 2 + ((y - 18) / 5) ** 2 <= 1;
      const inBody = y >= 24 && Math.abs(x - 16) <= 6 + (y - 24) * 1.3;
      if (inBody) {
        let c = '#2a2a30';
        if (Math.abs(x - 16) < (y - 23) * 0.7) c = '#f0f0f0';
        if (Math.abs(x - 16) <= 1 && y >= 25) c = y === 25 ? '#1f7a34' : '#2f9e44';
        px(g, c, x, y);
      }
      if (inEarL || inEarR) px(g, F2, x, y);
      if (inHead) px(g, (x + y) % 7 === 0 ? F[1] : y > 20 ? F[1] : F[Math.floor(hash2(x, y) * 3)], x, y);
      if ((inChL || inChR) && inHead) px(g, CH, x, y);
    }
  }
  px(g, '#d39a8a', 6, 4, 2, 2); px(g, '#d39a8a', 24, 4, 2, 2);
  // ojos rojos brillantes
  if (o.glow !== false) {
    g.fillStyle = 'rgba(255,40,40,0.35)';
    g.fillRect(7, 8, 8, 6); g.fillRect(17, 8, 8, 6);
  }
  px(g, '#3a0000', 9, 10, 4, 3); px(g, '#3a0000', 19, 10, 4, 3);
  px(g, '#ff2020', 9, 10, 4, 2); px(g, '#ff2020', 19, 10, 4, 2);
  px(g, '#ffd0d0', 10, 10, 2, 1); px(g, '#ffd0d0', 20, 10, 2, 1);
  px(g, F2, 8, 8, 5, 1); px(g, F2, 19, 8, 5, 1);
  // nariz, boca y dientes
  px(g, '#5a2a20', 15, 15, 2, 1);
  px(g, '#4a2412', 13, 17, 6, 1); px(g, '#4a2412', 12, 16, 1, 1); px(g, '#4a2412', 19, 16, 1, 1);
  px(g, '#ffffff', 14, 18, 4, 3); px(g, '#bdbdbd', 16, 18, 1, 3);
}

function hamsterCanvas(size, withBg) {
  const [c, g] = mkCanvas(size, size);
  const [s, sg] = mkCanvas(32, 32);
  drawHamsterAvatar(sg);
  if (withBg) {
    g.fillStyle = '#121212'; g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3ddc5a'; g.lineWidth = size * 0.05;
    g.beginPath(); g.arc(size / 2, size / 2, size / 2 - g.lineWidth / 2, 0, Math.PI * 2); g.stroke();
    g.drawImage(s, size * 0.12, size * 0.1, size * 0.76, size * 0.76);
  } else {
    g.drawImage(s, 0, 0, size, size);
  }
  return c;
}
