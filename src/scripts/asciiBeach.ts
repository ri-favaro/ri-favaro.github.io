import { AURORA_FIELD } from '../data/gradients';

export type BeachTheme = 'dark' | 'light';
export type BeachZone = 'deep' | 'mid' | 'shallow' | 'foam' | 'swash' | 'wet-sand' | 'dry-sand';

export interface BeachCellSample {
  char: string;
  bold: boolean;
  zone: BeachZone;
  color: string;
  alpha: number;
  bgColor: string;
}

const CELL_SIZE = 12;
const FRAME_INTERVAL_MS = 90; // ~11 FPS contemplative ASCII cadence
const STATIC_SAMPLE_TIME = 1.65; // Balanced mid-surge frame for reduced motion
const PRIMARY_PERIOD = 5.8; // Seconds per primary wave cycle
const SECONDARY_PERIOD = 9.4; // Longer out-of-phase swell for organic variation
const WET_SAMPLE_STEPS = 8;
const WET_HISTORY_SECONDS = 4.6;

// Aurora Field 5-stop palette (imported from gradients.ts, no standalone hex literals)
const C_BLUE = AURORA_FIELD.stops[0].rgb; // #8AAEDB
const C_SAGE = AURORA_FIELD.stops[1].rgb; // #9BC79F
const C_MID = AURORA_FIELD.stops[2].rgb; // #487F48
const C_PINE = AURORA_FIELD.stops[3].rgb; // #0F271A
const C_INK = AURORA_FIELD.stops[4].rgb; // #050807

type Rgb = readonly [number, number, number];

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(a: Rgb, b: Rgb, t: number): [number, number, number] {
  const k = clamp01(t);
  return [
    Math.round(lerp(a[0], b[0], k)),
    Math.round(lerp(a[1], b[1], k)),
    Math.round(lerp(a[2], b[2], k)),
  ];
}

function rgbCss(rgb: Rgb): string {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

/**
 * Asymmetric beach run-up curve: brisk gentle surge forward, brief crest hold,
 * slower smooth retreat (backwash). Returns value in [0, 1].
 */
export function swashCurve(phase: number): number {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.34) {
    const k = p / 0.34;
    return 1 - (1 - k) ** 2.2;
  }
  if (p < 0.44) {
    const k = (p - 0.34) / 0.1;
    return 1 - 0.04 * k * k;
  }
  const k = (p - 0.44) / 0.56;
  return 0.96 * (1 - k) ** 1.45;
}

/**
 * Returns the instantaneous shoreline run-up offset along coordinate `s` at time `t`.
 * Positive values push further inland (toward the bottom-left portrait corner).
 */
function waveRunup(
  s: number,
  t: number,
): {
  runup: number;
  primaryEnergy: number;
  primaryRising: boolean;
  secondaryEnergy: number;
} {
  const slant =
    0.045 * Math.sin(s * Math.PI * 2.1 - t * 0.38) + 0.022 * Math.cos(s * Math.PI * 4.3 + t * 0.24);

  const p1 = (t / PRIMARY_PERIOD - s * 0.16) % 1;
  const p1Norm = p1 < 0 ? p1 + 1 : p1;
  const runup1 = swashCurve(p1Norm) * 0.19;

  const p2 = (t / SECONDARY_PERIOD + s * 0.21 + 0.37) % 1;
  const p2Norm = p2 < 0 ? p2 + 1 : p2;
  const runup2 = swashCurve(p2Norm) * 0.1;

  const runup = Math.max(runup1, runup2 * 0.9 + 0.02) + slant;
  const primaryRising = p1Norm < 0.38;
  const primaryEnergy = primaryRising ? 0.95 : 0.45 + 0.35 * (1 - (p1Norm - 0.38) / 0.62);
  const secondaryEnergy = p2Norm < 0.4 ? 0.65 : 0.3;

  return { runup, primaryEnergy, primaryRising, secondaryEnergy };
}

/**
 * Computes wet sand memory analytically by sampling slightly earlier wave envelopes.
 * Pure and stateless so resizing or static reduced-motion frames stay realistic.
 */
function computeWetness(distFromMeanShore: number, s: number, t: number): number {
  let maxWet = 0;
  for (let i = 1; i <= WET_SAMPLE_STEPS; i++) {
    const dt = (i / WET_SAMPLE_STEPS) * WET_HISTORY_SECONDS;
    const past = waveRunup(s, t - dt);
    const pastShore = -past.runup;
    const decay = 1 - i / (WET_SAMPLE_STEPS + 1.15);
    if (distFromMeanShore >= pastShore - 0.025) {
      const feather = clamp01((distFromMeanShore - (pastShore - 0.025)) / 0.055);
      maxWet = Math.max(maxWet, decay * feather);
    }
  }
  return maxWet;
}

function resolvePalette(theme: BeachTheme) {
  if (theme === 'light') {
    return {
      deepBg: C_PINE,
      midBg: lerpRgb(C_MID, C_PINE, 0.45),
      shallowBg: C_MID,
      wetSandBg: lerpRgb(C_BLUE, C_MID, 0.5),
      drySandBg: C_BLUE,
      deepGlyph: C_SAGE,
      midGlyph: C_SAGE,
      foamGlyph: C_SAGE,
      foamCoreGlyph: C_INK,
      swashGlyph: C_INK,
      wetGlyph: C_PINE,
      sandGlyph: C_PINE,
    };
  }
  return {
    deepBg: C_INK,
    midBg: lerpRgb(C_INK, C_PINE, 0.5),
    shallowBg: lerpRgb(C_PINE, C_INK, 0.2),
    wetSandBg: lerpRgb(C_PINE, C_INK, 0.62),
    drySandBg: C_PINE,
    deepGlyph: C_MID,
    midGlyph: C_BLUE,
    foamGlyph: C_SAGE,
    foamCoreGlyph: C_BLUE,
    swashGlyph: C_BLUE,
    wetGlyph: C_MID,
    sandGlyph: C_MID,
  };
}

/**
 * Samples the ASCII beach state for a single grid cell at normalized coordinates (u, v).
 */
export function sampleBeachCell(
  col: number,
  row: number,
  cols: number,
  rows: number,
  timeSec: number,
  theme: BeachTheme,
): BeachCellSample {
  const palette = resolvePalette(theme);
  const u = (col + 0.5) / Math.max(1, cols);
  const v = (row + 0.5) / Math.max(1, rows);

  // True 45° diagonal: top-right (u=1, v=0) is deep ocean; bottom-left (u=0, v=1) is dry sand.
  const d = (1 - u) * 0.5 + v * 0.5;
  const s = u * 0.5 + v * 0.5;

  // Organic curve along the cove shoreline
  const coastWarp =
    0.048 * Math.sin(s * Math.PI * 2.15 + 0.55) +
    0.024 * Math.cos(s * Math.PI * 4.6 - 0.8 + timeSec * 0.14);

  // Positive = oceanward (toward top-right), negative = landward (toward bottom-left portrait)
  const oceanDist = 0.45 - d + coastWarp;

  const wave = waveRunup(s, timeSec);
  // Distance relative to the instantaneous leading water edge (>0 water, <0 sand)
  const rel = oceanDist + wave.runup;

  // Organic foam breakup noise anchored loosely to shore flow
  const foamNoise = valueNoise(col * 0.28 + timeSec * 0.35, row * 0.28 - timeSec * 0.28);
  const fineNoise = valueNoise(col * 0.58 - timeSec * 0.42, row * 0.52 + timeSec * 0.31);
  const grain = hash2(col * 1.37, row * 2.19);
  const edgeJitter = (foamNoise - 0.5) * 0.055 + (fineNoise - 0.5) * 0.022;
  const adjRel = rel + edgeJitter;

  // Base continuous water/sand backdrop color using only Aurora Field stops
  let bgRgb: Rgb;
  if (adjRel < 0) {
    const wet = computeWetness(oceanDist, s, timeSec);
    bgRgb = lerpRgb(palette.drySandBg, palette.wetSandBg, wet * 0.92);
  } else if (adjRel < 0.05) {
    bgRgb = lerpRgb(palette.wetSandBg, palette.shallowBg, adjRel / 0.05);
  } else if (adjRel < 0.18) {
    bgRgb = lerpRgb(palette.shallowBg, palette.midBg, (adjRel - 0.05) / 0.13);
  } else {
    bgRgb = lerpRgb(palette.midBg, palette.deepBg, clamp01((adjRel - 0.18) / 0.46));
  }
  const bgColor = rgbCss(bgRgb);

  // 1. Dry & wet sand zones (inland of active water edge)
  if (adjRel < 0) {
    const wetness = computeWetness(oceanDist, s, timeSec);
    if (wetness > 0.18) {
      const bubbleNoise = hash2(col + Math.floor(timeSec * 1.4), row - Math.floor(timeSec * 1.1));
      const edgeBand = clamp01(1 + adjRel / 0.14);
      let char = '';
      let alpha = 0.28 + wetness * 0.45;
      let color = palette.wetGlyph;

      if (adjRel > -0.028 && foamNoise > 0.46) {
        char = fineNoise > 0.62 ? ':' : ',';
        color = palette.foamGlyph;
        alpha = 0.52 + edgeBand * 0.3;
      } else if (bubbleNoise > 0.86 - wetness * 0.16) {
        char = bubbleNoise > 0.95 ? '°' : '.';
        alpha = 0.36 + wetness * 0.35;
      } else if (grain > 0.72) {
        char = grain > 0.88 ? ',' : '.';
      }

      return {
        char,
        bold: false,
        zone: 'wet-sand',
        color: rgbCss(color),
        alpha,
        bgColor,
      };
    }

    // Quiet dry sand behind the portrait (locked to grid cells, never flickers)
    let char = '';
    if (grain > 0.82) {
      char = '.';
    } else if (grain > 0.72 && grain <= 0.77) {
      char = ',';
    }
    return {
      char,
      bold: false,
      zone: 'dry-sand',
      color: rgbCss(palette.sandGlyph),
      alpha: theme === 'light' ? 0.52 : 0.46,
      bgColor,
    };
  }

  // 2. Active breaking foam lip at the water's leading edge
  const lipWidth = 0.045 + 0.032 * wave.primaryEnergy;
  if (adjRel < lipWidth) {
    const crestT = 1 - adjRel / lipWidth;
    const strength = crestT * 0.7 + foamNoise * 0.45 + (wave.primaryRising ? 0.14 : -0.05);
    let char = '~';
    let bold = false;
    let color = palette.foamGlyph;

    if (strength > 0.92) {
      char = '@';
      bold = true;
      color = palette.foamGlyph;
    } else if (strength > 0.74) {
      char = '#';
      bold = true;
      color = palette.foamCoreGlyph;
    } else if (strength > 0.56) {
      char = fineNoise > 0.5 ? '*' : '°';
      bold = true;
    } else if (strength > 0.38) {
      char = ':';
    } else {
      char = '~';
    }

    return {
      char,
      bold,
      zone: 'foam',
      color: rgbCss(color),
      alpha: clamp01(0.68 + crestT * 0.32),
      bgColor,
    };
  }

  // 3. Swash / aerated shallow surf directly behind the leading foam lip
  if (adjRel < 0.17) {
    const swashT = clamp01((adjRel - lipWidth) / (0.17 - lipWidth));
    const secondaryWave =
      Math.sin((oceanDist - timeSec * 0.125 + coastWarp * 1.4) * 34 + foamNoise * 1.9) * 0.5 + 0.5;
    let char = '~';
    let bold = false;
    let color = palette.swashGlyph;

    if (secondaryWave > 0.84 && fineNoise > 0.42) {
      char = fineNoise > 0.72 ? '*' : '°';
      color = palette.foamGlyph;
      bold = secondaryWave > 0.92;
    } else if (secondaryWave > 0.6) {
      char = fineNoise > 0.55 ? '=' : '~';
      color = lerpRgb(palette.swashGlyph, palette.foamGlyph, 0.35);
    } else if (foamNoise > 0.66) {
      char = ':';
    } else if (foamNoise < 0.28) {
      char = '-';
    }

    return {
      char,
      bold,
      zone: 'swash',
      color: rgbCss(color),
      alpha: lerp(0.84, 0.58, swashT),
      bgColor,
    };
  }

  // 4. Incoming offshore swells (mid & deep water with rhythmic crest bands)
  const swellPhase1 = (oceanDist - timeSec * 0.11 + coastWarp * 1.6) * 28;
  const swellPhase2 = (oceanDist * 0.88 + s * 0.22 - timeSec * 0.068) * 20;
  const swell = Math.sin(swellPhase1) * 0.62 + Math.sin(swellPhase2) * 0.38;
  const normSwell = clamp01((swell + 1) * 0.5);
  const isDeep = adjRel > 0.32;
  const depthFactor = clamp01((adjRel - 0.17) / 0.38);

  let char = '-';
  let bold = false;
  let color = isDeep ? palette.deepGlyph : palette.midGlyph;
  let alpha = lerp(0.84, 0.58, depthFactor);

  if (normSwell > 0.84) {
    char = fineNoise > 0.54 ? '*' : '°';
    color = isDeep ? palette.midGlyph : palette.foamGlyph;
    bold = !isDeep && wave.secondaryEnergy > 0.45 && fineNoise > 0.64;
    alpha = lerp(0.98, 0.82, depthFactor);
  } else if (normSwell > 0.62) {
    char = '=';
    color = isDeep ? lerpRgb(palette.deepGlyph, palette.midGlyph, 0.65) : palette.midGlyph;
    alpha = lerp(0.88, 0.68, depthFactor);
  } else if (normSwell > 0.34) {
    char = '~';
  } else if (normSwell > 0.16) {
    char = '-';
  } else {
    char = grain > 0.5 ? ':' : '.';
    alpha = lerp(0.56, 0.38, depthFactor);
  }

  return {
    char,
    bold,
    zone: isDeep ? 'deep' : 'mid',
    color: rgbCss(color),
    alpha,
    bgColor,
  };
}

function readCurrentTheme(): BeachTheme {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function renderBeachFrame(canvas: HTMLCanvasElement, timeSec: number, theme: BeachTheme): void {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const targetW = Math.round(width * dpr);
  const targetH = Math.round(height * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const cols = Math.max(1, Math.ceil(width / CELL_SIZE));
  const rows = Math.max(1, Math.ceil(height / CELL_SIZE));
  const cellW = width / cols;
  const cellH = height / rows;
  const fontSize = Math.round(Math.min(cellW, cellH) * 0.94);
  const regularFont = `400 ${fontSize}px "Sora", system-ui, sans-serif`;
  const boldFont = `700 ${fontSize}px "Sora", system-ui, sans-serif`;

  let currentBold: boolean | null = null;

  for (let row = 0; row < rows; row++) {
    const y = row * cellH;
    const cy = y + cellH * 0.52;

    for (let col = 0; col < cols; col++) {
      const x = col * cellW;
      const sample = sampleBeachCell(col, row, cols, rows, timeSec, theme);

      ctx.globalAlpha = 1;
      ctx.fillStyle = sample.bgColor;
      // Draw +0.5px overlap to avoid hairline subpixel seams between cells
      ctx.fillRect(x, y, cellW + 0.5, cellH + 0.5);

      if (!sample.char) continue;

      if (currentBold !== sample.bold) {
        ctx.font = sample.bold ? boldFont : regularFont;
        currentBold = sample.bold;
      }
      // Always restore fillStyle and globalAlpha after drawing the cell background
      ctx.fillStyle = sample.color;
      ctx.globalAlpha = sample.alpha;

      ctx.fillText(sample.char, x + cellW * 0.5, cy);
    }
  }

  ctx.globalAlpha = 1;
}

export function initAsciiBeach(): void {
  const canvases = Array.from(
    document.querySelectorAll<HTMLCanvasElement>('canvas[data-ascii-beach]'),
  );
  if (canvases.length === 0) return;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let theme: BeachTheme = readCurrentTheme();
  let reducedMotion = motionQuery.matches;
  let isPageVisible = !document.hidden;
  let isCanvasInView = true;
  let rafId: number | null = null;
  let lastFrameMs = 0;
  let simTime = STATIC_SAMPLE_TIME;
  let resizeTimer: number | null = null;

  const drawAll = (timeSec: number) => {
    for (const canvas of canvases) {
      renderBeachFrame(canvas, timeSec, theme);
    }
  };

  const stopLoop = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const shouldAnimate = () => !reducedMotion && isPageVisible && isCanvasInView;

  const tick = (nowMs: number) => {
    rafId = null;
    if (!shouldAnimate()) return;

    if (lastFrameMs === 0) {
      lastFrameMs = nowMs;
    }

    const elapsed = nowMs - lastFrameMs;
    if (elapsed >= FRAME_INTERVAL_MS) {
      const stepSec = Math.min(elapsed, 250) / 1000;
      simTime += stepSec;
      lastFrameMs = nowMs;
      drawAll(simTime);
    }

    rafId = window.requestAnimationFrame(tick);
  };

  const syncPlayback = () => {
    if (shouldAnimate()) {
      if (rafId === null) {
        lastFrameMs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    } else {
      stopLoop();
      drawAll(reducedMotion ? STATIC_SAMPLE_TIME : simTime);
    }
  };

  // Initial paint immediately so the hero never flashes empty
  drawAll(reducedMotion ? STATIC_SAMPLE_TIME : simTime);
  syncPlayback();

  // Re-render cleanly once Sora finishes loading
  if (document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      drawAll(reducedMotion ? STATIC_SAMPLE_TIME : simTime);
    });
  }

  // React immediately to Dark / Light theme toggles
  const themeObserver = new MutationObserver(() => {
    const nextTheme = readCurrentTheme();
    if (nextTheme !== theme) {
      theme = nextTheme;
      drawAll(reducedMotion ? STATIC_SAMPLE_TIME : simTime);
    }
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  // React to live OS reduced-motion preference changes
  const handleMotionChange = (event: MediaQueryListEvent) => {
    reducedMotion = event.matches;
    syncPlayback();
  };
  motionQuery.addEventListener('change', handleMotionChange);

  // Pause animation when tab is hidden
  document.addEventListener('visibilitychange', () => {
    isPageVisible = !document.hidden;
    syncPlayback();
  });

  // Pause animation when hero canvas scrolls out of viewport
  if ('IntersectionObserver' in window) {
    const visibilityMap = new Map<Element, boolean>();
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        visibilityMap.set(entry.target, entry.isIntersecting);
      }
      isCanvasInView = canvases.some((c) => visibilityMap.get(c) ?? true);
      syncPlayback();
    });
    for (const canvas of canvases) {
      visibilityMap.set(canvas, true);
      io.observe(canvas);
    }
  }

  // Debounced resize handler matching existing project convention
  window.addEventListener('resize', () => {
    if (resizeTimer !== null) {
      window.clearTimeout(resizeTimer);
    }
    resizeTimer = window.setTimeout(() => {
      drawAll(reducedMotion ? STATIC_SAMPLE_TIME : simTime);
    }, 120);
  });
}
