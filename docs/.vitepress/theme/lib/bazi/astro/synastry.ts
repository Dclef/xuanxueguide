import {
  EarthlyBranchKey,
  FIVE_ELEMENTS,
  FiveElementKey,
  HeavenlyStemKey,
  PillarKey,
  TRIPLE_COMBINES,
  earthlyBranches,
  heavenlyStems,
} from '../data';
import { IFunctionalAstrolabe, Interaction } from '../data/types';
import { fixIndex, getTenGodKey } from '../utils';
import { detectInteractions, PillarNode } from './interactions';

export type SynastryRelationType = 'marriage' | 'partner' | 'friend';

export interface SynastryDimension {
  key: 'elements' | 'dayMaster' | 'spousePalace' | 'pillars' | 'luckSync';
  title: string;
  score: number;
  weight: number;
  summary: string;
  details: string[];
}

export interface SynastryReport {
  relationType: SynastryRelationType;
  relationLabel: string;
  totalScore: number;
  grade: string;
  overview: string;
  dimensions: SynastryDimension[];
  dayMasterAtoB: string;
  dayMasterBtoA: string;
  crossInteractions: Interaction[];
  highlights: string[];
  cautions: string[];
  advice: string[];
}

const RELATION_LABEL: Record<SynastryRelationType, string> = {
  marriage: '姻缘合婚',
  partner: '事业合伙',
  friend: '知交挚友',
};

const WEIGHTS: Record<SynastryRelationType, Record<SynastryDimension['key'], number>> = {
  marriage: { elements: 0.28, dayMaster: 0.2, spousePalace: 0.26, pillars: 0.16, luckSync: 0.1 },
  partner: { elements: 0.34, dayMaster: 0.24, spousePalace: 0.12, pillars: 0.18, luckSync: 0.12 },
  friend: { elements: 0.26, dayMaster: 0.28, spousePalace: 0.16, pillars: 0.2, luckSync: 0.1 },
};

const EL_ZH: Record<FiveElementKey, string> = {
  woodElement: '木',
  fireElement: '火',
  earthElement: '土',
  metalElement: '金',
  waterElement: '水',
};

const EL_SHORT_KEY: Record<FiveElementKey, 'wood' | 'fire' | 'earth' | 'metal' | 'water'> = {
  woodElement: 'wood',
  fireElement: 'fire',
  earthElement: 'earth',
  metalElement: 'metal',
  waterElement: 'water',
};

const TEN_GOD_ZH: Record<string, string> = {
  biJian: '比肩',
  jieCai: '劫财',
  shiShen: '食神',
  shangGuan: '伤官',
  pianCai: '偏财',
  zhengCai: '正财',
  qiSha: '七杀',
  zhengGuan: '正官',
  pianYin: '偏印',
  zhengYin: '正印',
  dayMaster: '日主',
};

const PILLAR_ZH: Record<PillarKey, string> = {
  year: '年',
  month: '月',
  day: '日',
  hour: '时',
};

function clampScore(v: number): number {
  return Math.max(25, Math.min(98, Math.round(v)));
}

function zhToElementKey(label: string): FiveElementKey | null {
  const lower = label.toLowerCase();
  if (label.includes('木') || lower.includes('wood')) return 'woodElement';
  if (label.includes('火') || lower.includes('fire')) return 'fireElement';
  if (label.includes('土') || lower.includes('earth')) return 'earthElement';
  if (label.includes('金') || lower.includes('metal')) return 'metalElement';
  if (label.includes('水') || lower.includes('water')) return 'waterElement';
  return null;
}

function elementRel(a: FiveElementKey, b: FiveElementKey): 'same' | 'gen' | 'genBy' | 'ctrl' | 'ctrlBy' {
  const ia = FIVE_ELEMENTS.indexOf(a);
  const ib = FIVE_ELEMENTS.indexOf(b);
  const diff = fixIndex(ib - ia, 5);
  if (diff === 0) return 'same';
  if (diff === 1) return 'gen';
  if (diff === 4) return 'genBy';
  if (diff === 2) return 'ctrl';
  return 'ctrlBy';
}

function buildCrossNodes(chartA: IFunctionalAstrolabe, chartB: IFunctionalAstrolabe, nameA: string, nameB: string): PillarNode[] {
  const keys: PillarKey[] = ['year', 'month', 'day', 'hour'];
  const nodesA: PillarNode[] = keys.map((k) => ({
    key: `a_${k}`,
    label: `${nameA}${PILLAR_ZH[k]}`,
    stemKey: chartA.pillars[k].stemKey,
    branchKey: chartA.pillars[k].branchKey,
  }));
  const nodesB: PillarNode[] = keys.map((k) => ({
    key: `b_${k}`,
    label: `${nameB}${PILLAR_ZH[k]}`,
    stemKey: chartB.pillars[k].stemKey,
    branchKey: chartB.pillars[k].branchKey,
  }));
  return [...nodesA, ...nodesB];
}

function analyzeFiveElementsComp(
  chartA: IFunctionalAstrolabe,
  chartB: IFunctionalAstrolabe,
  nameA: string,
  nameB: string,
): { score: number; summary: string; details: string[]; highlight?: string; caution?: string } {
  const favA = chartA.fiveElements.favorableElements.map(zhToElementKey).filter(Boolean) as FiveElementKey[];
  const favB = chartB.fiveElements.favorableElements.map(zhToElementKey).filter(Boolean) as FiveElementKey[];
  const unfavA = chartA.fiveElements.unfavorableElements.map(zhToElementKey).filter(Boolean) as FiveElementKey[];
  const unfavB = chartB.fiveElements.unfavorableElements.map(zhToElementKey).filter(Boolean) as FiveElementKey[];

  const scoreA = chartA.fiveElements.scores;
  const scoreB = chartB.fiveElements.scores;

  let points = 64;
  const details: string[] = [];

  // B 的强势五行是否补 A 的喜用
  let bHelpsA = 0;
  for (const el of favA) {
    const val = scoreB[EL_SHORT_KEY[el]];
    if (val >= 24) {
      bHelpsA += 12;
      details.push(`${nameB}盘中「${EL_ZH[el]}」气充沛（${val}%），正好补益${nameA}之喜用五行。`);
    } else if (val >= 16) {
      bHelpsA += 6;
    }
  }
  // A 的强势五行是否补 B 的喜用
  let aHelpsB = 0;
  for (const el of favB) {
    const val = scoreA[EL_SHORT_KEY[el]];
    if (val >= 24) {
      aHelpsB += 12;
      details.push(`${nameA}盘中「${EL_ZH[el]}」气充沛（${val}%），正好补益${nameB}之喜用五行。`);
    } else if (val >= 16) {
      aHelpsB += 6;
    }
  }

  // 忌神叠加检查
  let clashPenalty = 0;
  for (const el of unfavA) {
    if (scoreB[EL_SHORT_KEY[el]] >= 34) {
      clashPenalty += 7;
      details.push(`${nameB}盘中「${EL_ZH[el]}」偏旺（${scoreB[EL_SHORT_KEY[el]]}%），为${nameA}忌神，相处宜避同频焦躁。`);
    }
  }
  for (const el of unfavB) {
    if (scoreA[EL_SHORT_KEY[el]] >= 34) {
      clashPenalty += 7;
      details.push(`${nameA}盘中「${EL_ZH[el]}」偏旺（${scoreA[EL_SHORT_KEY[el]]}%），为${nameB}忌神，磨合需重节制。`);
    }
  }

  // 缺失五行互补
  for (const m of chartA.fiveElements.surfaceMissing) {
    const k = zhToElementKey(m);
    if (k && scoreB[EL_SHORT_KEY[k]] >= 18) {
      points += 5;
      details.push(`${nameA}八字表面缺「${m}」，${nameB}盘中含「${m}」（${scoreB[EL_SHORT_KEY[k]]}%），形成气场补缺。`);
    }
  }
  for (const m of chartB.fiveElements.surfaceMissing) {
    const k = zhToElementKey(m);
    if (k && scoreA[EL_SHORT_KEY[k]] >= 18) {
      points += 5;
      details.push(`${nameB}八字表面缺「${m}」，${nameA}盘中含「${m}」（${scoreA[EL_SHORT_KEY[k]]}%），形成气场补缺。`);
    }
  }

  points = clampScore(points + Math.min(22, bHelpsA) + Math.min(22, aHelpsB) - Math.min(18, clashPenalty));
  if (details.length === 0) {
    details.push(`${nameA}喜用「${chartA.fiveElements.favorableElements.join('、') || '中和'}」，${nameB}喜用「${chartB.fiveElements.favorableElements.join('、') || '中和'}」，五行气机相对平缓。`);
  }

  const summary =
    points >= 80
      ? '双方五行喜用高度互补，气场彼此滋养。'
      : points >= 68
        ? '双方五行有一定互补基础，日常相处较为平稳。'
        : '双方五行偏重接近或忌神重叠，需靠生活节律与沟通调节平衡。';

  return {
    score: points,
    summary,
    details,
    highlight: points >= 78 ? '五行喜用互补度佳，长久相处具备气场助益。' : undefined,
    caution: points < 65 ? '五行偏枯或忌神相叠，情绪同频波动时宜各自降温。' : undefined,
  };
}

function analyzeDayMaster(
  chartA: IFunctionalAstrolabe,
  chartB: IFunctionalAstrolabe,
  nameA: string,
  nameB: string,
): {
  score: number;
  summary: string;
  details: string[];
  aToB: string;
  bToA: string;
  highlight?: string;
  caution?: string;
} {
  const stemA: HeavenlyStemKey = chartA.pillars.day.stemKey;
  const stemB: HeavenlyStemKey = chartB.pillars.day.stemKey;
  const metaA = heavenlyStems[stemA];
  const metaB = heavenlyStems[stemB];

  const godAtoB = TEN_GOD_ZH[getTenGodKey(stemA, stemB)] || '比肩';
  const godBtoA = TEN_GOD_ZH[getTenGodKey(stemB, stemA)] || '比肩';

  let score = 68;
  const details: string[] = [
    `${nameA}（${chartA.dayMaster}${chartA.dayMasterElement}）见${nameB}（${chartB.dayMaster}${chartB.dayMasterElement}）为「${godAtoB}」；${nameB}见${nameA}为「${godBtoA}」。`,
  ];

  let highlight: string | undefined;
  let caution: string | undefined;

  if (metaA.combinesWith === stemB) {
    score += 24;
    const combineEl = EL_ZH[metaA.combineElement];
    details.push(`双日干构成「${chartA.dayMaster}${chartB.dayMaster}天干五合」（化${combineEl}），天然吸引力与默契感强。`);
    highlight = `日干「${chartA.dayMaster}${chartB.dayMaster}五合」，彼此容易一见如故、心意相通。`;
  } else if (metaA.clashesWith === stemB) {
    score -= 14;
    details.push(`双日干构成「${chartA.dayMaster}${chartB.dayMaster}相冲」，理念表达直率，易有原则碰撞。`);
    caution = `日干「${chartA.dayMaster}${chartB.dayMaster}相冲」，重大决策宜事前约定分工、避免正面硬刚。`;
  } else {
    const rel = elementRel(metaA.fiveElement, metaB.fiveElement);
    if (rel === 'gen' || rel === 'genBy') {
      score += 14;
      const giver = rel === 'gen' ? nameA : nameB;
      const receiver = rel === 'gen' ? nameB : nameA;
      details.push(`日主五行相生（${giver}生${receiver}），关系中天然存在照顾与扶持流动。`);
      highlight = `日主五行相生，一方愿付出、一方善承接，相处温度高。`;
    } else if (rel === 'same') {
      score += 8;
      details.push('日主五行同气比和，三观节奏相近，像挚友般容易彼此理解，但遇争执时需防倔强。');
    } else {
      score -= 4;
      details.push('日主五行存在相克张力，虽有督促成长之意，日常沟通更需注重语气与边界。');
    }
  }

  if (metaA.yinYang !== metaB.yinYang) {
    score += 4;
    details.push('双日主一阴一阳，性格刚柔并济、易形成互补。');
  }

  score = clampScore(score);
  const summary =
    score >= 82
      ? '日主相合或相生有情，核心三观与互动磁场合拍。'
      : score >= 68
        ? '日主互动平稳，重在明确角色分工与双向回馈。'
        : '日主存在冲克张力，需以尊重差异和理性沟通化解摩擦。';

  return { score, summary, details, aToB: godAtoB, bToA: godBtoA, highlight, caution };
}

function findTripleCombine(a: EarthlyBranchKey, b: EarthlyBranchKey): FiveElementKey | null {
  if (a === b) return null;
  const hit = TRIPLE_COMBINES.find((tc) => tc.branches.includes(a) && tc.branches.includes(b));
  return hit ? hit.element : null;
}

function analyzeSpousePalace(
  chartA: IFunctionalAstrolabe,
  chartB: IFunctionalAstrolabe,
  nameA: string,
  nameB: string,
): { score: number; summary: string; details: string[]; highlight?: string; caution?: string } {
  const bA: EarthlyBranchKey = chartA.pillars.day.branchKey;
  const bB: EarthlyBranchKey = chartB.pillars.day.branchKey;
  const metaA = earthlyBranches[bA];
  const metaB = earthlyBranches[bB];
  const pairLabel = `${chartA.pillars.day.earthlyBranch}—${chartB.pillars.day.earthlyBranch}`;
  const tripleEl = findTripleCombine(bA, bB);

  let score = 70;
  const details: string[] = [];
  let highlight: string | undefined;
  let caution: string | undefined;

  if (metaA.sixCombine.branch === bB) {
    score += 24;
    details.push(`双方日支「${pairLabel}」构成地支六合（化${EL_ZH[metaA.sixCombine.element]}），生活习惯与亲密依恋度高。`);
    highlight = `双方夫妻宫（日支）「${pairLabel}六合」，日常相处亲近融洽。`;
  } else if (tripleEl) {
    score += 18;
    details.push(`双方日支「${pairLabel}」构成三合半合（${EL_ZH[tripleEl]}局），目标同向、互相托举。`);
    highlight = `双方日支「${pairLabel}」三合有情，步调与家庭观易达成共识。`;
  } else if (metaA.clash === bB) {
    score -= 22;
    details.push(`双方日支「${pairLabel}」构成地支六冲，起居作息或处事节奏差异明显，易因琐事起波澜。`);
    caution = `双方夫妻宫（日支）「${pairLabel}六冲」，建议在生活习惯上保留各自空间、少翻旧账。`;
  } else if (metaA.harm === bB) {
    score -= 18;
    details.push(`双方日支「${pairLabel}」构成地支六穿（六害），需防情绪憋闷与无言消耗。`);
    caution = `双方日支「${pairLabel}六穿」，遇误会务必及时说开，避免冷暴力与暗中积怨。`;
  } else if (bA === bB) {
    const isSelfPunish = (['chenEarthly', 'wuEarthly', 'youEarthly', 'haiEarthly'] as EarthlyBranchKey[]).includes(bA);
    if (isSelfPunish) {
      score -= 10;
      details.push(`双方日支同为「${chartA.pillars.day.earthlyBranch}」且带自刑之象，遇压时易彼此钻牛角尖。`);
      caution = `双方日支同见「${chartA.pillars.day.earthlyBranch}」自刑，情绪低谷期需避免互相放大焦虑。`;
    } else {
      score += 10;
      details.push(`双方日支同为「${chartA.pillars.day.earthlyBranch}」（伏吟比和），生活品味与习惯天然接近。`);
    }
  } else {
    const rel = elementRel(metaA.fiveElement, metaB.fiveElement);
    if (rel === 'gen' || rel === 'genBy') {
      score += 10;
      details.push(`双方日支五行相生（${nameA}${chartA.pillars.day.earthlyBranch}与${nameB}${chartB.pillars.day.earthlyBranch}），家庭氛围温和互助。`);
    } else if (metaA.breakBranch === bB) {
      score -= 8;
      details.push(`双方日支「${pairLabel}」见轻微六破，偶有计划被打断或细节分歧，无伤大雅但需耐心。`);
    } else {
      details.push(`双方日支「${pairLabel}」无剧烈冲穿，日常起居平稳自在。`);
    }
  }

  score = clampScore(score);
  const summary =
    score >= 82
      ? '夫妻宫（日支）相合有情，生活节拍与情感黏合度高。'
      : score >= 66
        ? '日支互动大体平顺，细水长流重在日常经营。'
        : '日支存在冲穿磨合信号，保持坦诚沟通与个人边界尤为关键。';

  return { score, summary, details, highlight, caution };
}

function analyzeCrossPillars(
  crossInteractions: Interaction[],
  chartA: IFunctionalAstrolabe,
  chartB: IFunctionalAstrolabe,
): { score: number; summary: string; details: string[] } {
  // 仅统计真正跨越 A 与 B 的交互（一边以 a_ 开头，一边以 b_ 开头）
  const genuineCross = crossInteractions.filter((it) => {
    const hasA = it.pillars.some((p) => p.startsWith('a_'));
    const hasB = it.pillars.some((p) => p.startsWith('b_'));
    return hasA && hasB;
  });

  const harmonyTypes = new Set(['stemCombine', 'branchSixCombine', 'branchTripleCombine', 'branchHalfCombine', 'branchDirectional']);
  const tensionTypes = new Set(['branchClash', 'branchHarm', 'branchPunish', 'tianKeDiChong', 'stemClash']);

  let harmonyCount = 0;
  let tensionCount = 0;
  const details: string[] = [];

  for (const it of genuineCross) {
    if (harmonyTypes.has(it.typeKey)) harmonyCount++;
    else if (tensionTypes.has(it.typeKey)) tensionCount++;
  }

  // 年柱生肖/纳音参考
  const yearBranchAKey = chartA.pillars.year.branchKey;
  const yearBranchA = earthlyBranches[yearBranchAKey];
  const yearBranchBKey = chartB.pillars.year.branchKey;
  if (yearBranchA.sixCombine.branch === yearBranchBKey || findTripleCombine(yearBranchAKey, yearBranchBKey)) {
    harmonyCount += 1;
    details.push(`年支生肖「${chartA.zodiac}」与「${chartB.zodiac}」六合/三合，长辈家庭背景较易融洽。`);
  } else if (yearBranchA.clash === yearBranchBKey) {
    tensionCount += 1;
    details.push(`年支生肖「${chartA.zodiac}」与「${chartB.zodiac}」相冲，原生家庭观念可能存在差异，宜独立经营小家。`);
  }

  details.push(`四柱跨盘共检出合会关系 ${harmonyCount} 处、刑冲穿克关系 ${tensionCount} 处。`);
  const score = clampScore(70 + harmonyCount * 6 - tensionCount * 5);
  const summary =
    harmonyCount >= tensionCount + 2
      ? '四柱跨盘合会多于冲克，整体缘分纽带稳固。'
      : tensionCount >= harmonyCount + 2
        ? '四柱跨盘冲克偏多，激情与摩擦并存，宜求同存异。'
        : '四柱跨盘合冲相兼，既有默契牵引也有磨合空间。';

  return { score, summary, details };
}

function analyzeLuckSync(
  chartA: IFunctionalAstrolabe,
  chartB: IFunctionalAstrolabe,
): { score: number; summary: string; details: string[] } {
  const decA = chartA.decadalList(8);
  const decB = chartB.decadalList(8);
  if (!decA.length || !decB.length) {
    return {
      score: 72,
      summary: '四柱反推盘未含精确起运年份，大运同步度按中性基准计。',
      details: ['如需评估近二十年大运同步趋势，请以公历或农历出生日期排盘。'],
    };
  }

  const nowYear = new Date().getFullYear();
  const favA = new Set(chartA.fiveElements.favorableElements.map(zhToElementKey).filter(Boolean) as FiveElementKey[]);
  const favB = new Set(chartB.fiveElements.favorableElements.map(zhToElementKey).filter(Boolean) as FiveElementKey[]);

  let alignedYears = 0;
  let checkedYears = 0;
  for (let y = nowYear; y < nowYear + 20; y += 2) {
    const dA = decA.find((d) => y >= d.yearRange[0] && y <= d.yearRange[1]);
    const dB = decB.find((d) => y >= d.yearRange[0] && y <= d.yearRange[1]);
    if (!dA || !dB) continue;
    checkedYears++;
    const goodA = favA.has(heavenlyStems[dA.stemKey].fiveElement) || favA.has(earthlyBranches[dA.branchKey].fiveElement);
    const goodB = favB.has(heavenlyStems[dB.stemKey].fiveElement) || favB.has(earthlyBranches[dB.branchKey].fiveElement);
    // 两人同处于顺运，或一顺一平互相托底，均视为同步良性
    if (goodA && goodB) alignedYears += 1.2;
    else if (goodA || goodB) alignedYears += 0.85;
    else alignedYears += 0.45;
  }

  const ratio = checkedYears > 0 ? alignedYears / checkedYears : 0.72;
  const score = clampScore(52 + ratio * 38);
  const summary =
    score >= 80
      ? '未来二十年双方大运走势共振度较高，易携手并进。'
      : score >= 68
        ? '未来二十年大运起伏错峰，顺运一方可稳妥托底另一方。'
        : '未来阶段各自运势转折点不同，宜提前规划财务与家庭抗风险能力。';

  return {
    score,
    summary,
    details: [
      `采样 ${nowYear}–${nowYear + 19} 年双方大运五行与各自喜用神的匹配步调，呈现「${score >= 78 ? '同频共进' : '错峰互补'}」格局。`,
    ],
  };
}

/**
 * 双人八字合婚 / 合盘综合分析引擎（纯函数，可直接沉淀回 Dclef/bazi）
 */
export function analyzeSynastry(
  chartA: IFunctionalAstrolabe,
  chartB: IFunctionalAstrolabe,
  options?: {
    relationType?: SynastryRelationType;
    nameA?: string;
    nameB?: string;
  },
): SynastryReport {
  const relationType: SynastryRelationType = options?.relationType || 'marriage';
  const nameA = options?.nameA?.trim() || '甲方';
  const nameB = options?.nameB?.trim() || '乙方';
  const w = WEIGHTS[relationType];

  const allNodes = buildCrossNodes(chartA, chartB, nameA, nameB);
  const rawCross = detectInteractions(allNodes, 4);
  const crossInteractions = rawCross.filter((it) => {
    const hasA = it.pillars.some((p) => p.startsWith('a_'));
    const hasB = it.pillars.some((p) => p.startsWith('b_'));
    return hasA && hasB;
  });

  const elRes = analyzeFiveElementsComp(chartA, chartB, nameA, nameB);
  const dmRes = analyzeDayMaster(chartA, chartB, nameA, nameB);
  const spRes = analyzeSpousePalace(chartA, chartB, nameA, nameB);
  const plRes = analyzeCrossPillars(crossInteractions, chartA, chartB);
  const lkRes = analyzeLuckSync(chartA, chartB);

  const dimensions: SynastryDimension[] = [
    { key: 'elements', title: '五行喜用互补', score: elRes.score, weight: w.elements, summary: elRes.summary, details: elRes.details },
    { key: 'dayMaster', title: '日主与十神互动', score: dmRes.score, weight: w.dayMaster, summary: dmRes.summary, details: dmRes.details },
    {
      key: 'spousePalace',
      title: relationType === 'marriage' ? '夫妻宫（日支）契合' : '日支相处气场',
      score: spRes.score,
      weight: w.spousePalace,
      summary: spRes.summary,
      details: spRes.details,
    },
    { key: 'pillars', title: '四柱交叉刑冲合会', score: plRes.score, weight: w.pillars, summary: plRes.summary, details: plRes.details },
    { key: 'luckSync', title: '大运走势同步度', score: lkRes.score, weight: w.luckSync, summary: lkRes.summary, details: lkRes.details },
  ];

  const totalScore = clampScore(
    dimensions.reduce((acc, d) => acc + d.score * d.weight, 0),
  );

  const grade =
    totalScore >= 85
      ? '上等契合'
      : totalScore >= 76
        ? '良缘相合'
        : totalScore >= 66
          ? '平和可修'
          : '磨合考验';

  const highlights = [elRes.highlight, dmRes.highlight, spRes.highlight].filter(Boolean) as string[];
  const cautions = [elRes.caution, dmRes.caution, spRes.caution].filter(Boolean) as string[];
  if (highlights.length === 0) {
    highlights.push('两盘气机相对平稳，无极端偏枯，具备稳健经营的基础。');
  }
  if (cautions.length === 0) {
    cautions.push('原局无显著冲穿冲突，日常仍需在沟通频率与共同目标上保持同频。');
  }

  const advice: string[] = [];
  if (relationType === 'marriage') {
    advice.push('合婚重在「知差异而善经营」，而非一纸分数定终身；了解对方日主十神诉求，往往比追求满分更实际。');
    if (spRes.score < 68) {
      advice.push('双方日支带有冲穿信号，建议建立「遇事次日复盘」机制，减少情绪当头的言语拉扯。');
    } else {
      advice.push('双方日支基础稳固，可将共同精力投入家庭财务规划与长期共同兴趣。');
    }
  } else if (relationType === 'partner') {
    advice.push('事业合伙贵在能力与五行互补：可让喜用偏向食伤/财星者主外拓客，偏向印比/官杀者主内风控与制度。');
    advice.push('务必在合作初期以书面约定权责、分润与退出机制，将冲克转化为互补制衡。');
  } else {
    advice.push('挚友相交贵在投契与留白，彼此欣赏对方长处，不必强求步调完全一致。');
  }

  const overview = `${nameA}（${chartA.pillars.day.ganZhi}日）与${nameB}（${chartB.pillars.day.ganZhi}日）在「${RELATION_LABEL[relationType]}」维度综合评分为 ${totalScore} 分（${grade}）。${elRes.summary}`;

  return {
    relationType,
    relationLabel: RELATION_LABEL[relationType],
    totalScore,
    grade,
    overview,
    dimensions,
    dayMasterAtoB: dmRes.aToB,
    dayMasterBtoA: dmRes.bToA,
    crossInteractions,
    highlights,
    cautions,
    advice,
  };
}
