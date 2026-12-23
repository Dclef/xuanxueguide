import {
  EarthlyBranchKey,
  FIVE_ELEMENTS,
  FiveElementKey,
  HeavenlyStemKey,
  earthlyBranches,
  heavenlyStems,
} from '../data';
import { FiveElementsAnalysis } from '../data/types';
import { t } from '../i18n';
import { fixIndex } from '../utils';

const ELEMENT_KEY_TO_PROP: Record<FiveElementKey, keyof FiveElementsAnalysis['counts']> = {
  woodElement: 'wood',
  fireElement: 'fire',
  earthElement: 'earth',
  metalElement: 'metal',
  waterElement: 'water',
};

const PROP_TO_ELEMENT_KEY: Record<keyof FiveElementsAnalysis['counts'], FiveElementKey> = {
  wood: 'woodElement',
  fire: 'fireElement',
  earth: 'earthElement',
  metal: 'metalElement',
  water: 'waterElement',
};

/**
 * 分析八字五行个数、加权能量得分、缺失五行、日主旺衰与喜用五行参考
 *
 * 权重模型（总分归一化为 100）：
 * - 四天干各占 10 分（共 40 分）
 * - 年支、日支、时支各占 12 分（共 36 分，按藏干 weight 比例分配）
 * - 月支（提纲月令）占 24 分（按藏干 weight 比例分配）
 */
export const analyzeFiveElements = (
  yearly: [HeavenlyStemKey, EarthlyBranchKey],
  monthly: [HeavenlyStemKey, EarthlyBranchKey],
  daily: [HeavenlyStemKey, EarthlyBranchKey],
  hourly: [HeavenlyStemKey, EarthlyBranchKey],
): FiveElementsAnalysis => {
  const counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  const rawScores = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  const allIncludedProps = new Set<keyof typeof counts>();

  const pillars: Array<{ pair: [HeavenlyStemKey, EarthlyBranchKey]; branchWeight: number }> = [
    { pair: yearly, branchWeight: 12 },
    { pair: monthly, branchWeight: 24 },
    { pair: daily, branchWeight: 12 },
    { pair: hourly, branchWeight: 12 },
  ];

  for (const { pair, branchWeight } of pillars) {
    const [stemKey, branchKey] = pair;
    const stemElemProp = ELEMENT_KEY_TO_PROP[heavenlyStems[stemKey].fiveElement];
    const branchElemProp = ELEMENT_KEY_TO_PROP[earthlyBranches[branchKey].fiveElement];

    counts[stemElemProp] += 1;
    counts[branchElemProp] += 1;

    rawScores[stemElemProp] += 10;
    allIncludedProps.add(stemElemProp);

    for (const hidden of earthlyBranches[branchKey].hiddenStems) {
      const hiddenElemProp = ELEMENT_KEY_TO_PROP[heavenlyStems[hidden.stem].fiveElement];
      rawScores[hiddenElemProp] += (branchWeight * hidden.weight) / 100;
      allIncludedProps.add(hiddenElemProp);
    }
  }

  const scores = {
    wood: Number(rawScores.wood.toFixed(1)),
    fire: Number(rawScores.fire.toFixed(1)),
    earth: Number(rawScores.earth.toFixed(1)),
    metal: Number(rawScores.metal.toFixed(1)),
    water: Number(rawScores.water.toFixed(1)),
  };

  const localizedCounts: Record<string, number> = {
    [t('woodElement')]: counts.wood,
    [t('fireElement')]: counts.fire,
    [t('earthElement')]: counts.earth,
    [t('metalElement')]: counts.metal,
    [t('waterElement')]: counts.water,
  };

  const props: Array<keyof typeof counts> = ['wood', 'fire', 'earth', 'metal', 'water'];
  const missing = props.filter((p) => !allIncludedProps.has(p)).map((p) => t(PROP_TO_ELEMENT_KEY[p]));
  const surfaceMissing = props.filter((p) => counts[p] === 0).map((p) => t(PROP_TO_ELEMENT_KEY[p]));

  const sortedByScore = [...props].sort((a, b) => scores[b] - scores[a]);
  const strongest = t(PROP_TO_ELEMENT_KEY[sortedByScore[0]]);
  const weakest = t(PROP_TO_ELEMENT_KEY[sortedByScore[sortedByScore.length - 1]]);

  // 计算同党（比劫 + 印枭）与异党（食伤 + 财才 + 官杀）力量对比
  const dmElemKey = heavenlyStems[daily[0]].fiveElement;
  const dmIdx = FIVE_ELEMENTS.indexOf(dmElemKey);
  const resourceElemKey = FIVE_ELEMENTS[fixIndex(dmIdx - 1, 5)]; // 生我（印枭）
  const outputElemKey = FIVE_ELEMENTS[fixIndex(dmIdx + 1, 5)]; // 我生（食伤）
  const wealthElemKey = FIVE_ELEMENTS[fixIndex(dmIdx + 2, 5)]; // 我克（财星）
  const officerElemKey = FIVE_ELEMENTS[fixIndex(dmIdx + 3, 5)]; // 克我（官杀）

  const dmProp = ELEMENT_KEY_TO_PROP[dmElemKey];
  const resourceProp = ELEMENT_KEY_TO_PROP[resourceElemKey];

  const samePartyScore = Number((rawScores[dmProp] + rawScores[resourceProp]).toFixed(1));
  const oppositePartyScore = Number((100 - samePartyScore).toFixed(1));

  let strengthKey: 'strong' | 'weak' | 'balanced';
  let favorableKeys: FiveElementKey[];
  let unfavorableKeys: FiveElementKey[];

  if (samePartyScore >= 53) {
    strengthKey = 'strong';
    // 身强宜克泄耗（官杀、食伤、财星）
    favorableKeys = [outputElemKey, wealthElemKey, officerElemKey];
    unfavorableKeys = [dmElemKey, resourceElemKey];
  } else if (samePartyScore <= 45) {
    strengthKey = 'weak';
    // 身弱宜生扶（印枭、比劫）
    favorableKeys = [resourceElemKey, dmElemKey];
    unfavorableKeys = [officerElemKey, wealthElemKey, outputElemKey];
  } else {
    strengthKey = 'balanced';
    // 中和命局取最弱之扶抑平衡
    favorableKeys = [resourceElemKey, outputElemKey];
    unfavorableKeys = [PROP_TO_ELEMENT_KEY[sortedByScore[0]]];
  }

  return {
    counts,
    scores,
    localizedCounts,
    missing,
    surfaceMissing,
    strongest,
    weakest,
    samePartyScore,
    oppositePartyScore,
    strengthKey,
    strength: t(strengthKey),
    favorableElements: favorableKeys.map((k) => t(k)),
    unfavorableElements: unfavorableKeys.map((k) => t(k)),
  };
};
