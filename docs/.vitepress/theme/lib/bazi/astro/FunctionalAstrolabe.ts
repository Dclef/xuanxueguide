import { Lunar, Solar } from 'lunar-typescript';
import {
  EarthlyBranchKey,
  FiveElementKey,
  HeavenlyStemKey,
  InteractionTypeKey,
  PILLAR_KEYS,
  PILLAR_NAME_KEYS,
  PillarKey,
  ShenShaKey,
  TenGodKey,
  earthlyBranches,
  heavenlyStems,
} from '../data';
import {
  BaziAstrolabe,
  BaziAstrolabeJSON,
  DecadalHoroscopeItem,
  ExtraPillarInfo,
  FiveElementsAnalysis,
  HoroscopePillar,
  IFunctionalAstrolabe,
  IFunctionalBazi,
  IFunctionalHoroscope,
  IFunctionalPillar,
  Interaction,
  Plugin,
  RawDates,
  SolarTermInfo,
  StartYunInfo,
} from '../data/types';
import {
  FiveElementName,
  InteractionTypeName,
  PillarName,
  ShenShaName,
  TenGodName,
  kot,
  t,
} from '../i18n';
import { ShenShaContext, getPillarShenSha } from '../star';
import {
  formatGanZhi,
  getChangSheng12Key,
  getHiddenStems,
  getNaYinKey,
  getTenGodKey,
  getXunAndKongWang,
  parseDateAndTime,
  serialize,
  toBranchKey,
  toStemKey,
} from '../utils';
import { getConfig } from './config';
import { registerContextClass } from './context';
import FunctionalHoroscope from './FunctionalHoroscope';
import { PillarNode, detectInteractions } from './interactions';

export type { IFunctionalAstrolabe, IFunctionalBazi };

/**
 * 构建单个运限柱（大运、小运、流年、流月、流日、流时）数据
 */
const buildHoroscopePillar = (
  index: number,
  nameKey: string,
  stemKey: HeavenlyStemKey,
  branchKey: EarthlyBranchKey,
  dayMasterKey: HeavenlyStemKey,
  shenShaCtx: ShenShaContext,
  extra?: { ageRange?: [number, number]; yearRange?: [number, number] },
): HoroscopePillar => {
  const tenGodKey = getTenGodKey(dayMasterKey, stemKey, false);
  const { kongWang } = getXunAndKongWang(stemKey, branchKey);

  return {
    index,
    name: t(nameKey),
    heavenlyStem: t(stemKey),
    earthlyBranch: t(branchKey),
    stemKey,
    branchKey,
    ganZhi: formatGanZhi(stemKey, branchKey),
    tenGod: t(tenGodKey),
    hiddenStems: getHiddenStems(dayMasterKey, branchKey),
    naYin: t(getNaYinKey(stemKey, branchKey)),
    changSheng12: t(getChangSheng12Key(dayMasterKey, branchKey)),
    selfSitting: t(getChangSheng12Key(stemKey, branchKey)),
    kongWang,
    shenSha: getPillarShenSha(shenShaCtx, stemKey, branchKey, 'horoscope'),
    ...(extra?.ageRange ? { ageRange: extra.ageRange } : {}),
    ...(extra?.yearRange ? { yearRange: extra.yearRange } : {}),
  };
};

export class FunctionalAstrolabe implements IFunctionalAstrolabe {
  gender: string;
  yinYang: string;
  solarDate: string;
  trueSolarDate: string;
  lunarDate: string;
  chineseDate: string;
  rawDates: RawDates;
  time: string;
  timeRange: string;
  sign: string;
  zodiac: string;
  dayMaster: string;
  dayMasterElement: string;
  dayMasterYinYang: string;
  pillars: Record<PillarKey, IFunctionalPillar>;
  pillarList: IFunctionalPillar[];
  taiYuan: ExtraPillarInfo;
  taiXi: ExtraPillarInfo;
  mingGong: ExtraPillarInfo;
  shenGong: ExtraPillarInfo;
  kongWang: Record<PillarKey, [string, string]>;
  fiveElements: FiveElementsAnalysis;
  interactions: Interaction[];
  solarTerms: SolarTermInfo;
  copyright: string;

  private plugins: Array<Plugin<never>> = [];
  private _genderKey: 'male' | 'female';

  constructor(data: BaziAstrolabe, genderKey: 'male' | 'female' = 'male') {
    this.gender = data.gender;
    this.yinYang = data.yinYang;
    this.solarDate = data.solarDate;
    this.trueSolarDate = data.trueSolarDate;
    this.lunarDate = data.lunarDate;
    this.chineseDate = data.chineseDate;
    this.rawDates = data.rawDates;
    this.time = data.time;
    this.timeRange = data.timeRange;
    this.sign = data.sign;
    this.zodiac = data.zodiac;
    this.dayMaster = data.dayMaster;
    this.dayMasterElement = data.dayMasterElement;
    this.dayMasterYinYang = data.dayMasterYinYang;
    this.pillars = data.pillars;
    this.pillarList = data.pillarList;
    this.taiYuan = data.taiYuan;
    this.taiXi = data.taiXi;
    this.mingGong = data.mingGong;
    this.shenGong = data.shenGong;
    this.kongWang = data.kongWang;
    this.fiveElements = data.fiveElements;
    this.interactions = data.interactions;
    this.solarTerms = data.solarTerms;
    this.copyright = data.copyright;
    this._genderKey = genderKey;

    this.pillarList.forEach((p) => p.setAstrolabe(this));
  }

  use<P extends IFunctionalAstrolabe = IFunctionalAstrolabe>(plugin: Plugin<P>): void {
    this.plugins.push(plugin as Plugin<never>);
    plugin.apply(this as unknown as P);
  }

  toJSON = (): BaziAstrolabeJSON => serialize<BaziAstrolabeJSON>(this);

  pillar = (indexOrName: number | PillarKey | PillarName): IFunctionalPillar => {
    if (typeof indexOrName === 'number') {
      if (!Number.isInteger(indexOrName) || indexOrName < 0 || indexOrName > 3) {
        throw new Error('invalid pillar index.');
      }
      return this.pillarList[indexOrName];
    }

    if ((PILLAR_KEYS as readonly string[]).includes(indexOrName as string)) {
      return this.pillars[indexOrName as PillarKey];
    }

    const nameKey = kot(indexOrName as string, 'Pillar');
    const idx = (PILLAR_NAME_KEYS as readonly string[]).indexOf(nameKey);
    if (idx >= 0) {
      return this.pillarList[idx];
    }

    throw new Error('invalid pillar name.');
  };

  dayMasterPillar = (): IFunctionalPillar => this.pillars.day;

  shenSha = (name: ShenShaName): IFunctionalPillar[] => {
    return this.pillarList.filter((p) => p.hasShenSha(name));
  };

  hasShenSha = (names: ShenShaName | ShenShaName[]): boolean => {
    const list = Array.isArray(names) ? names : [names];
    const allKeys = new Set<ShenShaKey>();
    for (const p of this.pillarList) {
      p.shenSha.forEach((s) => allKeys.add(s.key));
    }
    return list.every((n) => allKeys.has(kot<ShenShaKey>(n, 'ShenSha')));
  };

  tenGod = (name: TenGodName, includeHidden: boolean = true): IFunctionalPillar[] => {
    return this.pillarList.filter((p) => p.hasTenGod(name, includeHidden));
  };

  hasTenGod = (names: TenGodName | TenGodName[], includeHidden: boolean = true): boolean => {
    const list = Array.isArray(names) ? names : [names];
    const allKeys = new Set<TenGodKey>();
    for (const p of this.pillarList) {
      allKeys.add(p.tenGodKey);
      if (includeHidden) {
        p.hiddenStems.forEach((h) => allKeys.add(h.tenGodKey));
      }
    }
    return list.every((n) => allKeys.has(kot<TenGodKey>(n, 'TenGod')));
  };

  hasElement = (element: FiveElementName, includeHidden: boolean = true): boolean => {
    return this.pillarList.some((p) => p.hasElement(element, includeHidden));
  };

  isLackOf = (element: FiveElementName, surfaceOnly: boolean = false): boolean => {
    const elemKey = kot<FiveElementKey>(element, 'Element');
    if (surfaceOnly) {
      return !this.pillarList.some(
        (p) =>
          heavenlyStems[p.stemKey].fiveElement === elemKey ||
          earthlyBranches[p.branchKey].fiveElement === elemKey,
      );
    }
    return !this.hasElement(element, true);
  };

  hasInteraction = (type?: InteractionTypeName): boolean => {
    if (!type) {
      return this.interactions.length > 0;
    }
    const targetKey = kot<InteractionTypeKey>(type, 'Interaction');
    return this.interactions.some((item) => item.typeKey === targetKey);
  };

  getInteractions = (type?: InteractionTypeName): Interaction[] => {
    if (!type) {
      return this.interactions;
    }
    const targetKey = kot<InteractionTypeKey>(type, 'Interaction');
    return this.interactions.filter((item) => item.typeKey === targetKey);
  };

  private _getYunObject = () => {
    const parsed = parseDateAndTime(this.rawDates.trueSolarDateTime, this.rawDates.timeIndex);
    const solar = Solar.fromYmdHms(
      parsed.year,
      parsed.month,
      parsed.day,
      parsed.hour,
      parsed.minute,
      parsed.second,
    );
    const lunar = solar.getLunar();
    const eightChar = lunar.getEightChar();
    const cfg = getConfig();
    eightChar.setSect(cfg.dayDivide === 'current' ? 2 : 1);
    const genderCode = this._genderKey === 'male' ? 1 : 0;
    return eightChar.getYun(genderCode, 1);
  };

  private _getShenShaContext = (): ShenShaContext => ({
    yearStem: this.rawDates.chineseDate.yearly[0],
    yearBranch: this.rawDates.chineseDate.yearly[1],
    monthStem: this.rawDates.chineseDate.monthly[0],
    monthBranch: this.rawDates.chineseDate.monthly[1],
    dayStem: this.rawDates.chineseDate.daily[0],
    dayBranch: this.rawDates.chineseDate.daily[1],
  });

  decadalList = (count: number = 10): DecadalHoroscopeItem[] => {
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      throw new Error('invalid decadal count.');
    }
    const yun = this._getYunObject();
    // getDaYun(count + 1) 中下标 0 为起运前童限，下标 1~count 为正式大运
    const daYunArr = yun.getDaYun(count + 1);
    const dayMasterKey = this.rawDates.chineseDate.daily[0];
    const shenShaCtx = this._getShenShaContext();

    return daYunArr.slice(1).map((dy, idx) => {
      const gz = dy.getGanZhi();
      const stemKey = toStemKey(gz[0]);
      const branchKey = toBranchKey(gz[1]);
      const startAge = dy.getStartAge();
      const endAge = dy.getEndAge();
      const startYear = dy.getStartYear();
      const endYear = dy.getEndYear();

      const basePillar = buildHoroscopePillar(idx, 'decadal', stemKey, branchKey, dayMasterKey, shenShaCtx, {
        ageRange: [startAge, endAge],
        yearRange: [startYear, endYear],
      });

      const yearlyList = dy.getLiuNian().map((ln) => {
        const lnGz = ln.getGanZhi();
        const lnStemKey = toStemKey(lnGz[0]);
        const lnBranchKey = toBranchKey(lnGz[1]);
        const lnTenGodKey = getTenGodKey(dayMasterKey, lnStemKey, false);

        return {
          year: ln.getYear(),
          age: ln.getAge(),
          heavenlyStem: t(lnStemKey),
          earthlyBranch: t(lnBranchKey),
          ganZhi: formatGanZhi(lnStemKey, lnBranchKey),
          tenGod: t(lnTenGodKey),
          naYin: t(getNaYinKey(lnStemKey, lnBranchKey)),
        };
      });

      return {
        ...basePillar,
        startAge,
        endAge,
        startYear,
        endYear,
        yearlyList,
      };
    });
  };

  horoscope = (targetDate: string | Date = new Date(), timeIndexOfTarget?: number): IFunctionalHoroscope => {
    const parsedTarget = parseDateAndTime(targetDate, timeIndexOfTarget, false);
    const cfg = getConfig();

    // 处理目标日期晚子时分界
    let calcSolar = Solar.fromYmdHms(
      parsedTarget.year,
      parsedTarget.month,
      parsedTarget.day,
      parsedTarget.hour,
      parsedTarget.minute,
      parsedTarget.second,
    );
    if (parsedTarget.timeIndex === 12 && cfg.dayDivide === 'forward') {
      const nextDay = calcSolar.next(1);
      calcSolar = Solar.fromYmdHms(nextDay.getYear(), nextDay.getMonth(), nextDay.getDay(), 0, parsedTarget.minute, 0);
    }

    const targetLunar = calcSolar.getLunar();
    const targetEightChar = targetLunar.getEightChar();
    targetEightChar.setSect(cfg.dayDivide === 'current' ? 2 : 1);

    const yun = this._getYunObject();
    const startSolar = yun.getStartSolar();
    const startYear = startSolar.getYear();
    const daYunArr = yun.getDaYun(12);
    const firstDaYun = daYunArr[1];
    const startAge = firstDaYun ? firstDaYun.getStartAge() : 1;

    const startYun: StartYunInfo = {
      years: yun.getStartYear(),
      months: yun.getStartMonth(),
      days: yun.getStartDay(),
      hours: yun.getStartHour(),
      startSolarDate: startSolar.toYmdHms(),
      startYear,
      startAge,
      isForward: yun.isForward(),
    };

    const birthSolar = parseDateAndTime(this.rawDates.solarDateTime, this.rawDates.timeIndex);
    const nominalAge = Math.max(1, parsedTarget.year - birthSolar.year + 1);
    const age = Math.max(0, parsedTarget.year - birthSolar.year);

    const dayMasterKey = this.rawDates.chineseDate.daily[0];
    const shenShaCtx = this._getShenShaContext();

    // 按八字岁运分界（默认立春换年，或农历正月初一换年）计算当前所属岁运年，避免 1 月元旦至立春前误跨年
    const liChun = targetLunar.getJieQiTable()['立春'];
    const horoYear =
      cfg.horoscopeDivide === 'lunar'
        ? targetLunar.getYear()
        : calcSolar.getMonth() <= 2 && liChun && calcSolar.toYmdHms() < liChun.toYmdHms()
          ? parsedTarget.year - 1
          : parsedTarget.year;

    // 查找当前所在大运与小运
    let matchedDaYun = daYunArr.find(
      (dy, i) => i > 0 && horoYear >= dy.getStartYear() && horoYear <= dy.getEndYear(),
    );
    const isStarted =
      parsedTarget.normalizedDateTimeStr >= startYun.startSolarDate || horoYear > startYun.startYear;

    if (!matchedDaYun) {
      matchedDaYun = horoYear < startYear ? daYunArr[1] : daYunArr[daYunArr.length - 1];
    }

    const decadalIndex = Math.max(0, daYunArr.indexOf(matchedDaYun) - 1);
    const decadalGz = matchedDaYun.getGanZhi();
    const decadalStemKey = toStemKey(decadalGz[0]);
    const decadalBranchKey = toBranchKey(decadalGz[1]);

    // 查找小运（XiaoYun）：必须从命中的当前大运对象读取，否则 daYunArr[0] 仅覆盖起运前数年
    const xiaoYunArr = matchedDaYun.getXiaoYun();
    const matchedXiaoYun =
      xiaoYunArr.find((xy) => xy.getYear() === horoYear) ??
      daYunArr[0].getXiaoYun().find((xy) => xy.getYear() === horoYear) ??
      xiaoYunArr[0];
    const xiaoYunGz = matchedXiaoYun.getGanZhi();
    const xiaoYunStemKey = toStemKey(xiaoYunGz[0]);
    const xiaoYunBranchKey = toBranchKey(xiaoYunGz[1]);

    // 流年、流月、流日、流时干支
    const yearlyGz =
      cfg.horoscopeDivide === 'lunar' ? targetLunar.getYearInGanZhi() : targetLunar.getYearInGanZhiExact();
    const monthlyGz =
      cfg.horoscopeDivide === 'lunar' ? targetLunar.getMonthInGanZhi() : targetLunar.getMonthInGanZhiExact();
    const dailyGz = targetEightChar.getDay();
    const hourlyGz = targetEightChar.getTime();

    const yearlyStemKey = toStemKey(yearlyGz[0]);
    const yearlyBranchKey = toBranchKey(yearlyGz[1]);
    const monthlyStemKey = toStemKey(monthlyGz[0]);
    const monthlyBranchKey = toBranchKey(monthlyGz[1]);
    const dailyStemKey = toStemKey(dailyGz[0]);
    const dailyBranchKey = toBranchKey(dailyGz[1]);
    const hourlyStemKey = toStemKey(hourlyGz[0]);
    const hourlyBranchKey = toBranchKey(hourlyGz[1]);

    const decadalPillar = buildHoroscopePillar(
      decadalIndex,
      'decadal',
      decadalStemKey,
      decadalBranchKey,
      dayMasterKey,
      shenShaCtx,
      {
        ageRange: [matchedDaYun.getStartAge(), matchedDaYun.getEndAge()],
        yearRange: [matchedDaYun.getStartYear(), matchedDaYun.getEndYear()],
      },
    );

    const agePillar = buildHoroscopePillar(
      matchedXiaoYun.getIndex(),
      'turn',
      xiaoYunStemKey,
      xiaoYunBranchKey,
      dayMasterKey,
      shenShaCtx,
    );

    const yearlyPillar = buildHoroscopePillar(
      0,
      'yearly',
      yearlyStemKey,
      yearlyBranchKey,
      dayMasterKey,
      shenShaCtx,
    );

    const monthlyPillar = buildHoroscopePillar(
      0,
      'monthly',
      monthlyStemKey,
      monthlyBranchKey,
      dayMasterKey,
      shenShaCtx,
    );

    const dailyPillar = buildHoroscopePillar(0, 'daily', dailyStemKey, dailyBranchKey, dayMasterKey, shenShaCtx);

    const hourlyPillar = buildHoroscopePillar(
      parsedTarget.timeIndex,
      'hourly',
      hourlyStemKey,
      hourlyBranchKey,
      dayMasterKey,
      shenShaCtx,
    );

    // 检测运限（大运、流年、流月、流日、流时）与原局四柱的刑冲合会关系
    const allNodes: PillarNode[] = [
      ...this.pillarList.map((p) => ({
        key: p.key,
        label: p.name,
        stemKey: p.stemKey,
        branchKey: p.branchKey,
      })),
      { key: 'decadal', label: decadalPillar.name, stemKey: decadalStemKey, branchKey: decadalBranchKey },
      { key: 'yearly', label: yearlyPillar.name, stemKey: yearlyStemKey, branchKey: yearlyBranchKey },
      { key: 'monthly', label: monthlyPillar.name, stemKey: monthlyStemKey, branchKey: monthlyBranchKey },
      { key: 'daily', label: dailyPillar.name, stemKey: dailyStemKey, branchKey: dailyBranchKey },
      { key: 'hourly', label: hourlyPillar.name, stemKey: hourlyStemKey, branchKey: hourlyBranchKey },
    ];

    const horoscopeInteractions = detectInteractions(allNodes, 4);

    return new FunctionalHoroscope({
      solarDate: parsedTarget.normalizedDateStr,
      lunarDate: `${targetLunar.getYearInChinese()}年${targetLunar.getMonthInChinese()}月${targetLunar.getDayInChinese()}`,
      nominalAge,
      age,
      isStarted,
      startYun,
      decadal: decadalPillar,
      agePillar,
      yearly: yearlyPillar,
      monthly: monthlyPillar,
      daily: dailyPillar,
      hourly: hourlyPillar,
      interactions: horoscopeInteractions,
    });
  };
}

registerContextClass(FunctionalAstrolabe.prototype);
export { FunctionalAstrolabe as FunctionalBazi };
export default FunctionalAstrolabe;


