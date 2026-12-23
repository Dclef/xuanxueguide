import {
  DIRECTIONAL_COMBINES,
  EarthlyBranchKey,
  FIVE_ELEMENTS,
  HeavenlyStemKey,
  TRIPLE_COMBINES,
  earthlyBranches,
  heavenlyStems,
} from '../data';
import { Interaction } from '../data/types';
import { t } from '../i18n';
import { fixIndex } from '../utils';

export interface PillarNode {
  key: string;
  label: string;
  stemKey: HeavenlyStemKey;
  branchKey: EarthlyBranchKey;
}

/**
 * 判断两个天干是否存在相克关系（隔一相克）
 */
export const isStemControlling = (stemA: HeavenlyStemKey, stemB: HeavenlyStemKey): boolean => {
  const elemA = FIVE_ELEMENTS.indexOf(heavenlyStems[stemA].fiveElement);
  const elemB = FIVE_ELEMENTS.indexOf(heavenlyStems[stemB].fiveElement);
  const diff = fixIndex(elemB - elemA, 5);
  return diff === 2 || diff === 3;
};

/**
 * 检测一组柱之间的天干地支刑冲合会关系
 *
 * @param nodes 柱节点数组
 * @param crossOnly 若提供 `natalCount`，则仅返回涉及运限柱与原局柱（或运限内部大运与流年）的跨盘交互关系
 */
export const detectInteractions = (nodes: PillarNode[], natalCount?: number): Interaction[] => {
  const interactions: Interaction[] = [];
  const isCrossPair = (i: number, j: number): boolean => {
    if (natalCount === undefined) return true;
    return i >= natalCount || j >= natalCount;
  };

  // 1. 两两成对关系：天干五合、天干相冲、地支六合、地支六冲、地支六害、地支六破、天克地冲、自刑与子卯刑
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (!isCrossPair(i, j)) continue;

      const a = nodes[i];
      const b = nodes[j];
      const aStemMeta = heavenlyStems[a.stemKey];
      const aBranchMeta = earthlyBranches[a.branchKey];
      const orderedStems: [string, string] =
        aStemMeta.index <= heavenlyStems[b.stemKey].index
          ? [t(a.stemKey), t(b.stemKey)]
          : [t(b.stemKey), t(a.stemKey)];
      const orderedBranches: [string, string] =
        aBranchMeta.index <= earthlyBranches[b.branchKey].index
          ? [t(a.branchKey), t(b.branchKey)]
          : [t(b.branchKey), t(a.branchKey)];

      // 岁运并临（大运与流年干支完全一致）
      if (
        ((a.key === 'decadal' && b.key === 'yearly') || (a.key === 'yearly' && b.key === 'decadal')) &&
        a.stemKey === b.stemKey &&
        a.branchKey === b.branchKey
      ) {
        const gz = `${t(a.stemKey)}${t(a.branchKey)}`;
        interactions.push({
          typeKey: 'suiYunBingLin',
          type: t('suiYunBingLin'),
          pillars: [a.key, b.key],
          targets: [gz, gz],
          description: `${a.label}/${b.label} ${t('suiYunBingLin')} (${gz})`,
        });
      }

      // 天干五合
      if (aStemMeta.combinesWith === b.stemKey) {
        const resElemKey = aStemMeta.combineElement;
        const resElem = t(resElemKey);
        interactions.push({
          typeKey: 'stemCombine',
          type: t('stemCombine'),
          pillars: [a.key, b.key],
          targets: orderedStems,
          resultElement: resElem,
          resultElementKey: resElemKey,
          description: `${a.label}${t(a.stemKey)} + ${b.label}${t(b.stemKey)} -> ${t('stemCombine')}(${resElem})`,
        });
      }

      // 天干相冲
      if (aStemMeta.clashesWith === b.stemKey) {
        interactions.push({
          typeKey: 'stemClash',
          type: t('stemClash'),
          pillars: [a.key, b.key],
          targets: orderedStems,
          description: `${a.label}${t(a.stemKey)} vs ${b.label}${t(b.stemKey)} -> ${t('stemClash')}`,
        });
      }

      // 地支六合
      if (aBranchMeta.sixCombine.branch === b.branchKey) {
        const resElemKey = aBranchMeta.sixCombine.element;
        const resElem = t(resElemKey);
        interactions.push({
          typeKey: 'branchSixCombine',
          type: t('branchSixCombine'),
          pillars: [a.key, b.key],
          targets: orderedBranches,
          resultElement: resElem,
          resultElementKey: resElemKey,
          description: `${a.label}${t(a.branchKey)} + ${b.label}${t(b.branchKey)} -> ${t('branchSixCombine')}(${resElem})`,
        });
      }

      // 地支六冲 & 天克地冲
      if (aBranchMeta.clash === b.branchKey) {
        interactions.push({
          typeKey: 'branchClash',
          type: t('branchClash'),
          pillars: [a.key, b.key],
          targets: orderedBranches,
          description: `${a.label}${t(a.branchKey)} vs ${b.label}${t(b.branchKey)} -> ${t('branchClash')}`,
        });

        if (aStemMeta.clashesWith === b.stemKey || isStemControlling(a.stemKey, b.stemKey)) {
          interactions.push({
            typeKey: 'tianKeDiChong',
            type: t('tianKeDiChong'),
            pillars: [a.key, b.key],
            targets: [`${t(a.stemKey)}${t(a.branchKey)}`, `${t(b.stemKey)}${t(b.branchKey)}`],
            description: `${a.label}${t(a.stemKey)}${t(a.branchKey)} vs ${b.label}${t(b.stemKey)}${t(b.branchKey)} -> ${t('tianKeDiChong')}`,
          });
        }
      }

      // 地支相刑（子卯刑、辰午酉亥自刑、寅巳/巳申/寅申、丑戌/戌未/丑未相刑）
      const pairBranches = [a.branchKey, b.branchKey];
      const isZiMao = pairBranches.includes('ziEarthly') && pairBranches.includes('maoEarthly');
      const isSelfPunish =
        a.branchKey === b.branchKey &&
        (['chenEarthly', 'wuEarthly', 'youEarthly', 'haiEarthly'] as EarthlyBranchKey[]).includes(a.branchKey);
      const isYinSiShenPair =
        a.branchKey !== b.branchKey &&
        pairBranches.every((br) => (['yinEarthly', 'siEarthly', 'shenEarthly'] as EarthlyBranchKey[]).includes(br));
      const isChouWeiXuPair =
        a.branchKey !== b.branchKey &&
        pairBranches.every((br) => (['chouEarthly', 'weiEarthly', 'xuEarthly'] as EarthlyBranchKey[]).includes(br));

      if (isZiMao || isSelfPunish || isYinSiShenPair || isChouWeiXuPair) {
        interactions.push({
          typeKey: 'branchPunish',
          type: t('branchPunish'),
          pillars: [a.key, b.key],
          targets: orderedBranches,
          description: `${a.label}${t(a.branchKey)} & ${b.label}${t(b.branchKey)} -> ${t('branchPunish')}`,
        });
      }

      // 地支六害
      if (aBranchMeta.harm === b.branchKey) {
        interactions.push({
          typeKey: 'branchHarm',
          type: t('branchHarm'),
          pillars: [a.key, b.key],
          targets: orderedBranches,
          description: `${a.label}${t(a.branchKey)} & ${b.label}${t(b.branchKey)} -> ${t('branchHarm')}`,
        });
      }

      // 地支六破
      if (aBranchMeta.breakBranch === b.branchKey) {
        interactions.push({
          typeKey: 'branchBreak',
          type: t('branchBreak'),
          pillars: [a.key, b.key],
          targets: orderedBranches,
          description: `${a.label}${t(a.branchKey)} & ${b.label}${t(b.branchKey)} -> ${t('branchBreak')}`,
        });
      }

      // 地支暗合（寅丑、午亥、卯申、子巳）
      const hiddenPairs: ReadonlyArray<readonly [EarthlyBranchKey, EarthlyBranchKey]> = [
        ['yinEarthly', 'chouEarthly'],
        ['wuEarthly', 'haiEarthly'],
        ['maoEarthly', 'shenEarthly'],
        ['ziEarthly', 'siEarthly'],
      ];
      if (
        hiddenPairs.some(
          ([x, y]) => (a.branchKey === x && b.branchKey === y) || (a.branchKey === y && b.branchKey === x),
        )
      ) {
        interactions.push({
          typeKey: 'branchHiddenCombine',
          type: t('branchHiddenCombine'),
          pillars: [a.key, b.key],
          targets: orderedBranches,
          description: `${orderedBranches.join('')}${t('branchHiddenCombine')}`,
        });
      }
    }
  }

  // 2. 三合局、半合局与三会方
  for (const triple of TRIPLE_COMBINES) {
    const [b1, b2, b3] = triple.branches; // b2 为中神（子、卯、午、酉）
    const matched1 = nodes.map((n, idx) => ({ n, idx })).filter((item) => item.n.branchKey === b1);
    const matched2 = nodes.map((n, idx) => ({ n, idx })).filter((item) => item.n.branchKey === b2);
    const matched3 = nodes.map((n, idx) => ({ n, idx })).filter((item) => item.n.branchKey === b3);

    if (matched1.length > 0 && matched2.length > 0 && matched3.length > 0) {
      const allParticipants = [...matched1, ...matched2, ...matched3];
      if (natalCount === undefined || allParticipants.some((item) => item.idx >= natalCount)) {
        const resElem = t(triple.element);
        interactions.push({
          typeKey: 'branchTripleCombine',
          type: t('branchTripleCombine'),
          pillars: Array.from(new Set(allParticipants.map((item) => item.n.key))),
          targets: [t(b1), t(b2), t(b3)],
          resultElement: resElem,
          resultElementKey: triple.element,
          description: `${t(b1)}${t(b2)}${t(b3)} -> ${t('branchTripleCombine')}(${resElem})`,
        });
      }
    } else if (matched2.length > 0) {
      // 含中神的半合局（生地半合 b1+b2 或 墓地半合 b2+b3）
      for (const otherMatched of [matched1, matched3]) {
        if (otherMatched.length > 0) {
          const allParticipants = [...otherMatched, ...matched2];
          if (natalCount === undefined || allParticipants.some((item) => item.idx >= natalCount)) {
            const resElem = t(triple.element);
            const firstOther = otherMatched[0];
            const firstMid = matched2[0];
            interactions.push({
              typeKey: 'branchHalfCombine',
              type: t('branchHalfCombine'),
              pillars: Array.from(new Set(allParticipants.map((item) => item.n.key))),
              targets: [t(firstOther.n.branchKey), t(firstMid.n.branchKey)],
              resultElement: resElem,
              resultElementKey: triple.element,
              description: `${t(firstOther.n.branchKey)}${t(firstMid.n.branchKey)} -> ${t('branchHalfCombine')}(${resElem})`,
            });
          }
        }
      }
    }
  }

  for (const dir of DIRECTIONAL_COMBINES) {
    const [b1, b2, b3] = dir.branches;
    const matched1 = nodes.map((n, idx) => ({ n, idx })).filter((item) => item.n.branchKey === b1);
    const matched2 = nodes.map((n, idx) => ({ n, idx })).filter((item) => item.n.branchKey === b2);
    const matched3 = nodes.map((n, idx) => ({ n, idx })).filter((item) => item.n.branchKey === b3);

    if (matched1.length > 0 && matched2.length > 0 && matched3.length > 0) {
      const allParticipants = [...matched1, ...matched2, ...matched3];
      if (natalCount === undefined || allParticipants.some((item) => item.idx >= natalCount)) {
        const resElem = t(dir.element);
        interactions.push({
          typeKey: 'branchDirectional',
          type: t('branchDirectional'),
          pillars: Array.from(new Set(allParticipants.map((item) => item.n.key))),
          targets: [t(b1), t(b2), t(b3)],
          resultElement: resElem,
          resultElementKey: dir.element,
          description: `${t(b1)}${t(b2)}${t(b3)} -> ${t('branchDirectional')}(${resElem})`,
        });
      }
    }
  }

  return interactions;
};
