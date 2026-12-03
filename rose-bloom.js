/* ---- a rose vine that grows with the page -------------------------------
   A transparent, cropped-pixel canvas mounted inside the masthead only.
   No backdrop, no vignette, no panel: just stem, leaves and roses drawn on a
   tiny grid (one canvas pixel = one cell) and scaled up with nearest
   neighbour, so it reads as antique dot art rather than a smooth drawing.

   Geometry: an S-curve that emerges at the left, climbs, curls, dips, sweeps
   sideways and ends in a second curl. Growth is driven by scroll and trails
   it; each branch waits for the growth front; roses bloom in staggered
   stages and then only shimmer.

   Load once, anywhere after the header markup. It finds the masthead itself,
   so nothing has to be added to home.html. Tunables are `SHAPE`, `COLORS`
   and `TIMING`. */

(function () {
  if (window.__headerVine) return;
  window.__headerVine = true;

  var TIMING = {
    follow: 2.6,        // how quickly the growth front eases toward scroll
    bloomMs: 1650,      // one rose, closed bud to open flower
    bloomStagger: 190,  // ms between roses starting
    leafMs: 850,
    fps: 30
  };

  var SHAPE = {
    start: 0.014,       // where the stem emerges, fraction of width
    end: 0.972,
    top: 0.26,          // highest the stem may reach, fraction of height
    bottom: 0.90
  };

  /* deep burgundy to dusty crimson, plus distinct garden-flower palettes */
  var COLORS = {
    stem: [[30, 54, 38], [38, 66, 44], [46, 78, 50]],
    leaf: [[52, 90, 60], [66, 110, 70], [82, 128, 82], [42, 76, 50]],
    rose: [[74, 16, 32], [104, 24, 42], [134, 40, 56], [166, 78, 88], [196, 128, 126]],
    lilac: [[45, 28, 64], [76, 48, 104], [112, 76, 136], [158, 120, 166], [202, 170, 196]],
    daisy: [[232, 211, 164], [245, 229, 188], [255, 243, 205], [176, 116, 34], [224, 164, 54]],
    camellia: [[92, 30, 42], [146, 48, 62], [190, 74, 82], [220, 116, 112], [244, 170, 150]],
    accent: [[198, 168, 136], [168, 138, 108]]
  };

  var HEADER_SELECTOR = 'header, .masthead, #masthead, .site-header, .site-head, .page-header';
  var header = document.querySelector(HEADER_SELECTOR);
  if (!header) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  var style = document.createElement('style');
  style.id = 'header-vine-style';
  style.textContent = [
    '.header-vine{position:absolute;left:0;top:0;width:100%;height:calc(100% + 6px);',
    'z-index:0;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges;}',
    '.mast>.header-vine~*{position:relative;z-index:1}',
    '.mast .progress{display:none!important;}'
  ].join('');
  document.head.appendChild(style);

  function pack(c) { return ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; }
  var STEM = COLORS.stem.map(pack);
  var LEAF = COLORS.leaf.map(pack);
  var ROSE = COLORS.rose.map(pack);
  var LILAC = COLORS.lilac.map(pack);
  var DAISY = COLORS.daisy.map(pack);
  var CAMELLIA = COLORS.camellia.map(pack);
  var ACCENT = COLORS.accent.map(pack);
  var TAU = Math.PI * 2;

  canvas.className = 'header-vine';
  canvas.setAttribute('aria-hidden', 'true');

  var cols = 0, rows = 1, cell = 3;
  var buf = null, image = null;
  var pathX = null, pathY = null, pathD = null, pathN = 0, total = 1;
  var leaves = [], roses = [], marks = [];
  var frontD = 0, raf = 0, running = false, lastDrawn = 0, nowMs = 0;

  function hash2(x, y) {
    var h = (x * 374761393 + y * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function put(x, y, c) {
    var xi = x | 0, yi = y | 0;
    if (xi < 0 || yi < 0 || xi >= cols || yi >= rows) return;
    buf[yi * cols + xi] = c;
  }

  /* ---- path ------------------------------------------------------------- */

  function buildPath() {
    var W = cols;
    var H = rows * 0.96;
    var R = Math.max(3.4, Math.min(H * 0.17, W * 0.05));
    var pts = [];
    var cx = 0, cy = 0;

    function push(x, y) { pts.push(x, y); }

    function moveTo(x, y) { cx = x; cy = y; push(x, y); }

    function lineTo(x, y, n) {
      if (!n) n = Math.max(3, Math.ceil(Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) * 0.7));
      for (var i = 1; i <= n; i++) {
        var t = i / n;
        t = t * t * (3 - 2 * t);
        push(cx + (x - cx) * t, cy + (y - cy) * t);
      }
      cx = x; cy = y;
    }

    function curveTo(x1, y1, x2, y2, x3, y3, n) {
      if (!n) n = Math.max(8, Math.ceil(Math.sqrt((x3 - cx) * (x3 - cx) + (y3 - cy) * (y3 - cy)) * 0.7));
      var ax = cx, ay = cy;
      for (var i = 1; i <= n; i++) {
        var t = i / n, u = 1 - t;
        push(
          u * u * u * ax + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * ay + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3
        );
      }
      cx = x3; cy = y3;
    }

    /* a curl, not a ring: one and a bit turns while the radius tightens */
    function spiralTo(ccx, ccy, r0, r1, a0, turns, n) {
      var a1 = a0 + TAU * turns;
      for (var i = 1; i <= n; i++) {
        var t = i / n;
        var a = a0 + (a1 - a0) * t;
        var r = r0 + (r1 - r0) * t;
        push(ccx + Math.cos(a) * r, ccy + Math.sin(a) * r * 0.86);
      }
      cx = ccx + Math.cos(a1) * r1;
      cy = ccy + Math.sin(a1) * r1 * 0.86;
    }

    function onCircle(ccx, ccy, r, a) {
      return [ccx + Math.cos(a) * r, ccy + Math.sin(a) * r * 0.86];
    }

    /* emerge low left and climb */
    moveTo(W * SHAPE.start, H * SHAPE.bottom);
    curveTo(W * 0.022, H * 0.72, W * 0.05, H * 0.42, W * 0.098, H * 0.32);

    /* first curl, high on the left */
    var c1x = W * 0.152, c1y = H * 0.34;
    var e1 = onCircle(c1x, c1y, R, Math.PI * 0.62);
    lineTo(e1[0], e1[1], 6);
    spiralTo(c1x, c1y, R, R * 0.38, Math.PI * 0.62, 1.28, 58);

    /* out of the curl and down into the long dip */
    curveTo(W * 0.225, H * 0.16, W * 0.255, H * 0.60, W * 0.315, H * 0.68);

    /* one long sideways sweep with a shallow rise and fall */
    curveTo(W * 0.43, H * 0.76, W * 0.55, H * 0.38, W * 0.685, H * 0.46);
    curveTo(W * 0.735, H * 0.49, W * 0.765, H * 0.48, W * 0.795, H * 0.44);

    /* second curl, smaller, on the far side */
    var c2x = W * 0.825, c2y = H * 0.36;
    var r2 = R * 0.82;
    var e2 = onCircle(c2x, c2y, r2, Math.PI * 0.58);
    lineTo(e2[0], e2[1], 6);
    spiralTo(c2x, c2y, r2, r2 * 0.42, Math.PI * 0.58, 1.18, 50);

    /* a short finishing flick */
    curveTo(W * 0.905, H * 0.30, W * 0.945, H * 0.32, W * SHAPE.end, H * 0.25);

    pathN = pts.length / 2;
    pathX = new Float32Array(pathN);
    pathY = new Float32Array(pathN);
    pathD = new Float32Array(pathN);
    var run = 0;
    for (var i = 0; i < pathN; i++) {
      pathX[i] = pts[i * 2];
      pathY[i] = pts[i * 2 + 1];
      if (i) {
        var dx = pathX[i] - pathX[i - 1];
        var dy = pathY[i] - pathY[i - 1];
        run += Math.sqrt(dx * dx + dy * dy);
      }
      pathD[i] = run;
    }
    total = run || 1;

    /* leaves: sized to the header, alternating sides */
    leaves = [];
    var leafAt = [0.055, 0.135, 0.225, 0.305, 0.385, 0.465, 0.545, 0.625, 0.705, 0.785, 0.86, 0.92];
    for (var l = 0; l < leafAt.length; l++) {
      leaves.push({
        d: total * leafAt[l],
        side: l % 2 ? -1 : 1,
        size: Math.max(3.6, Math.min(9.5, H * 0.19)) * (0.8 + hash2(l * 31, 7) * 0.45),
        t: 0
      });
    }

    /* flowers: a sparse opening bud, then distinct species deeper along the stem */
    roses = [];
    var roseAt = [0.012, 0.18, 0.31, 0.43, 0.54, 0.64, 0.73, 0.82, 0.90, 0.955];
    var base = Math.max(3.2, Math.min(8.6, H * 0.155));
    for (var r = 0; r < roseAt.length; r++) {
      roses.push({
        d: total * roseAt[r],
        r: base * (r === 0 ? 0.5 : 0.62 + hash2(r * 57, 11) * 0.76),
        side: r % 2 ? -1 : 1,
        rot: hash2(r * 13, 3) * TAU,
        phase: hash2(r * 7, 19) * TAU,
        shape: r === 0 ? 3 : r % 4,
        type: r === 0 ? 'rose' : ['rose', 'lilac', 'daisy', 'camellia'][r % 4],
        t: 0,
        delay: r * TIMING.bloomStagger / 1000
      });
    }

    /* tiny printed specks: dots, colons, pluses, and a rare 0 or 1 */
    marks = [];
    var kinds = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5];
    for (var m = 0; m < 54; m++) {
      var d = total * (0.03 + hash2(m * 17, 5) * 0.93);
      var side = hash2(m * 5, 23) > 0.5 ? 1 : -1;
      marks.push({
        d: d,
        off: (1.6 + hash2(m * 29, 13) * 2.6) * side,
        kind: kinds[m % kinds.length]
      });
    }
  }

  function at(d) {
    var lo = 0, hi = pathN - 1;
    while (lo < hi) {
      var mid = (lo + hi) >> 1;
      if (pathD[mid] < d) lo = mid + 1; else hi = mid;
    }
    var i = Math.max(1, lo);
    var t = (d - pathD[i - 1]) / Math.max(0.0001, pathD[i] - pathD[i - 1]);
    t = Math.max(0, Math.min(1, t));
    return {
      x: pathX[i - 1] + (pathX[i] - pathX[i - 1]) * t,
      y: pathY[i - 1] + (pathY[i] - pathY[i - 1]) * t,
      tx: pathX[i] - pathX[i - 1],
      ty: pathY[i] - pathY[i - 1]
    };
  }

  /* ---- drawing ---------------------------------------------------------- */

  function drawStem(now) {
    var d = 0;
    for (var i = 1; i < pathN; i++) {
      var x0 = pathX[i - 1], y0 = pathY[i - 1];
      var x1 = pathX[i], y1 = pathY[i];
      var dx = x1 - x0, dy = y1 - y0;
      var seg = Math.sqrt(dx * dx + dy * dy);
      if (seg < 0.0001) continue;
      var nx = -dy / seg, ny = dx / seg;
      var steps = Math.max(1, Math.ceil(seg / 0.45));
      for (var s = 0; s < steps; s++) {
        var t = s / steps;
        var dd = d + seg * t;
        if (dd > frontD) return;
        /* a slow sway, quiet enough to read as breathing */
        var sway = Math.sin(dd * 0.085 + now * 0.0004) * 0.5;
        var px = x0 + dx * t + nx * sway;
        var py = y0 + dy * t + ny * sway;
        var thin = dd > total * 0.9;
        var c = hash2(px | 0, py | 0) < 0.45 ? STEM[0] : STEM[1];
        if (Math.sin(now * 0.00045 + dd * 0.35) > 0.9) c = STEM[2];
        put(px, py, c);
        if (!thin) {
          put(px + nx * 0.85, py + ny * 0.85, STEM[0]);
          if (Math.sin(dd * 0.5) > 0.2) put(px - nx * 0.55, py - ny * 0.55, STEM[0]);
        }
      }
      d += seg;
    }
  }

  function drawLeaf(leaf, p) {
    var u = Math.min(1, leaf.t);
    if (u <= 0.01) return;
    var ease = 1 - (1 - u) * (1 - u);
    var ang = Math.atan2(p.ty, p.tx) + (leaf.side > 0 ? -1 : 1) * Math.PI * 0.55;
    var len = leaf.size * (0.4 + 0.6 * ease);
    var lift = (1 - ease) * leaf.size * 0.45;
    var nx = -Math.sin(ang), ny = Math.cos(ang);

    for (var s = 0; s <= len; s += 0.35) {
      var t = len > 0 ? s / len : 0;
      var half = Math.sin(Math.PI * t) * leaf.size * 0.26;
      var bx = p.x + Math.cos(ang) * s;
      var by = p.y + Math.sin(ang) * s - Math.sin(Math.PI * t) * leaf.size * 0.12 - lift;
      for (var k = -half; k <= half; k += 0.4) {
        var x = bx + nx * k;
        var y = by + ny * k;
        var edge = Math.abs(k) > half * 0.7;
        var c = edge ? LEAF[3] : (hash2(x | 0, y | 0) < 0.3 ? LEAF[2] : LEAF[1]);
        if (Math.sin(nowMs * 0.0006 + (x + y) * 0.45) > 0.965) c = LEAF[2];
        put(x, y, c);
      }
      if (t > 0.12 && t < 0.88) put(bx, by, LEAF[3]);
    }
  }

  function arc(cx, cy, rad, a0, a1, c, squash) {
    var steps = Math.max(2, Math.ceil(Math.abs(a1 - a0) * rad * 1.15));
    for (var i = 0; i <= steps; i++) {
      var a = a0 + (a1 - a0) * i / steps;
      put(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * squash, c);
    }
  }

  function flowerAnchor(flower, scale) {
    var b = Math.min(1, flower.t);
    var p = at(flower.d);
    var tl = Math.sqrt(p.tx * p.tx + p.ty * p.ty) || 1;
    var nx = -p.ty / tl, ny = p.tx / tl;
    var R = flower.r * (0.34 + 0.66 * b) * (scale || 1);
    return {
      b: b,
      p: p,
      R: R,
      hx: p.x + nx * flower.side * (R * 0.72 + 1.2),
      hy: p.y + ny * flower.side * (R * 0.72 + 1.2)
    };
  }

  function drawStalk(a) {
    for (var s = 0; s <= 1.01; s += 0.2) {
      put(a.p.x + (a.hx - a.p.x) * s, a.p.y + (a.hy - a.p.y) * s,
        s > 0.6 ? STEM[1] : STEM[0]);
    }
  }

  function drawLilac(flower) {
    var a = flowerAnchor(flower, 0.82);
    drawStalk(a);
    if (a.b < 0.42) {
      put(a.hx, a.hy, LILAC[1]);
      put(a.hx - 0.6, a.hy + 0.5, LILAC[0]);
      return;
    }
    /* Lilac reads as a tapered cluster of many tiny four-lobed florets. */
    var count = a.b > 0.76 ? 7 : 4;
    for (var k = 0; k < count; k++) {
      var t = count === 1 ? 0.5 : k / (count - 1);
      var x = a.hx + (t - 0.5) * a.R * 1.25;
      var y = a.hy - Math.abs(t - 0.5) * a.R * 0.62;
      var c = k % 2 ? LILAC[2] : LILAC[3];
      put(x, y, c);
      put(x - 0.7, y, LILAC[1]);
      put(x + 0.7, y, LILAC[2]);
      put(x, y - 0.7, LILAC[4]);
    }
    put(a.hx, a.hy + 0.7, LILAC[0]);
  }

  function drawDaisy(flower) {
    var a = flowerAnchor(flower, 0.92);
    drawStalk(a);
    if (a.b < 0.42) {
      put(a.hx, a.hy, DAISY[3]);
      put(a.hx, a.hy - 1, DAISY[1]);
      return;
    }
    /* Daisy: six separated pale petals around a clearly golden center. */
    for (var k = 0; k < 6; k++) {
      var ang = flower.rot + (k / 6) * TAU;
      var px = a.hx + Math.cos(ang) * a.R * 0.46;
      var py = a.hy + Math.sin(ang) * a.R * 0.38;
      put(px, py, k % 2 ? DAISY[1] : DAISY[2]);
      put(px + Math.cos(ang) * 0.7, py + Math.sin(ang) * 0.6, DAISY[0]);
    }
    put(a.hx, a.hy, DAISY[3]);
    put(a.hx + 0.7, a.hy, DAISY[4]);
    put(a.hx, a.hy - 0.7, DAISY[4]);
  }

  function drawCamellia(flower) {
    var a = flowerAnchor(flower, 1.08);
    drawStalk(a);
    if (a.b < 0.42) {
      put(a.hx, a.hy, CAMELLIA[1]);
      put(a.hx - 0.6, a.hy - 0.8, CAMELLIA[2]);
      return;
    }
    /* Camellia: a broad, layered seven-petal silhouette in coral red. */
    for (var k = 0; k < 7; k++) {
      var ang = flower.rot + (k / 7) * TAU;
      var span = 0.58 + (k % 2) * 0.08;
      arc(a.hx, a.hy, a.R * (0.88 + (k % 2) * 0.08), ang, ang + span, CAMELLIA[1], 0.84);
      if (a.b > 0.76) {
        arc(a.hx, a.hy, a.R * 0.58, ang + 0.08, ang + span * 0.86, CAMELLIA[3], 0.9);
      }
    }
    put(a.hx, a.hy, CAMELLIA[0]);
    put(a.hx + 0.5, a.hy - 0.6, CAMELLIA[4]);
  }

  function drawRose(rose, now) {
    var b = Math.min(1, rose.t);
    var p = at(rose.d);
    var tl = Math.sqrt(p.tx * p.tx + p.ty * p.ty) || 1;
    var nx = -p.ty / tl, ny = p.tx / tl;
    var R = rose.r * (0.34 + 0.66 * b);
    /* the flower sits beside the stem, held by a short calyx, not on the wire */
    var hx = p.x + nx * rose.side * (R * 0.72 + 1.2);
    var hy = p.y + ny * rose.side * (R * 0.72 + 1.2);
    /* Four-petal wild roses, classic five-petal blooms, ruffled six-petal
       flowers, and a small clustered bud keep the later stages varied. */
    var petals = rose.shape === 1 ? 6 : rose.shape === 2 ? 4 : 5;
    var squash = rose.shape === 1 ? 1.04 : rose.shape === 2 ? 0.68 : 0.88;
    var stage = b < 0.42 ? 1 : b < 0.76 ? 2 : 3;
    var shim = Math.sin(now * 0.0007 + rose.phase);

    /* stalk from stem to flower */
    for (var s = 0; s <= 1.01; s += 0.2) {
      put(p.x + (hx - p.x) * s, p.y + (hy - p.y) * s, s > 0.6 ? STEM[1] : STEM[0]);
    }

    if (stage === 1) {
      /* closed bud: dark, tight, a hint of crimson on the seam */
      put(hx, hy - 0.6, ROSE[0]);
      put(hx, hy + 0.2, ROSE[1]);
      put(hx - 0.8, hy - 0.2, ROSE[1]);
      put(hx + 0.8, hy - 0.2, ROSE[0]);
      put(hx - 0.4, hy - 1.5, ROSE[2]);
      put(hx, hy + 0.9, STEM[0]);
      return;
    }

    for (var k = 0; k < petals; k++) {
      var a0 = rose.rot + (k / petals) * TAU;
      var span = (TAU / petals) * (rose.shape === 1 ? 0.61 : rose.shape === 2 ? 0.82 : 0.74);
      /* outer petal: a two-pixel body, lighter on the outside */
      arc(hx, hy, R, a0, a0 + span, ROSE[1], squash);
      arc(hx, hy, R * (rose.shape === 2 ? 0.8 : 0.88), a0 + span * 0.05, a0 + span * 0.9, ROSE[2], squash);
      if (stage === 3) {
        arc(hx, hy, R * (rose.shape === 1 ? 0.72 : 0.66), a0 + span * 0.1, a0 + span * 0.86, ROSE[2], squash);
        arc(hx, hy, R * 0.52, a0 + span * 0.16, a0 + span * 0.8, ROSE[3], squash);
      }
      /* one warm pixel per petal, only while the light is on it */
      if (b > 0.9 && shim > 0.35 && (k % 2 === 0)) {
        put(hx + Math.cos(a0 + span * 0.5) * R * 0.94,
          hy + Math.sin(a0 + span * 0.5) * R * squash, ROSE[4]);
      }
      /* a seam gap keeps the petals from closing into a clean disc */
      if (k % 2 === 0) {
        put(hx + Math.cos(a0 + span * 0.5) * R * 0.74,
          hy + Math.sin(a0 + span * 0.5) * R * 0.74 * squash, ROSE[0]);
      }
    }

    if (stage === 3) {
      for (var j = 0; j < 3; j++) {
        var a = rose.rot + Math.PI * 0.3 + (j / 3) * TAU;
        put(hx + Math.cos(a) * R * 0.3, hy + Math.sin(a) * R * 0.32, ROSE[2]);
      }
    }
    put(hx, hy, ROSE[0]);
    put(hx, hy - 0.8, ROSE[0]);
    if (stage === 3) put(hx - 0.6, hy - 0.3, ROSE[1]);
  }

  function drawFlower(flower, now) {
    if (flower.type === 'lilac') return drawLilac(flower);
    if (flower.type === 'daisy') return drawDaisy(flower);
    if (flower.type === 'camellia') return drawCamellia(flower);
    drawRose(flower, now);
  }

  var DIGITS = {
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111']
  };

  function drawMark(mark) {
    var p = at(mark.d);
    var nx = -p.ty, ny = p.tx;
    var len = Math.sqrt(nx * nx + ny * ny) || 1;
    nx /= len; ny /= len;
    var x = Math.round(p.x + nx * mark.off);
    var y = Math.round(p.y + ny * mark.off);
    var c = ACCENT[hash2(x | 0, y | 0) > 0.5 ? 0 : 1];

    if (mark.kind === 0) {
      put(x, y, c);
    } else if (mark.kind === 1) {
      put(x, y, c);
      put(x, y + 1, c);
    } else if (mark.kind === 2) {
      put(x, y, c);
      put(x - 1, y, c);
      put(x + 1, y, c);
      put(x, y - 1, c);
      put(x, y + 1, c);
    } else if (mark.kind === 3) {
      put(x, y, STEM[2]);
      put(x, y + 1, STEM[1]);
    } else {
      var glyph = DIGITS[mark.kind === 4 ? '0' : '1'];
      for (var gy = 0; gy < glyph.length; gy++) {
        for (var gx = 0; gx < glyph[gy].length; gx++) {
          if (glyph[gy].charAt(gx) === '1') put(x + gx - 1, y + gy - 2, c);
        }
      }
    }
  }

  function draw(now) {
    if (!buf) return;
    nowMs = now;
    buf.fill(0);
    drawStem(now);
    for (var i = 0; i < leaves.length; i++) {
      if (frontD >= leaves[i].d) drawLeaf(leaves[i], at(leaves[i].d));
    }
    for (var j = 0; j < marks.length; j++) {
      if (frontD >= marks[j].d + 4) drawMark(marks[j]);
    }
    for (var k = 0; k < roses.length; k++) {
      if (frontD >= roses[k].d - 1) drawFlower(roses[k], now);
    }
    ctx.putImageData(image, 0, 0);
  }

  /* ---- state ------------------------------------------------------------ */

  function measure() {
    var rect = header.getBoundingClientRect();
    var w = Math.max(120, rect.width);
    var h = Math.max(44, rect.height);
    cell = w < 560 ? 2 : w < 1000 ? 2.5 : 3;
    rows = Math.max(16, Math.ceil((h + 6) / cell));
    cols = Math.max(60, Math.min(620, Math.round(w / cell)));

    canvas.width = cols;
    canvas.height = rows;
    image = ctx.createImageData(cols, rows);
    buf = new Uint32Array(image.data.buffer);

    buildPath();
    frontD = Math.min(frontD, total);
  }

  function scrollTarget() {
    /* the front trails the scroll: it only ever eases part of the way there */
    var span = Math.max(1, Math.min(
      document.documentElement.scrollHeight - window.innerHeight,
      window.innerHeight * 1.8
    ));
    var p = Math.max(0, Math.min(1, window.scrollY / span));
    return total * (0.02 + 0.98 * p);
  }

  function step(now) {
    raf = 0;
    if (!running) return;
    if (now - lastDrawn < 1000 / TIMING.fps) {
      raf = requestAnimationFrame(step);
      return;
    }
    var dt = Math.min(0.06, (now - lastDrawn) / 1000) || 0.016;
    lastDrawn = now;

    var target = scrollTarget();
    frontD += (target - frontD) * Math.min(1, dt * TIMING.follow);
    if (Math.abs(target - frontD) < 0.05) frontD = target;

    for (var i = 0; i < roses.length; i++) {
      var r = roses[i];
      if (frontD >= r.d) r.t += dt * 0.9 * (1000 / TIMING.bloomMs);
      if (r.t > 1) r.t = 1;
    }
    for (var l = 0; l < leaves.length; l++) {
      var lf = leaves[l];
      if (frontD >= lf.d) lf.t += dt * (1000 / TIMING.leafMs);
      if (lf.t > 1) lf.t = 1;
    }

    draw(now);
    raf = requestAnimationFrame(step);
  }

  function start() {
    if (running || reduced.matches) return;
    running = true;
    lastDrawn = 0;
    raf = requestAnimationFrame(step);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function showFinal() {
    frontD = total;
    for (var i = 0; i < roses.length; i++) roses[i].t = 1;
    for (var l = 0; l < leaves.length; l++) leaves[l].t = 1;
    draw(performance.now ? performance.now() : 0);
  }

  function applyReduced() {
    if (reduced.matches) {
      stop();
      showFinal();
    } else {
      start();
    }
  }

  function init() {
    var cs = window.getComputedStyle(header);
    if (cs.position === 'static') header.style.position = 'relative';
    if (cs.zIndex === 'auto' && cs.isolation !== 'isolate') header.style.isolation = 'isolate';
    if (!canvas.parentNode) header.insertBefore(canvas, header.firstChild);

    measure();
    frontD = total * 0.02;
    if (reduced.matches) {
      showFinal();
    } else {
      draw(0);
      start();
    }

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        var wasRunning = running;
        stop();
        measure();
        if (reduced.matches) showFinal();
        else {
          draw(performance.now());
          if (wasRunning) start();
        }
      }, 160);
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (!reduced.matches) start();
    });

    if (reduced.addEventListener) reduced.addEventListener('change', applyReduced);
    else if (reduced.addListener) reduced.addListener(applyReduced);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
