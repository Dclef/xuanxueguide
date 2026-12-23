import { EarthlyBranchKey, FiveElementKey, HeavenlyStemKey, YinYangKey } from './constants';

export interface HeavenlyStemMeta {
  index: number;
  yinYang: YinYangKey;
  fiveElement: FiveElementKey;
  /** 十二长生起长生之地支（传统阴阳顺逆：甲亥、乙午、丙寅、丁酉、戊寅、己酉、庚巳、辛子、壬申、癸卯） */
  changShengStart: EarthlyBranchKey;
  /** 天干五合对象 */
  combinesWith: HeavenlyStemKey;
  /** 天干五合化神五行 */
  combineElement: FiveElementKey;
  /** 天干相冲对象（甲庚、乙辛、丙壬、丁癸） */
  clashesWith?: HeavenlyStemKey;
  /** 禄神地支 */
  luBranch: EarthlyBranchKey;
  /** 羊刃地支（阳干顺推帝旺，阴干逆推或顺推冠带/临官，此处采用主流子平阳干帝旺/阴干冠带位） */
  yangRenBranch: EarthlyBranchKey;
  /** 天乙贵人地支 */
  tianYiBranches: readonly [EarthlyBranchKey, EarthlyBranchKey];
  /** 太极贵人地支 */
  taiJiBranches: readonly EarthlyBranchKey[];
  /** 文昌贵人地支 */
  wenChangBranch: EarthlyBranchKey;
  /** 金舆地支 */
  jinYuBranch: EarthlyBranchKey;
  /** 国印贵人地支 */
  guoYinBranch: EarthlyBranchKey;
  /** 红艳煞地支 */
  hongYanBranch: EarthlyBranchKey;
  /** 福星贵人地支 */
  fuXingBranches: readonly EarthlyBranchKey[];
}

export const heavenlyStems: Record<HeavenlyStemKey, HeavenlyStemMeta> = {
  jiaHeavenly: {
    index: 0,
    yinYang: 'yang',
    fiveElement: 'woodElement',
    changShengStart: 'haiEarthly',
    combinesWith: 'jiHeavenly',
    combineElement: 'earthElement',
    clashesWith: 'gengHeavenly',
    luBranch: 'yinEarthly',
    yangRenBranch: 'maoEarthly',
    tianYiBranches: ['chouEarthly', 'weiEarthly'],
    taiJiBranches: ['ziEarthly', 'wuEarthly'],
    wenChangBranch: 'siEarthly',
    jinYuBranch: 'chenEarthly',
    guoYinBranch: 'xuEarthly',
    hongYanBranch: 'wuEarthly',
    fuXingBranches: ['yinEarthly', 'ziEarthly'],
  },
  yiHeavenly: {
    index: 1,
    yinYang: 'yin',
    fiveElement: 'woodElement',
    changShengStart: 'wuEarthly',
    combinesWith: 'gengHeavenly',
    combineElement: 'metalElement',
    clashesWith: 'xinHeavenly',
    luBranch: 'maoEarthly',
    yangRenBranch: 'chenEarthly',
    tianYiBranches: ['ziEarthly', 'shenEarthly'],
    taiJiBranches: ['ziEarthly', 'wuEarthly'],
    wenChangBranch: 'wuEarthly',
    jinYuBranch: 'siEarthly',
    guoYinBranch: 'haiEarthly',
    hongYanBranch: 'shenEarthly',
    fuXingBranches: ['maoEarthly', 'chouEarthly'],
  },
  bingHeavenly: {
    index: 2,
    yinYang: 'yang',
    fiveElement: 'fireElement',
    changShengStart: 'yinEarthly',
    combinesWith: 'xinHeavenly',
    combineElement: 'waterElement',
    clashesWith: 'renHeavenly',
    luBranch: 'siEarthly',
    yangRenBranch: 'wuEarthly',
    tianYiBranches: ['haiEarthly', 'youEarthly'],
    taiJiBranches: ['maoEarthly', 'youEarthly'],
    wenChangBranch: 'shenEarthly',
    jinYuBranch: 'weiEarthly',
    guoYinBranch: 'chouEarthly',
    hongYanBranch: 'yinEarthly',
    fuXingBranches: ['yinEarthly', 'ziEarthly'],
  },
  dingHeavenly: {
    index: 3,
    yinYang: 'yin',
    fiveElement: 'fireElement',
    changShengStart: 'youEarthly',
    combinesWith: 'renHeavenly',
    combineElement: 'woodElement',
    clashesWith: 'guiHeavenly',
    luBranch: 'wuEarthly',
    yangRenBranch: 'weiEarthly',
    tianYiBranches: ['haiEarthly', 'youEarthly'],
    taiJiBranches: ['maoEarthly', 'youEarthly'],
    wenChangBranch: 'youEarthly',
    jinYuBranch: 'shenEarthly',
    guoYinBranch: 'yinEarthly',
    hongYanBranch: 'weiEarthly',
    fuXingBranches: ['haiEarthly'],
  },
  wuHeavenly: {
    index: 4,
    yinYang: 'yang',
    fiveElement: 'earthElement',
    changShengStart: 'yinEarthly',
    combinesWith: 'guiHeavenly',
    combineElement: 'fireElement',
    luBranch: 'siEarthly',
    yangRenBranch: 'wuEarthly',
    tianYiBranches: ['chouEarthly', 'weiEarthly'],
    taiJiBranches: ['chenEarthly', 'xuEarthly', 'chouEarthly', 'weiEarthly'],
    wenChangBranch: 'shenEarthly',
    jinYuBranch: 'weiEarthly',
    guoYinBranch: 'chouEarthly',
    hongYanBranch: 'chenEarthly',
    fuXingBranches: ['shenEarthly'],
  },
  jiHeavenly: {
    index: 5,
    yinYang: 'yin',
    fiveElement: 'earthElement',
    changShengStart: 'youEarthly',
    combinesWith: 'jiaHeavenly',
    combineElement: 'earthElement',
    luBranch: 'wuEarthly',
    yangRenBranch: 'weiEarthly',
    tianYiBranches: ['ziEarthly', 'shenEarthly'],
    taiJiBranches: ['chenEarthly', 'xuEarthly', 'chouEarthly', 'weiEarthly'],
    wenChangBranch: 'youEarthly',
    jinYuBranch: 'shenEarthly',
    guoYinBranch: 'yinEarthly',
    hongYanBranch: 'chenEarthly',
    fuXingBranches: ['weiEarthly'],
  },
  gengHeavenly: {
    index: 6,
    yinYang: 'yang',
    fiveElement: 'metalElement',
    changShengStart: 'siEarthly',
    combinesWith: 'yiHeavenly',
    combineElement: 'metalElement',
    clashesWith: 'jiaHeavenly',
    luBranch: 'shenEarthly',
    yangRenBranch: 'youEarthly',
    tianYiBranches: ['chouEarthly', 'weiEarthly'],
    taiJiBranches: ['yinEarthly', 'haiEarthly'],
    wenChangBranch: 'haiEarthly',
    jinYuBranch: 'xuEarthly',
    guoYinBranch: 'chenEarthly',
    hongYanBranch: 'xuEarthly',
    fuXingBranches: ['wuEarthly'],
  },
  xinHeavenly: {
    index: 7,
    yinYang: 'yin',
    fiveElement: 'metalElement',
    changShengStart: 'ziEarthly',
    combinesWith: 'bingHeavenly',
    combineElement: 'waterElement',
    clashesWith: 'yiHeavenly',
    luBranch: 'youEarthly',
    yangRenBranch: 'xuEarthly',
    tianYiBranches: ['yinEarthly', 'wuEarthly'],
    taiJiBranches: ['yinEarthly', 'haiEarthly'],
    wenChangBranch: 'ziEarthly',
    jinYuBranch: 'haiEarthly',
    guoYinBranch: 'siEarthly',
    hongYanBranch: 'youEarthly',
    fuXingBranches: ['siEarthly'],
  },
  renHeavenly: {
    index: 8,
    yinYang: 'yang',
    fiveElement: 'waterElement',
    changShengStart: 'shenEarthly',
    combinesWith: 'dingHeavenly',
    combineElement: 'woodElement',
    clashesWith: 'bingHeavenly',
    luBranch: 'haiEarthly',
    yangRenBranch: 'ziEarthly',
    tianYiBranches: ['maoEarthly', 'siEarthly'],
    taiJiBranches: ['siEarthly', 'shenEarthly'],
    wenChangBranch: 'yinEarthly',
    jinYuBranch: 'chouEarthly',
    guoYinBranch: 'weiEarthly',
    hongYanBranch: 'ziEarthly',
    fuXingBranches: ['chenEarthly'],
  },
  guiHeavenly: {
    index: 9,
    yinYang: 'yin',
    fiveElement: 'waterElement',
    changShengStart: 'maoEarthly',
    combinesWith: 'wuHeavenly',
    combineElement: 'fireElement',
    clashesWith: 'dingHeavenly',
    luBranch: 'ziEarthly',
    yangRenBranch: 'chouEarthly',
    tianYiBranches: ['maoEarthly', 'siEarthly'],
    taiJiBranches: ['siEarthly', 'shenEarthly'],
    wenChangBranch: 'maoEarthly',
    jinYuBranch: 'yinEarthly',
    guoYinBranch: 'shenEarthly',
    hongYanBranch: 'shenEarthly',
    fuXingBranches: ['maoEarthly', 'chouEarthly'],
  },
};
