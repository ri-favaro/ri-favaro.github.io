import { describe, expect, it } from 'vitest';
import {
  authorAttribution,
  dailyPractices,
  ecosystemComparisonRows,
  graphEdges,
  graphNodes,
  hybridWorkflowSteps,
  pocockAttribution,
  skillPairComparisons,
  skillsListRaw,
  workflowsList,
} from '../src/data/skillsData';
import {
  computePanelVisibility,
  filterAndRankSkills,
  formatSearchSummary,
  getSearchScore,
} from '../src/scripts/skillsSearch';

describe('Skills Explorer Data (skillsData.ts)', () => {
  it('deve conter a atribuição indispensável à autora original Lauren Tan (@poteto)', () => {
    expect(authorAttribution.name).toBe('Lauren Tan');
    expect(authorAttribution.handle).toBe('@poteto');
    expect(authorAttribution.github).toBe('https://github.com/poteto');
    expect(authorAttribution.repo).toContain('cursor/plugins');
  });

  it('deve conter exatamente 58 itens cadastrados no total', () => {
    expect(skillsListRaw.length).toBe(58);
  });

  it('deve conter 34 skills operacionais e 24 princípios de engenharia', () => {
    const skills = skillsListRaw.filter((s) => s.kind === 'skill');
    const principles = skillsListRaw.filter((s) => s.kind === 'principle');

    expect(skills.length).toBe(34);
    expect(principles.length).toBe(24);
  });

  it('cada item deve possuir ID único e formato válido', () => {
    const ids = skillsListRaw.map((s) => s.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);

    for (const item of skillsListRaw) {
      expect(item.id.trim().length).toBeGreaterThan(0);
      expect(item.command.startsWith('/') || item.command.startsWith('Aplique')).toBe(true);
      expect(item.summary.pt.trim().length).toBeGreaterThan(10);
      expect(item.summary.en.trim().length).toBeGreaterThan(10);
      expect(item.example.trim().length).toBeGreaterThan(5);
    }
  });

  it('deve conter os 5 pilares do pipeline diário com agentes', () => {
    expect(dailyPractices.length).toBe(5);
    for (const practice of dailyPractices) {
      expect(practice.step.trim().length).toBe(2);
      expect(practice.title.pt.trim().length).toBeGreaterThan(0);
      expect(practice.title.en.trim().length).toBeGreaterThan(0);
      expect(practice.skills.length).toBeGreaterThan(0);
      expect(practice.summary.pt.trim().length).toBeGreaterThan(0);
      expect(practice.summary.en.trim().length).toBeGreaterThan(0);
    }
  });

  it('deve conter 6 workflows com passos válidos', () => {
    expect(workflowsList.length).toBe(6);
    const allSkillIds = new Set(skillsListRaw.map((s) => s.id));

    for (const wf of workflowsList) {
      expect(wf.steps.length).toBeGreaterThan(2);
      for (const step of wf.steps) {
        expect(allSkillIds.has(step.skillId)).toBe(true);
        expect(step.role.pt.trim().length).toBeGreaterThan(0);
        expect(step.role.en.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('as arestas do grafo devem apontar para nós válidos e todos os nós/relações devem existir no catálogo', () => {
    const allSkillIds = new Set(skillsListRaw.map((s) => s.id));
    const nodeIds = new Set(graphNodes.map((n) => n.id));

    for (const node of graphNodes) {
      expect(allSkillIds.has(node.id), `Nó "${node.id}" ausente em skillsListRaw`).toBe(true);
    }

    for (const edge of graphEdges) {
      expect(nodeIds.has(edge.from)).toBe(true);
      expect(nodeIds.has(edge.to)).toBe(true);
      expect(edge.label.trim().length).toBeGreaterThan(0);
    }

    for (const item of skillsListRaw) {
      for (const relId of [
        ...(item.relations.uses ?? []),
        ...(item.relations.usedBy ?? []),
        ...(item.relations.pairsWith ?? []),
      ]) {
        expect(
          allSkillIds.has(relId),
          `Relação "${relId}" em "${item.id}" ausente em skillsListRaw`,
        ).toBe(true);
      }
    }
  });

  it('deve conter a atribuição a Matt Pocock e os dados bilíngues do comparativo', () => {
    expect(pocockAttribution.name).toBe('Matt Pocock');
    expect(pocockAttribution.github).toBe('https://github.com/mattpocock/skills');
    expect(pocockAttribution.website).toBe('https://www.aihero.dev/skills');

    expect(ecosystemComparisonRows.length).toBeGreaterThanOrEqual(5);
    for (const row of ecosystemComparisonRows) {
      expect(row.dimension.pt.trim().length).toBeGreaterThan(0);
      expect(row.dimension.en.trim().length).toBeGreaterThan(0);
      expect(row.pocock.pt.trim().length).toBeGreaterThan(10);
      expect(row.pocock.en.trim().length).toBeGreaterThan(10);
      expect(row.poteto.pt.trim().length).toBeGreaterThan(10);
      expect(row.poteto.en.trim().length).toBeGreaterThan(10);
    }

    const allSkillIds = new Set(skillsListRaw.map((s) => s.id));
    expect(skillPairComparisons.length).toBe(4);
    for (const pair of skillPairComparisons) {
      expect(pair.pocockSkills.length).toBeGreaterThan(0);
      expect(pair.potetoSkillIds.length).toBeGreaterThan(0);
      for (const skillId of pair.potetoSkillIds) {
        expect(allSkillIds.has(skillId)).toBe(true);
      }
      expect(pair.contrast.pt.trim().length).toBeGreaterThan(10);
      expect(pair.contrast.en.trim().length).toBeGreaterThan(10);
      expect(pair.whenToUse.pt.trim().length).toBeGreaterThan(10);
      expect(pair.whenToUse.en.trim().length).toBeGreaterThan(10);
    }

    expect(hybridWorkflowSteps.length).toBe(4);
    for (const item of hybridWorkflowSteps) {
      expect(item.step.trim().length).toBe(2);
      expect(item.title.pt.trim().length).toBeGreaterThan(0);
      expect(item.title.en.trim().length).toBeGreaterThan(0);
      expect(item.summary.pt.trim().length).toBeGreaterThan(10);
      expect(item.summary.en.trim().length).toBeGreaterThan(10);
      const renderedSkillIds = new Set(item.skills.map((s) => s.replace(/^\//, '')));
      for (const skillId of item.potetoJumpIds) {
        expect(allSkillIds.has(skillId)).toBe(true);
        expect(renderedSkillIds.has(skillId)).toBe(true);
      }
    }
  });
});

describe('Skills Explorer Search (skillsSearch.ts)', () => {
  it('deve posicionar o card exato "architect" em 1º lugar ao buscar "architect" ou "/architect"', () => {
    const ranked = filterAndRankSkills(skillsListRaw, {
      kind: 'skill',
      categoryFilter: 'Todas',
      query: 'architect',
      lang: 'pt',
    });

    expect(ranked.length).toBeGreaterThan(1);
    expect(ranked[0]?.id).toBe('architect');

    const rankedWithSlash = filterAndRankSkills(skillsListRaw, {
      kind: 'skill',
      categoryFilter: 'Todas',
      query: '/architect',
      lang: 'en',
    });

    expect(rankedWithSlash[0]?.id).toBe('architect');
  });

  it('deve ordenar por relevância: match exato > prefixo > resumo/exemplo > relações', () => {
    const items = [
      {
        id: 'rel-only',
        kind: 'skill' as const,
        category: 'Core',
        command: '/rel-only',
        summary: { pt: 'Sem termo', en: 'No term' },
        example: '/rel-only',
        relations: { uses: ['audit'] },
      },
      {
        id: 'summary-hit',
        kind: 'skill' as const,
        category: 'Core',
        command: '/summary-hit',
        summary: { pt: 'Faz audit completo', en: 'Runs full audit' },
        example: '/summary-hit',
      },
      {
        id: 'audit-deep',
        kind: 'skill' as const,
        category: 'Core',
        command: '/audit-deep',
        summary: { pt: 'Outra coisa', en: 'Other' },
        example: '/audit-deep',
      },
      {
        id: 'audit',
        kind: 'skill' as const,
        category: 'Core',
        command: '/audit',
        summary: { pt: 'Outra coisa', en: 'Other' },
        example: '/audit',
      },
    ];

    expect(getSearchScore(items[3], 'audit', 'pt')).toBeGreaterThan(
      getSearchScore(items[2], 'audit', 'pt'),
    );
    expect(getSearchScore(items[2], 'audit', 'pt')).toBeGreaterThan(
      getSearchScore(items[1], 'audit', 'pt'),
    );
    expect(getSearchScore(items[1], 'audit', 'pt')).toBeGreaterThan(
      getSearchScore(items[0], 'audit', 'pt'),
    );

    const ranked = filterAndRankSkills(items, {
      kind: 'skill',
      categoryFilter: 'Todas',
      query: 'audit',
      lang: 'pt',
    });

    expect(ranked.map((i) => i.id)).toEqual(['audit', 'audit-deep', 'summary-hit', 'rel-only']);
  });

  it('deve formatar o contador de busca corretamente em PT e EN (singular e plural)', () => {
    expect(formatSearchSummary(8, 1, 'pt')).toBe('8 skills · 1 princípio');
    expect(formatSearchSummary(1, 2, 'pt')).toBe('1 skill · 2 princípios');
    expect(formatSearchSummary(0, 0, 'pt')).toBe('0 skills · 0 princípios');

    expect(formatSearchSummary(8, 1, 'en')).toBe('8 skills · 1 principle');
    expect(formatSearchSummary(1, 2, 'en')).toBe('1 skill · 2 principles');
    expect(formatSearchSummary(0, 0, 'en')).toBe('0 skills · 0 principles');
  });

  it('deve ocultar grafo/workflows e painéis vazios durante busca e restaurar ao limpar', () => {
    expect(
      computePanelVisibility({
        activeTab: 'graph',
        searchScope: 'all',
        hasSearch: true,
        skillsCount: 8,
        principlesCount: 0,
      }),
    ).toEqual({
      graph: false,
      workflows: false,
      skills: true,
      principles: false,
      emptyState: false,
    });

    expect(
      computePanelVisibility({
        activeTab: 'all',
        searchScope: 'all',
        hasSearch: true,
        skillsCount: 0,
        principlesCount: 0,
      }),
    ).toEqual({
      graph: false,
      workflows: false,
      skills: false,
      principles: false,
      emptyState: true,
    });

    expect(
      computePanelVisibility({
        activeTab: 'skills',
        searchScope: 'skills',
        hasSearch: true,
        skillsCount: 0,
        principlesCount: 2,
      }),
    ).toEqual({
      graph: false,
      workflows: false,
      skills: true,
      principles: false,
      emptyState: false,
    });

    expect(
      computePanelVisibility({
        activeTab: 'graph',
        searchScope: 'all',
        hasSearch: false,
        skillsCount: 34,
        principlesCount: 24,
      }),
    ).toEqual({
      graph: true,
      workflows: false,
      skills: false,
      principles: false,
      emptyState: false,
    });
  });
});
