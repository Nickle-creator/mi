(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ------------------------------------------------------------------
     Pixel/dot-art fish schools — every creature is drawn as small
     filled squares on the canvas (no font, no fillText). Each species
     has its own silhouette, internal detail (stripes, spots, belly,
     fins, tail) and a flapping fin across the frame cycle.
  ------------------------------------------------------------------- */

  /* colour palette indices: 0 = gold, 1 = teal (matches existing) */
  const NIGHT_COLORS = [[232, 199, 102], [145, 202, 209]];
  const PAPER_COLORS = [[41, 32, 27], [44, 74, 134]];

  /* a species: grid rows of chars, fin dots with flap, glow flag */
  /* char legend: . space, # body, s stripe, b belly, t tail,
     f fin, a accent (bright, non-eye), g glow core */
  const SPECIES = [
    { name:'minnow', paletteIndex:0, glow:false, speed:1.0,
      grid:['          t####          ','         tt#####         ','        ttt######        ','         tt#####         ','          t####          '],
      fins:[{x:6,y:-1}], finAmp:1 },
    { name:'sardine', paletteIndex:0, glow:false, speed:1.05,
      grid:['          t#####         ','         tt######        ','        tttsssss###      ','         tt######        ','          t#####         '],
      fins:[{x:6,y:-1}], finAmp:1 },
    { name:'goldfish', paletteIndex:0, glow:true, speed:0.85,
      grid:['            t######             ','           tt########           ','          ttt###bbb####         ','         tttt############       ','          ttt###bbb####         ','           tt########           ','            t######             ','               ttt              '],
      fins:[{x:7,y:-1},{x:8,y:-1},{x:9,y:1}], finAmp:2 },
    { name:'koi', paletteIndex:0, glow:true, speed:0.78,
      grid:['          t########          ','         tt##########       ','        ttt##ss##ss###      ','       tttt############     ','        ttt##ss##ss###      ','         tt##########       ','          t########          '],
      fins:[{x:6,y:-1},{x:7,y:-1},{x:8,y:1}], finAmp:2 },
    { name:'lanternfish', paletteIndex:1, glow:true, speed:0.9,
      grid:['                    a       ','                   aaa      ','                t########   ','               tt#########  ','              ttt########## ','               tt#########  ','                t########   '],
      fins:[{x:6,y:-1},{x:7,y:-1}], finAmp:1 },
    { name:'ribbonfish', paletteIndex:1, glow:false, speed:1.15,
      grid:[' ttt################################','tttt################################',' ttt################################'],
      fins:[{x:6,y:-1},{x:12,y:-1},{x:18,y:-1},{x:24,y:-1}], finAmp:1 },
    { name:'whale', paletteIndex:1, glow:true, speed:0.55,
      grid:['                t###########                ','               tt#############             ','              ttt###############           ','             tttt###############           ','              ttt###############           ','               tt#############             ','                t###########                ','                  ttt                      '],
      fins:[{x:9,y:-2},{x:11,y:-2}], finAmp:2 },
    { name:'shark', paletteIndex:1, glow:false, speed:1.2,
      grid:['                   t######                  ','                  tt#######                 ','                 ttt########                ',' tttttt####################                 ','                 ttt########                ','                  tt#######                 ','                   t######                  '],
      fins:[{x:4,y:-2},{x:5,y:-2}], finAmp:1 },
    { name:'manta', paletteIndex:1, glow:true, speed:0.7,
      grid:['              ################              ','            ####################            ','          ########################          ','        ############################        ','          ########################          ','            ####################            ','              ################              ','                   tttt                     '],
      fins:[{x:5,y:1},{x:22,y:1},{x:5,y:-1},{x:22,y:-1}], finAmp:2 },
    { name:'seahorse', paletteIndex:0, glow:true, speed:0.6,
      grid:['        ###         ','       #####        ','       ##           ','      ###           ','       ##           ','      ####          ','     ######         ','     ######         ','      ####          ','       ttt          '],
      fins:[{x:4,y:-1}], finAmp:1 },
    { name:'eel', paletteIndex:1, glow:true, speed:0.95,
      grid:[' ttt###########################','tttt#s#s#s#s#s#s#s#s#s#s#s####'],
      fins:[{x:5,y:-1},{x:11,y:-1},{x:17,y:-1},{x:23,y:-1}], finAmp:1 },
    { name:'octopus', paletteIndex:1, glow:true, speed:0.65,
      grid:['         ######         ','       ##########       ','      ############      ','      ##  ##  ##        ','      #    #    #       ','       #    #    #      '],
      fins:[{x:2,y:1},{x:9,y:1}], finAmp:1 },
    { name:'angelfish', paletteIndex:0, glow:true, speed:0.82,
      grid:['            t###            ','           tt#s##          ','          ttt#s###         ','         tttt#s####        ','        ttttt#s#####       ','         tttt#s####        ','          ttt#s###         ','           tt#s##          ','            t###            '],
      fins:[{x:4,y:-2},{x:4,y:2},{x:5,y:-2},{x:5,y:2}], finAmp:2 },
    { name:'pufferfish', paletteIndex:0, glow:false, speed:0.72,
      grid:['            t######            ','           tt########          ','          ttt###ss###          ','         tttt#########         ','          ttt###ss###          ','           tt########          ','            t######            ','             aaaa              '],
      fins:[{x:6,y:-1},{x:7,y:-1}], finAmp:1 }
  ];

  const GLOW_MODES = ['steady', 'pulse', 'flicker', 'sweep', 'neon'];

  const canvas = document.createElement('canvas');
  canvas.id = 'asciiFishSchool';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100vw', height: '100vh',
    zIndex: '1', pointerEvents: 'none', userSelect: 'none',
    overflow: 'hidden'
  });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) { canvas.remove(); return; }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const random = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  let width = 0, height = 0;
  let schools = [];
  let lastFrame = 0;
  let nextSchoolAt = performance.now() + random(800, 1600);
  let lastScareAt = 0;
  let frameHandle = 0;
  let canvasHasInk = false;
  const frameInterval = 1000 / 30;
  const jellyReactionRange = 170;
  let paper = document.documentElement.dataset.theme === 'night' ? 0 : 1;
  let textRects = [], lastTextScan = -Infinity;

  const debug = /[?&]fishdebug(?:=|&|$)/.test(location.search);
  if (debug) {
    window.__asciiFish = {
      count: () => schools.reduce((n, s) => n + s.fishes.length, 0),
      schools: () => schools.length
    };
  }

  function colorForFish(fish) {
    const night = NIGHT_COLORS[fish.look.paletteIndex];
    const paperColor = PAPER_COLORS[fish.look.paletteIndex];
    const rgb = night.map((v, i) => Math.round(v + (paperColor[i] - v) * paper));
    return { rgb, css: 'rgb(' + rgb.join(',') + ')' };
  }

  function refreshTextRects(now) {
    if (now - lastTextScan < 240) return;
    if (!schools.length) return;
    lastTextScan = now;
    const next = [];
    const range = document.createRange();
    document.querySelectorAll('h1,h2,h3,h4,p,li,a,figcaption,blockquote,dt,dd,label,small,caption,td,th').forEach((el) => {
      if (el.closest('.mast') || !el.textContent.trim()) return;
      if (el.closest('.js .reveal:not(.in)')) return;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.1) return;
      range.selectNodeContents(el);
      for (const rect of range.getClientRects()) {
        if (rect.width > 0 && rect.height > 0) next.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
      }
    });
    textRects = next;
  }

  function overlapsText(left, top, right, bottom) {
    return textRects.some((r) => left < r.right && right > r.left && top < r.bottom && bottom > r.top);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    canvasHasInk = false;
  }
  window.addEventListener('resize', resize, { passive: true });
  resize();

  function shuffledSpecies() {
    return SPECIES.map((_, i) => i).sort(() => Math.random() - 0.5);
  }

  function rollSize() {
    return Math.exp(random(Math.log(0.7), Math.log(2.4)));
  }

  function rollLook(size, paletteIndex) {
    const mode = pick(GLOW_MODES);
    return {
      paletteIndex,
      sat: random(72, 100),
      baseL: mode === 'neon' ? random(70, 82) : random(56, 74),
      glowMode: mode,
      glowBlur: 0,
      glowAlpha: random(0.55, 1),
      glowSpeed: random(1.6, 5.5),
      glowDepth: random(0.35, 1),
      bodyAlpha: random(0.62, 1) * (size > 1.5 ? 0.88 : 1)
    };
  }

  function gridDims(sp) {
    let w = 0, h = sp.grid.length;
    for (let r of sp.grid) if (r.length > w) w = r.length;
    return { w, h };
  }

  function spawnGroup(now, count) {
    const direction = Math.random() < 0.5 ? 1 : -1;
    const accentFish = Math.floor(Math.random() * count);
    const speciesOrder = shuffledSpecies();
    const lane = random(Math.max(110, height * 0.14), Math.max(160, height * 0.86));
    const spread = random(19, 34);
    const baseSpeed = random(650, 1040);
    const school = { fishes: [], direction, startleSent: false };
    for (let i = 0; i < count; i++) {
      const sp = SPECIES[speciesOrder[i % SPECIES.length]];
      const size = rollSize();
      const delay = i * random(0.035, 0.105);
      const x = direction > 0
        ? -random(44, 120) - i * 24 * size
        : width + random(44, 120) + i * 24 * size;
      const speed = baseSpeed * random(0.87, 1.16) * (1.12 - 0.22 * clamp((size - 0.5) / 1.5, 0, 1)) * sp.speed;
      const dims = gridDims(sp);
      const dot = Math.max(2, Math.round(3 * size));
      school.fishes.push({
        species: sp, direction, size, speed, dot,
        look: rollLook(size, i === accentFish ? 1 : 0),
        x, y: lane + (i - (count - 1) / 2) * spread + random(-9, 9),
        phase: random(0, Math.PI * 2),
        seed: random(0, 100),
        bornAt: now + delay * 1000,
        cols: dims.w, rows: dims.h,
        width: dims.w * dot
      });
    }
    schools.push(school);
    nextSchoolAt = now + random(2200, 3700);
  }

  function jellyCenter() {
    const root = document.getElementById('asciiJellyfish');
    if (!root) return null;
    const rect = root.getBoundingClientRect();
    return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.31 };
  }

  function glowAt(look, age, col, cols) {
    const t = age * look.glowSpeed;
    switch (look.glowMode) {
      case 'pulse': {
        const p = 0.5 + 0.5 * Math.sin(t);
        return { lift: (p - 0.5) * 0.5 * look.glowDepth, alpha: 0.7 + 0.3 * p };
      }
      case 'flicker': {
        const f = Math.sin(t * 3.1 + col * 1.9) * Math.sin(t * 1.7 + col * 0.6);
        const on = f > 0.15 ? 1 : 0.2;
        return { lift: (on - 0.5) * 0.4 * look.glowDepth, alpha: 0.65 + 0.35 * on };
      }
      case 'sweep': {
        const head = ((t * 0.28) % 1.6) * (cols + 2) - 1;
        const d = Math.abs(col - head);
        const band = Math.exp(-d * d / 2.2);
        return { lift: band * 0.35 * look.glowDepth, alpha: 0.6 + 0.4 * band };
      }
      case 'neon':
        return { lift: 0.12 + 0.06 * Math.sin(t * 0.6), alpha: 1 };
      default:
        return { lift: 0, alpha: 0.9 };
    }
  }

  function frameIndex(fish, now) {
    const age = (now - fish.bornAt) * 0.001;
    // 2 fin positions, beat ~6 Hz
    return Math.floor(age * 6 + fish.seed) & 1;
  }

  function drawFish(fish, now) {
    if (now < fish.bornAt) return;
    const look = fish.look;
    const sp = fish.species;
    const age = (now - fish.bornAt) * 0.001;
    const swimY = fish.y + Math.sin(age * 8.8 + fish.phase) * 4.5 * fish.size;
    const tilt = Math.sin(age * 5.4 + fish.phase) * 0.045;
    const color = colorForFish(fish);
    const dot = fish.dot;
    const cols = fish.cols, rows = fish.rows;
    const fi = frameIndex(fish, now);
    const tailWag = Math.round(Math.sin(age * 9 + fish.phase) * dot * 0.6);

    const boxTop = swimY - (rows * dot) / 2 - 4;
    const boxBottom = swimY + (rows * dot) / 2 + 4;
    const boxLeft = fish.x - (cols * dot) / 2 - 4;
    const boxRight = fish.x + (cols * dot) / 2 + 4;
    const overText = overlapsText(boxLeft, boxTop, boxRight, boxBottom);

    ctx.save();
    ctx.translate(fish.x, swimY);
    if (fish.direction < 0) ctx.scale(-1, 1);
    ctx.rotate(tilt);

    // body dots
    for (let r = 0; r < rows; r++) {
      const row = sp.grid[r] || '';
      for (let c = 0; c < cols; c++) {
        const ch = c < row.length ? row[c] : '.';
        if (ch === '.' || ch === ' ') continue;
        const phase = cols > 1 ? c / (cols - 1) : 0.5;
        const g = glowAt(look, age, c, cols);
        const shimmer = 5 * Math.sin(age * 4 + c * 0.7 + r);
        const nightL = clamp(look.baseL + shimmer + g.lift * 45, 40, 94) * 0.86;
        const paperL = clamp(nightL * 0.52, 20, 44);
        const brightness = (nightL / 60) + (paperL / 30 - nightL / 60) * paper;

        let typeMul = 1;
        let lightBoost = 0;
        if (ch === 's') typeMul = 0.75;
        else if (ch === 'b') typeMul = 1.12;
        else if (ch === 't') typeMul = 0.9;
        else if (ch === 'a' || ch === 'g') { typeMul = 1.3; lightBoost = 25; }

        const alphaBase = look.bodyAlpha * g.alpha * typeMul;
        let alpha = clamp((alphaBase + 0.2 * paper) * brightness, 0.2, 1);
        if (overText) alpha *= 0.35;
        if (sp.glow && (ch === 'a' || ch === 'g')) alpha = clamp(alpha * 1.15, 0.2, 1);

        const L = clamp(look.baseL + (ch === 'a' || ch === 'g' ? lightBoost : 0) + shimmer * 0.3, 30, 96);
        const rgb = color.rgb.map((v) => clamp(Math.round(v * (0.7 + 0.3 * (L / 80))), 0, 255));

        ctx.fillStyle = 'rgb(' + rgb.join(',') + ')';
        ctx.globalAlpha = alpha;
        const px = Math.round((c - cols / 2) * dot) + (ch === 't' ? tailWag : 0);
        const py = Math.round((r - rows / 2) * dot);
        ctx.fillRect(px, py, dot, dot);

        // glow species: a couple of brighter dots for core (no shadowBlur)
        if (sp.glow && (ch === 'g' || ch === 'a')) {
          ctx.globalAlpha = clamp(alpha * 0.6, 0.1, 0.9);
          ctx.fillRect(px - 1, py - 1, dot + 2, dot + 2);
        }
      }
    }

    // fins: flap between positions
    const flap = fi === 0 ? -fish.dot : fish.dot; // vertical shift
    for (const fd of sp.fins) {
      const phase = cols > 1 ? fd.x / (cols - 1) : 0.5;
      const g = glowAt(look, age, fd.x, cols);
      const shimmer = 5 * Math.sin(age * 4 + fd.x * 0.7);
      const nightL = clamp(look.baseL + shimmer + g.lift * 45, 40, 94) * 0.86;
      const paperL = clamp(nightL * 0.52, 20, 44);
      const brightness = (nightL / 60) + (paperL / 30 - nightL / 60) * paper;
      let alpha = clamp((look.bodyAlpha * g.alpha * 0.85 + 0.2 * paper) * brightness, 0.15, 0.9);
      if (overText) alpha *= 0.35;
      const rgb = color.rgb.map((v) => clamp(Math.round(v * 0.9), 0, 255));
      ctx.fillStyle = 'rgb(' + rgb.join(',') + ')';
      ctx.globalAlpha = alpha;
      const px = Math.round((fd.x - cols / 2) * dot);
      const py = Math.round((fd.y - rows / 2) * dot + flap);
      ctx.fillRect(px, py, dot, dot);
    }

    ctx.restore();
  }

  function frameRateSeed(seed) { return 95 + (seed % 5) * 20; }

  function animate(now) {
    frameHandle = 0;
    if (document.hidden) {
      lastFrame = 0;
      frameHandle = requestAnimationFrame(animate);
      return;
    }
    if (lastFrame && now - lastFrame < frameInterval) {
      frameHandle = requestAnimationFrame(animate);
      return;
    }
    const dt = lastFrame ? Math.min(0.05, (now - lastFrame) * 0.001) : 0.016;
    lastFrame = now;
    const paperTarget = document.documentElement.dataset.theme === 'night' ? 0 : 1;
    paper += (paperTarget - paper) * Math.min(1, dt * 4);
    if (Math.abs(paperTarget - paper) < 0.005) paper = paperTarget;
    if (now >= nextSchoolAt && schools.reduce((n, s) => n + s.fishes.length, 0) < 24) {
      const r = Math.random();
      const count = r < 0.3 ? 1 : (r < 0.6 ? 2 : (3 + Math.floor(Math.random() * 3)));
      spawnGroup(now, count);
    }

    if (schools.length || canvasHasInk) ctx.clearRect(0, 0, width, height);
    let drewFish = false;
    if (schools.length) refreshTextRects(now);
    const jelly = jellyCenter();
    for (let s = schools.length - 1; s >= 0; s--) {
      const school = schools[s];
      for (let i = school.fishes.length - 1; i >= 0; i--) {
        const fish = school.fishes[i];
        if (now < fish.bornAt) continue;
        fish.x += fish.direction * fish.speed * dt;
        const centerX = fish.x + fish.direction * fish.width * 0.5;
        const centerY = fish.y + Math.sin((now - fish.bornAt) * 0.0088 + fish.phase) * 4.5;

        if (jelly && !school.startleSent && now - lastScareAt > 1250 &&
            Math.hypot(jelly.x - centerX, jelly.y - centerY) < jellyReactionRange) {
          school.startleSent = true;
          lastScareAt = now;
          window.dispatchEvent(new CustomEvent('ascii-fish-rush', {
            detail: { x: centerX, y: centerY, direction: fish.direction, speed: fish.speed }
          }));
        }

        drawFish(fish, now);
        drewFish = true;
        const offscreen = fish.direction > 0 ? fish.x > width + fish.width + 90 : fish.x < -fish.width - 90;
        if (offscreen) school.fishes.splice(i, 1);
      }
      if (!school.fishes.length) schools.splice(s, 1);
    }

    canvasHasInk = drewFish;
    if (!frameHandle) frameHandle = requestAnimationFrame(animate);
  }

  frameHandle = requestAnimationFrame(animate);
})();