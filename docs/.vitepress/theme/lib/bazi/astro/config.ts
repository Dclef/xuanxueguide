import { Config } from '../data/types';

export type ResolvedConfig = Required<Config>;

const defaults = (): ResolvedConfig => ({
  yearDivide: 'normal',
  dayDivide: 'forward',
  horoscopeDivide: 'normal',
  trueSolarTime: false,
  longitude: 120,
});

const cloneConfig = (cfg: ResolvedConfig): ResolvedConfig => ({
  yearDivide: cfg.yearDivide,
  dayDivide: cfg.dayDivide,
  horoscopeDivide: cfg.horoscopeDivide,
  trueSolarTime: cfg.trueSolarTime,
  longitude: cfg.longitude,
});

const validatePartialConfig = (cfg: Config): void => {
  if (cfg.yearDivide !== undefined && !['normal', 'lunar'].includes(cfg.yearDivide)) {
    throw new Error('invalid yearDivide.');
  }
  if (cfg.dayDivide !== undefined && !['forward', 'current'].includes(cfg.dayDivide)) {
    throw new Error('invalid dayDivide.');
  }
  if (cfg.horoscopeDivide !== undefined && !['normal', 'lunar'].includes(cfg.horoscopeDivide)) {
    throw new Error('invalid horoscopeDivide.');
  }
  if (cfg.longitude !== undefined && (!Number.isFinite(cfg.longitude) || cfg.longitude < -180 || cfg.longitude > 180)) {
    throw new Error('invalid longitude.');
  }
};

let globalConfig: ResolvedConfig = defaults();
let activeConfig: ResolvedConfig | undefined;

/**
 * 合并用户配置与当前全局默认配置（不会改变全局配置）
 */
export const resolveConfig = (cfg?: Config): ResolvedConfig => {
  const base = cloneConfig(activeConfig ?? globalConfig);
  if (!cfg) {
    return base;
  }
  validatePartialConfig(cfg);
  return {
    yearDivide: cfg.yearDivide ?? base.yearDivide,
    dayDivide: cfg.dayDivide ?? base.dayDivide,
    horoscopeDivide: cfg.horoscopeDivide ?? base.horoscopeDivide,
    trueSolarTime: cfg.trueSolarTime ?? base.trueSolarTime,
    longitude: cfg.longitude ?? base.longitude,
  };
};

/**
 * 配置全局默认排盘规则（影响之后生成的命盘）
 */
export const config = (cfg: Config): void => {
  validatePartialConfig(cfg);
  globalConfig = {
    ...globalConfig,
    ...(cfg.yearDivide !== undefined ? { yearDivide: cfg.yearDivide } : {}),
    ...(cfg.dayDivide !== undefined ? { dayDivide: cfg.dayDivide } : {}),
    ...(cfg.horoscopeDivide !== undefined ? { horoscopeDivide: cfg.horoscopeDivide } : {}),
    ...(cfg.trueSolarTime !== undefined ? { trueSolarTime: cfg.trueSolarTime } : {}),
    ...(cfg.longitude !== undefined ? { longitude: cfg.longitude } : {}),
  };
};

/**
 * 获取当前生效配置的独立副本
 */
export const getConfig = (): ResolvedConfig => cloneConfig(activeConfig ?? globalConfig);

/**
 * 重置全局配置为初始默认值
 */
export const resetConfig = (): void => {
  globalConfig = defaults();
};

/**
 * 在同步计算期间临时应用指定配置，结束后自动恢复
 */
export const withConfig = <T>(cfg: ResolvedConfig, calculate: () => T): T => {
  const previous = activeConfig;
  activeConfig = cloneConfig(cfg);
  try {
    return calculate();
  } finally {
    activeConfig = previous;
  }
};
