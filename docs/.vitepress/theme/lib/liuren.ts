/**
 * 大六壬起课引擎（纯前端静态计算，依赖 lunar-typescript）
 * 依据站内《六壬大全·卷一 起例》《注解大六壬指南》《毕法赋》实现：
 * 天地盘、四课、九宗门三传（贼克/比用/涉害/遥克/昴星/别责/八专/伏吟/返吟）、十二天将、遁干六亲、神煞及毕法赋匹配。
 */
import { Solar } from 'lunar-typescript';
import { BIFA_100, CELESTIAL_GENERALS, MONTH_GENERAL_META } from './liurenClassics';

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
const GENERALS_ORDER = [
  '贵人', '腾蛇', '朱雀', '六合', '勾陈', '青龙',
  '天空', '白虎', '太常', '玄武', '太阴', '天后',
] as const;

const STEM_EL = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'] as const;
const BRANCH_EL = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'] as const;

const CONTROLS: Record<string, string> = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };
const GENERATES: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };

/** 十干寄宫：甲寅乙辰丙戊巳，丁己未庚申，辛戌壬亥癸丑 */
export const JI_GONG: Record<number, number> = {
  0: 2, // 甲->寅
  1: 4, // 乙->辰
  2: 5, // 丙->巳
  3: 7, // 丁->未
  4: 5, // 戊->巳
  5: 7, // 己->未
  6: 8, // 庚->申
  7: 10, // 辛->戌
  8: 11, // 壬->亥
  9: 1, // 癸->丑
};

/** 寄宫反向索引：地盘某支上寄有哪些天干 */
const LODGED_STEMS: Record<number, number[]> = {};
for (let b = 0; b < 12; b++) LODGED_STEMS[b] = [];
for (let s = 0; s < 10; s++) LODGED_STEMS[JI_GONG[s]].push(s);

/** 中气 -> 月将（地支索引） */
export const QI_TO_YUEJIANG: Record<string, number> = {
  雨水: 11, // 亥 登明
  春分: 10, // 戌 河魁
  谷雨: 9,  // 酉 从魁
  小满: 8,  // 申 传送
  夏至: 7,  // 未 小吉
  大暑: 6,  // 午 胜光
  处暑: 5,  // 巳 太乙
  秋分: 4,  // 辰 天罡
  霜降: 3,  // 卯 太冲
  小雪: 2,  // 寅 功曹
  冬至: 1,  // 丑 大吉
  大寒: 0,  // 子 神后
};

/** 昼夜贵人（甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸蛇兔藏，六辛逢马虎） */
const DAY_NOBLE = [1, 0, 11, 11, 1, 0, 1, 6, 5, 5]; // 子0 丑1 寅2 卯3 辰4 巳5 午6 未7 申8 酉9 戌10 亥11
const NIGHT_NOBLE = [7, 8, 9, 9, 7, 8, 7, 2, 3, 3];

/** 刑映射（伏吟递刑用） */
const XING_MAP: Record<number, number> = {
  0: 3, 3: 0,
  2: 5, 5: 8, 8: 2,
  1: 10, 10: 7, 7: 1,
  4: 4, 6: 6, 9: 9, 11: 11,
};
const SELF_PUNISH = new Set([4, 6, 9, 11]); // 辰午酉亥

/** 六合、六冲 */
const LIU_HE: Record<number, number> = {
  0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6,
};
const LIU_CHONG = (b: number) => (b + 6) % 12;

/** 天干五合（别责法刚日用） */
const STEM_COMBINE = (s: number) => (s + 5) % 10;

/** 驿马 / 桃花 / 劫煞 / 禄 / 刃 / 日德 */
function horseOf(b: number): number {
  if ([8, 0, 4].includes(b)) return 2; // 申子辰->寅
  if ([2, 6, 10].includes(b)) return 8; // 寅午戌->申
  if ([5, 9, 1].includes(b)) return 11; // 巳酉丑->亥
  return 5; // 亥卯未->巳
}
function peachOf(b: number): number {
  if ([8, 0, 4].includes(b)) return 9; // 酉
  if ([2, 6, 10].includes(b)) return 3; // 卯
  if ([5, 9, 1].includes(b)) return 6; // 午
  return 0; // 子
}
const LU_MAP = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
const REN_MAP = [3, 2, 6, 5, 6, 5, 9, 8, 0, 11];
const DE_MAP = [2, 8, 5, 11, 5, 2, 8, 5, 11, 5]; // 甲寅 乙申 丙巳 丁亥 戊巳 己寅 庚申 辛巳 壬亥 癸巳（按《六壬大全》五阳干德与阴干寄）

export type LiuQin = '父母' | '兄弟' | '子孙' | '妻财' | '官鬼';
export const LIUQIN_EN: Record<LiuQin, string> = {
  父母: 'Parent',
  兄弟: 'Sibling',
  子孙: 'Offspring',
  妻财: 'Wealth',
  官鬼: 'Officer',
};

function getLiuQin(dayStemEl: string, targetEl: string): LiuQin {
  if (targetEl === dayStemEl) return '兄弟';
  if (GENERATES[targetEl] === dayStemEl) return '父母';
  if (GENERATES[dayStemEl] === targetEl) return '子孙';
  if (CONTROLS[dayStemEl] === targetEl) return '妻财';
  return '官鬼';
}

export function gzIndex(gz: string): number {
  const s = STEMS.indexOf(gz[0] as (typeof STEMS)[number]);
  const b = BRANCHES.indexOf(gz[1] as (typeof BRANCHES)[number]);
  for (let i = 0; i < 60; i++) {
    if (i % 10 === s && i % 12 === b) return i;
  }
  return 0;
}

export interface LiurenLesson {
  index: 1 | 2 | 3 | 4;
  label: string;
  labelEn: string;
  lowerLabel: string;
  lowerBranchIdx: number;
  upperBranchIdx: number;
  upperBranch: string;
  general: string;
  relation: '贼' | '克' | '无';
  isDayStem: boolean;
}

export interface LiurenTransmission {
  stage: '初传' | '中传' | '末传';
  stageEn: '1st' | '2nd' | '3rd';
  branchIdx: number;
  branch: string;
  earthUnder: string;
  dunGan: string;
  isVoid: boolean;
  general: string;
  liuQin: LiuQin;
  element: string;
}

export interface LiurenPalace {
  earthIdx: number;
  earthBranch: string;
  heavenIdx: number;
  heavenBranch: string;
  general: string;
  dunGan: string;
  isVoid: boolean;
  isYueJiang: boolean;
  isZhanShi: boolean;
  isDayBranch: boolean;
  isDayJiGong: boolean;
  inChuan: Array<'初' | '中' | '末'>;
}

export interface BifaMatch {
  id: number;
  num: string;
  verse: string;
  reason: string;
  reasonEn: string;
}

export interface LiurenOptions {
  manualYueJiangIdx?: number | null;
  forceDayNight?: 'auto' | 'day' | 'night';
}

export interface LiurenResult {
  datetime: string;
  lunarLabel: string;
  lunarLabelEn: string;
  yearGz: string;
  monthGz: string;
  dayGz: string;
  hourGz: string;
  prevQiName: string;
  prevQiTime: string;
  yueJiangIdx: number;
  yueJiangBranch: string;
  yueJiangName: string;
  yueJiangNameEn: string;
  hourBranchIdx: number;
  hourBranch: string;
  isDayGui: boolean;
  guiRenIdx: number;
  guiRenBranch: string;
  guiRenForward: boolean;
  xunShouGz: string;
  voidBranches: [string, string];
  zongMen: string;
  zongMenEn: string;
  keTi: string[];
  keTiEn: string[];
  methodNote: string;
  methodNoteEn: string;
  lessons: [LiurenLesson, LiurenLesson, LiurenLesson, LiurenLesson]; // 1..4 课
  transmissions: [LiurenTransmission, LiurenTransmission, LiurenTransmission];
  palaces: LiurenPalace[]; // indexed by earthIdx 0..11
  shenSha: {
    lu: string;
    ren: string;
    de: string;
    horse: string;
    peach: string;
    voidBranches: [string, string];
  };
  bifaMatches: BifaMatch[];
}

export interface CoreKeResult {
  yueJiangIdx: number;
  hourBranchIdx: number;
  dayStemIdx: number;
  dayBranchIdx: number;
  isDayGui: boolean;
  guiRenIdx: number;
  guiRenForward: boolean;
  heavenOnEarth: (e: number) => number;
  earthUnderHeaven: (h: number) => number;
  generalOnHeaven: (h: number) => string;
  lessons: [LiurenLesson, LiurenLesson, LiurenLesson, LiurenLesson];
  chuan: [number, number, number];
  zongMen: string;
  zongMenEn: string;
  keTi: string[];
  keTiEn: string[];
  methodNote: string;
  methodNoteEn: string;
}

/** 根据日干支、月将与占时计算天地盘、四课、九宗门三传与十二天将（方便 720 课全量回归测试） */
export function solveLiurenCore(
  dayStemIdx: number,
  dayBranchIdx: number,
  yueJiangIdx: number,
  hourBranchIdx: number,
  isDayGui: boolean,
): CoreKeResult {
  const isYangDay = dayStemIdx % 2 === 0;
  const dayStemEl = STEM_EL[dayStemIdx];
  const dayJi = JI_GONG[dayStemIdx];

  const heavenOnEarth = (e: number) => (yueJiangIdx + (e - hourBranchIdx + 12) % 12) % 12;
  const earthUnderHeaven = (h: number) => (hourBranchIdx + (h - yueJiangIdx + 12) % 12) % 12;

  // 十二天将：贵人所临地盘为亥子丑寅卯辰则顺，巳午未申酉戌则逆
  const guiRenIdx = isDayGui ? DAY_NOBLE[dayStemIdx] : NIGHT_NOBLE[dayStemIdx];
  const guiEarth = earthUnderHeaven(guiRenIdx);
  const guiRenForward = [11, 0, 1, 2, 3, 4].includes(guiEarth);

  const generalByHeaven: Record<number, string> = {};
  for (let i = 0; i < 12; i++) {
    const h = guiRenForward ? (guiRenIdx + i) % 12 : (guiRenIdx - i + 12) % 12;
    generalByHeaven[h] = GENERALS_ORDER[i];
  }
  const generalOnHeaven = (h: number) => generalByHeaven[(h + 12) % 12];

  // 四课
  const h1 = heavenOnEarth(dayJi);
  const h2 = heavenOnEarth(h1);
  const h3 = heavenOnEarth(dayBranchIdx);
  const h4 = heavenOnEarth(h3);

  const rel = (lowerEl: string, upperEl: string): '贼' | '克' | '无' => {
    if (CONTROLS[lowerEl] === upperEl) return '贼'; // 下贼上
    if (CONTROLS[upperEl] === lowerEl) return '克'; // 上克下
    return '无';
  };

  const lessons: [LiurenLesson, LiurenLesson, LiurenLesson, LiurenLesson] = [
    {
      index: 1,
      label: '一课（干阳）',
      labelEn: 'Lesson 1 (Stem)',
      lowerLabel: STEMS[dayStemIdx],
      lowerBranchIdx: dayJi,
      upperBranchIdx: h1,
      upperBranch: BRANCHES[h1],
      general: generalOnHeaven(h1),
      relation: rel(dayStemEl, BRANCH_EL[h1]),
      isDayStem: true,
    },
    {
      index: 2,
      label: '二课（干阴）',
      labelEn: 'Lesson 2 (Stem Yin)',
      lowerLabel: BRANCHES[h1],
      lowerBranchIdx: h1,
      upperBranchIdx: h2,
      upperBranch: BRANCHES[h2],
      general: generalOnHeaven(h2),
      relation: rel(BRANCH_EL[h1], BRANCH_EL[h2]),
      isDayStem: false,
    },
    {
      index: 3,
      label: '三课（支阳）',
      labelEn: 'Lesson 3 (Branch)',
      lowerLabel: BRANCHES[dayBranchIdx],
      lowerBranchIdx: dayBranchIdx,
      upperBranchIdx: h3,
      upperBranch: BRANCHES[h3],
      general: generalOnHeaven(h3),
      relation: rel(BRANCH_EL[dayBranchIdx], BRANCH_EL[h3]),
      isDayStem: false,
    },
    {
      index: 4,
      label: '四课（支阴）',
      labelEn: 'Lesson 4 (Branch Yin)',
      lowerLabel: BRANCHES[h3],
      lowerBranchIdx: h3,
      upperBranchIdx: h4,
      upperBranch: BRANCHES[h4],
      general: generalOnHeaven(h4),
      relation: rel(BRANCH_EL[h3], BRANCH_EL[h4]),
      isDayStem: false,
    },
  ];

  // 去重后的候选课（按上神合并同支）
  function uniqueByUpper(list: LiurenLesson[]): LiurenLesson[] {
    const seen = new Set<number>();
    const out: LiurenLesson[] = [];
    for (const l of list) {
      if (!seen.has(l.upperBranchIdx)) {
        seen.add(l.upperBranchIdx);
        out.push(l);
      }
    }
    return out;
  }

  // 涉害深浅（涉害行来本家止，计地支及所寄天干）
  function sheHaiDepth(cand: LiurenLesson, mode: 'zei' | 'ke'): number {
    const u = cand.upperBranchIdx;
    const uEl = BRANCH_EL[u];
    const startE = earthUnderHeaven(u);
    let depth = 0;
    let p = startE;
    for (let step = 0; step < 12; step++) {
      if (p === u) break;
      const bEl = BRANCH_EL[p];
      if (mode === 'zei' ? CONTROLS[bEl] === uEl : CONTROLS[uEl] === bEl) depth++;
      for (const st of LODGED_STEMS[p]) {
        const sEl = STEM_EL[st];
        if (mode === 'zei' ? CONTROLS[sEl] === uEl : CONTROLS[uEl] === sEl) depth++;
      }
      p = (p + 1) % 12;
    }
    return depth;
  }

  function mengZhongJi(e: number): number {
    if ([2, 8, 5, 11].includes(e)) return 2; // 寅申巳亥 孟
    if ([0, 6, 3, 9].includes(e)) return 1;  // 子午卯酉 仲
    return 0;                                // 辰戌丑未 季
  }

  function pickByBiYongAndSheHai(
    candidates: LiurenLesson[],
    mode: 'zei' | 'ke',
    isYaoKe = false,
  ): { chosen: number; name: string; nameEn: string; subKeTi: string; subKeTiEn: string; note: string; noteEn: string } {
    if (candidates.length === 1) {
      const c = candidates[0];
      if (isYaoKe) {
        return {
          chosen: c.upperBranchIdx,
          name: '遥克法',
          nameEn: 'Remote Clash',
          subKeTi: mode === 'zei' ? '蒿矢' : '弹射',
          subKeTiEn: mode === 'zei' ? 'HaoShi (Arrow)' : 'TanShe (Slingshot)',
          note: mode === 'zei' ? `四课无直接克贼，神「${BRANCHES[c.upperBranchIdx]}」遥克日干（蒿矢）。` : `四课无直接克贼，日干遥克神「${BRANCHES[c.upperBranchIdx]}」（弹射）。`,
          noteEn: mode === 'zei' ? `No direct clash; ${BRANCHES[c.upperBranchIdx]} remotely clashes Day Stem.` : `No direct clash; Day Stem remotely controls ${BRANCHES[c.upperBranchIdx]}.`,
        };
      }
      return {
        chosen: c.upperBranchIdx,
        name: '贼克法',
        nameEn: 'Direct Clash',
        subKeTi: mode === 'zei' ? '重审' : '元首',
        subKeTiEn: mode === 'zei' ? 'ChongShen (Review)' : 'YuanShou (Sovereign)',
        note: mode === 'zei' ? `惟一课下贼上（${c.label}），名「重审课」。` : `惟一课上克下（${c.label}），名「元首课」。`,
        noteEn: mode === 'zei' ? `Single bottom-up clash (${c.labelEn}): ChongShen.` : `Single top-down clash (${c.labelEn}): YuanShou.`,
      };
    }

    // 比用法（知一）：与日干阴阳相同者取之
    const biMatches = candidates.filter((c) => (c.upperBranchIdx % 2 === 0) === isYangDay);
    if (biMatches.length === 1) {
      return {
        chosen: biMatches[0].upperBranchIdx,
        name: isYaoKe ? '遥克·比用' : '比用法',
        nameEn: isYaoKe ? 'Remote · Parity' : 'Parity (ZhiYi)',
        subKeTi: isYaoKe ? (mode === 'zei' ? '蒿矢' : '弹射') : '知一',
        subKeTiEn: isYaoKe ? (mode === 'zei' ? 'HaoShi' : 'TanShe') : 'ZhiYi',
        note: `多课${mode === 'zei' ? '下贼上' : '上克下'}，择与日干阴阳相合之「${BRANCHES[biMatches[0].upperBranchIdx]}」发用。`,
        noteEn: `Multiple clashes resolved by matching Yin/Yang parity with Day Stem (${BRANCHES[biMatches[0].upperBranchIdx]}).`,
      };
    }

    // 涉害法：从俱比或不比者中取涉害最深者
    const pool = biMatches.length > 0 ? biMatches : candidates;
    const scored = pool.map((c) => ({
      c,
      depth: sheHaiDepth(c, mode),
      mzj: mengZhongJi(earthUnderHeaven(c.upperBranchIdx)),
    }));
    const maxD = Math.max(...scored.map((s) => s.depth));
    let top = scored.filter((s) => s.depth === maxD);
    if (top.length === 1) {
      return {
        chosen: top[0].c.upperBranchIdx,
        name: isYaoKe ? '遥克·涉害' : '涉害法',
        nameEn: isYaoKe ? 'Remote · Crossing' : 'SheHai (Crossing)',
        subKeTi: isYaoKe ? '遥克' : '涉害',
        subKeTiEn: isYaoKe ? 'YaoKe' : 'SheHai',
        note: `涉害深浅分明，「${BRANCHES[top[0].c.upperBranchIdx]}」涉害最深（${maxD}重）发用。`,
        noteEn: `Resolved by deepest crossing count (${maxD}) for ${BRANCHES[top[0].c.upperBranchIdx]}.`,
      };
    }
    const maxMzj = Math.max(...top.map((s) => s.mzj));
    top = top.filter((s) => s.mzj === maxMzj);
    if (top.length === 1) {
      const mzjName = maxMzj === 2 ? '见机' : maxMzj === 1 ? '察微' : '缀瑕';
      return {
        chosen: top[0].c.upperBranchIdx,
        name: '涉害法',
        nameEn: 'SheHai',
        subKeTi: mzjName,
        subKeTiEn: maxMzj === 2 ? 'JianJi (Corner)' : maxMzj === 1 ? 'ChaWei (Cardinal)' : 'ZhuiXia',
        note: `涉害同深，依「孟深仲浅季当休」取「${BRANCHES[top[0].c.upperBranchIdx]}」发用（${mzjName}）。`,
        noteEn: `Equal crossing depth; resolved by Meng/Zhong/Ji priority (${mzjName}).`,
      };
    }
    // 复等：刚日取干上侧，柔日取支上侧
    const prefOrder = isYangDay ? [1, 2, 3, 4] : [3, 4, 1, 2];
    top.sort((a, b) => prefOrder.indexOf(a.c.index) - prefOrder.indexOf(b.c.index));
    return {
      chosen: top[0].c.upperBranchIdx,
      name: '涉害法',
      nameEn: 'SheHai',
      subKeTi: '复等',
      subKeTiEn: 'FuDeng (Tie)',
      note: `涉害俱等，${isYangDay ? '刚日先干' : '柔日先支'}取「${BRANCHES[top[0].c.upperBranchIdx]}」发用。`,
      noteEn: `Equal depth and seat; ${isYangDay ? 'Yang day favors Stem lesson' : 'Yin day favors Branch lesson'}.`,
    };
  }

  const isFuYin = yueJiangIdx === hourBranchIdx;
  const isFanYin = (yueJiangIdx - hourBranchIdx + 12) % 12 === 6;

  // 统计不重复课数（区分八专2课、别责3课）
  const uniqueLessonsKey = new Set(lessons.map((l) => `${l.lowerBranchIdx}-${l.upperBranchIdx}-${l.isDayStem ? 'S' : 'B'}`));
  const isBaZhuan = dayJi === dayBranchIdx;
  const isBieZe = !isBaZhuan && (h3 === dayJi || h1 === dayBranchIdx || (h1 === h3 && lessons[1].upperBranchIdx === lessons[3].upperBranchIdx));
  // 更精准的「三课备」判定：干阳与支阳合并（即 h1 === h3 且下位同属或干支阴相同）
  const uniquePairCount = new Set([
    `${dayJi}:${h1}`,
    `${h1}:${h2}`,
    `${dayBranchIdx}:${h3}`,
    `${h3}:${h4}`,
  ]).size;
  void uniqueLessonsKey;
  void isBieZe;

  const keTi: string[] = [];
  const keTiEn: string[] = [];
  let zongMen = '';
  let zongMenEn = '';
  let methodNote = '';
  let methodNoteEn = '';
  let chuan: [number, number, number] = [h1, h2, h3];

  const zeiList = uniqueByUpper(lessons.filter((l) => l.relation === '贼'));
  const keList = uniqueByUpper(lessons.filter((l) => l.relation === '克'));

  // 1. 伏吟法（天地盘同位）
  if (isFuYin) {
    keTi.push('伏吟');
    keTiEn.push('FuYin');
    let c1: number;
    if (zeiList.length > 0 || keList.length > 0) {
      const pick = zeiList.length > 0 ? pickByBiYongAndSheHai(zeiList, 'zei') : pickByBiYongAndSheHai(keList, 'ke');
      c1 = pick.chosen;
      keTi.push(pick.subKeTi, '不虞');
      keTiEn.push(pick.subKeTiEn, 'BuYu');
      methodNote = `伏吟有克，取「${BRANCHES[c1]}」发用，递刑定中末传。`;
      methodNoteEn = `FuYin with clash: starts at ${BRANCHES[c1]}, advancing by punishment.`;
    } else {
      c1 = isYangDay ? h1 : h3;
      keTi.push(isYangDay ? '自任' : '自信');
      keTiEn.push(isYangDay ? 'ZiRen' : 'ZiXin');
      methodNote = `伏吟无克，${isYangDay ? '刚日取干上神' : '柔日取支上神'}发用，递刑定中末传。`;
      methodNoteEn = `Pure FuYin: ${isYangDay ? 'Yang day takes Stem top' : 'Yin day takes Branch top'}, advancing by punishment.`;
    }
    let c2: number;
    if (SELF_PUNISH.has(c1)) {
      c2 = isYangDay ? h3 : h1;
      keTi.push('杜传');
      keTiEn.push('DuChuan');
    } else {
      c2 = XING_MAP[c1];
    }
    let c3: number;
    if (SELF_PUNISH.has(c2) || XING_MAP[c2] === c1) {
      c3 = LIU_CHONG(c2);
    } else {
      c3 = XING_MAP[c2];
    }
    chuan = [c1, c2, c3];
    zongMen = '伏吟法';
    zongMenEn = 'FuYin';
  }
  // 2. 返吟法（天地盘对冲）
  else if (isFanYin) {
    keTi.push('返吟');
    keTiEn.push('FanYin');
    if (zeiList.length > 0 || keList.length > 0) {
      const pick = zeiList.length > 0 ? pickByBiYongAndSheHai(zeiList, 'zei') : pickByBiYongAndSheHai(keList, 'ke');
      const c1 = pick.chosen;
      const c2 = heavenOnEarth(c1);
      const c3 = heavenOnEarth(c2);
      chuan = [c1, c2, c3];
      zongMen = `返吟·${pick.name}`;
      zongMenEn = `FanYin · ${pick.nameEn}`;
      keTi.push(pick.subKeTi);
      keTiEn.push(pick.subKeTiEn);
      methodNote = `返吟有克，${pick.note}中末对冲往复。`;
      methodNoteEn = `FanYin with clash: ${pick.noteEn}`;
    } else {
      const c1 = horseOf(dayBranchIdx);
      chuan = [c1, h3, h1];
      zongMen = '返吟法';
      zongMenEn = 'FanYin';
      keTi.push('井栏射', '无依');
      keTiEn.push('JingLanShe', 'WuYi');
      methodNote = `返吟无克（井栏射格），取日支驿马「${BRANCHES[c1]}」为初传，支上为中，干上为末。`;
      methodNoteEn = `Pure FanYin (JingLanShe): Day Branch Horse (${BRANCHES[c1]}) starts, then Branch top and Stem top.`;
    }
  }
  // 3. 贼克 / 比用 / 涉害
  else if (zeiList.length > 0 || keList.length > 0) {
    const pick = zeiList.length > 0 ? pickByBiYongAndSheHai(zeiList, 'zei') : pickByBiYongAndSheHai(keList, 'ke');
    const c1 = pick.chosen;
    const c2 = heavenOnEarth(c1);
    const c3 = heavenOnEarth(c2);
    chuan = [c1, c2, c3];
    zongMen = pick.name;
    zongMenEn = pick.nameEn;
    keTi.push(pick.subKeTi);
    keTiEn.push(pick.subKeTiEn);
    methodNote = pick.note;
    methodNoteEn = pick.noteEn;
  }
  // 4. 八专法（两课无克，不论遥克！）
  else if (isBaZhuan || uniquePairCount <= 2) {
    const c1 = isYangDay ? (h1 + 2) % 12 : (h4 - 2 + 12) % 12;
    chuan = [c1, h1, h1];
    zongMen = '八专法';
    zongMenEn = 'BaZhuan';
    keTi.push('八专');
    keTiEn.push('BaZhuan');
    methodNote = isYangDay
      ? `两课无克（八专），刚日从干上「${BRANCHES[h1]}」顺数三位取「${BRANCHES[c1]}」发用，中末归干上。`
      : `两课无克（八专），柔日从支阴「${BRANCHES[h4]}」逆数三位取「${BRANCHES[c1]}」发用，中末归干上。`;
    methodNoteEn = isYangDay
      ? `BaZhuan (Yang day): count +3 inclusive from Stem top (${BRANCHES[h1]}) to ${BRANCHES[c1]}.`
      : `BaZhuan (Yin day): count -3 inclusive from Lesson 4 (${BRANCHES[h4]}) to ${BRANCHES[c1]}.`;
  }
  // 5. 遥克法（非伏吟、非返吟、非八专）
  else {
    const haoShi = uniqueByUpper(lessons.slice(1).filter((l) => CONTROLS[BRANCH_EL[l.upperBranchIdx]] === dayStemEl));
    const tanShe = uniqueByUpper(lessons.slice(1).filter((l) => CONTROLS[dayStemEl] === BRANCH_EL[l.upperBranchIdx]));

    if (haoShi.length > 0 || tanShe.length > 0) {
      const pick = haoShi.length > 0 ? pickByBiYongAndSheHai(haoShi, 'zei', true) : pickByBiYongAndSheHai(tanShe, 'ke', true);
      const c1 = pick.chosen;
      const c2 = heavenOnEarth(c1);
      const c3 = heavenOnEarth(c2);
      chuan = [c1, c2, c3];
      zongMen = pick.name;
      zongMenEn = pick.nameEn;
      keTi.push(pick.subKeTi);
      keTiEn.push(pick.subKeTiEn);
      methodNote = pick.note;
      methodNoteEn = pick.noteEn;
    }
    // 6. 别责法（三课备，无克无遥克）
    else if (uniquePairCount === 3) {
      const c1 = isYangDay
        ? heavenOnEarth(JI_GONG[STEM_COMBINE(dayStemIdx)])
        : (dayBranchIdx + 4) % 12;
      chuan = [c1, h1, h1];
      zongMen = '别责法';
      zongMenEn = 'BieZe';
      keTi.push('别责');
      keTiEn.push('BieZe');
      methodNote = isYangDay
        ? `四课不全三课备（别责），刚日取干合寄宫上神「${BRANCHES[c1]}」发用，中末归干上。`
        : `四课不全三课备（别责），柔日取支前三合「${BRANCHES[c1]}」发用，中末归干上。`;
      methodNoteEn = isYangDay
        ? `BieZe (Yang day): upper branch over combined stem's lodge (${BRANCHES[c1]}), ending on Stem top.`
        : `BieZe (Yin day): next trine branch (${BRANCHES[c1]}), ending on Stem top.`;
    }
    // 7. 昴星法（四课全备，无克无遥克）
    else {
      if (isYangDay) {
        const c1 = heavenOnEarth(9); // 地盘酉上神
        chuan = [c1, h3, h1];
        keTi.push('昴星', '虎视转蓬');
        keTiEn.push('MaoXing', 'Tiger Gaze');
        methodNote = `四课全备无克无遥，刚日仰观地盘酉上神「${BRANCHES[c1]}」发用，中取支上、末取干上。`;
        methodNoteEn = `MaoXing (Yang day): look up from Earth You to ${BRANCHES[c1]}, then Branch top and Stem top.`;
      } else {
        const c1 = earthUnderHeaven(9); // 天盘酉下神
        chuan = [c1, h1, h3];
        keTi.push('昴星', '冬蛇掩目');
        keTiEn.push('MaoXing', 'Winter Snake');
        methodNote = `四课全备无克无遥，柔日俯视天盘酉下神「${BRANCHES[c1]}」发用，中取干上、末取支上。`;
        methodNoteEn = `MaoXing (Yin day): look down from Heaven You to ${BRANCHES[c1]}, then Stem top and Branch top.`;
      }
      zongMen = '昴星法';
      zongMenEn = 'MaoXing';
    }
  }

  return {
    yueJiangIdx,
    hourBranchIdx,
    dayStemIdx,
    dayBranchIdx,
    isDayGui,
    guiRenIdx,
    guiRenForward,
    heavenOnEarth,
    earthUnderHeaven,
    generalOnHeaven,
    lessons,
    chuan,
    zongMen,
    zongMenEn,
    keTi,
    keTiEn,
    methodNote,
    methodNoteEn,
  };
}

function matchBifa(
  core: CoreKeResult,
  trans: [LiurenTransmission, LiurenTransmission, LiurenTransmission],
  voidSet: Set<string>,
): BifaMatch[] {
  const out: BifaMatch[] = [];
  const add = (id: number, reason: string, reasonEn: string) => {
    const law = BIFA_100.find((l) => l.id === id);
    if (law && !out.some((x) => x.id === id)) {
      out.push({ id: law.id, num: law.num, verse: law.verse, reason, reasonEn });
    }
  };

  const dayStemEl = STEM_EL[core.dayStemIdx];
  const dayLu = LU_MAP[core.dayStemIdx];
  const [c1, c2, c3] = trans;
  const officers = trans.filter((t) => t.liuQin === '官鬼');
  const wealths = trans.filter((t) => t.liuQin === '妻财');
  const voids = trans.filter((t) => t.isVoid);

  // 第五法：六阳数足须公用 / 第六法：六阴相继尽昏迷
  const upperBranches = [
    core.lessons[0].upperBranchIdx,
    core.lessons[1].upperBranchIdx,
    core.lessons[2].upperBranchIdx,
    core.lessons[3].upperBranchIdx,
    c1.branchIdx,
    c2.branchIdx,
    c3.branchIdx,
  ];
  if (upperBranches.every((b) => b % 2 === 0)) {
    add(5, '四课上神与三传皆属阳支，气机外扬，宜公事明正推进。', 'Lessons and transmissions are all Yang branches; favors open action.');
  } else if (upperBranches.every((b) => b % 2 === 1)) {
    add(6, '四课上神与三传皆属阴支，气机伏藏，防暗昧不明。', 'Lessons and transmissions are all Yin branches; watch for hidden friction.');
  }

  // 第七法：旺禄临身徒妄作 / 第八法：权摄不正禄临支
  if (core.lessons[0].upperBranchIdx === dayLu) {
    add(7, `日禄「${BRANCHES[dayLu]}」临干上，宜守成固本，忌妄动折福。`, `Day Prosperity (${BRANCHES[dayLu]}) sits on Day Stem; favor steadiness.`);
  }
  if (core.lessons[2].upperBranchIdx === dayLu && core.lessons[2].upperBranchIdx !== core.lessons[0].upperBranchIdx) {
    add(8, `日禄「${BRANCHES[dayLu]}」临支上，主代掌职权或资源偏寄外位。`, `Day Prosperity sits on Day Branch; delegated or indirect standing.`);
  }

  // 第十一法：众鬼虽彰全不畏（三传官鬼重见，或有子孙制/空）
  if (officers.length >= 2) {
    add(11, '三传重见官鬼，压力虽显，须看旺衰、制化与空亡。', 'Multiple Officer transmissions; check remedies or void relief.');
  }
  // 第十四法：传财太旺反财亏
  if (wealths.length >= 2) {
    add(14, '三传重见妻财，求财须防过犹不及或周转耗损。', 'Repeated Wealth transmissions; avoid overextending resources.');
  }
  // 第十六法：空上乘空事莫追
  if (c1.isVoid && voidSet.has(c1.earthUnder)) {
    add(16, `初传「${c1.branch}」落空，所乘地盘亦空，虚象明显不宜死追。`, `1st transmission and its earth seat are both void; avoid chasing illusions.`);
  } else if (voids.length >= 2) {
    add(96, `三传见 ${voids.length} 处旬空，应期与虚实须逐类细推。`, `${voids.length} void transmissions; weigh emptiness carefully by topic.`);
  }
  // 第十七/十八法：进茹 / 退茹空亡
  if ((c2.branchIdx === (c1.branchIdx + 1) % 12 && c3.branchIdx === (c2.branchIdx + 1) % 12) && c1.isVoid) {
    add(17, '三传顺连茹而初传旬空，宜退步稳守再图进取。', 'Advancing consecutive transmissions with void start; step back first.');
  }
  if ((c2.branchIdx === (c1.branchIdx - 1 + 12) % 12 && c3.branchIdx === (c2.branchIdx - 1 + 12) % 12) && c3.isVoid) {
    add(18, '三传退连茹而末传落空，反主先缩后进、宜进取。', 'Retreating consecutive transmissions with void end; favors moving forward.');
  }

  // 第二十一法：交车相合交关利（干上神合支，支上神合干寄）
  if (LIU_HE[core.lessons[0].upperBranchIdx] === core.dayBranchIdx && LIU_HE[core.lessons[2].upperBranchIdx] === JI_GONG[core.dayStemIdx]) {
    add(21, '干上神合日支、支上神合干寄，名交车相合，利合作交易。', 'Mutual harmony between Stem and Branch lessons; auspicious for deals.');
  }
  // 第九十一法：虎临干鬼凶速速
  if (core.lessons[0].general === '白虎' && CONTROLS[BRANCH_EL[core.lessons[0].upperBranchIdx]] === dayStemEl) {
    add(91, '干上神克日干且乘白虎，须防急迫阻损或病伤压力。', 'White Tiger rides an Officer over Day Stem; beware sudden pressure.');
  }
  // 第九十二法：龙加生气吉迟迟
  if (trans.some((t) => t.general === '青龙' && GENERATES[t.element] === dayStemEl)) {
    add(92, '三传见青龙生扶日干，虽吉但多需循序渐进。', 'Azure Dragon supports Day Stem; favorable progress arriving steadily.');
  }
  // 干支上神相冲（返吟/动象）
  if (core.keTi.includes('伏吟')) {
    add(94, '伏吟局势滞缓，逢空亡处反见转机，宜辩证看喜惧空亡。', 'In FuYin stillness, voids can unexpectedly unlock bottlenecks.');
  }
  if (core.keTi.includes('返吟')) {
    add(2, '返吟首尾往复，须详察始终变化，忌半途草率。', 'In FanYin cycles, examine opening and closing states together.');
  }
  // 第九十法类：如果无特殊条匹配，给一条通则导读
  if (out.length === 0) {
    add(97, '本课平正，若所占事类未明现于三传，仍可凭月将、神将与类神参断。', 'Balanced lesson; read via Month General, Celestial Generals, and significators.');
  }

  return out;
}

export function castLiuren(date: Date, opts: LiurenOptions = {}): LiurenResult {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const H = date.getHours();
  const min = date.getMinutes();

  const solar = Solar.fromYmdHms(y, m, d, H, min, 0);
  const lunar = solar.getLunar();
  const ec = lunar.getEightChar();
  ec.setSect(1);

  const yearGz = ec.getYear();
  const monthGz = ec.getMonth();
  const dayGz = ec.getDay();
  const hourGz = ec.getTime();

  const prevQi = lunar.getPrevQi(false);
  const prevQiName = prevQi?.getName() ?? '冬至';
  const prevQiTime = prevQi?.getSolar()?.toYmdHms() ?? '';
  const autoYueJiang = QI_TO_YUEJIANG[prevQiName] ?? 1;
  const yueJiangIdx =
    opts.manualYueJiangIdx !== null && opts.manualYueJiangIdx !== undefined && opts.manualYueJiangIdx >= 0 && opts.manualYueJiangIdx <= 11
      ? opts.manualYueJiangIdx
      : autoYueJiang;

  const dayIdx60 = gzIndex(dayGz);
  const dayStemIdx = dayIdx60 % 10;
  const dayBranchIdx = dayIdx60 % 12;
  const hourBranchIdx = BRANCHES.indexOf(hourGz[1] as (typeof BRANCHES)[number]);

  const autoIsDay = [3, 4, 5, 6, 7, 8].includes(hourBranchIdx); // 卯至申为昼
  const isDayGui =
    opts.forceDayNight === 'day' ? true : opts.forceDayNight === 'night' ? false : autoIsDay;

  const core = solveLiurenCore(dayStemIdx, dayBranchIdx, yueJiangIdx, hourBranchIdx, isDayGui);

  // 旬空与旬遁干
  const xunIdx = Math.floor(dayIdx60 / 10) * 10;
  const xunShouGz = `${STEMS[xunIdx % 10]}${BRANCHES[xunIdx % 12]}`;
  const voidBranches: [string, string] = [
    BRANCHES[(xunIdx + 10) % 12],
    BRANCHES[(xunIdx + 11) % 12],
  ];
  const voidSet = new Set(voidBranches);

  const dunGanOf = (bIdx: number): string => {
    const startB = xunIdx % 12;
    const diff = (bIdx - startB + 12) % 12;
    if (diff >= 10) return '空';
    return STEMS[diff];
  };

  const dayStemEl = STEM_EL[dayStemIdx];
  const stages: Array<['初传' | '中传' | '末传', '1st' | '2nd' | '3rd']> = [
    ['初传', '1st'],
    ['中传', '2nd'],
    ['末传', '3rd'],
  ];
  const transmissions = core.chuan.map((bIdx, i) => ({
    stage: stages[i][0],
    stageEn: stages[i][1],
    branchIdx: bIdx,
    branch: BRANCHES[bIdx],
    earthUnder: BRANCHES[core.earthUnderHeaven(bIdx)],
    dunGan: dunGanOf(bIdx),
    isVoid: voidSet.has(BRANCHES[bIdx]),
    general: core.generalOnHeaven(bIdx),
    liuQin: getLiuQin(dayStemEl, BRANCH_EL[bIdx]),
    element: BRANCH_EL[bIdx],
  })) as [LiurenTransmission, LiurenTransmission, LiurenTransmission];

  const dayJi = JI_GONG[dayStemIdx];
  const palaces: LiurenPalace[] = [];
  for (let e = 0; e < 12; e++) {
    const h = core.heavenOnEarth(e);
    const inChuan: Array<'初' | '中' | '末'> = [];
    if (core.chuan[0] === h) inChuan.push('初');
    if (core.chuan[1] === h) inChuan.push('中');
    if (core.chuan[2] === h) inChuan.push('末');
    palaces.push({
      earthIdx: e,
      earthBranch: BRANCHES[e],
      heavenIdx: h,
      heavenBranch: BRANCHES[h],
      general: core.generalOnHeaven(h),
      dunGan: dunGanOf(h),
      isVoid: voidSet.has(BRANCHES[h]),
      isYueJiang: h === yueJiangIdx,
      isZhanShi: e === hourBranchIdx,
      isDayBranch: e === dayBranchIdx,
      isDayJiGong: e === dayJi,
      inChuan,
    });
  }

  const yjBranch = BRANCHES[yueJiangIdx];
  const yjMeta = MONTH_GENERAL_META[yjBranch];

  return {
    datetime: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')} ${String(H).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
    lunarLabel: `农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    lunarLabelEn: `Lunar ${Math.abs(lunar.getMonth())}/${lunar.getDay()}${lunar.getMonth() < 0 ? ' (Leap)' : ''}`,
    yearGz,
    monthGz,
    dayGz,
    hourGz,
    prevQiName,
    prevQiTime,
    yueJiangIdx,
    yueJiangBranch: yjBranch,
    yueJiangName: yjMeta.name,
    yueJiangNameEn: yjMeta.nameEn,
    hourBranchIdx,
    hourBranch: BRANCHES[hourBranchIdx],
    isDayGui,
    guiRenIdx: core.guiRenIdx,
    guiRenBranch: BRANCHES[core.guiRenIdx],
    guiRenForward: core.guiRenForward,
    xunShouGz,
    voidBranches,
    zongMen: core.zongMen,
    zongMenEn: core.zongMenEn,
    keTi: core.keTi,
    keTiEn: core.keTiEn,
    methodNote: core.methodNote,
    methodNoteEn: core.methodNoteEn,
    lessons: core.lessons,
    transmissions,
    palaces,
    shenSha: {
      lu: BRANCHES[LU_MAP[dayStemIdx]],
      ren: BRANCHES[REN_MAP[dayStemIdx]],
      de: BRANCHES[DE_MAP[dayStemIdx]],
      horse: BRANCHES[horseOf(dayBranchIdx)],
      peach: BRANCHES[peachOf(dayBranchIdx)],
      voidBranches,
    },
    bifaMatches: matchBifa(core, transmissions, voidSet),
  };
}

export { BIFA_100, CELESTIAL_GENERALS, MONTH_GENERAL_META };
