import { describe, expect, it } from 'vitest';
import {
  AURORA_FIELD,
  DEFAULT_EDITORIAL_FONT,
  EDITORIAL_FONTS,
  getEditorialFont,
  isEditorialFontId,
  sampleGradient,
  splitEditorialTitle,
} from '../src/data/gradients';

const BANNED_FONTS = ['inter', 'instrument serif', 'geist', 'monospace'];

describe('Sistema Aurora Field e Fontes Anti-Slop (gradients.ts)', () => {
  it('define o tema Aurora field com 5 stops ordenados e pitch de 13 px', () => {
    expect(AURORA_FIELD.id).toBe('aurora-field');
    expect(AURORA_FIELD.pitch).toBe(13);
    expect(AURORA_FIELD.stops).toHaveLength(5);
    expect(AURORA_FIELD.stops[0].pos).toBe(0);
    expect(AURORA_FIELD.stops[AURORA_FIELD.stops.length - 1].pos).toBe(1);

    for (const stop of AURORA_FIELD.stops) {
      expect(stop.hex).toMatch(/^#[0-9A-F]{6}$/);
      expect(stop.rgb).toHaveLength(3);
    }
  });

  it('define exatamente as 3 fontes open-source respeitando o anti-slop.md', () => {
    expect(EDITORIAL_FONTS.map((font) => font.id)).toEqual([
      'space-grotesk',
      'sora',
      'ibm-plex-sans',
    ]);
    expect(DEFAULT_EDITORIAL_FONT).toBe('space-grotesk');
    expect(getEditorialFont('sora').label).toBe('Sora');

    for (const font of EDITORIAL_FONTS) {
      const normalized = `${font.label} ${font.cssFamily}`.toLowerCase();
      for (const banned of BANNED_FONTS) {
        expect(normalized).not.toContain(banned);
      }
    }
  });

  it('interpola cores corretamente em extremos e pontos intermediarios', () => {
    expect(sampleGradient(AURORA_FIELD.stops, -1)).toEqual([138, 174, 219]);
    expect(sampleGradient(AURORA_FIELD.stops, 0)).toEqual([138, 174, 219]);
    expect(sampleGradient(AURORA_FIELD.stops, 0.5)).toEqual([72, 127, 72]);
    expect(sampleGradient(AURORA_FIELD.stops, 1)).toEqual([5, 8, 7]);
    expect(sampleGradient(AURORA_FIELD.stops, 2)).toEqual([5, 8, 7]);
  });

  it('valida ids de fonte e fallback padrao', () => {
    expect(isEditorialFontId(DEFAULT_EDITORIAL_FONT)).toBe(true);
    expect(isEditorialFontId('sora')).toBe(true);
    expect(isEditorialFontId('ibm-plex-sans')).toBe(true);
    expect(isEditorialFontId('inter')).toBe(false);
    expect(isEditorialFontId(null)).toBe(false);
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
