import type { BilingualText } from '../data/types';

export interface SearchableSkill {
  id: string;
  kind: 'skill' | 'principle';
  category: string;
  command: string;
  summary: BilingualText;
  example: string;
  relations?: {
    uses?: string[];
    usedBy?: string[];
    pairsWith?: string[];
  };
}

export type ExplorerTab = 'all' | 'graph' | 'workflows' | 'skills' | 'principles';
export type SearchScope = 'all' | 'skills' | 'principles';
export type ExplorerLang = 'pt' | 'en';

export interface PanelVisibility {
  graph: boolean;
  workflows: boolean;
  skills: boolean;
  principles: boolean;
  emptyState: boolean;
}

export function getSearchScore(
  skill: SearchableSkill,
  rawQuery: string,
  lang: ExplorerLang,
): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;

  const qNoSlash = q.startsWith('/') ? q.slice(1) : q;
  const id = skill.id.toLowerCase();
  const command = skill.command.toLowerCase();

  if (
    id === q ||
    command === q ||
    (qNoSlash.length > 0 && (id === qNoSlash || command === `/${qNoSlash}`))
  ) {
    return 100;
  }

  if (
    id.startsWith(q) ||
    command.startsWith(q) ||
    (qNoSlash.length > 0 && (id.startsWith(qNoSlash) || command.startsWith(`/${qNoSlash}`)))
  ) {
    return 80;
  }

  if (id.includes(q) || command.includes(q) || (qNoSlash.length > 0 && id.includes(qNoSlash))) {
    return 60;
  }

  const summary = (skill.summary[lang] || skill.summary.pt || '').toLowerCase();
  const example = (skill.example || '').toLowerCase();
  const category = (skill.category || '').toLowerCase();

  if (summary.includes(q) || example.includes(q) || category.includes(q)) {
    return 40;
  }

  const relText = Object.values(skill.relations || {})
    .flat()
    .join(' ')
    .toLowerCase();

  if (relText.includes(q) || (qNoSlash.length > 0 && relText.includes(qNoSlash))) {
    return 20;
  }

  return 0;
}

export function filterAndRankSkills<T extends SearchableSkill>(
  items: T[],
  options: {
    kind: 'skill' | 'principle';
    categoryFilter: string;
    query: string;
    lang: ExplorerLang;
  },
): T[] {
  const { kind, categoryFilter, query, lang } = options;
  const filteredByKindAndCategory = items.filter(
    (s) => s.kind === kind && (categoryFilter === 'Todas' || s.category === categoryFilter),
  );

  if (!query.trim()) {
    return filteredByKindAndCategory;
  }

  return filteredByKindAndCategory
    .map((item) => ({ item, score: getSearchScore(item, query, lang) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}

export function formatSearchSummary(
  skillsCount: number,
  principlesCount: number,
  lang: ExplorerLang,
): string {
  if (lang === 'en') {
    const skillsLabel = skillsCount === 1 ? 'skill' : 'skills';
    const principlesLabel = principlesCount === 1 ? 'principle' : 'principles';
    return `${skillsCount} ${skillsLabel} · ${principlesCount} ${principlesLabel}`;
  }

  const skillsLabel = skillsCount === 1 ? 'skill' : 'skills';
  const principlesLabel = principlesCount === 1 ? 'princípio' : 'princípios';
  return `${skillsCount} ${skillsLabel} · ${principlesCount} ${principlesLabel}`;
}

export function computePanelVisibility(options: {
  activeTab: ExplorerTab;
  searchScope: SearchScope;
  hasSearch: boolean;
  skillsCount: number;
  principlesCount: number;
}): PanelVisibility {
  const { activeTab, searchScope, hasSearch, skillsCount, principlesCount } = options;

  if (!hasSearch) {
    return {
      graph: activeTab === 'all' || activeTab === 'graph',
      workflows: activeTab === 'all' || activeTab === 'workflows',
      skills: activeTab === 'all' || activeTab === 'skills',
      principles: activeTab === 'all' || activeTab === 'principles',
      emptyState: false,
    };
  }

  if (searchScope === 'skills') {
    return {
      graph: false,
      workflows: false,
      skills: true,
      principles: false,
      emptyState: false,
    };
  }

  if (searchScope === 'principles') {
    return {
      graph: false,
      workflows: false,
      skills: false,
      principles: true,
      emptyState: false,
    };
  }

  const total = skillsCount + principlesCount;
  return {
    graph: false,
    workflows: false,
    skills: skillsCount > 0,
    principles: principlesCount > 0,
    emptyState: total === 0,
  };
}
