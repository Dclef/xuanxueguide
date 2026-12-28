import type { IFunctionalAstrolabe } from '../data/types';

export type WuXingCN = '木' | '火' | '土' | '金' | '水';
export type DirKey = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export interface KuaDirectionItem {
  dir: DirKey;
  dirLabel: string;
  trigram: string;
  element: WuXingCN;
  star: '生气' | '天医' | '延年' | '伏位' | '祸害' | '六煞' | '五鬼' | '绝命';
  isAuspicious: boolean;
  rank: number; // 1(最吉)..4, 5(最轻凶)..8(最重凶)
  isFavorableMatch: boolean;
  isUnfavorableMatch: boolean;
  tip: string;
}

export interface FlyingStarCell {
  dir: DirKey | 'C';
  dirLabel: string;
  starNum: number;
  starName: string;
  element: WuXingCN;
  tone: 'auspicious' | 'neutral' | 'caution';
  meaning: string;
  remedy: string;
}

export interface HarmonyCard {
  id: string;
  title: string;
  tag: string;
  tone: 'auspicious' | 'neutral' | 'caution';
  basis: string;
  actions: string[];
  avoid: string;
  docTitle?: string;
  docHref?: string;
}

export interface FengShuiSummary {
  lichunYear: number;
  kuaNum: number;
  kuaName: string; // 如 "坤（二黑土）"
  kuaTrigram: string;
  kuaElement: WuXingCN;
  groupLabel: '东四命' | '西四命';
  groupMatchNote: string;
  favorableEls: WuXingCN[];
  unfavorableEls: WuXingCN[];
  bestMatchDirs: KuaDirectionItem[];
  directions: KuaDirectionItem[];
  flyingYear: number;
  flyingYearGz: string;
  flyingCenterNum: number;
  flyingGrid: FlyingStarCell[]; // 按 3x3 洛书南上北下排布: SE, S, SW, E, C, W, NE, N, NW
  harmonyCards: HarmonyCard[];
  elementGuides: Array<{
    element: WuXingCN;
    isFav: boolean;
    dirs: string;
    colors: string;
    materials: string;
    decor: string;
    habits: string;
  }>;
  disclaimer: string;
}

const STEMS = '甲乙丙丁戊己庚辛壬癸';
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const WX_ORDER: WuXingCN[] = ['木', '火', '土', '金', '水'];

const KUA_META: Record<number, { trigram: string; name: string; element: WuXingCN; group: '东四命' | '西四命' }> = {
  1: { trigram: '坎', name: '一白坎水', element: '水', group: '东四命' },
  2: { trigram: '坤', name: '二黑坤土', element: '土', group: '西四命' },
  3: { trigram: '震', name: '三碧震木', element: '木', group: '东四命' },
  4: { trigram: '巽', name: '四绿巽木', element: '木', group: '东四命' },
  6: { trigram: '乾', name: '六白乾金', element: '金', group: '西四命' },
  7: { trigram: '兑', name: '七赤兑金', element: '金', group: '西四命' },
  8: { trigram: '艮', name: '八白艮土', element: '土', group: '西四命' },
  9: { trigram: '离', name: '九紫离火', element: '火', group: '东四命' },
};

const DIR_META: Record<DirKey, { label: string; trigram: string; element: WuXingCN }> = {
  N: { label: '正北', trigram: '坎', element: '水' },
  NE: { label: '东北', trigram: '艮', element: '土' },
  E: { label: '正东', trigram: '震', element: '木' },
  SE: { label: '东南', trigram: '巽', element: '木' },
  S: { label: '正南', trigram: '离', element: '火' },
  SW: { label: '西南', trigram: '坤', element: '土' },
  W: { label: '正西', trigram: '兑', element: '金' },
  NW: { label: '西北', trigram: '乾', element: '金' },
};

type StarKey = KuaDirectionItem['star'];

/** 《阳宅十书·论大游年》八宅吉凶方位表（键为命卦数） */
const BAZHAI_TABLE: Record<number, Record<DirKey, StarKey>> = {
  1: { SE: '生气', E: '天医', S: '延年', N: '伏位', W: '祸害', NW: '六煞', NE: '五鬼', SW: '绝命' },
  9: { E: '生气', SE: '天医', N: '延年', S: '伏位', NE: '祸害', SW: '六煞', W: '五鬼', NW: '绝命' },
  3: { S: '生气', N: '天医', SE: '延年', E: '伏位', SW: '祸害', NE: '六煞', NW: '五鬼', W: '绝命' },
  4: { N: '生气', S: '天医', E: '延年', SE: '伏位', NW: '祸害', W: '六煞', SW: '五鬼', NE: '绝命' },
  6: { W: '生气', NE: '天医', SW: '延年', NW: '伏位', SE: '祸害', N: '六煞', E: '五鬼', S: '绝命' },
  7: { NW: '生气', SW: '天医', NE: '延年', W: '伏位', N: '祸害', SE: '六煞', S: '五鬼', E: '绝命' },
  8: { SW: '生气', NW: '天医', W: '延年', NE: '伏位', S: '祸害', E: '六煞', N: '五鬼', SE: '绝命' },
  2: { NE: '生气', W: '天医', NW: '延年', SW: '伏位', E: '祸害', S: '六煞', SE: '五鬼', N: '绝命' },
};

const STAR_META: Record<StarKey, { isAuspicious: boolean; rank: number; tip: string }> = {
  生气: { isAuspicious: true, rank: 1, tip: '第一吉位，主活力、进取与拓展；最宜作书房办公位、入户纳气或主客厅坐向。' },
  天医: { isAuspicious: true, rank: 2, tip: '第二吉位，主康宁、贵人与稳健；宜作卧室床头朝向、休息调养之位。' },
  延年: { isAuspicious: true, rank: 3, tip: '第三吉位，主和睦、长久与社交；宜作主卧、餐厅或家庭交流区。' },
  伏位: { isAuspicious: true, rank: 4, tip: '小吉平和，主静守、沉淀与专注；宜作阅读角、学习台或蓄势之所。' },
  祸害: { isAuspicious: false, rank: 5, tip: '轻度耗损位，易生小口角或反复琐事；宜作储物区，保持清爽整洁即可。' },
  六煞: { isAuspicious: false, rank: 6, tip: '易招情绪牵扯与计划迟滞；宜作次卫、走廊或杂物收纳，少久卧。' },
  五鬼: { isAuspicious: false, rank: 7, tip: '易惹是非波动与眠浅焦躁；避免作床头与灶口对冲位，宜保持安静通风。' },
  绝命: { isAuspicious: false, rank: 8, tip: '八宅中最宜避开的动位；不作主卧与长期办公坐向，宜作卫浴/玄关外缓冲，以整洁静态压制。' },
};

const FLYING_STAR_META: Record<number, { name: string; element: WuXingCN; tone: FlyingStarCell['tone']; meaning: string; remedy: string }> = {
  1: { name: '一白贪狼', element: '水', tone: 'auspicious', meaning: '主桃花人缘、沟通流动与灵感', remedy: '保持明净清爽，可少量点缀水养绿植或蓝灰色饰物。' },
  2: { name: '二黑巨门', element: '土', tone: 'caution', meaning: '病符之星，忌堆杂阴湿与动土', remedy: '少红黄暖光与动土，宜以素白、金属/铜质静物及定期通风除湿泄土。' },
  3: { name: '三碧禄存', element: '木', tone: 'caution', meaning: '是非争执星，主急躁与口舌是非', remedy: '少堆绿色植物与大件木器，可适度用暖色灯光或红/米暖调化木。' },
  4: { name: '四绿文曲', element: '木', tone: 'auspicious', meaning: '文昌学业星，利考试、写作与策划', remedy: '宜置书桌、整齐书籍或常青水培四支富贵竹，保持案面有序。' },
  5: { name: '五黄廉贞', element: '土', tone: 'caution', meaning: '岁运重煞位，最忌装修凿墙与喧闹', remedy: '宜静不宜动！全年少在此处敲打施工，用浅白灰与金属静件泄化土气。' },
  6: { name: '六白武曲', element: '金', tone: 'auspicious', meaning: '偏财权威星，利统筹执行与出行', remedy: '宜整洁有序、忌火红直射，配素白/金属边框或石材小物提神。' },
  7: { name: '七赤破军', element: '金', tone: 'neutral', meaning: '口舌破耗星，宜守纪律防疏漏', remedy: '避免堆放锋利杂物与吵闹电器，可用深蓝/黑或静水色调泄金柔化。' },
  8: { name: '八白左辅', element: '土', tone: 'auspicious', meaning: '正财稳健星，利工作收入与积累', remedy: '保持采光充足、动线通畅，配暖米色或陶土摆件稳固气场。' },
  9: { name: '九紫右弼', element: '火', tone: 'auspicious', meaning: '九运当令喜庆星，利人脉、机遇与晋升', remedy: '宜明亮通风、整洁有序，适度点缀绿植（木生火）或暖色灯带。' },
};

const ELEMENT_GUIDE_META: Record<WuXingCN, { dirs: string; colors: string; materials: string; decor: string; habits: string }> = {
  木: {
    dirs: '正东、东南',
    colors: '翠绿、浅青、原木色',
    materials: '实木、棉麻、竹藤、纸本',
    decor: '常青绿植、整齐书架、原木书桌与自然采光',
    habits: '晨间拉伸散步、亲近公园树木、多读纸质书沉淀',
  },
  火: {
    dirs: '正南',
    colors: '暖红、橙橘、粉紫、暖白光',
    materials: '灯具、暖调织物、陶瓷艺术品',
    decor: '柔和暖光台灯、向阳窗帘常开、保持客厅明亮透气',
    habits: '适当日晒与有氧出汗、多与乐观积极之人往来',
  },
  土: {
    dirs: '中宫、东北、西南',
    colors: '米黄、卡其、燕麦色、大地棕',
    materials: '陶瓷、天然石材、哑光砖木、亚麻',
    decor: '陶器花器、地毯稳固动线、靠实墙摆放沙发与办公椅',
    habits: '三餐规律、脚踏实地定周期复盘、亲近土地与山野',
  },
  金: {
    dirs: '正西、西北',
    colors: '纯白、银灰、香槟金、米白',
    materials: '金属框、拉丝钢、白石、整洁极简收纳',
    decor: '断舍离极简桌面、金属质感台灯/时钟、明亮清爽的玄关',
    habits: '精简无效社交、重规则留痕、早睡养肺与呼吸训练',
  },
  水: {
    dirs: '正北',
    colors: '深蓝、藏青、墨黑、雾蓝',
    materials: '玻璃、镜面（适度勿正对床）、水景、柔和曲线',
    decor: '简洁水培器皿、蓝灰床品窗帘、室内加湿保持温润',
    habits: '足量饮水、保持睡眠与思绪松弛、多去河海湖边放空',
  },
};

function digitalRoot1to9(y: number): number {
  return ((((y - 1) % 9) + 9) % 9) + 1;
}

function yearGanZhi(y: number): string {
  const idx = (((y - 4) % 60) + 60) % 60;
  return STEMS[idx % 10] + BRANCHES[idx % 12];
}

function resolveLiChunYear(chart: IFunctionalAstrolabe): number {
  const m = (chart.solarDate || '').match(/^(\d{4})/);
  const baseYear = m ? parseInt(m[1], 10) : new Date().getFullYear();
  const targetGz = chart.pillars.year?.ganZhi;
  if (!targetGz) return baseYear;
  if (yearGanZhi(baseYear) === targetGz) return baseYear;
  if (yearGanZhi(baseYear - 1) === targetGz) return baseYear - 1;
  if (yearGanZhi(baseYear + 1) === targetGz) return baseYear + 1;
  return baseYear;
}

function currentLiChunYear(now = new Date()): number {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  // 立春一般落在公历 2 月 3–5 日，此处以 2 月 4 日作标准界线
  return m < 2 || (m === 2 && d < 4) ? y - 1 : y;
}

function normalizeElement(raw: string): WuXingCN | null {
  if (raw.includes('木') || raw.toLowerCase().includes('wood')) return '木';
  if (raw.includes('火') || raw.toLowerCase().includes('fire')) return '火';
  if (raw.includes('土') || raw.toLowerCase().includes('earth')) return '土';
  if (raw.includes('金') || raw.toLowerCase().includes('metal')) return '金';
  if (raw.includes('水') || raw.toLowerCase().includes('water')) return '水';
  return null;
}

function isFemale(chart: IFunctionalAstrolabe): boolean {
  const g = `${chart.gender}${chart.yinYang}`;
  return g.includes('女') || g.includes('坤') || g.toLowerCase().includes('female');
}

function elementToDirs(el: WuXingCN): DirKey[] {
  if (el === '木') return ['E', 'SE'];
  if (el === '火') return ['S'];
  if (el === '土') return ['NE', 'SW'];
  if (el === '金') return ['W', 'NW'];
  return ['N'];
}

export function buildFengShuiSummary(chart: IFunctionalAstrolabe, now = new Date()): FengShuiSummary {
  const lichunYear = resolveLiChunYear(chart);
  const female = isFemale(chart);
  const root = digitalRoot1to9(lichunYear);

  // 三元命卦：男 5 寄坤 2，女 5 寄艮 8
  let kuaNum = female ? ((((root + 4) - 1) % 9) + 9) % 9 + 1 : ((((11 - root) - 1) % 9) + 9) % 9 + 1;
  if (kuaNum === 5) kuaNum = female ? 8 : 2;
  const kuaMeta = KUA_META[kuaNum] || KUA_META[1];

  const favSet = new Set<WuXingCN>();
  for (const x of chart.fiveElements.favorableElements || []) {
    const el = normalizeElement(x);
    if (el) favSet.add(el);
  }
  const unfavSet = new Set<WuXingCN>();
  for (const x of chart.fiveElements.unfavorableElements || []) {
    const el = normalizeElement(x);
    if (el) unfavSet.add(el);
  }
  const favorableEls = Array.from(favSet);
  const unfavorableEls = Array.from(unfavSet);

  const favDirSet = new Set<DirKey>(favorableEls.flatMap(elementToDirs));
  const unfavDirSet = new Set<DirKey>(unfavorableEls.flatMap(elementToDirs));

  const table = BAZHAI_TABLE[kuaNum];
  const dirOrder: DirKey[] = ['SE', 'S', 'SW', 'E', 'W', 'NE', 'N', 'NW'];
  const directions: KuaDirectionItem[] = dirOrder.map((dir) => {
    const star = table[dir];
    const sm = STAR_META[star];
    const dm = DIR_META[dir];
    return {
      dir,
      dirLabel: dm.label,
      trigram: dm.trigram,
      element: dm.element,
      star,
      isAuspicious: sm.isAuspicious,
      rank: sm.rank,
      isFavorableMatch: favDirSet.has(dir),
      isUnfavorableMatch: unfavDirSet.has(dir),
      tip: sm.tip,
    };
  });

  const bestMatchDirs = directions
    .filter((d) => d.isAuspicious && d.isFavorableMatch)
    .sort((a, b) => a.rank - b.rank);

  // 流年九宫飞星（按立春年顺飞洛书）
  const flyingYear = currentLiChunYear(now);
  const fRoot = digitalRoot1to9(flyingYear);
  const flyingCenterNum = ((((11 - fRoot) - 1) % 9) + 9) % 9 + 1;
  const starAt = (offset: number) => ((flyingCenterNum - 1 + offset) % 9) + 1;
  // 洛书顺飞序: 中(0) -> 西北(1) -> 西(2) -> 东北(3) -> 南(4) -> 北(5) -> 西南(6) -> 东(7) -> 东南(8)
  const dirStarMap: Record<DirKey | 'C', number> = {
    C: starAt(0),
    NW: starAt(1),
    W: starAt(2),
    NE: starAt(3),
    S: starAt(4),
    N: starAt(5),
    SW: starAt(6),
    E: starAt(7),
    SE: starAt(8),
  };
  const gridOrder: Array<[DirKey | 'C', string]> = [
    ['SE', '东南'],
    ['S', '正南'],
    ['SW', '西南'],
    ['E', '正东'],
    ['C', '中宫'],
    ['W', '正西'],
    ['NE', '东北'],
    ['N', '正北'],
    ['NW', '西北'],
  ];
  const flyingGrid: FlyingStarCell[] = gridOrder.map(([dir, dirLabel]) => {
    const num = dirStarMap[dir];
    const meta = FLYING_STAR_META[num];
    return {
      dir,
      dirLabel,
      starNum: num,
      starName: meta.name,
      element: meta.element,
      tone: meta.tone,
      meaning: meta.meaning,
      remedy: meta.remedy,
    };
  });

  // 逢凶化吉实操建议卡片（联动八字喜忌 + 冲突通关 + 寒燥 + 冲穿 + 飞星）
  const harmonyCards: HarmonyCard[] = [];
  const sc = chart.fiveElements.scores;

  // 1. 命卦与喜用交集
  if (bestMatchDirs.length > 0) {
    harmonyCards.push({
      id: 'golden-overlap',
      title: `黄金吉位：${bestMatchDirs.map((d) => `${d.dirLabel}（${d.star}·${d.element}）`).join(' / ')}`,
      tag: '命卦×喜用双合',
      tone: 'auspicious',
      basis: `以上方位既属「${kuaMeta.group}」四吉方，又契合本盘喜用五行（${favorableEls.join('、')}）。`,
      actions: [
        '办公桌或书桌优先设在该方位，坐实靠墙、前方留明堂（视野开阔）。',
        '日常重要沟通、学习复盘、规划决策可优先面向这些方位。',
      ],
      avoid: '忌在这些方位堆积过期杂物、废纸箱或遮挡采光。',
      docTitle: '《阳宅十书·论福元》',
      docHref: '/docs/阳宅十书/001二、【阳宅十书——论福元】',
    });
  } else {
    const topTwo = [...directions].sort((a, b) => a.rank - b.rank).slice(0, 2);
    harmonyCards.push({
      id: 'kua-first',
      title: `主选吉位：${topTwo.map((d) => `${d.dirLabel}（${d.star}）`).join(' / ')}`,
      tag: '八宅优先',
      tone: 'auspicious',
      basis: `本盘命卦（${kuaMeta.name}）与喜用五行方位暂不完全重合，古法「坐向从命卦、软装补喜用」。`,
      actions: [
        `工位与床头优先取「${topTwo[0].dirLabel}（${topTwo[0].star}）」或「${topTwo[1].dirLabel}（${topTwo[1].star}）」。`,
        favorableEls.length ? `室内软装、灯光与桌面材质重点补足「${favorableEls.join('、')}」元素即可兼得。` : '软装以明亮、清爽、通透为纲。',
      ],
      avoid: '无需强行砸墙改格局，先调动线与软装色系更稳妥。',
      docTitle: '《阳宅十书·论福元》',
      docHref: '/docs/阳宅十书/001二、【阳宅十书——论福元】',
    });
  }

  // 2. 五行通关化解法（直接化解最旺克最弱）
  const pairs: Array<[WuXingCN, WuXingCN, number, number, WuXingCN, string]> = [
    ['金', '木', sc.metal, sc.wood, '水', '以「水」通关（金生水 → 水生木）'],
    ['木', '土', sc.wood, sc.earth, '火', '以「火」通关（木生火 → 火生土）'],
    ['火', '金', sc.fire, sc.metal, '土', '以「土」通关（火生土 → 土生金）'],
    ['土', '水', sc.earth, sc.water, '金', '以「金」通关（土生金 → 金生水）'],
    ['水', '火', sc.water, sc.fire, '木', '以「木」通关（水生木 → 木生火）'],
  ];
  const strongestBridge = pairs
    .filter(([, , atk, def]) => atk >= 28 && def <= 16)
    .sort((a, b) => (b[2] - b[3]) - (a[2] - a[3]))[0];
  if (strongestBridge) {
    const [atkEl, defEl, atkScore, defScore, bridgeEl, label] = strongestBridge;
    const bg = ELEMENT_GUIDE_META[bridgeEl];
    harmonyCards.push({
      id: `bridge-${atkEl}-${defEl}`,
      title: `五行通关：${label}`,
      tag: '化克为生',
      tone: 'neutral',
      basis: `原局「${atkEl}」（${atkScore} 分）偏强直克「${defEl}」（${defScore} 分），与其硬补${defEl}对抗，不如顺势借「${bridgeEl}」缓冲导流。`,
      actions: [
        `空间配色与材质适当引入：${bg.colors}；材质参考：${bg.materials}。`,
        `日常行动配合：${bg.habits}。`,
      ],
      avoid: `暂勿大面积叠加过多「${atkEl}」元素来加剧失衡。`,
      docTitle: '《宅经》',
      docHref: '/docs/宅经/000《宅经》宅经',
    });
  }

  // 3. 寒燥调候（火炎土燥 / 金寒水冷）
  if (sc.fire + sc.earth >= 56 && sc.water <= 14) {
    harmonyCards.push({
      id: 'climate-dry',
      title: '寒燥调候：降燥增润，留水留风',
      tag: '环境平衡',
      tone: 'caution',
      basis: `加权火（${sc.fire}）+ 土（${sc.earth}）偏燥，水（${sc.water}）偏弱，易心浮气躁、眠浅上火。`,
      actions: [
        '客厅或办公区选用柔和中性光/冷白光，适度加装加湿器或放素简水培植物。',
        '床品与窗帘倾向雾蓝、浅灰或素白，少用大面积刺眼红橙墙漆。',
      ],
      avoid: '避开西晒闷热不通风的卧室格局，夜间少熬夜刷屏。',
      docTitle: '《阳宅十书·论宅内形》',
      docHref: '/docs/阳宅十书/007八、【阳宅十书——论宅内形】',
    });
  } else if (sc.metal + sc.water >= 56 && sc.fire <= 14) {
    harmonyCards.push({
      id: 'climate-cold',
      title: '寒燥调候：增暖引光，多木少冷',
      tag: '环境平衡',
      tone: 'caution',
      basis: `加权金（${sc.metal}）+ 水（${sc.water}）偏寒，火（${sc.fire}）偏弱，易畏寒懒动、情绪偏低。`,
      actions: [
        '白天充分拉窗帘引自然日光，室内灯具改用 3000K–3500K 暖光。',
        '引入原木家具、棉麻抱枕、少量绿植与暖米/赤陶色软装。',
      ],
      avoid: '避免长年阴暗潮湿、大面积冷灰镜面与低温直吹空调。',
      docTitle: '《阳宅十书·论宅内形》',
      docHref: '/docs/阳宅十书/007八、【阳宅十书——论宅内形】',
    });
  }

  // 4. 刑冲穿动象的居室稳固（靠山与动静分区）
  const clashes = (chart.interactions || []).filter((i) => i.typeKey === 'branchClash' || i.typeKey === 'branchHarm');
  if (clashes.length > 0) {
    harmonyCards.push({
      id: 'clash-stabilize',
      title: '原局冲穿调和：定坐稳靠，动静分区',
      tag: '逢冲宜稳',
      tone: 'neutral',
      basis: `原局见「${clashes.slice(0, 3).map((c) => c.targets.join('')).join('、')}」，象征气机多变动或易有暗耗摩擦。`,
      actions: [
        '床头与办公椅务必紧靠实墙（传统称「有靠」），忌背后空虚或正对大门直线冲射。',
        '入户门与主坐位之间若成直通，可设屏风、半高鞋柜或一盆宽叶植物缓冲动线。',
      ],
      avoid: '避免频繁搬床折腾布局，重大事务白纸黑字守边界比盲买摆件管用得多。',
      docTitle: '《金锁玉关经》',
      docHref: '/docs/金锁玉关经/000金锁玉关经',
    });
  }

  // 5. 流年五黄 / 二黑宜静警示
  const yellowDir = flyingGrid.find((c) => c.starNum === 5);
  const blackDir = flyingGrid.find((c) => c.starNum === 2);
  harmonyCards.push({
    id: 'flying-caution',
    title: `${flyingYear}（${yearGanZhi(flyingYear)}）岁运避忌：五黄在${yellowDir?.dirLabel} · 二黑在${blackDir?.dirLabel}`,
    tag: '流年飞星',
    tone: 'caution',
    basis: '流年飞星每年轮转，五黄廉贞与二黑巨门属土煞重位，核心心法唯「静、洁、素、金属泄土」八字。',
    actions: [
      `${yellowDir?.dirLabel}（五黄）与${blackDir?.dirLabel}（二黑）保持干净干燥，少放发声大电器与红色装饰。`,
      '如需视觉化解，摆素色金属托盘、铜质/白石简约静物即可，不必购买昂贵法器。',
    ],
    avoid: '尽量避免在这两个方位大规模敲墙凿地动土或堆放垃圾杂物。',
    docTitle: '《阳宅十书·论开门修造门》',
    docHref: '/docs/阳宅十书/005六、【阳宅十书——论开门修造门】',
  });

  // 6. 传统修身「真逢凶化吉」心法（接地气收尾，不玄虚）
  harmonyCards.push({
    id: 'mindset-remedy',
    title: '古法第一化解：一命二运三风水，四积阴德五读书',
    tag: '根本化解',
    tone: 'auspicious',
    basis: '传统阳宅名篇皆言「宅以形势为身体，以泉水为血脉，以土地为皮肉」，外境只是助力，人事才是核心。',
    actions: [
      '先做「免费且立竿见影」的三件事：采光透气、断舍离清杂物、规律作息与定期体检。',
      '与本盘喜用同频：借环境暗示培养好习惯（如喜木多学习运动、喜火多出门社交日晒、喜金多梳理规范与储蓄）。',
    ],
    avoid: '切勿轻信高价改运法事、转运摆件或恐吓式“破财消灾”套路。',
    docTitle: '《宅经》',
    docHref: '/docs/宅经/000《宅经》宅经',
  });

  const elementGuides = WX_ORDER.map((element) => ({
    element,
    isFav: favSet.has(element),
    ...ELEMENT_GUIDE_META[element],
  }));

  return {
    lichunYear,
    kuaNum,
    kuaName: kuaMeta.name,
    kuaTrigram: kuaMeta.trigram,
    kuaElement: kuaMeta.element,
    groupLabel: kuaMeta.group,
    groupMatchNote:
      kuaMeta.group === '东四命'
        ? '传统「东四命」喜配东四方（正北、正东、东南、正南），与坎、震、巽、离宅气相通。'
        : '传统「西四命」喜配西四方（东北、正西、西北、西南），与艮、兑、乾、坤宅气相通。',
    favorableEls,
    unfavorableEls,
    bestMatchDirs,
    directions,
    flyingYear,
    flyingYearGz: yearGanZhi(flyingYear),
    flyingCenterNum,
    flyingGrid,
    harmonyCards,
    elementGuides,
    disclaimer: '注：风水方位与五行调候属传统民俗环境美学参考，重在采光通风、动线舒适与积极生活习惯，不构成医学、法律或投资保证。',
  };
}
