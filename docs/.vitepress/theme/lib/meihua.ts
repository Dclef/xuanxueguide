import { Solar } from 'lunar-typescript';
import {
  HexagramMeta,
  TRIGRAM_BY_CODE,
  TRIGRAM_BY_ID,
  TrigramInfo,
  WuXing,
  lookupHexagram,
} from './liuyao';

export interface TiYongRelation {
  stage: string;
  hex: HexagramMeta;
  upper: TrigramInfo;
  lower: TrigramInfo;
  ti: TrigramInfo;
  yong: TrigramInfo;
  tiSide: 'upper' | 'lower';
  relation: '用生体' | '体用比和' | '体克用' | '体生用' | '用克体';
  verdict: '大吉' | '次吉' | '小吉' | '泄耗' | '受克';
  tone: 'auspicious' | 'neutral' | 'caution';
  note: string;
}

export interface MeiHuaResult {
  methodLabel: string;
  basisDetail: string;
  castTimeStr: string;
  ganZhiLine: string;
  movingYao: number; // 1..6
  tiSide: 'upper' | 'lower';
  main: TiYongRelation;
  mutual: TiYongRelation;
  changed: TiYongRelation;
  overallNote: string;
}

const WX_ORDER: WuXing[] = ['木', '火', '土', '金', '水'];

function evalTiYong(
  stage: string,
  code: string,
  tiSide: 'upper' | 'lower',
): TiYongRelation {
  const lower = TRIGRAM_BY_CODE.get(code.slice(0, 3))!;
  const upper = TRIGRAM_BY_CODE.get(code.slice(3, 6))!;
  const hex = lookupHexagram(code);
  const ti = tiSide === 'upper' ? upper : lower;
  const yong = tiSide === 'upper' ? lower : upper;

  const iTi = WX_ORDER.indexOf(ti.element);
  const iYong = WX_ORDER.indexOf(yong.element);
  const diff = (iYong - iTi + 5) % 5;

  if (diff === 4) {
    return {
      stage,
      hex,
      upper,
      lower,
      ti,
      yong,
      tiSide,
      relation: '用生体',
      verdict: '大吉',
      tone: 'auspicious',
      note: `用卦（${yong.name}${yong.element}）生体卦（${ti.name}${ti.element}），得外力滋养助益，顺势而进易成。`,
    };
  }
  if (diff === 0) {
    return {
      stage,
      hex,
      upper,
      lower,
      ti,
      yong,
      tiSide,
      relation: '体用比和',
      verdict: '次吉',
      tone: 'auspicious',
      note: `体卦（${ti.name}${ti.element}）与用卦（${yong.name}${yong.element}）同气比和，步调一致、合作顺遂。`,
    };
  }
  if (diff === 2) {
    return {
      stage,
      hex,
      upper,
      lower,
      ti,
      yong,
      tiSide,
      relation: '体克用',
      verdict: '小吉',
      tone: 'neutral',
      note: `体卦（${ti.name}${ti.element}）克用卦（${yong.name}${yong.element}），主动发力可成，但过程稍费心力与时间。`,
    };
  }
  if (diff === 1) {
    return {
      stage,
      hex,
      upper,
      lower,
      ti,
      yong,
      tiSide,
      relation: '体生用',
      verdict: '泄耗',
      tone: 'caution',
      note: `体卦（${ti.name}${ti.element}）生用卦（${yong.name}${yong.element}），主投入付出或消耗较多，宜量力而行、防透支。`,
    };
  }
  return {
    stage,
    hex,
    upper,
    lower,
    ti,
    yong,
    tiSide,
    relation: '用克体',
    verdict: '受克',
    tone: 'caution',
    note: `用卦（${yong.name}${yong.element}）克体卦（${ti.name}${ti.element}），阻力较显或受外缘掣肘，宜守成缓冲、暂避锋芒。`,
  };
}

function buildFromTriIds(
  upperId: number,
  lowerId: number,
  movingYao: number, // 1..6
  methodLabel: string,
  basisDetail: string,
  date = new Date(),
): MeiHuaResult {
  const upper = TRIGRAM_BY_ID.get(upperId)!;
  const lower = TRIGRAM_BY_ID.get(lowerId)!;
  const mainCode = lower.code + upper.code; // 0..5 自初爻至上爻

  // 互卦：下互 = 2,3,4爻 (idx 1,2,3)，上互 = 3,4,5爻 (idx 2,3,4)
  const mutualCode = mainCode.slice(1, 4) + mainCode.slice(2, 5);

  // 变卦：动爻阴阳翻转
  const arr = mainCode.split('');
  arr[movingYao - 1] = arr[movingYao - 1] === '1' ? '0' : '1';
  const changedCode = arr.join('');

  // 动爻在下卦(1..3)则上卦为体、下卦为用；动爻在上卦(4..6)则下卦为体、上卦为用
  const tiSide: 'upper' | 'lower' = movingYao <= 3 ? 'upper' : 'lower';

  const main = evalTiYong('本卦（当下之象）', mainCode, tiSide);
  const mutual = evalTiYong('互卦（过程演变）', mutualCode, tiSide);
  const changed = evalTiYong('变卦（结局趋向）', changedCode, tiSide);

  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const ec = lunar.getEightChar();

  const goodCount = [main, mutual, changed].filter((x) => x.tone === 'auspicious').length;
  const cautionCount = [main, mutual, changed].filter((x) => x.tone === 'caution').length;
  let overallNote = '';
  if (changed.tone === 'auspicious' && main.tone !== 'auspicious') {
    overallNote = '全卦呈现「先难后顺」之势：初起虽有磨合或耗力，但变卦体用得助，坚持推进可见转机。';
  } else if (changed.tone === 'caution' && main.tone === 'auspicious') {
    overallNote = '全卦呈现「初顺后敛」之象：开局虽有声势，后期易生消耗或阻力，宜见好就收、提前留白。';
  } else if (goodCount >= 2) {
    overallNote = '本、互、变整体气机偏向扶助体卦，顺势推进较为有利，仍需结合现实条件稳妥落实。';
  } else if (cautionCount >= 2) {
    overallNote = '本、互、变泄克体卦偏多，当前宜以守代攻、精简战线，待时局明朗再作大举。';
  } else {
    overallNote = '体用生克互见、吉凶参半，重在把握节奏，顺势可为之事稳进，受阻之节暂缓。';
  }

  return {
    methodLabel,
    basisDetail,
    castTimeStr: `${solar.toYmd()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
    ganZhiLine: `${ec.getYear()}年 ${ec.getMonth()}月 ${ec.getDay()}日 ${ec.getTime()}时`,
    movingYao,
    tiSide,
    main,
    mutual,
    changed,
    overallNote,
  };
}

function mod1(n: number, base: number): number {
  const abs = Math.max(1, Math.abs(Math.floor(n)));
  return ((abs - 1) % base) + 1;
}

/** 梅花易数 · 时间起卦 */
export function castMeiHuaByTime(date = new Date()): MeiHuaResult {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const yNum = branches.indexOf(lunar.getYearZhi()) + 1;
  const mNum = Math.abs(lunar.getMonth());
  const dNum = lunar.getDay();
  const hNum = Math.floor(((date.getHours() + 1) % 24) / 2) + 1;

  const upperId = mod1(yNum + mNum + dNum, 8);
  const lowerId = mod1(yNum + mNum + dNum + hNum, 8);
  const movingYao = mod1(yNum + mNum + dNum + hNum, 6);

  return buildFromTriIds(
    upperId,
    lowerId,
    movingYao,
    '时间起卦',
    `年支数 ${yNum} + 农历${mNum}月 + ${dNum}日 = ${yNum + mNum + dNum}（上卦）；加时支数 ${hNum} = ${yNum + mNum + dNum + hNum}（下卦与动爻）`,
    date,
  );
}

/** 梅花易数 · 报数起卦（双数 + 当前时辰，或三数自定动爻） */
export function castMeiHuaByNumbers(num1: number, num2: number, num3?: number, date = new Date()): MeiHuaResult {
  const n1 = Math.max(1, Math.floor(Math.abs(num1)));
  const n2 = Math.max(1, Math.floor(Math.abs(num2)));
  const hNum = Math.floor(((date.getHours() + 1) % 24) / 2) + 1;
  const upperId = mod1(n1, 8);
  const lowerId = mod1(n2, 8);
  const hasThird = typeof num3 === 'number' && Number.isFinite(num3) && num3 > 0;
  const movingBase = hasThird ? Math.floor(num3!) : n1 + n2 + hNum;
  const movingYao = mod1(movingBase, 6);

  return buildFromTriIds(
    upperId,
    lowerId,
    movingYao,
    '报数起卦',
    hasThird
      ? `上数 ${n1}（上卦），下数 ${n2}（下卦），第三数 ${Math.floor(num3!)}（定动爻第 ${movingYao} 爻）`
      : `上数 ${n1}（上卦），下数 ${n2}（下卦），两数合加时支数 ${hNum} = ${movingBase}（定动爻第 ${movingYao} 爻）`,
    date,
  );
}

/** 梅花易数 · 字占起卦（按输入字数与字形平分上下） */
export function castMeiHuaByText(text: string, date = new Date()): MeiHuaResult {
  const clean = text.replace(/\s+/g, '');
  if (!clean) return castMeiHuaByTime(date);
  const chars = Array.from(clean);
  const mid = Math.max(1, Math.floor(chars.length / 2));
  const part1 = chars.length === 1 ? chars : chars.slice(0, mid);
  const part2 = chars.length === 1 ? chars : chars.slice(mid);
  const sumCode = (arr: string[]) =>
    arr.reduce((acc, ch) => acc + ((ch.codePointAt(0) || 1) % 29) + 1, 0);
  const n1 = chars.length >= 2 ? part1.length * 3 + sumCode(part1) : sumCode(part1);
  const n2 = chars.length >= 2 ? part2.length * 3 + sumCode(part2) : sumCode(part2) + 1;
  const hNum = Math.floor(((date.getHours() + 1) % 24) / 2) + 1;
  const upperId = mod1(n1, 8);
  const lowerId = mod1(n2, 8);
  const movingYao = mod1(n1 + n2 + hNum, 6);

  return buildFromTriIds(
    upperId,
    lowerId,
    movingYao,
    '测字起卦',
    `取「${part1.join('')}」为上卦数 ${n1}、「${part2.join('')}」为下卦数 ${n2}，合时辰数 ${hNum} 定第 ${movingYao} 爻动`,
    date,
  );
}
