/** 支持的语言 */
export const LANGUAGES = ['en-US', 'ja-JP', 'ko-KR', 'zh-CN', 'zh-TW', 'vi-VN'] as const;

/** 十天干 Key */
export const HEAVENLY_STEMS = [
  'jiaHeavenly',
  'yiHeavenly',
  'bingHeavenly',
  'dingHeavenly',
  'wuHeavenly',
  'jiHeavenly',
  'gengHeavenly',
  'xinHeavenly',
  'renHeavenly',
  'guiHeavenly',
] as const;

/** 十二地支 Key */
export const EARTHLY_BRANCHES = [
  'ziEarthly',
  'chouEarthly',
  'yinEarthly',
  'maoEarthly',
  'chenEarthly',
  'siEarthly',
  'wuEarthly',
  'weiEarthly',
  'shenEarthly',
  'youEarthly',
  'xuEarthly',
  'haiEarthly',
] as const;

/** 五行 Key */
export const FIVE_ELEMENTS = [
  'woodElement',
  'fireElement',
  'earthElement',
  'metalElement',
  'waterElement',
] as const;

/** 阴阳 Key */
export const YIN_YANG = ['yang', 'yin'] as const;

/** 十神 Key */
export const TEN_GODS = [
  'biJian',
  'jieCai',
  'shiShen',
  'shangGuan',
  'pianCai',
  'zhengCai',
  'qiSha',
  'zhengGuan',
  'pianYin',
  'zhengYin',
  'dayMaster',
] as const;

/** 十二长生 Key */
export const CHANG_SHENG_12 = [
  'changSheng',
  'muYu',
  'guanDai',
  'linGuan',
  'diWang',
  'shuai',
  'bing',
  'si',
  'mu',
  'jue',
  'tai',
  'yangCS',
] as const;

/** 四柱 Key */
export const PILLAR_KEYS = ['year', 'month', 'day', 'hour'] as const;

/** 四柱翻译 Key */
export const PILLAR_NAME_KEYS = ['yearPillar', 'monthPillar', 'dayPillar', 'hourPillar'] as const;

/** 十二生肖 Key */
export const ZODIAC = [
  'rat',
  'ox',
  'tiger',
  'rabbit',
  'dragon',
  'snake',
  'horse',
  'goat',
  'monkey',
  'rooster',
  'dog',
  'pig',
] as const;

/** 时辰 Key (0: 早子时 ~ 12: 晚子时) */
export const CHINESE_TIME = [
  'earlyRatHour',
  'oxHour',
  'tigerHour',
  'rabbitHour',
  'dragonHour',
  'snakeHour',
  'horseHour',
  'goatHour',
  'monkeyHour',
  'roosterHour',
  'dogHour',
  'pigHour',
  'lateRatHour',
] as const;

/** 时辰对应时间段 */
export const TIME_RANGE = [
  '00:00~01:00',
  '01:00~03:00',
  '03:00~05:00',
  '05:00~07:00',
  '07:00~09:00',
  '09:00~11:00',
  '11:00~13:00',
  '13:00~15:00',
  '15:00~17:00',
  '17:00~19:00',
  '19:00~21:00',
  '21:00~23:00',
  '23:00~00:00',
] as const;

/** 性别对应阴阳 */
export const GENDER = {
  male: 'yang',
  female: 'yin',
} as const;

/** 三十纳音 Key */
export const NA_YIN_KEYS = [
  'haiZhongJin',
  'luZhongHuo',
  'daLinMu',
  'luPangTu',
  'jianFengJin',
  'shanTouHuo',
  'jianXiaShui',
  'chengTouTu',
  'baiLaJin',
  'yangLiuMu',
  'quanZhongShui',
  'wuShangTu',
  'piLiHuo',
  'songBaiMu',
  'changLiuShui',
  'shaZhongJin',
  'shanXiaHuo',
  'pingDiMu',
  'biShangTu',
  'jinBoJin',
  'fuDengHuo',
  'tianHeShui',
  'daYiTu',
  'chaiChuanJin',
  'sangZheMu',
  'daXiShui',
  'shaZhongTu',
  'tianShangHuo',
  'shiLiuMu',
  'daHaiShui',
] as const;

/** 神煞 Key */
export const SHEN_SHA_KEYS = [
  'tianYiGuiRen',
  'taiJiGuiRen',
  'wenChangGuiRen',
  'guoYinGuiRen',
  'tianDeGuiRen',
  'yueDeGuiRen',
  'deXiuGuiRen',
  'fuXingGuiRen',
  'luShen',
  'yangRen',
  'jinYu',
  'yiMa',
  'taoHua',
  'huaGai',
  'jiangXing',
  'jieSha',
  'zaiSha',
  'wangShen',
  'guChen',
  'guaSu',
  'hongLuan',
  'tianXi',
  'tianYi',
  'tianShe',
  'kuiGang',
  'yinYangChaCuo',
  'shiEDaBai',
  'guLuan',
  'hongYan',
  'kongWang',
  'xueTang',
  'ciGuan',
  'tianChuGuiRen',
  'feiRen',
  'piMa',
] as const;

/** 干支作用关系类型 Key */
export const INTERACTION_TYPES = [
  'stemCombine',
  'stemClash',
  'branchSixCombine',
  'branchTripleCombine',
  'branchHalfCombine',
  'branchDirectional',
  'branchHiddenCombine',
  'branchClash',
  'branchPunish',
  'branchHarm',
  'branchBreak',
  'tianKeDiChong',
  'suiYunBingLin',
] as const;

/** 六十甲子顺序表（每两个对应一个纳音，索引 0~59） */
export const SIXTY_JIAZI: ReadonlyArray<readonly [HeavenlyStemKey, EarthlyBranchKey]> = Array.from(
  { length: 60 },
  (_, i) => [HEAVENLY_STEMS[i % 10], EARTHLY_BRANCHES[i % 12]] as const,
);

export type Language = (typeof LANGUAGES)[number];
export type HeavenlyStemKey = (typeof HEAVENLY_STEMS)[number];
export type EarthlyBranchKey = (typeof EARTHLY_BRANCHES)[number];
export type FiveElementKey = (typeof FIVE_ELEMENTS)[number];
export type YinYangKey = (typeof YIN_YANG)[number];
export type TenGodKey = (typeof TEN_GODS)[number];
export type ChangSheng12Key = (typeof CHANG_SHENG_12)[number];
export type PillarKey = (typeof PILLAR_KEYS)[number];
export type PillarNameKey = (typeof PILLAR_NAME_KEYS)[number];
export type ZodiacKey = (typeof ZODIAC)[number];
export type ChineseTimeKey = (typeof CHINESE_TIME)[number];
export type GenderKey = keyof typeof GENDER;
export type NaYinKey = (typeof NA_YIN_KEYS)[number];
export type ShenShaKey = (typeof SHEN_SHA_KEYS)[number];
export type InteractionTypeKey = (typeof INTERACTION_TYPES)[number];
