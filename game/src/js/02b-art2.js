// Arte extra: fondos de los mundos nuevos, iconos de la Arena Brawl y enemigos nuevos (vista 2D clásica).

function bgLayersExtra(world, W, H) {
  const L = {};
  const R = Math.round;
  let [c, g] = mkCanvas(W, H);
  if (world === 4) {
    for (let i = 0; i < 3; i++) {
      const cx = 70 + i * 175, base = 172, hgt = 52 + (i % 2) * 26;
      for (let y = 0; y < hgt; y += 4) {
        const hw = R((hgt - y) * 1.15);
        px(g, i % 2 ? '#e2ae66' : '#d39e58', cx - hw, base - y - 4, hw * 2, 4);
        px(g, '#b8844a', cx, base - y - 4, hw, 4);
      }
    }
    for (let x = 0; x < W; x += 4) {
      const h = R(168 + Math.sin(x * 0.0123) * 10 + Math.sin(x * 0.049) * 5);
      px(g, '#f2c47c', x, h, 4, H - h);
    }
    L.far = c;
    [c, g] = mkCanvas(W, H);
    for (let x = 0; x < W; x += 4) {
      const h = R(196 + Math.sin(x * 0.0245 + 1) * 9 + Math.sin(x * 0.07) * 3);
      px(g, '#e3ad62', x, h, 4, H - h);
    }
    for (let i = 0; i < 5; i++) {
      const x = 40 + i * 104, b = 200;
      px(g, '#7a8a3a', x, b - 34, 8, 34); px(g, '#7a8a3a', x - 8, b - 24, 8, 4); px(g, '#7a8a3a', x - 8, b - 34, 4, 10);
      px(g, '#7a8a3a', x + 8, b - 20, 8, 4); px(g, '#7a8a3a', x + 12, b - 30, 4, 10);
    }
    L.near = c;
  } else if (world === 5) {
    for (let i = 0; i < 5; i++) {
      const cx = 30 + i * 112, base = 190, hgt = 70 + (i % 3) * 22;
      for (let y = 0; y < hgt; y += 4) {
        const hw = R((hgt - y) * 0.95);
        const snowy = y > hgt - 22;
        px(g, snowy ? '#f4f8ff' : i % 2 ? '#8eaacc' : '#7c98bc', cx - hw, base - y - 4, hw * 2, 4);
      }
    }
    px(g, '#dce8f6', 0, 186, W, H - 186);
    L.far = c;
    [c, g] = mkCanvas(W, H);
    for (let i = 0; i < 8; i++) {
      const x = 20 + i * 64 + R(hash2(i, 3) * 20), b = 206;
      px(g, '#5a3a2a', x + 6, b - 10, 4, 10);
      for (let k = 0; k < 4; k++) {
        const w = 18 - k * 4, y = b - 14 - k * 9;
        px(g, '#2e5a6a', x + 8 - w / 2, y, w, 9);
        px(g, '#f4f8ff', x + 8 - w / 2, y, w, 2);
      }
    }
    px(g, '#eef4fc', 0, 204, W, H - 204);
    L.near = c;
  } else {
    px(g, '#3a2a6a', 0, 120, W, H - 120);
    for (let row = 0; row < 6; row++) {
      for (let x = 0; x < W; x += 6) {
        const h = hash2(x, row * 7);
        px(g, h < 0.25 ? '#ff6a6a' : h < 0.5 ? '#ffd23f' : h < 0.75 ? '#7ad0ff' : '#ffffff', x + 1, 128 + row * 10, 3, 4);
      }
      px(g, '#2a1e52', 0, 134 + row * 10, W, 4);
    }
    for (let i = 0; i < 4; i++) {
      const x = 50 + i * 128;
      px(g, '#555a6a', x, 40, 4, 84); px(g, '#fff6c0', x - 10, 30, 24, 10); px(g, '#ffffff', x - 8, 32, 20, 6);
    }
    px(g, '#4a2a8a', 0, 186, W, H - 186);
    L.far = c;
    [c, g] = mkCanvas(W, H);
    for (let x = 0; x < W; x += 64) {
      px(g, '#2a6fd6', x, 190, 60, 16); px(g, '#1f55a8', x, 202, 60, 4);
      for (let k = 0; k < 3; k++) px(g, '#ffd23f', x + 10 + k * 18, 194, 6, 6);
    }
    for (let i = 0; i < 3; i++) {
      const x = 90 + i * 170;
      px(g, '#8a5a2a', x, 120, 6, 72);
      for (let k = -2; k <= 2; k++) px(g, '#2f9a3a', x + 3 + k * 10, 112 + Math.abs(k) * 6, 12, 6);
    }
    L.near = c;
  }
  return L;
}

const SKY = {
  1: ['#58b0ff', '#cdefff'], 2: ['#100c16', '#221a2c'], 3: ['#140a1c', '#2a1638'],
  4: ['#ff9a4a', '#ffe0a0'], 5: ['#7ab0e8', '#e8f4ff'], 6: ['#3a7aff', '#a8dcff'],
};

Object.assign(ICONS, {
  gem: mapCanvas([
    '....##....', '...#pp#...', '..#pwpp#..', '.#pwpppp#.', '#ppppppqq#',
    '#pppppqqq#', '.#ppppqq#.', '..#ppqq#..', '...#pq#...', '....##....',
  ], { '#': '#3a0a6a', p: '#b44dff', w: '#f0d8ff', q: '#7a1ec8' }),
  cube: mapCanvas([
    '##########', '#gggggggg#', '#gwwggggg#', '#gggggygg#', '#ggggyygg#',
    '#gggyyygg#', '#ggyyyggg#', '#gggyyggg#', '#gggygggg#', '##########',
  ], { '#': '#0f5a1e', g: '#2fd34a', w: '#b8ffc4', y: '#fff36a' }),
  trophy: mapCanvas([
    '..########..', '#.#yyyyyy#.#', '#y#ywyyyy#y#', '#y#ywyyyy#y#', '.#yyyyyyyy#.', '..#yyyyyy#..',
    '...#yyyy#...', '....#yy#....', '.....##.....', '....#yy#....', '...######...', '..#dddddd#..',
  ], { '#': '#6a4400', y: '#ffcc33', w: '#fff3b0', d: '#c0861a' }),
  bolt: mapCanvas([
    '...###', '..#yy#', '.#yy#.', '#yyyy#', '.#yy#.', '#yy#..', '###...',
  ], { '#': '#6a4a00', y: '#ffe23f' }),
});

const RARITIES = [
  { name: 'RARA', color: '#5ee06a' },
  { name: 'SÚPER RARA', color: '#3d8bff' },
  { name: 'ÉPICA', color: '#b44dff' },
  { name: 'MÍTICA', color: '#ff3b5c' },
  { name: 'LEGENDARIA', color: '#ffd23f' },
];

function dropIcon(color, size) {
  return sprite('drop' + color + size, size, size, (g) => {
    const c = size / 2, R1 = size * 0.48, R2 = size * 0.22;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R2 : R1;
      g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    g.closePath();
    g.fillStyle = color; g.fill();
    g.lineWidth = Math.max(1, size / 18); g.strokeStyle = '#000'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath(); g.arc(c - size * 0.08, c - size * 0.1, size * 0.09, 0, Math.PI * 2); g.fill();
  });
}

// ---------- Enemigos nuevos (vista 2D clásica) ----------
function palFrame(key, pal, f, arms) {
  return sprite(key + f, 16, 24, (g) => {
    drawKikin(g, pal, Object.assign({ noArms: !!arms }, f ? { ll: 2 } : { rl: 2 }));
    if (arms) { px(g, pal.shirt2, 9, 10, 6, 2); px(g, pal.skin2, 14, 10, 2, 2); px(g, pal.shirt, 9, 8, 6, 2); px(g, pal.skin, 14, 8, 2, 2); }
  });
}

const EXTRA_SPR = {
  momia: (f) => palFrame('momia', SKIN_PAL.momia, f, true),
  yeti: (f) => palFrame('yeti', SKIN_PAL.yeti, f, true),
  robot: (f) => palFrame('robotE', SKIN_PAL.robot, f, false),
  escorpion: (f) => sprite('scorp' + f, 16, 9, (g) => {
    px(g, '#8a3a1e', 3, 5, 9, 3); px(g, '#a8482a', 4, 4, 7, 2);
    px(g, '#8a3a1e', 1, 2, 3, 3); px(g, '#8a3a1e', 0, 1, 2, 2);
    px(g, '#a8482a', 11, 2 - f, 2, 4); px(g, '#a8482a', 13, 0 - f, 2, 3); px(g, '#ffd23f', 14, 0, 2, 1);
    for (let i = 0; i < 3; i++) px(g, '#5a2410', 4 + i * 3, 8, 1, 1);
    px(g, '#ff3030', 2, 3);
  }),
  buitre: (f) => sprite('vult' + f, 16, 10, (g) => {
    px(g, '#5a3a2a', 5, 3, 7, 4); px(g, '#e8d8c8', 11, 2, 3, 2); px(g, '#ffb02a', 14, 3, 2, 1); px(g, '#111', 12, 2);
    if (f) { px(g, '#3a2418', 0, 0, 6, 3); px(g, '#3a2418', 9, 0, 4, 3); } else { px(g, '#3a2418', 0, 5, 6, 3); px(g, '#3a2418', 9, 6, 4, 3); }
  }),
  muneco: () => sprite('snowman', 14, 22, (g) => {
    px(g, '#ffffff', 2, 12, 10, 10); px(g, '#e8f0fa', 2, 19, 10, 3);
    px(g, '#ffffff', 3, 5, 8, 8); px(g, '#ffffff', 4, 0, 6, 6);
    px(g, '#111', 5, 2); px(g, '#111', 8, 2); px(g, '#ff8a1a', 9, 3, 3, 1);
    px(g, '#111', 6, 8); px(g, '#111', 6, 11); px(g, '#6a4a2a', 0, 8, 3, 1); px(g, '#6a4a2a', 11, 8, 3, 1);
    px(g, '#c43a3a', 3, 5, 8, 1);
  }),
  pinguino: (f) => sprite('ping' + f, 12, 12, (g) => {
    px(g, '#1c1c2a', 2, 0, 8, 11); px(g, '#ffffff', 4, 3, 5, 7); px(g, '#ffffff', 5, 1, 1, 1); px(g, '#ffffff', 8, 1, 1, 1);
    px(g, '#ffb02a', 9, 3, 3, 1); px(g, '#ffb02a', 2 + f, 11, 3, 1); px(g, '#ffb02a', 7 - f, 11, 3, 1);
    px(g, '#1c1c2a', 0, 4 + f, 2, 4);
  }),
  torreta: () => sprite('turret', 14, 14, (g) => {
    px(g, '#3a424e', 1, 9, 12, 5); px(g, '#5a6270', 3, 3, 8, 7); px(g, '#ff3030', 5, 5, 2, 2); px(g, '#2a2f3a', 10, 5, 4, 2);
  }),
  dron: (f) => sprite('drone' + f, 14, 8, (g) => {
    px(g, '#5a6270', 3, 3, 8, 4); px(g, '#ff3030', 6, 4, 2, 2);
    px(g, '#aab', f ? 0 : 1, 1, 4, 1); px(g, '#aab', f ? 10 : 9, 1, 4, 1); px(g, '#3a424e', 2, 2, 1, 2); px(g, '#3a424e', 11, 2, 1, 2);
  }),
  fantasma: () => sprite('ghost', 12, 14, (g) => {
    px(g, 'rgba(240,245,255,0.9)', 1, 1, 10, 11); px(g, 'rgba(240,245,255,0.9)', 2, 0, 8, 1);
    for (let i = 0; i < 4; i++) px(g, 'rgba(240,245,255,0.9)', 1 + i * 3, 12, 2, 2);
    px(g, '#1a1a2a', 3, 4, 2, 3); px(g, '#1a1a2a', 7, 4, 2, 3); px(g, '#1a1a2a', 5, 8, 2, 2);
  }),
  carambano: () => sprite('icicle', 8, 14, (g) => {
    for (let y = 0; y < 14; y++) { const w = Math.max(1, 8 - Math.floor(y / 2)); px(g, y % 3 ? '#bfeaff' : '#e8faff', 4 - w / 2, y, w, 1); }
  }),
};

// ---------- Referencias: Minecraft, Brawl Stars y el mod Verity ----------
SKIN_PAL.minero = { skin: '#a3abb6', skin2: '#858d99', ear: '#e0a3ad', hair: '#3a2614', hair2: '#2a1a0c', shirt: '#2aa8b8', shirt2: '#1f8a98', pants: '#3a4aa8', pants2: '#2c3a8a', shoes: '#5a5a5a', eye: '#3a2a6a', eyeW: '#ffffff', mouth: '#8a5a44', feature: 'minero' };
T.TNT = 19;
SOLID[T.TNT] = 1;

function chestSprite(open) {
  return sprite('chest' + (open ? 1 : 0), 16, 14, (g) => {
    px(g, '#3a2410', 0, 4, 16, 10); px(g, '#a8743a', 1, 5, 14, 8); px(g, '#8a5a2a', 1, 9, 14, 1);
    if (open) { px(g, '#3a2410', 0, 0, 16, 3); px(g, '#c8904a', 1, 1, 14, 1); px(g, '#ffd23f', 3, 5, 10, 2); }
    else { px(g, '#3a2410', 0, 3, 16, 3); px(g, '#c8904a', 1, 4, 14, 1); }
    px(g, '#d8d8e0', 7, 6, 2, 3); px(g, '#555', 7, 8, 2, 1);
  });
}

function noteSprite() {
  return sprite('note', 10, 12, (g) => {
    px(g, '#5a4a2a', 0, 0, 10, 12); px(g, '#f4ecd0', 1, 1, 8, 10);
    for (let y = 3; y < 10; y += 2) px(g, '#8a7a5a', 2, y, 6, 1);
    px(g, '#d8c860', 6, 8, 2, 2); px(g, '#1a1a1a', 6, 8, 1, 1);
  });
}

// Pines (como los emotes de Brawl Stars) para mostrar encima de Kikin.
const PINS = ['feliz', 'risa', 'enojado', 'triste', 'gg', 'verity'];
function drawPin(g, id, x, y, r) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#000000'; g.lineWidth = r * 0.12;
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-r * 0.25, r * 0.92); g.lineTo(0, r * 1.35); g.lineTo(r * 0.25, r * 0.92); g.fill(); g.stroke();
  const face = { feliz: '#ffd23f', risa: '#ffd23f', enojado: '#ff4a3a', triste: '#6ab0ff', verity: '#d8c860' }[id];
  if (id === 'gg') {
    g.fillStyle = '#3ddc5a'; g.font = 'bold ' + Math.round(r * 0.95) + 'px "Trebuchet MS", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = r * 0.14; g.strokeText('GG', 0, r * 0.06); g.fillText('GG', 0, r * 0.06);
    g.restore();
    return;
  }
  g.fillStyle = face; g.beginPath(); g.arc(0, 0, r * 0.78, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#1a1a1a';
  const eye = (ex, ey, w, h) => g.fillRect(ex - w / 2, ey - h / 2, w, h);
  if (id === 'verity') {
    eye(-r * 0.28, -r * 0.18, r * 0.24, r * 0.26); eye(r * 0.28, -r * 0.22, r * 0.24, r * 0.32);
    g.fillRect(-r * 0.5, r * 0.12, r, r * 0.3); g.fillStyle = '#ffffff'; g.fillRect(-r * 0.42, r * 0.16, r * 0.84, r * 0.2);
  } else if (id === 'risa') {
    g.lineWidth = r * 0.1; g.beginPath(); g.moveTo(-r * 0.42, -r * 0.2); g.lineTo(-r * 0.2, -r * 0.1); g.lineTo(-r * 0.42, 0); g.stroke();
    g.beginPath(); g.moveTo(r * 0.42, -r * 0.2); g.lineTo(r * 0.2, -r * 0.1); g.lineTo(r * 0.42, 0); g.stroke();
    g.beginPath(); g.arc(0, r * 0.12, r * 0.4, 0, Math.PI); g.fill();
    g.fillStyle = '#6ab0ff'; eye(-r * 0.55, r * 0.05, r * 0.14, r * 0.3); eye(r * 0.55, r * 0.05, r * 0.14, r * 0.3);
  } else {
    eye(-r * 0.28, -r * 0.16, r * 0.16, r * 0.22); eye(r * 0.28, -r * 0.16, r * 0.16, r * 0.22);
    g.lineWidth = r * 0.1; g.beginPath();
    if (id === 'feliz') g.arc(0, r * 0.05, r * 0.38, 0.15 * Math.PI, 0.85 * Math.PI);
    else g.arc(0, r * 0.55, r * 0.32, 1.15 * Math.PI, 1.85 * Math.PI);
    g.stroke();
    if (id === 'enojado') { g.beginPath(); g.moveTo(-r * 0.45, -r * 0.42); g.lineTo(-r * 0.12, -r * 0.3); g.moveTo(r * 0.45, -r * 0.42); g.lineTo(r * 0.12, -r * 0.3); g.stroke(); }
    if (id === 'triste') { g.fillStyle = '#ffffff'; eye(-r * 0.3, r * 0.12, r * 0.1, r * 0.2); }
  }
  g.restore();
}
