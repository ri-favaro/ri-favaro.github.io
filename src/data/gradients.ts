export type GradientId = 'aurora-field' | 'moss-light' | 'kelp-forest';
export type GradientEffect = 'led-matrix' | 'engraving' | 'fluted-glass';
export type ColorPolarity = 'dark' | 'light';

export interface GradientStop {
  pos: number;
  hex: string;
  rgb: readonly [number, number, number];
}

export interface GradientPreset {
  id: GradientId;
  index: string;
  name: string;
  effect: GradientEffect;
  effectLabel: string;
  specLabel: string;
  param: number;
  naturalPolarity: ColorPolarity;
  fontName: string;
  stops: readonly GradientStop[];
}

export const DEFAULT_GRADIENT: GradientId = 'aurora-field';
export const GRADIENT_STORAGE_KEY = 'portfolio-gradient-v2';

export const GRADIENT_PRESETS: readonly GradientPreset[] = [
  {
    id: 'aurora-field',
    index: '08/20',
    name: 'Aurora field',
    effect: 'led-matrix',
    effectLabel: 'LED matrix',
    specLabel: 'pitch 13 px',
    param: 13,
    naturalPolarity: 'dark',
    fontName: 'Peugeot New',
    stops: [
      { pos: 0.0, hex: '#8AAEDB', rgb: [138, 174, 219] },
      { pos: 0.25, hex: '#9BC79F', rgb: [155, 199, 159] },
      { pos: 0.5, hex: '#487F48', rgb: [72, 127, 72] },
      { pos: 0.75, hex: '#0F271A', rgb: [15, 39, 26] },
      { pos: 1.0, hex: '#050807', rgb: [5, 8, 7] },
    ],
  },
  {
    id: 'moss-light',
    index: '06/20',
    name: 'Moss light',
    effect: 'engraving',
    effectLabel: 'engraving',
    specLabel: '3 layers at 9 px',
    param: 9,
    naturalPolarity: 'light',
    fontName: 'Bricolage Grotesque',
    stops: [
      { pos: 0.0, hex: '#DFE3D3', rgb: [223, 227, 211] },
      { pos: 0.25, hex: '#A6B79C', rgb: [166, 183, 156] },
      { pos: 0.5, hex: '#5D765D', rgb: [93, 118, 93] },
      { pos: 0.75, hex: '#223225', rgb: [34, 50, 37] },
      { pos: 1.0, hex: '#090D0A', rgb: [9, 13, 10] },
    ],
  },
  {
    id: 'kelp-forest',
    index: '10/20',
    name: 'Kelp forest',
    effect: 'fluted-glass',
    effectLabel: 'fluted glass',
    specLabel: 'rib 14 px',
    param: 14,
    naturalPolarity: 'dark',
    fontName: 'Newsreader',
    stops: [
      { pos: 0.0, hex: '#08130F', rgb: [8, 19, 15] },
      { pos: 0.25, hex: '#15332F', rgb: [21, 51, 47] },
      { pos: 0.5, hex: '#51664D', rgb: [81, 102, 77] },
      { pos: 0.75, hex: '#A5A36E', rgb: [165, 163, 110] },
      { pos: 1.0, hex: '#E3D7A4', rgb: [227, 215, 164] },
    ],
  },
] as const;

export function isGradientId(value: string | null | undefined): value is GradientId {
  return value === 'aurora-field' || value === 'moss-light' || value === 'kelp-forest';
}

export function getGradientPreset(id: GradientId): GradientPreset {
  return GRADIENT_PRESETS.find((preset) => preset.id === id) ?? GRADIENT_PRESETS[0];
}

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
