import { EarthlyBranchKey, FiveElementKey, HeavenlyStemKey, YinYangKey, ZodiacKey } from './constants';

export interface HiddenStemDef {
  stem: HeavenlyStemKey;
  /** 本气(main)、中气(middle)、余气(residual) */
  type: 'main' | 'middle' | 'residual';
  /** 藏干力量占比权重（总和为 100） */
  weight: number;
}

export interface EarthlyBranchMeta {
  index: number;
  yinYang: YinYangKey;
  fiveElement: FiveElementKey;
  zodiac: ZodiacKey;
  /** 地支藏干（按本气、中气、余气排列） */
  hiddenStems: readonly HiddenStemDef[];
  /** 六合对象及合化五行 */
  sixCombine: { branch: EarthlyBranchKey; element: FiveElementKey };
  /** 六冲对象 */
  clash: EarthlyBranchKey;
  /** 六害（相穿）对象 */
  harm: EarthlyBranchKey;
  /** 六破对象 */
  breakBranch: EarthlyBranchKey;
  /** 驿马地支 */
  yiMa: EarthlyBranchKey;
  /** 桃花（咸池）地支 */
  taoHua: EarthlyBranchKey;
  /** 华盖地支 */
  huaGai: EarthlyBranchKey;
  /** 将星地支 */
  jiangXing: EarthlyBranchKey;
  /** 劫煞地支 */
  jieSha: EarthlyBranchKey;
  /** 灾煞地支 */
  zaiSha: EarthlyBranchKey;
  /** 亡神地支 */
  wangShen: EarthlyBranchKey;
  /** 孤辰地支 */
  guChen: EarthlyBranchKey;
  /** 寡宿地支 */
  guaSu: EarthlyBranchKey;
  /** 红鸾地支 */
  hongLuan: EarthlyBranchKey;
  /** 天喜地支 */
  tianXi: EarthlyBranchKey;
}

export const earthlyBranches: Record<EarthlyBranchKey, EarthlyBranchMeta> = {
  ziEarthly: {
    index: 0,
    yinYang: 'yang',
    fiveElement: 'waterElement',
    zodiac: 'rat',
    hiddenStems: [{ stem: 'guiHeavenly', type: 'main', weight: 100 }],
    sixCombine: { branch: 'chouEarthly', element: 'earthElement' },
    clash: 'wuEarthly',
    harm: 'weiEarthly',
    breakBranch: 'youEarthly',
    yiMa: 'yinEarthly',
    taoHua: 'youEarthly',
    huaGai: 'chenEarthly',
    jiangXing: 'ziEarthly',
    jieSha: 'siEarthly',
    zaiSha: 'wuEarthly',
    wangShen: 'haiEarthly',
    guChen: 'yinEarthly',
    guaSu: 'xuEarthly',
    hongLuan: 'maoEarthly',
    tianXi: 'youEarthly',
  },
  chouEarthly: {
    index: 1,
    yinYang: 'yin',
    fiveElement: 'earthElement',
    zodiac: 'ox',
    hiddenStems: [
      { stem: 'jiHeavenly', type: 'main', weight: 60 },
      { stem: 'guiHeavenly', type: 'middle', weight: 30 },
      { stem: 'xinHeavenly', type: 'residual', weight: 10 },
    ],
    sixCombine: { branch: 'ziEarthly', element: 'earthElement' },
    clash: 'weiEarthly',
    harm: 'wuEarthly',
    breakBranch: 'chenEarthly',
    yiMa: 'haiEarthly',
    taoHua: 'wuEarthly',
    huaGai: 'chouEarthly',
    jiangXing: 'youEarthly',
    jieSha: 'yinEarthly',
    zaiSha: 'maoEarthly',
    wangShen: 'shenEarthly',
    guChen: 'yinEarthly',
    guaSu: 'xuEarthly',
    hongLuan: 'yinEarthly',
    tianXi: 'shenEarthly',
  },
  yinEarthly: {
    index: 2,
    yinYang: 'yang',
    fiveElement: 'woodElement',
    zodiac: 'tiger',
    hiddenStems: [
      { stem: 'jiaHeavenly', type: 'main', weight: 60 },
      { stem: 'bingHeavenly', type: 'middle', weight: 30 },
      { stem: 'wuHeavenly', type: 'residual', weight: 10 },
    ],
    sixCombine: { branch: 'haiEarthly', element: 'woodElement' },
    clash: 'shenEarthly',
    harm: 'siEarthly',
    breakBranch: 'haiEarthly',
    yiMa: 'shenEarthly',
    taoHua: 'maoEarthly',
    huaGai: 'xuEarthly',
    jiangXing: 'wuEarthly',
    jieSha: 'haiEarthly',
    zaiSha: 'ziEarthly',
    wangShen: 'siEarthly',
    guChen: 'siEarthly',
    guaSu: 'chouEarthly',
    hongLuan: 'chouEarthly',
    tianXi: 'weiEarthly',
  },
  maoEarthly: {
    index: 3,
    yinYang: 'yin',
    fiveElement: 'woodElement',
    zodiac: 'rabbit',
    hiddenStems: [{ stem: 'yiHeavenly', type: 'main', weight: 100 }],
    sixCombine: { branch: 'xuEarthly', element: 'fireElement' },
    clash: 'youEarthly',
    harm: 'chenEarthly',
    breakBranch: 'wuEarthly',
    yiMa: 'siEarthly',
    taoHua: 'ziEarthly',
    huaGai: 'weiEarthly',
    jiangXing: 'maoEarthly',
    jieSha: 'shenEarthly',
    zaiSha: 'youEarthly',
    wangShen: 'yinEarthly',
    guChen: 'siEarthly',
    guaSu: 'chouEarthly',
    hongLuan: 'ziEarthly',
    tianXi: 'wuEarthly',
  },
  chenEarthly: {
    index: 4,
    yinYang: 'yang',
    fiveElement: 'earthElement',
    zodiac: 'dragon',
    hiddenStems: [
      { stem: 'wuHeavenly', type: 'main', weight: 60 },
      { stem: 'yiHeavenly', type: 'middle', weight: 30 },
      { stem: 'guiHeavenly', type: 'residual', weight: 10 },
    ],
    sixCombine: { branch: 'youEarthly', element: 'metalElement' },
    clash: 'xuEarthly',
    harm: 'maoEarthly',
    breakBranch: 'chouEarthly',
    yiMa: 'yinEarthly',
    taoHua: 'youEarthly',
    huaGai: 'chenEarthly',
    jiangXing: 'ziEarthly',
    jieSha: 'siEarthly',
    zaiSha: 'wuEarthly',
    wangShen: 'haiEarthly',
    guChen: 'siEarthly',
    guaSu: 'chouEarthly',
    hongLuan: 'haiEarthly',
    tianXi: 'siEarthly',
  },
  siEarthly: {
    index: 5,
    yinYang: 'yin',
    fiveElement: 'fireElement',
    zodiac: 'snake',
    hiddenStems: [
      { stem: 'bingHeavenly', type: 'main', weight: 60 },
      { stem: 'gengHeavenly', type: 'middle', weight: 30 },
      { stem: 'wuHeavenly', type: 'residual', weight: 10 },
    ],
    sixCombine: { branch: 'shenEarthly', element: 'waterElement' },
    clash: 'haiEarthly',
    harm: 'yinEarthly',
    breakBranch: 'shenEarthly',
    yiMa: 'haiEarthly',
    taoHua: 'wuEarthly',
    huaGai: 'chouEarthly',
    jiangXing: 'youEarthly',
    jieSha: 'yinEarthly',
    zaiSha: 'maoEarthly',
    wangShen: 'shenEarthly',
    guChen: 'shenEarthly',
    guaSu: 'chenEarthly',
    hongLuan: 'xuEarthly',
    tianXi: 'chenEarthly',
  },
  wuEarthly: {
    index: 6,
    yinYang: 'yang',
    fiveElement: 'fireElement',
    zodiac: 'horse',
    hiddenStems: [
      { stem: 'dingHeavenly', type: 'main', weight: 70 },
      { stem: 'jiHeavenly', type: 'middle', weight: 30 },
    ],
    sixCombine: { branch: 'weiEarthly', element: 'fireElement' },
    clash: 'ziEarthly',
    harm: 'chouEarthly',
    breakBranch: 'maoEarthly',
    yiMa: 'shenEarthly',
    taoHua: 'maoEarthly',
    huaGai: 'xuEarthly',
    jiangXing: 'wuEarthly',
    jieSha: 'haiEarthly',
    zaiSha: 'ziEarthly',
    wangShen: 'siEarthly',
    guChen: 'shenEarthly',
    guaSu: 'chenEarthly',
    hongLuan: 'youEarthly',
    tianXi: 'maoEarthly',
  },
  weiEarthly: {
    index: 7,
    yinYang: 'yin',
    fiveElement: 'earthElement',
    zodiac: 'goat',
    hiddenStems: [
      { stem: 'jiHeavenly', type: 'main', weight: 60 },
      { stem: 'dingHeavenly', type: 'middle', weight: 30 },
      { stem: 'yiHeavenly', type: 'residual', weight: 10 },
    ],
    sixCombine: { branch: 'wuEarthly', element: 'fireElement' },
    clash: 'chouEarthly',
    harm: 'ziEarthly',
    breakBranch: 'xuEarthly',
    yiMa: 'siEarthly',
    taoHua: 'ziEarthly',
    huaGai: 'weiEarthly',
    jiangXing: 'maoEarthly',
    jieSha: 'shenEarthly',
    zaiSha: 'youEarthly',
    wangShen: 'yinEarthly',
    guChen: 'shenEarthly',
    guaSu: 'chenEarthly',
    hongLuan: 'shenEarthly',
    tianXi: 'yinEarthly',
  },
  shenEarthly: {
    index: 8,
    yinYang: 'yang',
    fiveElement: 'metalElement',
    zodiac: 'monkey',
    hiddenStems: [
      { stem: 'gengHeavenly', type: 'main', weight: 60 },
      { stem: 'renHeavenly', type: 'middle', weight: 30 },
      { stem: 'wuHeavenly', type: 'residual', weight: 10 },
    ],
    sixCombine: { branch: 'siEarthly', element: 'waterElement' },
    clash: 'yinEarthly',
    harm: 'haiEarthly',
    breakBranch: 'siEarthly',
    yiMa: 'yinEarthly',
    taoHua: 'youEarthly',
    huaGai: 'chenEarthly',
    jiangXing: 'ziEarthly',
    jieSha: 'siEarthly',
    zaiSha: 'wuEarthly',
    wangShen: 'haiEarthly',
    guChen: 'haiEarthly',
    guaSu: 'weiEarthly',
    hongLuan: 'weiEarthly',
    tianXi: 'chouEarthly',
  },
  youEarthly: {
    index: 9,
    yinYang: 'yin',
    fiveElement: 'metalElement',
    zodiac: 'rooster',
    hiddenStems: [{ stem: 'xinHeavenly', type: 'main', weight: 100 }],
    sixCombine: { branch: 'chenEarthly', element: 'metalElement' },
    clash: 'maoEarthly',
    harm: 'xuEarthly',
    breakBranch: 'ziEarthly',
    yiMa: 'haiEarthly',
    taoHua: 'wuEarthly',
    huaGai: 'chouEarthly',
    jiangXing: 'youEarthly',
    jieSha: 'yinEarthly',
    zaiSha: 'maoEarthly',
    wangShen: 'shenEarthly',
    guChen: 'haiEarthly',
    guaSu: 'weiEarthly',
    hongLuan: 'wuEarthly',
    tianXi: 'ziEarthly',
  },
  xuEarthly: {
    index: 10,
    yinYang: 'yang',
    fiveElement: 'earthElement',
    zodiac: 'dog',
    hiddenStems: [
      { stem: 'wuHeavenly', type: 'main', weight: 60 },
      { stem: 'xinHeavenly', type: 'middle', weight: 30 },
      { stem: 'dingHeavenly', type: 'residual', weight: 10 },
    ],
    sixCombine: { branch: 'maoEarthly', element: 'fireElement' },
    clash: 'chenEarthly',
    harm: 'youEarthly',
    breakBranch: 'weiEarthly',
    yiMa: 'shenEarthly',
    taoHua: 'maoEarthly',
    huaGai: 'xuEarthly',
    jiangXing: 'wuEarthly',
    jieSha: 'haiEarthly',
    zaiSha: 'ziEarthly',
    wangShen: 'siEarthly',
    guChen: 'haiEarthly',
    guaSu: 'weiEarthly',
    hongLuan: 'siEarthly',
    tianXi: 'haiEarthly',
  },
  haiEarthly: {
    index: 11,
    yinYang: 'yin',
    fiveElement: 'waterElement',
    zodiac: 'pig',
    hiddenStems: [
      { stem: 'renHeavenly', type: 'main', weight: 70 },
      { stem: 'jiaHeavenly', type: 'middle', weight: 30 },
    ],
    sixCombine: { branch: 'yinEarthly', element: 'woodElement' },
    clash: 'siEarthly',
    harm: 'shenEarthly',
    breakBranch: 'yinEarthly',
    yiMa: 'siEarthly',
    taoHua: 'ziEarthly',
    huaGai: 'weiEarthly',
    jiangXing: 'maoEarthly',
    jieSha: 'shenEarthly',
    zaiSha: 'youEarthly',
    wangShen: 'yinEarthly',
    guChen: 'yinEarthly',
    guaSu: 'xuEarthly',
    hongLuan: 'chenEarthly',
    tianXi: 'xuEarthly',
  },
};

/** 地支三合局表 */
export const TRIPLE_COMBINES: ReadonlyArray<{
  branches: readonly [EarthlyBranchKey, EarthlyBranchKey, EarthlyBranchKey];
  element: FiveElementKey;
}> = [
  { branches: ['shenEarthly', 'ziEarthly', 'chenEarthly'], element: 'waterElement' },
  { branches: ['haiEarthly', 'maoEarthly', 'weiEarthly'], element: 'woodElement' },
  { branches: ['yinEarthly', 'wuEarthly', 'xuEarthly'], element: 'fireElement' },
  { branches: ['siEarthly', 'youEarthly', 'chouEarthly'], element: 'metalElement' },
];

/** 地支三会方表 */
export const DIRECTIONAL_COMBINES: ReadonlyArray<{
  branches: readonly [EarthlyBranchKey, EarthlyBranchKey, EarthlyBranchKey];
  element: FiveElementKey;
}> = [
  { branches: ['yinEarthly', 'maoEarthly', 'chenEarthly'], element: 'woodElement' },
  { branches: ['siEarthly', 'wuEarthly', 'weiEarthly'], element: 'fireElement' },
  { branches: ['shenEarthly', 'youEarthly', 'xuEarthly'], element: 'metalElement' },
  { branches: ['haiEarthly', 'ziEarthly', 'chouEarthly'], element: 'waterElement' },
];
