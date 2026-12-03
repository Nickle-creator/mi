/* ---- two days that matter ---------------------------------------------
   Edit DATES. Only month and day match, so these repeat yearly; the
   14 December 2026 and 4 January 2027 dates are 12-14 and 01-04.
   Test without waiting a year:  home.html?date=12-14  */

(function () {
  var DATES = [
    { on: '12-14', text: 'Happy anniversary, Mimi. I would choose you again.' },
    { on: '01-04', text: 'Happy birthday, Mimi. Today is entirely yours.' }
  ];
  var GLOW = 'rgba(255, 138, 170, 0.17)';

  if (window.__specialDatesLoaded) return;
  window.__specialDatesLoaded = true;

  var pad = function (n) { return ('0' + n).slice(-2); };
  var d = new Date();
  var probe = new URLSearchParams(window.location.search).get('date');
  var today = probe || pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  var hit = DATES.filter(function (x) { return x.on === today; })[0];
  if (!hit) return;

  var style = document.createElement('style');
  style.textContent =
    '.jellyfish-warm{position:absolute;inset:-12% -6% -4%;z-index:-1;pointer-events:none;opacity:0;' +
    'transition:opacity 2400ms ease;background:radial-gradient(58% 46% at 50% 18%,' + GLOW + ',' +
    'rgba(255,138,170,0.05) 55%,transparent 78%);}.jellyfish-warm.is-on{opacity:1;}' +
    '@media (prefers-reduced-motion:reduce){.jellyfish-warm{transition:none;}}';
  document.head.appendChild(style);

  function apply() {
    var h = document.querySelector('h1');
    var box = h && (h.closest('header, section, .hero, .opening') || h.parentElement);
    if (box) {
      var cs = window.getComputedStyle(box);
      if (cs.position === 'static') box.style.position = 'relative';
      if (cs.zIndex === 'auto') box.style.isolation = 'isolate';
      var glow = document.createElement('div');
      glow.className = 'jellyfish-warm';
      glow.setAttribute('aria-hidden', 'true');
      box.insertBefore(glow, box.firstChild);
      window.setTimeout(function () { glow.classList.add('is-on'); }, 220);
    }
    window.setTimeout(function () {
      if (window.jerry) { try { window.jerry.speak(hit.text, 5600); } catch (e) {} }
    }, 1600);
  }

  if (document.readyState === 'complete') apply();
  else window.addEventListener('load', apply, { once: true });
})();
