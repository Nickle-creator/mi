/* The quote words now live in content/site-text.js, under the QUOTES banner.
   Each quote appears between two sections of the page, in order. "lines" is
   one string per line. "credit" is the small text underneath (leave "" for
   none). The words below are only the fallback if a key is missing; the
   number of quotes needs to match the slots in home.html
   (4 slots: before mwah., before reasons, before snapshots, before the footer). */
(function () {
  var T = window.siteText || function (key, fallback) { return fallback; };
  window.QUOTES = [
    { lines: [T("quote_1_line_1", "O my Luve is like a red, red rose"), T("quote_1_line_2", "That’s newly sprung in June;")],
      credit: T("quote_1_credit", "Robert Burns — A Red, Red Rose") },
    { lines: [T("quote_2_line_1", "I love thee with the breath,"), T("quote_2_line_2", "Smiles, tears, of all my life!")],
      credit: T("quote_2_credit", "Elizabeth Barrett Browning — Sonnet 43") },
    { lines: [T("quote_3_line_1", "For thy sweet love remembered such wealth brings"), T("quote_3_line_2", "That then I scorn to change my state with kings.")],
      credit: T("quote_3_credit", "William Shakespeare — Sonnet 29") },
    { lines: [T("quote_4_line_1", "Love is not love"), T("quote_4_line_2", "Which alters when it alteration finds,")],
      credit: T("quote_4_credit", "William Shakespeare — Sonnet 116") }
  ];
})();
(function(){
  (window.QUOTES || []).forEach(function(q, i){
    var a = document.querySelector('[data-quote="' + i + '"]'); if(!a) return;
    var w = document.createElement('div'); w.className = 'wrap';
    var p = document.createElement('p'); p.className = 'pq-t reveal';
    q.lines.forEach(function(l){ var s = document.createElement('span'); s.textContent = l; p.appendChild(s); });
    w.appendChild(p);
    if(q.credit){ var c = document.createElement('p'); c.className = 'pq-c reveal'; c.textContent = q.credit; w.appendChild(c); }
    a.setAttribute('aria-label', q.credit || 'Quote'); a.appendChild(w);
  });
})();
