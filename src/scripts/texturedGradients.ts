import {
  DEFAULT_GRADIENT,
  type GradientId,
  type GradientPreset,
  getGradientPreset,
  isGradientId,
  sampleGradient,
} from '../data/gradients';

function clampByte(value: number): number {
  return value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
}

function renderFlutedGlass(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  preset: GradientPreset,
  start: number,
  end: number,
  horizontal: boolean,
): void {
  const rib = preset.param;
  const colLight = new Float32Array(width);
  const colRefract = new Float32Array(width);
  const colLift = new Float32Array(width);

  for (let x = 0; x < width; x++) {
    const u = (x % rib) / rib;
    const fluteIdx = Math.floor(x / rib);
    const macroWave = Math.sin(fluteIdx * 0.42) * 0.015;

    const leftGroove = -0.34 * Math.exp(-((u / 0.09) ** 2));
    const rightGroove = -0.2 * Math.exp(-(((1 - u) / 0.08) ** 2));
    const crestHighlight = 0.22 * Math.exp(-(((u - 0.26) / 0.16) ** 2));
    const softBody = 0.07 * Math.sin((u - 0.12) * Math.PI);

    colLight[x] = 1.0 + leftGroove + rightGroove + crestHighlight + softBody;
    colRefract[x] = Math.sin(u * Math.PI * 2) * 0.022 + macroWave;
    colLift[x] = Math.max(0, crestHighlight) * 26;
  }

  for (let y = 0; y < height; y++) {
    const vBase = y / Math.max(1, height - 1);
    const rowOffset = y * width * 4;
    for (let x = 0; x < width; x++) {
      const hBase = x / Math.max(1, width - 1);
      const axis = horizontal ? hBase : vBase;
      const t = start + (end - start) * axis + colRefract[x];
      const rgb = sampleGradient(preset.stops, t);
      const light = colLight[x];
      const lift = colLift[x];
      const idx = rowOffset + x * 4;

      data[idx] = clampByte(rgb[0] * light + lift * 0.72);
      data[idx + 1] = clampByte(rgb[1] * light + lift * 0.85);
      data[idx + 2] = clampByte(rgb[2] * light + lift * 0.65);
      data[idx + 3] = 255;
    }
  }
}

function renderEngraving(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  preset: GradientPreset,
  start: number,
  end: number,
  horizontal: boolean,
): void {
  const spacing = preset.param;
  const twoPiOverSpacing = (Math.PI * 2) / spacing;
  const invSqrt2 = Math.SQRT1_2;
  const darkInk = preset.stops[preset.stops.length - 1].rgb;
  const lightPaper = preset.stops[0].rgb;

  for (let y = 0; y < height; y++) {
    const vBase = y / Math.max(1, height - 1);
    const rowOffset = y * width * 4;
    for (let x = 0; x < width; x++) {
      const hBase = x / Math.max(1, width - 1);
      const axis = horizontal ? hBase : vBase;
      const t = start + (end - start) * axis;
      const base = sampleGradient(preset.stops, t);

      const p1 = (x * 0.78 + y * 0.62) * twoPiOverSpacing;
      const p2 = (x * invSqrt2 - y * invSqrt2) * twoPiOverSpacing;
      const p3 = (x * 0.35 + y * 0.94) * (twoPiOverSpacing * 1.15);

      const wave1 = 0.5 + 0.5 * Math.sin(p1);
      const wave2 = 0.5 + 0.5 * Math.sin(p2);
      const wave3 = 0.5 + 0.5 * Math.sin(p3);

      const line1 = wave1 > 0.72 - t * 0.28 ? 1 : 0;
      const layer2Strength = Math.max(0, Math.min(1, (t - 0.22) / 0.45));
      const line2 = layer2Strength > 0 && wave2 > 0.8 - layer2Strength * 0.32 ? layer2Strength : 0;
      const layer3Strength = Math.max(0, Math.min(1, (t - 0.56) / 0.38));
      const line3 = layer3Strength > 0 && wave3 > 0.74 - layer3Strength * 0.26 ? layer3Strength : 0;

      const hatch = Math.min(1, line1 * 0.52 + line2 * 0.48 + line3 * 0.45);
      const highlight = t < 0.28 && line1 === 0 ? (0.28 - t) * 0.35 : 0;
      const inkWeight = hatch * (0.22 + t * 0.58);

      const r =
        base[0] * (1 - inkWeight) + darkInk[0] * inkWeight + (lightPaper[0] - base[0]) * highlight;
      const g =
        base[1] * (1 - inkWeight) + darkInk[1] * inkWeight + (lightPaper[1] - base[1]) * highlight;
      const b =
        base[2] * (1 - inkWeight) + darkInk[2] * inkWeight + (lightPaper[2] - base[2]) * highlight;

      const idx = rowOffset + x * 4;
      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;
    }
  }
}

function renderLedMatrix(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  preset: GradientPreset,
  start: number,
  end: number,
  horizontal: boolean,
): void {
  const pitch = preset.param;
  const halfPitch = pitch * 0.5;
  const maxRadius = pitch * 0.39;
  const substrate = preset.stops[preset.stops.length - 1].rgb;

  for (let y = 0; y < height; y++) {
    const cellY = Math.floor(y / pitch);
    const cy = cellY * pitch + halfPitch;
    const dy = y - cy;
    const dy2 = dy * dy;
    const cellV = Math.min(1, Math.max(0, cy / Math.max(1, height - 1)));
    const rowOffset = y * width * 4;

    for (let x = 0; x < width; x++) {
      const cellX = Math.floor(x / pitch);
      const cx = cellX * pitch + halfPitch;
      const dx = x - cx;
      const dist = Math.sqrt(dx * dx + dy2);
      const cellH = Math.min(1, Math.max(0, cx / Math.max(1, width - 1)));
      const axis = horizontal ? cellH : cellV;
      const t = start + (end - start) * axis;
      const rgb = sampleGradient(preset.stops, t);

      const bgFactor = 0.58 - t * 0.35;
      const bgR = rgb[0] * bgFactor + substrate[0] * (1 - bgFactor);
      const bgG = rgb[1] * bgFactor + substrate[1] * (1 - bgFactor);
      const bgB = rgb[2] * bgFactor + substrate[2] * (1 - bgFactor);

      const dotMask = Math.max(0, Math.min(1, (maxRadius - dist) / 1.45));
      const coreGlow = dist < maxRadius ? Math.exp(-((dist / (maxRadius * 0.72)) ** 2)) : 0;
      const lift = coreGlow * (1 - t * 0.65) * 68;

      const ledR = rgb[0] * 1.12 + lift;
      const ledG = rgb[1] * 1.14 + lift;
      const ledB = rgb[2] * 1.12 + lift;

      const idx = rowOffset + x * 4;
      data[idx] = clampByte(bgR * (1 - dotMask) + ledR * dotMask);
      data[idx + 1] = clampByte(bgG * (1 - dotMask) + ledG * dotMask);
      data[idx + 2] = clampByte(bgB * (1 - dotMask) + ledB * dotMask);
      data[idx + 3] = 255;
    }
  }
}

export function renderSingleCanvas(canvas: HTMLCanvasElement, preset: GradientPreset): void {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = ctx.createImageData(width, height);
  const start = Number(canvas.dataset.start ?? 0);
  const end = Number(canvas.dataset.end ?? 1);
  const horizontal = canvas.dataset.horizontal === 'true';

  if (preset.effect === 'fluted-glass') {
    renderFlutedGlass(img.data, width, height, preset, start, end, horizontal);
  } else if (preset.effect === 'engraving') {
    renderEngraving(img.data, width, height, preset, start, end, horizontal);
  } else {
    renderLedMatrix(img.data, width, height, preset, start, end, horizontal);
  }

  ctx.putImageData(img, 0, 0);
}

export function renderAllGradientCanvases(gradientId?: GradientId): void {
  const attr = document.documentElement.getAttribute('data-gradient');
  const resolvedId: GradientId = gradientId ?? (isGradientId(attr) ? attr : DEFAULT_GRADIENT);
  const preset = getGradientPreset(resolvedId);

  for (const canvas of document.querySelectorAll<HTMLCanvasElement>(
    'canvas[data-textured-gradient]',
  )) {
    renderSingleCanvas(canvas, preset);
  }
}

export function initGradientRenderer(): void {
  renderAllGradientCanvases();

  let resizeTimer: number | null = null;
  window.addEventListener('resize', () => {
    if (resizeTimer !== null) {
      window.clearTimeout(resizeTimer);
    }
    resizeTimer = window.setTimeout(() => renderAllGradientCanvases(), 120);
  });

  window.addEventListener('portfolio:gradient-change', () => {
    renderAllGradientCanvases();
  });
}
