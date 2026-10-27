// Vista 2.5D: el mundo y los personajes se dibujan en 3D con three.js, pero se juega en 2D.
// Coordenadas: 1 unidad = 1 bloque. x hacia la derecha, y hacia arriba, z hacia la cámara.

const CUBE_T = new Uint8Array(32);
[T.GROUND, T.ALT, T.BREAK, T.USED, T.DOOR, T.SLIME, T.ICE, T.CACTUS, T.BONUS, T.POWER, T.PAD, T.TNT].forEach((t) => { CUBE_T[t] = 1; });

const ENV = {
  1: { sky: ['#58b0ff', '#cdefff'], hemi: [0xcfe8ff, 0x6a8a4a, 2.1], sun: [0xfff2d8, 2.4], fog: [0xcdefff, 55, 130], outdoor: true },
  2: { sky: ['#0a0810', '#1a1424'], hemi: [0x8a7aaa, 0x2a2030, 1.15], sun: [0x8a7aaa, 0.35], fog: [0x0c0a12, 26, 60], wall: 'a0' },
  3: { sky: ['#0e0716', '#241430'], hemi: [0xb09ad0, 0x302030, 1.25], sun: [0x8a9ac8, 0.55], fog: [0x140a1c, 26, 60], wall: 'g0' },
  4: { sky: ['#ff9a4a', '#ffe0a0'], hemi: [0xffe4b8, 0xa07040, 2.1], sun: [0xffd8a0, 2.8], fog: [0xffdca0, 55, 130], outdoor: true },
  5: { sky: ['#6aa4e4', '#eef6ff'], hemi: [0xeef6ff, 0x8aa0c0, 2.2], sun: [0xffffff, 2.2], fog: [0xe8f2ff, 50, 120], outdoor: true },
  6: { sky: ['#3a7aff', '#b0e0ff'], hemi: [0xffffff, 0x9a7a5a, 2.2], sun: [0xfff4e0, 2.7], fog: [0xb0e0ff, 55, 130], outdoor: true },
};

const R3D = {
  active: false, ok: false,
  CW: 16, DEPTH: 3,
  views: new Map(), chunks: new Map(), atlases: {}, texCache: {}, matCache: {}, geoCache: {}, colCache: {}, humTex: {},
  L: null, H: 18, env: 0, W: 1, Hpx: 1, flames: [], dirtySet: new Set(),

  init(canvas) {
    if (!window.THREE) return false;
    let r;
    try {
      r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
      if (!r.getContext()) return false;
    } catch (e) { return false; }
    this.renderer = r;
    this.canvas = canvas;
    this.quality = 0;
    this.applyQuality();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 2, 0.5, 300);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 2);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.4);
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.points = [];
    for (let i = 0; i < 5; i++) { const l = new THREE.PointLight(0xffaa55, 0, 11, 1); this.scene.add(l); this.points.push(l); }
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.back = new THREE.Group(); this.scene.add(this.back);
    this.dyn = new THREE.Group(); this.scene.add(this.dyn);
    this.partMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 800);
    this.partMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.partMesh.setColorAt(0, new THREE.Color());
    this.partMesh.frustumCulled = false;
    this.scene.add(this.partMesh);
    this.ringPool = [];
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.visible = false; this.scene.add(m); this.ringPool.push(m);
    }
    this.ghostPool = [];
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.4, 0.35), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
      m.visible = false; this.scene.add(m); this.ghostPool.push(m);
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(600 * 3), 3));
    this.weather = new THREE.Points(wg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false }));
    this.weather.frustumCulled = false; this.weather.visible = false;
    this.scene.add(this.weather);
    this.weatherInit = false;
    this.gasMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x46dc5a, transparent: true, opacity: 0.32, depthWrite: false }));
    this.gasMesh.visible = false; this.scene.add(this.gasMesh);
    this.gasPuffs = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), this.gasMesh.material);
      m.visible = false; this.scene.add(m); this.gasPuffs.push(m);
    }
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3(); this._e = new THREE.Euler();
    this.lavaCanvas = mkCanvas(16, 16); this.bonCanvas = mkCanvas(16, 16); this.powCanvas = mkCanvas(16, 16);
    this.lavaTex = this.tex(this.lavaCanvas[0]); this.bonTex = this.tex(this.bonCanvas[0]); this.powTex = this.tex(this.powCanvas[0]);
    this.lavaMat = new THREE.MeshBasicMaterial({ map: this.lavaTex });
    this.bonMat = new THREE.MeshLambertMaterial({ map: this.bonTex, emissive: 0x2a1a00 });
    this.powMat = new THREE.MeshLambertMaterial({ map: this.powTex, emissive: 0x2a0a00 });
    this.decoMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.glassMat = new THREE.MeshLambertMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.35, depthWrite: false });
    this.ok = true;
    return true;
  },

  // Calidad: 0 alta, 1 media, 2 baja (resolución de la vista 2.5D).
  applyQuality() {
    if (!this.renderer) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, [1.25, 1, 0.72][this.quality]));
  },

  resize(cssW, cssH, overlayW, overlayH) {
    if (!this.ok) return;
    this.renderer.setSize(cssW, cssH, false);
    this.camera.aspect = cssW / cssH;
    this.camera.updateProjectionMatrix();
    this.W = overlayW; this.Hpx = overlayH;
  },

  // ---------- Utilidades ----------
  tex(canvas, key, repeat) {
    if (key && this.texCache[key]) return this.texCache[key];
    const t = new THREE.CanvasTexture(canvas);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    if (key) this.texCache[key] = t;
    return t;
  },
  col(s) {
    let c = this.colCache[s];
    if (c) return c;
    c = new THREE.Color();
    const m = /^rgba?\(([^)]+)\)$/.exec(s);
    if (m) { const p = m[1].split(',').map(Number); c.setRGB(p[0] / 255, p[1] / 255, p[2] / 255, THREE.SRGBColorSpace); }
    else c.set(s);
    this.colCache[s] = c;
    return c;
  },
  geo(key, make) { return this.geoCache[key] || (this.geoCache[key] = make()); },
  box(w, h, d) { return this.geo('b' + w + ',' + h + ',' + d, () => new THREE.BoxGeometry(w, h, d)); },
  lam(color, extra) {
    const key = 'l' + color + JSON.stringify(extra || {});
    return this.matCache[key] || (this.matCache[key] = new THREE.MeshLambertMaterial(Object.assign({ color }, extra || {})));
  },
  bas(color, extra) {
    const key = 'b' + color + JSON.stringify(extra || {});
    return this.matCache[key] || (this.matCache[key] = new THREE.MeshBasicMaterial(Object.assign({ color }, extra || {})));
  },
  mesh(g, m, x, y, z) { const o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); return o; },
  wx(px) { return px / TILE; },
  wy(py) { return this.H - py / TILE; },

  atlas(world) {
    if (this.atlases[world]) return this.atlases[world];
    const A = tileAtlas(world);
    const keys = ['g0', 'g1', 'g2', 'gt0', 'gt1', 'gt2', 'top0', 'top1', 'top2', 'a0', 'a1', 'brk', 'used', 'door', 'slime', 'ice', 'qsand', 'cactus', 'pad', 'crate', 'bush', 'planks', 'glass', 'tnt', 'tnttop'];
    const [c, g] = mkCanvas(128, 128);
    const map = {};
    const e = 0.15 / 128;
    keys.forEach((k, i) => {
      const x = (i % 8) * 16, y = Math.floor(i / 8) * 16;
      if (k === 'planks') g.drawImage(A.plat, 0, 0, 16, 5, x, y, 16, 16);
      else g.drawImage(A[k], x, y);
      map[k] = [x / 128 + e, 1 - (y + 16) / 128 + e, (x + 16) / 128 - e, 1 - y / 128 - e];
    });
    const tex = this.tex(c);
    const res = {
      map, tex,
      mat: new THREE.MeshLambertMaterial({ map: tex, vertexColors: true }),
      bushMat: new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide }),
    };
    this.atlases[world] = res;
    return res;
  },

  // ---------- Nivel ----------
  setLevel(L) {
    if (!this.ok) return;
    this.clearLevel();
    this.L = L; this.H = L.h;
    this.world = L.world;
    this.groundY = this.findGroundY(L);
    this.setEnv(L.endless ? Endless.themeAt(0) : L.world, true);
  },

  clearLevel() {
    for (const [, ch] of this.chunks) this.disposeChunk(ch);
    this.chunks.clear();
    for (const [, v] of this.views) { this.dyn.remove(v.obj); if (v.shadow) this.dyn.remove(v.shadow); }
    this.views.clear();
    while (this.back.children.length) { const o = this.back.children.pop(); if (o.geometry && o.userData.own) o.geometry.dispose(); }
    this.flames = [];
    this.dirtySet.clear();
  },

  disposeChunk(ch) {
    this.root.remove(ch.group);
    ch.group.traverse((o) => { if (o.isMesh && o.userData.own) o.geometry.dispose(); });
    for (const f of ch.flames) { const i = this.flames.indexOf(f); if (i >= 0) this.flames.splice(i, 1); }
  },

  findGroundY(L) {
    const counts = {};
    for (let x = 0; x < L.w; x += 2) {
      for (let y = 4; y < L.h; y++) if (SOLID[L.get(x, y)] && !SOLID[L.get(x, y - 1)]) { counts[y] = (counts[y] || 0) + 1; break; }
    }
    let best = L.h - 3, n = -1;
    for (const y in counts) if (counts[y] > n) { n = counts[y]; best = +y; }
    return L.h - best;
  },

  setEnv(world, rebuildBack) {
    const E = ENV[world] || ENV[1];
    this.env = world;
    const night = Game.mods.has('noche');
    const [c, g] = mkCanvas(2, 256);
    const gr = g.createLinearGradient(0, 0, 0, 256);
    const sky = night ? ['#040818', '#1a2a50'] : E.sky;
    gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]);
    g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
    const bg = new THREE.CanvasTexture(c); bg.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = bg;
    const k = night ? 0.28 : 1;
    this.hemi.color.setHex(E.hemi[0]); this.hemi.groundColor.setHex(E.hemi[1]); this.hemi.intensity = E.hemi[2] * k;
    this.sun.color.setHex(night ? 0x8aa0ff : E.sun[0]); this.sun.intensity = E.sun[1] * (night ? 0.35 : 1);
    this.baseHemi = this.hemi.intensity;
    this.scene.fog = new THREE.Fog(night ? 0x0a1028 : E.fog[0], E.fog[1], E.fog[2]);
    this.dark = !E.outdoor || night;
    if (rebuildBack || this.backWorld !== world) this.buildBackdrop(world, night);
  },

  buildBackdrop(world, night) {
    this.backWorld = world;
    while (this.back.children.length) this.back.children.pop();
    const E = ENV[world] || ENV[1];
    const L = this.L;
    const gy = this.groundY - 1.5;
    if (E.outdoor) {
      const A = tileAtlas(world);
      const t = this.tex(A.top0, 'terrain' + world, true).clone();
      t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
      const w = (L ? L.w : 200) + 120;
      t.repeat.set(w, 44);
      const plane = this.mesh(new THREE.PlaneGeometry(w, 44), new THREE.MeshLambertMaterial({ map: t, color: 0xdddddd }));
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(w / 2 - 60, gy, -2.6 - 22);
      plane.userData.own = true;
      this.back.add(plane);
      this.back.add(this.buildProps(world, gy));
      const layers = bgLayers(world);
      this.farPlanes = [];
      [[layers.far, -82, 0.004, 1.0, 30, 54], [layers.near, -62, 0.007, 0.9, 22, 40]].forEach(([img, z, par, shade, hgt, tile]) => {
        if (!img) return;
        const tx = this.tex(img, 'bg' + world + z, true);
        const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: 0.05, fog: false, color: new THREE.Color(shade, shade, shade) });
        const pm = this.mesh(new THREE.PlaneGeometry(300, hgt), mat);
        tx.repeat.set(300 / tile, 1);
        pm.position.set(0, gy - 4 + hgt / 2, z); pm.userData = { own: true, par, tex: tx };
        this.back.add(pm); this.farPlanes.push(pm);
      });
      const sun = this.mesh(this.box(4, 4, 0.2), this.bas(night ? 0xeef2ff : world === 4 ? 0xfff2a0 : 0xfff6c0, { fog: false }));
      sun.position.set(0, gy + 26, -90); sun.userData = { follow: 0.85 };
      this.back.add(sun);
      if (night) this.back.add(this.buildStars(gy));
    } else {
      this.farPlanes = [];
    }
  },

  buildStars(gy) {
    const g = new THREE.BufferGeometry();
    const n = 260, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = rand(-130, 130); a[i * 3 + 1] = gy + rand(6, 60); a[i * 3 + 2] = -95; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, fog: false }));
    p.userData = { follow: 1, own: true };
    return p;
  },

  // Decoración del fondo (árboles, cactus, pinos, cajas...) en una sola malla.
  buildProps(world, gy) {
    const b = this.bucket();
    const L = this.L;
    const w = L ? L.w : 200;
    const rnd = mulberry32(world * 977 + w);
    const C = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
    for (let x = -30; x < w + 30; x += 2 + rnd() * 3.5) {
      const z = -4.5 - rnd() * 13, s = 0.8 + rnd() * 0.7;
      const kind = rnd();
      if (world === 1) {
        if (kind < 0.55) {
          this.boxC(b, x - 0.2 * s, gy, z - 0.2 * s, x + 0.2 * s, gy + 1.8 * s, z + 0.2 * s, C(0x6a4a2a));
          this.boxC(b, x - 0.9 * s, gy + 1.5 * s, z - 0.9 * s, x + 0.9 * s, gy + 2.9 * s, z + 0.9 * s, C(kind < 0.3 ? 0x3e8a36 : 0x4f9e42));
          this.boxC(b, x - 0.5 * s, gy + 2.9 * s, z - 0.5 * s, x + 0.5 * s, gy + 3.5 * s, z + 0.5 * s, C(0x5ab84a));
        } else if (kind < 0.85) this.boxC(b, x - 0.5 * s, gy, z - 0.4 * s, x + 0.5 * s, gy + 0.6 * s, z + 0.4 * s, C(0x3f9a3a));
        else this.boxC(b, x - 0.12, gy, z, x + 0.12, gy + 0.3, z + 0.24, C(choice([0xff5a7a, 0xffe14a, 0xffffff])));
      } else if (world === 4) {
        if (kind < 0.4) {
          this.boxC(b, x - 0.25 * s, gy, z - 0.25 * s, x + 0.25 * s, gy + 2 * s, z + 0.25 * s, C(0x4a9a3a));
          this.boxC(b, x - 0.8 * s, gy + 0.8 * s, z - 0.15 * s, x - 0.25 * s, gy + 1.1 * s, z + 0.15 * s, C(0x4a9a3a));
          this.boxC(b, x - 0.8 * s, gy + 1.1 * s, z - 0.15 * s, x - 0.5 * s, gy + 1.6 * s, z + 0.15 * s, C(0x4a9a3a));
          this.boxC(b, x + 0.25 * s, gy + 1.2 * s, z - 0.15 * s, x + 0.7 * s, gy + 1.45 * s, z + 0.15 * s, C(0x4a9a3a));
        } else if (kind < 0.75) this.boxC(b, x - 0.6 * s, gy, z - 0.5 * s, x + 0.6 * s, gy + 0.5 * s, z + 0.5 * s, C(0xc89a5a));
        else this.boxC(b, x - 0.3, gy, z - 0.1, x + 0.3, gy + 0.12, z + 0.1, C(0xf0ead8));
      } else if (world === 5) {
        if (kind < 0.6) {
          this.boxC(b, x - 0.15 * s, gy, z - 0.15 * s, x + 0.15 * s, gy + 0.6 * s, z + 0.15 * s, C(0x5a3a2a));
          for (let k = 0; k < 3; k++) {
            const r = (1.0 - k * 0.28) * s, y0 = gy + (0.5 + k * 0.8) * s;
            this.boxC(b, x - r, y0, z - r, x + r, y0 + 0.8 * s, z + r, C(0x2e5a5a));
            this.boxC(b, x - r * 0.9, y0 + 0.65 * s, z - r * 0.9, x + r * 0.9, y0 + 0.8 * s, z + r * 0.9, C(0xf4f8ff));
          }
        } else if (kind < 0.85) this.boxC(b, x - 0.6 * s, gy, z - 0.5 * s, x + 0.6 * s, gy + 0.45 * s, z + 0.5 * s, C(0xf4f8ff));
        else this.boxC(b, x - 0.2, gy, z - 0.2, x + 0.2, gy + 1.0 * s, z + 0.2, C(0x9fe0ff));
      } else if (world === 6) {
        if (kind < 0.3) this.boxC(b, x - 0.5, gy, z - 0.5, x + 0.5, gy + 1, z + 0.5, C(0xb07a3e));
        else if (kind < 0.55) this.boxC(b, x - 0.7 * s, gy, z - 0.5 * s, x + 0.7 * s, gy + 0.8 * s, z + 0.5 * s, C(0x3fb84a));
        else if (kind < 0.75) {
          this.boxC(b, x - 0.15, gy, z - 0.15, x + 0.15, gy + 3, z + 0.15, C(0x8a5a2a));
          for (const [dx, dz] of [[-0.9, 0], [0.9, 0], [0, -0.9], [0, 0.9]]) this.boxC(b, x + dx * 0.5 - 0.5, gy + 2.8, z + dz * 0.5 - 0.5, x + dx * 0.5 + 0.5, gy + 3.1, z + dz * 0.5 + 0.5, C(0x2f9a3a));
        } else {
          this.boxC(b, x - 0.06, gy, z - 0.06, x + 0.06, gy + 2.4, z + 0.06, C(0x9aa2ae));
          this.boxC(b, x + 0.06, gy + 1.6, z - 0.04, x + 1.0, gy + 2.3, z + 0.04, C(choice([0xff3b5c, 0x3d8bff, 0xffd23f, 0xb44dff])));
        }
      }
    }
    const m = this.toMesh(b, this.decoMat);
    m.userData.own = true;
    return m;
  },

  bucket() { return { p: [], n: [], uv: [], c: [], i: [], v: 0 }; },
  quad(b, a, bb, c, d, n, uv, shade) {
    b.p.push(a[0], a[1], a[2], bb[0], bb[1], bb[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    for (let k = 0; k < 4; k++) b.n.push(n[0], n[1], n[2]);
    if (uv) b.uv.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]);
    else b.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    if (Array.isArray(shade)) for (let k = 0; k < 4; k++) b.c.push(shade[0], shade[1], shade[2]);
    else for (let k = 0; k < 4; k++) b.c.push(shade, shade, shade);
    b.i.push(b.v, b.v + 1, b.v + 2, b.v, b.v + 2, b.v + 3);
    b.v += 4;
  },
  tri(b, a, c, d, shade) {
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    b.p.push(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    for (let k = 0; k < 3; k++) { b.n.push(nx, ny, nz); b.c.push(shade[0], shade[1], shade[2]); b.uv.push(0, 0); }
    b.i.push(b.v, b.v + 1, b.v + 2);
    b.v += 3;
  },
  boxC(b, x0, y0, z0, x1, y1, z1, rgb) {
    const s = (k) => [rgb[0] * k, rgb[1] * k, rgb[2] * k];
    this.quad(b, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], null, s(0.95));
    this.quad(b, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], null, s(1));
    this.quad(b, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], null, s(0.8));
    this.quad(b, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], null, s(0.8));
    this.quad(b, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], null, s(0.7));
  },
  toMesh(b, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    g.setIndex(b.i);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.userData.own = true;
    return m;
  },

  // Bloque con varias capas de profundidad; solo se dibujan las caras visibles.
  block(b, x, y, h, uv, cull, dark) {
    const D = this.DEPTH, zf = 0.5, y1 = y + h;
    this.quad(b, [x, y, zf], [x + 1, y, zf], [x + 1, y1, zf], [x, y1, zf], [0, 0, 1], uv.front, 0.93 * dark);
    for (let d = 0; d < D; d++) {
      const z0 = zf - d, z1 = zf - d - 1, k = dark * (1 - d * 0.11);
      if (!cull.top) this.quad(b, [x, y1, z0], [x + 1, y1, z0], [x + 1, y1, z1], [x, y1, z1], [0, 1, 0], uv.top, k);
      if (!cull.bottom) this.quad(b, [x, y, z1], [x + 1, y, z1], [x + 1, y, z0], [x, y, z0], [0, -1, 0], uv.bottom, 0.55 * k);
      if (!cull.right) this.quad(b, [x + 1, y, z0], [x + 1, y, z1], [x + 1, y1, z1], [x + 1, y1, z0], [1, 0, 0], uv.side, 0.8 * k);
      if (!cull.left) this.quad(b, [x, y, z1], [x, y, z0], [x, y1, z0], [x, y1, z1], [-1, 0, 0], uv.side, 0.8 * k);
    }
  },

  buildChunk(ci) {
    const L = this.L, CW = this.CW, D = this.DEPTH;
    const x0 = ci * CW, x1 = Math.min(L.w, x0 + CW);
    const group = new THREE.Group();
    const ch = { group, flames: [], ci };
    const buckets = {};
    const B = (key) => buckets[key] || (buckets[key] = this.bucket());
    const cube = (tx, ty) => CUBE_T[L.get(tx, ty)] === 1;
    for (let x = x0; x < x1; x++) {
      const world = L.theme[x] || L.world;
      const AT = this.atlas(world), M = AT.map;
      const E = ENV[world] || ENV[1];
      for (let ty = 0; ty < L.h; ty++) {
        const t = L.get(x, ty);
        const y = L.h - ty - 1;
        const h = hash2(x, ty);
        const v = Math.floor(h * 3);
        const cull = { top: cube(x, ty - 1), bottom: cube(x, ty + 1), left: cube(x - 1, ty), right: cube(x + 1, ty) };
        if (!CUBE_T[t] && E.wall && t !== T.LAVA) {
          this.quad(B('w' + world), [x, y, 0.5 - D], [x + 1, y, 0.5 - D], [x + 1, y + 1, 0.5 - D], [x, y + 1, 0.5 - D], [0, 0, 1], M[E.wall], 0.4 + h * 0.08);
        }
        if (!t) continue;
        switch (t) {
          case T.GROUND: {
            const air = !SOLID[L.get(x, ty - 1)];
            const side = air ? M['gt' + v] : M['g' + v];
            this.block(B('s' + world), x, y, 1, { front: side, side, top: air ? M['top' + v] : M['g' + v], bottom: M['g' + v] }, cull, 1);
            if (air) this.decoTop(B('deco'), world, x, y + 1, h);
            break;
          }
          case T.ALT: case T.BREAK: case T.USED: case T.DOOR: case T.SLIME: case T.ICE: case T.CACTUS: case T.PAD: case T.TNT: {
            const key = { [T.ALT]: 'a' + (v % 2), [T.BREAK]: 'brk', [T.USED]: 'used', [T.DOOR]: 'door', [T.SLIME]: 'slime', [T.ICE]: 'ice', [T.CACTUS]: 'cactus', [T.PAD]: 'pad', [T.TNT]: 'tnt' }[t];
            const u = M[key];
            this.block(B('s' + world), x, y, 1, { front: u, side: u, top: t === T.TNT ? M.tnttop : u, bottom: u }, cull, 1);
            if (t === T.ALT && world === 2 && !cube(x, ty + 1) && h > 0.75) this.stalactite(B('deco'), x, y, h);
            if (t === T.CACTUS) for (let d = 0; d < D; d++) for (let k = 0; k < 2; k++) this.boxC(B('deco'), x - 0.08, y + 0.3 + k * 0.4, 0.2 - d, x, y + 0.34 + k * 0.4, 0.24 - d, [0.95, 0.93, 0.8]);
            break;
          }
          case T.QSAND:
            this.block(B('s' + world), x, y, cube(x, ty - 1) || L.get(x, ty - 1) === T.QSAND ? 1 : 0.82, { front: M.qsand, side: M.qsand, top: M.qsand, bottom: M.qsand }, { top: L.get(x, ty - 1) === T.QSAND, bottom: cube(x, ty + 1), left: false, right: false }, 0.92);
            break;
          case T.BONUS: case T.POWER:
            this.block(B(t === T.BONUS ? 'bon' : 'pow'), x, y, 1, { front: null, side: null, top: null, bottom: null }, cull, 1);
            break;
          case T.LAVA: {
            const top = L.get(x, ty - 1) !== T.LAVA;
            const lc = { top: !top, bottom: true, left: cube(x - 1, ty) || L.get(x - 1, ty) === T.LAVA, right: cube(x + 1, ty) || L.get(x + 1, ty) === T.LAVA };
            this.block(B('lava'), x, y, top ? 0.72 : 1, { front: null, side: null, top: null, bottom: null }, lc, 1);
            break;
          }
          case T.GLASS:
            this.block(B('glass'), x, y, 1, { front: null, side: null, top: null, bottom: null }, cull, 1);
            break;
          case T.PLAT:
            this.block(B('s' + world), x, y + 1 - 0.3, 0.3, { front: M.planks, side: M.planks, top: M.planks, bottom: M.planks }, { top: false, bottom: false, left: L.get(x - 1, ty) === T.PLAT, right: L.get(x + 1, ty) === T.PLAT }, 1);
            break;
          case T.SPIKE: case T.SPIKE_D:
            this.spikes(B('deco'), x, y, t === T.SPIKE_D);
            break;
          case T.BUSH:
            this.block(B('bush' + world), x - 0.04, y, 1.08, { front: M.bush, side: M.bush, top: M.bush, bottom: M.bush }, { top: L.get(x, ty - 1) === T.BUSH, bottom: true, left: L.get(x - 1, ty) === T.BUSH, right: L.get(x + 1, ty) === T.BUSH }, 1);
            break;
        }
      }
    }
    for (const key in buckets) {
      const b = buckets[key];
      if (!b.v) continue;
      let mat;
      if (key[0] === 's') mat = this.atlas(+key.slice(1)).mat;
      else if (key[0] === 'w') mat = this.atlas(+key.slice(1)).mat;
      else if (key.startsWith('bush')) mat = this.atlas(+key.slice(4)).bushMat;
      else mat = { deco: this.decoMat, lava: this.lavaMat, bon: this.bonMat, pow: this.powMat, glass: this.glassMat }[key];
      group.add(this.toMesh(b, mat));
    }
    for (const d of L.decor) {
      if (d.x < x0 || d.x >= x1) continue;
      const x = d.x + 0.5, y = L.h - d.y - 0.5;
      const zb = ENV[L.theme[d.x] || L.world].wall ? 0.5 - D + 0.06 : -0.3;
      if (d.kind === 'torch') {
        group.add(this.mesh(this.box(0.1, 0.45, 0.1), this.lam(0x6a4a2a), x, y - 0.1, zb + 0.1));
        const fl = this.mesh(this.box(0.18, 0.2, 0.18), this.bas(0xffa030), x, y + 0.22, zb + 0.1);
        group.add(fl); ch.flames.push(fl); this.flames.push(fl);
        fl.userData.torch = { x: d.x * TILE + 8, y: d.y * TILE + 5 };
      } else if (d.kind === 'web') {
        const wm = this.mesh(this.geo('webg', () => new THREE.PlaneGeometry(1, 1)), this.webMat(), x, y, zb + 0.02);
        group.add(wm);
      }
    }
    this.root.add(group);
    return ch;
  },

  webMat() {
    if (this._webMat) return this._webMat;
    const [c, g] = mkCanvas(16, 16);
    g.fillStyle = 'rgba(235,235,245,0.85)';
    for (let i = 0; i < 14; i++) { g.fillRect(i, i, 1, 1); g.fillRect(15 - i, i, 1, 1); }
    g.fillRect(7, 0, 1, 15); g.fillRect(0, 6, 16, 1); g.fillRect(3, 3, 10, 1); g.fillRect(3, 11, 10, 1);
    this._webMat = new THREE.MeshBasicMaterial({ map: this.tex(c), transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
    return this._webMat;
  },

  decoTop(b, world, x, y, h) {
    const z = 0.3 - Math.floor(h * 997) % 3 - hash2(x, 99) * 0.5;
    if (world === 1) {
      if (h < 0.12) { this.boxC(b, x + 0.45, y, z, x + 0.5, y + 0.22, z + 0.05, [0.25, 0.55, 0.2]); this.boxC(b, x + 0.38, y + 0.2, z - 0.05, x + 0.58, y + 0.34, z + 0.1, h < 0.06 ? [1, 0.35, 0.48] : [1, 0.88, 0.3]); }
      else if (h < 0.35) for (let k = 0; k < 3; k++) this.boxC(b, x + 0.2 + k * 0.25, y, z + k * 0.1, x + 0.26 + k * 0.25, y + 0.14 + k * 0.04, z + 0.06 + k * 0.1, [0.3, 0.62, 0.2]);
    } else if (world === 4) {
      if (h < 0.08) this.boxC(b, x + 0.3, y, z, x + 0.7, y + 0.18, z + 0.3, [0.75, 0.6, 0.38]);
      else if (h < 0.18) for (let k = 0; k < 3; k++) this.boxC(b, x + 0.3 + k * 0.15, y, z, x + 0.34 + k * 0.15, y + 0.2, z + 0.04, [0.7, 0.6, 0.3]);
    } else if (world === 5) {
      if (h < 0.2) this.boxC(b, x + 0.2, y, z, x + 0.8, y + 0.12, z + 0.4, [1, 1, 1]);
    } else if (world === 6) {
      if (h < 0.15) for (let k = 0; k < 3; k++) this.boxC(b, x + 0.2 + k * 0.25, y, z, x + 0.26 + k * 0.25, y + 0.16, z + 0.06, [0.3, 0.7, 0.3]);
    }
  },

  stalactite(b, x, y, h) {
    const cx = x + 0.3 + h * 0.4, cz = 0.2 - Math.floor(h * 31) % 3;
    const c = [0.42, 0.4, 0.46];
    this.tri(b, [cx - 0.15, y, cz + 0.15], [cx + 0.15, y, cz + 0.15], [cx, y - 0.5, cz], c);
    this.tri(b, [cx + 0.15, y, cz + 0.15], [cx + 0.15, y, cz - 0.15], [cx, y - 0.5, cz], c);
    this.tri(b, [cx - 0.15, y, cz - 0.15], [cx - 0.15, y, cz + 0.15], [cx, y - 0.5, cz], c);
  },

  spikes(b, x, y, down) {
    const c = [0.8, 0.82, 0.86];
    for (let d = 0; d < this.DEPTH; d++) {
      for (let i = 0; i < 3; i++) {
        const cx = x + 0.17 + i * 0.33, cz = -d, r = 0.14;
        const by = down ? y + 1 : y, ay = down ? y + 0.45 : y + 0.55;
        const A = [cx, ay, cz];
        const p0 = [cx - r, by, cz + r], p1 = [cx + r, by, cz + r], p2 = [cx + r, by, cz - r], p3 = [cx - r, by, cz - r];
        if (down) {
          this.tri(b, p1, p0, A, c); this.tri(b, p2, p1, A, c); this.tri(b, p0, p3, A, c);
        } else {
          this.tri(b, p0, p1, A, c); this.tri(b, p1, p2, A, c); this.tri(b, p3, p0, A, c);
        }
      }
    }
  },

  dirty(x) {
    if (!this.L) return;
    const ci = Math.floor(x / this.CW);
    this.dirtySet.add(ci);
    if (x % this.CW === 0) this.dirtySet.add(ci - 1);
    if (x % this.CW === this.CW - 1) this.dirtySet.add(ci + 1);
  },

  updateChunks(camX) {
    const L = this.L;
    const c0 = Math.max(0, Math.floor((camX - 14) / this.CW)), c1 = Math.min(Math.ceil(L.w / this.CW) - 1, Math.floor((camX + VW / TILE + 14) / this.CW));
    let built = 0;
    for (const ci of this.dirtySet) {
      if (!this.chunks.has(ci)) continue;
      if (built > 3) break;
      this.disposeChunk(this.chunks.get(ci));
      this.chunks.set(ci, this.buildChunk(ci));
      this.dirtySet.delete(ci);
      built++;
    }
    for (let ci = c0; ci <= c1; ci++) {
      if (!this.chunks.has(ci) && built < 4) { this.chunks.set(ci, this.buildChunk(ci)); this.dirtySet.delete(ci); built++; }
    }
    if (L.endless) {
      for (const [ci, ch] of this.chunks) if (ci < c0 - 3) { this.disposeChunk(ch); this.chunks.delete(ci); }
    }
  },

  // ---------- Modelos ----------
  humanoidMats(key, pal, ele) {
    if (this.humTex[key]) return this.humTex[key];
    const [c, g] = mkCanvas(16, 24);
    if (ele) drawEle(g, pal, { noTrunk: true }); else drawKikin(g, pal, {});
    const crop = (sx, sy, w, h) => { const [cc, gg] = mkCanvas(w, h); gg.drawImage(c, sx, sy, w, h, 0, 0, w, h); return cc; };
    const fill = (w, h, draw) => { const [cc, gg] = mkCanvas(w, h); draw(gg); return cc; };
    const bald = pal.feature === 'verity' || pal.feature === 'robot' || pal.feature === 'yeti' || pal.feature === 'momia';
    let headBack, headSide, headTop;
    if (ele) {
      // Cabeza de elefante: lisa, con un mechón arriba (o tapada por la capucha/máscara).
      const f = pal.feature, masked = f === 'ninja' || f === 'luchador';
      const hc = masked ? pal.hair : pal.skin, hc2 = masked ? pal.hair2 : pal.skin2;
      headBack = fill(8, 8, (gg) => { px(gg, hc, 0, 0, 8, 8); px(gg, hc2, 0, 7, 8, 1); });
      headSide = fill(8, 8, (gg) => { px(gg, hc, 0, 0, 8, 8); px(gg, hc2, 0, 7, 8, 1); if (f === 'ninja') px(gg, '#d32f2f', 0, 1, 8, 1); });
      headTop = fill(8, 8, (gg) => { px(gg, hc, 0, 0, 8, 8); if (!masked && f !== 'verity' && f !== 'robot') px(gg, pal.hair, 3, 2, 2, 3); });
    } else {
      headBack = fill(8, 8, (gg) => { px(gg, bald ? pal.skin2 : pal.hair, 0, 0, 8, 8); px(gg, pal.skin2, 0, 7, 8, 1); });
      headSide = fill(8, 8, (gg) => { px(gg, pal.skin, 0, 0, 8, 8); if (!bald) { px(gg, pal.hair, 0, 0, 8, 2); px(gg, pal.hair, 0, 2, 3, 3); } px(gg, pal.skin2, 0, 7, 8, 1); if (pal.feature === 'ninja') { px(gg, pal.hair, 0, 0, 8, 8); px(gg, '#d32f2f', 0, 2, 8, 1); } });
      headTop = fill(8, 8, (gg) => px(gg, bald ? pal.skin : pal.hair, 0, 0, 8, 8));
    }
    const bodySide = fill(4, 8, (gg) => { px(gg, pal.shirt2, 0, 0, 4, 8); px(gg, pal.shirt, 1, 0, 2, 6); });
    const legSide = fill(4, 8, (gg) => { px(gg, pal.pants2, 0, 0, 4, 6); px(gg, pal.shoes, 0, 6, 4, 2); });
    const T = (cv) => this.tex(cv);
    const ghost = pal.feature === 'ghost';
    const shiny = pal.feature === 'shine';
    const M = (cv) => shiny ? new THREE.MeshPhongMaterial({ map: T(cv), shininess: 90, specular: 0x888888, transparent: ghost, opacity: ghost ? 0.62 : 1 }) : new THREE.MeshLambertMaterial({ map: T(cv), transparent: ghost, opacity: ghost ? 0.62 : 1 });
    const hs = M(headSide), body = M(crop(4, 8, 8, 8)), bs = M(bodySide), arm = M(crop(12, 8, 2, 8)), ls = M(legSide);
    const res = {
      head: [hs, hs, M(headTop), M(fill(8, 8, (gg) => px(gg, pal.skin2, 0, 0, 8, 8))), M(crop(4, 0, 8, 8)), M(headBack)],
      body: [bs, bs, M(fill(8, 4, (gg) => px(gg, pal.shirt, 0, 0, 8, 4))), M(fill(8, 4, (gg) => px(gg, pal.pants, 0, 0, 8, 4))), body, M(fill(8, 8, (gg) => { px(gg, pal.shirt2, 0, 0, 8, 8); }))],
      arm: [arm, arm, arm, arm, arm, arm],
      legL: [ls, ls, ls, ls, M(crop(4, 16, 4, 8)), ls],
      legR: [ls, ls, ls, ls, M(crop(8, 16, 4, 8)), ls],
      all: null,
    };
    if (ele) {
      const f = pal.feature, solid = (col) => M(fill(2, 2, (gg) => px(gg, col, 0, 0, 2, 2)));
      const earC = f === 'ninja' ? pal.hair : pal.skin2, earOut = solid(earC);
      const earIn = M(fill(6, 7, (gg) => { px(gg, earC, 0, 0, 6, 7); px(gg, pal.ear || pal.skin2, 1, 1, 4, 5); }));
      const trC = f === 'cuervo' ? '#ffd23f' : pal.skin, trS = f === 'cuervo' ? '#d4a820' : pal.skin2;
      res.ear = [earOut, earOut, earOut, earOut, earIn, earOut];
      res.trunk = M(fill(4, 8, (gg) => { px(gg, trC, 0, 0, 4, 8); px(gg, trS, 0, 2, 4, 1); px(gg, trS, 0, 5, 4, 1); }));
      res.tusk = solid('#fff6dc');
      res.tail = solid(pal.skin2);
    }
    res.all = [...new Set([...res.head, ...res.body, ...res.arm, ...res.legL, ...res.legR, ...(res.ear || []), res.trunk, res.tusk, res.tail].filter(Boolean))];
    this.humTex[key] = res;
    return res;
  },

  humanoid(key, pal, scale, ele) {
    const M = this.humanoidMats(key, pal, ele);
    const root = new THREE.Group(), yaw = new THREE.Group(), inner = new THREE.Group();
    root.add(yaw); yaw.add(inner);
    const part = (g, mats, px0, py0, pz0, oy) => {
      const pivot = new THREE.Group(); pivot.position.set(px0, py0, pz0);
      const m = new THREE.Mesh(g, mats); m.position.y = oy; pivot.add(m); inner.add(pivot);
      return pivot;
    };
    const legL = part(this.box(0.21, 0.44, 0.23), M.legL, -0.12, 0.44, 0, -0.22);
    const legR = part(this.box(0.21, 0.44, 0.23), M.legR, 0.12, 0.44, 0, -0.22);
    const body = part(this.box(0.5, 0.46, 0.3), M.body, 0, 0.67, 0, 0);
    const armL = part(this.box(0.16, 0.46, 0.18), M.arm, -0.33, 0.88, 0, -0.2);
    const armR = part(this.box(0.16, 0.46, 0.18), M.arm, 0.33, 0.88, 0, -0.2);
    const head = part(this.box(0.56, 0.56, 0.56), M.head, 0, 0.9, 0, 0.28);
    const v = { root, yaw, inner, legL, legR, armL, armR, head, body, mats: M, yawNow: Math.PI / 2 };
    if (ele) this.elephantParts(v, pal.feature);
    this.features(pal.feature, head, body, armR, ele);
    if (scale) inner.scale.setScalar(scale);
    return v;
  },

  // Orejas, trompa, colmillos y cola de Kikin el elefante.
  elephantParts(v, f) {
    const M = v.mats;
    [v.earL, v.earR] = [-1, 1].map((s) => {
      const piv = new THREE.Group(); piv.position.set(s * 0.27, 0.36, -0.06); piv.rotation.y = s * 0.45;
      piv.add(this.mesh(this.box(0.34, 0.46, 0.05), M.ear, s * 0.15, -0.04, 0));
      v.head.add(piv);
      return piv;
    });
    const trunk = new THREE.Group(); trunk.position.set(0, f === 'verity' ? 0.06 : 0.24, 0.29); trunk.rotation.x = -0.35;
    trunk.add(this.mesh(this.box(0.15, 0.3, 0.14), M.trunk, 0, -0.13, 0));
    trunk.add(this.mesh(this.box(0.12, 0.12, 0.18), M.trunk, 0, -0.3, 0.05));
    v.head.add(trunk); v.trunk = trunk;
    if (f !== 'hamster' && f !== 'dinamita' && f !== 'verity') {
      for (const s of [-1, 1]) { const t = this.mesh(this.box(0.05, 0.05, 0.17), M.tusk, s * 0.13, 0.13, 0.33); t.rotation.x = -0.4; v.head.add(t); }
    }
    const tail = this.mesh(this.box(0.05, 0.22, 0.05), M.tail, 0, -0.12, -0.17); tail.rotation.x = 0.5; v.body.add(tail);
  },

  features(f, head, body, armR, ele) {
    const add = (parent, g, m, x, y, z) => { const o = this.mesh(g, m, x, y, z); parent.add(o); return o; };
    const glow = (c) => this.bas(c);
    // En el elefante los ojos están un poco más arriba y más separados.
    const eyeY = ele ? 0.35 : 0.27, eyeX = ele ? 0.14 : 0.12;
    if (f === 'hamster') {
      add(head, this.box(0.14, 0.14, 0.1), this.lam(0x5b3517), -0.2, 0.6, 0);
      add(head, this.box(0.14, 0.14, 0.1), this.lam(0x5b3517), 0.2, 0.6, 0);
      add(head, this.box(0.1, 0.06, 0.02), glow(0xff2020), -eyeX, eyeY, 0.285);
      add(head, this.box(0.1, 0.06, 0.02), glow(0xff2020), eyeX, eyeY, 0.285);
    } else if (f === 'ninja') {
      add(head, this.box(0.6, 0.08, 0.6), this.lam(0xd32f2f), 0, ele ? 0.455 : 0.42, 0);
      add(head, this.box(0.06, 0.06, 0.3), this.lam(0xd32f2f), 0.1, ele ? 0.44 : 0.4, -0.42);
    } else if (f === 'vaquero') {
      add(head, this.box(0.9, 0.06, 0.9), this.lam(0x6a3e1e), 0, 0.6, 0);
      add(head, this.box(0.48, 0.26, 0.48), this.lam(0x7a4a26), 0, 0.74, 0);
    } else if (f === 'luchador') {
      add(body, this.box(0.54, 0.1, 0.34), this.lam(0xffd23f), 0, -0.14, 0);
    } else if (f === 'cactus') {
      add(head, this.box(0.2, 0.12, 0.2), this.lam(0xff7ab8), 0.12, 0.62, 0);
      for (let i = 0; i < 3; i++) add(body, this.box(0.04, 0.04, 0.1), this.lam(0xf4f0d0), (i - 1) * 0.15, (i % 2) * 0.12, 0.17);
    } else if (f === 'dinamita') {
      add(head, this.box(0.6, 0.18, 0.6), this.lam(0xffd23f), 0, 0.6, 0);
      add(head, this.box(0.14, 0.12, 0.06), glow(0xffffc0), 0, 0.6, 0.31);
      add(armR, this.box(0.1, 0.24, 0.1), this.lam(0xc43a2a), 0, -0.45, 0.06);
    } else if (f === 'cuervo') {
      if (!ele) add(head, this.box(0.16, 0.1, 0.22), this.lam(0xffd23f), 0, 0.2, 0.36);
      add(head, this.box(0.08, 0.06, 0.02), glow(0x7dff5a), -eyeX, ele ? eyeY : 0.3, 0.285);
      add(head, this.box(0.08, 0.06, 0.02), glow(0x7dff5a), eyeX, ele ? eyeY : 0.3, 0.285);
    } else if (f === 'robot') {
      add(head, this.box(0.04, 0.22, 0.04), this.lam(0x6a727e), 0, 0.66, 0);
      add(head, this.box(0.1, 0.1, 0.1), glow(0xff3030), 0, 0.8, 0);
      add(head, this.box(ele ? 0.42 : 0.46, ele ? 0.14 : 0.1, 0.02), glow(0xff3030), 0, ele ? eyeY : 0.3, 0.285);
    } else if (f === 'minero') {
      add(armR, this.box(0.06, 0.6, 0.06), this.lam(0x6a4a2a), 0, -0.4, 0.2).rotation.x = 0.9;
      const pick = add(armR, this.box(0.06, 0.08, 0.5), this.lam(0x8ec8f0), 0, -0.62, 0.38);
      pick.rotation.x = 0.9;
    } else if (f === 'momia') {
      add(head, this.box(0.08, 0.06, 0.02), glow(0xffcc33), -0.12, 0.28, 0.285);
      add(head, this.box(0.08, 0.06, 0.02), glow(0xffcc33), 0.12, 0.28, 0.285);
    }
  },

  animHumanoid(v, e, o) {
    const t = Game.frame;
    const moving = Math.abs(e.vx) > 0.25;
    const ph = (e.anim || e.t || t) * 0.3;
    let la = 0, ra = 0, ll = 0, rl = 0, lean = 0, bob = 0;
    if (o.armsForward) { la = -1.45 + Math.sin(ph * 0.5) * 0.1; ra = -1.45 - Math.sin(ph * 0.5) * 0.1; }
    if (o.air) { la = -2.5; ra = -2.7; ll = -0.6; rl = 0.35; }
    else if (moving) {
      const s = Math.sin(ph) * 0.85;
      ll = s; rl = -s;
      if (!o.armsForward) { la = -s * 0.8; ra = s * 0.8; }
      bob = Math.abs(Math.cos(ph)) * 0.05;
    } else bob = Math.sin(t * 0.06) * 0.015;
    if (o.pose === 'dash') { lean = 0.5; la = ra = 1.2; ll = 0.5; rl = -0.3; }
    if (o.pose === 'pound') { ll = rl = -1.5; la = ra = -2.9; }
    if (o.pose === 'wall') { ra = -2.9; la = -0.4; }
    if (o.pose === 'hurt') { la = ra = -2.2; lean = -0.3; }
    if (o.shoot) ra = -1.55;
    v.legL.rotation.x = lerp(v.legL.rotation.x, ll, 0.4);
    v.legR.rotation.x = lerp(v.legR.rotation.x, rl, 0.4);
    v.armL.rotation.x = lerp(v.armL.rotation.x, la, 0.4);
    v.armR.rotation.x = lerp(v.armR.rotation.x, ra, o.shoot ? 0.8 : 0.4);
    v.inner.rotation.x = lerp(v.inner.rotation.x, lean, 0.3);
    v.inner.position.y = bob;
    if (v.trunk) {
      // La trompa se balancea y sube al saltar; las orejas aletean al correr.
      const up = o.trumpet ? -2.5 + Math.sin(t * 0.9) * 0.15 : o.air ? -1.1 : -0.35;
      v.trunk.rotation.x = lerp(v.trunk.rotation.x, up + Math.sin(t * 0.07) * 0.12, o.trumpet ? 0.35 : 0.2);
      v.trunk.rotation.z = Math.sin(t * 0.05) * 0.1;
      const flap = moving || o.air ? Math.sin(t * 0.35) * 0.25 : Math.sin(t * 0.04) * 0.06;
      v.earL.rotation.y = -0.45 - flap; v.earR.rotation.y = 0.45 + flap;
    }
  },

  face(v, dir, turn) {
    const target = dir > 0 ? Math.PI / 2 - (turn === undefined ? 0.55 : turn) : -Math.PI / 2 + (turn === undefined ? 0.55 : turn);
    v.yawNow = lerp(v.yawNow, target, 0.25);
    v.yaw.rotation.y = v.yawNow;
  },

  place(obj, e, ox, oy) {
    obj.position.set((e.x + e.w / 2) / TILE + (ox || 0), this.H - (e.y + e.h) / TILE + (oy || 0), 0);
  },

  shadowFor(v, e) {
    if (!v.shadow) return;
    const L = this.L;
    const tx = Math.floor((e.x + e.w / 2) / TILE);
    let ty = Math.floor((e.y + e.h - 1) / TILE);
    let top = null;
    for (let k = 0; k < 10; k++, ty++) {
      const t = L.get(tx, ty);
      if ((SOLID[t] || t === T.PLAT) && ty * TILE >= e.y + e.h - 2) { top = this.H - ty - (t === T.PLAT ? 0 : 0); break; }
    }
    if (top === null) { v.shadow.visible = false; return; }
    const feet = this.H - (e.y + e.h) / TILE;
    const dh = Math.max(0, feet - top);
    v.shadow.visible = dh < 6;
    v.shadow.position.set((e.x + e.w / 2) / TILE, top + 0.02, -0.1);
    const s = Math.max(0.3, 1 - dh * 0.12) * (v.shadowSize || 0.45);
    v.shadow.scale.set(s, s, s);
  },

  makeShadow(size) {
    const m = new THREE.Mesh(this.geo('shadow', () => new THREE.CircleGeometry(1, 18)), this.bas(0x000000, { transparent: true, opacity: 0.32, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    return m;
  },

  setFlash(v, on) {
    if (!v.flashMats) return;
    for (const m of v.flashMats) if (m.emissive) m.emissive.setHex(on ? 0x888888 : 0x000000);
  },

  cloneMats(v, mats) {
    v.flashMats = [];
    const map = new Map();
    v.root.traverse((o) => {
      if (!o.isMesh) return;
      const conv = (m) => { if (!map.has(m)) { const c = m.clone(); map.set(m, c); v.flashMats.push(c); } return map.get(m); };
      o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    });
  },

  build(kind, e) {
    const B = this.builders[kind] || this.builders[kind.split('_')[0] + '_*'];
    if (!B) return null;
    const v = B.call(this, e);
    if (v && !v.obj) v.obj = v.root;
    return v;
  },

  builders: {
    player(e) {
      const pal = SKIN_PAL[Game.skin] || SKIN_PAL.clasico;
      const v = this.humanoid('skin_' + Game.skin, pal, 0, true);
      v.skin = Game.skin;
      v.shadow = this.makeShadow(); v.shadowSize = 0.42;
      const shield = this.mesh(this.geo('shieldS', () => new THREE.SphereGeometry(0.95, 16, 12)), new THREE.MeshBasicMaterial({ color: 0x78b4ff, transparent: true, opacity: 0.25, depthWrite: false }), 0, 0.72, 0);
      v.root.add(shield); v.shieldMesh = shield;
      v.update = (p) => {
        if (v.skin !== Game.skin) return;
        this.place(v.root, p);
        const pose = p.pose();
        this.face(v, p.facing, p.wallDir ? 0.1 : 0.55);
        this.animHumanoid(v, p, { air: !p.onGround && pose !== 'pound' && pose !== 'dash', pose: pose === 'idle0' || pose === 'idle1' ? '' : pose.replace(/\d/, ''), shoot: p.shootAnim > 0, trumpet: p.trumpetT > 0 });
        const blink = p.invuln > 0 && !p.dead && Math.floor(p.invuln / 4) % 2 === 0;
        v.root.visible = !blink;
        const op = p.hidden ? 0.4 : Game.skin === 'fantasma' ? 0.62 : 1;
        for (const m of v.mats.all) { m.transparent = op < 1; m.opacity = op; }
        if (Game.skin === 'arcoiris') for (const m of v.mats.all) m.color.setHSL((Game.frame * 0.01) % 1, 0.8, 0.75);
        const q = p.squash || 0;
        v.inner.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6);
        if (p.dead) { v.inner.rotation.z += 0.25; v.root.position.y += 0.2; }
        else v.inner.rotation.z = 0;
        if (p.exiting) { const k = Math.max(0.01, 1 - p.exiting / 50); v.root.scale.setScalar(k); v.yaw.rotation.y += p.exiting * 0.2; } else v.root.scale.setScalar(1);
        v.shieldMesh.visible = p.shield;
        this.shadowFor(v, p);
      };
      return v;
    },
    zombi(e) { return this.walker(e, 'zombi', SKIN_PAL.zombi, { armsForward: true }); },
    momia(e) { return this.walker(e, 'momia', SKIN_PAL.momia, { armsForward: true }); },
    skeleton(e) {
      const v = this.walker(e, 'skel', SKELE_PAL, {});
      v.armR.add(this.mesh(this.box(0.06, 0.7, 0.06), this.lam(0x7a4a1e), 0, -0.4, 0.15));
      return v;
    },
    yeti(e) { return this.walker(e, 'yeti', SKIN_PAL.yeti, { armsForward: false }, 1.35); },
    robot(e) {
      const v = this.walker(e, 'robotE', SKIN_PAL.robot, {}, 0.95);
      v.armR.add(this.mesh(this.box(0.14, 0.14, 0.4), this.lam(0x3a424e), 0, -0.42, 0.15));
      return v;
    },
    exploton(e) {
      const root = new THREE.Group();
      const body = this.mesh(this.geo('explB', () => new THREE.IcosahedronGeometry(0.42, 1)), new THREE.MeshPhongMaterial({ color: 0x46b040, flatShading: true }), 0, 0.42, 0);
      root.add(body);
      const eyes = this.mesh(this.box(0.4, 0.1, 0.05), this.bas(0x0e2a0c), 0, 0.5, 0.38); root.add(eyes);
      const fuse = this.mesh(this.box(0.06, 0.2, 0.06), this.lam(0x777777), 0, 0.9, 0); root.add(fuse);
      const spark = this.mesh(this.box(0.1, 0.1, 0.1), this.bas(0xffb020), 0, 1.02, 0); root.add(spark);
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.4 };
      this.cloneMats(v);
      v.update = (en) => {
        this.place(root, en);
        const k = en.fuse > 0 ? 1 + (52 - en.fuse) / 120 : 1;
        body.scale.setScalar(k);
        spark.visible = Game.frame % 6 < 4;
        root.rotation.y = en.facing > 0 ? 0.6 : -0.6;
        this.setFlash(v, en.flash > 0 || (en.fuse > 0 && Math.floor(en.fuse / 4) % 2 === 0));
        this.shadowFor(v, en);
      };
      return v;
    },
    bat(e) {
      const root = new THREE.Group();
      root.add(this.mesh(this.box(0.3, 0.26, 0.22), this.lam(0x3b2a4a), 0, 0.15, 0));
      const wl = this.mesh(this.box(0.45, 0.04, 0.3), this.lam(0x2a1d36), -0.3, 0.2, 0);
      const wr = this.mesh(this.box(0.45, 0.04, 0.3), this.lam(0x2a1d36), 0.3, 0.2, 0);
      root.add(wl, wr, this.mesh(this.box(0.16, 0.05, 0.02), this.bas(0xff3030), 0, 0.2, 0.12));
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.25 };
      v.update = (en) => {
        this.place(root, en);
        const f = Math.sin(Game.frame * 0.5) * 0.7;
        wl.rotation.z = f; wr.rotation.z = -f;
        this.shadowFor(v, en);
      };
      return v;
    },
    buitre(e) {
      const root = new THREE.Group();
      const inner = new THREE.Group(); root.add(inner);
      inner.add(this.mesh(this.box(0.55, 0.28, 0.3), this.lam(0x5a3a2a), 0, 0.15, 0));
      inner.add(this.mesh(this.box(0.2, 0.18, 0.18), this.lam(0xe8d8c8), 0.35, 0.25, 0));
      inner.add(this.mesh(this.box(0.14, 0.06, 0.08), this.lam(0xffb02a), 0.5, 0.23, 0));
      const wl = this.mesh(this.box(0.35, 0.04, 0.5), this.lam(0x3a2418), 0, 0.25, -0.38);
      const wr = this.mesh(this.box(0.35, 0.04, 0.5), this.lam(0x3a2418), 0, 0.25, 0.38);
      inner.add(wl, wr);
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.35 };
      this.cloneMats(v);
      v.update = (en) => {
        this.place(root, en);
        inner.rotation.y = en.facing > 0 ? 0.3 : Math.PI - 0.3;
        const f = en.state === 'dive' ? 0.2 : Math.sin(Game.frame * 0.25) * 0.6;
        wl.rotation.x = f; wr.rotation.x = -f;
        inner.rotation.z = en.state === 'dive' ? -0.6 * (en.facing > 0 ? 1 : -1) : 0;
        this.setFlash(v, en.flash > 0);
        this.shadowFor(v, en);
      };
      return v;
    },
    spider(e) {
      const root = new THREE.Group();
      root.add(this.mesh(this.box(0.5, 0.24, 0.42), this.lam(0x1e1a22), 0, 0.2, 0));
      root.add(this.mesh(this.box(0.24, 0.05, 0.02), this.bas(0xff2020), 0.1, 0.26, 0.22));
      const legs = [];
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
        const l = this.mesh(this.box(0.45, 0.04, 0.04), this.lam(0x3a3240), 0, 0.16, s * 0.22);
        l.position.x = -0.18 + i * 0.12; l.rotation.y = s * (0.6 + i * 0.2); root.add(l); legs.push(l);
      }
      const thread = this.mesh(this.box(0.02, 1, 0.02), this.bas(0xddddee), 0, 0, 0);
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.35 };
      root.add(thread);
      v.update = (en) => {
        this.place(root, en);
        legs.forEach((l, i) => { l.rotation.z = Math.sin(Game.frame * 0.3 + i) * 0.2; });
        const len = (en.y - en.anchorY) / TILE;
        thread.visible = en.state !== 'walk' && !en.onGround && len > 0;
        thread.scale.y = Math.max(0.01, len); thread.position.y = 0.3 + len / 2;
        this.shadowFor(v, en);
      };
      return v;
    },
    gelatina(e) {
      const root = new THREE.Group();
      const body = this.mesh(this.box(0.72, 0.62, 0.62), new THREE.MeshPhongMaterial({ color: 0x5ad06a, transparent: true, opacity: 0.72, shininess: 80 }), 0, 0.31, 0);
      body.add(this.mesh(this.box(0.36, 0.3, 0.3), this.lam(0x2a8a38), 0, -0.04, 0));
      body.add(this.mesh(this.box(0.1, 0.12, 0.02), this.bas(0x0d2a10), -0.14, 0.08, 0.32));
      body.add(this.mesh(this.box(0.1, 0.12, 0.02), this.bas(0x0d2a10), 0.14, 0.08, 0.32));
      root.add(body);
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.45 };
      v.update = (en) => {
        this.place(root, en);
        const sq = en.onGround ? 1 - Math.max(0, Math.sin(en.t * 0.15)) * 0.12 : 1 + Math.min(0.25, Math.abs(en.vy) * 0.05);
        body.scale.set(1 / sq, sq, 1 / sq); body.position.y = 0.31 * sq;
        this.shadowFor(v, en);
      };
      return v;
    },
    escorpion(e) {
      const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
      const C = this.lam(0xa8482a), C2 = this.lam(0x8a3a1e);
      inner.add(this.mesh(this.box(0.75, 0.22, 0.42), C, 0, 0.14, 0));
      const segs = [];
      for (let i = 0; i < 3; i++) { const s = this.mesh(this.box(0.16, 0.16, 0.16), C2, -0.42 - i * 0.05, 0.3 + i * 0.16, 0); inner.add(s); segs.push(s); }
      const sting = this.mesh(this.box(0.12, 0.12, 0.12), this.lam(0xffd23f), -0.3, 0.8, 0); inner.add(sting);
      for (const s of [-1, 1]) inner.add(this.mesh(this.box(0.24, 0.1, 0.12), C2, 0.46, 0.14, s * 0.18));
      inner.add(this.mesh(this.box(0.04, 0.04, 0.2), this.bas(0xff3030), 0.38, 0.27, 0));
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.45 };
      this.cloneMats(v);
      v.update = (en) => {
        this.place(root, en);
        inner.rotation.y = en.facing > 0 ? 0.35 : Math.PI - 0.35;
        const up = en.state === 'aim' ? 0.15 : 0;
        sting.position.y = 0.8 + up + Math.sin(Game.frame * 0.2) * 0.03;
        this.setFlash(v, en.flash > 0);
        this.shadowFor(v, en);
      };
      return v;
    },
    muneco(e) {
      const root = new THREE.Group();
      const W = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const sph = (r) => this.geo('sph' + r, () => new THREE.SphereGeometry(r, 12, 10));
      root.add(this.mesh(sph(0.42), W, 0, 0.38, 0), this.mesh(sph(0.32), W, 0, 0.95, 0), this.mesh(sph(0.25), W, 0, 1.38, 0));
      const nose = this.mesh(this.geo('cone', () => new THREE.ConeGeometry(0.06, 0.3, 6)), this.lam(0xff8a1a), 0, 1.38, 0.32); nose.rotation.x = Math.PI / 2; root.add(nose);
      root.add(this.mesh(this.box(0.06, 0.06, 0.02), this.bas(0x111111), -0.09, 1.46, 0.23), this.mesh(this.box(0.06, 0.06, 0.02), this.bas(0x111111), 0.09, 1.46, 0.23));
      root.add(this.mesh(this.box(0.52, 0.08, 0.52), this.lam(0xc43a3a), 0, 1.18, 0));
      const arm = this.mesh(this.box(0.6, 0.04, 0.04), this.lam(0x6a4a2a), 0.4, 0.98, 0); arm.rotation.z = 0.5; root.add(arm);
      root.add(this.mesh(this.box(0.4, 0.18, 0.4), this.lam(0x222222), 0, 1.66, 0));
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.5 };
      this.cloneMats(v);
      v.update = (en) => {
        this.place(root, en);
        root.rotation.y = en.facing > 0 ? 0.4 : -0.4;
        arm.rotation.z = en.cd > 90 ? 1.6 : 0.5;
        this.setFlash(v, en.flash > 0);
        this.shadowFor(v, en);
      };
      return v;
    },
    pinguino(e) {
      const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
      const [c, g] = mkCanvas(8, 8); px(g, '#1c1c2a', 0, 0, 8, 8); px(g, '#ffffff', 1, 2, 6, 6); px(g, '#ffffff', 2, 1, 1, 1); px(g, '#ffffff', 5, 1, 1, 1); px(g, '#111', 2, 1); px(g, '#111', 5, 1);
      const front = new THREE.MeshLambertMaterial({ map: this.tex(c) }), bk = this.lam(0x1c1c2a);
      inner.add(this.mesh(this.box(0.6, 0.72, 0.5), [bk, bk, bk, bk, front, bk], 0, 0.36, 0));
      inner.add(this.mesh(this.box(0.16, 0.08, 0.16), this.lam(0xffb02a), 0, 0.55, 0.3));
      for (const s of [-1, 1]) inner.add(this.mesh(this.box(0.08, 0.36, 0.2), bk, s * 0.34, 0.38, 0));
      for (const s of [-1, 1]) inner.add(this.mesh(this.box(0.18, 0.06, 0.2), this.lam(0xffb02a), s * 0.14, 0.03, 0.08));
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.4 };
      this.cloneMats(v);
      v.update = (en) => {
        this.place(root, en);
        root.rotation.y = en.facing > 0 ? Math.PI / 2 - 0.4 : -Math.PI / 2 + 0.4;
        inner.rotation.x = 1.25; inner.position.y = 0.05;
        this.setFlash(v, en.flash > 0);
        this.shadowFor(v, en);
      };
      return v;
    },
    torreta(e) {
      const root = new THREE.Group();
      root.add(this.mesh(this.box(0.8, 0.3, 0.8), this.lam(0x3a424e), 0, 0.15, 0));
      root.add(this.mesh(this.geo('cyl', () => new THREE.CylinderGeometry(0.2, 0.25, 0.3, 10)), this.lam(0x5a6270), 0, 0.42, 0));
      const head = new THREE.Group(); head.position.set(0, 0.68, 0); root.add(head);
      head.add(this.mesh(this.box(0.5, 0.36, 0.5), this.lam(0x6a7280)));
      const barrel = this.mesh(this.box(0.5, 0.12, 0.12), this.lam(0x2a2f3a), 0.4, 0, 0); head.add(barrel);
      head.add(this.mesh(this.box(0.04, 0.12, 0.3), this.bas(0xff3030), 0.26, 0.06, 0));
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.5 };
      this.cloneMats(v);
      v.update = (en) => {
        this.place(root, en);
        head.rotation.z = -en.aim;
        this.setFlash(v, en.flash > 0);
        this.shadowFor(v, en);
      };
      return v;
    },
    dron(e) {
      const root = new THREE.Group();
      root.add(this.mesh(this.box(0.55, 0.2, 0.4), this.lam(0x5a6270), 0, 0.2, 0));
      root.add(this.mesh(this.box(0.14, 0.1, 0.05), this.bas(0xff3030), 0, 0.2, 0.22));
      const rotors = [];
      for (const [dx, dz] of [[-0.35, -0.25], [0.35, -0.25], [-0.35, 0.25], [0.35, 0.25]]) {
        const r = this.mesh(this.box(0.36, 0.02, 0.06), this.lam(0xaabbcc), dx, 0.36, dz); root.add(r); rotors.push(r);
      }
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.35 };
      this.cloneMats(v);
      v.update = (en) => {
        this.place(root, en);
        rotors.forEach((r, i) => { r.rotation.y = Game.frame * 0.9 + i; });
        root.rotation.z = -en.vx * 0.15;
        this.setFlash(v, en.flash > 0);
        this.shadowFor(v, en);
      };
      return v;
    },
    fantasma(e) {
      const root = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0xf0f5ff, transparent: true, opacity: 0.8, emissive: 0x303848 });
      const body = this.mesh(this.box(0.7, 0.7, 0.55), mat, 0, 0.5, 0); root.add(body);
      for (let i = 0; i < 3; i++) root.add(this.mesh(this.box(0.18, 0.18, 0.5), mat, -0.24 + i * 0.24, 0.08, 0));
      root.add(this.mesh(this.box(0.12, 0.18, 0.02), this.bas(0x1a1a2a), -0.14, 0.6, 0.28), this.mesh(this.box(0.12, 0.18, 0.02), this.bas(0x1a1a2a), 0.14, 0.6, 0.28));
      const v = { root };
      v.update = (en) => {
        this.place(root, en, 0, Math.sin(en.t * 0.08) * 0.1);
        mat.opacity = en.intangible() ? 0.12 : 0.8;
        root.rotation.y = en.facing > 0 ? 0.4 : -0.4;
      };
      return v;
    },
    carambano(e) {
      const root = new THREE.Group();
      const c = this.mesh(this.geo('icicle', () => new THREE.ConeGeometry(0.2, 0.9, 6)), new THREE.MeshPhongMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.85, shininess: 100 }), 0, 0.45, 0);
      c.rotation.x = Math.PI; root.add(c);
      const v = { root };
      v.update = (en) => { this.place(root, en); root.position.x += en.state === 'shake' ? (Game.frame % 4 < 2 ? -0.05 : 0.05) : 0; };
      return v;
    },
    cofre(e) {
      const root = new THREE.Group();
      const W = this.lam(0xa8743a), D = this.lam(0x5a3a18), M = this.lam(0xd8d8e0);
      root.add(this.mesh(this.box(0.86, 0.5, 0.7), [D, D, D, D, W, D], 0, 0.25, 0));
      const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.5, -0.35); root.add(lidPivot);
      const lid = this.mesh(this.box(0.86, 0.24, 0.7), [D, D, W, D, W, D], 0, 0.12, 0.35); lidPivot.add(lid);
      root.add(this.mesh(this.box(0.14, 0.18, 0.04), M, 0, 0.48, 0.36));
      const glow = this.mesh(this.box(0.7, 0.04, 0.55), this.bas(0xffd23f), 0, 0.5, 0); root.add(glow);
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.5 };
      v.update = (en) => {
        this.place(root, en);
        root.rotation.y = -0.25;
        lidPivot.rotation.x = -(en.openT / 20) * 1.7;
        glow.visible = en.opened;
        this.shadowFor(v, en);
      };
      return v;
    },
    tnt(e) {
      const A = this.atlas(1);
      const [cv, g] = mkCanvas(16, 16); g.drawImage(tileAtlas(1).tnt, 0, 0);
      const mat = new THREE.MeshLambertMaterial({ map: this.tex(cv, 'tntm') , emissive: 0x000000 });
      const root = new THREE.Group();
      const m = this.mesh(this.box(1, 1, 1), mat, 0, 0.5, 0); root.add(m);
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.55, mat };
      void A;
      v.update = (en) => {
        this.place(root, en);
        const k = 1 + (en.fuse < 20 ? (20 - en.fuse) / 60 : 0);
        m.scale.setScalar(k);
        v.mat.emissive.setHex(Math.floor(en.fuse / 6) % 2 === 0 ? 0xaaaaaa : 0x000000);
        this.shadowFor(v, en);
      };
      return v;
    },
    caja(e) {
      const A = this.atlas(6);
      const [cv, g] = mkCanvas(16, 16); g.drawImage(tileAtlas(6).crate, 0, 0);
      const root = new THREE.Group();
      const m = this.mesh(this.box(0.88, 0.88, 0.88), new THREE.MeshLambertMaterial({ map: this.tex(cv, 'crate') }), 0, 0.44, 0);
      root.add(m);
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.5 };
      this.cloneMats(v);
      v.update = (en) => { this.place(root, en); m.rotation.y = 0.3; this.setFlash(v, en.flash > 0); this.shadowFor(v, en); };
      void A;
      return v;
    },
    verity(e) { return this.verityModel(e, 1); },
    boss_verity(e) { return this.verityModel(e, 2.6, true); },
    boss_yeti(e) {
      const v = this.walker(e, 'yetiB', SKIN_PAL.yeti, {}, 3.1);
      v.boss = true;
      return v;
    },
    boss_robot(e) {
      const v = this.walker(e, 'robotB', SKIN_PAL.robot, {}, 3.4);
      v.boss = true;
      const jet = this.mesh(this.box(0.3, 0.3, 0.2), this.bas(0xff9a2a), 0, 0.55, -0.25);
      v.inner.add(jet); v.jet = jet;
      const beam = this.mesh(this.box(1, 0.6, 0.6), this.bas(0xff3030, { transparent: true, opacity: 0.85 }), 0, 0, 0);
      beam.visible = false; v.beam = beam; this.dyn.add(beam);
      v.extra = [beam];
      return v;
    },
    'item_*'(it) { return this.itemModel(it); },
    'plat_*'(q) {
      const root = new THREE.Group();
      const world = this.L.theme[clamp(Math.floor(q.bx / TILE), 0, this.L.w - 1)] || this.L.world;
      const A = tileAtlas(world);
      let m;
      if (q.kind === 'fall') {
        m = this.mesh(this.box(1, 1, this.DEPTH), new THREE.MeshLambertMaterial({ map: this.tex(A.a0, 'fall' + world), color: 0xffe0b8 }), 0, 0.5, 0.5 - this.DEPTH / 2);
      } else {
        const [cv, g] = mkCanvas(16, 16); g.drawImage(A.plat, 0, 0, 16, 5, 0, 0, 16, 16);
        m = this.mesh(this.box(3, 0.5, this.DEPTH), new THREE.MeshLambertMaterial({ map: this.tex(cv, 'platm' + world) }), 0, 0.25, 0.5 - this.DEPTH / 2);
        m.add(this.mesh(this.box(0.3, 0.1, 0.1), this.bas(0xffd23f), 0, 0.2, this.DEPTH / 2));
      }
      root.add(m);
      const v = { root };
      v.update = (p) => {
        root.visible = p.active;
        root.position.set((p.x + p.w / 2) / TILE + (p.state === 'shake' ? (p.t % 4 < 2 ? -0.05 : 0.05) : 0), this.H - (p.y + p.h) / TILE + (p.kind === 'fall' ? 0 : 0.5 - 0.5 * 0), 0);
        if (p.kind !== 'fall') root.position.y = this.H - (p.y + 8) / TILE;
      };
      return v;
    },
    flag(f) {
      const root = new THREE.Group();
      root.add(this.mesh(this.geo('pole', () => new THREE.CylinderGeometry(0.05, 0.05, 1.75, 8)), this.lam(0x9a9a9a), 0, 0.875, 0));
      root.add(this.mesh(this.geo('ball', () => new THREE.SphereGeometry(0.1, 8, 6)), this.lam(0xffd23f), 0, 1.8, 0));
      const cloth = this.mesh(this.box(0.66, 0.42, 0.03), new THREE.MeshLambertMaterial({ color: 0x9a9a9a }), 0.36, 1.48, 0);
      root.add(cloth);
      const v = { root, shadow: this.makeShadow(), shadowSize: 0.3 };
      v.update = (fl) => {
        root.position.set((fl.x + 2) / TILE, this.H - (fl.y + fl.h) / TILE, 0);
        cloth.material.color.setHex(fl.active ? 0x2fbf4f : 0x9a9a9a);
        cloth.rotation.y = Math.sin(fl.t * 0.1) * 0.35;
        this.shadowFor(v, { x: fl.x, w: 4, y: fl.y, h: fl.h });
      };
      return v;
    },
    sign(s) {
      const root = new THREE.Group();
      root.add(this.mesh(this.box(0.12, 0.55, 0.12), this.lam(0x5a3a1a), 0, 0.28, 0));
      const [cv, g] = mkCanvas(16, 10); g.drawImage(signSprite(), 0, 0, 14, 9, 1, 0, 14, 9);
      const face = new THREE.MeshLambertMaterial({ map: this.tex(cv, 'signf') }), wood = this.lam(0x8a5a2a);
      root.add(this.mesh(this.box(0.9, 0.58, 0.1), [wood, wood, wood, wood, face, wood], 0, 0.72, 0));
      root.rotation.y = -0.15;
      const v = { root };
      v.update = (sg) => root.position.set((sg.x + 7) / TILE, this.H - (sg.y + sg.h) / TILE, -0.1);
      return v;
    },
    exit(ex) {
      const root = new THREE.Group();
      const obs = this.lam(0x2a1a40, { emissive: 0x0a0414 });
      root.add(this.mesh(this.box(0.2, 2.5, 0.3), obs, -0.72, 1.25, 0), this.mesh(this.box(0.2, 2.5, 0.3), obs, 0.72, 1.25, 0), this.mesh(this.box(1.64, 0.2, 0.3), obs, 0, 2.4, 0));
      const tex = this.tex(portalFrame(0));
      const plane = this.mesh(this.geo('portalP', () => new THREE.PlaneGeometry(1.25, 2.3)), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92 }), 0, 1.2, 0);
      root.add(plane);
      const lock = this.mesh(this.geo('lockP', () => new THREE.PlaneGeometry(1.3, 2.3)), new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.45 }), 0, 1.2, 0.05);
      root.add(lock);
      const v = { root, tex };
      v.update = (e2) => {
        root.position.set((e2.x + 13) / TILE, this.H - (e2.y + e2.h) / TILE, 0);
        if (Game.frame % 5 === 0) { tex.image = portalFrame(Math.floor(e2.t / 5) % 8); tex.needsUpdate = true; }
        lock.visible = !Game.portalOpen;
        plane.material.opacity = Game.portalOpen ? 0.92 : 0.35;
      };
      return v;
    },
    'proj_*'(pr) { return this.projModel(pr); },
  },

  walker(e, key, pal, opt, scale) {
    const v = this.humanoid(key, pal, scale);
    v.shadow = this.makeShadow(); v.shadowSize = 0.42 * (scale || 1);
    this.cloneMats(v);
    v.update = (en) => {
      this.place(v.root, en);
      const dir = en.dir !== undefined && v.boss ? en.dir : en.facing;
      this.face(v, dir);
      this.animHumanoid(v, en, { armsForward: opt.armsForward, air: !en.onGround && !v.boss && Math.abs(en.vy) > 1, shoot: (en.burst > 0) || (en.state === 'throw' && en.t > 20 && en.t < 40) || en.state === 'laser' });
      this.setFlash(v, en.flash > 0 || (en.state === 'dead' && Game.frame % 8 < 4));
      if (v.boss) {
        v.inner.rotation.z = en.state === 'stun' ? Math.sin(Game.frame * 0.2) * 0.12 : 0;
        if (en.state === 'dead') v.root.position.y -= Math.min(2, en.t * 0.01);
        if (v.jet) v.jet.visible = en.state === 'intro' || en.state === 'jump';
        if (v.beam) {
          const b = en.beam && en.beam();
          v.beam.visible = !!b || (en.state === 'laser' && en.t < 45 && en.t % 6 < 3);
          if (b) { v.beam.scale.set(b.w / TILE, 0.6, 0.6); v.beam.position.set((b.x + b.w / 2) / TILE, this.H - (b.y + 5) / TILE, 0); v.beam.material.opacity = 0.85; }
          else if (en.state === 'laser') { const w = en.dir > 0 ? (en.x1 - en.x - en.w) : (en.x - en.x0); v.beam.scale.set(w / TILE, 0.05, 0.05); v.beam.position.set((en.dir > 0 ? en.x + en.w + w / 2 : en.x0 + w / 2) / TILE, this.H - (en.y + 16) / TILE, 0); v.beam.material.opacity = 0.6; }
        }
      }
      this.shadowFor(v, en);
    };
    return v;
  },

  verityModel(e, scale, boss) {
    const root = new THREE.Group(), yaw = new THREE.Group(), inner = new THREE.Group();
    root.add(yaw); yaw.add(inner);
    const [hc, hg] = mkCanvas(14, 13); drawVerityHead(hg, 0, 0);
    const Y = new THREE.MeshLambertMaterial({ color: 0xd8c860 }), Y2 = new THREE.MeshLambertMaterial({ color: 0xa8983c });
    const face = new THREE.MeshLambertMaterial({ map: this.tex(hc, 'vface') });
    const head = this.mesh(this.box(0.9, 0.84, 0.72), [Y, Y, Y, Y2, face, Y], 0, 1.35, 0);
    inner.add(head);
    inner.add(this.mesh(this.box(0.12, 0.25, 0.12), Y2, 0, 0.85, 0));
    inner.add(this.mesh(this.box(0.36, 0.6, 0.24), Y2, 0, 0.5, 0));
    const armF = this.mesh(this.box(0.1, 0.1, 0.8), Y, 0.16, 0.74, 0.36), armB = this.mesh(this.box(0.1, 0.7, 0.1), Y2, -0.22, 0.4, 0);
    inner.add(armF, armB);
    inner.scale.setScalar(scale);
    const v = { root, yaw, inner, yawNow: 0, flashMats: [Y, Y2, face] };
    if (boss) {
      inner.rotation.x = 0;
    }
    v.update = (en) => {
      this.place(root, en, 0, boss ? -0.1 : 0);
      const dir = boss ? en.dir : en.facing;
      this.face(v, dir, 0.45);
      let a = 1;
      if (!boss) {
        if (en.state === 'hidden' || en.state === 'gone') { root.visible = false; return; }
        root.visible = true;
        if (en.state === 'emerge') { a = en.emerge / 50; root.position.y -= (1 - a) * 1.4; }
        if (en.state === 'leave') a = en.emerge / 40;
        if (en.stun > 0 && Math.floor(en.stun / 5) % 2) a *= 0.5;
        inner.position.y = Math.sin(en.t * 0.06) * 0.08;
      } else {
        root.visible = !(en.state === 'dead' && en.t > 130);
        const crawl = en.state === 'charge' || en.state === 'peek';
        inner.rotation.x = crawl ? 1.1 : en.state === 'stun' ? Math.sin(Game.frame * 0.2) * 0.15 : 0.2;
        inner.position.y = crawl ? -0.9 : 0;
        if ((en.flash > 0 && Math.floor(en.flash / 3) % 2) || (en.state === 'dead' && en.t % 8 < 4)) a = 0.45;
      }
      armF.rotation.x = Math.sin(Game.frame * 0.1) * 0.2;
      for (const m of v.flashMats) { m.transparent = a < 1; m.opacity = a; }
    };
    return v;
  },

  itemModel(it) {
    const root = new THREE.Group();
    const v = { root, spin: 0.05 };
    const coin = (img, side) => {
      const cap = new THREE.MeshLambertMaterial({ map: this.tex(img, 'coin' + side), alphaTest: 0.5 });
      const s = this.lam(side);
      const m = this.mesh(this.geo('coinG', () => new THREE.CylinderGeometry(0.3, 0.3, 0.08, 18)), [s, cap, cap]);
      m.rotation.x = Math.PI / 2;
      const g = new THREE.Group(); g.add(m); return g;
    };
    let obj;
    switch (it.kind) {
      case 'sub': case 'pop': obj = coin(ICONS.sub, 0x8a0000); break;
      case 'bigsub': obj = coin(ICONS.bigsub, 0x8a5a00); obj.scale.setScalar(1.2); break;
      case 'diamond':
        obj = this.mesh(this.geo('octa', () => new THREE.OctahedronGeometry(0.3)), new THREE.MeshPhongMaterial({ color: 0x4ee6e6, emissive: 0x0a4048, shininess: 120, flatShading: true, transparent: !!it.old, opacity: it.old ? 0.4 : 1 }));
        obj.scale.set(1, 1.25, 1); break;
      case 'gem':
        obj = this.mesh(this.geo('octa', () => new THREE.OctahedronGeometry(0.3)), new THREE.MeshPhongMaterial({ color: 0xb44dff, emissive: 0x2a0a50, shininess: 120, flatShading: true }));
        obj.scale.set(0.8, 1.35, 0.8); break;
      case 'heart': {
        obj = this.mesh(this.geo('heartG', () => {
          const s = new THREE.Shape();
          s.moveTo(0, -0.3); s.bezierCurveTo(-0.45, 0.0, -0.3, 0.35, 0, 0.18); s.bezierCurveTo(0.3, 0.35, 0.45, 0.0, 0, -0.3);
          const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }); g.translate(0, 0, -0.07); return g;
        }), new THREE.MeshPhongMaterial({ color: 0xff2e4d, shininess: 60 }));
        break;
      }
      case 'key': {
        obj = new THREE.Group();
        const G = new THREE.MeshPhongMaterial({ color: 0xffd23f, shininess: 80 });
        obj.add(this.mesh(this.geo('keyR', () => new THREE.TorusGeometry(0.13, 0.05, 6, 12)), G, -0.2, 0, 0));
        obj.add(this.mesh(this.box(0.4, 0.07, 0.07), G, 0.1, 0, 0), this.mesh(this.box(0.06, 0.12, 0.07), G, 0.22, -0.08, 0), this.mesh(this.box(0.06, 0.1, 0.07), G, 0.12, -0.07, 0));
        break;
      }
      case 'power': {
        const info = POWER_INFO[it.type];
        const [cv, g] = mkCanvas(16, 16); px(g, info.color, 0, 0, 16, 16); px(g, 'rgba(0,0,0,0.35)', 1, 1, 14, 14);
        const ic = ICONS[info.icon]; g.drawImage(ic, Math.round((16 - ic.width) / 2), Math.round((16 - ic.height) / 2));
        obj = this.mesh(this.box(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ map: this.tex(cv, 'pw' + it.type), emissive: 0x222222 }));
        v.spin = 0.04; v.light = info.color; break;
      }
      case 'cube': {
        const [cv, g] = mkCanvas(16, 16); px(g, '#2fd34a', 0, 0, 16, 16); px(g, '#1f9a34', 0, 0, 16, 1); g.drawImage(ICONS.bolt, 5, 4);
        obj = this.mesh(this.box(0.42, 0.42, 0.42), new THREE.MeshLambertMaterial({ map: this.tex(cv, 'pcube'), emissive: 0x0a3a10 }));
        v.light = '#3fdc5a'; break;
      }
      case 'note': {
        const [cv, g] = mkCanvas(10, 12); g.drawImage(noteSprite(), 0, 0);
        obj = this.mesh(this.geo('noteP', () => new THREE.PlaneGeometry(0.55, 0.66)), new THREE.MeshBasicMaterial({ map: this.tex(cv, 'notem'), side: THREE.DoubleSide, transparent: !!it.old, opacity: it.old ? 0.5 : 1 }));
        v.spin = 0.03; v.light = '#ffe680'; break;
      }
      case 'orb': {
        const c = ABILITY_INFO[it.ability].color;
        obj = new THREE.Group();
        obj.add(this.mesh(this.geo('orbS', () => new THREE.SphereGeometry(0.34, 16, 12)), this.bas(c)));
        const ring = this.mesh(this.geo('orbR', () => new THREE.TorusGeometry(0.5, 0.04, 6, 24)), this.bas(0xffffff));
        obj.add(ring); v.ring = ring; v.light = c; break;
      }
      default: obj = this.mesh(this.box(0.3, 0.3, 0.3), this.lam(0xffffff));
    }
    root.add(obj);
    v.obj = root; v.item = obj;
    v.update = (i2) => {
      const bob = i2.phys || i2.kind === 'pop' ? 0 : Math.sin(i2.t * 0.08) * 0.1;
      root.position.set((i2.x + i2.w / 2) / TILE, this.H - (i2.y + i2.h / 2) / TILE + bob, 0);
      obj.rotation.y = i2.t * v.spin * (i2.kind === 'sub' || i2.kind === 'bigsub' || i2.kind === 'pop' ? 1.6 : 1);
      if (v.ring) { v.ring.rotation.x = i2.t * 0.05; v.ring.rotation.y = i2.t * 0.03; }
      if (i2.kind === 'pop') root.scale.setScalar(Math.max(0.01, 1 - i2.t / 30));
    };
    return v;
  },

  projModel(pr) {
    const k = pr.kind;
    let obj;
    const sph = (r, c) => this.mesh(this.geo('ps' + r, () => new THREE.SphereGeometry(r, 10, 8)), this.bas(c));
    switch (k) {
      case 'bullet': obj = sph(0.13, 0xffe680); break;
      case 'pellet': obj = this.mesh(this.box(0.16, 0.16, 0.16), this.bas(0xffb040)); break;
      case 'ray': obj = this.mesh(this.box(0.95, 0.13, 0.13), this.bas(pr.dmg > 1 ? 0xff4040 : 0x5ae0ff)); break;
      case 'dagger': obj = new THREE.Group(); obj.add(this.mesh(this.box(0.45, 0.05, 0.08), this.lam(0xd8d8e8)), this.mesh(this.box(0.1, 0.12, 0.1), this.bas(0x7dff5a), 0.24, 0, 0)); break;
      case 'bomb': case 'dbomb': obj = new THREE.Group(); obj.add(sph(k === 'bomb' ? 0.22 : 0.18, 0x1c1c1c), this.mesh(this.box(0.06, 0.12, 0.06), this.bas(0xff8a1a), 0, 0.24, 0)); break;
      case 'punch': obj = this.mesh(this.box(1.1, 0.9, 0.6), this.bas(0xffffff, { transparent: true, opacity: 0.3, depthWrite: false })); break;
      case 'arrow': obj = new THREE.Group(); obj.add(this.mesh(this.box(0.6, 0.05, 0.05), this.lam(0x8a5a2a)), this.mesh(this.box(0.12, 0.12, 0.12), this.lam(0xcccccc), 0.3, 0, 0)); break;
      case 'smile': obj = sph(0.26, 0xd8c860); break;
      case 'snow': obj = this.mesh(this.geo('snowS', () => new THREE.SphereGeometry(0.2, 10, 8)), this.lam(0xffffff)); break;
      case 'bigsnow': obj = this.mesh(this.geo('snowB', () => new THREE.SphereGeometry(0.42, 12, 10)), this.lam(0xffffff)); break;
      case 'elaser': obj = this.mesh(this.box(0.62, 0.12, 0.12), this.bas(0xff2020)); break;
      case 'ebullet': obj = sph(0.15, 0xff5050); break;
      case 'rocket': obj = new THREE.Group(); obj.add(this.mesh(this.box(0.6, 0.24, 0.24), this.lam(0xc8ccd4)), this.mesh(this.box(0.14, 0.3, 0.3), this.bas(0xff3030), 0.32, 0, 0)); break;
      default: obj = sph(0.12, 0xffffff);
    }
    const root = new THREE.Group(); root.add(obj);
    const v = { root };
    v.update = (p) => {
      root.position.set((p.x + p.w / 2) / TILE, this.H - (p.y + p.h / 2) / TILE, 0);
      if (p.kind === 'rocket' || p.kind === 'arrow' || p.kind === 'dagger' || p.kind === 'ray' || p.kind === 'elaser' || p.kind === 'pellet') root.rotation.z = Math.atan2(-p.vy, p.vx);
      if (p.kind === 'bomb' || p.kind === 'snow' || p.kind === 'bigsnow') root.rotation.z -= 0.15;
      if (p.kind === 'punch') { root.position.z = 0.2; obj.scale.setScalar(1 + (8 - p.life) * 0.05); obj.material.opacity = p.life / 8 * 0.35; }
    };
    return v;
  },

  // ---------- Dibujo de cada fotograma ----------
  syncEntities(G, camX) {
    const seen = this.seen || (this.seen = new Set());
    seen.clear();
    const near = (x) => Math.abs(x / TILE - camX) < 34;
    const one = (e, kind) => {
      if (!near(e.x)) return;
      let v = this.views.get(e);
      if (!v) {
        v = this.build(kind, e);
        if (!v) return;
        this.views.set(e, v);
        this.dyn.add(v.obj);
        if (v.shadow) this.dyn.add(v.shadow);
      }
      seen.add(e);
      v.update(e, v);
    };
    one(G.player, 'player');
    for (const e of G.enemies) {
      if (!e.alive && e.dying <= 0) continue;
      one(e, e.kind);
      const v = this.views.get(e);
      if (v) {
        if (!e.alive) { const k = e.dying / 24; v.obj.scale.set(1 + (1 - k) * 0.6, Math.max(0.01, k), 1 + (1 - k) * 0.6); }
      }
    }
    for (const it of G.items) one(it, 'item_' + it.kind);
    for (const q of G.plats) one(q, 'plat_' + q.kind);
    for (const f of G.flags) one(f, 'flag');
    for (const s of G.signs) one(s, 'sign');
    for (const ex of G.exits) one(ex, 'exit');
    for (const pr of G.projs) one(pr, 'proj_' + pr.kind);
    if (G.boss) one(G.boss, 'boss_' + G.boss.type);
    for (const [e, v] of this.views) {
      if (seen.has(e)) continue;
      this.dyn.remove(v.obj);
      if (v.shadow) this.dyn.remove(v.shadow);
      if (v.extra) for (const o of v.extra) this.dyn.remove(o);
      this.views.delete(e);
    }
    // si cambió la skin, rehace el modelo del jugador
    const pv = this.views.get(G.player);
    if (pv && pv.skin !== G.skin) { this.dyn.remove(pv.obj); if (pv.shadow) this.dyn.remove(pv.shadow); this.views.delete(G.player); }
  },

  syncParticles(G) {
    const pm = this.partMesh, m = this._m, q = this._q, s = this._s, p = this._p;
    let n = 0;
    q.identity();
    for (const pt of G.parts) {
      if (n >= 800) break;
      if (pt.z === undefined) pt.z = rand(-0.7, 0.7);
      const size = (pt.s || 1) / TILE * 1.4;
      p.set(pt.x / TILE, this.H - pt.y / TILE, pt.z);
      if (pt.streak) s.set(0.7, 0.04, 0.04); else s.set(size, size, size);
      m.compose(p, q, s);
      pm.setMatrixAt(n, m);
      pm.setColorAt(n, this.col(pt.c));
      n++;
    }
    pm.count = n;
    pm.instanceMatrix.needsUpdate = true;
    if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    // anillos en el suelo
    this.ringPool.forEach((r, i) => {
      const ring = G.rings[i];
      r.visible = !!ring;
      if (!ring) return;
      r.position.set(ring.x / TILE, this.H - ring.y / TILE + 0.05, -0.4);
      const sc = Math.max(0.05, ring.r / TILE);
      r.scale.set(sc, sc, sc);
      r.material.color.copy(this.col(ring.c));
      r.material.opacity = 1 - ring.t / 18;
    });
    // estelas del dash
    const pal = SKIN_PAL[G.skin] || SKIN_PAL.clasico;
    this.ghostPool.forEach((g, i) => {
      const gh = G.ghosts[i];
      g.visible = !!gh;
      if (!gh) return;
      g.position.set(gh.cx / TILE, this.H - gh.by / TILE + 0.7, -0.05);
      g.material.color.copy(this.col(pal.shirt));
      g.material.opacity = (gh.life / 12) * 0.35;
    });
  },

  syncWeather(G, cx, cy) {
    const mods = G.mods;
    const kind = mods.has('nieve') ? 'snow' : mods.has('lluvia') ? 'rain' : mods.has('tormenta') ? 'sand' : null;
    const w = this.weather;
    w.visible = !!kind;
    if (!kind) return;
    const a = w.geometry.attributes.position.array;
    if (!this.weatherInit || this.weatherKind !== kind) {
      for (let i = 0; i < 600; i++) { a[i * 3] = cx + rand(-22, 22); a[i * 3 + 1] = cy + rand(-10, 14); a[i * 3 + 2] = rand(-3, 5); }
      this.weatherInit = true; this.weatherKind = kind;
      w.material.color.set(kind === 'snow' ? '#ffffff' : kind === 'rain' ? '#a8c8ff' : '#f0c888');
      w.material.size = kind === 'snow' ? 0.16 : kind === 'rain' ? 0.09 : 0.08;
    }
    const t = Game.frame;
    for (let i = 0; i < 600; i++) {
      let x = a[i * 3], y = a[i * 3 + 1];
      if (kind === 'snow') { y -= 0.035 + (i % 5) * 0.006; x += Math.sin(t * 0.02 + i) * 0.01; }
      else if (kind === 'rain') { y -= 0.32; x -= 0.04; }
      else { x += G.wind * 0.25 - 0.12; y -= 0.01; }
      if (y < cy - 10) y += 24; if (y > cy + 14) y -= 24;
      if (x < cx - 22) x += 44; if (x > cx + 22) x -= 44;
      a[i * 3] = x; a[i * 3 + 1] = y;
    }
    w.geometry.attributes.position.needsUpdate = true;
  },

  syncPeeks(G) {
    if (!this.peekPool) {
      const [hc, hg] = mkCanvas(14, 13); drawVerityHead(hg, 0, 0);
      const Y = this.lam(0xd8c860), face = new THREE.MeshLambertMaterial({ map: this.tex(hc, 'vface') });
      this.peekPool = [0, 1].map(() => { const m = this.mesh(this.box(0.8, 0.74, 0.62), [Y, Y, Y, Y, face, Y]); m.visible = false; this.scene.add(m); return m; });
    }
    this.peekPool.forEach((m, i) => {
      const pk = G.peeks[i];
      m.visible = !!pk;
      if (!pk) return;
      const e = Math.sin((pk.t / 120) * Math.PI), out = Math.min(1, e * 1.6) * 0.55;
      if (!pk.side) {
        // Al fondo del bloque (delante de la pared del fondo), subiendo por encima de él.
        m.position.set(pk.tx + 0.5, this.H - pk.ty - 0.5 + out * 1.5, 0.5 - this.DEPTH + 0.33);
        m.rotation.y = 0; m.scale.setScalar(1.3);
        return;
      }
      m.scale.setScalar(1);
      const x = pk.side < 0 ? pk.tx + 0.4 - out : pk.tx + 0.6 + out;
      m.position.set(x, this.H - pk.ty - 0.45, 0.05);
      m.rotation.y = pk.side < 0 ? -0.5 : 0.5;
    });
  },

  syncGas(G) {
    const g = G.gas;
    this.gasMesh.visible = !!g;
    for (const p of this.gasPuffs) p.visible = !!g;
    if (!g) return;
    const x1 = g.x / TILE;
    this.gasMesh.material.color.set(G.def.world === 4 ? '#d8a860' : '#46dc5a');
    this.gasMesh.scale.set(60, this.H + 6, 7);
    this.gasMesh.position.set(x1 - 30, this.H / 2, -1);
    this.gasPuffs.forEach((p, i) => {
      const y = (i / this.gasPuffs.length) * this.H;
      const r = 1.4 + Math.sin(Game.frame * 0.03 + i) * 0.4;
      p.position.set(x1 + Math.sin(Game.frame * 0.05 + i * 2) * 0.5, y, -0.5 + (i % 3) - 1);
      p.scale.setScalar(r);
    });
  },

  syncLights(G, cx, cy) {
    const P = this.points;
    const p = G.player;
    const list = [];
    if (this.dark) list.push({ x: p.cx, y: p.cy, c: G.skin === 'hamster' ? 0xff9070 : 0xffe0b8, i: G.skin === 'hamster' ? 9 : 7, d: G.skin === 'hamster' ? 15 : 12, z: 2.2, pri: 0 });
    const cand = [];
    for (const f of this.flames) {
      const tq = f.userData.torch;
      const dx = tq.x / TILE - cx;
      if (Math.abs(dx) < 20) cand.push({ x: tq.x, y: tq.y, c: 0xff9a40, i: 5, d: 9, z: 0.4, pri: Math.abs(dx) });
      f.scale.y = 0.8 + Math.sin(Game.frame * 0.4 + tq.x) * 0.25;
    }
    for (const ex of G.exits) cand.push({ x: ex.x + 13, y: ex.y + 20, c: 0xb060ff, i: 2.2, d: 7, z: 1, pri: Math.abs(ex.x / TILE - cx) - 4 });
    for (const pr of G.projs) if (pr.owner === 'player' && this.dark) cand.push({ x: pr.x, y: pr.y, c: 0x9ad8ff, i: 1.4, d: 4, z: 0.5, pri: 2 });
    for (const it of G.items) if ((it.kind === 'power' || it.kind === 'orb') && Math.abs(it.x / TILE - cx) < 16) cand.push({ x: it.x + 6, y: it.y + 6, c: 0xffffff, i: 1.2, d: 4, z: 0.8, pri: 5 });
    if (this.dark && this.lavaSpots) for (const ls of this.lavaSpots) cand.push(ls);
    cand.sort((a, b) => a.pri - b.pri);
    for (const c of cand) { if (list.length >= P.length) break; list.push(c); }
    P.forEach((l, i) => {
      const c = list[i];
      if (!c) { l.intensity = 0; return; }
      l.position.set(c.x / TILE, this.H - c.y / TILE, c.z);
      l.color.setHex(c.c); l.intensity = c.i * (this.dark ? 1 : 0.5); l.distance = c.d;
    });
  },

  findLava(camX) {
    const L = this.L;
    const out = [];
    const x0 = Math.max(0, Math.floor(camX - 18)), x1 = Math.min(L.w - 1, Math.floor(camX + 18));
    for (let x = x0; x <= x1; x += 4) for (let y = 0; y < L.h; y++) {
      if (L.get(x, y) === T.LAVA && L.get(x, y - 1) !== T.LAVA) { out.push({ x: x * TILE + 8, y: y * TILE, c: 0xff7a20, i: 2.4, d: 6, z: 0.6, pri: 3 + Math.abs(x - camX) * 0.3 }); break; }
    }
    return out;
  },

  updateAnimTextures() {
    const f = Game.frame;
    if (f % 8 === 0) {
      const A = tileAtlas(1);
      this.lavaCanvas[1].drawImage(A['lava' + (Math.floor(f / 8) % 4)], 0, 0); this.lavaTex.needsUpdate = true;
    }
    if (f % 16 === 0) {
      const A = tileAtlas(1), bf = Math.floor(f / 16) % 2;
      this.bonCanvas[1].drawImage(A['bon' + bf], 0, 0); this.bonTex.needsUpdate = true;
      this.powCanvas[1].drawImage(A['pow' + bf], 0, 0); this.powTex.needsUpdate = true;
    }
  },

  setCamera(camPxX, camPxY, shakeX, shakeY) {
    const cam = this.camera;
    const fov = (cam.fov * Math.PI) / 180;
    const dist = (VH / TILE / 2) / Math.tan(fov / 2);
    const cx = (camPxX + VW / 2) / TILE + shakeX, cy = this.H - (camPxY + VH / 2) / TILE + shakeY;
    cam.position.set(cx, cy + 3.4, dist);
    cam.lookAt(cx, cy + 0.35, 0);
    this.sun.position.set(cx - 8, cy + 18, 14); this.sun.target.position.set(cx, cy, 0);
    for (const o of this.back.children) {
      if (o.userData.par) { o.position.x = cx; o.userData.tex.offset.x = cx * o.userData.par; }
      if (o.userData.follow) o.position.x = cx * o.userData.follow + (o.isPoints ? 0 : 16);
    }
    return { cx, cy };
  },

  render(G) {
    if (!this.ok) return;
    if (G.state === 'menu' || G.state === 'boot' || !G.player) { this.renderMenu(G); return; }
    if (this.L !== G.level) this.setLevel(G.level);
    let shx = 0, shy = 0;
    if (G.shakeT > 0) { shx = rand(-1, 1) * G.shakeMag * (G.shakeT / 14) / TILE; shy = rand(-1, 1) * G.shakeMag * (G.shakeT / 14) / TILE; }
    G.camR.x = Math.round(G.cam.x); G.camR.y = Math.round(G.cam.y);
    const { cx, cy } = this.setCamera(G.cam.x, G.cam.y, shx, shy);
    this.updateChunks(cx - VW / TILE / 2);
    this.updateAnimTextures();
    this.syncEntities(G, cx);
    this.syncParticles(G);
    this.syncWeather(G, cx, cy);
    this.syncGas(G);
    this.syncPeeks(G);
    if (G.frame % 20 === 0 || !this.lavaSpots) this.lavaSpots = this.findLava(cx);
    this.syncLights(G, cx, cy);
    let boost = 0;
    if (G.flashT > 0) boost = (G.flashT / 14) * 2.5;
    if (G.superFlash > 0) boost = Math.max(boost, (G.superFlash / 18) * 2);
    this.hemi.intensity = this.baseHemi + boost;
    this.renderer.render(this.scene, this.camera);
  },

  renderMenu(G) {
    const D = G.demo;
    if (!D) return;
    if (this.L !== D.L) { this.setLevel(D.L); }
    const maxX = D.L.w * TILE - VW;
    if (D.x > maxX) D.x = 0;
    const { cx } = this.setCamera(D.x, D.L.h * TILE - VH, 0, 0);
    this.updateChunks(cx - VW / TILE / 2);
    this.updateAnimTextures();
    for (const [, v] of this.views) { this.dyn.remove(v.obj); if (v.shadow) this.dyn.remove(v.shadow); }
    this.views.clear();
    this.partMesh.count = 0;
    this.ringPool.forEach((r) => { r.visible = false; });
    this.ghostPool.forEach((r) => { r.visible = false; });
    this.weather.visible = false; this.gasMesh.visible = false; this.gasPuffs.forEach((p) => { p.visible = false; });
    if (this.peekPool) this.peekPool.forEach((m) => { m.visible = false; });
    this.points.forEach((l) => { l.intensity = 0; });
    this.hemi.intensity = this.baseHemi;
    this.renderer.render(this.scene, this.camera);
  },

  project(x, y) {
    const v = this._p.set(x / TILE, this.H - y / TILE, 0).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.W, y: ((1 - v.y) / 2) * this.Hpx };
  },

  // Foto 3D de una skin para la tienda.
  snapshot(skinId, scale) {
    if (!this.ok) return null;
    this._snaps = this._snaps || {};
    const key = skinId + 'x' + (scale || 1);
    if (this._snaps[key]) return this._snaps[key];
    const W = 96 * (scale || 1), H = 128 * (scale || 1);
    const rt = new THREE.WebGLRenderTarget(W, H);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 2.4));
    const dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(2, 3, 4); scene.add(dl);
    const v = this.humanoid('skin_' + skinId, SKIN_PAL[skinId] || SKIN_PAL.clasico, 0, true);
    v.yaw.rotation.y = 0.55;
    v.armR.rotation.x = -0.4; v.legL.rotation.x = 0.3; v.legR.rotation.x = -0.3;
    if (skinId === 'arcoiris') for (const m of v.mats.all) m.color.setRGB(1, 1, 1);
    scene.add(v.root);
    const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
    cam.position.set(0, 1.0, 3.6); cam.lookAt(0, 0.78, 0);
    this.renderer.setRenderTarget(rt);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear();
    this.renderer.render(scene, cam);
    const buf = new Uint8Array(W * H * 4);
    this.renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
    this.renderer.setRenderTarget(null);
    rt.dispose();
    const [c, g] = mkCanvas(W, H);
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    g.putImageData(img, 0, 0);
    this._snaps[key] = c;
    return c;
  },
};
