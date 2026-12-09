import { describe, expect, it } from 'vitest';
import { projects } from '../src/data/projects';

const publicProjectAssets = import.meta.glob('../public/projects/**/*');

describe('Lista de Projetos (projects.ts)', () => {
  it('deve conter projetos cadastrados', () => {
    expect(projects.length).toBeGreaterThan(0);
  });

  it('cada projeto deve ter um id único', () => {
    const ids = projects.map((p) => p.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  it('cada projeto deve ter títulos e descrições bilíngues não vazios', () => {
    for (const project of projects) {
      expect(project.id.trim().length).toBeGreaterThan(0);

      expect(project.title.pt.trim().length).toBeGreaterThan(0);
      expect(project.title.en.trim().length).toBeGreaterThan(0);

      if (project.subtitle) {
        expect(project.subtitle.pt.trim().length).toBeGreaterThan(0);
        expect(project.subtitle.en.trim().length).toBeGreaterThan(0);
      }

      expect(project.description.pt.trim().length).toBeGreaterThan(0);
      expect(project.description.en.trim().length).toBeGreaterThan(0);
    }
  });

  it('cada projeto deve possuir ao menos uma tag técnica', () => {
    for (const project of projects) {
      expect(project.tags.length).toBeGreaterThan(0);
      for (const tag of project.tags) {
        expect(tag.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('cada projeto deve possuir dados bilíngues completos de case study', () => {
    for (const project of projects) {
      expect(project.caseStudy.period.trim().length).toBeGreaterThan(0);
      expect(project.caseStudy.role.pt.trim().length).toBeGreaterThan(0);
      expect(project.caseStudy.role.en.trim().length).toBeGreaterThan(0);
      expect(project.caseStudy.context.pt.trim().length).toBeGreaterThan(0);
      expect(project.caseStudy.context.en.trim().length).toBeGreaterThan(0);

      expect(project.caseStudy.architecture.pt.length).toBeGreaterThan(0);
      expect(project.caseStudy.architecture.pt.length).toBe(
        project.caseStudy.architecture.en.length,
      );

      expect(project.caseStudy.highlights.pt.length).toBeGreaterThan(0);
      expect(project.caseStudy.highlights.pt.length).toBe(project.caseStudy.highlights.en.length);
    }
  });

  it('se houver link externo, deve ser URL válida e conter linkText bilíngue', () => {
    for (const project of projects) {
      if (project.link) {
        expect(
          project.link.startsWith('http://') ||
            project.link.startsWith('https://') ||
            project.link.startsWith('/'),
        ).toBe(true);

        expect(project.linkText).toBeDefined();
        expect(project.linkText?.pt.trim().length).toBeGreaterThan(0);
        expect(project.linkText?.en.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('se houver galeria de screenshots, todos os arquivos e textos bilíngues devem existir', () => {
    for (const project of projects) {
      if (project.caseStudy.gallery) {
        expect(project.caseStudy.gallery.length).toBeGreaterThan(0);
        for (const shot of project.caseStudy.gallery) {
          expect(shot.src.startsWith('/')).toBe(true);
          const publicAssetKey = `../public${shot.src}`;
          expect(publicAssetKey in publicProjectAssets).toBe(true);
          expect(shot.alt.pt.trim().length).toBeGreaterThan(0);
          expect(shot.alt.en.trim().length).toBeGreaterThan(0);
          expect(shot.caption.pt.trim().length).toBeGreaterThan(0);
          expect(shot.caption.en.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });
});
