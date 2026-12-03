/* Top-header rose vine: transparent dot/pixel art that grows sideways with scroll. */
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
  var dpr = 1, width = 0, height = 0, progress = 0, shown = -1, tick = 0, raf = 0;
  var RED = ['#3b0714', '#5b0b1c', '#781329', '#991d38'];
  var GREEN = ['#12251a', '#1b3825', '#294d31', '#37633d'];
  var DOTS = ['.', ':', '+', '*', '0', '•'];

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
    draw(progress, tick);
  }

  function scrollProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
  }

  function dot(x, y, color, size, phase) {
    var pulse = reduced ? 0 : Math.sin(tick * 0.075 + phase) * 0.18;
    ctx.fillStyle = color;
    ctx.globalAlpha = Math.max(0.42, Math.min(1, size + pulse));
    ctx.fillText(DOTS[(Math.floor(phase * 7) + tick) % DOTS.length], x, y);
  }

  function curve(t) {
    return height * 0.72 - Math.sin(t * 2.4) * 4 - t * height * 0.05;
  }

  function drawRose(x, y, scale, alpha, phase) {
    var petals = 13;
    for (var i = 0; i < petals; i++) {
      var a = (i / petals) * Math.PI * 2;
      var radius = (i % 2 ? 7 : 5) * scale;
      dot(x + Math.cos(a) * radius, y + Math.sin(a) * radius * 0.72, RED[i % RED.length], 0.68 + alpha * 0.3, phase + i * 0.3);
    }
    dot(x, y, '#b72b48', 1, phase + 2.4);
    dot(x - 3 * scale, y + 2 * scale, '#8f1733', 0.85, phase + 3.1);
  }

  function drawLeaf(x, y, side, scale, phase) {
    for (var i = 0; i < 6; i++) {
      var u = i / 5;
      dot(x + side * u * 13 * scale, y - u * 5 * scale, GREEN[(i + Math.floor(phase)) % GREEN.length], 0.58 + u * 0.25, phase + i);
    }
  }

  function render(p) {
    ctx.clearRect(0, 0, width, height);
    if (width < 2) return;
    var reveal = Math.max(0.08, p);
    var end = width * reveal;
    var step = Math.max(24, Math.min(42, width / 24));
    var lastX = -step;

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = GREEN[1];
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    for (var x = 0; x <= end; x += 4) {
      var y = curve(x / Math.max(1, width));
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    for (var i = 0, x2 = step * 0.5; x2 < end + step * 0.25; i++, x2 += step) {
      var y2 = curve(x2 / Math.max(1, width));
      var branch = 15 + (i % 3) * 5;
      ctx.strokeStyle = GREEN[(i + 1) % GREEN.length];
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.quadraticCurveTo(x2 + (i % 2 ? -8 : 8), y2 - branch * 0.4, x2 + (i % 2 ? -13 : 13), y2 - branch);
      ctx.stroke();
      drawLeaf(x2 + (i % 2 ? -13 : 13), y2 - branch, i % 2 ? -1 : 1, 0.75, i + 1.7);
      if (i > 0 && i % 3 === 0) drawRose(x2 + (i % 2 ? -13 : 13), y2 - branch - 3, 0.75 + (i % 2) * 0.12, 1, i * 0.9);
      lastX = x2;
    }

    if (end > step * 0.5) drawRose(Math.min(end - 5, Math.max(18, lastX)), curve(Math.min(end - 5, Math.max(18, lastX)) / width) - 16, 0.88, 1, 0.5);
    ctx.globalAlpha = 1;
  }

  function wake() {
    progress = scrollProgress();
    if (!raf) raf = window.requestAnimationFrame(loop);
  }

  function loop(now) {
    raf = 0;
    var diff = progress - (shown < 0 ? 0 : shown);
    if (shown < 0 || reduced) shown = progress;
    else shown += diff * 0.12;
    tick++;
    render(shown);
    if (Math.abs(progress - shown) > 0.002 || !reduced) raf = window.requestAnimationFrame(loop);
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
