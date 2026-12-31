import {
  EarthlyBranchKey,
  FIVE_ELEMENTS,
  FiveElementKey,
  HeavenlyStemKey,
  TenGodKey,
  earthlyBranches,
  heavenlyStems,
} from '../data';
import { IFunctionalAstrolabe, IFunctionalPillar } from '../data/types';
import { fixIndex, getTenGodKey } from '../utils';

export type GejuGroup = 'regular' | 'luren' | 'zhuanwang' | 'cong' | 'huaqi' | 'inner18' | 'outer18';
export type GejuStatus = '成格' | '兼格' | '参考';

export interface GejuEntry {
  id: string;
  name: string;
  nameEn: string;
  group: GejuGroup;
  groupLabel: string;
  groupLabelEn: string;
  /** 若该主格同时隶属《渊海子平》内/外十八格，标注其古典归属 */
  classicalTag?: string;
  classicalTagEn?: string;
  status: GejuStatus;
  basis: string;
  summary: string;
  xiJi: string;
  caution?: string;
  docTitle: string;
  docHref: string;
  guideHref: string;
}

export interface GejuCommentary {
  /** 成败定性等级（如：格局清纯 / 成格有护 / 成中有瑕 / 带病待救） */
  grade: string;
  gradeEn: string;
  tone: 'good' | 'mid' | 'warn';
  /** 结合本盘真实十神、日主旺衰、冲合与调候的格局批语 */
  body: string;
  bodyEn: string;
  /** 岁运取用与实断提示 */
  action: string;
  actionEn: string;
  /** 典籍格局原句引证 */
  quote: string;
  quoteSrc: string;
  quoteHref: string;
}

export interface GejuAnalysis {
  /** 子平定格主结论（按《子平真诠》顺序：专旺/化气/从格 → 建禄/月刃 → 月令八格） */
  primary: GejuEntry;
  /** 杂气并透或禄刃兼透时的次格参考 */
  secondary?: GejuEntry;
  /** 命中的《渊海子平》内十八格（主格之外的古典内格结构） */
  inner18: GejuEntry[];
  /** 命中的《渊海子平》外十八格（主格之外的古典外格结构） */
  outer18: GejuEntry[];
  /** 结合本盘十神旺衰、相神救应与冲合的格局批语 */
  commentary: GejuCommentary;
  /** 一句话总评 */
  overview: string;
  overviewEn: string;
}

const YH_BASE = '/docs/《渊海子平》/《渊海子平》格局';
const SM_BASE = '/docs/三命通会';
const ZP_BASE = '/docs/子平真诠';
const GUIDE_ORIGIN = '/guide/begin/009_geju_orgin';
const GUIDE_GEJU = '/guide/high/004_geju';

const ZP_ZAGE_CAUTION =
  '《子平真诠·论杂格》指出：古法暗冲、暗合、遥拱诸格多为十神生克之别称，实断仍以月令正格、日主旺衰与相神救应为主，古法外格作结构参照。';

const LU_BRANCH: Record<HeavenlyStemKey, EarthlyBranchKey> = {
  jiaHeavenly: 'yinEarthly',
  yiHeavenly: 'maoEarthly',
  bingHeavenly: 'siEarthly',
  dingHeavenly: 'wuEarthly',
  wuHeavenly: 'siEarthly',
  jiHeavenly: 'wuEarthly',
  gengHeavenly: 'shenEarthly',
  xinHeavenly: 'youEarthly',
  renHeavenly: 'haiEarthly',
  guiHeavenly: 'ziEarthly',
};

/** 阳刃月支（按《子平真诠》正论：甲卯、庚酉、壬子为纯月刃；丙戊生午月亦兼论阳刃） */
const PURE_YANG_REN_BRANCH: Partial<Record<HeavenlyStemKey, EarthlyBranchKey>> = {
  jiaHeavenly: 'maoEarthly',
  gengHeavenly: 'youEarthly',
  renHeavenly: 'ziEarthly',
};

const SEMI_YANG_REN_BRANCH: Partial<Record<HeavenlyStemKey, EarthlyBranchKey>> = {
  bingHeavenly: 'wuEarthly',
  wuHeavenly: 'wuEarthly',
};

const TOMB_BRANCHES = new Set<EarthlyBranchKey>(['chenEarthly', 'xuEarthly', 'chouEarthly', 'weiEarthly']);

const ELEMENT_TO_PROP: Record<FiveElementKey, keyof IFunctionalAstrolabe['fiveElements']['scores']> = {
  woodElement: 'wood',
  fireElement: 'fire',
  earthElement: 'earth',
  metalElement: 'metal',
  waterElement: 'water',
};

const STEM_CH: Record<HeavenlyStemKey, string> = {
  jiaHeavenly: '甲',
  yiHeavenly: '乙',
  bingHeavenly: '丙',
  dingHeavenly: '丁',
  wuHeavenly: '戊',
  jiHeavenly: '己',
  gengHeavenly: '庚',
  xinHeavenly: '辛',
  renHeavenly: '壬',
  guiHeavenly: '癸',
};

const BRANCH_CH: Record<EarthlyBranchKey, string> = {
  ziEarthly: '子',
  chouEarthly: '丑',
  yinEarthly: '寅',
  maoEarthly: '卯',
  chenEarthly: '辰',
  siEarthly: '巳',
  wuEarthly: '午',
  weiEarthly: '未',
  shenEarthly: '申',
  youEarthly: '酉',
  xuEarthly: '戌',
  haiEarthly: '亥',
};

const CLASH_PAIRS: Record<string, string> = {
  子: '午',
  午: '子',
  丑: '未',
  未: '丑',
  寅: '申',
  申: '寅',
  卯: '酉',
  酉: '卯',
  辰: '戌',
  戌: '辰',
  巳: '亥',
  亥: '巳',
};

interface ChartCtx {
  chart: IFunctionalAstrolabe;
  pillars: IFunctionalPillar[];
  y: IFunctionalPillar;
  m: IFunctionalPillar;
  d: IFunctionalPillar;
  h: IFunctionalPillar;
  stems: string[];
  branches: string[];
  gzs: string[];
  dmKey: HeavenlyStemKey;
  dmChar: string;
  dmEl: FiveElementKey;
  resourceEl: FiveElementKey;
  outputEl: FiveElementKey;
  wealthEl: FiveElementKey;
  officerEl: FiveElementKey;
  stemGods: TenGodKey[]; // [y, m, h]
  branchMainGods: TenGodKey[]; // [y, m, d, h]
  allGods: Set<TenGodKey>;
  sameScore: number;
  scores: IFunctionalAstrolabe['fiveElements']['scores'];
}

function buildCtx(chart: IFunctionalAstrolabe): ChartCtx {
  const pillars = chart.pillarList;
  const [y, m, d, h] = pillars;
  const dmKey = d.stemKey;
  const dmEl = heavenlyStems[dmKey].fiveElement;
  const dmIdx = FIVE_ELEMENTS.indexOf(dmEl);
  const resourceEl = FIVE_ELEMENTS[fixIndex(dmIdx - 1, 5)];
  const outputEl = FIVE_ELEMENTS[fixIndex(dmIdx + 1, 5)];
  const wealthEl = FIVE_ELEMENTS[fixIndex(dmIdx + 2, 5)];
  const officerEl = FIVE_ELEMENTS[fixIndex(dmIdx + 3, 5)];

  const stems = pillars.map((p) => STEM_CH[p.stemKey]);
  const branches = pillars.map((p) => BRANCH_CH[p.branchKey]);
  const gzs = pillars.map((p, i) => `${stems[i]}${branches[i]}`);
  const stemGods: TenGodKey[] = [y.tenGodKey, m.tenGodKey, h.tenGodKey];
  const branchMainGods: TenGodKey[] = pillars.map((p) => {
    const main = earthlyBranches[p.branchKey].hiddenStems[0].stem;
    return getTenGodKey(dmKey, main, false);
  });

  const allGods = new Set<TenGodKey>();
  stemGods.forEach((g) => allGods.add(g));
  pillars.forEach((p) => {
    earthlyBranches[p.branchKey].hiddenStems.forEach((hs) => {
      allGods.add(getTenGodKey(dmKey, hs.stem, false));
    });
  });

  return {
    chart,
    pillars,
    y,
    m,
    d,
    h,
    stems,
    branches,
    gzs,
    dmKey,
    dmChar: STEM_CH[dmKey],
    dmEl,
    resourceEl,
    outputEl,
    wealthEl,
    officerEl,
    stemGods,
    branchMainGods,
    allGods,
    sameScore: chart.fiveElements.samePartyScore,
    scores: chart.fiveElements.scores,
  };
}

function countIn(arr: string[], target: string): number {
  let n = 0;
  for (const item of arr) {
    if (item === target) n++;
  }
  return n;
}

function hasAny(arr: string[], targets: string[]): boolean {
  return targets.some((t) => arr.includes(t));
}

function hasAll(arr: string[], targets: string[]): boolean {
  return targets.every((t) => arr.includes(t));
}

function countAny(arr: string[], targets: string[]): number {
  const set = new Set(targets);
  let n = 0;
  for (const item of arr) {
    if (set.has(item)) n++;
  }
  return n;
}

function hasOvertOfficerOrKillings(ctx: ChartCtx): boolean {
  return (
    ctx.stemGods.includes('zhengGuan') ||
    ctx.stemGods.includes('qiSha') ||
    ctx.branchMainGods.includes('zhengGuan') ||
    ctx.branchMainGods.includes('qiSha')
  );
}

function hasOvertTenGod(ctx: ChartCtx, keys: TenGodKey[]): boolean {
  return keys.some((k) => ctx.stemGods.includes(k) || ctx.branchMainGods.includes(k));
}

function isMonthBranchClashed(ctx: ChartCtx): boolean {
  const mBr = ctx.branches[1];
  const clash = CLASH_PAIRS[mBr];
  return [ctx.branches[0], ctx.branches[2], ctx.branches[3]].includes(clash);
}

function hasElementInStemsOrMainBranches(ctx: ChartCtx, el: FiveElementKey): boolean {
  return ctx.pillars.some(
    (p) =>
      heavenlyStems[p.stemKey].fiveElement === el ||
      earthlyBranches[p.branchKey].fiveElement === el,
  );
}

function hasElementAnywhere(ctx: ChartCtx, el: FiveElementKey): boolean {
  if (hasElementInStemsOrMainBranches(ctx, el)) return true;
  return ctx.pillars.some((p) =>
    earthlyBranches[p.branchKey].hiddenStems.some((hs) => heavenlyStems[hs.stem].fiveElement === el),
  );
}

/** 1. 检测专旺五格（一行得气格，亦属《渊海子平》外十八格） */
function detectZhuanWang(ctx: ChartCtx): GejuEntry | null {
  const mBr = ctx.branches[1];
  const dmEl = ctx.dmEl;
  const same = ctx.sameScore;

  type Spec = {
    id: string;
    name: string;
    nameEn: string;
    el: FiveElementKey;
    months: string[];
    frames: string[][];
    supportBranches: string[];
    tabooStems: string[];
    tabooBranchesAlways: string[];
    tabooBranchesUnlessFrame: string[];
    tabooLabel: string;
    xiJi: string;
    summary: string;
    docTitle: string;
    docHref: string;
  };

  const specs: Spec[] = [
    {
      id: 'quzhi',
      name: '曲直格',
      nameEn: 'Bent & Straight (Wood Dominant)',
      el: 'woodElement',
      months: ['寅', '卯', '辰'],
      frames: [
        ['寅', '卯', '辰'],
        ['亥', '卯', '未'],
      ],
      supportBranches: ['寅', '卯', '辰', '亥', '未'],
      tabooStems: ['庚', '辛'],
      tabooBranchesAlways: ['申', '酉'],
      tabooBranchesUnlessFrame: [],
      tabooLabel: '金（庚辛申酉）',
      summary: '甲乙木日生春令，地支会方成局、全盘木气专旺而无金克破，主仁慈正直、才华舒展。',
      xiJi: '喜水木顺势助旺，或火吐秀生辉；大忌庚辛申酉金星逆犯旺气。',
      docTitle: '《渊海子平》外十八格·曲直格',
      docHref: `${YH_BASE}/028外十八格《曲直格》`,
    },
    {
      id: 'yanshang',
      name: '炎上格',
      nameEn: 'Blazing Upward (Fire Dominant)',
      el: 'fireElement',
      months: ['巳', '午', '未'],
      frames: [
        ['巳', '午', '未'],
        ['寅', '午', '戌'],
      ],
      supportBranches: ['巳', '午', '未', '寅', '戌'],
      tabooStems: ['壬', '癸'],
      tabooBranchesAlways: ['亥', '子'],
      tabooBranchesUnlessFrame: [],
      tabooLabel: '水（壬癸亥子）',
      summary: '丙丁火日生夏令，地支会方成局、火势炎上纯粹而无水相激，主礼明志远、声名显达。',
      xiJi: '喜木火助势，或土吐秀泄华；大忌壬癸亥子水星激犯旺火。',
      docTitle: '《渊海子平》外十八格·炎上格',
      docHref: `${YH_BASE}/029外十八格《炎上格》`,
    },
    {
      id: 'jiase',
      name: '稼穑格',
      nameEn: 'Sowing & Reaping (Earth Dominant)',
      el: 'earthElement',
      months: ['辰', '戌', '丑', '未'],
      frames: [
        ['辰', '戌', '丑', '未'],
        ['辰', '戌', '未'],
        ['辰', '丑', '未'],
        ['戌', '丑', '未'],
        ['辰', '戌', '丑'],
      ],
      supportBranches: ['辰', '戌', '丑', '未', '巳', '午'],
      tabooStems: ['甲', '乙'],
      tabooBranchesAlways: ['寅', '卯'],
      tabooBranchesUnlessFrame: [],
      tabooLabel: '木（甲乙寅卯）',
      summary: '戊己土日生四季土月，支聚辰戌丑未厚土、无木克破，主敦厚守信、载物成器。',
      xiJi: '喜火土相生，或金泄秀成贵；见水财须有金通关，大忌甲乙寅卯木克土。',
      docTitle: '《渊海子平》外十八格·稼穑格',
      docHref: `${YH_BASE}/030外十八格《稼穑格》`,
    },
    {
      id: 'congge',
      name: '从革格',
      nameEn: 'Following & Reforming (Metal Dominant)',
      el: 'metalElement',
      months: ['申', '酉', '戌'],
      frames: [
        ['申', '酉', '戌'],
        ['巳', '酉', '丑'],
      ],
      supportBranches: ['申', '酉', '戌', '巳', '丑'],
      tabooStems: ['丙', '丁'],
      tabooBranchesAlways: ['午', '未'],
      tabooBranchesUnlessFrame: ['巳'],
      tabooLabel: '火（丙丁午未）',
      summary: '庚辛金日生秋令，支会西方或三合金局、肃杀清刚而无火克破，主果毅有威、权柄显扬。',
      xiJi: '喜土金顺势，或水吐秀成「金白水清」；大忌丙丁巳午火逆克旺金。',
      docTitle: '《渊海子平》外十八格·从革格',
      docHref: `${YH_BASE}/031外十八格《从革格》`,
    },
    {
      id: 'runxia',
      name: '润下格',
      nameEn: 'Moistening Downward (Water Dominant)',
      el: 'waterElement',
      months: ['亥', '子', '丑'],
      frames: [
        ['亥', '子', '丑'],
        ['申', '子', '辰'],
      ],
      supportBranches: ['亥', '子', '丑', '申', '辰'],
      tabooStems: ['戊', '己'],
      tabooBranchesAlways: ['未', '戌'],
      tabooBranchesUnlessFrame: ['辰', '丑'],
      tabooLabel: '燥土（戊己未戌）',
      summary: '壬癸水日生冬令，支会北方或三合水局、滔滔润下而无燥土塞流，主智谋灵通、善化万机。',
      xiJi: '喜金水顺流，或木吐秀泄清；大忌戊己未戌燥土逆阻水势。',
      docTitle: '《渊海子平》外十八格·润下格',
      docHref: `${YH_BASE}/032外十八格《润下格》`,
    },
  ];

  for (const s of specs) {
    if (dmEl !== s.el) continue;
    if (!s.months.includes(mBr)) continue;
    if (hasAny(ctx.stems, s.tabooStems) || hasAny(ctx.branches, s.tabooBranchesAlways)) continue;

    const fullFrame = s.frames.some((fr) => hasAll(ctx.branches, fr));
    if (!fullFrame && hasAny(ctx.branches, s.tabooBranchesUnlessFrame)) continue;

    const earthCount = s.el === 'earthElement' ? countAny(ctx.branches, ['辰', '戌', '丑', '未']) : 0;
    const supportCount = countAny(ctx.branches, s.supportBranches);
    const elScore = ctx.scores[ELEMENT_TO_PROP[s.el]];

    const qualified =
      s.el === 'earthElement'
        ? earthCount >= 3 && same >= 72
        : (fullFrame && same >= 68) || (supportCount >= 3 && elScore >= 52 && same >= 76);

    if (!qualified) continue;

    return {
      id: s.id,
      name: s.name,
      nameEn: s.nameEn,
      group: 'zhuanwang',
      groupLabel: '专旺五格',
      groupLabelEn: 'Dominant Five',
      classicalTag: '外十八格',
      classicalTagEn: 'Outer 18',
      status: '成格',
      basis: `${ctx.dmChar}日生${mBr}月当令，四支${ctx.branches.join('')}聚势成群（同党 ${same.toFixed(1)}%），全盘不见${s.tabooLabel}克破。`,
      summary: s.summary,
      xiJi: s.xiJi,
      docTitle: s.docTitle,
      docHref: s.docHref,
      guideHref: GUIDE_GEJU,
    };
  }

  return null;
}

/** 2. 检测化气五格 */
function detectHuaQi(ctx: ChartCtx): GejuEntry | null {
  type HuaSpec = {
    id: string;
    name: string;
    nameEn: string;
    pair: [string, string];
    targetEl: FiveElementKey;
    targetLabel: string;
    months: string[];
    tabooEl: FiveElementKey;
    tabooLabel: string;
  };

  const specs: HuaSpec[] = [
    {
      id: 'huatu',
      name: '甲己化土格',
      nameEn: 'Jia-Ji Transform Earth',
      pair: ['甲', '己'],
      targetEl: 'earthElement',
      targetLabel: '土',
      months: ['辰', '戌', '丑', '未'],
      tabooEl: 'woodElement',
      tabooLabel: '木',
    },
    {
      id: 'huajin',
      name: '乙庚化金格',
      nameEn: 'Yi-Geng Transform Metal',
      pair: ['乙', '庚'],
      targetEl: 'metalElement',
      targetLabel: '金',
      months: ['申', '酉', '戌', '丑', '巳'],
      tabooEl: 'fireElement',
      tabooLabel: '火',
    },
    {
      id: 'huashui',
      name: '丙辛化水格',
      nameEn: 'Bing-Xin Transform Water',
      pair: ['丙', '辛'],
      targetEl: 'waterElement',
      targetLabel: '水',
      months: ['亥', '子', '辰', '申'],
      tabooEl: 'earthElement',
      tabooLabel: '土',
    },
    {
      id: 'huamu',
      name: '丁壬化木格',
      nameEn: 'Ding-Ren Transform Wood',
      pair: ['丁', '壬'],
      targetEl: 'woodElement',
      targetLabel: '木',
      months: ['寅', '卯', '亥', '未'],
      tabooEl: 'metalElement',
      tabooLabel: '金',
    },
    {
      id: 'huahuo',
      name: '戊癸化火格',
      nameEn: 'Wu-Gui Transform Fire',
      pair: ['戊', '癸'],
      targetEl: 'fireElement',
      targetLabel: '火',
      months: ['巳', '午', '寅', '戌'],
      tabooEl: 'waterElement',
      tabooLabel: '水',
    },
  ];

  const [, mS, dS, hS] = ctx.stems;
  const mBr = ctx.branches[1];

  for (const s of specs) {
    if (!s.pair.includes(dS)) continue;
    const partner = s.pair[0] === dS ? s.pair[1] : s.pair[0];
    const adjM = mS === partner;
    const adjH = hS === partner;
    if (!adjM && !adjH) continue;
    // 无争合妒合：相合两干紧贴日主，且另一侧不争合
    if (adjM && adjH) continue;
    if (!s.months.includes(mBr)) continue;

    // 检查其余两干与四支主气是否出现克化神之五行（排除相合本身那两干）
    const partnerIdx = adjM ? 1 : 3;
    const tabooInOtherStems = ctx.pillars.some(
      (p, idx) => idx !== 2 && idx !== partnerIdx && heavenlyStems[p.stemKey].fiveElement === s.tabooEl,
    );
    const tabooInBranches = ctx.pillars.some((p) => earthlyBranches[p.branchKey].fiveElement === s.tabooEl);
    if (tabooInOtherStems || tabooInBranches) continue;

    const targetScore = ctx.scores[ELEMENT_TO_PROP[s.targetEl]];
    if (targetScore < 34) continue;

    const pos = adjM ? `月干${mS}与日干${dS}` : `日干${dS}与时干${hS}`;
    return {
      id: s.id,
      name: s.name,
      nameEn: s.nameEn,
      group: 'huaqi',
      groupLabel: '化气五格',
      groupLabelEn: 'Transform Qi',
      status: targetScore >= 45 ? '成格' : '参考',
      basis: `${pos}紧贴相合，生于${mBr}月得化神${s.targetLabel}气（${s.targetLabel}占 ${targetScore.toFixed(1)}%），无争合妒合及${s.tabooLabel}克破。`,
      summary: `天干五合得月令化神真气，日主弃本性而从化神之象，须以化神${s.targetLabel}为立极中心。`,
      xiJi: `喜生助化神${s.targetLabel}之五行，化神极旺亦可适度泄秀；大忌见${s.tabooLabel}逆克化神或再逢争合。`,
      caution: '化气格实务标准极严，若岁运还原日主强根或见妒合，须切换回普通正格权衡。',
      docTitle: '《渊海子平》化气十段锦',
      docHref: `${YH_BASE}/046《化气十段锦》`,
      guideHref: GUIDE_GEJU,
    };
  }

  return null;
}

/** 3. 检测弃命从格（从财/从杀/从官/从儿/从旺/从强） */
function detectCongGe(ctx: ChartCtx): GejuEntry | null {
  const same = ctx.sameScore;

  // 日主在地支是否有本气根或印星本气根
  const hasStrongSelfRoot = ctx.pillars.some((p) => {
    const mainStem = earthlyBranches[p.branchKey].hiddenStems[0].stem;
    const el = heavenlyStems[mainStem].fiveElement;
    return el === ctx.dmEl || el === ctx.resourceEl;
  });

  const hasAnySelfHiddenRoot = ctx.pillars.some((p) =>
    earthlyBranches[p.branchKey].hiddenStems.some((hs) => {
      const el = heavenlyStems[hs.stem].fiveElement;
      return el === ctx.dmEl || el === ctx.resourceEl;
    }),
  );

  const hasStemSupport = ctx.stemGods.some((g) =>
    ['biJian', 'jieCai', 'zhengYin', 'pianYin'].includes(g),
  );

  // A. 弱极弃命从势
  if (same <= 18 && !hasStrongSelfRoot && !hasStemSupport) {
    const isTrue = !hasAnySelfHiddenRoot;
    const prefix = isTrue ? '真' : '假';
    const prefixEn = isTrue ? 'True ' : 'False ';
    const wScore = ctx.scores[ELEMENT_TO_PROP[ctx.wealthEl]];
    const oScore = ctx.scores[ELEMENT_TO_PROP[ctx.officerEl]];
    const outScore = ctx.scores[ELEMENT_TO_PROP[ctx.outputEl]];

    if (wScore >= oScore && wScore >= 28 && (wScore + outScore >= 60 || wScore >= 40)) {
      return {
        id: 'cong_cai',
        name: `弃命从财格（${prefix}从）`,
        nameEn: `${prefixEn}Follow Wealth`,
        group: 'cong',
        groupLabel: '弃命从格',
        groupLabelEn: 'Follow Structure',
        classicalTag: '外十八格',
        classicalTagEn: 'Outer 18',
        status: isTrue ? '成格' : '参考',
        basis: `日主${ctx.dmChar}同党仅 ${same.toFixed(1)}% 且无明印比强根，财星（${wScore.toFixed(1)}%）与食伤（${outScore.toFixed(1)}%）成势，${isTrue ? '地支全无微根属真从' : '支藏微余之气属假从'}。`,
        summary: '日主孤弱无依，顺从满盘财星与食伤旺势，主善营谋理财、因势借力而发。',
        xiJi: '顺势喜食伤生财、财乡发越，见官护财亦无大碍；最忌印星生身、比劫夺财逆势。',
        caution: isTrue ? undefined : '假从格喜行克去微根之运以「假从成真」；遇强印比岁运易生反复。',
        docTitle: '《渊海子平》外十八格·弃命从财格',
        docHref: `${YH_BASE}/041外十八格《弃命从财格》`,
        guideHref: GUIDE_GEJU,
      };
    }

    if (oScore >= 32) {
      const hasSha = ctx.stemGods.includes('qiSha') || ctx.branchMainGods.includes('qiSha');
      const isSha = hasSha || !ctx.stemGods.includes('zhengGuan');
      return {
        id: isSha ? 'cong_sha' : 'cong_guan',
        name: isSha ? `弃命从杀格（${prefix}从）` : `从官格（${prefix}从）`,
        nameEn: `${prefixEn}${isSha ? 'Follow Killings' : 'Follow Officer'}`,
        group: 'cong',
        groupLabel: '弃命从格',
        groupLabelEn: 'Follow Structure',
        classicalTag: '外十八格',
        classicalTagEn: 'Outer 18',
        status: isTrue ? '成格' : '参考',
        basis: `日主${ctx.dmChar}同党仅 ${same.toFixed(1)}% 且无印比生助，官杀权重达 ${oScore.toFixed(1)}%，${isTrue ? '地支全无根气为真从' : '偶藏余气微根为假从'}。`,
        summary: '日主极弱无救，反顺官杀威权之势，主借大势平台立功名、果决干练。',
        xiJi: '独喜财星生官杀、官杀旺乡顺行；最忌印绶化杀生身、比劫抗杀犯旺。',
        caution: isTrue ? undefined : '假从杀须防强印比岁运破从，行财杀运去病反吉。',
        docTitle: '《渊海子平》外十八格·弃命从杀格',
        docHref: `${YH_BASE}/042外十八格《弃命从杀格》`,
        guideHref: GUIDE_GEJU,
      };
    }

    if (outScore >= 36 && oScore < 18) {
      return {
        id: 'cong_er',
        name: `从儿格（${prefix}从）`,
        nameEn: `${prefixEn}Follow Output (Child)`,
        group: 'cong',
        groupLabel: '弃命从格',
        groupLabelEn: 'Follow Structure',
        status: isTrue ? '成格' : '参考',
        basis: `日主${ctx.dmChar}同党仅 ${same.toFixed(1)}%，食伤权重达 ${outScore.toFixed(1)}% 且无印星克制，顺从秀气所泄。`,
        summary: '「吾儿又见儿」之象，顺从食伤清秀之气，主才思敏锐、以技艺创作或商业生财立身。',
        xiJi: '最喜见财星流通（「儿又生儿」），不畏比劫助生食伤；最忌印绶夺食、官杀混局。',
        docTitle: '《子平真诠》论杂格',
        docHref: `${ZP_BASE}/044第47章%20论杂格`,
        guideHref: GUIDE_GEJU,
      };
    }
  }

  // B. 极强从旺/从强（未入专旺五格的极强局）
  if (same >= 82 && !hasElementInStemsOrMainBranches(ctx, ctx.officerEl)) {
    const resScore = ctx.scores[ELEMENT_TO_PROP[ctx.resourceEl]];
    const dmScore = ctx.scores[ELEMENT_TO_PROP[ctx.dmEl]];
    const isQiang = resScore >= dmScore * 0.9 && resScore >= 34;
    return {
      id: isQiang ? 'cong_qiang' : 'cong_wang',
      name: isQiang ? '从强格' : '从旺格',
      nameEn: isQiang ? 'Follow Strength' : 'Follow Prosperity',
      group: 'cong',
      groupLabel: '顺旺从格',
      groupLabelEn: 'Follow Strength',
      status: '成格',
      basis: `日主${ctx.dmChar}同党高达 ${same.toFixed(1)}%（印 ${resScore.toFixed(1)}% / 比劫 ${dmScore.toFixed(1)}%），四柱无明官杀逆克。`,
      summary: isQiang
        ? '印绶厚重兼比劫成群，宜顺其旺印强身之势。'
        : '比劫当权、印星辅生，满盘一片旺气，宜顺不可逆。',
      xiJi: isQiang
        ? '喜印比强神顺行；忌财星破印、官杀触怒强神，亦忌重食伤逆印。'
        : '喜印比顺势，印轻时亦不妨食伤泄秀；大忌官杀犯旺、财星惹比劫相争。',
      docTitle: '《三命通会》一气生成',
      docHref: `${SM_BASE}/121卷%20六·一气生成`,
      guideHref: GUIDE_GEJU,
    };
  }

  return null;
}

/** 构造八格详细分析条目（结合当前命盘成败救应） */
function buildRegularEntry(
  ctx: ChartCtx,
  god: TenGodKey,
  basis: string,
  status: GejuStatus = '成格',
): GejuEntry {
  const mClashed = isMonthBranchClashed(ctx);
  const strong = ctx.chart.fiveElements.strengthKey === 'strong';
  const weak = ctx.chart.fiveElements.strengthKey === 'weak';
  const isZaQi = TOMB_BRANCHES.has(ctx.m.branchKey);

  const hasShang = hasOvertTenGod(ctx, ['shangGuan']);
  const hasShi = hasOvertTenGod(ctx, ['shiShen']);
  const hasGuan = hasOvertTenGod(ctx, ['zhengGuan']);
  const hasSha = hasOvertTenGod(ctx, ['qiSha']);
  const hasCai = hasOvertTenGod(ctx, ['zhengCai', 'pianCai']);
  const hasYin = hasOvertTenGod(ctx, ['zhengYin']);
  const hasXiao = hasOvertTenGod(ctx, ['pianYin']);
  const hasBiJie = hasOvertTenGod(ctx, ['biJian', 'jieCai']);

  switch (god) {
    case 'zhengGuan': {
      const notes: string[] = [];
      if (hasShang) notes.push('局见伤官，须印制伤或财通关以护官');
      if (hasSha) notes.push('兼见七杀，宜去留清纯免官杀混杂');
      if (mClashed) notes.push('月令提纲逢冲，官星根基受动');
      const good = hasCai || hasYin ? '原局见财印辅官，贵气较清。' : '';
      return {
        id: 'zhengguan',
        name: isZaQi ? '正官格（杂气财官）' : '正官格',
        nameEn: isZaQi ? 'Direct Officer (Mixed-Qi)' : 'Direct Officer',
        group: 'regular',
        groupLabel: '月令正格',
        groupLabelEn: 'Regular Structure',
        classicalTag: '内十八格',
        classicalTagEn: 'Inner 18',
        status,
        basis,
        summary: '正官主秩序、权柄、规范与声誉；以纯一清贵、无刑冲克破为上。',
        xiJi: `${good}${strong ? '身强喜财生官，稳步进取；' : weak ? '身弱喜印化官生身（「逢官看印」）；' : '中和喜财印两扶、官星清纯；'}忌伤官见官、官杀混杂、贪合忘官。`,
        caution: notes.length ? notes.join('；') + '。' : undefined,
        docTitle: isZaQi ? '《渊海子平》内十八格·杂气财官格' : '《渊海子平》内十八格·正官格',
        docHref: isZaQi ? `${YH_BASE}/004内十八格《杂气财官格》` : `${YH_BASE}/003内十八格《正官格》`,
        guideHref: GUIDE_ORIGIN,
      };
    }

    case 'qiSha': {
      const ways: string[] = [];
      if (hasShi) ways.push('食神制杀');
      if (hasYin || hasXiao) ways.push('杀印相生');
      if (hasShang && !hasShi) ways.push('伤官驾杀');
      const notes: string[] = [];
      if (hasShi && hasXiao) notes.push('食神制杀兼见偏印，防枭神夺食破格');
      if (hasGuan) notes.push('兼见正官，防官杀混杂');
      if (weak && hasCai && !hasYin) notes.push('身弱杀旺再见财，须防「财引鬼盗气」');
      return {
        id: 'qisha',
        name: '七杀格（月上偏官）',
        nameEn: 'Seven Killings (Indirect Officer)',
        group: 'regular',
        groupLabel: '月令正格',
        groupLabelEn: 'Regular Structure',
        classicalTag: '内十八格',
        classicalTagEn: 'Inner 18',
        status,
        basis,
        summary: '七杀主魄力、威权、决断与攻坚；有制化则为权柄，无制化则压力偏重。',
        xiJi: `${ways.length ? `原局见「${ways.join(' / ')}」之象。` : ''}${weak ? '身弱杀旺宜印星化杀生身；' : '身强杀旺宜食神制杀或阳刃驾杀，杀浅反喜财滋弱杀；'}忌制伏太过、枭神夺食。`,
        caution: notes.length ? notes.join('；') + '。' : undefined,
        docTitle: '《渊海子平》内十八格·月上偏官格',
        docHref: `${YH_BASE}/000内十八格《月上偏官格》`,
        guideHref: GUIDE_ORIGIN,
      };
    }

    case 'zhengCai': {
      const notes: string[] = [];
      if (hasBiJie && !hasGuan && !hasSha) notes.push('比劫透显而缺官星护财，防分夺');
      if (weak && (hasGuan || hasSha)) notes.push('身弱财旺兼见官杀，宜印比助身');
      if (mClashed) notes.push('月令财宫逢冲，须防财源波动');
      return {
        id: 'zhengcai',
        name: isZaQi ? '正财格（杂气财官）' : '正财格',
        nameEn: isZaQi ? 'Direct Wealth (Mixed-Qi)' : 'Direct Wealth',
        group: 'regular',
        groupLabel: '月令正格',
        groupLabelEn: 'Regular Structure',
        classicalTag: isZaQi ? '内十八格' : undefined,
        classicalTagEn: isZaQi ? 'Inner 18' : undefined,
        status,
        basis,
        summary: '正财主务实稳健、实业资产与持家理财；贵在身能任财、财通门户。',
        xiJi: `${strong ? '身强喜食伤生财或财旺生官；' : weak ? '身弱喜印比扶身（尤喜先财后印、财印不相碍）；' : '身财两停喜稳健护财；'}忌比劫直夺、财旺身衰再逢七杀。`,
        caution: notes.length ? notes.join('；') + '。' : undefined,
        docTitle: '《三命通会》论正财',
        docHref: `${SM_BASE}/124卷%20六·论正财`,
        guideHref: GUIDE_ORIGIN,
      };
    }

    case 'pianCai': {
      const notes: string[] = [];
      if (hasBiJie && !hasGuan && !hasSha) notes.push('偏财为众人之财，比劫显而少官护，易起钱财分争');
      if (mClashed) notes.push('月支偏财逢冲，宜防资金大起大落');
      return {
        id: 'piancai',
        name: '偏财格',
        nameEn: 'Indirect Wealth',
        group: 'regular',
        groupLabel: '月令正格',
        groupLabelEn: 'Regular Structure',
        status,
        basis,
        summary: '偏财主慷慨通权、商业筹划与流动大财；重格局气度与机遇把握。',
        xiJi: `${strong ? '身强财旺最喜官星护财制劫，或食伤源源生财；' : '身弱喜印比扶身任财；'}忌干支比劫成群分夺、刑冲破财。`,
        caution: notes.length ? notes.join('；') + '。' : undefined,
        docTitle: '《三命通会》论偏财',
        docHref: `${SM_BASE}/129卷%20六·论偏财`,
        guideHref: GUIDE_ORIGIN,
      };
    }

    case 'zhengYin': {
      const notes: string[] = [];
      if (weak && hasCai) notes.push('身弱用印见财星，须防「贪财坏印」');
      if (strong && !hasCai && !hasShi && !hasShang) notes.push('身旺印重少财泄，宜以财损印或食伤吐秀');
      return {
        id: 'zhengyin',
        name: isZaQi ? '正印格（杂气印绶）' : '正印格',
        nameEn: isZaQi ? 'Direct Resource (Mixed-Qi)' : 'Direct Resource',
        group: 'regular',
        groupLabel: '月令正格',
        groupLabelEn: 'Regular Structure',
        classicalTag: '内十八格',
        classicalTagEn: 'Inner 18',
        status,
        basis,
        summary: '正印主文华、师长荫庇、信誉学养与仁厚之风；重官印相生、清雅有源。',
        xiJi: `${strong ? '身旺印多反喜财星损印或食伤泄秀；' : '身略弱最喜官印相生、杀印相生（「逢印看官」）；'}忌身弱贪财坏印、印逢死绝冲破。`,
        caution: notes.length ? notes.join('；') + '。' : undefined,
        docTitle: isZaQi ? '《渊海子平》内十八格·杂气印绶格' : '《渊海子平》内十八格·印绶格',
        docHref: isZaQi ? `${YH_BASE}/006内十八格《杂气印绶格》` : `${YH_BASE}/005内十八格《印绶格》`,
        guideHref: GUIDE_ORIGIN,
      };
    }

    case 'pianYin': {
      const notes: string[] = [];
      if (hasShi && !hasCai) notes.push('偏印与食神并见且少财解救，防「枭神夺食」');
      return {
        id: 'pianyin',
        name: isZaQi ? '偏印格（杂气枭印）' : '偏印格（枭神格）',
        nameEn: 'Indirect Resource (Owl)',
        group: 'regular',
        groupLabel: '月令正格',
        groupLabelEn: 'Regular Structure',
        classicalTag: '内十八格',
        classicalTagEn: 'Inner 18',
        status,
        basis,
        summary: '偏印主敏锐直觉、专精偏业、策划研学与独创之力；性偏内敛清奇。',
        xiJi: '身旺宜「弃印就财」以财制偏印；身弱见杀亦可化杀生身；最忌无财制枭而克夺食神。',
        caution: notes.length ? notes.join('；') + '。' : undefined,
        docTitle: '《三命通会》论倒食',
        docHref: `${SM_BASE}/138卷%20六·论倒食`,
        guideHref: GUIDE_ORIGIN,
      };
    }

    case 'shiShen': {
      const notes: string[] = [];
      if (hasXiao && !hasCai) notes.push('局见偏印且少财护食，须防「枭印夺食」');
      const good = hasCai
        ? '原局成「食神生财」之象，秀气有归。'
        : hasSha
          ? '原局见「食神制杀」之机，威德兼备。'
          : '';
      return {
        id: 'shishen',
        name: '食神格',
        nameEn: 'Eating God',
        group: 'regular',
        groupLabel: '月令正格',
        groupLabelEn: 'Regular Structure',
        status,
        basis,
        summary: '食神乃寿星爵星，主温厚宽弘、审美才艺、口福与稳健创造力。',
        xiJi: `${good}${weak ? '身弱食重宜比禄助身（防重印夺食）；' : '身食俱旺最喜透财护食生富，或制杀取贵；'}忌偏印夺食、食多变伤、逢空入墓。`,
        caution: notes.length ? notes.join('；') + '。' : undefined,
        docTitle: '《三命通会》论食神',
        docHref: `${SM_BASE}/142卷%20六·论食神`,
        guideHref: GUIDE_ORIGIN,
      };
    }

    case 'shangGuan':
    default: {
      const isJinShui = ctx.dmEl === 'metalElement' && ['亥', '子'].includes(ctx.branches[1]);
      const notes: string[] = [];
      if (hasGuan && !isJinShui && !hasCai && !hasYin) {
        notes.push('伤官见官而无财通关或印制伤，易招口舌波折');
      }
      if (hasCai && hasYin) {
        notes.push('财印并见，须防财印交战相碍');
      }
      let subTag = '';
      let docHref = `${SM_BASE}/141卷%20六·论伤官`;
      let docTitle = '《三命通会》论伤官';
      if (strong && hasCai) {
        subTag = '（伤官生财）';
        docHref = `${YH_BASE}/037外十八格《伤官生财格》`;
        docTitle = '《渊海子平》外十八格·伤官生财格';
      } else if (weak && (hasYin || hasXiao)) {
        subTag = '（伤官佩印）';
      } else if (hasSha) {
        subTag = '（伤官带杀）';
        docHref = `${YH_BASE}/038外十八格《伤官带杀格》`;
        docTitle = '《渊海子平》外十八格·伤官带杀格';
      }
      return {
        id: 'shangguan',
        name: `伤官格${subTag}`,
        nameEn: 'Hurting Officer',
        group: 'regular',
        groupLabel: '月令正格',
        groupLabelEn: 'Regular Structure',
        classicalTag: '外十八格',
        classicalTagEn: 'Outer 18',
        status,
        basis,
        summary: '伤官主才华锋芒、表达创新与突破常规；用得其宜则清奇出众。',
        xiJi: `${isJinShui ? '金水伤官寒令调候为急，反喜见火官暖局；' : ''}${strong ? '身旺宜「伤官生财」以才生富；' : '身弱宜「伤官佩印」制伤扶身；'}火土、土金伤官尤忌无解见正官。`,
        caution: notes.length ? notes.join('；') + '。' : undefined,
        docTitle,
        docHref,
        guideHref: GUIDE_ORIGIN,
      };
    }
  }
}

/** 4. 检测建禄格 / 月刃格 & 5. 月令八格 */
function detectMonthlyCore(ctx: ChartCtx): { primary: GejuEntry; secondary?: GejuEntry } {
  const mBrKey = ctx.m.branchKey;
  const mBrChar = ctx.branches[1];
  const hidden = earthlyBranches[mBrKey].hiddenStems;
  const exposedStemKeys: HeavenlyStemKey[] = [ctx.y.stemKey, ctx.m.stemKey, ctx.h.stemKey];
  const exposedLabels = ['年干', '月干', '时干'];

  const isPeer = (g: TenGodKey) => g === 'biJian' || g === 'jieCai';

  // 先检查是否为建禄格
  if (LU_BRANCH[ctx.dmKey] === mBrKey) {
    let sec: GejuEntry | undefined;
    for (let i = 1; i < hidden.length; i++) {
      const hs = hidden[i];
      const g = getTenGodKey(ctx.dmKey, hs.stem, false);
      if (isPeer(g)) continue;
      const expIdx = exposedStemKeys.indexOf(hs.stem);
      if (expIdx >= 0) {
        sec = buildRegularEntry(
          ctx,
          g,
          `建禄月支${mBrChar}中藏干${STEM_CH[hs.stem]}透于${exposedLabels[expIdx]}，可作兼格取用参考。`,
          '兼格',
        );
        break;
      }
    }
    const primary: GejuEntry = {
      id: 'jianlu',
      name: '建禄格',
      nameEn: 'Established Prosperity (Jianlu)',
      group: 'luren',
      groupLabel: '月令禄刃',
      groupLabelEn: 'Prosperity / Blade',
      status: '成格',
      basis: `${ctx.dmChar}日生于${mBrChar}月，月令为日主临官禄地（比肩不入八格），立建禄格，另观财官食伤印取用。`,
      summary: '建禄格根基稳固、自立自强；不入月令八格，重四柱财官食伤透出是否有情。',
      xiJi:
        ctx.chart.fiveElements.strengthKey === 'weak'
          ? '虽坐月禄而全局克泄偏重转弱，喜印比助身固禄。'
          : '禄旺身强，喜见官星护财、财星透旺或食伤泄秀；忌比劫成群无制、月禄逢冲。',
      caution: isMonthBranchClashed(ctx) ? '月令禄地逢冲，须防根基动荡与早年变动。' : undefined,
      docTitle: '《子平真诠》论建禄月劫',
      docHref: `${ZP_BASE}/043第45章%20论建禄月劫`,
      guideHref: GUIDE_GEJU,
    };
    return { primary, secondary: sec };
  }

  // 检查阳刃月令（甲卯、庚酉、壬子为纯月刃；丙戊生午月若不透伤/印亦论月刃）
  if (PURE_YANG_REN_BRANCH[ctx.dmKey] === mBrKey) {
    const primary: GejuEntry = {
      id: 'yueren',
      name: '月刃格（阳刃格）',
      nameEn: 'Monthly Blade (Yang Blade)',
      group: 'luren',
      groupLabel: '月令禄刃',
      groupLabelEn: 'Prosperity / Blade',
      status: '成格',
      basis: `${ctx.dmChar}阳干生于${mBrChar}月帝旺刃地（劫财不入八格），气势刚烈，立月刃格。`,
      summary: '阳刃气魄刚毅、果敢凌厉；《子平真诠》以「刃喜官杀制伏，忌无制逞凶」为要诀。',
      xiJi:
        ctx.chart.fiveElements.strengthKey === 'weak'
          ? '满盘财官食伤而日主反弱，宜印绶扶身。'
          : '身旺刃强最喜官杀制刃（「刃杀两显」或「官刃相济」），次取食伤泄秀；忌刃重逢冲、比劫再旺无制。',
      caution: isMonthBranchClashed(ctx) ? '月令阳刃逢冲，须防急躁刚折与突发波折。' : undefined,
      docTitle: '《子平真诠》论阳刃',
      docHref: `${ZP_BASE}/041第43章%20论阳刃`,
      guideHref: GUIDE_GEJU,
    };
    return { primary };
  }

  if (SEMI_YANG_REN_BRANCH[ctx.dmKey] === mBrKey) {
    const altStem: HeavenlyStemKey = ctx.dmKey === 'bingHeavenly' ? 'jiHeavenly' : 'dingHeavenly';
    const altIdx = exposedStemKeys.indexOf(altStem);
    if (altIdx < 0) {
      const primary: GejuEntry = {
        id: 'yueren',
        name: '月刃格（阳刃格）',
        nameEn: 'Monthly Blade (Yang Blade)',
        group: 'luren',
        groupLabel: '月令禄刃',
        groupLabelEn: 'Prosperity / Blade',
        status: '成格',
        basis: `${ctx.dmChar}日生于午月帝旺刃地，且午中所藏${STEM_CH[altStem]}未透干，按月刃格论。`,
        summary: '午月阳刃气盛，主干劲足、掌控欲强；须见官杀制伏或食伤泄秀方成器局。',
        xiJi: '身强喜官杀制刃或食伤生财；忌羊刃重逢冲刑、无制逞强。',
        docTitle: '《子平真诠》论阳刃',
        docHref: `${ZP_BASE}/041第43章%20论阳刃`,
        guideHref: GUIDE_GEJU,
      };
      return { primary };
    }
  }

  // 常规月令八格取格法：本气透 > 中余气透（并透取贴近有力者，另者作兼格）> 皆不透取月令首个非比劫藏干
  const mainHidden = hidden[0];
  const mainGod = getTenGodKey(ctx.dmKey, mainHidden.stem, false);

  // 1) 本气透干（且非比劫）
  if (!isPeer(mainGod)) {
    const expIdx = exposedStemKeys.indexOf(mainHidden.stem);
    if (expIdx >= 0) {
      const primary = buildRegularEntry(
        ctx,
        mainGod,
        `月支${mBrChar}本气${STEM_CH[mainHidden.stem]}透于${exposedLabels[expIdx]}（本气透干优先级最高）。`,
      );
      let secondary: GejuEntry | undefined;
      for (let i = 1; i < hidden.length; i++) {
        const hs = hidden[i];
        const g = getTenGodKey(ctx.dmKey, hs.stem, false);
        if (isPeer(g)) continue;
        const sIdx = exposedStemKeys.indexOf(hs.stem);
        if (sIdx >= 0) {
          secondary = buildRegularEntry(
            ctx,
            g,
            `月支${mBrChar}藏干${STEM_CH[hs.stem]}并透于${exposedLabels[sIdx]}，作兼格同参。`,
            '兼格',
          );
          break;
        }
      }
      return { primary, secondary };
    }
  }

  // 2) 中气 / 余气透干（排除比劫）
  const exposedOthers: Array<{ stem: HeavenlyStemKey; god: TenGodKey; posIdx: number; weight: number }> = [];
  for (let i = 1; i < hidden.length; i++) {
    const hs = hidden[i];
    const g = getTenGodKey(ctx.dmKey, hs.stem, false);
    if (isPeer(g)) continue;
    const order = [1, 2, 0];
    const foundPos = order.find((idx) => exposedStemKeys[idx] === hs.stem);
    if (foundPos !== undefined) {
      exposedOthers.push({ stem: hs.stem, god: g, posIdx: foundPos, weight: hs.weight });
    }
  }

  if (exposedOthers.length > 0) {
    exposedOthers.sort((a, b) => {
      const closeA = a.posIdx === 1 || a.posIdx === 2 ? 1 : 0;
      const closeB = b.posIdx === 1 || b.posIdx === 2 ? 1 : 0;
      if (closeB !== closeA) return closeB - closeA;
      return b.weight - a.weight;
    });
    const pick = exposedOthers[0];
    const primary = buildRegularEntry(
      ctx,
      pick.god,
      `月支${mBrChar}本气未透（或属比劫），所藏${STEM_CH[pick.stem]}透于${exposedLabels[pick.posIdx]}，依透干取格。`,
    );
    const secondary =
      exposedOthers.length > 1
        ? buildRegularEntry(
            ctx,
            exposedOthers[1].god,
            `月支${mBrChar}另藏${STEM_CH[exposedOthers[1].stem]}同透于${exposedLabels[exposedOthers[1].posIdx]}，作兼格参考。`,
            '兼格',
          )
        : undefined;
    return { primary, secondary };
  }

  // 3) 皆不透干：取月支首个非比劫藏干
  const fallback = hidden.find((hs) => !isPeer(getTenGodKey(ctx.dmKey, hs.stem, false))) ?? hidden[0];
  const fbGod = getTenGodKey(ctx.dmKey, fallback.stem, false);
  const isMain = fallback.stem === mainHidden.stem;
  const primary = buildRegularEntry(
    ctx,
    fbGod,
    isMain
      ? `月支${mBrChar}藏干皆未透出，依提纲本气${STEM_CH[fallback.stem]}立格。`
      : `月支${mBrChar}本气为比劫且藏干皆未透出，依月令可用藏干${STEM_CH[fallback.stem]}定格。`,
  );
  return { primary };
}

/** 检测《渊海子平》内十八格（主格之外的古典特殊内格） */
function detectInner18(ctx: ChartCtx, primary: GejuEntry): GejuEntry[] {
  const hits: GejuEntry[] = [];
  const [yBr, mBr, dBr, hBr] = ctx.branches;
  const [yGz, mGz, dGz, hGz] = ctx.gzs;
  const dm = ctx.dmChar;

  // 3. 时上偏财格（仅时柱见一位偏财，年月日均不见正偏财）
  const hourHasPianCai = ctx.h.tenGodKey === 'pianCai' || ctx.branchMainGods[3] === 'pianCai';
  const ymdHasWealth = [ctx.y, ctx.m, ctx.d].some((p, i) => {
    if (i < 2 && (p.tenGodKey === 'zhengCai' || p.tenGodKey === 'pianCai')) return true;
    return earthlyBranches[p.branchKey].hiddenStems.some((hs) => {
      const g = getTenGodKey(ctx.dmKey, hs.stem, false);
      return hs.weight >= 50 && (g === 'zhengCai' || g === 'pianCai');
    });
  });
  if (hourHasPianCai && !ymdHasWealth) {
    hits.push({
      id: 'in_shishang_piancai',
      name: '时上偏财格',
      nameEn: 'Single Indirect Wealth on Hour',
      group: 'inner18',
      groupLabel: '内十八格',
      groupLabelEn: 'Inner 18',
      status: '成格',
      basis: `时柱${hGz}独见一位偏财，年月日三柱均不重见财星，合「时上偏财只要一位」之格。`,
      summary: '偏财归时而清纯不杂，主白手兴家、中晚年财源渐厚。',
      xiJi: '喜日主健旺、财旺运发福；最怕比劫成群夺财及刑冲破时支。',
      docTitle: '《渊海子平》内十八格·时上偏财格',
      docHref: `${YH_BASE}/001内十八格《时上偏财格》`,
      guideHref: GUIDE_ORIGIN,
    });
  }

  // 4. 时上一位贵格（仅时柱见一位七杀，年月日皆不见官杀；专旺局会方成局时不把化局墓支误作时杀）
  const hourHasSha =
    ctx.h.tenGodKey === 'qiSha' ||
    (primary.group !== 'zhuanwang' && ctx.branchMainGods[3] === 'qiSha');
  const ymdHasGuanSha = [ctx.y, ctx.m, ctx.d].some((p, i) => {
    if (i < 2 && (p.tenGodKey === 'zhengGuan' || p.tenGodKey === 'qiSha')) return true;
    return earthlyBranches[p.branchKey].hiddenStems.some((hs) => {
      const g = getTenGodKey(ctx.dmKey, hs.stem, false);
      return hs.weight >= 50 && (g === 'zhengGuan' || g === 'qiSha');
    });
  });
  if (hourHasSha && !ymdHasGuanSha) {
    hits.push({
      id: 'in_shishang_yiweigui',
      name: '时上一位贵格',
      nameEn: 'Single Noble Star (Seven Killings) on Hour',
      group: 'inner18',
      groupLabel: '内十八格',
      groupLabelEn: 'Inner 18',
      status: '成格',
      basis: `时柱${hGz}独见一位七杀，年月日皆无官杀混杂，合「时上一位贵」古格。`,
      summary: '偏官归时清纯专一，主刚毅有胆识、晚运或中后期显权扬名。',
      xiJi: '喜日主自旺、原局有食伤制杀或印化杀；若身弱杀无制反增劳苦波折。',
      docTitle: '《渊海子平》内十八格·时上一位贵',
      docHref: `${YH_BASE}/002内十八格《时上一位贵》`,
      guideHref: GUIDE_ORIGIN,
    });
  }

  // 5. 飞天禄马格（庚子、壬子、辛亥、癸亥四日，冬月或重见子/亥暗冲午/巳官禄，忌明官与羁绊）
  if (['庚子', '壬子', '辛亥', '癸亥'].includes(dGz)) {
    const isZi = dBr === '子';
    const targetBr = isZi ? '子' : '亥';
    const targetCount = countIn(ctx.branches, targetBr);
    const fillBad = isZi ? ['午', '丙', '丁'] : ['巳', '午', '丙', '丁'];
    const extraBad = dGz === '壬子' || dGz === '癸亥' ? ['戊', '己'] : [];
    const filled = hasAny(ctx.branches, fillBad) || hasAny(ctx.stems, [...fillBad, ...extraBad]);
    if (targetCount >= 2 && !filled) {
      const bindChar = isZi ? '丑' : '寅';
      const hasBind = ctx.branches.includes(bindChar);
      hits.push({
        id: 'in_feitian_luma',
        name: '飞天禄马格',
        nameEn: 'Flying Heaven Prosperity & Horse',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: hasBind ? '参考' : '成格',
        basis: `${dGz}日柱，四支见 ${targetCount} 个「${targetBr}」以重${targetBr}暗冲${isZi ? '午' : '巳'}中官禄，且无明官煞填实。`,
        summary: '《渊海子平》经典暗冲格，借水旺冲出对宫火土官星，主机敏通达、不循常格而成事。',
        xiJi: `喜柱中有字暗合所冲之宫（留住禄马），喜伤食与本旺运；忌官杀填实及「${bindChar}」字羁绊。`,
        caution: `${hasBind ? `原局见「${bindChar}」合绊「${targetBr}」，冲力减分。` : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》内十八格·飞天禄马格',
        docHref: `${YH_BASE}/016内十八格《飞天禄马格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 6. 倒冲格（丙午日多午冲子官、丁巳日多巳冲亥官，无明水官杀填实）
  if (dGz === '丙午' || dGz === '丁巳') {
    const isWu = dGz === '丙午';
    const keyBr = isWu ? '午' : '巳';
    const cnt = countIn(ctx.branches, keyBr);
    const filled = hasAny(ctx.branches, ['子', '亥']) || hasAny(ctx.stems, ['壬', '癸']);
    if (cnt >= 2 && !filled) {
      const bind = isWu ? ['未'] : ['申', '辰'];
      const hasBind = hasAny(ctx.branches, bind);
      hits.push({
        id: 'in_daochong',
        name: '倒冲格',
        nameEn: 'Inverted Clash Structure',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: hasBind ? '参考' : '成格',
        basis: `${dGz}日柱，四支聚 ${cnt} 个「${keyBr}」倒冲对宫${isWu ? '子中癸水' : '亥中壬水'}官星，且无壬癸亥子填实。`,
        summary: '夏火纯阳倒冲水宫官星，取飞天禄马反象，主志气高远、火明木秀。',
        xiJi: `喜一字合住所冲官禄；忌壬癸亥子官杀填实，亦忌「${bind.join('/')}」贪合羁绊。`,
        caution: `${hasBind ? `原局见「${bind.filter((b) => ctx.branches.includes(b)).join('、')}」羁绊，减分。` : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》内十八格·倒冲格',
        docHref: `${YH_BASE}/024内十八格《倒冲格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 7. 六乙鼠贵格（含乙巳鼠贵格）：乙日丙子时，四柱无明金官杀
  if (dm === '乙' && hGz === '丙子') {
    const hasMetalOfficer = hasAny(ctx.stems, ['庚', '辛']) || hasAny(ctx.branches, ['申', '酉']);
    if (!hasMetalOfficer) {
      const hasObstacle = hasAny(ctx.branches, ['午', '丑']);
      const isYiSi = dGz === '乙巳';
      hits.push({
        id: 'in_liuyi_shugui',
        name: isYiSi ? '乙巳鼠贵格（六乙鼠贵）' : '六乙鼠贵格',
        nameEn: isYiSi ? 'Yi-Si Rat Nobility' : 'Six-Yi Rat Nobility',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: hasObstacle ? '参考' : '成格',
        basis: `${dGz}日逢丙子时，子为乙之天乙贵人，丙禄暗合申中庚官，且全盘无庚辛申酉明官杀。`,
        summary: '「阴木独遇子时，为六乙鼠贵之地」，以贵神暗邀官气，主清秀聪敏。',
        xiJi: '喜身旺及水木印比乡，子字多聚亦美；忌庚辛申酉明官杀，怕午冲子、丑绊子。',
        caution: `${hasObstacle ? '原局见午冲或丑绊子位，聚贵之力减弱。' : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: isYiSi ? '《渊海子平》内十八格·乙巳鼠贵格' : '《渊海子平》内十八格·六乙鼠贵格',
        docHref: isYiSi ? `${YH_BASE}/013内十八格《乙巳鼠贵格》` : `${YH_BASE}/014内十八格《六乙鼠贵格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 8. 合禄格（六戊日庚申时 / 又格：六癸日庚申时）
  if ((dm === '戊' || dm === '癸') && hGz === '庚申') {
    const isWu = dm === '戊';
    const officerFilled = isWu
      ? hasAny(ctx.stems, ['甲', '乙']) || hasAny(ctx.branches, ['寅', '卯'])
      : hasAny(ctx.stems, ['戊', '己']) || ctx.branches.includes('巳');
    if (!officerFilled) {
      const hurt = isWu
        ? ctx.stems.includes('丙') || ctx.branches.includes('巳')
        : ctx.stems.includes('丙') || ctx.branches.includes('寅');
      hits.push({
        id: 'in_helu',
        name: isWu ? '合禄格（专食合禄）' : '合禄格（专印合禄）',
        nameEn: 'Combined Prosperity (Helu)',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: hurt ? '参考' : '成格',
        basis: isWu
          ? `${dGz}日逢庚申时，以申暗合卯中乙木为戊官，柱无甲乙寅卯明官杀。`
          : `${dGz}日逢庚申时，以申暗合巳中戊土为癸官，柱无戊己巳明官杀。`,
        summary: isWu
          ? '戊日庚申专食合禄，食神旺而暗合官星，主文采清高、秋冬生尤佳。'
          : '癸日庚申专印合禄，金水澄澈暗合官星，主清贵有声名。',
        xiJi: isWu
          ? '喜秋冬金水乡与财旺地；忌甲乙寅卯填实及丙巳克伤庚申。'
          : '喜秋冬金水旺乡；忌戊己巳填实及丙寅刑冲伤申。',
        caution: `${hurt ? '原局见克伤庚申之字，格局减分。' : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: isWu ? '《渊海子平》内十八格·合禄格' : '《渊海子平》内十八格·合禄格又格',
        docHref: isWu ? `${YH_BASE}/007内十八格《合禄格》` : `${YH_BASE}/008内十八格《合禄格又格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 9. 子遥巳格（甲子日甲子时，无庚辛申酉明官杀）
  if (dGz === '甲子' && hGz === '甲子') {
    const filled = hasAny(ctx.stems, ['庚', '辛']) || hasAny(ctx.branches, ['申', '酉']);
    if (!filled) {
      const obstacle = hasAny(ctx.branches, ['丑', '午']);
      hits.push({
        id: 'in_zi_yaosi',
        name: '子遥巳格',
        nameEn: 'Zi Beckoning Si Structure',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: obstacle ? '参考' : '成格',
        basis: '甲子日逢甲子时（二甲子），古法取子中癸遥合巳中戊、动丙合酉辛为甲木官星，柱无庚辛申酉填实。',
        summary: '双甲子相叠、水木清润，古称「子遥巳禄」，行官旺木旺乡多显达。',
        xiJi: '喜身旺及官印乡；忌庚辛申酉官杀显露，怕丑绊子、午冲子。',
        caution: `${obstacle ? '柱见丑绊或午冲，遥合之力受损。' : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》内十八格·子遥巳格',
        docHref: `${YH_BASE}/022内十八格《子遥巳格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 10. 丑遥巳格（辛丑/癸丑日，丑多遥合巳中丙戊为官）
  if ((dGz === '辛丑' || dGz === '癸丑') && countIn(ctx.branches, '丑') >= 2) {
    const isXin = dGz === '辛丑';
    const filled = isXin
      ? hasAny(ctx.stems, ['丙', '丁']) || hasAny(ctx.branches, ['巳', '午'])
      : hasAny(ctx.stems, ['戊', '己']) || hasAny(ctx.branches, ['巳', '午']);
    if (!filled) {
      const hasZi = ctx.branches.includes('子');
      hits.push({
        id: 'in_chou_yaosi',
        name: '丑遥巳格',
        nameEn: 'Chou Beckoning Si Structure',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: hasZi ? '参考' : '成格',
        basis: `${dGz}日柱，四支聚 ${countIn(ctx.branches, '丑')} 个「丑」遥合巳中${isXin ? '丙火' : '戊土'}官星，且无官杀巳午填实。`,
        summary: '丑库暗邀巳宫官星，主沉潜蓄势、得申酉一字引合更美。',
        xiJi: `喜申酉一字引动官禄；忌「子」字绊丑及${isXin ? '丙丁巳午' : '戊己巳午'}填实。`,
        caution: `${hasZi ? '柱中有子绊丑，遥合之力减弱。' : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》内十八格·丑遥巳格',
        docHref: `${YH_BASE}/023内十八格《丑遥巳格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 11. 壬骑龙背格（壬辰日多辰或寅，或壬寅日多辰）
  const chenCnt = countIn(ctx.branches, '辰');
  const yinCnt = countIn(ctx.branches, '寅');
  if ((dGz === '壬辰' && (chenCnt >= 2 || yinCnt >= 2)) || (dGz === '壬寅' && chenCnt >= 2)) {
    const richOrNoble = chenCnt >= yinCnt ? '辰多暗冲戌中丁戊财官，古称主贵' : '寅多聚木生财食，古称主富';
    const hasOfficer = hasAny(ctx.stems, ['戊', '己']) || ctx.branches.includes('戌');
    hits.push({
      id: 'in_renqi_longbei',
      name: '壬骑龙背格',
      nameEn: 'Ren Riding the Dragon Back',
      group: 'inner18',
      groupLabel: '内十八格',
      groupLabelEn: 'Inner 18',
      status: hasOfficer ? '参考' : '成格',
      basis: `${dGz}日柱，四支见 ${chenCnt} 辰、${yinCnt} 寅，合「壬骑龙背」之象（${richOrNoble}）。`,
      summary: '壬水乘辰龙之势，借辰冲戌库暗得丁财戊官，主气局弘阔、富贵可期。',
      xiJi: '辰多喜润下金水与财乡，寅多喜木火财地；忌戊己明官杀破格与戌来明冲。',
      caution: `${hasOfficer ? '局见戊己官杀或戌字明冲，古法视作减分。' : ''}${ZP_ZAGE_CAUTION}`,
      docTitle: '《渊海子平》内十八格·壬骑龙背格',
      docHref: `${YH_BASE}/020内十八格《壬骑龙背格》`,
      guideHref: GUIDE_ORIGIN,
    });
  }

  // 12. 井栏叉格（庚申/庚子/庚辰日，四支申子辰全，非丙子时、非庚申归禄，无明火）
  if (
    ['庚申', '庚子', '庚辰'].includes(dGz) &&
    hasAll(ctx.branches, ['申', '子', '辰']) &&
    hGz !== '丙子' &&
    hGz !== '庚申'
  ) {
    const hasFire = hasAny(ctx.stems, ['丙', '丁']) || hasAny(ctx.branches, ['巳', '午']);
    if (!hasFire) {
      hits.push({
        id: 'in_jinglancha',
        name: '井栏叉格',
        nameEn: 'Well-Railing Fork Structure',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: '成格',
        basis: `${dGz}日柱且四支全备「申子辰」润下水局，暗冲寅午戌火官，柱中无丙丁巳午填实。`,
        summary: '庚金全逢申子辰伤官水局，金白水清而暗冲官星，主聪敏威严、富贵清奇。',
        xiJi: '运喜东方木财地或北方水旺乡；忌丙丁巳午火官填实与寅午戌冲破。',
        caution: ZP_ZAGE_CAUTION,
        docTitle: '《渊海子平》内十八格·井栏叉格',
        docHref: `${YH_BASE}/015内十八格《井栏叉格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 13. 归禄格（日禄归时格：七日甲寅、丁午、戊巳、己午、庚申、壬亥、癸子，四柱无官杀）
  const guiluValid =
    LU_BRANCH[ctx.dmKey] === ctx.h.branchKey &&
    !(dm === '乙' && hGz === '己卯') &&
    !(dm === '丙' && hGz === '癸巳') &&
    !(dm === '辛' && hGz === '丁酉');
  if (guiluValid && !hasOvertOfficerOrKillings(ctx)) {
    const clashHour = ctx.branches.slice(0, 3).includes(CLASH_PAIRS[hBr]);
    const hourVoid = ctx.chart.kongWang.day.includes(hBr);
    hits.push({
      id: 'in_guilu',
      name: '归禄格（日禄归时）',
      nameEn: 'Return to Prosperity on Hour (Guilu)',
      group: 'inner18',
      groupLabel: '内十八格',
      groupLabelEn: 'Inner 18',
      status: clashHour || hourVoid ? '参考' : '成格',
      basis: `${dm}日之禄「${hBr}」归于时支${hGz}，且四柱不见明官杀，合「日禄归时没官星，号青云得路」。`,
      summary: '日主临官之禄坐落时宫，主根基有归、晚运安稳而渐入佳境。',
      xiJi: '喜身旺、印生、月透财星或食伤吐秀；忌官杀克破、时禄逢冲或落空亡。',
      caution: clashHour
        ? '时支禄位受冲，归禄之力减损。'
        : hourVoid
          ? '时禄落日柱空亡，宜看岁运填实。'
          : undefined,
      docTitle: '《渊海子平》内十八格·归禄格',
      docHref: `${YH_BASE}/009内十八格《归禄格》`,
      guideHref: GUIDE_ORIGIN,
    });
  }

  // 14. 六阴朝阳格（六辛日戊子时，无丙巳填实）
  if (dm === '辛' && hGz === '戊子') {
    const filled = ctx.stems.includes('丙') || ctx.branches.includes('巳');
    if (!filled) {
      const obstacle = hasAny(ctx.branches, ['午', '丑']) || countIn(ctx.branches, '子') > 1;
      hits.push({
        id: 'in_liuyin_chaoyang',
        name: '六阴朝阳格',
        nameEn: 'Six Yin Facing the Sun',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: obstacle ? '参考' : '成格',
        basis: `${dGz}日逢戊子时，戊土印辛而暗引丙官朝阳，柱无丙巳填实。`,
        summary: '辛金逢戊子时，取阴金向阳引动丙火暖局之象，主清高名胜于财。',
        xiJi: '喜西方金旺乡、东北财伤次之；忌午冲子、丑绊子及丙巳官星填实，子支宜一位不宜重见。',
        caution: `${obstacle ? '局见午冲/丑绊或子字重见，减分。' : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》内十八格·六阴朝阳格',
        docHref: `${YH_BASE}/019内十八格《六阴朝阳格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 15. 刑合格（六癸日甲寅时，无戊己巳官杀填实）
  if (dm === '癸' && hGz === '甲寅') {
    const filled = hasAny(ctx.stems, ['戊', '己']) || ctx.branches.includes('巳');
    if (!filled) {
      const hurt = ctx.stems.includes('庚') || ctx.branches.includes('申');
      hits.push({
        id: 'in_xinghe',
        name: '刑合格',
        nameEn: 'Punishment-Combination Structure',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: hurt ? '参考' : '成格',
        basis: `${dGz}日逢甲寅时，古法取寅刑巳暗出戊土官星、丙火财星，且无戊己巳填实。`,
        summary: '水木伤官清秀之象，古称「刑合财官」，主才思清雅、名利双全。',
        xiJi: '喜水木顺行与财地；忌戊己巳填实及庚申金来冲克甲寅。',
        caution: `${hurt ? '局见庚或申冲克甲寅，减分。' : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》内十八格·刑合格',
        docHref: `${YH_BASE}/021内十八格《刑合格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 16. 拱禄格（五日五时：癸亥/癸丑、癸丑/癸亥拱子；丁巳/丁未、己未/己巳拱午；戊辰/戊午拱巳）
  const GONG_LU: Array<[string, string, string]> = [
    ['癸亥', '癸丑', '子'],
    ['癸丑', '癸亥', '子'],
    ['丁巳', '丁未', '午'],
    ['己未', '己巳', '午'],
    ['戊辰', '戊午', '巳'],
  ];
  for (const [dp, hp, arch] of GONG_LU) {
    if (dGz === dp && hGz === hp && !ctx.branches.includes(arch)) {
      const archClash = ctx.branches.includes(CLASH_PAIRS[arch]);
      hits.push({
        id: 'in_gonglu',
        name: '拱禄格',
        nameEn: 'Arching Prosperity (Gonglu)',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: archClash ? '参考' : '成格',
        basis: `${dGz}日逢${hGz}时，日时双干相同、地支虚拱日主临官禄位「${arch}」，且四支无「${arch}」填实。`,
        summary: '虚拱本禄、暗藏贵气，古称「拱禄拱贵，填实则凶」，最喜虚神清纯不破。',
        xiJi: `喜印比或财官得所、虚拱无伤；大忌「${arch}」填实及「${CLASH_PAIRS[arch]}」冲拱位、伤官破坏。`,
        caution: `${archClash ? `柱见「${CLASH_PAIRS[arch]}」冲克虚拱之「${arch}」，减分。` : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》内十八格·拱禄格',
        docHref: `${YH_BASE}/010内十八格《拱禄格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 17. 拱贵格（五日五时：甲申/甲戌拱酉；乙未/乙酉拱申；甲寅/甲子拱丑；戊申/戊午拱未；辛丑/辛卯拱寅）
  const GONG_GUI: Array<[string, string, string, string]> = [
    ['甲申', '甲戌', '酉', '正官'],
    ['乙未', '乙酉', '申', '正官'],
    ['甲寅', '甲子', '丑', '天乙贵人'],
    ['戊申', '戊午', '未', '天乙贵人'],
    ['辛丑', '辛卯', '寅', '天乙贵人'],
  ];
  for (const [dp, hp, arch, role] of GONG_GUI) {
    if (dGz === dp && hGz === hp && !ctx.branches.includes(arch)) {
      const archClash = ctx.branches.includes(CLASH_PAIRS[arch]);
      hits.push({
        id: 'in_gonggui',
        name: '拱贵格',
        nameEn: 'Arching Nobility (Gonggui)',
        group: 'inner18',
        groupLabel: '内十八格',
        groupLabelEn: 'Inner 18',
        status: archClash ? '参考' : '成格',
        basis: `${dGz}日逢${hGz}时，日时虚拱「${arch}」（${role}），且四支无「${arch}」填实。`,
        summary: '日时夹拱官星或天乙贵神，主暗得贵助、气度清奇。',
        xiJi: `喜身旺无冲、虚拱清纯；忌「${arch}」填实与「${CLASH_PAIRS[arch]}」冲破。`,
        caution: `${archClash ? `柱见「${CLASH_PAIRS[arch]}」冲拱位，减分。` : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》内十八格·拱贵格',
        docHref: `${YH_BASE}/011内十八格《拱贵格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  void primary;
  void yBr;
  void mBr;
  void yGz;
  void mGz;

  return hits;
}

/** 检测《渊海子平》外十八格（主格之外的古典外格） */
function detectOuter18(ctx: ChartCtx, primary: GejuEntry): GejuEntry[] {
  const hits: GejuEntry[] = [];
  const [yBr, mBr, dBr, hBr] = ctx.branches;
  const [, , dGz, hGz] = ctx.gzs;
  const dm = ctx.dmChar;

  // 1. 六壬趋艮格（六壬日甲寅时，或壬日多寅暗合亥禄，忌亥填实、申冲）
  if (dm === '壬' && (hGz === '甲寅' || (hBr === '寅' && countIn(ctx.branches, '寅') >= 2))) {
    const filled = ctx.branches.includes('亥');
    const clashed = ctx.branches.includes('申');
    if (!filled) {
      hits.push({
        id: 'out_liuren_qugen',
        name: '六壬趋艮格',
        nameEn: 'Six Ren Tending Toward Gen',
        group: 'outer18',
        groupLabel: '外十八格',
        groupLabelEn: 'Outer 18',
        status: clashed ? '参考' : '成格',
        basis: `${dGz}日逢${hGz}时（寅为艮宫），寅亥暗合引出壬水本禄，且四支无亥字填实。`,
        summary: '「明禄不如暗禄」，壬日寅时食神生财兼暗合本禄，主富足清贵。',
        xiJi: '喜身旺及木火财食运；忌亥字填实、官杀损身及申字冲破寅木。',
        caution: `${clashed ? '局见申冲寅木，趋艮之力减损。' : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》外十八格·六壬趋艮格',
        docHref: `${YH_BASE}/027外十八格《六壬趋艮格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 2. 六甲趋乾格（六甲日乙亥时，或甲日多亥暗合寅禄，忌寅填实、巳冲与官杀）
  if (dm === '甲' && (hGz === '乙亥' || (hBr === '亥' && countIn(ctx.branches, '亥') >= 2))) {
    const filled = ctx.branches.includes('寅') || hasAny(ctx.stems, ['庚', '辛']);
    const clashed = ctx.branches.includes('巳');
    if (!filled) {
      hits.push({
        id: 'out_liujia_quqian',
        name: '六甲趋乾格',
        nameEn: 'Six Jia Tending Toward Qian',
        group: 'outer18',
        groupLabel: '外十八格',
        groupLabelEn: 'Outer 18',
        status: clashed ? '参考' : '成格',
        basis: `${dGz}日逢${hGz}时（亥为乾天门），亥合寅暗出甲木本禄兼印星长生，无寅填实及明官杀。`,
        summary: '甲木得亥天门长生印地并暗合本禄，主文雅聪慧、清贵自持。',
        xiJi: '喜水木顺行；忌寅字填实、巳冲亥宫及财星破印。',
        caution: `${clashed ? '局见巳冲亥宫，格局受损。' : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》外十八格·六甲趋乾格',
        docHref: `${YH_BASE}/026外十八格《六甲趋干格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 3. 勾陈得位格（戊寅/戊辰/戊子/戊申/己卯/己亥/己未日，地支会亥卯未官局或申子辰财局，身有根气）
  if (['戊寅', '戊辰', '戊子', '戊申', '己卯', '己亥', '己未'].includes(dGz)) {
    const woodFrame = countAny(ctx.branches, ['亥', '卯', '未']) >= 2;
    const waterFrame = countAny(ctx.branches, ['申', '子', '辰']) >= 2;
    if ((woodFrame || waterFrame) && ctx.sameScore >= 38) {
      const which = woodFrame && waterFrame ? '财官两得' : woodFrame ? '亥卯未官局' : '申子辰财局';
      hits.push({
        id: 'out_gouchen_dewei',
        name: '勾陈得位格',
        nameEn: 'Gouchen Obtaining Its Seat',
        group: 'outer18',
        groupLabel: '外十八格',
        groupLabelEn: 'Outer 18',
        status: ctx.sameScore >= 46 ? '成格' : '参考',
        basis: `${dGz}日坐财官，且四支见${which}，日主戊己土有根堪任（同党 ${ctx.sameScore.toFixed(1)}%）。`,
        summary: '戊己土为中央勾陈，得财官旺地而身旺能任，主沉稳厚重、掌财权或公职。',
        xiJi: '喜身旺财官清纯、无伤官劫财；忌刑冲破害与七杀攻身太过。',
        docTitle: '《渊海子平》外十八格·勾陈得位格',
        docHref: `${YH_BASE}/033外十八格《勾陈得位格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 4. 玄武当权格（壬寅/壬午/壬戌/壬辰/癸巳/癸丑/癸未日，地支得寅午戌火财或辰戌丑未土官，身有根气）
  if (['壬寅', '壬午', '壬戌', '壬辰', '癸巳', '癸丑', '癸未'].includes(dGz)) {
    const fireFrame = countAny(ctx.branches, ['寅', '午', '戌']) >= 2 || hasAll(ctx.branches, ['巳', '午']);
    const earthFrame = countAny(ctx.branches, ['辰', '戌', '丑', '未']) >= 2;
    if ((fireFrame || earthFrame) && ctx.sameScore >= 38) {
      const which = fireFrame && earthFrame ? '水火既济兼财官' : fireFrame ? '火财旺地' : '土官旺地';
      hits.push({
        id: 'out_xuanwu_dangquan',
        name: '玄武当权格',
        nameEn: 'Xuanwu Holding Power',
        group: 'outer18',
        groupLabel: '外十八格',
        groupLabelEn: 'Outer 18',
        status: ctx.sameScore >= 46 ? '成格' : '参考',
        basis: `${dGz}日坐财官，且四支会聚${which}，日主壬癸水有依托（同党 ${ctx.sameScore.toFixed(1)}%）。`,
        summary: '壬癸水为北方玄武，得财官既济之势，主温和有智、威而不猛。',
        xiJi: '喜身旺金水相生、财官平衡；忌身弱冲破或火土过燥无金调济。',
        docTitle: '《渊海子平》外十八格·玄武当权格',
        docHref: `${YH_BASE}/034外十八格《玄武当权格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 10A. 日德格（五阳日：甲寅、丙辰、戊辰、庚辰、壬戌）
  if (['甲寅', '丙辰', '戊辰', '庚辰', '壬戌'].includes(dGz)) {
    hits.push({
      id: 'out_ride',
      name: '日德格',
      nameEn: 'Day Virtue (Ride)',
      group: 'outer18',
      groupLabel: '外十八格',
      groupLabelEn: 'Outer 18',
      status: '参考',
      basis: `日柱为「${dGz}」，属《渊海子平》《三命通会》五阳日德（甲寅、丙辰、戊辰、庚辰、壬戌）之一。`,
      summary: '古称「日德心善多稳厚，作事慈祥」，主逢凶有救、敦厚仁慈、具福德之气。',
      xiJi: '喜身旺及扶助之运，忌刑冲破害与衰运见魁罡冲克。',
      docTitle: '《三命通会》卷六·日德',
      docHref: `${SM_BASE}/097卷%20六·日德`,
      guideHref: GUIDE_ORIGIN,
    });
  }

  // 10B. 福德秀气格 / 日德秀气格（五阴干坐巳酉丑且四支全巳酉丑金局，或三乙全巳酉丑）
  const isYinStem = ['乙', '丁', '己', '辛', '癸'].includes(dm);
  if (isYinStem && ['巳', '酉', '丑'].includes(dBr) && hasAll(ctx.branches, ['巳', '酉', '丑'])) {
    const threeYi = dm === '乙' && countIn(ctx.stems, '乙') >= 3;
    hits.push({
      id: 'out_fude_xiuqi',
      name: threeYi ? '日德秀气格' : '福德秀气格',
      nameEn: threeYi ? 'Day Virtue & Refined Qi' : 'Blessed Virtue & Refined Qi',
      group: 'outer18',
      groupLabel: '外十八格',
      groupLabelEn: 'Outer 18',
      status: '成格',
      basis: `${dGz}阴干日坐金局且四支全备「巳酉丑」${threeYi ? '（更见三乙透干）' : ''}，合外十八格之${threeYi ? '日德秀气' : '福德秀气'}。`,
      summary: '阴干配巳酉丑三合金局，气势清秀纯粹，主聪明俊雅、各随日干喜忌成格。',
      xiJi:
        dm === '己'
          ? '己土以金局为食伤生财，喜行财运，忌丙丁寅午戌火破金局。'
          : dm === '乙'
            ? '乙木以金局为七杀，喜印绶化杀或火制杀，忌再露旺杀无制。'
            : dm === '癸'
              ? '癸水得金局为印，喜秋冬与官印乡，忌重火财伤金。'
              : '忌刑冲破害金局，须按日干与金局之十神生克取用。',
      docTitle: threeYi ? '《渊海子平》外十八格·日德秀气格' : '《渊海子平》外十八格·福德格',
      docHref: threeYi ? `${YH_BASE}/035外十八格《日德秀气格》` : `${YH_BASE}/036外十八格《福德格》`,
      guideHref: GUIDE_ORIGIN,
    });
  }

  // 13. 岁德格（岁德扶财格 / 岁德扶杀格）— 仅当年干透财或七杀且有气/有制时轻标作参考
  if (
    (ctx.y.tenGodKey === 'zhengCai' || ctx.y.tenGodKey === 'pianCai') &&
    ctx.sameScore >= 42 &&
    ctx.scores[ELEMENT_TO_PROP[ctx.wealthEl]] >= 20
  ) {
    hits.push({
      id: 'out_suide_fucai',
      name: '岁德扶财格',
      nameEn: 'Year Virtue Supporting Wealth',
      group: 'outer18',
      groupLabel: '外十八格',
      groupLabelEn: 'Outer 18',
      status: '参考',
      basis: `年干透「${ctx.stems[0]}」财星且财气有根、身能任财，合古法「岁德扶财」之象。`,
      summary: '年为祖业门户，年干财星有气，多主得祖荫家庭助力或早年家境基础较好。',
      xiJi: '喜身强任财、无劫夺冲破；若身弱财重反难承祖业。',
      docTitle: '《渊海子平》外十八格·岁德扶财格',
      docHref: `${YH_BASE}/039外十八格《岁德扶财格》`,
      guideHref: GUIDE_ORIGIN,
    });
  } else if (
    ctx.y.tenGodKey === 'qiSha' &&
    (hasOvertTenGod(ctx, ['shiShen', 'zhengYin', 'pianYin']) || ctx.sameScore >= 48)
  ) {
    hits.push({
      id: 'out_suide_fusha',
      name: '岁德扶杀格',
      nameEn: 'Year Virtue Supporting Killings',
      group: 'outer18',
      groupLabel: '外十八格',
      groupLabelEn: 'Outer 18',
      status: '参考',
      basis: `年干透「${ctx.stems[0]}」七杀且原局身旺或见食印制化，合「岁德扶杀」古格。`,
      summary: '年为君位祖宫，七杀有制化主祖上有威望或早年即能历练成器。',
      xiJi: '喜食神制杀、印星化杀与身旺运；忌身弱无制、官杀混杂。',
      docTitle: '《渊海子平》外十八格·岁德扶杀格',
      docHref: `${YH_BASE}/040外十八格《岁德扶杀格》`,
      guideHref: GUIDE_ORIGIN,
    });
  }

  // 14. 夹丘格（拱财：甲寅甲子拱丑、乙卯丁巳拱辰、甲午壬申拱未、癸酉癸亥拱戌，忌填实）
  const JIA_QIU: Array<[string, string, string]> = [
    ['甲寅', '甲子', '丑'],
    ['乙卯', '丁巳', '辰'],
    ['甲午', '壬申', '未'],
    ['癸酉', '癸亥', '戌'],
  ];
  for (const [dp, hp, arch] of JIA_QIU) {
    if (dGz === dp && hGz === hp && !ctx.branches.includes(arch)) {
      const clashed = ctx.branches.includes(CLASH_PAIRS[arch]);
      hits.push({
        id: 'out_jiaqiu',
        name: '夹丘格（拱财格）',
        nameEn: 'Flanking Hill (Arching Wealth)',
        group: 'outer18',
        groupLabel: '外十八格',
        groupLabelEn: 'Outer 18',
        status: clashed ? '参考' : '成格',
        basis: `${dGz}日逢${hGz}时，日时虚拱财库「${arch}」，且四支无「${arch}」填实。`,
        summary: '亦名「拱财格」，日时夹拱财库而不显露，主暗蓄财源、清贵自守。',
        xiJi: `喜日主健旺及财旺乡；忌「${arch}」填实、羁绊及「${CLASH_PAIRS[arch]}」冲破。`,
        caution: `${clashed ? `柱见「${CLASH_PAIRS[arch]}」冲拱库，减分。` : ''}${ZP_ZAGE_CAUTION}`,
        docTitle: '《渊海子平》外十八格·夹丘格',
        docHref: `${YH_BASE}/043外十八格《夹丘格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 15. 两干不杂格（四柱天干仅见两干且各占两位 2+2）
  const stemCounts = new Map<string, number>();
  ctx.stems.forEach((s) => stemCounts.set(s, (stemCounts.get(s) || 0) + 1));
  if (stemCounts.size === 2) {
    const vals = Array.from(stemCounts.values());
    if (vals[0] === 2 && vals[1] === 2) {
      const pairStr = Array.from(stemCounts.keys()).join('、');
      hits.push({
        id: 'out_lianggan_buza',
        name: '两干不杂格',
        nameEn: 'Two Stems Unmixed',
        group: 'outer18',
        groupLabel: '外十八格',
        groupLabelEn: 'Outer 18',
        status: '成格',
        basis: `四柱天干「${ctx.stems.join('')}」仅由「${pairStr}」两干各占两位组成，清纯不杂。`,
        summary: '古云「两干不杂利名齐」，天干气机专一有序，若地支相配得宜主气局清晰。',
        xiJi: '喜地支有情生化、两干十神相协（如官印、财官、食财）；仍须兼审正格旺衰与刑冲。',
        caution: ZP_ZAGE_CAUTION,
        docTitle: '《渊海子平》外十八格·两干不杂格',
        docHref: `${YH_BASE}/044外十八格《两干不杂格》`,
        guideHref: GUIDE_ORIGIN,
      });
    }
  }

  // 16. 五行俱足格（严格按《渊海子平》：四柱 + 胎元五柱纳音金木水火土五全）
  const naYinElements = new Set<string>();
  const fivePillars = [...ctx.pillars.map((p) => p.naYin), ctx.chart.taiYuan?.naYin || ''];
  for (const ny of fivePillars) {
    const last = ny.slice(-1);
    if (['金', '木', '水', '火', '土'].includes(last)) {
      naYinElements.add(last);
    }
  }
  if (naYinElements.size === 5) {
    hits.push({
      id: 'out_wuxing_juzu',
      name: '五行俱足格',
      nameEn: 'All Five Phases Complete (NaYin)',
      group: 'outer18',
      groupLabel: '外十八格',
      groupLabelEn: 'Outer 18',
      status: '参考',
      basis: `四柱与胎元纳音（${fivePillars.join(' · ')}）齐备金木水火土五行，合《渊海子平》五行俱足格原例。`,
      summary: '五柱纳音循环相生、无一缺失，古称「自有生生不绝之义」，主性情圆融、适应力强。',
      xiJi: '实务仍须回看正格用神与五行流通，不可单凭纳音五全概论贵贱。',
      caution: ZP_ZAGE_CAUTION,
      docTitle: '《渊海子平》外十八格·五行俱足格',
      docHref: `${YH_BASE}/045外十八格《五行俱足格》`,
      guideHref: GUIDE_ORIGIN,
    });
  }

  // 17. 支辰一字格（四柱地支全同）
  if (new Set(ctx.branches).size === 1) {
    hits.push({
      id: 'out_zhichen_yizi',
      name: '支辰一字格',
      nameEn: 'Single Character in Branches',
      group: 'outer18',
      groupLabel: '外十八格',
      groupLabelEn: 'Outer 18',
      status: '成格',
      basis: `四柱地支全为「${dBr}」（四${dBr}一字），地支气机高度专一。`,
      summary: '四支纯一不杂，能量极端集中，成败极取决于天干引化与岁运顺逆。',
      xiJi: '喜顺势引化、天干得用；大忌岁运强冲四支引发剧烈波动。',
      caution: ZP_ZAGE_CAUTION,
      docTitle: '《三命通会》卷六·一气生成',
      docHref: `${SM_BASE}/121卷%20六·一气生成`,
      guideHref: GUIDE_ORIGIN,
    });
  }

  // 18. 天元一气格（四柱天干全同）
  if (new Set(ctx.stems).size === 1) {
    hits.push({
      id: 'out_tianyuan_yiqi',
      name: '天元一气格',
      nameEn: 'Single Qi in Heaven Origin',
      group: 'outer18',
      groupLabel: '外十八格',
      groupLabelEn: 'Outer 18',
      status: '成格',
      basis: `四柱天干全为「${dm}」（四${dm}纯一），合《三命通会》「天元一气」大格。`,
      summary: '四干纯一不杂，古云「不可以寻常比肩论」，若地支财官印食生化有情，多成大器。',
      xiJi: '喜地支财官印食流通有情、无剧烈刑冲；若地支死绝无生发则孤高偏执。',
      caution: ZP_ZAGE_CAUTION,
      docTitle: '《三命通会》卷六·一气生成',
      docHref: `${SM_BASE}/121卷%20六·一气生成`,
      guideHref: GUIDE_ORIGIN,
    });
  }

  void primary;
  void yBr;
  void mBr;
  void hBr;
  void hasElementAnywhere;

  return hits;
}

const GEJU_QUOTES: Record<string, { quote: string; src: string; href: string }> = {
  zhengguan: { quote: '正气官星，须日主健旺，得财印两扶，不见伤煞，官星纯一方为贵格。', src: '《格局起源·正官格》', href: GUIDE_ORIGIN },
  qisha: { quote: '偏官有制化为权，唾手登云发少年；杀不离印，印不离杀，杀印相生，功名显达。', src: '《格局起源·偏官格》', href: GUIDE_ORIGIN },
  zhengcai: { quote: '先财后印，反成其福；财多身弱，生旺运以为荣；身旺财衰，财旺乡而发福。', src: '《格局起源·正财格》', href: GUIDE_ORIGIN },
  piancai: { quote: '偏财原是众人财，最忌干支兄弟来。身强财旺皆为福，若带官星更妙哉。', src: '《格局起源·偏财格》', href: GUIDE_ORIGIN },
  zhengyin: { quote: '有官无印，即非真官；有印有官，方成厚福。', src: '《格局起源·正印格》', href: GUIDE_ORIGIN },
  pianyin: { quote: '印星偏者是枭神，柱内最喜见财星；弃印就财明偏正，舍轻用重自成家。', src: '《格局起源·偏印格》', href: GUIDE_ORIGIN },
  shishen: { quote: '食神生旺胜似财官，只宜一位不宜太多；食居前杀居后，功名显达。', src: '《格局起源·食神格》', href: GUIDE_ORIGIN },
  shangguan: { quote: '伤官火土宜伤尽，金水伤官要见官，木火见官官要旺，土金官去反成官，惟有水木伤官格，财官两见始为欢。', src: '《格局起源·伤官格》', href: GUIDE_ORIGIN },
  jianlu: { quote: '建禄月劫，本无定格，惟取财官食煞透出为用，如身旺无泄则成空劳。', src: '《定格局·建禄格》', href: GUIDE_GEJU },
  yueren: { quote: '阳刃格，最喜官煞相制，无官煞则刃强伤身，亦宜食伤泄其锐气。', src: '《定格局·月刃格》', href: GUIDE_GEJU },
};

function buildGejuCommentary(
  ctx: ChartCtx,
  primary: GejuEntry,
  secondary: GejuEntry | undefined,
  inner18: GejuEntry[],
  outer18: GejuEntry[],
): GejuCommentary {
  const mBr = ctx.branches[1];
  const dm = ctx.dmChar;
  const same = ctx.sameScore;
  const isWeak = same < 42;
  const isStrong = same >= 58;
  const strengthLabel = isWeak ? '身偏弱' : isStrong ? '身偏强' : '身主中和';
  const strengthEn = isWeak ? 'lean-weak' : isStrong ? 'lean-strong' : 'balanced';

  const posNames = ['年', '月', '日', '时'];
  const stemPosIdxs = [0, 1, 3]; // 年干 月干 时干（跳过日主）
  const refsOf = (keys: TenGodKey[]): string[] => {
    const out: string[] = [];
    for (let k = 0; k < 3; k++) {
      if (keys.includes(ctx.stemGods[k])) {
        const pi = stemPosIdxs[k];
        out.push(`${posNames[pi]}干${ctx.stems[pi]}`);
      }
    }
    for (let pi = 0; pi < 4; pi++) {
      if (keys.includes(ctx.branchMainGods[pi])) {
        out.push(`${posNames[pi]}支${ctx.branches[pi]}`);
      }
    }
    return out;
  };
  const tagList = (keys: TenGodKey[]): string => {
    const rs = refsOf(keys);
    return rs.length ? `（${rs.slice(0, 3).join('、')}）` : '';
  };

  const monthClashRefs = [0, 2, 3]
    .filter((pi) => ctx.branches[pi] === CLASH_PAIRS[mBr])
    .map((pi) => `${posNames[pi]}支${ctx.branches[pi]}`);
  const clashStr = monthClashRefs.length ? `月支${mBr}逢${monthClashRefs.join('、')}冲` : `月支${mBr}逢冲`;

  const hasStem = (k: TenGodKey) => ctx.stemGods.includes(k);
  const hasOvert = (k: TenGodKey) => hasStem(k) || ctx.branchMainGods.includes(k);

  const hasGuan = hasOvert('zhengGuan');
  const hasSha = hasOvert('qiSha');
  const hasCai = hasOvert('zhengCai') || hasOvert('pianCai');
  const hasShi = hasOvert('shiShen');
  const hasShang = hasOvert('shangGuan');
  const hasZhengYin = hasOvert('zhengYin');
  const hasPianYin = hasOvert('pianYin');
  const hasYin = hasZhengYin || hasPianYin;
  const hasBiJie = hasOvert('biJian') || hasOvert('jieCai');
  const mClash = isMonthBranchClashed(ctx);

  const isWinter = ['亥', '子', '丑'].includes(mBr);
  const isSummer = ['巳', '午', '未'].includes(mBr);
  const fireRefs: string[] = [];
  const waterRefs: string[] = [];
  for (let pi = 0; pi < 4; pi++) {
    if (ctx.stems[pi] === '丙' || ctx.stems[pi] === '丁') fireRefs.push(`${posNames[pi]}干${ctx.stems[pi]}`);
    if (ctx.branches[pi] === '巳' || ctx.branches[pi] === '午') fireRefs.push(`${posNames[pi]}支${ctx.branches[pi]}`);
    if (ctx.stems[pi] === '壬' || ctx.stems[pi] === '癸') waterRefs.push(`${posNames[pi]}干${ctx.stems[pi]}`);
    if (ctx.branches[pi] === '亥' || ctx.branches[pi] === '子') waterRefs.push(`${posNames[pi]}支${ctx.branches[pi]}`);
  }
  const hasFire = fireRefs.length > 0;
  const hasWater = waterRefs.length > 0;

  const merits: string[] = [];
  const flaws: string[] = [];
  let action = '';
  let actionEn = '';
  let quoteInfo = GEJU_QUOTES[primary.id] ?? {
    quote: '凡看命之法，先定月令格局，次察日主旺衰，终审相神成败与岁运救应。',
    src: '《定格局》总旨',
    href: GUIDE_GEJU,
  };

  if (primary.group === 'zhuanwang') {
    merits.push(`四柱气势专一，${primary.name}成型`);
    if (hasShi || hasShang) merits.push(`得食伤${tagList(['shiShen', 'shangGuan'])}泄秀，秀气流行而不窒塞`);
    if (hasGuan || hasSha) flaws.push(`局见官杀${tagList(['zhengGuan', 'qiSha'])}逆触旺神，易生冲战`);
    action = '岁运宜顺旺势或食伤泄秀之地，切忌逆犯强神引发剧烈波动。';
    actionEn = 'Favor luck cycles aligned with the dominant phase or smooth Output; avoid direct opposing control.';
    quoteInfo = { quote: '专旺之格，顺其气势则发，逆其旺神则倾。', src: '《定格局·专旺五格》', href: GUIDE_GEJU };
  } else if (primary.group === 'cong') {
    const isTrue = primary.status === '成格';
    if (isTrue) merits.push('日主顺势从旺，清纯无杂');
    else flaws.push('支存微根，属假从格，遇印比岁运易生反复');
    action = '岁运喜顺从旺势之神，最忌强印比逆势破从。';
    actionEn = 'Follow the prevailing momentum in luck cycles; avoid strong Resource/Companion opposition.';
    quoteInfo = { quote: '真从之象有几人，假从亦可发其身。', src: '《定格局·从格》', href: GUIDE_GEJU };
  } else if (primary.group === 'huaqi') {
    merits.push(`${primary.name}成化，气机向一`);
    if (mClash) flaws.push(`${clashStr}，化神根基受扰`);
    action = '岁运喜生扶化神之乡，忌刑冲破合及克化之神。';
    actionEn = 'Favor cycles supporting the transformed element; avoid clashes breaking the stem combination.';
    quoteInfo = { quote: '化得真时只论化，化神要旺忌刑伤。', src: '《定格局·化气五格》', href: GUIDE_GEJU };
  } else if (primary.id === 'zhengguan') {
    if (hasYin) merits.push(`见印绶${tagList(['zhengYin', 'pianYin'])}护官生身，贵气安稳`);
    if (hasCai && !isWeak) merits.push(`财星${tagList(['zhengCai', 'pianCai'])}生官，来源不断`);
    if (hasGuan && hasSha) flaws.push(`官杀${tagList(['zhengGuan', 'qiSha'])}并见混杂，主责权多头或思虑繁杂`);
    if (hasShang && !hasYin) flaws.push(`伤官${tagList(['shangGuan'])}见官而缺印制化，须防口舌与变动`);
    if (hasShang && hasYin) merits.push(`虽见伤官${tagList(['shangGuan'])}，幸有印星${tagList(['zhengYin', 'pianYin'])}佩制救应`);
    if (mClash) flaws.push(`${clashStr}，官根摇动，职务环境易有起落`);
    action = isWeak ? '身偏弱而官重，岁运喜印比帮身担官。' : '岁运喜财印相随之地，忌伤官透冲官根。';
    actionEn = isWeak ? 'With lean-weak Day Master, favor Resource/Companion to bear Officer.' : 'Favor Wealth/Resource synergy; avoid exposed Hurting Officer.';
  } else if (primary.id === 'qisha') {
    if (hasShi && !hasPianYin) merits.push(`食神${tagList(['shiShen'])}制杀有力，主魄力与应变`);
    if (hasYin) merits.push(`杀印${tagList(['zhengYin', 'pianYin'])}相生，化刚为柔、利掌权成名`);
    if (hasShi && hasPianYin) flaws.push(`食神${tagList(['shiShen'])}制杀兼见偏印${tagList(['pianYin'])}，防枭神夺食牵绊制杀`);
    if (hasGuan && hasSha) flaws.push(`官杀${tagList(['zhengGuan', 'qiSha'])}混杂，宜取清留一为贵`);
    if (isWeak && !hasYin) flaws.push('身弱杀重而缺印化，压力与消耗偏重');
    if (mClash) flaws.push(`${clashStr}，局势多波折震荡`);
    action = isWeak ? '岁运喜印星化杀及比劫帮身之地。' : '岁运喜食伤制杀或印星引化，忌再逢财党杀。';
    actionEn = isWeak ? 'Favor Resource to transform Killings and Companion support.' : 'Favor Eating God control or Resource transformation over extra Wealth feeding Killings.';
  } else if (primary.id === 'zhengcai' || primary.id === 'piancai') {
    if (hasShi || hasShang) merits.push(`见食伤${tagList(['shiShen', 'shangGuan'])}生财，财源有活水`);
    if (hasGuan || hasSha) merits.push(`见官杀${tagList(['zhengGuan', 'qiSha'])}护财，能制比劫并化财为权`);
    if (isWeak && hasYin) merits.push(`身弱得印星${tagList(['zhengYin', 'pianYin'])}生身，缓和财重之累`);
    if (isWeak && !hasYin && !hasBiJie) flaws.push('财多身弱而缺强帮，易见求财吃力、机会难守');
    if (hasBiJie && !hasGuan && !hasSha) flaws.push(`比劫${tagList(['biJian', 'jieCai'])}明透而缺官杀制衡，须防合伙分利或竞争破耗`);
    else if (hasBiJie && (hasGuan || hasSha)) merits.push(`比劫${tagList(['biJian', 'jieCai'])}虽见，有官杀约束调停`);
    if (mClash) flaws.push(`${clashStr}，财根摇动，宜防资金与收入大起大落`);
    action = isWeak
      ? '岁运喜印比帮身之地以任财；遇再冲财根之年宜稳守现金流、慎大额投机。'
      : '岁运喜食伤生财或财官相随之地，逢比劫夺财之年防合伙争执。';
    actionEn = isWeak
      ? 'Favor Resource/Companion cycles to carry Wealth; keep cashflow steady in clashing years.'
      : 'Favor Output feeding Wealth or Officer protecting Wealth; guard against competition.';
  } else if (primary.id === 'zhengyin' || primary.id === 'pianyin') {
    if (hasGuan || hasSha) merits.push(`官杀${tagList(['zhengGuan', 'qiSha'])}生印，名望与靠山稳固`);
    if ((hasShi || hasShang) && isStrong) merits.push(`身印两旺得食伤${tagList(['shiShen', 'shangGuan'])}泄秀，才华易显`);
    if (hasCai && isWeak) flaws.push(`财星${tagList(['zhengCai', 'pianCai'])}透干有坏印之忧，宜防求利损名`);
    if (primary.id === 'pianyin' && hasShi && !hasCai) flaws.push(`偏印与食神${tagList(['shiShen'])}并见，留意枭神夺食、思虑过重`);
    if (mClash) flaws.push(`${clashStr}，居处或学业平台易有变动`);
    action = isWeak ? '岁运喜官印相生之地，忌重财破印。' : '岁运喜食伤吐秀与适度财星疏通厚印。';
    actionEn = isWeak ? 'Favor Officer/Resource synergy; avoid heavy Wealth damaging Resource.' : 'Favor Output expression and measured Wealth to balance strong Resource.';
  } else if (primary.id === 'shishen') {
    if (hasCai) merits.push(`食神生财${tagList(['zhengCai', 'pianCai'])}，流通有情、衣禄丰稳`);
    if (hasSha && !hasPianYin) merits.push(`食神制杀${tagList(['qiSha'])}，刚柔相济`);
    if (hasPianYin && !hasCai) flaws.push(`见偏印${tagList(['pianYin'])}克食，防计划反复或压抑表达`);
    if (isWeak) flaws.push('身偏弱而食泄有余，宜防精力透支');
    if (mClash) flaws.push(`${clashStr}，才艺节奏与心态易受干扰`);
    action = isWeak ? '岁运喜比劫帮身护食，忌枭印紧贴夺食。' : '岁运喜财乡顺泄生财，忌偏印突入破局。';
    actionEn = isWeak ? 'Favor Companion support; guard against Indirect Resource suppressing output.' : 'Favor Wealth cycles channeling output productively.';
  } else if (primary.id === 'shangguan') {
    if (hasYin) merits.push(`伤官佩印${tagList(['zhengYin', 'pianYin'])}，锐气得制、贵气与文采兼备`);
    if (hasCai && !hasGuan) merits.push(`伤官生财${tagList(['zhengCai', 'pianCai'])}，务实变现、不拘一格`);
    if (hasGuan && !hasYin && !hasCai) flaws.push(`伤官见官${tagList(['zhengGuan'])}且缺印财通关，易生是非与规则摩擦`);
    if (isWeak && !hasYin) flaws.push('身弱泄重，耗心耗力');
    if (mClash) flaws.push(`${clashStr}，易因急言快语起波折`);
    action = hasYin ? '岁运喜印星生身护格，遇财星坏印需审慎。' : '岁运喜财星顺泄通关或印星收束锋芒。';
    actionEn = hasYin ? 'Favor Resource to keep Hurting Officer refined; watch Wealth hurting Resource.' : 'Favor Wealth to channel output or Resource to temper sharpness.';
  } else {
    if (hasGuan || hasSha) merits.push(`见官杀${tagList(['zhengGuan', 'qiSha'])}克制旺身，主担责掌权、格局有骨`);
    if (hasCai && (hasShi || hasShang)) merits.push(`食伤${tagList(['shiShen', 'shangGuan'])}生财${tagList(['zhengCai', 'pianCai'])}顺泄旺气，务实聚财`);
    if (!hasGuan && !hasSha && !hasCai && !hasShi && !hasShang) flaws.push('身旺而四柱财官食伤偏虚，易成空劳须借岁运引化');
    if (primary.id === 'yueren' && hasGuan && hasSha) flaws.push(`刃重而官杀${tagList(['zhengGuan', 'qiSha'])}混杂，做事易急进多磨`);
    if (mClash) flaws.push(`${clashStr}，禄刃摇动，须防环境突变或伤耗`);
    action = '岁运最喜官杀、财星与食伤发越之地；再逢比劫叠加则竞争加剧。';
    actionEn = 'Favor Officer/Killings, Wealth, and Output cycles; extra Companion raises competition.';
  }

  let climateNote = '';
  let climateEn = '';
  if (isWinter) {
    if (hasFire) {
      climateNote = `冬月（${mBr}）气寒，局内喜见火气（${fireRefs.slice(0, 3).join('、')}）暖局，生机更明。`;
      climateEn = ` Born in cold ${mBr} month, existing Fire warms the chart well.`;
    } else {
      climateNote = `冬月（${mBr}）寒湿偏重，明见火气不足，岁运尤喜火土暖调。`;
      climateEn = ` Born in cold ${mBr} month with scarce Fire; warming cycles help greatly.`;
    }
  } else if (isSummer) {
    if (hasWater) {
      climateNote = `夏月（${mBr}）燥热，局内有水气（${waterRefs.slice(0, 3).join('、')}）润局，气象更清。`;
      climateEn = ` Born in warm ${mBr} month, existing Water cools and balances the chart.`;
    } else {
      climateNote = `夏月（${mBr}）火燥偏盛，润局水气不足，岁运尤喜金水清润。`;
      climateEn = ` Born in warm ${mBr} month with scarce Water; cooling cycles help greatly.`;
    }
  }

  let grade = '成格有护';
  let gradeEn = 'Well-Supported';
  let tone: 'good' | 'mid' | 'warn' = 'good';
  if (flaws.length === 0 && merits.length >= 2) {
    grade = '格局清纯';
    gradeEn = 'Pure Structure';
    tone = 'good';
  } else if (flaws.length === 0) {
    grade = '成格稳健';
    gradeEn = 'Balanced Form';
    tone = 'good';
  } else if (flaws.length >= 2 && merits.length === 0) {
    grade = '带病待救';
    gradeEn = 'Needs Remedy';
    tone = 'warn';
  } else if (flaws.length >= 2) {
    grade = '成中有瑕';
    gradeEn = 'Supported w/ Flaws';
    tone = 'mid';
  } else {
    grade = merits.length > 0 ? '成中有瑕' : '须待岁运';
    gradeEn = merits.length > 0 ? 'Formed w/ Nuance' : 'Awaits Luck Cycle';
    tone = 'mid';
  }

  const extraNote =
    inner18.length + outer18.length > 0
      ? `另兼古法「${[...inner18, ...outer18].map((g) => g.name).join('、')}」，可视作结构加分或细节补充。`
      : '';

  const meritText = merits.length ? `盘面${merits.join('；')}。` : '盘面相神未显，重在岁运补足。';
  const flawText = flaws.length ? `但${flaws.join('；')}。` : '四柱暂无明显破格冲扰。';
  const secText = secondary ? `（兼「${secondary.name}」）` : '';

  const body = `日主${dm}生于${mBr}月，立「${primary.name}」${secText}，${strengthLabel}（同党 ${same.toFixed(1)}%）。${meritText}${flawText}${climateNote}${extraNote}`;
  const bodyEn = `Day Master ${dm} born in ${mBr} month forms ${primary.nameEn} (${strengthEn}, same-party ${same.toFixed(1)}%). ${merits.length ? `${merits.length} supporting factor(s) active` : 'Primary Minister God awaits reinforcement'}; ${flaws.length ? `${flaws.length} flaw(s) noted (watch clashes/competing forces)` : 'no major structural break detected'}.${climateEn}`;

  return {
    grade,
    gradeEn,
    tone,
    body,
    bodyEn,
    action,
    actionEn,
    quote: quoteInfo.quote,
    quoteSrc: quoteInfo.src,
    quoteHref: quoteInfo.href,
  };
}

/**
 * 综合研判八字子平格局与《渊海子平》正外十八格。
 * 优先级遵循《子平真诠》：
 *   1) 专旺五格 / 化气五格 / 弃命从格（极特殊外格）
 *   2) 建禄格 / 月刃格（月令比劫不入八格）
 *   3) 月令八格（本气透 > 中余气透 > 皆不透取月令可用藏干）
 * 并同步检测《渊海子平》内十八格、外十八格全部古典结构作参照。
 */
export function analyzeGeju(chart: IFunctionalAstrolabe): GejuAnalysis {
  const ctx = buildCtx(chart);

  let primary: GejuEntry;
  let secondary: GejuEntry | undefined;

  const zhuanWang = detectZhuanWang(ctx);
  const huaQi = zhuanWang ? null : detectHuaQi(ctx);
  const congGe = zhuanWang || huaQi ? null : detectCongGe(ctx);

  if (zhuanWang) {
    primary = zhuanWang;
  } else if (huaQi) {
    primary = huaQi;
  } else if (congGe) {
    primary = congGe;
  } else {
    const core = detectMonthlyCore(ctx);
    primary = core.primary;
    secondary = core.secondary;
  }

  const inner18 = detectInner18(ctx, primary);
  const outer18 = detectOuter18(ctx, primary);
  const commentary = buildGejuCommentary(ctx, primary, secondary, inner18, outer18);

  const extraNames = [...inner18, ...outer18].map((g) => g.name);
  const overview = extraNames.length
    ? `子平立格以「${primary.name}」为主${secondary ? `（兼「${secondary.name}」）` : ''}，另合古典正外十八格：${extraNames.join('、')}。实断以月令主格与相神救应为本，古法外格作结构参照。`
    : `子平立格以「${primary.name}」为主${secondary ? `（兼「${secondary.name}」）` : ''}，批断重在主格成败、日主旺衰与相神救应。`;

  const extraNamesEn = [...inner18, ...outer18].map((g) => g.nameEn);
  const overviewEn = extraNamesEn.length
    ? `Primary ZiPing structure: ${primary.nameEn}${secondary ? ` (secondary: ${secondary.nameEn})` : ''}; also matches classical Inner/Outer 18: ${extraNamesEn.join(', ')}. Anchor interpretation on the primary structure and Minister God (相神).`
    : `Primary ZiPing structure: ${primary.nameEn}${secondary ? ` (secondary: ${secondary.nameEn})` : ''}. Evaluate structure integrity, balance, and Useful God directly.`;

  return {
    primary,
    secondary,
    inner18,
    outer18,
    commentary,
    overview,
    overviewEn,
  };
}
