/* ---- paper motions: the small animator for the scrapbook -----------------
   Six quiet things, all in this one file:
     1. dust drifting in paper mode, fireflies in night mode
     2. hand-drawn ink underlines on the headings, drawn as they arrive
     3. photographs that lift and tilt like paper under the pointer
     4. a little printed balloon climbing the edge of the page as you read
     5. the record winds up when the music starts and coasts to a stop
     6. none of it runs when the reader has asked for less motion
   Nothing here changes the words or the layout. */
(function () {
  if (window.__paperMotion) return;
  window.__paperMotion = true;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  function night() { return document.documentElement.dataset.theme === 'night'; }

  /* ---------- the styles this file brings with it ---------- */
  var css = [
    '.pm-air{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}',
    '.pm-h{position:relative}',
    '.pm-u{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}',
    '.pm-u path{fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:var(--l);stroke-dashoffset:var(--l);opacity:0}',
    '.pm-u .pm-ink2{stroke-width:1.1}',
    '.pm-u.on path{stroke-dashoffset:0;opacity:.32;transition:stroke-dashoffset 1.05s cubic-bezier(.34,.72,.2,1) var(--d,0s),opacity .5s ease}',
    '.pm-u.on .pm-ink2{opacity:.12}',
    '.spread .photo{perspective:1000px}',
    '.pm-ball{position:fixed;right:15px;top:0;width:40px;height:100%;pointer-events:none;z-index:6}',
    '@media (max-width:760px){.pm-ball{display:none}}',
    '@media (prefers-reduced-motion:reduce){.pm-u.on path{transition:none}.pm-ball{display:none}}'
  ].join('');
  var style = document.createElement('style');
  style.id = 'pm-style';
  style.textContent = css;
  document.head.appendChild(style);

  /* =====================================================================
     1 + 4.  dust, fireflies, and the little balloon on the edge
     ===================================================================== */
  function air() {
    if (reduced) return;

    var COL = [206, 118, 104], INK = [26, 20, 18], CREAM = [246, 236, 214];
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function rgb(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }

    /* the little balloon: a printed pixel sprite with its knot and thread */
    function sprite() {
      var S = 2, AW = 17, AH = 38;
      var c = document.createElement('canvas'); c.width = AW * S; c.height = AH * S;
      var g = c.getContext('2d');
      var TONES = [mix(COL, INK, 0.55), mix(COL, INK, 0.26), COL, mix(COL, CREAM, 0.2), mix(COL, CREAM, 0.44)];
      var bw = 13, bh = 16, ox = AW / 2, oy = 2 + bh / 2;
      function inside(x, y) {
        var nx = (x + 0.5 - ox) / (bw / 2), ny = (y + 0.5 - oy) / (bh / 2);
        return nx * nx + ny * ny <= 1;
      }
      for (var y = 0; y < 19; y++) for (var x = 0; x < AW; x++) {
        if (!inside(x, y)) continue;
        if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) {
          g.fillStyle = rgb(mix(COL, INK, 0.82)); g.fillRect(x * S, y * S, S, S); continue;
        }
        var nx = (x + 0.5 - ox) / (bw / 2), ny = (y + 0.5 - oy) / (bh / 2);
        var v = (1 - Math.hypot(nx + 0.5, ny + 0.52) * 0.75) * 3.6;
        g.fillStyle = rgb(TONES[Math.max(0, Math.min(4, Math.round(v)))]);
        g.fillRect(x * S, y * S, S, S);
      }
      g.fillStyle = rgb(mix(CREAM, COL, 0.12));                 /* glint */
      g.fillRect(Math.round((ox - 3) * S), Math.round((oy - 4.4) * S), S * 2, S);
      g.fillRect(Math.round((ox - 3.6) * S), Math.round((oy - 3.6) * S), S, S * 2);
      g.fillStyle = rgb(mix(COL, INK, 0.82));                   /* knot */
      g.fillRect(Math.round(ox * S) - 1, Math.round((oy + bh / 2 - 0.4) * S), S + 2, 2);
      for (var q = 0; q < 13; q++) {                            /* thread */
        g.fillStyle = night() ? 'rgba(226,212,186,.5)' : 'rgba(92,58,42,.5)';
        g.fillRect(Math.round((ox + Math.sin(q * 0.42) * 0.9 - 0.25) * S), Math.round((oy + bh / 2 + 1.5 + q) * S), S, S);
      }
      return c;
    }

    var bal = document.createElement('canvas');
    bal.className = 'pm-ball';
    bal.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bal);
    var bg = bal.getContext('2d');
    var art = sprite();

    var airCv = document.createElement('canvas');
    airCv.className = 'pm-air';
    airCv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(airCv);
    var ax = airCv.getContext('2d');

    var W = 0, H = 0, dust = [], flies = [], start = performance.now(), last = 0, raf = 0;

    function fit() {
      W = window.innerWidth; H = window.innerHeight;
      airCv.width = Math.max(1, W); airCv.height = Math.max(1, H);
      bal.width = 40; bal.height = Math.max(240, H);
      bg.imageSmoothingEnabled = false;
      seed();
    }

    function seed() {
      var n = W < 760 ? 12 : 26, i;
      dust = [];
      for (i = 0; i < n; i++) dust.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 0.6 + Math.random() * 1.2, vy: -(3 + Math.random() * 8), vx: (Math.random() - 0.5) * 4,
        ph: Math.random() * 6.283, a: 0.05 + Math.random() * 0.1
      });
      var m = W < 760 ? 6 : 9;
      flies = [];
      for (i = 0; i < m; i++) flies.push({
        x: Math.random() * W, y: Math.random() * H, ph: Math.random() * 6.283,
        f: 0.22 + Math.random() * 0.4, g: 0.14 + Math.random() * 0.26,
        bl: 0.35 + Math.random() * 0.8, rad: 6 + Math.random() * 9
      });
    }

    function draw(t, dt) {
      ax.clearRect(0, 0, W, H);
      var i, p;
      if (!night()) {
        ax.fillStyle = 'rgb(84,62,44)';
        for (i = 0; i < dust.length; i++) {
          p = dust[i];
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(t * 0.5 + p.ph) * 5) * dt;
          if (p.y < -6) { p.y = H + 6; p.x = Math.random() * W; }
          if (p.x < -6) p.x = W + 6; else if (p.x > W + 6) p.x = -6;
          ax.globalAlpha = p.a * (0.55 + 0.45 * Math.sin(t * 1.1 + p.ph));
          ax.beginPath(); ax.arc(p.x, p.y, p.r, 0, 6.283); ax.fill();
        }
      } else {
        for (i = 0; i < flies.length; i++) {
          p = flies[i];
          p.x += Math.sin(t * p.f + p.ph) * 16 * dt;
          p.y += Math.cos(t * p.g + p.ph * 1.7) * 12 * dt;
          if (p.x < 10 || p.x > W - 10) p.x = Math.min(W - 10, Math.max(10, p.x));
          if (p.y < 10 || p.y > H - 10) p.y = Math.min(H - 10, Math.max(10, p.y));
          /* never quite dark: they dim and brighten, they do not vanish */
          var glow = 0.16 + 0.84 * Math.pow(Math.max(0, Math.sin(t * p.bl + p.ph)), 1.6);
          var grd = ax.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.rad);
          grd.addColorStop(0, 'rgba(238,244,168,' + (0.55 * glow).toFixed(3) + ')');
          grd.addColorStop(0.45, 'rgba(214,226,132,' + (0.16 * glow).toFixed(3) + ')');
          grd.addColorStop(1, 'rgba(206,220,120,0)');
          ax.globalAlpha = 1;
          ax.fillStyle = grd;
          ax.beginPath(); ax.arc(p.x, p.y, p.rad, 0, 6.283); ax.fill();
          ax.fillStyle = 'rgba(252,250,206,' + (0.9 * glow).toFixed(3) + ')';
          ax.beginPath(); ax.arc(p.x, p.y, 1.1, 0, 6.283); ax.fill();
        }
      }
      ax.globalAlpha = 1;
    }

    function drawBalloon(t) {
      var max = document.documentElement.scrollHeight - H;
      var p = max > 0 ? Math.min(1, Math.max(0, (window.pageYOffset || 0) / max)) : 0;
      var y = 82 + p * Math.max(0, bal.height - 160);
      bg.clearRect(0, 0, bal.width, bal.height);
      var swing = Math.sin(t * 0.5) * 0.22 + Math.sin(t * 1.27) * 0.04;
      bg.save();
      bg.translate(bal.width / 2, y);
      bg.rotate(swing);
      bg.drawImage(art, -art.width / 2, -art.height * 0.42);
      bg.restore();
    }

    function loop(now) {
      raf = 0;
      if (document.hidden) return;
      if (now - last < 32) { raf = requestAnimationFrame(loop); return; }
      var dt = last ? Math.min(0.06, (now - last) / 1000) : 0.016;
      last = now;
      var t = (now - start) / 1000;
      draw(t, dt);
      drawBalloon(t);
      raf = requestAnimationFrame(loop);
    }

    fit();
    window.addEventListener('resize', function () { fit(); }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !raf) { last = 0; raf = requestAnimationFrame(loop); }
    });
    raf = requestAnimationFrame(loop);
  }

  /* =====================================================================
     2.  hand-drawn underlines on the headings
     ===================================================================== */
  function wobble(x0, x1, y, seed) {
    var len = x1 - x0, n = Math.max(6, Math.round(len / 13));
    var d = 'M' + x0.toFixed(1) + ' ' + (y + 0.9).toFixed(1);
    for (var i = 1; i <= n; i++) {
      var u = i / n, taper = Math.sin(u * Math.PI);
      var wig = (Math.sin(u * 7.9 + seed * 1.7) * 0.6 + Math.sin(u * 20.3 + seed * 4.1) * 0.4) * 3.6 * taper;
      d += ' L' + (x0 + len * u).toFixed(1) + ' ' + (y + wig + taper * 1.5 - 0.4).toFixed(1);
    }
    var path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    return path;
  }

  function buildOne(h) {
    var svg = h.__pmSvg;
    if (!svg) {
      svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'pm-u');
      svg.setAttribute('aria-hidden', 'true');
      h.appendChild(svg);
      h.__pmSvg = svg;
      h.classList.add('pm-h');
    }
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var box = h.getBoundingClientRect();
    if (box.width < 60) return;

    /* only the words themselves: an element box would stretch a line to the
       full column, and the line has to end where the words end */
    var rects = [], walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT, null), node, range;
    while (walker.nextNode()) {
      node = walker.currentNode;
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      range = document.createRange();
      range.selectNodeContents(node);
      rects = rects.concat([].slice.call(range.getClientRects()));
    }
    var lines = [];
    /* one line per line of text: a range reports several boxes for a line that
       holds spans and ems, so merge whatever sits on the same line */
    rects.forEach(function (q) {
      if (q.width < 26 || q.height < 2) return;
      var found = null;
      var cy = q.top + q.height / 2;
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i];
        var lcy = l.top + (l.bottom - l.top) / 2;
        if (Math.abs(cy - lcy) < Math.min(l.bottom - l.top, q.height) * 0.5) { found = l; break; }
      }
      if (!found) lines.push({ top: q.top, bottom: q.bottom, left: q.left, right: q.right });
      else {
        found.left = Math.min(found.left, q.left);
        found.right = Math.max(found.right, q.right);
        found.top = Math.min(found.top, q.top);
        found.bottom = Math.max(found.bottom, q.bottom);
      }
    });

    /* one stroke, under the whole heading: the display type here is set so
       tightly that a line under every line would run through the words below */
    var last = lines.reduce(function (a, c) { return c.right > a.right ? c : a; }, lines[0]);
    lines = [last];
    var multi = true;

    lines.forEach(function (l, i) {
      var x0 = l.left - box.left + 3, x1 = l.right - box.left - 3;
      var y = (l.bottom - box.top + 3 > box.height - 6) ? box.height + 2 : l.bottom - box.top + 3;
      if (x1 - x0 < 24 || y < 0 || y > box.height + 6) return;
      var seed = i + h.textContent.length * 0.13;
      var path = wobble(x0, x1, y, seed);
      svg.appendChild(path);
      var len = 0;
      try { len = path.getTotalLength(); } catch (err) { len = 0; }
      if (!len) len = x1 - x0;
      path.style.setProperty('--l', len.toFixed(1));
      path.style.setProperty('--d', (i * 0.13).toFixed(2) + 's');
    });
  }

  function underlines() {
    var list = [].slice.call(document.querySelectorAll('main h1, main h2, main h3'));
    if (!list.length) return;
    /* headings the page already decorates itself are left alone */
    list = list.filter(function (h) { return h.textContent.trim().length > 1 && !h.querySelector('.wavy'); });

    function buildAll() { list.forEach(buildOne); }

    var seen = 'IntersectionObserver' in window && !reduced
      ? new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            if (e.target.__pmSvg) e.target.__pmSvg.classList.add('on');
            seen.unobserve(e.target);
          });
        }, { threshold: 0.25 })
      : null;

    buildAll();
    list.forEach(function (h) {
      if (seen) seen.observe(h);
      else if (h.__pmSvg) h.__pmSvg.classList.add('on');
    });

    var timer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        buildAll();
        list.forEach(function (h) { if (h.__pmSvg && (!seen || h.__pmSvg.classList.contains('on'))) h.__pmSvg.classList.add('on'); });
      }, 220);
    }, { passive: true });
  }

  /* =====================================================================
     3.  photographs that lift and tilt like paper
     ===================================================================== */
  function photographs() {
    if (reduced) return;
    [].forEach.call(document.querySelectorAll('.spread .plate'), function (plate) {
      var settleTimer = 0;
      function lift(e) {
        var r = plate.getBoundingClientRect();
        if (!r.width) return;
        var nx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
        var ny = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
        clearTimeout(settleTimer);
        plate.style.transition = 'transform .22s ease-out, filter .4s ease';
        plate.style.transform = 'translate3d(' + (nx * 5).toFixed(1) + 'px,' + (-5 - ny * 4).toFixed(1) + 'px,0)' +
          ' rotateY(' + (nx * 5).toFixed(1) + 'deg) rotateX(' + (-ny * 4).toFixed(1) + 'deg) rotate(var(--pr,0deg))';
        plate.style.filter = 'drop-shadow(0 16px 16px ' + (night() ? 'rgba(0,0,0,.62)' : 'rgba(78,56,34,.3)') + ')';
      }
      function settle() {
        clearTimeout(settleTimer);
        plate.style.transition = 'transform 1.15s var(--ease), filter .7s ease';
        plate.style.transform = '';
        plate.style.filter = '';
      }
      plate.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') lift(e); });
      plate.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'touch') return;
        lift(e);
        clearTimeout(settleTimer);
        settleTimer = setTimeout(settle, 900);
      });
      plate.addEventListener('pointerleave', settle);
      plate.addEventListener('pointercancel', settle);
    });
  }

  /* =====================================================================
     5.  the record winds up and coasts down
     ===================================================================== */
  function record() {
    if (reduced) return;
    var btn = document.getElementById('musicToggle');
    if (!btn) return;
    var disc = btn.querySelector('.turntable .platter');
    if (!disc) return;

    var SPEED = 360 / 2.6, deg = 0, vel = 0, raf = 0, last = 0;
    disc.style.animation = 'none';
    disc.style.willChange = 'transform';

    function playing() { return btn.classList.contains('is-playing'); }

    function loop(now) {
      raf = 0;
      if (document.hidden) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      var target = playing() ? SPEED : 0;
      vel += (target - vel) * (1 - Math.exp(-dt * (target ? 2.6 : 1.05)));
      if (vel < 0.08) { vel = 0; last = 0; return; }
      deg = (deg + vel * dt) % 360;
      disc.style.transform = 'rotate(' + deg.toFixed(2) + 'deg)';
      raf = requestAnimationFrame(loop);
    }

    function wake() { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } }
    if ('MutationObserver' in window) new MutationObserver(wake).observe(btn, { attributes: true, attributeFilter: ['class'] });
    if (playing()) wake();
  }

  /* ---------- go ---------- */
  function start() {
    air();
    photographs();
    record();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(underlines).catch(underlines);
    else underlines();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
