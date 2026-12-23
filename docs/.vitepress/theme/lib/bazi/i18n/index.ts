import i18next from 'i18next';
import transZhCN from './locales/zh-CN';
import transZhTW from './locales/zh-TW';
import transEnUS from './locales/en-US';
import transJaJP from './locales/ja-JP';
import transKoKR from './locales/ko-KR';
import transViVN from './locales/vi-VN';
import {
  CHANG_SHENG_12,
  ChangSheng12Key,
  EARTHLY_BRANCHES,
  EarthlyBranchKey,
  FIVE_ELEMENTS,
  FiveElementKey,
  GenderKey,
  HEAVENLY_STEMS,
  HeavenlyStemKey,
  INTERACTION_TYPES,
  InteractionTypeKey,
  LANGUAGES,
  Language,
  NA_YIN_KEYS,
  NaYinKey,
  PILLAR_NAME_KEYS,
  PillarNameKey,
  SHEN_SHA_KEYS,
  ShenShaKey,
  TEN_GODS,
  TenGodKey,
  YIN_YANG,
  YinYangKey,
} from '../data/constants';

export * from '../data/constants';

const resources: Record<Language, { translation: Record<string, string> }> = {
  'en-US': { translation: transEnUS },
  'ja-JP': { translation: transJaJP },
  'ko-KR': { translation: transKoKR },
  'zh-CN': { translation: transZhCN },
  'zh-TW': { translation: transZhTW },
  'vi-VN': { translation: transViVN },
};

i18next.init({
  lng: 'zh-CN',
  fallbackLng: 'zh-CN',
  resources,
});

const ALL_LOCALE_MAPS = [transZhCN, transZhTW, transEnUS, transJaJP, transKoKR, transViVN] as const;

type LocaleMap = typeof transZhCN;
type ValueOfForKey<K extends keyof LocaleMap> =
  | (typeof transZhCN)[K]
  | (typeof transZhTW)[K]
  | (typeof transEnUS)[K]
  | (typeof transJaJP)[K]
  | (typeof transKoKR)[K]
  | (typeof transViVN)[K];

export type HeavenlyStemName = ValueOfForKey<HeavenlyStemKey> | HeavenlyStemKey | Lowercase<(typeof transEnUS)[HeavenlyStemKey]>;
export type EarthlyBranchName =
  | ValueOfForKey<EarthlyBranchKey>
  | EarthlyBranchKey
  | Lowercase<(typeof transEnUS)[EarthlyBranchKey]>
  | 'woo';
export type FiveElementName = ValueOfForKey<FiveElementKey> | FiveElementKey | 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export type YinYangName = ValueOfForKey<YinYangKey> | YinYangKey;
export type GenderName = ValueOfForKey<GenderKey> | GenderKey | 'male' | 'female' | 'M' | 'F' | '乾' | '坤' | '乾造' | '坤造';
export type TenGodName = ValueOfForKey<TenGodKey> | TenGodKey | '七煞' | '偏官' | '印绶' | '日元' | '元男' | '元女';
export type ChangSheng12Name = ValueOfForKey<ChangSheng12Key> | ChangSheng12Key;
export type PillarName = ValueOfForKey<PillarNameKey> | PillarNameKey | 'year' | 'month' | 'day' | 'hour' | '年' | '月' | '日' | '时' | '時';
export type NaYinName = ValueOfForKey<NaYinKey> | NaYinKey;
export type ShenShaName = ValueOfForKey<ShenShaKey> | ShenShaKey | '咸池' | '天乙' | '太极' | '文昌' | '天德' | '月德' | '福星' | '国印' | '德秀' | '劫杀' | '灾杀';
export type InteractionTypeName = ValueOfForKey<InteractionTypeKey> | InteractionTypeKey;

/** 常见别名映射表（兼容简繁异体及常见简称输入） */
const ALIAS_MAP: Record<string, string> = {
  // 性别别名
  male: 'male',
  female: 'female',
  m: 'male',
  f: 'female',
  乾: 'male',
  坤: 'female',
  乾造: 'male',
  坤造: 'female',
  건명: 'male',
  곤명: 'female',

  // 五行简写
  wood: 'woodElement',
  fire: 'fireElement',
  earth: 'earthElement',
  metal: 'metalElement',
  water: 'waterElement',

  // 地支英文拼音拼写兼容 woo -> wuEarthly
  woo: 'wuEarthly',

  // 四柱简写
  year: 'yearPillar',
  month: 'monthPillar',
  day: 'dayPillar',
  hour: 'hourPillar',
  年: 'yearPillar',
  月: 'monthPillar',
  日: 'dayPillar',
  时: 'hourPillar',
  時: 'hourPillar',

  // 十神常见异名
  七煞: 'qiSha',
  偏官: 'qiSha',
  印绶: 'zhengYin',
  印綬: 'zhengYin',
  枭神: 'pianYin',
  梟神: 'pianYin',
  日元: 'dayMaster',
  日干: 'dayMaster',
  元男: 'dayMaster',
  元女: 'dayMaster',

  // 神煞常见简称/异名
  咸池: 'taoHua',
  天乙: 'tianYiGuiRen',
  太极: 'taiJiGuiRen',
  太極: 'taiJiGuiRen',
  文昌: 'wenChangGuiRen',
  国印: 'guoYinGuiRen',
  國印: 'guoYinGuiRen',
  天德: 'tianDeGuiRen',
  月德: 'yueDeGuiRen',
  德秀: 'deXiuGuiRen',
  福星: 'fuXingGuiRen',
  劫杀: 'jieSha',
  劫殺: 'jieSha',
  灾杀: 'zaiSha',
  災殺: 'zaiSha',
  红艳煞: 'hongYan',
  紅艷煞: 'hongYan',
  羊刃煞: 'yangRen',
  空亡煞: 'kongWang',
};

const NAMESPACE_KEYS: Record<string, readonly string[]> = {
  Heavenly: HEAVENLY_STEMS,
  Earthly: EARTHLY_BRANCHES,
  Element: FIVE_ELEMENTS,
  Gender: ['male', 'female'],
  YinYang: YIN_YANG,
  TenGod: TEN_GODS,
  ChangSheng: CHANG_SHENG_12,
  Pillar: PILLAR_NAME_KEYS,
  NaYin: NA_YIN_KEYS,
  ShenSha: SHEN_SHA_KEYS,
  Interaction: INTERACTION_TYPES,
};

let activeLanguage: Language | undefined;

/**
 * 设置全局默认国际化语言。
 *
 * @param language 目标语言，默认 'zh-CN'
 */
export const setLanguage = (language: Language): void => {
  if (!LANGUAGES.includes(language)) {
    throw new Error('invalid language.');
  }
  i18next.changeLanguage(language);
};

/**
 * 获取当前生效的语言（优先返回同步排盘上下文中的语言）。
 */
export const getLanguage = (): Language => (activeLanguage ?? (i18next.language as Language)) || 'zh-CN';

/**
 * 在同步计算期间临时指定语言，计算结束后自动恢复，不污染全局语言。
 */
export const withLanguage = <T>(language: Language, calculate: () => T): T => {
  if (!LANGUAGES.includes(language)) {
    throw new Error('invalid language.');
  }
  const previous = activeLanguage;
  activeLanguage = language;
  try {
    return calculate();
  } finally {
    activeLanguage = previous;
  }
};

/**
 * 输出国际化翻译文本。
 */
export const t = <T = string>(key: string, options?: Record<string, string | number>): T => {
  if (!key) {
    return '' as unknown as T;
  }
  return i18next.t(key, { ...options, lng: getLanguage() }) as unknown as T;
};

/**
 * kot (Key of Translation) —— 通过任意语言文本或别名反查内部标准 Key。
 *
 * @param value 多语言输入值或内部 Key
 * @param namespace 可选命名空间（如 'Heavenly' | 'Earthly' | 'Element' | 'Gender' | 'TenGod' | 'ShenSha' | 'Pillar' | 'ChangSheng'）
 */
export const kot = <T extends string = string>(value: string, namespace?: string): T => {
  if (!value) {
    return '' as T;
  }

  const trimmed = String(value).trim();
  const lower = trimmed.toLowerCase();
  const candidateKeys = namespace && NAMESPACE_KEYS[namespace] ? NAMESPACE_KEYS[namespace] : undefined;

  // 1. 如果本身已经是标准 Key
  if (candidateKeys) {
    if (candidateKeys.includes(trimmed)) {
      return trimmed as T;
    }
    if (namespace === 'Heavenly' && candidateKeys.includes(`${lower}Heavenly`)) {
      return `${lower}Heavenly` as T;
    }
    if (namespace === 'Earthly') {
      if (lower === 'woo') return 'wuEarthly' as T;
      if (candidateKeys.includes(`${lower}Earthly`)) {
        return `${lower}Earthly` as T;
      }
    }
    if (namespace === 'Element' && candidateKeys.includes(`${lower}Element`)) {
      return `${lower}Element` as T;
    }
    if (namespace === 'Pillar' && candidateKeys.includes(`${lower}Pillar`)) {
      return `${lower}Pillar` as T;
    }
  } else if (trimmed in transZhCN) {
    return trimmed as T;
  }

  // 2. 检查别名映射表
  const aliasResolved = ALIAS_MAP[trimmed] ?? ALIAS_MAP[lower];
  if (aliasResolved && (!candidateKeys || candidateKeys.includes(aliasResolved))) {
    return aliasResolved as T;
  }

  // 3. 在指定命名空间或全量语言包中查找（先精确匹配，再忽略大小写匹配）
  const keysToSearch = candidateKeys ?? Object.keys(transZhCN);

  for (const localeMap of ALL_LOCALE_MAPS) {
    for (const k of keysToSearch) {
      const val = (localeMap as Record<string, string>)[k];
      if (val === trimmed) {
        return k as T;
      }
    }
  }

  for (const localeMap of ALL_LOCALE_MAPS) {
    for (const k of keysToSearch) {
      const val = (localeMap as Record<string, string>)[k];
      if (val && val.toLowerCase() === lower) {
        return k as T;
      }
    }
  }

  return trimmed as T;
};
