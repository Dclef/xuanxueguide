import {
  EARTHLY_BRANCHES,
  EarthlyBranchKey,
  FiveElementKey,
  HeavenlyStemKey,
  ShenShaKey,
  earthlyBranches,
  heavenlyStems,
} from '../data';
import { ShenShaItem } from '../data/types';
import { t } from '../i18n';
import { fixIndex, getNaYinKey, getXunAndKongWang } from '../utils';

/** 神煞吉凶分类表 */
export const SHEN_SHA_CATEGORY: Record<ShenShaKey, 'auspicious' | 'inauspicious' | 'neutral'> = {
  tianYiGuiRen: 'auspicious',
  taiJiGuiRen: 'auspicious',
  wenChangGuiRen: 'auspicious',
  guoYinGuiRen: 'auspicious',
  tianDeGuiRen: 'auspicious',
  yueDeGuiRen: 'auspicious',
  deXiuGuiRen: 'auspicious',
  fuXingGuiRen: 'auspicious',
  luShen: 'auspicious',
  jinYu: 'auspicious',
  jiangXing: 'auspicious',
  hongLuan: 'auspicious',
  tianXi: 'auspicious',
  tianYi: 'auspicious',
  tianShe: 'auspicious',
  xueTang: 'auspicious',
  ciGuan: 'auspicious',
  tianChuGuiRen: 'auspicious',
  yiMa: 'neutral',
  taoHua: 'neutral',
  huaGai: 'neutral',
  kuiGang: 'neutral',
  yangRen: 'inauspicious',
  feiRen: 'inauspicious',
  piMa: 'inauspicious',
  jieSha: 'inauspicious',
  zaiSha: 'inauspicious',
  wangShen: 'inauspicious',
  guChen: 'inauspicious',
  guaSu: 'inauspicious',
  yinYangChaCuo: 'inauspicious',
  shiEDaBai: 'inauspicious',
  guLuan: 'inauspicious',
  hongYan: 'inauspicious',
  kongWang: 'inauspicious',
};

/** 天德贵人查法表（按月支查本柱天干或地支） */
const TIAN_DE_MAP: Record<EarthlyBranchKey, HeavenlyStemKey | EarthlyBranchKey> = {
  yinEarthly: 'dingHeavenly',
  maoEarthly: 'shenEarthly',
  chenEarthly: 'renHeavenly',
  siEarthly: 'xinHeavenly',
  wuEarthly: 'haiEarthly',
  weiEarthly: 'jiaHeavenly',
  shenEarthly: 'guiHeavenly',
  youEarthly: 'yinEarthly',
  xuEarthly: 'bingHeavenly',
  haiEarthly: 'yiHeavenly',
  ziEarthly: 'siEarthly',
  chouEarthly: 'gengHeavenly',
};

/** 月德贵人查法表（按月支查本柱天干） */
const YUE_DE_MAP: Record<EarthlyBranchKey, HeavenlyStemKey> = {
  yinEarthly: 'bingHeavenly',
  wuEarthly: 'bingHeavenly',
  xuEarthly: 'bingHeavenly',
  shenEarthly: 'renHeavenly',
  ziEarthly: 'renHeavenly',
  chenEarthly: 'renHeavenly',
  haiEarthly: 'jiaHeavenly',
  maoEarthly: 'jiaHeavenly',
  weiEarthly: 'jiaHeavenly',
  siEarthly: 'gengHeavenly',
  youEarthly: 'gengHeavenly',
  chouEarthly: 'gengHeavenly',
};

/** 德秀贵人查法表（按月支三合局查天干） */
const DE_XIU_MAP: Record<EarthlyBranchKey, readonly HeavenlyStemKey[]> = {
  yinEarthly: ['bingHeavenly', 'dingHeavenly', 'wuHeavenly', 'guiHeavenly'],
  wuEarthly: ['bingHeavenly', 'dingHeavenly', 'wuHeavenly', 'guiHeavenly'],
  xuEarthly: ['bingHeavenly', 'dingHeavenly', 'wuHeavenly', 'guiHeavenly'],
  shenEarthly: ['renHeavenly', 'guiHeavenly', 'wuHeavenly', 'jiHeavenly', 'bingHeavenly', 'xinHeavenly'],
  ziEarthly: ['renHeavenly', 'guiHeavenly', 'wuHeavenly', 'jiHeavenly', 'bingHeavenly', 'xinHeavenly'],
  chenEarthly: ['renHeavenly', 'guiHeavenly', 'wuHeavenly', 'jiHeavenly', 'bingHeavenly', 'xinHeavenly'],
  siEarthly: ['gengHeavenly', 'xinHeavenly', 'yiHeavenly'],
  youEarthly: ['gengHeavenly', 'xinHeavenly', 'yiHeavenly'],
  chouEarthly: ['gengHeavenly', 'xinHeavenly', 'yiHeavenly'],
  haiEarthly: ['jiaHeavenly', 'yiHeavenly', 'dingHeavenly', 'renHeavenly'],
  maoEarthly: ['jiaHeavenly', 'yiHeavenly', 'dingHeavenly', 'renHeavenly'],
  weiEarthly: ['jiaHeavenly', 'yiHeavenly', 'dingHeavenly', 'renHeavenly'],
};

/** 天赦日查法表（四季月支对应日/柱干支） */
const TIAN_SHE_MAP: Record<EarthlyBranchKey, [HeavenlyStemKey, EarthlyBranchKey]> = {
  yinEarthly: ['wuHeavenly', 'yinEarthly'],
  maoEarthly: ['wuHeavenly', 'yinEarthly'],
  chenEarthly: ['wuHeavenly', 'yinEarthly'],
  siEarthly: ['jiaHeavenly', 'wuEarthly'],
  wuEarthly: ['jiaHeavenly', 'wuEarthly'],
  weiEarthly: ['jiaHeavenly', 'wuEarthly'],
  shenEarthly: ['wuHeavenly', 'shenEarthly'],
  youEarthly: ['wuHeavenly', 'shenEarthly'],
  xuEarthly: ['wuHeavenly', 'shenEarthly'],
  haiEarthly: ['jiaHeavenly', 'ziEarthly'],
  ziEarthly: ['jiaHeavenly', 'ziEarthly'],
  chouEarthly: ['jiaHeavenly', 'ziEarthly'],
};

/** 魁罡四日 */
const KUI_GANG_PAIRS: ReadonlyArray<readonly [HeavenlyStemKey, EarthlyBranchKey]> = [
  ['renHeavenly', 'chenEarthly'],
  ['gengHeavenly', 'xuEarthly'],
  ['gengHeavenly', 'chenEarthly'],
  ['wuHeavenly', 'xuEarthly'],
];

/** 阴阳差错十二日 */
const YIN_YANG_CHA_CUO_PAIRS: ReadonlyArray<readonly [HeavenlyStemKey, EarthlyBranchKey]> = [
  ['bingHeavenly', 'ziEarthly'],
  ['dingHeavenly', 'chouEarthly'],
  ['wuHeavenly', 'yinEarthly'],
  ['xinHeavenly', 'maoEarthly'],
  ['renHeavenly', 'chenEarthly'],
  ['guiHeavenly', 'siEarthly'],
  ['bingHeavenly', 'wuEarthly'],
  ['dingHeavenly', 'weiEarthly'],
  ['wuHeavenly', 'shenEarthly'],
  ['xinHeavenly', 'youEarthly'],
  ['renHeavenly', 'xuEarthly'],
  ['guiHeavenly', 'haiEarthly'],
];

/** 十恶大败十日 */
const SHI_E_DA_BAI_PAIRS: ReadonlyArray<readonly [HeavenlyStemKey, EarthlyBranchKey]> = [
  ['jiaHeavenly', 'chenEarthly'],
  ['yiHeavenly', 'siEarthly'],
  ['bingHeavenly', 'shenEarthly'],
  ['dingHeavenly', 'haiEarthly'],
  ['wuHeavenly', 'xuEarthly'],
  ['jiHeavenly', 'chouEarthly'],
  ['gengHeavenly', 'chenEarthly'],
  ['xinHeavenly', 'siEarthly'],
  ['renHeavenly', 'shenEarthly'],
  ['guiHeavenly', 'haiEarthly'],
];

/** 孤鸾八日 */
const GU_LUAN_PAIRS: ReadonlyArray<readonly [HeavenlyStemKey, EarthlyBranchKey]> = [
  ['yiHeavenly', 'siEarthly'],
  ['dingHeavenly', 'siEarthly'],
  ['xinHeavenly', 'haiEarthly'],
  ['wuHeavenly', 'shenEarthly'],
  ['renHeavenly', 'yinEarthly'],
  ['wuHeavenly', 'wuEarthly'],
  ['renHeavenly', 'ziEarthly'],
  ['bingHeavenly', 'wuEarthly'],
];

/** 纳音内部 Key 对应的五行 */
export const getNaYinElementKey = (stemKey: HeavenlyStemKey, branchKey: EarthlyBranchKey): FiveElementKey => {
  const naYinKey = getNaYinKey(stemKey, branchKey);
  if (naYinKey.endsWith('Jin')) return 'metalElement';
  if (naYinKey.endsWith('Mu')) return 'woodElement';
  if (naYinKey.endsWith('Shui')) return 'waterElement';
  if (naYinKey.endsWith('Huo')) return 'fireElement';
  return 'earthElement';
};

const XUE_TANG_BRANCH: Record<FiveElementKey, EarthlyBranchKey> = {
  metalElement: 'siEarthly',
  woodElement: 'haiEarthly',
  waterElement: 'shenEarthly',
  earthElement: 'shenEarthly',
  fireElement: 'yinEarthly',
};

const CI_GUAN_BRANCH: Record<FiveElementKey, EarthlyBranchKey> = {
  metalElement: 'shenEarthly',
  woodElement: 'yinEarthly',
  waterElement: 'haiEarthly',
  earthElement: 'haiEarthly',
  fireElement: 'siEarthly',
};

/** 天厨贵人查法表（食神建禄之宫：甲丙在巳，乙丁在午，戊在申，己在酉，庚在亥，辛在子，壬在寅，癸在卯） */
const TIAN_CHU_BRANCH: Record<HeavenlyStemKey, EarthlyBranchKey> = {
  jiaHeavenly: 'siEarthly',
  bingHeavenly: 'siEarthly',
  yiHeavenly: 'wuEarthly',
  dingHeavenly: 'wuEarthly',
  wuHeavenly: 'shenEarthly',
  jiHeavenly: 'youEarthly',
  gengHeavenly: 'haiEarthly',
  xinHeavenly: 'ziEarthly',
  renHeavenly: 'yinEarthly',
  guiHeavenly: 'maoEarthly',
};

export interface ShenShaContext {
  yearStem: HeavenlyStemKey;
  yearBranch: EarthlyBranchKey;
  monthStem: HeavenlyStemKey;
  monthBranch: EarthlyBranchKey;
  dayStem: HeavenlyStemKey;
  dayBranch: EarthlyBranchKey;
}

const matchesPair = (
  list: ReadonlyArray<readonly [HeavenlyStemKey, EarthlyBranchKey]>,
  stem: HeavenlyStemKey,
  branch: EarthlyBranchKey,
): boolean => list.some(([s, b]) => s === stem && b === branch);

/**
 * 计算单柱（原局某柱或运限某柱）的神煞列表
 *
 * @param context 原局年柱、月柱、日柱基准
 * @param targetStem 目标柱天干
 * @param targetBranch 目标柱地支
 * @param pillarType `'year' | 'month' | 'day' | 'hour' | 'horoscope'`
 */
export const getPillarShenSha = (
  context: ShenShaContext,
  targetStem: HeavenlyStemKey,
  targetBranch: EarthlyBranchKey,
  pillarType: 'year' | 'month' | 'day' | 'hour' | 'horoscope' = 'horoscope',
): ShenShaItem[] => {
  const foundKeys = new Set<ShenShaKey>();
  const { yearStem, yearBranch, monthBranch, dayStem, dayBranch } = context;

  // 1. 年干与日干同查：天乙贵人、太极贵人、文昌贵人、国印贵人、福星贵人
  for (const baseStem of [yearStem, dayStem]) {
    const meta = heavenlyStems[baseStem];
    if (meta.tianYiBranches.includes(targetBranch)) foundKeys.add('tianYiGuiRen');
    if (meta.taiJiBranches.includes(targetBranch)) foundKeys.add('taiJiGuiRen');
    if (meta.wenChangBranch === targetBranch) foundKeys.add('wenChangGuiRen');
    if (meta.guoYinBranch === targetBranch) foundKeys.add('guoYinGuiRen');
    if (meta.fuXingBranches.includes(targetBranch)) foundKeys.add('fuXingGuiRen');
  }

  // 2. 日干专查：禄神、羊刃、飞刃、金舆、红艳、天厨贵人
  const dayStemMeta = heavenlyStems[dayStem];
  if (dayStemMeta.luBranch === targetBranch) foundKeys.add('luShen');
  if (dayStemMeta.yangRenBranch === targetBranch) foundKeys.add('yangRen');
  if (earthlyBranches[dayStemMeta.yangRenBranch].clash === targetBranch) foundKeys.add('feiRen');
  if (dayStemMeta.jinYuBranch === targetBranch) foundKeys.add('jinYu');
  if (dayStemMeta.hongYanBranch === targetBranch) foundKeys.add('hongYan');
  if (TIAN_CHU_BRANCH[dayStem] === targetBranch || TIAN_CHU_BRANCH[yearStem] === targetBranch) {
    foundKeys.add('tianChuGuiRen');
  }

  // 3. 年支与日支同查：驿马、桃花、华盖、将星、劫煞、灾煞、亡神
  for (const baseBranch of [yearBranch, dayBranch]) {
    // 年支不自查同柱桃花/驿马（通常以年支查月日时，以日支查年月时，运限则全查）
    if (
      (pillarType === 'year' && baseBranch === yearBranch && baseBranch !== dayBranch) ||
      (pillarType === 'day' && baseBranch === dayBranch && baseBranch !== yearBranch)
    ) {
      // 华盖、将星允许本柱自见，其余四柱互查更为严谨；此处对华盖、将星保持全查，对驿马、桃花、三煞按互查+运限全查
      const meta = earthlyBranches[baseBranch];
      if (meta.huaGai === targetBranch) foundKeys.add('huaGai');
      if (meta.jiangXing === targetBranch) foundKeys.add('jiangXing');
      continue;
    }
    const meta = earthlyBranches[baseBranch];
    if (meta.yiMa === targetBranch) foundKeys.add('yiMa');
    if (meta.taoHua === targetBranch) foundKeys.add('taoHua');
    if (meta.huaGai === targetBranch) foundKeys.add('huaGai');
    if (meta.jiangXing === targetBranch) foundKeys.add('jiangXing');
    if (meta.jieSha === targetBranch) foundKeys.add('jieSha');
    if (meta.zaiSha === targetBranch) foundKeys.add('zaiSha');
    if (meta.wangShen === targetBranch) foundKeys.add('wangShen');
  }

  // 4. 年支专查：孤辰、寡宿、红鸾、天喜、披麻
  const yearBranchMeta = earthlyBranches[yearBranch];
  if (yearBranchMeta.guChen === targetBranch) foundKeys.add('guChen');
  if (yearBranchMeta.guaSu === targetBranch) foundKeys.add('guaSu');
  if (yearBranchMeta.hongLuan === targetBranch) foundKeys.add('hongLuan');
  if (yearBranchMeta.tianXi === targetBranch) foundKeys.add('tianXi');
  const piMaBranch = EARTHLY_BRANCHES[fixIndex(EARTHLY_BRANCHES.indexOf(yearBranch) - 3, 12)];
  if (pillarType !== 'year' && targetBranch === piMaBranch) foundKeys.add('piMa');

  // 5. 月支专查：天德贵人、月德贵人、德秀贵人、天医、天赦
  const tianDeTarget = TIAN_DE_MAP[monthBranch];
  if (tianDeTarget === targetStem || tianDeTarget === targetBranch) {
    foundKeys.add('tianDeGuiRen');
  }
  if (YUE_DE_MAP[monthBranch] === targetStem) {
    foundKeys.add('yueDeGuiRen');
  }
  if (DE_XIU_MAP[monthBranch].includes(targetStem)) {
    foundKeys.add('deXiuGuiRen');
  }
  const tianYiBranch = EARTHLY_BRANCHES[fixIndex(EARTHLY_BRANCHES.indexOf(monthBranch) - 1, 12)];
  if (pillarType !== 'month' && targetBranch === tianYiBranch) {
    foundKeys.add('tianYi');
  }
  const [sheStem, sheBranch] = TIAN_SHE_MAP[monthBranch];
  if (targetStem === sheStem && targetBranch === sheBranch) {
    foundKeys.add('tianShe');
  }

  // 6. 学堂、词馆（以年柱纳音五行查地支）
  const yearNaYinElem = getNaYinElementKey(yearStem, yearBranch);
  if (XUE_TANG_BRANCH[yearNaYinElem] === targetBranch) {
    foundKeys.add('xueTang');
  }
  if (CI_GUAN_BRANCH[yearNaYinElem] === targetBranch) {
    foundKeys.add('ciGuan');
  }

  // 7. 日柱/时柱专有神煞：魁罡、阴阳差错、十恶大败、孤鸾
  if (pillarType === 'day') {
    if (matchesPair(KUI_GANG_PAIRS, targetStem, targetBranch)) foundKeys.add('kuiGang');
    if (matchesPair(YIN_YANG_CHA_CUO_PAIRS, targetStem, targetBranch)) foundKeys.add('yinYangChaCuo');
    if (matchesPair(SHI_E_DA_BAI_PAIRS, targetStem, targetBranch)) foundKeys.add('shiEDaBai');
    if (matchesPair(GU_LUAN_PAIRS, targetStem, targetBranch)) foundKeys.add('guLuan');
  } else if (pillarType === 'hour') {
    if (matchesPair(GU_LUAN_PAIRS, targetStem, targetBranch)) foundKeys.add('guLuan');
  }

  // 8. 空亡（日柱旬空查年月时运，年柱旬空查月日时运）
  const dayKw = getXunAndKongWang(dayStem, dayBranch).kongWangKeys;
  const yearKw = getXunAndKongWang(yearStem, yearBranch).kongWangKeys;
  if (
    (pillarType !== 'day' && dayKw.includes(targetBranch)) ||
    (pillarType !== 'year' && yearKw.includes(targetBranch))
  ) {
    foundKeys.add('kongWang');
  }

  return Array.from(foundKeys).map((key) => ({
    name: t(key),
    key,
    category: SHEN_SHA_CATEGORY[key],
  }));
};
