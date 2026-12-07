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
            On one print a second strip has come unstuck at its free end ---- */
    '.pm-tape{position:absolute;top:1.2%;right:-1.4%;width:84px;height:26px;z-index:4;pointer-events:none;transform:rotate(37deg);transform-origin:12% 84%}',
    '.pm-tape__body,.pm-tape__flap{position:absolute;top:0;height:100%;box-shadow:0 1px 2px rgba(60,40,20,.28),0 6px 10px -6px rgba(40,26,12,.45)}',
    '.pm-tape__body,.pm-tape__flap{background:linear-gradient(100deg,rgba(228,216,170,.96),rgba(206,192,146,.93))}',
    '.pm-tape__body{left:0;width:calc(52% * (1 - var(--pl,0)));-webkit-clip-path:polygon(0 14%,100% 0,100% 100%,2% 90%);clip-path:polygon(0 14%,100% 0,100% 100%,2% 90%)}',
    '.pm-tape__flap{left:calc(48% * (1 - var(--pl,0)));width:calc(100% - 48% * (1 - var(--pl,0)));-webkit-clip-path:polygon(0 3%,96% 14%,100% 88%,4% 100%);clip-path:polygon(0 3%,96% 14%,100% 88%,4% 100%);transform-origin:0 30%}',
    '.pm-tape__body::after,.pm-tape__flap::after{content:"";position:absolute;inset:0;opacity:.42;background:repeating-linear-gradient(2deg,rgba(255,255,255,.3) 0 1px,transparent 1px 4px)}',
    '.pm-tape--mid{top:-.15%;left:40%;right:auto;width:20.2%;height:5.45%;transform:rotate(.6deg);transform-origin:50% 18%}',
    '.pm-tape--mid .pm-tape__body{width:calc(52% * (1 - var(--pl,0)));-webkit-clip-path:polygon(1% 18%,100% 0,100% 100%,4% 100%);clip-path:polygon(1% 18%,100% 0,100% 100%,4% 100%)}',
    '.pm-tape--mid .pm-tape__flap{left:calc(48% * (1 - var(--pl,0)));width:calc(100% - 48% * (1 - var(--pl,0)));-webkit-clip-path:polygon(0 0,96% 12%,100% 84%,0 100%);clip-path:polygon(0 0,96% 12%,100% 84%,0 100%)}',
    '.pm-tape--lft .pm-tape__body{left:auto;right:0;-webkit-clip-path:polygon(0 0,99% 18%,96% 100%,0 100%);clip-path:polygon(0 0,99% 18%,96% 100%,0 100%)}',
    '.pm-tape--lft .pm-tape__flap{left:0;-webkit-clip-path:polygon(4% 12%,100% 0,100% 100%,0 84%);clip-path:polygon(4% 12%,100% 0,100% 100%,0 84%);transform-origin:100% 30%}',
    '.pm-tape__hit{position:absolute;inset:-14px;background:transparent;pointer-events:none}',
    '.pm-tape--loose{pointer-events:auto;cursor:grab;touch-action:none}',
    '.pm-tape--loose .pm-tape__hit{pointer-events:auto}',
    '.pm-tape--loose.pm-pull{cursor:grabbing}',
    '.pm-tape--loose .pm-tape__flap{animation:pm-flap 2.4s ease-in-out infinite;box-shadow:0 3px 5px rgba(40,26,12,.35)}',
    '.pm-tape--loose.pm-tape--lft .pm-tape__flap{animation-name:pm-flap-l}',
    '@keyframes pm-flap{0%,100%{transform:rotate(calc(15deg * var(--amp,1))) translate3d(0,calc(2px * var(--amp,1)),0)}50%{transform:rotate(calc(2deg * var(--amp,1))) translate3d(0,calc(-1.5px * var(--amp,1)),0)}}',
    '@keyframes pm-flap-l{0%,100%{transform:rotate(calc(-15deg * var(--amp,1))) translate3d(0,calc(2px * var(--amp,1)),0)}50%{transform:rotate(calc(-2deg * var(--amp,1))) translate3d(0,calc(-1.5px * var(--amp,1)),0)}}',
    '.pm-photo-hang{animation:pm-hang-drop 1.15s cubic-bezier(.2,.75,.35,1) both,pm-hang-sway 7.6s 1.15s ease-in-out infinite}',
    '@keyframes pm-hang-drop{0%{transform:rotate(0)}56%{transform:rotate(6.8deg)}80%{transform:rotate(5deg)}100%{transform:rotate(5.6deg)}}',
    '@keyframes pm-hang-sway{0%,100%{transform:rotate(5.6deg)}50%{transform:rotate(4.4deg)}}',
    '@media (max-width:600px){.pm-tape{width:64px;height:21px;top:8px;right:-10px}}',
    '@media (prefers-reduced-motion:reduce){.pm-tape__flap{animation:none!important}.pm-photo-hang{animation:none!important}}',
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
     ===================================================================== */
  function tape() {
    var fig = document.querySelector('.spread .photo');
    var plate = fig && fig.querySelector('.plate');
    if (!fig || !plate || document.getElementById('pmTape')) return;

    /* every frame is drawn with a strip of masking tape along its top edge;
       one print also has a corner of that tape come away from the paper */
    function strip(side) {
      var el = document.createElement('span');
      el.className = 'pm-tape pm-tape--' + side;
      el.setAttribute('aria-hidden', 'true');
      var body = document.createElement('span');
      body.className = 'pm-tape__body';
      var flap = document.createElement('span');
      flap.className = 'pm-tape__flap';
      var hit = document.createElement('span');
      hit.className = 'pm-tape__hit';
      el.appendChild(body);
      el.appendChild(flap);
      el.appendChild(hit);
      return el;
    }

    var loose = strip('r');
    loose.id = 'pmTape';
    loose.classList.add('pm-tape--loose');
    plate.appendChild(loose);

    var state = 0;                 /* 0: taped, 1: hanging by the frame tape, 2: gone */
    var drag = null;

    function line(fallback) {
      var L = window.JERRY_LINES || {};
      var text = L.tape;
      if (Array.isArray(text)) text = text[0];
      return text || fallback;
    }

    function speak(text) {
      if (window.jerry && window.jerry.speak) {
        try { window.jerry.speak(text, 3400); } catch (err) { /* he may be busy */ }
      }
    }

    /* the way a strip's free end points, along the strip itself */
    function dirOf(el) {
      var a = turn(el) * Math.PI / 180, k = el.classList.contains('pm-tape--lft') ? -1 : 1;
      return { x: Math.cos(a) * k, y: Math.sin(a) * k };
    }

    /* each strip's own tilt */
    function turn(el) { return el.classList.contains('pm-tape--mid') ? 0.6 : 37; }

    /* how much of the strip has been torn up: 0 stuck, 1 off. It stays where it is left. */
    function setPeel(el, f) {
      el._pl = Math.max(0, Math.min(1, f));
      var d = dirOf(el);
      el.style.setProperty('--pl', el._pl.toFixed(3));
      el.style.setProperty('--amp', (1 + el._pl * 1.8).toFixed(3));
      el.style.transform = 'translate3d(' + (d.x * el._pl * 16).toFixed(1) + 'px,' + (d.y * el._pl * 16).toFixed(1) +
        'px,0) rotate(' + turn(el).toFixed(1) + 'deg)';
    }

    function paint() {
      setPeel(drag.el, drag.base + Math.max(0, drag.proj) / drag.full);
    }

    function peel(el) {
      var d = dirOf(el), lift = el.classList.contains('pm-tape--mid') ? -34 : -18;
      el.style.transition = 'transform .5s ease-out, opacity .5s ease-out';
      el.style.transform = 'translate3d(' + (d.x * 130).toFixed(1) + 'px,' + (d.y * 130 + lift).toFixed(1) +
        'px,0) rotate(' + (turn(el) + 14 * (d.x < 0 ? -1 : 1)).toFixed(1) + 'deg)';
      el.style.opacity = '0';
      window.setTimeout(function () { el.style.display = 'none'; }, 520);
    }

    function stick(el) {
      el.style.transition = 'transform .5s cubic-bezier(.3,1.4,.5,1)';
      el.style.transform = '';
      window.setTimeout(function () { el.style.transition = ''; }, 530);
    }

    function release(el, kind) {
      drag = null;
      el.classList.remove('pm-pull');
      el.classList.remove('pm-tape--loose');
      peel(el);
      if (kind === 'loose') hang(); else fall();
    }

    function hang() {
      if (state !== 0) return;
      state = 1;
      speak(line('Woah.'));

      /* the frame's own tape now carries the print: lay the same strip over
         it. It is stuck for a few seconds, then one end lifts and sways */
      var other = strip('mid');
      if (Math.random() < 0.5) other.classList.add('pm-tape--lft');
      plate.appendChild(other);
      wire(other, 'other');

      var fr = fig.getBoundingClientRect(), tr = other.getBoundingClientRect();
      var ox = (tr.left + tr.width * 0.5) - fr.left;
      var oy = (tr.top + tr.height * 0.55) - fr.top;
      fig.style.transformOrigin = ox.toFixed(1) + 'px ' + oy.toFixed(1) + 'px';
      if (reduced) fig.style.transform = 'rotate(5.6deg)';
      else fig.classList.add('pm-photo-hang');

      window.setTimeout(function () {
        if (state !== 1) return;
        other.classList.add('pm-tape--loose');          /* its free end lifts */
        giveWay(other);
      }, reduced ? 1500 : 2800 + Math.random() * 3200);
    }

    function giveWay(other) {
      if (reduced) return;
      if (Math.random() > 0.55) return;          /* sometimes it just hangs there */
      window.setTimeout(function () {
        if (state !== 1) return;
        other.classList.remove('pm-tape--loose');
        peel(other);
        fall();
      }, 6000 + Math.random() * 8000);
    }

    function fall() {
      if (state === 2) return;
      state = 2;
      speak(window.jerryLine ? window.jerryLine('tapeFall', 'Woah!') : 'Woah!');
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
      function step(now) {
        if (!t0) t0 = now;
        var dt = Math.min(0.05, (now - t0) / 1000);
        t0 = now;
        vy += 1500 * dt;                     /* it falls */
        x += vx * dt;
        y += vy * dt;
        rot += 22 * dt;
        fig.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(1) + 'deg)';
        fig.style.opacity = String(Math.max(0, 1 - Math.max(0, y - 90) / 620));
        if (y < window.innerHeight + 900) { requestAnimationFrame(step); return; }
        hide();
      }
      requestAnimationFrame(step);
    }

    function hide() {
      fig.style.opacity = '0';
      fig.style.pointerEvents = 'none';
      fig.setAttribute('aria-hidden', 'true');
      [].forEach.call(plate.querySelectorAll('.pm-tape'), function (t) { t.style.display = 'none'; });
    }

    function wire(el, kind) {
      el.addEventListener('pointerdown', function (e) {
        if (state === 2 || (kind === 'loose' && state !== 0)) return;
        if (!el.classList.contains('pm-tape--loose')) return;
        var out = dirOf(el);
        drag = { el: el, id: e.pointerId, x: e.clientX, y: e.clientY, ox: out.x, oy: out.y, proj: 0, base: el._pl || 0, full: kind === 'loose' ? 80 : 60 };
        el.classList.add('pm-pull');
        el.style.transition = 'none';
        try { el.setPointerCapture(e.pointerId); } catch (err) { }
        if (e.cancelable) e.preventDefault();
      });

      el.addEventListener('pointermove', function (e) {
        if (!drag || drag.el !== el || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.proj = dx * drag.ox + dy * drag.oy;   /* only the way its free end points */
        paint();
        if (el._pl >= 1) release(el, kind);
      });

      function done() {
        if (!drag || drag.el !== el) return;
        drag = null;
        el.classList.remove('pm-pull');
      }

      el.addEventListener('pointerup', done);
      el.addEventListener('pointercancel', done);
    }

    wire(loose, 'loose');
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
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(underlines).catch(underlines);
    else underlines();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
