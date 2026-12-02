import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GRADIENT,
  GRADIENT_PRESETS,
  getGradientPreset,
  isGradientId,
  sampleGradient,
  splitEditorialTitle,
} from '../src/data/gradients';

const BANNED_FONTS = ['inter', 'instrument serif', 'geist', 'monospace'];

describe('Sistema de Gradientes Anti-Slop (gradients.ts)', () => {
  it('define exatamente os 3 gradientes solicitados com 5 stops ordenados cada', () => {
    expect(GRADIENT_PRESETS.map((preset) => preset.id)).toEqual([
      'aurora-field',
      'moss-light',
      'kelp-forest',
    ]);
    expect(DEFAULT_GRADIENT).toBe('aurora-field');
    expect(getGradientPreset('aurora-field').fontName).toBe('Peugeot New');

    for (const preset of GRADIENT_PRESETS) {
      expect(preset.stops).toHaveLength(5);
      expect(preset.stops[0].pos).toBe(0);
      expect(preset.stops[preset.stops.length - 1].pos).toBe(1);
      for (const stop of preset.stops) {
        expect(stop.hex).toMatch(/^#[0-9A-F]{6}$/);
        expect(stop.rgb).toHaveLength(3);
      }
    }
  });

  it('respeita a lista de fontes proibidas do anti-slop.md', () => {
    for (const preset of GRADIENT_PRESETS) {
      const normalized = preset.fontName.toLowerCase();
      for (const banned of BANNED_FONTS) {
        expect(normalized).not.toContain(banned);
      }
    }
  });

  it('interpola cores corretamente em extremos e pontos intermediarios', () => {
    const kelp = getGradientPreset('kelp-forest');
    expect(sampleGradient(kelp.stops, -1)).toEqual([8, 19, 15]);
    expect(sampleGradient(kelp.stops, 0)).toEqual([8, 19, 15]);
    expect(sampleGradient(kelp.stops, 0.5)).toEqual([81, 102, 77]);
    expect(sampleGradient(kelp.stops, 1)).toEqual([227, 215, 164]);
    expect(sampleGradient(kelp.stops, 2)).toEqual([227, 215, 164]);
  });

  it('valida ids de gradiente e fallback padrao', () => {
    expect(isGradientId(DEFAULT_GRADIENT)).toBe(true);
    expect(isGradientId('moss-light')).toBe(true);
    expect(isGradientId('aurora-field')).toBe(true);
    expect(isGradientId('unknown')).toBe(false);
    expect(isGradientId(null)).toBe(false);
  });

  it('remove em-dashes ao separar titulo e subtitulo editorial', () => {
    const split = splitEditorialTitle('Benito \u2014 Assistente Autônomo & IA Local');
    expect(split.name).toBe('Benito');
    expect(split.subtitle).toBe('Assistente Autônomo & IA Local');
    expect(split.name).not.toContain('\u2014');
    expect(split.subtitle).not.toContain('\u2014');

    const plain = splitEditorialTitle('Algoritmo Widrow-Hoff (Adaline)');
    expect(plain.name).toBe('Algoritmo Widrow-Hoff (Adaline)');
    expect(plain.subtitle).toBeNull();
  });
});
