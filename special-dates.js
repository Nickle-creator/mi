/* ---- two days that matter ---------------------------------------------
   Edit DATES. Only month and day match, so these repeat yearly;
   14 December 2026 and 4 January 2027 are 12-14 and 01-04.
   Test without waiting a year: home.html?date=12-14 or index.html?date=01-04
*/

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

  var anniversary = today === '12-14';
  var style = document.createElement('style');
  style.textContent =
    '.jellyfish-warm{position:absolute;inset:-12% -6% -4%;z-index:-1;pointer-events:none;opacity:0;' +
    'transition:opacity 2400ms ease;background:radial-gradient(58% 46% at 50% 18%,' + GLOW + ',' +
    'rgba(255,138,170,0.05) 55%,transparent 78%);}.jellyfish-warm.is-on{opacity:1;}' +
    '.balloon-field{position:fixed;inset:0;z-index:70;pointer-events:none;overflow:hidden;}' +
    '.balloon{position:absolute;left:var(--left);bottom:-14vh;width:clamp(25px,4vw,54px);height:clamp(34px,5.8vw,72px);' +
    'opacity:0;animation:balloon-rise var(--dur) cubic-bezier(.2,.72,.32,1) var(--delay) both;}' +
    '.balloon-body{position:absolute;left:8%;top:0;width:84%;height:72%;border-radius:52% 48% 50% 50%;' +
    'background:var(--balloon);box-shadow:inset -7px -8px 0 rgba(0,0,0,.11),inset 7px 5px 0 rgba(255,255,255,.16);' +
    'transform:rotate(var(--tilt));}' +
    '.balloon-body:after{content:"";position:absolute;left:48%;top:97%;width:1px;height:clamp(45px,12vh,120px);' +
    'background:rgba(243,236,223,.55);transform:rotate(calc(var(--tilt) * -0.5));transform-origin:top;}' +
    '.balloon-burst{position:absolute;left:50%;top:35%;width:5px;height:5px;border-radius:50%;opacity:0;' +
    'background:#ffe8b0;box-shadow:0 -22px 0 #ffe8b0,15px -15px 0 #ff9ab5,22px 0 0 #ffe8b0,15px 15px 0 #ff9ab5,0 22px 0 #ffe8b0,-15px 15px 0 #ff9ab5,-22px 0 0 #ffe8b0,-15px -15px 0 #ff9ab5;' +
    'animation:balloon-pop var(--dur) ease var(--delay) both;}' +
    '@keyframes balloon-rise{0%{opacity:0;transform:translate3d(0,0,0) rotate(0) scale(.7)}8%{opacity:1}' +
    '72%{opacity:1;transform:translate3d(var(--drift),-72vh,0) rotate(var(--tilt)) scale(1)}' +
    '84%{opacity:1;transform:translate3d(calc(var(--drift) * 1.12),-83vh,0) rotate(calc(var(--tilt) * -1)) scale(1)}' +
    '89%,100%{opacity:0;transform:translate3d(calc(var(--drift) * 1.18),-86vh,0) rotate(18deg) scale(.1)}}' +
    '@keyframes balloon-pop{0%,76%{opacity:0;transform:scale(.2)}82%{opacity:1;transform:scale(1.1)}94%,100%{opacity:0;transform:scale(1.65)}}' +
    '.anniversary-print{position:fixed;right:1rem;bottom:1rem;z-index:71;padding:.7rem .9rem;border:1px solid var(--burn,#d9788a);' +
    'background:var(--print,#131313);color:var(--ink,#f3ecdf);font:500 .62rem/1 var(--sans, sans-serif);letter-spacing:.15em;text-transform:uppercase;cursor:pointer;}' +
    '.anniversary-print:hover{background:var(--burn,#d9788a);color:var(--paper,#000);}' +
    '.anniversary-card{display:none;}' +
    '@media (prefers-reduced-motion:reduce){.jellyfish-warm{transition:none;}.balloon{animation:none;opacity:0;}.balloon-burst{animation:none;}}' +
    '@media print{body>*:not(.anniversary-card){display:none!important;}body{background:#fbf3e7!important;color:#421d2a!important;overflow:visible!important;}' +
    '.anniversary-card{display:grid!important;place-items:center;min-height:100vh;padding:12mm;text-align:center;font-family:Georgia,serif;}' +
    '.anniversary-card-inner{width:min(170mm,100%);min-height:220mm;padding:24mm 14mm;border:2px solid #8b304b;background:#fffaf1;}' +
    '.anniversary-card h1{margin:18mm 0 8mm;font-size:34pt;font-weight:400;}' +
    '.anniversary-card p{font-size:16pt;line-height:1.5;margin:.7em auto;max-width:28em;}' +
    '.print-balloons{display:flex;justify-content:center;align-items:end;gap:8mm;height:65mm;}' +
    '.print-balloon{position:relative;width:25mm;height:34mm;border-radius:50%;background:var(--c);box-shadow:inset -5mm -4mm 0 rgba(0,0,0,.1);}' +
    '.print-balloon:after{content:"";position:absolute;left:50%;top:100%;height:35mm;border-left:1px solid #8b304b;}' +
    '.anniversary-card small{font:10pt sans-serif;letter-spacing:.16em;text-transform:uppercase;}' +
    '}' ;
  document.head.appendChild(style);

  function makePrintCard() {
    var card = document.createElement('section');
    card.className = 'anniversary-card';
    card.innerHTML = '<div class="anniversary-card-inner"><small>For Mimi · 14 December</small>' +
      '<div class="print-balloons"><i class="print-balloon" style="--c:#8b304b"></i>' +
      '<i class="print-balloon" style="--c:#d9788a"></i><i class="print-balloon" style="--c:#b98bb8"></i>' +
      '<i class="print-balloon" style="--c:#d29a52"></i><i class="print-balloon" style="--c:#6d8e68"></i></div>' +
      '<h1>Happy anniversary</h1><p>I would choose you again.</p><small>Our little scrapbook · Always</small></div>';
    document.body.appendChild(card);
  }

  function launchBalloons() {
    if (!anniversary || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var field = document.createElement('div');
    field.className = 'balloon-field';
    field.setAttribute('aria-hidden', 'true');
    var colors = ['#8b304b', '#d9788a', '#b98bb8', '#d29a52', '#6d8e68', '#c65f75', '#e3b67b', '#9b5b78'];
    for (var i = 0; i < 14; i++) {
      var balloon = document.createElement('span');
      balloon.className = 'balloon';
      balloon.style.setProperty('--left', (3 + (i * 7.4) % 94) + '%');
      balloon.style.setProperty('--drift', ((i % 2 ? 1 : -1) * (12 + (i % 4) * 9)) + 'vw');
      balloon.style.setProperty('--tilt', ((i % 2 ? 1 : -1) * (4 + i % 5)) + 'deg');
      balloon.style.setProperty('--dur', (7.2 + (i % 5) * .55) + 's');
      balloon.style.setProperty('--delay', (i * .32) + 's');
      balloon.style.setProperty('--balloon', colors[i % colors.length]);
      balloon.innerHTML = '<i class="balloon-body"></i><b class="balloon-burst"></b>';
      field.appendChild(balloon);
    }
    document.body.appendChild(field);
    window.setTimeout(function () { if (field.parentNode) field.parentNode.removeChild(field); }, 13000);
  }

  function addPrintButton() {
    if (!anniversary) return;
    makePrintCard();
    var button = document.createElement('button');
    button.className = 'anniversary-print';
    button.type = 'button';
    button.textContent = 'Print balloon memory';
    button.addEventListener('click', function () { window.print(); });
    document.body.appendChild(button);
  }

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
    if (anniversary) {
      addPrintButton();
      window.setTimeout(launchBalloons, 650);
    }
    window.setTimeout(function () {
      if (window.jerry) { try { window.jerry.speak(hit.text, 5600); } catch (e) {} }
    }, 1600);
  }

  if (document.readyState === 'complete') apply();
  else window.addEventListener('load', apply, { once: true });
})();
