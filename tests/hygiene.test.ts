import { describe, expect, it } from 'vitest';

const srcJsFiles = import.meta.glob('../src/**/*.{js,mjs,cjs}');
const publicAssets = import.meta.glob(['../public/**/*', '!../public/**/*.md']);
const allSrcFiles = import.meta.glob('../src/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const dataFiles = import.meta.glob('../src/data/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const docFiles = import.meta.glob(['../AGENTS.md', '../docs/*.md'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('Higiene do Repositório (hygiene.test.ts)', () => {
  it('não permite arquivos .js soltos dentro de src/ (use TypeScript .ts)', () => {
    const jsFiles = Object.keys(srcJsFiles).map((p) => p.replace(/^\.\.\//, ''));
    expect(jsFiles).toEqual([]);
  });

  it('todo asset de mídia/PDF em public/ deve ser referenciado em src/', () => {
    const srcCorpus = Object.values(allSrcFiles).join('\n');
    const orphans = Object.keys(publicAssets)
      .map((p) => p.replace(/^\.\.\/public/, ''))
      .filter((assetPath) => !srcCorpus.includes(assetPath));

    expect(orphans).toEqual([]);
  });

  it('todo export runtime em src/data/*.ts deve ser consumido em src/', () => {
    const consumerCorpus = Object.entries(allSrcFiles)
      .filter(([filePath]) => !filePath.startsWith('../src/data/'))
      .map(([, content]) => content)
      .join('\n');

    const unusedExports: string[] = [];
    for (const [filePath, content] of Object.entries(dataFiles)) {
      for (const match of content.matchAll(/^export (?:const|function) ([A-Za-z0-9_]+)/gm)) {
        const name = match[1];
        if (!new RegExp(`\\b${name}\\b`).test(consumerCorpus)) {
          unusedExports.push(`${filePath.replace(/^\.\.\//, '')}:${name}`);
        }
      }
    }

    expect(unusedExports).toEqual([]);
  });

  it('caminhos src/... referenciados em AGENTS.md e docs/*.md devem existir no repositório', () => {
    const existingSrcPaths = new Set(Object.keys(allSrcFiles).map((p) => p.replace(/^\.\.\//, '')));
    const missingPaths: string[] = [];

    for (const [docPath, content] of Object.entries(docFiles)) {
      for (const match of content.matchAll(/`(src\/[A-Za-z0-9_./[\]-]+\.[a-z]+)`/g)) {
        const relPath = match[1];
        if (relPath.includes('*')) continue;
        if (!existingSrcPaths.has(relPath)) {
          missingPaths.push(`${docPath.replace(/^\.\.\//, '')} -> ${relPath}`);
        }
      }
    }

    expect(missingPaths).toEqual([]);
  });
});
