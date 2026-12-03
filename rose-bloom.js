/*
  Header rose vine
  ----------------
  Transparent dot/pixel art only: no panel, vignette, or dark backing.
  Scroll reveals a living S-curve that climbs, loops, and curls around the header.
*/
(function () {
  if (window.__roseBloomLoaded) return;
  window.__roseBloomLoaded = true;

  var canvas = document.createElement('canvas');
  canvas.className = 'rose-vine';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dpr = 1, width = 1, height = 1, target = 0, shown = -1, tick = 0, raf = 0;
  var DOTS = ['.', ':', '+', '*', '0', '•'];
  var ROSE = ['#3b0714', '#5b0b1c', '#751329', '#941b35', '#ad2744'];
  var STEM = ['#102219', '#193322', '#24482d', '#315c39'];

  function resize() {
    var rect = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    render(shown < 0 ? target : shown);
  }

  function scrollProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
  }

  function smooth(a, b, x) {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  }

  function dot(x, y, color, strength, phase, glyph) {
    var shimmer = reduced ? 0 : Math.sin(tick * 0.055 + phase) * 0.13;
    ctx.globalAlpha = Math.max(0.34, Math.min(1, strength + shimmer));
    ctx.fillStyle = color;
    ctx.fillText(glyph || DOTS[(Math.floor(phase * 9) + tick) % DOTS.length], x, y);
  }

  /* The stem is sampled as a continuous S-curve with two deliberate curls. */
  function stemPoint(t) {
    var x = t * width;
    var y = height * 0.68;
    y -= Math.sin(t * Math.PI * 2.15 - 0.25) * height * 0.19;
    y -= Math.sin(t * Math.PI * 5.1 + 0.7) * height * 0.055;
    if (t < 0.16) {
      var u = t / 0.16;
      x += Math.sin(u * Math.PI * 1.2) * 25 * (1 - u);
      y -= smooth(0, 1, u) * height * 0.18;
    }
    if (t > 0.72) {
      var v = (t - 0.72) / 0.28;
      x -= Math.sin(v * Math.PI * 1.35) * 34 * v;
      y -= Math.sin(v * Math.PI) * height * 0.19;
    }
    return { x: x, y: y };
  }

  function drawStem(end) {
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = STEM[1];
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    for (var i = 0; i <= 150 * end; i++) {
      var p = stemPoint(i / 150);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    /* A broken pixel highlight gives the stem a hand-drawn dot-art edge. */
    for (var j = 0; j < 150 * end; j += 3) {
      var q = stemPoint(j / 150);
      dot(q.x, q.y - 1, STEM[(j / 3) % 3], 0.45, j * 0.18, j % 6 ? '.' : ':');
    }
  }

  function drawLeaf(x, y, side, scale, phase) {
    for (var i = 0; i < 8; i++) {
      var u = i / 7;
      var bend = Math.sin(u * Math.PI) * 2.2;
      dot(x + side * u * 15 * scale, y - u * 7 * scale - bend, STEM[(i + Math.floor(phase)) % STEM.length], 0.62 + u * 0.2, phase + i * 0.4, i % 3 ? '.' : '+');
    }
    dot(x + side * 8 * scale, y - 3 * scale, STEM[3], 0.78, phase + 2, '·');
  }

  function drawRose(x, y, scale, phase, bloom) {
    var open = smooth(0.08, 0.95, bloom);
    var petals = 18;
    for (var i = 0; i < petals; i++) {
      var a = i / petals * Math.PI * 2;
      var ring = i % 3;
      var radius = (3.2 + ring * 2.4) * scale * (0.45 + open * 0.62);
      var px = x + Math.cos(a + Math.sin(phase) * 0.04) * radius;
      var py = y + Math.sin(a) * radius * 0.65;
      dot(px, py, ROSE[(i + ring) % ROSE.length], 0.62 + open * 0.35, phase + i * 0.21, i % 4 === 0 ? '0' : i % 3 === 0 ? '*' : '.');
    }
    dot(x, y, '#c13a55', 0.9, phase + 2.4, open > 0.5 ? '0' : '+');
    if (open > 0.72) {
      dot(x - 4 * scale, y + 2 * scale, ROSE[1], 0.7, phase + 3.5, ':');
      dot(x + 4 * scale, y - 2 * scale, ROSE[3], 0.7, phase + 4.1, '*');
    }
  }

  function drawBranch(t, side, phase, end) {
    if (t > end + 0.035) return;
    var p = stemPoint(t);
    var length = 16 + (phase % 3) * 6;
    var rise = 12 + (phase % 2) * 8;
    var tipX = p.x + side * length;
    var tipY = p.y - rise;
    ctx.strokeStyle = STEM[(phase + 1) % STEM.length];
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + side * length * 0.25, p.y - rise * 0.25, tipX, tipY);
    ctx.stroke();
    drawLeaf(tipX, tipY, side * -1, 0.72 + (phase % 2) * 0.12, phase + 2.7);
    if (phase % 3 === 0) drawRose(tipX + side * 2, tipY - 4, 0.7 + (phase % 2) * 0.1, phase * 0.8, smooth(t - 0.04, t + 0.12, end));
  }

  function render(p) {
    ctx.clearRect(0, 0, width, height);
    var end = Math.max(0.045, p);
    drawStem(end);

    var branchCount = Math.ceil(end * 18);
    for (var i = 0; i < branchCount; i++) {
      var t = 0.035 + i / 18;
      drawBranch(t, i % 2 ? -1 : 1, i, end);
    }

    /* Hero blooms mark the two curls and the moving growth front. */
    var blooms = [0.1, 0.35, 0.58, 0.78, 0.94];
    for (var b = 0; b < blooms.length; b++) {
      if (blooms[b] > end + 0.02) continue;
      var bp = stemPoint(blooms[b]);
      var bloom = smooth(blooms[b] - 0.08, blooms[b] + 0.12, end);
      drawRose(bp.x, bp.y - 10 - (b % 2) * 5, b === 2 ? 1.05 : 0.82, b * 1.3, bloom);
    }
    ctx.globalAlpha = 1;
  }

  function wake() {
    target = scrollProgress();
    if (!raf) raf = window.requestAnimationFrame(loop);
  }

  function loop() {
    raf = 0;
    if (shown < 0) shown = target;
    else if (reduced) shown = target;
    else shown += (target - shown) * 0.105;
    tick++;
    render(shown);
    if (Math.abs(target - shown) > 0.0015 || !reduced) raf = window.requestAnimationFrame(loop);
  }

  var style = document.createElement('style');
  style.textContent = '.mast .progress{display:none!important}.rose-vine{position:fixed;left:0;top:calc(var(--bar) - 5px);z-index:59;width:100vw;height:78px;pointer-events:none;user-select:none;background:transparent;overflow:visible}@media(max-width:520px){.rose-vine{height:70px;top:calc(var(--bar) - 3px)}}';
  document.head.appendChild(style);
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
  resize();
  wake();
})();
