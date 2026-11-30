/* ==========================================================================
   Klauer Denktraining Studio — Frontend Application Controller
   Manages navigation, guided & facet-lab sessions, 3-tier metacognitive
   scaffolding, SVG 6-facet radar diagnostics, and localStorage persistence.
   ========================================================================== */
(function () {
  'use strict';

  const SVG = window.KlauerSVG;
  const Engine = window.KlauerEngine;
  const STORAGE_KEY = 'klauer_denktraining_studio_v1';

  const MODALITY_LABELS = {
    mixed: '混合表征',
    figural: '几何图形',
    numeric: '数字符号',
    verbal: '日常概念'
  };

  const STRATEGY_LABELS = {
    heuristic: '启发式直觉',
    analytic: '逐维分析推导',
    scaffolded: '脚手架辅助',
    guess: '猜测/看漏维度'
  };

  // --------------------------------------------------------------------------
  // Persistence Layer (localStorage)
  // --------------------------------------------------------------------------
  function defaultProfile() {
    const facets = {};
    Engine.FACET_ORDER.forEach(f => {
      facets[f] = { total: 0, correct: 0, hintsUsed: 0, totalMs: 0 };
    });
    return {
      totalAnswered: 0,
      totalCorrect: 0,
      totalHintsUsed: 0,
      strategies: { heuristic: 0, analytic: 0, scaffolded: 0, guess: 0 },
      facets,
      sessions: []
    };
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultProfile();
      const parsed = JSON.parse(raw);
      const base = defaultProfile();
      return {
        ...base,
        ...parsed,
        strategies: { ...base.strategies, ...(parsed.strategies || {}) },
        facets: { ...base.facets, ...(parsed.facets || {}) },
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : []
      };
    } catch {
      return defaultProfile();
    }
  }

  function saveProfile(profile) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }

  let profile = loadProfile();

  // --------------------------------------------------------------------------
  // Runtime Session State
  // --------------------------------------------------------------------------
  const state = {
    view: 'home',
    mode: 'guided',        // 'guided' (12-item) | 'practice' (single facet endless)
    facetId: null,         // used in practice mode
    level: 2,
    modality: 'mixed',
    coaching: true,
    queue: [],
    index: 0,
    currentPuzzle: null,
    answered: false,
    chosenIndex: null,
    unlockedTier: 0,       // 0 = none, 1 = orientation, 2 = analytic checklist, 3 = full model
    questionStartedAt: 0,
    lastElapsedMs: 0,
    currentRecord: null,
    results: []            // records in active session
  };

  // --------------------------------------------------------------------------
  // DOM References
  // --------------------------------------------------------------------------
  const views = {
    home: document.getElementById('view-home'),
    train: document.getElementById('view-train'),
    summary: document.getElementById('view-summary'),
    profile: document.getElementById('view-profile'),
    theory: document.getElementById('view-theory')
  };

  const els = {
    navBtns: document.querySelectorAll('.nav-btn'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    homeLevel: document.getElementById('homeLevel'),
    homeModality: document.getElementById('homeModality'),
    homeCoachingToggle: document.getElementById('homeCoachingToggle'),
    startGuidedBtn: document.getElementById('startGuidedBtn'),
    klauerMatrix: document.getElementById('klauerMatrix'),

    sessionMetaPills: document.getElementById('sessionMetaPills'),
    practiceLevelSelect: document.getElementById('practiceLevelSelect'),
    practiceModalitySelect: document.getElementById('practiceModalitySelect'),
    exitSessionBtn: document.getElementById('exitSessionBtn'),
    progressFill: document.getElementById('progressFill'),

    puzzlePrompt: document.getElementById('puzzlePrompt'),
    stimulusStage: document.getElementById('stimulusStage'),
    optionsTitle: document.getElementById('optionsTitle'),
    optionsGrid: document.getElementById('optionsGrid'),

    feedbackBox: document.getElementById('feedbackBox'),
    feedbackStatus: document.getElementById('feedbackStatus'),
    feedbackTime: document.getElementById('feedbackTime'),
    feedbackRule: document.getElementById('feedbackRule'),
    reflectionBar: document.getElementById('reflectionBar'),
    reflectionChips: document.getElementById('reflectionChips'),
    nextQuestionBtn: document.getElementById('nextQuestionBtn'),

    coachPanel: document.getElementById('coachPanel'),
    coachModeBadge: document.getElementById('coachModeBadge'),
    coachIntro: document.getElementById('coachIntro'),
    scaffoldTiers: document.getElementById('scaffoldTiers'),

    summarySubtitle: document.getElementById('summarySubtitle'),
    summaryHomeBtn: document.getElementById('summaryHomeBtn'),
    summaryRestartBtn: document.getElementById('summaryRestartBtn'),
    summaryKpis: document.getElementById('summaryKpis'),
    summaryRadar: document.getElementById('summaryRadar'),
    summaryBars: document.getElementById('summaryBars'),
    summaryAdvice: document.getElementById('summaryAdvice'),

    exportProfileBtn: document.getElementById('exportProfileBtn'),
    resetProfileBtn: document.getElementById('resetProfileBtn'),
    profileKpis: document.getElementById('profileKpis'),
    profileRadar: document.getElementById('profileRadar'),
    profileStrategyBars: document.getElementById('profileStrategyBars'),
    profileHistory: document.getElementById('profileHistory')
  };

  // --------------------------------------------------------------------------
  // View Routing
  // --------------------------------------------------------------------------
  function switchView(target) {
    state.view = target;
    Object.keys(views).forEach(k => {
      views[k].classList.toggle('hidden', k !== target);
    });
    els.navBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === target);
    });
    if (target === 'home') renderKlauerMatrix();
    if (target === 'profile') renderProfileView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --------------------------------------------------------------------------
  // Home: Interactive 2x3 Klauer Matrix
  // --------------------------------------------------------------------------
  function renderKlauerMatrix() {
    const html = `
      <div class="km-corner-empty"></div>
      <div class="km-col-head">求同（Similarity）<small>发现共同特征或一致关系</small></div>
      <div class="km-col-head">求异（Difference）<small>辨别特例或破坏规律之项</small></div>
      <div class="km-col-head">同异整合（Integration）<small>同时整合多维交叉约束</small></div>

      <div class="km-row-head attr">
        对象属性
        <small>Attributes · 特征本身</small>
      </div>
      ${renderFacetCard('GE')}
      ${renderFacetCard('DI')}
      ${renderFacetCard('CC')}

      <div class="km-row-head rel">
        对象关系
        <small>Relations · 变化与关联</small>
      </div>
      ${renderFacetCard('RR')}
      ${renderFacetCard('DR')}
      ${renderFacetCard('SC')}
    `;
    els.klauerMatrix.innerHTML = html;

    els.klauerMatrix.querySelectorAll('.facet-card').forEach(btn => {
      btn.addEventListener('click', () => {
        startPracticeSession(btn.dataset.facet);
      });
    });
  }

  function renderFacetCard(facetId) {
    const f = Engine.FACETS[facetId];
    const stat = profile.facets[facetId] || { total: 0, correct: 0 };
    const statText = stat.total > 0
      ? `正确率 ${Math.round((stat.correct / stat.total) * 100)}% (${stat.total}题)`
      : '尚未练习';
    return `
      <button type="button" class="facet-card color-${f.color}" data-facet="${f.id}">
        <div>
          <div class="facet-top">
            <span class="facet-code">${f.id} · ${f.formula}</span>
            <span class="facet-stat">${statText}</span>
          </div>
          <h3 class="facet-name" style="margin-top:8px;">${f.name}</h3>
          <div class="facet-en">${f.en}</div>
          <p class="facet-tagline" style="margin-top:6px;">${f.tagline}</p>
        </div>
        <span class="facet-cta">进入专项练习 →</span>
      </button>
    `;
  }

  // --------------------------------------------------------------------------
  // Session Lifecycle
  // --------------------------------------------------------------------------
  function readHomeSettings() {
    state.level = Number(els.homeLevel.value) || 2;
    state.modality = els.homeModality.value || 'mixed';
    state.coaching = els.homeCoachingToggle.checked;
  }

  function startGuidedSession() {
    readHomeSettings();
    state.mode = 'guided';
    state.facetId = null;
    state.queue = Engine.buildGuidedSession(state.level, state.modality);
    state.index = 0;
    state.results = [];
    els.practiceLevelSelect.classList.add('hidden');
    els.practiceModalitySelect.classList.add('hidden');
    switchView('train');
    loadQuestion(state.queue[0]);
  }

  function startPracticeSession(facetId) {
    readHomeSettings();
    state.mode = 'practice';
    state.facetId = facetId;
    state.queue = [];
    state.index = 0;
    state.results = [];
    els.practiceLevelSelect.value = String(state.level);
    els.practiceModalitySelect.value = state.modality;
    els.practiceLevelSelect.classList.remove('hidden');
    els.practiceModalitySelect.classList.remove('hidden');
    switchView('train');
    loadQuestion(Engine.generatePuzzle(facetId, { level: state.level, modality: state.modality }));
  }

  function loadQuestion(puzzle) {
    state.currentPuzzle = puzzle;
    state.answered = false;
    state.chosenIndex = null;
    state.unlockedTier = 0;
    state.currentRecord = null;
    state.questionStartedAt = Date.now();

    renderSessionHeader();
    renderPuzzleStage(puzzle);
    renderScaffoldPanel();

    els.feedbackBox.classList.add('hidden');
    els.feedbackBox.classList.remove('ok', 'err');
    els.reflectionChips.querySelectorAll('.chip-btn').forEach(c => c.classList.remove('selected'));
  }

  function renderSessionHeader() {
    const p = state.currentPuzzle;
    const f = p.meta;
    const progressText = state.mode === 'guided'
      ? `第 ${state.index + 1} / ${state.queue.length} 题`
      : `专项练习 · 第 ${state.index + 1} 题`;

    const pct = state.mode === 'guided'
      ? Math.round(((state.index) / state.queue.length) * 100)
      : Math.min(100, ((state.index % 10) + 1) * 10);

    els.progressFill.style.width = `${pct}%`;

    els.sessionMetaPills.innerHTML = `
      <span class="pill">${progressText}</span>
      <span class="pill ${f.color}">${f.id} ${f.name} · ${f.formula}</span>
      <span class="pill">L${p.level} · ${MODALITY_LABELS[p.modality] || p.modality}</span>
    `;
  }

  function renderPuzzleStage(puzzle) {
    els.puzzlePrompt.textContent = puzzle.prompt;

    // 1. Render top stimulus stage depending on layout
    if (puzzle.layout === 'refs-to-options') {
      els.stimulusStage.classList.remove('hidden');
      els.stimulusStage.innerHTML = `
        <div class="stage-label">样例区（寻找共同本质属性）</div>
        <div class="refs-row">
          ${puzzle.refs.map(r => `<div class="stim-box">${SVG.renderStimulus(r)}</div>`).join('')}
        </div>
      `;
      els.optionsTitle.textContent = '从下方 4 项中选出唯一符合该共同属性的一项：';
    } else if (puzzle.layout === 'grid') {
      els.stimulusStage.classList.remove('hidden');
      const hasHeaders = Boolean(puzzle.rowHeaders && puzzle.colHeaders);
      let cellsHtml = '';
      if (hasHeaders) {
        cellsHtml += `<div class="matrix-corner">行 \\ 列</div>`;
        puzzle.colHeaders.forEach(ch => {
          cellsHtml += `<div class="matrix-header">${SVG.escapeHtml(ch)}</div>`;
        });
      }
      puzzle.grid.forEach((row, r) => {
        if (hasHeaders) {
          cellsHtml += `<div class="matrix-header">${SVG.escapeHtml(puzzle.rowHeaders[r])}</div>`;
        }
        row.forEach(cell => {
          if (cell === null) {
            cellsHtml += `<div class="stim-box is-missing" aria-label="缺失项">?</div>`;
          } else {
            cellsHtml += `<div class="stim-box">${SVG.renderStimulus(cell)}</div>`;
          }
        });
      });

      els.stimulusStage.innerHTML = `
        <div class="stage-label">${puzzle.facet === 'CC' ? '交叉分类矩阵' : '系统建构矩阵'}（推导出「?」处元素）</div>
        <div class="matrix-table size-${puzzle.gridSize} ${hasHeaders ? 'has-headers' : ''}">
          ${cellsHtml}
        </div>
      `;
      els.optionsTitle.textContent = '请选择应填入「?」处的唯一正确项：';
    } else if (puzzle.layout === 'series') {
      els.stimulusStage.classList.remove('hidden');
      const seqHtml = puzzle.sequence.map(item => `
        <div class="stim-box">${SVG.renderStimulus(item)}</div>
        <span class="series-arrow" aria-hidden="true">→</span>
      `).join('');
      els.stimulusStage.innerHTML = `
        <div class="stage-label">有序序列（识别相邻项之间的连续变化关系）</div>
        <div class="series-row">
          ${seqHtml}
          <div class="stim-box is-missing" aria-label="缺失项">?</div>
        </div>
      `;
      els.optionsTitle.textContent = '请选择延续该规律的下一项：';
    } else if (puzzle.layout === 'analogy') {
      els.stimulusStage.classList.remove('hidden');
      els.stimulusStage.innerHTML = `
        <div class="stage-label">关系类比（A → B 的关系等同于 C → ?）</div>
        <div class="analogy-wrap">
          <div class="analogy-group">
            <div class="stim-box">${SVG.renderStimulus(puzzle.analogy.a)}</div>
            <span class="series-arrow">→</span>
            <div class="stim-box">${SVG.renderStimulus(puzzle.analogy.b)}</div>
          </div>
          <span class="analogy-sep" aria-label="类比于">::</span>
          <div class="analogy-group">
            <div class="stim-box">${SVG.renderStimulus(puzzle.analogy.c)}</div>
            <span class="series-arrow">→</span>
            <div class="stim-box is-missing">?</div>
          </div>
        </div>
      `;
      els.optionsTitle.textContent = '请选择使第二组满足相同变化关系的选项：';
    } else if (puzzle.layout === 'odd-one-out') {
      els.stimulusStage.classList.add('hidden');
      els.optionsTitle.textContent = '直接点选下方唯一不符合规律的那 1 项：';
    } else if (puzzle.layout === 'disturbed-series') {
      els.stimulusStage.classList.add('hidden');
      els.optionsTitle.textContent = '下列 5 项按从左到右顺序排列，请点选破坏递增/旋转规律的那 1 项：';
    }

    // 2. Render options grid
    const isPairs = puzzle.options[0] && puzzle.options[0].kind === 'pair';
    const isFive = puzzle.options.length === 5;
    els.optionsGrid.className = 'options-grid' + (isPairs ? ' cols-2' : (isFive ? ' cols-5' : ''));

    els.optionsGrid.innerHTML = puzzle.options.map((opt, idx) => `
      <button type="button" class="option-btn" data-idx="${idx}">
        <span class="opt-key">${idx + 1}</span>
        ${SVG.renderStimulus(opt)}
      </button>
    `).join('');

    els.optionsGrid.querySelectorAll('.option-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        submitAnswer(Number(btn.dataset.idx));
      });
    });
  }

  // --------------------------------------------------------------------------
  // Metacognitive Scaffolding Panel
  // --------------------------------------------------------------------------
  function renderScaffoldPanel() {
    const p = state.currentPuzzle;
    if (!state.coaching && !state.answered) {
      els.coachModeBadge.textContent = '测评模式';
      els.coachIntro.textContent = '当前为专注测评模式，作答期间隐藏元认知脚手架；提交答案后可查看完整规则示范。';
      els.scaffoldTiers.innerHTML = `
        <div class="tier-block">
          <div class="tier-head"><span>🔒 独立作答中</span></div>
          <div class="tier-body">请自主切换启发式假设或逐维比较策略，提交后将自动展开解析。</div>
        </div>
      `;
      return;
    }

    els.coachModeBadge.textContent = state.coaching ? '元认知辅导' : '规则复盘';
    els.coachIntro.textContent = '先尝试启发式直觉；遇到不确定时，再逐级解锁脚手架（克劳尔认知学徒制）。';

    const t1Open = state.unlockedTier >= 1;
    const t2Open = state.unlockedTier >= 2;
    const t3Open = state.unlockedTier >= 3 || state.answered;

    const checklistHtml = p.scaffolds.tier2.map((item, i) => `
      <li>
        <label>
          <input type="checkbox" data-chk="${i}" />
          <span>${SVG.escapeHtml(item)}</span>
        </label>
      </li>
    `).join('');

    els.scaffoldTiers.innerHTML = `
      <div class="tier-block ${t1Open ? 'unlocked' : ''}">
        <div class="tier-head">
          <span>层级 1 · 认知定向（属性 vs 关系）</span>
          ${!t1Open && !state.answered ? '<button type="button" class="btn btn-outline btn-sm" data-unlock="1">解锁提示</button>' : '<span style="color:var(--indigo);font-size:11.5px;">已展开</span>'}
        </div>
        ${t1Open ? `<div class="tier-body">${SVG.escapeHtml(p.scaffolds.tier1)}</div>` : ''}
      </div>

      <div class="tier-block ${t2Open ? 'unlocked' : ''}">
        <div class="tier-head">
          <span>层级 2 · 分析式逐维核对清单</span>
          ${!t2Open && !state.answered ? '<button type="button" class="btn btn-outline btn-sm" data-unlock="2">开启清单</button>' : (t2Open ? '<span style="color:var(--teal);font-size:11.5px;">已展开</span>' : '')}
        </div>
        ${t2Open ? `<div class="tier-body"><ul class="checklist-ul">${checklistHtml}</ul></div>` : ''}
      </div>

      <div class="tier-block ${t3Open ? 'unlocked' : ''}">
        <div class="tier-head">
          <span>层级 3 · 完整规则示范（Modeling）</span>
          ${!t3Open ? '<span style="font-size:11.5px;color:var(--ink-muted);">作答后自动呈现</span>' : '<span style="color:var(--amber);font-size:11.5px;">已解锁</span>'}
        </div>
        ${t3Open ? `<div class="tier-body">${SVG.escapeHtml(p.scaffolds.tier3)}</div>` : ''}
      </div>
    `;

    els.scaffoldTiers.querySelectorAll('[data-unlock]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tier = Number(btn.dataset.unlock);
        unlockScaffoldTier(tier);
      });
    });
  }

  function unlockScaffoldTier(tier) {
    if (state.answered || !state.coaching) return;
    if (tier > state.unlockedTier) {
      state.unlockedTier = tier;
      renderScaffoldPanel();
    }
  }

  // --------------------------------------------------------------------------
  // Answer Evaluation & Logging
  // --------------------------------------------------------------------------
  function submitAnswer(idx) {
    if (state.answered) return;
    state.answered = true;
    state.chosenIndex = idx;
    state.lastElapsedMs = Math.max(200, Date.now() - state.questionStartedAt);

    const p = state.currentPuzzle;
    const isCorrect = idx === p.correctIndex;
    const usedHint = state.unlockedTier > 0;

    // Highlight options
    els.optionsGrid.querySelectorAll('.option-btn').forEach(btn => {
      const bi = Number(btn.dataset.idx);
      btn.disabled = true;
      if (bi === p.correctIndex) {
        btn.classList.add('is-correct');
      } else if (bi === idx && !isCorrect) {
        btn.classList.add('is-wrong');
      } else {
        btn.classList.add('is-dim');
      }
    });

    // Save record
    const record = {
      facet: p.facet,
      level: p.level,
      modality: p.modality,
      correct: isCorrect,
      hintsUsed: state.unlockedTier,
      elapsedMs: state.lastElapsedMs,
      strategy: null
    };
    state.currentRecord = record;
    state.results.push(record);

    // Update persistent profile immediately
    profile.totalAnswered += 1;
    if (isCorrect) profile.totalCorrect += 1;
    if (usedHint) profile.totalHintsUsed += 1;
    const pf = profile.facets[p.facet];
    pf.total += 1;
    if (isCorrect) pf.correct += 1;
    if (usedHint) pf.hintsUsed += 1;
    pf.totalMs += state.lastElapsedMs;
    saveProfile(profile);

    // Show feedback box
    els.feedbackBox.classList.remove('hidden', 'ok', 'err');
    els.feedbackBox.classList.add(isCorrect ? 'ok' : 'err');
    els.feedbackStatus.textContent = isCorrect
      ? '✓ 推理正确！规则识别准确'
      : `✕ 本题选错了（正确答案是第 ${p.correctIndex + 1} 项）`;
    els.feedbackTime.textContent = `用时 ${(state.lastElapsedMs / 1000).toFixed(1)}s${usedHint ? ` · 使用 ${state.unlockedTier} 级提示` : ' · 独立完成'}`;
    els.feedbackRule.textContent = p.scaffolds.tier3;

    // Show reflection chips in coaching mode
    els.reflectionBar.classList.toggle('hidden', !state.coaching);

    // Next button label
    if (state.mode === 'guided' && state.index === state.queue.length - 1) {
      els.nextQuestionBtn.textContent = '查看六维诊断报告 →';
    } else {
      els.nextQuestionBtn.textContent = '下一题 →';
    }

    // Unlock tier 3 in coach panel
    renderScaffoldPanel();
  }

  function advanceQuestion() {
    if (!state.answered) return;
    if (state.mode === 'guided') {
      if (state.index < state.queue.length - 1) {
        state.index += 1;
        loadQuestion(state.queue[state.index]);
      } else {
        finishGuidedSession();
      }
    } else {
      state.index += 1;
      loadQuestion(Engine.generatePuzzle(state.facetId, { level: state.level, modality: state.modality }));
    }
  }

  function finishGuidedSession() {
    const total = state.results.length;
    const correct = state.results.filter(r => r.correct).length;
    const independent = state.results.filter(r => r.hintsUsed === 0).length;
    const avgSec = total ? (state.results.reduce((s, r) => s + r.elapsedMs, 0) / total / 1000) : 0;

    // Save session summary to history
    profile.sessions.unshift({
      date: new Date().toISOString(),
      level: state.level,
      modality: state.modality,
      total,
      correct,
      independent,
      avgSec: Number(avgSec.toFixed(1))
    });
    profile.sessions = profile.sessions.slice(0, 30);
    saveProfile(profile);

    renderSummaryView();
    switchView('summary');
  }

  // --------------------------------------------------------------------------
  // SVG 6-Facet Radar Chart Renderer
  // --------------------------------------------------------------------------
  function renderRadarSvg(scoresMap) {
    // scoresMap: { GE: 0..100, DI: ..., CC: ..., RR: ..., DR: ..., SC: ... }
    const cx = 165, cy = 155, maxR = 104;
    const order = Engine.FACET_ORDER;

    function pt(index, pct) {
      const angle = (-90 + index * 60) * Math.PI / 180;
      const r = (pct / 100) * maxR;
      return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
    }

    const rings = [25, 50, 75, 100].map(pct => {
      const pts = order.map((_, i) => pt(i, pct).map(v => v.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="#E2DFD7" stroke-width="1.2" />`;
    }).join('');

    const spokes = order.map((fid, i) => {
      const [x2, y2] = pt(i, 100);
      const [lx, ly] = pt(i, 124);
      const f = Engine.FACETS[fid];
      const val = Math.round(scoresMap[fid] || 0);
      return `
        <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#CBD5E1" stroke-width="1.2" />
        <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#18202C">${f.id} ${f.name}</text>
        <text x="${lx.toFixed(1)}" y="${(ly + 12).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="#4B5563">${val}%</text>
      `;
    }).join('');

    const dataPts = order.map((fid, i) => pt(i, Math.max(6, scoresMap[fid] || 0)));
    const polyStr = dataPts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const dots = dataPts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.2" fill="#364FC7" stroke="#FFFFFF" stroke-width="1.8" />`).join('');

    return `
      <svg viewBox="0 0 330 310" class="radar-svg" role="img" aria-label="克劳尔六维归纳推理雷达图">
        ${rings}
        ${spokes}
        <polygon points="${polyStr}" fill="rgba(54, 79, 199, 0.18)" stroke="#364FC7" stroke-width="2.4" stroke-linejoin="round" />
        ${dots}
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // Summary View
  // --------------------------------------------------------------------------
  function renderSummaryView() {
    const res = state.results;
    const total = res.length || 1;
    const correct = res.filter(r => r.correct).length;
    const acc = Math.round((correct / total) * 100);
    const independent = res.filter(r => r.hintsUsed === 0).length;
    const indepPct = Math.round((independent / total) * 100);
    const avgSec = (res.reduce((s, r) => s + r.elapsedMs, 0) / total / 1000).toFixed(1);

    els.summarySubtitle.textContent = `难度 L${state.level} · ${MODALITY_LABELS[state.modality]} · ${state.coaching ? '元认知辅导模式' : '专注测评模式'}`;

    els.summaryKpis.innerHTML = `
      <div class="kpi-box">
        <div class="kpi-label">总正确率</div>
        <div class="kpi-value">${acc}%</div>
        <div class="kpi-sub">答对 ${correct} / ${total} 题</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">独立完成率（渐隐度）</div>
        <div class="kpi-value">${indepPct}%</div>
        <div class="kpi-sub">${independent} 题未依赖脚手架</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">平均每题用时</div>
        <div class="kpi-value">${avgSec}s</div>
        <div class="kpi-sub">深思熟虑优于盲目抢答</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">核心建议</div>
        <div class="kpi-value" style="font-size:20px;margin-top:8px;">${acc >= 85 ? '可升阶' : acc >= 60 ? '稳步巩固' : '强化分析'}</div>
        <div class="kpi-sub">${acc >= 85 ? '尝试更高难度或关闭提示' : '善用层级 2 逐维核对表'}</div>
      </div>
    `;

    // Per-facet accuracy
    const facetScores = {};
    Engine.FACET_ORDER.forEach(fid => {
      const sub = res.filter(r => r.facet === fid);
      facetScores[fid] = sub.length ? (sub.filter(r => r.correct).length / sub.length) * 100 : 0;
    });
    els.summaryRadar.innerHTML = renderRadarSvg(facetScores);

    // Structural breakdown: Attributes vs Relations, Similarity vs Difference vs Integration
    const calcPct = (pred) => {
      const sub = res.filter(pred);
      return sub.length ? Math.round((sub.filter(r => r.correct).length / sub.length) * 100) : 0;
    };
    const attrPct = calcPct(r => Engine.FACETS[r.facet].component === 'attributes');
    const relPct  = calcPct(r => Engine.FACETS[r.facet].component === 'relations');
    const simPct  = calcPct(r => Engine.FACETS[r.facet].operation === 'similarity');
    const diffPct = calcPct(r => Engine.FACETS[r.facet].operation === 'difference');
    const intPct  = calcPct(r => Engine.FACETS[r.facet].operation === 'integration');

    els.summaryBars.innerHTML = [
      { label: '对象属性类（GE 概括 / DI 辨别 / CC 交叉分类）', val: attrPct, cls: '' },
      { label: '对象关系类（RR 识别 / DR 辨别 / SC 系统建构）', val: relPct, cls: 'teal' },
      { label: '求同操作（GE / RR）', val: simPct, cls: '' },
      { label: '求异操作（DI / DR）', val: diffPct, cls: 'teal' },
      { label: '同异整合（CC / SC）', val: intPct, cls: 'amber' }
    ].map(b => `
      <div class="bar-row">
        <div class="bar-row-top"><span>${b.label}</span><span>${b.val}%</span></div>
        <div class="bar-track"><div class="bar-fill ${b.cls}" style="width:${b.val}%"></div></div>
      </div>
    `).join('');

    // Find weakest facet for targeted recommendation
    let weakest = Engine.FACET_ORDER[0];
    Engine.FACET_ORDER.forEach(fid => {
      if (facetScores[fid] < facetScores[weakest]) weakest = fid;
    });
    const wf = Engine.FACETS[weakest];

    els.summaryAdvice.innerHTML = `
      <h4>迁移训练处方：优先强化「${wf.id} ${wf.name}（${wf.formula}）」</h4>
      <p>${wf.description}</p>
      <div style="margin-top:10px;">
        <button type="button" class="btn btn-indigo btn-sm" id="drillWeakestBtn">立即进入 ${wf.name} 专项训练 →</button>
      </div>
    `;
    document.getElementById('drillWeakestBtn').addEventListener('click', () => {
      startPracticeSession(weakest);
    });
  }

  // --------------------------------------------------------------------------
  // Profile View
  // --------------------------------------------------------------------------
  function renderProfileView() {
    const total = profile.totalAnswered;
    const acc = total ? Math.round((profile.totalCorrect / total) * 100) : 0;
    const indep = total ? Math.round(((total - profile.totalHintsUsed) / total) * 100) : 0;

    els.profileKpis.innerHTML = `
      <div class="kpi-box">
        <div class="kpi-label">累计完成题数</div>
        <div class="kpi-value">${total}</div>
        <div class="kpi-sub">跨 6 大归纳维度</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">累计正确率</div>
        <div class="kpi-value">${acc}%</div>
        <div class="kpi-sub">答对 ${profile.totalCorrect} 题</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">脚手架渐隐度</div>
        <div class="kpi-value">${indep}%</div>
        <div class="kpi-sub">无提示独立作答比例</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">已完成综合课</div>
        <div class="kpi-value">${profile.sessions.length}</div>
        <div class="kpi-sub">12 题标准课次数</div>
      </div>
    `;

    const scores = {};
    Engine.FACET_ORDER.forEach(fid => {
      const f = profile.facets[fid];
      scores[fid] = f && f.total > 0 ? (f.correct / f.total) * 100 : 0;
    });
    els.profileRadar.innerHTML = renderRadarSvg(scores);

    const stratTotal = Object.values(profile.strategies).reduce((a, b) => a + b, 0);
    if (stratTotal === 0) {
      els.profileStrategyBars.innerHTML = `<p style="font-size:13.5px;color:var(--ink-muted);">完成题目后点击「元认知自评」标签，此处将统计你的启发式直觉 vs 逐维分析策略比例。</p>`;
    } else {
      els.profileStrategyBars.innerHTML = Object.keys(STRATEGY_LABELS).map(k => {
        const cnt = profile.strategies[k] || 0;
        const pct = Math.round((cnt / stratTotal) * 100);
        const cls = k === 'analytic' ? 'teal' : k === 'scaffolded' ? 'amber' : '';
        return `
          <div class="bar-row">
            <div class="bar-row-top"><span>${STRATEGY_LABELS[k]}</span><span>${pct}% (${cnt}次)</span></div>
            <div class="bar-track"><div class="bar-fill ${cls}" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join('');
    }

    if (profile.sessions.length === 0) {
      els.profileHistory.innerHTML = `<p style="font-size:13.5px;color:var(--ink-muted);margin:0;">暂无已完成的 12 题综合课记录，快去训练大厅开启第一课吧。</p>`;
    } else {
      els.profileHistory.innerHTML = profile.sessions.map(s => {
        const dt = new Date(s.date).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
        const sAcc = Math.round((s.correct / s.total) * 100);
        return `
          <div class="history-row">
            <strong>${dt} · L${s.level} (${MODALITY_LABELS[s.modality] || s.modality})</strong>
            <span>正确率 <strong>${sAcc}%</strong> (${s.correct}/${s.total}) · 独立 ${s.independent}/${s.total} · 均时 ${s.avgSec}s</span>
          </div>
        `;
      }).join('');
    }
  }

  // --------------------------------------------------------------------------
  // Event Bindings & Keyboard Shortcuts
  // --------------------------------------------------------------------------
  els.navBtns.forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  els.brandHomeBtn.addEventListener('click', () => switchView('home'));
  els.startGuidedBtn.addEventListener('click', startGuidedSession);
  els.exitSessionBtn.addEventListener('click', () => switchView('home'));
  els.nextQuestionBtn.addEventListener('click', advanceQuestion);
  els.summaryHomeBtn.addEventListener('click', () => switchView('home'));
  els.summaryRestartBtn.addEventListener('click', startGuidedSession);

  els.practiceLevelSelect.addEventListener('change', () => {
    state.level = Number(els.practiceLevelSelect.value) || 1;
    if (state.mode === 'practice' && state.facetId) {
      loadQuestion(Engine.generatePuzzle(state.facetId, { level: state.level, modality: state.modality }));
    }
  });

  els.practiceModalitySelect.addEventListener('change', () => {
    state.modality = els.practiceModalitySelect.value || 'mixed';
    if (state.mode === 'practice' && state.facetId) {
      loadQuestion(Engine.generatePuzzle(state.facetId, { level: state.level, modality: state.modality }));
    }
  });

  els.reflectionChips.querySelectorAll('.chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!state.currentRecord) return;
      const chosen = btn.dataset.strategy;
      const prev = state.currentRecord.strategy;
      if (prev && profile.strategies[prev] > 0) profile.strategies[prev] -= 1;
      state.currentRecord.strategy = chosen;
      profile.strategies[chosen] = (profile.strategies[chosen] || 0) + 1;
      saveProfile(profile);

      els.reflectionChips.querySelectorAll('.chip-btn').forEach(c => {
        c.classList.toggle('selected', c.dataset.strategy === chosen);
      });
    });
  });

  els.exportProfileBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `klauer-denktraining-profile-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  els.resetProfileBtn.addEventListener('click', () => {
    if (window.confirm('确定要清空所有本地训练统计与历史记录吗？此操作无法撤销。')) {
      profile = defaultProfile();
      saveProfile(profile);
      renderProfileView();
      renderKlauerMatrix();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (state.view !== 'train') return;
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

    if (!state.answered) {
      const num = Number(e.key);
      if (num >= 1 && num <= state.currentPuzzle.options.length) {
        submitAnswer(num - 1);
      } else if (e.key === 'h' || e.key === 'H') {
        if (state.coaching && state.unlockedTier < 2) {
          unlockScaffoldTier(state.unlockedTier + 1);
        }
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      advanceQuestion();
    }
  });

  // Boot
  renderKlauerMatrix();
})();
