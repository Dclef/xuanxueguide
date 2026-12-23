import { EarthlyBranchKey, FiveElementKey, HeavenlyStemKey, InteractionTypeKey, PillarKey } from '../constants';
import {
  FiveElementName,
  InteractionTypeName,
  PillarName,
  ShenShaName,
  TenGodName,
} from '../../i18n';
import { Plugin } from './general';
import { DecadalHoroscopeItem, IFunctionalHoroscope } from './horoscope';
import { ExtraPillarInfo, IFunctionalPillar, Pillar } from './pillar';

/**
 * 干支作用关系（天干合冲、地支六合/三合/半合/三会/六冲/相刑/六害/六破、天克地冲、岁运并临）
 */
export interface Interaction {
  /** 关系类型内部 Key */
  typeKey: InteractionTypeKey;
  /** 关系类型名称（已本地化，如 `'天干五合'`、`'地支六冲'`） */
  type: string;
  /** 涉及的柱标识列表（如 `['year', 'month']` 或含运限 `['day', 'yearly']`） */
  pillars: string[];
  /** 涉及的干支文字（如 `['甲', '己']` 或 `['子', '午']`） */
  targets: string[];
  /** 合化或会局的目标五行（如有，已本地化） */
  resultElement?: string;
  /** 合化五行内部 Key */
  resultElementKey?: FiveElementKey;
  /** 可读描述（如 `'年干甲与月干己合化土'` / `'日支子与时支午相冲'`） */
  description: string;
}

/**
 * 五行统计与日主强弱分析
 */
export interface FiveElementsAnalysis {
  /** 四柱八字显式五行个数（4天干 + 4地支本气，总计 8） */
  counts: {
    wood: number;
    fire: number;
    earth: number;
    metal: number;
    water: number;
  };
  /** 计入地支藏干与月令提纲加权后的五行力量分值（总分 100） */
  scores: {
    wood: number;
    fire: number;
    earth: number;
    metal: number;
    water: number;
  };
  /** 本地化五行名称对应的个数映射 */
  localizedCounts: Record<string, number>;
  /** 缺失的五行列表（已本地化，基于四柱天干+地支藏干全盘统计） */
  missing: string[];
  /** 缺失的表面五行列表（仅统计四柱八字表面8字） */
  surfaceMissing: string[];
  /** 最旺的五行（已本地化） */
  strongest: string;
  /** 最弱的五行（已本地化） */
  weakest: string;
  /** 同党（比劫+印枭）力量占比（0~100） */
  samePartyScore: number;
  /** 异党（食伤+财星+官杀）力量占比（0~100） */
  oppositePartyScore: number;
  /** 日主强弱判定：`'strong'` 身强 | `'weak'` 身弱 | `'balanced'` 中和 */
  strengthKey: 'strong' | 'weak' | 'balanced';
  /** 日主强弱名称（已本地化） */
  strength: string;
  /** 喜用五行参考（已本地化） */
  favorableElements: string[];
  /** 忌神五行参考（已本地化） */
  unfavorableElements: string[];
}

/**
 * 节气上下文信息
 */
export interface SolarTermInfo {
  /** 上一节（如立春、惊蛰等）名称 */
  prevJie: string;
  /** 上一节精确交节时间 `YYYY-MM-DD HH:mm:ss` */
  prevJieDate: string;
  /** 下一节名称 */
  nextJie: string;
  /** 下一节精确交节时间 `YYYY-MM-DD HH:mm:ss` */
  nextJieDate: string;
  /** 当前所在节气 */
  currentTerm: string;
}

/**
 * 内部原始日期与干支数据，供运限与分析方法复用
 */
export interface RawDates {
  /** 标准化阳历日期 `YYYY-MM-DD` */
  solarDate: string;
  /** 完整阳历日期时间 `YYYY-MM-DD HH:mm:ss` */
  solarDateTime: string;
  /** 真太阳时日期时间 `YYYY-MM-DD HH:mm:ss` */
  trueSolarDateTime: string;
  /** 农历年月日信息 */
  lunarDate: {
    lunarYear: number;
    lunarMonth: number;
    lunarDay: number;
    isLeap: boolean;
    yearGanZhi: string;
    monthGanZhi: string;
    dayGanZhi: string;
    timeGanZhi: string;
  };
  /** 四柱内部标准 Key */
  chineseDate: {
    yearly: [HeavenlyStemKey, EarthlyBranchKey];
    monthly: [HeavenlyStemKey, EarthlyBranchKey];
    daily: [HeavenlyStemKey, EarthlyBranchKey];
    hourly: [HeavenlyStemKey, EarthlyBranchKey];
  };
  /** 时辰序号 0~12 */
  timeIndex: number;
}

/**
 * 八字命盘核心数据结构
 */
export interface BaziAstrolabe {
  /** 性别（已本地化） */
  gender: string;
  /** 乾造 / 坤造（已本地化） */
  yinYang: string;
  /** 阳历日期 */
  solarDate: string;
  /** 真太阳时时间字符串 */
  trueSolarDate: string;
  /** 农历日期字符串 */
  lunarDate: string;
  /** 四柱干支字符串（如 `'庚辰 甲申 丙午 庚寅'`） */
  chineseDate: string;
  /** 内部原始日期与干支结构 */
  rawDates: RawDates;
  /** 时辰名称（如 `'寅时'`） */
  time: string;
  /** 时辰时间段（如 `'03:00~05:00'`） */
  timeRange: string;
  /** 星座 */
  sign: string;
  /** 生肖 */
  zodiac: string;
  /** 日主（日元）天干 */
  dayMaster: string;
  /** 日主五行 */
  dayMasterElement: string;
  /** 日主阴阳 */
  dayMasterYinYang: string;
  /** 四柱对象（year / month / day / hour） */
  pillars: Record<PillarKey, IFunctionalPillar>;
  /** 四柱数组（顺序：[年柱, 月柱, 日柱, 时柱]） */
  pillarList: IFunctionalPillar[];
  /** 胎元 */
  taiYuan: ExtraPillarInfo;
  /** 胎息 */
  taiXi: ExtraPillarInfo;
  /** 命宫 */
  mingGong: ExtraPillarInfo;
  /** 身宫 */
  shenGong: ExtraPillarInfo;
  /** 四柱空亡汇总 */
  kongWang: Record<PillarKey, [string, string]>;
  /** 五行统计与强弱分析 */
  fiveElements: FiveElementsAnalysis;
  /** 原局天干地支刑冲合会关系列表 */
  interactions: Interaction[];
  /** 出生节气上下文 */
  solarTerms: SolarTermInfo;
  /** 版权信息 */
  copyright: string;
}

export type BaziAstrolabeJSON = Omit<BaziAstrolabe, 'pillars' | 'pillarList'> & {
  pillars: Record<PillarKey, Pillar>;
  pillarList: Pillar[];
};

/**
 * 八字命盘功能类接口定义（支持链式调用）
 */
export interface IFunctionalAstrolabe extends BaziAstrolabe {
  /** 将八字命盘转换为普通 JSON 对象 */
  toJSON: () => BaziAstrolabeJSON;
  /** 注册并应用插件函数 */
  use: <P extends IFunctionalAstrolabe = IFunctionalAstrolabe>(plugin: Plugin<P>) => void;
  /**
   * 获取指定四柱实例
   *
   * @param indexOrName 柱索引 (`0~3`)、柱标识 (`'year' | 'month' | 'day' | 'hour'`) 或本地化柱名 (`'年柱'`、`'Day Pillar'` 等)
   */
  pillar: (indexOrName: number | PillarKey | PillarName) => IFunctionalPillar;
  /** 获取日柱（日主所在之柱） */
  dayMasterPillar: () => IFunctionalPillar;
  /** 查找命盘中包含指定神煞的所有柱 */
  shenSha: (name: ShenShaName) => IFunctionalPillar[];
  /** 判断原局四柱是否包含全部指定神煞 */
  hasShenSha: (names: ShenShaName | ShenShaName[]) => boolean;
  /** 查找命盘中包含指定十神的所有柱（默认包含地支藏干） */
  tenGod: (name: TenGodName, includeHidden?: boolean) => IFunctionalPillar[];
  /** 判断原局四柱是否包含全部指定十神（默认包含地支藏干） */
  hasTenGod: (names: TenGodName | TenGodName[], includeHidden?: boolean) => boolean;
  /** 判断原局是否包含指定五行（默认包含地支藏干） */
  hasElement: (element: FiveElementName, includeHidden?: boolean) => boolean;
  /** 判断原局是否缺失某五行（`surfaceOnly: true` 时仅检查表面八字） */
  isLackOf: (element: FiveElementName, surfaceOnly?: boolean) => boolean;
  /** 判断原局是否存在指定类型的刑冲合会关系 */
  hasInteraction: (type?: InteractionTypeName) => boolean;
  /** 获取原局的刑冲合会关系列表（可按类型过滤） */
  getInteractions: (type?: InteractionTypeName) => Interaction[];
  /** 获取大运完整列表（默认 10 步大运，包含每步大运的 10 个流年） */
  decadalList: (count?: number) => DecadalHoroscopeItem[];
  /**
   * 获取指定目标日期的运限数据（含大运、小运、流年、流月、流日、流时及与原局的刑冲合会）
   *
   * @param targetDate 目标阳历日期或 Date 对象，默认为当前系统时间
   * @param timeIndexOfTarget 目标时辰索引 `0~12`（可选）
   */
  horoscope: (targetDate?: string | Date, timeIndexOfTarget?: number) => IFunctionalHoroscope;
}

export type IFunctionalBazi = IFunctionalAstrolabe;

