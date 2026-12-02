import { AURORA_FIELD, sampleGradient } from '../data/gradients';

function clampByte(value: number): number {
  return value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
}

function renderLedMatrix(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  start: number,
  end: number,
  horizontal: boolean,
): void {
  const pitch = AURORA_FIELD.pitch;
  const halfPitch = pitch * 0.5;
  const maxRadius = pitch * 0.39;
  const substrate = AURORA_FIELD.stops[AURORA_FIELD.stops.length - 1].rgb;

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
      const rgb = sampleGradient(AURORA_FIELD.stops, t);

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

export function renderSingleCanvas(canvas: HTMLCanvasElement): void {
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

  renderLedMatrix(img.data, width, height, start, end, horizontal);
  ctx.putImageData(img, 0, 0);
}

export function renderAllGradientCanvases(): void {
  for (const canvas of document.querySelectorAll<HTMLCanvasElement>(
    'canvas[data-textured-gradient]',
  )) {
    renderSingleCanvas(canvas);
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
}
