/* ==========================================================================
   Klauer Denktraining Studio v2.0 — Experimental Protocol App Controller
   Implements:
     1. 3-Phase Protocol: Pre-Test -> 10-Lesson (120-item) Curriculum -> Post-Test
     2. Blind Strategy Orientation Gate (Attributes vs Relations × Operation)
     3. Guided Discovery & Forced Self-Correction (no immediate answer reveal)
     4. Constructive Interactions (ge-classify 3-of-5, cc-construct 2×2 drag/click,
        dr-reorder swap repair) + Rule Articulation Verification (anti-guessing)
     5. Adaptive Fading Engine (full -> partial -> autonomous per facet)
     6. Dual-Polygon SVG Radar Chart (Pre-Test vs Post-Test Transfer Gain)
   ========================================================================== */
(function () {
  'use strict';

  const SVG = window.KlauerSVG;
  const Engine = window.KlauerEngine;
  const STORAGE_KEY = 'klauer_denktraining_protocol_v2';

  const MODALITY_LABELS = {
    mixed: '混合表征',
    figural: '几何图形',
    numeric: '数字符号',
    verbal: '日常概念'
  };

  const FADING_META = {
    full:       { label: '完整引导', cls: 'stage-full',    desc: '新阶段：Tier 1/2 脚手架均可主动解锁，答错自动引导。' },
    partial:    { label: '半渐隐',   cls: 'stage-partial', desc: '掌握中：Tier 1 定向提示默认隐藏，先独立用分析清单或错后触发。' },
    autonomous: { label: '自主迁移', cls: 'stage-auto',    desc: '高掌握：自动启用盲题型策略定向，脚手架延后至 2 次错误才介入。' }
  };

  // --------------------------------------------------------------------------
  // Persistence & Adaptive Fading Engine
  // --------------------------------------------------------------------------
  function defaultProfile() {
    const facets = {};
    Engine.FACET_ORDER.forEach(f => {
      facets[f] = {
        total: 0,
        firstTryCorrect: 0,
        ruleCorrect: 0,
        ruleTotal: 0,
        hintsUsed: 0,
        recent: [] // rolling window of last 5: { firstTry: bool, ruleOk: bool }
      };
    });
    return {
      totalAnswered: 0,
      totalFirstTry: 0,
      totalRuleOk: 0,
      totalRuleChecks: 0,
      orientationOk: 0,
      orientationTotal: 0,
      completedLessons: {}, // { "1": { date, firstTryPct, rulePct, avgSec } }
      pretest: null,        // { date, acc, avgSec, facetScores: { GE: 0..100, ... } }
      posttest: null,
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
      const mergedFacets = { ...base.facets };
      Engine.FACET_ORDER.forEach(f => {
        if (parsed.facets && parsed.facets[f]) {
          mergedFacets[f] = { ...base.facets[f], ...parsed.facets[f] };
          if (!Array.isArray(mergedFacets[f].recent)) mergedFacets[f].recent = [];
        }
      });
      return {
        ...base,
        ...parsed,
        completedLessons: parsed.completedLessons || {},
        facets: mergedFacets,
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : []
      };
    } catch {
      return defaultProfile();
    }
  }

  function saveProfile(p) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch { /* ignore */ }
  }

  let profile = loadProfile();

  function getFacetFadingStage(facetId) {
    const f = profile.facets[facetId];
    if (!f || !f.recent || f.recent.length < 3) return 'full';
    const recent = f.recent.slice(-5);
    const firstAcc = recent.filter(r => r.firstTry).length / recent.length;
    const ruleAcc = recent.filter(r => r.ruleOk).length / recent.length;
    if (recent.length >= 4 && firstAcc >= 0.80 && ruleAcc >= 0.80) return 'autonomous';
    if (firstAcc >= 0.60) return 'partial';
    return 'full';
  }

  // --------------------------------------------------------------------------
  // Runtime Session State
  // --------------------------------------------------------------------------
  const state = {
    view: 'home',
    mode: 'lesson',          // 'lesson' | 'practice' | 'pretest' | 'posttest'
    lessonId: null,
    facetId: null,
    level: 2,
    modality: 'mixed',
    constructiveEnabled: true,
    manualBlind: false,

    queue: [],
    index: 0,
    currentPuzzle: null,
    activeBlind: false,
    fadingStage: 'full',

    // Step 1: Orientation gate
    orientationDone: false,
    oriComp: null,
    oriOp: null,
    oriWasCorrect: null,

    // Step 2: Solving / Self-Correction state
    solved: false,           // true once correct answer found (or single submission in pretest/posttest)
    attempts: 0,             // number of wrong tries before solving
    eliminatedIndices: new Set(),
    unlockedTier: 0,
    questionStartedAt: 0,
    lastElapsedMs: 0,

    // Constructive sub-states
    geSelected: new Set(),
    ccPlacements: {},        // { "0-1": cardId }
    ccSelectedTrayId: null,
    ccErrorSlots: new Set(),
    drCurrentOrder: [],      // array of { id, item }
    drSelectedPos: null,

    // Step 3: Rule articulation verification
    ruleVerified: false,
    ruleWasCorrect: null,

    results: []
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

    pretestStat: document.getElementById('pretestStat'),
    curriculumStat: document.getElementById('curriculumStat'),
    posttestStat: document.getElementById('posttestStat'),
    startPretestBtn: document.getElementById('startPretestBtn'),
    startNextLessonBtn: document.getElementById('startNextLessonBtn'),
    startPosttestBtn: document.getElementById('startPosttestBtn'),
    curriculumGrid: document.getElementById('curriculumGrid'),

    labLevel: document.getElementById('labLevel'),
    labModality: document.getElementById('labModality'),
    labConstructive: document.getElementById('labConstructive'),
    labBlind: document.getElementById('labBlind'),
    klauerMatrix: document.getElementById('klauerMatrix'),

    sessionMetaPills: document.getElementById('sessionMetaPills'),
    exitSessionBtn: document.getElementById('exitSessionBtn'),
    progressFill: document.getElementById('progressFill'),

    puzzlePrompt: document.getElementById('puzzlePrompt'),
    orientationGate: document.getElementById('orientationGate'),
    confirmOrientationBtn: document.getElementById('confirmOrientationBtn'),
    orientationFeedback: document.getElementById('orientationFeedback'),

    stimulusStage: document.getElementById('stimulusStage'),
    answerInteractionArea: document.getElementById('answerInteractionArea'),
    optionsTitle: document.getElementById('optionsTitle'),
    optionsGrid: document.getElementById('optionsGrid'),
    constructiveActions: document.getElementById('constructiveActions'),
    constructiveStatus: document.getElementById('constructiveStatus'),
    resetConstructiveBtn: document.getElementById('resetConstructiveBtn'),
    submitConstructiveBtn: document.getElementById('submitConstructiveBtn'),

    retryBanner: document.getElementById('retryBanner'),
    ruleVerifyBox: document.getElementById('ruleVerifyBox'),
    ruleVerifyPrompt: document.getElementById('ruleVerifyPrompt'),
    ruleChoices: document.getElementById('ruleChoices'),

    feedbackBox: document.getElementById('feedbackBox'),
    feedbackStatus: document.getElementById('feedbackStatus'),
    feedbackTime: document.getElementById('feedbackTime'),
    feedbackRule: document.getElementById('feedbackRule'),
    nextQuestionBtn: document.getElementById('nextQuestionBtn'),

    coachModeBadge: document.getElementById('coachModeBadge'),
    coachIntro: document.getElementById('coachIntro'),
    scaffoldTiers: document.getElementById('scaffoldTiers'),

    summaryTitle: document.getElementById('summaryTitle'),
    summarySubtitle: document.getElementById('summarySubtitle'),
    summaryHomeBtn: document.getElementById('summaryHomeBtn'),
    summaryNextActionBtn: document.getElementById('summaryNextActionBtn'),
    summaryKpis: document.getElementById('summaryKpis'),
    summaryRadarTitle: document.getElementById('summaryRadarTitle'),
    summaryRadar: document.getElementById('summaryRadar'),
    summaryBarsTitle: document.getElementById('summaryBarsTitle'),
    summaryBars: document.getElementById('summaryBars'),
    summaryAdvice: document.getElementById('summaryAdvice'),

    exportProfileBtn: document.getElementById('exportProfileBtn'),
    resetProfileBtn: document.getElementById('resetProfileBtn'),
    profileKpis: document.getElementById('profileKpis'),
    profileRadar: document.getElementById('profileRadar'),
    profileRadarLegend: document.getElementById('profileRadarLegend'),
    profileFadingBars: document.getElementById('profileFadingBars'),
    profileHistory: document.getElementById('profileHistory')
  };

  // --------------------------------------------------------------------------
  // View Routing
  // --------------------------------------------------------------------------
  function switchView(target) {
    state.view = target;
    Object.keys(views).forEach(k => views[k].classList.toggle('hidden', k !== target));
    els.navBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.view === target));
    if (target === 'home') renderHomeDashboard();
    if (target === 'profile') renderProfileView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --------------------------------------------------------------------------
  // Home Dashboard: 3-Phase Roadmap + 10-Lesson Grid + 2x3 Matrix
  // --------------------------------------------------------------------------
  function getNextLessonId() {
    for (const l of Engine.CURRICULUM) {
      if (!profile.completedLessons[String(l.id)]) return l.id;
    }
    return 10;
  }

  function renderHomeDashboard() {
    // 1. Phase stats
    if (profile.pretest) {
      els.pretestStat.textContent = `已完成 · 基线正确率 ${profile.pretest.acc}%（均时 ${profile.pretest.avgSec}s）`;
      els.pretestStat.classList.add('done');
      els.startPretestBtn.textContent = '重新进行前测 →';
    } else {
      els.pretestStat.textContent = '尚未完成前测（建议最先完成）';
      els.pretestStat.classList.remove('done');
      els.startPretestBtn.textContent = '开始 12 题前测 →';
    }

    const doneCount = Object.keys(profile.completedLessons).length;
    const nextId = getNextLessonId();
    els.curriculumStat.textContent = `已完成 ${doneCount} / 10 课时（${doneCount * 12} / 120 题）`;
    els.curriculumStat.classList.toggle('done', doneCount >= 10);
    els.startNextLessonBtn.textContent = doneCount >= 10
      ? '重温第 10 课毕业迁移 →'
      : `开始第 ${nextId} 课（推荐下一步）→`;

    if (profile.posttest) {
      const delta = profile.pretest ? (profile.posttest.acc - profile.pretest.acc) : null;
      const deltaStr = delta !== null ? ` · 较前测 ${delta >= 0 ? '+' : ''}${delta}%` : '';
      els.posttestStat.textContent = `已完成 · 后测正确率 ${profile.posttest.acc}%${deltaStr}`;
      els.posttestStat.classList.add('done');
      els.startPosttestBtn.textContent = '重新进行后测 →';
    } else {
      els.posttestStat.textContent = '建议完成课程后检验迁移增益';
      els.posttestStat.classList.remove('done');
      els.startPosttestBtn.textContent = '开始 12 题后测 →';
    }

    // 2. 10-Lesson Curriculum Grid
    els.curriculumGrid.innerHTML = Engine.CURRICULUM.map(lesson => {
      const done = profile.completedLessons[String(lesson.id)];
      const isNext = !done && lesson.id === nextId;
      const stageCls = lesson.stage === 'Exposition' ? 'stage-exp'
                     : lesson.stage === 'Development' ? 'stage-dev' : 'stage-app';
      const statusText = done
        ? `✓ 首答 ${done.firstTryPct}%`
        : (isNext ? '▶ 推荐学习' : (lesson.blindMode ? '🔒 盲题型' : '12 题'));

      return `
        <button type="button" class="lesson-tile ${stageCls} ${done ? 'is-done' : ''} ${isNext ? 'is-next' : ''}" data-lesson="${lesson.id}">
          <div>
            <div class="lesson-head">
              <span class="lesson-num">L${lesson.id} · ${lesson.stage === 'Exposition' ? '引入' : lesson.stage === 'Development' ? '建构' : '迁移'}</span>
              <span class="lesson-status">${statusText}</span>
            </div>
            <div class="lesson-title" style="margin-top:6px;">${lesson.title.replace(/^第 \d+ 课：/, '')}</div>
          </div>
          <div class="lesson-sub">${lesson.blindMode ? '全盲题型 + 策略先选' : lesson.stageLabel}</div>
        </button>
      `;
    }).join('');

    els.curriculumGrid.querySelectorAll('.lesson-tile').forEach(btn => {
      btn.addEventListener('click', () => startLesson(Number(btn.dataset.lesson)));
    });

    // 3. 2x3 Klauer Matrix with live Fading Stages
    els.klauerMatrix.innerHTML = `
      <div class="km-corner-empty"></div>
      <div class="km-col-head">求同（Similarity）<small>发现共同特征或一致关系</small></div>
      <div class="km-col-head">求异（Difference）<small>辨别特例或修复规律异常</small></div>
      <div class="km-col-head">同异整合（Integration）<small>同时整合多维交叉约束</small></div>

      <div class="km-row-head attr">对象属性<small>Attributes · 特征本身</small></div>
      ${renderFacetCard('GE')}
      ${renderFacetCard('DI')}
      ${renderFacetCard('CC')}

      <div class="km-row-head rel">对象关系<small>Relations · 变化与关联</small></div>
      ${renderFacetCard('RR')}
      ${renderFacetCard('DR')}
      ${renderFacetCard('SC')}
    `;

    els.klauerMatrix.querySelectorAll('.facet-card').forEach(btn => {
      btn.addEventListener('click', () => startPracticeSession(btn.dataset.facet));
    });
  }

  function renderFacetCard(fid) {
    const f = Engine.FACETS[fid];
    const stat = profile.facets[fid];
    const stage = getFacetFadingStage(fid);
    const fm = FADING_META[stage];
    const accStr = stat && stat.total > 0
      ? `首答 ${Math.round((stat.firstTryCorrect / stat.total) * 100)}% · ${stat.total}题`
      : '尚未练习';
    const hasConstructive = ['GE', 'CC', 'DR'].includes(fid) ? ' · 含建构' : '';
    return `
      <button type="button" class="facet-card color-${f.color}" data-facet="${f.id}">
        <div>
          <div class="facet-top">
            <span class="facet-code">${f.id} · ${f.formula}</span>
            <span class="fading-badge ${fm.cls}">${fm.label}</span>
          </div>
          <h3 class="facet-name">${f.name} <span style="font-size:11.5px;font-weight:500;color:var(--ink-muted);">${f.en}</span></h3>
          <p class="facet-tagline">${f.tagline}</p>
        </div>
        <div class="facet-foot">
          <span>${accStr}</span>
          <span class="facet-cta">专项练习${hasConstructive} →</span>
        </div>
      </button>
    `;
  }

  // --------------------------------------------------------------------------
  // Session Starters
  // --------------------------------------------------------------------------
  function startLesson(lessonId) {
    const lesson = Engine.CURRICULUM.find(l => l.id === lessonId);
    state.mode = 'lesson';
    state.lessonId = lessonId;
    state.facetId = null;
    state.manualBlind = lesson.blindMode;
    state.queue = Engine.buildLessonQueue(lessonId);
    state.index = 0;
    state.results = [];
    switchView('train');
    loadQuestion(state.queue[0]);
  }

  function startAssessment(phase) {
    state.mode = phase; // 'pretest' | 'posttest'
    state.lessonId = null;
    state.facetId = null;
    state.manualBlind = true;
    state.queue = Engine.buildAssessmentQueue(phase);
    state.index = 0;
    state.results = [];
    switchView('train');
    loadQuestion(state.queue[0]);
  }

  function startPracticeSession(facetId) {
    state.mode = 'practice';
    state.lessonId = null;
    state.facetId = facetId;
    state.level = Number(els.labLevel.value) || 2;
    state.modality = els.labModality.value || 'mixed';
    state.constructiveEnabled = els.labConstructive.checked;
    state.manualBlind = els.labBlind.checked;
    state.queue = [];
    state.index = 0;
    state.results = [];
    switchView('train');
    loadQuestion(generatePracticePuzzle());
  }

  function generatePracticePuzzle() {
    const useC = state.constructiveEnabled && ['GE', 'CC', 'DR'].includes(state.facetId) && Math.random() < 0.55;
    return Engine.generatePuzzle(state.facetId, {
      level: state.level,
      modality: state.modality,
      constructive: useC
    });
  }

  function isAssessmentMode() {
    return state.mode === 'pretest' || state.mode === 'posttest';
  }

  // --------------------------------------------------------------------------
  // Question Lifecycle
  // --------------------------------------------------------------------------
  function loadQuestion(puzzle) {
    state.currentPuzzle = puzzle;
    state.fadingStage = isAssessmentMode() ? 'autonomous' : getFacetFadingStage(puzzle.facet);
    // Blind orientation activates in Lessons 8-10, manual blind toggle, OR automatic autonomous fading in training!
    state.activeBlind = !isAssessmentMode() && (state.manualBlind || state.fadingStage === 'autonomous');

    state.orientationDone = !state.activeBlind;
    state.oriComp = null;
    state.oriOp = null;
    state.oriWasCorrect = null;

    state.solved = false;
    state.attempts = 0;
    state.eliminatedIndices = new Set();
    state.unlockedTier = 0;
    state.questionStartedAt = Date.now();
    state.lastElapsedMs = 0;

    state.geSelected = new Set();
    state.ccPlacements = {};
    state.ccSelectedTrayId = null;
    state.ccErrorSlots = new Set();
    state.drCurrentOrder = puzzle.initialOrder ? puzzle.initialOrder.slice() : [];
    state.drSelectedPos = null;

    state.ruleVerified = isAssessmentMode(); // no rule check in blind psychometric pre/post test
    state.ruleWasCorrect = null;

    // Reset UI sections
    els.retryBanner.classList.add('hidden');
    els.ruleVerifyBox.classList.add('hidden');
    els.feedbackBox.classList.add('hidden');
    els.feedbackBox.classList.remove('ok', 'warn', 'err');
    els.orientationFeedback.classList.add('hidden');
    els.orientationFeedback.classList.remove('ok', 'warn');

    renderSessionHeader();
    renderOrientationGate();
    renderPuzzleStage(puzzle);
    renderScaffoldPanel();
  }

  function renderSessionHeader() {
    const p = state.currentPuzzle;
    const f = p.meta;
    let modePill = '';
    let pct = 0;

    if (state.mode === 'pretest') {
      modePill = `前测基线 · 第 ${state.index + 1} / ${state.queue.length} 题`;
      pct = Math.round((state.index / state.queue.length) * 100);
    } else if (state.mode === 'posttest') {
      modePill = `后测迁移 · 第 ${state.index + 1} / ${state.queue.length} 题`;
      pct = Math.round((state.index / state.queue.length) * 100);
    } else if (state.mode === 'lesson') {
      modePill = `第 ${state.lessonId} 课 · 第 ${state.index + 1} / ${state.queue.length} 题`;
      pct = Math.round((state.index / state.queue.length) * 100);
    } else {
      modePill = `专项实验 · 第 ${state.index + 1} 题`;
      pct = Math.min(100, ((state.index % 10) + 1) * 10);
    }

    els.progressFill.style.width = `${pct}%`;

    const hideFacet = isAssessmentMode() || (state.activeBlind && !state.orientationDone && !state.solved);
    const facetPill = hideFacet
      ? `<span class="pill blind">🔒 盲题型 · 自主识别中</span>`
      : `<span class="pill ${f.color}">${f.id} ${f.name} · ${f.formula}</span>`;

    const fm = FADING_META[state.fadingStage];
    const fadingPill = isAssessmentMode()
      ? `<span class="pill">无提示标准测验</span>`
      : `<span class="pill">渐隐阶段：${fm.label}</span>`;

    els.sessionMetaPills.innerHTML = `
      <span class="pill">${modePill}</span>
      ${facetPill}
      <span class="pill">L${p.level} · ${MODALITY_LABELS[p.modality] || p.modality}${p.constructive ? ' · 建构题' : ''}</span>
      ${fadingPill}
    `;
  }

  // --------------------------------------------------------------------------
  // Step 1: Blind Strategy Orientation Gate
  // --------------------------------------------------------------------------
  function renderOrientationGate() {
    if (!state.activeBlind) {
      els.orientationGate.classList.add('hidden');
      els.answerInteractionArea.classList.remove('is-locked');
      return;
    }
    els.orientationGate.classList.remove('hidden');
    els.orientationGate.querySelectorAll('.ori-btn').forEach(btn => {
      btn.disabled = state.orientationDone;
      const isCompMatch = btn.dataset.oriComp && btn.dataset.oriComp === state.oriComp;
      const isOpMatch = btn.dataset.oriOp && btn.dataset.oriOp === state.oriOp;
      btn.classList.toggle('selected', Boolean(isCompMatch || isOpMatch));
    });
    els.confirmOrientationBtn.classList.toggle('hidden', state.orientationDone);
    els.confirmOrientationBtn.disabled = !(state.oriComp && state.oriOp);

    // Keep stimuli visible so the learner can inspect cards while classifying, but lock answering until confirmed!
    els.answerInteractionArea.classList.toggle('is-locked', !state.orientationDone);
  }

  function confirmOrientation() {
    if (!state.oriComp || !state.oriOp || state.orientationDone) return;
    const f = state.currentPuzzle.meta;
    const compOk = state.oriComp === f.component;
    const opOk = state.oriOp === f.operation;
    state.orientationDone = true;
    state.oriWasCorrect = compOk && opOk;

    profile.orientationTotal += 1;
    if (state.oriWasCorrect) profile.orientationOk += 1;
    saveProfile(profile);

    els.orientationFeedback.classList.remove('hidden', 'ok', 'warn');
    if (state.oriWasCorrect) {
      els.orientationFeedback.classList.add('ok');
      els.orientationFeedback.textContent = `✓ 策略定向精准！本题正是「${f.id} ${f.name}（${f.componentLabel} × ${f.operationLabel}）」，请按此策略作答。`;
    } else {
      els.orientationFeedback.classList.add('warn');
      els.orientationFeedback.textContent = `💡 策略校准：本题实际考察「${f.id} ${f.name}（${f.componentLabel} × ${f.operationLabel}）」。先切换视角，再开始作答！`;
    }

    renderSessionHeader();
    renderOrientationGate();
  }

  // --------------------------------------------------------------------------
  // Render Stimulus & Answer / Constructive Controls
  // --------------------------------------------------------------------------
  function renderPuzzleStage(puzzle) {
    els.puzzlePrompt.textContent = puzzle.prompt;
    els.constructiveActions.classList.add('hidden');

    if (puzzle.layout === 'refs-to-options') {
      els.stimulusStage.classList.remove('hidden');
      els.stimulusStage.innerHTML = `
        <div class="stage-label">样例区（寻找共同本质属性）</div>
        <div class="refs-row">${puzzle.refs.map(r => `<div class="stim-box">${SVG.renderStimulus(r)}</div>`).join('')}</div>
      `;
      els.optionsTitle.textContent = '从下方 4 项中选出唯一符合该共同属性的一项：';
      renderStandardOptions(puzzle);
    } else if (puzzle.layout === 'grid') {
      els.stimulusStage.classList.remove('hidden');
      const hasHeaders = Boolean(puzzle.rowHeaders && puzzle.colHeaders);
      let cellsHtml = '';
      if (hasHeaders) {
        cellsHtml += `<div class="matrix-corner">行 \\ 列</div>`;
        puzzle.colHeaders.forEach(ch => { cellsHtml += `<div class="matrix-header">${SVG.escapeHtml(ch)}</div>`; });
      }
      puzzle.grid.forEach((row, r) => {
        if (hasHeaders) cellsHtml += `<div class="matrix-header">${SVG.escapeHtml(puzzle.rowHeaders[r])}</div>`;
        row.forEach(cell => {
          cellsHtml += cell === null
            ? `<div class="stim-box is-missing">?</div>`
            : `<div class="stim-box">${SVG.renderStimulus(cell)}</div>`;
        });
      });
      els.stimulusStage.innerHTML = `
        <div class="stage-label">${puzzle.facet === 'CC' ? '交叉分类矩阵' : '系统建构矩阵'}（推导出「?」处元素）</div>
        <div class="matrix-table size-${puzzle.gridSize} ${hasHeaders ? 'has-headers' : ''}">${cellsHtml}</div>
      `;
      els.optionsTitle.textContent = '请选择应填入「?」处的唯一正确项：';
      renderStandardOptions(puzzle);
    } else if (puzzle.layout === 'series') {
      els.stimulusStage.classList.remove('hidden');
      const seqHtml = puzzle.sequence.map(item => `<div class="stim-box">${SVG.renderStimulus(item)}</div><span class="series-arrow">→</span>`).join('');
      els.stimulusStage.innerHTML = `
        <div class="stage-label">有序序列（识别相邻项之间的连续变化关系）</div>
        <div class="series-row">${seqHtml}<div class="stim-box is-missing">?</div></div>
      `;
      els.optionsTitle.textContent = '请选择延续该规律的下一项：';
      renderStandardOptions(puzzle);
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
          <span class="analogy-sep">::</span>
          <div class="analogy-group">
            <div class="stim-box">${SVG.renderStimulus(puzzle.analogy.c)}</div>
            <span class="series-arrow">→</span>
            <div class="stim-box is-missing">?</div>
          </div>
        </div>
      `;
      els.optionsTitle.textContent = '请选择使第二组满足相同变化关系的选项：';
      renderStandardOptions(puzzle);
    } else if (puzzle.layout === 'odd-one-out') {
      els.stimulusStage.classList.add('hidden');
      els.optionsTitle.textContent = '直接点选下方唯一不符合规律的那 1 项：';
      renderStandardOptions(puzzle);
    } else if (puzzle.layout === 'disturbed-series') {
      els.stimulusStage.classList.add('hidden');
      els.optionsTitle.textContent = '下列 5 项从左到右排列，请点选破坏递变规律的那 1 项：';
      renderStandardOptions(puzzle);
    } else if (puzzle.layout === 'ge-classify') {
      els.stimulusStage.classList.add('hidden');
      renderGEClassifyUI(puzzle);
    } else if (puzzle.layout === 'cc-construct') {
      els.stimulusStage.classList.remove('hidden');
      renderCCConstructUI(puzzle);
    } else if (puzzle.layout === 'dr-reorder') {
      els.stimulusStage.classList.add('hidden');
      renderDRReorderUI(puzzle);
    }
  }

  function renderStandardOptions(puzzle) {
    const isPairs = puzzle.options[0] && puzzle.options[0].kind === 'pair';
    const isFive = puzzle.options.length === 5;
    els.optionsGrid.className = 'options-grid' + (isPairs ? ' cols-2' : (isFive ? ' cols-5' : ''));

    els.optionsGrid.innerHTML = puzzle.options.map((opt, idx) => {
      const isElim = state.eliminatedIndices.has(idx);
      return `
        <button type="button" class="option-btn ${isElim ? 'is-eliminated' : ''}" data-idx="${idx}" ${isElim || state.solved ? 'disabled' : ''}>
          <span class="opt-key">${idx + 1}</span>
          ${SVG.renderStimulus(opt)}
        </button>
      `;
    }).join('');

    els.optionsGrid.querySelectorAll('.option-btn').forEach(btn => {
      btn.addEventListener('click', () => handleStandardChoice(Number(btn.dataset.idx)));
    });
  }

  // --- Constructive 1: GE Class Formation (pick 3 of 5) ---
  function renderGEClassifyUI(puzzle) {
    els.optionsTitle.textContent = '请点选恰好 3 张属于同一类别的卡片（再次点击可取消选中）：';
    els.optionsGrid.className = 'options-grid cols-5';
    els.optionsGrid.innerHTML = puzzle.options.map((opt, idx) => {
      const sel = state.geSelected.has(idx);
      const cls = state.solved
        ? (puzzle.correctIndices.includes(idx) ? 'is-correct' : 'is-dim')
        : (sel ? 'is-selected' : '');
      return `
        <button type="button" class="option-btn ${cls}" data-ge-idx="${idx}" ${state.solved ? 'disabled' : ''}>
          <span class="opt-key">${idx + 1}</span>
          ${SVG.renderStimulus(opt)}
        </button>
      `;
    }).join('');

    els.optionsGrid.querySelectorAll('[data-ge-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        const i = Number(btn.dataset.geIdx);
        if (state.geSelected.has(i)) state.geSelected.delete(i);
        else if (state.geSelected.size < puzzle.requiredCount) state.geSelected.add(i);
        renderGEClassifyUI(puzzle);
      });
    });

    els.constructiveActions.classList.remove('hidden');
    els.constructiveStatus.textContent = `已选 ${state.geSelected.size} / ${puzzle.requiredCount} 张同类卡`;
    els.submitConstructiveBtn.disabled = state.solved || state.geSelected.size !== puzzle.requiredCount;
    els.resetConstructiveBtn.disabled = state.solved;
  }

  // --- Constructive 2: CC 2x2 Cross-Classification Placement (Click OR Drag&Drop) ---
  function renderCCConstructUI(puzzle) {
    const usedIds = new Set(Object.values(state.ccPlacements));
    const cardById = {};
    puzzle.tray.forEach(c => { cardById[c.id] = c.item; });

    let cellsHtml = `<div class="matrix-corner">行 \\ 列</div>`;
    puzzle.colHeaders.forEach(ch => { cellsHtml += `<div class="matrix-header">${SVG.escapeHtml(ch)}</div>`; });

    puzzle.grid.forEach((row, r) => {
      cellsHtml += `<div class="matrix-header">${SVG.escapeHtml(puzzle.rowHeaders[r])}</div>`;
      row.forEach((cell, c) => {
        if (cell !== null) {
          cellsHtml += `<div class="stim-box">${SVG.renderStimulus(cell)}</div>`;
        } else {
          const key = `${r}-${c}`;
          const placedId = state.ccPlacements[key];
          const isErr = state.ccErrorSlots.has(key);
          const isOk = state.solved;
          const isTarget = !state.solved && state.ccSelectedTrayId !== null;
          cellsHtml += `
            <div class="cc-slot ${placedId ? 'has-card' : ''} ${isTarget ? 'slot-target' : ''} ${isErr ? 'slot-error' : ''} ${isOk ? 'slot-ok' : ''}" data-slot="${key}">
              ${placedId ? SVG.renderStimulus(cardById[placedId]) : '<span class="cc-slot-placeholder">点此放入<br/>或拖入</span>'}
            </div>
          `;
        }
      });
    });

    els.stimulusStage.innerHTML = `
      <div class="stage-label">2×2 交叉分类建构表（点击下方备选卡再点空位，或直接拖拽；点击已填格可撤回）</div>
      <div class="matrix-table size-2 has-headers">${cellsHtml}</div>
    `;

    // Bind slot click & dragover/drop
    els.stimulusStage.querySelectorAll('.cc-slot').forEach(slotEl => {
      const key = slotEl.dataset.slot;
      slotEl.addEventListener('click', () => {
        if (state.solved) return;
        state.ccErrorSlots.delete(key);
        if (state.ccSelectedTrayId) {
          state.ccPlacements[key] = state.ccSelectedTrayId;
          state.ccSelectedTrayId = null;
          renderCCConstructUI(puzzle);
        } else if (state.ccPlacements[key]) {
          delete state.ccPlacements[key];
          renderCCConstructUI(puzzle);
        }
      });
      slotEl.addEventListener('dragover', e => { if (!state.solved) e.preventDefault(); });
      slotEl.addEventListener('drop', e => {
        if (state.solved) return;
        e.preventDefault();
        const cid = e.dataTransfer.getData('text/plain');
        if (cid && cardById[cid]) {
          // Remove from any previous slot
          Object.keys(state.ccPlacements).forEach(k => { if (state.ccPlacements[k] === cid) delete state.ccPlacements[k]; });
          state.ccPlacements[key] = cid;
          state.ccSelectedTrayId = null;
          state.ccErrorSlots.delete(key);
          renderCCConstructUI(puzzle);
        }
      });
    });

    els.optionsTitle.textContent = '备选卡片区（点击选中或拖拽到上方空格）：';
    els.optionsGrid.className = 'options-grid';
    els.optionsGrid.innerHTML = puzzle.tray.map((entry, idx) => {
      const isUsed = usedIds.has(entry.id);
      const isSel = state.ccSelectedTrayId === entry.id;
      return `
        <button type="button" class="option-btn ${isSel ? 'is-selected' : ''} ${isUsed ? 'is-dim' : ''}"
                data-tray-id="${entry.id}" draggable="${!isUsed && !state.solved}" ${isUsed || state.solved ? 'disabled' : ''}>
          <span class="opt-key">${idx + 1}</span>
          ${SVG.renderStimulus(entry.item)}
        </button>
      `;
    }).join('');

    els.optionsGrid.querySelectorAll('[data-tray-id]').forEach(btn => {
      const cid = btn.dataset.trayId;
      btn.addEventListener('click', () => {
        if (state.solved) return;
        state.ccSelectedTrayId = state.ccSelectedTrayId === cid ? null : cid;
        renderCCConstructUI(puzzle);
      });
      btn.addEventListener('dragstart', e => {
        e.dataTransfer.setData('text/plain', cid);
      });
    });

    const filledCount = Object.keys(state.ccPlacements).length;
    els.constructiveActions.classList.remove('hidden');
    els.constructiveStatus.textContent = `已填入 ${filledCount} / 3 个空位`;
    els.submitConstructiveBtn.disabled = state.solved || filledCount < 3;
    els.resetConstructiveBtn.disabled = state.solved;
  }

  // --- Constructive 3: DR Disturbed Series Swap/Reorder ---
  function renderDRReorderUI(puzzle) {
    els.optionsTitle.textContent = '两端第 1 项与第 5 项已固定；请依次点击中间需要互换位置的两张卡片，修复有序序列：';
    els.optionsGrid.className = 'options-grid cols-5';
    const anchors = new Set(puzzle.anchorIndices || [0, 4]);

    els.optionsGrid.innerHTML = state.drCurrentOrder.map((entry, idx) => {
      const isAnchor = anchors.has(idx);
      const isSel = state.drSelectedPos === idx;
      const cls = state.solved
        ? 'is-correct'
        : (isAnchor ? 'is-anchor' : (isSel ? 'is-selected' : ''));
      return `
        <button type="button" class="option-btn ${cls}" data-dr-pos="${idx}" ${isAnchor || state.solved ? 'disabled' : ''}>
          <span class="opt-key">${idx + 1}</span>
          ${SVG.renderStimulus(entry.item)}
          ${isAnchor ? '<span class="anchor-tag">端点固定</span>' : ''}
        </button>
      `;
    }).join('');

    els.optionsGrid.querySelectorAll('[data-dr-pos]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        const pos = Number(btn.dataset.drPos);
        if (anchors.has(pos)) return;
        if (state.drSelectedPos === null) {
          state.drSelectedPos = pos;
        } else if (state.drSelectedPos === pos) {
          state.drSelectedPos = null;
        } else {
          const a = state.drSelectedPos;
          [state.drCurrentOrder[a], state.drCurrentOrder[pos]] = [state.drCurrentOrder[pos], state.drCurrentOrder[a]];
          state.drSelectedPos = null;
        }
        renderDRReorderUI(puzzle);
      });
    });

    els.constructiveActions.classList.remove('hidden');
    els.constructiveStatus.textContent = state.drSelectedPos !== null
      ? `已选中第 ${state.drSelectedPos + 1} 项，请点击另一张中间卡片完成互换`
      : '点击任意两张中间卡片（2、3、4号）即可互换位置';
    els.submitConstructiveBtn.disabled = state.solved;
    els.resetConstructiveBtn.disabled = state.solved;
  }

  // --------------------------------------------------------------------------
  // Guided Discovery & Forced Self-Correction Handlers
  // --------------------------------------------------------------------------
  function handleStandardChoice(idx) {
    if (!state.orientationDone || state.solved || state.eliminatedIndices.has(idx)) return;
    const p = state.currentPuzzle;
    const isCorrect = idx === p.correctIndex;

    // Psychometric Pre-Test / Post-Test: single attempt, no hints, silent advance
    if (isAssessmentMode()) {
      state.solved = true;
      state.lastElapsedMs = Math.max(200, Date.now() - state.questionStartedAt);
      recordResult(isCorrect, null);
      advanceQuestion();
      return;
    }

    if (isCorrect) {
      onTrainingSolved(idx);
    } else {
      // GUIDED DISCOVERY: DO NOT REVEAL ANSWER! Eliminate wrong choice & trigger scaffold!
      state.attempts += 1;
      state.eliminatedIndices.add(idx);
      const nextTier = Math.min(2, Math.max(state.unlockedTier + 1, state.attempts));
      state.unlockedTier = nextTier;

      renderStandardOptions(p);
      renderScaffoldPanel();
      els.retryBanner.classList.remove('hidden');
      els.retryBanner.textContent = state.attempts === 1
        ? `🧭 第 ${idx + 1} 项不成立（已排除）。先别公布答案——我已为你自动展开右侧「层级 1 定向提示」，请重新比较后再选！`
        : `🔍 第 ${idx + 1} 项也不成立（已排除）。请切换到右侧「层级 2 逐维比较核对清单」，逐项核对排除干扰项，自己找出正解！`;
    }
  }

  function handleConstructiveSubmit() {
    if (!state.orientationDone || state.solved) return;
    const p = state.currentPuzzle;

    if (p.layout === 'ge-classify') {
      const chosen = Array.from(state.geSelected).sort((a, b) => a - b);
      const target = p.correctIndices.slice().sort((a, b) => a - b);
      const exact = chosen.length === target.length && chosen.every((v, i) => v === target[i]);
      if (exact) {
        onTrainingSolved(null);
      } else {
        state.attempts += 1;
        const overlap = chosen.filter(v => target.includes(v)).length;
        state.unlockedTier = Math.min(2, Math.max(state.unlockedTier + 1, state.attempts));
        renderScaffoldPanel();
        els.retryBanner.classList.remove('hidden');
        els.retryBanner.textContent = `🧭 尚未完全对齐：你选的 3 张卡里恰好有 ${overlap} 张属于目标类别，还有 ${3 - overlap} 张不合群。请参考右侧脚手架逐维统计，调整选择后再试！`;
      }
      return;
    }

    if (p.layout === 'cc-construct') {
      const wrongKeys = [];
      Object.keys(p.solutionMap).forEach(k => {
        if (state.ccPlacements[k] !== p.solutionMap[k]) wrongKeys.push(k);
      });
      if (wrongKeys.length === 0) {
        state.ccErrorSlots = new Set();
        onTrainingSolved(null);
      } else {
        state.attempts += 1;
        state.ccErrorSlots = new Set(wrongKeys);
        state.unlockedTier = Math.min(2, Math.max(state.unlockedTier + 1, state.attempts));
        renderCCConstructUI(p);
        renderScaffoldPanel();
        els.retryBanner.classList.remove('hidden');
        els.retryBanner.textContent = `🧭 有 ${wrongKeys.length} 个格子（红框标出）不同时满足所在行与所在列的属性。请点击红框格撤回并对照行列标题重新放入！`;
      }
      return;
    }

    if (p.layout === 'dr-reorder') {
      const currentIds = state.drCurrentOrder.map(x => x.id);
      const exact = currentIds.every((id, i) => id === p.targetIds[i]);
      if (exact) {
        onTrainingSolved(null);
      } else {
        state.attempts += 1;
        state.unlockedTier = Math.min(2, Math.max(state.unlockedTier + 1, state.attempts));
        renderScaffoldPanel();
        els.retryBanner.classList.remove('hidden');
        els.retryBanner.textContent = `🧭 相邻项之间的递变步长仍未完全统一！请对照第 1 项与第 5 项的端点趋势，重新检查中间三项并互换错位卡片。`;
      }
    }
  }

  function onTrainingSolved(chosenIdx) {
    state.solved = true;
    state.lastElapsedMs = Math.max(200, Date.now() - state.questionStartedAt);
    els.retryBanner.classList.add('hidden');

    const p = state.currentPuzzle;
    // Highlight final state cleanly
    if (p.layout === 'ge-classify') renderGEClassifyUI(p);
    else if (p.layout === 'cc-construct') renderCCConstructUI(p);
    else if (p.layout === 'dr-reorder') renderDRReorderUI(p);
    else {
      els.optionsGrid.querySelectorAll('.option-btn').forEach(btn => {
        const bi = Number(btn.dataset.idx);
        btn.disabled = true;
        if (bi === p.correctIndex) btn.classList.add('is-correct');
        else if (!state.eliminatedIndices.has(bi)) btn.classList.add('is-dim');
      });
    }

    // Step 3: Trigger Rule Articulation Verification (anti-guessing!)
    renderRuleVerification(p);
  }

  // --------------------------------------------------------------------------
  // Step 3: Rule Articulation Verification
  // --------------------------------------------------------------------------
  function renderRuleVerification(puzzle) {
    const rv = puzzle.ruleVerification;
    els.ruleVerifyBox.classList.remove('hidden');
    els.ruleVerifyPrompt.textContent = state.attempts === 0
      ? `✓ 答案正确！${rv.prompt}`
      : `✓ 经过自我修正找到了正解！${rv.prompt}`;

    els.ruleChoices.innerHTML = rv.choices.map((text, idx) => `
      <button type="button" class="rule-choice-btn" data-rule-idx="${idx}">
        ${String.fromCharCode(65 + idx)}. ${SVG.escapeHtml(text)}
      </button>
    `).join('');

    els.ruleChoices.querySelectorAll('.rule-choice-btn').forEach(btn => {
      btn.addEventListener('click', () => handleRuleChoice(Number(btn.dataset.ruleIdx)));
    });
  }

  function handleRuleChoice(idx) {
    if (state.ruleVerified) return;
    state.ruleVerified = true;
    const p = state.currentPuzzle;
    const rv = p.ruleVerification;
    state.ruleWasCorrect = idx === rv.correctIndex;

    els.ruleChoices.querySelectorAll('.rule-choice-btn').forEach(btn => {
      const bi = Number(btn.dataset.ruleIdx);
      btn.disabled = true;
      if (bi === rv.correctIndex) btn.classList.add('is-correct');
      else if (bi === idx) btn.classList.add('is-wrong');
    });

    const firstTry = state.attempts === 0;
    recordResult(firstTry, state.ruleWasCorrect);

    // Show final modeling feedback
    els.feedbackBox.classList.remove('hidden', 'ok', 'warn', 'err');
    if (firstTry && state.ruleWasCorrect) {
      els.feedbackBox.classList.add('ok');
      els.feedbackStatus.textContent = '★ 真掌握（首次命中 + 规则准确外显）';
    } else if (!firstTry && state.ruleWasCorrect) {
      els.feedbackBox.classList.add('ok');
      els.feedbackStatus.textContent = `✓ 自纠成功（${state.attempts} 次纠偏后掌握核心规则）`;
    } else {
      els.feedbackBox.classList.add('warn');
      els.feedbackStatus.textContent = '⚠ 答案命中但规则偏差（警惕直觉盲猜，请精读下方示范）';
    }

    els.feedbackTime.textContent = `用时 ${(state.lastElapsedMs / 1000).toFixed(1)}s · 提示层级 ${state.unlockedTier}`;
    els.feedbackRule.textContent = p.scaffolds.tier3;

    if (state.mode !== 'practice' && state.index === state.queue.length - 1) {
      els.nextQuestionBtn.textContent = '完成并查看诊断报告 →';
    } else {
      els.nextQuestionBtn.textContent = '下一题 →';
    }

    renderScaffoldPanel();
  }

  // --------------------------------------------------------------------------
  // Adaptive Fading Scaffold Panel
  // --------------------------------------------------------------------------
  function renderScaffoldPanel() {
    const p = state.currentPuzzle;

    if (isAssessmentMode()) {
      els.coachModeBadge.textContent = state.mode === 'pretest' ? '前测盲评' : '后测盲评';
      els.coachIntro.textContent = '标准心理测评阶段：全程隐藏题型标签与脚手架，每题单次作答后直接进入下一题。';
      els.scaffoldTiers.innerHTML = `
        <div class="tier-block">
          <div class="tier-head"><span>🔒 测评进行中</span></div>
          <div class="tier-body">请自主判断「属性 vs 关系」与「求同 / 求异 / 整合」，独立完成全部 12 题后查看六维报告。</div>
        </div>
      `;
      return;
    }

    const fm = FADING_META[state.fadingStage];
    els.coachModeBadge.textContent = fm.label;
    els.coachIntro.textContent = fm.desc;

    // Fading rules:
    // - full: Tier 1 & Tier 2 manually unlockable anytime
    // - partial: Tier 1 locked unless 1 error; Tier 2 manually unlockable
    // - autonomous: both locked until errors (1st error unlocks T1, 2nd unlocks T2)
    const canUnlockT1 = !state.solved && (state.fadingStage === 'full' || state.attempts >= 1);
    const canUnlockT2 = !state.solved && (state.fadingStage !== 'autonomous' || state.attempts >= 2);

    const t1Open = state.unlockedTier >= 1;
    const t2Open = state.unlockedTier >= 2;
    const t3Open = state.ruleVerified;

    const checklistHtml = p.scaffolds.tier2.map((item, i) => `
      <li><label><input type="checkbox" data-chk="${i}" /><span>${SVG.escapeHtml(item)}</span></label></li>
    `).join('');

    els.scaffoldTiers.innerHTML = `
      <div class="tier-block ${t1Open ? 'unlocked' : ''}">
        <div class="tier-head">
          <span>层级 1 · 认知定向</span>
          ${t1Open
            ? '<span style="color:var(--indigo);font-size:11px;">已展开</span>'
            : (canUnlockT1 ? '<button type="button" class="btn btn-outline btn-sm" data-unlock="1">解锁提示</button>' : '<span style="font-size:11px;color:var(--ink-muted);">已渐隐（错后介入）</span>')}
        </div>
        ${t1Open ? `<div class="tier-body">${SVG.escapeHtml(p.scaffolds.tier1)}</div>` : ''}
      </div>

      <div class="tier-block ${t2Open ? 'unlocked' : ''}">
        <div class="tier-head">
          <span>层级 2 · 分析式逐维核对表</span>
          ${t2Open
            ? '<span style="color:var(--teal);font-size:11px;">已展开</span>'
            : (canUnlockT2 ? '<button type="button" class="btn btn-outline btn-sm" data-unlock="2">开启清单</button>' : '<span style="font-size:11px;color:var(--ink-muted);">已渐隐（2错介入）</span>')}
        </div>
        ${t2Open ? `<div class="tier-body"><ul class="checklist-ul">${checklistHtml}</ul></div>` : ''}
      </div>

      <div class="tier-block ${t3Open ? 'unlocked' : ''}">
        <div class="tier-head">
          <span>层级 3 · 规则示范（Modeling）</span>
          ${t3Open ? '<span style="color:var(--amber);font-size:11px;">已呈现</span>' : '<span style="font-size:11px;color:var(--ink-muted);">完成规则核对后呈现</span>'}
        </div>
        ${t3Open ? `<div class="tier-body">${SVG.escapeHtml(p.scaffolds.tier3)}</div>` : ''}
      </div>
    `;

    els.scaffoldTiers.querySelectorAll('[data-unlock]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tier = Number(btn.dataset.unlock);
        if (!state.solved && tier > state.unlockedTier) {
          state.unlockedTier = tier;
          renderScaffoldPanel();
        }
      });
    });
  }

  // --------------------------------------------------------------------------
  // Recording & Advancing
  // --------------------------------------------------------------------------
  function recordResult(firstTryCorrect, ruleCorrect) {
    const p = state.currentPuzzle;
    const rec = {
      facet: p.facet,
      level: p.level,
      modality: p.modality,
      constructive: Boolean(p.constructive),
      firstTryCorrect: Boolean(firstTryCorrect),
      attempts: state.attempts,
      ruleCorrect: ruleCorrect === null ? null : Boolean(ruleCorrect),
      orientationCorrect: state.oriWasCorrect,
      hintsUsed: state.unlockedTier,
      elapsedMs: state.lastElapsedMs
    };
    state.results.push(rec);

    // Update persistent profile (training items update Adaptive Fading rolling window!)
    if (!isAssessmentMode()) {
      profile.totalAnswered += 1;
      if (rec.firstTryCorrect) profile.totalFirstTry += 1;
      if (rec.ruleCorrect !== null) {
        profile.totalRuleChecks += 1;
        if (rec.ruleCorrect) profile.totalRuleOk += 1;
      }
      const pf = profile.facets[p.facet];
      pf.total += 1;
      if (rec.firstTryCorrect) pf.firstTryCorrect += 1;
      if (rec.ruleCorrect !== null) {
        pf.ruleTotal += 1;
        if (rec.ruleCorrect) pf.ruleCorrect += 1;
      }
      if (rec.hintsUsed > 0) pf.hintsUsed += 1;
      pf.recent.push({ firstTry: rec.firstTryCorrect, ruleOk: Boolean(rec.ruleCorrect) });
      if (pf.recent.length > 8) pf.recent = pf.recent.slice(-8);
      saveProfile(profile);
    }
  }

  function advanceQuestion() {
    if (!state.solved || !state.ruleVerified) return;
    if (state.mode === 'practice') {
      state.index += 1;
      loadQuestion(generatePracticePuzzle());
    } else if (state.index < state.queue.length - 1) {
      state.index += 1;
      loadQuestion(state.queue[state.index]);
    } else {
      finishSession();
    }
  }

  function finishSession() {
    const res = state.results;
    const total = res.length || 1;
    const firstTryCnt = res.filter(r => r.firstTryCorrect).length;
    const firstTryPct = Math.round((firstTryCnt / total) * 100);
    const ruleItems = res.filter(r => r.ruleCorrect !== null);
    const rulePct = ruleItems.length ? Math.round((ruleItems.filter(r => r.ruleCorrect).length / ruleItems.length) * 100) : null;
    const avgSec = Number((res.reduce((s, r) => s + r.elapsedMs, 0) / total / 1000).toFixed(1));

    const facetScores = {};
    Engine.FACET_ORDER.forEach(fid => {
      const sub = res.filter(r => r.facet === fid);
      facetScores[fid] = sub.length ? Math.round((sub.filter(r => r.firstTryCorrect).length / sub.length) * 100) : null;
    });

    if (state.mode === 'pretest') {
      profile.pretest = { date: new Date().toISOString(), acc: firstTryPct, avgSec, facetScores };
    } else if (state.mode === 'posttest') {
      profile.posttest = { date: new Date().toISOString(), acc: firstTryPct, avgSec, facetScores };
    } else if (state.mode === 'lesson') {
      profile.completedLessons[String(state.lessonId)] = {
        date: new Date().toISOString(),
        firstTryPct,
        rulePct: rulePct === null ? 0 : rulePct,
        avgSec
      };
    }

    profile.sessions.unshift({
      date: new Date().toISOString(),
      mode: state.mode,
      lessonId: state.lessonId,
      total,
      firstTryPct,
      rulePct,
      avgSec
    });
    profile.sessions = profile.sessions.slice(0, 40);
    saveProfile(profile);

    renderSummaryView(facetScores, firstTryPct, rulePct, avgSec);
    switchView('summary');
  }

  // --------------------------------------------------------------------------
  // Dual-Polygon SVG Radar Chart (Supports Single or Pre vs Post Overlay!)
  // --------------------------------------------------------------------------
  function renderRadarSvg(primaryMap, baselineMap = null) {
    const cx = 170, cy = 158, maxR = 104;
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
      const [lx, ly] = pt(i, 125);
      const f = Engine.FACETS[fid];
      const val = primaryMap[fid];
      const valStr = val === null || val === undefined ? '—' : `${Math.round(val)}%`;
      return `
        <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#CBD5E1" stroke-width="1.2" />
        <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#18202C">${f.id} ${f.name}</text>
        <text x="${lx.toFixed(1)}" y="${(ly + 12).toFixed(1)}" text-anchor="middle" font-size="10.8" font-weight="700" fill="#364FC7">${valStr}</text>
      `;
    }).join('');

    let baselineSvg = '';
    if (baselineMap) {
      const bPts = order.map((fid, i) => pt(i, Math.max(5, baselineMap[fid] || 0)));
      const bPoly = bPts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      baselineSvg = `<polygon points="${bPoly}" fill="rgba(100, 116, 139, 0.14)" stroke="#64748B" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round" />`;
    }

    const pPts = order.map((fid, i) => pt(i, Math.max(5, primaryMap[fid] || 0)));
    const pPoly = pPts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const dots = pPts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="#364FC7" stroke="#FFFFFF" stroke-width="1.6" />`).join('');

    return `
      <svg viewBox="0 0 340 315" class="radar-svg" role="img" aria-label="六维归纳推理雷达图">
        ${rings}
        ${spokes}
        ${baselineSvg}
        <polygon points="${pPoly}" fill="rgba(54, 79, 199, 0.20)" stroke="#364FC7" stroke-width="2.4" stroke-linejoin="round" />
        ${dots}
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // Summary View
  // --------------------------------------------------------------------------
  function renderSummaryView(facetScores, firstTryPct, rulePct, avgSec) {
    const res = state.results;
    const isPostWithPre = state.mode === 'posttest' && profile.pretest;

    if (state.mode === 'pretest') {
      els.summaryTitle.textContent = '实验前测基线报告（Pre-Test）';
      els.summarySubtitle.textContent = '12 题无提示盲测已完成，已保存为后续迁移增益对照基线。';
      els.summaryNextActionBtn.textContent = '进入第 1 课干预训练 →';
      els.summaryNextActionBtn.onclick = () => startLesson(1);
    } else if (state.mode === 'posttest') {
      els.summaryTitle.textContent = '实验后测迁移增益报告（Post-Test）';
      els.summarySubtitle.textContent = isPostWithPre
        ? `较前测总体变化：${firstTryPct - profile.pretest.acc >= 0 ? '+' : ''}${firstTryPct - profile.pretest.acc}%（前测 ${profile.pretest.acc}% → 后测 ${firstTryPct}%）`
        : '12 题无提示平行后测已完成。';
      els.summaryNextActionBtn.textContent = '查看完整成长档案 →';
      els.summaryNextActionBtn.onclick = () => switchView('profile');
    } else {
      const lesson = Engine.CURRICULUM.find(l => l.id === state.lessonId);
      els.summaryTitle.textContent = `已完成 ${lesson.title}`;
      els.summarySubtitle.textContent = `${lesson.stageLabel} · 12 题引导自纠 + 规则外显化全部达标`;
      if (state.lessonId < 10) {
        els.summaryNextActionBtn.textContent = `继续第 ${state.lessonId + 1} 课 →`;
        els.summaryNextActionBtn.onclick = () => startLesson(state.lessonId + 1);
      } else {
        els.summaryNextActionBtn.textContent = '开始 12 题后测迁移检验 →';
        els.summaryNextActionBtn.onclick = () => startAssessment('posttest');
      }
    }

    const oriItems = res.filter(r => r.orientationCorrect !== null);
    const oriPct = oriItems.length ? Math.round((oriItems.filter(r => r.orientationCorrect).length / oriItems.length) * 100) : null;
    const indepPct = Math.round((res.filter(r => r.hintsUsed === 0).length / res.length) * 100);

    els.summaryKpis.innerHTML = `
      <div class="kpi-box">
        <div class="kpi-label">${isAssessmentMode() ? '盲测总正确率' : '首次独立命中率'}</div>
        <div class="kpi-value">${firstTryPct}%</div>
        <div class="kpi-sub">${isPostWithPre ? `前测 ${profile.pretest.acc}%（Δ ${firstTryPct - profile.pretest.acc >= 0 ? '+' : ''}${firstTryPct - profile.pretest.acc}%）` : '不靠试错一次命中'}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">${rulePct !== null ? '规则外显准确率' : '平均单题用时'}</div>
        <div class="kpi-value">${rulePct !== null ? `${rulePct}%` : `${avgSec}s`}</div>
        <div class="kpi-sub">${rulePct !== null ? '答对且能精准指认底层规律' : '无提示稳定思考节奏'}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">${oriPct !== null ? '盲题型定向准确率' : '无提示独立率'}</div>
        <div class="kpi-value">${oriPct !== null ? `${oriPct}%` : `${indepPct}%`}</div>
        <div class="kpi-sub">${oriPct !== null ? '自主识别属性/关系与操作' : '未触发脚手架比例'}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">平均单题用时</div>
        <div class="kpi-value">${avgSec}s</div>
        <div class="kpi-sub">严谨分析优先于抢答</div>
      </div>
    `;

    // Fill missing facets with cumulative scores for cleaner radar in partial-facet lessons
    const plotScores = {};
    Engine.FACET_ORDER.forEach(fid => {
      if (facetScores[fid] !== null) plotScores[fid] = facetScores[fid];
      else {
        const pf = profile.facets[fid];
        plotScores[fid] = pf && pf.total > 0 ? Math.round((pf.firstTryCorrect / pf.total) * 100) : 0;
      }
    });

    els.summaryRadarTitle.textContent = isPostWithPre ? '前测（灰虚线）vs 后测（蓝实线）雷达对照' : '六维归纳推理雷达图';
    els.summaryRadar.innerHTML = renderRadarSvg(plotScores, isPostWithPre ? profile.pretest.facetScores : null);

    // Bars
    const presentFacets = Engine.FACET_ORDER.filter(fid => facetScores[fid] !== null);
    els.summaryBars.innerHTML = presentFacets.map(fid => {
      const f = Engine.FACETS[fid];
      const val = facetScores[fid];
      const deltaStr = isPostWithPre && profile.pretest.facetScores[fid] !== null
        ? `（较前测 ${val - profile.pretest.facetScores[fid] >= 0 ? '+' : ''}${val - profile.pretest.facetScores[fid]}%）`
        : '';
      return `
        <div class="bar-row">
          <div class="bar-row-top">
            <span>${f.id} ${f.name}（${f.formula}）</span>
            <span>${val}% ${deltaStr}</span>
          </div>
          <div class="bar-track"><div class="bar-fill ${f.color === 'teal' ? 'teal' : f.color === 'amber' ? 'amber' : ''}" style="width:${val}%"></div></div>
        </div>
      `;
    }).join('');

    let weakest = presentFacets[0] || 'GE';
    presentFacets.forEach(fid => { if (facetScores[fid] < facetScores[weakest]) weakest = fid; });
    const wf = Engine.FACETS[weakest];

    els.summaryAdvice.innerHTML = `
      <h4>实验诊断建议：重点关注「${wf.id} ${wf.name}（${wf.formula}）」</h4>
      <p>${wf.description} 当前该维度渐隐阶段为<strong>「${FADING_META[getFacetFadingStage(weakest)].label}」</strong>。</p>
    `;
  }

  // --------------------------------------------------------------------------
  // Profile & Pre/Post Comparison View
  // --------------------------------------------------------------------------
  function renderProfileView() {
    const doneLessons = Object.keys(profile.completedLessons).length;
    const firstAcc = profile.totalAnswered ? Math.round((profile.totalFirstTry / profile.totalAnswered) * 100) : 0;
    const ruleAcc = profile.totalRuleChecks ? Math.round((profile.totalRuleOk / profile.totalRuleChecks) * 100) : 0;
    const oriAcc = profile.orientationTotal ? Math.round((profile.orientationOk / profile.orientationTotal) * 100) : null;

    els.profileKpis.innerHTML = `
      <div class="kpi-box">
        <div class="kpi-label">120 题课程进度</div>
        <div class="kpi-value">${doneLessons} / 10</div>
        <div class="kpi-sub">累计训练 ${profile.totalAnswered} 题</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">首次独立命中率</div>
        <div class="kpi-value">${firstAcc}%</div>
        <div class="kpi-sub">规则外显准确率 ${ruleAcc}%</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">盲题型策略定向</div>
        <div class="kpi-value">${oriAcc !== null ? `${oriAcc}%` : '—'}</div>
        <div class="kpi-sub">自主判断属性/关系次数：${profile.orientationTotal}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">前后测迁移增益</div>
        <div class="kpi-value">${profile.pretest && profile.posttest ? `${profile.posttest.acc - profile.pretest.acc >= 0 ? '+' : ''}${profile.posttest.acc - profile.pretest.acc}%` : '待完成'}</div>
        <div class="kpi-sub">${profile.pretest ? `前测 ${profile.pretest.acc}%` : '未前测'} · ${profile.posttest ? `后测 ${profile.posttest.acc}%` : '未后测'}</div>
      </div>
    `;

    // Radar: if both pretest & posttest exist, overlay them! Otherwise show cumulative mastery (and pretest if exists)
    const cumScores = {};
    Engine.FACET_ORDER.forEach(fid => {
      const f = profile.facets[fid];
      cumScores[fid] = f.total > 0 ? Math.round((f.firstTryCorrect / f.total) * 100) : 0;
    });

    if (profile.pretest && profile.posttest) {
      els.profileRadar.innerHTML = renderRadarSvg(profile.posttest.facetScores, profile.pretest.facetScores);
      els.profileRadarLegend.innerHTML = `<span style="color:#64748B;">--- 灰虚线：前测基线 (${profile.pretest.acc}%)</span><span style="color:#364FC7;">━━ 蓝实线：后测迁移 (${profile.posttest.acc}%)</span>`;
    } else if (profile.pretest) {
      els.profileRadar.innerHTML = renderRadarSvg(cumScores, profile.pretest.facetScores);
      els.profileRadarLegend.innerHTML = `<span style="color:#64748B;">--- 灰虚线：前测基线 (${profile.pretest.acc}%)</span><span style="color:#364FC7;">━━ 蓝实线：累计训练表现</span>`;
    } else {
      els.profileRadar.innerHTML = renderRadarSvg(cumScores, null);
      els.profileRadarLegend.innerHTML = `<span style="color:#364FC7;">━━ 蓝实线：累计六维首次命中率</span>`;
    }

    // Fading status bars
    els.profileFadingBars.innerHTML = Engine.FACET_ORDER.map(fid => {
      const f = Engine.FACETS[fid];
      const st = profile.facets[fid];
      const stage = getFacetFadingStage(fid);
      const fm = FADING_META[stage];
      const rPct = st.ruleTotal > 0 ? Math.round((st.ruleCorrect / st.ruleTotal) * 100) : 0;
      const fillCls = stage === 'autonomous' ? 'ok' : (stage === 'partial' ? 'teal' : '');
      const widthVal = st.total > 0 ? Math.round((st.firstTryCorrect / st.total) * 100) : 0;
      return `
        <div class="bar-row">
          <div class="bar-row-top">
            <span>${f.id} ${f.name} · <strong style="color:var(--indigo);">[${fm.label}]</strong></span>
            <span>首答 ${widthVal}% · 规则 ${rPct}% (${st.total}题)</span>
          </div>
          <div class="bar-track"><div class="bar-fill ${fillCls}" style="width:${widthVal}%"></div></div>
        </div>
      `;
    }).join('');

    if (profile.sessions.length === 0) {
      els.profileHistory.innerHTML = `<p style="font-size:13px;color:var(--ink-muted);margin:0;">暂无已完成的课时或前后测记录。</p>`;
    } else {
      els.profileHistory.innerHTML = profile.sessions.map(s => {
        const dt = new Date(s.date).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
        const title = s.mode === 'pretest' ? '前测基线 (Pre-Test)'
                    : s.mode === 'posttest' ? '后测迁移 (Post-Test)'
                    : `第 ${s.lessonId} 课`;
        const ruleText = s.rulePct !== null && s.rulePct !== undefined ? ` · 规则 ${s.rulePct}%` : '';
        return `
          <div class="history-row">
            <strong>${dt} · ${title}</strong>
            <span>首答 <strong>${s.firstTryPct}%</strong>${ruleText} · 均时 ${s.avgSec}s</span>
          </div>
        `;
      }).join('');
    }
  }

  // --------------------------------------------------------------------------
  // Global Event Bindings & Keyboard Shortcuts
  // --------------------------------------------------------------------------
  els.navBtns.forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.view)));
  els.brandHomeBtn.addEventListener('click', () => switchView('home'));
  els.startPretestBtn.addEventListener('click', () => startAssessment('pretest'));
  els.startNextLessonBtn.addEventListener('click', () => startLesson(getNextLessonId()));
  els.startPosttestBtn.addEventListener('click', () => startAssessment('posttest'));
  els.exitSessionBtn.addEventListener('click', () => switchView('home'));
  els.summaryHomeBtn.addEventListener('click', () => switchView('home'));
  els.nextQuestionBtn.addEventListener('click', advanceQuestion);

  // Orientation gate buttons
  els.orientationGate.querySelectorAll('[data-ori-comp]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (state.orientationDone) return;
      state.oriComp = btn.dataset.oriComp;
      renderOrientationGate();
    });
  });
  els.orientationGate.querySelectorAll('[data-ori-op]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (state.orientationDone) return;
      state.oriOp = btn.dataset.oriOp;
      renderOrientationGate();
    });
  });
  els.confirmOrientationBtn.addEventListener('click', confirmOrientation);

  // Constructive action buttons
  els.submitConstructiveBtn.addEventListener('click', handleConstructiveSubmit);
  els.resetConstructiveBtn.addEventListener('click', () => {
    if (state.solved) return;
    const p = state.currentPuzzle;
    state.geSelected = new Set();
    state.ccPlacements = {};
    state.ccSelectedTrayId = null;
    state.ccErrorSlots = new Set();
    state.drCurrentOrder = p.initialOrder ? p.initialOrder.slice() : [];
    state.drSelectedPos = null;
    renderPuzzleStage(p);
  });

  // Export & Reset Profile
  els.exportProfileBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `klauer-experimental-protocol-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  els.resetProfileBtn.addEventListener('click', () => {
    if (window.confirm('确定要清空所有 10 课时进度、前后测基线及本地统计数据吗？')) {
      profile = defaultProfile();
      saveProfile(profile);
      renderProfileView();
      renderHomeDashboard();
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (state.view !== 'train') return;
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

    const p = state.currentPuzzle;
    if (!p) return;

    if (!state.orientationDone) {
      if (e.key === 'Enter' && state.oriComp && state.oriOp) {
        e.preventDefault();
        confirmOrientation();
      }
      return;
    }

    if (!state.solved) {
      if (!p.constructive) {
        const num = Number(e.key);
        if (num >= 1 && num <= p.options.length) handleStandardChoice(num - 1);
      }
      if ((e.key === 'h' || e.key === 'H') && !isAssessmentMode()) {
        const canT1 = state.fadingStage === 'full' || state.attempts >= 1;
        const canT2 = state.fadingStage !== 'autonomous' || state.attempts >= 2;
        if (state.unlockedTier === 0 && canT1) { state.unlockedTier = 1; renderScaffoldPanel(); }
        else if (state.unlockedTier === 1 && canT2) { state.unlockedTier = 2; renderScaffoldPanel(); }
      }
    } else if (state.solved && state.ruleVerified && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      advanceQuestion();
    }
  });

  // Boot
  renderHomeDashboard();
})();
