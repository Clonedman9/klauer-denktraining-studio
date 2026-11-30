/* ==========================================================================
   Klauer Denktraining Studio — 6-Facet Inductive Reasoning Engine
   Based on Karl Josef Klauer's prescriptive theory of inductive reasoning
   (Klauer, 1989–2011; Klauer & Phye, 1994, 2008):
     Components: Attributes (属性) × Relations (关系)
     Operations: Similarity (求同) × Difference (求异) × Integration (同异整合)
   Produces mathematically verified, unambiguous puzzles with 3-tier
   metacognitive scaffolding (Cognitive Apprenticeship: Modeling & Coaching).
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
      componentLabel: '属性',
      operation: 'similarity',
      operationLabel: '求同',
      tagline: '寻找不同对象共有的本质属性',
      formula: '属性 × 相似性',
      color: 'indigo',
      description: '超越表面差异（如颜色、位置、材质），抽离多个对象共同具备的核心属性，并将该规则推广到新对象。'
    },
    DI: {
      id: 'DI',
      name: '辨别',
      en: 'Discrimination',
      component: 'attributes',
      componentLabel: '属性',
      operation: 'difference',
      operationLabel: '求异',
      tagline: '识别打破共同类别属性的特例',
      formula: '属性 × 差异性',
      color: 'indigo',
      description: '在一组看似杂乱或相似的对象中，先锁定其余对象共享的核心属性，再精准定位唯一不符合该属性的异类。'
    },
    CC: {
      id: 'CC',
      name: '交叉分类',
      en: 'Cross-Classification',
      component: 'attributes',
      componentLabel: '属性',
      operation: 'integration',
      operationLabel: '同异整合',
      tagline: '按两个及以上属性维度同时定位',
      formula: '属性 × 同异整合',
      color: 'amber',
      description: '在多维分类表（行属性 × 列属性）中同时兼顾横向共性与纵向共性，推导出交叉格应具备的属性组合。'
    },
    RR: {
      id: 'RR',
      name: '关系识别',
      en: 'Recognizing Relationships',
      component: 'relations',
      componentLabel: '关系',
      operation: 'similarity',
      operationLabel: '求同',
      tagline: '发现序列递增或类比中的相同关系',
      formula: '关系 × 相似性',
      color: 'teal',
      description: '不纠结单个元素长什么样，而是盯住相邻元素或成对元素之间的“变化规则/关联关系”，并将其延续或类比。'
    },
    DR: {
      id: 'DR',
      name: '关系辨别',
      en: 'Differentiating Relationships',
      component: 'relations',
      componentLabel: '关系',
      operation: 'difference',
      operationLabel: '求异',
      tagline: '找出破坏序列规律或偏离规则的关系',
      formula: '关系 × 差异性',
      color: 'teal',
      description: '检验一组序列或若干关系对是否遵守同一变化法则，揪出那个“中途变卦”或打破递增/变换节奏的异常项。'
    },
    SC: {
      id: 'SC',
      name: '系统建构',
      en: 'System Construction',
      component: 'relations',
      componentLabel: '关系',
      operation: 'integration',
      operationLabel: '同异整合',
      tagline: '在行列矩阵中整合多重关系系统',
      formula: '关系 × 同异整合',
      color: 'amber',
      description: '归纳推理的最高阶形式：在二维矩阵中同时解析横向与纵向的变化关系，整合所有约束以建构缺失元素。'
    }
  };

  const FACET_ORDER = ['GE', 'DI', 'CC', 'RR', 'DR', 'SC'];

  // --------------------------------------------------------------------------
  // Deterministic-friendly Random Helpers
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

  // Feature pools for figural stimuli
  const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'hexagon'];
  const COLORS = ['indigo', 'teal', 'amber', 'rose'];
  const FILLS  = ['solid', 'outline', 'striped', 'tinted'];
  const SIZES  = ['sm', 'md', 'lg'];
  const COUNTS = [1, 2, 3, 4];
  const INNERS = ['none', 'dot', 'ring', 'plus'];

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

  // --------------------------------------------------------------------------
  // Curated Conceptual / Verbal Banks (for real-world far-transfer!)
  // --------------------------------------------------------------------------
  const VERBAL_GE_BANK = [
    {
      level: 1,
      refs: [{ text: '蝴蝶', icon: '🦋' }, { text: '风筝', icon: '🪁' }, { text: '直升机', icon: '🚁' }],
      correct: { text: '热气球', icon: '🎈' },
      distractors: [{ text: '毛毛虫', icon: '🐛' }, { text: '帆船', icon: '⛵' }, { text: '自行车', icon: '🚲' }],
      rule: '都能在空中飞行或升空',
      checklist: ['外形材质', '是否为生物', '共同的功能/运动空间（空中飞行）'],
      whyNot: '毛毛虫虽是昆虫但不会飞；帆船在水面，自行车在陆地，均不具备“空中飞行”这一共有属性。'
    },
    {
      level: 1,
      refs: [{ text: '温度计', icon: '🌡️' }, { text: '直尺', icon: '📏' }, { text: '电子秤', icon: '⚖️' }],
      correct: { text: '秒表', icon: '⏱️' },
      distractors: [{ text: '剪刀', icon: '✂️' }, { text: '锤子', icon: '🔨' }, { text: '放大镜', icon: '🔍' }],
      rule: '都是用来“定量测量”物理量的工具',
      checklist: ['使用场景', '材质外观', '核心功能（能否给出量化数值）'],
      whyNot: '剪刀和锤子是加工工具，放大镜只是辅助观察而非定量计量；只有秒表用于定量测量时间。'
    },
    {
      level: 1,
      refs: [{ text: '蝙蝠', icon: '🦇' }, { text: '鲸鱼', icon: '🐋' }, { text: '袋鼠', icon: '🦘' }],
      correct: { text: '海豚', icon: '🐬' },
      distractors: [{ text: '鲨鱼', icon: '🦈' }, { text: '老鹰', icon: '🦅' }, { text: '企鹅', icon: '🐧' }],
      rule: '都属于哺乳动物（胎生、哺乳）',
      checklist: ['栖息环境（海陆空）', '生物分类学本质（是否哺乳动物）'],
      whyNot: '鲨鱼是鱼类，老鹰和企鹅是鸟类；尽管蝙蝠会飞、鲸鱼在海里，但它们和海豚同属哺乳动物。'
    },
    {
      level: 2,
      refs: [{ text: '冰箱', icon: '🧊' }, { text: '空调', icon: '❄️' }, { text: '电风扇', icon: '🌀' }],
      correct: { text: '加湿器', icon: '💧' },
      distractors: [{ text: '保温杯', icon: '🥤' }, { text: '折扇', icon: '🪭' }, { text: '冰块', icon: '🧊' }],
      rule: '都是需要电力驱动的温湿度/空气调节设备',
      checklist: ['是否降温', '能源驱动方式（是否用电）', '属于人造电器还是自然/被动用品'],
      whyNot: '保温杯和折扇都不需要电力驱动，冰块是自然/物理介质而非家用电器。'
    },
    {
      level: 2,
      refs: [{ text: '红绿灯', icon: '🚦' }, { text: '路标', icon: '🪧' }, { text: '灯塔', icon: '🗼' }],
      correct: { text: '航标浮筒', icon: '🛟' },
      distractors: [{ text: '手电筒', icon: '🔦' }, { text: '望远镜', icon: '🔭' }, { text: '指南针', icon: '🧭' }],
      rule: '都是固定在公共环境中的交通指引/警示设施',
      checklist: ['是否发光', '属于个人随身工具还是公共定向指引设施'],
      whyNot: '手电筒、望远镜、指南针均为个人手持工具，而非面向公众的定点交通指引设施。'
    },
    {
      level: 3,
      refs: [{ text: '专利权', icon: '📜' }, { text: '商标权', icon: '®️' }, { text: '著作权', icon: '©️' }],
      correct: { text: '商业秘密', icon: '🔐' },
      distractors: [{ text: '房产证', icon: '🏠' }, { text: '存款单', icon: '🏦' }, { text: '劳动合同', icon: '📝' }],
      rule: '都属于无形的“知识产权”范畴',
      checklist: ['法律属性', '客体是有形资产还是智力成果/无形资产'],
      whyNot: '房产证对应不动产，存款单对应货币债权，劳动合同约定雇佣关系，均不属于知识产权。'
    },
    {
      level: 3,
      refs: [{ text: '太阳能', icon: '☀️' }, { text: '风能', icon: '🌬️' }, { text: '地热能', icon: '🌋' }],
      correct: { text: '潮汐能', icon: '🌊' },
      distractors: [{ text: '天然气', icon: '🔥' }, { text: '核裂变能', icon: '⚛️' }, { text: '煤炭', icon: '🪨' }],
      rule: '都属于自然界可持续补充的可再生能源',
      checklist: ['是否清洁', '资源是否可再生'],
      whyNot: '天然气、煤炭是不可再生化石能源，核裂变依赖有限的铀矿资源，也不属于可再生能源。'
    }
  ];

  const VERBAL_DI_BANK = [
    {
      level: 1,
      items: [{ text: '铁锹', icon: '🪏' }, { text: '洒水壶', icon: '🚿' }, { text: '耙子', icon: '🧹' }, { text: '苹果', icon: '🍎' }],
      oddIndex: 3,
      rule: '前三项都是园艺劳作工具，只有「苹果」是水果（克劳尔经典例题）',
      checklist: ['物品用途分类', '是否为人造劳作工具'],
      whyNot: '铁锹、洒水壶、耙子共同属于“园艺工具”类别，苹果属于农产品/食物，打破了该共同属性。'
    },
    {
      level: 1,
      items: [{ text: '钢琴', icon: '🎹' }, { text: '小提琴', icon: '🎻' }, { text: '吉他', icon: '🎸' }, { text: '长笛', icon: '🪈' }],
      oddIndex: 3,
      rule: '前三项都靠琴弦振动发声（弦鸣乐器），只有「长笛」靠空气柱振动发声（管乐器）',
      checklist: ['演奏姿势', '发声物理机制（弦乐 vs 管乐）'],
      whyNot: '钢琴（击弦）、小提琴（擦弦）、吉他（拨弦）都有琴弦，长笛是木管乐器。'
    },
    {
      level: 2,
      items: [{ text: '鲸鱼', icon: '🐋' }, { text: '企鹅', icon: '🐧' }, { text: '海豹', icon: '🦭' }, { text: '金枪鱼', icon: '🐟' }],
      oddIndex: 3,
      rule: '前三项虽然都在海里活动，但都用肺呼吸空气；只有「金枪鱼」用鳃呼吸',
      checklist: ['栖息环境（都在海洋）', '呼吸器官与生理机制'],
      whyNot: '表面上四者都与海洋有关，但鲸鱼、企鹅、海豹都必须浮出水面用肺呼吸，金枪鱼是鱼类用鳃呼吸。'
    },
    {
      level: 2,
      items: [{ text: '地图', icon: '🗺️' }, { text: '蓝图', icon: '📐' }, { text: '地铁线路图', icon: '🚇' }, { text: '日记本', icon: '📔' }],
      oddIndex: 3,
      rule: '前三项都是以“空间/结构视觉化抽象”为核心的图示模型，只有「日记本」是纯线性时间文字记录',
      checklist: ['载体形态', '信息表征方式（空间图示 vs 叙事文本）'],
      whyNot: '地图、蓝图、线路图都通过空间符号映射现实结构，日记本则是个人文字叙事载体。'
    },
    {
      level: 3,
      items: [{ text: '水银', icon: '🧪' }, { text: '铁', icon: '⚙️' }, { text: '铜', icon: '🪙' }, { text: '石墨', icon: '✏️' }],
      oddIndex: 3,
      rule: '前三项均为金属单质，只有「石墨」是非金属碳单质（虽可导电但不是金属）',
      checklist: ['常温状态（易被水银液态迷惑）', '导电性', '化学元素分类（金属 vs 非金属）'],
      whyNot: '注意避开“常温固态/液态”的陷阱或结合更本质的元素类别：水银(Hg)、铁(Fe)、铜(Cu)都是金属，石墨是碳(C)的非金属单质。'
    },
    {
      level: 3,
      items: [{ text: '蒸发', icon: '💨' }, { text: '融化', icon: '🧊' }, { text: '升华', icon: '🌫️' }, { text: '生锈', icon: '⛓️' }],
      oddIndex: 3,
      rule: '前三项都是仅改变物态的“物理变化”，只有「生锈」生成了新物质，属于“化学变化”',
      checklist: ['是否涉及温度', '微观本质（是否产生新物质）'],
      whyNot: '蒸发、融化、升华都不改变分子组成；生锈是铁与氧气/水反应生成氧化铁的化学变化。'
    }
  ];

  const VERBAL_CC_BANK = [
    {
      level: 1,
      rowLabel: '生物类群',
      colLabel: '运动方式',
      rows: ['哺乳动物', '鸟类'],
      cols: ['会飞', '不会飞'],
      grid: [
        [{ text: '蝙蝠', icon: '🦇' }, { text: '鲸鱼', icon: '🐋' }],
        [{ text: '老鹰', icon: '🦅' }, { text: '企鹅', icon: '🐧' }]
      ],
      distractors: [
        { text: '鲨鱼', icon: '🦈' },
        { text: '蝴蝶', icon: '🦋' },
        { text: '青蛙', icon: '🐸' },
        { text: '蜻蜓', icon: '🦟' }
      ],
      ruleHint: '按“行 = 生物类群（哺乳/鸟类）”与“列 = 能否飞行”两个属性交叉定位。'
    },
    {
      level: 1,
      rowLabel: '食性/类别',
      colLabel: '食用部位',
      rows: ['根茎类', '果实类'],
      cols: ['常生吃', '常熟吃'],
      grid: [
        [{ text: '胡萝卜', icon: '🥕' }, { text: '土豆', icon: '🥔' }],
        [{ text: '草莓', icon: '🍓' }, { text: '南瓜', icon: '🎃' }]
      ],
      distractors: [
        { text: '菠菜', icon: '🥬' },
        { text: '蘑菇', icon: '🍄' },
        { text: '海带', icon: '🌿' },
        { text: '核桃', icon: '🌰' }
      ],
      ruleHint: '同时满足行属性（根茎 vs 果实）和列属性（常生吃 vs 常熟吃）。'
    },
    {
      level: 2,
      rowLabel: '行驶空间',
      colLabel: '主要动力',
      rows: ['水上交通', '陆上交通'],
      cols: ['人力驱动', '机械动力'],
      grid: [
        [{ text: '皮划艇', icon: '🛶' }, { text: '邮轮', icon: '🚢' }],
        [{ text: '自行车', icon: '🚲' }, { text: '高铁', icon: '🚄' }]
      ],
      distractors: [
        { text: '客机', icon: '✈️' },
        { text: '热气球', icon: '🎈' },
        { text: '滑翔伞', icon: '🪂' },
        { text: '火箭', icon: '🚀' }
      ],
      ruleHint: '按“行 = 空间（水上/陆上）”与“列 = 动力（人力/机械）”双重属性交叉筛选。'
    },
    {
      level: 3,
      rowLabel: '变化类型',
      colLabel: '能量方向',
      rows: ['物理变化', '化学变化'],
      cols: ['吸收热量', '释放热量'],
      grid: [
        [{ text: '冰块融化', icon: '🧊' }, { text: '水蒸气液化', icon: '💧' }],
        [{ text: '植物光合作用', icon: '🌱' }, { text: '木炭燃烧', icon: '🔥' }]
      ],
      distractors: [
        { text: '自由落体', icon: '⬇️' },
        { text: '镜面反射', icon: '🪞' },
        { text: '磁铁相吸', icon: '🧲' },
        { text: '声波传播', icon: '🔊' }
      ],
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
      whyNot: '画廊是场所，颜料店是商店，观众是受众；只有“画笔”与“听诊器”同样对应“核心专业工具”。'
    },
    {
      level: 1,
      a: { text: '种子', icon: '🌱' }, b: { text: '大树', icon: '🌳' },
      c: { text: '蝌蚪', icon: '🫧' }, d: { text: '青蛙', icon: '🐸' },
      distractors: [{ text: '池塘', icon: '🏞️' }, { text: '荷叶', icon: '🍃' }, { text: '鱼钩', icon: '🪝' }],
      relation: '生命早期形态 → 成熟发育形态',
      whyNot: '池塘和荷叶是生活环境，并非发育演变后的成熟形态；蝌蚪发育成长为青蛙，对应种子长成大树。'
    },
    {
      level: 2,
      a: { text: '温度计', icon: '🌡️' }, b: { text: '温度', icon: '🔥' },
      c: { text: '气压计', icon: '🧭' }, d: { text: '气压', icon: '🌬️' },
      distractors: [{ text: '风暴', icon: '🌪️' }, { text: '高空', icon: '☁️' }, { text: '实验室', icon: '🔬' }],
      relation: '测量仪器 → 直接测量的物理量',
      whyNot: '风暴是天气现象，高空是地点，实验室是场所；只有“气压”是被直接测量的物理量。'
    },
    {
      level: 2,
      a: { text: '乐谱', icon: '🎼' }, b: { text: '演奏', icon: '🎻' },
      c: { text: '剧本', icon: '📜' }, d: { text: '演出', icon: '🎭' },
      distractors: [{ text: '编剧', icon: '✍️' }, { text: '剧院', icon: '🏛️' }, { text: '门票', icon: '🎫' }],
      relation: '符号化蓝本/脚本 → 现场演绎执行过程',
      whyNot: '编剧是创作者，剧院是场地，门票是凭证；“剧本→演出”精准对应“蓝本→执行”。'
    },
    {
      level: 3,
      a: { text: '免疫系统', icon: '🛡️' }, b: { text: '病毒', icon: '🦠' },
      c: { text: '防火墙', icon: '🧱' }, d: { text: '恶意入侵', icon: '👾' },
      distractors: [{ text: '服务器', icon: '🖥️' }, { text: '光纤', icon: '🔌' }, { text: '程序员', icon: '💻' }],
      relation: '防御机制 → 所抵御的外部威胁',
      whyNot: '服务器是被保护对象，光纤是传输媒介，程序员是维护者；只有“恶意入侵”对应“病毒”所代表的威胁对象。'
    },
    {
      level: 3,
      a: { text: '催化剂', icon: '⚗️' }, b: { text: '化学反应', icon: '✨' },
      c: { text: '润滑油', icon: '🛢️' }, d: { text: '机械摩擦', icon: '⚙️' },
      distractors: [{ text: '发动机', icon: '🏎️' }, { text: '加油站', icon: '⛽' }, { text: '方向盘', icon: '🛞' }],
      relation: '调节介质 → 所改变/优化的物理化学过程',
      whyNot: '发动机、方向盘是部件，加油站是场所；催化剂调节化学反应速率，润滑油降低机械摩擦过程。'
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
      rule: '前三对都是「整体 → 组成部分」关系，只有「医生 → 医院」是「人物 → 工作场所」关系',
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
      rule: '前三对都是「原因 → 结果」的因果关系，只有「清晨 → 夜晚」是时间上的相对/反义关系',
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
      rule: '前三对都是「同类事物的程度递增（弱 → 强 / 小 → 大）」，只有「液体 → 容器」是「盛装物 → 承载器」关系',
      checklist: ['左右是否属于同一维度的程度递进', '是否切换成了功能承载关系']
    }
  ];

  // --------------------------------------------------------------------------
  // FACET 1: GE — Generalization (概括 / 属性之同)
  // --------------------------------------------------------------------------
  function genGEFigural(level) {
    // Choose 1 shared dimension (L1) or 2 shared dimensions (L2/L3)
    const dims = ['shape', 'color', 'fill', 'count', 'inner'];
    const numShared = level === 1 ? 1 : (level === 2 ? 2 : 2);
    const activeDims = level === 1 ? ['shape', 'color', 'fill']
                     : level === 2 ? ['shape', 'color', 'fill', 'count']
                     : ['shape', 'color', 'fill', 'count', 'inner'];

    const sharedDims = sample(activeDims, numShared);
    const varyingDims = activeDims.filter(d => !sharedDims.includes(d));

    const poolFor = (d) => {
      if (d === 'shape') return SHAPES;
      if (d === 'color') return COLORS;
      if (d === 'fill') return FILLS;
      if (d === 'count') return COUNTS;
      if (d === 'inner') return INNERS;
      return SIZES;
    };

    const sharedVals = {};
    sharedDims.forEach(d => { sharedVals[d] = pick(poolFor(d)); });

    // Build 3 reference items: all share sharedVals, and EVERY varyingDim takes 3 distinct values!
    // This mathematically guarantees ONLY sharedDims are common across all 3 references!
    const varyingAssignments = {};
    varyingDims.forEach(d => {
      varyingAssignments[d] = sample(poolFor(d), 3);
    });

    const refs = [0, 1, 2].map(i => {
      const obj = { kind: 'glyph', shape: 'circle', color: 'indigo', fill: 'solid', size: 'md', count: 1, inner: 'none' };
      sharedDims.forEach(d => { obj[d] = sharedVals[d]; });
      varyingDims.forEach(d => { obj[d] = varyingAssignments[d][i]; });
      return obj;
    });

    // Build correct answer: matches sharedVals, uses fresh/distinct varying values where possible
    const correct = { kind: 'glyph', shape: 'circle', color: 'indigo', fill: 'solid', size: 'md', count: 1, inner: 'none' };
    sharedDims.forEach(d => { correct[d] = sharedVals[d]; });
    varyingDims.forEach(d => {
      const unused = poolFor(d).filter(v => !varyingAssignments[d].includes(v));
      correct[d] = unused.length > 0 ? pick(unused) : pick(poolFor(d));
    });

    // Build 3 distractors: each violates at least 1 sharedDim; ensure no duplicate signatures
    const distractors = [];
    const seen = new Set([sigOf(correct), ...refs.map(sigOf)]);
    let guard = 0;
    while (distractors.length < 3 && guard < 120) {
      guard++;
      const cand = { kind: 'glyph', shape: 'circle', color: 'indigo', fill: 'solid', size: 'md', count: 1, inner: 'none' };
      // Copy shared dims first, then break at least 1
      sharedDims.forEach(d => { cand[d] = sharedVals[d]; });
      const toBreak = distractors.length < sharedDims.length
        ? [sharedDims[distractors.length]]
        : sample(sharedDims, randInt(1, sharedDims.length));
      toBreak.forEach(d => {
        const alt = poolFor(d).filter(v => v !== sharedVals[d]);
        cand[d] = pick(alt);
      });
      varyingDims.forEach(d => { cand[d] = pick(poolFor(d)); });

      // Double check cand violates at least one sharedDim
      const violates = sharedDims.some(d => cand[d] !== sharedVals[d]);
      const s = sigOf(cand);
      if (violates && !seen.has(s)) {
        seen.add(s);
        distractors.push(cand);
      }
    }

    const options = shuffle([
      { item: correct, isCorrect: true },
      ...distractors.map(item => ({ item, isCorrect: false }))
    ]);
    const correctIndex = options.findIndex(o => o.isCorrect);

    const ruleText = sharedDims.map(d => describeFeatureValue(d, sharedVals[d])).join('，且');
    return {
      facet: 'GE',
      modality: 'figural',
      level,
      layout: 'refs-to-options',
      prompt: '观察上方 3 张样例卡，找出它们共同具备的本质属性，并从下方选出唯一属于同一类别的新卡片。',
      refs,
      options: options.map(o => o.item),
      correctIndex,
      scaffolds: {
        tier1: '这是「概括（属性×求同）」任务：先不要看选项，把上方 3 张卡放在一起，问自己“有哪些特征在 3 张卡里完全没变？”',
        tier2: activeDims.map(d => `逐项核对「${DIM_LABEL[d]}」：在 3 张样例卡中是否保持一致？`),
        tier3: `共同规律：上方 3 张卡虽然在其他维度各不相同，但全部满足【${ruleText}】。其余 3 个干扰项都至少违背了其中一条共同属性。`
      }
    };
  }

  function genGENumeric(level) {
    const rulesByLevel = {
      1: [
        {
          desc: '都是 3 的倍数',
          test: n => n % 3 === 0,
          pool: [6, 9, 12, 15, 18, 21, 24, 27, 33, 36, 39, 42],
          anti: [7, 10, 11, 14, 16, 19, 20, 22, 25, 26, 28, 31],
          checklist: ['奇偶性是否一致？', '是否都能被某个小整数（如 3、4、5）整除？', '个位数字有无共同点？']
        },
        {
          desc: '个位数字都是 5（且都能被 5 整除的奇数）',
          test: n => n % 10 === 5,
          pool: [15, 25, 35, 45, 55, 65, 75, 85, 95],
          anti: [10, 20, 30, 40, 50, 52, 54, 56, 58],
          checklist: ['观察十位数字是否相同', '观察个位数字是否完全一致']
        },
        {
          desc: '都是 4 的倍数',
          test: n => n % 4 === 0,
          pool: [8, 12, 16, 20, 24, 28, 32, 36, 44, 48],
          anti: [6, 10, 14, 18, 22, 26, 30, 34, 38, 42],
          checklist: ['都是偶数吗？（注意：干扰项也是偶数，需要继续深挖！）', '除以 4 是否都没有余数？']
        }
      ],
      2: [
        {
          desc: '都是完全平方数（某整数的平方）',
          test: n => Number.isInteger(Math.sqrt(n)),
          pool: [9, 16, 25, 36, 49, 64, 81, 100, 121],
          anti: [12, 18, 24, 32, 45, 50, 60, 72, 84, 96],
          checklist: ['先排除奇偶与整除规律', '尝试把每个数拆成两个相同因数的乘积（n × n）']
        },
        {
          desc: '各位数字之和都等于 9',
          test: n => String(n).split('').reduce((a, b) => a + Number(b), 0) === 9,
          pool: [18, 27, 36, 45, 54, 63, 72, 81, 108, 117, 126],
          anti: [16, 25, 34, 43, 52, 61, 74, 83, 92, 104],
          checklist: ['看奇偶和末尾数字是否统一', '把每个数的十位和个位相加求和试试']
        },
        {
          desc: '都是质数（只能被 1 和自身整除）',
          test: n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; },
          pool: [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47],
          anti: [15, 21, 25, 27, 33, 35, 39, 45, 49, 51],
          checklist: ['虽然都是奇数，但干扰项也是奇数——请检验因数分解', '哪些数除了 1 和自身外没有其他因数？']
        }
      ],
      3: [
        {
          desc: '除以 5 都余 2（尾数为 2 或 7）',
          test: n => n % 5 === 2,
          pool: [12, 17, 22, 27, 32, 37, 42, 47, 52, 57, 62],
          anti: [13, 18, 23, 28, 34, 39, 41, 46, 53, 58],
          checklist: ['奇偶不一致、大小范围分散', '尝试计算每个数除以 5 后的余数']
        },
        {
          desc: '都是左右对称的回文数（正读反读相同）',
          test: n => { const s = String(n); return s.length >= 3 && s === s.split('').reverse().join(''); },
          pool: [121, 141, 171, 232, 252, 313, 383, 424, 535, 646, 727],
          anti: [123, 142, 174, 235, 254, 316, 381, 429, 531, 642],
          checklist: ['不是看整除性，请观察数字的“空间/字符对称结构”', '比较百位数字和个位数字的关系']
        },
        {
          desc: '个位数字恰好是十位数字的 2 倍',
          test: n => n >= 10 && n < 100 && (n % 10) === 2 * Math.floor(n / 10),
          pool: [12, 24, 36, 48],
          anti: [13, 25, 34, 42, 51, 63, 72, 84],
          checklist: ['看每个两位数内部：十位数字和个位数字之间是什么倍数关系？']
        }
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
        tier3: `共同规律：上方 3 个数字与正确选项【${spec.desc}】。其余干扰项均不满足这一性质。`
      }
    };
  }

  function genGEVerbal(level) {
    const candidates = VERBAL_GE_BANK.filter(x => x.level === level);
    const entry = pick(candidates.length ? candidates : VERBAL_GE_BANK);
    const refs = entry.refs.map(r => ({ kind: 'text', ...r }));
    const correct = { kind: 'text', ...entry.correct };
    const distractors = entry.distractors.map(d => ({ kind: 'text', ...d }));
    const options = shuffle([
      { item: correct, isCorrect: true },
      ...distractors.map(item => ({ item, isCorrect: false }))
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
        tier1: '这是「概括（属性×求同）」任务：不要被表面联想（如外观、产地）干扰，提炼 3 个概念共通的功能或本质类别。',
        tier2: entry.checklist.map(c => `检查维度：${c}`),
        tier3: `共同属性：【${entry.rule}】。${entry.whyNot}`
      }
    };
  }

  // --------------------------------------------------------------------------
  // FACET 2: DI — Discrimination (辨别 / 属性之异)
  // --------------------------------------------------------------------------
  function genDIFigural(level) {
    // Mathematical uniqueness guarantee:
    // Every irrelevant dimension has EITHER all-4-same OR all-4-distinct (or 2+2), NEVER 3+1!
    const allDims = level === 1 ? ['shape', 'color', 'fill']
                  : level === 2 ? ['shape', 'color', 'fill', 'count']
                  : ['shape', 'color', 'fill', 'count', 'inner'];

    const poolFor = (d) => {
      if (d === 'shape') return SHAPES;
      if (d === 'color') return COLORS;
      if (d === 'fill') return FILLS;
      if (d === 'count') return COUNTS;
      return INNERS;
    };

    const targetDim = pick(allDims);
    const targetVals = sample(poolFor(targetDim), 2);
    const commonVal = targetVals[0];
    const oddVal = targetVals[1];

    const otherDims = allDims.filter(d => d !== targetDim);
    const items = [0, 1, 2, 3].map(() => ({
      kind: 'glyph', shape: 'circle', color: 'indigo', fill: 'solid', size: 'md', count: 1, inner: 'none'
    }));

    // Assign target dimension (3 common + 1 odd)
    for (let i = 0; i < 3; i++) items[i][targetDim] = commonVal;
    items[3][targetDim] = oddVal;

    // Assign irrelevant dimensions safely (cardinality 1, 4, or 2+2 — NEVER 3+1!)
    // Always give the first irrelevant dimension 4 distinct values so all 4 cards are guaranteed visually unique!
    otherDims.forEach((d, idx) => {
      const pool = poolFor(d);
      if (idx === 0) {
        const four = sample(pool, 4);
        items.forEach((it, i) => { it[d] = four[i]; });
      } else if (level === 1) {
        // Keep clean at L1: remaining irrelevant features stay uniform across all 4 cards
        const v = pick(pool);
        items.forEach(it => { it[d] = v; });
      } else if (pool.length >= 4 && Math.random() < 0.72) {
        // All 4 distinct! Zero accidental 3-vs-1 ambiguity
        const four = sample(pool, 4);
        items.forEach((it, i) => { it[d] = four[i]; });
      } else {
        // 2 + 2 balanced split! Zero accidental 3-vs-1 ambiguity
        const two = sample(pool, 2);
        const pattern = shuffle([two[0], two[0], two[1], two[1]]);
        items.forEach((it, i) => { it[d] = pattern[i]; });
      }
    });

    const tagged = shuffle(items.map((item, idx) => ({ item, isOdd: idx === 3 })));
    const correctIndex = tagged.findIndex(t => t.isOdd);

    return {
      facet: 'DI',
      modality: 'figural',
      level,
      layout: 'odd-one-out',
      prompt: '下方 4 张卡片中，有 3 张在某个核心属性上完全一致，请辨别并点选唯一“不合群”的那 1 张。',
      options: tagged.map(t => t.item),
      correctIndex,
      scaffolds: {
        tier1: '这是「辨别（属性×求异）」任务：不要凭第一眼感觉，而是逐个维度统计“是不是恰好有 3 张相同、1 张不同”。',
        tier2: allDims.map(d => `统计「${DIM_LABEL[d]}」分布：是 4 张各异 / 2+2 平分，还是恰好 3 同 1 异？`),
        tier3: `辨别结果：在「${DIM_LABEL[targetDim]}」维度上，其余 3 张均为${describeFeatureValue(targetDim, commonVal)}，唯独第 ${correctIndex + 1} 张是${describeFeatureValue(targetDim, oddVal)}。其他维度均为全部相同、全部不同或 2+2 分布，不构成唯一异类。`
      }
    };
  }

  function genDINumeric(level) {
    const specs = {
      1: [
        { desc: '其余 3 个都是偶数，唯独它是奇数', goods: [12, 18, 24, 30, 42, 56], bads: [15, 21, 27, 33, 45], checklist: ['检查每个数的奇偶性（能否被 2 整除）'] },
        { desc: '其余 3 个都能被 5 整除，唯独它不能', goods: [15, 20, 35, 40, 55, 65], bads: [14, 22, 36, 48, 52], checklist: ['观察个位数字', '检查是否能被 5 整除'] }
      ],
      2: [
        { desc: '其余 3 个都是完全平方数，唯独它不是', goods: [16, 25, 36, 49, 64, 81], bads: [24, 32, 48, 54, 72], checklist: ['奇偶性不是 3+1 分布', '检查哪些数可以写成 n × n 的平方形式'] },
        { desc: '其余 3 个都是质数，唯独它是合数（可拆成两个大于 1 的因数）', goods: [13, 17, 19, 23, 29, 31, 37], bads: [21, 27, 33, 39, 45], checklist: ['全部都是奇数，排除奇偶判断', '逐一尝试能否被 3、5、7 整除'] }
      ],
      3: [
        { desc: '其余 3 个数的“各位数字之和”都是 10，唯独它不是', goods: [19, 28, 37, 46, 55, 64, 73, 82], bads: [27, 36, 45, 54, 63, 75], checklist: ['奇偶与大小无 3+1 规律', '分别把每个数的十位与个位相加比较'] },
        { desc: '其余 3 个都是 2 的整数次幂（2ⁿ），唯独它不是', goods: [8, 16, 32, 64, 128], bads: [24, 48, 96, 120], checklist: ['全都是 8 的倍数，需往深一层看', '不断除以 2，看哪个数最终无法化到 1'] }
      ]
    };
    const spec = pick(specs[level]);
    const three = sample(spec.goods, 3);
    const one = pick(spec.bads);
    const tagged = shuffle([
      ...three.map(n => ({ item: { kind: 'text', text: String(n), numeric: true }, isOdd: false })),
      { item: { kind: 'text', text: String(one), numeric: true }, isOdd: true }
    ]);
    const correctIndex = tagged.findIndex(t => t.isOdd);

    return {
      facet: 'DI',
      modality: 'numeric',
      level,
      layout: 'odd-one-out',
      prompt: '下方 4 个数字中，有 3 个共享同一数学属性，请辨别并点选唯一不符合规律的数字。',
      options: tagged.map(t => t.item),
      correctIndex,
      scaffolds: {
        tier1: '这是「辨别（属性×求异）」任务：寻找能让 3 个数字抱团、唯独排除 1 个数字的数学特征。',
        tier2: spec.checklist,
        tier3: `辨别结果：正确项是【${one}】——${spec.desc}。`
      }
    };
  }

  function genDIVerbal(level) {
    const pool = VERBAL_DI_BANK.filter(x => x.level === level);
    const entry = pick(pool.length ? pool : VERBAL_DI_BANK);
    const tagged = shuffle(entry.items.map((it, idx) => ({
      item: { kind: 'text', ...it },
      isOdd: idx === entry.oddIndex
    })));
    const correctIndex = tagged.findIndex(t => t.isOdd);

    return {
      facet: 'DI',
      modality: 'verbal',
      level,
      layout: 'odd-one-out',
      prompt: '下方 4 个概念中，有 3 个属于同一本质类别，请点选唯一“不属于该类”的概念。',
      options: tagged.map(t => t.item),
      correctIndex,
      scaffolds: {
        tier1: '这是「辨别（属性×求异）」任务：先找出其中 3 项共享的核心分类标准，再确认剩下的 1 项为何被排除。',
        tier2: entry.checklist.map(c => `分析角度：${c}`),
        tier3: `辨别解析：${entry.rule}。${entry.whyNot}`
      }
    };
  }

  // --------------------------------------------------------------------------
  // FACET 3: CC — Cross-Classification (交叉分类 / 属性之同异整合)
  // --------------------------------------------------------------------------
  function genCCFigural(level) {
    const dimPairs = [
      ['shape', 'fill'],
      ['shape', 'color'],
      ['color', 'fill'],
      ['shape', 'count'],
      ['color', 'count'],
      ['fill', 'inner']
    ];
    const [rowDim, colDim] = pick(dimPairs);
    const gridSize = level === 3 ? 3 : 2;

    const poolFor = (d) => {
      if (d === 'shape') return SHAPES;
      if (d === 'color') return COLORS;
      if (d === 'fill') return FILLS;
      if (d === 'count') return COUNTS;
      return INNERS;
    };

    const rowVals = sample(poolFor(rowDim), gridSize);
    const colVals = sample(poolFor(colDim), gridSize);

    // Optional third constant or level-2 extra attribute
    const fixedShape = pick(SHAPES);
    const fixedColor = pick(COLORS);
    const fixedFill = pick(FILLS);

    const makeCell = (r, c) => {
      const cell = {
        kind: 'glyph',
        shape: fixedShape,
        color: fixedColor,
        fill: fixedFill,
        size: 'md',
        count: 1,
        inner: 'none'
      };
      cell[rowDim] = rowVals[r];
      cell[colDim] = colVals[c];
      return cell;
    };

    const grid = [];
    for (let r = 0; r < gridSize; r++) {
      const row = [];
      for (let c = 0; c < gridSize; c++) {
        row.push(makeCell(r, c));
      }
      grid.push(row);
    }

    // Pick missing cell (for 2x2 pick any corner so every row & col has >=1 clue; for 3x3 pick any cell)
    const missR = randInt(0, gridSize - 1);
    const missC = randInt(0, gridSize - 1);
    const answer = grid[missR][missC];

    // Build 3 targeted distractors:
    // 1. Right row, wrong col
    // 2. Wrong row, right col
    // 3. Wrong row, wrong col (or swapped)
    const otherRowVal = pick(rowVals.filter(v => v !== rowVals[missR]));
    const otherColVal = pick(colVals.filter(v => v !== colVals[missC]));
    const thirdRowVal = pick(poolFor(rowDim).filter(v => v !== rowVals[missR]));
    const thirdColVal = pick(poolFor(colDim).filter(v => v !== colVals[missC]));

    const d1 = { ...answer, [colDim]: otherColVal };
    const d2 = { ...answer, [rowDim]: otherRowVal };
    const d3 = { ...answer, [rowDim]: thirdRowVal, [colDim]: thirdColVal };

    const rawOpts = [
      { item: answer, isCorrect: true },
      { item: d1, isCorrect: false },
      { item: d2, isCorrect: false },
      { item: d3, isCorrect: false }
    ];
    // Guarantee uniqueness of all 4 options
    const uniqueOpts = [];
    const seen = new Set();
    for (const o of rawOpts) {
      const s = sigOf(o.item);
      if (!seen.has(s)) {
        seen.add(s);
        uniqueOpts.push(o);
      }
    }
    while (uniqueOpts.length < 4) {
      const alt = {
        ...answer,
        [rowDim]: pick(poolFor(rowDim)),
        [colDim]: pick(poolFor(colDim))
      };
      const s = sigOf(alt);
      if (!seen.has(s)) {
        seen.add(s);
        uniqueOpts.push({ item: alt, isCorrect: false });
      }
    }

    const options = shuffle(uniqueOpts);
    const correctIndex = options.findIndex(o => o.isCorrect);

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
      prompt: `观察这个 ${gridSize}×${gridSize} 交叉分类表：每一行共享一种属性，每一列共享另一种属性。请选出应填入「?」处的卡片。`,
      options: options.map(o => o.item),
      correctIndex,
      scaffolds: {
        tier1: '这是「交叉分类（属性×同异整合）」任务：分别总结“问号所在行”的共同属性，和“问号所在列”的共同属性，再把两者合二为一。',
        tier2: [
          `横向观察第 ${missR + 1} 行：这一行所有卡片在「${DIM_LABEL[rowDim]}」上有什么共同点？`,
          `纵向观察第 ${missC + 1} 列：这一列所有卡片在「${DIM_LABEL[colDim]}」上有什么共同点？`,
          '同时满足行与列两个条件的唯一选项是哪一个？'
        ],
        tier3: `交叉整合规则：第 ${missR + 1} 行要求【${describeFeatureValue(rowDim, rowVals[missR])}】，第 ${missC + 1} 列要求【${describeFeatureValue(colDim, colVals[missC])}】。干扰项分别只满足了行或列中的一个维度。`
      }
    };
  }

  function genCCNumeric(level) {
    const schemes = {
      1: [
        {
          rowHeaders: ['小于 30', '大于 50'],
          colHeaders: ['偶数', '奇数'],
          cells: [[14, 19], [64, 73]],
          distractors: [42, 45, 38, 12, 81],
          rowTests: [n => n < 30, n => n > 50],
          colTests: [n => n % 2 === 0, n => n % 2 === 1]
        }
      ],
      2: [
        {
          rowHeaders: ['3 的倍数', '非 3 的倍数'],
          colHeaders: ['偶数', '奇数'],
          cells: [[18, 27], [14, 25]],
          distractors: [24, 15, 22, 19, 30, 35],
          rowTests: [n => n % 3 === 0, n => n % 3 !== 0],
          colTests: [n => n % 2 === 0, n => n % 2 === 1]
        }
      ],
      3: [
        {
          rowHeaders: ['质数', '合数'],
          colHeaders: ['个位为 3', '个位为 7'],
          cells: [[23, 37], [33, 27]],
          distractors: [43, 57, 63, 17, 77, 13],
          rowTests: [
            n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return n > 1; },
            n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return true; return false; }
          ],
          colTests: [n => n % 10 === 3, n => n % 10 === 7]
        }
      ]
    };

    const s = pick(schemes[level]);
    const missR = randInt(0, 1);
    const missC = randInt(0, 1);
    const ansNum = s.cells[missR][missC];

    // Pick 3 distractors that fail the exact (missR, missC) conjunction!
    const validDistractors = s.distractors
      .filter(n => n !== ansNum && !(s.rowTests[missR](n) && s.colTests[missC](n)))
      .slice(0, 3);

    const displayGrid = s.cells.map((row, r) => row.map((v, c) =>
      (r === missR && c === missC) ? null : { kind: 'text', text: String(v), numeric: true }
    ));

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
        tier1: '这是「交叉分类（属性×同异整合）」任务：问号里的数字必须同时满足所在行和所在列的两个数学条件。',
        tier2: [
          `条件一（行）：必须满足「${s.rowHeaders[missR]}」`,
          `条件二（列）：必须满足「${s.colHeaders[missC]}」`,
          '用排除法逐个检验下方 4 个选项。'
        ],
        tier3: `交叉整合结论：只有【${ansNum}】同时满足「${s.rowHeaders[missR]}」与「${s.colHeaders[missC]}」两个属性条件。`
      }
    };
  }

  function genCCVerbal(level) {
    const pool = VERBAL_CC_BANK.filter(x => x.level === level);
    const entry = pick(pool.length ? pool : VERBAL_CC_BANK);
    const missR = randInt(0, 1);
    const missC = randInt(0, 1);
    const ansItem = { kind: 'text', ...entry.grid[missR][missC] };
    const displayGrid = entry.grid.map((row, r) => row.map((cell, c) =>
      (r === missR && c === missC) ? null : { kind: 'text', ...cell }
    ));

    // Include one other cell's concept or clean distractors so it's challenging yet unambiguous
    const distractors = sample(entry.distractors, 3).map(d => ({ kind: 'text', ...d }));
    const options = shuffle([
      { item: ansItem, isCorrect: true },
      ...distractors.map(item => ({ item, isCorrect: false }))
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
        tier1: '这是「交叉分类（属性×同异整合）」任务：先分别确认行属性和列属性，再筛选同时命中的概念。',
        tier2: [
          `确认行属性：属于「${entry.rows[missR]}」`,
          `确认列属性：属于「${entry.cols[missC]}」`
        ],
        tier3: `交叉定位解析：${entry.ruleHint} 问号格对应「${entry.rows[missR]} × ${entry.cols[missC]}」，唯一准确项为【${entry.grid[missR][missC].text}】。`
      }
    };
  }

  // --------------------------------------------------------------------------
  // FACET 4: RR — Recognizing Relationships (关系识别 / 关系之同)
  // --------------------------------------------------------------------------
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
            tier1: '这是「关系识别（关系×求同）」任务：不要孤立看某一根柱条，重点比较“第 1 根→第 2 根”和“第 2 根→第 3 根”的变化步长。',
            tier2: ['柱条高度是在变高还是变矮？', '相邻两根柱条的刻度差值是否恒定？'],
            tier3: `序列关系：每向右一步，柱条高度稳定${asc ? '增加 1 格' : '减少 1 格'}（${start} → ${start + step} → ${start + 2 * step} → ${start + 3 * step} → ${ansLevel}）。`
          }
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
          kind: 'clock',
          color,
          step: ((start + i * delta) % 8 + 8) % 8,
          secondary: isDual ? ((secStart + i * secDelta) % 8 + 8) % 8 : null
        });

        const seq = [0, 1, 2, 3].map(makeClock);
        const correct = makeClock(4);
        const distractors = [];
        const seen = new Set([sigOf(correct)]);
        const candidateDeltas = [1, -1, 2, -2, 3, 4];
        for (const d of shuffle(candidateDeltas)) {
          if (distractors.length >= 3) break;
          const cand = {
            kind: 'clock',
            color,
            step: ((correct.step + d) % 8 + 8) % 8,
            secondary: isDual ? ((correct.secondary + pick([0, 2, -2])) % 8 + 8) % 8 : null
          };
          const s = sigOf(cand);
          if (!seen.has(s)) { seen.add(s); distractors.push(cand); }
        }
        const options = shuffle([
          { item: correct, isCorrect: true },
          ...distractors.map(item => ({ item, isCorrect: false }))
        ]);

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
            tier1: '这是「关系识别（关系×求同）」任务：盯住相邻两个表盘之间的旋转方向和角度步长。',
            tier2: isDual
              ? ['先单独追踪蓝色长指针的旋转方向与每次旋转角度', '再单独追踪橙色短指针的旋转方向与步长', '把两根指针的新位置合并验证']
              : ['指针是顺时针还是逆时针转动？', '每次转动跨越了几个刻度格（1 格 = 45°）？'],
            tier3: isDual
              ? `双指针独立关系：长指针每步${dir}旋转 ${deg}°，同时橙色短指针每步${secDelta > 0 ? '顺时针' : '逆时针'}旋转 90°。分别推进到第 5 步即可锁定唯一答案。`
              : `旋转关系：每向右一步，指针恒定${dir}旋转 ${deg}°（${Math.abs(delta)} 个刻度格）。`
          }
        };
      }

      // Dot-grid perimeter traversal
      const ring = [0, 1, 2, 5, 8, 7, 6, 3];
      const color = pick(COLORS);
      const startPos = randInt(0, 7);
      const useTwoDots = level === 3;
      const step = useTwoDots ? pick([1, -1]) : (level === 2 ? pick([1, -1]) : pick([2, -2, 3]));
      // Opposite parity startPos2 ensures (startPos + i*step) and (startPos2 + i*step2) NEVER collide!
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
          seen.add(sigOf(cand));
          distractors.push(cand);
        }
      }
      const options = shuffle([
        { item: correct, isCorrect: true },
        ...distractors.map(item => ({ item, isCorrect: false }))
      ]);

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
            ? ['把两个点拆开看：一个点按某方向移动，另一个点按相反方向移动', '分别数清每个点每步走几格']
            : ['圆点是沿外圈顺时针还是逆时针移动？', '每一步跨过几个边缘格？'],
          tier3: useTwoDots
            ? `双点轨迹关系：点 A 每步沿外圈${step > 0 ? '顺时针' : '逆时针'}走 ${Math.abs(step)} 格，点 B 每步沿外圈${step2 > 0 ? '顺时针' : '逆时针'}走 ${Math.abs(step2)} 格。`
            : `空间位移关系：圆点沿 3×3 外圈每步恒定${step > 0 ? '顺时针' : '逆时针'}移动 ${Math.abs(step)} 格。`
        }
      };
    }

    // Mode B: Figural Analogy (A : B :: C : ?)
    const shapePair = sample(SHAPES, 2);
    const colorPair = sample(COLORS, 2);
    const fillPair = sample(['solid', 'outline', 'striped'], 2);

    // Transformation rules
    const transforms = [
      {
        dim: 'fill',
        apply: (it) => ({ ...it, fill: it.fill === fillPair[0] ? fillPair[1] : fillPair[0] }),
        desc: `填充从「${SVG.FILL_LABELS[fillPair[0]]}」切换为「${SVG.FILL_LABELS[fillPair[1]]}」`
      },
      {
        dim: 'count',
        apply: (it) => ({ ...it, count: it.count + 1 }),
        desc: '图形数量加 1'
      },
      {
        dim: 'inner',
        apply: (it) => ({ ...it, inner: it.inner === 'none' ? 'dot' : 'none' }),
        desc: '添加「中心实心点」标记'
      },
      {
        dim: 'color',
        apply: (it) => ({ ...it, color: colorPair[1] }),
        desc: `颜色切换为「${SVG.PALETTE[colorPair[1]].label}」`
      }
    ];

    const chosenTransforms = level === 1 ? [transforms[randInt(0, 2)]]
                           : level === 2 ? sample(transforms, 2)
                           : sample(transforms, 2);

    const a = { kind: 'glyph', shape: shapePair[0], color: colorPair[0], fill: fillPair[0], size: 'md', count: 1, inner: 'none' };
    const c = { kind: 'glyph', shape: shapePair[1], color: colorPair[0], fill: fillPair[0], size: 'md', count: level === 3 ? 2 : 1, inner: 'none' };

    let b = { ...a };
    let d = { ...c };
    chosenTransforms.forEach(t => {
      b = t.apply(b);
      d = t.apply(d);
    });

    // Generate 3 distractors that fail at least one transformation
    const distractors = [];
    const seen = new Set([sigOf(d), sigOf(c)]);
    const candidateAlts = [
      { ...d, shape: shapePair[0] }, // copied shape from A instead of keeping C's shape
      { ...d, fill: d.fill === fillPair[0] ? fillPair[1] : fillPair[0] },
      { ...d, count: d.count === 1 ? 2 : d.count - 1 },
      { ...d, inner: d.inner === 'dot' ? 'ring' : 'dot' },
      { ...d, color: pick(COLORS.filter(x => x !== d.color)) },
      { ...d, fill: 'tinted' },
      { ...d, shape: pick(SHAPES.filter(x => x !== d.shape && x !== shapePair[0])) }
    ];
    for (const cand of shuffle(candidateAlts)) {
      if (distractors.length >= 3) break;
      const s = sigOf(cand);
      if (!seen.has(s)) { seen.add(s); distractors.push(cand); }
    }

    const options = shuffle([
      { item: d, isCorrect: true },
      ...distractors.map(item => ({ item, isCorrect: false }))
    ]);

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
        tier1: '这是「关系识别（关系×求同）」中的类比推理：先对比 A 和 B，列出“变了什么”与“没变什么”，再对 C 施加同样的操作。',
        tier2: [
          '对比 A → B：形状变了吗？（注意：形状保持不变！）',
          ...chosenTransforms.map(t => `检查「${DIM_LABEL[t.dim]}」从 A 到 B 如何变化？`),
          '把同样的变化应用到 C 上，注意保留 C 自己的形状。'
        ],
        tier3: `类比迁移规则：从 A 到 B，形状保持不变，但发生了【${ruleSummary}】。对 C 施加完全相同的变换即可得到正确答案。`
      }
    };
  }

  function genRRNumeric(level) {
    let seq, ans, desc, checklist;
    if (level === 1) {
      const start = randInt(2, 14);
      const d = randInt(3, 8);
      seq = [0, 1, 2, 3].map(i => start + i * d);
      ans = start + 4 * d;
      desc = `等差递增关系：每一项比前一项恒定加 ${d}`;
      checklist = ['计算相邻两项的差值（第2项-第1项，第3项-第2项…）', '确认差值是否完全相等'];
    } else if (level === 2) {
      const start = randInt(2, 6);
      const baseD = randInt(2, 4);
      // Second-order arithmetic: +baseD, +(baseD+2), +(baseD+4), +(baseD+6)
      seq = [start];
      for (let i = 0; i < 3; i++) seq.push(seq[seq.length - 1] + baseD + i * 2);
      ans = seq[seq.length - 1] + baseD + 6;
      desc = `二级等差递增：相邻差值依次为 +${baseD}、+${baseD + 2}、+${baseD + 4}，下一项应 +${baseD + 6}`;
      checklist = ['先算一次相邻两项的差值', '发现差值本身也在规律递增：再看差值每次增加多少'];
    } else {
      const start = randInt(2, 5);
      const mul = 2;
      const add = randInt(1, 3);
      seq = [start];
      for (let i = 0; i < 3; i++) seq.push(seq[seq.length - 1] * mul + add);
      ans = seq[seq.length - 1] * mul + add;
      desc = `乘加递推关系：每一项 = 前一项 × ${mul} + ${add}`;
      checklist = ['增长速度很快，先排除简单等差', '尝试“前一项 × 2”，看看与下一项还差多少'];
    }

    const badOffsets = sample([-4, -3, -2, -1, 1, 2, 3, 4, 6], 3);
    const distractors = badOffsets.map(o => Math.max(1, ans + o));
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
        tier1: '这是「关系识别（关系×求同）」任务：重点不在单个数字的大小，而在相邻两数之间的运算关系。',
        tier2: checklist,
        tier3: `递推解析：${desc}，因此下一项为【${ans}】。`
      }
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
      analogy: {
        a: { kind: 'text', ...e.a },
        b: { kind: 'text', ...e.b },
        c: { kind: 'text', ...e.c }
      },
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「关系识别（关系×求同）」任务：先用一句话把 A 和 B 的关系造个句，再把 C 套进同一个句式里。',
        tier2: ['思考：A 与 B 是“工具用途 / 发育演变 / 测量对象 / 防御威胁”中的哪一种关系？', '把同一关系套到 C 身上，排除仅与 C 话题相关的干扰词。'],
        tier3: `关系映射：【${e.relation}】。${e.whyNot}`
      }
    };
  }

  // --------------------------------------------------------------------------
  // FACET 5: DR — Differentiating Relationships (关系辨别 / 关系之异)
  // --------------------------------------------------------------------------
  function genDRFigural(level) {
    const mode = level === 1 ? 'disturbed-series' : (Math.random() < 0.55 ? 'disturbed-series' : 'odd-pair');

    if (mode === 'disturbed-series') {
      // 5-item sequence where exactly 1 interior item (index 1, 2, or 3) breaks the rule!
      const oddPos = randInt(1, 3);
      const useClock = level >= 2 && Math.random() < 0.65;
      const color = pick(COLORS);

      if (!useClock) {
        // Classic Klauer Disturbed Bar Seriation
        const asc = Math.random() < 0.5;
        const base = asc ? [2, 3, 4, 5, 6] : [6, 5, 4, 3, 2];
        const expected = base[oddPos];
        // Pick an out-of-range height (1 or 7) so it unmistakably breaks monotonicity & stays distinct!
        const badHeight = oddPos <= 1 ? 7 : (oddPos >= 3 ? 1 : pick([1, 7]));
        const disturbed = base.slice();
        disturbed[oddPos] = badHeight;

        const items = disturbed.map(l => ({ kind: 'bar', level: l, maxLevel: 7, color, showNotches: true }));
        return {
          facet: 'DR',
          modality: 'figural',
          level,
          layout: 'disturbed-series',
          prompt: '下方 5 根柱条原本按稳定顺序排列，但其中恰好有 1 根放错了高度、打破了递变关系。请点选这根异常柱条。',
          options: items,
          correctIndex: oddPos,
          scaffolds: {
            tier1: '这是「关系辨别（关系×求异）」任务：先从首尾和大多数柱条判断整体趋势（递增或递减），再揪出破坏趋势的那一项。',
            tier2: ['观察第 1 根到第 5 根：整体是越来越高还是越来越矮？', '从左到右逐个核对相邻两根的高度差，哪一根突然“跳出节奏”？'],
            tier3: `关系辨别：整体应为每次${asc ? '升高 1 格' : '降低 1 格'}（${base.join(' → ')}），第 ${oddPos + 1} 根原本应为高度 ${expected}，却变成了 ${badHeight}，破坏了相邻递增/递减关系。`
          }
        };
      }

      // Disturbed Clock Rotation Series (step delta = 1 or -1 or 3 ensures 5 distinct steps on 8-tick dial)
      const start = randInt(0, 7);
      const delta = level === 2 ? pick([1, -1]) : pick([1, -1, 3]);
      const steps = [0, 1, 2, 3, 4].map(i => ((start + i * delta) % 8 + 8) % 8);
      const expectedStep = steps[oddPos];
      const unusedSteps = [0, 1, 2, 3, 4, 5, 6, 7].filter(s => !steps.includes(s));
      const wrongStep = pick(unusedSteps);
      steps[oddPos] = wrongStep;

      const items = steps.map(s => ({ kind: 'clock', color, step: s }));
      const deg = Math.abs(delta) * 45;
      const dir = delta > 0 ? '顺时针' : '逆时针';
      return {
        facet: 'DR',
        modality: 'figural',
        level,
        layout: 'disturbed-series',
        prompt: '下方 5 个表盘原本按恒定角度连续旋转，其中恰好有 1 个表盘偏离了旋转规律。请点选异常的表盘。',
        options: items,
        correctIndex: oddPos,
        scaffolds: {
          tier1: '这是「关系辨别（关系×求异）」任务：先用首尾表盘及多数相邻间隔确认统一旋转步长，再定位偏离的那一个。',
          tier2: ['对比第 1 个与第 5 个表盘的总角度跨度', '逐格检查每一步是否都按同一方向旋转相同角度'],
          tier3: `关系辨别：该序列的正常规则是每步${dir}旋转 ${deg}°。第 ${oddPos + 1} 个表盘应指向 ${expectedStep * 45}°，实际指向 ${wrongStep * 45}°，打破了连续旋转关系。`
        }
      };
    }

    // Mode B: Odd Relational Pair (4 pairs, 3 obey same transformation, 1 violates)
    const ruleType = pick(['count-plus', 'fill-flip', 'clock-turn']);
    let pairs, ruleDesc, oddDesc;
    if (ruleType === 'count-plus') {
      const shapes = sample(SHAPES, 4);
      const colors = sample(COLORS, 4);
      pairs = [0, 1, 2, 3].map(i => {
        const baseC = randInt(1, 2);
        const left = { kind: 'glyph', shape: shapes[i], color: colors[i], fill: 'solid', size: 'md', count: baseC, inner: 'none' };
        const rightCount = i === 3 ? baseC : baseC + 1;
        const right = { ...left, count: rightCount };
        return { kind: 'pair', left, right, connector: '→' };
      });
      ruleDesc = '左图到右图「形状颜色不变，数量严格 +1」';
      oddDesc = '数量没有增加（保持不变）';
    } else if (ruleType === 'fill-flip') {
      const shapes = sample(SHAPES, 4);
      const colors = sample(COLORS, 4);
      pairs = [0, 1, 2, 3].map(i => {
        const left = { kind: 'glyph', shape: shapes[i], color: colors[i], fill: 'solid', size: 'md', count: 1, inner: 'none' };
        const right = i === 3
          ? { ...left, fill: 'solid', inner: 'dot' } // violates fill-flip
          : { ...left, fill: 'outline' };
        return { kind: 'pair', left, right, connector: '→' };
      });
      ruleDesc = '左图到右图「由实心变为完全空心描边」';
      oddDesc = '仍是实心，只是多了一个中心点';
    } else {
      const colors = sample(COLORS, 4);
      pairs = [0, 1, 2, 3].map(i => {
        const s = randInt(0, 7);
        const delta = i === 3 ? -2 : 2; // 3 pairs +90 deg, 1 pair -90 deg
        return {
          kind: 'pair',
          left: { kind: 'clock', color: colors[i], step: s },
          right: { kind: 'clock', color: colors[i], step: ((s + delta) % 8 + 8) % 8 },
          connector: '→'
        };
      });
      ruleDesc = '左图到右图「指针顺时针旋转 90°」';
      oddDesc = '指针却是逆时针旋转 90°';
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
        tier1: '这是「关系辨别（关系×求异）」任务：不要比较四组各自的颜色形状，而是分别总结每一组“从左到右发生了什么变化”。',
        tier2: ['逐组口述：第 1 组从左到右变了什么？第 2 组呢？第 3 组呢？第 4 组呢？', '找出变化方式与其他 3 组不同的那一组。'],
        tier3: `关系辨别：其余 3 组都符合【${ruleDesc}】，唯独第 ${correctIndex + 1} 组【${oddDesc}】。`
      }
    };
  }

  function genDRNumeric(level) {
    const oddPos = randInt(1, 3);
    let normal, wrong, ruleDesc;
    if (level === 1) {
      const start = randInt(3, 15);
      const d = randInt(3, 7);
      normal = [0, 1, 2, 3, 4].map(i => start + i * d);
      const offsets = [-2, -1, 1, 2].filter(o => !normal.includes(normal[oddPos] + o));
      wrong = normal[oddPos] + pick(offsets);
      ruleDesc = `恒定每次加 ${d}（正确序列应为 ${normal.join(', ')}）`;
    } else if (level === 2) {
      const start = randInt(2, 4);
      const r = 2;
      normal = [0, 1, 2, 3, 4].map(i => start * Math.pow(r, i));
      const offsets = [-3, -2, 2, 3, 5].filter(o => (normal[oddPos] + o) > 0 && !normal.includes(normal[oddPos] + o));
      wrong = normal[oddPos] + pick(offsets);
      ruleDesc = `恒定每次乘以 2（正确序列应为 ${normal.join(', ')}）`;
    } else {
      // Odd pair numeric relation
      const k = randInt(2, 3);
      const b = randInt(1, 3);
      const xs = sample([3, 4, 5, 6, 7, 8, 9], 4);
      const pairs = xs.map((x, i) => {
        const y = i === 3 ? x * k + b + pick([2, -2]) : x * k + b;
        return {
          kind: 'pair',
          left: { kind: 'text', text: String(x), numeric: true },
          right: { kind: 'text', text: String(y), numeric: true },
          connector: '→'
        };
      });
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
          tier1: '这是「关系辨别（关系×求异）」任务：尝试找出能同时解释 3 组数字变化的统一运算公式。',
          tier2: ['测试倍数关系：右数大约是左数的几倍？', '算出倍数后再看差值（余数/加数）是否在 3 组中一致。'],
          tier3: `公式辨别：其余 3 组均严格满足【右 = 左 × ${k} + ${b}】，唯独第 ${correctIndex + 1} 组不符合该映射公式。`
        }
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
        tier1: '这是「关系辨别（关系×求异）」任务：先根据首尾数字和多数间隔推断主规律，再定位偏离规律的一项。',
        tier2: ['依次计算相邻两项的差值或比值', '被破坏的数字会导致它左侧和右侧的间隔同时异常！'],
        tier3: `关系辨别：主规律为【${ruleDesc}】。第 ${oddPos + 1} 项本应是 ${normal[oddPos]}，却被写成了 ${wrong}。`
      }
    };
  }

  function genDRVerbal(level) {
    const pool = VERBAL_DR_PAIRS_BANK.filter(x => x.level === level);
    const e = pick(pool.length ? pool : VERBAL_DR_PAIRS_BANK);
    const tagged = shuffle(e.pairs.map((p, idx) => ({
      item: {
        kind: 'pair',
        left: { kind: 'text', ...p.left },
        right: { kind: 'text', ...p.right },
        connector: '→'
      },
      isOdd: idx === e.oddIndex
    })));
    const correctIndex = tagged.findIndex(t => t.isOdd);

    return {
      facet: 'DR',
      modality: 'verbal',
      level,
      layout: 'odd-one-out',
      prompt: '下方 4 组概念对中，有 3 组具有相同类型的逻辑关系，请辨别并选出关系不同的那 1 组。',
      options: tagged.map(t => t.item),
      correctIndex,
      scaffolds: {
        tier1: '这是「关系辨别（关系×求异）」任务：逐组提炼左右两词之间的抽象关系，找出与其他三组关系类型不同的那一对。',
        tier2: e.checklist.map(c => `检验要点：${c}`),
        tier3: `关系辨别：${e.rule}。`
      }
    };
  }

  // --------------------------------------------------------------------------
  // FACET 6: SC — System Construction (系统建构 / 关系之同异整合)
  // --------------------------------------------------------------------------
  function genSCFigural(level) {
    if (level === 1) {
      // 3x3 Clean System: Row controls shape progression/Latin-square OR count +1; Col controls color or fill
      const shapes = sample(SHAPES, 3);
      const colors = sample(COLORS, 3);
      const fills = ['solid', 'outline', 'striped'];
      const fixedColor = colors[0];

      // Latin square for shapes + column-based fill (or row count 1,2,3 + col shape)
      const shift = pick([1, 2]);
      const grid = [];
      for (let r = 0; r < 3; r++) {
        const row = [];
        for (let c = 0; c < 3; c++) {
          row.push({
            kind: 'glyph',
            shape: shapes[(r * shift + c) % 3],
            color: fixedColor,
            fill: fills[c],
            size: 'md',
            count: r + 1,
            inner: 'none'
          });
        }
        grid.push(row);
      }

      const answer = grid[2][2];
      const displayGrid = grid.map((row, r) => row.map((cell, c) => (r === 2 && c === 2 ? null : cell)));
      const d1 = { ...answer, shape: shapes[(2 * shift + 1) % 3] }; // wrong shape
      const d2 = { ...answer, fill: fills[1] }; // wrong fill
      const d3 = { ...answer, count: 2 }; // wrong count

      const options = shuffle([
        { item: answer, isCorrect: true },
        { item: d1, isCorrect: false },
        { item: d2, isCorrect: false },
        { item: d3, isCorrect: false }
      ]);

      return {
        facet: 'SC',
        modality: 'figural',
        level,
        layout: 'grid',
        gridSize: 3,
        grid: displayGrid,
        prompt: '这是一个 3×3 系统建构矩阵：行与列同时隐藏了多条规律。请综合所有线索推导出右下角「?」处的图形。',
        options: options.map(o => o.item),
        correctIndex: options.findIndex(o => o.isCorrect),
        scaffolds: {
          tier1: '这是「系统建构（关系×同异整合）」任务：把图形拆成“形状、数量、填充”三个独立子系统，逐一推导再拼装！',
          tier2: [
            '子系统 1（数量）：从第 1 行到第 3 行，每行图形数量分别是多少？',
            '子系统 2（填充）：观察每一列，填充样式是如何分布的？',
            '子系统 3（形状）：检查每一行和每一列是否都恰好凑齐 3 种不同形状（拉丁方规律）？'
          ],
          tier3: `系统整合结论：① 第 3 行数量恒为 3 个；② 第 3 列填充恒为「${SVG.FILL_LABELS[answer.fill]}」；③ 每行每列各包含 3 种不同形状，第 3 行缺「${SVG.SHAPE_LABELS[answer.shape]}」。三者合并即为唯一解。`
        }
      };
    }

    if (level === 2) {
      // 3x3 Rotational + Color/Fill System (Clock Matrix!)
      const colors = sample(COLORS, 3);
      const start = randInt(0, 7);
      const rowDelta = pick([1, 2]);     // moving down a row
      const colDelta = pick([2, -1, 1]); // moving right a col
      const fills = ['outline', 'solid', 'outline'];

      const grid = [];
      for (let r = 0; r < 3; r++) {
        const row = [];
        for (let c = 0; c < 3; c++) {
          row.push({
            kind: 'clock',
            color: colors[(r + c) % 3],
            step: ((start + r * rowDelta + c * colDelta) % 8 + 8) % 8,
            fill: fills[(r + c) % 2]
          });
        }
        grid.push(row);
      }

      const answer = grid[2][2];
      const displayGrid = grid.map((row, r) => row.map((cell, c) => (r === 2 && c === 2 ? null : cell)));
      const distractors = [
        { ...answer, step: (answer.step + 2) % 8 },
        { ...answer, step: (answer.step + 6) % 8 },
        { ...answer, color: colors[(2 + 2 + 1) % 3] }
      ];
      const options = shuffle([
        { item: answer, isCorrect: true },
        ...distractors.map(item => ({ item, isCorrect: false }))
      ]);

      return {
        facet: 'SC',
        modality: 'figural',
        level,
        layout: 'grid',
        gridSize: 3,
        grid: displayGrid,
        prompt: '分析 3×3 表盘矩阵的横向与纵向变化系统（包含指针旋转与颜色分布），推导出右下角「?」处的表盘。',
        options: options.map(o => o.item),
        correctIndex: options.findIndex(o => o.isCorrect),
        scaffolds: {
          tier1: '这是「系统建构（关系×同异整合）」任务：把“指针角度变化”和“表盘颜色/底色分布”拆开，分别检验横向与纵向规律。',
          tier2: [
            `指针横向规律：同一行从左到右，指针每次转动几个刻度（1 格 = 45°）？`,
            `指针纵向规律：同一列从上到下，指针每次转动几个刻度？`,
            '颜色规律：观察每一行、每一列是否都恰好出现全部 3 种颜色？'
          ],
          tier3: `双维度系统规则：① 指针每向右 1 列${colDelta > 0 ? '顺时针' : '逆时针'}转 ${Math.abs(colDelta) * 45}°，每向下 1 行顺时针转 ${rowDelta * 45}°；② 颜色按每行每列不重复（拉丁方）排列，右下角必为「${SVG.PALETTE[answer.color].label}」，指针指向 ${answer.step * 45}°。`
        }
      };
    }

    // Level 3: 3x3 Dot-Grid Set-Operation System (Col1 UNION Col2 = Col3, or XOR!)
    const useXor = Math.random() < 0.5;
    const color = pick(COLORS);
    const grid = [];

    for (let r = 0; r < 3; r++) {
      const c1 = sample([0, 1, 2, 3, 4, 5, 6, 7, 8], randInt(2, 3)).sort((a, b) => a - b);
      // Ensure c2 has overlap with c1 when using XOR so XOR is visibly distinguishable from UNION!
      const shared = pick(c1);
      const restPool = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(x => !c1.includes(x));
      const c2 = [shared, ...sample(restPool, randInt(1, 2))].sort((a, b) => a - b);
      const set1 = new Set(c1);
      const set2 = new Set(c2);
      const c3 = [];
      for (let i = 0; i < 9; i++) {
        const in1 = set1.has(i);
        const in2 = set2.has(i);
        if (useXor ? (in1 !== in2) : (in1 || in2)) c3.push(i);
      }
      grid.push([
        { kind: 'dotgrid', color, cells: c1 },
        { kind: 'dotgrid', color, cells: c2 },
        { kind: 'dotgrid', color, cells: c3 }
      ]);
    }

    const answer = grid[2][2];
    const displayGrid = grid.map((row, r) => row.map((cell, c) => (r === 2 && c === 2 ? null : cell)));

    // Build smart distractors: e.g. UNION vs XOR confusion + 1-cell mutation
    const r3c1 = new Set(grid[2][0].cells);
    const r3c2 = new Set(grid[2][1].cells);
    const oppositeOp = [];
    for (let i = 0; i < 9; i++) {
      const in1 = r3c1.has(i), in2 = r3c2.has(i);
      if (useXor ? (in1 || in2) : (in1 !== in2)) oppositeOp.push(i);
    }

    const distractors = [];
    const seen = new Set([sigOf(answer)]);
    const addCand = (cells) => {
      const cand = { kind: 'dotgrid', color, cells: Array.from(new Set(cells)).sort((a, b) => a - b) };
      const s = sigOf(cand);
      if (cand.cells.length > 0 && !seen.has(s)) { seen.add(s); distractors.push(cand); }
    };
    addCand(oppositeOp);
    // Flip 1 cell from answer
    let guard = 0;
    while (distractors.length < 3 && guard < 60) {
      guard++;
      const mod = answer.cells.slice();
      const idx = randInt(0, 8);
      if (mod.includes(idx) && mod.length > 1) {
        mod.splice(mod.indexOf(idx), 1);
      } else if (!mod.includes(idx)) {
        mod.push(idx);
      }
      addCand(mod);
    }

    const options = shuffle([
      { item: answer, isCorrect: true },
      ...distractors.map(item => ({ item, isCorrect: false }))
    ]);

    return {
      facet: 'SC',
      modality: 'figural',
      level,
      layout: 'grid',
      gridSize: 3,
      grid: displayGrid,
      prompt: '观察 3×3 点阵矩阵中每一行「左格 + 中格 → 右格」的叠加运算系统，推导出右下角「?」处的点阵图形。',
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是高阶「系统建构（关系×同异整合）」任务：把第 1 格和第 2 格叠在一起，观察重叠位置的圆点在第 3 格是“保留”还是“抵消消失”！',
        tier2: [
          '看第 1 行：找出同时出现在左格和中格的重叠点，它在右格里还在吗？',
          '看第 2 行验证刚才的假设：只出现一次的点是否保留？重叠点如何处理？',
          '将同一叠加运算应用到第 3 行的左格与中格。'
        ],
        tier3: useXor
          ? '系统运算规则（异或叠加 XOR）：每一行将左格与中格叠加，**只在其中一格出现的点保留，两格重叠的点相互抵消消失**。'
          : '系统运算规则（并集叠加 UNION）：每一行将左格与中格直接合并，**只要在左格或中格出现过的点全部保留**。'
      }
    };
  }

  function genSCNumeric(level) {
    let grid, ruleDesc, checklist;
    if (level === 1) {
      const start = randInt(2, 9);
      const rStep = randInt(3, 6);
      const cStep = randInt(2, 5);
      grid = [0, 1, 2].map(r => [0, 1, 2].map(c => start + r * rStep + c * cStep));
      ruleDesc = `双向等差系统：每向右 1 列加 ${cStep}，每向下 1 行加 ${rStep}`;
      checklist = ['计算每一行从左到右的递增步长', '计算每一列从上到下的递增步长', '用横向和纵向两种路径交叉验算右下角'];
    } else if (level === 2) {
      // Row formula: Col1 + Col2 = Col3, and Col1/Col2 grow down rows
      const a0 = randInt(3, 9), b0 = randInt(4, 11);
      const dr1 = randInt(2, 5), dr2 = randInt(3, 6);
      grid = [0, 1, 2].map(r => {
        const c1 = a0 + r * dr1;
        const c2 = b0 + r * dr2;
        return [c1, c2, c1 + c2];
      });
      ruleDesc = '横向求和系统：每一行满足「第 1 列 + 第 2 列 = 第 3 列」（纵向也同步保持等差递增）';
      checklist = ['先看前两行：第 1 个数与第 2 个数相加是否等于第 3 个数？', '再从第 3 列纵向检查递增步长做二次验证'];
    } else {
      // Row1 + Row2 = Row3 AND Col1 * 2 - Col2 = ... let's do clean Col1 * Col2 + k = Col3 or Row-Sum & Col-Sum dual system!
      const g00 = randInt(2, 7), g01 = randInt(3, 8);
      const g10 = randInt(4, 9), g11 = randInt(2, 7);
      grid = [
        [g00, g01, g00 + g01],
        [g10, g11, g10 + g11],
        [g00 + g10, g01 + g11, g00 + g01 + g10 + g11]
      ];
      ruleDesc = '行列双闭合求和系统：每行满足「左 + 中 = 右」，同时每列满足「上 + 中 = 下」';
      checklist = ['检验横向：前两格之和是否等于第 3 格？', '检验纵向：前两行之和是否等于第 3 行？', '横向结果与纵向结果必须完全一致！'];
    }

    const ans = grid[2][2];
    const displayGrid = grid.map((row, r) => row.map((v, c) =>
      (r === 2 && c === 2) ? null : { kind: 'text', text: String(v), numeric: true }
    ));

    const badOffsets = sample([-5, -3, -2, -1, 1, 2, 3, 5], 3);
    const distractors = badOffsets.map(o => Math.max(1, ans + o));
    const options = shuffle([
      { item: { kind: 'text', text: String(ans), numeric: true }, isCorrect: true },
      ...distractors.map(n => ({ item: { kind: 'text', text: String(n), numeric: true }, isCorrect: false }))
    ]);

    return {
      facet: 'SC',
      modality: 'numeric',
      level,
      layout: 'grid',
      gridSize: 3,
      grid: displayGrid,
      prompt: '解析 3×3 数字矩阵的横向与纵向运算系统，推导出右下角「?」处的准确数字。',
      options: options.map(o => o.item),
      correctIndex: options.findIndex(o => o.isCorrect),
      scaffolds: {
        tier1: '这是「系统建构（关系×同异整合）」任务：同时分析横向关系与纵向关系，并用两条路径相互交叉验证！',
        tier2: checklist,
        tier3: `矩阵系统解析：${ruleDesc}，因此右下角唯一解为【${ans}】。`
      }
    };
  }

  // --------------------------------------------------------------------------
  // Unified Dispatcher
  // --------------------------------------------------------------------------
  function generatePuzzle(facetId, options = {}) {
    const level = Math.max(1, Math.min(3, Number(options.level) || 1));
    let modality = options.modality || 'mixed';

    if (modality === 'mixed') {
      if (facetId === 'SC') {
        modality = Math.random() < 0.72 ? 'figural' : 'numeric';
      } else {
        const r = Math.random();
        modality = r < 0.56 ? 'figural' : (r < 0.80 ? 'numeric' : 'verbal');
      }
    }
    if (facetId === 'SC' && modality === 'verbal') {
      modality = 'figural'; // SC uses figural matrices & numeric matrices
    }

    let puzzle;
    switch (facetId) {
      case 'GE':
        puzzle = modality === 'numeric' ? genGENumeric(level)
               : modality === 'verbal'  ? genGEVerbal(level)
               : genGEFigural(level);
        break;
      case 'DI':
        puzzle = modality === 'numeric' ? genDINumeric(level)
               : modality === 'verbal'  ? genDIVerbal(level)
               : genDIFigural(level);
        break;
      case 'CC':
        puzzle = modality === 'numeric' ? genCCNumeric(level)
               : modality === 'verbal'  ? genCCVerbal(level)
               : genCCFigural(level);
        break;
      case 'RR':
        puzzle = modality === 'numeric' ? genRRNumeric(level)
               : modality === 'verbal'  ? genRRVerbal(level)
               : genRRFigural(level);
        break;
      case 'DR':
        puzzle = modality === 'numeric' ? genDRNumeric(level)
               : modality === 'verbal'  ? genDRVerbal(level)
               : genDRFigural(level);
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

  function buildGuidedSession(level = 1, modality = 'mixed') {
    // 12-item comprehensive Klauer training lesson: 2 items per facet across all 6 facets
    // Structured in pedagogical progression: Attributes (GE -> DI -> CC) then Relations (RR -> DR -> SC)
    const items = [];
    for (const facetId of FACET_ORDER) {
      // First item slightly more concrete/figural, second item shifts modality or steps up
      const m1 = modality === 'mixed' ? 'figural' : modality;
      const m2 = modality === 'mixed'
        ? (facetId === 'SC' ? 'numeric' : pick(['numeric', 'verbal']))
        : modality;
      items.push(generatePuzzle(facetId, { level, modality: m1 }));
      items.push(generatePuzzle(facetId, { level: Math.min(3, level + (Math.random() < 0.35 ? 1 : 0)), modality: m2 }));
    }
    return items;
  }

  const api = {
    FACETS,
    FACET_ORDER,
    generatePuzzle,
    buildGuidedSession
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.KlauerEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
