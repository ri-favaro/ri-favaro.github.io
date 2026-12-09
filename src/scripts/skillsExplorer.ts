import type { GraphEdge, GraphNode, SkillItem, WorkflowItem } from '../data/skillsData';
import { onDomReady } from './dom';
import {
  computePanelVisibility,
  type ExplorerLang,
  type ExplorerTab,
  filterAndRankSkills,
  formatSearchSummary,
  type SearchScope,
} from './skillsSearch';

interface SkillsWindowData {
  SKILLS: SkillItem[];
  WORKFLOWS: WorkflowItem[];
  GRAPH_NODES: GraphNode[];
  GRAPH_EDGES: GraphEdge[];
}

declare global {
  interface Window {
    __SKILLS_DATA__?: SkillsWindowData;
  }
}

function getCurrentLang(): ExplorerLang {
  return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'pt';
}

function escapeHtml(str: string | undefined | null): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isEditableElement(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return (
    el.isContentEditable ||
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT'
  );
}

function isExplorerTab(value: string | undefined): value is ExplorerTab {
  return (
    value === 'all' ||
    value === 'graph' ||
    value === 'workflows' ||
    value === 'skills' ||
    value === 'principles'
  );
}

function renderChipGroup(options: {
  containerId: string;
  values: string[];
  activeValue: string;
  allValue: string;
  dataAttr: string;
  lang: ExplorerLang;
}): void {
  const el = document.getElementById(options.containerId);
  if (!el) return;
  el.innerHTML = options.values
    .map((val) => {
      const label = val === options.allValue && options.lang === 'en' ? 'All' : val;
      const activeClass = options.activeValue === val ? ' active' : '';
      return `<button type="button" class="chip-btn${activeClass}" ${options.dataAttr}="${escapeHtml(val)}">${escapeHtml(label)}</button>`;
    })
    .join('');
}

function initSkillsExplorer(): void {
  const data = window.__SKILLS_DATA__;
  if (!data) return;

  const { SKILLS, WORKFLOWS, GRAPH_NODES, GRAPH_EDGES } = data;
  const skillById: Record<string, SkillItem> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
  const totalSkillsCount = SKILLS.filter((s) => s.kind === 'skill').length;
  const totalPrinciplesCount = SKILLS.filter((s) => s.kind === 'principle').length;

  let activeTab: ExplorerTab = 'all';
  let searchScope: SearchScope = 'all';
  let searchQuery = '';
  let lastSkillsCount = 0;
  let lastPrinciplesCount = 0;
  let skillCatFilter = 'Todas';
  let principleCatFilter = 'Todas';
  let graphClusterFilter = 'Todos';
  let selectedGraphNode = 'poteto-mode';

  const searchInput = document.getElementById('search-input') as HTMLInputElement | null;
  const searchClear = document.getElementById('search-clear');
  const graphContainer = document.getElementById('graph-canvas-container');
  const tldrDetails = document.getElementById('tldr-summary') as HTMLDetailsElement | null;
  const tldrSummary = tldrDetails?.querySelector('summary') ?? null;

  function syncPanelVisibility(): void {
    const hasSearch = searchQuery.length > 0;
    const visibility = computePanelVisibility({
      activeTab,
      searchScope,
      hasSearch,
      skillsCount: lastSkillsCount,
      principlesCount: lastPrinciplesCount,
    });

    const panelMap: Record<'graph' | 'workflows' | 'skills' | 'principles', HTMLElement | null> = {
      graph: document.getElementById('panel-graph'),
      workflows: document.getElementById('panel-workflows'),
      skills: document.getElementById('panel-skills'),
      principles: document.getElementById('panel-principles'),
    };

    for (const [key, panel] of Object.entries(panelMap) as Array<
      [keyof typeof panelMap, HTMLElement | null]
    >) {
      if (panel) {
        panel.classList.toggle('hidden', !visibility[key]);
      }
    }

    const searchEmptyState = document.getElementById('search-empty-state');
    if (searchEmptyState) {
      searchEmptyState.classList.toggle('hidden', !visibility.emptyState);
    }
  }

  function updateSearchFeedback(): void {
    const feedbackEl = document.getElementById('search-feedback');
    if (!feedbackEl) return;
    const hasSearch = searchQuery.length > 0;
    feedbackEl.classList.toggle('visible', hasSearch);
    feedbackEl.textContent = hasSearch
      ? formatSearchSummary(lastSkillsCount, lastPrinciplesCount, getCurrentLang())
      : '';
  }

  function setActiveTab(tab: ExplorerTab): void {
    activeTab = tab;
    for (const btn of document.querySelectorAll<HTMLElement>('.tab-btn')) {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    }
    syncPanelVisibility();
  }

  function clearSearch({ focusInput = false }: { focusInput?: boolean } = {}): void {
    searchQuery = '';
    searchScope = 'all';
    if (searchInput) {
      searchInput.value = '';
      if (focusInput) searchInput.focus();
    }
    if (searchClear) searchClear.classList.remove('visible');
    renderCards();
  }

  function buildCardHtml(s: SkillItem): string {
    const rel = s.relations || {};
    const relRows: string[] = [];
    const lang = getCurrentLang();
    const summaryText = s.summary[lang] || s.summary.pt;
    const safeId = escapeHtml(s.id);

    const makeLinks = (arr: string[]): string =>
      arr
        .map((id) => {
          const escaped = escapeHtml(id);
          return `<a class="rel-link" href="#skill-${escaped}" data-jump="${escaped}">/${escaped}</a>`;
        })
        .join('');

    if (rel.uses?.length) {
      const lbl = lang === 'en' ? 'Uses / Calls:' : 'Usa / Chama:';
      relRows.push(
        `<div class="rel-row"><span class="rel-lbl">${lbl}</span>${makeLinks(rel.uses)}</div>`,
      );
    }
    if (rel.usedBy?.length) {
      const lbl = lang === 'en' ? 'Used by:' : 'Usada por:';
      relRows.push(
        `<div class="rel-row"><span class="rel-lbl">${lbl}</span>${makeLinks(rel.usedBy)}</div>`,
      );
    }
    if (rel.pairsWith?.length) {
      const lbl = lang === 'en' ? 'Pairs with:' : 'Combina com:';
      relRows.push(
        `<div class="rel-row"><span class="rel-lbl">${lbl}</span>${makeLinks(rel.pairsWith)}</div>`,
      );
    }

    const manualBadgeText = lang === 'en' ? 'manual invocation' : 'invocação manual';
    const exampleLabelText = lang === 'en' ? 'Usage Example' : 'Exemplo de Uso';
    const copyText = lang === 'en' ? 'Copy' : 'Copiar';

    return `
      <article class="skill-card" id="skill-${safeId}">
        <div class="card-top">
          <div class="card-title-wrap">
            <h4 class="card-title">${safeId}</h4>
            <span class="card-cmd">${escapeHtml(s.command)}</span>
          </div>
          <div class="badges">
            <span class="cat-badge" data-cat="${escapeHtml(s.category)}">${escapeHtml(s.category)}</span>
            ${s.manualOnly ? `<span class="manual-badge" title="disable-model-invocation: true">${manualBadgeText}</span>` : ''}
          </div>
        </div>
        <p class="card-summary">${escapeHtml(summaryText)}</p>
        <div class="example-box">
          <div class="example-label">
            <span>${exampleLabelText}</span>
            <button type="button" class="copy-btn" data-copy="${escapeHtml(s.example)}">${copyText}</button>
          </div>
          <pre class="example-code">${escapeHtml(s.example)}</pre>
        </div>
        ${relRows.length ? `<div class="relations-block">${relRows.join('')}</div>` : ''}
      </article>
    `;
  }

  function renderCards(): void {
    const lang = getCurrentLang();
    const skillsFiltered = filterAndRankSkills(SKILLS, {
      kind: 'skill',
      categoryFilter: skillCatFilter,
      query: searchQuery,
      lang,
    });
    const principlesFiltered = filterAndRankSkills(SKILLS, {
      kind: 'principle',
      categoryFilter: principleCatFilter,
      query: searchQuery,
      lang,
    });

    lastSkillsCount = skillsFiltered.length;
    lastPrinciplesCount = principlesFiltered.length;

    const skillsCountLabel = document.getElementById('skills-count-label');
    const principlesCountLabel = document.getElementById('principles-count-label');

    if (skillsCountLabel) {
      skillsCountLabel.textContent =
        lang === 'en'
          ? `Showing ${skillsFiltered.length} of ${totalSkillsCount} skills`
          : `Exibindo ${skillsFiltered.length} de ${totalSkillsCount} skills`;
    }
    if (principlesCountLabel) {
      principlesCountLabel.textContent =
        lang === 'en'
          ? `Showing ${principlesFiltered.length} of ${totalPrinciplesCount} principles (principle-*)`
          : `Exibindo ${principlesFiltered.length} de ${totalPrinciplesCount} princípios (principle-*)`;
    }

    const skillsGrid = document.getElementById('skills-grid');
    const principlesGrid = document.getElementById('principles-grid');

    const emptyText =
      lang === 'en'
        ? 'No skills or principles found matching your search.'
        : 'Nenhuma skill ou princípio encontrado para este filtro ou busca.';

    if (skillsGrid) {
      skillsGrid.innerHTML = skillsFiltered.length
        ? skillsFiltered.map(buildCardHtml).join('')
        : `<div class="empty-state">${emptyText}</div>`;
    }

    if (principlesGrid) {
      principlesGrid.innerHTML = principlesFiltered.length
        ? principlesFiltered.map(buildCardHtml).join('')
        : `<div class="empty-state">${emptyText}</div>`;
    }

    updateSearchFeedback();
    syncPanelVisibility();
  }

  function renderWorkflows(): void {
    const grid = document.getElementById('workflows-grid');
    if (!grid) return;
    const lang = getCurrentLang();

    grid.innerHTML = WORKFLOWS.map((wf) => {
      const title = wf.title[lang] || wf.title.pt;
      const tag = wf.tag[lang] || wf.tag.pt;
      const desc = wf.desc[lang] || wf.desc.pt;

      const stepsHtml = wf.steps
        .map((step, idx) => {
          const role = step.role[lang] || step.role.pt;
          const safeSkillId = escapeHtml(step.skillId);
          return `
            <a class="wf-step" href="#skill-${safeSkillId}" data-jump="${safeSkillId}">
              <span class="wf-step-name">/${safeSkillId}</span>
              <span class="wf-step-role">${escapeHtml(role)}</span>
            </a>
            ${idx < wf.steps.length - 1 ? '<span class="wf-arrow">&rarr;</span>' : ''}
          `;
        })
        .join('');

      return `
        <div class="wf-card">
          <div class="wf-head">
            <h4>${escapeHtml(title)}</h4>
            <span class="wf-tag">${escapeHtml(tag)}</span>
          </div>
          <p class="wf-desc">${escapeHtml(desc)}</p>
          <div class="wf-steps">${stepsHtml}</div>
        </div>
      `;
    }).join('');
  }

  function renderFilters(): void {
    const lang = getCurrentLang();

    renderChipGroup({
      containerId: 'skills-filters',
      values: [
        'Todas',
        ...new Set(SKILLS.filter((s) => s.kind === 'skill').map((s) => s.category)),
      ],
      activeValue: skillCatFilter,
      allValue: 'Todas',
      dataAttr: 'data-cat-skill',
      lang,
    });

    renderChipGroup({
      containerId: 'principles-filters',
      values: [
        'Todas',
        ...new Set(SKILLS.filter((s) => s.kind === 'principle').map((s) => s.category)),
      ],
      activeValue: principleCatFilter,
      allValue: 'Todas',
      dataAttr: 'data-cat-principle',
      lang,
    });

    renderChipGroup({
      containerId: 'graph-filters',
      values: ['Todos', ...new Set(GRAPH_NODES.map((n) => n.cluster))],
      activeValue: graphClusterFilter,
      allValue: 'Todos',
      dataAttr: 'data-cluster',
      lang,
    });
  }

  function updateInspector(id: string): void {
    const box = document.getElementById('graph-inspector');
    if (!box) return;
    const s = skillById[id];
    if (!s) return;

    const lang = getCurrentLang();
    const summary = s.summary[lang] || s.summary.pt;
    const safeId = escapeHtml(s.id);
    const outgoing = GRAPH_EDGES.filter((e) => e.from === id).map((e) => ({
      id: e.to,
      lbl: e.label,
    }));
    const incoming = GRAPH_EDGES.filter((e) => e.to === id).map((e) => ({
      id: e.from,
      lbl: e.label,
    }));

    const outTitle = lang === 'en' ? 'Calls / Orchestrates' : 'Chama / Direciona para';
    const inTitle = lang === 'en' ? 'Called by' : 'Chamada por';
    const jumpBtnText =
      lang === 'en' ? 'View full card and example' : 'Ver card e exemplo completo';

    box.innerHTML = `
      <div>
        <h4>/${safeId}</h4>
        <span class="cat-badge" data-cat="${escapeHtml(s.category)}">${escapeHtml(s.category)}</span>
      </div>
      <p>${escapeHtml(summary)}</p>
      ${
        outgoing.length
          ? `
        <div class="relations-block">
          <span class="rel-lbl">${outTitle}</span>
          <div class="rel-row">
            ${outgoing
              .map(
                (o) =>
                  `<button type="button" class="rel-link" data-node-select="${escapeHtml(o.id)}">/${escapeHtml(o.id)} (${escapeHtml(o.lbl)})</button>`,
              )
              .join('')}
          </div>
        </div>`
          : ''
      }
      ${
        incoming.length
          ? `
        <div class="relations-block">
          <span class="rel-lbl">${inTitle}</span>
          <div class="rel-row">
            ${incoming
              .map(
                (i) =>
                  `<button type="button" class="rel-link" data-node-select="${escapeHtml(i.id)}">/${escapeHtml(i.id)}</button>`,
              )
              .join('')}
          </div>
        </div>`
          : ''
      }
      <button type="button" class="ed-cta" data-jump="${safeId}">
        ${jumpBtnText}
      </button>
    `;
  }

  function renderGraph(): void {
    const svg = document.getElementById('skill-graph');
    if (!svg) return;

    const nodeMap: Record<string, GraphNode> = Object.fromEntries(
      GRAPH_NODES.map((n) => [n.id, n]),
    );
    const activeId = selectedGraphNode;
    const connectedIds = new Set([activeId]);

    for (const e of GRAPH_EDGES) {
      if (e.from === activeId) connectedIds.add(e.to);
      if (e.to === activeId) connectedIds.add(e.from);
    }

    const edgesHtml = GRAPH_EDGES.map((e) => {
      const n1 = nodeMap[e.from];
      const n2 = nodeMap[e.to];
      if (!n1 || !n2) return '';
      const isAdj = e.from === activeId || e.to === activeId;
      const clusterMatch =
        graphClusterFilter === 'Todos' ||
        n1.cluster === graphClusterFilter ||
        n2.cluster === graphClusterFilter;
      const cls = !clusterMatch ? 'graph-edge dim' : isAdj ? 'graph-edge active' : 'graph-edge';
      return `<line class="${cls}" x1="${n1.x}" y1="${n1.y}" x2="${n2.x}" y2="${n2.y}" />`;
    }).join('');

    const nodesHtml = GRAPH_NODES.map((n) => {
      const clusterMatch = graphClusterFilter === 'Todos' || n.cluster === graphClusterFilter;
      const isSel = n.id === activeId;
      const isConn = connectedIds.has(n.id);
      const dim = !clusterMatch || (Boolean(activeId) && !isConn);
      const safeNodeId = escapeHtml(n.id);
      return `
        <g class="graph-node ${isSel ? 'selected' : ''} ${dim ? 'dim' : ''}"
           data-node-id="${safeNodeId}"
           tabindex="0"
           role="button"
           aria-label="/${safeNodeId}"
           aria-pressed="${isSel}">
          <circle class="graph-node-hit" cx="${n.x}" cy="${n.y}" r="${Math.max(n.r, 27)}" />
          <circle class="graph-node-dot" cx="${n.x}" cy="${n.y}" r="${n.r}" />
          <text x="${n.x}" y="${n.y + n.r + 14}">${escapeHtml(n.label)}</text>
        </g>
      `;
    }).join('');

    svg.innerHTML = edgesHtml + nodesHtml;
    updateInspector(activeId);
  }

  function jumpToSkill(id: string): void {
    const s = skillById[id];
    if (!s) return;

    if (activeTab !== 'all') {
      setActiveTab(s.kind === 'skill' ? 'skills' : 'principles');
    }
    if (s.kind === 'skill' && skillCatFilter !== 'Todas' && skillCatFilter !== s.category) {
      skillCatFilter = 'Todas';
      renderFilters();
    }
    if (
      s.kind === 'principle' &&
      principleCatFilter !== 'Todas' &&
      principleCatFilter !== s.category
    ) {
      principleCatFilter = 'Todas';
      renderFilters();
    }
    if (searchQuery) {
      searchQuery = '';
      searchScope = 'all';
      if (searchInput) searchInput.value = '';
      if (searchClear) searchClear.classList.remove('visible');
    }
    renderCards();

    requestAnimationFrame(() => {
      const el = document.getElementById(`skill-${id}`);
      if (!el) return;
      el.scrollIntoView({ behavior: 'auto', block: 'center' });
      el.classList.add('highlight');
      setTimeout(() => el.classList.remove('highlight'), 2000);
    });
  }

  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const jumpBtn = target.closest<HTMLElement>('[data-jump]');
    if (jumpBtn?.dataset.jump) {
      e.preventDefault();
      jumpToSkill(jumpBtn.dataset.jump);
      return;
    }

    const nodeEl = target.closest<HTMLElement>('[data-node-id]');
    if (nodeEl?.dataset.nodeId) {
      selectedGraphNode = nodeEl.dataset.nodeId;
      renderGraph();
      return;
    }

    const nodeSelectBtn = target.closest<HTMLElement>('[data-node-select]');
    if (nodeSelectBtn?.dataset.nodeSelect) {
      selectedGraphNode = nodeSelectBtn.dataset.nodeSelect;
      renderGraph();
      return;
    }

    const tabBtn = target.closest<HTMLElement>('.tab-btn');
    if (tabBtn && isExplorerTab(tabBtn.dataset.tab)) {
      const nextTab = tabBtn.dataset.tab;
      if (searchQuery.length > 0) {
        if (nextTab === 'skills' || nextTab === 'principles' || nextTab === 'all') {
          searchScope = nextTab;
          setActiveTab(nextTab);
        } else {
          activeTab = nextTab;
          for (const btn of document.querySelectorAll<HTMLElement>('.tab-btn')) {
            btn.classList.toggle('active', btn.dataset.tab === nextTab);
          }
          clearSearch();
        }
      } else {
        setActiveTab(nextTab);
      }
      return;
    }

    const skillChip = target.closest<HTMLElement>('[data-cat-skill]');
    if (skillChip?.dataset.catSkill) {
      skillCatFilter = skillChip.dataset.catSkill;
      renderFilters();
      renderCards();
      return;
    }

    const principleChip = target.closest<HTMLElement>('[data-cat-principle]');
    if (principleChip?.dataset.catPrinciple) {
      principleCatFilter = principleChip.dataset.catPrinciple;
      renderFilters();
      renderCards();
      return;
    }

    const clusterChip = target.closest<HTMLElement>('[data-cluster]');
    if (clusterChip?.dataset.cluster) {
      graphClusterFilter = clusterChip.dataset.cluster;
      renderFilters();
      renderGraph();
      return;
    }

    const copyBtn = target.closest<HTMLElement>('[data-copy]');
    if (copyBtn?.dataset.copy && navigator.clipboard?.writeText) {
      const textToCopy = copyBtn.dataset.copy;
      navigator.clipboard
        .writeText(textToCopy)
        .then(() => {
          const orig = copyBtn.textContent;
          const lang = getCurrentLang();
          copyBtn.textContent = lang === 'en' ? 'Copied' : 'Copiado';
          copyBtn.classList.add('copied');
          setTimeout(() => {
            copyBtn.textContent = orig;
            copyBtn.classList.remove('copied');
          }, 1400);
        })
        .catch(() => {});
    }
  });

  function syncLanguageLabels(): void {
    const lang = getCurrentLang();
    if (searchInput) {
      searchInput.placeholder =
        lang === 'en'
          ? 'Search skill, /command or concept...'
          : 'Buscar skill, /comando ou conceito...';
      searchInput.setAttribute(
        'aria-label',
        lang === 'en' ? 'Search skills and principles' : 'Buscar skills e princípios',
      );
    }
    if (searchClear) {
      searchClear.setAttribute('aria-label', lang === 'en' ? 'Clear search' : 'Limpar busca');
    }
    if (graphContainer) {
      graphContainer.setAttribute(
        'aria-label',
        lang === 'en'
          ? 'Interactive skills dependency map'
          : 'Mapa interativo de dependências entre skills',
      );
    }
  }

  if (tldrDetails && tldrSummary) {
    tldrSummary.setAttribute('aria-expanded', String(tldrDetails.open));
    tldrDetails.addEventListener('toggle', () => {
      tldrSummary.setAttribute('aria-expanded', String(tldrDetails.open));
    });
  }

  document.addEventListener('keydown', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    const nodeEl = target?.closest<HTMLElement>('[data-node-id]');
    if (!nodeEl?.dataset.nodeId) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      selectedGraphNode = nodeEl.dataset.nodeId;
      renderGraph();
    } else if (e.key === ' ') {
      e.preventDefault();
    }
  });

  document.addEventListener('keyup', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    const nodeEl = target?.closest<HTMLElement>('[data-node-id]');
    if (!nodeEl?.dataset.nodeId || e.key !== ' ') return;
    selectedGraphNode = nodeEl.dataset.nodeId;
    renderGraph();
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const wasSearching = searchQuery.length > 0;
      searchQuery = searchInput.value.trim();
      const isSearching = searchQuery.length > 0;
      if (searchClear) searchClear.classList.toggle('visible', isSearching);
      if (wasSearching !== isSearching) {
        searchScope = 'all';
      }
      renderCards();
    });
  }

  if (searchClear) {
    searchClear.addEventListener('click', () => {
      clearSearch({ focusInput: true });
    });
  }

  window.addEventListener('keydown', (e) => {
    if (
      e.key === '/' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      document.activeElement !== searchInput &&
      !isEditableElement(document.activeElement)
    ) {
      e.preventDefault();
      searchInput?.focus();
    }
    if (e.key === 'Escape' && document.activeElement === searchInput) {
      if (searchQuery.length > 0) {
        e.preventDefault();
        clearSearch({ focusInput: true });
      } else {
        searchInput?.blur();
      }
    }
  });

  const langObserver = new MutationObserver(() => {
    syncLanguageLabels();
    renderFilters();
    renderCards();
    renderWorkflows();
    updateInspector(selectedGraphNode);
  });
  langObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });

  syncLanguageLabels();
  renderFilters();
  renderWorkflows();
  renderGraph();
  renderCards();

  if (graphContainer && graphContainer.scrollWidth > graphContainer.clientWidth) {
    graphContainer.scrollLeft = Math.round(
      (graphContainer.scrollWidth - graphContainer.clientWidth) / 2,
    );
  }
}

onDomReady(initSkillsExplorer);
