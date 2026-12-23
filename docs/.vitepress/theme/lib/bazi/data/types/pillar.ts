import { EarthlyBranchKey, FiveElementKey, HeavenlyStemKey, PillarKey, ShenShaKey, TenGodKey } from '../constants';
import type {
  EarthlyBranchName,
  FiveElementName,
  HeavenlyStemName,
  ShenShaName,
  TenGodName,
} from '../../i18n';
import type { IFunctionalAstrolabe } from './bazi';

/**
 * 地支藏干数据项
 */
export interface HiddenStem {
  /** 藏干天干名称（已本地化） */
  heavenlyStem: string;
  /** 藏干内部 Key */
  stemKey: HeavenlyStemKey;
  /** 藏干五行（已本地化） */
  fiveElement: string;
  /** 藏干五行内部 Key */
  elementKey: FiveElementKey;
  /** 藏干阴阳（已本地化） */
  yinYang: string;
  /** 藏干对日主的十神（已本地化） */
  tenGod: string;
  /** 十神内部 Key */
  tenGodKey: TenGodKey;
  /** 藏干气机类型：`'main'` 本气 | `'middle'` 中气 | `'residual'` 余气 */
  type: 'main' | 'middle' | 'residual';
  /** 藏干力量权重（百分比，总和 100） */
  weight: number;
}

/**
 * 神煞数据项
 */
export interface ShenShaItem {
  /** 神煞名称（已本地化） */
  name: string;
  /** 神煞内部 Key */
  key: ShenShaKey;
  /** 吉凶属性：`'auspicious'` 吉神 | `'inauspicious'` 凶煞 | `'neutral'` 中性 */
  category: 'auspicious' | 'inauspicious' | 'neutral';
}

/**
 * 胎元、胎息、命宫、身宫等附加干支宫位信息
 */
export interface ExtraPillarInfo {
  /** 宫位名称（胎元 / 胎息 / 命宫 / 身宫） */
  name: string;
  /** 天干（已本地化） */
  heavenlyStem: string;
  /** 地支（已本地化） */
  earthlyBranch: string;
  /** 干支组合字符串 */
  ganZhi: string;
  /** 纳音五行（已本地化） */
  naYin: string;
  /** 旬空地支列表 */
  kongWang: [string, string];
}

/**
 * 四柱单柱数据结构
 */
export interface Pillar {
  /** 柱索引：0 年柱, 1 月柱, 2 日柱, 3 时柱 */
  index: number;
  /** 柱标识：`'year' | 'month' | 'day' | 'hour'` */
  key: PillarKey;
  /** 柱名称（已本地化，如 `'年柱'`） */
  name: string;
  /** 天干（已本地化） */
  heavenlyStem: string;
  /** 地支（已本地化） */
  earthlyBranch: string;
  /** 天干内部 Key */
  stemKey: HeavenlyStemKey;
  /** 地支内部 Key */
  branchKey: EarthlyBranchKey;
  /** 干支组合（如 `'甲子'` 或 `'Jia Zi'`） */
  ganZhi: string;
  /** 天干五行（已本地化） */
  stemElement: string;
  /** 地支本气五行（已本地化） */
  branchElement: string;
  /** 天干阴阳（已本地化） */
  stemYinYang: string;
  /** 地支阴阳（已本地化） */
  branchYinYang: string;
  /** 天干十神（日柱为 `'日主'` / `'Day Master'`） */
  tenGod: string;
  /** 天干十神内部 Key */
  tenGodKey: TenGodKey;
  /** 地支藏干列表（含本气、中气、余气及其十神与权重） */
  hiddenStems: HiddenStem[];
  /** 纳音五行（已本地化，如 `'海中金'`） */
  naYin: string;
  /** 日主在该柱地支的十二长生状态（星运） */
  changSheng12: string;
  /** 本柱天干自坐十二长生状态 */
  selfSitting: string;
  /** 所在旬（如 `'甲子'`） */
  xun: string;
  /** 空亡（旬空）地支二字 */
  kongWang: [string, string];
  /** 该柱所带神煞列表 */
  shenSha: ShenShaItem[];
}

/**
 * 四柱单柱功能接口定义（支持链式调用）
 */
export interface IFunctionalPillar extends Pillar {
  /** 绑定所属八字命盘 */
  setAstrolabe: (astrolabe: IFunctionalAstrolabe) => void;
  /** 获取所属八字命盘实例 */
  astrolabe: () => IFunctionalAstrolabe | undefined;
  /** 将单柱转换为普通 JSON 对象 */
  toJSON: () => Pillar;
  /** 判断本柱是否包含全部指定神煞 */
  hasShenSha: (names: ShenShaName | ShenShaName[]) => boolean;
  /** 判断本柱是否包含任一指定神煞 */
  hasOneOfShenSha: (names: ShenShaName[]) => boolean;
  /** 判断本柱是否完全不含指定神煞 */
  notHaveShenSha: (names: ShenShaName | ShenShaName[]) => boolean;
  /** 判断本柱是否包含指定十神（默认同时检索天干与地支藏干） */
  hasTenGod: (names: TenGodName | TenGodName[], includeHidden?: boolean) => boolean;
  /** 判断本柱天干（或含藏干）是否为指定天干 */
  hasStem: (stem: HeavenlyStemName, includeHidden?: boolean) => boolean;
  /** 判断本柱地支是否为指定地支 */
  hasBranch: (branch: EarthlyBranchName) => boolean;
  /** 判断本柱是否包含指定五行（默认含藏干） */
  hasElement: (element: FiveElementName, includeHidden?: boolean) => boolean;
  /** 判断目标地支（省略时则判断本柱地支）是否落入本柱旬空（或日/年旬空） */
  isKongWang: (targetBranch?: EarthlyBranchName) => boolean;
  /** 判断本柱与目标地支或目标柱是否发生地支六冲 */
  clashesWith: (target: EarthlyBranchName | IFunctionalPillar) => boolean;
  /** 判断本柱与目标干支或目标柱是否发生天干五合或地支六合 */
  combinesWith: (target: HeavenlyStemName | EarthlyBranchName | IFunctionalPillar) => boolean;
}

