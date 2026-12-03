/* ---- a rose made of tiny digits, opening as she reads --------------------
   Same language as Jerry and his ink: a small density field turned into
   characters ( . : ; + * 0 1 ) in many shades. Closed bud at the top of the
   page, full bloom at the bottom. It replaces the thin progress line.
   Redraws only while it is easing or gently shimmering, and pauses when the
   tab is hidden. */
(function () {
  if (window.__roseBloomLoaded) return;
  window.__roseBloomLoaded = true;

  var CW = 6, CH = 9, COLS = 30, ROWS = 24;          /* 180 x 216 px canvas */
  var W = COLS * CW, H = ROWS * CH;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FONT = '600 8.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  var css = document.createElement('style');
  css.textContent =
    '.rose-bloom{position:fixed;right:clamp(4px,1.6vw,22px);bottom:clamp(4px,1.6vw,20px);z-index:35;width:' + W + 'px;height:' + H + 'px;' +
    'pointer-events:none;user-select:none;opacity:.98;background:radial-gradient(closest-side at 50% 40%,rgba(10,7,8,.78),rgba(10,7,8,.5) 55%,transparent 100%);filter:drop-shadow(0 0 7px rgba(217,120,138,.38))}' +
    '.mast .progress{display:none!important}' +
    '@media (max-width:520px){.rose-bloom{width:' + Math.round(W * 0.78) + 'px;height:' + Math.round(H * 0.78) + 'px}}';
  document.head.appendChild(css);

  var cv = document.createElement('canvas');
  cv.className = 'rose-bloom';
  cv.setAttribute('aria-hidden', 'true');
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  var RAMP = ['.', ':', ';', '+', '*'];
  /* rose shades, deep to cream; stem greens, deep to pale */
  var ROSE = [[96, 22, 52], [150, 42, 82], [200, 82, 112], [228, 128, 150], [244, 178, 192], [253, 226, 226]];
  var LEAF = [[34, 74, 58], [58, 112, 82], [96, 152, 112], [150, 196, 160]];
  function mix(pal, u) {
    u = u < 0 ? 0 : u > 1 ? 1 : u;
    var k = u * (pal.length - 1), i = Math.min(pal.length - 2, Math.floor(k)), f = k - i;
    return 'rgb(' + Math.round(pal[i][0] + (pal[i + 1][0] - pal[i][0]) * f) + ',' +
      Math.round(pal[i][1] + (pal[i + 1][1] - pal[i][1]) * f) + ',' +
      Math.round(pal[i][2] + (pal[i + 1][2] - pal[i][2]) * f) + ')';
  }
  function sm(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function hash(x, y, s) {
    var h = (Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2246822519)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /* p: 0 = bud, 1 = full bloom */
  function render(p, tick) {
    ctx.clearRect(0, 0, W, H);
    var cx = COLS * 0.5, cy = ROWS * (0.36 - 0.03 * p);
    var Rx = COLS * (0.15 + 0.28 * p);                  /* bloom half-width in cells */
    var Ry = ROWS * (0.2 + 0.2 * p);
    var stemX = COLS * 0.5, stemTop = cy + Ry * 0.75;
    var leaf = sm(0.18, 0.7, p);
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var dx = (x + 0.5 - cx) / Rx, dy = (y + 0.5 - cy) / Ry;
        var r = Math.sqrt(dx * dx + dy * dy), th = Math.atan2(dy, dx);
        var d = 0, kind = 0;

        /* petals: an envelope that scallops as it opens, filled with a spiral */
        var scallop = 1 + 0.12 * p * Math.cos(5 * th + 0.6) + 0.05 * Math.cos(9 * th);
        var edge = 1 - sm(scallop - 0.2, scallop + 0.04, r);
        if (edge > 0) {
          var spiral = 0.5 + 0.5 * Math.sin(3.2 * th - 7.5 * r + p * 2.4);
          var ring = 0.5 + 0.5 * Math.cos(r * (9 + 5 * p));
          d = edge * (0.3 + 0.5 * spiral * spiral + 0.3 * ring * (1 - r * 0.5));
          kind = 1;
        }

        /* stem: a slow curve from the bloom to the bottom edge */
        if (y > stemTop - 1) {
          var sx = stemX + Math.sin((y - stemTop) * 0.22) * 1.3;
          var sd = Math.abs(x + 0.5 - sx);
          if (sd < 0.95) { var sv = 1 - sd / 0.95; if (sv * 0.9 > d) { d = sv * 0.9; kind = 2; } }
        }
        /* two leaves that unfold with the bloom */
        if (leaf > 0.02) {
          for (var s = -1; s <= 1; s += 2) {
            var lx = (x + 0.5 - (stemX + s * COLS * 0.13 * leaf)) / (COLS * 0.14 * leaf + 0.001);
            var ly = (y + 0.5 - (ROWS * (0.66 + 0.03 * s))) / (ROWS * 0.06 * leaf + 0.001);
            var ld = 1 - (lx * lx + ly * ly);
            if (ld > 0 && ld * 0.85 > d) { d = ld * 0.85; kind = 2; }
          }
        }
        if (d < 0.06) continue;

        var n = hash(x, y, (tick >> 2) & 15);            /* slow flicker, like streaming data */
        if (n > 0.5 + d * 1.2) continue;               /* thin cells drop out: stippled edge */
        var ch, col;
        if (kind === 1) {
          ch = d > 0.62 ? (n < 0.5 ? '1' : '0') : RAMP[Math.min(4, Math.floor(d * 6 + n * 1.5))];
          col = mix(ROSE, d * 0.85 + (n - 0.5) * 0.22);
        } else {
          ch = d > 0.6 ? (n < 0.5 ? '1' : '0') : RAMP[Math.min(3, Math.floor(d * 5))];
          col = mix(LEAF, d * 0.8 + (n - 0.5) * 0.3);
        }
        ctx.fillStyle = col;
        ctx.fillText(ch, x * CW + CW / 2, y * CH + CH / 2 + 0.5);
      }
    }
  }

  var target = 0, shownP = -1, tick = 0, raf = 0, lastShimmer = 0;
  function progress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }
  function loop(now) {
    raf = 0;
    if (document.hidden) return;
    var diff = target - (shownP < 0 ? 0 : shownP);
    if (shownP < 0) shownP = target;
    else if (reduced) shownP = target;
    else shownP += diff * 0.14;                          /* ease toward the scroll position */
    var moving = Math.abs(target - shownP) > 0.002;
    if (!moving) shownP = target;
    if (moving || (!reduced && now - lastShimmer > 160)) {
      lastShimmer = now;
      tick++;
      render(shownP, tick);
    }
    raf = window.requestAnimationFrame(loop);
  }
  function wake() { target = progress(); if (!raf) raf = window.requestAnimationFrame(loop); }
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', wake, { passive: true });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
  wake();
})();
