/* ---- Jerry gets sleepy -------------------------------------------------
   After 45 seconds without a pointer, scroll or key event he dims, settles
   and a small "z z z" rises beside him. Any activity wakes him with a small
   stretch and one short line. Cheap while asleep: the z's are CSS only, and
   the optional three-line hook below lets his own draw loop drop to a
   quarter of its frames.

   While his ink attack runs it also lights him up (a dark seat in the night
   theme, a warm halo in the paper theme) — see the second style block below.

   Drop-in, nothing to add to home.html. */

(function () {
  if (window.__jerrySleepLoaded) return;
  window.__jerrySleepLoaded = true;

  var SLEEP_AFTER = 45000;
  var STRETCH_MS = 900;
  var QUIET_MS = 500;
  var el = document.getElementById('asciiJellyfish');
  if (!el) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var CSS = `
#asciiJellyfish.jerry-asleep {
  opacity: 0.62;
  transition: opacity 2400ms ease;
}
#asciiJellyfish.jerry-stretch {
  animation: jerryStretch 900ms cubic-bezier(0.22, 0.9, 0.3, 1);
}
@keyframes jerryStretch {
  0% { filter: brightness(1.05); }
  38% { filter: brightness(1.5) drop-shadow(0 0 14px rgba(120, 190, 255, 0.45)); }
  100% { filter: none; }
}
.jerry-zzz-wrap {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 209;
  pointer-events: none;
  will-change: transform;
}
.jerry-zzz {
  position: absolute;
  font: 600 11px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  letter-spacing: 0.1em;
  color: rgba(168, 236, 255, 0.7);
  text-shadow: 0 0 8px rgba(111, 214, 255, 0.45);
  opacity: 0;
  animation: jerryZ 3200ms ease-out infinite;
}
@keyframes jerryZ {
  0% { opacity: 0; transform: translate(0, 6px) scale(0.9); }
  22% { opacity: 0.85; }
  100% { opacity: 0; transform: translate(9px, -26px) scale(1.05); }
}
@media (prefers-reduced-motion: reduce) {
  #asciiJellyfish.jerry-stretch { animation: none; }
  .jerry-zzz { animation-duration: 5200ms; }
}

/* ---- while he floods the page with ink ----------------------------------
   The flood is navy, so he needs his own light: a dark seat behind him in the
   night theme, a warm halo in the paper theme, and a bright inner glow in both
   so the ink never swallows him. Both come and go with the ink itself. */
#asciiJellyfish::before {
  content: '';
  position: absolute;
  inset: -10%;
  z-index: -1;
  border-radius: 50%;
  opacity: 0;
  transition: opacity 500ms ease;
  pointer-events: none;
  background: radial-gradient(closest-side, rgba(4, 8, 24, 0.88), rgba(4, 8, 24, 0.55) 58%, rgba(4, 8, 24, 0));
}
#asciiJellyfish canvas { transition: filter 420ms ease; }

/* paper theme: his ink is dark raspberry, so lift it to hot pink, rim it dark
   and give it a warm seat so it reads cleanly against the navy flood */
html:not([data-theme="night"]).jellyfish-inked #asciiJellyfish::before {
  opacity: 1;
  background: radial-gradient(closest-side, rgba(255, 232, 214, 0.42), rgba(255, 232, 214, 0.2) 60%, rgba(255, 232, 214, 0));
}
html:not([data-theme="night"]).jellyfish-inked #asciiJellyfish canvas {
  filter:
    brightness(2.2) saturate(1.75) contrast(1.08)
    drop-shadow(0 0 2px rgba(4, 6, 18, 0.95))
    drop-shadow(0 0 10px rgba(4, 6, 18, 0.8))
    drop-shadow(0 0 6px rgba(255, 196, 220, 0.9))
    drop-shadow(0 0 20px rgba(255, 110, 165, 0.55));
}

/* night theme: already bright, so give him a dark seat plus his own light */
html[data-theme="night"].jellyfish-inked #asciiJellyfish::before { opacity: 1; }
html[data-theme="night"].jellyfish-inked #asciiJellyfish canvas {
  filter:
    brightness(1.45) saturate(1.2)
    drop-shadow(0 0 4px rgba(2, 5, 18, 0.95))
    drop-shadow(0 0 14px rgba(2, 5, 18, 0.85))
    drop-shadow(0 0 7px rgba(255, 226, 234, 0.95))
    drop-shadow(0 0 22px rgba(226, 132, 156, 0.55));
}
`;

  var styleEl = document.createElement('style');
  styleEl.id = 'jerry-sleep-style';
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  /* the draw loop can read this: window.jerrySleep.asleep */
  var state = { asleep: false, tick: 0 };
  window.jerrySleep = state;

  var sleepTimer = 0;
  var stretchTimer = 0;
  var wrap = null;
  var lastAct = 0;

  function inkIsRunning() {
    return !!(window.jerry && window.jerry.isInking());
  }

  function schedule() {
    window.clearTimeout(sleepTimer);
    sleepTimer = window.setTimeout(sleep, SLEEP_AFTER);
  }

  var followTimer = 0;
  function placeZ() {
    if (!wrap) return;
    var r = el.getBoundingClientRect();
    wrap.style.transform =
      'translate(' + Math.round(r.right - 30) + 'px,' + Math.round(r.top + r.height * 0.2) + 'px)';
  }

  function makeZ() {
    if (wrap) return;
    wrap = document.createElement('div');
    wrap.className = 'jerry-zzz-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 3; i++) {
      var span = document.createElement('span');
      span.className = 'jerry-zzz';
      span.textContent = 'z';
      span.style.left = (i * 8) + 'px';
      span.style.top = (i * 10) + 'px';
      span.style.animationDelay = (i * 1.05) + 's';
      wrap.appendChild(span);
    }
    document.body.appendChild(wrap);
    placeZ();
  }

  function dropZ() {
    window.clearInterval(followTimer);
    if (!wrap) return;
    wrap.remove();
    wrap = null;
  }

  function sleep() {
    if (state.asleep) return;
    if (inkIsRunning()) { schedule(); return; }
    if (document.hidden) { schedule(); return; }
    state.asleep = true;
    el.classList.add('jerry-asleep');
    el.setAttribute('data-jerry-asleep', '1');
    makeZ();
    window.clearInterval(followTimer);
    followTimer = window.setInterval(placeZ, 120);
  }

  function wake() {
    if (!state.asleep) return;
    state.asleep = false;
    el.classList.remove('jerry-asleep');
    el.removeAttribute('data-jerry-asleep');
    dropZ();

    if (!reduced) {
      el.classList.remove('jerry-stretch');
      void el.offsetWidth;
      el.classList.add('jerry-stretch');
      window.clearTimeout(stretchTimer);
      stretchTimer = window.setTimeout(function () {
        el.classList.remove('jerry-stretch');
      }, STRETCH_MS + 140);
    }

    if (window.jerry) {
      try { window.jerry.speak('I was not asleep.', 2200); } catch (err) { /* ignore */ }
    }
  }

  function activity() {
    var now = Date.now();
    if (state.asleep) {
      lastAct = now;
      wake();
      schedule();
      return;
    }
    if (now - lastAct < QUIET_MS) return;
    lastAct = now;
    schedule();
  }

  window.addEventListener('pointermove', activity, { passive: true });
  window.addEventListener('pointerdown', activity, { passive: true });
  window.addEventListener('keydown', activity);
  window.addEventListener('wheel', activity, { passive: true });
  window.addEventListener('touchstart', activity, { passive: true });
  window.addEventListener('scroll', activity, { passive: true, capture: true });
  window.addEventListener('resize', function () { if (state.asleep) placeZ(); }, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) activity();
  });

  schedule();
})();
