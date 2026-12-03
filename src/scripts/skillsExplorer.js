import { computePanelVisibility, filterAndRankSkills, formatSearchSummary } from './skillsSearch';

function initSkillsExplorer() {
  const data = window.__SKILLS_DATA__;
  if (!data) return;

  const { SKILLS, WORKFLOWS, GRAPH_NODES, GRAPH_EDGES } = data;
  const skillById = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

  let activeTab = 'all';
  let searchScope = 'all';
  let searchQuery = '';
  let lastSkillsCount = 0;
  let lastPrinciplesCount = 0;
  let skillCatFilter = 'Todas';
  let principleCatFilter = 'Todas';
  let graphClusterFilter = 'Todos';
  let selectedGraphNode = 'poteto-mode';

  function getCurrentLang() {
    return document.documentElement.getAttribute('lang') || 'pt';
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function syncPanelVisibility() {
    const hasSearch = searchQuery.length > 0;
    const visibility = computePanelVisibility({
      activeTab,
      searchScope,
      hasSearch,
      skillsCount: lastSkillsCount,
      principlesCount: lastPrinciplesCount,
    });

    const panelMap = {
      graph: document.getElementById('panel-graph'),
      workflows: document.getElementById('panel-workflows'),
      skills: document.getElementById('panel-skills'),
      principles: document.getElementById('panel-principles'),
    };

    Object.entries(panelMap).forEach(([key, panel]) => {
      if (panel) {
        panel.classList.toggle('hidden', !visibility[key]);
      }
    });

    const searchEmptyState = document.getElementById('search-empty-state');
    if (searchEmptyState) {
      searchEmptyState.classList.toggle('hidden', !visibility.emptyState);
    }
  }

  function updateSearchFeedback() {
    const feedbackEl = document.getElementById('search-feedback');
    if (!feedbackEl) return;
    const hasSearch = searchQuery.length > 0;
    feedbackEl.classList.toggle('visible', hasSearch);
    feedbackEl.textContent = hasSearch
      ? formatSearchSummary(lastSkillsCount, lastPrinciplesCount, getCurrentLang())
      : '';
  }

  function setActiveTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    syncPanelVisibility();
  }

  function clearSearch({ focusInput = false } = {}) {
    searchQuery = '';
    searchScope = 'all';
    const searchInputEl = document.getElementById('search-input');
    const searchClearEl = document.getElementById('search-clear');
    if (searchInputEl) {
      searchInputEl.value = '';
      if (focusInput) searchInputEl.focus();
    }
    if (searchClearEl) searchClearEl.classList.remove('visible');
    renderCards();
  }

  function buildCardHtml(s) {
    const rel = s.relations || {};
    const relRows = [];
    const lang = getCurrentLang();
    const summaryText = s.summary[lang] || s.summary.pt;

    const makeLinks = (arr) =>
      arr
        .map(
          (id) =>
            `<a class="rel-link" href="#skill-${id}" data-jump="${id}">/${escapeHtml(id)}</a>`,
        )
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
      <article class="skill-card" id="skill-${s.id}">
        <div class="card-top">
          <div class="card-title-wrap">
            <h4 class="card-title">${escapeHtml(s.id)}</h4>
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

  function renderCards() {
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
          ? `Showing ${skillsFiltered.length} of 34 skills`
          : `Exibindo ${skillsFiltered.length} de 34 skills`;
    }
    if (principlesCountLabel) {
      principlesCountLabel.textContent =
        lang === 'en'
          ? `Showing ${principlesFiltered.length} of 24 principles (principle-*)`
          : `Exibindo ${principlesFiltered.length} de 24 princípios (principle-*)`;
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

  function renderWorkflows() {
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
          return `
            <a class="wf-step" href="#skill-${step.skillId}" data-jump="${step.skillId}">
              <span class="wf-step-name">/${escapeHtml(step.skillId)}</span>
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

  function renderFilters() {
    const lang = getCurrentLang();
    const skillCats = [
      'Todas',
      ...new Set(SKILLS.filter((s) => s.kind === 'skill').map((s) => s.category)),
    ];
    const skillsFiltersEl = document.getElementById('skills-filters');
    if (skillsFiltersEl) {
      skillsFiltersEl.innerHTML = skillCats
        .map((cat) => {
          const label = cat === 'Todas' && lang === 'en' ? 'All' : cat;
          return `<button type="button" class="chip-btn ${skillCatFilter === cat ? 'active' : ''}" data-cat-skill="${cat}">${label}</button>`;
        })
        .join('');
    }

    const pCats = [
      'Todas',
      ...new Set(SKILLS.filter((s) => s.kind === 'principle').map((s) => s.category)),
    ];
    const pFiltersEl = document.getElementById('principles-filters');
    if (pFiltersEl) {
      pFiltersEl.innerHTML = pCats
        .map((cat) => {
          const label = cat === 'Todas' && lang === 'en' ? 'All' : cat;
          return `<button type="button" class="chip-btn ${principleCatFilter === cat ? 'active' : ''}" data-cat-principle="${cat}">${label}</button>`;
        })
        .join('');
    }

    const gCats = ['Todos', ...new Set(GRAPH_NODES.map((n) => n.cluster))];
    const gFiltersEl = document.getElementById('graph-filters');
    if (gFiltersEl) {
      gFiltersEl.innerHTML = gCats
        .map((c) => {
          const label = c === 'Todos' && lang === 'en' ? 'All' : c;
          return `<button type="button" class="chip-btn ${graphClusterFilter === c ? 'active' : ''}" data-cluster="${c}">${label}</button>`;
        })
        .join('');
    }
  }

  function updateInspector(id) {
    const box = document.getElementById('graph-inspector');
    if (!box) return;
    const s = skillById[id];
    if (!s) return;

    const lang = getCurrentLang();
    const summary = s.summary[lang] || s.summary.pt;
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
        <h4>/${escapeHtml(s.id)}</h4>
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
                  `<button type="button" class="rel-link" data-node-select="${o.id}">/${o.id} (${o.lbl})</button>`,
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
                  `<button type="button" class="rel-link" data-node-select="${i.id}">/${i.id}</button>`,
              )
              .join('')}
          </div>
        </div>`
          : ''
      }
      <button type="button" class="ed-cta" data-jump="${s.id}">
        ${jumpBtnText}
      </button>
    `;
  }

  function renderGraph() {
    const svg = document.getElementById('skill-graph');
    if (!svg) return;

    const nodeMap = Object.fromEntries(GRAPH_NODES.map((n) => [n.id, n]));
    const activeId = selectedGraphNode;
    const connectedIds = new Set([activeId]);

    GRAPH_EDGES.forEach((e) => {
      if (e.from === activeId) connectedIds.add(e.to);
      if (e.to === activeId) connectedIds.add(e.from);
    });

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
      const dim = !clusterMatch || (activeId && !isConn);
      return `
        <g class="graph-node ${isSel ? 'selected' : ''} ${dim ? 'dim' : ''}"
           data-node-id="${n.id}"
           tabindex="0"
           role="button"
           aria-label="/${escapeHtml(n.id)}"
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

  function jumpToSkill(id) {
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
      const searchInput = document.getElementById('search-input');
      const searchClear = document.getElementById('search-clear');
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
    const jumpBtn = e.target.closest('[data-jump]');
    if (jumpBtn) {
      e.preventDefault();
      jumpToSkill(jumpBtn.dataset.jump);
      return;
    }

    const nodeEl = e.target.closest('[data-node-id]');
    if (nodeEl) {
      selectedGraphNode = nodeEl.dataset.nodeId;
      renderGraph();
      return;
    }

    const nodeSelectBtn = e.target.closest('[data-node-select]');
    if (nodeSelectBtn) {
      selectedGraphNode = nodeSelectBtn.dataset.nodeSelect;
      renderGraph();
      return;
    }

    const tabBtn = e.target.closest('.tab-btn');
    if (tabBtn?.dataset.tab) {
      const nextTab = tabBtn.dataset.tab;
      if (searchQuery.length > 0) {
        if (nextTab === 'skills' || nextTab === 'principles' || nextTab === 'all') {
          searchScope = nextTab;
          setActiveTab(nextTab);
        } else {
          activeTab = nextTab;
          document.querySelectorAll('.tab-btn').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.tab === nextTab);
          });
          clearSearch();
        }
      } else {
        setActiveTab(nextTab);
      }
      return;
    }

    const skillChip = e.target.closest('[data-cat-skill]');
    if (skillChip) {
      skillCatFilter = skillChip.dataset.catSkill;
      renderFilters();
      renderCards();
      return;
    }

    const principleChip = e.target.closest('[data-cat-principle]');
    if (principleChip) {
      principleCatFilter = principleChip.dataset.catPrinciple;
      renderFilters();
      renderCards();
      return;
    }

    const clusterChip = e.target.closest('[data-cluster]');
    if (clusterChip) {
      graphClusterFilter = clusterChip.dataset.cluster;
      renderFilters();
      renderGraph();
      return;
    }

    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      const textToCopy = copyBtn.dataset.copy;
      navigator.clipboard.writeText(textToCopy).then(() => {
        const orig = copyBtn.textContent;
        const lang = getCurrentLang();
        copyBtn.textContent = lang === 'en' ? 'Copied' : 'Copiado';
        copyBtn.classList.add('copied');
        setTimeout(() => {
          copyBtn.textContent = orig;
          copyBtn.classList.remove('copied');
        }, 1400);
      });
    }
  });

  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');
  const graphContainer = document.getElementById('graph-canvas-container');
  const tldrDetails = document.getElementById('tldr-summary');
  const tldrSummary = tldrDetails?.querySelector('summary');

  function syncLanguageLabels() {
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
    const nodeEl = e.target.closest?.('[data-node-id]');
    if (!nodeEl) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      selectedGraphNode = nodeEl.dataset.nodeId;
      renderGraph();
    } else if (e.key === ' ') {
      e.preventDefault();
    }
  });

  document.addEventListener('keyup', (e) => {
    const nodeEl = e.target.closest?.('[data-node-id]');
    if (!nodeEl || e.key !== ' ') return;
    selectedGraphNode = nodeEl.dataset.nodeId;
    renderGraph();
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const wasSearching = searchQuery.length > 0;
      searchQuery = searchInput.value.trim();
      if (searchClear) searchClear.classList.toggle('visible', searchQuery.length > 0);
      if (!wasSearching && searchQuery.length > 0) {
        searchScope = 'all';
      } else if (wasSearching && searchQuery.length === 0) {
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
    if (e.key === '/' && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput?.focus();
    }
    if (e.key === 'Escape' && document.activeElement === searchInput) {
      if (searchQuery.length > 0) {
        e.preventDefault();
        clearSearch({ focusInput: true });
      } else {
        searchInput.blur();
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

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSkillsExplorer);
} else {
  initSkillsExplorer();
}
