/* ---- anniversary balloons: a quiet celebration that fills in as she scrolls ----
   Printed-paper balloons rise from below the page through the open margins, hover
   near the top, squash slightly and pop in a soft burst of paper rays and a few
   fragments. Released in small, irregular groups, tied to the furthest point she
   has scrolled (scrolling back never restarts anything). Pauses while scrolling
   fast. With reduced motion it becomes a still, gentle arrangement.
   One canvas under Jerry and the header; it never takes pointer events. */
(function () {
  if (window.__balloonsLoaded) return;
  window.__balloonsLoaded = true;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var VW = 0, VH = 0, narrow = false;

  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:30;pointer-events:none';
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  if (!ctx) return;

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
  var SHAPES = {                       /* width, height, belly (where it is widest), asym, dent */
    round: [64, 72, 0.85, 0, 0],
    long:  [52, 86, 0.80, 0, 0],
    heart: [68, 70, 0.70, 0, 1],
    pear:  [58, 80, 1.40, 0, 0],
    asym:  [62, 76, 0.92, 0.1, 0]
  };
  var NAMES = Object.keys(SHAPES);

  /* seeded noise so each balloon has its own imperfect edge */
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

  function contour(shape, w, h, r) {
    var s = SHAPES[shape], pts = [], N = 26, ph = r() * 6.28;
    function hw(t) {
      var base = Math.sin(Math.PI * Math.pow(t, s[2]));
      return (w / 2) * base * (1 + 0.025 * Math.sin(t * 9 + ph));
    }
    function yy(t) {
      var y = -h / 2 + t * h;
      if (s[4]) y -= 0.09 * h * Math.sin(Math.PI * Math.min(1, t / 0.4));  /* the notch of a heart */
      return y;
    }
    for (var i = 0; i <= N; i++) { var t = i / N; pts.push([hw(t) * (1 + s[3]), yy(t)]); }
    for (i = N - 1; i > 0; i--) { t = i / N; pts.push([-hw(t) * (1 - s[3]), yy(t)]); }
    return pts.map(function (p) { return [p[0] + (r() - 0.5) * 1.6, p[1] + (r() - 0.5) * 1.6]; });
  }

  /* one printed sprite per balloon: gradient, grain, fibres, edge shadow, soft highlight, knot */
  function makeSprite(shape, col, k) {
    var r = rng(k * 7919 + 13), s = SHAPES[shape], w = s[0], h = s[1];
    var pad = 10, cw = w + pad * 2, ch = h + pad * 2 + 8;
    var c = document.createElement('canvas');
    c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr);
    var g = c.getContext('2d');
    g.scale(dpr, dpr); g.translate(cw / 2, pad + h / 2);
    var pts = contour(shape, w, h, r);
    g.beginPath();
    pts.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); });
    g.closePath();
    function rgb(m, a) { return 'rgba(' + Math.min(255, Math.round(col[0] * m)) + ',' + Math.min(255, Math.round(col[1] * m)) + ',' + Math.min(255, Math.round(col[2] * m)) + ',' + (a == null ? 1 : a) + ')'; }
    var gr = g.createRadialGradient(-w * 0.2, -h * 0.22, w * 0.05, 0, 0, h * 0.62);
    gr.addColorStop(0, rgb(1.28)); gr.addColorStop(0.55, rgb(1)); gr.addColorStop(1, rgb(0.6));
    g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    for (var i = 0; i < 340; i++) {                          /* paper grain */
      g.fillStyle = r() < 0.5 ? 'rgba(255,248,232,.07)' : 'rgba(0,0,0,.09)';
      g.fillRect((r() - 0.5) * w, (r() - 0.5) * h, 1, 1);
    }
    g.strokeStyle = 'rgba(255,246,228,.05)'; g.lineWidth = 0.6;
    for (i = 0; i < 22; i++) {                               /* a few fibres */
      var fx = (r() - 0.5) * w, fy = (r() - 0.5) * h, a = r() * 6.28, l = 3 + r() * 6;
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * l, fy + Math.sin(a) * l); g.stroke();
    }
    g.strokeStyle = 'rgba(10,4,6,.3)'; g.lineWidth = 5; g.stroke();   /* inner edge shadow */
    var hl = g.createRadialGradient(-w * 0.2, -h * 0.25, 0, -w * 0.2, -h * 0.25, w * 0.3);
    hl.addColorStop(0, 'rgba(255,244,225,.2)'); hl.addColorStop(1, 'rgba(255,244,225,0)');
    g.fillStyle = hl; g.fillRect(-w, -h, w * 2, h * 2);
    g.restore();
    g.strokeStyle = 'rgba(20,8,10,.4)'; g.lineWidth = 0.9; g.stroke();   /* slightly uneven printed edge */
    g.fillStyle = rgb(0.7);                                  /* knot */
    g.beginPath(); g.moveTo(0, h / 2 - 1); g.lineTo(-3.4, h / 2 + 6); g.lineTo(3.4, h / 2 + 6); g.closePath(); g.fill();
    return { c: c, cw: cw, ch: ch, h: h, w: w, col: col };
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

  var live = [], rays = [], frags = [], next = 0, maxP = 0, lastSpawn = 0, startT = performance.now();
  var raf = 0, lastT = 0, fastUntil = 0, lastY = window.scrollY, lastScrollT = performance.now(), frameN = 0;

  function size() {
    VW = window.innerWidth; VH = window.innerHeight; narrow = VW < 700;
    cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function lane(rnd) {                                       /* open margins only, asymmetric */
    var left = rnd() < 0.54, a = narrow ? [0.0, 0.08] : [0.015, 0.095], b = narrow ? [0.92, 1.0] : [0.905, 0.985];
    var l = left ? a : b;
    return (l[0] + rnd() * (l[1] - l[0])) * VW;
  }

  function spawn(p, now) {
    if (!p.sprite) p.sprite = makeSprite(p.shape, p.color, p.k);
    var sc = (p.big ? 1.22 : 0.74 + Math.random() * 0.34) * (narrow ? 0.66 : 1);
    var depth = Math.random();
    live.push({
      p: p, x0: lane(Math.random), y: VH + 90 * sc, sc: sc * (0.8 + depth * 0.25), dim: 0.62 + depth * 0.34, depth: depth,
      speed: 30 + Math.random() * 30, popY: VH * (0.17 + Math.random() * 0.2),
      amp: 6 + Math.random() * 11, f: 0.35 + Math.random() * 0.4, ph: Math.random() * 6.28, rotAmp: 0.05 + Math.random() * 0.08,
      t: 0, state: 'rise', st: 0, x: 0, rot: 0, sx: 1, sy: 1,
      str: [0, 1, 2, 3, 4, 5, 6, 7].map(function () { return { x: 0, y: 0 }; }), strA: 1, strRetract: 0, init: false
    });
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
    var a = b.str, al = b.strA * b.dim * 0.55;
    if (al <= 0.01) return;
    ctx.strokeStyle = 'rgba(226,212,186,' + al.toFixed(3) + ')'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(a[0].x, a[0].y);
    for (var j = 1; j < a.length - 1; j++) ctx.quadraticCurveTo(a[j].x, a[j].y, (a[j].x + a[j + 1].x) / 2, (a[j].y + a[j + 1].y) / 2);
    ctx.stroke();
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
      var due = plan[next], gap = (next < 4 ? 2600 : 900) + Math.random() * (next < 4 ? 3200 : 1700);
      if (maxP >= due.at && now - startT >= due.minTime && now - lastSpawn > gap && live.length < 14) { spawn(due, now); next++; }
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
        if (b.st > 0.55 + (b.ph % 0.4)) { b.state = 'squash'; b.st = 0; }
      } else if (b.state === 'squash') {                     /* compress before it goes */
        var u = Math.min(1, b.st / 0.3); b.sx = 1 + 0.07 * u; b.sy = 1 - 0.09 * u;
        if (u >= 1) { burst(b); b.state = 'gone'; b.st = 0; }
      } else {                                               /* the string retracts and fades */
        b.strRetract = Math.min(1, b.st / 0.7); b.strA = Math.max(0, 1 - b.st / 0.7); b.y += 6 * dt;
        if (b.st > 0.75) { live.splice(i, 1); continue; }
      }
      updateStr(b, dt, t);
    }

    ctx.clearRect(0, 0, VW, VH);
    live.slice().sort(function (a, c) { return a.depth - c.depth; }).forEach(function (b) {
      drawStr(b);
      if (b.state === 'gone') return;
      var s = b.p.sprite;
      ctx.save(); ctx.globalAlpha = b.dim;
      ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(b.sc * b.sx, b.sc * b.sy);
      ctx.drawImage(s.c, -s.cw / 2, -s.ch / 2 + 4, s.cw, s.ch);
      ctx.restore();
    });
    for (i = rays.length - 1; i >= 0; i--) {                 /* thin paper rays, about half a second */
      var r = rays[i]; r.t += dt; var e = r.t / 0.46;
      if (e >= 1) { rays.splice(i, 1); continue; }
      var k = 1 - Math.pow(1 - e, 3), a0 = r.r0 + (r.r1 - r.r0) * k * 0.6, a1 = r.r0 + (r.r1 - r.r0) * k;
      ctx.strokeStyle = 'rgba(' + r.col[0] + ',' + r.col[1] + ',' + r.col[2] + ',' + (0.75 * (1 - e) * (1 - e)).toFixed(3) + ')';
      ctx.lineWidth = r.w; ctx.beginPath();
      ctx.moveTo(r.x + Math.cos(r.a) * a0, r.y + Math.sin(r.a) * a0); ctx.lineTo(r.x + Math.cos(r.a) * a1, r.y + Math.sin(r.a) * a1); ctx.stroke();
    }
    for (i = frags.length - 1; i >= 0; i--) {                /* a few fragments that drift and fade */
      var f = frags[i]; f.t += dt;
      if (f.t > 1.1) { frags.splice(i, 1); continue; }
      f.vx *= 1 - dt * 1.8; f.vy = f.vy * (1 - dt * 1.8) + 22 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      ctx.fillStyle = 'rgba(' + f.col[0] + ',' + f.col[1] + ',' + f.col[2] + ',' + (0.8 * (1 - f.t / 1.1)).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(-f.s, -f.s * 0.5); ctx.lineTo(f.s, -f.s * 0.2); ctx.lineTo(f.s * 0.3, f.s); ctx.closePath(); ctx.fill(); ctx.restore();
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
    size(); ctx.clearRect(0, 0, VW, VH);
    var spots = [[0.07, 0.62, 0], [0.93, 0.5, 4], [0.11, 0.3, 8], [0.9, 0.24, 14], [0.06, 0.86, 19], [0.95, 0.78, 25]];
    spots.forEach(function (s) {
      var p = plan[s[2] + 1]; if (!p.sprite) p.sprite = makeSprite(p.shape, p.color, p.k);
      var sc = (narrow ? 0.5 : 0.8), x = s[0] * VW, y = s[1] * VH, sp = p.sprite;
      ctx.save(); ctx.globalAlpha = 0.6; ctx.translate(x, y); ctx.rotate((s[0] - 0.5) * 0.18); ctx.scale(sc, sc);
      ctx.drawImage(sp.c, -sp.cw / 2, -sp.ch / 2 + 4, sp.cw, sp.ch); ctx.restore();
      ctx.strokeStyle = 'rgba(226,212,186,.3)'; ctx.lineWidth = 0.9; ctx.beginPath();
      var ky = y + (sp.h / 2 + 5) * sc; ctx.moveTo(x, ky); ctx.quadraticCurveTo(x + 5, ky + 28, x - 2, ky + 62); ctx.stroke();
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
