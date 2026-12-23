import { Lunar, LunarYear, Solar } from 'lunar-typescript';
import {
  CHINESE_TIME,
  EarthlyBranchKey,
  GenderKey,
  HeavenlyStemKey,
  Language,
  PILLAR_KEYS,
  PILLAR_NAME_KEYS,
  PillarKey,
  TIME_RANGE,
  earthlyBranches,
  heavenlyStems,
} from '../data';
import { Option, Pillar, Plugin, SolarTermInfo } from '../data/types';
import { GenderName, kot, t, withLanguage } from '../i18n';
import { ShenShaContext, getPillarShenSha } from '../star';
import {
  ParsedDateTime,
  applyTrueSolarTime,
  formatChineseDate,
  formatGanZhi,
  getChangSheng12Key,
  getFiveRatStem,
  getHiddenStems,
  getMingGong,
  getNaYinKey,
  getShenGong,
  getSignKeyByMonthDay,
  getTaiXi,
  getTaiYuan,
  getTenGodKey,
  getXunAndKongWang,
  parseDateAndTime,
  toBranchKey,
  toStemKey,
} from '../utils';
import { analyzeFiveElements } from './analyzer';
import { config, getConfig, resetConfig, resolveConfig, withConfig } from './config';
import { bindContext } from './context';
import FunctionalAstrolabe, { IFunctionalAstrolabe } from './FunctionalAstrolabe';
import FunctionalPillar, { IFunctionalPillar } from './FunctionalPillar';
import { detectInteractions } from './interactions';

const _plugins: Array<Plugin<never>> = [];

/**
 * 批量注册全局插件
 */
export const loadPlugins = <P extends IFunctionalAstrolabe = IFunctionalAstrolabe>(plugins: Array<Plugin<P>>): void => {
  _plugins.push(...(plugins as Array<Plugin<never>>));
};

/**
 * 注册单个全局插件
 */
export const loadPlugin = <P extends IFunctionalAstrolabe = IFunctionalAstrolabe>(plugin: Plugin<P>): void => {
  _plugins.push(plugin as Plugin<never>);
};

export { config, getConfig, resetConfig };

const resolveGenderKey = (gender: GenderName): GenderKey => {
  const gKey = kot<GenderKey>(String(gender), 'Gender');
  if (gKey !== 'male' && gKey !== 'female') {
    throw new Error('invalid gender.');
  }
  return gKey;
};

/**
 * 构建单柱 FunctionalPillar 实例
 */
const createFunctionalPillar = (
  index: number,
  key: PillarKey,
  stemKey: HeavenlyStemKey,
  branchKey: EarthlyBranchKey,
  dayMasterKey: HeavenlyStemKey,
  shenShaCtx: ShenShaContext,
): IFunctionalPillar => {
  const isDay = key === 'day';
  const tenGodKey = getTenGodKey(dayMasterKey, stemKey, isDay);
  const stemMeta = heavenlyStems[stemKey];
  const branchMeta = earthlyBranches[branchKey];
  const { xun, kongWang } = getXunAndKongWang(stemKey, branchKey);

  const pillarData: Pillar = {
    index,
    key,
    name: t(PILLAR_NAME_KEYS[index]),
    heavenlyStem: t(stemKey),
    earthlyBranch: t(branchKey),
    stemKey,
    branchKey,
    ganZhi: formatGanZhi(stemKey, branchKey),
    stemElement: t(stemMeta.fiveElement),
    branchElement: t(branchMeta.fiveElement),
    stemYinYang: t(stemMeta.yinYang),
    branchYinYang: t(branchMeta.yinYang),
    tenGod: t(tenGodKey),
    tenGodKey,
    hiddenStems: getHiddenStems(dayMasterKey, branchKey),
    naYin: t(getNaYinKey(stemKey, branchKey)),
    changSheng12: t(getChangSheng12Key(dayMasterKey, branchKey)),
    selfSitting: t(getChangSheng12Key(stemKey, branchKey)),
    xun,
    kongWang,
    shenSha: getPillarShenSha(shenShaCtx, stemKey, branchKey, key),
  };

  return new FunctionalPillar(pillarData);
};

/**
 * 内部通用核心排盘构建函数
 */
const buildBaziFromSolar = <T extends IFunctionalAstrolabe>(
  originalParsed: ParsedDateTime,
  gender: GenderName,
  longitude?: number,
): T => {
  const genderKey = resolveGenderKey(gender);
  const cfg = getConfig();
  const effectiveLongitude = longitude ?? cfg.longitude;

  const effectiveParsed = cfg.trueSolarTime
    ? applyTrueSolarTime(originalParsed, effectiveLongitude)
    : originalParsed;

  const baseSolar = Solar.fromYmdHms(
    effectiveParsed.year,
    effectiveParsed.month,
    effectiveParsed.day,
    effectiveParsed.hour,
    effectiveParsed.minute,
    effectiveParsed.second,
  );

  // 处理晚子时 (timeIndex === 12)
  let calcSolar = baseSolar;
  if (effectiveParsed.timeIndex === 12 && cfg.dayDivide === 'forward') {
    const nextDay = baseSolar.next(1);
    calcSolar = Solar.fromYmdHms(
      nextDay.getYear(),
      nextDay.getMonth(),
      nextDay.getDay(),
      0,
      effectiveParsed.minute,
      effectiveParsed.second,
    );
  }

  const baseLunar = baseSolar.getLunar();
  const calcLunar = calcSolar.getLunar();
  const eightChar = calcLunar.getEightChar();
  eightChar.setSect(cfg.dayDivide === 'current' ? 2 : 1);

  const yearGz = cfg.yearDivide === 'lunar' ? calcLunar.getYearInGanZhi() : calcLunar.getYearInGanZhiExact();
  const monthGz = cfg.yearDivide === 'lunar' ? calcLunar.getMonthInGanZhi() : calcLunar.getMonthInGanZhiExact();
  const dayGz = eightChar.getDay();

  const yearly: [HeavenlyStemKey, EarthlyBranchKey] = [toStemKey(yearGz[0]), toBranchKey(yearGz[1])];
  const monthly: [HeavenlyStemKey, EarthlyBranchKey] = [toStemKey(monthGz[0]), toBranchKey(monthGz[1])];
  const daily: [HeavenlyStemKey, EarthlyBranchKey] = [toStemKey(dayGz[0]), toBranchKey(dayGz[1])];

  // 时柱计算：支持早晚子时与 dayDivide 配置
  let hourly: [HeavenlyStemKey, EarthlyBranchKey];
  if (effectiveParsed.timeIndex === 12 && cfg.dayDivide === 'current') {
    // 夜子时日柱不换，但时干按次日早子时起算（传统夜子时正宗排法）
    const nextDayLunar = baseSolar.next(1).getLunar();
    const nextDayStemKey = toStemKey(nextDayLunar.getDayInGanZhi()[0]);
    hourly = [getFiveRatStem(nextDayStemKey, 'ziEarthly'), 'ziEarthly'];
  } else {
    const timeGz = eightChar.getTime();
    hourly = [toStemKey(timeGz[0]), toBranchKey(timeGz[1])];
  }

  const dayMasterKey = daily[0];
  const dayMasterMeta = heavenlyStems[dayMasterKey];

  const shenShaCtx: ShenShaContext = {
    yearStem: yearly[0],
    yearBranch: yearly[1],
    monthStem: monthly[0],
    monthBranch: monthly[1],
    dayStem: daily[0],
    dayBranch: daily[1],
  };

  const yearPillar = createFunctionalPillar(0, 'year', yearly[0], yearly[1], dayMasterKey, shenShaCtx);
  const monthPillar = createFunctionalPillar(1, 'month', monthly[0], monthly[1], dayMasterKey, shenShaCtx);
  const dayPillar = createFunctionalPillar(2, 'day', daily[0], daily[1], dayMasterKey, shenShaCtx);
  const hourPillar = createFunctionalPillar(3, 'hour', hourly[0], hourly[1], dayMasterKey, shenShaCtx);

  const pillarList: IFunctionalPillar[] = [yearPillar, monthPillar, dayPillar, hourPillar];
  const pillars: Record<PillarKey, IFunctionalPillar> = {
    year: yearPillar,
    month: monthPillar,
    day: dayPillar,
    hour: hourPillar,
  };

  const taiYuan = getTaiYuan(monthly[0], monthly[1]);
  const taiXi = getTaiXi(daily[0], daily[1]);
  const mingGong = getMingGong(yearly[0], monthly[1], hourly[1]);
  const shenGong = getShenGong(yearly[0], monthly[1], hourly[1]);

  const kongWang: Record<PillarKey, [string, string]> = {
    year: yearPillar.kongWang,
    month: monthPillar.kongWang,
    day: dayPillar.kongWang,
    hour: hourPillar.kongWang,
  };

  const fiveElements = analyzeFiveElements(yearly, monthly, daily, hourly);

  const interactions = detectInteractions(
    pillarList.map((p) => ({
      key: p.key,
      label: p.name,
      stemKey: p.stemKey,
      branchKey: p.branchKey,
    })),
  );

  const prevJieObj = calcLunar.getPrevJie();
  const nextJieObj = calcLunar.getNextJie();
  const solarTerms: SolarTermInfo = {
    prevJie: prevJieObj.getName(),
    prevJieDate: prevJieObj.getSolar().toYmdHms(),
    nextJie: nextJieObj.getName(),
    nextJieDate: nextJieObj.getSolar().toYmdHms(),
    currentTerm: calcLunar.getJieQi() || prevJieObj.getName(),
  };

  const signKey = getSignKeyByMonthDay(originalParsed.month, originalParsed.day);
  const zodiacKey = earthlyBranches[yearly[1]].zodiac;

  const isLeap = baseLunar.getMonth() < 0;
  const lunarDateFormatted = `${baseLunar.getYearInChinese()}年${isLeap ? t('leapMonth') : ''}${baseLunar.getMonthInChinese()}月${baseLunar.getDayInChinese()}`;

  const result = new FunctionalAstrolabe(
    {
      gender: t(genderKey),
      yinYang: t(genderKey === 'male' ? 'qianZao' : 'kunZao'),
      solarDate: originalParsed.normalizedDateStr,
      trueSolarDate: effectiveParsed.normalizedDateTimeStr,
      lunarDate: lunarDateFormatted,
      chineseDate: formatChineseDate(yearly, monthly, daily, hourly),
      rawDates: {
        solarDate: originalParsed.normalizedDateStr,
        solarDateTime: originalParsed.normalizedDateTimeStr,
        trueSolarDateTime: effectiveParsed.normalizedDateTimeStr,
        lunarDate: {
          lunarYear: baseLunar.getYear(),
          lunarMonth: Math.abs(baseLunar.getMonth()),
          lunarDay: baseLunar.getDay(),
          isLeap,
          yearGanZhi: yearGz,
          monthGanZhi: monthGz,
          dayGanZhi: dayGz,
          timeGanZhi: `${t(hourly[0])}${t(hourly[1])}`,
        },
        chineseDate: {
          yearly,
          monthly,
          daily,
          hourly,
        },
        timeIndex: effectiveParsed.timeIndex,
      },
      time: t(CHINESE_TIME[effectiveParsed.timeIndex]),
      timeRange: TIME_RANGE[effectiveParsed.timeIndex],
      sign: t(signKey),
      zodiac: t(zodiacKey),
      dayMaster: t(dayMasterKey),
      dayMasterElement: t(dayMasterMeta.fiveElement),
      dayMasterYinYang: t(dayMasterMeta.yinYang),
      pillars,
      pillarList,
      taiYuan,
      taiXi,
      mingGong,
      shenGong,
      kongWang,
      fiveElements,
      interactions,
      solarTerms,
      copyright: `copyright © 2023-${new Date().getFullYear()} bazi`,
    },
    genderKey,
  );

  bindContext(result);
  _plugins.forEach((plugin) => result.use(plugin));

  return result as unknown as T;
};

/**
 * 通过阳历日期获取八字命盘信息
 *
 * @param solarDateStr 阳历日期【`YYYY-M-D` 或 `YYYY-MM-DD HH:mm`】
 * @param timeIndex 出生时辰序号【`0~12`】
 * @param gender 性别【`'男' | '女' | 'male' | 'female'` 等多语言】
 * @param fixLeap 是否调整闰月（默认 `true`）
 * @param language 输出语言（默认当前全局语言 `'zh-CN'`）
 */
export function bySolar<T extends IFunctionalAstrolabe = FunctionalAstrolabe>(
  solarDateStr: string,
  timeIndex: number,
  gender: GenderName,
  fixLeap: boolean = true,
  language?: Language,
): T {
  void fixLeap;
  const targetLang = language ?? undefined;
  const run = () => {
    const parsed = parseDateAndTime(solarDateStr, timeIndex, false);
    return buildBaziFromSolar<T>(parsed, gender);
  };
  return targetLang ? withLanguage(targetLang, run) : run();
}

/**
 * `bySolar` 的别名
 */
export const astrolabeBySolarDate = bySolar;

/**
 * 通过农历日期获取八字命盘信息
 *
 * @param lunarDateStr 农历日期【`YYYY-M-D`】，例如 `2000-7-17`
 * @param timeIndex 出生时辰序号【`0~12`】
 * @param gender 性别【`'男' | '女' | 'male' | 'female'`】
 * @param isLeapMonth 是否闰月【默认 `false`】（若当年该月并非闰月则自动忽略该标记）
 * @param fixLeap 是否调整闰月【默认 `true`】
 * @param language 输出语言
 */
export function byLunar<T extends IFunctionalAstrolabe = FunctionalAstrolabe>(
  lunarDateStr: string,
  timeIndex: number,
  gender: GenderName,
  isLeapMonth: boolean = false,
  fixLeap: boolean = true,
  language?: Language,
): T {
  void fixLeap;
  const targetLang = language ?? undefined;
  const run = () => {
    const parsedLunar = parseDateAndTime(lunarDateStr, timeIndex, true);
    const leapMonthOfYear = LunarYear.fromYear(parsedLunar.year).getLeapMonth();
    const effectiveLunarMonth =
      isLeapMonth && leapMonthOfYear === parsedLunar.month ? -parsedLunar.month : parsedLunar.month;

    let lunarObj: Lunar;
    try {
      lunarObj = Lunar.fromYmdHms(
        parsedLunar.year,
        effectiveLunarMonth,
        parsedLunar.day,
        parsedLunar.hour,
        parsedLunar.minute,
        parsedLunar.second,
      );
    } catch {
      throw new Error('invalid date.');
    }

    const solarObj = lunarObj.getSolar();
    const solarDateStrResolved = `${solarObj.getYear()}-${solarObj.getMonth()}-${solarObj.getDay()} ${ String(parsedLunar.hour).padStart(2, '0') }:${ String(parsedLunar.minute).padStart(2, '0') }:${ String(parsedLunar.second).padStart(2, '0') }`;
    const parsedSolar = parseDateAndTime(solarDateStrResolved, parsedLunar.timeIndex, false);

    return buildBaziFromSolar<T>(parsedSolar, gender);
  };

  return targetLang ? withLanguage(targetLang, run) : run();
}

/**
 * `byLunar` 的别名
 */
export const astrolabeByLunarDate = byLunar;

/**
 * 通过配置对象获取八字命盘（支持局部 config、真太阳时经度校准、阳历/农历自动分发）
 *
 * `option.config` 仅对当前命盘生效，不会修改全局默认配置。
 */
export function withOptions<T extends IFunctionalAstrolabe = FunctionalAstrolabe>(option: Option): T {
  const {
    type = 'solar',
    dateStr,
    timeIndex,
    gender,
    isLeapMonth = false,
    fixLeap = true,
    language,
    longitude,
    config: cfg,
  } = option;

  if (!['solar', 'lunar'].includes(type)) {
    throw new Error('invalid date type.');
  }

  const mergedCfg = resolveConfig({
    ...cfg,
    ...(longitude !== undefined ? { longitude } : {}),
  });

  return withConfig(mergedCfg, () => {
    const run = () => {
      if (type === 'solar') {
        const parsed = parseDateAndTime(dateStr, timeIndex, false);
        return buildBaziFromSolar<T>(parsed, gender, longitude);
      }
      const parsedLunar = parseDateAndTime(dateStr, timeIndex, true);
      return byLunar<T>(dateStr, parsedLunar.timeIndex, gender, isLeapMonth, fixLeap);
    };

    return language ? withLanguage(language, run) : run();
  });
}

/**
 * 直接通过四柱干支字符串反推/构建八字命盘（适用于已知四柱干支如 `'庚辰'`, `'甲申'`, `'丙午'`, `'庚寅'` 的直接分析场景）
 */
export function byPillars<T extends IFunctionalAstrolabe = FunctionalAstrolabe>(params: {
  year: string;
  month: string;
  day: string;
  hour: string;
  gender?: GenderName;
  language?: Language;
}): T {
  const { year, month, day, hour, gender = 'male', language } = params;

  const parsePair = (gz: string): [HeavenlyStemKey, EarthlyBranchKey] => {
    const trimmed = gz.trim();
    const parts = trimmed.includes(' ') ? trimmed.split(/\s+/) : [trimmed[0], trimmed.slice(1)];
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw new Error(`invalid pillar ganZhi: ${gz}`);
    }
    const sKey = toStemKey(parts[0]);
    const bKey = toBranchKey(parts[1]);
    return [sKey, bKey];
  };

  const run = () => {
    const genderKey = resolveGenderKey(gender);
    const yearly = parsePair(year);
    const monthly = parsePair(month);
    const daily = parsePair(day);
    const hourly = parsePair(hour);
    const dayMasterKey = daily[0];
    const dayMasterMeta = heavenlyStems[dayMasterKey];

    const shenShaCtx: ShenShaContext = {
      yearStem: yearly[0],
      yearBranch: yearly[1],
      monthStem: monthly[0],
      monthBranch: monthly[1],
      dayStem: daily[0],
      dayBranch: daily[1],
    };

    const yearPillar = createFunctionalPillar(0, 'year', yearly[0], yearly[1], dayMasterKey, shenShaCtx);
    const monthPillar = createFunctionalPillar(1, 'month', monthly[0], monthly[1], dayMasterKey, shenShaCtx);
    const dayPillar = createFunctionalPillar(2, 'day', daily[0], daily[1], dayMasterKey, shenShaCtx);
    const hourPillar = createFunctionalPillar(3, 'hour', hourly[0], hourly[1], dayMasterKey, shenShaCtx);

    const pillarList: IFunctionalPillar[] = [yearPillar, monthPillar, dayPillar, hourPillar];
    const pillars: Record<PillarKey, IFunctionalPillar> = {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      hour: hourPillar,
    };

    const taiYuan = getTaiYuan(monthly[0], monthly[1]);
    const taiXi = getTaiXi(daily[0], daily[1]);
    const mingGong = getMingGong(yearly[0], monthly[1], hourly[1]);
    const shenGong = getShenGong(yearly[0], monthly[1], hourly[1]);

    const kongWang: Record<PillarKey, [string, string]> = {
      year: yearPillar.kongWang,
      month: monthPillar.kongWang,
      day: dayPillar.kongWang,
      hour: hourPillar.kongWang,
    };

    const fiveElements = analyzeFiveElements(yearly, monthly, daily, hourly);
    const interactions = detectInteractions(
      pillarList.map((p) => ({
        key: p.key,
        label: p.name,
        stemKey: p.stemKey,
        branchKey: p.branchKey,
      })),
    );

    const result = new FunctionalAstrolabe(
      {
        gender: t(genderKey),
        yinYang: t(genderKey === 'male' ? 'qianZao' : 'kunZao'),
        solarDate: '2000-01-01',
        trueSolarDate: '2000-01-01 00:00:00',
        lunarDate: '',
        chineseDate: formatChineseDate(yearly, monthly, daily, hourly),
        rawDates: {
          solarDate: '2000-01-01',
          solarDateTime: '2000-01-01 00:00:00',
          trueSolarDateTime: '2000-01-01 00:00:00',
          lunarDate: {
            lunarYear: 2000,
            lunarMonth: 1,
            lunarDay: 1,
            isLeap: false,
            yearGanZhi: yearPillar.ganZhi,
            monthGanZhi: monthPillar.ganZhi,
            dayGanZhi: dayPillar.ganZhi,
            timeGanZhi: hourPillar.ganZhi,
          },
          chineseDate: {
            yearly,
            monthly,
            daily,
            hourly,
          },
          timeIndex: 0,
        },
        time: t(CHINESE_TIME[0]),
        timeRange: TIME_RANGE[0],
        sign: '',
        zodiac: t(earthlyBranches[yearly[1]].zodiac),
        dayMaster: t(dayMasterKey),
        dayMasterElement: t(dayMasterMeta.fiveElement),
        dayMasterYinYang: t(dayMasterMeta.yinYang),
        pillars,
        pillarList,
        taiYuan,
        taiXi,
        mingGong,
        shenGong,
        kongWang,
        fiveElements,
        interactions,
        solarTerms: {
          prevJie: '',
          prevJieDate: '',
          nextJie: '',
          nextJieDate: '',
          currentTerm: '',
        },
        copyright: `copyright © 2023-${new Date().getFullYear()} bazi`,
      },
      genderKey,
    );

    bindContext(result);
    _plugins.forEach((plugin) => result.use(plugin));
    return result as unknown as T;
  };

  return language ? withLanguage(language, run) : run();
}

/**
 * 通过公历日期获取十二生肖
 */
export const getZodiacBySolarDate = (solarDateStr: string, language?: Language): string => {
  const parsed = parseDateAndTime(solarDateStr, 0, false);
  const cfg = getConfig();
  const solar = Solar.fromYmdHms(parsed.year, parsed.month, parsed.day, 12, 0, 0);
  const lunar = solar.getLunar();
  const yearGz = cfg.yearDivide === 'lunar' ? lunar.getYearInGanZhi() : lunar.getYearInGanZhiExact();
  const branchKey = toBranchKey(yearGz[1]);
  const zodiacKey = earthlyBranches[branchKey].zodiac;

  return language ? withLanguage(language, () => t(zodiacKey)) : t(zodiacKey);
};

/**
 * 通过公历日期获取十二星座
 */
export const getSignBySolarDate = (solarDateStr: string, language?: Language): string => {
  const parsed = parseDateAndTime(solarDateStr, 0, false);
  const signKey = getSignKeyByMonthDay(parsed.month, parsed.day);
  return language ? withLanguage(language, () => t(signKey)) : t(signKey);
};

/**
 * 通过农历日期获取十二星座
 */
export const getSignByLunarDate = (
  lunarDateStr: string,
  isLeapMonth: boolean = false,
  language?: Language,
): string => {
  const parsedLunar = parseDateAndTime(lunarDateStr, 0, true);
  const leapMonthOfYear = LunarYear.fromYear(parsedLunar.year).getLeapMonth();
  const effectiveMonth =
    isLeapMonth && leapMonthOfYear === parsedLunar.month ? -parsedLunar.month : parsedLunar.month;
  const lunar = Lunar.fromYmd(parsedLunar.year, effectiveMonth, parsedLunar.day);
  const solar = lunar.getSolar();
  const signKey = getSignKeyByMonthDay(solar.getMonth(), solar.getDay());
  return language ? withLanguage(language, () => t(signKey)) : t(signKey);
};

/**
 * 通过公历日期与时辰快速获取四柱干支字符串
 */
export const getFourPillarsBySolarDate = (
  solarDateStr: string,
  timeIndex: number = 0,
  language?: Language,
): string => {
  const chart = bySolar(solarDateStr, timeIndex, 'male', true, language);
  return chart.chineseDate;
};

export { PILLAR_KEYS };
export type { IFunctionalAstrolabe };
