import type { AnimatedPresetId } from '@/types';

/**
 * 11 Cinematic Real-Time Procedural Live Wallpaper Engines:
 * - Zero static wallpaper images, zero videos, zero GIFs, zero static zoom/pan tricks
 * - Strict Static/Dynamic Layer Separation: complex skies, architecture, mountains,
 *   conifer forests, planetary shading, and fBm cosmic noise are rendered ONCE into
 *   cached offscreen canvases per viewport size and reused at <2-3 ms/frame.
 * - Full resource disposal on theme switch/unmount prevents GPU/RAM leaks.
 * - Deterministic seeded PRNG ensures art-directed composition with zero flicker.
 */

export type LiveSceneId =
  | 'midnight-cosmos'
  | 'aurora-veil'
  | 'celestial-orbit'
  | 'eclipse-noir'
  | 'ocean-abyss'
  | 'nebula-drift'
  | 'tokyo-after-dark'
  | 'liquid-obsidian'
  | 'ember-horizon'
  | 'moonlit-forest'
  | 'prism-flux';

export const LIVE_SCENE_IDS = new Set<AnimatedPresetId>([
  'midnight-cosmos',
  'aurora-veil',
  'celestial-orbit',
  'eclipse-noir',
  'ocean-abyss',
  'nebula-drift',
  'tokyo-after-dark',
  'liquid-obsidian',
  'ember-horizon',
  'moonlit-forest',
  'prism-flux',
]);

export function isLiveCanvasPreset(preset: AnimatedPresetId): preset is LiveSceneId {
  return LIVE_SCENE_IDS.has(preset);
}

export interface LiveSceneInstance {
  resize?: (w: number, h: number, scale: number) => void;
  render: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;
  dispose?: () => void;
}

/** Fast deterministic PRNG (Mulberry32) */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 2D value noise + fBm for genuine wispy procedural clouds & dust lanes */
function createValueNoise(seed: number) {
  const rng = createRng(seed);
  const perm = new Uint8Array(512);
  const vals = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    perm[i] = i;
    vals[i] = rng();
  }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = perm[i]!;
    perm[i] = perm[j]!;
    perm[j] = tmp;
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i]!;

  const hash = (ix: number, iy: number): number => {
    const h = perm[(perm[ix & 255]! + (iy & 255)) & 255]!;
    return vals[h]!;
  };

  const smooth = (x: number, y: number): number => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d = hash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };

  return (x: number, y: number, octaves = 4): number => {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      sum += smooth(x * freq, y * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.04;
    }
    return sum / norm;
  };
}

/** Offscreen canvas helper with clean disposal */
function createOffscreen(pxW: number, pxH: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(pxW));
  c.height = Math.max(1, Math.round(pxH));
  return c;
}

function disposeOffscreen(c: HTMLCanvasElement | null): null {
  if (c) {
    c.width = 0;
    c.height = 0;
  }
  return null;
}

/** Procedural 1D fractal ridge height array (natural mountain jaggedness, zero sine-wave look) */
function generateFractalRidge(
  seed: number,
  segments: number,
  roughness: number
): Float32Array {
  const rng = createRng(seed);
  const pts = new Float32Array(segments + 1);
  // Sum 6 non-harmonic frequencies + micro crags
  const freqs = [1.3, 2.7, 5.1, 9.8, 17.5, 31.2];
  const phases = freqs.map(() => rng() * Math.PI * 2);
  const weights = [0.42, 0.25, 0.14, 0.09, 0.06, 0.04];

  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    let val = 0;
    for (let k = 0; k < freqs.length; k++) {
      const wave = Math.sin(u * Math.PI * freqs[k]! + phases[k]!);
      // Ridged multifractal fold creates realistic alpine peaks
      const ridged = 1 - Math.abs(wave);
      val += (k < 2 ? wave * 0.5 + ridged * 0.5 : ridged) * weights[k]! * Math.pow(roughness, k * 0.28);
    }
    pts[i] = val;
    if (val < min) min = val;
    if (val > max) max = val;
  }
  const span = Math.max(0.001, max - min);
  for (let i = 0; i <= segments; i++) {
    pts[i] = (pts[i]! - min) / span;
  }
  return pts;
}

/* ==========================================================================
   01. MIDNIGHT (Signature Default)
   Cached deep midnight sky + genuine fBm wispy diagonal Milky Way dust band
   + 280 distant micro-stars; dynamic multi-magnitude stars with realistic
   stellar color temperatures, organic dual-frequency twinkling, and graceful
   curved shooting stars with luminous fading trails.
   ========================================================================== */
function createMidnightScene(): LiveSceneInstance {
  const rng = createRng(104729);
  const fbm = createValueNoise(99173);

  // Dynamic foreground/mid-ground stars with natural spectral color temperatures
  const stars = Array.from({ length: 165 }, (_, i) => {
    const depth = i < 95 ? 0.35 : i < 145 ? 0.7 : 1.0;
    const roll = rng();
    const color =
      roll < 0.30
        ? '#93C5FD' // B/A blue-white
        : roll < 0.44
        ? '#C7D2FE' // soft indigo-white
        : roll < 0.54
        ? '#FDE68A' // faint warm G/K star
        : '#F8FAFC'; // pure white
    return {
      x: rng(),
      y: rng() * 0.97,
      r: (0.4 + rng() * 1.05) * (0.55 + depth * 0.55),
      depth,
      p1: rng() * Math.PI * 2,
      p2: rng() * Math.PI * 2,
      s1: 0.45 + rng() * 1.35,
      s2: 1.1 + rng() * 2.1,
      baseAlpha: 0.24 + rng() * 0.68,
      glint: i >= 157,
      color,
    };
  });

  // Distant static dust stars baked into offscreen backdrop
  const microStars = Array.from({ length: 260 }, () => ({
    x: rng(),
    y: rng(),
    r: 0.28 + rng() * 0.55,
    a: 0.08 + rng() * 0.24,
  }));

  const meteors = [
    { period: 8.6, offset: 1.7, x0: 0.80, y0: 0.10, dx: -0.26, dy: 0.13, curve: 0.018, dur: 1.05 },
    { period: 13.4, offset: 6.4, x0: 0.38, y0: 0.07, dx: -0.21, dy: 0.12, curve: -0.012, dur: 0.92 },
    { period: 17.9, offset: 11.2, x0: 0.92, y0: 0.20, dx: -0.23, dy: 0.11, curve: 0.015, dur: 0.98 },
  ];

  let bgCache: HTMLCanvasElement | null = null;
  let milkyCache: HTMLCanvasElement | null = null;

  // Build wispy procedural Milky Way band once at low resolution (bilinearly smoothed)
  const buildMilkyWay = () => {
    const mwW = 240;
    const mwH = 135;
    const c = createOffscreen(mwW, mwH);
    const g = c.getContext('2d');
    if (!g) return c;
    const img = g.createImageData(mwW, mwH);
    const d = img.data;
    for (let y = 0; y < mwH; y++) {
      const ny = y / mwH;
      for (let x = 0; x < mwW; x++) {
        const nx = x / mwW;
        // Diagonal galactic plane running gently from upper-left toward lower-right
        const planeY = 0.24 + nx * 0.46 + Math.sin(nx * Math.PI * 1.4) * 0.04;
        const dist = Math.abs(ny - planeY);
        const envelope = Math.exp(-(dist * dist) / 0.042);
        const n1 = fbm(nx * 4.5 + 1.2, ny * 4.5 + 0.4, 4);
        const n2 = fbm(nx * 9.0 + 7.1, ny * 9.0 - 2.3, 3);
        // Dark cosmic dust rift weaving softly through the center of the band
        const rift = Math.exp(-Math.pow((ny - (planeY + (n2 - 0.5) * 0.08)) / 0.032, 2));
        const density = Math.max(0, envelope * (n1 * 0.85 + n2 * 0.35 - 0.28) * (1 - rift * 0.48));
        const idx = (y * mwW + x) * 4;
        d[idx] = Math.round(78 + n2 * 48);
        d[idx + 1] = Math.round(108 + n1 * 56);
        d[idx + 2] = Math.round(188 + n1 * 55);
        d[idx + 3] = Math.min(255, Math.round(density * 112));
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  };

  return {
    resize(w, h, scale) {
      bgCache = disposeOffscreen(bgCache);
      if (!milkyCache) milkyCache = buildMilkyWay();

      bgCache = createOffscreen(w * scale, h * scale);
      const bctx = bgCache.getContext('2d');
      if (!bctx) return;
      bctx.setTransform(scale, 0, 0, scale, 0, 0);

      // Deep velvet midnight sky with calm atmospheric depth
      const sky = bctx.createLinearGradient(0, 0, w * 0.35, h);
      sky.addColorStop(0, '#03060E');
      sky.addColorStop(0.42, '#070F22');
      sky.addColorStop(0.78, '#0D1935');
      sky.addColorStop(1, '#122244');
      bctx.fillStyle = sky;
      bctx.fillRect(0, 0, w, h);

      // Subtle atmospheric horizon illumination
      const horizonGlow = bctx.createRadialGradient(
        w * 0.65,
        h * 0.92,
        0,
        w * 0.65,
        h * 0.92,
        Math.max(w, h) * 0.72
      );
      horizonGlow.addColorStop(0, 'rgba(37, 68, 128, 0.22)');
      horizonGlow.addColorStop(0.5, 'rgba(22, 40, 82, 0.08)');
      horizonGlow.addColorStop(1, 'rgba(3, 6, 14, 0)');
      bctx.fillStyle = horizonGlow;
      bctx.fillRect(0, 0, w, h);

      // Composite feathered Milky Way stardust band
      bctx.save();
      bctx.globalCompositeOperation = 'screen';
      bctx.drawImage(milkyCache, 0, 0, w, h);
      bctx.restore();

      // Bake ultra-distant crisp micro-stars into static layer
      bctx.fillStyle = '#CBD5E1';
      for (let i = 0; i < microStars.length; i++) {
        const s = microStars[i]!;
        bctx.globalAlpha = s.a;
        bctx.beginPath();
        bctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        bctx.fill();
      }
      bctx.globalAlpha = 1;
    },

    render(ctx, w, h, t) {
      if (bgCache) {
        ctx.drawImage(bgCache, 0, 0, w, h);
      }

      // Extremely subtle breathing cosmic veil
      const breath = 0.03 + 0.02 * Math.sin(t * 0.16);
      const bx = w * (0.52 + Math.sin(t * 0.05) * 0.04);
      const by = h * (0.46 + Math.cos(t * 0.04) * 0.03);
      const br = Math.max(w, h) * 0.44;
      const veil = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      veil.addColorStop(0, `rgba(110, 145, 228, ${breath})`);
      veil.addColorStop(1, 'rgba(7, 11, 22, 0)');
      ctx.fillStyle = veil;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();

      // Dynamic multi-magnitude stars with organic dual-frequency twinkling
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]!;
        const sx = ((s.x + t * 0.0009 * s.depth) % 1) * w;
        const sy = (s.y + Math.sin(t * 0.12 + s.p1) * 0.002 * s.depth) * h;
        const tw =
          0.56 +
          0.26 * Math.sin(t * s.s1 + s.p1) +
          0.18 * Math.sin(t * s.s2 + s.p2);
        const alpha = Math.min(1, s.baseAlpha * tw);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.glint) {
          const arm = s.r * (3.6 + 1.8 * tw);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 0.65;
          ctx.globalAlpha = alpha * 0.36;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }

      // Occasional graceful shooting stars with fading ionized trails
      ctx.globalAlpha = 1;
      for (let m = 0; m < meteors.length; m++) {
        const st = meteors[m]!;
        const local = (t + st.offset) % st.period;
        if (local > st.dur) continue;
        const p = local / st.dur;
        const ease = 1 - Math.pow(1 - p, 2.2);
        const fade = p < 0.18 ? p / 0.18 : Math.pow(Math.max(0, 1 - (p - 0.18) / 0.82), 1.4);

        const headX = (st.x0 + st.dx * ease) * w;
        const headY = (st.y0 + st.dy * ease + Math.sin(ease * Math.PI) * st.curve) * h;
        const tailFrac = Math.max(0, ease - 0.28 * (1 - p * 0.3));
        const tailX = (st.x0 + st.dx * tailFrac) * w;
        const tailY = (st.y0 + st.dy * tailFrac + Math.sin(tailFrac * Math.PI) * st.curve) * h;

        const grad = ctx.createLinearGradient(headX, headY, tailX, tailY);
        grad.addColorStop(0, `rgba(248, 250, 252, ${0.92 * fade})`);
        grad.addColorStop(0.28, `rgba(147, 197, 253, ${0.46 * fade})`);
        grad.addColorStop(0.7, `rgba(99, 102, 241, ${0.14 * fade})`);
        grad.addColorStop(1, 'rgba(99, 102, 241, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.65;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(headX, headY);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Warm ionized meteor head sparkle
        const headGlow = ctx.createRadialGradient(headX, headY, 0, headX, headY, 5);
        headGlow.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
        headGlow.addColorStop(1, 'rgba(147, 197, 253, 0)');
        ctx.fillStyle = headGlow;
        ctx.beginPath();
        ctx.arc(headX, headY, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    dispose() {
      bgCache = disposeOffscreen(bgCache);
      milkyCache = disposeOffscreen(milkyCache);
    },
  };
}

/* ==========================================================================
   02. AURORA VEIL
   Cached arctic night sky + jagged fjord mountain ridge; dynamically animated
   translucent vertical ionospheric aurora curtains with harmonic ribbon folds,
   emerald-to-violet altitude gradient, and subtle fjord water reflection.
   ========================================================================== */
function createAuroraVeilScene(): LiveSceneInstance {
  const rng = createRng(20391);
  const ridgeFar = generateFractalRidge(20401, 48, 0.85);
  const ridgeNear = generateFractalRidge(20419, 56, 0.92);

  const stars = Array.from({ length: 110 }, () => ({
    x: rng(),
    y: rng() * 0.68,
    r: 0.4 + rng() * 1.0,
    phase: rng() * Math.PI * 2,
    speed: 0.7 + rng() * 1.4,
  }));

  const curtains = [
    { yBase: 0.34, amp: 0.075, height: 0.34, f1: 2.1, f2: 3.9, speed: 0.28, phase: 0.4, cLow: [16, 185, 129], cMid: [45, 212, 191], cHigh: [139, 92, 246], alpha: 0.24 },
    { yBase: 0.43, amp: 0.065, height: 0.30, f1: 1.7, f2: 3.2, speed: -0.22, phase: 2.3, cLow: [52, 211, 153], cMid: [56, 189, 248], cHigh: [167, 139, 250], alpha: 0.20 },
    { yBase: 0.25, amp: 0.050, height: 0.26, f1: 2.7, f2: 4.8, speed: 0.19, phase: 4.5, cLow: [20, 184, 166], cMid: [16, 185, 129], cHigh: [192, 132, 252], alpha: 0.16 },
  ];

  let skyCache: HTMLCanvasElement | null = null;
  let ridgeCache: HTMLCanvasElement | null = null;

  return {
    resize(w, h, scale) {
      skyCache = disposeOffscreen(skyCache);
      ridgeCache = disposeOffscreen(ridgeCache);

      skyCache = createOffscreen(w * scale, h * scale);
      const sctx = skyCache.getContext('2d');
      if (sctx) {
        sctx.setTransform(scale, 0, 0, scale, 0, 0);
        const sky = sctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#030814');
        sky.addColorStop(0.55, '#071426');
        sky.addColorStop(0.86, '#091B2C');
        sky.addColorStop(1, '#05101A');
        sctx.fillStyle = sky;
        sctx.fillRect(0, 0, w, h);
      }

      ridgeCache = createOffscreen(w * scale, h * scale);
      const rctx = ridgeCache.getContext('2d');
      if (rctx) {
        rctx.setTransform(scale, 0, 0, scale, 0, 0);
        // Far icy mountain range
        rctx.fillStyle = '#071522';
        rctx.beginPath();
        rctx.moveTo(0, h);
        for (let i = 0; i < ridgeFar.length; i++) {
          const u = i / (ridgeFar.length - 1);
          const y = h * (0.88 - ridgeFar[i]! * 0.095);
          rctx.lineTo(u * w, y);
        }
        rctx.lineTo(w, h);
        rctx.closePath();
        rctx.fill();

        // Foreground dark fjord silhouette leaving a narrow dark water reflection band at bottom
        const waterLine = h * 0.915;
        rctx.fillStyle = '#030A13';
        rctx.beginPath();
        rctx.moveTo(0, waterLine);
        for (let i = 0; i < ridgeNear.length; i++) {
          const u = i / (ridgeNear.length - 1);
          const dip = Math.sin(u * Math.PI) * 0.03;
          const y = h * (0.915 - (ridgeNear[i]! * 0.08 - dip));
          rctx.lineTo(u * w, Math.min(waterLine, y));
        }
        rctx.lineTo(w, waterLine);
        rctx.closePath();
        rctx.fill();

        // Dark calm arctic fjord water
        const water = rctx.createLinearGradient(0, waterLine, 0, h);
        water.addColorStop(0, '#04121E');
        water.addColorStop(1, '#020810');
        rctx.fillStyle = water;
        rctx.fillRect(0, waterLine, w, h - waterLine);
      }
    },

    render(ctx, w, h, t) {
      if (skyCache) ctx.drawImage(skyCache, 0, 0, w, h);

      // Pinpoint arctic stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]!;
        ctx.globalAlpha = 0.22 + 0.56 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.fillStyle = '#E2F1FF';
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Flowing translucent vertical ray-curtains (authentic ionospheric aurora borealis)
      const cols = 48;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let b = 0; b < curtains.length; b++) {
        const cb = curtains[b]!;
        const colW = (w / cols) * 2.35;

        for (let i = 0; i <= cols; i++) {
          const u = i / cols;
          const edgeFade = Math.sin(u * Math.PI);
          if (edgeFade < 0.04) continue;

          const fold =
            Math.sin(u * Math.PI * cb.f1 + t * cb.speed + cb.phase) * 0.62 +
            Math.sin(u * Math.PI * cb.f2 - t * cb.speed * 0.78 + cb.phase * 1.5) * 0.38;
          // Natural vertical ray shimmering modulation along curtain folds
          const rayShimmer =
            0.52 +
            0.32 * Math.sin(u * 26 + t * (0.9 + b * 0.25) + cb.phase) +
            0.16 * Math.cos(u * 42 - t * 1.2 + b);

          const x = u * w + Math.cos(u * Math.PI * 2 + t * 0.18 + b) * 14;
          const yBot = (cb.yBase + 0.14 + fold * cb.amp) * h;
          const rayH = cb.height * h * (0.58 + 0.42 * rayShimmer) * (0.65 + 0.35 * edgeFade);
          const yTop = yBot - rayH;
          const a = cb.alpha * edgeFade * rayShimmer;

          const grad = ctx.createLinearGradient(x, yBot, x, yTop);
          grad.addColorStop(0, `rgba(${cb.cLow[0]}, ${cb.cLow[1]}, ${cb.cLow[2]}, 0)`);
          grad.addColorStop(0.14, `rgba(${cb.cLow[0]}, ${cb.cLow[1]}, ${cb.cLow[2]}, ${(a * 1.15).toFixed(3)})`);
          grad.addColorStop(0.48, `rgba(${cb.cMid[0]}, ${cb.cMid[1]}, ${cb.cMid[2]}, ${(a * 0.72).toFixed(3)})`);
          grad.addColorStop(0.82, `rgba(${cb.cHigh[0]}, ${cb.cHigh[1]}, ${cb.cHigh[2]}, ${(a * 0.34).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${cb.cHigh[0]}, ${cb.cHigh[1]}, ${cb.cHigh[2]}, 0)`);

          ctx.fillStyle = grad;
          ctx.fillRect(x - colW * 0.5, yTop, colW, rayH);
        }
      }
      ctx.restore();

      if (ridgeCache) ctx.drawImage(ridgeCache, 0, 0, w, h);

      // Subtle emerald-teal aurora reflection shimmering in the dark fjord water
      const waterLine = h * 0.915;
      const rx = w * (0.5 + Math.sin(t * 0.22) * 0.12);
      const refG = ctx.createRadialGradient(rx, waterLine + 8, 0, rx, waterLine + 12, w * 0.42);
      refG.addColorStop(0, 'rgba(45, 212, 191, 0.15)');
      refG.addColorStop(0.5, 'rgba(16, 185, 129, 0.06)');
      refG.addColorStop(1, 'rgba(4, 18, 30, 0)');
      ctx.fillStyle = refG;
      ctx.fillRect(0, waterLine, w, h - waterLine);
    },

    dispose() {
      skyCache = disposeOffscreen(skyCache);
      ridgeCache = disposeOffscreen(ridgeCache);
    },
  };
}

/* ==========================================================================
   03. CELESTIAL ORBIT
   Cached deep space backdrop + shaded gas-giant planet with curved atmospheric
   bands & Fresnel crescent rim; dynamic depth-sorted translucent orbital rings
   with azimuthal shimmer and orbiting satellites with luminous wakes.
   ========================================================================== */
function createCelestialOrbitScene(): LiveSceneInstance {
  const rng = createRng(33921);
  const stars = Array.from({ length: 145 }, () => ({
    x: rng(),
    y: rng(),
    r: 0.35 + rng() * 0.95,
    phase: rng() * Math.PI * 2,
    speed: 0.55 + rng() * 1.25,
  }));

  const ringGrooves = Array.from({ length: 20 }, (_, i) => {
    const f = i / 19;
    // Cassini-style natural gap in the ring plane for realism
    const inGap = f > 0.54 && f < 0.62;
    return {
      rx: 0.22 + f * 0.60,
      ry: 0.088 + f * 0.242,
      alpha: inGap ? 0.025 : 0.09 + Math.sin(f * Math.PI) * 0.32,
      width: i % 5 === 0 ? 1.35 : 0.72,
      phase: i * 0.39,
    };
  });

  const moons = [
    { rx: 0.36, ry: 0.146, speed: 0.14, phase: 0.7, r: 3.1, color: '#67E8F9' },
    { rx: 0.54, ry: 0.218, speed: -0.09, phase: 2.9, r: 2.5, color: '#38BDF8' },
    { rx: 0.75, ry: 0.302, speed: 0.055, phase: 5.0, r: 2.1, color: '#BAE6FD' },
  ];

  let bgCache: HTMLCanvasElement | null = null;
  let planetCache: HTMLCanvasElement | null = null;
  let planetSize = 0;

  return {
    resize(w, h, scale) {
      bgCache = disposeOffscreen(bgCache);
      planetCache = disposeOffscreen(planetCache);

      bgCache = createOffscreen(w * scale, h * scale);
      const bctx = bgCache.getContext('2d');
      if (bctx) {
        bctx.setTransform(scale, 0, 0, scale, 0, 0);
        const bg = bctx.createRadialGradient(w * 0.22, h * 0.20, 0, w * 0.5, h * 0.55, Math.max(w, h) * 0.95);
        bg.addColorStop(0, '#072233');
        bg.addColorStop(0.44, '#041220');
        bg.addColorStop(1, '#02050B');
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, w, h);
      }

      // Render high-craft shaded celestial planet into an offscreen sprite once
      const baseScale = Math.min(w, h);
      const r = baseScale * 0.142;
      const pad = Math.ceil(r * 0.55);
      planetSize = Math.ceil((r + pad) * 2);
      planetCache = createOffscreen(planetSize * scale, planetSize * scale);
      const pctx = planetCache.getContext('2d');
      if (pctx) {
        pctx.setTransform(scale, 0, 0, scale, 0, 0);
        const pc = planetSize * 0.5;

        // Atmospheric Fresnel outer scattering halo
        const halo = pctx.createRadialGradient(pc - r * 0.25, pc - r * 0.25, r * 0.85, pc, pc, r * 1.48);
        halo.addColorStop(0, 'rgba(56, 189, 248, 0.26)');
        halo.addColorStop(0.48, 'rgba(14, 165, 233, 0.08)');
        halo.addColorStop(1, 'rgba(2, 6, 12, 0)');
        pctx.fillStyle = halo;
        pctx.beginPath();
        pctx.arc(pc, pc, r * 1.48, 0, Math.PI * 2);
        pctx.fill();

        // Clip inside planetary disc for realistic shaded bands & terminator
        pctx.save();
        pctx.beginPath();
        pctx.arc(pc, pc, r, 0, Math.PI * 2);
        pctx.clip();

        const body = pctx.createRadialGradient(pc - r * 0.46, pc - r * 0.42, r * 0.06, pc + r * 0.12, pc + r * 0.12, r * 1.18);
        body.addColorStop(0, '#2289A8');
        body.addColorStop(0.28, '#0D435C');
        body.addColorStop(0.62, '#041724');
        body.addColorStop(0.88, '#020911');
        body.addColorStop(1, '#010408');
        pctx.fillStyle = body;
        pctx.fillRect(pc - r, pc - r, r * 2, r * 2);

        // Subtle soft-feathered atmospheric cloud bands tilted along the planetary equator
        pctx.translate(pc, pc);
        pctx.rotate(-0.17);
        for (let b = -3; b <= 3; b++) {
          const by = b * (r * 0.23);
          const bh = r * 0.17;
          const bandG = pctx.createLinearGradient(0, by - bh * 0.5, 0, by + bh * 0.5);
          bandG.addColorStop(0, 'rgba(103, 232, 249, 0)');
          bandG.addColorStop(0.5, 'rgba(103, 232, 249, 0.065)');
          bandG.addColorStop(1, 'rgba(103, 232, 249, 0)');
          pctx.fillStyle = bandG;
          pctx.fillRect(-r, by - bh * 0.5, r * 2, bh);
        }

        // Soft shadow terminator carving deep night hemisphere
        const shadow = pctx.createRadialGradient(r * 0.42, r * 0.34, r * 0.15, r * 0.25, r * 0.22, r * 1.05);
        shadow.addColorStop(0, 'rgba(1, 4, 8, 0.92)');
        shadow.addColorStop(0.6, 'rgba(1, 5, 11, 0.56)');
        shadow.addColorStop(1, 'rgba(1, 5, 11, 0)');
        pctx.fillStyle = shadow;
        pctx.fillRect(-r, -r, r * 2, r * 2);
        pctx.restore();

        // Crisp illuminated cyan atmospheric crescent rim
        pctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
        pctx.lineWidth = 1.6;
        pctx.beginPath();
        pctx.arc(pc, pc, r, Math.PI * 0.86, Math.PI * 1.66);
        pctx.stroke();
      }
    },

    render(ctx, w, h, t) {
      if (bgCache) ctx.drawImage(bgCache, 0, 0, w, h);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]!;
        ctx.globalAlpha = 0.18 + 0.54 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.fillStyle = i % 3 === 0 ? '#7DD3FC' : '#F1F5F9';
        ctx.beginPath();
        ctx.arc(((s.x + t * 0.00035) % 1) * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const cx = w * 0.50;
      const cy = h * 0.60;
      const baseScale = Math.min(w, h);
      const tilt = -0.17;

      const drawRingsHalf = (startAngle: number, endAngle: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        for (let i = 0; i < ringGrooves.length; i++) {
          const rg = ringGrooves[i]!;
          const rx = baseScale * rg.rx;
          const ry = baseScale * rg.ry;
          const shimmer = 0.82 + 0.18 * Math.sin(t * 0.55 + rg.phase);
          const grad = ctx.createLinearGradient(-rx, 0, rx, 0);
          grad.addColorStop(0, `rgba(103, 232, 249, ${(rg.alpha * 1.15 * shimmer).toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(56, 189, 248, ${(rg.alpha * 0.62 * shimmer).toFixed(3)})`);
          grad.addColorStop(1, `rgba(14, 165, 233, ${(rg.alpha * 0.25 * shimmer).toFixed(3)})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = rg.width;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, startAngle, endAngle);
          ctx.stroke();
        }
        ctx.restore();
      };

      // Back half of rings
      drawRingsHalf(Math.PI, Math.PI * 2);

      // Cached shaded gas giant planet
      if (planetCache) {
        ctx.drawImage(planetCache, cx - planetSize * 0.5, cy - planetSize * 0.5, planetSize, planetSize);
      }

      // Front half of rings crossing cleanly in front of planet
      drawRingsHalf(0, Math.PI);

      // Orbiting satellites with subtle luminous trailing wakes
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      for (let i = 0; i < moons.length; i++) {
        const ob = moons[i]!;
        const rx = baseScale * ob.rx;
        const ry = baseScale * ob.ry;
        const angle = ob.phase + t * ob.speed;
        const mx = Math.cos(angle) * rx;
        const my = Math.sin(angle) * ry;

        // Subtle curved wake behind moon
        const wakeDir = ob.speed > 0 ? -0.14 : 0.14;
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          rx,
          ry,
          0,
          Math.min(angle, angle + wakeDir),
          Math.max(angle, angle + wakeDir)
        );
        ctx.stroke();

        const mg = ctx.createRadialGradient(mx, my, 0, mx, my, ob.r * 4.4);
        mg.addColorStop(0, ob.color);
        mg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, ob.r * 4.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#F0F9FF';
        ctx.beginPath();
        ctx.arc(mx, my, ob.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    dispose() {
      bgCache = disposeOffscreen(bgCache);
      planetCache = disposeOffscreen(planetCache);
    },
  };
}

/* ==========================================================================
   04. ECLIPSE NOIR
   Cached deep obsidian sky + pinpoint starfield; sculptural lunar eclipse
   silhouette, finely structured radial coronal streamers, soft chromospheric
   amber-gold aura, and a gentle breathing diamond-ring limb shimmer.
   ========================================================================== */
function createEclipseNoirScene(): LiveSceneInstance {
  const rng = createRng(44801);
  const stars = Array.from({ length: 88 }, () => ({
    x: rng(),
    y: rng(),
    r: 0.35 + rng() * 0.85,
    phase: rng() * Math.PI * 2,
  }));

  let bgCache: HTMLCanvasElement | null = null;

  return {
    resize(w, h, scale) {
      bgCache = disposeOffscreen(bgCache);
      bgCache = createOffscreen(w * scale, h * scale);
      const bctx = bgCache.getContext('2d');
      if (!bctx) return;
      bctx.setTransform(scale, 0, 0, scale, 0, 0);
      const bg = bctx.createRadialGradient(w * 0.50, h * 0.62, 0, w * 0.50, h * 0.62, Math.max(w, h) * 0.85);
      bg.addColorStop(0, '#17100B');
      bg.addColorStop(0.36, '#0A0808');
      bg.addColorStop(1, '#030305');
      bctx.fillStyle = bg;
      bctx.fillRect(0, 0, w, h);
    },

    render(ctx, w, h, t) {
      if (bgCache) ctx.drawImage(bgCache, 0, 0, w, h);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]!;
        ctx.globalAlpha = 0.14 + 0.30 * (0.5 + 0.5 * Math.sin(t * 0.8 + s.phase));
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const cx = w * (0.50 + Math.sin(t * 0.06) * 0.006);
      const cy = h * (0.62 + Math.cos(t * 0.05) * 0.005);
      const r = Math.min(w, h) * 0.132;
      const pulse = 0.96 + 0.04 * Math.sin(t * 0.65);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Equatorial coronal wings (authentic solar eclipse magnetic dipole corona)
      for (let side = -1; side <= 1; side += 2) {
        const wingX = cx + side * r * 1.12;
        const wingR = r * 2.45 * pulse;
        const wg = ctx.createRadialGradient(wingX, cy, r * 0.25, wingX, cy, wingR);
        wg.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
        wg.addColorStop(0.45, 'rgba(180, 83, 9, 0.07)');
        wg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wingX, cy, wingR, wingR * 0.62, side * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft organic coronal plasma wisps (smooth feathered elliptical plumes — zero sharp spikes!)
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + t * 0.02 + Math.sin(t * 0.3 + i) * 0.1;
        const dist = r * (0.72 + 0.12 * Math.sin(t * 0.55 + i * 1.7));
        const px = cx + Math.cos(ang) * dist;
        const py = cy + Math.sin(ang) * dist;
        const plumeR = r * (1.38 + 0.22 * Math.cos(t * 0.45 + i));
        const pg = ctx.createRadialGradient(px, py, 0, px, py, plumeR);
        pg.addColorStop(0, 'rgba(251, 191, 36, 0.14)');
        pg.addColorStop(0.48, 'rgba(217, 119, 6, 0.06)');
        pg.addColorStop(1, 'rgba(217, 119, 6, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, plumeR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Luminous inner golden-ivory corona halo
      const inner = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 2.4 * pulse);
      inner.addColorStop(0, 'rgba(255, 251, 235, 0.58)');
      inner.addColorStop(0.14, 'rgba(251, 191, 36, 0.32)');
      inner.addColorStop(0.42, 'rgba(180, 83, 9, 0.11)');
      inner.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.4 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Gentle diamond-ring specular shimmer
      const flareAng = -0.66 + Math.sin(t * 0.19) * 0.14;
      const fx = cx + Math.cos(flareAng) * r * 1.005;
      const fy = cy + Math.sin(flareAng) * r * 1.005;
      const fi = 0.72 + 0.28 * Math.sin(t * 1.2);
      const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, r * 0.68);
      fg.addColorStop(0, `rgba(255, 253, 240, ${(0.92 * fi).toFixed(3)})`);
      fg.addColorStop(0.24, `rgba(251, 191, 36, ${(0.42 * fi).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Sculptural obsidian lunar disc with subtle Earthshine rim depth
      const disc = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 0, cx, cy, r);
      disc.addColorStop(0, '#09090D');
      disc.addColorStop(0.85, '#040406');
      disc.addColorStop(1, '#020203');
      ctx.fillStyle = disc;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Delicate incandescent inner chromosphere rim
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.56)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 0.5, 0, Math.PI * 2);
      ctx.stroke();
    },

    dispose() {
      bgCache = disposeOffscreen(bgCache);
    },
  };
}

/* ==========================================================================
   05. OCEAN ABYSS
   Cached pelagic depth gradient + distant abyssal canyon silhouettes; swaying
   volumetric diagonal sunbeams, dual-frequency caustic light filaments, and
   depth-sorted translucent bubbles + bioluminescent micro-plankton.
   ========================================================================== */
function createOceanAbyssScene(): LiveSceneInstance {
  const rng = createRng(55913);
  const seabedFar = generateFractalRidge(55921, 44, 0.72);
  const seabedNear = generateFractalRidge(55939, 44, 0.80);

  const rays = Array.from({ length: 8 }, (_, i) => ({
    xTop: 0.05 + i * 0.13 + (rng() - 0.5) * 0.04,
    width: 0.04 + rng() * 0.055,
    tilt: 0.13 + rng() * 0.09,
    speed: 0.24 + rng() * 0.22,
    phase: rng() * Math.PI * 2,
    alpha: 0.05 + rng() * 0.055,
  }));

  const motes = Array.from({ length: 64 }, () => ({
    x: rng(),
    y: rng(),
    r: 0.75 + rng() * 2.1,
    rise: 0.010 + rng() * 0.020,
    swayAmp: 0.007 + rng() * 0.013,
    phase: rng() * Math.PI * 2,
    alpha: 0.14 + rng() * 0.36,
    isBubble: rng() > 0.65,
  }));

  let bgCache: HTMLCanvasElement | null = null;
  let seabedCache: HTMLCanvasElement | null = null;

  return {
    resize(w, h, scale) {
      bgCache = disposeOffscreen(bgCache);
      seabedCache = disposeOffscreen(seabedCache);

      bgCache = createOffscreen(w * scale, h * scale);
      const bctx = bgCache.getContext('2d');
      if (bctx) {
        bctx.setTransform(scale, 0, 0, scale, 0, 0);
        const water = bctx.createLinearGradient(0, 0, 0, h);
        water.addColorStop(0, '#07324E');
        water.addColorStop(0.28, '#051E34');
        water.addColorStop(0.68, '#03101F');
        water.addColorStop(1, '#020710');
        bctx.fillStyle = water;
        bctx.fillRect(0, 0, w, h);

        // Soft sunlit surface penetration pool at top center
        const surf = bctx.createRadialGradient(w * 0.45, -h * 0.05, 0, w * 0.45, 0, Math.max(w, h) * 0.62);
        surf.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        surf.addColorStop(0.45, 'rgba(20, 184, 166, 0.10)');
        surf.addColorStop(1, 'rgba(5, 30, 52, 0)');
        bctx.fillStyle = surf;
        bctx.fillRect(0, 0, w, h * 0.65);
      }

      seabedCache = createOffscreen(w * scale, h * scale);
      const sctx = seabedCache.getContext('2d');
      if (sctx) {
        sctx.setTransform(scale, 0, 0, scale, 0, 0);
        sctx.fillStyle = '#030C18';
        sctx.beginPath();
        sctx.moveTo(0, h);
        for (let i = 0; i < seabedFar.length; i++) {
          const u = i / (seabedFar.length - 1);
          sctx.lineTo(u * w, h * (0.93 - seabedFar[i]! * 0.08));
        }
        sctx.lineTo(w, h);
        sctx.closePath();
        sctx.fill();

        sctx.fillStyle = '#020710';
        sctx.beginPath();
        sctx.moveTo(0, h);
        for (let i = 0; i < seabedNear.length; i++) {
          const u = i / (seabedNear.length - 1);
          sctx.lineTo(u * w, h * (0.97 - seabedNear[i]! * 0.065));
        }
        sctx.lineTo(w, h);
        sctx.closePath();
        sctx.fill();
      }
    },

    render(ctx, w, h, t) {
      if (bgCache) ctx.drawImage(bgCache, 0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Swaying volumetric underwater god-rays
      for (let i = 0; i < rays.length; i++) {
        const ry = rays[i]!;
        const sway = Math.sin(t * ry.speed + ry.phase) * 0.042;
        const x1 = (ry.xTop + sway) * w;
        const topW = ry.width * w;
        const botX = x1 + (ry.tilt + sway * 0.55) * h;
        const botW = topW * 2.55;
        const depthH = h * (0.74 + 0.10 * Math.cos(t * ry.speed * 0.75 + ry.phase));
        const a = ry.alpha * (0.76 + 0.24 * Math.sin(t * 0.55 + ry.phase));

        const g = ctx.createLinearGradient(x1, 0, botX, depthH);
        g.addColorStop(0, `rgba(103, 232, 249, ${(a * 1.45).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(20, 184, 166, ${(a * 0.78).toFixed(3)})`);
        g.addColorStop(1, 'rgba(6, 78, 99, 0)');

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x1 - topW * 0.5, -10);
        ctx.lineTo(x1 + topW * 0.5, -10);
        ctx.lineTo(botX + botW * 0.5, depthH);
        ctx.lineTo(botX - botW * 0.5, depthH);
        ctx.closePath();
        ctx.fill();
      }

      // Dual-frequency shimmering procedural caustic filaments near upper water
      for (let c = 0; c < 5; c++) {
        const baseY = h * (0.08 + c * 0.095);
        const fade = 1 - c * 0.16;
        ctx.strokeStyle =
          c % 2 === 0
            ? `rgba(94, 234, 212, ${(0.11 * fade).toFixed(3)})`
            : `rgba(56, 189, 248, ${(0.09 * fade).toFixed(3)})`;
        ctx.lineWidth = 1.4 + c * 0.35;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const u = i / 40;
          const y =
            baseY +
            Math.sin(u * Math.PI * (4.2 + c * 0.9) + t * (0.42 + c * 0.1)) * 13 +
            Math.cos(u * Math.PI * 7.5 - t * 0.34 + c * 1.4) * 6;
          if (i === 0) ctx.moveTo(u * w, y);
          else ctx.lineTo(u * w, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      if (seabedCache) ctx.drawImage(seabedCache, 0, 0, w, h);

      // Buoyant translucent bubbles & bioluminescent plankton
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i]!;
        const y = ((m.y - t * m.rise) % 1 + 1) % 1;
        const x = (m.x + Math.sin(t * 0.58 + m.phase + y * 5) * m.swayAmp + 1) % 1;
        const edgeFade = Math.min(1, y * 4.5) * Math.min(1, (1 - y) * 4.5);
        const alpha = m.alpha * edgeFade;
        const px = x * w;
        const py = y * h;

        if (m.isBubble) {
          ctx.globalAlpha = alpha * 0.72;
          ctx.strokeStyle = '#BAE6FD';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(px, py, m.r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = i % 3 === 0 ? '#5EEAD4' : '#7DD3FC';
          ctx.beginPath();
          ctx.arc(px, py, m.r * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    },

    dispose() {
      bgCache = disposeOffscreen(bgCache);
      seabedCache = disposeOffscreen(seabedCache);
    },
  };
}

/* ==========================================================================
   06. NEBULA DRIFT
   Genuine 2D fractal Brownian motion (fBm) value-noise procedural cosmic
   clouds baked into layered reduced-resolution offscreen textures (ZERO circular
   blobs!) slowly drifting on independent parallax axes + stellar nursery stars.
   ========================================================================== */
function createNebulaDriftScene(): LiveSceneInstance {
  const rng = createRng(66109);
  const fbmA = createValueNoise(66137);
  const fbmB = createValueNoise(66191);

  const stars = Array.from({ length: 155 }, (_, i) => ({
    x: rng(),
    y: rng(),
    r: 0.35 + rng() * 1.0,
    phase: rng() * Math.PI * 2,
    speed: 0.65 + rng() * 1.4,
    glint: i >= 147,
    tint: rng() < 0.28 ? '#F5D0FE' : rng() < 0.58 ? '#93C5FD' : '#F8FAFC',
  }));

  let bgCache: HTMLCanvasElement | null = null;
  let veilCache: HTMLCanvasElement | null = null;

  const buildNebulaTexture = (
    tw: number,
    th: number,
    noiseFn: (x: number, y: number, oct?: number) => number,
    mode: 'primary' | 'veil'
  ) => {
    const c = createOffscreen(tw, th);
    const g = c.getContext('2d');
    if (!g) return c;
    const img = g.createImageData(tw, th);
    const d = img.data;

    for (let y = 0; y < th; y++) {
      const ny = y / th;
      for (let x = 0; x < tw; x++) {
        const nx = x / tw;
        // Domain-warped fBm produces genuinely organic swirling cosmic gas filaments
        const warpX = noiseFn(nx * 3.1 + 1.4, ny * 3.1 + 2.2, 3) * 0.55;
        const warpY = noiseFn(nx * 3.1 + 6.7, ny * 3.1 - 1.5, 3) * 0.55;
        const n = noiseFn(nx * 3.8 + warpX, ny * 3.8 + warpY, 5);
        const detail = noiseFn(nx * 8.4 - warpY, ny * 8.4 + warpX, 3);

        // Sweeping V-shaped diagonal cosmic nebula envelope
        const vSpine = nx < 0.52 ? 0.22 + nx * 0.92 : 0.70 - (nx - 0.52) * 0.72;
        const dist = Math.abs(ny - vSpine);
        const env = Math.exp(-(dist * dist) / (mode === 'primary' ? 0.055 : 0.085));

        // Dark molecular dust lanes carving natural contrast inside the glowing gas
        const dustLane = Math.max(0, 1 - Math.exp(-Math.pow((ny - (vSpine + (detail - 0.5) * 0.09)) / 0.028, 2)) * 0.58);
        const cloud = Math.max(0, (n * 0.85 + detail * 0.35 - 0.34) * env * dustLane);

        const idx = (y * tw + x) * 4;
        if (mode === 'primary') {
          const coreHeat = Math.exp(-((nx - 0.48) ** 2 + (ny - 0.64) ** 2) / 0.055);
          const r = 98 + detail * 120 + coreHeat * 110;
          const gr = 56 + n * 74 + coreHeat * 62;
          const b = 175 + (1 - detail) * 78;
          d[idx] = Math.min(255, Math.round(r));
          d[idx + 1] = Math.min(255, Math.round(gr));
          d[idx + 2] = Math.min(255, Math.round(b));
          d[idx + 3] = Math.min(255, Math.round(cloud * 245));
        } else {
          // Soft translucent cyan-rose outer gas veil for gentle drifting parallax
          d[idx] = Math.min(255, Math.round(165 + detail * 75));
          d[idx + 1] = Math.min(255, Math.round(92 + n * 78));
          d[idx + 2] = Math.min(255, Math.round(225));
          d[idx + 3] = Math.min(255, Math.round(cloud * 110));
        }
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  };

  return {
    resize(w, h, scale) {
      bgCache = disposeOffscreen(bgCache);
      if (!veilCache) veilCache = buildNebulaTexture(220, 124, fbmB, 'veil');
      const primaryTex = buildNebulaTexture(260, 146, fbmA, 'primary');

      bgCache = createOffscreen(w * scale, h * scale);
      const bctx = bgCache.getContext('2d');
      if (bctx) {
        bctx.setTransform(scale, 0, 0, scale, 0, 0);
        const bg = bctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#04050D');
        bg.addColorStop(0.5, '#09091A');
        bg.addColorStop(1, '#04050B');
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, w, h);

        bctx.save();
        bctx.globalCompositeOperation = 'screen';
        bctx.drawImage(primaryTex, 0, 0, w, h);
        bctx.restore();
      }
      disposeOffscreen(primaryTex);
    },

    render(ctx, w, h, t) {
      if (bgCache) ctx.drawImage(bgCache, 0, 0, w, h);

      // Slow parallax drift of secondary translucent fBm nebula gas veil
      if (veilCache) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.62 + 0.16 * Math.sin(t * 0.22);
        const ox = Math.sin(t * 0.08) * w * 0.045;
        const oy = Math.cos(t * 0.065) * h * 0.032;
        ctx.drawImage(veilCache, -w * 0.06 + ox, -h * 0.05 + oy, w * 1.12, h * 1.10);
        ctx.restore();
      }

      // Multi-depth starlight + 4-point stellar nursery diffraction spikes
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]!;
        const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        const sx = s.x * w;
        const sy = s.y * h;
        ctx.globalAlpha = 0.18 + 0.74 * tw;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.glint) {
          const arm = s.r * (5.2 + 2.4 * tw);
          ctx.strokeStyle = s.tint;
          ctx.lineWidth = 0.78;
          ctx.globalAlpha = 0.44 * tw;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    },

    dispose() {
      bgCache = disposeOffscreen(bgCache);
      veilCache = disposeOffscreen(veilCache);
    },
  };
}

/* ==========================================================================
   07. TOKYO AFTER DARK (Complete Cinematic Rebuild)
   Believable 3-layer atmospheric Tokyo nightscape with solid architectural
   massing, setbacks, spires, Tokyo Tower silhouette, realistic clustered office
   windows, tasteful neon signage glow, atmospheric fog between skyline layers,
   fine diagonal night rain, blinking aviation beacons, slow distant sky/bridge
   lights, and softly rippling Tokyo Bay water reflections.
   Static architecture is cached once per resize for <2ms/frame 60 FPS motion.
   ========================================================================== */
function createTokyoAfterDarkScene(): LiveSceneInstance {
  const rng = createRng(77911);

  type RoofStyle = 'flat' | 'stepped' | 'slanted' | 'spire' | 'crown';
  type Building = {
    x: number;
    w: number;
    h: number;
    roof: RoofStyle;
    hasBeacon: boolean;
    beaconPhase: number;
    hasSign: boolean;
    signColor: string;
    signSide: number;
    signYFrac: number;
    signHFrac: number;
    rimSide: 'left' | 'right';
    shade: string;
    winCols: number;
    winRows: number;
    seed: number;
  };

  const SIGN_COLORS = ['#38BDF8', '#F472B6', '#FB7185', '#2DD4BF', '#A78BFA', '#FBBF24'];

  const generateSkylineLayer = (
    count: number,
    minW: number,
    maxW: number,
    minH: number,
    maxH: number,
    shades: string[],
    allowSign: boolean
  ): Building[] => {
    const list: Building[] = [];
    let cursor = -0.02;
    const roofs: RoofStyle[] = ['flat', 'stepped', 'slanted', 'spire', 'crown'];
    for (let i = 0; i < count && cursor < 1.03; i++) {
      const bw = minW + rng() * (maxW - minW);
      // Natural skyline undulation: taller clusters on sides & right-center, calmer mid-sky for hero readability
      const xCenter = cursor + bw * 0.5;
      const cluster =
        0.72 +
        0.38 * Math.exp(-Math.pow((xCenter - 0.20) / 0.17, 2)) +
        0.44 * Math.exp(-Math.pow((xCenter - 0.78) / 0.19, 2));
      const bh = Math.min(maxH, (minH + rng() * (maxH - minH)) * cluster);
      const roof = roofs[Math.floor(rng() * roofs.length)]!;
      list.push({
        x: cursor,
        w: bw,
        h: bh,
        roof,
        hasBeacon: bh > maxH * 0.68 && rng() > 0.35,
        beaconPhase: rng() * Math.PI * 2,
        hasSign: allowSign && bh > minH * 1.15 && rng() > 0.58,
        signColor: SIGN_COLORS[Math.floor(rng() * SIGN_COLORS.length)]!,
        signSide: rng() > 0.5 ? 0.18 : 0.72,
        signYFrac: 0.18 + rng() * 0.36,
        signHFrac: 0.14 + rng() * 0.16,
        rimSide: xCenter < 0.5 ? 'right' : 'left',
        shade: shades[Math.floor(rng() * shades.length)]!,
        winCols: Math.max(3, Math.floor(bw * 150)),
        winRows: Math.max(6, Math.floor(bh * 78)),
        seed: Math.floor(rng() * 100000),
      });
      cursor += bw * (0.76 + rng() * 0.34);
    }
    return list;
  };

  const farBuildings = generateSkylineLayer(
    36,
    0.022,
    0.052,
    0.10,
    0.27,
    ['#10152B', '#121730', '#141935'],
    false
  );
  const midBuildings = generateSkylineLayer(
    28,
    0.028,
    0.064,
    0.12,
    0.34,
    ['#0A0D1D', '#0C1022', '#0E1227'],
    true
  );
  const nearBuildings = generateSkylineLayer(
    14,
    0.042,
    0.088,
    0.06,
    0.19,
    ['#060812', '#070915'],
    true
  );

  // Subtle dynamic blinking/changing windows sampled from mid-ground buildings
  const dynamicWindows = Array.from({ length: 42 }, () => {
    const b = midBuildings[Math.floor(rng() * midBuildings.length)]!;
    return {
      bx: b.x + (0.14 + rng() * 0.72) * b.w,
      byFrac: 0.12 + rng() * 0.76,
      bh: b.h,
      bw: Math.max(2, b.w * 18),
      color: rng() < 0.55 ? '#FDE68A' : rng() < 0.85 ? '#BAE6FD' : '#F9A8D4',
      period: 4.5 + rng() * 9.0,
      phase: rng() * Math.PI * 2,
    };
  });

  // Fine atmospheric Tokyo night rain streaks
  const rainDrops = Array.from({ length: 68 }, () => ({
    x: rng(),
    y: rng(),
    len: 0.018 + rng() * 0.024,
    speed: 0.42 + rng() * 0.38,
    alpha: 0.05 + rng() * 0.08,
  }));

  // Slow-moving distant aircraft / expressway glints
  const cruisers = [
    { y: 0.24, speed: 0.018, dir: 1, phase: 0.15, color: '#F472B6' },
    { y: 0.31, speed: 0.013, dir: -1, phase: 0.62, color: '#38BDF8' },
    { y: 0.735, speed: 0.045, dir: 1, phase: 0.2, color: '#FDE68A' },
    { y: 0.742, speed: 0.038, dir: -1, phase: 0.75, color: '#FB7185' },
  ];

  // Subtle bay water reflection light columns
  const reflectionLights = midBuildings
    .filter((b) => b.hasSign || b.h > 0.22)
    .map((b) => ({
      x: b.x + b.w * 0.5,
      w: b.w * 0.75,
      color: b.hasSign ? b.signColor : '#38BDF8',
      phase: b.beaconPhase,
      strength: b.hasSign ? 0.24 : 0.12,
    }));

  let staticSceneCache: HTMLCanvasElement | null = null;

  const drawBuildingMass = (
    c: CanvasRenderingContext2D,
    b: Building,
    w: number,
    h: number,
    horizonY: number,
    layer: 'far' | 'mid' | 'near'
  ) => {
    const bx = b.x * w;
    const bw = b.w * w;
    const bh = b.h * h;
    const topY = horizonY - bh;

    c.fillStyle = b.shade;
    c.beginPath();
    if (b.roof === 'slanted') {
      c.moveTo(bx, horizonY);
      c.lineTo(bx, topY + bh * 0.08);
      c.lineTo(bx + bw, topY);
      c.lineTo(bx + bw, horizonY);
    } else if (b.roof === 'stepped') {
      const stepW = bw * 0.18;
      const stepH = Math.min(18, bh * 0.12);
      c.moveTo(bx, horizonY);
      c.lineTo(bx, topY + stepH);
      c.lineTo(bx + stepW, topY + stepH);
      c.lineTo(bx + stepW, topY);
      c.lineTo(bx + bw - stepW, topY);
      c.lineTo(bx + bw - stepW, topY + stepH);
      c.lineTo(bx + bw, topY + stepH);
      c.lineTo(bx + bw, horizonY);
    } else if (b.roof === 'crown') {
      c.moveTo(bx, horizonY);
      c.lineTo(bx, topY + 8);
      c.lineTo(bx + bw * 0.22, topY);
      c.lineTo(bx + bw * 0.78, topY);
      c.lineTo(bx + bw, topY + 8);
      c.lineTo(bx + bw, horizonY);
    } else {
      c.rect(bx, topY, bw, bh);
    }
    c.closePath();
    c.fill();

    // Rooftop architectural details (mechanical penthouse & spire antenna)
    if (b.roof === 'spire' || b.hasBeacon) {
      c.fillStyle = b.shade;
      c.fillRect(bx + bw * 0.34, topY - 7, bw * 0.32, 7);
      c.strokeStyle = layer === 'far' ? 'rgba(148, 163, 184, 0.25)' : 'rgba(148, 163, 184, 0.36)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(bx + bw * 0.5, topY - 7);
      c.lineTo(bx + bw * 0.5, topY - 26);
      c.stroke();
    } else if (layer !== 'far' && bw > 28) {
      c.fillStyle = b.shade;
      c.fillRect(bx + bw * 0.18, topY - 5, bw * 0.28, 5);
    }

    // Subtle directional moonlight / ambient cyan-violet edge rim on ONE face (gives solid 3D mass!)
    if (layer !== 'far') {
      const rimX = b.rimSide === 'left' ? bx : bx + bw - 1.5;
      const rimG = c.createLinearGradient(0, topY, 0, horizonY);
      rimG.addColorStop(0, layer === 'mid' ? 'rgba(125, 211, 252, 0.14)' : 'rgba(167, 139, 250, 0.12)');
      rimG.addColorStop(0.65, 'rgba(56, 189, 248, 0.04)');
      rimG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = rimG;
      c.fillRect(rimX, topY + 4, 1.5, bh - 4);
    }

    // Realistic clustered office windows (dark floors, occupied suites, warm & cool bulbs)
    const brng = createRng(b.seed);
    const padX = Math.max(3, bw * 0.12);
    const usableW = Math.max(2, bw - padX * 2);
    const cols = Math.min(10, Math.max(2, Math.floor(usableW / 5.5)));
    const stepX = usableW / cols;
    const winW = Math.max(1.5, Math.min(3.5, stepX * 0.52));
    const rows = Math.min(32, Math.max(4, Math.floor((bh - 16) / 6.5)));
    const startY = topY + (b.roof === 'stepped' ? 20 : 12);
    const stepY = Math.max(4.5, (horizonY - startY - 6) / rows);

    for (let r = 0; r < rows; r++) {
      // Entire floors often share occupancy state in real Tokyo towers
      const floorBusy = brng() < (layer === 'far' ? 0.24 : layer === 'mid' ? 0.36 : 0.22);
      if (!floorBusy) continue;
      const wy = startY + r * stepY;
      for (let col = 0; col < cols; col++) {
        if (brng() > 0.56) continue;
        const wx = bx + padX + col * stepX;
        const tone = brng();
        if (layer === 'far') {
          c.fillStyle = tone < 0.6 ? 'rgba(226, 232, 240, 0.14)' : 'rgba(253, 230, 138, 0.16)';
        } else if (layer === 'mid') {
          c.fillStyle =
            tone < 0.45
              ? 'rgba(254, 240, 138, 0.36)'
              : tone < 0.80
              ? 'rgba(186, 230, 253, 0.30)'
              : 'rgba(249, 168, 212, 0.26)';
        } else {
          c.fillStyle =
            tone < 0.55 ? 'rgba(253, 224, 71, 0.28)' : 'rgba(125, 211, 252, 0.24)';
        }
        c.fillRect(wx, wy, winW, 2.0);
      }
    }

    // Tasteful Japanese-inspired vertical neon signage plate with realistic local light falloff
    if (b.hasSign && bw > 26 && bh > 65) {
      const sx = bx + bw * b.signSide;
      const sy = topY + bh * b.signYFrac;
      const sh = Math.min(48, bh * b.signHFrac);
      const sw = Math.max(3.2, Math.min(6, bw * 0.11));

      // Soft localized atmospheric spill on adjacent building facade
      const spill = c.createRadialGradient(sx + sw * 0.5, sy + sh * 0.5, 0, sx + sw * 0.5, sy + sh * 0.5, sh * 1.15);
      spill.addColorStop(0, `${b.signColor}38`);
      spill.addColorStop(0.45, `${b.signColor}12`);
      spill.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = spill;
      c.beginPath();
      c.arc(sx + sw * 0.5, sy + sh * 0.5, sh * 1.15, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = b.signColor;
      c.globalAlpha = 0.76;
      c.fillRect(sx, sy, sw, sh);
      c.globalAlpha = 1;
    }
  };

  return {
    resize(w, h, scale) {
      staticSceneCache = disposeOffscreen(staticSceneCache);
      staticSceneCache = createOffscreen(w * scale, h * scale);
      const c = staticSceneCache.getContext('2d');
      if (!c) return;
      c.setTransform(scale, 0, 0, scale, 0, 0);

      const horizonY = h * 0.77;

      // 1. Cinematic Tokyo nighttime sky gradient with atmospheric city-glow horizon
      const sky = c.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, '#040610');
      sky.addColorStop(0.48, '#0A0D20');
      sky.addColorStop(0.82, '#141432');
      sky.addColorStop(1, '#20193F');
      c.fillStyle = sky;
      c.fillRect(0, 0, w, horizonY + 2);

      // Soft distant urban light-pollution domes (cool cyan left, muted magenta right)
      const domeL = c.createRadialGradient(w * 0.24, horizonY, 0, w * 0.24, horizonY, w * 0.42);
      domeL.addColorStop(0, 'rgba(14, 165, 233, 0.16)');
      domeL.addColorStop(0.55, 'rgba(56, 189, 248, 0.05)');
      domeL.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = domeL;
      c.fillRect(0, 0, w, horizonY);

      const domeR = c.createRadialGradient(w * 0.76, horizonY, 0, w * 0.76, horizonY, w * 0.44);
      domeR.addColorStop(0, 'rgba(219, 39, 119, 0.16)');
      domeR.addColorStop(0.55, 'rgba(139, 92, 246, 0.06)');
      domeR.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = domeR;
      c.fillRect(0, 0, w, horizonY);

      // Subtle high-altitude stars fading near urban skyglow
      const srng = createRng(77101);
      c.fillStyle = '#E2E8F0';
      for (let i = 0; i < 65; i++) {
        const sy = srng() * horizonY * 0.58;
        c.globalAlpha = (1 - sy / (horizonY * 0.65)) * (0.15 + srng() * 0.32);
        c.beginPath();
        c.arc(srng() * w, sy, 0.4 + srng() * 0.7, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;

      // 2. Far Distant Skyline + Iconic Tokyo-Tower-Inspired Lattice Spire Silhouette
      const ttX = w * 0.64;
      const ttH = h * 0.34;
      const ttTop = horizonY - ttH;
      c.fillStyle = '#131832';
      c.beginPath();
      c.moveTo(ttX - 24, horizonY);
      c.quadraticCurveTo(ttX - 6, horizonY - ttH * 0.45, ttX - 2, ttTop + 26);
      c.lineTo(ttX + 2, ttTop + 26);
      c.quadraticCurveTo(ttX + 6, horizonY - ttH * 0.45, ttX + 24, horizonY);
      c.closePath();
      c.fill();
      // Spire antenna & observation decks
      c.fillRect(ttX - 11, horizonY - ttH * 0.44, 22, 6);
      c.fillRect(ttX - 6, horizonY - ttH * 0.74, 12, 4);
      c.strokeStyle = 'rgba(251, 113, 133, 0.42)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(ttX, ttTop + 26);
      c.lineTo(ttX, ttTop);
      c.stroke();
      // Warm observation-deck architectural accent
      c.fillStyle = 'rgba(251, 113, 133, 0.48)';
      c.fillRect(ttX - 9, horizonY - ttH * 0.44 + 2, 18, 2);

      for (let i = 0; i < farBuildings.length; i++) {
        drawBuildingMass(c, farBuildings[i]!, w, h, horizonY, 'far');
      }

      // 3. Atmospheric perspective fog veil separating distant and mid-ground layers
      const midFog = c.createLinearGradient(0, horizonY - h * 0.24, 0, horizonY + 8);
      midFog.addColorStop(0, 'rgba(18, 20, 46, 0)');
      midFog.addColorStop(0.65, 'rgba(24, 24, 58, 0.34)');
      midFog.addColorStop(1, 'rgba(30, 26, 64, 0.56)');
      c.fillStyle = midFog;
      c.fillRect(0, horizonY - h * 0.24, w, h * 0.26);

      // 4. Mid-Ground Detailed Architectural Skyline
      for (let i = 0; i < midBuildings.length; i++) {
        drawBuildingMass(c, midBuildings[i]!, w, h, horizonY, 'mid');
      }

      // 5. Lower Street-Level Haze + Dark Foreground Framing Massing
      const lowFog = c.createLinearGradient(0, horizonY - h * 0.11, 0, horizonY + 4);
      lowFog.addColorStop(0, 'rgba(15, 23, 42, 0)');
      lowFog.addColorStop(1, 'rgba(24, 22, 48, 0.44)');
      c.fillStyle = lowFog;
      c.fillRect(0, horizonY - h * 0.11, w, h * 0.12);

      for (let i = 0; i < nearBuildings.length; i++) {
        drawBuildingMass(c, nearBuildings[i]!, w, h, horizonY + 2, 'near');
      }

      // 6. Tokyo Bay Waterfront Embankment & Deep Night Water Base
      const water = c.createLinearGradient(0, horizonY, 0, h);
      water.addColorStop(0, '#080B1A');
      water.addColorStop(0.45, '#050712');
      water.addColorStop(1, '#020308');
      c.fillStyle = water;
      c.fillRect(0, horizonY, w, h - horizonY);

      // Subtle waterfront promenade edge line
      c.fillStyle = 'rgba(148, 163, 184, 0.16)';
      c.fillRect(0, horizonY, w, 1);
    },

    render(ctx, w, h, t) {
      if (staticSceneCache) ctx.drawImage(staticSceneCache, 0, 0, w, h);

      const horizonY = h * 0.77;

      // 1. Slow-drifting atmospheric bay mist along skyline base
      const mistX = w * (0.48 + Math.sin(t * 0.09) * 0.20);
      const mistR = w * 0.44;
      const mist = ctx.createRadialGradient(mistX, horizonY - 10, 0, mistX, horizonY - 10, mistR);
      mist.addColorStop(0, 'rgba(99, 102, 241, 0.10)');
      mist.addColorStop(0.55, 'rgba(56, 189, 248, 0.04)');
      mist.addColorStop(1, 'rgba(8, 11, 26, 0)');
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(mistX, horizonY - 10, mistR, 0, Math.PI * 2);
      ctx.fill();

      // 2. Occasional subtle window occupancy changes
      for (let i = 0; i < dynamicWindows.length; i++) {
        const dw = dynamicWindows[i]!;
        const wave = Math.sin((t * Math.PI * 2) / dw.period + dw.phase);
        if (wave < 0.15) continue;
        ctx.globalAlpha = (wave - 0.15) * 0.55;
        ctx.fillStyle = dw.color;
        ctx.fillRect(dw.bx * w, horizonY - dw.bh * h * dw.byFrac, Math.min(3.5, dw.bw), 2.0);
      }
      ctx.globalAlpha = 1;

      // 3. Gently blinking red aviation obstacle beacons atop tall towers & Tokyo Tower
      for (let i = 0; i < midBuildings.length; i++) {
        const b = midBuildings[i]!;
        if (!b.hasBeacon) continue;
        const blink = Math.pow(0.5 + 0.5 * Math.sin(t * 2.1 + b.beaconPhase), 3);
        if (blink < 0.08) continue;
        const bx = (b.x + b.w * 0.5) * w;
        const by = horizonY - b.h * h - 26;
        const bg = ctx.createRadialGradient(bx, by, 0, bx, by, 7);
        bg.addColorStop(0, `rgba(251, 113, 133, ${(0.85 * blink).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(251, 113, 133, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Slow-moving distant aircraft & expressway traffic light glints
      for (let i = 0; i < cruisers.length; i++) {
        const cr = cruisers[i]!;
        const u = ((cr.phase + t * cr.speed * cr.dir) % 1 + 1) % 1;
        const cx = u * w;
        const cy = cr.y * h;
        const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 5.5);
        cg.addColorStop(0, cr.color);
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 5. Silky soft vertical-gradient light reflections shimmering gently on dark Tokyo Bay water
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const waterH = h - horizonY;
      for (let i = 0; i < reflectionLights.length; i++) {
        const rl = reflectionLights[i]!;
        const rx = rl.x * w + Math.sin(t * 0.9 + rl.phase) * 3;
        const rw = rl.w * w * 1.35;
        const refH = waterH * (0.65 + 0.15 * Math.sin(t * 0.7 + rl.phase));
        const pulse = 0.76 + 0.24 * Math.sin(t * 0.85 + rl.phase);
        const rg = ctx.createLinearGradient(rx, horizonY, rx, horizonY + refH);
        rg.addColorStop(0, rl.color);
        rg.addColorStop(0.35, `${rl.color}55`);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = rl.strength * 0.65 * pulse;
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.ellipse(rx, horizonY + refH * 0.42, rw * 0.55, refH * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;

      // 6. Subtle fine diagonal nighttime drizzle
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (let i = 0; i < rainDrops.length; i++) {
        const rd = rainDrops[i]!;
        const y = ((rd.y + t * rd.speed) % 1) * h;
        const x = ((rd.x - t * rd.speed * 0.14) % 1 + 1) % 1 * w;
        const dy = rd.len * h;
        ctx.moveTo(x, y);
        ctx.lineTo(x - dy * 0.16, y + dy);
      }
      ctx.stroke();
    },

    dispose() {
      staticSceneCache = disposeOffscreen(staticSceneCache);
    },
  };
}

/* ==========================================================================
   08. LIQUID OBSIDIAN
   Cached brushed dark graphite/obsidian foundation; dynamically sculpted
   organic liquid waves with gliding anisotropic silver & steel-blue Fresnel
   specular highlights.
   ========================================================================== */
function createLiquidObsidianScene(): LiveSceneInstance {
  const waves = [
    { yBase: 0.23, amp: 0.058, freq: 1.8, speed: 0.24, phase: 0.3, topCol: '#171C28', sheen: 'rgba(203, 213, 225, 0.26)' },
    { yBase: 0.39, amp: 0.072, freq: 1.45, speed: -0.20, phase: 1.8, topCol: '#131722', sheen: 'rgba(96, 165, 250, 0.24)' },
    { yBase: 0.56, amp: 0.068, freq: 2.1, speed: 0.18, phase: 3.4, topCol: '#0E121B', sheen: 'rgba(226, 232, 240, 0.28)' },
    { yBase: 0.73, amp: 0.056, freq: 1.65, speed: -0.16, phase: 4.9, topCol: '#0A0D14', sheen: 'rgba(125, 211, 252, 0.20)' },
    { yBase: 0.88, amp: 0.042, freq: 2.3, speed: 0.14, phase: 1.0, topCol: '#07090E', sheen: 'rgba(148, 163, 184, 0.16)' },
  ];

  let bgCache: HTMLCanvasElement | null = null;

  return {
    resize(w, h, scale) {
      bgCache = disposeOffscreen(bgCache);
      bgCache = createOffscreen(w * scale, h * scale);
      const bctx = bgCache.getContext('2d');
      if (!bctx) return;
      bctx.setTransform(scale, 0, 0, scale, 0, 0);
      const bg = bctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#0C0F16');
      bg.addColorStop(0.5, '#161C28');
      bg.addColorStop(1, '#07090E');
      bctx.fillStyle = bg;
      bctx.fillRect(0, 0, w, h);
    },

    render(ctx, w, h, t) {
      if (bgCache) ctx.drawImage(bgCache, 0, 0, w, h);

      // Gliding cool metallic reflection pool
      const specX = w * (0.50 + Math.sin(t * 0.16) * 0.26);
      const specY = h * (0.36 + Math.cos(t * 0.12) * 0.15);
      const specR = Math.max(w, h) * 0.52;
      const spec = ctx.createRadialGradient(specX, specY, 0, specX, specY, specR);
      spec.addColorStop(0, 'rgba(148, 163, 184, 0.20)');
      spec.addColorStop(0.42, 'rgba(59, 130, 246, 0.09)');
      spec.addColorStop(1, 'rgba(8, 10, 15, 0)');
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.arc(specX, specY, specR, 0, Math.PI * 2);
      ctx.fill();

      const steps = 42;
      for (let k = 0; k < waves.length; k++) {
        const wv = waves[k]!;
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const y =
            (wv.yBase +
              Math.sin(u * Math.PI * wv.freq + t * wv.speed + wv.phase) * wv.amp +
              Math.cos(u * Math.PI * (wv.freq * 1.55) - t * wv.speed * 0.68 + k) * (wv.amp * 0.38)) *
            h;
          pts.push([u * w, y]);
        }

        const body = ctx.createLinearGradient(0, (wv.yBase - wv.amp) * h, 0, (wv.yBase + 0.28) * h);
        body.addColorStop(0, wv.topCol);
        body.addColorStop(0.42, '#0A0D14');
        body.addColorStop(1, '#05070B');
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let i = 0; i <= steps; i++) ctx.lineTo(pts[i]![0], pts[i]![1]);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Anisotropic metallic silver/blue specular crest highlight
        const sheenPos = 0.5 + 0.38 * Math.sin(t * 0.22 + k * 1.25);
        const rim = ctx.createLinearGradient(0, 0, w, 0);
        rim.addColorStop(Math.max(0, sheenPos - 0.34), 'rgba(203, 213, 225, 0.02)');
        rim.addColorStop(sheenPos, wv.sheen);
        rim.addColorStop(Math.min(1, sheenPos + 0.34), 'rgba(203, 213, 225, 0.02)');
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          if (i === 0) ctx.moveTo(pts[i]![0], pts[i]![1]);
          else ctx.lineTo(pts[i]![0], pts[i]![1]);
        }
        ctx.stroke();
      }
    },

    dispose() {
      bgCache = disposeOffscreen(bgCache);
    },
  };
}

/* ==========================================================================
   09. EMBER HORIZON
   Cached twilight sky + 5 genuine fractal-displaced rugged mountain ridges
   separated by warm amber dusk glow; dynamically animated seamless valley
   haze and physically varied buoyant ember sparks with incandescent cooling.
   ========================================================================== */
function createEmberHorizonScene(): LiveSceneInstance {
  const rng = createRng(88219);
  const ridgeConfigs = [
    { seed: 88231, base: 0.62, amp: 0.14, color: '#38170C', fogAlpha: 0.24 },
    { seed: 88247, base: 0.70, amp: 0.13, color: '#260F08', fogAlpha: 0.28 },
    { seed: 88261, base: 0.78, amp: 0.115, color: '#1A0A06', fogAlpha: 0.28 },
    { seed: 88279, base: 0.86, amp: 0.095, color: '#110604', fogAlpha: 0.20 },
    { seed: 88297, base: 0.94, amp: 0.075, color: '#080302', fogAlpha: 0 },
  ].map((rc) => ({
    ...rc,
    heights: generateFractalRidge(rc.seed, 64, 0.88),
  }));

  const embers = Array.from({ length: 64 }, () => ({
    x: rng(),
    y: rng(),
    r: 0.65 + rng() * 1.65,
    speed: 0.018 + rng() * 0.036,
    driftX: 0.004 + rng() * 0.008,
    sway: 0.010 + rng() * 0.022,
    phase: rng() * Math.PI * 2,
    flicker: 2.0 + rng() * 4.2,
  }));

  let bgCache: HTMLCanvasElement | null = null;

  return {
    resize(w, h, scale) {
      bgCache = disposeOffscreen(bgCache);
      bgCache = createOffscreen(w * scale, h * scale);
      const c = bgCache.getContext('2d');
      if (!c) return;
      c.setTransform(scale, 0, 0, scale, 0, 0);

      // Rich charcoal-to-burnt-amber twilight gradient
      const sky = c.createLinearGradient(0, 0, 0, h * 0.68);
      sky.addColorStop(0, '#100604');
      sky.addColorStop(0.34, '#361308');
      sky.addColorStop(0.70, '#9A340B');
      sky.addColorStop(1, '#EA8A1A');
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);

      // Soft distant sunset horizon glow
      const sun = c.createRadialGradient(w * 0.68, h * 0.42, 0, w * 0.68, h * 0.42, Math.max(w, h) * 0.56);
      sun.addColorStop(0, 'rgba(254, 240, 138, 0.38)');
      sun.addColorStop(0.36, 'rgba(249, 115, 22, 0.24)');
      sun.addColorStop(1, 'rgba(16, 6, 4, 0)');
      c.fillStyle = sun;
      c.fillRect(0, 0, w, h);

      // Bake all 5 fractal-displaced alpine mountain ridges + static warm valley separation glow
      for (let r = 0; r < ridgeConfigs.length; r++) {
        const rd = ridgeConfigs[r]!;
        c.fillStyle = rd.color;
        c.beginPath();
        c.moveTo(0, h);
        for (let i = 0; i < rd.heights.length; i++) {
          const u = i / (rd.heights.length - 1);
          const y = (rd.base - rd.heights[i]! * rd.amp) * h;
          c.lineTo(u * w, y);
        }
        c.lineTo(w, h);
        c.closePath();
        c.fill();

        if (rd.fogAlpha > 0) {
          const fogY = h * (rd.base + 0.03);
          const fogH = h * 0.13;
          const fog = c.createLinearGradient(0, fogY - fogH * 0.5, 0, fogY + fogH * 0.7);
          fog.addColorStop(0, 'rgba(251, 146, 60, 0)');
          fog.addColorStop(0.45, `rgba(251, 146, 60, ${rd.fogAlpha})`);
          fog.addColorStop(1, 'rgba(20, 8, 4, 0)');
          c.fillStyle = fog;
          c.fillRect(0, fogY - fogH * 0.5, w, fogH * 1.2);
        }
      }
    },

    render(ctx, w, h, t) {
      if (bgCache) ctx.drawImage(bgCache, 0, 0, w, h);

      // Slow drifting warm atmospheric valley haze pockets (seamless circular fills)
      for (let r = 0; r < 3; r++) {
        const hx = w * (0.48 + Math.sin(t * (0.07 + r * 0.02) + r * 2.1) * 0.22);
        const hy = h * (0.64 + r * 0.09);
        const rad = w * 0.40;
        const pocket = ctx.createRadialGradient(hx, hy, 0, hx, hy, rad);
        pocket.addColorStop(0, 'rgba(253, 186, 116, 0.13)');
        pocket.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = pocket;
        ctx.beginPath();
        ctx.arc(hx, hy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Physically varied rising glowing embers with curl drift & incandescent cooling
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i]!;
        const y = ((e.y - t * e.speed) % 1 + 1) % 1;
        const x =
          ((e.x + t * e.driftX + Math.sin(t * 0.85 + e.phase + y * 6.5) * e.sway) % 1 + 1) % 1;
        const lifeFade = Math.min(1, y * 2.6) * Math.min(1, (1 - y) * 5.2);
        const flicker = 0.52 + 0.48 * Math.sin(t * e.flicker + e.phase);
        const alpha = lifeFade * flicker * 0.88;
        if (alpha < 0.04) continue;

        const ex = x * w;
        const ey = y * h;
        const glowR = e.r * (3.6 + (1 - y) * 1.2);
        const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, glowR);
        eg.addColorStop(0, `rgba(254, 249, 195, ${alpha.toFixed(3)})`);
        eg.addColorStop(0.38, `rgba(249, 115, 22, ${(alpha * 0.62).toFixed(3)})`);
        eg.addColorStop(1, 'rgba(194, 65, 12, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(ex, ey, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    dispose() {
      bgCache = disposeOffscreen(bgCache);
    },
  };
}

/* ==========================================================================
   10. MOONLIT FOREST
   Cached misty nocturnal teal-indigo sky + realistic textured pale moon +
   3 depth-separated procedural conifer forest layers built from genuine
   tiered pine/spruce silhouettes (zero simple zigzags); dynamically animated
   twinkling stars, seamless drifting valley mist, and organic fireflies.
   ========================================================================== */
function createMoonlitForestScene(): LiveSceneInstance {
  const rng = createRng(91207);
  const stars = Array.from({ length: 78 }, () => ({
    x: rng(),
    y: rng() * 0.54,
    r: 0.38 + rng() * 0.82,
    phase: rng() * Math.PI * 2,
  }));

  const fireflies = Array.from({ length: 34 }, () => ({
    cx: 0.06 + rng() * 0.88,
    cy: 0.56 + rng() * 0.36,
    ax: 0.024 + rng() * 0.045,
    ay: 0.016 + rng() * 0.030,
    sx: 0.22 + rng() * 0.36,
    sy: 0.20 + rng() * 0.32,
    phase: rng() * Math.PI * 2,
    pulseSpeed: 0.95 + rng() * 1.55,
    r: 1.15 + rng() * 1.25,
  }));

  let skyCache: HTMLCanvasElement | null = null;
  let layerFar: HTMLCanvasElement | null = null;
  let layerMid: HTMLCanvasElement | null = null;
  let layerNear: HTMLCanvasElement | null = null;

  /** Draw a realistic silhouette conifer/spruce tree with irregular tiered boughs */
  const drawConifer = (
    c: CanvasRenderingContext2D,
    tx: number,
    baseY: number,
    treeH: number,
    treeW: number,
    seedRng: () => number
  ) => {
    const tiers = 5 + Math.floor(seedRng() * 3);
    c.beginPath();
    c.moveTo(tx, baseY - treeH);
    // Right profile descending through tiered boughs
    for (let k = 1; k <= tiers; k++) {
      const f = k / tiers;
      const tierY = baseY - treeH * (1 - f * 0.92);
      const halfW = treeW * 0.5 * (0.24 + f * 0.78) * (0.86 + seedRng() * 0.26);
      c.lineTo(tx + halfW, tierY);
      if (k < tiers) {
        c.lineTo(tx + halfW * 0.42, tierY - treeH * 0.035);
      }
    }
    c.lineTo(tx + treeW * 0.14, baseY + 18);
    c.lineTo(tx - treeW * 0.14, baseY + 18);
    // Left profile ascending back to crown
    for (let k = tiers; k >= 1; k--) {
      const f = k / tiers;
      const tierY = baseY - treeH * (1 - f * 0.92);
      const halfW = treeW * 0.5 * (0.24 + f * 0.78) * (0.86 + seedRng() * 0.26);
      if (k < tiers) {
        c.lineTo(tx - halfW * 0.42, tierY - treeH * 0.035);
      }
      c.lineTo(tx - halfW, tierY);
    }
    c.closePath();
    c.fill();
  };

  const buildForestLayer = (
    w: number,
    h: number,
    scale: number,
    seed: number,
    baseYFrac: number,
    valleyDip: number,
    treeCount: number,
    minH: number,
    maxH: number,
    color: string
  ) => {
    const c = createOffscreen(w * scale, h * scale);
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    const lrng = createRng(seed);
    ctx.fillStyle = color;

    // Ground ridge base
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      const edge = Math.pow(Math.abs(u - 0.50) * 1.95, 1.55);
      const gy = (baseYFrac - edge * valleyDip) * h;
      ctx.lineTo(u * w, gy);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Varied natural conifer silhouettes perched along the valley walls
    for (let i = 0; i < treeCount; i++) {
      const u = (i + (lrng() - 0.5) * 0.85) / treeCount;
      const edge = Math.pow(Math.abs(u - 0.50) * 1.95, 1.55);
      const gy = (baseYFrac - edge * valleyDip) * h + 10;
      const th = (minH + lrng() * (maxH - minH)) * h * (0.65 + 0.75 * edge);
      const tw = th * (0.28 + lrng() * 0.14);
      drawConifer(ctx, u * w, gy, th, tw, lrng);
    }
    return c;
  };

  return {
    resize(w, h, scale) {
      skyCache = disposeOffscreen(skyCache);
      layerFar = disposeOffscreen(layerFar);
      layerMid = disposeOffscreen(layerMid);
      layerNear = disposeOffscreen(layerNear);

      skyCache = createOffscreen(w * scale, h * scale);
      const sctx = skyCache.getContext('2d');
      if (sctx) {
        sctx.setTransform(scale, 0, 0, scale, 0, 0);
        const sky = sctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#071824');
        sky.addColorStop(0.45, '#103140');
        sky.addColorStop(0.82, '#0A212B');
        sky.addColorStop(1, '#041015');
        sctx.fillStyle = sky;
        sctx.fillRect(0, 0, w, h);

        // Crisp luminous pale moon with subtle lunar mare texture & wide atmospheric halo
        const mx = w * 0.56;
        const my = h * 0.25;
        const mr = Math.min(w, h) * 0.026;
        const halo = sctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 12);
        halo.addColorStop(0, 'rgba(224, 247, 250, 0.36)');
        halo.addColorStop(0.22, 'rgba(125, 211, 224, 0.16)');
        halo.addColorStop(0.56, 'rgba(45, 212, 191, 0.05)');
        halo.addColorStop(1, 'rgba(7, 24, 36, 0)');
        sctx.fillStyle = halo;
        sctx.beginPath();
        sctx.arc(mx, my, mr * 12, 0, Math.PI * 2);
        sctx.fill();

        sctx.fillStyle = '#ECFEFF';
        sctx.beginPath();
        sctx.arc(mx, my, mr, 0, Math.PI * 2);
        sctx.fill();

        // Subtle lunar mare shading inside moon disc
        sctx.fillStyle = 'rgba(148, 185, 196, 0.22)';
        sctx.beginPath();
        sctx.arc(mx - mr * 0.25, my - mr * 0.15, mr * 0.35, 0, Math.PI * 2);
        sctx.arc(mx + mr * 0.22, my + mr * 0.18, mr * 0.28, 0, Math.PI * 2);
        sctx.fill();
      }

      layerFar = buildForestLayer(w, h, scale, 91229, 0.74, 0.13, 64, 0.055, 0.095, '#0F2E38');
      layerMid = buildForestLayer(w, h, scale, 91253, 0.84, 0.20, 48, 0.085, 0.145, '#081D24');
      layerNear = buildForestLayer(w, h, scale, 91283, 0.94, 0.26, 36, 0.105, 0.185, '#040F14');
    },

    render(ctx, w, h, t) {
      if (skyCache) ctx.drawImage(skyCache, 0, 0, w, h);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]!;
        ctx.globalAlpha = 0.16 + 0.48 * (0.5 + 0.5 * Math.sin(t * 0.75 + s.phase));
        ctx.fillStyle = '#E0F7FA';
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (layerFar) ctx.drawImage(layerFar, 0, 0, w, h);

      // Seamless circular valley mist gliding between far & mid spruce layers
      const m1x = w * (0.50 + Math.sin(t * 0.075) * 0.20);
      const m1r = w * 0.50;
      const m1 = ctx.createRadialGradient(m1x, h * 0.74, 0, m1x, h * 0.74, m1r);
      m1.addColorStop(0, 'rgba(153, 246, 228, 0.15)');
      m1.addColorStop(1, 'rgba(15, 46, 56, 0)');
      ctx.fillStyle = m1;
      ctx.beginPath();
      ctx.arc(m1x, h * 0.74, m1r, 0, Math.PI * 2);
      ctx.fill();

      if (layerMid) ctx.drawImage(layerMid, 0, 0, w, h);

      const m2x = w * (0.48 + Math.cos(t * 0.06 + 1.3) * 0.22);
      const m2r = w * 0.46;
      const m2 = ctx.createRadialGradient(m2x, h * 0.84, 0, m2x, h * 0.84, m2r);
      m2.addColorStop(0, 'rgba(167, 243, 208, 0.12)');
      m2.addColorStop(1, 'rgba(8, 29, 36, 0)');
      ctx.fillStyle = m2;
      ctx.beginPath();
      ctx.arc(m2x, h * 0.84, m2r, 0, Math.PI * 2);
      ctx.fill();

      if (layerNear) ctx.drawImage(layerNear, 0, 0, w, h);

      // Gently pulsing forest fireflies
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i]!;
        const x = (f.cx + Math.sin(t * f.sx + f.phase) * f.ax) * w;
        const y = (f.cy + Math.cos(t * f.sy + f.phase * 1.3) * f.ay) * h;
        const glow = Math.pow(0.5 + 0.5 * Math.sin(t * f.pulseSpeed + f.phase), 2);
        if (glow < 0.06) continue;
        const fg = ctx.createRadialGradient(x, y, 0, x, y, f.r * 5.2);
        fg.addColorStop(0, `rgba(254, 240, 138, ${(0.88 * glow).toFixed(3)})`);
        fg.addColorStop(0.4, `rgba(134, 239, 172, ${(0.34 * glow).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(134, 239, 172, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(x, y, f.r * 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    dispose() {
      skyCache = disposeOffscreen(skyCache);
      layerFar = disposeOffscreen(layerFar);
      layerMid = disposeOffscreen(layerMid);
      layerNear = disposeOffscreen(layerNear);
    },
  };
}

/* ==========================================================================
   11. PRISM FLUX
   Cached dark architectural canvas; flowing translucent spectral light ribbons
   with glowing refractive spines + slowly drifting translucent crystalline
   glass prisms with subtle chromatic cyan/violet dispersion edges.
   ========================================================================== */
function createPrismFluxScene(): LiveSceneInstance {
  const facets = [
    { cx: 0.26, cy: 0.36, r: 0.21, sides: 6, speed: 0.06, phase: 0.2, tint: 'rgba(34, 211, 238, 0.07)' },
    { cx: 0.74, cy: 0.44, r: 0.25, sides: 5, speed: -0.055, phase: 1.5, tint: 'rgba(167, 139, 250, 0.07)' },
    { cx: 0.50, cy: 0.65, r: 0.19, sides: 4, speed: 0.075, phase: 3.1, tint: 'rgba(52, 211, 153, 0.06)' },
  ];

  const ribbons = [
    { yBase: 0.36, amp: 0.095, freq: 1.65, speed: 0.28, phase: 0.0, cA: 'rgba(34, 211, 238, 0.26)', cB: 'rgba(167, 139, 250, 0.22)' },
    { yBase: 0.51, amp: 0.085, freq: 2.05, speed: -0.23, phase: 1.8, cA: 'rgba(129, 140, 248, 0.24)', cB: 'rgba(52, 211, 153, 0.22)' },
    { yBase: 0.66, amp: 0.078, freq: 1.45, speed: 0.20, phase: 3.6, cA: 'rgba(52, 211, 153, 0.20)', cB: 'rgba(56, 189, 248, 0.24)' },
  ];

  let bgCache: HTMLCanvasElement | null = null;

  return {
    resize(w, h, scale) {
      bgCache = disposeOffscreen(bgCache);
      bgCache = createOffscreen(w * scale, h * scale);
      const bctx = bgCache.getContext('2d');
      if (!bctx) return;
      bctx.setTransform(scale, 0, 0, scale, 0, 0);
      const bg = bctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#060913');
      bg.addColorStop(0.5, '#0C1224');
      bg.addColorStop(1, '#080B17');
      bctx.fillStyle = bg;
      bctx.fillRect(0, 0, w, h);
    },

    render(ctx, w, h, t) {
      if (bgCache) ctx.drawImage(bgCache, 0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const steps = 42;
      for (let r = 0; r < ribbons.length; r++) {
        const rb = ribbons[r]!;
        const thickness = h * (0.088 + 0.018 * Math.sin(t * 0.38 + r));
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, 'rgba(34, 211, 238, 0)');
        g.addColorStop(0.26, rb.cA);
        g.addColorStop(0.74, rb.cB);
        g.addColorStop(1, 'rgba(167, 139, 250, 0)');

        ctx.fillStyle = g;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const y =
            (rb.yBase +
              Math.sin(u * Math.PI * rb.freq + t * rb.speed + rb.phase) * rb.amp +
              Math.cos(u * Math.PI * 3.1 - t * 0.18 + r) * 0.025) *
            h;
          if (i === 0) ctx.moveTo(u * w, y - thickness * 0.5);
          else ctx.lineTo(u * w, y - thickness * 0.5);
        }
        for (let i = steps; i >= 0; i--) {
          const u = i / steps;
          const y =
            (rb.yBase +
              Math.sin(u * Math.PI * rb.freq + t * rb.speed + rb.phase) * rb.amp +
              Math.cos(u * Math.PI * 3.1 - t * 0.18 + r) * 0.025) *
            h;
          ctx.lineTo(u * w, y + thickness * 0.5);
        }
        ctx.closePath();
        ctx.fill();

        // Crisp refractive core light spine
        ctx.strokeStyle = rb.cA.replace(/[\d.]+\)$/, '0.38)');
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const y =
            (rb.yBase +
              Math.sin(u * Math.PI * rb.freq + t * rb.speed + rb.phase) * rb.amp +
              Math.cos(u * Math.PI * 3.1 - t * 0.18 + r) * 0.025) *
            h;
          if (i === 0) ctx.moveTo(u * w, y);
          else ctx.lineTo(u * w, y);
        }
        ctx.stroke();
      }

      // Evolving refractive glass prisms with subtle chromatic cyan/violet dispersion rims
      const minDim = Math.min(w, h);
      for (let f = 0; f < facets.length; f++) {
        const fc = facets[f]!;
        const x = (fc.cx + Math.sin(t * 0.12 + fc.phase) * 0.03) * w;
        const y = (fc.cy + Math.cos(t * 0.10 + fc.phase) * 0.024) * h;
        const rad = minDim * fc.r;
        const rot = fc.phase + t * fc.speed;

        const tracePoly = (ox: number, oy: number) => {
          ctx.beginPath();
          for (let s = 0; s < fc.sides; s++) {
            const a = rot + (s / fc.sides) * Math.PI * 2;
            const px = x + ox + Math.cos(a) * rad;
            const py = y + oy + Math.sin(a) * rad * 0.82;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
        };

        tracePoly(0, 0);
        ctx.fillStyle = fc.tint;
        ctx.fill();

        // Subtle chromatic dispersion edge split (cyan left, violet right)
        tracePoly(-1.2, -0.6);
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();

        tracePoly(1.2, 0.6);
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    },

    dispose() {
      bgCache = disposeOffscreen(bgCache);
    },
  };
}

export function createLiveScene(id: LiveSceneId): LiveSceneInstance {
  switch (id) {
    case 'midnight-cosmos':
      return createMidnightScene();
    case 'aurora-veil':
      return createAuroraVeilScene();
    case 'celestial-orbit':
      return createCelestialOrbitScene();
    case 'eclipse-noir':
      return createEclipseNoirScene();
    case 'ocean-abyss':
      return createOceanAbyssScene();
    case 'nebula-drift':
      return createNebulaDriftScene();
    case 'tokyo-after-dark':
      return createTokyoAfterDarkScene();
    case 'liquid-obsidian':
      return createLiquidObsidianScene();
    case 'ember-horizon':
      return createEmberHorizonScene();
    case 'moonlit-forest':
      return createMoonlitForestScene();
    case 'prism-flux':
      return createPrismFluxScene();
  }
}
