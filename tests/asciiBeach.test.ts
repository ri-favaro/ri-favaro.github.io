import { describe, expect, it } from 'vitest';
import { sampleBeachCell, swashCurve } from '../src/scripts/asciiBeach';

const ALLOWED_CHARS = new Set(['', '.', ',', ':', '-', '~', '=', '*', '°', '#', '@']);

describe('ASCII Beach Simulation (asciiBeach.ts)', () => {
  it('swashCurve mantém valores em [0, 1] com subida mais rápida que o recuo', () => {
    for (let i = 0; i <= 100; i++) {
      const val = swashCurve(i / 100);
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThanOrEqual(1);
    }

    // Periódica em valores fora de [0, 1]
    expect(swashCurve(-0.25)).toBeCloseTo(swashCurve(0.75), 6);
    expect(swashCurve(1.35)).toBeCloseTo(swashCurve(0.35), 6);

    // Crista próxima ao fim do surge (~0.34), muito acima do meio do recuo (~0.75)
    expect(swashCurve(0.34)).toBeGreaterThan(0.98);
    expect(swashCurve(0.34)).toBeGreaterThan(swashCurve(0.75));
  });

  it('orienta a praia na diagonal: mar no topo direito e areia na base esquerda', () => {
    const cols = 36;
    const rows = 32;

    const topRight = sampleBeachCell(cols - 1, 0, cols, rows, 1.65, 'dark');
    const bottomLeft = sampleBeachCell(0, rows - 1, cols, rows, 1.65, 'dark');

    expect(['deep', 'mid']).toContain(topRight.zone);
    expect(['dry-sand', 'wet-sand']).toContain(bottomLeft.zone);
  });

  it('gera zonas de mar, espuma e areia apenas com caracteres ASCII aprovados', () => {
    const cols = 36;
    const rows = 32;
    const zones = new Set<string>();

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const sample = sampleBeachCell(col, row, cols, rows, 1.65, 'dark');
        zones.add(sample.zone);
        expect(ALLOWED_CHARS.has(sample.char)).toBe(true);
      }
    }

    expect(zones.has('deep')).toBe(true);
    expect(zones.has('mid')).toBe(true);
    expect(zones.has('foam')).toBe(true);
    expect(zones.has('swash')).toBe(true);
    expect(zones.has('dry-sand')).toBe(true);
  });

  it('anima as ondas ao longo do tempo e mantém a areia seca estável', () => {
    const cols = 36;
    const rows = 32;
    let changedCells = 0;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const a = sampleBeachCell(col, row, cols, rows, 0.4, 'dark');
        const b = sampleBeachCell(col, row, cols, rows, 2.9, 'dark');
        if (a.char !== b.char || a.zone !== b.zone || a.bgColor !== b.bgColor) {
          changedCells++;
        }
      }
    }

    expect(changedCells).toBeGreaterThan(200);

    // Areia seca sob o retrato não pisca entre quadros
    const sandA = sampleBeachCell(0, rows - 1, cols, rows, 0.4, 'dark');
    const sandB = sampleBeachCell(0, rows - 1, cols, rows, 2.9, 'dark');
    expect(sandA.zone).toBe('dry-sand');
    expect(sandB.zone).toBe('dry-sand');
    expect(sandA.char).toBe(sandB.char);
  });

  it('adapta a paleta de cores entre os temas escuro e claro', () => {
    const dark = sampleBeachCell(28, 4, 36, 32, 1.65, 'dark');
    const light = sampleBeachCell(28, 4, 36, 32, 1.65, 'light');

    expect(dark.bgColor).not.toBe(light.bgColor);
    expect(dark.color).not.toBe(light.color);
  });
});
