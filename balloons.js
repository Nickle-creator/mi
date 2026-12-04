/* ---- anniversary balloons: a quiet celebration that fills in as she scrolls ----
   Only appears on 14 December (test any day with ?date=12-14).
   Pixel-art paper balloons rise from below the page through the open margins, hover
   near the top, squash slightly and pop in a soft burst of paper rays and a few
   fragments. Released in small, irregular groups, tied to the furthest point she
   has scrolled (scrolling back never restarts anything). Pauses while scrolling
   fast. With reduced motion it becomes a still, gentle arrangement.
   One canvas under Jerry and the header; it never takes pointer events. */
(function () {
  if (window.__balloonsLoaded) return;
  window.__balloonsLoaded = true;

  var qd = new URLSearchParams(window.location.search).get('date'), dn = new Date();
  var pad = function (n) { return ('0' + n).slice(-2); };
  var PREVIEW_ALWAYS = true;   /* TEMPORARY: shows them every day so you can preview. Set to false to keep them to 14 December only. */
  if (!PREVIEW_ALWAYS && (qd || pad(dn.getMonth() + 1) + '-' + pad(dn.getDate())) !== '12-14') return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PX = 2;                                               /* one art pixel = 2 screen pixels */
    var VW = 0, VH = 0, narrow = false;

  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:30;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges';
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  /* printed, muted colours */
  var COLORS = [
    [118, 26, 44],   /* deep burgundy */
    [188, 128, 138], /* dusty rose */
    [148, 128, 168], /* muted lilac */
    [186, 150, 78],  /* antique gold */
    [226, 212, 186], /* cream */
    [64, 100, 74],   /* forest green */
    [206, 118, 104]  /* soft coral */
  ];
  var INK = [26, 20, 18], CREAM = [246, 236, 214], GOLD = [176, 134, 62], BANNER = [74, 14, 30];

  /* width, height in screen pixels at scale 1, belly (where it is widest), lean, silhouette */
  var SHAPES = {
    round:   [78, 88, 0.88, 0, 'round'],
    long:    [64, 104, 0.80, 0, 'round'],
    heart:   [88, 84, 0, 0, 'heart'],
    pear:    [72, 98, 1.34, 0, 'round'],
    asym:    [76, 92, 0.92, 0.09, 'round'],
    special: [104, 112, 0.88, 0, 'round']
  };
  var NAMES = ['round', 'long', 'heart', 'pear', 'asym'];

  /* a 5x7 pixel alphabet, just the letters the anniversary banner needs */
  var FONT = {
    H: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
    A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
    P: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
    Y: ['X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..'],
    N: ['X...X', 'XX..X', 'X.X.X', 'X..XX', 'X...X', 'X...X', 'X...X'],
    I: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', 'XXXXX'],
    V: ['X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..', '.X.X.'],
    E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
    R: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
    S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.']
  };
  function drawWord(g, word, x, y, fg, shadow) {
    for (var i = 0; i < word.length; i++) {
      var gl = FONT[word[i]];
      if (!gl) continue;
      for (var gy = 0; gy < 7; gy++) for (var gx = 0; gx < 5; gx++) {
        if (gl[gy][gx] !== 'X') continue;
        if (shadow) { g.fillStyle = shadow; g.fillRect(x + i * 6 + gx + 1, y + gy + 1, 1, 1); }
        g.fillStyle = fg; g.fillRect(x + i * 6 + gx, y + gy, 1, 1);
      }
    }
  }

  /* seeded noise so each balloon has its own grain */
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgb(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }

  /* clean silhouettes: a sine profile for the round shapes, the real
     two-lobed curve for the heart (no dents or ragged edges) */
  function contour(shape, w, h) {
    var s = SHAPES[shape], pts = [], i, N = 80;
    if (s[4] === 'heart') {
      var raw = [], minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
      for (i = 0; i < N; i++) {
        var u = i / N * 6.283185307;
        var px = 16 * Math.pow(Math.sin(u), 3);
        var py = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u));
        raw.push([px, py]);
        minx = Math.min(minx, px); maxx = Math.max(maxx, px);
        miny = Math.min(miny, py); maxy = Math.max(maxy, py);
      }
      raw.forEach(function (p) {
        pts.push([(p[0] - (minx + maxx) / 2) / (maxx - minx) * w, (p[1] - (miny + maxy) / 2) / (maxy - miny) * h]);
      });
      return pts;
    }
    var belly = s[2], lean = s[3];
    function half(t) { return (w / 2) * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, t)), belly)), 0.62); }
    for (i = 0; i <= N; i++) { var t = i / N; pts.push([half(t) + lean * h * (t - 0.5), -h / 2 + t * h]); }
    for (i = N - 1; i > 0; i--) { t = i / N; pts.push([-half(t) + lean * h * (t - 0.5), -h / 2 + t * h]); }
    return pts;
  }

  /* pixel sprite: a mask from the contour, five printed tones lit from the upper left,
     ordered dither, a dark one-pixel outline, a cream glint, a knot — and, for the
     anniversary one, a hanging banner with HAPPY / ANNIVERSARY in cream lettering */
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function makeSprite(shape, col, k, sc, sq) {
    var r = rng(k * 7919 + 13), s0 = SHAPES[shape], special = shape === 'special';
    var W = Math.max(9, Math.round(s0[0] * sc / PX * (sq ? 1.1 : 1)));
    var H = Math.max(9, Math.round(s0[1] * sc / PX * (sq ? 0.9 : 1)));
    if (special) { W = 64; H = 72; }                          /* one size for the hero balloon */
    var pad = 4, belt = special ? 34 : 8;
    var cw = W + pad * 2, ch = H + pad * 2 + belt, ox = cw / 2, oy = pad + H / 2;
    var m = document.createElement('canvas'); m.width = cw; m.height = ch;
    var mg = m.getContext('2d'); mg.translate(ox, oy);
    var pts = contour(shape, W, H);
    mg.beginPath(); pts.forEach(function (p, i) { i ? mg.lineTo(p[0], p[1]) : mg.moveTo(p[0], p[1]); });
    mg.closePath(); mg.fillStyle = '#000'; mg.fill();
    var md = mg.getImageData(0, 0, cw, ch).data;
    function inside(x, y) { return x >= 0 && y >= 0 && x < cw && y < ch && md[(y * cw + x) * 4 + 3] > 127; }
    var TONES = [mix(col, INK, 0.58), mix(col, INK, 0.3), col, mix(col, CREAM, 0.18), mix(col, CREAM, 0.42)];
    var edge = mix(col, INK, 0.85);
    var c = document.createElement('canvas'); c.width = cw; c.height = ch;
    var g = c.getContext('2d');
    for (var y = 0; y < ch; y++) for (var x = 0; x < cw; x++) {
      if (!inside(x, y)) continue;
      if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) { g.fillStyle = rgb(edge); g.fillRect(x, y, 1, 1); continue; }
      var nx = (x + 0.5 - ox) / (W / 2), ny = (y + 0.5 - oy) / (H / 2);
      var lit = 1 - Math.hypot(nx + 0.52, ny + 0.55) * 0.74;
      var v = lit * 3.7 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.8;
      if (r() < 0.012) v += r() < 0.5 ? -0.5 : 0.5;       /* paper grain */
      g.fillStyle = rgb(TONES[Math.max(0, Math.min(4, Math.round(v)))]);
      g.fillRect(x, y, 1, 1);
    }
    g.fillStyle = rgb(mix(CREAM, col, 0.1));                 /* glint */
    var hx = Math.round(ox - W * 0.26), hy = Math.round(oy - H * 0.3);
    g.fillRect(hx, hy, 2, 1); g.fillRect(hx, hy + 1, 1, 2);
    var kb = Math.round(oy + H / 2);                         /* neck and knot */
    g.fillStyle = rgb(edge);
    g.fillRect(Math.round(ox) - 1, kb, 2, 2);
    g.fillRect(Math.round(ox) - 2, kb + 2, 5, 1);
    g.fillRect(Math.round(ox) - 1, kb + 3, 3, 1);
    g.fillStyle = rgb(mix(col, CREAM, 0.4));
    g.fillRect(Math.round(ox), kb + 2, 1, 1);

    if (special) {
      var hyy = Math.round(oy - H * 0.18), hxx = Math.round(ox) - 2;
      var HEART = ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'];
      g.fillStyle = rgb([110, 20, 38]);                      /* a small printed heart */
      for (var ry = 0; ry < 5; ry++) for (var rx = 0; rx < 5; rx++) if (HEART[ry][rx] === 'X') g.fillRect(hxx + rx, hyy + ry, 1, 1);

      var bw = 76, bh = 24, bx = Math.round(ox - bw / 2), by = kb + 6;
      g.fillStyle = rgb(BANNER); g.fillRect(bx, by, bw, bh);
      g.fillStyle = rgb(GOLD);
      g.fillRect(bx, by, bw, 1); g.fillRect(bx, by + bh - 1, bw, 1);
      g.fillRect(bx, by, 1, bh); g.fillRect(bx + bw - 1, by, 1, bh);
      g.fillStyle = rgb(mix(GOLD, CREAM, 0.5));
      g.fillRect(bx + 2, by + 2, bw - 4, 1); g.fillRect(bx + 2, by + bh - 3, bw - 4, 1);
      for (var q = 0; q < 6; q++) {                          /* threads from the knot */
        g.fillRect(Math.round(ox) - 1 - Math.round(q * 0.5), kb + 3 + Math.round(q * 0.5), 1, 1);
        g.fillRect(Math.round(ox) + 1 + Math.round(q * 0.5), kb + 3 + Math.round(q * 0.5), 1, 1);
      }
      drawWord(g, 'HAPPY', Math.round(ox - (5 * 6 - 1) / 2), by + 4, rgb(CREAM), rgb([120, 40, 50]));
      drawWord(g, 'ANNIVERSARY', Math.round(ox - (11 * 6 - 1) / 2), by + 13, rgb(CREAM), rgb([120, 40, 50]));
    }
    return { c: c, cw: cw, ch: ch, ox: ox, oy: oy, w: (special ? 76 : W) * PX, h: H * PX, col: col };
  }

  /* the plan: 28 balloons, tied to the furthest scroll point; the last seven are the larger ones */
  var N = 28, plan = [], i;
  var order = [0, 1, 4, 2, 6, 3, 5];
  for (i = 0; i < N; i++) {
    var big = i >= N - 7;
    plan.push({
      at: i < 2 ? 0 : Math.pow((i - 2) / (N - 2), 0.62) * 0.97,
      minTime: i === 0 ? 1800 : i === 1 ? 9500 : 0,
      shape: NAMES[(i * 3 + (i >> 2)) % NAMES.length],
      color: COLORS[big ? [3, 0, 6, 2, 1, 5, 3][i - (N - 7)] : order[(i * 5 + 1) % order.length]],
      big: big, sprite: null, k: i + 1
    });
  }

  plan.splice(23, 0, { at: 0.84, minTime: 0, shape: 'special', color: COLORS[4], big: true, special: true, sprite: null, k: 99 });
  N = plan.length;

  var live = [], rays = [], frags = [], next = 0, maxP = 0, lastSpawn = 0, startT = performance.now();
  var raf = 0, lastT = 0, fastUntil = 0, lastY = window.scrollY, lastScrollT = performance.now(), frameN = 0;

  function size() {
    VW = window.innerWidth; VH = window.innerHeight; narrow = VW < 700;
    cv.width = Math.ceil(VW / PX); cv.height = Math.ceil(VH / PX);
    ctx.imageSmoothingEnabled = false;
  }

  function lane(rnd) {                                       /* open margins only, asymmetric */
    var left = rnd() < 0.54, a = narrow ? [0.0, 0.08] : [0.015, 0.095], b = narrow ? [0.92, 1.0] : [0.905, 0.985];
    var l = left ? a : b;
    return (l[0] + rnd() * (l[1] - l[0])) * VW;
  }

  function spawn(p, now) {
    var sc = (p.big ? 1.22 : 0.74 + Math.random() * 0.34) * (narrow ? 0.66 : 1);
    if (p.special) sc = 1.4 * (narrow ? 0.8 : 1);
    var depth = p.special ? 1 : Math.random(), fin = sc * (0.8 + depth * 0.25);
    p.sprite = makeSprite(p.shape, p.color, p.k, fin, false); p.spriteSq = makeSprite(p.shape, p.color, p.k, fin, true);
    live.push({
      p: p, x0: lane(Math.random), y: VH + 90 * sc, sc: 1, sq: false, dim: 0.78 + depth * 0.22, depth: depth,
      speed: 30 + Math.random() * 30, popY: VH * (0.17 + Math.random() * 0.2),
      amp: 6 + Math.random() * 11, f: 0.35 + Math.random() * 0.4, ph: Math.random() * 6.28, rotAmp: 0.05 + Math.random() * 0.08,
      t: 0, state: 'rise', st: 0, x: 0, rot: 0, sx: 1, sy: 1,
      hold: p.special ? 4.4 : 0, str: [0, 1, 2, 3, 4, 5, 6, 7].map(function () { return { x: 0, y: 0 }; }), strA: 1, strRetract: 0, init: false
    });
    if (p.special) {
      var q = live[live.length - 1];
      q.speed = 85; q.dim = 1; q.popY = VH * 0.3;
      q.x0 = Math.max(q.p.sprite.w / 2 + q.amp + 8, Math.min(VW - q.p.sprite.w / 2 - q.amp - 8, q.x0));
    }
    lastSpawn = now;
  }

  function burst(b) {
    var col = b.p.color, cx = b.x, cy = b.y, R = b.p.sprite.w * 0.5 * b.sc, n = 13 + Math.floor(Math.random() * 4);
    for (var j = 0; j < n; j++) {
      var a = (j / n) * 6.28 + Math.random() * 0.3;
      rays.push({ x: cx, y: cy, a: a, r0: R * 0.55, r1: R * (1.1 + Math.random() * 0.7), w: 0.8 + Math.random() * 0.8, t: 0, col: col });
    }
    for (j = 0; j < 8; j++) {
      var aa = Math.random() * 6.28, v = 28 + Math.random() * 46;
      frags.push({ x: cx + Math.cos(aa) * R * 0.5, y: cy + Math.sin(aa) * R * 0.5, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v - 10,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 3, s: 2.5 + Math.random() * 3.5, t: 0, col: col });
    }
  }

  function updateStr(b, dt, t) {                             /* each point lags behind the one above, with its own sway */
    var a = b.str, kx = b.x, ky = b.y + (b.p.sprite.h / 2 + 5) * b.sc * b.sy, seg = 9.5 * b.sc * (1 - b.strRetract * 0.85);
    if (!b.init) { for (var q = 0; q < a.length; q++) { a[q].x = kx; a[q].y = ky + q * seg; } b.init = true; }
    a[0].x = kx; a[0].y = ky;
    for (var j = 1; j < a.length; j++) {
      var tx = a[j - 1].x + Math.sin(t * (1.1 + j * 0.13) + b.ph + j * 0.8) * seg * 0.5, ty = a[j - 1].y + seg;
      var k = 1 - Math.exp(-dt * (8.5 - j * 0.65));
      a[j].x += (tx - a[j].x) * k; a[j].y += (ty - a[j].y) * k;
    }
  }

  function drawStr(b) {
    var a = b.str, al = b.strA * b.dim * 0.7;
    if (al <= 0.01) return;
    ctx.fillStyle = (document.documentElement.dataset.theme === 'night' ? 'rgba(226,212,186,' : 'rgba(92,58,42,') + al.toFixed(3) + ')';
    for (var j = 0; j < a.length - 1; j++) {               /* a stepped, one-pixel thread */
      var n = 6;
      for (var q = 0; q < n; q++) { var u = q / n; ctx.fillRect(Math.round((a[j].x + (a[j + 1].x - a[j].x) * u) / PX), Math.round((a[j].y + (a[j + 1].y - a[j].y) * u) / PX), 1, 1); }
    }
  }

  function step(now) {
    raf = 0;
    if (document.hidden) return;
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
    frameN++;
    var fast = now < fastUntil;
    if (fast && (frameN & 1)) { raf = requestAnimationFrame(step); return; }   /* ease off while scrolling hard */
    var t = (now - startT) / 1000;

    /* release a small group when the scroll point allows it, never all at once */
    if (!fast && next < N) {
      var end = maxP >= 0.985;
      var due = plan[next], gap = end ? 700 + Math.random() * 900 : (next < 4 ? 2600 : 900) + Math.random() * (next < 4 ? 3200 : 1700);
      if ((maxP >= due.at || end) && now - startT >= due.minTime && now - lastSpawn > gap && live.length < (end ? 16 : 10)) { spawn(due, now); next++; }
    }

    for (var i = live.length - 1; i >= 0; i--) {
      var b = live[i]; b.t += dt; b.st += dt;
      if (b.state === 'rise') {
        b.y -= b.speed * dt * (b.y > b.popY + 140 ? 1 : 0.35 + 0.65 * (b.y - b.popY) / 140 + 0.05);
        b.x = b.x0 + Math.sin(b.t * b.f + b.ph) * b.amp + Math.sin(b.t * b.f * 0.43 + b.ph * 2) * b.amp * 0.5;
        b.rot = Math.sin(b.t * b.f * 1.2 + b.ph) * b.rotAmp;
        if (b.y <= b.popY) { b.state = 'hold'; b.st = 0; }
      } else if (b.state === 'hold') {                       /* a brief pause, a slight bob */
        b.x += Math.sin(b.t * 1.4 + b.ph) * 4 * dt; b.y += Math.sin(b.t * 1.8) * 3 * dt; b.rot *= 0.99;
        if (b.st > (b.hold || 0.55 + (b.ph % 0.4))) { b.state = 'squash'; b.st = 0; }
      } else if (b.state === 'squash') {                     /* compress before it goes */
        var u = Math.min(1, b.st / 0.3); b.sq = u > 0.3;
        if (u >= 1) { burst(b); b.state = 'gone'; b.st = 0; }
      } else {                                               /* the string retracts and fades */
        b.strRetract = Math.min(1, b.st / 0.7); b.strA = Math.max(0, 1 - b.st / 0.7); b.y += 6 * dt;
        if (b.st > 0.75) { live.splice(i, 1); continue; }
      }
      updateStr(b, dt, t);
    }

    ctx.clearRect(0, 0, cv.width, cv.height);
    live.slice().sort(function (a, c) { return a.depth - c.depth; }).forEach(function (b) {
      drawStr(b);
      if (b.state === 'gone') return;
      var s = b.sq ? b.p.spriteSq : b.p.sprite;
      ctx.globalAlpha = b.dim;
      ctx.drawImage(s.c, Math.round(b.x / PX - s.ox), Math.round(b.y / PX - s.oy));
      ctx.globalAlpha = 1;
    });
    for (i = rays.length - 1; i >= 0; i--) {                 /* thin paper rays, about half a second */
      var r = rays[i]; r.t += dt; var e = r.t / 0.46;
      if (e >= 1) { rays.splice(i, 1); continue; }
      var k = 1 - Math.pow(1 - e, 3), a0 = r.r0 + (r.r1 - r.r0) * k * 0.6, a1 = r.r0 + (r.r1 - r.r0) * k;
      ctx.fillStyle = 'rgba(' + r.col[0] + ',' + r.col[1] + ',' + r.col[2] + ',' + (0.85 * (1 - e) * (1 - e)).toFixed(3) + ')';
      for (var z = a0; z <= a1; z += PX) ctx.fillRect(Math.round((r.x + Math.cos(r.a) * z) / PX), Math.round((r.y + Math.sin(r.a) * z) / PX), 1, 1);
    }
    for (i = frags.length - 1; i >= 0; i--) {                /* a few fragments that drift and fade */
      var f = frags[i]; f.t += dt;
      if (f.t > 1.1) { frags.splice(i, 1); continue; }
      f.vx *= 1 - dt * 1.8; f.vy = f.vy * (1 - dt * 1.8) + 22 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      ctx.fillStyle = 'rgba(' + f.col[0] + ',' + f.col[1] + ',' + f.col[2] + ',' + (0.9 * (1 - f.t / 1.1)).toFixed(3) + ')';
      var fs = f.s > 4.5 ? 2 : 1; ctx.fillRect(Math.round(f.x / PX), Math.round(f.y / PX), fs, fs);
    }
    if (live.length || rays.length || frags.length || (next < N && maxP >= plan[next].at && (next > 1 || now - startT > plan[next].minTime))) raf = requestAnimationFrame(step);
  }

  function kick() { if (!reduced && !raf && !document.hidden) { lastT = 0; raf = requestAnimationFrame(step); } }

  function onScroll() {
    var now = performance.now(), y = window.scrollY, dy = Math.abs(y - lastY) / Math.max(1, now - lastScrollT);
    if (dy > 3) fastUntil = now + 350;                       /* hard scrolling: pause the decoration */
    lastY = y; lastScrollT = now;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (p > maxP) maxP = p;                                  /* only ever moves forward */
    kick();
  }

  /* reduced motion: one still, gentle arrangement in the margins */
  function still() {
    size(); ctx.clearRect(0, 0, cv.width, cv.height);
    var spots = [[0.05, 0.62, 0], [0.95, 0.5, 4], [0.06, 0.3, 8], [0.94, 0.24, 14], [0.05, 0.86, 19], [0.95, 0.78, 25]];
    spots.forEach(function (sp) {
      var p = plan[sp[2] + 1], sprite = makeSprite(p.shape, p.color, p.k, narrow ? 0.55 : 0.85, false);
      var x = Math.round(sp[0] * VW / PX - sprite.ox), y = Math.round(sp[1] * VH / PX - sprite.oy);
      ctx.globalAlpha = 0.65; ctx.drawImage(sprite.c, x, y); ctx.globalAlpha = 0.35; ctx.fillStyle = 'rgb(226,212,186)';
      for (var q = 0; q < 14; q++) ctx.fillRect(Math.round(x + sprite.ox + Math.sin(q * 0.5) * 2), Math.round(y + sprite.oy + sprite.h / PX / 2 + 3 + q), 1, 1);
      ctx.globalAlpha = 1;
    });
  }

  size();
  if (reduced) { still(); window.addEventListener('resize', still, { passive: true }); return; }
  window.addEventListener('resize', function () { size(); }, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  onScroll();
  window.setTimeout(kick, 1800); window.setTimeout(kick, 9500);
})();
