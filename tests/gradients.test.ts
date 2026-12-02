import { describe, expect, it } from 'vitest';
import {
  AURORA_FIELD,
  PROJECT_SLICES,
  sampleGradient,
  splitEditorialTitle,
} from '../src/data/gradients';

const BANNED_FONTS = ['inter', 'instrument serif', 'geist', 'monospace'];

describe('Sistema Aurora Field e Sora Anti-Slop (gradients.ts)', () => {
  it('define o tema Aurora field com 5 stops ordenados, pitch 13 px e fonte Sora', () => {
    expect(AURORA_FIELD.id).toBe('aurora-field');
    expect(AURORA_FIELD.pitch).toBe(13);
    expect(AURORA_FIELD.fontName).toBe('Sora');
    expect(AURORA_FIELD.stops).toHaveLength(5);
    expect(AURORA_FIELD.stops[0].pos).toBe(0);
    expect(AURORA_FIELD.stops[AURORA_FIELD.stops.length - 1].pos).toBe(1);

    for (const stop of AURORA_FIELD.stops) {
      expect(stop.hex).toMatch(/^#[0-9A-F]{6}$/);
      expect(stop.rgb).toHaveLength(3);
    }

    const normalizedFont = AURORA_FIELD.fontName.toLowerCase();
    for (const banned of BANNED_FONTS) {
      expect(normalizedFont).not.toContain(banned);
    }
  });

  it('define fatias validas de gradiente para os cards de projeto', () => {
    expect(PROJECT_SLICES.length).toBeGreaterThan(0);
    for (const [start, end] of PROJECT_SLICES) {
      expect(start).toBeGreaterThanOrEqual(0);
      expect(end).toBeLessThanOrEqual(1);
      expect(end).toBeGreaterThan(start);
    }
  });

  it('interpola cores corretamente em extremos e pontos intermediarios', () => {
    expect(sampleGradient(AURORA_FIELD.stops, -1)).toEqual([138, 174, 219]);
    expect(sampleGradient(AURORA_FIELD.stops, 0)).toEqual([138, 174, 219]);
    expect(sampleGradient(AURORA_FIELD.stops, 0.5)).toEqual([72, 127, 72]);
    expect(sampleGradient(AURORA_FIELD.stops, 1)).toEqual([5, 8, 7]);
    expect(sampleGradient(AURORA_FIELD.stops, 2)).toEqual([5, 8, 7]);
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
