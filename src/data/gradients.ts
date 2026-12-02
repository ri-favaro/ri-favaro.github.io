export interface GradientStop {
  pos: number;
  hex: string;
  rgb: readonly [number, number, number];
}

export const AURORA_FIELD = {
  id: 'aurora-field',
  index: '08/20',
  name: 'Aurora field',
  effectLabel: 'LED matrix',
  specLabel: 'pitch 13 px',
  pitch: 13,
  fontName: 'Sora',
  naturalPolarity: 'dark' as const,
  stops: [
    { pos: 0.0, hex: '#8AAEDB', rgb: [138, 174, 219] },
    { pos: 0.25, hex: '#9BC79F', rgb: [155, 199, 159] },
    { pos: 0.5, hex: '#487F48', rgb: [72, 127, 72] },
    { pos: 0.75, hex: '#0F271A', rgb: [15, 39, 26] },
    { pos: 1.0, hex: '#050807', rgb: [5, 8, 7] },
  ] as readonly GradientStop[],
} as const;

export const PROJECT_SLICES: readonly (readonly [number, number])[] = [
  [0.0, 0.55],
  [0.18, 0.78],
  [0.35, 0.95],
  [0.08, 0.68],
  [0.25, 0.88],
  [0.45, 1.0],
] as const;

export function sampleGradient(
  stops: readonly GradientStop[],
  t: number,
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (clamped <= b.pos) {
      const f = (clamped - a.pos) / (b.pos - a.pos);
      return [
        a.rgb[0] + (b.rgb[0] - a.rgb[0]) * f,
        a.rgb[1] + (b.rgb[1] - a.rgb[1]) * f,
        a.rgb[2] + (b.rgb[2] - a.rgb[2]) * f,
      ];
    }
  }
  const last = stops[stops.length - 1].rgb;
  return [last[0], last[1], last[2]];
}

export function splitEditorialTitle(raw: string): { name: string; subtitle: string | null } {
  const parts = raw
    .split(/\s*\u2014\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    return { name: raw.replaceAll('\u2014', ', '), subtitle: null };
  }
  return {
    name: parts[0],
    subtitle: parts.slice(1).join(', '),
  };
}
