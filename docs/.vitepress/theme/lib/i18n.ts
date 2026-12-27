import { useData, useRoute } from 'vitepress';
import { computed } from 'vue';
import transZh from './bazi/i18n/locales/zh-CN';
import transEn from './bazi/i18n/locales/en-US';

export type UiLang = 'zh-CN' | 'en-US';

/* Build zh -> en map directly from bazi locales so all 30 NaYin, 35 ShenSha, 12 ChangSheng, Zodiac, Signs, etc. stay in sync. */
const BAZI_ZH_TO_EN: Record<string, string> = {};
for (const key of Object.keys(transZh) as Array<keyof typeof transZh>) {
  const zh = String(transZh[key] ?? '');
  const en = String((transEn as Record<string, string>)[key] ?? '');
  if (zh && en && !(zh in BAZI_ZH_TO_EN)) {
    BAZI_ZH_TO_EN[zh] = en;
  }
}

export function useUiLang() {
  const { lang } = useData();
  const route = useRoute();

  const isEn = computed(() => {
    const p = route.path || '';
    if (p === '/en' || p.startsWith('/en/')) return true;
    return String(lang.value || '').toLowerCase().startsWith('en');
  });

  const baziLang = computed<UiLang>(() => (isEn.value ? 'en-US' : 'zh-CN'));

  /** Localize internal site path; leaves /docs/ (classical Chinese texts) and external URLs untouched. */
  function lp(path: string): string {
    if (!path || path.startsWith('http') || path.startsWith('/docs/') || path === '/docs') return path;
    if (!isEn.value) return path;
    if (path === '/') return '/en/';
    if (path === '/en' || path.startsWith('/en/')) return path;
    return `/en${path.startsWith('/') ? '' : '/'}${path}`;
  }

  function tr(zh: string, en: string): string {
    return isEn.value ? en : zh;
  }

  return { isEn, baziLang, lp, tr };
}

/* Core bilingual glossaries: English primary + Chinese character reference */

const STEM_EN: Record<string, string> = {
  甲: 'Jia Wood (甲)', 乙: 'Yi Wood (乙)', 丙: 'Bing Fire (丙)', 丁: 'Ding Fire (丁)', 戊: 'Wu Earth (戊)',
  己: 'Ji Earth (己)', 庚: 'Geng Metal (庚)', 辛: 'Xin Metal (辛)', 壬: 'Ren Water (壬)', 癸: 'Gui Water (癸)',
};

const BRANCH_EN: Record<string, string> = {
  子: 'Zi Rat (子)', 丑: 'Chou Ox (丑)', 寅: 'Yin Tiger (寅)', 卯: 'Mao Rabbit (卯)',
  辰: 'Chen Dragon (辰)', 巳: 'Si Snake (巳)', 午: 'Wu Horse (午)', 未: 'Wei Goat (未)',
  申: 'Shen Monkey (申)', 酉: 'You Rooster (酉)', 戌: 'Xu Dog (戌)', 亥: 'Hai Pig (亥)',
};

const EL_EN: Record<string, string> = {
  木: 'Wood (木)', 火: 'Fire (火)', 土: 'Earth (土)', 金: 'Metal (金)', 水: 'Water (水)',
  wood: 'Wood (木)', fire: 'Fire (火)', earth: 'Earth (土)', metal: 'Metal (金)', water: 'Water (水)',
};

const GOD_EN: Record<string, string> = {
  比肩: 'Friend (比肩)', 劫财: 'Rob Wealth (劫财)', 食神: 'Eating God (食神)', 伤官: 'Hurting Officer (伤官)',
  偏财: 'Indirect Wealth (偏财)', 正财: 'Direct Wealth (正财)', 七杀: 'Seven Killings (七杀)', 正官: 'Direct Officer (正官)',
  偏印: 'Indirect Resource (偏印)', 正印: 'Direct Resource (正印)', 日主: 'Day Master (日主)',
  元男: 'Day Master ♂', 元女: 'Day Master ♀',
};

const GOD_SHORT_EN: Record<string, string> = {
  比肩: 'Friend', 劫财: 'Rob W.', 食神: 'Eat God', 伤官: 'Hurt Off.',
  偏财: 'Ind. W.', 正财: 'Dir. W.', 七杀: '7 Kill.', 正官: 'Dir. Off.',
  偏印: 'Ind. Res.', 正印: 'Dir. Res.', 日主: 'Day M.', 元男: 'Day M.', 元女: 'Day M.',
};

const GOD_TINY_EN: Record<string, string> = {
  比: 'Fr', 劫: 'RW', 食: 'EG', 伤: 'HO', 才: 'IW', 财: 'DW',
  杀: '7K', 官: 'DO', 枭: 'IR', 印: 'DR', 主: 'DM',
};

const GOD_CAT_EN: Record<string, string> = {
  比劫: 'Peer', 食伤: 'Out', 财才: 'Wlth', 官杀: 'Off', 印绶: 'Res',
};

const PILLAR_LABEL_EN: Record<string, string> = {
  年柱: 'Year', 月柱: 'Month', 日柱: 'Day', 时柱: 'Hour',
  大运: 'Luck', 流年: 'Year', 流月: 'Month',
  身宫: 'Body', 命宫: 'Life', 胎元: 'Concep.', 胎息: 'Breath',
  原局神煞: 'Natal', 岁运神煞: 'Transit', 三垣神煞: '3-Palaces',
  本盘神煞: 'Chart Stars',
};

const SEASON_PHASE_EN: Record<string, string> = {
  旺: 'Peak', 相: 'Rise', 休: 'Rest', 囚: 'Hold', 死: 'Fade',
};

const JIE_SHORT_EN: Record<string, string> = {
  立春: 'Lichun', 惊蛰: 'Jingzhe', 清明: 'Qingming', 立夏: 'Lixia',
  芒种: 'Mangzhong', 小暑: 'Xiaoshu', 立秋: 'Liqiu', 白露: 'Bailu',
  寒露: 'Hanlu', 立冬: 'Lidong', 大雪: 'Daxue', 小寒: 'Xiaohan',
  雨水: 'Yushui', 春分: 'Chunfen', 谷雨: 'Guyu', 小满: 'Xiaoman',
  夏至: 'Xiazhi', 大暑: 'Dashu', 处暑: 'Chushu', 秋分: 'Qiufen',
  霜降: 'Shuangjiang', 小雪: 'Xiaoxue', 冬至: 'Dongzhi', 大寒: 'Dahan',
};

const INTER_TYPE_SHORT_EN: Record<string, string> = {
  stemCombine: 'Combine',
  stemClash: 'Clash',
  branchSixCombine: '6-Comb',
  branchTripleCombine: '3-Comb',
  branchHalfCombine: '½-Comb',
  branchHalfCombine2: '½-Comb',
  branchThreeMeet: '3-Meet',
  branchDirectional: '3-Meet',
  branchHiddenCombine: 'Hid-Comb',
  branchClash: 'Clash',
  branchPunish: 'Punish',
  branchHarm: 'Harm',
  branchBreak: 'Break',
  tianKeDiChong: 'S+B Clash',
  suiYunBingLin: 'Same Pillar',
};

const LIUQIN_EN: Record<string, string> = {
  父母: 'Parents (父母)', 兄弟: 'Siblings (兄弟)', 子孙: 'Offspring (子孙)',
  妻财: 'Wealth (妻财)', 官鬼: 'Officer (官鬼)',
};

const SIXGOD_EN: Record<string, string> = {
  青龙: 'Azure Dragon (青龙)', 朱雀: 'Vermilion Bird (朱雀)', 勾陈: 'Hooked Snake (勾陈)',
  螣蛇: 'Flying Serpent (螣蛇)', 白虎: 'White Tiger (白虎)', 玄武: 'Black Tortoise (玄武)',
};

const TRIGRAM_EN: Record<string, string> = {
  乾: 'Qian / Heaven (乾)', 兑: 'Dui / Lake (兑)', 离: 'Li / Fire (离)', 震: 'Zhen / Thunder (震)',
  巽: 'Xun / Wind (巽)', 坎: 'Kan / Water (坎)', 艮: 'Gen / Mountain (艮)', 坤: 'Kun / Earth (坤)',
};

const YAO_POS_EN: Record<string, string> = {
  初爻: 'Line 1 (初)', 二爻: 'Line 2 (二)', 三爻: 'Line 3 (三)',
  四爻: 'Line 4 (四)', 五爻: 'Line 5 (五)', 上爻: 'Line 6 (上)',
};

const WEEK_EN: Record<string, string> = {
  一: 'Mon', 二: 'Tue', 三: 'Wed', 四: 'Thu', 五: 'Fri', 六: 'Sat', 日: 'Sun',
};

const SHICHEN_EN = [
  'Early Rat 子 (00:00–00:59)',
  'Ox 丑 (01:00–02:59)',
  'Tiger 寅 (03:00–04:59)',
  'Rabbit 卯 (05:00–06:59)',
  'Dragon 辰 (07:00–08:59)',
  'Snake 巳 (09:00–10:59)',
  'Horse 午 (11:00–12:59)',
  'Goat 未 (13:00–14:59)',
  'Monkey 申 (15:00–16:59)',
  'Rooster 酉 (17:00–18:59)',
  'Dog 戌 (19:00–20:59)',
  'Pig 亥 (21:00–22:59)',
  'Late Rat 晚子 (23:00–23:59)',
];

const SHICHEN_12_EN = [
  'Rat 子时 (23:00–00:59)',
  'Ox 丑时 (01:00–02:59)',
  'Tiger 寅时 (03:00–04:59)',
  'Rabbit 卯时 (05:00–06:59)',
  'Dragon 辰时 (07:00–08:59)',
  'Snake 巳时 (09:00–10:59)',
  'Horse 午时 (11:00–12:59)',
  'Goat 未时 (13:00–14:59)',
  'Monkey 申时 (15:00–16:59)',
  'Rooster 酉时 (17:00–18:59)',
  'Dog 戌时 (19:00–20:59)',
  'Pig 亥时 (21:00–22:59)',
];

export const STEM_EN_SHORT: Record<string, string> = {
  甲: 'Jia', 乙: 'Yi', 丙: 'Bing', 丁: 'Ding', 戊: 'Wu',
  己: 'Ji', 庚: 'Geng', 辛: 'Xin', 壬: 'Ren', 癸: 'Gui',
};

export const BRANCH_EN_SHORT: Record<string, string> = {
  子: 'Zi', 丑: 'Chou', 寅: 'Yin', 卯: 'Mao', 辰: 'Chen', 巳: 'Si',
  午: 'Wu', 未: 'Wei', 申: 'Shen', 酉: 'You', 戌: 'Xu', 亥: 'Hai',
};

export const EL_EN_SHORT: Record<string, string> = {
  木: 'Wood', 火: 'Fire', 土: 'Earth', 金: 'Metal', 水: 'Water',
  wood: 'Wood', fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water',
};

export function fmtStem(s: string, en: boolean): string {
  return en ? STEM_EN[s] || s : s;
}
export function fmtBranch(b: string, en: boolean): string {
  return en ? BRANCH_EN[b] || b : b;
}
export function fmtEl(e: string, en: boolean): string {
  return en ? EL_EN[e] || e : e;
}
export function fmtElShort(e: string, en: boolean): string {
  return en ? EL_EN_SHORT[e] || e : e;
}
export function fmtGod(g: string, en: boolean): string {
  return en ? GOD_EN[g] || g : g;
}
export function fmtGodShort(g: string, en: boolean): string {
  return en ? GOD_SHORT_EN[g] || BAZI_ZH_TO_EN[g] || g : g;
}
export function fmtGodTiny(shortZh: string, en: boolean): string {
  return en ? GOD_TINY_EN[shortZh] || shortZh : shortZh;
}
export function fmtGodCat(cat: string, en: boolean): string {
  return en ? GOD_CAT_EN[cat] || cat : cat;
}
export function fmtBaziTerm(zh: string, en: boolean): string {
  if (!en || !zh) return zh;
  if (zh === '元男') return 'Day M. ♂';
  if (zh === '元女') return 'Day M. ♀';
  return BAZI_ZH_TO_EN[zh] || zh;
}
export function fmtBaziTermBi(zh: string, en: boolean): string {
  if (!en || !zh) return zh;
  const eng = fmtBaziTerm(zh, true);
  return eng === zh ? zh : `${eng} (${zh})`;
}
export function fmtPillarLabel(zh: string, en: boolean): string {
  return en ? PILLAR_LABEL_EN[zh] || BAZI_ZH_TO_EN[zh] || zh : zh;
}
export function fmtSeasonPhase(phase: string, en: boolean): string {
  return en ? SEASON_PHASE_EN[phase] || phase : phase;
}
export function fmtJieShort(name: string, en: boolean): string {
  return en ? JIE_SHORT_EN[name] || name : name;
}
export function fmtInterTypeShort(typeKey: string, zhType: string, en: boolean): string {
  if (!en) return zhType.replace('天干', '').replace('地支', '');
  return INTER_TYPE_SHORT_EN[typeKey] || BAZI_ZH_TO_EN[zhType] || zhType;
}
export function fmtInteractionDesc(desc: string, en: boolean): string {
  if (!en || !desc) return desc;
  const pairs = Object.entries(BAZI_ZH_TO_EN).sort((a, b) => b[0].length - a[0].length);
  let out = desc;
  for (const [zh, eng] of pairs) {
    if (zh.length >= 2 && out.includes(zh)) {
      out = out.split(zh).join(` ${eng} `);
    }
  }
  out = out
    .replace(/木/g, 'Wood')
    .replace(/火/g, 'Fire')
    .replace(/土/g, 'Earth')
    .replace(/金/g, 'Metal')
    .replace(/水/g, 'Water')
    .replace(/\s*->\s*/g, ' → ')
    .replace(/([A-Za-z0-9)])\s*\(/g, '$1 (')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return out;
}
export function fmtLiuQin(q: string, en: boolean): string {
  return en ? LIUQIN_EN[q] || q : q;
}
export function fmtSixGod(g: string, en: boolean): string {
  return en ? SIXGOD_EN[g] || g : g;
}
export function fmtTrigram(t: string, en: boolean): string {
  return en ? TRIGRAM_EN[t] || t : t;
}
export function fmtYaoPos(p: string, en: boolean): string {
  return en ? YAO_POS_EN[p] || p : p;
}
export function fmtWeek(w: string, en: boolean): string {
  return en ? WEEK_EN[w] || w : `周${w}`;
}
export function fmtGz(gz: string, en: boolean): string {
  if (!en || !gz || gz.length < 2) return gz;
  const s = STEM_EN_SHORT[gz[0]] || gz[0];
  const b = BRANCH_EN_SHORT[gz[1]] || gz[1];
  return `${s}-${b} (${gz})`;
}
export function shichenOptions13(en: boolean): string[] {
  if (en) return SHICHEN_EN;
  return [
    '早子 (00:00–00:59)', '丑时 (01:00–02:59)', '寅时 (03:00–04:59)', '卯时 (05:00–06:59)',
    '辰时 (07:00–08:59)', '巳时 (09:00–10:59)', '午时 (11:00–12:59)', '未时 (13:00–14:59)',
    '申时 (15:00–16:59)', '酉时 (17:00–18:59)', '戌时 (19:00–20:59)', '亥时 (21:00–22:59)',
    '晚子 (23:00–23:59)',
  ];
}
export function shichenOptions12(en: boolean): Array<{ h: number; label: string }> {
  const hrs = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];
  const zh = [
    '子时 (23:00–00:59)', '丑时 (01:00–02:59)', '寅时 (03:00–04:59)', '卯时 (05:00–06:59)',
    '辰时 (07:00–08:59)', '巳时 (09:00–10:59)', '午时 (11:00–12:59)', '未时 (13:00–14:59)',
    '申时 (15:00–16:59)', '酉时 (17:00–18:59)', '戌时 (19:00–20:59)', '亥时 (21:00–22:59)',
  ];
  return hrs.map((h, i) => ({ h, label: en ? SHICHEN_12_EN[i] : zh[i] }));
}
