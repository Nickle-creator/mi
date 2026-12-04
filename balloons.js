/* ---- anniversary balloons: a quiet celebration that drifts with her ----
   Only appears on 14 December (test any day with ?date=12-14).

   Pixel-art paper balloons rise from below the page through the open margins
   and then simply float, drifting slowly upward, until she reaches the end of
   the page — only then do they burst on their own. Any balloon can also be
   popped by clicking it. The big HAPPY ANNIVERSARY balloon arrives the moment
   the page opens and stays with her; when it goes, it goes as a firecracker
   that lights the whole page (and startles Jerry).

   One canvas under Jerry and the header; it never takes pointer events, so the
   page underneath stays clickable. With reduced motion it becomes a still,
   gentle arrangement. */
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
    round:   [76, 84, 0.95, 0, 'round'],
    long:    [62, 100, 0.86, 0, 'round'],
    heart:   [86, 82, 0, 0, 'heart'],
    pear:    [70, 94, 1.22, 0, 'round'],
    asym:    [74, 88, 0.95, 0.07, 'round'],
    special: [104, 112, 0.9, 0, 'round']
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

  /* clean silhouettes: a rounder sine profile than a real balloon would have,
     so every shape reads as a full, printed paper balloon, and the real
     two-lobed curve for the heart (no dents or ragged edges) */
  function contour(shape, w, h) {
    var s = SHAPES[shape], pts = [], i, N = 96;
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
    function half(t) {
      var u = Math.min(1, Math.max(0, t));
      return (w / 2) * Math.pow(Math.sin(Math.PI * Math.pow(u, belly)), 0.5);
    }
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

  /* the plan: a dozen ordinary balloons, released as she scrolls */
  var plan = [], order = [0, 1, 4, 2, 6, 3, 5], i;
  for (i = 0; i < 14; i++) {
    plan.push({
      at: i < 1 ? 0 : Math.pow(i / 13, 0.7) * 0.86,
      shape: NAMES[(i * 3 + (i >> 2)) % NAMES.length],
      color: COLORS[order[(i * 5 + 1) % order.length]],
      big: i >= 10, sprite: null, sq: null, k: i + 1
    });
  }
  var specialPlan = { at: 0, shape: 'special', color: COLORS[4], big: true, special: true, sprite: null, sq: null, k: 99 };

  var live = [], rays = [], frags = [], flashes = [];
  var next = 0, maxP = 0, lastSpawn = 0, startT = performance.now();
  var raf = 0, lastT = 0, fastUntil = 0, lastY = window.scrollY, lastScrollT = performance.now(), frameN = 0;
  var MAX_LIVE = 13, ending = false, endDone = false, nextEndPop = 0, jerryReacted = false;

  function size() {
    VW = window.innerWidth; VH = window.innerHeight; narrow = VW < 700;
    cv.width = Math.ceil(VW / PX); cv.height = Math.ceil(VH / PX);
    ctx.imageSmoothingEnabled = false;
  }

  function lane(rnd) {                                       /* open margins only */
    var left = rnd() < 0.54, a = narrow ? [0.0, 0.1] : [0.02, 0.1], b = narrow ? [0.9, 1.0] : [0.9, 0.98];
    var l = left ? a : b;
    return (l[0] + rnd() * (l[1] - l[0])) * VW;
  }

  function spawn(p, now, special) {
    var sc = special ? 1 : (p.big ? 1.15 : 0.74 + Math.random() * 0.3) * (narrow ? 0.72 : 1);
    var depth = special ? 1 : Math.random(), fin = sc * (0.86 + depth * 0.18);
    if (!p.sprite) { p.sprite = makeSprite(p.shape, p.color, p.k, fin, false); p.sq = makeSprite(p.shape, p.color, p.k, fin, true); }
    var b = {
      p: p, special: !!special, depth: depth, dim: special ? 1 : 0.84 + depth * 0.16,
      x: 0, y: special ? VH + 20 : VH + 70 + Math.random() * 90,
      x0: special ? Math.min(VW - p.sprite.w / 2 - 12, Math.max(VW * 0.76, p.sprite.w / 2 + 12)) : lane(Math.random),
      popY: special ? VH * 0.24 : VH * (0.13 + Math.random() * 0.24),
      homeY: 0,
      speed: special ? 210 : 26 + Math.random() * 26,
      drift: special ? 0 : -(1.5 + Math.random() * 3.5),
      amp: 5 + Math.random() * 9, f: 0.3 + Math.random() * 0.35, ph: Math.random() * 6.28,
      rotAmp: special ? 0.02 : 0.04 + Math.random() * 0.05,
      t: 0, state: 'rise', st: 0, rot: 0, sq: false,
      str: [0, 1, 2, 3, 4, 5, 6, 7].map(function () { return { x: 0, y: 0 }; }), strA: 1, strRetract: 0, init: false
    };
    b.x = b.x0;
    b.homeY = b.popY;
    live.push(b);
    lastSpawn = now;
  }

  function burst(b) {
    var col = b.p.color, cx = b.x, cy = b.y, R = b.p.sprite.w * 0.5, n = 14 + Math.floor(Math.random() * 4);
    for (var j = 0; j < n; j++) {
      var a = (j / n) * 6.28 + Math.random() * 0.3;
      rays.push({ x: cx, y: cy, a: a, r0: R * 0.55, r1: R * (1.1 + Math.random() * 0.7), t: 0, life: 0.46, col: col });
    }
    for (j = 0; j < 9; j++) {
      var aa = Math.random() * 6.28, v = 28 + Math.random() * 46;
      frags.push({
        x: cx + Math.cos(aa) * R * 0.5, y: cy + Math.sin(aa) * R * 0.5, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v - 10,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 3, s: 2.5 + Math.random() * 3.5, t: 0, life: 1.1, col: col
      });
    }
  }

  /* the anniversary balloon does not just pop: it goes off like a firecracker
     and throws warm light across the whole page */
  function firecracker(b) {
    var cx = b.x, cy = b.y, R = b.p.sprite.w * 0.62, j;
    for (j = 0; j < 64; j++) {
      var a = (j / 64) * 6.28 + Math.random() * 0.12;
      rays.push({
        x: cx, y: cy, a: a, r0: R * 0.4, r1: R * (2.2 + Math.random() * 2.6), t: 0,
        big: true, life: 1.1 + Math.random() * 0.7, col: j % 3 === 0 ? COLORS[3] : (j % 3 === 1 ? COLORS[6] : COLORS[4])
      });
    }
    for (j = 0; j < 30; j++) {
      var aa = Math.random() * 6.28, v = 90 + Math.random() * 240;
      frags.push({
        x: cx + Math.cos(aa) * R * 0.4, y: cy + Math.sin(aa) * R * 0.4, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v - 40,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 5, s: 3 + Math.random() * 5, t: 0, life: 1.5,
        col: j % 2 ? COLORS[3] : COLORS[6]
      });
    }
    flashes.push({ x: cx, y: cy, t: 0, dur: 2.2 });
    jerryReact();
  }

  function jerryReact() {
    if (jerryReacted) return;
    jerryReacted = true;
    var el = document.getElementById('asciiJellyfish');
    if (el) {
      var flinch = function (dy) {
        var r = el.getBoundingClientRect();
        window.dispatchEvent(new PointerEvent('pointerdown', {
          clientX: Math.round(r.left + r.width / 2),
          clientY: Math.round(r.top + r.height * 0.3 + dy),
          bubbles: true
        }));
      };
      flinch(0);
      window.setTimeout(function () { flinch(6); }, 560);
    }
    window.setTimeout(function () {
      if (window.jerry) { try { window.jerry.speak('Whoa! Happy anniversary, you two.', 3400); } catch (err) { /* ignore */ } }
    }, 1150);
  }

  function pop(b) {
    if (!b || b.state === 'gone') return;
    b.state = 'gone'; b.st = 0;
    if (b.special) firecracker(b); else burst(b);
  }

  function updateStr(b, dt, t) {                             /* each point lags behind the one above, with its own sway */
    var a = b.str, kx = b.x, ky = b.y + (b.p.sprite.h / 2 + 5), seg = 9.5 * (1 - b.strRetract * 0.85);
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
    for (var j = 0; j < a.length - 1; j++) {                 /* a stepped, one-pixel thread */
      var n = 6;
      for (var q = 0; q < n; q++) { var u = q / n; ctx.fillRect(Math.round((a[j].x + (a[j + 1].x - a[j].x) * u) / PX), Math.round((a[j].y + (a[j + 1].y - a[j].y) * u) / PX), 1, 1); }
    }
  }

  function updateBalloon(b, dt) {
    b.t += dt;
    if (b.state === 'rise') {
      var ease = b.y > b.popY + 120 ? 1 : 0.3 + 0.7 * (b.y - b.popY) / 120;
      b.y -= b.speed * dt * ease;
      b.x = b.x0 + Math.sin(b.t * b.f + b.ph) * b.amp + Math.sin(b.t * b.f * 0.43 + b.ph * 2) * b.amp * 0.45;
      b.rot = Math.sin(b.t * b.f * 1.1 + b.ph) * b.rotAmp;
      if (b.y <= b.popY) { b.state = 'hover'; b.st = 0; }
    } else if (b.state === 'hover') {                        /* it floats here until the page ends */
      b.st += dt;
      if (b.special) {
        /* the hero balloon keeps its place and just breathes */
        b.y = b.homeY + Math.sin(b.t * 0.55) * 7;
      } else {
        b.y += b.drift * dt;
        if (b.y < -b.p.sprite.h - 40) {                      /* drifted off the top: come back in below */
          b.y = VH + b.p.sprite.h;
          b.x0 = lane(Math.random);
          b.ph = Math.random() * 6.28;
        }
      }
      b.x = b.x0 + Math.sin(b.t * b.f + b.ph) * b.amp + Math.sin(b.t * b.f * 0.43 + b.ph * 2) * b.amp * 0.45;
      b.rot = Math.sin(b.t * b.f * 1.1 + b.ph) * b.rotAmp;
    } else if (b.state === 'gone') {
      b.st += dt;
      b.strRetract = Math.min(1, b.st / 0.6);
      b.strA = Math.max(0, 1 - b.st / 0.6);
      b.y += 5 * dt;
    }
    updateStr(b, dt, b.t);
  }

  function step(now) {
    raf = 0;
    if (document.hidden) return;
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
    frameN++;
    var fast = now < fastUntil;
    if (fast && (frameN & 1)) { raf = requestAnimationFrame(step); return; }
    var t = (now - startT) / 1000;

    /* release a balloon whenever her scroll point has earned one */
    if (!fast && !ending && next < plan.length && live.length < MAX_LIVE) {
      var due = plan[next], gap = (next < 3 ? 2400 : 1500) + Math.random() * 1400;
      if (maxP >= due.at && now - lastSpawn > gap) { spawn(due, now, false); next++; }
    }

    /* the end of the page: they let go, one after another, the big one last */
    if (ending && !endDone && (!nextEndPop || now >= nextEndPop)) {
      var target = null, k, sp = null;
      for (k = live.length - 1; k >= 0; k--) {
        if (live[k].state === 'gone' || live[k].special) continue;
        target = live[k];
        break;
      }
      if (target) {
        pop(target);
        nextEndPop = now + 170;
      } else {
        for (k = 0; k < live.length; k++) if (live[k].special && live[k].state !== 'gone') sp = live[k];
        if (sp) { pop(sp); nextEndPop = now + 1500; }
        else { endDone = true; nextEndPop = 0; }
      }
    }

    for (var i = live.length - 1; i >= 0; i--) {
      var b = live[i];
      updateBalloon(b, dt);
      if (b.state === 'gone' && b.st > 0.8) live.splice(i, 1);
    }

    ctx.clearRect(0, 0, cv.width, cv.height);
    live.slice().sort(function (a, c) { return a.depth - c.depth; }).forEach(function (b) {
      drawStr(b);
      if (b.state === 'gone') return;
      var s = b.p.sprite;
      ctx.globalAlpha = b.dim;
      ctx.drawImage(s.c, Math.round(b.x / PX - s.ox), Math.round(b.y / PX - s.oy));
      ctx.globalAlpha = 1;
    });

    for (i = rays.length - 1; i >= 0; i--) {                 /* paper rays */
      var r = rays[i]; r.t += dt; var e = r.t / r.life;
      if (e >= 1) { rays.splice(i, 1); continue; }
      var k2 = 1 - Math.pow(1 - e, 3), a0 = r.r0 + (r.r1 - r.r0) * k2 * 0.6, a1 = r.r0 + (r.r1 - r.r0) * k2;
      ctx.fillStyle = 'rgba(' + r.col[0] + ',' + r.col[1] + ',' + r.col[2] + ',' + (0.9 * (1 - e) * (1 - e)).toFixed(3) + ')';
      var th = r.big ? 2 : 1;
      for (var z = a0; z <= a1; z += PX) ctx.fillRect(Math.round((r.x + Math.cos(r.a) * z) / PX), Math.round((r.y + Math.sin(r.a) * z) / PX), th, th);
    }
    for (i = frags.length - 1; i >= 0; i--) {                /* fragments that drift and fade */
      var f = frags[i]; f.t += dt;
      if (f.t > f.life) { frags.splice(i, 1); continue; }
      f.vx *= 1 - dt * 1.6; f.vy = f.vy * (1 - dt * 1.6) + 26 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      ctx.fillStyle = 'rgba(' + f.col[0] + ',' + f.col[1] + ',' + f.col[2] + ',' + (0.95 * (1 - f.t / f.life)).toFixed(3) + ')';
      var fs = f.s > 4.5 ? 3 : (f.s > 3 ? 2 : 1);
      ctx.fillRect(Math.round(f.x / PX), Math.round(f.y / PX), fs, fs);
    }
    for (i = flashes.length - 1; i >= 0; i--) {              /* the firecracker's light over the page */
      var fl = flashes[i]; fl.t += dt;
      var fe = fl.t / fl.dur;
      if (fe >= 1) { flashes.splice(i, 1); continue; }
      var alpha = Math.pow(1 - fe, 1.35);
      var rad = Math.max(VW, VH) * (0.7 + fe * 0.9);
      var grd = ctx.createRadialGradient(fl.x / PX, fl.y / PX, 0, fl.x / PX, fl.y / PX, rad / PX);
      grd.addColorStop(0, 'rgba(255, 250, 236, ' + alpha.toFixed(3) + ')');
      grd.addColorStop(0.35, 'rgba(255, 224, 176, ' + (alpha * 0.78).toFixed(3) + ')');
      grd.addColorStop(0.7, 'rgba(255, 196, 150, ' + (alpha * 0.32).toFixed(3) + ')');
      grd.addColorStop(1, 'rgba(255, 200, 150, 0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, cv.width, cv.height);
    }

    var busy = live.length || rays.length || frags.length || flashes.length;
    if (busy || (!ending && next < plan.length && maxP >= plan[next].at) || (ending && !endDone)) raf = requestAnimationFrame(step);
  }

  function kick() { if (!reduced && !raf && !document.hidden) { lastT = 0; raf = requestAnimationFrame(step); } }

  function onScroll() {
    var now = performance.now(), y = window.scrollY, dy = Math.abs(y - lastY) / Math.max(1, now - lastScrollT);
    if (dy > 3) fastUntil = now + 320;
    lastY = y; lastScrollT = now;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (p > maxP) maxP = p;
    if (maxP >= 0.985 && !ending) { ending = true; nextEndPop = now + 450; }
    kick();
  }

  /* clicking a balloon pops it; the click still reaches the page underneath */
  window.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    for (var i = live.length - 1; i >= 0; i--) {
      var b = live[i];
      if (b.state === 'gone') continue;
      var s = b.p.sprite;
      if (Math.abs(e.clientX - b.x) < s.w * 0.55 && Math.abs(e.clientY - b.y) < s.h * 0.55) { pop(b); break; }
    }
  }, { passive: true });

  /* reduced motion: one still, gentle arrangement in the margins */
  function still() {
    size(); ctx.clearRect(0, 0, cv.width, cv.height);
    var spots = [[0.05, 0.62, 0], [0.95, 0.5, 3], [0.06, 0.3, 7], [0.94, 0.24, 11]];
    spots.forEach(function (sp) {
      var p = plan[sp[2]] || plan[0], sprite = makeSprite(p.shape, p.color, p.k, narrow ? 0.55 : 0.85, false);
      var x = Math.round(sp[0] * VW / PX - sprite.ox), y = Math.round(sp[1] * VH / PX - sprite.oy);
      ctx.globalAlpha = 0.7; ctx.drawImage(sprite.c, x, y); ctx.globalAlpha = 0.4; ctx.fillStyle = 'rgb(226,212,186)';
      for (var q = 0; q < 14; q++) ctx.fillRect(Math.round(x + sprite.ox + Math.sin(q * 0.5) * 2), Math.round(y + sprite.oy + sprite.h / PX / 2 + 3 + q), 1, 1);
      ctx.globalAlpha = 1;
    });
    var sp2 = makeSprite('special', COLORS[4], 99, 1, false);
    ctx.globalAlpha = 0.85;
    ctx.drawImage(sp2.c, Math.round(VW * 0.74 / PX - sp2.ox), Math.round(VH * 0.3 / PX - sp2.oy));
    ctx.globalAlpha = 1;
  }

  size();
  if (reduced) { still(); window.addEventListener('resize', still, { passive: true }); return; }
  window.addEventListener('resize', function () { size(); }, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  onScroll();

  /* the anniversary balloon is there from the first second */
  window.setTimeout(function () {
    if (!specialPlan.sprite) spawn(specialPlan, performance.now(), true);
    kick();
  }, 650);
  window.setTimeout(kick, 1800);
})();
