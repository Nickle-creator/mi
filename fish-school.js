(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ------------------------------------------------------------------
     Seven background fish for Jerry's page.

       minnow · sardine · goldfish · koi · lanternfish · ribbonfish · whale

     Bodies are drawn on Jerry's density ramp  " .,:;-=+*oxOX#%@",
     one bright eye glyph per fish and no faces. Over the top of that a
     slow band of colour runs nose to tail, so the same glyphs brighten
     into the accent tone and dim back as the wave passes; fins run a
     half beat behind. Two themes: warm gold/teal/slate/bone on near
     black, the same bodies in dark ink on cream.

     Schools of minnows and sardines with a goldfish or koi drifting
     through, pairs of lanternfish (the only ones that glow), a lone
     ribbonfish, and the whale cruising past now and then.
  ------------------------------------------------------------------ */

  const TAU = Math.PI * 2;
  const FIN = /[()<>\/\\|`'"]/;
  const EYE = /[oO@]/;
  const FONT_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  const PALETTE = {
    gold:  { night: [238, 202, 106], paper: [124, 94, 34] },
    amber: { night: [216, 156, 86],  paper: [146, 90, 40] },
    teal:  { night: [146, 204, 210], paper: [36, 88, 97] },
    slate: { night: [156, 174, 182], paper: [54, 66, 76] },
    bone:  { night: [222, 210, 188], paper: [48, 40, 32] },
    jade:  { night: [152, 200, 172], paper: [42, 88, 68] }
  };

  const NIGHT_LIGHT = [255, 247, 230];
  const NIGHT_DARK = [5, 7, 9];
  const PAPER_LIGHT = [239, 228, 210];
  const PAPER_DARK = [24, 18, 14];

  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function rgbCss(c) {
    return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')';
  }
  function shade(base, amount, theme) {
    const a = Math.min(1, Math.abs(amount));
    if (theme === 'night') {
      return amount >= 0 ? mix(base, NIGHT_LIGHT, a * 0.62) : mix(base, NIGHT_DARK, a * 0.68);
    }
    return amount >= 0 ? mix(base, PAPER_DARK, a * 0.55) : mix(base, PAPER_LIGHT, a * 0.7);
  }

  function ribbon(phase) {
    const rows = 5, cols = 20;
    const grid = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) row.push(' ');
      grid.push(row);
    }
    for (let x = 0; x < cols - 3; x++) {
      const r = Math.round(2 + Math.sin(x * 0.44 + phase) * 1.5);
      const prev = Math.round(2 + Math.sin((x - 1) * 0.44 + phase) * 1.5);
      grid[r][x] = x === 0 ? '<' : r > prev ? '/' : r < prev ? '\\' : (x % 3 === 0 ? '~' : '-');
    }
    const head = 2 + Math.round(Math.sin((cols - 3) * 0.44 + phase) * 1.5);
    grid[head][cols - 3] = 'o';
    grid[head][cols - 2] = '>';
    grid[head][cols - 4] = '-';
    grid[head - 1][cols - 6] = "'";
    grid[head + 1][cols - 8] = '.';
    return grid.map((row) => row.join(''));
  }

  const SPECIES = [
    {
      id: 'minnow', tone: 'teal', accent: 'bone',
      font: 12, size: [0.75, 1.3], speed: [44, 62],
      wave: { count: 1.2, speed: 2.1 }, glow: 0,
      patterns: ['plain', 'striped'],
      frames: [['<*>'], ['<*~'], ['~*>']]
    },
    {
      id: 'sardine', tone: 'slate', accent: 'bone',
      font: 14, size: [0.78, 1.15], speed: [48, 68],
      wave: { count: 1.7, speed: 2.3 }, glow: 0,
      patterns: ['plain', 'striped', 'belly'],
      frames: [
        ["   .,;o>", "<=-*X*X>", "  `-';-'"],
        ["   .,;o>", "<=-*X*X>", "  `-';:'"],
        ["   .,;o>", "<=-*X*X>", "  `--;:'"]
      ]
    },
    {
      id: 'goldfish', tone: 'amber', accent: 'gold',
      font: 16, size: [0.82, 1.2], speed: [28, 42],
      wave: { count: 1.4, speed: 1.9 }, glow: 0,
      patterns: ['plain', 'belly'],
      frames: [
        ["      .,;o;>.", "  <~-==*X*X*X>", "   `~~-:;:;''"],
        ["      .,;o;>.", "  <=-==*X*X*X>", "   `~-<:;:;''"],
        ["      .,;o;>.", "  <~-==*X*X*X>", "   `~~~:;:;''"]
      ]
    },
    {
      id: 'koi', tone: 'gold', accent: 'bone',
      font: 17.5, size: [0.9, 1.35], speed: [20, 30],
      wave: { count: 1.1, speed: 1.7 }, glow: 0,
      patterns: ['belly', 'spotted'],
      frames: [
        ["   .,:;o;,. ", " <=*X*X*X*X>", "  `-:;;:;-''"],
        ["   .,:;o;,. ", " <=*X*X*X*X>", "  `-:;;;:-''"],
        ["   .,:;o;,. ", " <=*X*X*X*X>", "  `-:;;:;--'"]
      ]
    },
    {
      id: 'lanternfish', tone: 'teal', accent: 'jade',
      font: 14, size: [0.8, 1.1], speed: [26, 38],
      wave: { count: 1.9, speed: 2.5 }, glow: 1,
      patterns: ['plain', 'spotted'],
      frames: [
        ["    .-o-.  ", "   /      ", " <=*X*X*X>", "   `-'-'-'"],
        ["    .-o-.  ", "   /      ", " <=*X*X*X>", "   `-'-'-'"],
        ["    ,-o-,  ", "   /      ", " <=*X*X*X>", "   `-'-'-'"]
      ]
    },
    {
      id: 'ribbonfish', tone: 'amber', accent: 'gold',
      font: 14.5, size: [0.85, 1.15], speed: [34, 48],
      wave: { count: 2.4, speed: 2.6 }, glow: 0,
      patterns: ['plain'],
      frames: [ribbon(0), ribbon(1.6), ribbon(3.2)]
    },
    {
      id: 'whale', tone: 'slate', accent: 'bone',
      font: 18, size: [1.35, 1.85], speed: [12, 18],
      wave: { count: 0.9, speed: 1.3 }, glow: 0.18,
      patterns: ['plain', 'belly'],
      frames: [
        ["           .,;:;o;.  ", "     .,:;=*X*X*X*X*=:.", " <==*X*X*X*X*=+;:;:;:X>", "     `-:;=*X*X*X*=;:' ", "           `-;:;:;'   "],
        ["           .,;:;o;.  ", "     .,:;=*X*X*X*X*=:.", " <==*X*X*X*X*=+;:;:;:X>", "     `-:;=*X*X*=;;:'  ", "           `-;:;:;'   "],
        ["          .,;:;o;.   ", "     .,:;=*X*X*X*X*=:.", " <==*X*X*X*X*=+;:;:;:X>", "     `-:;=*X*X*X*=;:' ", "           `-;:;:;'   "]
      ]
    }
  ];

  const BY_ID = {};
  SPECIES.forEach((sp, i) => {
    sp.index = i;
    sp.cols = Math.max.apply(null, sp.frames[0].map((row) => row.length));
    sp.lut = { body: [], fin: [], eye: '#fff' };
    BY_ID[sp.id] = sp;
  });

  /* ---- colour wave lookup tables, rebuilt as the theme eases -------- */

  const WAVE_STEPS = 16;
  let paper = document.documentElement.dataset.theme === 'night' ? 0 : 1;   // 0 night, 1 paper
  let lutPaper = -1;

  function buildLut(sp) {
    const tone = PALETTE[sp.tone];
    const accent = PALETTE[sp.accent];
    const nLo = shade(tone.night, -0.78, 'night');
    const nHi = shade(accent.night, 0.62, 'night');
    const pLo = shade(tone.paper, -0.78, 'paper');
    const pHi = shade(accent.paper, 0.62, 'paper');
    const nFinLo = shade(accent.night, -0.78, 'night');
    const nFinHi = shade(tone.night, 0.55, 'night');
    const pFinLo = shade(accent.paper, -0.78, 'paper');
    const pFinHi = shade(tone.paper, 0.55, 'paper');
    for (let i = 0; i < WAVE_STEPS; i++) {
      const s = i / (WAVE_STEPS - 1);
      sp.lut.body[i] = rgbCss(mix(mix(nLo, nHi, s), mix(pLo, pHi, s), paper));
      sp.lut.fin[i] = rgbCss(mix(mix(nFinLo, nFinHi, s), mix(pFinLo, pFinHi, s), paper));
    }
    sp.lut.eye = rgbCss(mix(mix(accent.night, NIGHT_LIGHT, 0.55), shade(accent.paper, 0.85, 'paper'), paper));
    sp.glowCss = rgbCss(mix(accent.night, accent.paper, paper));
  }

  function rebuildLuts() {
    if (Math.abs(lutPaper - paper) < 0.02) return;
    lutPaper = paper;
    SPECIES.forEach(buildLut);
  }

  /* ---- canvas ------------------------------------------------------- */

  const canvas = document.createElement('canvas');
  canvas.id = 'asciiFishSchool';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100vw', height: '100vh',
    zIndex: '1', pointerEvents: 'none', userSelect: 'none', overflow: 'hidden'
  });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) { canvas.remove(); return; }

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const random = (min, max) => min + Math.random() * (max - min);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  let width = 0, height = 0, dpr = 1;
  let maxFish = 40;
  let viewScale = 1;
  let schools = [];
  let bubbles = [];
  let queue = [];
  let encounters = 0;
  let nextSpawnAt = performance.now() + 350;
  let lastScareAt = 0;
  let lastFrame = 0;
  let frameHandle = 0;
  let canvasHasInk = false;
  let textRects = [];
  let lastTextScan = -Infinity;
  const frameInterval = 1000 / 30;
  const jellyReactionRange = 170;
  let scrollY = window.pageYOffset || 0;

  function countFish() {
    let n = 0;
    for (let i = 0; i < schools.length; i++) n += schools[i].fishes.length;
    return n;
  }

  function refreshTextRects(now) {
    if (now - lastTextScan < 240) return;
    lastTextScan = now;
    const next = [];
    if (scrollY > height * 1.5) { textRects = next; return; }
    const range = document.createRange();
    document.querySelectorAll('h1,h2,h3,h4,p,li,a,figcaption,blockquote,dt,dd,label,small,caption,td,th').forEach((el) => {
      if (el.closest('.mast') || !el.textContent.trim()) return;
      if (el.closest('.js .reveal:not(.in)')) return;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.1) return;
      range.selectNodeContents(el);
      const rects = range.getClientRects();
      for (let i = 0; i < rects.length; i++) {
        const rect = rects[i];
        if (rect.width > 0 && rect.height > 0) {
          next.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
        }
      }
    });
    textRects = next;
  }

  function overlapsText(left, top, right, bottom) {
    for (let i = 0; i < textRects.length; i++) {
      const rect = textRects[i];
      if (left < rect.right && right > rect.left && top < rect.bottom && bottom > rect.top) return true;
    }
    return false;
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvasHasInk = false;
    maxFish = width < 720 ? 18 : 40;
    viewScale = clamp(width / 1280, 0.68, 1.15);
    if (countFish() > maxFish) {
      // trim the extras rather than leaving the cap broken after a rotate
      let excess = countFish() - maxFish;
      for (let s = schools.length - 1; s >= 0 && excess > 0; s--) {
        while (schools[s].fishes.length && excess > 0) { schools[s].fishes.pop(); excess--; }
        if (!schools[s].fishes.length) schools.splice(s, 1);
      }
    }
  }
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', () => { scrollY = window.pageYOffset || 0; }, { passive: true });
  resize();

  function rollPattern(sp) { return pick(sp.patterns); }
  function rollSize(sp) { return random(sp.size[0], sp.size[1]); }
  function rollSpeed(sp, size) {
    // bigger fish are slower and sit further back
    return random(sp.speed[0], sp.speed[1]) * (1.2 - 0.28 * ((size - sp.size[0]) / (sp.size[1] - sp.size[0])));
  }

  function makeFish(sp, now, dir, x, baseY, size, depth, yOffset) {
    const personality = Math.random() < 0.24 ? 'shy' : Math.random() < 0.5 ? 'bold' : 'curious';
    const shift = Math.random() < 0.4 ? pick([-1, 1]) : 0;
    return {
      sp, direction: dir,
      x, baseY, y: baseY, yOffset,
      size,
      baseSpeed: rollSpeed(sp, size),
      depth,
      alpha: (0.74 + depth * 0.07) * (sp.id === 'whale' ? 0.95 : 1) * (0.92 + Math.random() * 0.14),
      phase: random(0, TAU),
      wobbleAmp: random(1.8, 4.6) * (1.2 - depth * 0.12),
      wobbleFreq: random(0.5, 1.1) * (personality === 'curious' ? 1.15 : 1),
      wavePhase: random(0, TAU),
      shift, pattern: rollPattern(sp), personality,
      turning: false, turnT: 0, tilt: 0,
      glideUntil: 0, nextGlideAt: now + random(2500, 9000),
      nextTurnAt: now + random(3500, 14000),
      frameClock: random(0, 2), frameIndex: 0,
      startle: 0, bubbleAt: now + random(1200, 5200)
    };
  }

  function startleBoost(fish, now) {
    const dt = (now - fish.startle) / 1000;
    if (fish.startle && dt < 1.8) return 1 + 0.9 * Math.max(0, 1 - dt / 1.8);
    return 1;
  }

  /* ---- encounters: schools, pairs, loners, the whale ---------------- */

  const QUEUE_TEMPLATE = ['shoal', 'sardine', 'shoal', 'goldPair', 'sardine', 'koiPair', 'shoal', 'lantern', 'whale', 'ribbon', 'mixed'];

  function nextEncounter() {
    if (!queue.length) {
      queue = QUEUE_TEMPLATE.slice();
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = queue[i]; queue[i] = queue[j]; queue[j] = tmp;
      }
      encounters += 1;
    }
    const kind = queue.shift();
    if (kind === queue.lastKind) return nextEncounter();
    queue.lastKind = kind;
    return kind;
  }

  function laneY() {
    return random(Math.max(120, height * 0.13), Math.max(180, height * 0.88));
  }

  function spawnEncounter(kind, now) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const depth = Math.random() < 0.34 ? 0 : Math.random() < 0.55 ? 1 : 2;
    const lane = laneY();
    const room = maxFish - countFish();
    if (room <= 0) return;

    let members = [];
    if (kind === 'shoal') {
      const n = Math.min(room, 4 + Math.floor(Math.random() * 9));
      const primary = BY_ID.minnow;
      for (let i = 0; i < n; i++) members.push({ sp: primary, depth, size: rollSize(primary) });
    } else if (kind === 'sardine') {
      const n = Math.min(room, 5 + Math.floor(Math.random() * 6));
      const primary = Math.random() < 0.75 ? BY_ID.sardine : BY_ID.minnow;
      for (let i = 0; i < n; i++) members.push({ sp: primary, depth, size: rollSize(primary) });
      if (members.length > 4 && Math.random() < 0.5 && room > n) {
        members.push({ sp: BY_ID.goldfish, depth, size: rollSize(BY_ID.goldfish) });
      }
    } else if (kind === 'goldPair') {
      const n = Math.min(room, 2 + (Math.random() < 0.4 ? 1 : 0));
      for (let i = 0; i < n; i++) members.push({ sp: BY_ID.goldfish, depth, size: rollSize(BY_ID.goldfish) });
    } else if (kind === 'koiPair') {
      const n = Math.min(room, Math.random() < 0.45 ? 1 : 2);
      for (let i = 0; i < n; i++) members.push({ sp: BY_ID.koi, depth, size: rollSize(BY_ID.koi) });
    } else if (kind === 'lantern') {
      const n = Math.min(room, 2 + (Math.random() < 0.3 ? 1 : 0));
      for (let i = 0; i < n; i++) members.push({ sp: BY_ID.lanternfish, depth, size: rollSize(BY_ID.lanternfish) });
    } else if (kind === 'ribbon') {
      if (room > 0) members.push({ sp: BY_ID.ribbonfish, depth, size: rollSize(BY_ID.ribbonfish) });
    } else if (kind === 'whale') {
      if (room > 0) members.push({ sp: BY_ID.whale, depth: 1, size: rollSize(BY_ID.whale) });
    } else {
      const n = Math.min(room, 3 + Math.floor(Math.random() * 4));
      for (let i = 0; i < n; i++) members.push({ sp: Math.random() < 0.55 ? BY_ID.sardine : BY_ID.minnow, depth, size: 0 });
      if (members.length && room > n) members.push({ sp: BY_ID.koi, depth, size: rollSize(BY_ID.koi) });
    }

    if (!members.length) return;

    const spread = kind === 'whale' || kind === 'ribbon' ? 0 : random(20, 34);
    const school = {
      direction: dir, laneY: lane, spread, startle: 0, spreadScale: 1,
      fishes: [], kind
    };

    let leadX = dir > 0 ? -random(60, 180) : width + random(60, 180);
    let back = 0;
    members.forEach((m, i) => {
      const size = m.size || rollSize(m.sp);
      const w = m.sp.cols * m.sp.font * size * viewScale * 0.615;
      back += w * 0.9 + 14;
      const yOffset = members.length === 1 ? 0 : (i - (members.length - 1) / 2) * spread;
      const fish = makeFish(m.sp, now, dir, leadX + (dir > 0 ? -back : back), lane + yOffset, size, m.depth, yOffset);
      fish.y = lane + yOffset;
      school.fishes.push(fish);
    });

    schools.push(school);
    const busy = countFish();
    nextSpawnAt = now + random(1100, 2300) + busy * 22;
  }

  /* ---- movement ----------------------------------------------------- */

  function stepSchool(school, dt, now) {
    const fishes = school.fishes;
    if (!fishes.length) return;

    if (school.startle && now - school.startle > 1800) school.startle = 0;
    const startled = !!school.startle;
    const targetSpread = startled ? 1.5 : 1;
    school.spreadScale += (targetSpread - school.spreadScale) * Math.min(1, dt * (startled ? 3 : 0.9));

    const lead = fishes[0];
    // the school follows the leader's lane, with a little slack
    const laneTarget = lead.baseY;
    const speedBoost = startled ? 1 + 0.9 * Math.max(0, 1 - (now - school.startle) / 1400) : 1;

    // separation, on the vertical axis only — horizontal spacing comes from size
    for (let i = 0; i < fishes.length; i++) {
      const a = fishes[i];
      let push = 0;
      for (let j = 0; j < fishes.length; j++) {
        if (i === j) continue;
        const b = fishes[j];
        const d = a.y - b.y;
        if (Math.abs(d) < 24 && Math.abs(a.x - b.x) < 130) push += d >= 0 ? 5 : -5;
      }
      a.yOffset += push * dt * (startled ? 2.2 : 1);
      a.yOffset = clamp(a.yOffset, -school.spread * 2.4, school.spread * 2.4);
      const targetY = laneTarget + a.yOffset * school.spreadScale;
      a.y += (targetY - a.y) * Math.min(1, dt * (a.personality === 'shy' ? 1.9 : 1.2));
    }

    for (let i = 0; i < fishes.length; i++) {
      const fish = fishes[i];
      if (now < fish.glideUntil) {
        // drifting, tail barely working
      } else if (now > fish.nextGlideAt) {
        fish.glideUntil = now + random(700, 2200);
        fish.nextGlideAt = now + random(4000, 11000);
      }

      if (fish.turning) {
        fish.turnT += dt / 1.15;
        if (fish.turnT >= 1) {
          fish.turnT = 0;
          fish.turning = false;
          fish.direction *= -1;
        }
      } else if (now > fish.nextTurnAt) {
        fish.turning = true;
        fish.turnT = 0.001;
        fish.nextTurnAt = now + random(9000, 24000);
      }

      const gliding = now < fish.glideUntil;
      let pace = (gliding ? 0.32 : 1) * speedBoost * startleBoost(fish, now);
      if (fish.turning) pace *= 0.45 + 0.55 * Math.abs(Math.cos(fish.turnT * Math.PI));
      const speed = fish.baseSpeed * pace;
      fish.currentSpeed = speed;
      fish.x += fish.direction * speed * dt;

      // body wave speeds up with the tail beat
      const beat = 1.1 + speed * 0.045;
      fish.wavePhase += dt * beat * (fish.sp.wave.speed * 0.55 + 0.7);
      fish.frameClock += dt * (2.2 + speed * 0.06);
      if (fish.frameClock >= 1) {
        fish.frameClock -= 1;
        fish.frameIndex = (fish.frameIndex + 1) % fish.sp.frames.length;
      }

      const slope = Math.cos(now * 0.0008 * fish.wobbleFreq + fish.phase) * 0.05;
      fish.tilt += ((fish.turning ? Math.sin(fish.turnT * Math.PI) * 0.05 : slope) - fish.tilt) * Math.min(1, dt * 6);

      // a gentle bubble trail, capped
      if (now > fish.bubbleAt) {
        fish.bubbleAt = now + random(2400, 7000);
        if (bubbles.length < 14 && fish.sp.id !== 'minnow' && fish.sp.id !== 'sardine' && !fish.turning) {
          bubbles.push({
            x: fish.x - fish.direction * fish.sp.cols * fish.sp.font * fish.size * viewScale * 0.5,
            y: fish.y + random(-8, 8),
            glyph: Math.random() < 0.55 ? 'o' : '.',
            size: fish.size * fish.sp.font * viewScale * 0.72,
            age: 0,
            life: random(1.3, 2.3),
            drift: random(-6, 6)
          });
        }
      }
    }
  }

  function stepBubbles(dt) {
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.age += dt;
      b.y -= 14 * dt;
      b.x += b.drift * dt;
      if (b.age >= b.life) bubbles.splice(i, 1);
    }
  }

  /* ---- drawing ------------------------------------------------------ */

  function parallaxY(baseY, depth) {
    const span = height + 220;
    const shift = scrollY * (0.025 + depth * 0.035);
    let y = (baseY - shift + 110) % span;
    if (y < 0) y += span;
    return y - 110;
  }

  function drawFish(fish, now) {
    const sp = fish.sp;
    const fs = sp.font * fish.size * viewScale;
    const adv = fs * 0.615;
    const lh = fs * 1.06;
    const rows = sp.frames[fish.frameIndex];
    const cols = sp.cols;
    const wave = Math.sin(now * 0.001 * fish.wobbleFreq + fish.phase) * fish.wobbleAmp;
    const py = parallaxY(fish.baseY, fish.depth) + (fish.y - fish.baseY) + wave;

    let sx = fish.direction;
    if (fish.turning) sx *= Math.cos(fish.turnT * Math.PI);
    if (sx > -0.14 && sx < 0.14) sx = sx < 0 ? -0.14 : 0.14;

    const halfW = (cols * adv) / 2;
    const halfH = (rows.length * lh) / 2;
    const overText = overlapsText(fish.x - halfW, py - halfH, fish.x + halfW, py + halfH);
    const alpha = fish.alpha * (overText ? 0.42 : 1);
    if (alpha < 0.02) return;

    ctx.save();
    ctx.translate(fish.x, py);
    ctx.scale(sx, 1);
    if (fish.tilt) ctx.rotate(fish.tilt);
    ctx.font = '600 ' + fs.toFixed(1) + 'px ' + FONT_STACK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const lut = sp.lut;
    const left = -(cols * adv) / 2;
    const top = -((rows.length - 1) * lh) / 2;
    const count = sp.wave.count;
    const phase = fish.wavePhase;
    let eyeX = 0, eyeY = 0, hasEye = false;

    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const glyph = row[c];
        if (glyph === ' ' || glyph === undefined) continue;
        const fin = FIN.test(glyph);
        const eye = EYE.test(glyph);
        const u = cols > 1 ? c / (cols - 1) : 0;
        let s = 0.5 + 0.5 * (
          Math.sin(u * TAU * count - phase + (fin ? 0.72 : 0)) * 0.85 +
          Math.sin(u * TAU * count * 2.05 - phase * 1.5 + 1.25 + r * 0.2) * 0.32
        );
        if (fish.pattern === 'striped' && c % 3 === 0) s -= 0.16;
        else if (fish.pattern === 'spotted' && (c * 7 + r * 13) % 11 === 0) s += 0.2;
        else if (fish.pattern === 'belly' && r === rows.length - 1) s += 0.16;
        let idx = clamp(Math.round(s * (WAVE_STEPS - 1)) + fish.shift, 0, WAVE_STEPS - 1);

        ctx.globalAlpha = eye ? Math.min(1, alpha + 0.35) : alpha;
        ctx.fillStyle = eye ? lut.eye : (fin ? lut.fin[idx] : lut.body[idx]);
        ctx.fillText(glyph, left + c * adv, top + r * lh);
        if (eye && !hasEye) {
          hasEye = true;
          eyeX = left + c * adv;
          eyeY = top + r * lh;
        }
      }
    }

    // only the lanternfish (and, faintly, the whale) glows: one soft pass
    if (hasEye && sp.glow) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.0026 + fish.phase);
      ctx.globalAlpha = Math.min(1, alpha + 0.5);
      ctx.shadowColor = sp.glowCss;
      ctx.shadowBlur = sp.glow * (5 + 7 * pulse) * fish.size;
      ctx.fillStyle = lut.eye;
      ctx.fillText('o', eyeX, eyeY);
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  function drawBubbles() {
    if (!bubbles.length) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      const t = b.age / b.life;
      const fade = Math.sin(Math.min(1, t) * Math.PI);
      ctx.globalAlpha = 0.5 * fade;
      ctx.fillStyle = paper > 0.5 ? 'rgb(52,44,36)' : 'rgb(222,210,188)';
      ctx.font = '600 ' + (b.size * (1 + t * 0.25)).toFixed(1) + 'px ' + FONT_STACK;
      ctx.fillText(b.glyph, b.x, b.y);
    }
  }

  /* ---- the jellyfish ------------------------------------------------- */

  function jellyCenter() {
    const root = document.getElementById('asciiJellyfish');
    if (!root) return null;
    const rect = root.getBoundingClientRect();
    return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.31 };
  }

  function maybeStartle(school, now) {
    if (school.startle || now - lastScareAt < 1250) return;
    const jelly = jellyCenter();
    if (!jelly) return;
    for (let i = 0; i < school.fishes.length; i++) {
      const fish = school.fishes[i];
      const cx = fish.x + fish.direction * fish.sp.cols * fish.sp.font * fish.size * viewScale * 0.3;
      const cy = fish.y;
      if (Math.hypot(jelly.x - cx, jelly.y - cy) < jellyReactionRange) {
        school.startle = now;
        lastScareAt = now;
        for (let j = 0; j < school.fishes.length; j++) school.fishes[j].startle = now;
        window.dispatchEvent(new CustomEvent('ascii-fish-rush', {
          detail: { x: cx, y: cy, direction: fish.direction, speed: fish.baseSpeed }
        }));
        return;
      }
    }
  }

  /* ---- loop --------------------------------------------------------- */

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
    if (paper !== paperTarget) {
      paper += (paperTarget - paper) * Math.min(1, dt * 4);
      if (Math.abs(paperTarget - paper) < 0.004) paper = paperTarget;
    }
    rebuildLuts();

    if (now >= nextSpawnAt && countFish() < maxFish) {
      spawnEncounter(nextEncounter(), now);
    }

    if (!schools.length && !canvasHasInk && !bubbles.length) {
      frameHandle = requestAnimationFrame(animate);
      return;
    }

    refreshTextRects(now);
    for (let s = schools.length - 1; s >= 0; s--) {
      const school = schools[s];
      maybeStartle(school, now);
      stepSchool(school, dt, now);
      for (let i = school.fishes.length - 1; i >= 0; i--) {
        const fish = school.fishes[i];
        const w = fish.sp.cols * fish.sp.font * fish.size * viewScale * 0.615;
        if (fish.direction > 0 ? fish.x - w > width + 120 : fish.x + w < -120) {
          school.fishes.splice(i, 1);
        }
      }
      if (!school.fishes.length) schools.splice(s, 1);
    }
    stepBubbles(dt);

    ctx.clearRect(0, 0, width, height);
    let ink = false;
    for (let s = 0; s < schools.length; s++) {
      const fishes = schools[s].fishes;
      for (let i = 0; i < fishes.length; i++) {
        drawFish(fishes[i], now);
        ink = true;
      }
    }
    drawBubbles();
    ctx.globalAlpha = 1;
    canvasHasInk = ink || bubbles.length > 0;

    if (!frameHandle) frameHandle = requestAnimationFrame(animate);
  }

  if (location.search.indexOf('fishdebug') !== -1) {
    window.__asciiFish = { count: countFish, schools: () => schools, bubbles: () => bubbles };
  }

  SPECIES.forEach(buildLut);
  frameHandle = requestAnimationFrame(animate);
})();
