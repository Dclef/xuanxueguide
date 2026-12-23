import { Language } from '../constants';
import { GenderName } from '../../i18n';

/**
 * 排盘全局与单盘配置项
 */
export interface Config {
  /**
   * 年柱分界方式：
   * - `'normal'`：以立春交节时刻分界（子平八字正统，默认）
   * - `'lunar'`：以农历正月初一分界
   */
  yearDivide?: 'normal' | 'lunar';

  /**
   * 晚子时（23:00~23:59，timeIndex = 12）日柱与时柱分界方式：
   * - `'forward'`：日柱算作次日，时柱按次日早子时起干（默认）
   * - `'current'`：夜子时日柱保持当日不变，时柱按次日早子时天干起算（子平夜子时流派）
   */
  dayDivide?: 'forward' | 'current';

  /**
   * 运限流年分界方式：
   * - `'normal'`：按立春分界（默认）
   * - `'lunar'`：按正月初一分界
   */
  horoscopeDivide?: 'normal' | 'lunar';

  /**
   * 是否开启真太阳时校准（需要传入 `longitude` 经度以及包含具体时分的 `dateStr`）
   */
  trueSolarTime?: boolean;

  /**
   * 出生地东经度数（默认 120.0，即东八区标准经度）
   * 当 `trueSolarTime: true` 时用于计算平太阳时差与均时差（Equation of Time）
   */
  longitude?: number;
}

/**
 * `withOptions` 排盘参数
 */
export interface Option {
  /**
   * 日期类型：
   * - `'solar'`：阳历（默认）
   * - `'lunar'`：农历
   */
  type?: 'solar' | 'lunar';

  /**
   * 日期字符串，支持 `YYYY-M-D`、`YYYY/M/D`、`YYYY.M.D` 以及带具体时间 `YYYY-MM-DD HH:mm[:ss]`
   */
  dateStr: string;

  /**
   * 时辰索引【0～12】，0 为早子时 (00:00~01:00)，1 为丑时 ... 12 为晚子时 (23:00~00:00)。
   * 若 `dateStr` 中已包含具体小时分钟（如 `'2000-08-16 04:30'`），可省略 `timeIndex`，系统会自动推算。
   */
  timeIndex?: number;

  /**
   * 性别，支持多语言输入（如 `'男'` | `'女'` | `'male'` | `'female'` | `'남'` | `'여'` | `'乾造'` | `'坤造'`）
   */
  gender: GenderName;

  /**
   * 是否为农历闰月（仅当 `type === 'lunar'` 时有效，默认 `false`）
   */
  isLeapMonth?: boolean;

  /**
   * 是否调整农历闰月（八字节气月柱自动按太阳黄经节气分界，默认 `true`）
   */
  fixLeap?: boolean;

  /**
   * 输出语言，支持 `'zh-CN' | 'zh-TW' | 'en-US' | 'ja-JP' | 'ko-KR' | 'vi-VN'`，默认 `'zh-CN'`
   */
  language?: Language;

  /**
   * 出生地经度（如北京 116.4，成都 104.06），传入且开启 `trueSolarTime` 时自动换算真太阳时
   */
  longitude?: number;

  /**
   * 单次排盘局部配置，不会污染全局默认配置
   */
  config?: Config;
}

/**
 * 插件函数类型定义
 */
export type Plugin<T = never> = (this: T) => void;
