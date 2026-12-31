/**
 * 转盘时家奇门排盘引擎（纯前端静态计算，依赖 lunar-typescript）
 * 支持：拆补法（默认）、茅山法、手动指定阴阳十八局；23:00 换日（sect=1）。
 */
import { Solar } from 'lunar-typescript';
import {
  QIMEN_GATES,
  QIMEN_SPIRITS,
  QIMEN_STARS,
  STEM_RESPONSES,
  type QmVerdict,
  type StemResponse,
} from './qimenClassics';

export type QimenMethod = 'chaibu' | 'maoshan' | 'manual';

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
export const QI_YI_SEQ = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'] as const;
export const OUTER_RING = [1, 8, 3, 4, 9, 2, 7, 6] as const;
export const LOSHU_GRID_ORDER = [4, 9, 2, 3, 5, 7, 8, 1, 6] as const;

const RING_STARS = ['天蓬', '天任', '天冲', '天辅', '天英', '天芮', '天柱', '天心'] as const;
const RING_GATES = ['休门', '生门', '伤门', '杜门', '景门', '死门', '惊门', '开门'] as const;
const RING_SPIRITS = ['值符', '腾蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'] as const;

const XUN_SHOU_STEM: Record<number, { gz: string; stem: string }> = {
  0: { gz: '甲子', stem: '戊' },
  10: { gz: '甲戌', stem: '己' },
  20: { gz: '甲申', stem: '庚' },
  30: { gz: '甲午', stem: '辛' },
  40: { gz: '甲辰', stem: '壬' },
  50: { gz: '甲寅', stem: '癸' },
};

/** 24 节气阴阳遁三元局数表（上元、中元、下元） */
export const JIEQI_JU_TABLE: Record<string, { isYang: boolean; yuan: [number, number, number] }> = {
  冬至: { isYang: true, yuan: [1, 7, 4] },
  小寒: { isYang: true, yuan: [2, 8, 5] },
  大寒: { isYang: true, yuan: [3, 9, 6] },
  立春: { isYang: true, yuan: [8, 5, 2] },
  雨水: { isYang: true, yuan: [9, 6, 3] },
  惊蛰: { isYang: true, yuan: [1, 7, 4] },
  春分: { isYang: true, yuan: [3, 9, 6] },
  清明: { isYang: true, yuan: [4, 1, 7] },
  谷雨: { isYang: true, yuan: [5, 2, 8] },
  立夏: { isYang: true, yuan: [4, 1, 7] },
  小满: { isYang: true, yuan: [5, 2, 8] },
  芒种: { isYang: true, yuan: [6, 3, 9] },
  夏至: { isYang: false, yuan: [9, 3, 6] },
  小暑: { isYang: false, yuan: [8, 2, 5] },
  大暑: { isYang: false, yuan: [7, 1, 4] },
  立秋: { isYang: false, yuan: [2, 5, 8] },
  处暑: { isYang: false, yuan: [1, 4, 7] },
  白露: { isYang: false, yuan: [9, 3, 6] },
  秋分: { isYang: false, yuan: [7, 1, 4] },
  寒露: { isYang: false, yuan: [6, 9, 3] },
  霜降: { isYang: false, yuan: [5, 8, 2] },
  立冬: { isYang: false, yuan: [6, 9, 3] },
  小雪: { isYang: false, yuan: [5, 8, 2] },
  大雪: { isYang: false, yuan: [4, 7, 1] },
};

const PALACE_INFO: Record<
  number,
  { trigram: string; trigramEn: string; dir: string; dirEn: string; el: '木' | '火' | '土' | '金' | '水'; branches: string[] }
> = {
  1: { trigram: '坎', trigramEn: 'Kan', dir: '正北', dirEn: 'N', el: '水', branches: ['子'] },
  2: { trigram: '坤', trigramEn: 'Kun', dir: '西南', dirEn: 'SW', el: '土', branches: ['未', '申'] },
  3: { trigram: '震', trigramEn: 'Zhen', dir: '正东', dirEn: 'E', el: '木', branches: ['卯'] },
  4: { trigram: '巽', trigramEn: 'Xun', dir: '东南', dirEn: 'SE', el: '木', branches: ['辰', '巳'] },
  5: { trigram: '中', trigramEn: 'Center', dir: '中宫', dirEn: 'Center', el: '土', branches: [] },
  6: { trigram: '乾', trigramEn: 'Qian', dir: '西北', dirEn: 'NW', el: '金', branches: ['戌', '亥'] },
  7: { trigram: '兑', trigramEn: 'Dui', dir: '正西', dirEn: 'W', el: '金', branches: ['酉'] },
  8: { trigram: '艮', trigramEn: 'Gen', dir: '东北', dirEn: 'NE', el: '土', branches: ['丑', '寅'] },
  9: { trigram: '离', trigramEn: 'Li', dir: '正南', dirEn: 'S', el: '火', branches: ['午'] },
};

const CONTROLS: Record<string, string> = {
  木: '土',
  火: '金',
  土: '水',
  金: '木',
  水: '火',
};

const JIXING_MAP: Record<string, number> = {
  戊: 3, // 子刑卯
  己: 2, // 戌刑未
  庚: 8, // 申刑寅
  辛: 9, // 午自刑
  壬: 4, // 辰自刑
  癸: 4, // 寅刑巳
};

const GRAVE_MAP: Record<string, number[]> = {
  乙: [2], // 未墓（古说亦有乾6戌墓，详情注记）
  丙: [6], // 戌墓
  戊: [6], // 戌墓
  丁: [8], // 丑墓
  己: [8], // 丑墓
  庚: [8], // 丑墓
  辛: [4], // 辰墓
  壬: [4], // 辰墓
  癸: [2], // 未墓
};

const YIMA_MAP: Record<string, string> = {
  申: '寅', 子: '寅', 辰: '寅',
  寅: '申', 午: '申', 戌: '申',
  巳: '亥', 酉: '亥', 丑: '亥',
  亥: '巳', 卯: '巳', 未: '巳',
};

const WUBUYU_SET = new Set([
  '甲庚午', '乙辛巳', '丙壬辰', '丁癸卯', '戊甲寅',
  '己乙丑', '庚丙子', '辛丁酉', '壬戊申', '癸己未',
]);

function stemIdx(s: string): number {
  return STEMS.indexOf(s as (typeof STEMS)[number]);
}
function branchIdx(b: string): number {
  return BRANCHES.indexOf(b as (typeof BRANCHES)[number]);
}
export function gzIndex(gz: string): number {
  const s = stemIdx(gz[0]);
  const b = branchIdx(gz[1]);
  for (let i = 0; i < 60; i++) {
    if (i % 10 === s && i % 12 === b) return i;
  }
  return 0;
}

export interface QimenPatternTag {
  label: string;
  labelEn: string;
  verdict: QmVerdict;
  detail: string;
  detailEn: string;
}

export interface QimenPalace {
  num: number;
  trigram: string;
  trigramEn: string;
  dir: string;
  dirEn: string;
  element: '木' | '火' | '土' | '金' | '水';
  branches: string[];
  earthStem: string;
  heavenStem: string;
  heavenAttachStem: string; // 中五寄干（随天禽/天芮）
  star: string;
  hasTianQin: boolean;
  gate: string;
  spirit: string;
  isVoid: boolean;
  isHorse: boolean;
  isZhiFu: boolean;
  isZhiShi: boolean;
  isDayStem: boolean;
  isHourStem: boolean;
  response: StemResponse | null;
  attachResponse: StemResponse | null;
  flags: {
    jiXing: boolean;
    jiXingAttach: boolean;
    menPo: boolean;
    menZhi: boolean;
    ruMu: boolean;
    ruMuNote: string;
    yiMuNote: boolean;
  };
  patterns: QimenPatternTag[];
}

export interface QimenResult {
  datetime: string;
  lunarLabel: string;
  method: QimenMethod;
  yearGz: string;
  monthGz: string;
  dayGz: string;
  hourGz: string;
  jieQi: string;
  jieQiTime: string;
  yuan: '上元' | '中元' | '下元';
  yuanEn: 'Upper' | 'Middle' | 'Lower';
  futouGz: string;
  isYang: boolean;
  ju: number;
  xunShouGz: string;
  xunShouStem: string;
  voidBranches: [string, string];
  horseBranch: string;
  zhiFuStar: string;
  zhiFuPalace: number;
  zhiShiGate: string;
  zhiShiPalace: number;
  centerEarthStem: string;
  palaces: Record<number, QimenPalace>;
  globalPatterns: QimenPatternTag[];
  warnings: {
    wuBuYuShi: boolean;
    starFuYin: boolean;
    starFanYin: boolean;
    gateFuYin: boolean;
    gateFanYin: boolean;
  };
}

export interface QimenOptions {
  method?: QimenMethod;
  manualIsYang?: boolean;
  manualJu?: number;
}

export function castQimen(date: Date, opts: QimenOptions = {}): QimenResult {
  const method = opts.method ?? 'chaibu';
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const H = date.getHours();
  const min = date.getMinutes();

  const solar = Solar.fromYmdHms(y, m, d, H, min, 0);
  const lunar = solar.getLunar();
  const ec = lunar.getEightChar();
  ec.setSect(1); // 时家奇门通用 23:00 换日

  const yearGz = ec.getYear();
  const monthGz = ec.getMonth();
  const dayGz = ec.getDay();
  const hourGz = ec.getTime();

  const prevJq = lunar.getPrevJieQi(false);
  const jieQiName = prevJq?.getName() ?? '冬至';
  const jqSolar = prevJq?.getSolar();
  const jieQiTime = jqSolar ? jqSolar.toYmdHms() : '';

  const jqMeta = JIEQI_JU_TABLE[jieQiName] ?? JIEQI_JU_TABLE['冬至'];
  const dayIdx60 = gzIndex(dayGz);
  const futouIdx = Math.floor(dayIdx60 / 5) * 5;
  const futouGz = `${STEMS[futouIdx % 10]}${BRANCHES[futouIdx % 12]}`;
  const futouBranch = futouIdx % 12;

  let yuanIdx: 0 | 1 | 2 = 0;
  if (method === 'maoshan' && jqSolar) {
    const jqDate = new Date(
      jqSolar.getYear(),
      jqSolar.getMonth() - 1,
      jqSolar.getDay(),
      jqSolar.getHour(),
      jqSolar.getMinute(),
      jqSolar.getSecond(),
    );
    const diffHours = Math.max(0, (date.getTime() - jqDate.getTime()) / 3600000);
    if (diffHours < 120) yuanIdx = 0;
    else if (diffHours < 240) yuanIdx = 1;
    else yuanIdx = 2;
  } else {
    // 拆补法：子午卯酉为上元，寅申巳亥为中元，辰戌丑未为下元
    if ([0, 6, 3, 9].includes(futouBranch)) yuanIdx = 0;
    else if ([2, 8, 5, 11].includes(futouBranch)) yuanIdx = 1;
    else yuanIdx = 2;
  }

  let isYang = jqMeta.isYang;
  let ju = jqMeta.yuan[yuanIdx];
  if (method === 'manual') {
    isYang = opts.manualIsYang ?? isYang;
    const rawJu = Math.round(opts.manualJu ?? ju);
    ju = rawJu >= 1 && rawJu <= 9 ? rawJu : ju;
  }

  const yuanLabel = yuanIdx === 0 ? '上元' : yuanIdx === 1 ? '中元' : '下元';
  const yuanEn = yuanIdx === 0 ? 'Upper' : yuanIdx === 1 ? 'Middle' : 'Lower';

  // 1. 地盘三奇六仪飞布
  const earthStemByPalace: Record<number, string> = {};
  const earthPalaceByStem: Record<string, number> = {};
  for (let i = 0; i < 9; i++) {
    const p = isYang ? ((ju - 1 + i) % 9) + 1 : ((ju - 1 - i + 9) % 9) + 1;
    const s = QI_YI_SEQ[i];
    earthStemByPalace[p] = s;
    earthPalaceByStem[s] = p;
  }
  const centerEarthStem = earthStemByPalace[5];

  // 2. 时柱旬首、空亡、值符星、值使门
  const hourIdx60 = gzIndex(hourGz);
  const xunIdx = Math.floor(hourIdx60 / 10) * 10;
  const xunMeta = XUN_SHOU_STEM[xunIdx];
  const voidBranches: [string, string] = [
    BRANCHES[(xunIdx + 10) % 12],
    BRANCHES[(xunIdx + 11) % 12],
  ];
  const horseBranch = YIMA_MAP[hourGz[1]] ?? '寅';

  const xunPalaceRaw = earthPalaceByStem[xunMeta.stem];
  const xunOuterPalace = xunPalaceRaw === 5 ? 2 : xunPalaceRaw;
  const xunRingIdx = OUTER_RING.indexOf(xunOuterPalace as (typeof OUTER_RING)[number]);

  const zhiFuStar = xunPalaceRaw === 5 ? '天禽' : RING_STARS[xunRingIdx];
  const zhiFuStarOnRing = RING_STARS[xunRingIdx]; // 天禽寄天芮同行
  const zhiShiGate = RING_GATES[xunRingIdx];

  // 3. 天盘星 & 天盘奇仪：值符随时干
  const rawHourStem = hourGz[0];
  const effectiveHourStem = rawHourStem === '甲' ? xunMeta.stem : rawHourStem;
  const targetStarRaw = earthPalaceByStem[effectiveHourStem];
  const targetStarPalace = targetStarRaw === 5 ? 2 : targetStarRaw;
  const targetStarRingIdx = OUTER_RING.indexOf(targetStarPalace as (typeof OUTER_RING)[number]);

  const starByPalace: Record<number, string> = {};
  const heavenStemByPalace: Record<number, string> = {};
  const heavenAttachByPalace: Record<number, string> = {};
  const hasTianQinByPalace: Record<number, boolean> = {};

  for (let i = 0; i < 8; i++) {
    const destRingIdx = (targetStarRingIdx + i) % 8;
    const destPalace = OUTER_RING[destRingIdx];
    const srcRingIdx = (xunRingIdx + i) % 8;
    const srcPalace = OUTER_RING[srcRingIdx];
    starByPalace[destPalace] = RING_STARS[srcRingIdx];
    heavenStemByPalace[destPalace] = earthStemByPalace[srcPalace];
    const ridesQin = srcPalace === 2;
    hasTianQinByPalace[destPalace] = ridesQin;
    heavenAttachByPalace[destPalace] = ridesQin ? centerEarthStem : '';
  }

  // 4. 人盘八门：值使门随时宫顺逆飞九宫
  const stepOffset = hourIdx60 - xunIdx; // 0..9
  const zhiShiRaw = isYang
    ? ((xunPalaceRaw - 1 + stepOffset) % 9) + 1
    : ((xunPalaceRaw - 1 - stepOffset + 18) % 9) + 1;
  const zhiShiPalace = zhiShiRaw === 5 ? 2 : zhiShiRaw;
  const zhiShiRingIdx = OUTER_RING.indexOf(zhiShiPalace as (typeof OUTER_RING)[number]);

  const gateByPalace: Record<number, string> = {};
  for (let i = 0; i < 8; i++) {
    const destRingIdx = (zhiShiRingIdx + i) % 8;
    const destPalace = OUTER_RING[destRingIdx];
    const srcRingIdx = (xunRingIdx + i) % 8;
    gateByPalace[destPalace] = RING_GATES[srcRingIdx];
  }

  // 5. 神盘八神：值符随天盘值符，阳顺阴逆
  const spiritByPalace: Record<number, string> = {};
  for (let i = 0; i < 8; i++) {
    const destRingIdx = isYang ? (targetStarRingIdx + i) % 8 : (targetStarRingIdx - i + 8) % 8;
    spiritByPalace[OUTER_RING[destRingIdx]] = RING_SPIRITS[i];
  }

  // 6. 全局伏吟、反吟、五不遇时
  const starFuYin = targetStarPalace === xunOuterPalace;
  const gateFuYin = zhiShiPalace === xunOuterPalace;
  const oppositeRing = (p: number) => OUTER_RING[(OUTER_RING.indexOf(p as (typeof OUTER_RING)[number]) + 4) % 8];
  const starFanYin = targetStarPalace === oppositeRing(xunOuterPalace);
  const gateFanYin = zhiShiPalace === oppositeRing(xunOuterPalace);
  const wuBuYuShi = WUBUYU_SET.has(`${dayGz[0]}${hourGz[0]}${hourGz[1]}`);

  const yearEffective = yearGz[0] === '甲' ? XUN_SHOU_STEM[Math.floor(gzIndex(yearGz) / 10) * 10].stem : yearGz[0];
  const monthEffective = monthGz[0] === '甲' ? XUN_SHOU_STEM[Math.floor(gzIndex(monthGz) / 10) * 10].stem : monthGz[0];
  const dayEffective = dayGz[0] === '甲' ? XUN_SHOU_STEM[Math.floor(gzIndex(dayGz) / 10) * 10].stem : dayGz[0];

  // 7. 组装九宫与格局检测
  const palaces: Record<number, QimenPalace> = {};
  const globalPatterns: QimenPatternTag[] = [];
  const pushGlobal = (tag: QimenPatternTag) => {
    if (!globalPatterns.some((t) => t.label === tag.label)) globalPatterns.push(tag);
  };

  if (wuBuYuShi) {
    pushGlobal({
      label: '五不遇时',
      labelEn: 'Wu Bu Yu Shi',
      verdict: 'inauspicious',
      detail: `时干「${hourGz[0]}」克日干「${dayGz[0]}」，主时机不顺、事多阻滞，得奇得门亦须审慎。`,
      detailEn: `Hour stem (${hourGz[0]}) clashes Day stem (${dayGz[0]}); unfavorable timing.`,
    });
  }
  if (starFuYin || gateFuYin) {
    pushGlobal({
      label: starFuYin && gateFuYin ? '星门全伏吟' : starFuYin ? '九星伏吟' : '八门伏吟',
      labelEn: starFuYin && gateFuYin ? 'Full FuYin' : starFuYin ? 'Star FuYin' : 'Gate FuYin',
      verdict: 'mixed',
      detail: '星或门归坐本位不动，主迟缓滞留、守旧为宜，利内部整顿与收拢。',
      detailEn: 'Stars/Gates rest in home palaces; favors patience and consolidation over expansion.',
    });
  }
  if (starFanYin || gateFanYin) {
    pushGlobal({
      label: starFanYin && gateFanYin ? '星门全反吟' : starFanYin ? '九星反吟' : '八门反吟',
      labelEn: starFanYin && gateFanYin ? 'Full FanYin' : starFanYin ? 'Star FanYin' : 'Gate FanYin',
      verdict: 'inauspicious',
      detail: '星或门对冲原位，主反复急变、来去匆匆，宜防变数。',
      detailEn: 'Stars/Gates oppose home palaces; fast reversals and volatility.',
    });
  }

  for (const num of LOSHU_GRID_ORDER) {
    const info = PALACE_INFO[num];
    const earthStem = earthStemByPalace[num];
    const isCenter = num === 5;
    const heavenStem = isCenter ? '' : heavenStemByPalace[num];
    const heavenAttachStem = isCenter ? '' : heavenAttachByPalace[num];
    const star = isCenter ? '天禽' : starByPalace[num];
    const gate = isCenter ? '' : gateByPalace[num];
    const spirit = isCenter ? '' : spiritByPalace[num];
    const isVoid = info.branches.some((b) => voidBranches.includes(b));
    const isHorse = info.branches.includes(horseBranch);
    const isZhiFu = !isCenter && num === targetStarPalace;
    const isZhiShi = !isCenter && num === zhiShiPalace;
    const isDayStem = !isCenter && (heavenStem === dayEffective || heavenAttachStem === dayEffective);
    const isHourStem = !isCenter && (heavenStem === effectiveHourStem || heavenAttachStem === effectiveHourStem);

    const response = !isCenter && heavenStem ? STEM_RESPONSES[`${heavenStem}${earthStem}`] ?? null : null;
    const attachResponse = !isCenter && heavenAttachStem ? STEM_RESPONSES[`${heavenAttachStem}${earthStem}`] ?? null : null;

    const jiXing = !isCenter && JIXING_MAP[heavenStem] === num;
    const jiXingAttach = !isCenter && !!heavenAttachStem && JIXING_MAP[heavenAttachStem] === num;
    const gateMeta = gate ? QIMEN_GATES[gate] : null;
    const menPo = !isCenter && !!gateMeta && CONTROLS[gateMeta.element] === info.el;
    const menZhi = !isCenter && !!gateMeta && CONTROLS[info.el] === gateMeta.element;
    const ruMu = !isCenter && (GRAVE_MAP[heavenStem]?.includes(num) ?? false);
    const yiMuNote = !isCenter && heavenStem === '乙' && num === 6;
    const ruMuNote = ruMu ? `${heavenStem}入${info.trigram}${num}墓` : '';

    const patterns: QimenPatternTag[] = [];
    const addPat = (tag: QimenPatternTag) => {
      patterns.push(tag);
      pushGlobal({ ...tag, detail: `[${info.trigram}${num}宫] ${tag.detail}`, detailEn: `[Palace ${num}] ${tag.detailEn}` });
    };

    if (!isCenter) {
      // 吉格
      if (heavenStem === '戊' && earthStem === '丙') {
        addPat({ label: '青龙返首', labelEn: 'Dragon Returns', verdict: jiXing || menPo ? 'mixed' : 'auspicious', detail: '戊加丙大吉，百事可为；若逢击刑门迫则减力转凶。', detailEn: 'Wu over Bing — major auspicious formation unless afflicted.' });
      }
      if (heavenStem === '丙' && earthStem === '戊') {
        addPat({ label: '飞鸟跌穴', labelEn: 'Bird in Nest', verdict: ruMu || menPo ? 'mixed' : 'auspicious', detail: '丙加戊百事顺遂，谋望易成。', detailEn: 'Bing over Wu — effortless success when unafflicted.' });
      }
      if (heavenStem === '丙' && gate === '生门' && earthStem === '丁') {
        addPat({ label: '天遁', labelEn: 'Heaven Escape', verdict: 'auspicious', detail: '天丙、人生门、地丁，利求谋进取与上书求贵。', detailEn: 'Heavenly escape: favorable for growth and patronage.' });
      }
      if (heavenStem === '乙' && gate === '开门' && earthStem === '己') {
        addPat({ label: '地遁', labelEn: 'Earth Escape', verdict: 'auspicious', detail: '天乙、人开门、地己，利营建安顿、潜藏蓄力。', detailEn: 'Earthly escape: favorable for building and consolidating.' });
      }
      if (heavenStem === '丁' && gate === '休门' && spirit === '太阴') {
        addPat({ label: '人遁', labelEn: 'Human Escape', verdict: 'auspicious', detail: '天丁、人休门、神太阴，利和谈、求贤、谋划与婚恋。', detailEn: 'Human escape: favorable for diplomacy, talent, and romance.' });
      }
      if (heavenStem === '乙' && ['开门', '休门', '生门'].includes(gate) && earthStem === '辛') {
        addPat({ label: '云遁', labelEn: 'Cloud Escape', verdict: 'auspicious', detail: '天乙合三吉门临地辛，利求助、筹备与化解阻滞。', detailEn: 'Cloud escape: favorable for discreet aid and relief.' });
      }
      if (heavenStem === '乙' && ['开门', '休门', '生门'].includes(gate) && num === 4) {
        addPat({ label: '风遁', labelEn: 'Wind Escape', verdict: 'auspicious', detail: '天乙合吉门临巽四宫，利顺势推进、宣发传播。', detailEn: 'Wind escape: swift momentum with favorable tailwind.' });
      }
      if (heavenStem === '乙' && ['开门', '休门', '生门'].includes(gate) && (num === 1 || earthStem === '癸')) {
        addPat({ label: '龙遁', labelEn: 'Dragon Escape', verdict: 'auspicious', detail: '天乙合吉门临坎一或癸水，利水路与灵动求谋。', detailEn: 'Dragon escape: smooth flow and adaptability.' });
      }
      if (heavenStem === '乙' && gate === '休门' && num === 8 && earthStem === '辛') {
        addPat({ label: '虎遁', labelEn: 'Tiger Escape', verdict: 'auspicious', detail: '乙奇休门临艮八辛位，利守御、谈判与招揽。', detailEn: 'Tiger escape: steady defense and persuasion.' });
      }
      if (heavenStem === '丙' && gate === '生门' && spirit === '九天') {
        addPat({ label: '神遁', labelEn: 'Spirit Escape', verdict: 'auspicious', detail: '丙奇生门临九天，利开拓远行、立业兴旺。', detailEn: 'Spirit escape: bold expansion and visibility.' });
      }
      if (heavenStem === '丁' && gate === '杜门' && spirit === '九地') {
        addPat({ label: '鬼遁', labelEn: 'Hidden Escape', verdict: 'auspicious', detail: '丁奇杜门临九地，利秘密筹划、静守潜修。', detailEn: 'Hidden escape: discreet strategy and quiet planning.' });
      }
      if (isZhiShi && earthStem === '丁') {
        addPat({ label: '玉女守门', labelEn: 'Jade Maiden at Gate', verdict: 'auspicious', detail: '值使门加临地盘丁奇，利婚恋相会、宴喜与文书沟通。', detailEn: 'Envoy gate lands on Earth Ding: favors harmony and gatherings.' });
      }
      if (
        (heavenStem === '乙' && ['己', '辛'].includes(earthStem)) ||
        (heavenStem === '丙' && ['戊', '庚'].includes(earthStem)) ||
        (heavenStem === '丁' && ['壬', '癸'].includes(earthStem))
      ) {
        addPat({ label: '三奇得使', labelEn: 'Oddity Empowered', verdict: 'auspicious', detail: `${heavenStem}奇加临所配旬首六仪地盘（${earthStem}），纵无吉门亦有小助。`, detailEn: 'Auspicious stem rests on its aligned Xun-stem host.' });
      }

      // 凶格与警示
      if (heavenStem === '庚' && earthStem === yearEffective) {
        addPat({ label: '岁格', labelEn: 'Year Clash Grid', verdict: 'inauspicious', detail: '天盘庚加地盘年干，长远大事易受阻滞。', detailEn: 'Geng over Year Stem: major long-term friction.' });
      }
      if (heavenStem === '庚' && earthStem === monthEffective) {
        addPat({ label: '月格', labelEn: 'Month Clash Grid', verdict: 'inauspicious', detail: '天盘庚加地盘月干，阶段性推进受阻。', detailEn: 'Geng over Month Stem: monthly resistance.' });
      }
      if (heavenStem === '庚' && earthStem === dayEffective) {
        addPat({ label: '伏干格（日格）', labelEn: 'Day Clash Grid', verdict: 'inauspicious', detail: '天盘庚加地盘日干，主客皆伤，尤不利主。', detailEn: 'Geng over Day Stem: strain especially on the host.' });
      }
      if (heavenStem === '庚' && earthStem === effectiveHourStem) {
        addPat({ label: '时格', labelEn: 'Hour Clash Grid', verdict: 'inauspicious', detail: '天盘庚加地盘时干，当下行事须防突阻。', detailEn: 'Geng over Hour Stem: immediate friction.' });
      }
      if (heavenStem === dayEffective && earthStem === '庚' && heavenStem !== '庚') {
        addPat({ label: '飞干格', labelEn: 'Flying Stem Clash', verdict: 'inauspicious', detail: '天盘日干临地盘庚，主客两伤，不宜硬拼。', detailEn: 'Day Stem lands on Earth Geng: mutual conflict.' });
      }
      if (heavenStem === '庚' && earthStem === xunMeta.stem) {
        addPat({ label: '天乙伏宫', labelEn: 'Chief Submerged', verdict: 'inauspicious', detail: '天盘庚加本旬值符地盘，主客皆不利。', detailEn: 'Geng presses on the current Xun chief palace.' });
      }
      if (isZhiFu && earthStem === '庚') {
        addPat({ label: '天乙飞宫', labelEn: 'Chief Flying Out', verdict: 'inauspicious', detail: '值符临地盘庚，主变动受制、尤不利客。', detailEn: 'Chief star meets Earth Geng: disrupted momentum.' });
      }
      if (heavenStem === '癸' && earthStem === effectiveHourStem) {
        const netNote = num <= 4 ? '落坎1-巽4宫，网低可匍匐避出。' : '落离9-坤2等高宫，网高宜静守。';
        addPat({ label: '天网四张', labelEn: 'Sky Net', verdict: 'inauspicious', detail: `天盘癸临地盘时干，${netNote}`, detailEn: num <= 4 ? 'Low net (Palaces 1–4): careful quiet exit.' : 'High net (Palaces 5–9): stay still.' });
      }
      if (heavenStem === '壬' && earthStem === effectiveHourStem) {
        addPat({ label: '地网遮蔽', labelEn: 'Earth Net', verdict: 'inauspicious', detail: '天盘壬临地盘时干，主遮蔽阻碍，不宜冒进。', detailEn: 'Ren over Hour Stem: obscured path.' });
      }
      if (jiXing || jiXingAttach) {
        addPat({ label: '六仪击刑', labelEn: 'Six Yi Penalty', verdict: 'inauspicious', detail: `天盘六仪在此受刑（${jiXing ? heavenStem : heavenAttachStem}），能量拧折，宜防损耗与冲突。`, detailEn: 'Stem suffers palace punishment; sharp friction.' });
      }
      if (menPo) {
        addPat({ label: '门迫', labelEn: 'Gate Oppression', verdict: 'inauspicious', detail: `${gate}（${gateMeta?.element}）克${info.trigram}${num}宫（${info.el}），吉门减吉、凶门更凶。`, detailEn: `${gateMeta?.en ?? gate} controls Palace ${num}; weakens auspicious gates.` });
      }
      if (ruMu) {
        addPat({ label: '奇仪入墓', labelEn: 'Stem in Grave', verdict: 'inauspicious', detail: `${ruMuNote}，主藏而不发、发挥受限。`, detailEn: `${heavenStem} enters tomb in Palace ${num}; subdued output.` });
      }
    }

    palaces[num] = {
      num,
      trigram: info.trigram,
      trigramEn: info.trigramEn,
      dir: info.dir,
      dirEn: info.dirEn,
      element: info.el,
      branches: info.branches,
      earthStem,
      heavenStem,
      heavenAttachStem,
      star,
      hasTianQin: isCenter ? true : hasTianQinByPalace[num],
      gate,
      spirit,
      isVoid,
      isHorse,
      isZhiFu,
      isZhiShi,
      isDayStem,
      isHourStem,
      response,
      attachResponse,
      flags: { jiXing, jiXingAttach, menPo, menZhi, ruMu, ruMuNote, yiMuNote },
      patterns,
    };
  }

  return {
    datetime: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')} ${String(H).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
    lunarLabel: `农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    method,
    yearGz,
    monthGz,
    dayGz,
    hourGz,
    jieQi: jieQiName,
    jieQiTime,
    yuan: yuanLabel,
    yuanEn,
    futouGz,
    isYang,
    ju,
    xunShouGz: xunMeta.gz,
    xunShouStem: xunMeta.stem,
    voidBranches,
    horseBranch,
    zhiFuStar,
    zhiFuPalace: targetStarPalace,
    zhiShiGate,
    zhiShiPalace,
    centerEarthStem,
    palaces,
    globalPatterns,
    warnings: {
      wuBuYuShi,
      starFuYin,
      starFanYin,
      gateFuYin,
      gateFanYin,
    },
  };
}

export { QIMEN_GATES, QIMEN_SPIRITS, QIMEN_STARS };
