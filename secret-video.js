/* ---------------------------------------------------------------------
   A small secret: reload the page three times, back to back, and a video
   opens in a paper frame.

   To add your own clips: put the files in the "video" folder (mp4, short,
   about 720p) and list them below. Each time the secret is found the next
   clip in the list plays. With no clips listed, nothing happens at all.
   --------------------------------------------------------------------- */
(function () {
  'use strict';

  /* ===== YOUR CLIPS ===== one line per clip, in the order they should play.
     caption is the small line under the video. */
  var CLIPS = [
    // { src: 'video/first.mp4', caption: 'Something small, just for you' }
  ];

  var RELOADS_NEEDED = 3;        /* reloads in a row */
  var WINDOW_MS = 45000;         /* each reload within this time of the one before */
  var KEY = 'mimiReloads', NEXT = 'mimiClipNext';

  var testClip = /[?&]secretvideo=([^&]+)/.exec(location.search);
  if (testClip) CLIPS = [{ src: decodeURIComponent(testClip[1]), caption: 'Preview' }];
  if (!CLIPS.length) return;

  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || { n: 0, t: 0 }; } catch (e) { return { n: 0, t: 0 }; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }

  var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  var isReload = nav.type === 'reload';
  var now = Date.now(), st = read();

  if (isReload && now - st.t < WINDOW_MS) st.n += 1; else st.n = isReload ? 1 : 0;
  st.t = now;
  var found = st.n >= RELOADS_NEEDED || !!testClip;
  if (found) st.n = 0;
  write(st);
  if (!found) return;

  var idx = 0;
  try { idx = parseInt(localStorage.getItem(NEXT), 10) || 0; localStorage.setItem(NEXT, String((idx + 1) % CLIPS.length)); } catch (e) {}
  var clip = CLIPS[idx % CLIPS.length];

  var css = document.createElement('style');
  css.textContent =
    '.sv{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:4vh 4vw;background:rgba(6,6,8,.88);opacity:0;transition:opacity .6s ease}' +
    '.sv.on{opacity:1}' +
    '.sv__f{position:relative;max-width:min(92vw,880px);transform:rotate(-1deg) translateY(14px);transition:transform .8s cubic-bezier(.2,.8,.2,1);background:#ece4d2;padding:12px 12px 10px;box-shadow:0 18px 50px rgba(0,0,0,.6)}' +
    '.sv.on .sv__f{transform:rotate(-1deg) translateY(0)}' +
    '.sv__f:before{content:"";position:absolute;top:-14px;left:50%;width:120px;height:28px;margin-left:-60px;transform:rotate(-3deg);background:linear-gradient(100deg,rgba(228,216,170,.96),rgba(206,192,146,.93));box-shadow:0 2px 4px rgba(0,0,0,.25)}' +
    '.sv video{display:block;max-width:100%;max-height:70vh;background:#000;margin:0 auto}' +
    '.sv__c{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-top:.55rem;font:500 .66rem/1.2 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#3a3226}' +
    '.sv__x{appearance:none;border:0;background:none;padding:.6rem .3rem;font:inherit;letter-spacing:inherit;text-transform:inherit;color:#3a3226;cursor:pointer;border-bottom:1px solid currentColor}' +
    '@media (prefers-reduced-motion:reduce){.sv,.sv__f{transition:none}}';
  document.head.appendChild(css);

  function open() {
    var box = document.createElement('div');
    box.className = 'sv'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'A small surprise');
    var f = document.createElement('div'); f.className = 'sv__f';
    var v = document.createElement('video');
    v.setAttribute('playsinline', ''); v.controls = true; v.preload = 'metadata';
    v.src = clip.src;
    var c = document.createElement('div'); c.className = 'sv__c';
    var cap = document.createElement('span'); cap.textContent = clip.caption || '';
    var x = document.createElement('button'); x.type = 'button'; x.className = 'sv__x'; x.textContent = 'Close';
    c.appendChild(cap); c.appendChild(x); f.appendChild(v); f.appendChild(c); box.appendChild(f);
    document.body.appendChild(box);

    var prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function () { box.classList.add('on'); });
    if (window.jerry && window.jerry.speak) { try { window.jerry.speak('Oh. You found it.'); } catch (e) {} }

    function close() {
      v.pause();
      box.classList.remove('on');
      document.documentElement.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
      setTimeout(function () { box.remove(); }, 650);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    x.addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', onKey);
    v.addEventListener('error', close, { once: true });   /* a missing file never leaves an empty frame */
    x.focus({ preventScroll: true });
  }

  if (document.readyState === 'complete') setTimeout(open, 900);
  else window.addEventListener('load', function () { setTimeout(open, 900); });
})();
