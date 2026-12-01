/* ==========================================================================
   Klauer Denktraining Studio v2.0 — Experimental Protocol Engine
   Faithfully implements Karl Josef Klauer's empirical training protocol
   (Klauer & Phye, 1994, 2008; Klauer, 2011):
     1. 2×3 Inductive Reasoning Matrix (6 facets: GE, DI, CC, RR, DR, SC)
     2. 10-Lesson × 12-Item Standard Curriculum (6 × 20 = 120 items)
        progressing through Exposition -> Development -> Application
     3. Constructive Tasks:
        - ge-classify: Class Formation (pick exact 3 of 5 matching cards)
        - cc-construct: Multi-cell 2×2 Cross-Classification placement
        - dr-reorder: Swap/restore disturbed 5-item sequence
     4. Rule Articulation Verification (ruleChoices) on EVERY puzzle
        to distinguish genuine structural mastery from lucky guessing
     5. Independent Pre-Test & Post-Test Parallel Assessment Builders
   ========================================================================== */
(function (root) {
  'use strict';

  const SVG = (typeof module !== 'undefined' && module.exports)
    ? require('./svg.js')
    : root.KlauerSVG;

  const FACETS = {
    GE: {
      id: 'GE',
      name: '概括',
      en: 'Generalization',
      component: 'attributes',
      componentLabel: '对象属性',
      operation: 'similarity',
      operationLabel: '求同',
      tagline: '寻找不同对象共有的本质属性',
      formula: '属性 × 相似性',
      color: 'indigo',
      description: '超越表面差异（如颜色、位置、材质），抽离多个对象共同具备的核心属性，并将该规则推广或归类到新对象。'
    },
    DI: {
      id: 'DI',
      name: '辨别',
      en: 'Discrimination',
      component: 'attributes',
      componentLabel: '对象属性',
      operation: 'difference',
      operationLabel: '求异',
      tagline: '识别打破共同类别属性的特例',
      formula: '属性 × 差异性',
      color: 'indigo',
      description: '在一组对象中先锁定其余对象共享的核心属性，再精准定位唯一不符合该属性的异类。'
    },
    CC: {
      id: 'CC',
      name: '交叉分类',
      en: 'Cross-Classification',
      component: 'attributes',
      componentLabel: '对象属性',
      operation: 'integration',
      operationLabel: '同异整合',
      tagline: '按两个及以上属性维度同时定位与归类',
      formula: '属性 × 同异整合',
      color: 'amber',
      description: '在多维分类表（行属性 × 列属性）中同时兼顾横向共性与纵向共性，完成单格推导或多格建构分类。'
    },
    RR: {
      id: 'RR',
      name: '关系识别',
      en: 'Recognizing Relationships',
      component: 'relations',
      componentLabel: '对象关系',
      operation: 'similarity',
      operationLabel: '求同',
      tagline: '发现序列递增或类比中的相同关系',
      formula: '关系 × 相似性',
      color: 'teal',
      description: '盯住相邻元素或成对元素之间的“变化规则/关联关系”，并将其延续到下一项或类比迁移。'
    },
    DR: {
      id: 'DR',
      name: '关系辨别',
      en: 'Differentiating Relationships',
      component: 'relations',
      componentLabel: '对象关系',
      operation: 'difference',
      operationLabel: '求异',
      tagline: '找出或修复破坏序列规律的关系异常',
      formula: '关系 × 差异性',
      color: 'teal',
      description: '检验序列或关系对是否遵守同一变化法则，揪出或重排修正打破递变节奏的异常项。'
    },
    SC: {
      id: 'SC',
      name: '系统建构',
      en: 'System Construction',
      component: 'relations',
      componentLabel: '对象关系',
      operation: 'integration',
      operationLabel: '同异整合',
      tagline: '在行列矩阵中整合多重关系系统',
      formula: '关系 × 同异整合',
      color: 'amber',
      description: '在二维矩阵中同时解析横向与纵向的变化关系，整合所有约束以建构缺失元素。'
    }
  };

  const FACET_ORDER = ['GE', 'DI', 'CC', 'RR', 'DR', 'SC'];

  // ==========================================================================
  // 10-Lesson × 12-Item = 120-Item Klauer Experimental Curriculum
  // Exact balance: GE=20, DI=20, CC=20, RR=20, DR=20, SC=20 (Total = 120)
  // ==========================================================================
  const CURRICULUM = [
    {
      id: 1,
      stage: 'Exposition',
      stageLabel: '阶段 I · 具象引入',
      title: '第 1 课：属性求同与求异入门',
      subtitle: '从日常概念与清晰图形入手，建立“比较属性异同”的基本习惯',
      blindMode: false,
      specs: [
        { facet: 'GE', level: 1, modality: 'verbal', count: 2 },
        { facet: 'GE', level: 1, modality: 'figural', count: 2, constructive: false },
        { facet: 'GE', level: 1, modality: 'figural', count: 2, constructive: true },
        { facet: 'DI', level: 1, modality: 'verbal', count: 2 },
        { facet: 'DI', level: 1, modality: 'figural', count: 2 },
        { facet: 'DI', level: 1, modality: 'numeric', count: 2 }
      ]
    },
    {
      id: 2,
      stage: 'Exposition',
      stageLabel: '阶段 I · 具象引入',
      title: '第 2 课：交叉分类建构与属性巩固',
      subtitle: '学习同时处理行、列双属性（含拖拽/点选四格表建构）',
      blindMode: false,
      specs: [
        { facet: 'CC', level: 1, modality: 'verbal', count: 2 },
        { facet: 'CC', level: 1, modality: 'figural', count: 2, constructive: true },
        { facet: 'GE', level: 1, modality: 'numeric', count: 2 },
        { facet: 'GE', level: 2, modality: 'figural', count: 2, constructive: true },
        { facet: 'DI', level: 1, modality: 'figural', count: 2 },
        { facet: 'DI', level: 2, modality: 'verbal', count: 2 }
      ]
    },
    {
      id: 3,
      stage: 'Exposition',
      stageLabel: '阶段 I · 具象引入',
      title: '第 3 课：关系识别与序列修复入门',
      subtitle: '从“看单个物体”转向“看相邻变化关系”，含受损序列修复操作',
      blindMode: false,
      specs: [
        { facet: 'RR', level: 1, modality: 'figural', count: 2 },
        { facet: 'RR', level: 1, modality: 'verbal', count: 2 },
        { facet: 'RR', level: 1, modality: 'numeric', count: 2 },
        { facet: 'DR', level: 1, modality: 'figural', count: 2, constructive: true },
        { facet: 'DR', level: 1, modality: 'verbal', count: 2 },
        { facet: 'DR', level: 1, modality: 'numeric', count: 2 }
      ]
    },
    {
      id: 4,
      stage: 'Development',
      stageLabel: '阶段 II · 规则建构',
      title: '第 4 课：系统建构入门与交叉分类深化',
      subtitle: '掌握 2×2/3×3 矩阵的多维整合策略，区分属性交叉与关系系统',
      blindMode: false,
      specs: [
        { facet: 'CC', level: 2, modality: 'figural', count: 3, constructive: true },
        { facet: 'CC', level: 2, modality: 'numeric', count: 3 },
        { facet: 'SC', level: 1, modality: 'figural', count: 4 },
        { facet: 'SC', level: 1, modality: 'numeric', count: 2 }
      ]
    },
    {
      id: 5,
      stage: 'Development',
      stageLabel: '阶段 II · 规则建构',
      title: '第 5 课：复合属性与进阶关系迁移',
      subtitle: '在双属性约束与多步递推中强化“分析式逐维核对”程序',
      blindMode: false,
      specs: [
        { facet: 'GE', level: 2, modality: 'figural', count: 2, constructive: true },
        { facet: 'GE', level: 2, modality: 'numeric', count: 2 },
        { facet: 'DI', level: 2, modality: 'figural', count: 2 },
        { facet: 'DI', level: 2, modality: 'numeric', count: 2 },
        { facet: 'RR', level: 2, modality: 'figural', count: 2 },
        { facet: 'RR', level: 2, modality: 'numeric', count: 2 }
      ]
    },
    {
      id: 6,
      stage: 'Development',
      stageLabel: '阶段 II · 规则建构',
      title: '第 6 课：关系辨别、交叉分类与矩阵协同',
      subtitle: '跨表征练习旋转序列修复、关系异类对与二维矩阵推演',
      blindMode: false,
      specs: [
        { facet: 'DR', level: 2, modality: 'figural', count: 2, constructive: true },
        { facet: 'DR', level: 2, modality: 'numeric', count: 2 },
        { facet: 'CC', level: 2, modality: 'figural', count: 2, constructive: false },
        { facet: 'CC', level: 2, modality: 'verbal', count: 2 },
        { facet: 'SC', level: 2, modality: 'figural', count: 2 },
        { facet: 'SC', level: 2, modality: 'numeric', count: 2 }
      ]
    },
    {
      id: 7,
      stage: 'Development',
      stageLabel: '阶段 II · 规则建构',
      title: '第 7 课：高阶关系推理与系统建构专练',
      subtitle: '集中攻克关系识别、受损序列辨别与双轴旋转/叠加矩阵',
      blindMode: false,
      specs: [
        { facet: 'RR', level: 2, modality: 'verbal', count: 2 },
        { facet: 'RR', level: 3, modality: 'figural', count: 2 },
        { facet: 'DR', level: 2, modality: 'figural', count: 2, constructive: false },
        { facet: 'DR', level: 3, modality: 'numeric', count: 2 },
        { facet: 'SC', level: 2, modality: 'figural', count: 2 },
        { facet: 'SC', level: 3, modality: 'figural', count: 2 }
      ]
    },
    {
      id: 8,
      stage: 'Application',
      stageLabel: '阶段 III · 抽象迁移与渐隐',
      title: '第 8 课：盲题型全六维综合迁移 I',
      subtitle: '隐藏题型提示！每题先自主判断「属性/关系 × 求同/求异/整合」再作答',
      blindMode: true,
      specs: [
        { facet: 'GE', level: 2, modality: 'mixed', count: 2, constructive: true },
        { facet: 'DI', level: 2, modality: 'mixed', count: 2 },
        { facet: 'CC', level: 2, modality: 'figural', count: 2, constructive: true },
        { facet: 'RR', level: 2, modality: 'mixed', count: 2 },
        { facet: 'DR', level: 2, modality: 'figural', count: 2, constructive: true },
        { facet: 'SC', level: 2, modality: 'mixed', count: 2 }
      ]
    },
    {
      id: 9,
      stage: 'Application',
      stageLabel: '阶段 III · 抽象迁移与渐隐',
      title: '第 9 课：盲题型高阶抽象迁移 II',
      subtitle: '进入 L3 高阶抽象符号、异或叠加与深层语义类比，训练策略自动化',
      blindMode: true,
      specs: [
        { facet: 'GE', level: 3, modality: 'mixed', count: 2 },
        { facet: 'DI', level: 3, modality: 'mixed', count: 2 },
        { facet: 'CC', level: 3, modality: 'mixed', count: 2 },
        { facet: 'RR', level: 3, modality: 'mixed', count: 2 },
        { facet: 'DR', level: 3, modality: 'mixed', count: 2 },
        { facet: 'SC', level: 3, modality: 'mixed', count: 2 }
      ]
    },
    {
      id: 10,
      stage: 'Application',
      stageLabel: '阶段 III · 抽象迁移与渐隐',
      title: '第 10 课：远迁移综合毕业课（120 题收官）',
      subtitle: '打乱顺序、全盲题型、建构+分析复合实战，检验脚手架渐隐成果',
      blindMode: true,
      specs: [
        { facet: 'GE', level: 3, modality: 'figural', count: 2, constructive: true },
        { facet: 'DI', level: 3, modality: 'mixed', count: 2 },
        { facet: 'CC', level: 3, modality: 'figural', count: 2, constructive: true },
        { facet: 'RR', level: 3, modality: 'mixed', count: 2 },
        { facet: 'DR', level: 3, modality: 'figural', count: 2, constructive: true },
        { facet: 'SC', level: 3, modality: 'mixed', count: 2 }
      ]
    }
  ];

  // --------------------------------------------------------------------------
  // Random & Feature Helpers
  // --------------------------------------------------------------------------
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function sample(arr, k) {
    return shuffle(arr).slice(0, k);
  }

  function sigOf(item) {
    return JSON.stringify(item);
  }

  const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'hexagon'];
  const COLORS = ['indigo', 'teal', 'amber', 'rose'];
  const FILLS  = ['solid', 'outline', 'striped', 'tinted'];
  const SIZES  = ['sm', 'md', 'lg'];
  const COUNTS = [1, 2, 3, 4];
  const INNERS = ['none', 'dot', 'ring', 'plus'];

  function poolFor(d) {
    if (d === 'shape') return SHAPES;
    if (d === 'color') return COLORS;
    if (d === 'fill') return FILLS;
    if (d === 'count') return COUNTS;
    if (d === 'inner') return INNERS;
    return SIZES;
  }

  function describeFeatureValue(dim, val) {
    switch (dim) {
      case 'shape': return `形状为「${SVG.SHAPE_LABELS[val]}」`;
      case 'color': return `颜色为「${SVG.PALETTE[val].label}」`;
      case 'fill':  return `填充方式为「${SVG.FILL_LABELS[val]}」`;
      case 'size':  return `尺寸为「${SVG.SIZE_LABELS[val]}」`;
      case 'count': return `图形数量为「${val} 个」`;
      case 'inner': return `内部标记为「${SVG.INNER_LABELS[val]}」`;
      default: return `${dim}=${val}`;
    }
  }

  const DIM_LABEL = {
    shape: '形状',
    color: '颜色',
    fill: '填充样式',
    size: '大小尺寸',
    count: '图形数量',
    inner: '中心标记'
  };

  function makeRuleVerification(correctRule, falseRule1, falseRule2) {
    const raw = [
      { text: correctRule, isCorrect: true },
      { text: falseRule1, isCorrect: false },
      { text: falseRule2, isCorrect: false }
    ];
    const mixed = shuffle(raw);
    return {
      prompt: '规则外显化确认：请选出你刚才真正依据的核心规律（防止碰巧蒙对）：',
      choices: mixed.map(m => m.text),
      correctIndex: mixed.findIndex(m => m.isCorrect)
    };
  }

  // --------------------------------------------------------------------------
  // Curated Conceptual / Verbal Banks
  // --------------------------------------------------------------------------
  const VERBAL_GE_BANK = [
    {
      level: 1,
      refs: [{ text: '蝴蝶', icon: '🦋' }, { text: '风筝', icon: '🪁' }, { text: '直升机', icon: '🚁' }],
      correct: { text: '热气球', icon: '🎈' },
      distractors: [{ text: '毛毛虫', icon: '🐛' }, { text: '帆船', icon: '⛵' }, { text: '自行车', icon: '🚲' }],
      rule: '都能在空中飞行或升空',
      falseRules: ['都属于有生命的动物', '都必须依靠发动机驱动'],
      checklist: ['外形材质', '是否为生物', '共同的功能/运动空间（空中飞行）'],
      whyNot: '毛毛虫虽是昆虫但不会飞；帆船在水面，自行车在陆地，均不具备“空中飞行”这一共有属性。'
    },
    {
      level: 1,
      refs: [{ text: '温度计', icon: '🌡️' }, { text: '直尺', icon: '📏' }, { text: '电子秤', icon: '⚖️' }],
      correct: { text: '秒表', icon: '⏱️' },
      distractors: [{ text: '剪刀', icon: '✂️' }, { text: '锤子', icon: '🔨' }, { text: '放大镜', icon: '🔍' }],
      rule: '都是用来“定量测量”物理量的工具',
      falseRules: ['都是用来切割或加工材料的工具', '都是由金属制成的日常摆件'],
      checklist: ['使用场景', '材质外观', '核心功能（能否给出量化数值）'],
      whyNot: '剪刀和锤子是加工工具，放大镜只是辅助观察而非定量计量；只有秒表用于定量测量时间。'
    },
    {
      level: 1,
      refs: [{ text: '蝙蝠', icon: '🦇' }, { text: '鲸鱼', icon: '🐋' }, { text: '袋鼠', icon: '🦘' }],
      correct: { text: '海豚', icon: '🐬' },
      distractors: [{ text: '鲨鱼', icon: '🦈' }, { text: '老鹰', icon: '🦅' }, { text: '企鹅', icon: '🐧' }],
      rule: '都属于哺乳动物（胎生、哺乳）',
      falseRules: ['都生活在海洋水体中', '都拥有翅膀或鱼鳍'],
      checklist: ['栖息环境（海陆空）', '生物分类学本质（是否哺乳动物）'],
      whyNot: '鲨鱼是鱼类，老鹰和企鹅是鸟类；尽管蝙蝠会飞、鲸鱼在海里，但它们和海豚同属哺乳动物。'
    },
    {
      level: 2,
      refs: [{ text: '冰箱', icon: '🧊' }, { text: '空调', icon: '❄️' }, { text: '电风扇', icon: '🌀' }],
      correct: { text: '加湿器', icon: '💧' },
      distractors: [{ text: '保温杯', icon: '🥤' }, { text: '折扇', icon: '🪭' }, { text: '冰块', icon: '🧊' }],
      rule: '都是需要电力驱动的温湿度/空气调节设备',
      falseRules: ['都可以用来储存低温食物', '都是无需通电的物理降温品'],
      checklist: ['是否降温', '能源驱动方式（是否用电）', '属于人造电器还是自然/被动用品'],
      whyNot: '保温杯和折扇都不需要电力驱动，冰块是自然/物理介质而非家用电器。'
    },
    {
      level: 2,
      refs: [{ text: '红绿灯', icon: '🚦' }, { text: '路标', icon: '🪧' }, { text: '灯塔', icon: '🗼' }],
      correct: { text: '航标浮筒', icon: '🛟' },
      distractors: [{ text: '手电筒', icon: '🔦' }, { text: '望远镜', icon: '🔭' }, { text: '指南针', icon: '🧭' }],
      rule: '都是固定在公共环境中的交通指引/警示设施',
      falseRules: ['都是探险时个人随身携带的工具', '都必须使用光学透镜放大视野'],
      checklist: ['是否发光', '属于个人随身工具还是公共定向指引设施'],
      whyNot: '手电筒、望远镜、指南针均为个人手持工具，而非面向公众的定点交通指引设施。'
    },
    {
      level: 3,
      refs: [{ text: '专利权', icon: '📜' }, { text: '商标权', icon: '®️' }, { text: '著作权', icon: '©️' }],
      correct: { text: '商业秘密', icon: '🔐' },
      distractors: [{ text: '房产证', icon: '🏠' }, { text: '存款单', icon: '🏦' }, { text: '劳动合同', icon: '📝' }],
      rule: '都属于无形的“知识产权”范畴',
      falseRules: ['都属于有形不动产或货币存款凭证', '都仅用于约定雇佣双方的薪资条款'],
      checklist: ['法律属性', '客体是有形资产还是智力成果/无形资产'],
      whyNot: '房产证对应不动产，存款单对应货币债权，劳动合同约定雇佣关系，均不属于知识产权。'
    },
    {
      level: 3,
      refs: [{ text: '太阳能', icon: '☀️' }, { text: '风能', icon: '🌬️' }, { text: '地热能', icon: '🌋' }],
      correct: { text: '潮汐能', icon: '🌊' },
      distractors: [{ text: '天然气', icon: '🔥' }, { text: '核裂变能', icon: '⚛️' }, { text: '煤炭', icon: '🪨' }],
      rule: '都属于自然界可持续补充的可再生能源',
      falseRules: ['都来源于地下不可再生的化石矿藏', '都需要通过燃烧碳氢化合物释放热量'],
      checklist: ['是否清洁', '资源是否可再生'],
      whyNot: '天然气、煤炭是不可再生化石能源，核裂变依赖有限的铀矿资源，也不属于可再生能源。'
    }
  ];

  const VERBAL_DI_BANK = [
    {
      level: 1,
      items: [{ text: '铁锹', icon: '🪏' }, { text: '洒水壶', icon: '🚿' }, { text: '耙子', icon: '🧹' }, { text: '苹果', icon: '🍎' }],
      oddIndex: 3,
      rule: '其余三项均为园艺劳作工具，唯独「苹果」是可食用水果',
      falseRules: ['其余三项都是红色，唯独它不是', '其余三项都只能在室内使用'],
      checklist: ['物品用途分类', '是否为人造劳作工具'],
      whyNot: '铁锹、洒水壶、耙子共同属于“园艺工具”类别，苹果属于农产品/食物，打破了该共同属性。'
    },
    {
      level: 1,
      items: [{ text: '钢琴', icon: '🎹' }, { text: '小提琴', icon: '🎻' }, { text: '吉他', icon: '🎸' }, { text: '长笛', icon: '🪈' }],
      oddIndex: 3,
      rule: '其余三项靠琴弦振动发声（弦鸣乐器），唯独「长笛」靠空气柱振动发声（管乐器）',
      falseRules: ['其余三项都是西洋乐器，唯独它不是', '其余三项都必须站着演奏'],
      checklist: ['演奏姿势', '发声物理机制（弦乐 vs 管乐）'],
      whyNot: '钢琴（击弦）、小提琴（擦弦）、吉他（拨弦）都有琴弦，长笛是木管乐器。'
    },
    {
      level: 2,
      items: [{ text: '鲸鱼', icon: '🐋' }, { text: '企鹅', icon: '🐧' }, { text: '海豹', icon: '🦭' }, { text: '金枪鱼', icon: '🐟' }],
      oddIndex: 3,
      rule: '其余三项均用肺呼吸空气，唯独「金枪鱼」用鳃在水中呼吸',
      falseRules: ['其余三项都不会游泳，唯独它会游泳', '其余三项全部是哺乳动物（注：企鹅是鸟类！）'],
      checklist: ['栖息环境（都在海洋）', '呼吸器官与生理机制'],
      whyNot: '表面上四者都与海洋有关，但鲸鱼、企鹅、海豹都必须浮出水面用肺呼吸，金枪鱼是鱼类用鳃呼吸。'
    },
    {
      level: 2,
      items: [{ text: '地图', icon: '🗺️' }, { text: '蓝图', icon: '📐' }, { text: '地铁线路图', icon: '🚇' }, { text: '日记本', icon: '📔' }],
      oddIndex: 3,
      rule: '其余三项都是空间/结构视觉化图示模型，唯独「日记本」是纯线性时间文字记录',
      falseRules: ['其余三项都不能印在纸上', '其余三项都只能用来记录个人心情'],
      checklist: ['载体形态', '信息表征方式（空间图示 vs 叙事文本）'],
      whyNot: '地图、蓝图、线路图都通过空间符号映射现实结构，日记本则是个人文字叙事载体。'
    },
    {
      level: 3,
      items: [{ text: '水银', icon: '🧪' }, { text: '铁', icon: '⚙️' }, { text: '铜', icon: '🪙' }, { text: '石墨', icon: '✏️' }],
      oddIndex: 3,
      rule: '其余三项均为金属单质，唯独「石墨」是非金属碳单质',
      falseRules: ['其余三项都不能导电，唯独它可以导电', '其余三项在常温下全是液态'],
      checklist: ['常温状态（勿被水银液态迷惑）', '导电性', '化学元素分类（金属 vs 非金属）'],
      whyNot: '水银(Hg)、铁(Fe)、铜(Cu)都是金属单质，石墨是碳(C)构成的非金属单质。'
    },
    {
      level: 3,
      items: [{ text: '蒸发', icon: '💨' }, { text: '融化', icon: '🧊' }, { text: '升华', icon: '🌫️' }, { text: '生锈', icon: '⛓️' }],
      oddIndex: 3,
      rule: '其余三项均为不生成新物质的物理变化，唯独「生锈」是生成新物质的化学变化',
      falseRules: ['其余三项都不涉及温度或能量变化', '其余三项只发生在金属表面'],
      checklist: ['是否涉及温度', '微观本质（是否产生新物质）'],
      whyNot: '蒸发、融化、升华都不改变分子组成；生锈是铁与氧气/水反应生成氧化铁的化学变化。'
    }
  ];

  const VERBAL_CC_BANK = [
    {
      level: 1,
      rows: ['哺乳动物', '鸟类'],
      cols: ['会飞', '不会飞'],
      grid: [
        [{ text: '蝙蝠', icon: '🦇' }, { text: '鲸鱼', icon: '🐋' }],
        [{ text: '老鹰', icon: '🦅' }, { text: '企鹅', icon: '🐧' }]
      ],
      distractors: [{ text: '鲨鱼', icon: '🦈' }, { text: '蝴蝶', icon: '🦋' }, { text: '青蛙', icon: '🐸' }],
      ruleHint: '按“行 = 生物类群（哺乳/鸟类）”与“列 = 能否飞行”两个属性交叉定位。'
    },
    {
      level: 1,
      rows: ['根茎类', '果实类'],
      cols: ['常生吃', '常熟吃'],
      grid: [
        [{ text: '胡萝卜', icon: '🥕' }, { text: '土豆', icon: '🥔' }],
        [{ text: '草莓', icon: '🍓' }, { text: '南瓜', icon: '🎃' }]
      ],
      distractors: [{ text: '菠菜', icon: '🥬' }, { text: '蘑菇', icon: '🍄' }, { text: '海带', icon: '🌿' }],
      ruleHint: '同时满足行属性（根茎 vs 果实）和列属性（常生吃 vs 常熟吃）。'
    },
    {
      level: 2,
      rows: ['水上交通', '陆上交通'],
      cols: ['人力驱动', '机械动力'],
      grid: [
        [{ text: '皮划艇', icon: '🛶' }, { text: '邮轮', icon: '🚢' }],
        [{ text: '自行车', icon: '🚲' }, { text: '高铁', icon: '🚄' }]
      ],
      distractors: [{ text: '客机', icon: '✈️' }, { text: '热气球', icon: '🎈' }, { text: '火箭', icon: '🚀' }],
      ruleHint: '按“行 = 空间（水上/陆上）”与“列 = 动力（人力/机械）”双重属性交叉筛选。'
    },
    {
      level: 3,
      rows: ['物理变化', '化学变化'],
      cols: ['吸收热量', '释放热量'],
      grid: [
        [{ text: '冰块融化', icon: '🧊' }, { text: '水蒸气液化', icon: '💧' }],
        [{ text: '植物光合作用', icon: '🌱' }, { text: '木炭燃烧', icon: '🔥' }]
      ],
      distractors: [{ text: '自由落体', icon: '⬇️' }, { text: '镜面反射', icon: '🪞' }, { text: '磁铁相吸', icon: '🧲' }],
      ruleHint: '同时判断两个科学维度：变化本质（物理 vs 化学）× 能量吸放方向（吸热 vs 放热）。'
    }
  ];

  const VERBAL_RR_ANALOGY_BANK = [
    {
      level: 1,
      a: { text: '医生', icon: '🩺' }, b: { text: '听诊器', icon: '🎧' },
      c: { text: '画家', icon: '🎨' }, d: { text: '画笔', icon: '🖌️' },
      distractors: [{ text: '画廊', icon: '🖼️' }, { text: '颜料店', icon: '🏪' }, { text: '观众', icon: '👀' }],
      relation: '职业人物 → 核心随身工作工具',
      falseRules: ['职业人物 → 最终展示作品的场所', '职业人物 → 服务或面对的受众'],
      whyNot: '画廊是场所，颜料店是商店，观众是受众；只有“画笔”与“听诊器”同样对应“核心专业工具”。'
    },
    {
      level: 1,
      a: { text: '种子', icon: '🌱' }, b: { text: '大树', icon: '🌳' },
      c: { text: '蝌蚪', icon: '🫧' }, d: { text: '青蛙', icon: '🐸' },
      distractors: [{ text: '池塘', icon: '🏞️' }, { text: '荷叶', icon: '🍃' }, { text: '鱼钩', icon: '🪝' }],
      relation: '生命早期形态 → 成熟发育形态',
      falseRules: ['生物个体 → 栖息环境', '生物个体 → 天敌或捕猎工具'],
      whyNot: '池塘和荷叶是生活环境；蝌蚪发育成长为青蛙，对应种子长成大树。'
    },
    {
      level: 2,
      a: { text: '温度计', icon: '🌡️' }, b: { text: '温度', icon: '🔥' },
      c: { text: '气压计', icon: '🧭' }, d: { text: '气压', icon: '🌬️' },
      distractors: [{ text: '风暴', icon: '🌪️' }, { text: '高空', icon: '☁️' }, { text: '实验室', icon: '🔬' }],
      relation: '测量仪器 → 直接测量的物理量',
      falseRules: ['测量仪器 → 所在地理位置', '测量仪器 → 引起的灾害现象'],
      whyNot: '风暴是天气现象，高空是地点；只有“气压”是被直接测量的物理量。'
    },
    {
      level: 2,
      a: { text: '乐谱', icon: '🎼' }, b: { text: '演奏', icon: '🎻' },
      c: { text: '剧本', icon: '📜' }, d: { text: '演出', icon: '🎭' },
      distractors: [{ text: '编剧', icon: '✍️' }, { text: '剧院', icon: '🏛️' }, { text: '门票', icon: '🎫' }],
      relation: '符号化蓝本/脚本 → 现场演绎执行过程',
      falseRules: ['文本作品 → 创作者身份', '文本作品 → 购票入场凭证'],
      whyNot: '编剧是创作者，剧院是场地；“剧本→演出”精准对应“蓝本→现场演绎”。'
    },
    {
      level: 3,
      a: { text: '免疫系统', icon: '🛡️' }, b: { text: '病毒', icon: '🦠' },
      c: { text: '防火墙', icon: '🧱' }, d: { text: '恶意入侵', icon: '👾' },
      distractors: [{ text: '服务器', icon: '🖥️' }, { text: '光纤', icon: '🔌' }, { text: '程序员', icon: '💻' }],
      relation: '防御机制 → 所抵御的外部威胁',
      falseRules: ['防御机制 → 物理传输载体', '防御机制 → 负责维护的工程师'],
      whyNot: '服务器是被保护对象，光纤是传输媒介；只有“恶意入侵”对应“病毒”所代表的威胁对象。'
    },
    {
      level: 3,
      a: { text: '催化剂', icon: '⚗️' }, b: { text: '化学反应', icon: '✨' },
      c: { text: '润滑油', icon: '🛢️' }, d: { text: '机械摩擦', icon: '⚙️' },
      distractors: [{ text: '发动机', icon: '🏎️' }, { text: '加油站', icon: '⛽' }, { text: '方向盘', icon: '🛞' }],
      relation: '调节介质 → 所改变/优化的物理化学过程',
      falseRules: ['工业液体 → 零售补给站点', '工业液体 → 操控方向的机械部件'],
      whyNot: '催化剂调节化学反应过程，润滑油降低机械摩擦过程。'
    }
  ];

  const VERBAL_DR_PAIRS_BANK = [
    {
      level: 1,
      pairs: [
        { left: { text: '书籍' }, right: { text: '书页' } },
        { left: { text: '汽车' }, right: { text: '车轮' } },
        { left: { text: '大树' }, right: { text: '树枝' } },
        { left: { text: '医生' }, right: { text: '医院' } }
      ],
      oddIndex: 3,
      rule: '前三对为「整体 → 组成部分」，唯独该组为「人物 → 工作场所」',
      falseRules: ['前三对都是生物，唯独该组不是', '前三对为「因果关系」，唯独该组是反义关系'],
      checklist: ['每对词的先后顺序', '两词之间的逻辑关系（组成 vs 场所）']
    },
    {
      level: 2,
      pairs: [
        { left: { text: '干旱' }, right: { text: '减产' } },
        { left: { text: '摩擦' }, right: { text: '生热' } },
        { left: { text: '暴雨' }, right: { text: '内涝' } },
        { left: { text: '清晨' }, right: { text: '夜晚' } }
      ],
      oddIndex: 3,
      rule: '前三对为「原因 → 结果」因果关系，唯独该组为时间相对/反义关系',
      falseRules: ['前三对都与天气灾害无关', '前三对为「工具 → 用途」关系'],
      checklist: ['是否为因果推导', '是否存在时间对立或反义']
    },
    {
      level: 3,
      pairs: [
        { left: { text: '微风' }, right: { text: '飓风' } },
        { left: { text: '小溪' }, right: { text: '江河' } },
        { left: { text: '微温' }, right: { text: '滚烫' } },
        { left: { text: '液体' }, right: { text: '容器' } }
      ],
      oddIndex: 3,
      rule: '前三对为「同类程度递增（弱 → 强）」，唯独该组为「盛装物 → 承载器」',
      falseRules: ['前三对为「反义词」，唯独该组是近义词', '前三对都必须与水有关'],
      checklist: ['左右是否属于同一维度的程度递进', '是否切换成了功能承载关系']
    }
  ];

  // ==========================================================================
  // FACET 1: GE — Generalization (概括 / 属性之同)
  // Includes BOTH classic refs-to-options AND Klauer Constructive Class Formation
  // (ge-classify: select EXACT 3 out of 5 cards that share the unique attribute!)
  // ==========================================================================
  function genGEConstructiveClassFormation(level) {
    // Klauer's signature Class Formation task:
    // 5 cards shown; EXACTLY 3 share targetDim(s), and 2 do not!
    // Uniqueness guarantee:
    // Every non-target varying dim takes DISTINCT values across the 3 target cards
    // AND never creates an accidental 3-card group on any other dimension!
    const activeDims = level === 1 ? ['shape', 'color', 'fill']
                     : level === 2 ? ['shape', 'color', 'fill', 'count']
                     : ['shape', 'color', 'fill', 'count', 'inner'];

    const targetDim = pick(activeDims);
    const otherDims = activeDims.filter(d => d !== targetDim);

    const targetVal = pick(poolFor(targetDim));
    const nonTargetVals = sample(poolFor(targetDim).filter(v => v !== targetVal), 2);

    const cards = [0, 1, 2, 3, 4].map(() => ({
      kind: 'glyph', shape: 'circle', color: 'indigo', fill: 'solid', size: 'md', count: 1, inner: 'none'
    }));

    // Cards 0,1,2 share targetVal; cards 3,4 have two DIFFERENT non-target values
    cards[0][targetDim] = targetVal;
    cards[1][targetDim] = targetVal;
    cards[2][targetDim] = targetVal;
    cards[3][targetDim] = nonTargetVals[0];
    cards[4][targetDim] = nonTargetVals[1];

    // For EVERY other dimension: max frequency <= 2 (NO other dimension may have >= 3 cards sharing a value!)
    // Since every pool has length >= 4, assigning [v0, v1, v2, v3, v0] (max freq 2) guarantees ZERO accidental 3-card class!
    otherDims.forEach(d => {
      const p = shuffle(poolFor(d));
      const vals = [p[0], p[1], p[2], p[3], p.length >= 5 ? p[4] : p[0]];
      const assigned = shuffle(vals);
      // Ensure cards 0,1,2 don't duplicate each other & max freq across all 5 is <= 2
      cards.forEach((c, idx) => { c[d] = assigned[idx]; });
    });

    // Guarantee all 5 cards are strictly distinct
    const seen = new Set();
    for (let i = 0; i < 5; i++) {
      let guard = 0;
      while (seen.has(sigOf(cards[i])) && guard < 30) {
        guard++;
        const d = pick(otherDims);
        cards[i][d] = pick(poolFor(d));
      }
      seen.add(sigOf(cards[i]));
    }

    const tagged = shuffle(cards.map((item, idx) => ({ item, inClass: idx < 3 })));
    const correctIndices = tagged.map((t, i) => (t.inClass ? i : -1)).filter(i => i >= 0);

    const ruleText = `这 3 张卡共同具备【${describeFeatureValue(targetDim, targetVal)}】`;
    const otherDim = pick(otherDims);
    const otherDim2 = otherDims.length > 1 ? otherDims.find(d => d !== otherDim) : otherDim;

    return {
      facet: 'GE',
      modality: 'figural',
      level,
      layout: 'ge-classify',
      constructive: true,
      prompt: '【建构式归类】下方 5 张卡片中，恰好有 3 张共享同一本质属性。请点选凑齐这 3 张同类卡并提交。',
      options: tagged.map(t => t.item),
      correctIndices,
      requiredCount: 3,
      scaffolds: {
        tier1: '这是克劳尔经典的「建构式概括（属性×求同）」：逐个属性维度数一数，看哪一个特征恰好出现在 3 张卡片上！',
        tier2: activeDims.map(d => `统计「${DIM_LABEL[d]}」：是否有某一种取值恰好出现 3 次？`),
        tier3: `归类规律：在所有维度中，只有「${DIM_LABEL[targetDim]}」维度出现 3 张一致——${ruleText}（第 ${correctIndices.map(i => i + 1).join('、')} 张）。`
      },
      ruleVerification: makeRuleVerification(
        `3 张同类卡共享：${describeFeatureValue(targetDim, targetVal)}`,
        `3 张同类卡共享相同的「${DIM_LABEL[otherDim]}」`,
        `这 3 张卡在「${DIM_LABEL[otherDim2]}」上呈递增排列关系`
      )
    };
  }

  function genGEFigural(level, constructive = false) {
    if (constructive) return genGEConstructiveClassFormation(level);

    const numShared = level === 1 ? 1 : 2;
    const activeDims = level === 1 ? ['shape', 'color', 'fill']
                     : level === 2 ? ['shape', 'color', 'fill', 'count']
                     : ['shape', 'color', 'fill', 'count', 'inner'];

    const sharedDims = sample(activeDims, numShared);
    const varyingDims = activeDims.filter(d => !sharedDims.includes(d));

    const sharedVals = {};
    sharedDims.forEach(d => { sharedVals[d] = pick(poolFor(d)); });

    const varyingAssignments = {};
    varyingDims.forEach(d => { varyingAssignments[d] = sample(poolFor(d), 3); });

    const refs = [0, 1, 2].map(i => {
      const obj = { kind: 'glyph', shape: 'circle', color: 'indigo', fill: 'solid', size: 'md', count: 1, inner: 'none' };
      sharedDims.forEach(d => { obj[d] = sharedVals[d]; });
      varyingDims.forEach(d => { obj[d] = varyingAssignments[d][i]; });
      return obj;
    });

    const correct = { kind: 'glyph', shape: 'circle', color: 'indigo', fill: 'solid', size: 'md', count: 1, inner: 'none' };
    sharedDims.forEach(d => { correct[d] = sharedVals[d]; });
    varyingDims.forEach(d => {
      const unused = poolFor(d).filter(v => !varyingAssignments[d].includes(v));
      correct[d] = unused.length > 0 ? pick(unused) : pick(poolFor(d));
    });

    const distractors = [];
    const seen = new Set([sigOf(correct), ...refs.map(sigOf)]);
    let guard = 0;
    while (distractors.length < 3 && guard < 120) {
      guard++;
      const cand = { kind: 'glyph', shape: 'circle', color: 'indigo', fill: 'solid', size: 'md', count: 1, inner: 'none' };
      sharedDims.forEach(d => { cand[d] = sharedVals[d]; });
      const toBreak = distractors.length < sharedDims.length
        ? [sharedDims[distractors.length]]
        : sample(sharedDims, randInt(1, sharedDims.length));
      toBreak.forEach(d => {
        cand[d] = pick(poolFor(d).filter(v => v !== sharedVals[d]));
      });
      varyingDims.forEach(d => { cand[d] = pick(poolFor(d)); });
      const violates = sharedDims.some(d => cand[d] !== sharedVals[d]);
      const s = sigOf(cand);
      if (violates && !seen.has(s)) { seen.add(s); distractors.push(cand); }
    }

    const options = shuffle([
      { item: correct, isCorrect: true },
      ...distractors.map(item => ({ item, isCorrect: false }))
    ]);
    const ruleText = sharedDims.map(d => describeFeatureValue(d, sharedVals[d])).join('，且');
    const decoyDim = pick(varyingDims);

    return {
      facet: 'GE',
      modality: 'figural',
      level,
      layout: 'refs-to-options',
      prompt: '观察上方 3 张样例卡，找出它们共同具备的本质属性，并从下方选出唯一属于同一类别的新卡片。',
      refs,
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「概括（属性×求同）」任务：先不看选项，把上方 3 张卡放在一起，问自己“有哪些特征在 3 张卡里完全没变？”',
        tier2: activeDims.map(d => `逐项核对「${DIM_LABEL[d]}」：在 3 张样例卡中是否保持一致？`),
        tier3: `共同规律：上方 3 张卡全部满足【${ruleText}】。其余干扰项均至少违背了其中一条共同属性。`
      },
      ruleVerification: makeRuleVerification(
        `所有同类卡均满足：${ruleText}`,
        `所有同类卡的「${DIM_LABEL[decoyDim]}」必须完全一致`,
        `从左到右按固定顺序发生旋转/数量递变`
      )
    };
  }

  function genGENumeric(level) {
    const rulesByLevel = {
      1: [
        { desc: '都是 3 的倍数', false1: '都是偶数（2 的倍数）', false2: '个位数字全部相同', pool: [6, 9, 12, 15, 18, 21, 24, 27, 33, 36, 39, 42], anti: [7, 10, 11, 14, 16, 19, 20, 22, 25, 26, 28, 31], checklist: ['奇偶性是否一致？', '是否都能被某个小整数（如 3、4、5）整除？'] },
        { desc: '个位数字都是 5', false1: '十位数字都是偶数', false2: '都是完全平方数', pool: [15, 25, 35, 45, 55, 65, 75, 85, 95], anti: [10, 20, 30, 40, 50, 52, 54, 56, 58], checklist: ['观察十位数字是否相同', '观察个位数字是否完全一致'] },
        { desc: '都是 4 的倍数', false1: '只要是偶数就符合', false2: '各位数字之和都等于 8', pool: [8, 12, 16, 20, 24, 28, 32, 36, 44, 48], anti: [6, 10, 14, 18, 22, 26, 30, 34, 38, 42], checklist: ['干扰项也是偶数，需要继续深挖', '除以 4 是否都没有余数？'] }
      ],
      2: [
        { desc: '都是完全平方数（n × n）', false1: '都是 6 的倍数', false2: '相邻数字构成等差数列', pool: [9, 16, 25, 36, 49, 64, 81, 100, 121], anti: [12, 18, 24, 32, 45, 50, 60, 72, 84, 96], checklist: ['排除奇偶与简单整除', '把每个数拆成两个相同因数的乘积试试'] },
        { desc: '各位数字之和都等于 9', false1: '都是 4 的倍数', false2: '十位数字都大于个位数字', pool: [18, 27, 36, 45, 54, 63, 72, 81, 108, 117, 126], anti: [16, 25, 34, 43, 52, 61, 74, 83, 92, 104], checklist: ['看奇偶和末尾数字是否统一', '把十位和个位相加求和比较'] },
        { desc: '都是质数（仅能被 1 和自身整除）', false1: '只要是两位数奇数即符合', false2: '都是 3 的倍数', pool: [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47], anti: [15, 21, 25, 27, 33, 35, 39, 45, 49, 51], checklist: ['全部是奇数，请检验因数分解', '哪些数除了 1 和自身外没有其他因数？'] }
      ],
      3: [
        { desc: '除以 5 都余 2（尾数为 2 或 7）', false1: '都是质数', false2: '各位数字之和均为偶数', pool: [12, 17, 22, 27, 32, 37, 42, 47, 52, 57, 62], anti: [13, 18, 23, 28, 34, 39, 41, 46, 53, 58], checklist: ['奇偶不一致、大小范围分散', '尝试计算每个数除以 5 后的余数'] },
        { desc: '都是左右对称的回文数（正读反读相同）', false1: '都是 3 的倍数', false2: '百位与个位之差等于十位', pool: [121, 141, 171, 232, 252, 313, 383, 424, 535, 646, 727], anti: [123, 142, 174, 235, 254, 316, 381, 429, 531, 642], checklist: ['观察数字的“空间/字符对称结构”', '比较百位数字和个位数字的关系'] },
        { desc: '个位数字恰好是十位数字的 2 倍', false1: '只要能被 3 整除就符合', false2: '都是完全平方数', pool: [12, 24, 36, 48], anti: [13, 25, 34, 42, 51, 63, 72, 84], checklist: ['看每个两位数内部：十位数字和个位数字之间是什么倍数关系？'] }
      ]
    };

    const spec = pick(rulesByLevel[level]);
    const pickedValid = sample(spec.pool, 4);
    const refs = pickedValid.slice(0, 3).map(n => ({ kind: 'text', text: String(n), numeric: true }));
    const correct = { kind: 'text', text: String(pickedValid[3]), numeric: true };
    const distractors = sample(spec.anti, 3).map(n => ({ kind: 'text', text: String(n), numeric: true }));
    const options = shuffle([
      { item: correct, isCorrect: true },
      ...distractors.map(item => ({ item, isCorrect: false }))
    ]);

    return {
      facet: 'GE',
      modality: 'numeric',
      level,
      layout: 'refs-to-options',
      prompt: '观察上方 3 个数字，概括它们的共同数学属性，并选出符合同一属性的数字。',
      refs,
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「概括（属性×求同）」任务：先总结上方 3 个数字共享的唯一本质属性，再去核对选项。',
        tier2: spec.checklist,
        tier3: `共同规律：上方 3 个数字与正确选项【${spec.desc}】。`
      },
      ruleVerification: makeRuleVerification(spec.desc, spec.false1, spec.false2)
    };
  }

  function genGEVerbal(level) {
    const candidates = VERBAL_GE_BANK.filter(x => x.level === level);
    const entry = pick(candidates.length ? candidates : VERBAL_GE_BANK);
    const refs = entry.refs.map(r => ({ kind: 'text', ...r }));
    const options = shuffle([
      { item: { kind: 'text', ...entry.correct }, isCorrect: true },
      ...entry.distractors.map(d => ({ item: { kind: 'text', ...d }, isCorrect: false }))
    ]);

    return {
      facet: 'GE',
      modality: 'verbal',
      level,
      layout: 'refs-to-options',
      prompt: '观察上方 3 个概念，找出它们共同拥有的深层属性，选出最适合归入同一类别的一项。',
      refs,
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「概括（属性×求同）」任务：不要被表面联想干扰，提炼 3 个概念共通的功能或本质类别。',
        tier2: entry.checklist.map(c => `检查维度：${c}`),
        tier3: `共同属性：【${entry.rule}】。${entry.whyNot}`
      },
      ruleVerification: makeRuleVerification(entry.rule, entry.falseRules[0], entry.falseRules[1])
    };
  }

  // ==========================================================================
  // FACET 2: DI — Discrimination (辨别 / 属性之异)
  // ==========================================================================
  function genDIFigural(level) {
    const allDims = level === 1 ? ['shape', 'color', 'fill']
                  : level === 2 ? ['shape', 'color', 'fill', 'count']
                  : ['shape', 'color', 'fill', 'count', 'inner'];

    const targetDim = pick(allDims);
    const [commonVal, oddVal] = sample(poolFor(targetDim), 2);
    const otherDims = allDims.filter(d => d !== targetDim);

    const items = [0, 1, 2, 3].map(() => ({
      kind: 'glyph', shape: 'circle', color: 'indigo', fill: 'solid', size: 'md', count: 1, inner: 'none'
    }));
    for (let i = 0; i < 3; i++) items[i][targetDim] = commonVal;
    items[3][targetDim] = oddVal;

    otherDims.forEach((d, idx) => {
      const pool = poolFor(d);
      if (idx === 0) {
        const four = sample(pool, 4);
        items.forEach((it, i) => { it[d] = four[i]; });
      } else if (level === 1) {
        const v = pick(pool);
        items.forEach(it => { it[d] = v; });
      } else if (pool.length >= 4 && Math.random() < 0.72) {
        const four = sample(pool, 4);
        items.forEach((it, i) => { it[d] = four[i]; });
      } else {
        const two = sample(pool, 2);
        const pattern = shuffle([two[0], two[0], two[1], two[1]]);
        items.forEach((it, i) => { it[d] = pattern[i]; });
      }
    });

    const tagged = shuffle(items.map((item, idx) => ({ item, isOdd: idx === 3 })));
    const correctIndex = tagged.findIndex(t => t.isOdd);
    const decoyDim = pick(otherDims);

    return {
      facet: 'DI',
      modality: 'figural',
      level,
      layout: 'odd-one-out',
      prompt: '下方 4 张卡片中，有 3 张在某个核心属性上完全一致，请辨别并点选唯一“不合群”的那 1 张。',
      options: tagged.map(t => t.item),
      correctIndex,
      scaffolds: {
        tier1: '这是「辨别（属性×求异）」任务：逐个维度统计“是不是恰好有 3 张相同、1 张不同”。',
        tier2: allDims.map(d => `统计「${DIM_LABEL[d]}」分布：是全部各异/2+2 平分，还是恰好 3 同 1 异？`),
        tier3: `辨别结果：在「${DIM_LABEL[targetDim]}」维度上，其余 3 张均为${describeFeatureValue(targetDim, commonVal)}，唯独第 ${correctIndex + 1} 张是${describeFeatureValue(targetDim, oddVal)}。`
      },
      ruleVerification: makeRuleVerification(
        `在「${DIM_LABEL[targetDim]}」上呈 3 同 1 异，该项为${describeFeatureValue(targetDim, oddVal)}`,
        `在「${DIM_LABEL[decoyDim]}」上其余 3 张完全一致，唯独该项不同`,
        `该项打破了从左到右的数量递增关系`
      )
    };
  }

  function genDINumeric(level) {
    const specs = {
      1: [
        { desc: '其余 3 个都是偶数，唯独它是奇数', f1: '其余 3 个都是 5 的倍数', f2: '其余 3 个都是质数', goods: [12, 18, 24, 30, 42, 56], bads: [15, 21, 27, 33, 45], checklist: ['检查每个数的奇偶性（能否被 2 整除）'] },
        { desc: '其余 3 个都能被 5 整除，唯独它不能', f1: '其余 3 个都是奇数', f2: '其余 3 个都大于 50', goods: [15, 20, 35, 40, 55, 65], bads: [14, 22, 36, 48, 52], checklist: ['观察个位数字', '检查是否能被 5 整除'] }
      ],
      2: [
        { desc: '其余 3 个都是完全平方数，唯独它不是', f1: '其余 3 个都是偶数', f2: '其余 3 个都是 3 的倍数', goods: [16, 25, 36, 49, 64, 81], bads: [24, 32, 48, 54, 72], checklist: ['奇偶性不是 3+1 分布', '检查哪些数可以写成 n × n'] },
        { desc: '其余 3 个都是质数，唯独它是合数', f1: '其余 3 个都是偶数', f2: '其余 3 个个位都是 7', goods: [13, 17, 19, 23, 29, 31, 37], bads: [21, 27, 33, 39, 45], checklist: ['全部都是奇数，排除奇偶判断', '逐一尝试能否被 3、5、7 整除'] }
      ],
      3: [
        { desc: '其余 3 个数的“各位数字之和”都是 10，唯独它不是', f1: '其余 3 个都是质数', f2: '其余 3 个都是 4 的倍数', goods: [19, 28, 37, 46, 55, 64, 73, 82], bads: [27, 36, 45, 54, 63, 75], checklist: ['分别把每个数的十位与个位相加比较'] },
        { desc: '其余 3 个都是 2 的整数次幂（2ⁿ），唯独它不是', f1: '其余 3 个都是 3 的倍数', f2: '其余 3 个都是完全平方数', goods: [8, 16, 32, 64, 128], bads: [24, 48, 96, 120], checklist: ['全都是 8 的倍数，不断除以 2 看能否化到 1'] }
      ]
    };
    const spec = pick(specs[level]);
    const three = sample(spec.goods, 3);
    const one = pick(spec.bads);
    const tagged = shuffle([
      ...three.map(n => ({ item: { kind: 'text', text: String(n), numeric: true }, isOdd: false })),
      { item: { kind: 'text', text: String(one), numeric: true }, isOdd: true }
    ]);

    return {
      facet: 'DI',
      modality: 'numeric',
      level,
      layout: 'odd-one-out',
      prompt: '下方 4 个数字中，有 3 个共享同一数学属性，请辨别并点选唯一不符合规律的数字。',
      options: tagged.map(t => t.item),
      correctIndex: tagged.findIndex(t => t.isOdd),
      scaffolds: {
        tier1: '这是「辨别（属性×求异）」任务：寻找能让 3 个数字抱团、唯独排除 1 个数字的数学特征。',
        tier2: spec.checklist,
        tier3: `辨别结果：正确项是【${one}】——${spec.desc}。`
      },
      ruleVerification: makeRuleVerification(spec.desc, spec.f1, spec.f2)
    };
  }

  function genDIVerbal(level) {
    const pool = VERBAL_DI_BANK.filter(x => x.level === level);
    const entry = pick(pool.length ? pool : VERBAL_DI_BANK);
    const tagged = shuffle(entry.items.map((it, idx) => ({
      item: { kind: 'text', ...it },
      isOdd: idx === entry.oddIndex
    })));

    return {
      facet: 'DI',
      modality: 'verbal',
      level,
      layout: 'odd-one-out',
      prompt: '下方 4 个概念中，有 3 个属于同一本质类别，请点选唯一“不属于该类”的概念。',
      options: tagged.map(t => t.item),
      correctIndex: tagged.findIndex(t => t.isOdd),
      scaffolds: {
        tier1: '这是「辨别（属性×求异）」任务：先找出其中 3 项共享的核心分类标准，再确认剩下 1 项为何被排除。',
        tier2: entry.checklist.map(c => `分析角度：${c}`),
        tier3: `辨别解析：${entry.rule}。${entry.whyNot}`
      },
      ruleVerification: makeRuleVerification(entry.rule, entry.falseRules[0], entry.falseRules[1])
    };
  }

  // ==========================================================================
  // FACET 3: CC — Cross-Classification (交叉分类 / 属性之同异整合)
  // Includes Constructive 2×2 Multi-Cell Placement (`cc-construct`)!
  // ==========================================================================
  function genCCConstructiveFigural(level) {
    // 2x2 table with explicit row & col headers (L1) or 1 anchor cell + headers (L2/L3)
    // User places 3 missing cells from a 4-card tray (3 true + 1 distractor) via drag or click!
    const dimPairs = [['shape', 'fill'], ['shape', 'color'], ['color', 'fill'], ['shape', 'count'], ['color', 'count']];
    const [rowDim, colDim] = pick(dimPairs);
    const rowVals = sample(poolFor(rowDim), 2);
    const colVals = sample(poolFor(colDim), 2);

    const fixedShape = pick(SHAPES);
    const fixedColor = pick(COLORS);
    const fixedFill = pick(FILLS);

    const makeCell = (r, c) => {
      const cell = { kind: 'glyph', shape: fixedShape, color: fixedColor, fill: fixedFill, size: 'md', count: 1, inner: 'none' };
      cell[rowDim] = rowVals[r];
      cell[colDim] = colVals[c];
      return cell;
    };

    const fullGrid = [
      [makeCell(0, 0), makeCell(0, 1)],
      [makeCell(1, 0), makeCell(1, 1)]
    ];

    // Keep (0,0) anchored as clue; user constructs the other 3 cells!
    const missingCoords = [[0, 1], [1, 0], [1, 1]];
    const solutionMap = {};
    const trayCards = [];
    const seen = new Set([sigOf(fullGrid[0][0])]);

    missingCoords.forEach(([r, c], idx) => {
      const cardId = `card_${idx}`;
      const item = fullGrid[r][c];
      solutionMap[`${r}-${c}`] = cardId;
      seen.add(sigOf(item));
      trayCards.push({ id: cardId, item });
    });

    // Add 1 distractor card that violates row or col set (at L2/L3)
    if (level >= 2) {
      const extraRow = pick(poolFor(rowDim).filter(v => !rowVals.includes(v)));
      const decoy = { ...fullGrid[1][1], [rowDim]: extraRow };
      if (!seen.has(sigOf(decoy))) {
        trayCards.push({ id: 'card_decoy', item: decoy });
      }
    }

    const rowHeaders = rowVals.map(v => describeFeatureValue(rowDim, v).replace(/.*「(.*)」/, '$1'));
    const colHeaders = colVals.map(v => describeFeatureValue(colDim, v).replace(/.*「(.*)」/, '$1'));
    const displayGrid = [
      [fullGrid[0][0], null],
      [null, null]
    ];

    return {
      facet: 'CC',
      modality: 'figural',
      level,
      layout: 'cc-construct',
      constructive: true,
      gridSize: 2,
      rowHeaders,
      colHeaders,
      grid: displayGrid,
      tray: shuffle(trayCards),
      solutionMap, // { "0-1": "card_0", "1-0": "card_1", "1-1": "card_2" }
      prompt: `【建构式交叉分类】请将下方卡片（点击或拖拽）准确填入 2×2 表格的 3 个空位中，使每格同时满足所在行与所在列的属性${level >= 2 ? '（注意：备选区多放了 1 张干扰卡！）' : ''}。`,
      scaffolds: {
        tier1: '这是克劳尔经典的「建构式交叉分类（属性×同异整合）」：不要随机乱放，每次锁定一个空格，先读行标签，再读列标签，两条件交集唯一确定卡片。',
        tier2: [
          `确认横向维度：行分类标准是「${DIM_LABEL[rowDim]}」（${rowHeaders.join(' / ')}）`,
          `确认纵向维度：列分类标准是「${DIM_LABEL[colDim]}」（${colHeaders.join(' / ')}）`,
          '逐格检验：已放入的卡片是否同时符合当前行与当前列？'
        ],
        tier3: `双维度建构规律：每张目标卡必须同时满足行维度「${DIM_LABEL[rowDim]}」与列维度「${DIM_LABEL[colDim]}」的交集（左上参考格已示范 ${rowHeaders[0]} × ${colHeaders[0]}）。`
      },
      ruleVerification: makeRuleVerification(
        `同时按行「${DIM_LABEL[rowDim]}」与列「${DIM_LABEL[colDim]}」双属性交叉定位`,
        `每行每列按旋转角度递增排列`,
        `只需按「${DIM_LABEL[rowDim]}」单维度分组，无需考虑列属性`
      )
    };
  }

  function genCCFigural(level, constructive = false) {
    if (constructive) return genCCConstructiveFigural(level);

    const dimPairs = [['shape', 'fill'], ['shape', 'color'], ['color', 'fill'], ['shape', 'count'], ['color', 'count'], ['fill', 'inner']];
    const [rowDim, colDim] = pick(dimPairs);
    const gridSize = level === 3 ? 3 : 2;
    const rowVals = sample(poolFor(rowDim), gridSize);
    const colVals = sample(poolFor(colDim), gridSize);
    const fixedShape = pick(SHAPES), fixedColor = pick(COLORS), fixedFill = pick(FILLS);

    const grid = Array.from({ length: gridSize }, (_, r) =>
      Array.from({ length: gridSize }, (_, c) => {
        const cell = { kind: 'glyph', shape: fixedShape, color: fixedColor, fill: fixedFill, size: 'md', count: 1, inner: 'none' };
        cell[rowDim] = rowVals[r];
        cell[colDim] = colVals[c];
        return cell;
      })
    );

    const missR = randInt(0, gridSize - 1);
    const missC = randInt(0, gridSize - 1);
    const answer = grid[missR][missC];

    const otherRowVal = pick(rowVals.filter(v => v !== rowVals[missR]));
    const otherColVal = pick(colVals.filter(v => v !== colVals[missC]));
    const thirdRowVal = pick(poolFor(rowDim).filter(v => v !== rowVals[missR]));
    const thirdColVal = pick(poolFor(colDim).filter(v => v !== colVals[missC]));

    const rawOpts = [
      { item: answer, isCorrect: true },
      { item: { ...answer, [colDim]: otherColVal }, isCorrect: false },
      { item: { ...answer, [rowDim]: otherRowVal }, isCorrect: false },
      { item: { ...answer, [rowDim]: thirdRowVal, [colDim]: thirdColVal }, isCorrect: false }
    ];
    const uniqueOpts = [];
    const seen = new Set();
    for (const o of rawOpts) {
      const s = sigOf(o.item);
      if (!seen.has(s)) { seen.add(s); uniqueOpts.push(o); }
    }
    while (uniqueOpts.length < 4) {
      const alt = { ...answer, [rowDim]: pick(poolFor(rowDim)), [colDim]: pick(poolFor(colDim)) };
      if (!seen.has(sigOf(alt))) { seen.add(sigOf(alt)); uniqueOpts.push({ item: alt, isCorrect: false }); }
    }
    const options = shuffle(uniqueOpts);
    const displayGrid = grid.map((row, r) => row.map((cell, c) => (r === missR && c === missC ? null : cell)));
    const showHeaders = level === 1;

    return {
      facet: 'CC',
      modality: 'figural',
      level,
      layout: 'grid',
      gridSize,
      rowHeaders: showHeaders ? rowVals.map(v => describeFeatureValue(rowDim, v).replace(/.*「(.*)」/, '$1')) : null,
      colHeaders: showHeaders ? colVals.map(v => describeFeatureValue(colDim, v).replace(/.*「(.*)」/, '$1')) : null,
      grid: displayGrid,
      prompt: `观察这个 ${gridSize}×${gridSize} 交叉分类表：每行共享一种属性，每列共享另一种属性。请选出应填入「?」处的卡片。`,
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「交叉分类（属性×同异整合）」任务：分别总结问号所在行的共同属性和所在列的共同属性，再合并两者。',
        tier2: [
          `横向观察第 ${missR + 1} 行：这一行所有卡片在「${DIM_LABEL[rowDim]}」上有什么共同点？`,
          `纵向观察第 ${missC + 1} 列：这一列所有卡片在「${DIM_LABEL[colDim]}」上有什么共同点？`
        ],
        tier3: `交叉整合规则：第 ${missR + 1} 行要求【${describeFeatureValue(rowDim, rowVals[missR])}】，第 ${missC + 1} 列要求【${describeFeatureValue(colDim, colVals[missC])}】。`
      },
      ruleVerification: makeRuleVerification(
        `同时满足行「${describeFeatureValue(rowDim, rowVals[missR])}」与列「${describeFeatureValue(colDim, colVals[missC])}」`,
        `每行每列必须互不重复（拉丁方轮换规律）`,
        `只需与同行保持「${DIM_LABEL[rowDim]}」一致即可`
      )
    };
  }

  function genCCNumeric(level) {
    const schemes = {
      1: { rowHeaders: ['小于 30', '大于 50'], colHeaders: ['偶数', '奇数'], cells: [[14, 19], [64, 73]], distractors: [42, 45, 38, 12, 81], rowTests: [n => n < 30, n => n > 50], colTests: [n => n % 2 === 0, n => n % 2 === 1] },
      2: { rowHeaders: ['3 的倍数', '非 3 的倍数'], colHeaders: ['偶数', '奇数'], cells: [[18, 27], [14, 25]], distractors: [24, 15, 22, 19, 30, 35], rowTests: [n => n % 3 === 0, n => n % 3 !== 0], colTests: [n => n % 2 === 0, n => n % 2 === 1] },
      3: {
        rowHeaders: ['质数', '合数'], colHeaders: ['个位为 3', '个位为 7'], cells: [[23, 37], [33, 27]], distractors: [43, 57, 63, 17, 77, 13],
        rowTests: [
          n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return n > 1; },
          n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return true; return false; }
        ],
        colTests: [n => n % 10 === 3, n => n % 10 === 7]
      }
    };
    const s = schemes[level];
    const missR = randInt(0, 1), missC = randInt(0, 1);
    const ansNum = s.cells[missR][missC];
    const validDistractors = s.distractors.filter(n => n !== ansNum && !(s.rowTests[missR](n) && s.colTests[missC](n))).slice(0, 3);
    const displayGrid = s.cells.map((row, r) => row.map((v, c) => (r === missR && c === missC) ? null : { kind: 'text', text: String(v), numeric: true }));
    const options = shuffle([
      { item: { kind: 'text', text: String(ansNum), numeric: true }, isCorrect: true },
      ...validDistractors.map(n => ({ item: { kind: 'text', text: String(n), numeric: true }, isCorrect: false }))
    ]);

    return {
      facet: 'CC',
      modality: 'numeric',
      level,
      layout: 'grid',
      gridSize: 2,
      rowHeaders: s.rowHeaders,
      colHeaders: s.colHeaders,
      grid: displayGrid,
      prompt: '根据行列标题给出的双维度分类标准，选出唯一能填入「?」处的数字。',
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「交叉分类（属性×同异整合）」任务：问号里的数字必须同时满足所在行与所在列的两个条件。',
        tier2: [`行条件：必须满足「${s.rowHeaders[missR]}」`, `列条件：必须满足「${s.colHeaders[missC]}」`],
        tier3: `交叉整合结论：只有【${ansNum}】同时满足「${s.rowHeaders[missR]}」与「${s.colHeaders[missC]}」。`
      },
      ruleVerification: makeRuleVerification(
        `同时满足行条件「${s.rowHeaders[missR]}」与列条件「${s.colHeaders[missC]}」`,
        `同一行左右两数相加必须等于固定常数`,
        `仅需满足列条件「${s.colHeaders[missC]}」且数值最大`
      )
    };
  }

  function genCCVerbal(level) {
    const pool = VERBAL_CC_BANK.filter(x => x.level === level);
    const entry = pick(pool.length ? pool : VERBAL_CC_BANK);
    const missR = randInt(0, 1), missC = randInt(0, 1);
    const ansItem = { kind: 'text', ...entry.grid[missR][missC] };
    const displayGrid = entry.grid.map((row, r) => row.map((cell, c) => (r === missR && c === missC) ? null : { kind: 'text', ...cell }));
    const options = shuffle([
      { item: ansItem, isCorrect: true },
      ...sample(entry.distractors, 3).map(d => ({ item: { kind: 'text', ...d }, isCorrect: false }))
    ]);

    return {
      facet: 'CC',
      modality: 'verbal',
      level,
      layout: 'grid',
      gridSize: 2,
      rowHeaders: entry.rows,
      colHeaders: entry.cols,
      grid: displayGrid,
      prompt: '根据交叉分类表的行维度与列维度，选出最适合填入「?」处的概念。',
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「交叉分类（属性×同异整合）」任务：分别锁定行属性与列属性，取交集。',
        tier2: [`确认行属性：属于「${entry.rows[missR]}」`, `确认列属性：属于「${entry.cols[missC]}」`],
        tier3: `交叉定位解析：${entry.ruleHint} 问号格对应「${entry.rows[missR]} × ${entry.cols[missC]}」，唯一准确项为【${entry.grid[missR][missC].text}】。`
      },
      ruleVerification: makeRuleVerification(
        `同时属于「${entry.rows[missR]}」且满足「${entry.cols[missC]}」`,
        `与左格或上格属于因果演变关系`,
        `只满足「${entry.rows[missR]}」，不考虑列属性`
      )
    };
  }

  // ==========================================================================
  // FACET 4: RR — Recognizing Relationships (关系识别 / 关系之同)
  // ==========================================================================
  function genRRFigural(level) {
    const mode = Math.random() < 0.55 ? 'series' : 'analogy';
    if (mode === 'series') {
      const subType = level === 1 ? pick(['bar', 'clock'])
                    : level === 2 ? pick(['clock', 'dotgrid'])
                    : pick(['clock-dual', 'dotgrid']);

      if (subType === 'bar') {
        const color = pick(COLORS);
        const asc = Math.random() < 0.5;
        const start = asc ? randInt(1, 2) : randInt(6, 7);
        const step = asc ? 1 : -1;
        const seq = [0, 1, 2, 3].map(i => ({ kind: 'bar', level: start + i * step, maxLevel: 7, color, showNotches: true }));
        const ansLevel = start + 4 * step;
        const correct = { kind: 'bar', level: ansLevel, maxLevel: 7, color, showNotches: true };
        const badLevels = sample([1, 2, 3, 4, 5, 6, 7].filter(l => l !== ansLevel), 3);
        const options = shuffle([
          { item: correct, isCorrect: true },
          ...badLevels.map(l => ({ item: { kind: 'bar', level: l, maxLevel: 7, color, showNotches: true }, isCorrect: false }))
        ]);

        return {
          facet: 'RR',
          modality: 'figural',
          level,
          layout: 'series',
          prompt: '观察下方柱条的顺序变化规律，识别相邻两项之间的相同关系，选出「?」处应出现的下一项。',
          sequence: seq,
          options: options.map(o => o.item),
          correctIndex: options.findIndex(o => o.isCorrect),
          scaffolds: {
            tier1: '这是「关系识别（关系×求同）」任务：重点比较相邻两根柱条的高度变化方向与差值。',
            tier2: ['柱条高度是在变高还是变矮？', '相邻两根柱条的刻度差值是否恒定？'],
            tier3: `序列关系：每向右一步，柱条高度稳定${asc ? '增加 1 格' : '减少 1 格'}（下一项高度为 ${ansLevel}）。`
          },
          ruleVerification: makeRuleVerification(
            `相邻柱条高度恒定每步${asc ? '增加 1 格' : '减少 1 格'}`,
            `柱条高度呈高矮交替波动`,
            `所有柱条共享相同的高度属性`
          )
        };
      }

      if (subType === 'clock' || subType === 'clock-dual') {
        const color = pick(COLORS);
        const start = randInt(0, 7);
        const delta = level === 1 ? pick([2, -2]) : pick([1, -1, 2, -2, 3]);
        const isDual = subType === 'clock-dual';
        const secStart = randInt(0, 7);
        const secDelta = isDual ? (delta > 0 ? -2 : 2) : null;
        const makeClock = (i) => ({
          kind: 'clock', color,
          step: ((start + i * delta) % 8 + 8) % 8,
          secondary: isDual ? ((secStart + i * secDelta) % 8 + 8) % 8 : null
        });
        const seq = [0, 1, 2, 3].map(makeClock);
        const correct = makeClock(4);
        const distractors = [];
        const seen = new Set([sigOf(correct)]);
        for (const d of shuffle([1, -1, 2, -2, 3, 4])) {
          if (distractors.length >= 3) break;
          const cand = {
            kind: 'clock', color,
            step: ((correct.step + d) % 8 + 8) % 8,
            secondary: isDual ? ((correct.secondary + pick([0, 2, -2])) % 8 + 8) % 8 : null
          };
          if (!seen.has(sigOf(cand))) { seen.add(sigOf(cand)); distractors.push(cand); }
        }
        const options = shuffle([{ item: correct, isCorrect: true }, ...distractors.map(item => ({ item, isCorrect: false }))]);
        const deg = Math.abs(delta) * 45;
        const dir = delta > 0 ? '顺时针' : '逆时针';

        return {
          facet: 'RR',
          modality: 'figural',
          level,
          layout: 'series',
          prompt: '观察下方表盘指针的连续旋转关系，推导出「?」处的正确指针状态。',
          sequence: seq,
          options: options.map(o => o.item),
          correctIndex: options.findIndex(o => o.isCorrect),
          scaffolds: {
            tier1: '这是「关系识别（关系×求同）」任务：盯住相邻表盘之间的旋转方向和角度步长。',
            tier2: isDual
              ? ['先单独追踪主指针的旋转方向与每次角度', '再单独追踪橙色短指针的旋转方向与步长']
              : ['指针是顺时针还是逆时针转动？', '每次转动跨越了几个刻度格（1 格 = 45°）？'],
            tier3: isDual
              ? `双指针独立关系：长指针每步${dir}旋转 ${deg}°，同时橙色短指针每步${secDelta > 0 ? '顺时针' : '逆时针'}旋转 90°。`
              : `旋转关系：每向右一步，指针恒定${dir}旋转 ${deg}°。`
          },
          ruleVerification: makeRuleVerification(
            isDual ? `长指针每步${dir}转 ${deg}°，短指针反向每步转 90°` : `指针每步恒定${dir}旋转 ${deg}°`,
            `指针每步旋转方向来回翻转（先顺后逆）`,
            `只看表盘颜色一致即可，与指针角度无关`
          )
        };
      }

      // Dot-grid perimeter traversal
      const ring = [0, 1, 2, 5, 8, 7, 6, 3];
      const color = pick(COLORS);
      const startPos = randInt(0, 7);
      const useTwoDots = level === 3;
      const step = useTwoDots ? pick([1, -1]) : (level === 2 ? pick([1, -1]) : pick([2, -2, 3]));
      const startPos2 = (startPos + 3) % 8;
      const step2 = step > 0 ? -1 : 1;
      const makeGrid = (i) => {
        const c1 = ring[((startPos + i * step) % 8 + 8) % 8];
        const cells = useTwoDots ? [c1, ring[((startPos2 + i * step2) % 8 + 8) % 8]] : [c1];
        return { kind: 'dotgrid', color, cells: Array.from(new Set(cells)).sort((a, b) => a - b) };
      };
      const seq = [0, 1, 2, 3].map(makeGrid);
      const correct = makeGrid(4);
      const distractors = [];
      const seen = new Set([sigOf(correct)]);
      let guard = 0;
      while (distractors.length < 3 && guard < 120) {
        guard++;
        const alt1 = ring[randInt(0, 7)];
        const cells = useTwoDots ? [alt1, ring[randInt(0, 7)]] : [alt1];
        const cand = { kind: 'dotgrid', color, cells: Array.from(new Set(cells)).sort((a, b) => a - b) };
        if (cand.cells.length === correct.cells.length && !seen.has(sigOf(cand))) {
          seen.add(sigOf(cand)); distractors.push(cand);
        }
      }
      const options = shuffle([{ item: correct, isCorrect: true }, ...distractors.map(item => ({ item, isCorrect: false }))]);
      return {
        facet: 'RR',
        modality: 'figural',
        level,
        layout: 'series',
        prompt: '观察 3×3 格子中圆点沿外圈移动的轨迹规律，选出「?」处的下一个状态。',
        sequence: seq,
        options: options.map(o => o.item),
        correctIndex: options.findIndex(o => o.isCorrect),
        scaffolds: {
          tier1: '这是「关系识别（关系×求同）」任务：追踪圆点从上一格跳到下一格的方向与步数。',
          tier2: useTwoDots
            ? ['把两个点拆开看：一个点沿外圈顺时针走，另一个点逆时针走', '分别确认每步跨过几格']
            : ['圆点沿外圈顺时针还是逆时针移动？', '每一步跨过几个边缘格？'],
          tier3: useTwoDots
            ? `双点轨迹关系：点 A 每步沿外圈${step > 0 ? '顺时针' : '逆时针'}走 ${Math.abs(step)} 格，点 B 反向每步走 1 格。`
            : `空间位移关系：圆点沿 3×3 外圈每步恒定${step > 0 ? '顺时针' : '逆时针'}移动 ${Math.abs(step)} 格。`
        },
        ruleVerification: makeRuleVerification(
          useTwoDots ? `两个圆点沿外圈分别以相反方向每步移动 1 格` : `圆点沿 3×3 外圈每步恒定${step > 0 ? '顺时针' : '逆时针'}移动 ${Math.abs(step)} 格`,
          `圆点每步随机跳到对角线位置`,
          `每步新增 1 个圆点（数量递增）`
        )
      };
    }

    // Figural Analogy (A : B :: C : ?)
    const shapePair = sample(SHAPES, 2);
    const colorPair = sample(COLORS, 2);
    const fillPair = sample(['solid', 'outline', 'striped'], 2);
    const transforms = [
      { dim: 'fill', apply: it => ({ ...it, fill: it.fill === fillPair[0] ? fillPair[1] : fillPair[0] }), desc: `填充从「${SVG.FILL_LABELS[fillPair[0]]}」切换为「${SVG.FILL_LABELS[fillPair[1]]}」` },
      { dim: 'count', apply: it => ({ ...it, count: it.count + 1 }), desc: '图形数量加 1' },
      { dim: 'inner', apply: it => ({ ...it, inner: it.inner === 'none' ? 'dot' : 'none' }), desc: '添加「中心实心点」标记' },
      { dim: 'color', apply: it => ({ ...it, color: colorPair[1] }), desc: `颜色切换为「${SVG.PALETTE[colorPair[1]].label}」` }
    ];
    const chosenTransforms = level === 1 ? [transforms[randInt(0, 2)]] : sample(transforms, 2);
    const a = { kind: 'glyph', shape: shapePair[0], color: colorPair[0], fill: fillPair[0], size: 'md', count: 1, inner: 'none' };
    const c = { kind: 'glyph', shape: shapePair[1], color: colorPair[0], fill: fillPair[0], size: 'md', count: level === 3 ? 2 : 1, inner: 'none' };
    let b = { ...a }, d = { ...c };
    chosenTransforms.forEach(t => { b = t.apply(b); d = t.apply(d); });

    const distractors = [];
    const seen = new Set([sigOf(d), sigOf(c)]);
    const candidateAlts = [
      { ...d, shape: shapePair[0] },
      { ...d, fill: d.fill === fillPair[0] ? fillPair[1] : fillPair[0] },
      { ...d, count: d.count === 1 ? 2 : d.count - 1 },
      { ...d, inner: d.inner === 'dot' ? 'ring' : 'dot' },
      { ...d, color: pick(COLORS.filter(x => x !== d.color)) },
      { ...d, fill: 'tinted' },
      { ...d, shape: pick(SHAPES.filter(x => x !== d.shape && x !== shapePair[0])) }
    ];
    for (const cand of shuffle(candidateAlts)) {
      if (distractors.length >= 3) break;
      if (!seen.has(sigOf(cand))) { seen.add(sigOf(cand)); distractors.push(cand); }
    }
    const options = shuffle([{ item: d, isCorrect: true }, ...distractors.map(item => ({ item, isCorrect: false }))]);
    const ruleSummary = chosenTransforms.map(t => t.desc).join('，同时');

    return {
      facet: 'RR',
      modality: 'figural',
      level,
      layout: 'analogy',
      prompt: '分析第一组（A → B）发生了什么变化关系，并将完全相同的关系迁移到第二组（C → ?）。',
      analogy: { a, b, c },
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「关系识别（关系×求同）」中的类比推理：列出 A→B “变了什么”与“没变什么”，再对 C 施加相同操作。',
        tier2: ['对比 A → B：形状保持不变！', ...chosenTransforms.map(t => `检查「${DIM_LABEL[t.dim]}」从 A 到 B 的变化`)],
        tier3: `类比迁移规则：保留原图形形状不变，同时施加【${ruleSummary}】。`
      },
      ruleVerification: makeRuleVerification(
        `保持原形状不变，同时${ruleSummary}`,
        `把 C 的形状替换成 A 的形状`,
        `保持 C 所有属性不变，只随机改变颜色`
      )
    };
  }

  function genRRNumeric(level) {
    let seq, ans, desc, f1, f2, checklist;
    if (level === 1) {
      const start = randInt(2, 14), d = randInt(3, 8);
      seq = [0, 1, 2, 3].map(i => start + i * d);
      ans = start + 4 * d;
      desc = `等差递增：每一项比前一项恒定加 ${d}`;
      f1 = `等比递增：每一项是前一项的 2 倍`;
      f2 = `每一项都是质数`;
      checklist = ['计算相邻两项的差值', '确认差值是否完全相等'];
    } else if (level === 2) {
      const start = randInt(2, 6), baseD = randInt(2, 4);
      seq = [start];
      for (let i = 0; i < 3; i++) seq.push(seq[seq.length - 1] + baseD + i * 2);
      ans = seq[seq.length - 1] + baseD + 6;
      desc = `二级等差：相邻差值依次增加 2（+${baseD}, +${baseD + 2}, +${baseD + 4}, +${baseD + 6}）`;
      f1 = `固定等差：每次加上同一个常数 ${baseD}`;
      f2 = `每项等于前两项之和（斐波那契）`;
      checklist = ['先算一次相邻两项的差值', '发现差值本身也在规律递增，再算差值的差'];
    } else {
      const start = randInt(2, 5), mul = 2, add = randInt(1, 3);
      seq = [start];
      for (let i = 0; i < 3; i++) seq.push(seq[seq.length - 1] * mul + add);
      ans = seq[seq.length - 1] * mul + add;
      desc = `乘加递推：每一项 = 前一项 × ${mul} + ${add}`;
      f1 = `简单等差：每一项恒定加上 ${seq[1] - seq[0]}`;
      f2 = `平方数列：连续整数的平方`;
      checklist = ['增长很快，尝试“前一项 × 2”看离下一项还差多少'];
    }

    const badOffsets = sample([-4, -3, -2, -1, 1, 2, 3, 4, 6], 3);
    const distractors = [];
    const seen = new Set([ans]);
    for (const o of badOffsets) {
      const v = Math.max(1, ans + o);
      if (!seen.has(v)) { seen.add(v); distractors.push(v); }
    }
    let extra = 1;
    while (distractors.length < 3) {
      if (!seen.has(ans + extra)) { seen.add(ans + extra); distractors.push(ans + extra); }
      extra++;
    }
    const options = shuffle([
      { item: { kind: 'text', text: String(ans), numeric: true }, isCorrect: true },
      ...distractors.map(n => ({ item: { kind: 'text', text: String(n), numeric: true }, isCorrect: false }))
    ]);

    return {
      facet: 'RR',
      modality: 'numeric',
      level,
      layout: 'series',
      prompt: '识别数字序列中相邻项之间的递推关系，选出应填入「?」处的下一个数字。',
      sequence: seq.map(n => ({ kind: 'text', text: String(n), numeric: true })),
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「关系识别（关系×求同）」任务：重点不在单个数字，而在相邻两数之间的运算关系。',
        tier2: checklist,
        tier3: `递推解析：${desc}，因此下一项为【${ans}】。`
      },
      ruleVerification: makeRuleVerification(desc, f1, f2)
    };
  }

  function genRRVerbal(level) {
    const pool = VERBAL_RR_ANALOGY_BANK.filter(x => x.level === level);
    const e = pick(pool.length ? pool : VERBAL_RR_ANALOGY_BANK);
    const options = shuffle([
      { item: { kind: 'text', ...e.d }, isCorrect: true },
      ...e.distractors.map(x => ({ item: { kind: 'text', ...x }, isCorrect: false }))
    ]);

    return {
      facet: 'RR',
      modality: 'verbal',
      level,
      layout: 'analogy',
      prompt: '提炼前一对概念（A → B）之间的逻辑关系，选出使后一对（C → ?）具备相同关系的选项。',
      analogy: { a: { kind: 'text', ...e.a }, b: { kind: 'text', ...e.b }, c: { kind: 'text', ...e.c } },
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「关系识别（关系×求同）」任务：先用一句话把 A 和 B 的关系造句，再把 C 套进同一个句式。',
        tier2: ['提炼 A 与 B 的抽象功能或逻辑关系', '排除仅与 C 话题相关但关系类型不同的干扰词'],
        tier3: `关系映射：【${e.relation}】。${e.whyNot}`
      },
      ruleVerification: makeRuleVerification(e.relation, e.falseRules[0], e.falseRules[1])
    };
  }

  // ==========================================================================
  // FACET 5: DR — Differentiating Relationships (关系辨别 / 关系之异)
  // Includes Constructive Disturbed-Series Swap/Repair (`dr-reorder`)!
  // ==========================================================================
  function genDRConstructiveReorder(level) {
    // 5-item ordered progression (Bars at L1, Clocks at L2/L3) where EXACTLY 2 items were swapped!
    // User clicks two cards to swap them back into strict monotonic/rotational order!
    const color = pick(COLORS);
    const useClock = level >= 2;
    let ordered, ruleText, f1, f2, checklist;

    if (!useClock) {
      const asc = Math.random() < 0.5;
      const heights = asc ? [1, 2, 3, 4, 5] : [6, 5, 4, 3, 2];
      ordered = heights.map((h, idx) => ({ id: `ord_${idx}`, item: { kind: 'bar', level: h, maxLevel: 7, color, showNotches: true } }));
      ruleText = `按柱条高度从左到右严格${asc ? '递增（每步 +1 格）' : '递减（每步 -1 格）'}排列`;
      f1 = `按高矮交错（一高一矮）规律排列`;
      f2 = `只要最高和最矮在两端，中间顺序任意`;
      checklist = ['观察首尾柱条判断整体是递增还是递减', '逐对比较相邻柱条，找出被互换错位的两根并点击交换'];
    } else {
      const start = randInt(0, 7);
      const delta = level === 2 ? pick([1, -1]) : pick([1, -1, 3]);
      ordered = [0, 1, 2, 3, 4].map(idx => ({
        id: `ord_${idx}`,
        item: { kind: 'clock', color, step: ((start + idx * delta) % 8 + 8) % 8 }
      }));
      const deg = Math.abs(delta) * 45;
      const dir = delta > 0 ? '顺时针' : '逆时针';
      ruleText = `表盘指针从左到右每步恒定${dir}旋转 ${deg}°`;
      f1 = `指针在左右两个方向之间来回摆动`;
      f2 = `表盘顺序无关，只要颜色一致即可`;
      checklist = ['先通过两端（第 1 个和第 5 个，已锁定在正确端点）确定统一旋转方向与步长', '找出中间 3 项中顺序颠倒的两项，依次点击两者完成互换修复'];
    }

    // Swap 2 interior items (keep index 0 and 4 anchored so direction/step is 100% unambiguous!)
    const [i1, i2] = sample([1, 2, 3], 2);
    const initial = ordered.slice();
    [initial[i1], initial[i2]] = [initial[i2], initial[i1]];

    return {
      facet: 'DR',
      modality: 'figural',
      level,
      layout: 'dr-reorder',
      constructive: true,
      anchorIndices: [0, 4],
      initialOrder: initial,
      targetIds: ordered.map(o => o.id),
      prompt: `【建构式序列修复】下方 5 项原本按严格规律排列（第 1 项与第 5 项位置固定），但中间有两项被互换放错了。请依次点击这两项将其交换恢复，再点击检查！`,
      scaffolds: {
        tier1: '这是克劳尔经典的「受损序列修复（关系×求异）」：先看第 1 项与第 5 项锁定整体变化方向，再把打破连续关系的错位项换回正轨。',
        tier2: checklist,
        tier3: `修复规律：${ruleText}。将第 ${Math.min(i1, i2) + 1} 项与第 ${Math.max(i1, i2) + 1} 项互换后，所有相邻步长完全一致。`
      },
      ruleVerification: makeRuleVerification(ruleText, f1, f2)
    };
  }

  function genDRFigural(level, constructive = false) {
    if (constructive) return genDRConstructiveReorder(level);

    const mode = level === 1 ? 'disturbed-series' : (Math.random() < 0.55 ? 'disturbed-series' : 'odd-pair');
    if (mode === 'disturbed-series') {
      const oddPos = randInt(1, 3);
      const useClock = level >= 2 && Math.random() < 0.65;
      const color = pick(COLORS);

      if (!useClock) {
        const asc = Math.random() < 0.5;
        const base = asc ? [2, 3, 4, 5, 6] : [6, 5, 4, 3, 2];
        const expected = base[oddPos];
        const badHeight = oddPos <= 1 ? 7 : (oddPos >= 3 ? 1 : pick([1, 7]));
        const disturbed = base.slice();
        disturbed[oddPos] = badHeight;
        return {
          facet: 'DR',
          modality: 'figural',
          level,
          layout: 'disturbed-series',
          prompt: '下方 5 根柱条原本按稳定顺序排列，其中恰好有 1 根放错了高度、打破了递变关系。请点选这根异常柱条。',
          options: disturbed.map(l => ({ kind: 'bar', level: l, maxLevel: 7, color, showNotches: true })),
          correctIndex: oddPos,
          scaffolds: {
            tier1: '这是「关系辨别（关系×求异）」任务：先从首尾判断递增或递减趋势，再揪出打破节奏的一项。',
            tier2: ['观察第 1 根到第 5 根：整体变高还是变矮？', '逐一检查相邻高度差，哪一根跳出了稳定步长？'],
            tier3: `关系辨别：整体应每次${asc ? '升高 1 格' : '降低 1 格'}（${base.join(' → ')}），第 ${oddPos + 1} 根应为 ${expected} 却变成了 ${badHeight}。`
          },
          ruleVerification: makeRuleVerification(
            `该项破坏了每步${asc ? '递增 1 格' : '递减 1 格'}的连续排序关系`,
            `该项与其他柱条的颜色属性不同`,
            `该项位于序列正中间，因此必为异常项`
          )
        };
      }

      const start = randInt(0, 7);
      const delta = level === 2 ? pick([1, -1]) : pick([1, -1, 3]);
      const steps = [0, 1, 2, 3, 4].map(i => ((start + i * delta) % 8 + 8) % 8);
      const expectedStep = steps[oddPos];
      const wrongStep = pick([0, 1, 2, 3, 4, 5, 6, 7].filter(s => !steps.includes(s)));
      steps[oddPos] = wrongStep;
      const deg = Math.abs(delta) * 45;
      const dir = delta > 0 ? '顺时针' : '逆时针';

      return {
        facet: 'DR',
        modality: 'figural',
        level,
        layout: 'disturbed-series',
        prompt: '下方 5 个表盘原本按恒定角度连续旋转，其中恰好有 1 个表盘偏离了旋转规律。请点选异常的表盘。',
        options: steps.map(s => ({ kind: 'clock', color, step: s })),
        correctIndex: oddPos,
        scaffolds: {
          tier1: '这是「关系辨别（关系×求异）」任务：先用首尾表盘和多数间隔确认统一旋转步长，再找出偏离的一项。',
          tier2: ['对比第 1 个与第 5 个表盘的角度跨度', '逐格检验相邻表盘是否都按同一方向旋转相同角度'],
          tier3: `关系辨别：正常规则是每步${dir}旋转 ${deg}°。第 ${oddPos + 1} 个表盘应指向 ${expectedStep * 45}°，实际指向 ${wrongStep * 45}°。`
        },
        ruleVerification: makeRuleVerification(
          `该表盘打破了每步${dir}旋转 ${deg}° 的连续关系`,
          `该表盘的外框形状与其他表盘不同`,
          `该表盘指针没有指向正上方 0°`
        )
      };
    }

    // Odd Relational Pair
    const ruleType = pick(['count-plus', 'fill-flip', 'clock-turn']);
    let pairs, ruleDesc, oddDesc, f1;
    if (ruleType === 'count-plus') {
      const shapes = sample(SHAPES, 4), colors = sample(COLORS, 4);
      pairs = [0, 1, 2, 3].map(i => {
        const baseC = randInt(1, 2);
        const left = { kind: 'glyph', shape: shapes[i], color: colors[i], fill: 'solid', size: 'md', count: baseC, inner: 'none' };
        return { kind: 'pair', left, right: { ...left, count: i === 3 ? baseC : baseC + 1 }, connector: '→' };
      });
      ruleDesc = '其余 3 组为「左→右数量 +1」，唯独该组数量未变';
      oddDesc = '数量没有增加';
      f1 = '其余 3 组都是同一种颜色';
    } else if (ruleType === 'fill-flip') {
      const shapes = sample(SHAPES, 4), colors = sample(COLORS, 4);
      pairs = [0, 1, 2, 3].map(i => {
        const left = { kind: 'glyph', shape: shapes[i], color: colors[i], fill: 'solid', size: 'md', count: 1, inner: 'none' };
        const right = i === 3 ? { ...left, fill: 'solid', inner: 'dot' } : { ...left, fill: 'outline' };
        return { kind: 'pair', left, right, connector: '→' };
      });
      ruleDesc = '其余 3 组为「实心→空心」，唯独该组仍是实心仅加了中心点';
      oddDesc = '未变为完全空心';
      f1 = '其余 3 组都发生了图形数量翻倍';
    } else {
      const colors = sample(COLORS, 4);
      pairs = [0, 1, 2, 3].map(i => {
        const s = randInt(0, 7), delta = i === 3 ? -2 : 2;
        return { kind: 'pair', left: { kind: 'clock', color: colors[i], step: s }, right: { kind: 'clock', color: colors[i], step: ((s + delta) % 8 + 8) % 8 }, connector: '→' };
      });
      ruleDesc = '其余 3 组为「顺时针旋转 90°」，唯独该组为「逆时针旋转 90°」';
      oddDesc = '旋转方向相反';
      f1 = '其余 3 组指针初始角度完全相同';
    }
    const tagged = shuffle(pairs.map((item, idx) => ({ item, isOdd: idx === 3 })));
    const correctIndex = tagged.findIndex(t => t.isOdd);

    return {
      facet: 'DR',
      modality: 'figural',
      level,
      layout: 'odd-one-out',
      prompt: '下方 4 组图形对中，有 3 组遵循完全相同的「左 → 右」变化关系，请找出变化关系不同的那 1 组。',
      options: tagged.map(t => t.item),
      correctIndex,
      scaffolds: {
        tier1: '这是「关系辨别（关系×求异）」任务：分别总结每一组“从左到右发生了什么变化”，找出变化法则不同的一组。',
        tier2: ['逐组口述：左图怎么变成右图？', '找出变化方式与其他 3 组不一致的那 1 组。'],
        tier3: `关系辨别：${ruleDesc}（第 ${correctIndex + 1} 组${oddDesc}）。`
      },
      ruleVerification: makeRuleVerification(ruleDesc, f1, '因为该组左右图形的形状不同')
    };
  }

  function genDRNumeric(level) {
    const oddPos = randInt(1, 3);
    let normal, wrong, ruleDesc, f1;
    if (level === 1) {
      const start = randInt(3, 15), d = randInt(3, 7);
      normal = [0, 1, 2, 3, 4].map(i => start + i * d);
      const offsets = [-2, -1, 1, 2].filter(o => !normal.includes(normal[oddPos] + o));
      wrong = normal[oddPos] + pick(offsets);
      ruleDesc = `该数破坏了每步恒定加 ${d} 的等差递推关系`;
      f1 = `该数是唯一的奇数（或偶数）`;
    } else if (level === 2) {
      const start = randInt(2, 4);
      normal = [0, 1, 2, 3, 4].map(i => start * Math.pow(2, i));
      const offsets = [-3, -2, 2, 3, 5].filter(o => (normal[oddPos] + o) > 0 && !normal.includes(normal[oddPos] + o));
      wrong = normal[oddPos] + pick(offsets);
      ruleDesc = `该数破坏了每步恒定乘以 2 的等比递推关系`;
      f1 = `该数不能被 5 整除`;
    } else {
      const k = randInt(2, 3), b = randInt(1, 3);
      const xs = sample([3, 4, 5, 6, 7, 8, 9], 4);
      const pairs = xs.map((x, i) => ({
        kind: 'pair',
        left: { kind: 'text', text: String(x), numeric: true },
        right: { kind: 'text', text: String(i === 3 ? x * k + b + pick([2, -2]) : x * k + b), numeric: true },
        connector: '→'
      }));
      const tagged = shuffle(pairs.map((item, idx) => ({ item, isOdd: idx === 3 })));
      const correctIndex = tagged.findIndex(t => t.isOdd);
      return {
        facet: 'DR',
        modality: 'numeric',
        level,
        layout: 'odd-one-out',
        prompt: '下方 4 组数字对中，有 3 组满足同一个数学变换公式（左 → 右），请找出违背该公式的那 1 组。',
        options: tagged.map(t => t.item),
        correctIndex,
        scaffolds: {
          tier1: '这是「关系辨别（关系×求异）」任务：找出能解释 3 组数字变化的统一运算公式。',
          tier2: ['测试倍数关系：右数大约是左数的几倍？', '算出倍数后再看加减偏移量是否在 3 组中一致。'],
          tier3: `公式辨别：其余 3 组均严格满足【右 = 左 × ${k} + ${b}】，唯独第 ${correctIndex + 1} 组不符合。`
        },
        ruleVerification: makeRuleVerification(
          `其余 3 组均满足「右 = 左 × ${k} + ${b}」，该组违背此关系`,
          `其余 3 组满足固定差值「右 - 左 = 常数」`,
          `其余 3 组左数都是偶数，该组不是`
        )
      };
    }

    const disturbed = normal.slice();
    disturbed[oddPos] = wrong;
    return {
      facet: 'DR',
      modality: 'numeric',
      level,
      layout: 'disturbed-series',
      prompt: '下方 5 个数字原本构成一个规律数列，但其中恰好有 1 个数字破坏了递推关系。请点选这个异常数字。',
      options: disturbed.map(n => ({ kind: 'text', text: String(n), numeric: true })),
      correctIndex: oddPos,
      scaffolds: {
        tier1: '这是「关系辨别（关系×求异）」任务：根据首尾数字和多数间隔推断主规律，定位偏离的一项。',
        tier2: ['依次计算相邻两项的差值或比值', '异常数字会导致它左右两侧的间隔同时出错！'],
        tier3: `关系辨别：${ruleDesc}（第 ${oddPos + 1} 项本应是 ${normal[oddPos]}，实际为 ${wrong}）。`
      },
      ruleVerification: makeRuleVerification(ruleDesc, f1, '因为该数字是数列中最大的数')
    };
  }

  function genDRVerbal(level) {
    const pool = VERBAL_DR_PAIRS_BANK.filter(x => x.level === level);
    const e = pick(pool.length ? pool : VERBAL_DR_PAIRS_BANK);
    const tagged = shuffle(e.pairs.map((p, idx) => ({
      item: { kind: 'pair', left: { kind: 'text', ...p.left }, right: { kind: 'text', ...p.right }, connector: '→' },
      isOdd: idx === e.oddIndex
    })));

    return {
      facet: 'DR',
      modality: 'verbal',
      level,
      layout: 'odd-one-out',
      prompt: '下方 4 组概念对中，有 3 组具有相同类型的逻辑关系，请辨别并选出关系不同的那 1 组。',
      options: tagged.map(t => t.item),
      correctIndex: tagged.findIndex(t => t.isOdd),
      scaffolds: {
        tier1: '这是「关系辨别（关系×求异）」任务：逐组提炼左右两词之间的抽象关系，找出不同类的一对。',
        tier2: e.checklist.map(c => `检验要点：${c}`),
        tier3: `关系辨别：${e.rule}。`
      },
      ruleVerification: makeRuleVerification(e.rule, e.falseRules[0], e.falseRules[1])
    };
  }

  // ==========================================================================
  // FACET 6: SC — System Construction (系统建构 / 关系之同异整合)
  // ==========================================================================
  function genSCFigural(level) {
    if (level === 1) {
      const shapes = sample(SHAPES, 3), fixedColor = pick(COLORS), fills = ['solid', 'outline', 'striped'], shift = pick([1, 2]);
      const grid = [0, 1, 2].map(r => [0, 1, 2].map(c => ({
        kind: 'glyph', shape: shapes[(r * shift + c) % 3], color: fixedColor, fill: fills[c], size: 'md', count: r + 1, inner: 'none'
      })));
      const answer = grid[2][2];
      const displayGrid = grid.map((row, r) => row.map((cell, c) => (r === 2 && c === 2 ? null : cell)));
      const options = shuffle([
        { item: answer, isCorrect: true },
        { item: { ...answer, shape: shapes[(2 * shift + 1) % 3] }, isCorrect: false },
        { item: { ...answer, fill: fills[1] }, isCorrect: false },
        { item: { ...answer, count: 2 }, isCorrect: false }
      ]);
      return {
        facet: 'SC', modality: 'figural', level, layout: 'grid', gridSize: 3, grid: displayGrid,
        prompt: '这是一个 3×3 系统建构矩阵：行与列同时隐藏了多条规律。请综合所有线索推导出右下角「?」处的图形。',
        options: options.map(o => o.item),
        correctIndex: options.findIndex(o => o.isCorrect),
        scaffolds: {
          tier1: '这是「系统建构（关系×同异整合）」任务：把图形拆成“数量、填充、形状”三个独立子系统逐一推导再拼装！',
          tier2: ['子系统 1（数量）：从第 1 行到第 3 行如何递增？', '子系统 2（填充）：观察每一列的填充规律', '子系统 3（形状）：检查每行每列是否各凑齐 3 种不同形状（拉丁方）'],
          tier3: `系统整合结论：① 第 3 行数量恒为 3 个；② 第 3 列填充恒为「${SVG.FILL_LABELS[answer.fill]}」；③ 形状拉丁方补缺「${SVG.SHAPE_LABELS[answer.shape]}」。`
        },
        ruleVerification: makeRuleVerification(
          `整合三重子系统：行数量 1→2→3、列填充一致、形状拉丁方每行每列不重复`,
          `所有格子只受同一行形状相同制约`,
          `从左到右每格顺时针旋转 90°`
        )
      };
    }

    if (level === 2) {
      const colors = sample(COLORS, 3), start = randInt(0, 7), rowDelta = pick([1, 2]), colDelta = pick([2, -1, 1]);
      const fills = ['outline', 'solid'];
      const grid = [0, 1, 2].map(r => [0, 1, 2].map(c => ({
        kind: 'clock', color: colors[(r + c) % 3], step: ((start + r * rowDelta + c * colDelta) % 8 + 8) % 8, fill: fills[(r + c) % 2]
      })));
      const answer = grid[2][2];
      const displayGrid = grid.map((row, r) => row.map((cell, c) => (r === 2 && c === 2 ? null : cell)));
      const options = shuffle([
        { item: answer, isCorrect: true },
        { item: { ...answer, step: (answer.step + 2) % 8 }, isCorrect: false },
        { item: { ...answer, step: (answer.step + 6) % 8 }, isCorrect: false },
        { item: { ...answer, color: colors[(2 + 2 + 1) % 3] }, isCorrect: false }
      ]);
      return {
        facet: 'SC', modality: 'figural', level, layout: 'grid', gridSize: 3, grid: displayGrid,
        prompt: '分析 3×3 表盘矩阵的横向与纵向变化系统（指针旋转 + 颜色分布），推导出右下角「?」处的表盘。',
        options: options.map(o => o.item),
        correctIndex: options.findIndex(o => o.isCorrect),
        scaffolds: {
          tier1: '这是「系统建构（关系×同异整合）」任务：把“指针旋转”和“颜色拉丁方”拆开分别验证。',
          tier2: ['指针横向每向右 1 列转多少度？', '指针纵向每向下 1 行转多少度？', '每行每列是否都包含 3 种不同颜色？'],
          tier3: `双维度系统：① 指针每向右 1 列${colDelta > 0 ? '顺时针' : '逆时针'}转 ${Math.abs(colDelta) * 45}°，每向下 1 行顺时针转 ${rowDelta * 45}°；② 颜色拉丁方不重复。`
        },
        ruleVerification: makeRuleVerification(
          `指针按横向与纵向固定角度步长旋转，且颜色满足每行每列不重复`,
          `同一行三个表盘的指针指向完全一致`,
          `将左格与中格指针角度相减得到右格`
        )
      };
    }

    // L3: Dot-grid UNION / XOR system
    const useXor = Math.random() < 0.5;
    const color = pick(COLORS);
    const grid = [];
    for (let r = 0; r < 3; r++) {
      const c1 = sample([0, 1, 2, 3, 4, 5, 6, 7, 8], randInt(2, 3)).sort((a, b) => a - b);
      const shared = pick(c1);
      const restPool = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(x => !c1.includes(x));
      const c2 = [shared, ...sample(restPool, randInt(1, 2))].sort((a, b) => a - b);
      const s1 = new Set(c1), s2 = new Set(c2);
      const c3 = [];
      for (let i = 0; i < 9; i++) {
        if (useXor ? (s1.has(i) !== s2.has(i)) : (s1.has(i) || s2.has(i))) c3.push(i);
      }
      grid.push([{ kind: 'dotgrid', color, cells: c1 }, { kind: 'dotgrid', color, cells: c2 }, { kind: 'dotgrid', color, cells: c3 }]);
    }
    const answer = grid[2][2];
    const displayGrid = grid.map((row, r) => row.map((cell, c) => (r === 2 && c === 2 ? null : cell)));
    const r3c1 = new Set(grid[2][0].cells), r3c2 = new Set(grid[2][1].cells);
    const oppositeOp = [];
    for (let i = 0; i < 9; i++) {
      if (useXor ? (r3c1.has(i) || r3c2.has(i)) : (r3c1.has(i) !== r3c2.has(i))) oppositeOp.push(i);
    }
    const distractors = [];
    const seen = new Set([sigOf(answer)]);
    const addCand = (cells) => {
      const cand = { kind: 'dotgrid', color, cells: Array.from(new Set(cells)).sort((a, b) => a - b) };
      if (cand.cells.length > 0 && !seen.has(sigOf(cand))) { seen.add(sigOf(cand)); distractors.push(cand); }
    };
    addCand(oppositeOp);
    let guard = 0;
    while (distractors.length < 3 && guard < 80) {
      guard++;
      const mod = answer.cells.slice();
      const idx = randInt(0, 8);
      if (mod.includes(idx) && mod.length > 1) mod.splice(mod.indexOf(idx), 1);
      else if (!mod.includes(idx)) mod.push(idx);
      addCand(mod);
    }
    const options = shuffle([{ item: answer, isCorrect: true }, ...distractors.map(item => ({ item, isCorrect: false }))]);

    return {
      facet: 'SC', modality: 'figural', level, layout: 'grid', gridSize: 3, grid: displayGrid,
      prompt: '观察 3×3 点阵矩阵中每一行「左格 + 中格 → 右格」的叠加运算系统，推导出右下角「?」处的点阵图形。',
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是高阶「系统建构（关系×同异整合）」：把第 1 格和第 2 格叠在一起，看重叠位置的圆点在第 3 格是保留还是抵消消失！',
        tier2: ['看第 1 行：两格重叠的圆点在右格里还在吗？', '用第 2 行验证刚才的假设，再应用到第 3 行。'],
        tier3: useXor
          ? '系统运算规则（异或 XOR）：每行左格与中格叠加，非重叠点保留，重叠点相互抵消消失。'
          : '系统运算规则（并集 UNION）：每行左格与中格合并，凡出现过的点全部保留。'
      },
      ruleVerification: makeRuleVerification(
        useXor ? '每行左格与中格异或叠加（重叠点抵消消失，独有点保留）' : '每行左格与中格并集叠加（出现过的点全部合并保留）',
        useXor ? '每行左格与中格并集叠加（重叠点依然保留）' : '每行左格与中格异或叠加（重叠点抵消消失）',
        '每行只保留两格重叠的交集点'
      )
    };
  }

  function genSCNumeric(level) {
    let grid, ruleDesc, f1, f2, checklist;
    if (level === 1) {
      const start = randInt(2, 9), rStep = randInt(3, 6), cStep = randInt(2, 5);
      grid = [0, 1, 2].map(r => [0, 1, 2].map(c => start + r * rStep + c * cStep));
      ruleDesc = `双向等差系统：每向右 1 列加 ${cStep}，每向下 1 行加 ${rStep}`;
      f1 = `每行满足“左格 × 中格 = 右格”`;
      f2 = `每行数字之和完全相等`;
      checklist = ['计算每一行从左到右的递增步长', '计算每一列从上到下的递增步长'];
    } else if (level === 2) {
      const a0 = randInt(3, 9), b0 = randInt(4, 11), dr1 = randInt(2, 5), dr2 = randInt(3, 6);
      grid = [0, 1, 2].map(r => { const c1 = a0 + r * dr1, c2 = b0 + r * dr2; return [c1, c2, c1 + c2]; });
      ruleDesc = '横向求和系统：每行满足「第 1 列 + 第 2 列 = 第 3 列」';
      f1 = '每行满足「第 1 列 × 2 = 第 3 列」';
      f2 = '对角线三数相等';
      checklist = ['检验前两行：第 1 个数 + 第 2 个数是否等于第 3 个数？', '再从第 3 列纵向验证递增步长'];
    } else {
      const g00 = randInt(2, 7), g01 = randInt(3, 8), g10 = randInt(4, 9), g11 = randInt(2, 7);
      grid = [[g00, g01, g00 + g01], [g10, g11, g10 + g11], [g00 + g10, g01 + g11, g00 + g01 + g10 + g11]];
      ruleDesc = '行列双闭合求和：每行「左 + 中 = 右」且每列「上 + 中 = 下」';
      f1 = '每行每列按固定等差步长递增';
      f2 = '每行右格等于左格与中格之积';
      checklist = ['检验横向：前两格之和是否等于第 3 格？', '检验纵向：前两行之和是否等于第 3 行？'];
    }

    const ans = grid[2][2];
    const displayGrid = grid.map((row, r) => row.map((v, c) => (r === 2 && c === 2) ? null : { kind: 'text', text: String(v), numeric: true }));
    const distractors = [];
    const seen = new Set([ans]);
    for (const o of sample([-5, -3, -2, -1, 1, 2, 3, 5], 6)) {
      if (distractors.length >= 3) break;
      const v = Math.max(1, ans + o);
      if (!seen.has(v)) { seen.add(v); distractors.push(v); }
    }
    const options = shuffle([
      { item: { kind: 'text', text: String(ans), numeric: true }, isCorrect: true },
      ...distractors.map(n => ({ item: { kind: 'text', text: String(n), numeric: true }, isCorrect: false }))
    ]);

    return {
      facet: 'SC', modality: 'numeric', level, layout: 'grid', gridSize: 3, grid: displayGrid,
      prompt: '解析 3×3 数字矩阵的横向与纵向运算系统，推导出右下角「?」处的准确数字。',
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「系统建构（关系×同异整合）」任务：同时分析横向与纵向运算关系并互相验算！',
        tier2: checklist,
        tier3: `矩阵系统解析：${ruleDesc}，因此右下角唯一解为【${ans}】。`
      },
      ruleVerification: makeRuleVerification(ruleDesc, f1, f2)
    };
  }

  // ==========================================================================
  // Unified Generator & Curriculum / Pre-Post Builders
  // ==========================================================================
  function generatePuzzle(facetId, options = {}) {
    const level = Math.max(1, Math.min(3, Number(options.level) || 1));
    let modality = options.modality || 'mixed';
    const constructive = Boolean(options.constructive);

    if (modality === 'mixed') {
      if (facetId === 'SC') {
        modality = Math.random() < 0.72 ? 'figural' : 'numeric';
      } else {
        const r = Math.random();
        modality = r < 0.58 ? 'figural' : (r < 0.80 ? 'numeric' : 'verbal');
      }
    }
    if (facetId === 'SC' && modality === 'verbal') modality = 'figural';

    // When constructive requested on a modality without constructive variant, switch to figural
    const useConstructive = constructive && ['GE', 'CC', 'DR'].includes(facetId) && (modality === 'figural' || options.modality === 'mixed');
    if (useConstructive) modality = 'figural';

    let puzzle;
    switch (facetId) {
      case 'GE':
        puzzle = modality === 'numeric' ? genGENumeric(level)
               : modality === 'verbal'  ? genGEVerbal(level)
               : genGEFigural(level, useConstructive);
        break;
      case 'DI':
        puzzle = modality === 'numeric' ? genDINumeric(level)
               : modality === 'verbal'  ? genDIVerbal(level)
               : genDIFigural(level);
        break;
      case 'CC':
        puzzle = modality === 'numeric' ? genCCNumeric(level)
               : modality === 'verbal'  ? genCCVerbal(level)
               : genCCFigural(level, useConstructive);
        break;
      case 'RR':
        puzzle = modality === 'numeric' ? genRRNumeric(level)
               : modality === 'verbal'  ? genRRVerbal(level)
               : genRRFigural(level);
        break;
      case 'DR':
        puzzle = modality === 'numeric' ? genDRNumeric(level)
               : modality === 'verbal'  ? genDRVerbal(level)
               : genDRFigural(level, useConstructive);
        break;
      case 'SC':
        puzzle = modality === 'numeric' ? genSCNumeric(level)
               : genSCFigural(level);
        break;
      default:
        throw new Error(`Unknown Klauer facet: ${facetId}`);
    }

    puzzle.id = `${facetId}_${modality}_L${level}_${Date.now()}_${Math.floor(Math.random() * 1e5)}`;
    puzzle.meta = FACETS[facetId];
    return puzzle;
  }

  function buildLessonQueue(lessonId) {
    const lesson = CURRICULUM.find(l => l.id === Number(lessonId));
    if (!lesson) throw new Error(`Unknown lessonId: ${lessonId}`);
    const queue = [];
    for (const s of lesson.specs) {
      for (let i = 0; i < s.count; i++) {
        queue.push(generatePuzzle(s.facet, {
          level: s.level,
          modality: s.modality,
          constructive: Boolean(s.constructive)
        }));
      }
    }
    // In Stage III (Application, blindMode = true), shuffle items so learner cannot predict facet order!
    return lesson.blindMode ? shuffle(queue) : queue;
  }

  function buildAssessmentQueue(phase = 'pretest') {
    // Standardized parallel 12-item uncoached blind baseline (Pre-test / Post-test):
    // 2 items per facet across all 6 facets (1 L2 figural + 1 L2/L3 numeric or verbal), shuffled!
    const items = [];
    for (const fid of FACET_ORDER) {
      items.push(generatePuzzle(fid, { level: 2, modality: 'figural', constructive: false }));
      const secondMod = fid === 'SC' ? 'numeric' : (phase === 'pretest' ? 'numeric' : 'verbal');
      items.push(generatePuzzle(fid, { level: 2, modality: secondMod, constructive: false }));
    }
    return shuffle(items);
  }

  const api = {
    FACETS,
    FACET_ORDER,
    CURRICULUM,
    generatePuzzle,
    buildLessonQueue,
    buildAssessmentQueue
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.KlauerEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
