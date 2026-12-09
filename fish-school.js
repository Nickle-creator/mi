(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ------------------------------------------------------------------
     Dot-art fish. Only fish, thirteen kinds. Each one is built from a
     parametric outline (body profile, tail, fins, pattern, eye) on a
     small grid and drawn as round dots, rim-lit like Jerry. The sprite
     for every swim frame is painted once onto a tiny offscreen canvas,
     so each frame on screen is a single drawImage, not hundreds of dots.

     Every fish rolls its own colours: one for the body and a second for
     the details (fins, stripes, spots, tail), plus its own length, depth,
     pattern and swim wave.
  ------------------------------------------------------------------- */

  const FRAMES = 6;

  /* body colour + detail colour, night values; paper values are derived */
  const COMBOS = [
    { b: [236, 196, 98],  d: [255, 128, 78]  },   /* gold, orange */
    { b: [118, 198, 206], d: [250, 232, 186] },   /* teal, cream */
    { b: [232, 132, 132], d: [255, 218, 168] },   /* coral, apricot */
    { b: [110, 204, 160], d: [244, 226, 120] },   /* jade, lemon */
    { b: [132, 152, 218], d: [190, 234, 242] },   /* periwinkle, ice */
    { b: [232, 222, 200], d: [222, 112, 88]  },   /* bone, vermilion */
    { b: [255, 170, 82],  d: [255, 242, 204] },   /* amber, cream */
    { b: [176, 142, 216], d: [122, 224, 204] },   /* violet, mint */
    { b: [100, 190, 236], d: [255, 202, 92]  },   /* sky, saffron */
    { b: [192, 208, 102], d: [92, 172, 142]  },   /* olive, sea green */
    { b: [150, 164, 186], d: [240, 200, 120] },   /* slate, honey */
    { b: [226, 150, 190], d: [150, 226, 226] }    /* orchid, aqua */
  ];
  const EYE_NIGHT = [255, 250, 236], EYE_PAPER = [22, 16, 12];

  /* nose-left outline parameters.
     body/tail: columns. depth: half height in rows. peak: where the body is deepest (0..1).
     p: roundness of the nose (small = blunt). ped: half height at the tail stalk.
     tailType: fork | lunate | veil | round, spread: tail half height at its tip,
     notch: depth of the fork (0..1). dorsal/anal: {a,b,h,shape}. pec: {u,l}. */
  const SPECIES = [
    { name: 'minnow', body: 12, tail: 5, depth: 2.4, peak: 0.4, p: 0.55, ped: 1, tailType: 'fork', spread: 2.6, notch: 0.45,
      dorsal: { a: 0.38, b: 0.6, h: 1.2, shape: 'tri' }, anal: null, pec: { u: 0.3, l: 2 }, pattern: 'lateral', alt: ['plain', 'speckle'], eyeU: 0.12, wave: 1.1, speed: 1.1 },
    { name: 'herring', body: 18, tail: 6, depth: 2.7, peak: 0.4, p: 0.5, ped: 1.3, tailType: 'fork', spread: 3.4, notch: 0.5,
      dorsal: { a: 0.4, b: 0.56, h: 1.4, shape: 'tri' }, anal: { a: 0.68, b: 0.82, h: 1, shape: 'tri' }, pec: { u: 0.27, l: 3 }, pattern: 'lateral', alt: ['backstripes', 'plain'], eyeU: 0.1, wave: 1.3, speed: 1.1 },
    { name: 'goldfish', body: 16, tail: 11, depth: 5.2, peak: 0.45, p: 0.6, ped: 1.4, tailType: 'veil', spread: 6.2, notch: 0.25,
      dorsal: { a: 0.2, b: 0.7, h: 3.2, shape: 'sweep' }, anal: { a: 0.62, b: 0.8, h: 2, shape: 'tri' }, pec: { u: 0.3, l: 4 }, pattern: 'plain', alt: ['blotch', 'speckle'], eyeU: 0.12, wave: 1.1, speed: 0.85 },
    { name: 'clownfish', body: 17, tail: 5, depth: 4.4, peak: 0.5, p: 0.55, ped: 2, tailType: 'round', spread: 3.4, notch: 0,
      dorsal: { a: 0.15, b: 0.85, h: 1.8, shape: 'long' }, anal: { a: 0.62, b: 0.8, h: 1.2, shape: 'tri' }, pec: { u: 0.3, l: 3 }, pattern: 'bands', alt: ['bands'], eyeU: 0.1, wave: 0.8, speed: 0.95, pal: [0, 2, 5, 6] },
    { name: 'angelfish', body: 14, tail: 6, depth: 6.4, peak: 0.5, p: 0.7, ped: 1.6, tailType: 'fork', spread: 3, notch: 0.2,
      dorsal: { a: 0.3, b: 0.8, h: 6, shape: 'sweep' }, anal: { a: 0.35, b: 0.85, h: 5.4, shape: 'sweep' }, pec: { u: 0.3, l: 3 }, pattern: 'stripes2', alt: ['plain', 'bar'], eyeU: 0.14, wave: 0.7, speed: 0.8 },
    { name: 'pufferfish', body: 14, tail: 4, depth: 6.2, peak: 0.52, p: 0.75, ped: 1.6, tailType: 'round', spread: 2.6, notch: 0,
      dorsal: { a: 0.6, b: 0.76, h: 1.6, shape: 'tri' }, anal: { a: 0.6, b: 0.74, h: 1.2, shape: 'tri' }, pec: { u: 0.34, l: 4 }, pattern: 'spots', alt: ['speckle', 'plain'], eyeU: 0.16, wave: 0.5, speed: 0.72, spikes: true },
    { name: 'mackerel', body: 24, tail: 8, depth: 4.4, peak: 0.38, p: 0.5, ped: 1, tailType: 'lunate', spread: 5.2, notch: 0.62,
      dorsal: { a: 0.3, b: 0.4, h: 2.2, shape: 'tri' }, anal: { a: 0.62, b: 0.7, h: 1.4, shape: 'tri' }, pec: { u: 0.26, l: 3 }, pattern: 'backstripes', alt: ['lateral', 'plain'], eyeU: 0.09, wave: 1, speed: 1.2 },
    { name: 'butterflyfish', body: 13, tail: 4, depth: 6, peak: 0.5, p: 0.8, ped: 1.5, tailType: 'round', spread: 3,
      notch: 0, dorsal: { a: 0.2, b: 0.86, h: 2.2, shape: 'long' }, anal: { a: 0.3, b: 0.8, h: 1.8, shape: 'long' }, pec: { u: 0.3, l: 3 }, pattern: 'bar', alt: ['stripes2', 'bands'], eyeU: 0.15, wave: 0.6, speed: 0.78 },
    { name: 'tang', body: 17, tail: 6, depth: 5.5, peak: 0.5, p: 0.7, ped: 1.3, tailType: 'lunate', spread: 4, notch: 0.5,
      dorsal: { a: 0.2, b: 0.9, h: 2.2, shape: 'long' }, anal: { a: 0.45, b: 0.9, h: 1.8, shape: 'long' }, pec: { u: 0.3, l: 3 }, pattern: 'lateral', alt: ['plain', 'spots'], eyeU: 0.12, wave: 0.8, speed: 0.9 },
    { name: 'lanternfish', body: 18, tail: 6, depth: 3.6, peak: 0.4, p: 0.55, ped: 1.2, tailType: 'fork', spread: 3.6, notch: 0.45,
      dorsal: { a: 0.45, b: 0.58, h: 1.6, shape: 'tri' }, anal: null, pec: { u: 0.28, l: 3 }, pattern: 'plain', alt: ['plain'], eyeU: 0.1, wave: 1, speed: 0.9, lure: true, photo: true },
    { name: 'koi', body: 22, tail: 9, depth: 5, peak: 0.45, p: 0.55, ped: 1.5, tailType: 'veil', spread: 4.6, notch: 0.3,
      dorsal: { a: 0.42, b: 0.74, h: 1.6, shape: 'tri' }, anal: { a: 0.62, b: 0.76, h: 1.2, shape: 'tri' }, pec: { u: 0.28, l: 4 }, pattern: 'blotch', alt: ['blotch', 'spots'], eyeU: 0.1, wave: 1.1, speed: 0.78, pal: [5, 1, 10, 2] },
    { name: 'barracuda', body: 26, tail: 6, depth: 2.7, peak: 0.6, p: 0.42, ped: 1.2, tailType: 'fork', spread: 3.6, notch: 0.45,
      dorsal: { a: 0.72, b: 0.86, h: 2, shape: 'tri' }, anal: { a: 0.7, b: 0.84, h: 1.6, shape: 'tri' }, pec: { u: 0.28, l: 3 }, pattern: 'bars', alt: ['lateral', 'plain'], eyeU: 0.07, wave: 1.5, speed: 1.25 },
    { name: 'catfish', body: 20, tail: 7, depth: 3.7, peak: 0.4, p: 0.6, ped: 1.4, tailType: 'round', spread: 3.4, notch: 0,
      dorsal: { a: 0.32, b: 0.46, h: 2, shape: 'tri' }, anal: { a: 0.5, b: 0.9, h: 1.6, shape: 'long' }, pec: { u: 0.25, l: 3 }, pattern: 'speckle', alt: ['blotch', 'plain'], eyeU: 0.1, wave: 1, speed: 0.85, barbels: true }
  ];

  const canvas = document.createElement('canvas');
  canvas.id = 'asciiFishSchool';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100vw', height: '100vh',
    zIndex: '15', pointerEvents: 'none', userSelect: 'none',
    overflow: 'hidden'
  });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) { canvas.remove(); return; }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const random = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const cssRgb = (c) => 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
  function hash(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y, s) {                     /* smooth value noise */
    const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  }

  let width = 0, height = 0;
  let schools = [];
  let lastFrame = 0;
  let nextSchoolAt = performance.now() + random(800, 1600);
  let lastScareAt = 0;
  let frameHandle = 0;
  let canvasHasInk = false;
  const frameInterval = 1000 / 30;
  const jellyReactionRange = 170;
  let paper = document.documentElement.dataset.theme === 'night' ? 0 : 1;
  let scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
  let textRects = [], lastTextScan = -Infinity;
  let bag = [], lastSpecies = -1, lastCombo = -1;

  const debug = /[?&]fishdebug(?:=|&|$)/.test(location.search);
  if (debug) {
    window.__asciiFish = {
      count: () => schools.reduce((n, s) => n + s.fishes.length, 0),
      schools: () => schools.length,
      species: SPECIES.map((s) => s.name)
    };
  }

  function refreshTextRects(now) {
    if (now - lastTextScan < 240) return;
    if (!schools.length) return;
    lastTextScan = now;
    const next = [];
    const range = document.createRange();
    document.querySelectorAll('h1,h2,h3,h4,p,li,a,figcaption,blockquote,dt,dd,label,small,caption,td,th').forEach((el) => {
      if (el.closest('.mast') || !el.textContent.trim()) return;
      if (el.closest('.js .reveal:not(.in)')) return;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.1) return;
      range.selectNodeContents(el);
      for (const rect of range.getClientRects()) {
        if (rect.width > 0 && rect.height > 0) next.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
      }
    });
    textRects = next;
  }

  function overlapsText(left, top, right, bottom) {
    return textRects.some((r) => left < r.right && right > r.left && top < r.bottom && bottom > r.top);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    canvasHasInk = false;
  }
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', () => {
    scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
  }, { passive: true });
  resize();

  /* ---------------- fish construction ---------------- */

  function nextSpecies() {
    if (!bag.length) {
      bag = SPECIES.map((_, i) => i).sort(() => Math.random() - 0.5);
      if (bag[bag.length - 1] === lastSpecies) bag.unshift(bag.pop());
    }
    lastSpecies = bag.pop();
    return SPECIES[lastSpecies];
  }

  function nextCombo(sp) {
    const pool = sp.pal || COMBOS.map((_, i) => i);
    let i = pick(pool), guard = 0;
    while (i === lastCombo && guard++ < 4) i = pick(pool);
    lastCombo = i;
    return COMBOS[i];
  }

  function buildFish(sp, size, combo) {
    const lenK = random(0.9, 1.12), depthK = random(0.9, 1.12);
    const f = {
      sp, combo,
      body: Math.max(8, Math.round(sp.body * lenK)),
      tail: Math.max(3, Math.round(sp.tail * random(0.9, 1.12))),
      depth: sp.depth * depthK,
      wave: sp.wave * random(0.8, 1.25),
      pattern: Math.random() < 0.3 ? pick(sp.alt) : sp.pattern,
      seed: Math.floor(random(1, 9999)),
      bands: Math.random() < 0.5 ? [0.3, 0.56, 0.8] : [0.26, 0.52, 0.78]
    };
    f.len = f.body + f.tail;
    f.R = Math.ceil(Math.max(f.depth + (sp.dorsal ? sp.dorsal.h : 0), f.depth + (sp.anal ? sp.anal.h : 0), sp.spread, 5)) + Math.ceil(f.wave) + 3;
    f.XO = 7;
    f.cols = f.len + f.XO + 1;
    f.rows = f.R * 2 + 1;
    f.size = size;
    f.dot = Math.max(2, Math.round(2.8 * size));
    f.cell = f.dot + Math.max(1, Math.round(f.dot * 0.55));
    f.pad = Math.round(f.dot * 3.6);
    f.grids = [];
    f.sprites = [[], []];
    return f;
  }

  function halfBody(f, u) {
    const sp = f.sp;
    const k = Math.log(0.5) / Math.log(sp.peak);
    let h = f.depth * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), k)), sp.p);
    if (u > 0.72) h = h + (sp.ped - h) * smooth((u - 0.72) / 0.28);
    return Math.max(h, 0);
  }

  /* categories: 1 body, 2 belly, 3 detail, 4 fin, 5 eye, 6 glow */
  function makeGrid(f, fr) {
    const sp = f.sp, cols = f.cols, rows = f.rows, R = f.R, XO = f.XO;
    const g = new Uint8Array(cols * rows);
    const sh = new Float32Array(cols * rows);
    const ph = (Math.PI * 2 * fr) / FRAMES;
    const dy = (x) => {
      const u = clamp(x / f.len, 0, 1);
      return Math.round(f.wave * Math.pow(u, 1.45) * Math.sin(ph - x * 0.3));
    };
    function set(x, y, cat, shade) {
      const gx = cols - 1 - (x + XO);               /* mirrored: nose to the right */
      const gy = y + (x >= 0 ? dy(x) : 0) + R;
      if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return;
      const i = gy * cols + gx;
      if (g[i] === 5 && cat !== 5) return;
      g[i] = cat; sh[i] = shade;
    }
    const eyeX = Math.round(sp.eyeU * f.body);
    const tops = [];

    /* body */
    for (let x = 0; x < f.body; x++) {
      const u = (x + 0.5) / f.body;
      const h = halfBody(f, u);
      if (h < 0.3) continue;
      const lim = Math.max(0, Math.floor(h - 0.15));
      tops[x] = lim;
      for (let y = -lim; y <= lim; y++) {
        const t = y / Math.max(h, 1);
        let cat = t > 0.5 ? 2 : 1;
        const pat = f.pattern;
        if (pat === 'lateral') { if (y === Math.round(-h * 0.1) && u > 0.14 && u < 0.92) cat = 3; }
        else if (pat === 'bands') { for (const b of f.bands) if (Math.abs(u - b) * f.body < 1.1) cat = 3; }
        else if (pat === 'stripes2') { if (Math.abs(u - 0.38) * f.body < 0.65 || Math.abs(u - 0.62) * f.body < 0.65) cat = 3; }
        else if (pat === 'bar') { if (x >= eyeX - 1 && x <= eyeX) cat = 3; }
        else if (pat === 'spots') { if (hash(x, y, f.seed) > 0.82 && u > 0.2) cat = 3; }
        else if (pat === 'speckle') { if (hash(x, y, f.seed) > 0.9) cat = 3; }
        else if (pat === 'blotch') { if (noise(x * 0.3, y * 0.36, f.seed) > 0.6 && u > 0.12) cat = 3; }
        else if (pat === 'backstripes') { if (t < -0.1 && t > -0.9 && (x + 2 * y + 40) % 5 === 0 && u > 0.12) cat = 3; }
        else if (pat === 'bars') { if (x % 5 === 2 && t < 0.35 && u > 0.2) cat = 3; }
        set(x, y, cat, t);
      }
      if (sp.spikes && x % 3 === 1 && u > 0.2 && u < 0.85) { set(x, -lim - 1, 4, 1); set(x, lim + 1, 4, 1); }
    }

    /* eye */
    const eh = tops[eyeX] || Math.floor(f.depth);
    set(eyeX, -Math.round(Math.max(1, eh * 0.35)), 5, 0);

    /* tail */
    for (let xt = 0; xt < f.tail; xt++) {
      const x = f.body + xt, v = (xt + 0.5) / f.tail;
      let ht = sp.ped + (sp.spread - sp.ped) * Math.pow(v, 0.85);
      if (sp.tailType === 'veil') ht *= 1 + 0.16 * Math.sin(v * 9 + 1);
      const notch = sp.notch * Math.pow(v, 1.2) * ht;
      const lim = Math.floor(ht);
      for (let y = -lim; y <= lim; y++) {
        if (Math.abs(y) < notch) continue;
        const outer = Math.abs(y) > ht - 1.2 || v > 0.84;
        if (xt < 2) set(x, y, 1, y / Math.max(ht, 1)); else set(x, y, 4, outer ? 0.85 : 0.45);
      }
    }

    /* dorsal and anal fins */
    function fin(def, down) {
      if (!def) return;
      const x0 = Math.floor(def.a * f.body), x1 = Math.floor(def.b * f.body);
      for (let x = x0; x <= x1; x++) {
        const w = (x1 === x0) ? 0.5 : (x - x0) / (x1 - x0);
        let hh;
        if (def.shape === 'tri') hh = def.h * (1 - Math.abs(2 * w - 1));
        else if (def.shape === 'sweep') hh = def.h * (w < 0.18 ? w / 0.18 : 1 - (w - 0.18) / 0.82 * 0.85);
        else hh = def.h * (0.6 + 0.25 * Math.sin(w * Math.PI));
        const edge = tops[x] === undefined ? Math.floor(f.depth) : tops[x];
        const n = Math.round(hh);
        for (let k = 1; k <= n; k++) set(x, down ? edge + k : -edge - k, 4, k / Math.max(n, 1));
      }
    }
    fin(sp.dorsal, false);
    fin(sp.anal, true);

    /* pectoral fin, flaps with the swim frame */
    const flap = [0, 1, 1, 0, -1, -1][fr];
    const px = Math.round(sp.pec.u * f.body), py = Math.round(f.depth * 0.18);
    for (let i = 0; i < sp.pec.l; i++) set(px + i, py + Math.round(i * 0.5) + (i > 0 ? flap : 0), 4, 0.6 + i * 0.1);

    /* extras */
    if (sp.barbels) for (let i = 1; i <= 3; i++) { set(-i, 1 + Math.floor(i / 2), 4, 0.8); set(-i, 2 + Math.floor(i / 2), 4, 0.8); }
    if (sp.lure) {
      const lx = Math.round(0.28 * f.body), top = tops[lx] || Math.floor(f.depth);
      for (let i = 1; i <= 4; i++) set(lx - i, -top - i, 4, 0.9);
      set(lx - 5, -top - 4, 6, 1); set(lx - 5, -top - 5, 6, 1); set(lx - 4, -top - 5, 6, 1);
    }
    if (sp.photo) for (let x = 3; x < f.body - 3; x += 3) { const l = tops[x]; if (l !== undefined) set(x, Math.max(0, l - 1), 6, 1); }

    return { g, sh };
  }

  /* paint one frame of one theme to an offscreen canvas */
  function makeSprite(f, fr, theme) {
    const grid = f.grids[fr] || (f.grids[fr] = makeGrid(f, fr));
    const { g, sh } = grid;
    const cols = f.cols, rows = f.rows, cell = f.cell, dot = f.dot, pad = f.pad;
    const c = document.createElement('canvas');
    c.width = cols * cell + pad * 2;
    c.height = rows * cell + pad * 2;
    const x = c.getContext('2d');
    const night = theme === 0;
    const B = night ? f.combo.b : f.combo.b.map((v) => Math.round(v * 0.5));
    const D = night ? f.combo.d : f.combo.d.map((v) => Math.round(v * 0.42));
    const BELLY = night ? mix(B, [255, 255, 255], 0.3) : B.map((v) => Math.min(255, Math.round(v * 1.18)));
    const GLOW = night ? mix(D, [255, 255, 255], 0.45) : D;
    const EYE = night ? EYE_NIGHT : EYE_PAPER;
    const boost = night ? 0 : 0.22;
    const pulse = 0.5 + 0.5 * Math.sin((Math.PI * 2 * fr) / FRAMES);

    function at(gx, gy) { return gx < 0 || gx >= cols || gy < 0 || gy >= rows ? 0 : g[gy * cols + gx]; }
    function dotAt(cx, cy, r, col, a) {
      x.globalAlpha = clamp(a, 0, 1);
      x.fillStyle = cssRgb(col);
      x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
    }

    /* light given off: soft overlapping halos under every dot */
    const gk = night ? 1 : 0.35;
    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const cat = g[gy * cols + gx];
        if (!cat || cat === 5) continue;
        const cx = pad + gx * cell + cell / 2, cy = pad + gy * cell + cell / 2;
        const col = cat === 6 ? GLOW : (cat === 3 || cat === 4) ? D : (cat === 2 ? BELLY : B);
        const big = cat === 6 ? 2.6 : (cat === 4 ? 1.7 : 1.9);
        const al = cat === 6 ? 0.2 : (cat === 4 ? 0.04 : 0.1);
        dotAt(cx, cy, dot * big, col, al * gk);
        dotAt(cx, cy, dot * big * 0.55, col, al * 1.1 * gk);
      }
    }

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const cat = g[gy * cols + gx];
        if (!cat) continue;
        const cx = pad + gx * cell + cell / 2, cy = pad + gy * cell + cell / 2;
        const s = sh[gy * cols + gx];
        if (cat === 1 || cat === 2) {
          const rim = !at(gx - 1, gy) || !at(gx + 1, gy) || !at(gx, gy - 1) || !at(gx, gy + 1);
          const lum = (night ? 0.95 : 0.8) + 0.3 * s + (rim ? 0.16 : 0);
          const base = cat === 2 ? BELLY : B;
          const col = base.map((v) => clamp(Math.round(v * lum), 0, 255));
                    dotAt(cx, cy, dot * 0.5, col, (rim ? 1 : 0.8) + boost);
        } else if (cat === 3) {
          dotAt(cx, cy, dot * 0.5, D, 0.9 + boost * 0.5);
        } else if (cat === 4) {
          if (s > 0.9 && ((gx + gy) & 1)) continue;
          dotAt(cx, cy, dot * 0.44, D, 0.55 + 0.3 * s + boost);
        } else if (cat === 5) {
          dotAt(cx, cy, dot * 0.55, EYE, 1);
        } else if (cat === 6) {
                    dotAt(cx, cy, dot * 0.44, GLOW, 0.55 + 0.45 * pulse);
        }
      }
    }
    x.globalAlpha = 1;
    return { c, ay: pad + f.R * cell + cell / 2, w: c.width };
  }

  function spriteFor(f, fr, theme) {
    const list = f.sprites[theme];
    return list[fr] || (list[fr] = makeSprite(f, fr, theme));
  }

  function spawnGroup(now, count) {
    const direction = Math.random() < 0.5 ? 1 : -1;
    const swarmType = Math.floor(Math.random() * 3); /* 0 tight, 1 loose, 2 mixed */
    const lane = random(Math.max(110, height * 0.14), Math.max(160, height * 0.86));
    const spread = swarmType === 0 ? random(12, 22) : (swarmType === 1 ? random(30, 52) : random(20, 34));
    const baseSpeed = random(650, 1040);
    const school = { fishes: [], direction, startleSent: false };
    const lead = nextSpecies();
    for (let i = 0; i < count; i++) {
      const sp = (i === 0 || Math.random() < 0.65) ? lead : nextSpecies();
      const size = Math.exp(random(Math.log(0.75), Math.log(1.9)));
      const fish = buildFish(sp, size, nextCombo(sp));
      const delay = i * random(0.035, 0.105);
      const w = fish.len * fish.cell;
      fish.width = w;
      fish.direction = direction;
      fish.speed = baseSpeed * random(0.87, 1.16) * (1.12 - 0.22 * clamp((size - 0.5) / 1.5, 0, 1)) * sp.speed;
      fish.x = direction > 0 ? -w - random(20, 90) - i * 24 * size : width + w + random(20, 90) + i * 24 * size;
      fish.dy = scrollY + lane + (i - (count - 1) / 2) * spread + random(-9, 9);
      fish.phase = random(0, Math.PI * 2);
      fish.tune = random(0, 100);
      fish.beat = 2.4 + fish.speed / 560;          /* tail beats per second */
      fish.bodyAlpha = random(0.78, 1) * (size > 1.5 ? 0.9 : 1);
      fish.bornAt = now + delay * 1000;
      school.fishes.push(fish);
    }
    schools.push(school);
    nextSchoolAt = now + random(1800, 2900);
  }

  function jellyCenter() {
    const root = document.getElementById('asciiJellyfish');
    if (!root) return null;
    const rect = root.getBoundingClientRect();
    return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.31 };
  }

  function drawFish(fish, now) {
    if (now < fish.bornAt) return;
    const age = (now - fish.bornAt) * 0.001;
    const swimY = (fish.dy - scrollY) + Math.sin(age * 8.8 + fish.phase) * 3.5 * fish.size;
    const tilt = Math.sin(age * 5.4 + fish.phase) * 0.04;
    const fr = Math.floor(age * fish.beat * FRAMES + fish.tune) % FRAMES;
    const hw = (fish.cols * fish.cell) / 2, hh = (fish.rows * fish.cell) / 2;
    const shimmer = 0.88 + 0.12 * Math.sin(age * 2.6 + fish.tune);
    const a = fish.bodyAlpha * shimmer * 1;

    ctx.save();
    ctx.translate(fish.x, swimY);
    if (fish.direction < 0) ctx.scale(-1, 1);
    ctx.rotate(tilt);
    if (paper < 0.995) {
      const s = spriteFor(fish, fr, 0);
      ctx.globalAlpha = a * (1 - paper);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(s.c, -s.w / 2, -s.ay);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (paper > 0.005) {
      const s = spriteFor(fish, fr, 1);
      ctx.globalAlpha = a * paper;
      ctx.drawImage(s.c, -s.w / 2, -s.ay);
    }
    ctx.restore();
  }

  function animate(now) {
    frameHandle = 0;
    if (document.hidden) {
      lastFrame = 0;
      frameHandle = requestAnimationFrame(animate);
      return;
    }
    if (lastFrame && now - lastFrame < frameInterval) {
      frameHandle = requestAnimationFrame(animate);
      return;
    }
    const dt = lastFrame ? Math.min(0.05, (now - lastFrame) * 0.001) : 0.016;
    lastFrame = now;
    const paperTarget = document.documentElement.dataset.theme === 'night' ? 0 : 1;
    paper += (paperTarget - paper) * Math.min(1, dt * 4);
    if (Math.abs(paperTarget - paper) < 0.005) paper = paperTarget;
    if (now >= nextSchoolAt && schools.reduce((n, s) => n + s.fishes.length, 0) < 24) {
      const r = Math.random();
      const count = r < 0.22 ? 1 : (r < 0.48 ? 2 : (r < 0.78 ? 3 : 4));
      spawnGroup(now, count);
    }

    if (schools.length || canvasHasInk) ctx.clearRect(0, 0, width, height);
    let drewFish = false;
    const jelly = jellyCenter();
    for (let s = schools.length - 1; s >= 0; s--) {
      const school = schools[s];
      for (let i = school.fishes.length - 1; i >= 0; i--) {
        const fish = school.fishes[i];
        if (now < fish.bornAt) continue;
        fish.x += fish.direction * fish.speed * dt;
        const centerX = fish.x + fish.direction * fish.width * 0.5;
        const centerY = (fish.dy - scrollY) + Math.sin((now - fish.bornAt) * 0.0088 + fish.phase) * 4.5;

        if (jelly && !school.startleSent && now - lastScareAt > 1250 &&
            Math.hypot(jelly.x - centerX, jelly.y - centerY) < jellyReactionRange) {
          school.startleSent = true;
          lastScareAt = now;
          window.dispatchEvent(new CustomEvent('ascii-fish-rush', {
            detail: { x: centerX, y: centerY, direction: fish.direction, speed: fish.speed }
          }));
        }

        drawFish(fish, now);
        drewFish = true;
        const off = fish.width + 120;
        const offscreen = fish.direction > 0 ? fish.x > width + off : fish.x < -off;
        if (offscreen) school.fishes.splice(i, 1);
      }
      if (!school.fishes.length) schools.splice(s, 1);
    }

    canvasHasInk = drewFish;
    if (!frameHandle) frameHandle = requestAnimationFrame(animate);
  }

  if (debug) {
    /* ?fishdebug: window.__asciiFish.sheet(theme, frame) returns a canvas with every kind once */
    window.__asciiFish.sheet = (theme, fr) => {
      const out = document.createElement('canvas');
      out.width = 1180; out.height = 14 * 130;
      const o = out.getContext('2d');
      SPECIES.forEach((sp, i) => {
        const f = buildFish(sp, 1.4, COMBOS[i % COMBOS.length]);
        const s = spriteFor(f, fr || 0, theme);
        o.drawImage(s.c, 20, i * 130 + 10);
        const f2 = buildFish(sp, 1.4, COMBOS[(i + 5) % COMBOS.length]);
        const s2 = spriteFor(f2, (fr || 0) + 3, theme);
        o.drawImage(s2.c, 520, i * 130 + 10);
      });
      return out;
    };
  }

  frameHandle = requestAnimationFrame(animate);
})();
