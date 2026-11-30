'use strict';

const assert = require('assert');
const SVG = require('../js/svg.js');
const Engine = require('../js/engine.js');

const FACETS = Engine.FACET_ORDER;
const LEVELS = [1, 2, 3];
const MODALITIES = ['figural', 'numeric', 'verbal', 'mixed'];

let totalGenerated = 0;

function verifyPuzzle(p, ctx) {
  assert(p && typeof p === 'object', `${ctx}: puzzle missing`);
  assert(FACETS.includes(p.facet), `${ctx}: invalid facet ${p.facet}`);
  assert(Array.isArray(p.options) && (p.options.length === 4 || p.options.length === 5), `${ctx}: invalid options length ${p.options && p.options.length}`);
  assert(Number.isInteger(p.correctIndex) && p.correctIndex >= 0 && p.correctIndex < p.options.length, `${ctx}: invalid correctIndex ${p.correctIndex}`);

  // Ensure all options are distinct!
  const sigs = p.options.map(o => JSON.stringify(o));
  const uniqueSigs = new Set(sigs);
  assert.strictEqual(uniqueSigs.size, p.options.length, `${ctx}: duplicate options detected! ${JSON.stringify(p.options)}`);

  // Ensure scaffolds exist
  assert(p.scaffolds && p.scaffolds.tier1 && Array.isArray(p.scaffolds.tier2) && p.scaffolds.tier2.length > 0 && p.scaffolds.tier3, `${ctx}: incomplete scaffolds`);

  // Render every stimulus and verify no undefined / NaN leaks
  const allStimuli = [...p.options];
  if (p.refs) allStimuli.push(...p.refs);
  if (p.sequence) allStimuli.push(...p.sequence);
  if (p.analogy) allStimuli.push(p.analogy.a, p.analogy.b, p.analogy.c);
  if (p.grid) {
    p.grid.forEach(row => row.forEach(cell => { if (cell !== null) allStimuli.push(cell); }));
  }

  for (const s of allStimuli) {
    const html = SVG.renderStimulus(s);
    assert(typeof html === 'string' && html.length > 20, `${ctx}: empty rendered stimulus`);
    assert(!html.includes('undefined'), `${ctx}: 'undefined' found in rendered HTML: ${html}`);
    assert(!html.includes('NaN'), `${ctx}: 'NaN' found in rendered HTML: ${html}`);
  }

  // Facet-specific uniqueness sanity check for DI Figural:
  // Confirm no accidental 3+1 split exists on ANY non-target dimension!
  if (p.facet === 'DI' && p.modality === 'figural') {
    const dims = ['shape', 'color', 'fill', 'count', 'inner'];
    let threeOneCount = 0;
    for (const d of dims) {
      const freq = {};
      p.options.forEach(o => { freq[o[d]] = (freq[o[d]] || 0) + 1; });
      const vals = Object.values(freq).sort((a, b) => a - b);
      if (vals.length === 2 && vals[0] === 1 && vals[1] === 3) {
        threeOneCount += 1;
      }
    }
    assert.strictEqual(threeOneCount, 1, `${ctx}: DI figural must have EXACTLY 1 dimension with 3+1 split, got ${threeOneCount}`);
  }
}

console.log('Running Klauer Engine stress verification...');

// 1. Stress test 30 iterations per (facet x level x modality) = 6 * 3 * 4 * 30 = 2,160 puzzles!
for (const facet of FACETS) {
  for (const level of LEVELS) {
    for (const modality of MODALITIES) {
      for (let i = 0; i < 30; i++) {
        const p = Engine.generatePuzzle(facet, { level, modality });
        verifyPuzzle(p, `${facet}/${modality}/L${level}#${i}`);
        totalGenerated++;
      }
    }
  }
}

// 2. Test guided 12-item session builder across all levels
for (const level of LEVELS) {
  const session = Engine.buildGuidedSession(level, 'mixed');
  assert.strictEqual(session.length, 12, `Guided session L${level} must have 12 items`);
  const counts = {};
  session.forEach((p, idx) => {
    verifyPuzzle(p, `guided/L${level}#${idx}`);
    counts[p.facet] = (counts[p.facet] || 0) + 1;
    totalGenerated++;
  });
  for (const f of FACETS) {
    assert.strictEqual(counts[f], 2, `Guided session L${level} must include 2 items of ${f}`);
  }
}

console.log(`PASS: Verified ${totalGenerated} generated puzzles across all 6 facets, 3 levels, and all modalities with 0 errors!`);
