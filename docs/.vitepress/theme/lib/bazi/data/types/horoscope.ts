import { EarthlyBranchKey, HeavenlyStemKey, PillarKey } from '../constants';
import type { InteractionTypeName, PillarName, ShenShaName, TenGodName } from '../../i18n';
import { HiddenStem, ShenShaItem } from './pillar';
import { Interaction } from './bazi';

/**
 * 运限作用域类型
 */
export type HoroscopeScope = 'decadal' | 'turn' | 'yearly' | 'monthly' | 'daily' | 'hourly';

/**
 * 运限单柱数据（大运、小运、流年、流月、流日、流时）
 */
export interface HoroscopePillar {
  /** 索引序号 */
  index: number;
  /** 运限层级名称（如 `'大运'`、`'流年'`） */
  name: string;
  /** 天干（已本地化） */
  heavenlyStem: string;
  /** 地支（已本地化） */
  earthlyBranch: string;
  /** 天干内部 Key */
  stemKey: HeavenlyStemKey;
  /** 地支内部 Key */
  branchKey: EarthlyBranchKey;
  /** 干支组合 */
  ganZhi: string;
  /** 天干对日主的十神 */
  tenGod: string;
  /** 地支藏干（含十神与权重） */
  hiddenStems: HiddenStem[];
  /** 纳音五行 */
  naYin: string;
  /** 日主在该运限地支的十二长生状态 */
  changSheng12: string;
  /** 自坐十二长生状态 */
  selfSitting: string;
  /** 旬空地支 */
  kongWang: [string, string];
  /** 运限神煞列表 */
  shenSha: ShenShaItem[];
  /** 起止虚岁范围（大运专用，如 `[4, 13]`） */
  ageRange?: [number, number];
  /** 起止公历年份范围（大运专用，如 `[2003, 2012]`） */
  yearRange?: [number, number];
}

/**
 * 起运（交运）详细信息
 */
export interface StartYunInfo {
  /** 出生后多少年零多少月多少天多少小时交大运 */
  years: number;
  months: number;
  days: number;
  hours: number;
  /** 精确交运阳历时间 `YYYY-MM-DD HH:mm:ss` */
  startSolarDate: string;
  /** 起运年份 */
  startYear: number;
  /** 起运虚岁 */
  startAge: number;
  /** 大运顺逆：true 为顺排（阳男阴女），false 为逆排（阴男阳女） */
  isForward: boolean;
}

/**
 * 大运完整列表中的单步大运信息
 */
export interface DecadalHoroscopeItem extends HoroscopePillar {
  /** 起始虚岁 */
  startAge: number;
  /** 结束虚岁 */
  endAge: number;
  /** 起始公历年 */
  startYear: number;
  /** 结束公历年 */
  endYear: number;
  /** 该步大运包含的 10 个流年简要列表 */
  yearlyList: Array<{
    year: number;
    age: number;
    heavenlyStem: string;
    earthlyBranch: string;
    ganZhi: string;
    tenGod: string;
    naYin: string;
  }>;
}

/**
 * 运限查询结果数据结构
 */
export interface BaziHoroscope {
  /** 查询的目标阳历日期 */
  solarDate: string;
  /** 查询的目标农历日期描述 */
  lunarDate: string;
  /** 当年虚岁 */
  nominalAge: number;
  /** 周岁 */
  age: number;
  /** 是否已经交大运 */
  isStarted: boolean;
  /** 起运详情 */
  startYun: StartYunInfo;
  /** 当前所在大运（若尚未起运，则为童限/小运干支） */
  decadal: HoroscopePillar;
  /** 当前小运 */
  agePillar: HoroscopePillar;
  /** 流年 */
  yearly: HoroscopePillar;
  /** 流月 */
  monthly: HoroscopePillar;
  /** 流日 */
  daily: HoroscopePillar;
  /** 流时 */
  hourly: HoroscopePillar;
  /** 运限（大运、流年、流月、流日、流时）与原局四柱的刑冲合会关系 */
  interactions: Interaction[];
}

/**
 * 运限功能类接口定义（支持链式分析大运、流年、流月、流日、流时）
 */
export interface IFunctionalHoroscope extends BaziHoroscope {
  /** 将运限对象转换为纯 JSON 对象 */
  toJSON: () => BaziHoroscope;
  /** 根据运限层级名称获取对应运限柱数据 */
  scopePillar: (scope: HoroscopeScope) => HoroscopePillar;
  /** 判断运限（指定层级或全部运限层级）是否包含指定神煞 */
  hasShenSha: (names: ShenShaName | ShenShaName[], scope?: HoroscopeScope) => boolean;
  /** 判断运限（指定层级或全部运限层级）是否包含指定十神 */
  hasTenGod: (names: TenGodName | TenGodName[], scope?: HoroscopeScope, includeHidden?: boolean) => boolean;
  /** 判断运限与原局是否存在指定类型的干支作用关系（如六冲、三合、天克地冲、岁运并临） */
  hasInteraction: (type?: InteractionTypeName) => boolean;
  /** 获取运限与原局的干支作用关系列表（可按类型筛选） */
  getInteractions: (type?: InteractionTypeName) => Interaction[];
  /** 判断运限（或指定层级，如流年 `'yearly'`、大运 `'decadal'`）是否冲克原局 */
  clashesWithNatal: (scope?: HoroscopeScope) => boolean;
  /** 判断运限（或指定层级）是否与原局发生合局（五合、六合、三合、半合、三会） */
  combinesWithNatal: (scope?: HoroscopeScope) => boolean;
  /** 判断当前运限是否构成「岁运并临」（大运与流年干支完全相同） */
  isSuiYunBingLin: () => boolean;
  /** 判断运限是否与原局某柱构成「天克地冲」 */
  isTianKeDiChong: (pillar?: PillarKey | PillarName, scope?: HoroscopeScope) => boolean;
}

