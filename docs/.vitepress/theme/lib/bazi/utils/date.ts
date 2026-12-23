export interface ParsedDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  hasExplicitTime: boolean;
  timeIndex: number;
  normalizedDateStr: string;
  normalizedDateTimeStr: string;
}

/**
 * 将小时数 (0~23) 转换为时辰索引 (0~12)
 * - 00:00~00:59 -> 0 (早子时)
 * - 01:00~02:59 -> 1 (丑时)
 * ...
 * - 21:00~22:59 -> 11 (亥时)
 * - 23:00~23:59 -> 12 (晚子时)
 */
export const hourToTimeIndex = (hour: number): number => {
  if (hour < 0 || hour > 23 || !Number.isInteger(hour)) {
    throw new Error('invalid hour.');
  }
  if (hour === 0) return 0;
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
};

/**
 * 将时辰索引 (0~12) 转换为代表小时数 (用于未提供具体时分时构造 Solar)
 */
export const timeIndexToHour = (timeIndex: number): number => {
  if (!Number.isInteger(timeIndex) || timeIndex < 0 || timeIndex > 12) {
    throw new Error('invalid timeIndex.');
  }
  if (timeIndex === 0) return 0;
  if (timeIndex === 12) return 23;
  return timeIndex * 2 - 1;
};

const pad2 = (n: number): string => String(n).padStart(2, '0');
const pad4 = (n: number): string => String(n).padStart(4, '0');

/**
 * 校验公历某年某月的最大天数（与格里历/儒略历规则一致）
 */
const getDaysInSolarMonth = (year: number, month: number): number => {
  if (month === 2) {
    const isLeap = year <= 1582 ? year % 4 === 0 : (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
};

/**
 * 解析并校验日期字符串与时辰索引
 */
export const parseDateAndTime = (
  dateInput: string | Date,
  timeIndex?: number,
  isLunar: boolean = false,
): ParsedDateTime => {
  if (dateInput instanceof Date) {
    if (Number.isNaN(dateInput.getTime())) {
      throw new Error('invalid date.');
    }
    const year = dateInput.getFullYear();
    const month = dateInput.getMonth() + 1;
    const day = dateInput.getDate();
    const hour = timeIndex !== undefined ? timeIndexToHour(timeIndex) : dateInput.getHours();
    const minute = timeIndex !== undefined ? 0 : dateInput.getMinutes();
    const second = timeIndex !== undefined ? 0 : dateInput.getSeconds();
    const resolvedTimeIndex = timeIndex !== undefined ? timeIndex : hourToTimeIndex(hour);

    return {
      year,
      month,
      day,
      hour,
      minute,
      second,
      hasExplicitTime: true,
      timeIndex: resolvedTimeIndex,
      normalizedDateStr: `${pad4(year)}-${pad2(month)}-${pad2(day)}`,
      normalizedDateTimeStr: `${pad4(year)}-${pad2(month)}-${pad2(day)} ${pad2(hour)}:${pad2(minute)}:${pad2(second)}`,
    };
  }

  if (typeof dateInput !== 'string' || !dateInput.trim()) {
    throw new Error('invalid date.');
  }

  const match = dateInput
    .trim()
    .match(/^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/);

  if (!match) {
    throw new Error('invalid date.');
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hasExplicitTime = match[4] !== undefined;

  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) {
    throw new Error('invalid date.');
  }

  if (!isLunar) {
    const maxDay = getDaysInSolarMonth(year, month);
    if (day > maxDay) {
      throw new Error('invalid date.');
    }
    // 1582年10月5日至10月14日格里历空白期校验
    if (year === 1582 && month === 10 && day >= 5 && day <= 14) {
      throw new Error('invalid date.');
    }
  } else if (day > 30) {
    throw new Error('invalid date.');
  }

  let hour = 0;
  let minute = 30;
  let second = 0;
  let resolvedTimeIndex = 0;

  if (hasExplicitTime) {
    hour = Number(match[4]);
    minute = Number(match[5]);
    second = match[6] !== undefined ? Number(match[6]) : 0;
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
      throw new Error('invalid date.');
    }
    if (timeIndex !== undefined) {
      if (!Number.isInteger(timeIndex) || timeIndex < 0 || timeIndex > 12) {
        throw new Error('invalid timeIndex.');
      }
      resolvedTimeIndex = timeIndex;
      // 若调用方显式指定了早/晚子时或特定时辰且与小时不匹配，以显式 timeIndex 为准但保留分钟（除非跨时辰）
      if (hourToTimeIndex(hour) !== timeIndex) {
        hour = timeIndexToHour(timeIndex);
      }
    } else {
      resolvedTimeIndex = hourToTimeIndex(hour);
    }
  } else {
    resolvedTimeIndex = timeIndex !== undefined ? timeIndex : 0;
    if (!Number.isInteger(resolvedTimeIndex) || resolvedTimeIndex < 0 || resolvedTimeIndex > 12) {
      throw new Error('invalid timeIndex.');
    }
    hour = timeIndexToHour(resolvedTimeIndex);
    minute = 30;
    second = 0;
  }

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    hasExplicitTime,
    timeIndex: resolvedTimeIndex,
    normalizedDateStr: `${pad4(year)}-${pad2(month)}-${pad2(day)}`,
    normalizedDateTimeStr: `${pad4(year)}-${pad2(month)}-${pad2(day)} ${pad2(hour)}:${pad2(minute)}:${pad2(second)}`,
  };
};

/**
 * 真太阳时换算（平太阳时经度差 + 天文均时差 Equation of Time）
 *
 * @param parsed 原始解析时间
 * @param longitude 出生地东经度数（默认 120.0）
 */
export const applyTrueSolarTime = (parsed: ParsedDateTime, longitude: number = 120): ParsedDateTime => {
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('invalid longitude.');
  }

  const utcMs = Date.UTC(parsed.year, parsed.month - 1, parsed.day, parsed.hour, parsed.minute, parsed.second);
  const startOfYearMs = Date.UTC(parsed.year, 0, 1, 0, 0, 0);
  const dayOfYear = Math.floor((utcMs - startOfYearMs) / 86400000) + 1;

  // 经度时差（每度 4 分钟 = 240 秒）
  const longitudeOffsetSec = (longitude - 120) * 240;

  // 均时差 Equation of Time（单位：分钟 -> 秒）
  const bRad = ((2 * Math.PI) / 365) * (dayOfYear - 81);
  const eotMinutes = 9.87 * Math.sin(2 * bRad) - 7.53 * Math.cos(bRad) - 1.5 * Math.sin(bRad);
  const eotSec = eotMinutes * 60;

  const totalOffsetMs = Math.round((longitudeOffsetSec + eotSec) * 1000);
  const adjustedDate = new Date(utcMs + totalOffsetMs);

  const year = adjustedDate.getUTCFullYear();
  const month = adjustedDate.getUTCMonth() + 1;
  const day = adjustedDate.getUTCDate();
  const hour = adjustedDate.getUTCHours();
  const minute = adjustedDate.getUTCMinutes();
  const second = adjustedDate.getUTCSeconds();
  const timeIndex = hourToTimeIndex(hour);

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    hasExplicitTime: true,
    timeIndex,
    normalizedDateStr: `${pad4(year)}-${pad2(month)}-${pad2(day)}`,
    normalizedDateTimeStr: `${pad4(year)}-${pad2(month)}-${pad2(day)} ${pad2(hour)}:${pad2(minute)}:${pad2(second)}`,
  };
};

/**
 * 根据公历月日获取西方十二星座内部 Key
 */
export const getSignKeyByMonthDay = (month: number, day: number): string => {
  const md = month * 100 + day;
  if (md >= 321 && md <= 419) return 'aries';
  if (md >= 420 && md <= 520) return 'taurus';
  if (md >= 521 && md <= 621) return 'gemini';
  if (md >= 622 && md <= 722) return 'cancer';
  if (md >= 723 && md <= 822) return 'leo';
  if (md >= 823 && md <= 922) return 'virgo';
  if (md >= 923 && md <= 1023) return 'libra';
  if (md >= 1024 && md <= 1122) return 'scorpio';
  if (md >= 1123 && md <= 1221) return 'sagittarius';
  if (md >= 1222 || md <= 119) return 'capricorn';
  if (md >= 120 && md <= 218) return 'aquarius';
  return 'pisces';
};
