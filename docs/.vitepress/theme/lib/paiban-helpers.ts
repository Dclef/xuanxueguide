import { Solar } from 'lunar-typescript';
import type { IFunctionalAstrolabe, Interaction, ShenShaItem, HiddenStem } from './bazi';
import {
  earthlyBranches,
  heavenlyStems,
  type EarthlyBranchKey,
  type FiveElementKey,
  type HeavenlyStemKey,
} from './bazi/data';
import { t } from './bazi/i18n';
import { getPillarShenSha, type ShenShaContext } from './bazi/star';
import { detectInteractions } from './bazi/astro/interactions';
import {
  getChangSheng12Key,
  getHiddenStems,
  getNaYinKey,
  getTenGodKey,
  getXunAndKongWang,
  toBranchKey,
  toStemKey,
} from './bazi/utils';

export type ShortElement = 'wood' | 'fire' | 'earth' | 'metal' | 'water';

export const EL_SHORT: Record<FiveElementKey, ShortElement> = {
  woodElement: 'wood',
  fireElement: 'fire',
  earthElement: 'earth',
  metalElement: 'metal',
  waterElement: 'water',
};

export const EL_LABEL: Record<ShortElement, string> = {
  wood: '木',
  fire: '火',
  earth: '土',
  metal: '金',
  water: '水',
};

export const TEN_GOD_SHORT: Record<string, string> = {
  比肩: '比',
  劫财: '劫',
  食神: '食',
  伤官: '伤',
  偏财: '才',
  正财: '财',
  七杀: '杀',
  正官: '官',
  偏印: '枭',
  正印: '印',
  日主: '主',
  元男: '主',
  元女: '主',
};

export function shortTenGod(name: string): string {
  return TEN_GOD_SHORT[name] || name.slice(0, 1);
}

export interface MatrixColumn {
  key: string;
  label: string;
  stem: string;
  branch: string;
  stemKey: HeavenlyStemKey;
  branchKey: EarthlyBranchKey;
  tenGod: string;
  hiddenStems: HiddenStem[];
  changSheng12: string;
  selfSitting: string;
  kongWang: [string, string];
  naYin: string;
  shenSha: ShenShaItem[];
  isNatal: boolean;
  isDay?: boolean;
}

export interface SolarMonthItem {
  jie: string;
  dateLabel: string;
  monthIndex: number; // 0=立春..11=小寒
  stem: string;
  branch: string;
  ganZhi: string;
  stemKey: HeavenlyStemKey;
  branchKey: EarthlyBranchKey;
  stemGod: string;
  branchGod: string;
  stemGodShort: string;
  branchGodShort: string;
  column: MatrixColumn;
}

export function getShenShaCtx(chart: IFunctionalAstrolabe): ShenShaContext {
  return {
    yearStem: chart.rawDates.chineseDate.yearly[0],
    yearBranch: chart.rawDates.chineseDate.yearly[1],
    monthStem: chart.rawDates.chineseDate.monthly[0],
    monthBranch: chart.rawDates.chineseDate.monthly[1],
    dayStem: chart.rawDates.chineseDate.daily[0],
    dayBranch: chart.rawDates.chineseDate.daily[1],
  };
}

export function buildColumnFromGanZhi(
  chart: IFunctionalAstrolabe,
  label: string,
  key: string,
  ganZhi: string,
  isNatal = false,
): MatrixColumn {
  const dayMasterKey = chart.rawDates.chineseDate.daily[0];
  const stemKey = toStemKey(ganZhi[0]);
  const branchKey = toBranchKey(ganZhi[1]);
  const tenGodKey = getTenGodKey(dayMasterKey, stemKey, false);
  const { kongWang } = getXunAndKongWang(stemKey, branchKey);
  const shenShaCtx = getShenShaCtx(chart);

  return {
    key,
    label,
    stem: t(stemKey),
    branch: t(branchKey),
    stemKey,
    branchKey,
    tenGod: t(tenGodKey),
    hiddenStems: getHiddenStems(dayMasterKey, branchKey),
    changSheng12: t(getChangSheng12Key(dayMasterKey, branchKey)),
    selfSitting: t(getChangSheng12Key(stemKey, branchKey)),
    kongWang,
    naYin: t(getNaYinKey(stemKey, branchKey)),
    shenSha: getPillarShenSha(shenShaCtx, stemKey, branchKey, 'horoscope'),
    isNatal,
  };
}

export function natalToColumn(chart: IFunctionalAstrolabe, gender: 'male' | 'female'): MatrixColumn[] {
  return chart.pillarList.map((p) => ({
    key: p.key,
    label: p.name,
    stem: p.heavenlyStem,
    branch: p.earthlyBranch,
    stemKey: p.stemKey,
    branchKey: p.branchKey,
    tenGod: p.key === 'day' ? (gender === 'male' ? '元男' : '元女') : p.tenGod,
    hiddenStems: p.hiddenStems,
    changSheng12: p.changSheng12,
    selfSitting: p.selfSitting,
    kongWang: p.kongWang,
    naYin: p.naYin,
    shenSha: p.shenSha,
    isNatal: true,
    isDay: p.key === 'day',
  }));
}

export function computeSolarTermMonths(
  chart: IFunctionalAstrolabe,
  year: number,
): SolarMonthItem[] {
  const jieNames = [
    '立春',
    '惊蛰',
    '清明',
    '立夏',
    '芒种',
    '小暑',
    '立秋',
    '白露',
    '寒露',
    '立冬',
    '大雪',
    '小寒',
  ];
  const jqs = Solar.fromYmd(year, 6, 15).getLunar().getJieQiTable();
  const jqsNext = Solar.fromYmd(year + 1, 3, 1).getLunar().getJieQiTable();
  const dayMasterKey = chart.rawDates.chineseDate.daily[0];

  return jieNames.map((jie, idx) => {
    const js = idx === 11 ? jqsNext[jie] : jqs[jie];
    const sample = js.next(5);
    const gz = sample.getLunar().getEightChar().getMonth();
    const stemKey = toStemKey(gz[0]);
    const branchKey = toBranchKey(gz[1]);
    const stemGod = t(getTenGodKey(dayMasterKey, stemKey, false));
    const branchMainStem = earthlyBranches[branchKey].hiddenStems[0].stem;
    const branchGod = t(getTenGodKey(dayMasterKey, branchMainStem, false));

    return {
      jie,
      dateLabel: `${js.getMonth()}/${js.getDay()}`,
      monthIndex: idx,
      stem: t(stemKey),
      branch: t(branchKey),
      ganZhi: gz,
      stemKey,
      branchKey,
      stemGod,
      branchGod,
      stemGodShort: shortTenGod(stemGod),
      branchGodShort: shortTenGod(branchGod),
      column: buildColumnFromGanZhi(chart, '流月', 'monthly', gz, false),
    };
  });
}

export function computeBranchMainGodShort(
  dayMasterKey: HeavenlyStemKey,
  branchKey: EarthlyBranchKey,
): string {
  const mainStem = earthlyBranches[branchKey].hiddenStems[0].stem;
  return shortTenGod(t(getTenGodKey(dayMasterKey, mainStem, false)));
}

export function computeSeasonalPhases(monthBranchKey: EarthlyBranchKey): Array<{
  phase: string;
  el: ShortElement;
  label: string;
}> {
  // 月令五行 → 旺、相(我生)、休(生我)、囚(克我)、死(我克)
  const monthEl = EL_SHORT[earthlyBranches[monthBranchKey].fiveElement];
  const cycle: ShortElement[] = ['wood', 'fire', 'earth', 'metal', 'water'];
  const i = cycle.indexOf(monthEl);
  return [
    { phase: '旺', el: cycle[i], label: EL_LABEL[cycle[i]] },
    { phase: '相', el: cycle[(i + 1) % 5], label: EL_LABEL[cycle[(i + 1) % 5]] },
    { phase: '休', el: cycle[(i + 4) % 5], label: EL_LABEL[cycle[(i + 4) % 5]] },
    { phase: '囚', el: cycle[(i + 3) % 5], label: EL_LABEL[cycle[(i + 3) % 5]] },
    { phase: '死', el: cycle[(i + 2) % 5], label: EL_LABEL[cycle[(i + 2) % 5]] },
  ];
}

export function computeTenGodElementLabel(
  dayMasterKey: HeavenlyStemKey,
  el: ShortElement,
): string {
  const dmEl = EL_SHORT[heavenlyStems[dayMasterKey].fiveElement];
  const cycle: ShortElement[] = ['wood', 'fire', 'earth', 'metal', 'water'];
  const diff = (cycle.indexOf(el) - cycle.indexOf(dmEl) + 5) % 5;
  return ['比劫', '食伤', '财才', '官杀', '印绶'][diff];
}

export function computeHiddenIncludedCounts(
  chart: IFunctionalAstrolabe,
): Record<ShortElement, number> {
  const counts: Record<ShortElement, number> = {
    wood: 0,
    fire: 0,
    earth: 0,
    metal: 0,
    water: 0,
  };
  chart.pillarList.forEach((p) => {
    counts[EL_SHORT[heavenlyStems[p.stemKey].fiveElement]] += 1;
    p.hiddenStems.forEach((h) => {
      counts[EL_SHORT[h.elementKey]] += 1;
    });
  });
  return counts;
}

export function computeTransitInteractions(
  chart: IFunctionalAstrolabe,
  transitCols: MatrixColumn[],
): Interaction[] {
  const natalNodes = chart.pillarList.map((p) => ({
    key: p.key,
    label: p.name,
    stemKey: p.stemKey,
    branchKey: p.branchKey,
  }));
  const transitNodes = transitCols.map((c) => ({
    key: c.key,
    label: c.label,
    stemKey: c.stemKey,
    branchKey: c.branchKey,
  }));
  const all = detectInteractions([...natalNodes, ...transitNodes], 4);
  const transitKeys = new Set(transitCols.map((c) => c.key));
  return all.filter((it) => it.pillars.some((pk) => transitKeys.has(pk)));
}

export function splitInteractionsByLayer(list: Interaction[]): {
  stems: Interaction[];
  branches: Interaction[];
  pillars: Interaction[];
} {
  return {
    stems: list.filter((it) => it.typeKey.startsWith('stem')),
    branches: list.filter((it) => it.typeKey.startsWith('branch')),
    pillars: list.filter(
      (it) => !it.typeKey.startsWith('stem') && !it.typeKey.startsWith('branch'),
    ),
  };
}

export function getDayMasterStrengthLabel(chart: IFunctionalAstrolabe): string {
  return `${chart.dayMaster}${chart.dayMasterElement} · ${chart.fiveElements.strength}`;
}

export function formatSolarTermDistance(chart: IFunctionalAstrolabe, isEn = false): string {
  const parseTs = (s: string) => new Date(s.replace(' ', 'T')).getTime();
  const base = parseTs(chart.rawDates.trueSolarDateTime);
  const prev = parseTs(chart.solarTerms.prevJieDate);
  const next = parseTs(chart.solarTerms.nextJieDate);
  if (!Number.isFinite(base) || !Number.isFinite(prev) || !Number.isFinite(next)) {
    return `${chart.solarTerms.prevJie} → ${chart.solarTerms.nextJie}`;
  }
  const fmt = (ms: number) => {
    const hrs = Math.max(0, Math.floor(ms / 3600000));
    const d = Math.floor(hrs / 24);
    const h = hrs % 24;
    return isEn ? `${d}d ${h}h` : `${d}天${h}小时`;
  };
  return isEn
    ? `${fmt(base - prev)} after ${chart.solarTerms.prevJie}, ${fmt(next - base)} before ${chart.solarTerms.nextJie}`
    : `出生于${chart.solarTerms.prevJie}后 ${fmt(base - prev)}，${chart.solarTerms.nextJie}前 ${fmt(next - base)}`;
}
