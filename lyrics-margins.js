/* ==========================================================================
   LYRICS IN THE MARGINS
   --------------------------------------------------------------------------
   The song printed into the page itself, like notes in a scrapbook margin.

   HOW TO EDIT
   - Times are in seconds, taken from the song. Change a number and the line
     lights up at a different moment. Keep the list in song order.
   - PLACEMENTS decides where each little group of lines sits. "from" and "to"
     are the numbers of the lyric lines (the first line is 0, not 1).

     pos  'band-under'      below the anchor, in the open space
          'inside-top-right' in the open corner at the top right of the anchor
          'in-gap-right'    just to the right of the anchor
          'edge-left'       set vertically down the left margin
          'edge-right'      set vertically down the right margin
          'gap-vertical'    set vertically in the gap beside a photograph
          'inside-bottom-left' in the open corner at the bottom left of the anchor

     kind 'tape'   typed on a strip of the same paper tape as the photos
          'stamp'  inside a thin stamped rectangle
          'hand'   plain, with a drawn underline
          'edge'   a vertical line down a margin

   MODE 'trail'  prints all lines from the start; the sung one lights up.
        'reveal' hides a line until the song has reached it.

   Nothing here follows the reader: every line is absolutely positioned inside
   the part of the page it belongs to, so it scrolls with the paper.
   ========================================================================== */

(function () {
  'use strict';

  if (window.__lyricsMargins) return;
  window.__lyricsMargins = true;

  var MODE = 'trail';

  var LYRICS = [
    { t: 20.88, text: "Poor old Johnny Ray" },
    { t: 25.02, text: "Sounded sad upon the radio" },
    { t: 27.42, text: "But he moved a million hearts in mono" },
    { t: 30.53, text: "Our mothers cried" },
    { t: 34.29, text: "Sang along" },
    { t: 35.53, text: "Who'd blame them" },
    { t: 40.30, text: "You've grown, so grown" },
    { t: 43.22, text: "Now I must say more than ever" },
    { t: 47.13, text: "(Come On Eileen)" },
    { t: 47.98, text: "Too-ra-loo-ra, too-ra-loo-rye, aye" },
    { t: 54.37, text: "And we can sing just like our fathers" },
    { t: 60.35, text: "Come on Eileen" },
    { t: 61.89, text: "Oh, I swear what he means (what he means)" },
    { t: 63.93, text: "At this moment you mean everything" },
    { t: 69.37, text: "You in that dress" },
    { t: 70.96, text: "My thoughts I confess" },
    { t: 72.45, text: "Verge on dirty" },
    { t: 74.63, text: "Oh, come on Eileen" },
    { t: 86.15, text: "(Come On Eileen)" },
    { t: 91.14, text: "These people round here" },
    { t: 95.10, text: "Wear beaten-down eyes sunk in smoke-dried faces" },
    { t: 97.46, text: "They're so resigned to what their fate is" },
    { t: 99.77, text: "But not us (no, never)" },
    { t: 101.41, text: "No, not us (no, never)" },
    { t: 104.28, text: "We are far too young and clever (remember)" },
    { t: 108.95, text: "Too-ra-loo-ra, too-ra-loo-rye, aye" },
    { t: 115.21, text: "And you'll hum this tune forever" },
    { t: 117.33, text: "Come on Eileen" },
    { t: 122.61, text: "Oh, I swear what he means" },
    { t: 124.87, text: "Aah, come on let's" },
    { t: 126.99, text: "Take off everything" },
    { t: 128.80, text: "That pretty red dress" },
    { t: 131.29, text: "Eileen (tell him yes)" },
    { t: 132.43, text: "Aah, come on let's" },
    { t: 133.23, text: "Aah, come on Eileen" },
    { t: 134.18, text: "That pretty red dress" },
    { t: 134.75, text: "Eileen (tell him yes)" },
    { t: 135.35, text: "Aah, come on let's" },
    { t: 136.30, text: "Aah, come on Eileen" },
    { t: 141.19, text: "Come on Eileen, too-loo-rye-aye" },
    { t: 145.32, text: "Come on Eileen, too-loo-rye-aye" },
    { t: 149.38, text: "Now you're full grown" },
    { t: 151.35, text: "Now you have shown" },
    { t: 153.52, text: "Oh, Eileen" },
    { t: 156.81, text: "Say, come on Eileen" },
    { t: 159.32, text: "These things they are real and I know" },
    { t: 162.39, text: "How you feel" },
    { t: 164.77, text: "Now I must say more than ever" },
    { t: 168.15, text: "Things round here have changed" },
    { t: 170.14, text: "I say, too-ra-loo-ra, too-ra-loo-rye-aye" },
    { t: 179.51, text: "Come on Eileen" },
    { t: 180.85, text: "Oh, I swear (what he means)" },
    { t: 182.70, text: "At this moment, you mean everything" },
    { t: 186.58, text: "You in that dress, my thoughts I confess" },
    { t: 190.66, text: "Verge on dirty" },
    { t: 192.68, text: "Aah, come on Eileen" },
    { t: 195.04, text: "Aah, come on Eileen" },
    { t: 196.68, text: "Oh, I swear (what he means)" },
    { t: 198.52, text: "At this moment, you mean everything" },
    { t: 201.85, text: "You in that dress, my thoughts I confess" },
    { t: 204.86, text: "Well, they're dirty" },
    { t: 205.21, text: "Come on Eileen" },
    { t: 205.65, text: "Come on Eileen..." }
  ];

  var PLACEMENTS = [
    { at: '.pq', nth: 0, pos: 'edge-left', kind: 'edge', from: 0, to: 2 },
    { at: '.pq', nth: 0, pos: 'inside-top-right', kind: 'stamp', from: 3, to: 5, w: 320, label: 'No. 04' },
    { at: '.story-head', pos: 'band-under', kind: 'hand', from: 6, to: 8, w: 420 },
    { at: '.spread', nth: 0, pos: 'band-under', kind: 'tape', from: 9, to: 11, w: 300 },
    { at: '.spread', nth: 1, pos: 'band-under', kind: 'stamp', from: 12, to: 14, w: 400, label: 'No. 13' },
    { at: '.spread', nth: 2, pos: 'band-under', kind: 'hand', from: 15, to: 17, w: 430 },
    { at: '.spread', nth: 3, pos: 'band-under', kind: 'stamp', from: 18, to: 20, w: 380, label: 'No. 19' },
    { at: '.spread', nth: 4, pos: 'band-under', kind: 'tape', from: 21, to: 23, w: 300 },
    { at: '.pq', nth: 1, pos: 'edge-left', kind: 'edge', from: 24, to: 26 },
    { at: '.pq', nth: 1, pos: 'inside-top-right', kind: 'stamp', from: 27, to: 29, w: 320, label: 'No. 28' },
    { at: '.ledger', pos: 'band-under', kind: 'tape', from: 30, to: 33, w: 265 },
    { at: '.pq', nth: 2, pos: 'edge-left', kind: 'edge', from: 34, to: 37 },
    { at: '#snaps h2', pos: 'in-gap-right', kind: 'stamp', from: 38, to: 41, w: 300, label: 'No. 39' },
    { at: '.stage-wrap', pos: 'band-under', kind: 'hand', from: 42, to: 45, w: 430 },
    { at: '.side', pos: 'band-under', kind: 'tape', from: 46, to: 49, w: 245 },
    { at: '.pq', nth: 3, pos: 'edge-left', kind: 'edge', from: 50, to: 53 },
    { at: '.pq', nth: 3, pos: 'inside-top-right', kind: 'stamp', from: 54, to: 57, w: 290, label: 'No. 55', xr: 0.24 },
    { at: '.pq', nth: 3, pos: 'inside-top-right', kind: 'hand', from: 58, to: 62, w: 300, xr: 0.52 }
  ];

  var CSS = [
    ':root{',
    '  --lyr-ink:rgba(41,32,27,.52);',
    '  --lyr-lit:var(--burn,#7a1f2e);',
    '  --lyr-glow:rgba(122,31,46,.16);',
    '  --lyr-rule:rgba(41,32,27,.32);',
    '  --lyr-tape:rgba(203,182,142,.92);',
    '  --lyr-tape-ink:rgba(48,36,22,.74);',
    '  --lyr-tape-lit:#7d1f30;',
    '}',
    ':root[data-theme="night"]{',
    '  --lyr-ink:rgba(243,236,223,.56);',
    '  --lyr-glow:rgba(217,120,138,.3);',
    '  --lyr-rule:rgba(243,236,223,.34);',
    '  --lyr-tape:rgba(214,197,157,.92);',
    '  --lyr-tape-ink:rgba(42,32,20,.8);',
    '  --lyr-tape-lit:#6f1b29;',
    '}',
    '.lyr{position:absolute;z-index:1;pointer-events:none;color:var(--lyr-ink);text-align:left;',
    '  font-family:var(--serif);transform:rotate(var(--tilt,0deg));transform-origin:0 100%;}',
    '.lyr-line{display:block;font:italic 400 clamp(.95rem,1.05vw,1.2rem)/1.34 var(--serif);',
    '  letter-spacing:.004em;opacity:0;transform:translateY(6px);',
    '  transition:color .6s ease,text-shadow .6s ease,opacity .65s ease,transform .7s cubic-bezier(.16,1,.3,1);}',
    '.lyr.is-in .lyr-line{opacity:1;transform:none;}',
    'html.lyr-reveal .lyr.is-in .lyr-line:not(.is-printed){opacity:0;transform:translateY(6px);}',
    '.lyr-line.is-lit{color:var(--lyr-lit);text-shadow:0 0 14px var(--lyr-glow);}',
    '.lyr-tag{display:block;font:500 .54rem/1.2 var(--sans);font-style:normal;letter-spacing:.2em;',
    '  text-transform:uppercase;color:var(--lyr-ink);opacity:.75;margin-bottom:.4rem;}',
    '.lyr--tape{background:var(--lyr-tape);color:var(--lyr-tape-ink);padding:.55rem .8rem .5rem;',
    '  box-shadow:0 1px 0 rgba(40,28,12,.16),0 2px 7px rgba(0,0,0,.13);}',
    '.lyr--tape .lyr-tag{color:var(--lyr-tape-ink);opacity:.8;}',
    '.lyr--tape .lyr-line.is-lit{color:var(--lyr-tape-lit);text-shadow:none;}',
    '.lyr--stamp{border:1px solid var(--lyr-rule);padding:.55rem .85rem .5rem;}',
    '.lyr--hand .lyr-rule{display:block;width:100%;height:6px;margin-top:.4rem;color:inherit;opacity:.5;}',
    '.lyr--hand .lyr-rule path{stroke:currentColor;stroke-width:1;fill:none;}',
    '.lyr--edge{writing-mode:vertical-rl;text-orientation:mixed;transform:none;transform-origin:center;}',
    '.lyr--edge.lyr--up{transform:rotate(180deg);transform-origin:center;}',
    '.lyr--edge.lyr--flat{writing-mode:horizontal-tb;transform:rotate(var(--tilt,0deg));}',
    '.lyr--edge .lyr-line{font-size:1.04rem;line-height:1.5;margin-left:.5em;}',
    '.lyr--edge .lyr-tag{margin-bottom:0;margin-left:.6rem;opacity:.62;}',
    '@media (max-width:600px){',
    '  .lyr-line{font-size:.8rem;line-height:1.34;}',
    '  .lyr-tag{font-size:.5rem;margin-bottom:.28rem;}',
    '  .lyr--edge{writing-mode:horizontal-tb;transform:rotate(var(--tilt,0deg));}',
    '  .lyr--edge .lyr-line{font-size:.8rem;line-height:1.34;margin-left:0;}',
    '  .lyr--tape{padding:.34rem .5rem .3rem;}',
    '  .lyr--stamp{padding:.32rem .5rem .28rem;}',
    '  .lyr--hand .lyr-rule{height:5px;margin-top:.28rem;}',
    '}',
    '@media (prefers-reduced-motion:reduce){',
    '  .lyr-line{transition:color .01ms linear,opacity .01ms linear;transform:none !important;}',
    '}',
    '/* used for one instant while measuring: the page\'s paste-in offsets would',
    '   otherwise make the open spaces look bigger than they end up being */',
    'html.lyr-measuring .reveal,html.lyr-measuring .art,html.lyr-measuring .sec-top,html.lyr-measuring h1 .ln > span{transform:none !important;}'
  ].join('\n');

  var PROTECT = [
    '.plate', '.art', '.copy', '.ledger', '.side', '.stage-wrap',
    '.reveal-all', '.count', '.cap-big', '#asciiJellyfish',
    '.mast', '#jellyfishDialogue', '#jellyfishIntro', '.segs', '.hero-top', '.lede'
  ];

  /* these are text: protect the lines of type, not the whole column they sit in */
  var TEXT_PROTECT = [
    '.pq-t', '.pq-c', '.sec-top', 'h1', 'h2', 'h3', 'footer .big', 'footer .row2', 'figcaption.cap'
  ];

  var doc = document;

  function px(v) { return Math.round(v) + 'px'; }

  function pageRect(el) {
    var r = el.getBoundingClientRect();
    var sx = window.pageXOffset || doc.documentElement.scrollLeft || 0;
    var sy = window.pageYOffset || doc.documentElement.scrollTop || 0;
    return { l: r.left + sx, t: r.top + sy, r: r.right + sx, b: r.bottom + sy, w: r.width, h: r.height };
  }

  function tilt(seed) {
    var v = (seed * 37 + 11) % 200 / 200;          /* always the same for a given line */
    return (v * 4 - 2).toFixed(2);
  }

  function makeRule() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'lyr-rule');
    svg.setAttribute('viewBox', '0 0 200 6');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    var path = doc.createElementNS(ns, 'path');
    path.setAttribute('d', 'M1 3.2 C 26 1.4, 48 4.6, 74 3.1 S 118 1.6, 142 3.8 S 178 4.4, 199 2.6');
    svg.appendChild(path);
    return svg;
  }

  var clusters = [];

  function build() {
    var style = doc.createElement('style');
    style.id = 'lyrics-margins-style';
    style.textContent = CSS;
    (doc.head || doc.documentElement).appendChild(style);

    if (MODE === 'reveal') doc.documentElement.classList.add('lyr-reveal');

    PLACEMENTS.forEach(function (p, ci) {
      var found = doc.querySelectorAll(p.at);
      var anchor = found[p.nth || 0];
      if (!anchor) return;                        /* a missing target is skipped quietly */
      if (p.from > p.to || !LYRICS[p.from]) return;

      var el = doc.createElement('div');
      el.className = 'lyr lyr--' + p.kind +
        ((p.pos === 'edge-left' || p.pos === 'gap-vertical') ? ' lyr--up' : '');
      el.style.setProperty('--tilt', tilt(ci) + 'deg');
      el.setAttribute('data-lyr', ci);

      if (p.label) {
        var tag = doc.createElement('span');
        tag.className = 'lyr-tag';
        tag.textContent = p.label;
        el.appendChild(tag);
      }

      var lines = [];
      for (var i = p.from; i <= p.to; i++) {
        var s = doc.createElement('span');
        s.className = 'lyr-line';
        s.setAttribute('role', 'note');
        s.setAttribute('lang', 'en');
        s.textContent = LYRICS[i] ? LYRICS[i].text : '';
        el.appendChild(s);
        lines.push(s);
      }

      if (p.kind === 'hand') el.appendChild(makeRule());

      if (getComputedStyle(anchor).position === 'static') anchor.style.position = 'relative';
      anchor.appendChild(el);

      clusters.push({ el: el, anchor: anchor, p: p, ci: ci, lines: lines, from: p.from, to: p.to });
    });
  }

  function addBox(out, r, pad) {
    if (!r.width || !r.height) return;
    out.push({
      l: r.left + (window.pageXOffset || 0) - pad,
      t: r.top + (window.pageYOffset || 0) - pad,
      r: r.right + (window.pageXOffset || 0) + pad,
      b: r.bottom + (window.pageYOffset || 0) + pad
    });
  }

  function protectedRects() {
    var out = [], i, j, els, el, rects;
    PROTECT.forEach(function (sel) {
      els = doc.querySelectorAll(sel);
      for (i = 0; i < els.length; i++) {
        el = els[i];
        if (el.closest('.lyr')) continue;
        addBox(out, el.getBoundingClientRect(), 4);
      }
    });
    TEXT_PROTECT.forEach(function (sel) {
      els = doc.querySelectorAll(sel);
      for (i = 0; i < els.length; i++) {
        el = els[i];
        if (el.closest('.lyr')) continue;
        rects = textRects(el);
        if (!rects.length) { addBox(out, el.getBoundingClientRect(), 4); continue; }
        for (j = 0; j < rects.length; j++) addBox(out, rects[j], 4);
      }
    });
    return out;
  }

  function textRects(el) {
    var out = [];
    if (!doc.createRange) return out;
    var walker = doc.createTreeWalker(el, 4 /* TEXT_NODE */, null, false);
    var node, range;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.replace(/\s+/g, '')) continue;
      try {
        range = doc.createRange();
        range.selectNodeContents(node);
        var list = range.getClientRects();
        for (var i = 0; i < list.length; i++) {
          if (list[i].width > 4 && list[i].height > 4) out.push(list[i]);
        }
      } catch (e) { /* nothing to measure */ }
    }
    return out;
  }

  function hits(box, a, b) {
    for (var i = 0; i < a.length; i++) {
      if (box.l < a[i].r && box.r > a[i].l && box.t < a[i].b && box.b > a[i].t) return true;
    }
    if (b) {
      for (var j = 0; j < b.length; j++) {
        if (box.l < b[j].r && box.r > b[j].l && box.t < b[j].b && box.b > b[j].t) return true;
      }
    }
    return false;
  }

  var SHIFTS = [0, 16, 32, 48, 64, 80, 96, 120, 144, 168, 196, 228, -16, -32, -48, -64, -84, -104];
  var SHIFTS_NARROW = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 224, 248, 272, 296, 320, 348, 376, 404, 436, 468, 500, 540, 580, 620, 668, 716, 764, 820, 880, -20, -40, -60, -80, -100];

  function tryPlace(c, pos, prot, placed, shifts) {
    var p = c.p, el = c.el, VW = window.innerWidth;
    var a = pageRect(c.anchor);
    var vertical = (pos === 'edge-left' || pos === 'edge-right' || pos === 'gap-vertical');
    var ew, eh, x, y;

    el.style.display = '';
    el.style.width = '';
    el.style.maxWidth = '';
    el.classList.toggle('lyr--flat', !vertical);
    var cap = Math.min(p.w || 360, VW - 24);
    if (vertical) el.style.maxWidth = px(p.w || 120);
    else el.style.width = px(cap);

    ew = el.offsetWidth;
    eh = el.offsetHeight;
    x = a.l;
    y = a.b + (VW <= 600 ? 28 : 18);

    if (vertical) {
      if (pos === 'gap-vertical') {
        var photo = c.anchor.querySelector('.photo');
        var copy = c.anchor.querySelector('.copy');
        if (!photo || !copy) return false;
        var pr = pageRect(photo), cr = pageRect(copy);
        var g0, g1;
        if (cr.r <= pr.l) { g0 = cr.r; g1 = pr.l; }
        else { g0 = pr.r; g1 = cr.l; }
        if (!(g1 - g0 >= ew)) return false;
        x = g0 + (g1 - g0 - ew) / 2;
        y = a.t + 30;
      } else if (pos === 'edge-left') {
        x = a.l + 6;
        y = a.t + 14;
      } else {
        x = a.r - ew - 6;
        y = a.t + 14;
      }
    } else if (pos === 'inside-top-right') {
      x = a.r - ew - 18;
      y = a.t + 16;
    } else if (pos === 'in-gap-right') {
      x = a.r + 16;
      y = a.t;
    } else if (pos === 'inside-bottom-left') {
      x = a.l + 6;
      y = a.b - eh - 24;
    } else if (pos === 'band-over') {
      x = a.l;
      y = a.t - eh - 18;
    } else {
      x = a.l;
      y = a.b + 18;
    }

    if (!ew || !eh || ew > VW - 12) return false;
    if (p.xr != null && VW > 600) x = Math.round(VW * p.xr);
    if (x < 6) x = 6;
    if (x + ew > VW - 6) x = VW - 6 - ew;

    for (var k = 0; k < shifts.length; k++) {
      var yy = Math.round(y + shifts[k]);
      if (yy < 4) continue;
      var box = { l: x - 3, t: yy - 3, r: x + ew + 3, b: yy + eh + 3 };
      if (hits(box, prot, placed)) continue;
      el.style.left = px(x - a.l);
      el.style.top = px(yy - a.t);
      el.style.visibility = '';
      el.style.display = '';
      placed.push({ l: box.l - 6, t: box.t - 6, r: box.r + 6, b: box.b + 6 });
      return true;
    }
    return false;
  }

  function layout() {
    if (!clusters.length) return;

    var mobile = window.innerWidth <= 600;
    var root = doc.documentElement;
    root.classList.add('lyr-measuring');
    void doc.body.offsetHeight;
    var prot = protectedRects();
    var placed = [];

    clusters.forEach(function (c) {
      c.el.style.display = '';
      c.el.style.visibility = 'hidden';
      c.el.style.left = '0px';
      c.el.style.top = '0px';
    });

    var shifts = mobile ? SHIFTS_NARROW : SHIFTS;
    clusters.forEach(function (c) {
      var want = mobile ? 'band-under' : c.p.pos;
      var done = tryPlace(c, want, prot, placed, shifts);
      if (!done && want !== 'band-under') done = tryPlace(c, 'band-under', prot, placed, shifts);
      if (!done && mobile) done = tryPlace(c, 'band-over', prot, placed, shifts);
      if (!done) c.el.style.display = 'none';
    });
    root.classList.remove('lyr-measuring');
  }

  /* ---------- the song ---------- */
  var audio = doc.getElementById('bgMusic');
  var active = -1, printed = -1;
  var byIndex = [];

  function mapLines() {
    byIndex = [];
    clusters.forEach(function (c) {
      for (var i = c.from; i <= c.to; i++) {
        if (!byIndex[i]) byIndex[i] = [];
        byIndex[i].push(c.lines[i - c.from]);
      }
    });
  }

  function findIndex(t) {
    var lo = 0, hi = LYRICS.length - 1, ans = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (LYRICS[mid].t <= t) { ans = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    return ans;
  }

  function eachIndex(i, fn) {
    if (i < 0 || !byIndex[i]) return;
    for (var j = 0; j < byIndex[i].length; j++) fn(byIndex[i][j]);
  }

  function printThrough(i) {
    if (MODE !== 'reveal' || i <= printed) return;
    for (var k = printed + 1; k <= i; k++) eachIndex(k, function (el) { el.classList.add('is-printed'); });
    printed = i;
  }

  function setActive(i) {
    if (i === active) return;
    eachIndex(active, function (el) { el.classList.remove('is-lit'); });
    active = i;
    eachIndex(i, function (el) { el.classList.add('is-lit'); });
    printThrough(i);
  }

  function rest() {
    eachIndex(active, function (el) { el.classList.remove('is-lit'); });
    active = -1;
  }

  function onTime() {
    if (!audio || audio.paused || audio.ended) return;
    setActive(findIndex(audio.currentTime));
  }

  if (audio) {
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('play', onTime);
    audio.addEventListener('seeked', onTime);
    audio.addEventListener('pause', rest);
    audio.addEventListener('ended', rest);
  }

  /* ---------- entrance: a line settles in once, when it is first seen ---------- */
  function observe() {
    if (!('IntersectionObserver' in window)) {
      clusters.forEach(function (c) { c.el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.05 });
    clusters.forEach(function (c) { io.observe(c.el); });
  }

  /* ---------- go ---------- */
  function start() {
    build();
    mapLines();
    observe();
    layout();
    setTimeout(layout, 500);
    window.addEventListener('load', layout);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(layout);
    var t = 0;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(layout, 200);
    }, { passive: true });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
