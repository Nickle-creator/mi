/* ---- hold on, he gives in ---------------------------------------------
   Press and hold Jerry for three seconds: he brightens and pulses, says one
   line, and lets a handful of dot-art hearts drift up and fade. Everything is
   drawn on a temporary fixed canvas (z-index 55, pointer-events none) that
   is removed the moment the last heart is gone. No poke is added by this
   file: it never calls the ink code, and it reads no poke counters.

   The hearts are drawn as square dots on a 9 x 9 grid, never as characters,
   so the hug reads as soft pixel art rather than as typing. The line he says
   lives in jerry-lines.js (JERRY_LINES.hold).

   While a finger rests on him the page's own words stop being selectable, so a
   long press on a phone gives you the hug instead of a blue highlight over the
   scrapbook text behind him. The page is selectable again the moment you let go.

   Drop-in, nothing to add to home.html. */

(function () {
  if (window.__jerryHeartsLoaded) return;
  window.__jerryHeartsLoaded = true;

  var HOLD_MS = 3000;
  var HOLD_MS_TOUCH = 1600;   /* a 3 s press is too long for a thumb */
  var COOLDOWN_MS = 1500;
  var MAX_LIFE = 3.2;
  var STYLE_ID = 'jerry-hearts-style';
  var el = document.getElementById('asciiJellyfish');
  if (!el) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var CSS = `
#asciiJellyfish.jerry-hearts-hold {
  animation: jerryHeartGlow 880ms ease-in-out infinite;
}
@keyframes jerryHeartGlow {
  0%, 100% {
    filter: brightness(1.14) saturate(1.06) drop-shadow(0 0 10px rgba(240, 168, 188, 0.38));
  }
  50% {
    filter: brightness(1.44) saturate(1.16) drop-shadow(0 0 20px rgba(247, 233, 214, 0.55));
  }
}
/* a warm dot of light under him for the moment of the hug */
#asciiJellyfish.jerry-hearts-hold::after {
  content: '';
  position: absolute;
  inset: 6% 4% 2%;
  z-index: -1;
  border-radius: 50%;
  pointer-events: none;
  opacity: 0;
  transition: opacity 500ms ease;
  background: radial-gradient(closest-side, rgba(247, 233, 214, 0.34), rgba(240, 168, 188, 0.16) 52%, rgba(240, 168, 188, 0));
  animation: jerryHeartBloom 1200ms ease-in-out infinite;
}
@keyframes jerryHeartBloom {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
}
/* while the press is held nothing on the page can be selected or called out,
   so the long press belongs to Jerry instead of the text behind him */
html.jerry-no-select,
html.jerry-no-select body,
html.jerry-no-select body * {
  -webkit-user-select: none !important;
  -moz-user-select: none !important;
  -ms-user-select: none !important;
  user-select: none !important;
  -webkit-touch-callout: none !important;
}
.jerry-hearts-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 55; /* above Jerry (40), below his speech box (56) */
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  #asciiJellyfish.jerry-hearts-hold { animation: none; filter: brightness(1.3); }
  #asciiJellyfish.jerry-hearts-hold::after { animation: none; opacity: 0.7; }
}
`;

  var styleEl = document.createElement('style');
  styleEl.id = STYLE_ID;
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  /* ---- the dot grid of a heart -------------------------------------------
     Nine columns of dots; each '#' is one square pixel and each '.' is a gap.
     Edit the picture itself if you ever want a fatter or narrower heart. */
  var HEART_ART = [
    '.##...##.',
    '#########',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....'
  ];
  var HEART_N = 9;
  var HEART_ROWS = HEART_ART.length;
  var HEART_DOTS = (function () {
    var out = [];
    for (var gy = 0; gy < HEART_ROWS; gy++) {
      for (var gx = 0; gx < HEART_N; gx++) {
        if (HEART_ART[gy].charAt(gx) !== '#') continue;
        out.push({
          x: gx,
          y: gy,
          light: 1 - (gx * 0.55 + gy * 0.45) / (HEART_N - 1)   /* 1 = top-left */
        });
      }
    }
    return out;
  })();

  var ROSE = '#f0a8bc';
  var PALE = '#d98ba4';
  var CREAM = '#f7e9d6';
  var GOLD = '#f6d9a8';
  var PALETTE = [
    { dot: ROSE, hi: '#ffd9e4' },
    { dot: CREAM, hi: '#fffaf0' },
    { dot: PALE, hi: '#f7c9d8' },
    { dot: GOLD, hi: '#fff0d2' }
  ];

  var canvas = null;
  var ctx = null;
  var dpr = 1;
  var parts = [];
  var raf = 0;
  var startAt = 0;
  var lastAt = 0;
  var busy = false;
  var coolUntil = 0;
  var holdTimer = 0;
  var holding = false;
  var downX = 0;
  var downY = 0;
  var noSelect = 0;
  var noSelectTimer = 0;

  function inkIsRunning() {
    return !!(window.jerry && window.jerry.isInking());
  }

  function line(key) {
    /* the words live in content/jerry-text.js */
    if (window.jerryText) return window.jerryText(key, '');
    var L = window.JERRY_LINES || {};
    var v = L[key];
    if (Array.isArray(v)) return v.length ? v[Math.floor(Math.random() * v.length)] : '';
    return v || '';
  }

  function ready() {
    return !busy && Date.now() >= coolUntil && !inkIsRunning();
  }

  /* same idea as the poke handler: a soft ellipse over his bell and body */
  function insideJerry(x, y) {
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    var cx = r.left + r.width * 0.5;
    var cy = r.top + r.height * 0.44;
    var rx = Math.max(r.width * 0.34, 46);   /* never smaller than a fingertip */
    var ry = Math.max(r.height * 0.38, 56);
    var dx = (x - cx) / rx;
    var dy = (y - cy) / ry;
    return dx * dx + dy * dy <= 1;
  }

  function still(on) {
    if (window.jerry && window.jerry.hold) { try { window.jerry.hold(on); } catch (err) { /* ignore */ } }
  }

  /* ---- keep the press from turning into a text selection ------------------
     On a phone a finger held on the page selects whatever words sit under it
     and pops up the copy callout. Both are switched off for as long as the
     finger is on Jerry, then handed straight back on release. */
  function allowSelect(on) {
    if (on === !!noSelect) return;
    noSelect = on ? 1 : 0;
    document.documentElement.classList.toggle('jerry-no-select', on);
    window.clearTimeout(noSelectTimer);
    if (on) {
      /* a thumb left resting somewhere must never lock the page for good */
      noSelectTimer = window.setTimeout(function () { allowSelect(false); }, 12000);
    }
  }

  function release() {
    allowSelect(false);
    holding = false;
    window.clearTimeout(holdTimer);
    holdTimer = 0;
    if (!busy) still(false);
  }

  function onDown(e) {
    if (e.button != null && e.button > 0) return;
    if (!insideJerry(e.clientX, e.clientY)) return;
    allowSelect(true);
    if (!ready()) return;
    holding = true;
    downX = e.clientX;
    downY = e.clientY;
    window.clearTimeout(holdTimer);
    still(true);   /* he stops circling so he stays under the finger */
    holdTimer = window.setTimeout(fire, e.pointerType === 'touch' ? HOLD_MS_TOUCH : HOLD_MS);
  }

  function onMove(e) {
    if (!holding) return;
    if (Math.abs(e.clientX - downX) > 42 || Math.abs(e.clientY - downY) > 42) release();
  }

  function fire() {
    holdTimer = 0;
    if (!holding || !ready()) return;
    busy = true;
    if (navigator.vibrate) {
      try { navigator.vibrate(12); } catch (err) { /* ignore */ }
    }
    el.classList.add('jerry-hearts-hold');
    var text = line('hold');
    if (text && window.jerry) {
      try { window.jerry.speak(text, 2600); } catch (err) { /* ignore */ }
    }
    spawn();
    startAt = 0;
    lastAt = 0;
    raf = window.requestAnimationFrame(step);
  }

  function spawn() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);

    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'jerry-hearts-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
    }

    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var r = el.getBoundingClientRect();
    var ox = r.width ? r.left + r.width * 0.5 : w * 0.5;
    var oy = r.height ? r.top + r.height * 0.42 : h * 0.4;
    var spreadX = Math.max(46, r.width * 0.72);
    var spreadY = Math.max(20, r.height * 0.26);
    var hearts = reduced ? 3 : 9;
    var sparks = reduced ? 6 : 16;

    parts = [];

    /* the hearts: dot art, rising from around his bell */
    for (var i = 0; i < hearts; i++) {
      var tone = PALETTE[i % PALETTE.length];
      parts.push({
        kind: 'heart',
        x: ox + (Math.random() - 0.5) * spreadX,
        y: oy + (Math.random() - 0.5) * spreadY,
        vx: 0,
        vy: -(26 + Math.random() * 26),
        drag: 0,
        sway: 5 + Math.random() * 7,
        phase: Math.random() * Math.PI * 2,
        size: 22 + Math.random() * 18,
        pop: 0,
        life: MAX_LIFE * (0.82 + Math.random() * 0.3),
        delay: Math.random() * 0.5,
        dot: tone.dot,
        hi: tone.hi
      });
    }

    /* loose single dots, so the hearts look like they come out of the same box of pixels */
    for (var k = 0; k < sparks; k++) {
      var tone2 = PALETTE[(Math.random() * PALETTE.length) | 0];
      parts.push({
        kind: 'dot',
        x: ox + (Math.random() - 0.5) * spreadX * 1.5,
        y: oy + (Math.random() - 0.5) * spreadY * 1.8,
        vx: (Math.random() - 0.5) * 22,
        vy: -(20 + Math.random() * 40),
        drag: 0.9,
        sway: 4 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
        size: 2 + Math.random() * 2.6,
        pop: 0,
        life: MAX_LIFE * (0.6 + Math.random() * 0.35),
        delay: 0.12 + Math.random() * 0.75,
        dot: tone2.dot,
        hi: tone2.hi
      });
    }

    /* one quick ring of dots leaving his bell: the moment of the hug */
    var ring = reduced ? 10 : 22;
    for (var q = 0; q < ring; q++) {
      var ang = (q / ring) * Math.PI * 2 + Math.random() * 0.18;
      var speed = 70 + Math.random() * 110;
      parts.push({
        kind: 'dot',
        x: ox + Math.cos(ang) * 10,
        y: oy + Math.sin(ang) * 8,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed * 0.7,
        drag: 3.4,
        sway: 0,
        phase: 0,
        size: 1.8 + Math.random() * 1.8,
        pop: 0,
        life: 0.55 + Math.random() * 0.25,
        delay: 0,
        dot: PALETTE[q % PALETTE.length].dot,
        hi: PALETTE[q % PALETTE.length].hi
      });
    }
  }

  function alphaFor(age, life) {
    if (age < 0) return 0;
    if (age > life) return 0;
    var fadeIn = 0.14;
    var a = age < fadeIn ? age / fadeIn : 1;
    var out = (age - (life * 0.45)) / (life * 0.55);
    if (out > 0) a *= Math.max(0, 1 - out);
    return a;
  }

  function drawHeart(p, scale, alpha) {
    var size = p.size * scale;
    var cell = size / HEART_N;
    var dot = Math.max(1.1, cell * 0.76);
    var left = p.x - size / 2;
    var top = p.y - (HEART_ROWS * cell) / 2;
    for (var i = 0; i < HEART_DOTS.length; i++) {
      var d = HEART_DOTS[i];
      var lit = d.light;                       /* 1 = top-left, 0 = bottom-right */
      ctx.globalAlpha = alpha * (0.5 + 0.5 * lit);
      ctx.fillStyle = lit > 0.6 ? p.hi : p.dot;
      ctx.fillRect(
        left + d.x * cell + (cell - dot) * 0.5,
        top + d.y * cell + (cell - dot) * 0.5,
        dot,
        dot
      );
    }
  }

  function drawDot(p, scale, alpha) {
    var s = Math.max(1.2, p.size * scale);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.dot;
    ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
  }

  function step(t) {
    if (!ctx) return;
    if (!startAt) { startAt = t; lastAt = t; }
    var dt = Math.min(0.05, (t - lastAt) / 1000);
    lastAt = t;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var elapsed = (t - startAt) / 1000;
    var alive = 0;

    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var age = elapsed - p.delay;
      if (age < 0) { alive++; continue; }
      if (age > p.life) continue;
      alive++;

      if (p.drag) {
        var damp = Math.exp(-p.drag * dt);
        p.vx *= damp;
        p.vy *= damp;
      }
      if (p.kind === 'heart') p.vy -= 16 * dt;      /* hearts pick up a little lift */
      p.x += (p.vx + Math.sin(p.phase + age * 2.4) * p.sway) * dt;
      p.y += p.vy * dt;

      var alpha = alphaFor(age, p.life);
      if (alpha <= 0) continue;

      /* each particle pops in from 60% size so it arrives as a spark, not a jump */
      p.pop = Math.min(1, p.pop + dt / 0.18);
      var scale = 0.6 + 0.4 * (1 - Math.pow(1 - p.pop, 2.2));

      if (p.kind === 'heart') drawHeart(p, scale, alpha);
      else drawDot(p, scale, alpha);
    }

    ctx.globalAlpha = 1;

    if (alive === 0 || elapsed > MAX_LIFE + 0.8) {
      finish();
      return;
    }
    raf = window.requestAnimationFrame(step);
  }

  function finish() {
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
    parts = [];
    if (canvas) {
      canvas.remove();
      canvas = null;
      ctx = null;
    }
    el.classList.remove('jerry-hearts-hold');
    busy = false;
    still(false);
    coolUntil = Date.now() + COOLDOWN_MS;
    release();
  }

  /* the editable lines file also drives his speech bubble; load it from here
     so home.html does not need another script tag */
  if (!window.__jerryLinesLoaded && !document.querySelector('script[data-jerry-lines]')) {
    var linesScript = document.createElement('script');
    linesScript.src = 'jerry-lines.js?v=2';
    linesScript.async = true;
    linesScript.setAttribute('data-jerry-lines', '1');
    document.head.appendChild(linesScript);
  }

  /* iOS fires its selection and callout from the touch itself, so it is
     stopped there; the page's own poke code listens to pointer events,
     which have already fired by this point and are left untouched */
  el.addEventListener('touchstart', function (e) {
    var t = e.touches && e.touches[0];
    if (!t) return;
    if (!insideJerry(t.clientX, t.clientY)) return;
    allowSelect(true);
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  el.addEventListener('touchend', function () { allowSelect(false); }, { passive: true });
  el.addEventListener('touchcancel', function () { allowSelect(false); }, { passive: true });
  document.addEventListener('selectstart', function (e) {
    if (!noSelect) return;
    if (e.cancelable) e.preventDefault();
    var sel = window.getSelection && window.getSelection();
    if (sel && sel.rangeCount && !sel.isCollapsed) sel.removeAllRanges();
  });

  window.addEventListener('contextmenu', function (e) {
    if (holding || busy) e.preventDefault();
  });
  /* while the press is held, stop the page scrolling under the finger so the browser does not cancel it */
  window.addEventListener('touchmove', function (e) {
    if (holding && e.cancelable) e.preventDefault();
  }, { passive: false });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  window.addEventListener('blur', release);
})();
