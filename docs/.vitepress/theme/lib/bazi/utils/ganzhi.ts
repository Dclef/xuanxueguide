import {
  CHANG_SHENG_12,
  ChangSheng12Key,
  EARTHLY_BRANCHES,
  EarthlyBranchKey,
  FIVE_ELEMENTS,
  FiveElementKey,
  HEAVENLY_STEMS,
  HeavenlyStemKey,
  NA_YIN_KEYS,
  NaYinKey,
  TenGodKey,
  earthlyBranches,
  heavenlyStems,
} from '../data';
import { ExtraPillarInfo, HiddenStem } from '../data/types';
import { kot, t } from '../i18n';

/**
 * 修正循环索引，确保返回值落在 `[0, max - 1]` 范围内。
 */
export const fixIndex = (index: number, max: number = 12): number => {
  return ((index % max) + max) % max;
};

/**
 * 将中文或任意语言天干转换为标准 Key
 */
export const toStemKey = (stem: string): HeavenlyStemKey => {
  const key = kot<HeavenlyStemKey>(stem, 'Heavenly');
  if (!HEAVENLY_STEMS.includes(key)) {
    throw new Error(`invalid heavenlyStem: ${stem}`);
  }
  return key;
};

/**
 * 将中文或任意语言地支转换为标准 Key
 */
export const toBranchKey = (branch: string): EarthlyBranchKey => {
  const key = kot<EarthlyBranchKey>(branch, 'Earthly');
  if (!EARTHLY_BRANCHES.includes(key)) {
    throw new Error(`invalid earthlyBranch: ${branch}`);
  }
  return key;
};

/**
 * 格式化干支组合文本（单字语言紧密拼接，多字符语言以空格分隔）
 */
export const formatGanZhi = (stemKey: HeavenlyStemKey, branchKey: EarthlyBranchKey): string => {
  const s = t(stemKey);
  const b = t(branchKey);
  if (s.length > 1 || b.length > 1) {
    return `${s} ${b}`;
  }
  return `${s}${b}`;
};

/**
 * 获取干支在六十甲子中的序号 (0~59)
 */
export const getJiaZiIndex = (stemKey: HeavenlyStemKey, branchKey: EarthlyBranchKey): number => {
  const sIdx = HEAVENLY_STEMS.indexOf(stemKey);
  const bIdx = EARTHLY_BRANCHES.indexOf(branchKey);
  if (sIdx < 0 || bIdx < 0 || sIdx % 2 !== bIdx % 2) {
    throw new Error(`invalid ganZhi pair: ${stemKey}-${branchKey}`);
  }
  for (let i = 0; i < 60; i++) {
    if (i % 10 === sIdx && i % 12 === bIdx) {
      return i;
    }
  }
  return 0;
};

/**
 * 获取纳音内部 Key
 */
export const getNaYinKey = (stemKey: HeavenlyStemKey, branchKey: EarthlyBranchKey): NaYinKey => {
  const idx = getJiaZiIndex(stemKey, branchKey);
  return NA_YIN_KEYS[Math.floor(idx / 2)];
};

/**
 * 获取某柱所在旬及旬空（空亡）地支
 */
export const getXunAndKongWang = (
  stemKey: HeavenlyStemKey,
  branchKey: EarthlyBranchKey,
): {
  xun: string;
  kongWangKeys: [EarthlyBranchKey, EarthlyBranchKey];
  kongWang: [string, string];
} => {
  const sIdx = HEAVENLY_STEMS.indexOf(stemKey);
  const bIdx = EARTHLY_BRANCHES.indexOf(branchKey);
  const xunStartBranchIdx = fixIndex(bIdx - sIdx, 12);
  const kw1 = EARTHLY_BRANCHES[fixIndex(xunStartBranchIdx - 2, 12)];
  const kw2 = EARTHLY_BRANCHES[fixIndex(xunStartBranchIdx - 1, 12)];

  return {
    xun: formatGanZhi('jiaHeavenly', EARTHLY_BRANCHES[xunStartBranchIdx]),
    kongWangKeys: [kw1, kw2],
    kongWang: [t(kw1), t(kw2)],
  };
};

/**
 * 计算目标天干相对于日主天干的十神内部 Key
 *
 * 五行顺序：0木 -> 1火 -> 2土 -> 3金 -> 4水（顺生、隔一相克）
 */
export const getTenGodKey = (
  dayMasterKey: HeavenlyStemKey,
  targetStemKey: HeavenlyStemKey,
  isDayMain: boolean = false,
): TenGodKey => {
  if (isDayMain) {
    return 'dayMaster';
  }
  const dmMeta = heavenlyStems[dayMasterKey];
  const targetMeta = heavenlyStems[targetStemKey];
  const dmElemIdx = FIVE_ELEMENTS.indexOf(dmMeta.fiveElement);
  const targetElemIdx = FIVE_ELEMENTS.indexOf(targetMeta.fiveElement);
  const samePolarity = dmMeta.yinYang === targetMeta.yinYang;
  const diff = fixIndex(targetElemIdx - dmElemIdx, 5);

  switch (diff) {
    case 0: // 同我者为比劫
      return samePolarity ? 'biJian' : 'jieCai';
    case 1: // 我生者为食伤
      return samePolarity ? 'shiShen' : 'shangGuan';
    case 2: // 我克者为财才
      return samePolarity ? 'pianCai' : 'zhengCai';
    case 3: // 克我者为官杀
      return samePolarity ? 'qiSha' : 'zhengGuan';
    case 4: // 生我者为印枭
    default:
      return samePolarity ? 'pianYin' : 'zhengYin';
  }
};

/**
 * 计算天干在指定地支上的十二长生状态内部 Key（阳顺阴逆）
 */
export const getChangSheng12Key = (stemKey: HeavenlyStemKey, branchKey: EarthlyBranchKey): ChangSheng12Key => {
  const stemMeta = heavenlyStems[stemKey];
  const startIdx = EARTHLY_BRANCHES.indexOf(stemMeta.changShengStart);
  const targetIdx = EARTHLY_BRANCHES.indexOf(branchKey);
  const offset = stemMeta.yinYang === 'yang' ? fixIndex(targetIdx - startIdx, 12) : fixIndex(startIdx - targetIdx, 12);

  return CHANG_SHENG_12[offset];
};

/**
 * 获取指定地支的藏干及十神列表
 */
export const getHiddenStems = (dayMasterKey: HeavenlyStemKey, branchKey: EarthlyBranchKey): HiddenStem[] => {
  const branchMeta = earthlyBranches[branchKey];

  return branchMeta.hiddenStems.map((item) => {
    const stemMeta = heavenlyStems[item.stem];
    const tenGodKey = getTenGodKey(dayMasterKey, item.stem, false);

    return {
      heavenlyStem: t(item.stem),
      stemKey: item.stem,
      fiveElement: t(stemMeta.fiveElement),
      elementKey: stemMeta.fiveElement,
      yinYang: t(stemMeta.yinYang),
      tenGod: t(tenGodKey),
      tenGodKey,
      type: item.type,
      weight: item.weight,
    };
  });
};

/**
 * 五虎遁：根据年干（或命宫/身宫起干基准）和目标地支推算天干
 * 甲己之年丙作首（寅月起丙寅），乙庚之岁戊为头，丙辛必定寻庚起，丁壬壬位顺行流，若问戊癸何方发，甲寅之上好追求。
 */
export const getFiveTigerStem = (yearStemKey: HeavenlyStemKey, targetBranchKey: EarthlyBranchKey): HeavenlyStemKey => {
  const yearStemIdx = HEAVENLY_STEMS.indexOf(yearStemKey);
  const yinStartStemIdx = ((yearStemIdx % 5) * 2 + 2) % 10;
  const branchOffsetFromYin = fixIndex(EARTHLY_BRANCHES.indexOf(targetBranchKey) - 2, 12);
  return HEAVENLY_STEMS[fixIndex(yinStartStemIdx + branchOffsetFromYin, 10)];
};

/**
 * 五鼠遁：根据日干和时支推算时干
 * 甲己还加甲，乙庚丙作初，丙辛从戊起，丁壬庚子居，戊癸何方发，壬子是真途。
 */
export const getFiveRatStem = (dayStemKey: HeavenlyStemKey, hourBranchKey: EarthlyBranchKey): HeavenlyStemKey => {
  const dayStemIdx = HEAVENLY_STEMS.indexOf(dayStemKey);
  const ziStartStemIdx = ((dayStemIdx % 5) * 2) % 10;
  const branchIdx = EARTHLY_BRANCHES.indexOf(hourBranchKey);
  return HEAVENLY_STEMS[fixIndex(ziStartStemIdx + branchIdx, 10)];
};

/**
 * 构建附加宫位（胎元/胎息/命宫/身宫）信息
 */
const buildExtraPillarInfo = (
  nameKey: string,
  stemKey: HeavenlyStemKey,
  branchKey: EarthlyBranchKey,
): ExtraPillarInfo => {
  const { kongWang } = getXunAndKongWang(stemKey, branchKey);
  return {
    name: t(nameKey),
    heavenlyStem: t(stemKey),
    earthlyBranch: t(branchKey),
    ganZhi: formatGanZhi(stemKey, branchKey),
    naYin: t(getNaYinKey(stemKey, branchKey)),
    kongWang,
  };
};

/**
 * 计算胎元（月干进一位、月支进三位）
 */
export const getTaiYuan = (monthStemKey: HeavenlyStemKey, monthBranchKey: EarthlyBranchKey): ExtraPillarInfo => {
  const stemKey = HEAVENLY_STEMS[fixIndex(HEAVENLY_STEMS.indexOf(monthStemKey) + 1, 10)];
  const branchKey = EARTHLY_BRANCHES[fixIndex(EARTHLY_BRANCHES.indexOf(monthBranchKey) + 3, 12)];
  return buildExtraPillarInfo('taiYuan', stemKey, branchKey);
};

/**
 * 计算胎息（与日柱天干五合、地支六合）
 */
export const getTaiXi = (dayStemKey: HeavenlyStemKey, dayBranchKey: EarthlyBranchKey): ExtraPillarInfo => {
  const stemKey = heavenlyStems[dayStemKey].combinesWith;
  const branchKey = earthlyBranches[dayBranchKey].sixCombine.branch;
  return buildExtraPillarInfo('taiXi', stemKey, branchKey);
};

/**
 * 计算命宫（寅顺数生月，卯上起生时逆数至寅；五虎遁起天干）
 */
export const getMingGong = (
  yearStemKey: HeavenlyStemKey,
  monthBranchKey: EarthlyBranchKey,
  hourBranchKey: EarthlyBranchKey,
): ExtraPillarInfo => {
  const mIdx = EARTHLY_BRANCHES.indexOf(monthBranchKey);
  const hIdx = EARTHLY_BRANCHES.indexOf(hourBranchKey);
  // 以子=0..亥=11计：寅(2)+卯(3)=5，故命宫地支索引 = fixIndex(5 - mIdx - hIdx, 12)
  const mingBranchIdx = fixIndex(5 - mIdx - hIdx, 12);
  const branchKey = EARTHLY_BRANCHES[mingBranchIdx];
  const stemKey = getFiveTigerStem(yearStemKey, branchKey);
  return buildExtraPillarInfo('mingGong', stemKey, branchKey);
};

/**
 * 计算身宫（寅顺数生月，酉上起生时顺数至寅；或子=0计 fixIndex(mIdx + hIdx - 1, 12)？
 * 标准八字身宫口诀：寅起正月顺数至生月，再从生月起子时顺数至生时，即 fixIndex(mIdx + hIdx, 12)）
 */
export const getShenGong = (
  yearStemKey: HeavenlyStemKey,
  monthBranchKey: EarthlyBranchKey,
  hourBranchKey: EarthlyBranchKey,
): ExtraPillarInfo => {
  const mIdx = EARTHLY_BRANCHES.indexOf(monthBranchKey);
  const hIdx = EARTHLY_BRANCHES.indexOf(hourBranchKey);
  const shenBranchIdx = fixIndex(mIdx + hIdx, 12);
  const branchKey = EARTHLY_BRANCHES[shenBranchIdx];
  const stemKey = getFiveTigerStem(yearStemKey, branchKey);
  return buildExtraPillarInfo('shenGong', stemKey, branchKey);
};

/**
 * 格式化四柱干支字符串
 */
export const formatChineseDate = (
  yearly: [HeavenlyStemKey, EarthlyBranchKey],
  monthly: [HeavenlyStemKey, EarthlyBranchKey],
  daily: [HeavenlyStemKey, EarthlyBranchKey],
  hourly: [HeavenlyStemKey, EarthlyBranchKey],
): string => {
  const pillars = [yearly, monthly, daily, hourly];
  const isMultiChar = pillars.some(([s, b]) => t(s).length > 1 || t(b).length > 1);
  if (isMultiChar) {
    return pillars.map(([s, b]) => `${t(s)} ${t(b)}`).join(' - ');
  }
  return pillars.map(([s, b]) => `${t(s)}${t(b)}`).join(' ');
};

export type { FiveElementKey };
