/* ==========================================================================
   Klauer Denktraining Studio — SVG Visual Primitives Renderer
   Clean, high-contrast, color-blind-friendly geometric & symbolic cards.
   Works both in Browser (window.KlauerSVG) and Node (module.exports).
   ========================================================================== */
(function (root) {
  'use strict';

  const PALETTE = {
    indigo: { stroke: '#364FC7', fill: '#4C6EF5', light: '#DBE4FF', label: '靛蓝色' },
    teal:   { stroke: '#0B7285', fill: '#15AABF', light: '#C5F6FA', label: '青绿色' },
    amber:  { stroke: '#D9480F', fill: '#F76707', light: '#FFE8CC', label: '琥珀橙' },
    rose:   { stroke: '#C2255C', fill: '#E64980', light: '#FFDEEB', label: '玫红色' },
    slate:  { stroke: '#343A40', fill: '#495057', light: '#E9ECEF', label: '墨灰色' }
  };

  const SHAPE_LABELS = {
    circle: '圆形',
    square: '正方形',
    triangle: '三角形',
    diamond: '菱形',
    hexagon: '六边形',
    arrow: '箭头',
    pentagon: '五边形'
  };

  const FILL_LABELS = {
    solid: '实心填充',
    outline: '空心描边',
    striped: '斜纹填充',
    tinted: '浅色填充'
  };

  const SIZE_LABELS = {
    sm: '小号',
    md: '中号',
    lg: '大号'
  };

  const INNER_LABELS = {
    none: '无中心标记',
    dot: '中心实心点',
    ring: '中心空心环',
    plus: '中心十字',
    cross: '中心叉号'
  };

  let uidCounter = 0;
  function nextUid(prefix) {
    uidCounter += 1;
    return `${prefix}_${uidCounter}`;
  }

  function shapePath(shape, r) {
    switch (shape) {
      case 'circle':
        return `<circle cx="0" cy="0" r="${r}" />`;
      case 'square':
        return `<rect x="${-r * 0.88}" y="${-r * 0.88}" width="${r * 1.76}" height="${r * 1.76}" rx="${Math.max(2, r * 0.14)}" />`;
      case 'triangle': {
        const h = r * 1.05;
        const w = r * 1.02;
        return `<polygon points="0,${-h} ${w},${h * 0.82} ${-w},${h * 0.82}" stroke-linejoin="round" />`;
      }
      case 'diamond': {
        const d = r * 1.08;
        return `<polygon points="0,${-d} ${d * 0.86},0 0,${d} ${-d * 0.86},0" stroke-linejoin="round" />`;
      }
      case 'pentagon': {
        const pts = [];
        for (let i = 0; i < 5; i++) {
          const a = (-90 + i * 72) * Math.PI / 180;
          pts.push(`${(Math.cos(a) * r * 1.02).toFixed(2)},${(Math.sin(a) * r * 1.02).toFixed(2)}`);
        }
        return `<polygon points="${pts.join(' ')}" stroke-linejoin="round" />`;
      }
      case 'hexagon': {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = (-90 + i * 60) * Math.PI / 180;
          pts.push(`${(Math.cos(a) * r * 1.04).toFixed(2)},${(Math.sin(a) * r * 1.04).toFixed(2)}`);
        }
        return `<polygon points="${pts.join(' ')}" stroke-linejoin="round" />`;
      }
      case 'arrow': {
        const s = r;
        const pts = [
          [0, -s * 1.05],
          [s * 0.88, -s * 0.08],
          [s * 0.36, -s * 0.08],
          [s * 0.36, s * 0.96],
          [-s * 0.36, s * 0.96],
          [-s * 0.36, -s * 0.08],
          [-s * 0.88, -s * 0.08]
        ].map(p => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ');
        return `<polygon points="${pts}" stroke-linejoin="round" />`;
      }
      default:
        return `<circle cx="0" cy="0" r="${r}" />`;
    }
  }

  function innerMark(inner, r, color, fillMode) {
    if (!inner || inner === 'none') return '';
    const ink = fillMode === 'solid' ? '#FFFFFF' : color.stroke;
    const mr = Math.max(3, r * 0.28);
    switch (inner) {
      case 'dot':
        return `<circle cx="0" cy="0" r="${mr.toFixed(1)}" fill="${ink}" />`;
      case 'ring':
        return `<circle cx="0" cy="0" r="${(mr * 1.15).toFixed(1)}" fill="none" stroke="${ink}" stroke-width="2.4" />`;
      case 'plus':
        return `<g stroke="${ink}" stroke-width="2.6" stroke-linecap="round">
          <line x1="${-mr * 1.2}" y1="0" x2="${mr * 1.2}" y2="0" />
          <line x1="0" y1="${-mr * 1.2}" x2="0" y2="${mr * 1.2}" />
        </g>`;
      case 'cross':
        return `<g stroke="${ink}" stroke-width="2.6" stroke-linecap="round">
          <line x1="${-mr}" y1="${-mr}" x2="${mr}" y2="${mr}" />
          <line x1="${mr}" y1="${-mr}" x2="${-mr}" y2="${mr}" />
        </g>`;
      default:
        return '';
    }
  }

  function positionsForCount(count) {
    switch (count) {
      case 1: return [[50, 50]];
      case 2: return [[31, 50], [69, 50]];
      case 3: return [[50, 30], [30, 68], [70, 68]];
      case 4: return [[31, 31], [69, 31], [31, 69], [69, 69]];
      default: return [[50, 50]];
    }
  }

  function renderGlyph(item) {
    const color = PALETTE[item.color] || PALETTE.indigo;
    const count = item.count || 1;
    const fillMode = item.fill || 'solid';
    const size = item.size || 'md';
    const angle = item.angle || 0;
    const shape = item.shape || 'circle';
    const inner = item.inner || 'none';
    const border = item.border || 'none';
    const orbit = typeof item.orbit === 'number' ? item.orbit : null; // 0..7 compass steps

    const baseR = count === 1
      ? (size === 'sm' ? 16 : size === 'lg' ? 31 : 24)
      : count === 2
        ? (size === 'sm' ? 12 : size === 'lg' ? 18 : 15)
        : (size === 'sm' ? 10 : size === 'lg' ? 15 : 13);

    const patId = nextUid('pat');
    let defs = '';
    let fillAttr = color.fill;
    if (fillMode === 'outline') {
      fillAttr = '#FFFFFF';
    } else if (fillMode === 'tinted') {
      fillAttr = color.light;
    } else if (fillMode === 'striped') {
      defs = `<defs>
        <pattern id="${patId}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#FFFFFF" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="${color.fill}" stroke-width="3.2" />
        </pattern>
      </defs>`;
      fillAttr = `url(#${patId})`;
    }

    let frame = '';
    if (border === 'solid') {
      frame = `<rect x="6" y="6" width="88" height="88" rx="12" fill="none" stroke="#94A3B8" stroke-width="2.2" />`;
    } else if (border === 'dashed') {
      frame = `<rect x="6" y="6" width="88" height="88" rx="12" fill="none" stroke="#64748B" stroke-width="2.2" stroke-dasharray="6 4" />`;
    } else if (border === 'double') {
      frame = `<rect x="5" y="5" width="90" height="90" rx="13" fill="none" stroke="#475569" stroke-width="2" />
               <rect x="10" y="10" width="80" height="80" rx="9" fill="none" stroke="#94A3B8" stroke-width="1.6" />`;
    }

    const coords = positionsForCount(count);
    const shapesSvg = coords.map(([cx, cy]) => {
      return `<g transform="translate(${cx},${cy}) rotate(${angle})">
        <g fill="${fillAttr}" stroke="${color.stroke}" stroke-width="2.8">
          ${shapePath(shape, baseR)}
        </g>
        ${innerMark(inner, baseR, color, fillMode)}
      </g>`;
    }).join('');

    let orbitSvg = '';
    if (orbit !== null) {
      const rad = ((orbit * 45) - 90) * Math.PI / 180;
      const ox = (50 + Math.cos(rad) * 39).toFixed(1);
      const oy = (50 + Math.sin(rad) * 39).toFixed(1);
      orbitSvg = `<circle cx="50" cy="50" r="39" fill="none" stroke="#E2E8F0" stroke-width="1.4" stroke-dasharray="3 3" />
                  <circle cx="${ox}" cy="${oy}" r="5.5" fill="#18202C" stroke="#FFFFFF" stroke-width="1.8" />`;
    }

    return `<svg viewBox="0 0 100 100" class="stimulus-svg" role="img" aria-label="${escapeAttr(item.alt || '图形刺激')}">
      ${defs}
      ${frame}
      ${orbitSvg}
      ${shapesSvg}
    </svg>`;
  }

  function renderBar(item) {
    // Classic Klauer Seriation: ordered bar/stick height + optional fill/color
    const color = PALETTE[item.color || 'indigo'];
    const level = item.level || 1; // 1..8
    const maxLevel = item.maxLevel || 7;
    const h = Math.round(14 + (level / maxLevel) * 68);
    const y = 88 - h;
    const w = item.width || 24;
    const x = Math.round((100 - w) / 2);
    const notches = item.showNotches
      ? Array.from({ length: level }, (_, i) => {
          const ny = 88 - Math.round(((i + 1) / (level + 1)) * h);
          return `<line x1="${x + 4}" y1="${ny}" x2="${x + w - 4}" y2="${ny}" stroke="#FFFFFF" stroke-width="1.8" opacity="0.85" />`;
        }).join('')
      : '';
    return `<svg viewBox="0 0 100 100" class="stimulus-svg" role="img" aria-label="高度为 ${level} 的柱条">
      <line x1="16" y1="88" x2="84" y2="88" stroke="#CBD5E1" stroke-width="2.5" stroke-linecap="round" />
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${color.fill}" stroke="${color.stroke}" stroke-width="2.4" />
      ${notches}
    </svg>`;
  }

  function renderClock(item) {
    // Dial with crisp directional hand(s) at 45-degree increments (step 0..7)
    const color = PALETTE[item.color || 'indigo'];
    const step = ((item.step % 8) + 8) % 8;
    const angle = step * 45;
    const secondary = typeof item.secondary === 'number' ? (((item.secondary % 8) + 8) % 8) * 45 : null;
    const fillCenter = item.fill === 'solid' ? color.light : '#FFFFFF';
    const ticks = Array.from({ length: 8 }, (_, i) => {
      const a = (i * 45 - 90) * Math.PI / 180;
      const x1 = (50 + Math.cos(a) * 32).toFixed(1);
      const y1 = (50 + Math.sin(a) * 32).toFixed(1);
      const x2 = (50 + Math.cos(a) * 37).toFixed(1);
      const y2 = (50 + Math.sin(a) * 37).toFixed(1);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#94A3B8" stroke-width="${i % 2 === 0 ? 2.4 : 1.5}" stroke-linecap="round" />`;
    }).join('');

    const secHand = secondary !== null
      ? `<g transform="translate(50,50) rotate(${secondary})">
           <line x1="0" y1="0" x2="0" y2="-20" stroke="#D9480F" stroke-width="3.6" stroke-linecap="round" />
           <circle cx="0" cy="-21" r="3.4" fill="#D9480F" />
         </g>`
      : '';

    return `<svg viewBox="0 0 100 100" class="stimulus-svg" role="img" aria-label="指针角度 ${angle} 度">
      <circle cx="50" cy="50" r="40" fill="${fillCenter}" stroke="${color.stroke}" stroke-width="2.8" />
      ${ticks}
      ${secHand}
      <g transform="translate(50,50) rotate(${angle})">
        <line x1="0" y1="4" x2="0" y2="-28" stroke="${color.stroke}" stroke-width="4.2" stroke-linecap="round" />
        <polygon points="0,-34 5.5,-24 -5.5,-24" fill="${color.stroke}" />
      </g>
      <circle cx="50" cy="50" r="4.5" fill="#18202C" />
    </svg>`;
  }

  function renderDotGrid(item) {
    // 3x3 grid with active cells (indices 0..8)
    const color = PALETTE[item.color || 'teal'];
    const active = new Set(item.cells || []);
    const shape = item.dotShape || 'circle';
    let cellsSvg = '';
    for (let idx = 0; idx < 9; idx++) {
      const r = Math.floor(idx / 3);
      const c = idx % 3;
      const x = 14 + c * 24;
      const y = 14 + r * 24;
      const isOn = active.has(idx);
      cellsSvg += `<rect x="${x}" y="${y}" width="24" height="24" fill="${isOn ? color.light : '#FFFFFF'}" stroke="#CBD5E1" stroke-width="1.6" />`;
      if (isOn) {
        const cx = x + 12;
        const cy = y + 12;
        if (shape === 'square') {
          cellsSvg += `<rect x="${cx - 6.5}" y="${cy - 6.5}" width="13" height="13" rx="2" fill="${color.fill}" stroke="${color.stroke}" stroke-width="1.6" />`;
        } else if (shape === 'diamond') {
          cellsSvg += `<polygon points="${cx},${cy - 7.5} ${cx + 7.5},${cy} ${cx},${cy + 7.5} ${cx - 7.5},${cy}" fill="${color.fill}" stroke="${color.stroke}" stroke-width="1.6" />`;
        } else {
          cellsSvg += `<circle cx="${cx}" cy="${cy}" r="6.5" fill="${color.fill}" stroke="${color.stroke}" stroke-width="1.6" />`;
        }
      }
    }
    return `<svg viewBox="0 0 100 100" class="stimulus-svg" role="img" aria-label="3x3 点阵图形">
      <rect x="14" y="14" width="72" height="72" rx="4" fill="none" stroke="#64748B" stroke-width="2" />
      ${cellsSvg}
    </svg>`;
  }

  function renderTextCard(item) {
    const sub = item.sub ? `<span class="text-stim-sub">${escapeHtml(item.sub)}</span>` : '';
    const icon = item.icon ? `<span class="text-stim-icon" aria-hidden="true">${item.icon}</span>` : '';
    return `<div class="text-stim ${item.numeric ? 'is-numeric' : ''}">
      ${icon}
      <span class="text-stim-main">${escapeHtml(String(item.text))}</span>
      ${sub}
    </div>`;
  }

  function renderPairCard(item) {
    return `<div class="pair-stim">
      <div class="pair-half">${renderStimulus(item.left)}</div>
      <span class="pair-arrow" aria-hidden="true">${item.connector || '→'}</span>
      <div class="pair-half">${renderStimulus(item.right)}</div>
    </div>`;
  }

  function renderStimulus(item) {
    if (!item) return '<div class="missing-stim">?</div>';
    switch (item.kind) {
      case 'glyph': return renderGlyph(item);
      case 'bar': return renderBar(item);
      case 'clock': return renderClock(item);
      case 'dotgrid': return renderDotGrid(item);
      case 'text': return renderTextCard(item);
      case 'pair': return renderPairCard(item);
      default: return renderTextCard({ text: String(item) });
    }
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  const api = {
    PALETTE,
    SHAPE_LABELS,
    FILL_LABELS,
    SIZE_LABELS,
    INNER_LABELS,
    renderStimulus,
    escapeHtml
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.KlauerSVG = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
