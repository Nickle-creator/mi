(() => {
  const root = document.getElementById('asciiJellyfish');
  const canvas = root?.querySelector('canvas');
  const ctx = canvas?.getContext('2d', { alpha: true });
  if (!root || !canvas || !ctx) return;
  const introNote = document.getElementById('jellyfishIntro');
  const dialogue = document.getElementById('jellyfishDialogue');
  const dialogueCopy = dialogue?.querySelector('.jellyfish-dialogue__copy');
  const arrivalIntro = !!introNote && document.documentElement.classList.contains('jellyfish-arrival');

  /* ------------------------------------------------------------------
     ASCII moon-jelly companion
     - translucent pulsing bell, glowing canals, 4 pink gonad loops
     - ruffled oral arms + long trailing tentacles with light beads
     - reacts to scrolling, the cursor, clicks, and falls asleep when idle
     - does a random trick every few seconds
  ------------------------------------------------------------------- */

  const SCALE = 0.60;                  // fixed overall scale; tricks do not enlarge the creature
  const COLS = 46, ROWS = 44, CELL_W = 7, CELL_H = 9;
  const SIZE = COLS * ROWS;
  const W = COLS * CELL_W, H = ROWS * CELL_H;
  const COL_SCALE = 10.5, ROW_SCALE = 8.2, ROW_C = 22, PIVOT_Y = -0.9, CAMERA = 5.3;

  const RAMP = ' .,:;-=+*oxOX#%@';
  const RIBS = ':;+=*';
  const ARMS = '~^{}=/\\:;';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const depths = new Float32Array(SIZE);
  const intensities = new Float32Array(SIZE);
  const hues = new Float32Array(SIZE);
  const lights = new Float32Array(SIZE);
  const coreCells = new Uint8Array(SIZE);
  const textOverlapCells = new Uint8Array(SIZE);
  const glyphs = new Array(SIZE);

  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  canvas.style.display = 'block';
  Object.assign(root.style, {
    position: 'fixed', left: '0', top: '0', width: W + 'px', height: H + 'px',
    pointerEvents: 'none', transformOrigin: '0 0', willChange: 'transform'
  });
  if (getComputedStyle(root).zIndex === 'auto') root.style.zIndex = '40';
  root.setAttribute('aria-hidden', 'true');

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = (a, b, v) => { const n = clamp((v - a) / (b - a), 0, 1); return n * n * (3 - 2 * n); };
  const fract = (v) => v - Math.floor(v);

  let paletteMix = 0, angry = 0, angryShake = 0;
  let targetPaletteMix = document.documentElement.dataset.theme === 'night' ? 0 : 1;
  const NIGHT_ACCENT = [217, 120, 138];
  const NIGHT_CORE = [243, 236, 223];
  const PAPER_ACCENT = [198, 28, 82];  /* vivid raspberry: lit-from-within on cream paper */
  const PAPER_CORE = [236, 62, 110];   /* hot rose highlights */
  const themeRgb = (core = false) => {
    const night = core ? NIGHT_CORE : NIGHT_ACCENT, paper = core ? PAPER_CORE : PAPER_ACCENT;
    const base = night.map((value, i) => value + (paper[i] - value) * paletteMix);
    const rage = core ? [255, 246, 232] : [255, 205, 160];
    return base.map((value, i) => Math.round(value + (rage[i] - value) * angry));
  };
  const themeColor = (core = false) => `rgb(${themeRgb(core).join(', ')})`;
  const themeRgba = (core, alpha) => `rgba(${themeRgb(core).join(', ')}, ${alpha})`;
  const mixv = (night, paper) => night + (paper - night) * paletteMix;
  const themeObserver = new MutationObserver(() => {
    const night = document.documentElement.dataset.theme === 'night';
    targetPaletteMix = night ? 0 : 1;
    speak(pick(night ? THEME_LINES.night : THEME_LINES.paper), 2200);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------------- state ---------------- */
  let t = 0;
  const introStartedAt = performance.now();
  const introDuration = 2500;
  let yaw = 0, pitch = 0, roll = 0, lift = 0;
  let swimPhase = 0, pulse = 0;
  let excite = 0, glow = 0, rainbow = 0, rainbowT = 0, ruffle = 0;
  let bellBloom = 0, corkscrew = 0, fan = 0;
  let hover = 0, sleepy = 0;
  let lookX = 0, lookY = 0;
  let spinAnim = null, flipAnim = null;
  let bellR = 1.2, bellH = 0.92;
  let dragX = 0, dragY = 0;
  let dartVX = 0, dartVY = 0;
  let lastActive = performance.now();
  let nextTrick = 1.8;
  let dialogueTimer = 0;
  let idleDialogueShown = false;
  let idleDialogueTimer = 0;
  let zClock = 1;
  const ripples = [];
  const particles = [];
  const mouse = { x: -9999, y: -9999 };

  /* ---------------- helpers ---------------- */
  function clearCells() {
    depths.fill(-1000);
    intensities.fill(-1);
    coreCells.fill(0);
    glyphs.fill(' ');
  }

  function project(x, y, z) {
    y -= PIVOT_Y;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y1 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const x2 = x1 * cr - y1 * sr;
    const y2 = x1 * sr + y1 * cr;
    const distance = CAMERA - z2;
    if (distance < 1.1) return null;
    const persp = CAMERA / distance;
    return {
      col: COLS * 0.5 + x2 * COL_SCALE * persp,
      row: ROW_C - (y2 + lift) * ROW_SCALE * persp,
      z: z2
    };
  }

  // glass = translucent shell: brighter cells behind may stay visible
  function put(x, y, z, glyph, intensity, hue, light, depthBias = 0, glass = false, core = false) {
    const p = project(x, y, z);
    if (!p || p.col < 0 || p.col >= COLS || p.row < 0 || p.row >= ROWS) return;
    const i = Math.round(p.row) * COLS + Math.round(p.col);
    if (glass && intensities[i] > intensity) return;
    const depth = p.z + depthBias;
    if (depth < depths[i] - 0.035) return;
    if (depth > depths[i] + 0.025 || intensity > intensities[i]) {
      depths[i] = depth;
      intensities[i] = intensity;
      hues[i] = hue;
      lights[i] = light;
      coreCells[i] = core ? 1 : 0;
      glyphs[i] = glyph;
    }
  }

  function shadedGlyph(intensity) {
    return RAMP[clamp(Math.round(intensity * (RAMP.length - 1)), 1, RAMP.length - 1)];
  }

  // contraction is quick, recovery is slow — like a real swimming stroke
  function pulseShape(p) {
    return p < 0.2 ? 1 - (1 - p / 0.2) ** 2 : 1 - smooth(0.2, 1, (p - 0.2) / 0.8 * 0.8 + 0.2);
  }

  function ripGlow(theta) {
    let g = 0;
    for (const r of ripples) {
      if (r.age <= 0) continue;
      const d = (theta - r.age * 1.55) / 0.17;
      g += Math.exp(-d * d) * (1 - r.age / 2.4);
    }
    return g;
  }

  /* ---------------- bell ---------------- */
  function paintBell(time) {
    const R = 1.22 * (1 - 0.025 * pulse);
    const Ht = 0.92 * (1 + 0.025 * pulse);
    bellR = R; bellH = Ht;
    const baseY = 0.15;
    const hoverGlow = hover * 0.14;
    const rings = 24, around = 96;

    for (let ri = 0; ri <= rings; ri++) {
      const theta = 0.03 + (1.6 - 0.03) * ri / rings;
      const st = Math.sin(theta), ct = Math.cos(theta);
      const flare = 1 + 0.10 * smooth(1.0, 1.6, theta) * (1 - pulse * 0.9);
      const rg = ripGlow(theta);
      for (let ai = 0; ai < around; ai++) {
        const phi = ai / around * Math.PI * 2;
        const scallop = smooth(1.25, 1.6, theta) * 0.035 * Math.sin(phi * 14 + time * 1.8 + theta * 3);
        const rr = R * flare * st + scallop;
        const x = rr * Math.cos(phi), z = rr * Math.sin(phi);
        const y = baseY + Ht * ct;
        const nx = x / (R * R), ny = (y - baseY) / (Ht * Ht), nz = z / (R * R);
        const len = Math.hypot(nx, ny, nz) || 1;
        const nzn = nz / len;
        const fres = 1 - Math.abs(nzn);
        const diffuse = Math.max(0, (-0.4 * nx + 0.55 * ny + 0.73 * nz) / len);
        const front = nz > 0;
        const glint = front ? Math.exp(-(((x + 0.45) / 0.34) ** 2 + ((y - 1.0) / 0.2) ** 2)) +
                              0.5 * Math.exp(-(((x - 0.5) / 0.2) ** 2 + ((y - 0.8) / 0.12) ** 2)) : 0;
        let intensity = 0.13 + 0.5 * fres * fres + 0.2 * diffuse + 0.3 * glint + 0.5 * rg + hoverGlow + 0.13 * bellBloom;
        if (!front) intensity *= 0.7;
        intensity = clamp(intensity, 0.1, 1);
        const hue = 192 + 40 * st + 12 * Math.sin(phi * 3 + time * 0.4) + 75 * Math.min(1, rg);
        put(x, y, z, shadedGlyph(intensity), intensity, hue, 30 + 46 * intensity, 0, true);
      }
    }

    // glowing radial canals with light pulses running down them
    const canals = 12;
    for (let k = 0; k < canals; k++) {
      const phi = k / canals * Math.PI * 2;
      const front = fract(time * 0.33 + k * 0.137);
      for (let s = 0; s <= 24; s++) {
        const u = s / 24;
        const theta = 0.08 + u * 1.38;
        const st = Math.sin(theta), ct = Math.cos(theta);
        const rr = R * st * 1.005;
        const x = rr * Math.cos(phi), z = rr * Math.sin(phi);
        const y = baseY + Ht * ct;
        const bead = Math.exp(-(((u - front) / 0.07) ** 2));
        const intensity = clamp(0.36 + 0.22 * Math.max(0, Math.sin(phi)) + 0.45 * bead + 0.35 * ripGlow(theta), 0, 1);
        put(x, y, z, RIBS[(s + k) % RIBS.length], intensity, 188 + 30 * u + 60 * bead, 50 + 30 * intensity, 0.03);
      }
    }

    // scalloped bright rim
    for (let ai = 0; ai <= 136; ai++) {
      const phi = ai / 136 * Math.PI * 2;
      const r = R * 1.1 * (1 - 0.0 * pulse) + 0.035 * Math.sin(phi * 14 + time * 1.8);
      const x = r * Math.cos(phi), z = r * Math.sin(phi);
      const y = baseY - 0.02 + 0.03 * Math.sin(phi * 6 + time * 1.2);
      const intensity = 0.74 + 0.2 * (0.5 + 0.5 * Math.sin(phi * 8 + time * 1.6)) + 0.1 * glow;
      put(x, y, z, '=~*+'[(ai + Math.floor(time * 9)) % 4], clamp(intensity, 0, 1), 184 + 24 * Math.sin(phi + 0.5) + 50 * glow, 66 + 22 * intensity, 0.06);
    }

    // four pink horseshoe gonads seen through the glass
    const gScale = R / 1.22;
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + 0.785;
      const cx = 0.5 * Math.cos(a) * gScale, cz = 0.5 * Math.sin(a) * gScale;
      const cyy = baseY + Ht * 0.6;
      const tx = -Math.sin(a), tz = Math.cos(a);
      for (const ring of [0.23, 0.185]) {
        for (let j = 0; j <= 28; j++) {
          const ang = 0.4 + j / 28 * Math.PI * 2 * 0.86;
          const rx = ring * Math.cos(ang) * gScale, ry = ring * 0.72 * Math.sin(ang);
          const beat = 0.5 + 0.5 * Math.sin(time * 1.6 + k + j * 0.2);
          const intensity = 0.62 + 0.3 * beat + 0.1 * glow;
          put(cx + tx * rx, cyy + ry * (1 + 0.1 * pulse), cz + tz * rx, 'Oo0@'[(j + k) % 4], clamp(intensity, 0, 1), 305 + 25 * Math.sin(ang + k) + 20 * glow, 56 + 24 * beat, 0.7);
        }
      }
    }
    // glowing core
    for (let s = 0; s < 12; s++) {
      const a = s / 12 * Math.PI * 2;
      put(0.07 * Math.cos(a), baseY + Ht * 0.42 + 0.05 * Math.sin(a * 2), 0.07 * Math.sin(a), '@%#'[s % 3], 0.85, 320, 72, 0.7, false, true);
    }
  }

  /* ---------------- arms + tentacles ---------------- */
  function paintTrailing(time) {
    const lagXv = clamp(dragX * 0.0016, -1.1, 1.1);
    const lagYv = clamp(dragY * 0.0010, -0.9, 0.9);
    const rimR = bellR * 1.0;
    const amp0 = 1 + 0.8 * ruffle + 0.5 * excite + 0.42 * bellBloom + 0.55 * fan;
    const baseY = 0.15;

    // ruffled oral arms
    for (let arm = 0; arm < 4; arm++) {
      const a = arm * Math.PI / 2 + 0.4;
      const len = 1.35 + 0.25 * Math.sin(arm * 2.2);
      const tx = -Math.sin(a), tz = Math.cos(a);
      for (let s = 0; s <= 40; s++) {
        const u = s / 40, lag = u * u;
        const wave = time * 0.9 + a + u * 5.8;
        const flare = (0.04 + 0.22 * u) * amp0;
        const cx = 0.16 * Math.cos(a) + flare * Math.sin(wave) - lagXv * lag * 0.7;
        const cz = 0.16 * Math.sin(a) + flare * 0.72 * Math.cos(wave * 0.86);
        const cy = Math.min(0.12, baseY - 0.02 - len * u * (1 + 0.04 * pulse) + (0.04 + 0.2 * u) * Math.sin(time * 1.6 - u * 7.4 + a) + lagYv * lag * 0.7);
        const width = (0.05 + 0.08 * Math.sin(u * 3.1)) * (1 - 0.35 * u);
        const wl = 0.5 + 0.5 * Math.sin(time * 2 + u * 9 + a);
        for (let v = -2; v <= 2; v++) {
          const vv = v / 2;
          const fr = 0.03 * Math.sin(u * 38 + vv * 3 + time * 2.4 + arm) * (0.4 + u);
          const off = vv * width + fr;
          const glyph = ARMS[(s + v + 2 + arm) % ARMS.length];
          const intensity = 0.55 + 0.3 * wl + 0.1 * glow;
          put(cx + tx * off, cy, cz + tz * off, glyph, clamp(intensity, 0, 1), 282 + 45 * u + arm * 4 + 20 * glow, 54 + 24 * wl, 0.5);
        }
      }
    }

    // fringe of short margin tentacles + long thin trailing tentacles
    const groups = [
      { count: 36, steps: 12, minL: 0.4, varL: 0.4, amp: 0.1, bead: false },
      { count: 14, steps: 46, minL: 1.9, varL: 1.0, amp: 0.3, bead: true }
    ];
    for (const g of groups) {
      for (let k = 0; k < g.count; k++) {
        const phi = k / g.count * Math.PI * 2 + (g.bead ? 0.2 : 0);
        const L = g.minL + g.varL * (0.5 + 0.5 * Math.sin(k * 1.9 + 0.5));
        const phase = k * 0.82;
        const ax = rimR * Math.cos(phi), az = rimR * Math.sin(phi);
        const beadPos = fract(time * 0.42 + k * 0.173);
        let px = ax;
        for (let s = 0; s <= g.steps; s++) {
          const u = s / g.steps, lag = u * u;
          const amp = (0.04 + (g.amp + 0.1) * u) * amp0;
          const wave = time * (1.1 + 0.1 * Math.sin(k)) - u * 5.2 + phase;
          const x = ax * (1 - 0.15 * u) + amp * Math.sin(wave) - lagXv * lag;
          const z = az * (1 - 0.15 * u) + amp * 0.7 * Math.cos(wave * 0.83);
          let y = baseY - 0.03 - L * u * (1 + 0.035 * pulse) + (0.07 + 0.25 * u) * Math.sin(time * 1.9 - u * 7.2 + phase) * u + lagYv * lag;
          y = Math.min(y, baseY - 0.04);
          const dx = x - px; px = x;
          let glyph;
          if (u > 0.93) glyph = ".',"[(k + s) % 3];
          else if (Math.abs(dx * 14) > 0.55) glyph = dx > 0 ? '\\' : '/';
          else glyph = s % 4 === 0 ? ':' : '|';
          let intensity = 0.42 + 0.2 * (1 - u) + 0.15 * glow;
          let hue = 188 + 34 * u + 15 * Math.sin(phi + 0.4);
          let light = 50 + 20 * (1 - u);
          if (g.bead) {
            const b = Math.exp(-(((u - beadPos) / 0.035) ** 2));
            if (b > 0.35) { glyph = '*'; intensity = 0.95; hue = 300 + 30 * u; light = 78; }
          }
          put(x, y, z, glyph, clamp(intensity, 0, 1), hue, light, 0.012);
        }
      }
    }
  }

  /* ---------------- particles ---------------- */
  function anchor(x = 0, y = 0.05, z = 0) {
    return project(x, y, z) || { col: COLS / 2, row: ROW_C };
  }

  function addParticle(kind, delay = 0) {
    if (particles.length < 90) particles.push({ kind, age: -delay, life: 2.5, placed: false, col: 0, row: 0, vx: 0, vy: 0, seed: Math.random() });
  }

  function placeParticle(p) {
    p.placed = true;
    if (p.kind === 'heart') {
      const a = anchor(0, 1.1); p.col = a.col + (Math.random() - 0.5) * 8; p.row = a.row;
      p.vx = (Math.random() - 0.5) * 3; p.vy = -(3 + Math.random() * 2); p.life = 2.6;
    } else if (p.kind === 'zzz') {
      const a = anchor(0.8, 1.0); p.col = a.col; p.row = a.row;
      p.vx = 1.4; p.vy = -2.4; p.life = 3.4;
    } else {
      p.col = COLS / 2 + (Math.random() - 0.5) * 32; p.row = 6 + Math.random() * 26;
      p.life = 1.2 + Math.random() * 1.2;
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age < 0) continue;
      if (!p.placed) placeParticle(p);
      p.col += p.vx * dt;
      p.row += p.vy * dt;
      if (p.age > p.life) particles.splice(i, 1);
    }
  }

  function drawParticles() {
    for (const p of particles) {
      if (p.age < 0 || !p.placed) continue;
      const f = p.age / p.life;
      const col = Math.round(p.col), row = Math.round(p.row);
      if (col < 0 || col >= COLS - 1 || row < 0 || row >= ROWS) continue;
      ctx.globalAlpha = clamp(1 - f * f, 0, 1) * (1 - 0.35 * sleepy);
      if (p.kind === 'heart') {
        ctx.fillStyle = themeColor();
        ctx.fillText('<', (col + 0.5) * CELL_W, (row + 0.5) * CELL_H);
        ctx.fillText('3', (col + 1.5) * CELL_W, (row + 0.5) * CELL_H);
      } else if (p.kind === 'zzz') {
        ctx.fillStyle = themeColor();
        ctx.fillText(f > 0.5 ? 'Z' : 'z', (col + 0.5) * CELL_W, (row + 0.5) * CELL_H);
      } else {
        ctx.fillStyle = themeColor();
        ctx.fillText('.+*+.'[Math.min(4, Math.floor(f * 5))], (col + 0.5) * CELL_W, (row + 0.5) * CELL_H);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------- tricks ---------------- */
  const tricks = {
    spin() { spinAnim = { t: 0, dur: 2.3 }; excite = Math.max(excite, 0.5); },
    flip() { flipAnim = { t: 0, dur: 2.7, dir: Math.random() < 0.5 ? 1 : -1 }; excite = Math.max(excite, 0.8); },
    flash() { for (let i = 0; i < 3; i++) ripples.push({ age: -i * 0.65 }); glow = 1; },
    rainbow() { rainbowT = 5; },
    hearts() { for (let i = 0; i < 5; i++) addParticle('heart', i * 0.3); },
    dart() { dartVX = (Math.random() - 0.5) * 900; dartVY = (Math.random() - 0.5) * 600; excite = 1; },
    ruffle() { ruffle = 1; excite = Math.max(excite, 0.4); },
    sparkle() { for (let i = 0; i < 18; i++) addParticle('spark', Math.random() * 1.2); },
    corkscrew() {
      spinAnim = { t: 0, dur: 3.2 };
      flipAnim = { t: 0, dur: 3.2, dir: Math.random() < 0.5 ? 1 : -1 };
      ruffle = 1; excite = 1;
    },
    bellBloom() {
      bellBloom = 1; glow = 1; ruffle = 0.75;
      for (let i = 0; i < 4; i++) ripples.push({ age: -i * 0.32 });
    },
    pulseWave() {
      for (let i = 0; i < 5; i++) ripples.push({ age: -i * 0.38 });
      excite = Math.max(excite, 0.8); ruffle = 0.8;
    },
    currentSurge() {
      dartVX = (Math.random() < 0.5 ? -1 : 1) * 430;
      dartVY = (Math.random() - 0.5) * 450;
      corkscrew = Math.random() < 0.5 ? -0.7 : 0.7;
      ruffle = 1; excite = 1;
    },
    barrelRoll() {
      spinAnim = { t: 0, dur: 2.8 };
      flipAnim = { t: 0, dur: 2.8, dir: Math.random() < 0.5 ? 1 : -1 };
      corkscrew = Math.random() < 0.5 ? -0.55 : 0.55;
      ruffle = 1.2; excite = 1;
    },
    tentacleFan() {
      fan = 1; ruffle = 1; glow = 0.8; excite = Math.max(excite, 0.7);
      for (let i = 0; i < 12; i++) addParticle('spark', i * 0.06);
    },
    pulseCascade() {
      bellBloom = 0.8; glow = 1;
      for (let i = 0; i < 7; i++) ripples.push({ age: -i * 0.24 });
      excite = Math.max(excite, 0.8);
    }
  };
  const trickNames = Object.keys(tricks);
  let lastTrick = '';
  function randomTrick() {
    let n;
    do { n = trickNames[(Math.random() * trickNames.length) | 0]; } while (n === lastTrick);
    lastTrick = n;
    tricks[n]();
  }

  /* ---------------- page-aware expressions ----------------
     Jerry changes expression only after a reader settles on a story spread.
     Fast scrolling updates the active spread, but deliberately does not
     trigger a trick or expression until the reader pauses. */
  const moodProfiles = {
    idle: { face: '', color: false },
    bright: { face: '*  *', color: true, trick: 'sparkle', follow: 'flash' },
    curious: { face: 'o  o', color: false, trick: 'pulseCascade', follow: 'ruffle' },
    sunglasses: { face: '', color: true, trick: 'corkscrew', follow: 'flash' },
    wave: { face: 'o/', color: false, trick: 'ruffle', follow: 'pulseWave' },
    dreamy: { face: '*  *', color: true, trick: 'hearts', follow: 'bellBloom' }
  };
  let mood = 'idle', targetMood = 'idle', moodMix = 0;
  let fastScrolling = false, scrollSettleTimer = 0, moodSettleTimer = 0;
  let lastScrollY = window.scrollY, lastScrollAt = performance.now();
  let activeSpreadMood = 'idle';

  function applyMood(nextMood) {
    if (reducedMotion || fastScrolling || nextMood === targetMood) return;
    const profile = moodProfiles[nextMood] || moodProfiles.idle;
    mood = targetMood;
    targetMood = nextMood;
    root.dataset.mood = nextMood;
    if (profile.trick && tricks[profile.trick]) tricks[profile.trick]();
    if (profile.follow && tricks[profile.follow]) window.setTimeout(() => {
      if (!fastScrolling && targetMood === nextMood) tricks[profile.follow]();
    }, 420);
    excite = Math.max(excite, nextMood === 'sunglasses' ? 0.9 : 0.45);
    glow = Math.max(glow, profile.color ? 0.8 : 0.35);
  }

  function requestMood(nextMood) {
    activeSpreadMood = nextMood || 'idle';
    window.clearTimeout(moodSettleTimer);
    if (reducedMotion || fastScrolling) return;
    moodSettleTimer = window.setTimeout(() => {
      applyMood(activeSpreadMood);
      const pool = SECTION_LINES[activeSpreadMood];
      if (pool && !spokenSections.has(activeSpreadMood) && say(pick(pool), 2600)) spokenSections.add(activeSpreadMood);
    }, 620);
  }

  const spreadMoodObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.__jerryRatio = entry.isIntersecting ? entry.intersectionRatio : 0;
    });
    const visible = Array.from(document.querySelectorAll('[data-jerry]'))
      .map((el) => ({ el, ratio: el.__jerryRatio || 0 }))
      .sort((a, b) => b.ratio - a.ratio)[0];
    requestMood(visible && visible.ratio > 0.34 ? visible.el.dataset.jerry : 'idle');
  }, { threshold: [0.34, 0.55, 0.78], rootMargin: '-12% 0px -18% 0px' });
  document.querySelectorAll('[data-jerry]').forEach((spread) => spreadMoodObserver.observe(spread));


  /* ---------------- sim + render ---------------- */
  let frameCount = 0, lastHalo = -1;

  function update(dt) {
    t += dt;
    excite = Math.max(0, excite - dt * 0.35);
    glow = Math.max(0, glow - dt * 0.6);
    ruffle = Math.max(0, ruffle - dt * 0.33);
    bellBloom = Math.max(0, bellBloom - dt * 0.55);
    corkscrew *= Math.exp(-dt * 1.25);
    fan = Math.max(0, fan - dt * 0.42);
    paletteMix += (targetPaletteMix - paletteMix) * (1 - Math.exp(-dt * 2.2));
    if (Math.abs(targetPaletteMix - paletteMix) < 0.005) paletteMix = targetPaletteMix;
    if (rainbowT > 0) { rainbowT -= dt; rainbow = Math.min(1, rainbow + dt * 2); }
    else rainbow = Math.max(0, rainbow - dt * 1.2);
    const moodTarget = targetMood === 'idle' ? 0 : 1;
    moodMix += (moodTarget - moodMix) * (1 - Math.exp(-dt * 4.5));

    const rate = (0.62 + 0.9 * excite + (diving ? 0.35 : 0)) * (1 - 0.6 * sleepy);
    swimPhase += rate * dt;
    pulse = pulseShape(fract(swimPhase));

    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].age += dt;
      if (ripples[i].age > 2.4) ripples.splice(i, 1);
    }
    if (spinAnim) { spinAnim.t += dt; if (spinAnim.t >= spinAnim.dur) spinAnim = null; }
    if (flipAnim) { flipAnim.t += dt; if (flipAnim.t >= flipAnim.dur) flipAnim = null; }

    // sleep / wake
    const idleMs = performance.now() - lastActive;
    sleepy += ((idleMs > 45000 ? 1 : 0) - sleepy) * (1 - Math.exp(-dt * 0.8));
    if (sleepy > 0.8) {
      zClock -= dt;
      if (zClock <= 0) { addParticle('zzz'); zClock = 2; }
    }

    // random tricks while awake
    if (sleepy < 0.2 && !fastScrolling) {
      nextTrick -= dt;
      if (nextTrick <= 0) { randomTrick(); nextTrick = 2.2 + Math.random() * 1.8; }
    }

    // look at the cursor
    const cx = currentX + W * SCALE * 0.5, cy = currentY + H * SCALE * 0.27;
    const dx = mouse.x - cx, dy = mouse.y - cy;
    const dist = Math.hypot(dx, dy);
    const near = dist < 700;
    const tlx = near ? clamp(dx / 500, -1, 1) : 0;
    const tly = near ? clamp(dy / 500, -1, 1) : 0;
    const k = 1 - Math.exp(-dt * 3);
    lookX += (tlx - lookX) * k;
    lookY += (tly - lookY) * k;
    hover += ((dist < 170 * SCALE ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));

    // orientation
    let spinAngle = 0, flipAngle = 0;
    if (spinAnim) spinAngle = smooth(0, 1, spinAnim.t / spinAnim.dur) * Math.PI * 2;
    if (flipAnim) flipAngle = smooth(0, 1, flipAnim.t / flipAnim.dur) * Math.PI * 2 * flipAnim.dir;
    yaw = 0.2 * Math.sin(t * 0.27) + 0.035 * Math.sin(t * 0.73) + lookX * 0.4 + spinAngle + corkscrew * Math.sin(t * 4.2);
    pitch = 0.05 + 0.05 * Math.sin(t * 0.52) + lookY * 0.18 + (diving ? 0.05 : 0) + flipAngle + 0.09 * Math.sin(t * 1.7);
    roll = 0.05 * Math.sin(t * 0.61) - clamp(dragX * 0.00035, -0.3, 0.3) - lookX * 0.07 + corkscrew;
    lift = 0.04 * Math.sin(t * 1.08) + 0.14 * pulse - 0.05 * sleepy + 0.055 * Math.sin(t * 2.6);

    updateParticles(dt);
  }

  function draw() {
    clearCells();
    paintBell(t);
    paintTrailing(t);

    ctx.clearRect(0, 0, W, H);
    markTextCells();
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const i = row * COLS + col;
        const glyph = glyphs[i];
        if (!glyph || glyph === ' ') continue;
        ctx.fillStyle = themeColor(coreCells[i] === 1);
        ctx.globalAlpha = clamp(mixv(0.74 + intensities[i] * 0.26, 0.86 + intensities[i] * 0.14), 0.5, 1) * (1 - 0.35 * sleepy);
        ctx.fillText(glyph, (col + 0.5) * CELL_W, (row + 0.5) * CELL_H);
      }
    }
    ctx.globalAlpha = 1;
    drawParticles();

    // cheap soft halo (CSS filter instead of per-glyph shadowBlur)
    if (++frameCount % 6 === 0) {
      const haloKey = Math.round(paletteMix * 10) + ':' + Math.round(pulse * 6);
      if (haloKey !== lastHalo) {
        lastHalo = haloKey;
        // Keep the original glow radii and pulse; paper mode keeps most of the glow so he still looks lit up.
        const k = 0.72 + 0.28 * pulse;
        const haloScale = 1 - 0.3 * paletteMix;
        canvas.style.filter =
          `drop-shadow(0 0 2px ${themeRgba(false, (0.95 * k * haloScale).toFixed(2))}) ` +
          `drop-shadow(0 0 9px ${themeRgba(false, (0.8 * k * haloScale).toFixed(2))}) ` +
          `drop-shadow(0 0 22px ${themeRgba(false, (0.6 * k * haloScale).toFixed(2))})`;
      }
    }
  }

  /* ---------------- movement ---------------- */
  let diving = false;
  let idleTimer = 0;
  let currentX = 0, currentY = 0, prevX = 0, prevY = 0;
  let idleAnchorX = 0, idleXPhase = 0, idleYPhase = -Math.PI / 2, idleDrift = 0;
  let cornerClock = 0;
  let scrollDepth = 0, lastDraw = 0, lastTime = 0;
  let textRects = [], lastTextScan = -Infinity;
  function refreshTextRects(now) {
    if (now - lastTextScan < 240) return;
    lastTextScan = now;
    const next = [];
    const range = document.createRange();
    document.querySelectorAll('h1,h2,h3,h4,p,li,a,figcaption,blockquote,dt,dd,label,small,caption,td,th,span,strong,em').forEach((el) => {
      if (el.closest('.mast') || !el.textContent.trim() || el.closest('.js .reveal:not(.in)')) return;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.1) return;
      range.selectNodeContents(el);
      for (const rect of range.getClientRects()) {
        if (rect.width > 0 && rect.height > 0) next.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
      }
    });
    textRects = next;
  }
  function markTextCells() {
    textOverlapCells.fill(0);
    const bounds = canvas.getBoundingClientRect();
    const cellWidth = bounds.width / COLS, cellHeight = bounds.height / ROWS;
    if (!(cellWidth > 0 && cellHeight > 0)) return;
    for (const rect of textRects) {
      if (rect.left >= bounds.right || rect.right <= bounds.left || rect.top >= bounds.bottom || rect.bottom <= bounds.top) continue;
      const firstCol = clamp(Math.floor((Math.max(rect.left, bounds.left) - bounds.left) / cellWidth), 0, COLS - 1);
      const lastCol = clamp(Math.ceil((Math.min(rect.right, bounds.right) - bounds.left) / cellWidth) - 1, 0, COLS - 1);
      const firstRow = clamp(Math.floor((Math.max(rect.top, bounds.top) - bounds.top) / cellHeight), 0, ROWS - 1);
      const lastRow = clamp(Math.ceil((Math.min(rect.bottom, bounds.bottom) - bounds.top) / cellHeight) - 1, 0, ROWS - 1);
      for (let row = firstRow; row <= lastRow; row++) {
        textOverlapCells.fill(1, row * COLS + firstCol, row * COLS + lastCol + 1);
      }
    }
  }

  /* The masthead is fixed to the top of the window, so Jerry must never rise
     above its bottom edge: there he would be cut off and read as a small
     blob. minY() is the lowest top edge he is allowed to have. */
  const mastEl = document.querySelector('.mast');
  const minY = () => {
    const box = mastEl && mastEl.getBoundingClientRect();
    const bar = box && box.height ? box.bottom : 0;
    return Math.max(58, Math.round(bar) + 6);
  };
  const maxX = () => Math.max(8, window.innerWidth - W * SCALE - 8);
  const maxY = () => Math.max(minY() + 12, window.innerHeight - H * SCALE - 12);
  const depthOnPage = () => {
    const range = document.documentElement.scrollHeight - window.innerHeight;
    return range > 0 ? clamp(window.scrollY / range, 0, 1) : 0;
  };

  function setPosition(x, y, scale) {
    if (angryShake > 0) { x += (Math.random() - 0.5) * 7 * angryShake; y += (Math.random() - 0.5) * 7 * angryShake; }
    root.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(SCALE * scale * (1 + puff)).toFixed(3)})`;
    if (dialogue && !dialogue.hidden) positionDialogue();
  }

  function introProgress(now) {
    if (!arrivalIntro || reducedMotion) return 1;
    return smooth(0, 1, clamp((now - introStartedAt) / introDuration, 0, 1));
  }
  function positionIntroNote() {
    if (!arrivalIntro || introNote.hidden) return;
    const r = root.getBoundingClientRect();
    const noteWidth = introNote.offsetWidth || 190, noteHeight = introNote.offsetHeight || 120;
    const safeTop = (document.querySelector('.mast')?.getBoundingClientRect().bottom || 0) + 10;
    const maxLeft = Math.max(12, window.innerWidth - noteWidth - 12);
    const maxTop = Math.max(safeTop, window.innerHeight - noteHeight - 12);
    introNote.style.left = `${Math.round(clamp(r.left - noteWidth - 12, 12, maxLeft))}px`;
    introNote.style.top = `${Math.round(clamp(r.top + 46, safeTop, maxTop))}px`;
  }
  /* ---- Jerry's speech bubble ----
     Lines come from: a greeting, the story sections, theme switches, being poked and being left alone.
     Automatic lines are throttled so he never talks over himself or while you scroll quickly. */
  let hideTimer = 0, lastSayAt = 0, idleLines = 0, endSaid = false, backSaid = false, deepest = 0, fastBursts = 0, slowSaid = false;
  const spokenSections = new Set();
  const idleStart = Math.floor(Math.random() * 11);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  /* Every line he says lives in content/jerry-text.js. The lists written here
     are only the fallback, used when that file is missing or a key is empty. */
  const contentLines = (path, fallback) => {
    let node = window.JERRY_TEXT;
    const parts = path.split('.');
    for (let i = 0; i < parts.length && node != null; i++) node = node[parts[i]];
    if (!Array.isArray(node)) return fallback;
    const clean = node.filter((line) => typeof line === 'string' && line !== '');
    return clean.length ? clean : fallback;
  };
  const oneLine = (path, fallback) => pick(contentLines(path, [fallback]));

  const SECTION_LINES = {
    bright: contentLines('sections.bright', ['Oh, this one is a good memory.', 'Look at that smile.', 'I would frame this one.']),
    curious: contentLines('sections.curious', ['Hmm. Curious.', 'What are we looking at?', 'There is a story here.']),
    sunglasses: contentLines('sections.sunglasses', ['Very cool.', 'Look at you.', 'Stylish.']),
    wave: contentLines('sections.wave', ['Hi there!', 'Hello!', 'Wave back. Go on.']),
    dreamy: contentLines('sections.dreamy', ['Aww.', 'I could stay here a while.', 'Is it getting dusty in here?'])
  };
  const POKE_SEQ = contentLines('pokes', ['Ouch!', 'Hey!', 'Rude.', 'Okay, that hurts.', 'I am warning you.', 'Stop it.', 'Last warning.']);
  const POKE_AFTER = contentLines('pokesAgain', ['Again?!', 'I have more ink.', 'Do not test me.', 'Last. Warning.']);
  const hr = new Date().getHours();
  const idlePart = hr >= 23 || hr < 5 ? 'late' : hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : 'evening';
  const timeLine = hr >= 23 || hr < 5 ? 'It is late. Are you sleepy?' : hr < 12 ? 'Good morning, by the way.' : hr < 18 ? 'Nice afternoon for floating.' : 'Good evening.';
  const IDLE_LINES = contentLines('idle', [
    'You there?', 'Still here?', 'I will just float.', 'Take your time.', 'No rush. I live here.', 'Nice page, right?',
    'Fun fact: I have no brain. It is great.', 'Fun fact: I am mostly water. So are you.', 'Fun fact: some of my cousins never die.',
    'I do not have bones either.', 'Careful. I sting. Allegedly.'
  ]).concat(contentLines('idleByTime.' + idlePart, [timeLine]).slice(0, 1));
  const THEME_LINES = { paper: contentLines('theme.paper', ['Ooh. Paper.', 'Bright in here.', 'My eyes. I have none, but still.']), night: contentLines('theme.night', ['Back to the dark.', 'Ah, that is better.', 'Lights out. Good.']) };
  const dialogueBusy = () => !dialogue.hidden && dialogue.classList.contains('is-visible');
  function positionDialogue() {
    if (!dialogue || dialogue.hidden) return;
    /* Keep the bubble beside Jerry, on whichever side has room, so it never
       drifts to a far screen edge while he is somewhere else. */
    const box = root.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const w = dialogue.offsetWidth || 190, h = dialogue.offsetHeight || 70;
    const gap = 16, edge = 12;
    const safeTop = (document.querySelector('.mast')?.getBoundingClientRect().bottom || 0) + 8;
    const anchorX = box.left + box.width * 0.5;
    const anchorY = box.top + box.height * 0.27;
    const roomRight = vw - box.right;
    const roomLeft = box.left;
    const roomBelow = vh - box.bottom;
    const roomAbove = box.top - safeTop;
    let left, top, side;

    const fitsRight = roomRight >= w + gap + edge;
    const fitsLeft = roomLeft >= w + gap + edge;
    if (fitsRight || fitsLeft) {
      if (fitsRight && (!fitsLeft || roomRight >= roomLeft)) {
        left = box.right + gap; side = 'right';
      } else {
        left = box.left - gap - w; side = 'left';
      }
      top = clamp(anchorY - h * 0.5, safeTop, vh - h - edge);
      dialogue.style.setProperty('--tail-y', `${Math.round(clamp(anchorY - top, 16, h - 16))}px`);
    } else {
      const fitsBelow = roomBelow >= h + gap + edge;
      const fitsAbove = roomAbove >= h + gap + edge;
      if (fitsBelow || fitsAbove) {
        if (fitsBelow && (!fitsAbove || roomBelow >= roomAbove)) {
          top = box.bottom + gap; side = 'bottom';
        } else {
          top = box.top - gap - h; side = 'top';
        }
      } else {
        /* very short screen: use the roomier side and stay close to him */
        left = roomRight >= roomLeft ? box.right + gap : box.left - gap - w;
        side = roomRight >= roomLeft ? 'right' : 'left';
        top = anchorY - h * 0.5;
      }
      left = clamp(anchorX - w * 0.5, edge, vw - w - edge);
      top = clamp(top, safeTop, vh - h - edge);
      dialogue.style.setProperty('--tail-x', `${Math.round(clamp(anchorX - left, 16, w - 16))}px`);
    }

    dialogue.style.left = `${Math.round(left)}px`;
    dialogue.style.right = 'auto';
    dialogue.style.top = `${Math.round(top)}px`;
    dialogue.classList.toggle('is-left', side === 'left');
    dialogue.classList.toggle('is-top', side === 'top');
    dialogue.classList.toggle('is-bottom', side === 'bottom');
  }

  function hideDialogue() {
    if (!dialogue || dialogue.hidden) return;
    dialogue.classList.remove('is-visible');
    window.clearTimeout(typeTimer); window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => { dialogue.hidden = true; }, reducedMotion ? 0 : 320);
  }
  let typeTimer = 0;
  function showDialogue(text, ms = 3000) {
    if (!dialogue || !dialogueCopy) return;
    window.clearTimeout(dialogueTimer); window.clearTimeout(hideTimer); window.clearTimeout(typeTimer);
    lastSayAt = performance.now();
    /* typed-out text: the rest stays in the layout (invisible) so the bubble never resizes while typing */
    const typed = document.createElement('span'), rest = document.createElement('span');
    rest.style.visibility = 'hidden';
    dialogueCopy.replaceChildren(typed, rest);
    dialogue.hidden = false;
    positionDialogue();
    requestAnimationFrame(() => dialogue.classList.add('is-visible'));
    if (reducedMotion) { typed.textContent = text; }
    else {
      let n = 0; rest.textContent = text;
      (function type() {
        n++; typed.textContent = text.slice(0, n); rest.textContent = text.slice(n);
        if (n < text.length) typeTimer = window.setTimeout(type, 30);
      })();
    }
    dialogueTimer = window.setTimeout(hideDialogue, ms + (reducedMotion ? 0 : text.length * 30));
  }
  /* lines caused directly by something the reader did (switching theme, playing music) skip the throttle */
  const speak = (text, ms) => { if (!inkRunning) showDialogue(text, ms); };
  /* automatic lines: skipped while he is busy, you are scrolling fast, or the arrival note is up */
  function say(text, ms) {
    if (fastScrolling || dialogueBusy() || (arrivalIntro && !introNote.hidden) || performance.now() - lastSayAt < 7000) return false;
    showDialogue(text, ms);
    return true;
  }
  function scheduleIdleDialogue() {
    window.clearTimeout(idleDialogueTimer);
    idleDialogueTimer = window.setTimeout(() => {
      if (idleDialogueShown) return;
      if (fastScrolling || (arrivalIntro && !introNote.hidden) || dialogueBusy()) { scheduleIdleDialogue(); return; }
      idleDialogueShown = true;
      showDialogue(IDLE_LINES[(idleStart + idleLines++ * 5) % IDLE_LINES.length], 3000);
    }, 12000);
  }
  let introDismissTimer = 0;
  function hideIntroNote() {
    if (!arrivalIntro || introNote.hidden) return;
    window.clearTimeout(introDismissTimer);
    introNote.classList.remove('is-visible');
    window.setTimeout(() => {
      introNote.hidden = true;
      document.documentElement.classList.remove('jellyfish-arrival');
    }, reducedMotion ? 30 : 500);
  }
  function showIntroNote() {
    if (!arrivalIntro) return;
    introNote.hidden = false;
    positionIntroNote();
    requestAnimationFrame(() => introNote.classList.add('is-visible'));
    introNote.querySelector('.jellyfish-intro__dismiss')?.addEventListener('click', hideIntroNote, { once: true });
    introDismissTimer = window.setTimeout(hideIntroNote, 7500);
  }

  function readjustIdleAnchor() {
    const limit = maxX();
    idleAnchorX = clamp(currentX, 8, limit);
    const hp = clamp((idleAnchorX - 8) / Math.max(1, limit - 8), 0, 1);
    idleXPhase = Math.asin(hp * 2 - 1);
    idleYPhase = -Math.PI / 2;
    idleDrift = 0;
  }

  /* ---- he has had enough: Jerry floods the page with living digital ink ----
     One fixed canvas, one low-resolution density grid, one pre-rendered glyph
     atlas. Every frame the grid is rebuilt: a domain-warped flood front, long
     curling tendrils, a contact shock ring and the clear bubble around Jerry.
     It is painted twice: a smooth tinted body scaled up from one pixel per cell,
     then tiny `0`/`1` glyphs blitted from the atlas, then a blurred copy of the
     bright cells composited with `lighter` for bloom. Everything is removed when
     the drain finishes, so he can lose his temper again later.

     Single file: this block also injects its own stylesheet (INK_CSS) while the
     effect runs, so nothing has to be added to home.html. */
  let pokeTimes = [], inkCooldownUntil = 0, inkRunning = false, rages = 0, puff = 0;

  /* ---- tunables ---- */
  const INK = {
    cellW: 7,              // glyph cell width, px (desktop)
    cellH: 10,             // glyph cell height, px (desktop); 8-10 px tall digits
    cellWLow: 9,           // coarser grid for narrow screens
    cellHLow: 13,
    narrowAt: 760,         // viewport width below this uses the coarse grid
    glyphs: ['.', ',', ':', "'", '+', '*', '0', '1'], // edges -> body
    shades: 14,            // atlas rows: abyss navy -> pale crest
    bloom: 0.42,           // strength of the blurred bright layer
    dprCap: 2,             // never render above 2x
    tendrils: 18,          // sting tendrils (12-20 per the brief)
    floodMs: 1600,         // ragged front crosses the screen in this long
    holdUntil: 4400,       // ms of full coverage before the ink starts to drain
    drainMs: 2500,         // top-to-bottom drain
    contactAt: 1000,       // sting lands here (flood begins)
    lungeAt: 520,          // he lunges here
    shockMs: 340           // contact ring
  };

  /* ---- stylesheet, injected by this same block (paste nothing into home.html) ---- */
  const INK_CSS = `
  .jellyfish-ink {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 200;
    pointer-events: none;
  }

  /* Jerry and his voice stay above the flood */
  html.jellyfish-inked #asciiJellyfish { z-index: 210; }
  html.jellyfish-inked .jellyfish-dialogue { z-index: 211; }

  /* the ASCII shock burst where he stings */
  .jellyfish-sting {
    position: fixed;
    z-index: 212;
    margin: 0;
    padding: 0;
    transform: translate(-50%, -50%);
    pointer-events: none;
    white-space: pre;
    text-align: center;
    font: 600 11px/1.05 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    letter-spacing: 0.02em;
    color: #a8ecff;
    text-shadow:
      0 0 6px rgba(111, 214, 255, 0.85),
      0 0 18px rgba(47, 125, 255, 0.55);
    will-change: transform, opacity, filter;
    animation: stingBurst 640ms cubic-bezier(0.16, 0.84, 0.3, 1) forwards;
  }

  @keyframes stingBurst {
    0% {
      opacity: 0;
      transform: translate(-50%, -50%) scale(0.35);
      filter: blur(0);
    }
    18% {
      opacity: 1;
      transform: translate(-50%, -50%) scale(1.04);
    }
    100% {
      opacity: 0;
      transform: translate(-50%, -50%) scale(1.9);
      filter: blur(2px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .jellyfish-sting {
      animation-duration: 1ms;
    }
  }
  `;

  function startInk(px, py) {
    if (inkRunning) return;
    inkRunning = true;
    rages++;
    pokeTimes = [];
    showDialogue(rages > 1 ? oneLine('ink.again', 'That is it. AGAIN.') : oneLine('ink.start', 'Okay. That is enough.'), 1400);

    if (reducedMotion) {
      window.setTimeout(() => {
        inkRunning = false;
        speak(oneLine('ink.gentle', 'Please be gentle.'), 2400);
      }, 2200);
      return;
    }

    const cfg = INK;
    const narrow = window.innerWidth < cfg.narrowAt;
    const cellW = narrow ? cfg.cellWLow : cfg.cellW;
    const cellH = narrow ? cfg.cellHLow : cfg.cellH;
    const dpr = Math.min(cfg.dprCap, window.devicePixelRatio || 1);
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const gw = Math.ceil(vw / cellW) + 1;
    const gh = Math.ceil(vh / cellH) + 1;
    const ncell = gw * gh;
    const paintW = gw * cellW, paintH = gh * cellH;
    const glyphs = cfg.glyphs, ng = glyphs.length, shades = cfg.shades;
    const cwD = Math.max(2, Math.round(cellW * dpr));
    const chD = Math.max(2, Math.round(cellH * dpr));
    const GI_DOT = Math.max(0, glyphs.indexOf('.'));
    const GI_COMMA = Math.max(0, glyphs.indexOf(','));
    const GI_COLON = Math.max(0, glyphs.indexOf(':'));
    const GI_APOS = Math.max(0, glyphs.indexOf("'"));
    const GI_PLUS = Math.max(0, glyphs.indexOf('+'));
    const GI_STAR = Math.max(0, glyphs.indexOf('*'));
    const GI_ZERO = Math.max(0, glyphs.indexOf('0'));
    const GI_ONE = Math.max(0, glyphs.indexOf('1'));

    /* ---- layers ---- */
    const view = document.createElement('canvas');
    view.className = 'jellyfish-ink';
    view.width = Math.round(vw * dpr);
    view.height = Math.round(vh * dpr);
    view.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:200;pointer-events:none;';
    const vctx = view.getContext('2d');
    if (!vctx) {
      inkRunning = false;
      return;
    }
    document.body.appendChild(view);
    let styleEl = null;
    if (!document.getElementById('jellyfish-ink-style')) {
      styleEl = document.createElement('style');
      styleEl.id = 'jellyfish-ink-style';
      styleEl.textContent = INK_CSS;
      document.head.appendChild(styleEl);
    }
    document.documentElement.classList.add('jellyfish-inked');
    const prevZ = root.style.zIndex;
    const prevDialogueZ = dialogue ? dialogue.style.zIndex : '';
    root.style.zIndex = '210';
    if (dialogue) dialogue.style.zIndex = '211';
    vctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    /* one pixel per cell: the smooth ink body, scaled up over the viewport */
    const bodyCanvas = document.createElement('canvas');
    bodyCanvas.width = gw;
    bodyCanvas.height = gh;
    const bodyCtx = bodyCanvas.getContext('2d');
    const bodyImg = bodyCtx.createImageData(gw, gh);

    /* one pixel per cell again: the bright cells the bloom is built from */
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = gw;
    glowCanvas.height = gh;
    const glowCtx = glowCanvas.getContext('2d');
    const glowImg = glowCtx.createImageData(gw, gh);

    /* ---- glyph atlas: every glyph in every shade, baked once ---- */
    const atlas = document.createElement('canvas');
    atlas.width = ng * cwD;
    atlas.height = shades * chD;
    const actx = atlas.getContext('2d');
    actx.textAlign = 'center';
    actx.textBaseline = 'middle';
    actx.font = '600 ' + Math.round(chD * 0.86) + 'px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    const PAL = [
      [3, 10, 46],     // abyss
      [6, 18, 74],     // deep navy
      [11, 42, 140],   // midnight
      [18, 63, 196],   // cobalt
      [47, 125, 255],  // electric azure
      [74, 163, 255],  // sky
      [111, 214, 255], // cyan glint
      [168, 236, 255], // pale cyan
      [230, 247, 255]  // crest white
    ];
    const VIOLET = [75, 63, 209];
    for (let s = 0; s < shades; s++) {
      const u = s / (shades - 1);
      const k = u * (PAL.length - 1);
      const i0 = Math.min(PAL.length - 2, Math.floor(k));
      const f = k - i0;
      let r = Math.round(PAL[i0][0] + (PAL[i0 + 1][0] - PAL[i0][0]) * f);
      let g = Math.round(PAL[i0][1] + (PAL[i0 + 1][1] - PAL[i0][1]) * f);
      let b = Math.round(PAL[i0][2] + (PAL[i0 + 1][2] - PAL[i0][2]) * f);
      if (u < 0.24) { // a whisper of violet in the deepest shadow
        const v = (0.24 - u) / 0.24 * 0.45;
        r = Math.round(r + (VIOLET[0] - r) * v);
        g = Math.round(g + (VIOLET[1] - g) * v);
        b = Math.round(b + (VIOLET[2] - b) * v);
      }
      actx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
      for (let i = 0; i < ng; i++) {
        actx.fillText(glyphs[i], i * cwD + cwD / 2, s * chD + chD / 2 + chD * 0.02);
      }
    }

    /* ---- body LUT: thin = lighter blue haze, thick = abyss navy ---- */
    const BODY_N = 33;
    const bodyRGB = new Uint8Array(BODY_N * 3);
    const bodyAlpha = new Uint8Array(BODY_N);
    const BODY_C = [
      [74, 156, 232],
      [30, 96, 202],
      [11, 42, 140],
      [6, 18, 74],
      [3, 10, 46]
    ];
    for (let i = 0; i < BODY_N; i++) {
      const u = i / (BODY_N - 1);
      const k = u * (BODY_C.length - 1);
      const i0 = Math.min(BODY_C.length - 2, Math.floor(k));
      const f = k - i0;
      let r = BODY_C[i0][0] + (BODY_C[i0 + 1][0] - BODY_C[i0][0]) * f;
      let g = BODY_C[i0][1] + (BODY_C[i0 + 1][1] - BODY_C[i0][1]) * f;
      let b = BODY_C[i0][2] + (BODY_C[i0 + 1][2] - BODY_C[i0][2]) * f;
      if (u > 0.84) { // sparing violet-indigo in the deepest ink
        const v = (u - 0.84) / 0.16 * 0.22;
        r += (VIOLET[0] - r) * v;
        g += (VIOLET[1] - g) * v;
        b += (VIOLET[2] - b) * v;
      }
      bodyRGB[i * 3] = r;
      bodyRGB[i * 3 + 1] = g;
      bodyRGB[i * 3 + 2] = b;
      bodyAlpha[i] = Math.round(242 * Math.pow(u, 0.72));
    }

    /* ---- smooth wrap-around noise, sampled with a domain warp ---- */
    const TEX = 128, MASK = TEX - 1;
    function makeTex() {
      const a = new Float32Array(TEX * TEX);
      const b = new Float32Array(TEX * TEX);
      for (let i = 0; i < a.length; i++) a[i] = Math.random();
      for (let pass = 0; pass < 3; pass++) {
        for (let y = 0; y < TEX; y++) {
          const up = ((y - 1) & MASK) * TEX, cur = y * TEX, dn = ((y + 1) & MASK) * TEX;
          for (let x = 0; x < TEX; x++) {
            const l = (x - 1) & MASK, r = (x + 1) & MASK;
            b[cur + x] = (a[up + l] + a[up + x] + a[up + r] +
                          a[cur + l] + a[cur + x] * 2 + a[cur + r] +
                          a[dn + l] + a[dn + x] + a[dn + r]) * 0.111111;
          }
        }
        a.set(b);
      }
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < a.length; i++) {
        const v = a[i];
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      const inv = 1 / Math.max(0.0001, hi - lo);
      for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) * inv;
      return a;
    }
    const texA = makeTex(), texB = makeTex(), texC = makeTex();

    function samp(tex, x, y) {
      const xi = Math.floor(x), yi = Math.floor(y);
      const fx = x - xi, fy = y - yi;
      const x0 = xi & MASK, x1 = (xi + 1) & MASK;
      const y0 = (yi & MASK) * TEX, y1 = ((yi + 1) & MASK) * TEX;
      const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const top = tex[y0 + x0] + (tex[y0 + x1] - tex[y0 + x0]) * u;
      const bot = tex[y1 + x0] + (tex[y1 + x1] - tex[y1 + x0]) * u;
      return top + (bot - top) * v;
    }

    /* ---- per-run buffers (allocated once, never in the frame loop) ---- */
    const dens = new Float32Array(ncell);
    const heat = new Float32Array(ncell);
    const halo = new Float32Array(ncell);
    const glyphBuf = new Int32Array(ncell);
    const colX = new Float32Array(gw);
    const rowY = new Float32Array(gh);
    const vig = new Float32Array(ncell);
    for (let x = 0; x < gw; x++) colX[x] = x * cellW + cellW * 0.5;
    for (let y = 0; y < gh; y++) {
      rowY[y] = y * cellH + cellH * 0.5;
      const ny = (rowY[y] / vh) * 2 - 1;
      for (let x = 0; x < gw; x++) {
        const nx = (colX[x] / vw) * 2 - 1;
        vig[y * gw + x] = 1 - 0.2 * (nx * nx + ny * ny);
      }
    }

    const maxR = Math.hypot(Math.max(px, vw - px), Math.max(py, vh - py)) * 1.15;
    const jolt = document.querySelector('main');

    /* ---- tendrils: 18 whips, thick at the root, hair-thin at the tip ---- */
    const tendrils = [];
    for (let i = 0; i < cfg.tendrils; i++) {
      tendrils.push({
        a: i / cfg.tendrils * Math.PI * 2 + (Math.random() - 0.5) * 0.6,
        curl: (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.95),
        len: 0.5 + Math.random() * 0.9,
        root: 1.3 + Math.random() * 1.9,
        phase: Math.random() * 6.283,
        speed: 0.45 + Math.random() * 0.8
      });
    }

    function stamp(cx, cy, radius, power) {
      const r = radius < 0.7 ? 0.7 : radius;
      const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(gw - 1, Math.ceil(cx + r));
      const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(gh - 1, Math.ceil(cy + r));
      if (x0 > x1 || y0 > y1) return;
      const inv = 1 / (r * r);
      for (let y = y0; y <= y1; y++) {
        const dy = y - cy, dy2 = dy * dy, row = y * gw;
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx;
          const q = (dx * dx + dy2) * inv;
          if (q >= 1) continue;
          const f = power * (1 - q) * (1 - q);
          if (f <= 0) continue;
          const i = row + x;
          const v = dens[i] + f;
          dens[i] = v > 1.4 ? 1.4 : v;
        }
      }
    }

    function paintTendrils(tSec, grow) {
      const ox = px / cellW, oy = py / cellH;
      const reach = (narrow ? 1.05 : 1.25) * Math.max(gw, gh);
      for (let k = 0; k < tendrils.length; k++) {
        const m = tendrils[k];
        const g = smooth(0, 1, clamp(grow * 1.7 - k * 0.02, 0, 1));
        if (g <= 0.001) continue;
        const L = reach * m.len * g;
        const steps = Math.max(8, Math.min(90, Math.round(L * 1.1)));
        const curl = m.curl * (0.75 + 0.4 * Math.sin(tSec * m.speed + m.phase));
        for (let s = 1; s <= steps; s++) {
          const u = s / steps;
          const ang = m.a + curl * u * u * 1.5 + Math.sin(tSec * 0.8 + m.phase + u * 3.4) * 0.3 * u;
          const d = L * u;
          const cx = ox + Math.cos(ang) * d;
          const cy = oy + Math.sin(ang) * d;
          const rad = m.root * (1 - u) * (1 - u) + 0.6;
          stamp(cx, cy, rad, (1.05 / rad) * (1 - 0.55 * u));
        }
      }
    }

    /* ---- rising digits, like bright bubbles in the hold ---- */
    const sparks = [];
    for (let i = 0; i < 24; i++) sparks.push({ x: 0, y: 0, vx: 0, vy: 0, age: 1, life: 1 });
    let sparkClock = 0, sparkCursor = 0;

    function spawnSpark() {
      sparkCursor = (sparkCursor + 1) % sparks.length;
      const s = sparks[sparkCursor];
      s.x = clamp(px + (Math.random() - 0.5) * Math.min(vw, 900), 0, vw - cellW);
      s.y = clamp(py + (Math.random() - 0.35) * Math.min(vh, 700), 0, vh - cellH);
      s.vx = (Math.random() - 0.5) * 14;
      s.vy = -(24 + Math.random() * 44);
      s.age = 0;
      s.life = 1.3 + Math.random() * 1.9;
    }

    function updateSparks(dt, t) {
      const alive = t > cfg.contactAt + 350 && t < cfg.holdUntil + cfg.drainMs * 0.7;
      if (alive) {
        sparkClock -= dt;
        if (sparkClock <= 0) {
          spawnSpark();
          sparkClock = 0.09 + Math.random() * 0.17;
        }
      }
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        if (s.age >= s.life) continue;
        s.age += dt;
        s.x += (s.vx + Math.sin((s.age + i * 0.7) * 2.3) * 10) * dt;
        s.y += s.vy * dt;
        s.vy -= 7 * dt;
      }
    }

    /* ---- contact burst ---- */
    const SHOCK = [
      ['  \\ | /  ', ' --(*)-- ', '  / | \\  '],
      [' . \\ | / . ', ' . \\ | / . ', ' ---- (@) ---- ', ' . / | \\ . ', ' . / | \\ . '],
      [' . . \\ | / . . ', ' . \\ \\|/ / . ', ' --- --- (##) --- --- ', " ' / /|\\ \\ ' ", " ' . / | \\ . ' "]
    ];

    const started = performance.now();
    let lastNow = 0, raf = 0, done = false, ending = false;
    let lunged = false, stung = false, lineStage = 0, burstEl = null;
    const timers = [];

    function showStingBurst(x, y) {
      const burst = document.createElement('pre');
      burst.className = 'jellyfish-sting';
      burst.style.left = x + 'px';
      burst.style.top = y + 'px';
      burst.setAttribute('aria-hidden', 'true');
      burst.textContent = SHOCK[0].join('\n');
      document.body.appendChild(burst);
      burstEl = burst;
      let f = 0;
      const iv = window.setInterval(() => {
        f = Math.min(f + 1, SHOCK.length - 1);
        burst.textContent = SHOCK[f].join('\n');
      }, 90);
      timers.push(iv);
      timers.push(window.setTimeout(() => {
        window.clearInterval(iv);
        if (burst.parentNode) burst.parentNode.removeChild(burst);
        if (burstEl === burst) burstEl = null;
      }, 640));
    }

    function drawSparks() {
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        if (s.age >= s.life) continue;
        const f = s.age / s.life;
        vctx.globalAlpha = clamp(1 - f * f, 0, 1);
        const x = Math.round(s.x / cellW) * cellW;
        const y = Math.round(s.y / cellH) * cellH;
        vctx.drawImage(atlas, GI_ONE * cwD, (shades - 1) * chD, cwD, chD, x, y, cellW, cellH);
      }
      vctx.globalAlpha = 1;
    }

    function teardown() {
      if (done) return;
      done = true;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      for (let i = 0; i < timers.length; i++) {
        clearTimeout(timers[i]);
        clearInterval(timers[i]);
      }
      timers.length = 0;
      window.removeEventListener('resize', onResize);
      document.documentElement.classList.remove('jellyfish-inked');
      if (burstEl && burstEl.parentNode) burstEl.parentNode.removeChild(burstEl);
      burstEl = null;
      if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
      styleEl = null;
      if (view.parentNode) view.parentNode.removeChild(view);
      root.style.zIndex = prevZ;
      if (dialogue) dialogue.style.zIndex = prevDialogueZ;
      angry = 0;
      angryShake = 0;
      puff = 0;
      inkRunning = false;
      pokeTimes = [];
    }

    function finish() {
      if (ending || done) return;
      ending = true;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      view.style.transition = 'opacity 280ms ease-out';
      view.style.opacity = '0';
      window.setTimeout(teardown, 300);
      window.setTimeout(() => {
        showDialogue(pick(contentLines('ink.sorry', [
          'Sorry. I overreact.',
          'I will wash that off later.',
          'Do not tell the others.',
          'That was not my best moment.'
        ])), 2600);
      }, 700);
    }

    /* A phone's address bar changes innerHeight while scrolling: only give up
       when the viewport really changed shape. */
    function onResize() {
      if (done || ending) return;
      if (Math.abs(window.innerWidth - vw) > 28 || Math.abs(window.innerHeight - vh) > 240) teardown();
    }

    function frame(now) {
      if (done) return;
      const t = now - started;
      const dt = lastNow ? Math.min(0.06, (now - lastNow) / 1000) : 0.016;
      lastNow = now;
      const tSec = t * 0.001;

      /* ---- Jerry's temper, frame by frame ---- */
      if (t < cfg.lungeAt) {
        puff = 0.22 * Math.sin((t / cfg.lungeAt) * Math.PI * 0.5);
      } else {
        puff = Math.max(0.05, 0.22 - (t - cfg.lungeAt) / 500 * 0.17) +
          0.04 * Math.sin(t / 130) * (t < cfg.holdUntil ? 1 : 0);
      }
      angry = Math.min(1, t / 700) * (t < cfg.holdUntil + cfg.drainMs * 0.6
        ? 1
        : Math.max(0, 1 - (t - cfg.holdUntil - cfg.drainMs * 0.6) / 900));

      const attack = t - cfg.contactAt;
      const grow = attack <= 0 ? 0 : clamp(attack / cfg.floodMs, 0, 1);
      const growE = smooth(0, 1, grow);
      const drain = clamp((t - cfg.holdUntil) / cfg.drainMs, 0, 1);

      if (t > cfg.lungeAt && !lunged) {
        lunged = true;
        angryShake = 0.6;
        corkscrew = Math.random() < 0.5 ? -0.8 : 0.8;
        ruffle = 1.3;
        tricks.corkscrew();
        showDialogue(oneLine('ink.lunge', 'Take that!'), 900);
        const cx = currentX + W * SCALE * 0.5, cy = currentY + H * SCALE * 0.3;
        const d = Math.hypot(px - cx, py - cy) || 1;
        dartVX = (px - cx) / d * 1500;
        dartVY = (py - cy) / d * 1500;
        excite = 1;
        glow = 1;
      }

      if (t >= cfg.contactAt && !stung) {
        stung = true;
        angryShake = 0.35;
        tricks.flash();
        tricks.bellBloom();
        showStingBurst(px, py);
        if (jolt && typeof jolt.animate === 'function') {
          jolt.animate([
            { transform: 'translate(0,0)' },
            { transform: 'translate(-7px,4px)' },
            { transform: 'translate(6px,-5px)' },
            { transform: 'translate(-4px,2px)' },
            { transform: 'translate(0,0)' }
          ], { duration: 340, easing: 'ease-out' });
        }
      }

      if (t > 2000 && lineStage === 0) {
        lineStage = 1;
        showDialogue(pick(contentLines('ink.attack', ['Ink attack!', 'Blue everything!', 'Swim in it.'])), 1000);
      }
      if (t > 2900 && lineStage === 1) {
        lineStage = 2;
        showDialogue(oneLine('ink.warned', 'You were warned.'), 1400);
      }
      if (t > cfg.holdUntil + 500 && lineStage === 2) {
        lineStage = 3;
        showDialogue(pick(contentLines('ink.drain', [
          'Now look what you made me do.',
          'I did not want to do that.',
          'It is draining. Finally.'
        ])), 1600);
      }

      updateSparks(dt, t);

      /* ---- rebuild the density grid ---- */
      dens.fill(0);
      heat.fill(0);
      halo.fill(0);
      glyphBuf.fill(-1);

      const jx = currentX + W * SCALE * 0.5;
      const jy = currentY + H * SCALE * 0.27;
      const bubbleR = (52 + 7 * Math.sin(pulse * Math.PI * 2)) * (narrow ? 0.85 : 1);

      if (attack <= 0) {
        /* a faint smear of ink behind him as he lunges in */
        if (t > cfg.lungeAt) {
          stamp(jx / cellW, jy / cellH, 3.4, 0.5);
          stamp(jx / cellW, (jy + 16) / cellH, 2.4, 0.3);
        }
      } else {
        const shockOn = attack < cfg.shockMs;
        const shockU = shockOn ? attack / cfg.shockMs : 1;
        const shockE = 1 - (1 - shockU) * (1 - shockU) * (1 - shockU);
        const shockR = cellW * (3 + 74 * shockE);
        const shockW = cellW * (5.5 * (1 - shockU) + 1.6);
        const edgeBase = maxR * (0.12 + 1.2 * growE);
        const warpAmt = cellW * (2.5 + 9 * growE);
        const drift = drain * 1.6;

        paintTendrils(tSec, grow);

        for (let gy = 0, i = 0; gy < gh; gy++) {
          const y = rowY[gy];
          const yn = y / vh;
          for (let gx = 0; gx < gw; gx++, i++) {
            const x = colX[gx];
            const fx = gx * 0.11;
            const fy = gy * 0.13 + drift;

            /* slow domain-warped current: light and dark blues travel through */
            let flow;
            if (narrow) {
              flow = samp(texA, fx + tSec * 0.22, fy + tSec * 0.15);
            } else {
              const wx = samp(texB, fx * 0.55 + tSec * 0.42, fy * 0.55 - tSec * 0.27) - 0.5;
              const wy = samp(texC, fx * 0.55 - tSec * 0.31, fy * 0.55 + tSec * 0.38) - 0.5;
              flow = samp(texA, fx + wx * 2.8, fy + wy * 2.8);
            }

            let d = 0, h = 0;
            const dx = x - px, dy = y - py;
            const r = Math.sqrt(dx * dx + dy * dy);
            const edge = edgeBase + (flow - 0.5) * 2 * warpAmt;
            const front = edge - r;
            const feather = cellW * (3.2 + 3.4 * flow);
            if (front > -feather) {
              const u = clamp(front / feather, 0, 1);
              d = u * u * (3 - 2 * u) * (0.8 + 0.32 * flow);
            }

            /* droplets thrown ahead of the ragged front */
            if (r > edge - feather && r < edge + cellW * 30 && d < 0.3) {
              const dn = samp(texB, fx * 2.2 + 4.1, fy * 2.2 + 2.7);
              const drop = smooth(0.64, 0.84, dn) * (1 - clamp((r - edge) / (cellW * 30), 0, 1));
              if (drop * 0.9 > d) d = drop * 0.9;
            }

            /* contact: one crisp ring of digits racing outward */
            if (shockOn) {
              const q = (r - shockR - (flow - 0.5) * cellW * 7) / shockW;
              if (q > -3 && q < 3) {
                const ring = Math.exp(-q * q) * (1 - shockU);
                if (ring > d) d = ring;
                if (ring > h) h = ring;
              }
            }

            /* Jerry's bubble: ink parts around him and breathes with his pulse */
            const jdx = x - jx, jdy = y - jy;
            const jd2 = jdx * jdx + jdy * jdy;
            const bOuter = bubbleR * 2.1;
            if (jd2 < bOuter * bOuter) {
              const jd = Math.sqrt(jd2);
              d *= smooth(0, 1, clamp((jd - bubbleR * 0.52) / (bubbleR * 0.8), 0, 1));
              const rq = (jd - bubbleR) / (bubbleR * 0.28);
              const rim = Math.exp(-rq * rq) * 0.62;
              if (rim > h) h = rim;
              halo[i] = 1 - smooth(0, 1, clamp((jd - bubbleR * 0.6) / (bubbleR * 1.9), 0, 1));
            }

            /* drain: the top lets go first, ragged rivulets run down */
            if (drain > 0) {
              const riv = (samp(texA, gx * 0.17 + 11.3, tSec * 0.05 + 7.7) - 0.5) * 0.36;
              const line = drain * 1.4 - 0.22 + riv;
              const local = yn - line;
              d *= smooth(0, 1, clamp((local + 0.09) / 0.2, 0, 1));
              d *= 1 - 0.55 * drain * drain;
              d *= 1 - smooth(0.84, 1, drain);
              const e = Math.exp(-((local - 0.04) / 0.08) * ((local - 0.04) / 0.08)) * (1 - drain * 0.65);
              if (e > h) h = e;
            }

            if (d > 0.02) {
              dens[i] = d;
              if (h > heat[i]) heat[i] = h;
            }
          }
        }
      }

      /* ---- paint the body, one pixel per cell, then the digits on top ---- */
      const bd = bodyImg.data, gd = glowImg.data;
      bd.fill(0);
      gd.fill(0);

      for (let gy = 0, i = 0; gy < gh; gy++) {
        for (let gx = 0; gx < gw; gx++, i++) {
          const d = dens[i];
          if (d < 0.045) continue;

          const dl = gx > 0 ? dens[i - 1] : d;
          const dr = gx < gw - 1 ? dens[i + 1] : d;
          const du = gy > 0 ? dens[i - gw] : d;
          const dd = gy < gh - 1 ? dens[i + gw] : d;
          const crest = clamp((dl + du - dr - dd) * 1.8, -0.5, 0.85);
          const hv = heat[i];
          let b = (0.24 + 0.5 * d + 0.3 * crest + 0.6 * hv) * vig[i];
          b = b < 0 ? 0 : b > 1 ? 1 : b;

          const cover = clamp((d - 0.04) / 0.75, 0, 1);
          const li = (cover * (BODY_N - 1)) | 0;
          let cr = bodyRGB[li * 3], cg = bodyRGB[li * 3 + 1], cb = bodyRGB[li * 3 + 2];
          let ca = bodyAlpha[li];
          const hl = halo[i];
          if (hl > 0.02) {
            const k = hl * 0.38;
            cr += (6 - cr) * k;
            cg += (14 - cg) * k;
            cb += (50 - cb) * k;
            const ha = 70 * hl;
            if (ha > ca) ca = ha;
          }
          const p = i * 4;
          bd[p] = cr;
          bd[p + 1] = cg;
          bd[p + 2] = cb;
          bd[p + 3] = ca;

          const gl = b > 0.58 ? (b - 0.58) * 2.2 : 0;
          if (gl > 0.02) {
            gd[p] = 150;
            gd[p + 1] = 224;
            gd[p + 2] = 255;
            gd[p + 3] = gl > 1 ? 255 : (gl * 200) | 0;
          }

          /* presence and glyph from density plus a slow, staggered hash */
          const presence = 0.2 + 0.8 * clamp(d * 1.5, 0, 1);
          const step = (tSec * 4.5 + ((i * 97) & 255) / 256) | 0;
          let hh = (Math.imul(i, 0x27d4eb2d) ^ Math.imul(step, 0x165667b1)) >>> 0;
          hh ^= hh >>> 15;
          hh = Math.imul(hh, 0x85ebca6b) >>> 0;
          hh ^= hh >>> 13;
          if ((hh & 1023) * 0.0009765625 > presence) continue;

          let gi;
          if (d > 0.62) {
            gi = (hh & 7) < 5 ? GI_ONE : GI_ZERO;
          } else if (d > 0.3) {
            const k = (hh >>> 3) & 7;
            gi = k < 3 ? GI_ONE : k < 5 ? GI_ZERO : k < 6 ? GI_COLON : k < 7 ? GI_PLUS : GI_STAR;
          } else {
            const k = (hh >>> 5) & 7;
            gi = k < 3 ? GI_DOT : k < 5 ? GI_COMMA : k < 7 ? GI_COLON : GI_APOS;
          }
          const bucket = clamp((b * (shades - 1) + 0.5) | 0, 0, shades - 1);
          glyphBuf[i] = bucket * ng + gi;
        }
      }

      vctx.clearRect(0, 0, vw, vh);
      bodyCtx.putImageData(bodyImg, 0, 0);
      vctx.imageSmoothingEnabled = true;
      vctx.imageSmoothingQuality = narrow ? 'low' : 'high';
      vctx.drawImage(bodyCanvas, 0, 0, paintW, paintH);

      vctx.imageSmoothingEnabled = false;
      for (let gy = 0, i = 0; gy < gh; gy++) {
        const y = gy * cellH;
        for (let gx = 0; gx < gw; gx++, i++) {
          const a = glyphBuf[i];
          if (a < 0) continue;
          const gi = a % ng;
          const bucket = (a / ng) | 0;
          vctx.drawImage(atlas, gi * cwD, bucket * chD, cwD, chD, gx * cellW, y, cellW, cellH);
        }
      }
      vctx.imageSmoothingEnabled = true;

      drawSparks();

      /* bloom: a blurred, bright copy of the crests, added on top */
      if (!narrow && cfg.bloom > 0) {
        glowCtx.putImageData(glowImg, 0, 0);
        vctx.globalCompositeOperation = 'lighter';
        vctx.globalAlpha = cfg.bloom;
        vctx.filter = 'blur(4px)';
        vctx.drawImage(glowCanvas, 0, 0, paintW, paintH);
        vctx.filter = 'none';
        vctx.globalAlpha = 1;
        vctx.globalCompositeOperation = 'source-over';
      }

      if (t > cfg.holdUntil + cfg.drainMs + 120) {
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    window.addEventListener('resize', onResize, { passive: true });
    angryShake = 1;
    tricks.tentacleFan();
    tricks.pulseCascade();
    timers.push(window.setTimeout(() => {
      if (!done) tricks.flash();
    }, 250));

    /* wind-up: he pulls back from the spot you poked him */
    {
      const cx = currentX + W * SCALE * 0.5, cy = currentY + H * SCALE * 0.3;
      const d = Math.hypot(cx - px, cy - py) || 1;
      dartVX = (cx - px) / d * 260;
      dartVY = (cy - py) / d * 260;
    }

    raf = requestAnimationFrame(frame);
  }

  /* ---- a few more things worth a comment ---- */
  const bgMusic = document.getElementById('bgMusic');
  let musicPlayed = false, musicPaused = false;
  bgMusic?.addEventListener('play', () => { if (!musicPlayed) { musicPlayed = true; speak(oneLine('music.play', 'Good song.'), 2400); } });
  bgMusic?.addEventListener('pause', () => { if (musicPlayed && !musicPaused) { musicPaused = true; speak(oneLine('music.pause', 'Aw. I was dancing.'), 2600); } });
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = performance.now(); return; }
    if (hiddenAt && performance.now() - hiddenAt > 20000) window.setTimeout(() => say(oneLine('scroll.return', 'Oh, you are back.'), 2400), 900);
  });
  window.setTimeout(() => say(oneLine('scroll.long', 'Still reading? I am touched.'), 3000), 150000);
  function commentOnScroll() {
    const d = depthOnPage();
    deepest = Math.max(deepest, d);
    if (!endSaid && d > 0.94) { endSaid = true; window.setTimeout(() => say(oneLine('scroll.end', 'That is the end. Go back up?'), 3000), 700); }
    if (!backSaid && deepest > 0.5 && d < 0.04) { backSaid = true; window.setTimeout(() => say(oneLine('scroll.top', 'Back at the top. Again?'), 2600), 700); }
  }

  const wake = () => { lastActive = performance.now(); };

  function onScroll() {
    const now = performance.now();
    const elapsed = Math.max(8, now - lastScrollAt);
    const speed = Math.abs(window.scrollY - lastScrollY) / elapsed;
    lastScrollY = window.scrollY;
    lastScrollAt = now;
    idleDialogueShown = false;
    hideDialogue();
    scheduleIdleDialogue();
    wake();
    if (reducedMotion) return;
    commentOnScroll();
    if (speed > 1.25) {
      if (!fastScrolling && ++fastBursts === 4 && !slowSaid) { slowSaid = true; window.setTimeout(() => say(oneLine('scroll.fast', 'Slow down. You will miss things.'), 3000), 1200); }
      fastScrolling = true;
      root.dataset.scroll = 'fast';
      window.clearTimeout(moodSettleTimer);
    }
    diving = true;
    scrollDepth = depthOnPage();
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => { diving = false; readjustIdleAnchor(); }, 760);
    window.clearTimeout(scrollSettleTimer);
    scrollSettleTimer = window.setTimeout(() => {
      fastScrolling = false;
      root.dataset.scroll = 'settled';
      requestMood(activeSpreadMood);
    }, 480);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; wake(); }, { passive: true });
  window.addEventListener('keydown', wake, { passive: true });
  // Fish rush past -> the jellyfish flinches with a light ripple, then jets away from the school.
  let lastFlinch = 0;
  const fishReactionRange = 170;
  window.addEventListener('ascii-fish-rush', (e) => {
    if (reducedMotion) return;
    const fish = e.detail;
    if (!fish || !Number.isFinite(fish.x) || !Number.isFinite(fish.y)) return;
    const rect = root.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5, cy = rect.top + rect.height * 0.31;
    const fx = fish.x, fy = fish.y;
    if (Math.hypot(cx - fx, cy - fy) > fishReactionRange) return;
    const now = performance.now();
    if (now - lastFlinch < 3200) return;          // don't get jittery
    lastFlinch = now;
    let dx = cx - fx, dy = cy - fy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    excite = 1;
    glow = 1;
    bellBloom = Math.max(bellBloom, 0.65);
    ruffle = Math.max(ruffle, 0.8);
    fan = Math.max(fan, 0.45);
    ripples.push({ age: 0 }, { age: -0.35 });
    dartVX = dx * 430;
    dartVY = dy * 430 - 70;                        // always a little upward, like a startled swim stroke
    nextTrick = Math.max(nextTrick, 2.6);          // let the flinch play out before the next trick
  });

  window.addEventListener('pointerdown', (e) => {
    wake();
    const cx = currentX + W * SCALE * 0.5, cy = currentY + H * SCALE * 0.27;
    const dx = cx - e.clientX, dy = cy - e.clientY;
    if (Math.hypot(dx, dy) < 190 * SCALE) {
      if (inkRunning) return;
      const now = performance.now();
      pokeTimes = pokeTimes.filter((x) => now - x < 16000); pokeTimes.push(now);
      const need = rages ? 5 : 8; /* it takes a lot of poking; after the first time he is on edge */
      if (pokeTimes.length >= need) { startInk(e.clientX, e.clientY); return; }
      const seq = rages ? POKE_AFTER : POKE_SEQ;
      showDialogue(seq[Math.min(pokeTimes.length, seq.length) - 1], 1800);
      if (reducedMotion) return;
      const d = Math.hypot(dx, dy) || 1;
      excite = 1;
      dartVX = dx / d * 560; dartVY = dy / d * 560 - 120;
      glow = Math.max(glow, 0.7);
      ripples.push({ age: 0 });
      if (Math.random() < 0.45) randomTrick();
      nextTrick = 8;
    }
  }, { passive: true });
  /* Phones only allow vibration right after a finished tap (not on the press itself), so it lives on pointerup */
  window.addEventListener('pointerup', (e) => {
    if (reducedMotion || e.pointerType === 'mouse' || !navigator.vibrate) return;
    const cx = currentX + W * SCALE * 0.5, cy = currentY + H * SCALE * 0.27;
    if (Math.hypot(cx - e.clientX, cy - e.clientY) >= 190 * SCALE) return;
    try { navigator.vibrate(inkRunning ? [30, 50, 30, 50, 90] : 12); } catch (err) { /* not supported */ }
  }, { passive: true });
  window.addEventListener('resize', () => {
    currentX = clamp(currentX, 8, maxX());
    currentY = clamp(currentY, minY(), maxY());
    readjustIdleAnchor();
    positionDialogue();
  }, { passive: true });
  scheduleIdleDialogue();

  const initialDepth = depthOnPage();
  scrollDepth = initialDepth;
  diving = !reducedMotion && window.scrollY > 4;
  currentX = maxX() * 0.62;
  currentY = arrivalIntro ? maxY() : (diving ? minY() + initialDepth * (maxY() - minY()) : Math.max(minY(), window.innerHeight * 0.035));
  prevX = currentX; prevY = currentY;
  readjustIdleAnchor();
  const firstIntroProgress = introProgress(performance.now());
  const firstIntroOffset = arrivalIntro && !reducedMotion ? -(1 - firstIntroProgress) * (W * SCALE + 24) : 0;
  setPosition(currentX + firstIntroOffset, currentY, arrivalIntro && !reducedMotion ? 0.76 + 0.24 * firstIntroProgress : 1);
  if (arrivalIntro) showIntroNote();

  let holdStill = false, holdFailsafe = 0;
  function animate(now) {
    const dt = lastTime ? Math.min(0.05, (now - lastTime) * 0.001) : 0.016;
    lastTime = now;

    update(dt);
    if (holdStill) { dartVX = 0; dartVY = 0; } else cornerClock += dt * (diving ? 0.26 : 0.22);

    let targetX, targetY, targetScale;
    if (diving) excite = Math.max(excite, 0.3);
    scrollDepth = depthOnPage();

    // A rounded four-corner circuit runs continuously; scrolling nudges it farther along.
    const route = (cornerClock + scrollDepth * 0.8) % 4;
    const leg = Math.floor(route);
    const phase = route - leg;
    const eased = smooth(0, 1, phase);
    const top = minY();
    const corners = [
      [8, top],
      [maxX(), top],
      [maxX(), maxY()],
      [8, maxY()]
    ];
    const from = corners[leg];
    const to = corners[(leg + 1) % corners.length];
    const arc = Math.sin(Math.PI * phase) * Math.min(30, window.innerWidth * 0.055);
    const arcSign = leg === 0 || leg === 2 ? -1 : 1;
    targetX = from[0] + (to[0] - from[0]) * eased + (to[0] === from[0] ? arc * arcSign : 0);
    targetY = from[1] + (to[1] - from[1]) * eased + (to[1] === from[1] ? arc * arcSign : 0);
    targetX = clamp(targetX, 8, maxX());
    targetY = clamp(targetY, minY(), maxY());
    targetScale = 1;

    const follow = holdStill ? 0 : diving ? 1 - Math.exp(-dt * 1.8) : 1 - Math.exp(-dt * 1.65);
    currentX += (targetX - currentX) * follow + dartVX * dt;
    currentY += (targetY - currentY) * follow + dartVY * dt;
    const decay = Math.exp(-dt * 2.4);
    dartVX *= decay; dartVY *= decay;
    currentX = clamp(currentX, 8, maxX());
    currentY = clamp(currentY, minY(), maxY());
    const intro = introProgress(now);
    const introOffset = arrivalIntro && !reducedMotion ? (1 - intro) * (window.innerWidth + W * SCALE) : 0;
    const introScale = arrivalIntro && !reducedMotion ? 0.76 + 0.24 * intro : targetScale;
    setPosition(currentX + introOffset, currentY, introScale);
    if (arrivalIntro && !introNote.hidden) positionIntroNote();
    refreshTextRects(now);

    // velocity (px/s) drives tentacle drag + body lean
    const vk = 1 - Math.exp(-dt * 5);
    dragX += ((currentX - prevX) / dt - dragX) * vk;
    dragY += ((currentY - prevY) / dt - dragY) * vk;
    prevX = currentX; prevY = currentY;

    if (now - lastDraw >= 1000 / 24) { draw(); lastDraw = now; }
    window.requestAnimationFrame(animate);
  }

  if (reducedMotion) {
    pulse = 0.3;
    setPosition(currentX, currentY, 1);
    if (arrivalIntro) positionIntroNote();
    refreshTextRects(performance.now());
    draw();
  } else {
    window.requestAnimationFrame(animate);
  }
  /* a tiny public hook for the small add-on scripts (hearts, sleep, special dates) */
  window.jerry = Object.freeze({
    speak: (text, ms) => speak(text, ms),
    isInking: () => inkRunning,
    /* hold(true) keeps him still under a finger; it always lets go by itself after 6 s */
    hold: (on) => {
      holdStill = !!on && !inkRunning;
      if (holdStill) { dartVX = 0; dartVY = 0; }
      window.clearTimeout(holdFailsafe);
      if (holdStill) holdFailsafe = window.setTimeout(() => { holdStill = false; }, 6000);
    }
  });
})();
