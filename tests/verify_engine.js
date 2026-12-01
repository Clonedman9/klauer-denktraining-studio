'use strict';

const assert = require('assert');
const SVG = require('../js/svg.js');
const Engine = require('../js/engine.js');

const FACETS = Engine.FACET_ORDER;
const LEVELS = [1, 2, 3];
const MODALITIES = ['figural', 'numeric', 'verbal', 'mixed'];

let totalGenerated = 0;

function verifyStimulus(s, ctx) {
  const html = SVG.renderStimulus(s);
  assert(typeof html === 'string' && html.length > 20, `${ctx}: empty rendered stimulus`);
  assert(!html.includes('undefined'), `${ctx}: 'undefined' in rendered HTML: ${html}`);
  assert(!html.includes('NaN'), `${ctx}: 'NaN' in rendered HTML: ${html}`);
}

function verifyPuzzle(p, ctx) {
  assert(p && typeof p === 'object', `${ctx}: puzzle missing`);
  assert(FACETS.includes(p.facet), `${ctx}: invalid facet ${p.facet}`);

  // 1. Scaffolds
  assert(p.scaffolds && p.scaffolds.tier1 && Array.isArray(p.scaffolds.tier2) && p.scaffolds.tier2.length > 0 && p.scaffolds.tier3, `${ctx}: incomplete scaffolds`);

  // 2. Rule articulation verification (required on EVERY puzzle!)
  assert(p.ruleVerification, `${ctx}: missing ruleVerification`);
  assert(Array.isArray(p.ruleVerification.choices) && p.ruleVerification.choices.length === 3, `${ctx}: ruleVerification must have 3 choices`);
  assert(Number.isInteger(p.ruleVerification.correctIndex) && p.ruleVerification.correctIndex >= 0 && p.ruleVerification.correctIndex < 3, `${ctx}: invalid ruleVerification.correctIndex`);
  const uniqueRules = new Set(p.ruleVerification.choices);
  assert.strictEqual(uniqueRules.size, 3, `${ctx}: duplicate ruleVerification choices: ${JSON.stringify(p.ruleVerification.choices)}`);

  // 3. Layout-specific strict checks
  if (p.layout === 'ge-classify') {
    assert.strictEqual(p.options.length, 5, `${ctx}: ge-classify must have 5 cards`);
    assert(Array.isArray(p.correctIndices) && p.correctIndices.length === 3, `${ctx}: ge-classify must have 3 correctIndices`);
    const sigs = new Set(p.options.map(o => JSON.stringify(o)));
    assert.strictEqual(sigs.size, 5, `${ctx}: ge-classify duplicate cards`);

    // Strictly verify ONLY 1 dimension has a 3-card shared class (no accidental ambiguous 3-card class!)
    const dims = ['shape', 'color', 'fill', 'count', 'inner'];
    let tripleDims = 0;
    for (const d of dims) {
      const freq = {};
      p.options.forEach(o => { freq[o[d]] = (freq[o[d]] || 0) + 1; });
      const maxFreq = Math.max(...Object.values(freq));
      // Ignore fixed unused dims where all 5 cards share default (e.g. count=1, inner='none' at L1)
      if (maxFreq === 3) tripleDims += 1;
    }
    assert.strictEqual(tripleDims, 1, `${ctx}: ge-classify must have EXACTLY 1 dimension with maxFreq===3, got ${tripleDims}`);
    p.options.forEach(o => verifyStimulus(o, ctx));
  } else if (p.layout === 'cc-construct') {
    assert.strictEqual(p.gridSize, 2, `${ctx}: cc-construct must be 2x2`);
    assert(Array.isArray(p.tray) && p.tray.length >= 3 && p.tray.length <= 4, `${ctx}: invalid tray length`);
    const trayMap = {};
    const traySigs = new Set();
    p.tray.forEach(entry => {
      trayMap[entry.id] = entry.item;
      traySigs.add(JSON.stringify(entry.item));
      verifyStimulus(entry.item, ctx);
    });
    assert.strictEqual(traySigs.size, p.tray.length, `${ctx}: duplicate cards in cc-construct tray`);
    for (const slotKey of ['0-1', '1-0', '1-1']) {
      assert(trayMap[p.solutionMap[slotKey]], `${ctx}: missing solution card for ${slotKey}`);
    }
    verifyStimulus(p.grid[0][0], ctx);
  } else if (p.layout === 'dr-reorder') {
    assert.strictEqual(p.initialOrder.length, 5, `${ctx}: dr-reorder must have 5 items`);
    assert.strictEqual(p.targetIds.length, 5, `${ctx}: dr-reorder targetIds must have 5 items`);
    assert.strictEqual(p.initialOrder[0].id, p.targetIds[0], `${ctx}: anchor 0 mismatch`);
    assert.strictEqual(p.initialOrder[4].id, p.targetIds[4], `${ctx}: anchor 4 mismatch`);
    let diffCount = 0;
    p.initialOrder.forEach((entry, idx) => {
      if (entry.id !== p.targetIds[idx]) diffCount += 1;
      verifyStimulus(entry.item, ctx);
    });
    assert.strictEqual(diffCount, 2, `${ctx}: dr-reorder must have exactly 2 swapped interior items, got ${diffCount}`);
  } else {
    // Standard single-choice layouts
    assert(Array.isArray(p.options) && (p.options.length === 4 || p.options.length === 5), `${ctx}: invalid options length`);
    assert(Number.isInteger(p.correctIndex) && p.correctIndex >= 0 && p.correctIndex < p.options.length, `${ctx}: invalid correctIndex`);
    const uniqueSigs = new Set(p.options.map(o => JSON.stringify(o)));
    assert.strictEqual(uniqueSigs.size, p.options.length, `${ctx}: duplicate options detected`);

    const allStimuli = [...p.options];
    if (p.refs) allStimuli.push(...p.refs);
    if (p.sequence) allStimuli.push(...p.sequence);
    if (p.analogy) allStimuli.push(p.analogy.a, p.analogy.b, p.analogy.c);
    if (p.grid) p.grid.forEach(row => row.forEach(c => { if (c !== null) allStimuli.push(c); }));
    allStimuli.forEach(s => verifyStimulus(s, ctx));

    if (p.facet === 'DI' && p.modality === 'figural') {
      const dims = ['shape', 'color', 'fill', 'count', 'inner'];
      let threeOne = 0;
      for (const d of dims) {
        const freq = {};
        p.options.forEach(o => { freq[o[d]] = (freq[o[d]] || 0) + 1; });
        const vals = Object.values(freq).sort((a, b) => a - b);
        if (vals.length === 2 && vals[0] === 1 && vals[1] === 3) threeOne += 1;
      }
      assert.strictEqual(threeOne, 1, `${ctx}: DI figural must have EXACTLY 1 dimension with 3+1 split, got ${threeOne}`);
    }
  }
}

console.log('Running Klauer v2.0 Experimental Protocol strict verification...');

// 1. Verify 10-Lesson × 12-Item = 120-Item Curriculum exact 6 × 20 balance!
assert.strictEqual(Engine.CURRICULUM.length, 10, 'Curriculum must have exactly 10 lessons');
const curriculumTotals = { GE: 0, DI: 0, CC: 0, RR: 0, DR: 0, SC: 0 };
for (const lesson of Engine.CURRICULUM) {
  const q = Engine.buildLessonQueue(lesson.id);
  assert.strictEqual(q.length, 12, `Lesson ${lesson.id} must have 12 items`);
  q.forEach((p, idx) => {
    verifyPuzzle(p, `Lesson${lesson.id}#${idx}`);
    curriculumTotals[p.facet] += 1;
    totalGenerated++;
  });
}
for (const f of FACETS) {
  assert.strictEqual(curriculumTotals[f], 20, `Curriculum facet ${f} must total 20 items, got ${curriculumTotals[f]}`);
}
console.log('✓ Curriculum verified: 10 lessons × 12 items = 120 items (exact 6 × 20 balance!)');

// 2. Verify Pre-Test & Post-Test parallel assessments (10 runs each)
for (const phase of ['pretest', 'posttest']) {
  for (let run = 0; run < 10; run++) {
    const q = Engine.buildAssessmentQueue(phase);
    assert.strictEqual(q.length, 12, `${phase} must have 12 items`);
    const counts = {};
    q.forEach((p, idx) => {
      assert(!p.constructive, `${phase} items must be standard single-attempt assessment items`);
      verifyPuzzle(p, `${phase}#${run}/${idx}`);
      counts[p.facet] = (counts[p.facet] || 0) + 1;
      totalGenerated++;
    });
    for (const f of FACETS) assert.strictEqual(counts[f], 2, `${phase} must have 2 items per facet ${f}`);
  }
}
console.log('✓ Pre-Test & Post-Test parallel assessments verified (20 full runs)');

// 3. Stress-test all 3 Constructive tasks (150 iterations each per level = 1,350 constructive puzzles)
for (const facet of ['GE', 'CC', 'DR']) {
  for (const level of LEVELS) {
    for (let i = 0; i < 150; i++) {
      const p = Engine.generatePuzzle(facet, { level, modality: 'figural', constructive: true });
      assert(p.constructive === true, `${facet}/L${level} constructive flag missing`);
      verifyPuzzle(p, `constructive/${facet}/L${level}#${i}`);
      totalGenerated++;
    }
  }
}
console.log('✓ All 3 Constructive task engines (GE 5-pick-3, CC 2x2 placement, DR 5-swap) verified (1,350 puzzles)');

// 4. Stress-test standard matrix across all 6 facets × 3 levels × 4 modalities (25 each = 1,800 puzzles)
for (const facet of FACETS) {
  for (const level of LEVELS) {
    for (const modality of MODALITIES) {
      for (let i = 0; i < 25; i++) {
        const p = Engine.generatePuzzle(facet, { level, modality, constructive: false });
        verifyPuzzle(p, `std/${facet}/${modality}/L${level}#${i}`);
        totalGenerated++;
      }
    }
  }
}

console.log(`PASS: Verified ${totalGenerated} puzzles + 120-item curriculum + pre/post assessments with 0 errors!`);
