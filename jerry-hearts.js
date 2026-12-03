/* ---- hold on, he gives in ---------------------------------------------
   Press and hold Jerry for three seconds: he brightens and pulses, says one
   line, and lets a handful of ASCII hearts drift up and fade. Everything is
   drawn on a temporary fixed canvas (z-index 55, pointer-events none) that
   is removed the moment the last heart is gone. No poke is added by this
   file: it never calls the ink code, and it reads no poke counters.

   Drop-in, nothing to add to home.html. */

(function () {
  if (window.__jerryHeartsLoaded) return;
  window.__jerryHeartsLoaded = true;

  var HOLD_MS = 3000;
  var HOLD_MS_TOUCH = 1600;   /* a 3 s press is too long for a thumb */
  var COOLDOWN_MS = 1500;
  var MAX_LIFE = 2.6;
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
    filter: brightness(1.16) drop-shadow(0 0 8px rgba(240, 168, 188, 0.35));
  }
  50% {
    filter: brightness(1.42) drop-shadow(0 0 16px rgba(247, 233, 214, 0.5));
  }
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
}
`;

  var styleEl = document.createElement('style');
  styleEl.id = STYLE_ID;
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  var HEART = ['  _   _', ' ( ) ( )', '  \\   /', '   \\_/'];
  var GLYPHS = ['<3', '<3', '*', '+', '.', '0', '1'];
  var ROSE = '#f0a8bc';
  var PALE = '#d98ba4';
  var CREAM = '#f7e9d6';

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

  function inkIsRunning() {
    return !!(window.jerry && window.jerry.isInking());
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

  function release() {
    holding = false;
    window.clearTimeout(holdTimer);
    holdTimer = 0;
    if (!busy) still(false);
  }

  function onDown(e) {
    if (e.button != null && e.button > 0) return;
    if (!insideJerry(e.clientX, e.clientY) || !ready()) return;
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
    if (window.jerry) {
      try { window.jerry.speak('Okay, okay. I like you too.', 2600); } catch (err) { /* ignore */ }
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
    var oy = r.height ? r.top + r.height * 0.34 : h * 0.4;
    var spreadX = Math.max(44, r.width * 0.8);
    var spreadY = Math.max(22, r.height * 0.3);
    var count = reduced ? 7 : 16;

    parts = [];
    for (var i = 0; i < count; i++) {
      var roll = Math.random();
      parts.push({
        x: ox + (Math.random() - 0.5) * spreadX,
        y: oy + (Math.random() - 0.5) * spreadY,
        vy: -(24 + Math.random() * 34),
        drift: (Math.random() - 0.5) * 16,
        phase: Math.random() * Math.PI * 2,
        size: 9 + Math.random() * 6,
        delay: Math.random() * 0.24,
        kind: roll < 0.4 ? -1 : (Math.random() * GLYPHS.length) | 0,
        color: roll < 0.45 ? ROSE : (roll < 0.72 ? CREAM : PALE)
      });
    }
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
      if (age > MAX_LIFE) continue;
      alive++;

      p.y += p.vy * dt * (1 - age * 0.22);
      p.x += (p.drift + Math.sin(p.phase + age * 2.2) * 9) * dt;

      var alpha = age < 0.16 ? age / 0.16 : Math.max(0, 1 - (age - 0.16) / (MAX_LIFE - 0.16));
      if (alpha <= 0) continue;

      ctx.save();
      ctx.globalAlpha = alpha * 0.95;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 7;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 ' + p.size.toFixed(1) + 'px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

      if (p.kind < 0) {
        for (var line = 0; line < HEART.length; line++) {
          ctx.fillText(HEART[line], p.x, p.y + (line - 1.5) * p.size * 0.62);
        }
      } else {
        ctx.fillText(GLYPHS[p.kind], p.x, p.y);
      }
      ctx.restore();
    }

    if (alive === 0 || elapsed > MAX_LIFE + 0.4) {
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
