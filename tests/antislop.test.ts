import { describe, expect, it } from 'vitest';
import { AURORA_FIELD } from '../src/data/gradients';
import layoutAstro from '../src/layouts/Layout.astro?raw';
import antislopCss from '../src/styles/antislop.css?raw';

const uiSourceFiles = import.meta.glob(
  [
    '../src/pages/**/*.{astro,ts}',
    '../src/components/**/*.{astro,ts}',
    '../src/layouts/**/*.{astro,ts}',
    '../src/data/**/*.ts',
  ],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

const ALLOWED_HEXES = new Set(AURORA_FIELD.stops.map((s) => s.hex.toUpperCase()));
const BANNED_FONT_PATTERNS = [
  /\binter\b/i,
  /\binstrument\s+serif\b/i,
  /\bgeist\b/i,
  /\bmonospace\b/i,
];

function stripMediaPrint(css: string): string {
  const idx = css.indexOf('@media print');
  return idx === -1 ? css : css.slice(0, idx);
}

describe('Anti-Slop Guardrails (CSS, Tokens & UI)', () => {
  const screenCss = stripMediaPrint(antislopCss);

  it('proíbe bordas decorativas e divisores (border, border-top/bottom/left/right) fora de @media print', () => {
    const violations: string[] = [];
    for (const match of screenCss.matchAll(
      /\b(border(?:-(?:top|bottom|left|right))?)\s*:\s*([^;]+);/g,
    )) {
      const prop = match[1];
      const value = match[2].trim().toLowerCase();
      if (value !== 'none' && value !== '0') {
        violations.push(`${prop}: ${value}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('proíbe border-radius diferente de 0', () => {
    const violations: string[] = [];
    for (const match of screenCss.matchAll(/\bborder-radius\s*:\s*([^;]+);/g)) {
      const value = match[1].trim().toLowerCase();
      if (value !== '0' && value !== '0px') {
        violations.push(`border-radius: ${value}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('proíbe transições, animações e scroll-behavior: smooth', () => {
    const violations: string[] = [];
    for (const match of screenCss.matchAll(/\b(transition|animation)\s*:\s*([^;]+);/g)) {
      const value = match[2].trim().toLowerCase();
      if (value !== 'none') {
        violations.push(`${match[1]}: ${value}`);
      }
    }
    for (const match of screenCss.matchAll(/\bscroll-behavior\s*:\s*([^;]+);/g)) {
      const value = match[1].trim().toLowerCase();
      if (value === 'smooth') {
        violations.push(`scroll-behavior: ${value}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('restringe font-weight exclusivamente a 400 e 700', () => {
    const violations: string[] = [];
    for (const match of screenCss.matchAll(/\bfont-weight\s*:\s*([^;]+);/g)) {
      const value = match[1].trim();
      if (value !== '400' && value !== '700') {
        violations.push(`font-weight: ${value}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('proíbe fontes banidas (Inter, Instrument Serif, Geist, monospace)', () => {
    const violations: string[] = [];
    for (const match of screenCss.matchAll(/\bfont-family\s*:\s*([^;]+);/g)) {
      const value = match[1].trim();
      for (const pattern of BANNED_FONT_PATTERNS) {
        if (pattern.test(value)) {
          violations.push(`font-family: ${value}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('restringe cores hexadecimais em tela aos 5 stops do Aurora Field', () => {
    const violations: string[] = [];
    for (const match of screenCss.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
      const hex = match[0].toUpperCase();
      if (!ALLOWED_HEXES.has(hex)) {
        violations.push(hex);
      }
    }
    expect(violations).toEqual([]);
  });

  it('proíbe em-dash (—) em páginas, componentes, layout e dados de UI', () => {
    const violations: string[] = [];
    for (const [filePath, content] of Object.entries(uiSourceFiles)) {
      if (content.includes('\u2014')) {
        violations.push(filePath.replace(/^\.\.\//, ''));
      }
    }
    expect(violations).toEqual([]);
  });

  it('deriva og:url dinamicamente de Astro.url no Layout.astro', () => {
    expect(layoutAstro).toContain('Astro.url.pathname');
    expect(layoutAstro).not.toContain(
      '<meta property="og:url" content="https://ri-favaro.github.io/"',
    );
  });
});
