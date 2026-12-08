/* ---- paper motions: the small animator for the scrapbook -----------------
   Six quiet things, all in this one file:
     1. dust drifting in paper mode, fireflies in night mode
     2. hand-drawn ink underlines on the headings, drawn as they arrive
     3. photographs that lift and tilt like paper under the pointer
     4. the record winds up when the music starts and coasts to a stop
     5. pages lift into place as you move between them, and the chapter number rolls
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
    '.pm-page{will-change:transform;transform-origin:50% 100%;backface-visibility:hidden}',
    '.pm-sheet::after{content:"";position:absolute;left:-1px;right:-1px;top:0;height:36%;pointer-events:none;z-index:3;background:linear-gradient(180deg,rgba(30,20,12,.22),rgba(30,20,12,.06) 55%,rgba(30,20,12,0));opacity:calc(1 - var(--pm-p,1))}',
    '.mast .sec-now.pm-flip .n,.mast .sec-now.pm-flip .label{animation:pm-roll .62s cubic-bezier(.22,.7,.2,1) both}',
    '@keyframes pm-roll{from{opacity:0;transform:translateY(10px) rotateX(-40deg)}to{opacity:1;transform:none}}',
    'html.pm-arrive #arrivalSky{animation:pm-peel 1.15s .1s cubic-bezier(.33,.68,.2,1) forwards!important}',
    'html.pm-arrive #arrivalSky::after{content:"";position:absolute;left:-2px;right:-2px;bottom:-26px;height:28px;background:#efe4d2;clip-path:polygon(0 34%,3% 8%,7% 62%,11% 22%,16% 74%,21% 16%,26% 66%,31% 24%,36% 80%,41% 20%,46% 60%,51% 12%,56% 72%,61% 26%,66% 68%,71% 18%,76% 64%,81% 22%,86% 74%,91% 20%,95% 58%,98% 26%,100% 52%,100% 100%,0 100%)}',
    'html.pm-arrive .mast{animation:pm-drop .8s .1s cubic-bezier(.22,.7,.2,1) both}',
    'html.pm-pixel #arrivalSky{display:none!important}',
    '.pm-px{position:fixed;left:0;top:0;width:100%;height:100%;z-index:36;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges}',
    'html.pm-enter main{animation:pm-rise .8s .05s cubic-bezier(.22,.7,.2,1) both}',
    'html.pm-enter .mast{animation:pm-drop .7s .02s cubic-bezier(.22,.7,.2,1) both}',
    '@keyframes pm-peel{0%{transform:translate3d(0,0,0);opacity:1}55%{opacity:1}100%{transform:translate3d(0,-108%,0);opacity:0}}',
    '@keyframes pm-rise{from{opacity:.5;transform:translate3d(0,30px,0)}to{opacity:1;transform:none}}',
    '@keyframes pm-drop{from{opacity:0;transform:translate3d(0,-14px,0)}to{opacity:1;transform:none}}',
    /* ---- the easter egg: the tape printed on each frame holds the print.
            On one print a second strip has come unstuck at its free end.
            Each strip is drawn on its own small canvas, so it can bend ---- */
    '.pm-tape{position:absolute;z-index:4;pointer-events:none;overflow:visible}',
    '.pm-tape>canvas{display:block;width:100%;height:100%;pointer-events:none}',
    '.pm-tape__glue{position:absolute;pointer-events:none;mix-blend-mode:screen;opacity:0}',
    '.pm-tape__hit{position:absolute;pointer-events:none;background:transparent;-webkit-tap-highlight-color:transparent}',
    '.pm-tape--loose .pm-tape__hit{pointer-events:auto;cursor:grab;touch-action:none}',
    '.pm-tape--loose.pm-pull .pm-tape__hit{cursor:grabbing}',
    '.pm-photo-hang{animation:pm-hang-drop 1.15s cubic-bezier(.2,.75,.35,1) both,pm-hang-sway 7.6s 1.15s ease-in-out infinite}',
    '@keyframes pm-hang-drop{0%{transform:rotate(0)}56%{transform:rotate(6.8deg)}80%{transform:rotate(5deg)}100%{transform:rotate(5.6deg)}}',
    '@keyframes pm-hang-sway{0%,100%{transform:rotate(5.6deg)}50%{transform:rotate(4.4deg)}}',
    /* ---- a print laid on a page does not float: it has a shadow, and the
            shadow deepens as the paper lifts under the pointer ---- */
    '.spread .plate::after{content:"";position:absolute;left:3%;right:3%;top:3%;bottom:2%;z-index:-1;pointer-events:none;background:radial-gradient(120% 92% at 50% 64%,rgba(24,14,6,.36),rgba(24,14,6,.17) 62%,rgba(24,14,6,0));filter:blur(10px);opacity:.5;transform:translate3d(0,3px,0);transition:opacity 1.2s var(--ease),transform 1.2s var(--ease)}',
    '.spread:hover .plate::after{opacity:.85;transform:translate3d(0,11px,0)}',
    /* ---- the hairline above a caption is drawn, once, from its left end ---- */
    'figcaption.cap::after{content:"";position:absolute;left:0;right:0;top:-1px;height:1px;background:var(--ink);opacity:.5;transform:scaleX(0);transform-origin:0 50%;transition:transform 1.3s cubic-bezier(.24,.72,.2,1) .08s}',
    'figcaption.cap.pm-drawn::after{transform:scaleX(1)}',
    /* ---- specks of dust lift off the paper where the tape was stuck ---- */
    '.pm-dust{position:absolute;z-index:6;width:3px;height:3px;margin:-1.5px 0 0 -1.5px;border-radius:50%;background:rgba(233,221,193,.9);pointer-events:none;animation:pm-dust 1s cubic-bezier(.2,.7,.3,1) forwards}',
    '@keyframes pm-dust{0%{opacity:.9;transform:translate3d(0,0,0) scale(1)}70%{opacity:.45}100%{opacity:0;transform:translate3d(var(--dx,0px),var(--dy,-28px),0) scale(.45)}}',
    '@media (prefers-reduced-motion:reduce){.pm-photo-hang{animation:none!important}.pm-tape>canvas{transition:none!important}}',
    '@media (prefers-reduced-motion:reduce){figcaption.cap::after{transform:none!important;transition:none!important}.pm-dust{display:none}.spread .plate::after{transition:none}}',
    '@media (prefers-reduced-motion:reduce){.pm-u.on path{transition:none}.pm-page{will-change:auto;transform:none!important}.pm-sheet::after{display:none}html.pm-arrive #arrivalSky::after{display:none}}'
  ].join('');
  var style = document.createElement('style');
  style.id = 'pm-style';
  style.textContent = css;
  document.head.appendChild(style);

  /* =====================================================================
     1.  dust and fireflies
     ===================================================================== */
  function air() {
    if (reduced) return;


    var airCv = document.createElement('canvas');
    airCv.className = 'pm-air';
    airCv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(airCv);
    var ax = airCv.getContext('2d');

    var W = 0, H = 0, dust = [], flies = [], start = performance.now(), last = 0, raf = 0;

    function fit() {
      W = window.innerWidth; H = window.innerHeight;
      airCv.width = Math.max(1, W); airCv.height = Math.max(1, H);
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

    function loop(now) {
      raf = 0;
      if (document.hidden) return;
      if (now - last < 32) { raf = requestAnimationFrame(loop); return; }
      var dt = last ? Math.min(0.06, (now - last) / 1000) : 0.016;
      last = now;
      var t = (now - start) / 1000;
      draw(t, dt);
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
      var raf = 0, ev = null;
      function apply() {
        raf = 0;
        var r = plate.getBoundingClientRect();
        if (!r.width || !ev) return;
        var nx = Math.max(-1, Math.min(1, (ev.clientX - r.left) / r.width * 2 - 1));
        var ny = Math.max(-1, Math.min(1, (ev.clientY - r.top) / r.height * 2 - 1));
        plate.style.transition = 'transform .22s ease-out';
        plate.style.transform = 'translate3d(' + (nx * 5).toFixed(1) + 'px,' + (-5 - ny * 4).toFixed(1) + 'px,0)' +
          ' rotateY(' + (nx * 5).toFixed(1) + 'deg) rotateX(' + (-ny * 4).toFixed(1) + 'deg) rotate(var(--pr,0deg))';
      }
      function settle() {
        ev = null;
        plate.style.transition = 'transform 1.15s var(--ease)';
        plate.style.transform = '';
      }
      plate.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        ev = e;
        if (!raf) raf = requestAnimationFrame(apply);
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

  /* =====================================================================
     5.  pages that lift into place, and a chapter number that rolls over
     ===================================================================== */
  function pages() {
    if (reduced) return;
    var list = [].slice.call(document.querySelectorAll('main .spread, main .sec-top'));
    if (!list.length) return;
    list.forEach(function (el) {
      el.classList.add('pm-page');
      if (el.classList.contains('spread')) el.classList.add('pm-sheet');
    });

    var ticking = false;
    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    function frame() {
      ticking = false;
      var vh = window.innerHeight;
      for (var i = 0; i < list.length; i++) {
        var el = list[i], r = el.getBoundingClientRect();
        /* only the pages near the window are worth moving */
        if (r.bottom < -vh * 0.55 || r.top > vh * 1.85) continue;
        /* p: how far this page has risen into the light (0 far below, 1 settled) */
        var p = clamp((vh - r.top) / (vh * 0.62));
        p = p * p * (3 - 2 * p);
        var lift = 1 - p;
        /* q: how far it has gone up past the masthead, so it can settle back */
        var q = clamp((vh * 0.30 - r.bottom) / (vh * 0.55));
        /* a very tall page turns only a little, or it would look bent */
        var k = r.height > vh * 0.95 ? 0.5 : 1;
        el.style.transform =
          'perspective(1700px) rotateX(' + (-(lift * 6.2 * k)).toFixed(2) + 'deg)' +
          ' translate3d(0,' + (lift * 58 * k - q * 30).toFixed(1) + 'px,0)';
        el.style.setProperty('--pm-p', p.toFixed(3));
      }
    }
    function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    frame();
  }

  function chapter() {
    if (reduced) return;
    var box = document.querySelector('.mast .sec-now');
    var num = box && box.querySelector('#secNum');
    if (!box || !num || !('MutationObserver' in window)) return;
    var last = num.textContent, timer = 0;
    new MutationObserver(function () {
      var now = num.textContent;
      if (now === last) return;
      last = now;
      box.classList.remove('pm-flip');
      void box.offsetWidth;
      box.classList.add('pm-flip');
      clearTimeout(timer);
      timer = setTimeout(function () { box.classList.remove('pm-flip'); }, 720);
    }).observe(num, { childList: true, characterData: true, subtree: true });
  }

  /* =====================================================================
     6.  arriving from the gate page: the sky comes apart in blocks of pixels
     ===================================================================== */
  function arrival() {
    if (reduced) return;
    var root = document.documentElement;
    /* if the gate page could not leave its note (some browsers block storage), the
       referrer still tells us we came from there, so the arrival plays anyway */
    if (!root.classList.contains('jellyfish-arrival')) {
      var ref = document.referrer || '';
      if (/\/index\.html(?:[?#]|$)/.test(ref) || /\/(?:mi\/)?(?:[?#]|$)/.test(ref)) root.classList.add('jellyfish-arrival');
    }
    var fromGate = root.classList.contains('jellyfish-arrival');
    root.classList.add(fromGate ? 'pm-arrive' : 'pm-enter');
    if (fromGate) pixelSky();
    /* once it has played, stop carrying the class around */
    setTimeout(function () { root.classList.remove('pm-arrive', 'pm-enter'); }, 2600);
    /* coming back with the back button: the browser may hand us the page frozen, so play it again */
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      root.classList.remove('pm-arrive', 'pm-enter');
      void root.offsetWidth;
      root.classList.add(fromGate ? 'pm-arrive' : 'pm-enter');
      if (fromGate) pixelSky();
      setTimeout(function () { root.classList.remove('pm-arrive', 'pm-enter'); }, 2600);
    });
  }

  /* the sky, drawn as a grid of blocks, then taken apart block by block */
  function pixelSky() {
    var old = document.querySelector('.pm-px');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var W = window.innerWidth, H = window.innerHeight;
    var B = W < 760 ? 8 : 11;                       /* the size of one group of pixels */
    var cx = Math.max(2, Math.ceil(W / B)), cy = Math.max(2, Math.ceil(H / B));
    var cv = document.createElement('canvas');
    cv.className = 'pm-px';
    cv.setAttribute('aria-hidden', 'true');
    cv.width = cx; cv.height = cy;
    var g = cv.getContext('2d');
    if (!g) return;
    g.imageSmoothingEnabled = false;

    /* the same wash the overlay uses, so the handover is invisible */
    g.fillStyle = '#07080c';
    g.fillRect(0, 0, cx, cy);
    var wash = g.createLinearGradient(0, 0, 0, cy);
    wash.addColorStop(0, 'rgba(210,154,82,.20)');
    wash.addColorStop(1, 'rgba(217,120,138,.10)');
    g.fillStyle = wash;
    g.fillRect(0, 0, cx, cy);
    var sky = document.getElementById('arrivalSky');
    if (sky) sky.style.display = 'none';        /* once only: it must not fade in again */
    document.documentElement.classList.add('pm-pixel');
    document.body.appendChild(cv);

    var img = new Image();
    img.onload = function () { try { g.drawImage(img, 0, 0, cx, cy); } catch (err) { } };
    img.src = 'art/hero-starry.webp';

    /* one entry per block: the wave starts at the bottom and rolls up, with a
       ragged edge so it reads as pixels coming apart rather than a wipe */
    var cells = [], x, y;
    for (y = 0; y < cy; y++) {
      for (x = 0; x < cx; x++) {
        var u = y / cy, v = x / cx;
        var r = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        cells.push({ x: x, y: y, d: (1 - u) * 0.70 + v * 0.14 + r * 0.30 });
      }
    }
    cells.sort(function (a, b) { return a.d - b.d; });
    var last = cells.length ? cells[cells.length - 1].d : 1;

    var DUR = 1600, t0 = performance.now(), cur = 0;
    function step(now) {
      var t = Math.min(1, (now - t0) / DUR);
      var upto = t * (last + 0.06);
      while (cur < cells.length && cells[cur].d <= upto) {
        var c = cells[cur++];
        g.clearRect(c.x, c.y, 1, 1);
      }
      if (t < 1 || cur < cells.length) { requestAnimationFrame(step); return; }
      if (cv.parentNode) cv.parentNode.removeChild(cv);
      document.documentElement.classList.remove('pm-pixel');
    }
    requestAnimationFrame(step);

    /* if the window is resized mid-take, let it finish rather than jump */
    window.addEventListener('resize', function () {
      if (!cv.parentNode) return;
      cv.parentNode.removeChild(cv);
      document.documentElement.classList.remove('pm-pixel');
    }, { passive: true });
  }


  /* =====================================================================
     7.  an easter egg: one photograph is only held on by a loose corner
         of tape. Pull the tape and the picture comes unstuck, drops off
         the page and is not seen again until the page is reloaded.
         Each strip is a little canvas: the part still on the paper is
         flat, the part in the air is a chain of sixteen pieces that bend,
         droop and settle, with the sticky side showing at the curl.
     ===================================================================== */
  function tape() {
    var fig = document.querySelector('.spread .photo');
    var plate = fig && fig.querySelector('.plate');
    if (!fig || !plate || document.getElementById('pmTape')) return;

    var SEGS = 16;                 /* pieces the strip is cut into       */
    var GRAV = 4.4;                /* how much the free part droops      */
    var DAMP = 3.4;                /* how quickly a swing dies away      */
    var state = 0;                 /* 0 taped, 1 hanging, 2 gone         */
    var built = [];
    var drag = null;
    var raf = 0, lastT = 0, running = false, visible = true;

    /* one tile of paper fibre, drawn once and reused on every strip */
    var fibre = (function () {
      var c = document.createElement('canvas'), s = 56, i;
      c.width = c.height = s;
      var g = c.getContext('2d');
      for (i = 0; i < 210; i++) {
        var x = Math.random() * s, y = Math.random() * s, a = Math.random() * 6.283;
        var len = 1.2 + Math.random() * 3.4;
        g.strokeStyle = (Math.random() < 0.55 ? '255,251,236,' : '152,132,96,') + (0.05 + Math.random() * 0.11).toFixed(2);
        g.lineWidth = 0.6;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
        g.stroke();
      }
      return c;
    })();

    function line(key, fallback) {
      var L = window.JERRY_LINES || {};
      var text = L[key];
      if (Array.isArray(text)) text = text[0];
      return text || fallback;
    }

    function speak(text) {
      if (window.jerry && window.jerry.speak) {
        try { window.jerry.speak(text, 3400); } catch (err) { /* he may be busy */ }
      }
    }

    /* ---------------- one strip ---------------- */

    function make(opt) {
      var el = document.createElement('span');
      el.className = 'pm-tape pm-tape--' + opt.kind;
      el.id = opt.id || '';
      el.setAttribute('aria-hidden', 'true');

      var cv = document.createElement('canvas');
      var glue = document.createElement('span');
      glue.className = 'pm-tape__glue';
      var hit = document.createElement('span');
      hit.className = 'pm-tape__hit';

      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var t = {
        el: el, cv: cv, g: cv.getContext('2d'), glue: glue, hit: hit, dpr: dpr,
        A: opt.A, dir: opt.dir, rest: Math.atan2(opt.dir.y, opt.dir.x),
        L: opt.len, W: opt.wid, n: SEGS,
        f: opt.peel || 0, target: opt.peel || 0,
        a: [], v: [], p: [], k: 0, energy: 0,
        gust: 0, gustLen: 1.6, draftDir: Math.random() < 0.5 ? -1 : 1,
        loose: !!opt.loose, alive: true, lift: opt.lift || 0.95,
        tipA: [], tipB: [], edge: [],
        cutA: (Math.random() - 0.5) * 1.8
      };

      var i;
      for (i = 0; i < SEGS; i++) {
        t.a[i] = t.rest;
        t.v[i] = 0;
        t.edge[i] = Math.sin(i * 1.9 + Math.random()) * 0.05 + (Math.random() - 0.5) * 0.03;
      }
      for (i = 0; i < 4; i++) {
        t.tipA[i] = (Math.random() - 0.5) * 3.2;
        t.tipB[i] = (Math.random() - 0.5) * 3.2;
      }

      /* the box the canvas needs: the strip, plus room to swing */
      t.bx0 = Math.min(t.A.x, t.A.x + t.dir.x * t.L) - t.W - 12 - t.L * 0.3;
      t.by0 = Math.min(t.A.y, t.A.y + t.dir.y * t.L) - t.W - 14 - t.L * 0.3;
      t.bx1 = Math.max(t.A.x, t.A.x + t.dir.x * t.L) + t.W + 14 + t.L * 0.45;
      t.by1 = Math.max(t.A.y, t.A.y + t.dir.y * t.L) + t.W + 12 + t.L * 0.8;
      t.bw = t.bx1 - t.bx0;
      t.bh = t.by1 - t.by0;

      cv.width = Math.round(t.bw * dpr);
      cv.height = Math.round(t.bh * dpr);
      el.style.left = t.bx0.toFixed(1) + 'px';
      el.style.top = t.by0.toFixed(1) + 'px';
      el.style.width = t.bw.toFixed(1) + 'px';
      el.style.height = t.bh.toFixed(1) + 'px';
      glue.style.height = (t.W * 0.88).toFixed(1) + 'px';
      glue.style.background = 'radial-gradient(120% 100% at 50% 50%,rgba(255,252,240,.5),rgba(255,252,240,.16) 62%,rgba(255,252,240,0))';

      /* the finger-sized patch over the strip: only it takes a pointer */
      var cx = t.A.x + t.dir.x * t.L * 0.52, cy = t.A.y + t.dir.y * t.L * 0.52;
      hit.style.left = (cx - t.bx0).toFixed(1) + 'px';
      hit.style.top = (cy - t.by0).toFixed(1) + 'px';
      hit.style.width = (t.L * 0.8 + 26).toFixed(1) + 'px';
      hit.style.height = (t.W + 20).toFixed(1) + 'px';
      hit.style.transform = 'translate(-50%,-50%) rotate(' + (t.rest * 180 / Math.PI).toFixed(1) + 'deg)';

      el.appendChild(glue);
      el.appendChild(cv);
      el.appendChild(hit);
      plate.appendChild(el);
      if (t.loose) el.classList.add('pm-tape--loose');
      el.__t = t;
      built.push(t);

      settleNow(t);
      return t;
    }

    /* ---------------- the little bit of physics ---------------- */

    function joints(t) {
      var n = t.n, k = t.k, m = n - k, L = t.L;
      var front = (1 - t.f) * L, air = L - front;
      var stuckLen = k ? front / k : 0, airLen = m ? air / m : 0;
      var x = t.A.x, y = t.A.y, i;
      t.p[0] = { x: x, y: y };
      for (i = 0; i < n; i++) {
        var a = i < k ? t.rest : t.a[i];
        var len = i < k ? stuckLen : airLen;
        x += Math.cos(a) * len;
        y += Math.sin(a) * len;
        t.p[i + 1] = { x: x, y: y };
      }
      t.front = front;
    }

    function physics(t, dt) {
      var i, n = t.n, L = t.L;
      if (!drag || drag.t !== t) {
        t.f += (t.target - t.f) * Math.min(1, dt * 9);
        if (Math.abs(t.target - t.f) < 0.0015) t.f = t.target;
      }
      var front = (1 - t.f) * L;
      var k = Math.max(0, Math.min(n - 1, Math.floor(front / (L / n) + 0.0001)));
      t.k = k;
      var m = n - k;

      var gust = 0;
      if (t.gust > 0) {
        t.gust = Math.max(0, t.gust - dt);
        gust = Math.sin(Math.PI * (1 - t.gust / t.gustLen)) * 5.4 * t.draftDir;
      }

      for (i = 0; i < k; i++) { t.a[i] = t.rest; t.v[i] = 0; }
      for (i = k; i < n; i++) {
        var w = (i - k) / m;
        var stiff = 5.2 * (k / n + 0.12);      /* the less still stuck, the more it hangs */
        var acc = (t.rest - (i === k ? t.lift : 0) - t.a[i]) * (i === k ? 20 : stiff);
        if (i > k) acc -= (t.a[i] - t.a[i - 1]) * 7.5;
        if (i + 1 < n) acc -= (t.a[i] - t.a[i + 1]) * 7.5;
        acc += GRAV * Math.cos(t.a[i]) * (0.35 + 0.85 * w);
        acc += gust * (0.3 + w);
        t.v[i] = (t.v[i] + acc * dt) * (1 - DAMP * dt * (0.45 + w));
        t.a[i] += t.v[i] * dt;
      }

      t.energy = 0;
      for (i = k; i < n; i++) if (Math.abs(t.v[i]) > t.energy) t.energy = Math.abs(t.v[i]);
      joints(t);
    }

    /* the same pose, worked out in one go: used before the first frame
       and whenever the reader has asked for less motion */
    function restPose(t) {
      var i, n = t.n;
      var front = (1 - t.f) * t.L;
      var k = Math.max(0, Math.min(n - 1, Math.floor(front / (t.L / n) + 0.0001)));
      t.k = k;
      var m = n - k;
      for (i = 0; i < n; i++) {
        var w = m ? (i - k + 1) / (m + 1) : 0;
        t.a[i] = i < k ? t.rest : t.rest + 0.62 * Math.max(0, w);
        t.v[i] = 0;
      }
      joints(t);
    }

    function settleNow(t) {
      if (reduced) { restPose(t); draw(t); return; }
      for (var i = 0; i < 110; i++) physics(t, 1 / 60);
      t.gust = 0;
      draw(t);
    }

    /* ---------------- drawing ---------------- */

    function sides(t, p, grow) {
      var n = p.length - 1, Ls = [], Rs = [], i;
      for (i = 0; i <= n; i++) {
        var a = p[Math.max(0, i - 1)], b = p[Math.min(n, i + 1)];
        var tx = b.x - a.x, ty = b.y - a.y;
        var d = Math.sqrt(tx * tx + ty * ty) || 1;
        var h = t.W / 2 * (1 + t.edge[i % SEGS]) + grow;
        Ls.push({ x: p[i].x - ty / d * h, y: p[i].y + tx / d * h });
        Rs.push({ x: p[i].x + ty / d * h, y: p[i].y - tx / d * h });
      }
      return { L: Ls, R: Rs };
    }

    function tanAt(t, i) {
      var n = t.n, a = t.p[Math.max(0, i - 1)], b = t.p[Math.min(n, i + 1)];
      var tx = b.x - a.x, ty = b.y - a.y, d = Math.sqrt(tx * tx + ty * ty) || 1;
      return { x: tx / d, y: ty / d };
    }

    /* the cut end of the strip: four small steps across its width */
    function cap(g, t, s, i, dx, dy, tip) {
      var A = s.L[i], B = s.R[i], tg = tanAt(t, i), j;
      for (j = 0; j < 4; j++) {
        var u = 0.2 + 0.2 * j;
        g.lineTo(A.x + (B.x - A.x) * u + tg.x * tip[j] + dx, A.y + (B.y - A.y) * u + tg.y * tip[j] + dy);
      }
    }

    function outline(g, t, s, i0, i1, dx, dy, capA, capB) {
      var i;
      g.beginPath();
      g.moveTo(s.L[i0].x + dx, s.L[i0].y + dy);
      for (i = i0 + 1; i <= i1; i++) g.lineTo(s.L[i].x + dx, s.L[i].y + dy);
      if (capB) cap(g, t, s, i1, dx, dy, t.tipB);
      for (i = i1; i >= i0; i--) g.lineTo(s.R[i].x + dx, s.R[i].y + dy);
      if (capA) {
        cap(g, t, s, i0, dx, dy, t.tipA);
      } else {
        /* the other end was cut off a roll with a pair of scissors, so it
           is a clean edge with the smallest lean in it, never torn */
        var tg0 = tanAt(t, i0);
        g.lineTo((s.R[i0].x + s.L[i0].x) / 2 + tg0.x * t.cutA + dx,
                 (s.R[i0].y + s.L[i0].y) / 2 + tg0.y * t.cutA + dy);
      }
      g.closePath();
    }

    function draw(t) {
      var g = t.g, d = t.dpr, n = t.n, k = t.k, s, i;
      g.setTransform(d, 0, 0, d, -t.bx0 * d, -t.by0 * d);
      g.clearRect(t.bx0, t.by0, t.bw + 2, t.bh + 2);

      var base = sides(t, t.p, 0);
      var soft = sides(t, t.p, 5.5);
      var mid = sides(t, t.p, 2.4);

      /* shadow: tight under the part lying on the paper, softer and
         further out under the part standing up off it */
      if (k > 0) {
        g.fillStyle = 'rgba(48,32,16,.20)';
        outline(g, t, base, 0, k, 1.0, 1.5, false, true);
        g.fill();
      }
      if (k < n) {
        g.fillStyle = 'rgba(48,32,16,.11)';
        outline(g, t, soft, k, n, 6, 9, false, true);
        g.fill();
        g.fillStyle = 'rgba(48,32,16,.12)';
        outline(g, t, mid, k, n, 3, 4.6, false, true);
        g.fill();
      }

      /* the tape itself: warm, a little translucent */
      g.fillStyle = 'rgba(229,215,171,.78)';
      outline(g, t, base, 0, n, 0, 0, false, true);
      g.fill();

      /* the light across its width: a shade darker at both edges */
      var nx = -t.dir.y, ny = t.dir.x;
      var grd = g.createLinearGradient(t.A.x + nx * t.W, t.A.y + ny * t.W, t.A.x - nx * t.W, t.A.y - ny * t.W);
      grd.addColorStop(0, 'rgba(100,80,46,.17)');
      grd.addColorStop(0.38, 'rgba(255,252,238,.10)');
      grd.addColorStop(1, 'rgba(92,72,40,.14)');
      g.fillStyle = grd;
      outline(g, t, base, 0, n, 0, 0, false, true);
      g.fill();

      /* where it lifts off the paper it curls, so the sticky side shows:
         a paler, glossier band just past the fold */
      if (k < n) {
        var top = Math.min(n, k + 4);
        for (i = k; i < top; i++) {
          var f = 1 - (i - k) / 4;
          g.fillStyle = 'rgba(253,247,224,' + (0.85 * f).toFixed(2) + ')';
          g.beginPath();
          g.moveTo(base.L[i].x, base.L[i].y);
          g.lineTo(base.L[i + 1].x, base.L[i + 1].y);
          g.lineTo(base.R[i + 1].x, base.R[i + 1].y);
          g.lineTo(base.R[i].x, base.R[i].y);
          g.closePath();
          g.fill();
        }
        g.strokeStyle = 'rgba(255,253,242,.66)';
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(base.L[k].x, base.L[k].y);
        g.lineTo(base.R[k].x, base.R[k].y);
        g.stroke();
        /* and the soft line of shadow where the fold lifts away */
        g.strokeStyle = 'rgba(74,54,26,.16)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(base.L[Math.min(n, k + 1)].x, base.L[Math.min(n, k + 1)].y);
        g.lineTo(base.R[Math.min(n, k + 1)].x, base.R[Math.min(n, k + 1)].y);
        g.stroke();
      }

      /* the fine fibre of masking tape */
      if (!t.pat) t.pat = g.createPattern(fibre, 'repeat');
      if (t.pat) {
        g.save();
        g.globalAlpha = 0.24;
        g.fillStyle = t.pat;
        outline(g, t, base, 0, n, 0, 0, false, true);
        g.fill();
        g.restore();
      }

      /* one faint crease across it, and the soft edge where it is thick */
      var c = Math.round(n * 0.44);
      g.strokeStyle = 'rgba(120,98,60,.15)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(base.L[c].x + 1, base.L[c].y + 1);
      g.lineTo(base.R[c].x - 2, base.R[c].y - 1);
      g.stroke();

      g.strokeStyle = 'rgba(116,94,58,.26)';
      g.lineWidth = 0.9;
      outline(g, t, base, 0, n, 0, 0, false, true);
      g.stroke();

      /* the pale mark the glue left on the paper, now the tape has moved on */
      var air = t.L - t.front;
      if (air > 5) {
        var gx = t.A.x + t.dir.x * (t.front + air / 2), gy = t.A.y + t.dir.y * (t.front + air / 2);
        t.glue.style.left = (gx - t.bx0).toFixed(1) + 'px';
        t.glue.style.top = (gy - t.by0).toFixed(1) + 'px';
        t.glue.style.width = air.toFixed(1) + 'px';
        t.glue.style.transform = 'translate(-50%,-50%) rotate(' + (t.rest * 180 / Math.PI).toFixed(1) + 'deg)';
        t.glue.style.opacity = Math.min(0.32, air / t.L * 0.55).toFixed(3);
      } else {
        t.glue.style.opacity = '0';
      }
    }

    /* ---------------- the loop: only while it is moving ---------------- */

    function step(now) {
      raf = 0;
      if (!running) return;
      if (document.hidden || !visible || state === 2) { running = false; lastT = 0; return; }
      var dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
      lastT = now;
      var live = false;
      built.forEach(function (t) {
        if (!t.alive) return;
        physics(t, dt);
        draw(t);
        if (t.energy > 0.025 || t.gust > 0 || Math.abs(t.f - t.target) > 0.002) live = true;
      });
      if (live && !reduced) { raf = requestAnimationFrame(step); return; }
      running = false;
      lastT = 0;
      schedule();
    }

    function wake(gust) {
      if (reduced || state === 2 || !visible) return;
      if (gust) built.forEach(function (t) {
        if (!t.alive) return;
        t.gust = t.gustLen;
        t.draftDir = Math.random() < 0.5 ? -1 : 1;
      });
      if (running) return;
      running = true;
      lastT = 0;
      raf = requestAnimationFrame(step);
    }

    function schedule() {
      clearTimeout(schedule.id);
      if (reduced || state === 2 || !visible) return;
      schedule.id = setTimeout(function () { wake(1); }, 2600 + Math.random() * 4200);
    }

    function stop() {
      running = false;
      lastT = 0;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      clearTimeout(schedule.id);
    }

    /* when a strip leaves the paper, a few specks of dust lift off the
       mark the glue left behind, and drift up out of sight */
    function puff(t) {
      if (reduced) return;
      var air = t.L - t.front;
      var gx = t.A.x + t.dir.x * (t.front + air * 0.5);
      var gy = t.A.y + t.dir.y * (t.front + air * 0.5);
      for (var i = 0; i < 7; i++) {
        var d = document.createElement('span');
        d.className = 'pm-dust';
        d.setAttribute('aria-hidden', 'true');
        d.style.left = (gx + (Math.random() - 0.5) * t.L * 0.55).toFixed(1) + 'px';
        d.style.top = (gy + (Math.random() - 0.5) * t.W * 1.5).toFixed(1) + 'px';
        d.style.setProperty('--dx', ((Math.random() - 0.5) * 30).toFixed(1) + 'px');
        d.style.setProperty('--dy', (-12 - Math.random() * 26).toFixed(1) + 'px');
        d.style.animationDelay = (Math.random() * 0.2).toFixed(2) + 's';
        plate.appendChild(d);
        (function (el) {
          window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1500);
        })(d);
      }
    }

    /* ---------------- taking it off ---------------- */

    function fling(el, vertical) {
      var t = el.__t;
      if (reduced) { el.style.display = 'none'; el.__t.alive = false; return; }
      el.__t.alive = false;
      el.style.transition = 'transform .6s cubic-bezier(.25,.6,.3,1), opacity .55s ease-out';
      el.style.transform = 'translate3d(' + (t.dir.x * 110).toFixed(1) + 'px,' +
        (t.dir.y * 110 - vertical).toFixed(1) + 'px,0) rotate(' + (vertical > 0 ? -24 : 14) + 'deg)';
      el.style.opacity = '0';
      window.setTimeout(function () { el.style.display = 'none'; }, 620);
    }

    function release(el, kind) {
      drag = null;
      puff(el.__t);
      el.classList.remove('pm-pull');
      el.classList.remove('pm-tape--loose');
      fling(el, kind === 'loose' ? 46 : 30);
      if (kind === 'loose') hang(); else fall();
    }

    function hang() {
      if (state !== 0) return;
      state = 1;
      speak(line('tape', 'Woah.'));

      /* the frame's own tape carries the print now, so lay the same strip
         over it. It holds for a moment, then one end lifts and sways */
      var w = plate.offsetWidth, h = plate.offsetHeight;
      var wid = Math.max(14, Math.min(26, h * 0.021));      /* the strip the frame already has */
      var len = Math.max(46, w * 0.18);
      var leftFree = Math.random() < 0.5;
      var midT = make({
        kind: 'mid' + (leftFree ? ' pm-tape--lft' : ''),
        len: len, wid: wid, peel: 0.3, lift: 1.15, loose: true,
        dir: leftFree ? { x: -1, y: 0.011 } : { x: 1, y: 0.011 },
        A: leftFree
          ? { x: w * 0.41 + len, y: h * 0.033 }
          : { x: w * 0.41, y: h * 0.033 }
      });
      wire(midT, 'other');

      var ox = plate.offsetLeft + w * 0.41 + len * 0.5;
      var oy = plate.offsetTop + h * 0.033;
      fig.style.transformOrigin = ox.toFixed(1) + 'px ' + oy.toFixed(1) + 'px';
      if (reduced) fig.style.transform = 'rotate(5.6deg)';
      else fig.classList.add('pm-photo-hang');

      window.setTimeout(function () {
        if (state !== 1) return;
        midT.loose = true;
        midT.el.classList.add('pm-tape--loose');
        midT.target = 0.52;          /* it comes away a good third of the way, and curls */
        wake(1);
        giveWay(midT);
      }, reduced ? 1500 : 2800 + Math.random() * 3200);
    }

    function giveWay(t) {
      if (reduced) return;
      if (Math.random() > 0.55) return;          /* sometimes it just hangs there */
      window.setTimeout(function () {
        if (state !== 1 || !t.alive) return;
        puff(t);
        t.alive = false;
        t.loose = false;
        t.el.classList.remove('pm-tape--loose');
        fling(t.el, 30);
        fall();
      }, 6000 + Math.random() * 8000);
    }

    function fall() {
      if (state === 2) return;
      state = 2;
      stop();
      speak(line('tapeFall', 'Woah!'));
      [].forEach.call(plate.querySelectorAll('.pm-tape'), function (t) {
        if (t.style.display !== 'none') {
          t.style.transition = 'opacity .4s ease';
          t.style.opacity = '0';
        }
      });
      fig.classList.remove('pm-photo-hang');
      fig.style.animation = 'none';
      fig.style.transformOrigin = '50% 24%';
      if (reduced) { hide(); return; }

      fig.style.transition = 'none';
      fig.style.willChange = 'transform, opacity';
      var t0 = 0, x = 0, y = 0, vx = 8, vy = -40, rot = 5.6;
      function fly(now) {
        if (!t0) t0 = now;
        var dt = Math.min(0.05, (now - t0) / 1000);
        t0 = now;
        vy += 1500 * dt;                     /* it falls */
        x += vx * dt;
        y += vy * dt;
        rot += 22 * dt;
        fig.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(1) + 'deg)';
        fig.style.opacity = String(Math.max(0, 1 - Math.max(0, y - 90) / 620));
        if (y < window.innerHeight + 900) { requestAnimationFrame(fly); return; }
        hide();
      }
      requestAnimationFrame(fly);
    }

    function hide() {
      fig.style.opacity = '0';
      fig.style.pointerEvents = 'none';
      fig.setAttribute('aria-hidden', 'true');
      [].forEach.call(plate.querySelectorAll('.pm-tape'), function (t) { t.style.display = 'none'; });
    }

    /* ---------------- the pointer ---------------- */

    function wire(t, kind) {
      var el = t.el;

      el.addEventListener('pointerdown', function (e) {
        if (state === 2 || !t.loose || drag) return;
        if (kind === 'loose' && state !== 0) return;
        drag = { t: t, id: e.pointerId, x: e.clientX, y: e.clientY, base: t.f };
        el.classList.add('pm-pull');
        try { el.setPointerCapture(e.pointerId); } catch (err) { }
        wake(0);
        if (e.cancelable) e.preventDefault();
      });

      el.addEventListener('pointermove', function (e) {
        if (!drag || drag.t !== t || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        var proj = dx * t.dir.x + dy * t.dir.y;        /* only the way its free end points */
        t.f = Math.max(0, Math.min(1, drag.base + proj / t.L));
        t.target = t.f;
        if (reduced) { restPose(t); draw(t); } else { physics(t, 1 / 60); draw(t); }
        if (t.f >= 1) release(el, kind);
      });

      function done() {
        if (!drag || drag.t !== t) return;
        drag = null;
        el.classList.remove('pm-pull');
        /* let go halfway and it springs back a little, and stays there */
        t.target = Math.max(kind === 'loose' ? 0.22 : 0, t.f - 0.035);
        if (reduced) { t.f = t.target; restPose(t); draw(t); }
        wake(0);
      }

      el.addEventListener('pointerup', done);
      el.addEventListener('pointercancel', done);
    }

    /* ---------------- build, and rebuild if the page is resized --------- */

    var w0 = 0, h0 = 0;

    function boot() {
      stop();
      built.forEach(function (t) { if (t.el.parentNode) t.el.parentNode.removeChild(t.el); });
      built = [];
      drag = null;
      var w = plate.offsetWidth, h = plate.offsetHeight;
      if (!w) return;
      w0 = w; h0 = h;

      var len = Math.max(66, Math.min(88, w * 0.128));
      var wid = Math.max(20, Math.min(26, w * 0.039));
      var ang = 37 * Math.PI / 180;
      var corner = make({
        kind: 'r', id: 'pmTape', loose: true, peel: 0.22,
        len: len, wid: wid,
        dir: { x: Math.cos(ang), y: Math.sin(ang) },
        A: { x: w * (w < 600 ? 0.855 : 0.9), y: h * 0.05 }
      });
      wire(corner, 'loose');
      if (reduced) draw(corner); else schedule();
    }

    if ('IntersectionObserver' in window && !reduced) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) wake(0); else stop();
      }, { threshold: 0 }).observe(plate);
    }

    var rz = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rz);
      rz = setTimeout(function () {
        if (state !== 0) return;
        if (Math.abs(plate.offsetWidth - w0) < 2 && Math.abs(plate.offsetHeight - h0) < 2) return;
        boot();
      }, 260);
    }, { passive: true });

    boot();
  }

  /* =====================================================================
     8.  the hairline above a caption is drawn, once, from its left end
     ===================================================================== */
  function captionRules() {
    var caps = document.querySelectorAll('figcaption.cap');
    if (!caps.length) return;
    if (reduced || !('IntersectionObserver' in window)) {
      [].forEach.call(caps, function (c) { c.classList.add('pm-drawn'); });
      return;
    }
    var io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) {
        if (!es[i].isIntersecting) continue;
        es[i].target.classList.add('pm-drawn');
        io.unobserve(es[i].target);
      }
    }, { threshold: 0.2 });
    [].forEach.call(caps, function (c) { io.observe(c); });
  }

  /* ---------- go ---------- */
  function start() {
    arrival();
    air();
    photographs();
    tape();
    record();
    pages();
    chapter();
    captionRules();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(underlines).catch(underlines);
    else underlines();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
