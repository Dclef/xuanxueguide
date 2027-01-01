<script setup lang="ts">
import { Solar } from 'lunar-typescript';
import { useData } from 'vitepress';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { CITY_LONGITUDES } from '../data/cities';
import {
  type BaziTermReference,
  lookupChangShengRef,
  lookupNaYinRef,
  lookupShenShaRef,
  lookupTenGodRef,
} from '../data/bazi-reference';
import BaziRefModal, { type ExtraClassicNote } from './BaziRefModal.vue';
import BlindSchoolPanel from './BlindSchoolPanel.vue';
import ClassicalCaseMatcher from './ClassicalCaseMatcher.vue';
import FengShuiPanel from './FengShuiPanel.vue';
import FourPillarPicker from './FourPillarPicker.vue';
import LunarDateSelect from './LunarDateSelect.vue';
import { bazi } from '../lib/bazi';
import type { DecadalHoroscopeItem, IFunctionalAstrolabe, Interaction } from '../lib/bazi';
import type { GejuAnalysis } from '../lib/bazi/astro/geju';
import { earthlyBranches, heavenlyStems } from '../lib/bazi/data';
import { getCachedClassicalData, prefetchClassicalData } from '../lib/classicalCache';
import { exportChartAsPng } from '../lib/export-card';
import { buildRefChartInsight, type RefChartInsight } from '../lib/refContext';
import {
  EL_LABEL,
  EL_SHORT,
  buildColumnFromGanZhi,
  computeBranchMainGodShort,
  computeHiddenIncludedCounts,
  computeSeasonalPhases,
  computeSolarTermMonths,
  computeTenGodElementLabel,
  computeTransitInteractions,
  formatSolarTermDistance,
  natalToColumn,
  shortTenGod,
  splitInteractionsByLayer,
  type MatrixColumn,
  type ShortElement,
  type SolarMonthItem,
} from '../lib/paiban-helpers';
import {
  fmtBaziTerm,
  fmtBaziTermBi,
  fmtElShort,
  fmtGodCat,
  fmtGodShort,
  fmtGodTiny,
  fmtInterTypeShort,
  fmtInteractionDesc,
  fmtJieShort,
  fmtPillarLabel,
  fmtSeasonPhase,
  shichenOptions13,
  useUiLang,
} from '../lib/i18n';

type InputMode = 'solar' | 'lunar' | 'pillars';
type GenderCode = 'male' | 'female';
type ViewTab = 'pro' | 'basic' | 'cases' | 'blind' | 'fengshui' | 'info';
type WxMode = 'score' | 'surface' | 'hidden';

interface HistoryEntry {
  id: string;
  label: string;
  chineseDate: string;
  gender: GenderCode;
  query: string;
}

const HISTORY_KEY = 'xx_paiban_history_v1';
const PROFILE_KEY = 'xx_user_profile_v1';
const ELEMENT_ORDER: ShortElement[] = ['wood', 'fire', 'earth', 'metal', 'water'];

const cityGroups = Array.from(new Set(CITY_LONGITUDES.map((c) => c.group))).map((group) => ({
  group,
  items: CITY_LONGITUDES.filter((c) => c.group === group),
}));

const { isDark } = useData();
const { isEn, lp, tr } = useUiLang();
const shichenOpts = computed(() => shichenOptions13(isEn.value));

const mode = ref<InputMode>('solar');
const gender = ref<GenderCode>('male');
const viewTab = ref<ViewTab>('pro');
const wxMode = ref<WxMode>('score');
const showForm = ref(true);
const showHistory = ref(false);
const hasSavedProfile = ref(false);
const showTaiMingShen = ref(false);
const groupYearsByDayun = ref(false);
const ssGrouped = ref(false);
const isMobile = ref(false);
const showMonthColOnMobile = ref(false);

const solarDate = ref('1995-05-15');
const solarTime = ref('10:30');
const solarShichen = ref(5);
const lunarYear = ref(1995);
const lunarMonth = ref(4);
const lunarDay = ref(16);
const lunarLeap = ref(false);
const lunarHour = ref(5);
const pillarYear = ref('乙亥');
const pillarMonth = ref('辛巳');
const pillarDay = ref('丙午');
const pillarHour = ref('癸巳');
const tstEnabled = ref(false);
const selectedCityLon = ref('');
const longitude = ref(120);
const lateCurrent = ref(false);

const errorMsg = ref('');
const toastMsg = ref('');
let toastTimer: number | undefined;

const chart = ref<IFunctionalAstrolabe | null>(null);
const decadals = ref<DecadalHoroscopeItem[]>([]);
const activeDecadalIdx = ref(0);
const activeYear = ref<number | null>(null);
const activeMonthIdx = ref(0);
const solarMonths = ref<SolarMonthItem[]>([]);
const history = ref<HistoryEntry[]>([]);

const nayin60Map = ref<Record<string, string>>({});
const nayin60Href = ref('/docs/三命通会/006卷 一·释六十甲子性质吉凶');
let pillarClassicsLoaded = false;

async function ensurePillarClassicsLoaded() {
  if (pillarClassicsLoaded) return;
  const cachedPc = getCachedClassicalData()?.pillarClassics;
  if (cachedPc) {
    pillarClassicsLoaded = true;
    nayin60Map.value = cachedPc.nayin60;
    nayin60Href.value = cachedPc.nayin60Href;
    return;
  }
  pillarClassicsLoaded = true;
  try {
    const res = await fetch('/data/pillar-classics.json');
    if (!res.ok) return;
    const data = (await res.json()) as {
      nayin60?: Record<string, string>;
      nayin60Href?: string;
    };
    if (data.nayin60) nayin60Map.value = data.nayin60;
    if (data.nayin60Href) nayin60Href.value = data.nayin60Href;
  } catch {
    // Non-critical fallback
  }
}

function showToast(msg: string) {
  toastMsg.value = msg;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastMsg.value = '';
  }, 2000);
}

function hourToTimeIndex(hour: number): number {
  if (hour === 0) return 0;
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}

function syncShichenFromTime(timeStr: string) {
  const parts = (timeStr || '').split(':');
  const hr = parseInt(parts[0] ?? '', 10);
  if (!Number.isInteger(hr) || hr < 0 || hr > 23) return;
  const nextIdx = hourToTimeIndex(hr);
  if (solarShichen.value !== nextIdx) {
    solarShichen.value = nextIdx;
  }
}

watch(solarTime, (val) => {
  syncShichenFromTime(val);
});

watch([mode, pillarYear, pillarMonth, pillarDay, pillarHour], () => {
  if (errorMsg.value) errorMsg.value = '';
});

function onShichenChange() {
  const defaults = ['00:30','02:00','04:00','06:00','08:00','10:00','12:00','14:00','16:00','18:00','20:00','22:00','23:30'];
  if (defaults[solarShichen.value]) solarTime.value = defaults[solarShichen.value];
}

function onCityChange() {
  if (selectedCityLon.value) {
    longitude.value = parseFloat(selectedCityLon.value);
    if (chart.value) calculate(false);
  }
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    history.value = Array.isArray(parsed) ? parsed : [];
  } catch {
    history.value = [];
  }
}

function saveHistory(label: string, chineseDate: string, query: string) {
  const next: HistoryEntry[] = [
    { id: `${Date.now()}`, label, chineseDate, gender: gender.value, query },
    ...history.value.filter((i) => i.query !== query),
  ].slice(0, 12);
  history.value = next;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
}

function removeHistory(id: string) {
  history.value = history.value.filter((i) => i.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value));
}

function clearHistory() {
  history.value = [];
  localStorage.removeItem(HISTORY_KEY);
  showToast(tr('已清空历史', 'History cleared'));
}

function setDefaultsToNow() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  solarDate.value = `${y}-${m}-${d}`;
  solarTime.value = `${hh}:${mm}`;
  solarShichen.value = hourToTimeIndex(now.getHours());
  lunarHour.value = hourToTimeIndex(now.getHours());
  const todayLunar = Solar.fromDate(now).getLunar();
  lunarYear.value = todayLunar.getYear();
  lunarMonth.value = Math.abs(todayLunar.getMonth());
  lunarLeap.value = todayLunar.getMonth() < 0;
  lunarDay.value = todayLunar.getDay();
}

function buildQuery(): string {
  const p = new URLSearchParams();
  p.set('gender', gender.value);
  if (mode.value === 'solar') {
    p.set('solar', solarDate.value);
    p.set('time', solarTime.value || '12:00');
  } else if (mode.value === 'lunar') {
    p.set('mode', 'lunar');
    p.set('year', String(lunarYear.value));
    p.set('month', String(lunarMonth.value));
    p.set('day', String(lunarDay.value));
    p.set('hour', String(lunarHour.value));
    if (lunarLeap.value) p.set('leap', '1');
  } else {
    p.set('mode', 'pillars');
    p.set('y', pillarYear.value.trim());
    p.set('m', pillarMonth.value.trim());
    p.set('d', pillarDay.value.trim());
    p.set('h', pillarHour.value.trim());
  }
  if (mode.value !== 'pillars') {
    if (tstEnabled.value) {
      p.set('tst', '1');
      p.set('lon', String(longitude.value));
    }
    if (lateCurrent.value) p.set('late', '1');
  }
  return p.toString();
}

function applyQuery(params: URLSearchParams) {
  const g = params.get('gender');
  if (g === 'female' || g === 'f' || g === '女') gender.value = 'female';
  else if (g === 'male' || g === 'm' || g === '男') gender.value = 'male';

  const m = params.get('mode');
  if (m === 'lunar') {
    mode.value = 'lunar';
    if (params.get('year')) lunarYear.value = parseInt(params.get('year')!, 10);
    if (params.get('month')) lunarMonth.value = parseInt(params.get('month')!, 10);
    if (params.get('day')) lunarDay.value = parseInt(params.get('day')!, 10);
    if (params.get('hour')) lunarHour.value = parseInt(params.get('hour')!, 10);
    lunarLeap.value = params.get('leap') === '1';
  } else if (m === 'pillars') {
    mode.value = 'pillars';
    if (params.get('y')) pillarYear.value = params.get('y')!;
    if (params.get('m')) pillarMonth.value = params.get('m')!;
    if (params.get('d')) pillarDay.value = params.get('d')!;
    if (params.get('h')) pillarHour.value = params.get('h')!;
  } else {
    mode.value = 'solar';
    if (params.get('solar')) solarDate.value = params.get('solar')!;
    if (params.get('time')) {
      solarTime.value = params.get('time')!;
      const hr = parseInt(solarTime.value.split(':')[0] || '12', 10);
      if (Number.isFinite(hr)) solarShichen.value = hourToTimeIndex(hr);
    }
  }
  tstEnabled.value = params.get('tst') === '1';
  if (params.get('lon')) longitude.value = parseFloat(params.get('lon')!);
  lateCurrent.value = params.get('late') === '1';
}

function getCurrentBaziYear(date: Date = new Date()): number {
  const s = Solar.fromDate(date);
  const liChun = s.getLunar().getJieQiTable()['立春'];
  if (s.getMonth() <= 2 && liChun && s.toYmdHms() < liChun.toYmdHms()) {
    return s.getYear() - 1;
  }
  return s.getYear();
}

function formatHandoverLunar(solarDateTime: string, en: boolean): string {
  try {
    const [dPart, tPart = '00:00:00'] = solarDateTime.split(' ');
    const [y, m, d] = dPart.split('-').map(Number);
    const [hh = 0, mm = 0, ss = 0] = tPart.split(':').map(Number);
    const lunar = Solar.fromYmdHms(y, m, d, hh, mm, ss).getLunar();
    if (en) {
      const mAbs = Math.abs(lunar.getMonth());
      const leap = lunar.getMonth() < 0 ? 'Leap ' : '';
      return `Lunar ${lunar.getYear()}-${leap}M${mAbs}-D${lunar.getDay()}`;
    }
    return `农历${lunar.getYearInGanZhi()}年${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`;
  } catch {
    return '';
  }
}

function snapToToday(c: IFunctionalAstrolabe) {
  if (!decadals.value.length) return;
  const now = new Date();
  const y = getCurrentBaziYear(now);
  const dyIdx = decadals.value.findIndex((d) => y >= d.startYear && y <= d.endYear);
  activeDecadalIdx.value = dyIdx >= 0 ? dyIdx : 0;
  const dec = decadals.value[activeDecadalIdx.value];
  const yr = dec?.yearlyList.find((item) => item.year === y);
  activeYear.value = yr ? yr.year : dec?.yearlyList[0]?.year ?? y;
  solarMonths.value = computeSolarTermMonths(c, activeYear.value);
  const currentMonthGz = c.horoscope(now).monthly.ganZhi;
  const mIdx = solarMonths.value.findIndex((sm) => sm.ganZhi === currentMonthGz);
  activeMonthIdx.value = mIdx >= 0 ? mIdx : 0;
}

function calculate(record = true) {
  errorMsg.value = '';
  try {
    const dayDivide = lateCurrent.value ? 'current' : 'forward';
    let c: IFunctionalAstrolabe;
    if (mode.value === 'solar') {
      if (!solarDate.value) throw new Error(tr('请选择公历日期。', 'Please select a Gregorian birth date.'));
      const hr = parseInt((solarTime.value || '12:00').split(':')[0] || '12', 10);
      c = bazi.withOptions({
        type: 'solar',
        dateStr: `${solarDate.value} ${solarTime.value || '12:00'}:00`,
        timeIndex: hourToTimeIndex(Number.isFinite(hr) ? hr : 12),
        gender: gender.value,
        language: 'zh-CN',
        longitude: tstEnabled.value ? longitude.value : undefined,
        config: {
          dayDivide,
          trueSolarTime: tstEnabled.value,
          ...(tstEnabled.value ? { longitude: longitude.value } : {}),
        },
      });
    } else if (mode.value === 'lunar') {
      c = bazi.withOptions({
        type: 'lunar',
        dateStr: `${lunarYear.value}-${lunarMonth.value}-${lunarDay.value}`,
        timeIndex: lunarHour.value,
        gender: gender.value,
        isLeapMonth: lunarLeap.value,
        language: 'zh-CN',
        longitude: tstEnabled.value ? longitude.value : undefined,
        config: {
          dayDivide,
          trueSolarTime: tstEnabled.value,
          ...(tstEnabled.value ? { longitude: longitude.value } : {}),
        },
      });
    } else {
      const py = pillarYear.value.trim();
      const pm = pillarMonth.value.trim();
      const pd = pillarDay.value.trim();
      const ph = pillarHour.value.trim();
      if ([py, pm, pd, ph].some((v) => v.length !== 2)) {
        errorMsg.value = tr(
          '请选择完整的四柱干支（年、月、日、时每柱各需 1 干 1 支）。',
          'Please select a complete Stem and Branch for all four pillars.',
        );
        return;
      }
      c = bazi.byPillars({
        year: py,
        month: pm,
        day: pd,
        hour: ph,
        gender: gender.value,
        language: 'zh-CN',
      });
    }

    chart.value = c;
    prefetchClassicalData();
    if (mode.value !== 'pillars') {
      try {
        decadals.value = c.decadalList(10);
        snapToToday(c);
      } catch {
        decadals.value = [];
        solarMonths.value = [];
      }
    } else {
      decadals.value = [];
      solarMonths.value = [];
      showTaiMingShen.value = true;
    }

    const q = buildQuery();
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
    if (record) {
      const label =
        mode.value === 'solar' ? c.solarDate : mode.value === 'lunar' ? c.lunarDate : tr('四柱直排', 'Four Pillars');
      saveHistory(label, c.chineseDate, q);
    }
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : tr('排盘参数有误。', 'Invalid chart parameters.');
  }
}

function selectDayun(idx: number) {
  if (!chart.value) return;
  activeDecadalIdx.value = idx;
  const dec = decadals.value[idx];
  activeYear.value = dec?.yearlyList[0]?.year ?? activeYear.value;
  if (activeYear.value) {
    solarMonths.value = computeSolarTermMonths(chart.value, activeYear.value);
  }
}

function selectYear(year: number, dyIdx?: number) {
  if (!chart.value) return;
  if (dyIdx !== undefined) activeDecadalIdx.value = dyIdx;
  activeYear.value = year;
  solarMonths.value = computeSolarTermMonths(chart.value, year);
}

const natalCols = computed<MatrixColumn[]>(() =>
  chart.value ? natalToColumn(chart.value, gender.value) : [],
);

const auxCols = computed<MatrixColumn[]>(() => {
  const c = chart.value;
  if (!c) return [];
  if (showTaiMingShen.value || mode.value === 'pillars' || !decadals.value.length) {
    return [
      buildColumnFromGanZhi(c, '身宫', 'shenGong', c.shenGong.ganZhi),
      buildColumnFromGanZhi(c, '命宫', 'mingGong', c.mingGong.ganZhi),
      buildColumnFromGanZhi(c, '胎元', 'taiYuan', c.taiYuan.ganZhi),
    ];
  }
  const dec = decadals.value[activeDecadalIdx.value];
  const yrObj = dec?.yearlyList.find((y) => y.year === activeYear.value);
  const monObj = solarMonths.value[activeMonthIdx.value];
  const cols: MatrixColumn[] = [];
  if (monObj && (!isMobile.value || showMonthColOnMobile.value)) {
    cols.push(monObj.column);
  }
  if (yrObj) cols.push(buildColumnFromGanZhi(c, '流年', 'yearly', yrObj.ganZhi));
  if (dec) cols.push(buildColumnFromGanZhi(c, '大运', 'decadal', dec.ganZhi));
  return cols;
});

const proCols = computed<MatrixColumn[]>(() => [...auxCols.value, ...natalCols.value]);

const activeHoroscope = computed(() => {
  if (!chart.value || mode.value === 'pillars') return null;
  const yr = activeYear.value ?? getCurrentBaziYear();
  try {
    return chart.value.horoscope(`${yr}-06-15`);
  } catch {
    return null;
  }
});

const activeAge = computed(() => {
  if (!chart.value || !activeYear.value) return '';
  return activeYear.value - parseInt(chart.value.rawDates.solarDate.slice(0, 4), 10) + 1;
});

const currentYearRows = computed(() => {
  const c = chart.value;
  const dec = decadals.value[activeDecadalIdx.value];
  if (!c || !dec) return [];
  const dmKey = c.rawDates.chineseDate.daily[0];
  return dec.yearlyList.map((y) => {
    const yh = c.horoscope(`${y.year}-06-15`);
    return {
      ...y,
      stemEl: EL_SHORT[heavenlyStems[yh.yearly.stemKey].fiveElement],
      branchEl: EL_SHORT[earthlyBranches[yh.yearly.branchKey].fiveElement],
      stemGodShort: shortTenGod(y.tenGod),
      branchGodShort: computeBranchMainGodShort(dmKey, yh.yearly.branchKey),
      xiaoYun: yh.agePillar.ganZhi,
      hasAlert: yh.isSuiYunBingLin() || yh.isTianKeDiChong(),
    };
  });
});

const seasonPhases = computed(() =>
  chart.value ? computeSeasonalPhases(chart.value.pillars.month.branchKey) : [],
);

const geju = computed<GejuAnalysis | null>(() =>
  chart.value && chart.value.pillarList.length === 4 ? bazi.analyzeGeju(chart.value) : null,
);

const showGejuCatalog = ref(false);

const GEJU_NOTES_KEY = 'xx_geju_custom_notes_v1';
const customGejuNotes = ref<Record<string, string>>({});
const editingGejuNote = ref(false);
const gejuNoteDraft = ref('');

const gejuChartKey = computed(() =>
  chart.value && chart.value.pillarList.length === 4
    ? chart.value.pillarList.map((p) => `${p.stemKey}_${p.branchKey}`).join('-')
    : '',
);

const activeCustomGejuNote = computed(() =>
  gejuChartKey.value ? customGejuNotes.value[gejuChartKey.value] ?? '' : '',
);

function loadCustomGejuNotes() {
  try {
    const raw = localStorage.getItem(GEJU_NOTES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') customGejuNotes.value = parsed;
    }
  } catch {
    // ignore storage errors
  }
}

function startEditGejuNote() {
  gejuNoteDraft.value = activeCustomGejuNote.value || (geju.value ? geju.value.commentary.body : '');
  editingGejuNote.value = true;
}

function saveCustomGejuNote() {
  if (!gejuChartKey.value) return;
  const txt = gejuNoteDraft.value.trim();
  const next = { ...customGejuNotes.value };
  if (txt) next[gejuChartKey.value] = txt;
  else delete next[gejuChartKey.value];
  customGejuNotes.value = next;
  editingGejuNote.value = false;
  try {
    localStorage.setItem(GEJU_NOTES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function clearCustomGejuNote() {
  if (!gejuChartKey.value) return;
  const next = { ...customGejuNotes.value };
  delete next[gejuChartKey.value];
  customGejuNotes.value = next;
  editingGejuNote.value = false;
  try {
    localStorage.setItem(GEJU_NOTES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

onMounted(() => {
  loadCustomGejuNotes();
});

const INNER_18_CATALOG: ReadonlyArray<{ id: string; zh: string; en: string; matchIds: string[] }> = [
  { id: 'i01', zh: '正官格（杂气财官）', en: 'Direct Officer', matchIds: ['zhengguan'] },
  { id: 'i02', zh: '月上偏官格', en: 'Monthly Killings', matchIds: ['qisha'] },
  { id: 'i03', zh: '时上偏财格', en: 'Hour Indirect Wealth', matchIds: ['in_shishang_piancai'] },
  { id: 'i04', zh: '时上一位贵格', en: 'Hour Single Noble', matchIds: ['in_shishang_yiweigui'] },
  { id: 'i05', zh: '飞天禄马格', en: 'Flying Heaven Lu-Ma', matchIds: ['in_feitian_luma'] },
  { id: 'i06', zh: '倒冲格', en: 'Inverted Clash', matchIds: ['in_daochong'] },
  { id: 'i07', zh: '六乙鼠贵格', en: 'Six-Yi Rat Nobility', matchIds: ['in_liuyi_shugui'] },
  { id: 'i08', zh: '合禄格', en: 'Combined Prosperity', matchIds: ['in_helu'] },
  { id: 'i09', zh: '子遥巳格', en: 'Zi Beckoning Si', matchIds: ['in_zi_yaosi'] },
  { id: 'i10', zh: '丑遥巳格', en: 'Chou Beckoning Si', matchIds: ['in_chou_yaosi'] },
  { id: 'i11', zh: '壬骑龙背格', en: 'Ren Riding Dragon', matchIds: ['in_renqi_longbei'] },
  { id: 'i12', zh: '井栏叉格', en: 'Well-Railing Fork', matchIds: ['in_jinglancha'] },
  { id: 'i13', zh: '归禄格', en: 'Return to Prosperity', matchIds: ['in_guilu'] },
  { id: 'i14', zh: '六阴朝阳格', en: 'Six Yin Facing Sun', matchIds: ['in_liuyin_chaoyang'] },
  { id: 'i15', zh: '刑合格', en: 'Punish-Combine', matchIds: ['in_xinghe'] },
  { id: 'i16', zh: '拱禄格', en: 'Arching Prosperity', matchIds: ['in_gonglu'] },
  { id: 'i17', zh: '拱贵格', en: 'Arching Nobility', matchIds: ['in_gonggui'] },
  { id: 'i18', zh: '印绶格（杂气印绶）', en: 'Resource / Seal', matchIds: ['zhengyin', 'pianyin'] },
];

const OUTER_18_CATALOG: ReadonlyArray<{ id: string; zh: string; en: string; matchIds: string[] }> = [
  { id: 'o01', zh: '六壬趋艮格', en: 'Six Ren → Gen', matchIds: ['out_liuren_qugen'] },
  { id: 'o02', zh: '六甲趋乾格', en: 'Six Jia → Qian', matchIds: ['out_liujia_quqian'] },
  { id: 'o03', zh: '勾陈得位格', en: 'Gouchen Seated', matchIds: ['out_gouchen_dewei'] },
  { id: 'o04', zh: '玄武当权格', en: 'Xuanwu in Power', matchIds: ['out_xuanwu_dangquan'] },
  { id: 'o05', zh: '炎上格', en: 'Blazing Upward', matchIds: ['yanshang'] },
  { id: 'o06', zh: '润下格', en: 'Moistening Down', matchIds: ['runxia'] },
  { id: 'o07', zh: '从革格', en: 'Follow & Reform', matchIds: ['congge'] },
  { id: 'o08', zh: '稼穑格', en: 'Sowing & Reaping', matchIds: ['jiase'] },
  { id: 'o09', zh: '曲直格', en: 'Bent & Straight', matchIds: ['quzhi'] },
  { id: 'o10', zh: '日德秀气（福德）', en: 'Day/Blessed Virtue', matchIds: ['out_ride', 'out_fude_xiuqi'] },
  { id: 'o11', zh: '弃命从财/从杀', en: 'Abandon-Self Follow', matchIds: ['cong_cai', 'cong_sha', 'cong_guan'] },
  { id: 'o12', zh: '伤官格', en: 'Hurting Officer', matchIds: ['shangguan'] },
  { id: 'o13', zh: '岁德扶财/扶杀', en: 'Year Virtue Support', matchIds: ['out_suide_fucai', 'out_suide_fusha'] },
  { id: 'o14', zh: '夹丘格（拱财）', en: 'Flanking Hill', matchIds: ['out_jiaqiu'] },
  { id: 'o15', zh: '两干不杂格', en: 'Two Stems Unmixed', matchIds: ['out_lianggan_buza'] },
  { id: 'o16', zh: '五行俱足格', en: 'Five Phases Full', matchIds: ['out_wuxing_juzu'] },
  { id: 'o17', zh: '支辰一字格', en: 'Uniform Branches', matchIds: ['out_zhichen_yizi'] },
  { id: 'o18', zh: '天元一气格', en: 'Uniform Stems', matchIds: ['out_tianyuan_yiqi'] },
];

const matchedGejuIds = computed<Set<string>>(() => {
  const g = geju.value;
  if (!g) return new Set();
  const s = new Set<string>([g.primary.id]);
  if (g.secondary) s.add(g.secondary.id);
  g.inner18.forEach((x) => s.add(x.id));
  g.outer18.forEach((x) => s.add(x.id));
  return s;
});

const gejuExtraList = computed(() => {
  const g = geju.value;
  if (!g) return [];
  return [...g.inner18, ...g.outer18];
});

const natalLayers = computed(() =>
  chart.value
    ? splitInteractionsByLayer(chart.value.interactions)
    : { stems: [], branches: [], pillars: [] },
);

const transitLayers = computed(() => {
  if (!chart.value || mode.value === 'pillars' || showTaiMingShen.value || !decadals.value.length) {
    return null;
  }
  return splitInteractionsByLayer(computeTransitInteractions(chart.value, auxCols.value));
});

const wxBars = computed(() => {
  const c = chart.value;
  if (!c) return [];
  const dmKey = c.rawDates.chineseDate.daily[0];
  const hidden = computeHiddenIncludedCounts(c);
  const vals = ELEMENT_ORDER.map((el) => {
    if (wxMode.value === 'surface') return c.fiveElements.counts[el];
    if (wxMode.value === 'hidden') return hidden[el];
    return c.fiveElements.scores[el];
  });
  const maxVal = Math.max(wxMode.value === 'score' ? 30 : 4, ...vals);
  return ELEMENT_ORDER.map((el, i) => ({
    el,
    label: isEn.value ? fmtElShort(el, true) : EL_LABEL[el],
    valStr: wxMode.value === 'score' ? `${vals[i].toFixed(1)}%` : isEn.value ? `${vals[i]}` : `${vals[i]}个`,
    pct: `${Math.min(100, (vals[i] / maxVal) * 100).toFixed(1)}%`,
    godCat: fmtGodCat(computeTenGodElementLabel(dmKey, el), isEn.value),
  }));
});

const groupedShenSha = computed(() => {
  const natalMap = new Map<string, string>();
  natalCols.value.forEach((c) => c.shenSha.forEach((s) => natalMap.set(s.name, s.category)));
  const auxMap = new Map<string, string>();
  auxCols.value.forEach((c) => c.shenSha.forEach((s) => auxMap.set(s.name, s.category)));
  return {
    natal: Array.from(natalMap.entries()),
    aux: Array.from(auxMap.entries()),
  };
});

const allChartShenSha = computed<string[]>(() => {
  const set = new Set<string>();
  natalCols.value.forEach((c) => c.shenSha.forEach((s) => set.add(s.name)));
  auxCols.value.forEach((c) => c.shenSha.forEach((s) => set.add(s.name)));
  return Array.from(set);
});

const allChartNaYin = computed<string[]>(() => {
  const set = new Set<string>();
  natalCols.value.forEach((c) => {
    if (c.naYin) set.add(c.naYin);
  });
  auxCols.value.forEach((c) => {
    if (c.naYin) set.add(c.naYin);
  });
  return Array.from(set);
});

const activeRef = ref<BaziTermReference | null>(null);
const activeRefContext = ref('');
const activeRefInsight = ref<RefChartInsight | null>(null);
const activeRefExtra = ref<ExtraClassicNote | null>(null);

function computeInsightForCol(
  kind: 'tenGod' | 'shenSha' | 'changSheng' | 'naYin',
  termKey: string,
  col?: MatrixColumn,
  subRole?: '星运' | '自坐' | '藏干' | '透干',
  hiddenStem?: string,
): RefChartInsight | null {
  if (!chart.value || !col) return null;
  try {
    return buildRefChartInsight({
      chart: chart.value,
      geju: geju.value,
      natalCols: natalCols.value,
      auxCols: auxCols.value,
      col,
      kind,
      termKey,
      subRole,
      hiddenStem,
      isEn: isEn.value,
    });
  } catch {
    return null;
  }
}

function openTenGod(
  name: string,
  colLabel?: string,
  ganZhi?: string,
  col?: MatrixColumn,
  subRole?: '藏干' | '透干',
  hiddenStem?: string,
) {
  const found = lookupTenGodRef(name);
  if (!found) return;
  activeRef.value = found;
  activeRefExtra.value = null;
  const lbl = colLabel ? (isEn.value ? fmtPillarLabel(colLabel, true) : colLabel) : '';
  activeRefContext.value = lbl ? `${lbl}${ganZhi ? ` · ${ganZhi}` : ''}` : '';
  activeRefInsight.value = computeInsightForCol('tenGod', found.key, col, subRole, hiddenStem);
}

function openShenSha(name: string, colLabel?: string, ganZhi?: string, col?: MatrixColumn) {
  const found = lookupShenShaRef(name);
  if (!found) return;
  activeRef.value = found;
  activeRefExtra.value = null;
  const lbl = colLabel ? (isEn.value ? fmtPillarLabel(colLabel, true) : colLabel) : '';
  activeRefContext.value = lbl ? `${lbl}${ganZhi ? ` · ${ganZhi}` : ''}` : '';
  const targetCol =
    col ??
    [...auxCols.value, ...natalCols.value].find((c) => c.shenSha.some((s) => s.name === name));
  activeRefInsight.value = computeInsightForCol('shenSha', found.key, targetCol);
}

function openChangSheng(
  stage: string,
  roleLabel: '星运' | '自坐' | '',
  colLabel?: string,
  ganZhi?: string,
  col?: MatrixColumn,
) {
  const found = lookupChangShengRef(stage);
  if (!found) return;
  activeRef.value = found;
  activeRefExtra.value = null;
  const rLbl =
    roleLabel === '星运' ? tr('星运', 'Stage') : roleLabel === '自坐' ? tr('自坐', 'Self') : '';
  const cLbl = colLabel ? (isEn.value ? fmtPillarLabel(colLabel, true) : colLabel) : '';
  const parts = [cLbl && rLbl ? (isEn.value ? `${cLbl} ${rLbl}` : `${cLbl}${rLbl}`) : cLbl || rLbl, ganZhi].filter(Boolean);
  activeRefContext.value = parts.join(' · ');
  activeRefInsight.value = computeInsightForCol(
    'changSheng',
    found.key,
    col,
    roleLabel === '星运' || roleLabel === '自坐' ? roleLabel : undefined,
  );
}

async function openNaYin(nayinName: string, colLabel?: string, ganZhi?: string, col?: MatrixColumn) {
  const found = lookupNaYinRef(nayinName);
  if (!found) return;
  activeRef.value = found;
  const cLbl = colLabel ? (isEn.value ? fmtPillarLabel(colLabel, true) : colLabel) : '';
  activeRefContext.value = cLbl
    ? `${cLbl}${isEn.value ? ' NaYin' : '纳音'}${ganZhi ? ` · ${ganZhi}` : ''}`
    : ganZhi || '';
  activeRefInsight.value = computeInsightForCol('naYin', found.key, col);
  activeRefExtra.value = null;

  if (ganZhi && ganZhi.length === 2) {
    await ensurePillarClassicsLoaded();
    const note = nayin60Map.value[ganZhi];
    if (note && activeRef.value?.key === found.key) {
      activeRefExtra.value = {
        title: `《三命通会 · 释六十甲子性质吉凶》· ${ganZhi} ${nayinName}`,
        text: note,
        href: nayin60Href.value,
        linkLabel: tr('六十甲子全文 ↗', '60 JiaZi Source (ZH) ↗'),
      };
    }
  }
}

function onSelectQuickRef(term: BaziTermReference) {
  activeRef.value = term;
  activeRefContext.value = '';
  activeRefInsight.value = null;
  activeRefExtra.value = null;
}

function onApplyClassicalPillars(p: { y: string; m: string; d: string; h: string; label?: string }) {
  mode.value = 'pillars';
  pillarYear.value = p.y;
  pillarMonth.value = p.m;
  pillarDay.value = p.d;
  pillarHour.value = p.h;
  calculate(true);
  viewTab.value = 'pro';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  showToast(
    isEn.value
      ? `Loaded ${p.label || 'classical case'}: ${p.y} ${p.m} ${p.d} ${p.h}`
      : `已载入${p.label || '古籍命例'}：${p.y} ${p.m} ${p.d} ${p.h}`,
  );
}

const infoKvPairs = computed<Array<[string, string]>>(() => {
  const c = chart.value;
  if (!c) return [];
  const hs = activeHoroscope.value;
  const direct = tr('四柱直排', 'Four Pillars');
  const g = geju.value;
  const gejuExtrasStr = g
    ? [...g.inner18, ...g.outer18].map((x) => (isEn.value ? x.nameEn : x.name)).join(isEn.value ? ', ' : '、')
    : '';
  return [
    [tr('命造', 'Chart Type'), `${fmtBaziTerm(c.yinYang, isEn.value)} (${fmtBaziTerm(c.gender, isEn.value)})`],
    [
      tr('日主属性', 'Day Master'),
      `${c.dayMaster} (${fmtBaziTerm(c.dayMasterYinYang, isEn.value)} ${fmtBaziTerm(c.dayMasterElement, isEn.value)})`,
    ],
    ...(g
      ? [
          [
            tr('子平主格', 'Primary Structure'),
            `${isEn.value ? g.primary.nameEn : g.primary.name}${g.secondary ? (isEn.value ? ` (Sec: ${g.secondary.nameEn})` : ` · 兼${g.secondary.name}`) : ''}`,
          ] as [string, string],
          [
            tr('正外十八格参照', 'Inner/Outer 18 Match'),
            gejuExtrasStr ||
              (g.primary.classicalTag
                ? isEn.value
                  ? `Primary in ${g.primary.classicalTagEn}`
                  : `主格即属${g.primary.classicalTag}`
                : tr('无其余古法杂格', 'None beyond primary')),
          ] as [string, string],
        ]
      : []),
    [tr('农历', 'Lunar Date'), mode.value !== 'pillars' ? `${c.lunarDate} ${isEn.value ? fmtBaziTerm(c.time, true) : c.time}` : direct],
    [tr('阳历', 'Solar Date'), mode.value !== 'pillars' ? c.rawDates.solarDateTime.slice(0, 16) : direct],
    [tr('真太阳时', 'True Solar Time'), mode.value !== 'pillars' ? c.trueSolarDate.slice(0, 16) : '—'],
    [
      tr('生肖 / 星座', 'Zodiac / Sign'),
      mode.value !== 'pillars'
        ? `${fmtBaziTerm(c.zodiac, isEn.value)} / ${fmtBaziTerm(c.sign, isEn.value)}`
        : '—',
    ],
    [tr('出生节气', 'Solar Term Offset'), mode.value !== 'pillars' ? formatSolarTermDistance(c, isEn.value) : '—'],
    [
      tr('节气时刻', 'JieQi Window'),
      mode.value !== 'pillars'
        ? `${fmtJieShort(c.solarTerms.prevJie, isEn.value)} ${c.solarTerms.prevJieDate.slice(5, 16)} · ${fmtJieShort(c.solarTerms.nextJie, isEn.value)} ${c.solarTerms.nextJieDate.slice(5, 16)}`
        : '—',
    ],
    [tr('胎元', 'Conception Palace (胎元)'), `${c.taiYuan.ganZhi} (${fmtBaziTermBi(c.taiYuan.naYin, isEn.value)})`],
    [tr('胎息', 'Fetal Breath (胎息)'), `${c.taiXi.ganZhi} (${fmtBaziTermBi(c.taiXi.naYin, isEn.value)})`],
    [tr('命宫', 'Life Palace (命宫)'), `${c.mingGong.ganZhi} (${fmtBaziTermBi(c.mingGong.naYin, isEn.value)})`],
    [tr('身宫', 'Body Palace (身宫)'), `${c.shenGong.ganZhi} (${fmtBaziTermBi(c.shenGong.naYin, isEn.value)})`],
    [tr('空亡（年/日）', 'Void (Year / Day)'), `${c.kongWang.year.join('')} · ${c.kongWang.day.join('')}`],
    [
      tr('起运交脱', 'Luck Start'),
      hs
        ? isEn.value
          ? `${hs.startYun.years}y ${hs.startYun.months}m ${hs.startYun.days}d (${hs.startYun.startSolarDate.slice(0, 10)})`
          : `${hs.startYun.years}年${hs.startYun.months}月${hs.startYun.days}天（${hs.startYun.startSolarDate.slice(0, 10)}）`
        : '—',
    ],
  ];
});

const arcData = computed(() => {
  const c = chart.value;
  if (!c) {
    return {
      height: 128,
      textY: 60,
      subY: 73,
      arcs: [] as Array<{ d: string; stroke: string; dash?: string; mid: number; labelY: number; pillW: number; label: string }>,
    };
  }
  const idxMap: Record<string, number> = { year: 0, month: 1, day: 2, hour: 3 };
  const xs = [55, 165, 275, 385];
  const raw: Array<{ x1: number; x2: number; mid: number; isStem: boolean; tier: number; stroke: string; dash?: string; label: string }> = [];
  let stemCount = 0;
  let branchCount = 0;

  c.interactions.forEach((it) => {
    const indices = it.pillars.map((p) => idxMap[p]).filter((n): n is number => n !== undefined);
    if (indices.length < 2) return;
    const minI = Math.min(...indices);
    const maxI = Math.max(...indices);
    if (minI === maxI) return;
    const isStem = it.typeKey.startsWith('stem');
    const cls = classifyInteraction(it);
    const stroke = cls === 'is-combine' ? 'var(--wx-wood)' : cls === 'is-clash' ? 'var(--xx-seal)' : 'var(--xx-gold)';
    const x1 = xs[minI];
    const x2 = xs[maxI];
    raw.push({
      x1,
      x2,
      mid: (x1 + x2) / 2,
      isStem,
      tier: isStem ? stemCount++ : branchCount++,
      stroke,
      dash: cls === 'is-other' ? '4 3' : undefined,
      label: fmtInterTypeShort(it.typeKey, it.type, isEn.value),
    });
  });

  const stemRoom = stemCount > 0 ? 16 + (stemCount - 1) * 18 + 14 : 18;
  const branchRoom = branchCount > 0 ? 16 + (branchCount - 1) * 18 + 14 : 18;
  const yStemBase = stemRoom + 6;
  const textY = yStemBase + 13;
  const subY = textY + 13;
  const yBranchBase = subY + 7;
  const height = yBranchBase + branchRoom + 6;

  const arcs = raw.map((r) => {
    const yBase = r.isStem ? yStemBase : yBranchBase;
    const yApex = r.isStem ? yBase - (16 + r.tier * 18) : yBase + (16 + r.tier * 18);
    // For quadratic Bezier Q(mid, yCtrl), curve midpoint at t=0.5 is (yBase + yCtrl)/2 = yApex
    const yCtrl = 2 * yApex - yBase;
    return {
      d: `M${r.x1},${yBase} Q${r.mid},${yCtrl} ${r.x2},${yBase}`,
      stroke: r.stroke,
      dash: r.dash,
      mid: r.mid,
      labelY: yApex,
      pillW: Math.max(30, isEn.value ? r.label.length * 5.8 + 10 : r.label.length * 10 + 8),
      label: r.label,
    };
  });

  return { height, textY, subY, arcs };
});

function interClass(it: Interaction): string {
  const t = it.typeKey;
  if (
    t === 'stemCombine' ||
    t === 'branchSixCombine' ||
    t === 'branchThreeCombine' ||
    t === 'branchHalfCombine' ||
    t === 'branchThreeMeet'
  ) {
    return 'is-combine';
  }
  if (t === 'stemClash' || t === 'branchClash' || t === 'tianKeDiChong') {
    return 'is-clash';
  }
  return 'is-other';
}

function classifyInteraction(it: Interaction): 'is-combine' | 'is-clash' | 'is-other' {
  return interClass(it) as 'is-combine' | 'is-clash' | 'is-other';
}

function stemElClass(stemKey: MatrixColumn['stemKey']): string {
  return `wx-${EL_SHORT[heavenlyStems[stemKey].fiveElement]}`;
}

function branchElClass(branchKey: MatrixColumn['branchKey']): string {
  return `wx-${EL_SHORT[earthlyBranches[branchKey].fiveElement]}`;
}

function dayunBranchGod(branchKey: DecadalHoroscopeItem['branchKey']): string {
  if (!chart.value) return '';
  return computeBranchMainGodShort(chart.value.rawDates.chineseDate.daily[0], branchKey);
}

function onSubmit() {
  calculate(true);
  if (!errorMsg.value) {
    showForm.value = false;
  }
}

function onUseSolarFromPillars(payload: { date: string; time: string; lateCurrent: boolean }) {
  mode.value = 'solar';
  solarDate.value = payload.date;
  solarTime.value = payload.time;
  const hr = parseInt(payload.time.split(':')[0] || '12', 10);
  if (Number.isFinite(hr)) solarShichen.value = hourToTimeIndex(hr);
  lateCurrent.value = payload.lateCurrent;
  tstEnabled.value = false;
  showTaiMingShen.value = false;
  calculate(true);
  if (!errorMsg.value) {
    showForm.value = false;
    showToast(tr('已切为公历排盘，可查看完整大运与流年', 'Switched to Solar chart with full Luck Pillars & Annuals'));
  }
}

function onNow() {
  mode.value = 'solar';
  showTaiMingShen.value = false;
  setDefaultsToNow();
  calculate(true);
  showForm.value = false;
  showToast(tr('已切换至即时排盘', 'Switched to current time'));
}

function loadMyProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.solarDate && saved.time) {
      mode.value = 'solar';
      solarDate.value = saved.solarDate;
      solarTime.value = saved.time;
      const hr = parseInt((saved.time || '12:00').split(':')[0] || '12', 10);
      if (Number.isFinite(hr)) solarShichen.value = hourToTimeIndex(hr);
      gender.value = saved.gender === 'female' ? 'female' : 'male';
      tstEnabled.value = Boolean(saved.tstEnabled);
      if (typeof saved.longitude === 'number') longitude.value = saved.longitude;
      if (chart.value) {
        calculate(false);
        showForm.value = false;
      } else {
        showToast(tr('已载入我的档案，点击「确认排盘」即可起盘', 'Profile loaded — click Cast Chart'));
      }
    }
  } catch {
    // ignore
  }
}

function resetChart() {
  chart.value = null;
  decadals.value = [];
  solarMonths.value = [];
  errorMsg.value = '';
  showForm.value = true;
  window.history.replaceState(null, '', window.location.pathname);
}

function onSaveProfile() {
  if (mode.value === 'pillars' || !chart.value) {
    showToast(tr('四柱直排无出生日期，请用公历或农历', 'Four-Pillar mode has no birth date; use Solar or Lunar'));
    return;
  }
  const sDate = mode.value === 'solar' ? solarDate.value : chart.value.rawDates.solarDate;
  const sTime =
    mode.value === 'solar' ? solarTime.value || '12:00' : chart.value.rawDates.solarDateTime.slice(11, 16);
  localStorage.setItem(
    PROFILE_KEY,
    JSON.stringify({
      solarDate: sDate,
      time: sTime,
      gender: gender.value,
      tstEnabled: tstEnabled.value,
      longitude: longitude.value,
    }),
  );
  hasSavedProfile.value = true;
  showToast(tr('已设为我的命造档案', 'Saved as default profile'));
}

async function onCopyAi() {
  const c = chart.value;
  if (!c) return;
  const lines = isEn.value
    ? [
        'Please analyze the following BaZi (Four Pillars) chart from a traditional ZiPing perspective (for cultural & historical study only):',
        '',
        `- Chart: ${fmtBaziTerm(c.yinYang, true)} (${fmtBaziTerm(c.gender, true)})`,
        ...(mode.value !== 'pillars'
          ? [
              `- Solar: ${c.rawDates.solarDateTime.slice(0, 16)} (True Solar: ${c.trueSolarDate.slice(0, 16)})`,
              `- Lunar: ${c.lunarDate} ${fmtBaziTerm(c.time, true)} (${formatSolarTermDistance(c, true)})`,
            ]
          : []),
        `- Four Pillars: ${c.chineseDate}`,
        `- Day Master: ${c.dayMaster} (${fmtBaziTerm(c.dayMasterYinYang, true)} ${fmtBaziTerm(c.dayMasterElement, true)})`,
        `- Ten Gods: ${c.pillarList.map((p) => `${fmtPillarLabel(p.name, true)}: ${fmtBaziTermBi(p.tenGod, true)}`).join(' / ')}`,
        `- Hidden Stems: ${c.pillarList.map((p) => `${p.earthlyBranch}(${p.hiddenStems.map((h) => `${h.heavenlyStem}:${fmtBaziTerm(h.tenGod, true)} ${Math.round(h.weight)}%`).join(', ')})`).join('; ')}`,
        `- Three Palaces: Conception ${c.taiYuan.ganZhi} / Life ${c.mingGong.ganZhi} / Body ${c.shenGong.ganZhi}`,
        `- Five Elements: Wood ${c.fiveElements.scores.wood.toFixed(1)}% Fire ${c.fiveElements.scores.fire.toFixed(1)}% Earth ${c.fiveElements.scores.earth.toFixed(1)}% Metal ${c.fiveElements.scores.metal.toFixed(1)}% Water ${c.fiveElements.scores.water.toFixed(1)}%`,
        `- Strength & Favorable: ${fmtBaziTermBi(c.fiveElements.strength, true)}, Favorable: ${c.fiveElements.favorableElements.map((e) => fmtBaziTerm(e, true)).join(', ') || 'Balanced'}`,
        ...(geju.value
          ? [
              `- Structure (Geju): ${geju.value.primary.nameEn}${geju.value.secondary ? ` / ${geju.value.secondary.nameEn}` : ''}${gejuExtraList.value.length ? ` | Inner/Outer 18: ${gejuExtraList.value.map((x) => x.nameEn).join(', ')}` : ''}`,
            ]
          : []),
        `- Natal Interactions: ${c.interactions.map((i) => fmtInteractionDesc(i.description, true)).join('; ') || 'None'}`,
      ]
    : [
        '请以传统子平命理视角，理性、系统地分析以下八字命盘（仅供文化研究参考）：',
        '',
        `- 命造：${c.yinYang}（${c.gender}）`,
        ...(mode.value !== 'pillars'
          ? [
              `- 阳历：${c.rawDates.solarDateTime.slice(0, 16)}（真太阳时：${c.trueSolarDate.slice(0, 16)}）`,
              `- 阴历：${c.lunarDate} ${c.time}（${formatSolarTermDistance(c)}）`,
            ]
          : []),
        `- 四柱：${c.chineseDate}`,
        `- 日主：${c.dayMaster}（${c.dayMasterYinYang}${c.dayMasterElement}）`,
        `- 十神：${c.pillarList.map((p) => `${p.name}「${p.tenGod}」`).join(' / ')}`,
        `- 藏干：${c.pillarList.map((p) => `${p.earthlyBranch}(${p.hiddenStems.map((h) => `${h.heavenlyStem}:${h.tenGod} ${Math.round(h.weight)}%`).join(', ')})`).join('；')}`,
        `- 三垣：胎元 ${c.taiYuan.ganZhi} / 命宫 ${c.mingGong.ganZhi} / 身宫 ${c.shenGong.ganZhi}`,
        `- 五行权重：木${c.fiveElements.scores.wood.toFixed(1)}% 火${c.fiveElements.scores.fire.toFixed(1)}% 土${c.fiveElements.scores.earth.toFixed(1)}% 金${c.fiveElements.scores.metal.toFixed(1)}% 水${c.fiveElements.scores.water.toFixed(1)}%`,
        `- 旺衰与喜用：${c.fiveElements.strength}，喜用参考：${c.fiveElements.favorableElements.join('、') || '中和'}`,
        ...(geju.value
          ? [
              `- 子平格局：${geju.value.primary.name}${geju.value.secondary ? `（兼${geju.value.secondary.name}）` : ''}${gejuExtraList.value.length ? `；兼合正外十八格：${gejuExtraList.value.map((x) => x.name).join('、')}` : ''}`,
            ]
          : []),
        `- 原局留意：${c.interactions.map((i) => i.description).join('；') || '无显著作用'}`,
      ];
  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    showToast(tr('已复制 AI 指令', 'AI prompt copied'));
  } catch {
    showToast(tr('无法访问剪贴板', 'Clipboard unavailable'));
  }
}

async function onCopyText() {
  const c = chart.value;
  if (!c) return;
  const g = geju.value;
  const gejuLineEn = g
    ? `\nStructure: ${g.primary.nameEn}${g.secondary ? ` / ${g.secondary.nameEn}` : ''}${gejuExtraList.value.length ? ` · ${gejuExtraList.value.map((x) => x.nameEn).join(', ')}` : ''}`
    : '';
  const gejuLineZh = g
    ? `\n格局：${g.primary.name}${g.secondary ? `（兼${g.secondary.name}）` : ''}${gejuExtraList.value.length ? ` · ${gejuExtraList.value.map((x) => x.name).join('、')}` : ''}`
    : '';
  const txt = isEn.value
    ? `[XuanXue Guide · BaZi Chart]\n${fmtBaziTerm(c.yinYang, true)} · ${c.chineseDate}${gejuLineEn}\nTen Gods: ${c.pillarList.map((p) => fmtBaziTerm(p.tenGod, true)).join('  ')}\nNaYin: ${c.pillarList.map((p) => fmtBaziTerm(p.naYin, true)).join('  ')}\nThree Palaces: ${c.taiYuan.ganZhi} / ${c.mingGong.ganZhi} / ${c.shenGong.ganZhi}\n${window.location.href}`
    : `【玄学指南 · 八字命盘】\n${c.yinYang} · ${c.chineseDate}${gejuLineZh}\n十神：${c.pillarList.map((p) => p.tenGod).join('  ')}\n纳音：${c.pillarList.map((p) => p.naYin).join('  ')}\n三垣：${c.taiYuan.ganZhi} / ${c.mingGong.ganZhi} / ${c.shenGong.ganZhi}\n${window.location.href}`;
  try {
    await navigator.clipboard.writeText(txt);
    showToast(tr('已复制文本盘面', 'Chart text copied'));
  } catch {
    showToast(tr('无法访问剪贴板', 'Clipboard unavailable'));
  }
}

function scrollToGeju() {
  if (viewTab.value !== 'pro') {
    viewTab.value = 'pro';
  }
  window.setTimeout(() => {
    document.getElementById('pb-geju-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 40);
}

async function onShare() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showToast(tr('已复制分享链接', 'Share link copied'));
  } catch {
    showToast(tr('无法访问剪贴板', 'Clipboard unavailable'));
  }
}

function onExport() {
  if (!chart.value) return;
  exportChartAsPng(chart.value, isDark.value ? 'dark' : 'light');
  showToast(tr('已下载命盘图片', 'Chart PNG downloaded'));
}

function restoreHistory(item: HistoryEntry) {
  applyQuery(new URLSearchParams(item.query));
  calculate(false);
  showForm.value = false;
  showHistory.value = false;
}

let mobileMq: MediaQueryList | null = null;
function onMobileMediaChange(e: MediaQueryListEvent) {
  isMobile.value = e.matches;
}

onMounted(() => {
  mobileMq = window.matchMedia('(max-width: 640px)');
  isMobile.value = mobileMq.matches;
  if (isMobile.value) {
    ssGrouped.value = true;
  }
  mobileMq.addEventListener('change', onMobileMediaChange);

  loadHistory();
  try {
    hasSavedProfile.value = Boolean(localStorage.getItem(PROFILE_KEY));
  } catch {
    hasSavedProfile.value = false;
  }
  setDefaultsToNow();
  const params = new URLSearchParams(window.location.search);
  if (params.has('solar') || params.get('mode') === 'lunar' || params.get('mode') === 'pillars') {
    applyQuery(params);
    showForm.value = false;
    calculate(false);
  }
});

onBeforeUnmount(() => {
  mobileMq?.removeEventListener('change', onMobileMediaChange);
});
</script>

<template>
  <main class="pb-main">
    <section v-if="chart" class="pb-case-banner" :aria-label="tr('当前命盘信息', 'Current chart summary')">
      <div class="pb-case-left">
        <div class="pb-zodiac-crest" aria-hidden="true">
          {{ mode === 'pillars' ? chart.dayMaster : chart.zodiac }}
        </div>
        <div class="pb-case-meta">
          <div class="pb-case-title-row">
            <h1 class="pb-case-title">{{ chart.chineseDate }}</h1>
            <span class="pb-case-badge">
              {{ fmtBaziTerm(chart.yinYang, isEn) }} · {{ chart.dayMaster }}{{ isEn ? ` ${fmtBaziTerm(chart.dayMasterElement, true)}` : chart.dayMasterElement }}
            </span>
            <button v-if="geju" type="button" class="pb-case-badge is-gold" style="cursor:pointer" :title="tr('定位到子平格局与正外十八格详批', 'Jump to ZiPing Structure & Inner/Outer 18 panel')" @click="scrollToGeju">
              {{ tr('格局：', 'Geju: ') }}{{ isEn ? geju.primary.nameEn : geju.primary.name }}<template v-if="gejuExtraList.length"> · +{{ gejuExtraList.length }}</template>
            </button>
            <label v-if="mode !== 'pillars'" class="pb-switch-wrap">
              <input v-model="showTaiMingShen" type="checkbox" class="pb-switch-input" />
              <span>{{ tr('胎命身', '3 Palaces') }}</span>
            </label>
          </div>
          <div v-if="mode !== 'pillars'" class="pb-case-line">
            {{ tr('阴历：', 'Lunar: ') }}{{ chart.lunarDate }} {{ isEn ? fmtBaziTerm(chart.time, true) : chart.time }}<span class="pb-case-jie">（{{ fmtJieShort(chart.solarTerms.prevJie, isEn) }} → {{ fmtJieShort(chart.solarTerms.nextJie, isEn) }}）</span>
          </div>
          <div v-if="mode !== 'pillars'" class="pb-case-line">
            {{ tr('阳历：', 'Solar: ') }}{{ chart.rawDates.solarDateTime.slice(0, 16) }}
            <template v-if="tstEnabled"> · {{ tr('真太阳时：', 'True Solar: ') }}{{ chart.trueSolarDate.slice(0, 16) }}</template>
          </div>
          <div v-else class="pb-case-line">
            {{ tr('四柱直排 · 胎元', 'Four Pillars · Conception') }} {{ chart.taiYuan.ganZhi }} / {{ tr('命宫', 'Life') }} {{ chart.mingGong.ganZhi }} / {{ tr('身宫', 'Body') }} {{ chart.shenGong.ganZhi }}
          </div>
        </div>
      </div>

      <div class="pb-case-actions">
        <button type="button" class="pb-banner-btn" @click="showForm = !showForm">
          <span class="pb-lbl-full">{{ tr('编辑生辰', 'Edit Birth') }}</span>
          <span class="pb-lbl-short">{{ tr('编辑', 'Edit') }}</span>
        </button>
        <button type="button" class="pb-banner-btn is-white" @click="onCopyAi">
          <span class="pb-lbl-full">{{ tr('AI 指令', 'AI Prompt') }}</span>
          <span class="pb-lbl-short">AI</span>
        </button>
        <button type="button" class="pb-banner-btn" @click="resetChart">
          <span class="pb-lbl-full">{{ tr('清空', 'Clear') }}</span>
          <span class="pb-lbl-short">{{ tr('重排', 'Reset') }}</span>
        </button>
      </div>
    </section>

    <header v-else class="xt-header" style="margin-bottom:0.85rem">
      <div>
        <div class="xt-title-row">
          <span class="xt-seal">{{ tr('排盘', '八字') }}</span>
          <h1 class="xt-title">{{ tr('子平八字排盘', 'ZiPing BaZi Charting') }}</h1>
        </div>
        <p class="xt-subtitle">{{ tr('公历 / 农历 / 四柱直排与真太阳时校准', 'Solar, lunar, or direct Four-Pillar input with True Solar Time calibration') }}</p>
      </div>
      <div class="xt-header-links">
        <button v-if="hasSavedProfile" type="button" class="xt-btn" @click="loadMyProfile">{{ tr('带入我的档案', 'Load Profile') }}</button>
        <button type="button" class="xt-btn" @click="onNow">{{ tr('即时起盘 →', 'Cast Now →') }}</button>
        <button v-if="history.length" type="button" class="xt-btn" @click="showHistory = !showHistory">{{ tr('历史', 'History') }} ({{ history.length }})</button>
      </div>
    </header>

    <form v-if="showForm" class="pb-form-panel" novalidate @submit.prevent="onSubmit">
      <div class="pb-form-top">
        <div class="pb-field">
          <span class="pb-field-label">{{ tr('起盘方式', 'Input Mode') }}</span>
          <div class="pb-segmented" role="group">
            <button type="button" :aria-pressed="mode === 'solar'" @click="mode = 'solar'">{{ tr('公历', 'Solar') }}</button>
            <button type="button" :aria-pressed="mode === 'lunar'" @click="mode = 'lunar'">{{ tr('农历', 'Lunar') }}</button>
            <button type="button" :aria-pressed="mode === 'pillars'" @click="mode = 'pillars'">{{ tr('四柱', 'Pillars') }}</button>
          </div>
        </div>

        <div class="pb-field">
          <span class="pb-field-label">{{ tr('性别', 'Gender') }}</span>
          <div class="pb-segmented" role="group">
            <button type="button" :aria-pressed="gender === 'male'" @click="gender = 'male'">{{ tr('乾造', 'Male') }}</button>
            <button type="button" :aria-pressed="gender === 'female'" @click="gender = 'female'">{{ tr('坤造', 'Female') }}</button>
          </div>
        </div>

        <div v-if="mode === 'solar'" class="pb-mode-group">
          <div class="pb-field">
            <label for="pb-sd">{{ tr('公历日期', 'Date') }}</label>
            <input id="pb-sd" v-model="solarDate" type="date" class="pb-input" min="1901-01-01" max="2099-12-31" />
          </div>
          <div class="pb-field">
            <label for="pb-st">{{ tr('时间', 'Time') }}</label>
            <input id="pb-st" v-model="solarTime" type="time" class="pb-input" />
          </div>
          <div class="pb-field">
            <label for="pb-sc">{{ tr('时辰', 'Double-Hour') }}</label>
            <select id="pb-sc" v-model.number="solarShichen" class="pb-select" @change="onShichenChange">
              <option v-for="(l, i) in shichenOpts" :key="l" :value="i">{{ l }}</option>
            </select>
          </div>
        </div>

        <div v-else-if="mode === 'lunar'" class="pb-pillars-top-note">
          <span class="pb-pillars-preview">
            {{ tr(`农历 ${lunarYear} 年 ${lunarLeap ? '闰' : ''}${lunarMonth} 月 ${lunarDay} 日`, `Lunar ${lunarYear} · ${lunarLeap ? 'Leap ' : ''}M${lunarMonth} · D${lunarDay}`) }}
          </span>
          <span class="pb-pillars-sub">{{ tr('下拉选年月（自动识别闰月与大小月），实时换算对应公历', 'Select real lunar months (auto-handles leap & 29/30d months)') }}</span>
        </div>

        <div v-else class="pb-pillars-top-note">
          <span class="pb-pillars-preview">{{ pillarYear || '——' }} · {{ pillarMonth || '——' }} · {{ pillarDay || '——' }} · {{ pillarHour || '——' }}</span>
          <span class="pb-pillars-sub">{{ tr('点下方干支盘选取，支持五虎五鼠联动与公历反查', 'Tap tiles below to pick; auto-derives stems & matches solar dates') }}</span>
        </div>

        <button type="submit" class="pb-btn pb-btn-primary">{{ tr('确认排盘', 'Cast Chart') }}</button>
      </div>

      <div v-if="mode === 'lunar'" class="pb-lunar-panel">
        <LunarDateSelect
          v-model:year="lunarYear"
          v-model:month="lunarMonth"
          v-model:day="lunarDay"
          v-model:leap="lunarLeap"
          :is-en="isEn"
          id-prefix="pb"
        >
          <template #extra>
            <div class="pb-field">
              <label for="pb-lh">{{ tr('时辰', 'Double-Hour') }}</label>
              <select id="pb-lh" v-model.number="lunarHour" class="pb-select">
                <option v-for="(l, i) in shichenOpts" :key="l" :value="i">{{ l }}</option>
              </select>
            </div>
          </template>
        </LunarDateSelect>
      </div>

      <FourPillarPicker
        v-if="mode === 'pillars'"
        v-model:year="pillarYear"
        v-model:month="pillarMonth"
        v-model:day="pillarDay"
        v-model:hour="pillarHour"
        :is-en="isEn"
        @use-solar="onUseSolarFromPillars"
      />

      <div v-if="mode !== 'pillars'" class="pb-form-options">
        <div class="pb-option-cluster">
          <label class="pb-check-inline">
            <input v-model="tstEnabled" type="checkbox" />
            <span>{{ tr('真太阳时经度校准', 'True Solar Time (longitude)') }}</span>
          </label>
          <template v-if="tstEnabled">
            <select v-model="selectedCityLon" class="pb-select" style="height:1.95rem;font-size:0.8rem" @change="onCityChange">
              <option value="">{{ tr('常用城市', 'Preset City') }}</option>
              <optgroup v-for="g in cityGroups" :key="g.group" :label="g.group">
                <option v-for="c in g.items" :key="c.name" :value="String(c.longitude)">
                  {{ c.name }} ({{ c.longitude >= 0 ? `${c.longitude}°E` : `${Math.abs(c.longitude)}°W` }})
                </option>
              </optgroup>
            </select>
            <input v-model.number="longitude" type="number" class="pb-input" style="height:1.95rem;width:5.2rem;font-size:0.8rem" step="0.01" min="-180" max="180" />
          </template>
        </div>

        <label class="pb-check-inline">
          <input v-model="lateCurrent" type="checkbox" />
          <span>{{ tr('晚子时（23:00–23:59）按当日日柱计', 'Count Late Rat hour (23:00–23:59) as current day pillar') }}</span>
        </label>
      </div>

      <div v-if="errorMsg" class="pb-error" role="alert">{{ errorMsg }}</div>
    </form>

    <div v-if="chart" class="pb-subbar">
      <nav class="pb-view-tabs" :aria-label="tr('排盘视图', 'Chart views')">
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'pro'" @click="viewTab = 'pro'">
          <span class="pb-lbl-full">{{ tr('专业细盘', 'Pro Chart') }}</span>
          <span class="pb-lbl-short">{{ tr('专业', 'Pro') }}</span>
        </button>
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'basic'" @click="viewTab = 'basic'">
          <span class="pb-lbl-full">{{ tr('基本排盘', 'Basic') }}</span>
          <span class="pb-lbl-short">{{ tr('基本', 'Basic') }}</span>
        </button>
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'cases'" @click="viewTab = 'cases'">
          <span class="pb-lbl-full">{{ tr('古籍案例', 'Classics') }}</span>
          <span class="pb-lbl-short">{{ tr('古籍', 'Cases') }}</span>
        </button>
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'blind'" @click="viewTab = 'blind'">
          <span class="pb-lbl-full">{{ tr('盲派口诀', 'Blind') }}</span>
          <span class="pb-lbl-short">{{ tr('盲派', 'Blind') }}</span>
        </button>
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'fengshui'" @click="viewTab = 'fengshui'">
          <span class="pb-lbl-full">{{ tr('风水调候', 'Feng Shui') }}</span>
          <span class="pb-lbl-short">{{ tr('风水', 'FS') }}</span>
        </button>
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'info'" @click="viewTab = 'info'">
          <span class="pb-lbl-full">{{ tr('基本信息', 'Details') }}</span>
          <span class="pb-lbl-short">{{ tr('信息', 'Info') }}</span>
        </button>
      </nav>

      <div class="pb-util-row">
        <button type="button" class="pb-btn" @click="onNow">
          <span class="pb-lbl-full">{{ tr('即时起盘', 'Now') }}</span>
          <span class="pb-lbl-short">{{ tr('即时', 'Now') }}</span>
        </button>
        <button type="button" class="pb-btn" @click="onSaveProfile">
          <span class="pb-lbl-full">{{ tr('设为档案', 'Save') }}</span>
          <span class="pb-lbl-short">{{ tr('档案', 'Save') }}</span>
        </button>
        <button type="button" class="pb-btn" @click="showHistory = !showHistory">
          <span class="pb-lbl-full">{{ tr('历史', 'History') }}{{ history.length ? ` (${history.length})` : '' }}</span>
          <span class="pb-lbl-short">{{ tr('历史', 'Hist') }}</span>
        </button>
        <button type="button" class="pb-btn" @click="onCopyText">{{ tr('复制', 'Copy') }}</button>
        <button type="button" class="pb-btn" @click="onShare">{{ tr('分享', 'Share') }}</button>
        <button type="button" class="pb-btn" @click="onExport">
          <span class="pb-lbl-full">{{ tr('导出图', 'PNG') }}</span>
          <span class="pb-lbl-short">{{ tr('存图', 'PNG') }}</span>
        </button>
      </div>
    </div>

    <section v-if="showHistory" class="pb-history">
      <div class="pb-history-head">
        <span>{{ tr('本地历史命例', 'Saved History (Local)') }}</span>
        <button type="button" class="pb-btn" style="padding:0.16rem 0.52rem;font-size:0.74rem" @click="clearHistory">{{ tr('清空', 'Clear') }}</button>
      </div>
      <div class="pb-history-list">
        <span v-if="!history.length" class="pb-empty">{{ tr('暂无历史记录', 'No saved charts yet') }}</span>
        <div v-for="item in history" :key="item.id" class="pb-history-item" @click="restoreHistory(item)">
          <span>{{ item.gender === 'male' ? tr('乾', 'M') : tr('坤', 'F') }} · {{ item.chineseDate }} · {{ item.label }}</span>
          <button type="button" class="pb-history-del" @click.stop="removeHistory(item.id)">×</button>
        </div>
      </div>
    </section>

    <template v-if="chart">
      <!-- VIEW 1: 专业细盘 -->
      <div v-show="viewTab === 'pro'">
        <div class="pb-pro-split">
          <!-- Left: 6/7-column professional pillars table -->
          <div class="pb-card pb-pillar-card">
            <div class="pb-table-scroll">
              <table
                class="pb-pro-table"
                :class="{ 'is-7col': proCols.length >= 7 }"
                :aria-label="tr('专业细盘四柱表', 'Professional Four Pillars matrix')"
              >
                <colgroup>
                  <col class="pb-c-label" />
                  <col v-for="c in proCols" :key="c.key" />
                </colgroup>
                <thead>
                  <tr>
                    <th>{{ tr('日期', 'Pillar') }}</th>
                    <th
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      {{ fmtPillarLabel(c.label, isEn) }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="pb-rl">{{ tr('主星', 'Star') }}</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      class="pb-tengod-cell"
                      :class="{ 'is-day': c.isDay, 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <button
                        type="button"
                        class="pb-term-btn is-god"
                        :class="{ 'is-day': c.isDay }"
                        :title="isEn ? `${fmtBaziTermBi(c.tenGod, true)} — click for reference` : `点击查看「${c.tenGod}」释义与古籍参考`"
                        @click="openTenGod(c.tenGod, c.label, `${c.stem}${c.branch}`, c, '透干')"
                      >
                        {{ isEn ? fmtGodShort(c.tenGod, true) : c.tenGod }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('天干', 'Stem') }}</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <span class="pb-glyph-lg" :class="stemElClass(c.stemKey)" :title="isEn ? fmtBaziTermBi(c.stem, true) : undefined">{{ c.stem }}</span>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('地支', 'Br.') }}</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <span class="pb-glyph-lg" :class="branchElClass(c.branchKey)" :title="isEn ? fmtBaziTermBi(c.branch, true) : undefined">{{ c.branch }}</span>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('藏干', 'Hid.') }}</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      class="pb-cang-cell"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <div v-for="h in c.hiddenStems" :key="h.stemKey" class="pb-cang-item">
                        <span class="pb-cang-stem" :class="`wx-${EL_SHORT[h.elementKey]}`">{{ h.heavenlyStem }}</span>
                        <button
                          type="button"
                          class="pb-term-btn is-cang-god"
                          :title="isEn ? `${fmtBaziTermBi(h.tenGod, true)} — click for reference` : `点击查看「${h.tenGod}」释义与古籍参考`"
                          @click="openTenGod(h.tenGod, `${c.label}${tr('藏干', ' Hidden')}`, `${h.heavenlyStem} · ${h.tenGod}`, c, '藏干', h.heavenlyStem)"
                        >
                          {{ isEn ? fmtGodTiny(shortTenGod(h.tenGod), true) : h.tenGod }}
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('星运', 'Stage') }}</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      class="pb-sub-td"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <button
                        type="button"
                        class="pb-term-btn is-stage"
                        :title="isEn ? `${fmtBaziTermBi(c.changSheng12, true)} — 12 Growth Stage` : `点击查看十二长生「${c.changSheng12}」释义`"
                        @click="openChangSheng(c.changSheng12, '星运', c.label, `${c.stem}${c.branch}`, c)"
                      >
                        {{ fmtBaziTerm(c.changSheng12, isEn) }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('自坐', 'Self') }}</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      class="pb-sub-td"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <button
                        type="button"
                        class="pb-term-btn is-stage"
                        :title="isEn ? `${fmtBaziTermBi(c.selfSitting, true)} — Self-Sitting Stage` : `点击查看十二长生「${c.selfSitting}」释义`"
                        @click="openChangSheng(c.selfSitting, '自坐', c.label, `${c.stem}${c.branch}`, c)"
                      >
                        {{ fmtBaziTerm(c.selfSitting, isEn) }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('空亡', 'Void') }}</td>
                    <td v-for="(c, i) in proCols" :key="c.key" class="pb-sub-td" :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }">{{ c.kongWang.join('') }}</td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('纳音', 'NaYin') }}</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      class="pb-nayin-td"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <button
                        type="button"
                        class="pb-term-btn is-nayin"
                        :title="isEn ? `${fmtBaziTermBi(c.naYin, true)} — click for reference` : `点击查看纳音「${c.naYin}」及${c.stem}${c.branch}古籍性质`"
                        @click="openNaYin(c.naYin, c.label, `${c.stem}${c.branch}`, c)"
                      >
                        {{ fmtBaziTerm(c.naYin, isEn) }}
                      </button>
                    </td>
                  </tr>
                  <tr v-if="!ssGrouped">
                    <td class="pb-rl">
                      {{ tr('神煞', 'Stars') }}<br />
                      <button type="button" class="pb-ss-toggle-btn" :title="tr('切换神煞分组/列排', 'Toggle grouped/column view')" @click="ssGrouped = true">⇆</button>
                    </td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      class="pb-ss-td"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <div class="pb-ss-stack">
                        <template v-if="c.shenSha.length">
                          <button
                            v-for="s in c.shenSha"
                            :key="s.key"
                            type="button"
                            class="pb-term-btn is-ss"
                            :class="`is-${s.category}`"
                            :title="isEn ? `${fmtBaziTermBi(s.name, true)} — click for reference` : `点击查看「${s.name}」释义与古籍参考`"
                            @click="openShenSha(s.name, c.label, `${c.stem}${c.branch}`, c)"
                          >
                            {{ fmtBaziTerm(s.name, isEn) }}
                          </button>
                        </template>
                        <span v-else class="pb-ss-dash">—</span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-if="ssGrouped" class="pb-ss-grouped">
              <div class="pb-ss-grow">
                <span class="pb-ss-glabel">{{ tr('原局神煞', 'Natal Stars') }}</span>
                <button
                  v-for="[n, cat] in groupedShenSha.natal"
                  :key="n"
                  type="button"
                  class="pb-chip is-clickable"
                  :class="cat"
                  @click="openShenSha(n, '原局神煞')"
                >
                  {{ fmtBaziTerm(n, isEn) }}
                </button>
                <button type="button" class="pb-ss-toggle-btn" style="margin:0 0 0 auto" :title="tr('切回列排', 'Show per pillar')" @click="ssGrouped = false">⇆</button>
              </div>
              <div v-if="groupedShenSha.aux.length" class="pb-ss-grow">
                <span class="pb-ss-glabel">{{ showTaiMingShen ? tr('三垣神煞', '3-Palace Stars') : tr('岁运神煞', 'Transit Stars') }}</span>
                <button
                  v-for="[n, cat] in groupedShenSha.aux"
                  :key="n"
                  type="button"
                  class="pb-chip is-clickable"
                  :class="cat"
                  @click="openShenSha(n, showTaiMingShen ? '三垣神煞' : '岁运神煞')"
                >
                  {{ fmtBaziTerm(n, isEn) }}
                </button>
              </div>
            </div>

            <div class="pb-chart-hint">
              <span class="pb-chart-hint-text">{{ tr('点击表中「十神 / 星运 / 自坐 / 纳音 / 神煞」可查详解与古籍', 'Click any Ten God, Stage, NaYin, or Star for notes & classic quotes (ZH)') }}</span>
              <div class="pb-chart-hint-btns">
                <button
                  v-if="isMobile && mode !== 'pillars' && !showTaiMingShen"
                  type="button"
                  class="pb-hint-pill is-muted"
                  @click="showMonthColOnMobile = !showMonthColOnMobile"
                >
                  {{ showMonthColOnMobile ? tr('藏流月列', '−Month') : tr('+流月列', '+Month') }}
                </button>
                <button type="button" class="pb-hint-pill" @click="openTenGod('正官')">{{ tr('十神', 'Gods') }}</button>
                <button type="button" class="pb-hint-pill" @click="openChangSheng(natalCols[2]?.changSheng12 || '长生', '星运', '日柱')">{{ tr('长生', 'Stage') }}</button>
                <button
                  v-if="allChartNaYin.length"
                  type="button"
                  class="pb-hint-pill"
                  @click="openNaYin(natalCols[0]?.naYin || allChartNaYin[0], '年柱', `${natalCols[0]?.stem || ''}${natalCols[0]?.branch || ''}`)"
                >
                  {{ tr('纳音', 'NaYin') }}
                </button>
                <button
                  v-if="allChartShenSha.length"
                  type="button"
                  class="pb-hint-pill"
                  @click="openShenSha(allChartShenSha[0], '本盘神煞')"
                >
                  {{ tr('神煞', 'Stars') }}({{ allChartShenSha.length }})
                </button>
              </div>
            </div>
          </div>

          <!-- Right: Stacked Transit Matrix + Seasonal Bar + Five Elements -->
          <div class="pb-pro-right">
            <div v-if="mode !== 'pillars' && decadals.length" class="pb-card">
              <div v-if="activeHoroscope" class="pb-yun-head">
                <div>
                  <div>
                    {{ tr('起运：', 'Start: ') }}
                    <strong>
                      {{
                        isEn
                          ? `${activeHoroscope.startYun.years}y ${activeHoroscope.startYun.months}m ${activeHoroscope.startYun.days}d ${activeHoroscope.startYun.hours}h after birth`
                          : `出生后 ${activeHoroscope.startYun.years}年${activeHoroscope.startYun.months}月${activeHoroscope.startYun.days}天${activeHoroscope.startYun.hours}时起运`
                      }}
                    </strong>
                  </div>
                  <div>
                    {{ tr('交运：', 'Handover: ') }}<strong>{{ activeHoroscope.startYun.startSolarDate.slice(0, 16) }}</strong>
                    <span v-if="formatHandoverLunar(activeHoroscope.startYun.startSolarDate, isEn)" style="opacity:.82">（{{ formatHandoverLunar(activeHoroscope.startYun.startSolarDate, isEn) }}）</span>
                    · {{ activeHoroscope.startYun.isForward ? tr('顺排', 'Forward') : tr('逆排', 'Reverse') }}
                    · {{ chart.kongWang.day.join('') }} {{ tr('空亡（日）', 'Void (Day)') }}
                    · {{ tr('立春换年·节令换月', 'Year at Lichun · Month at Jie') }}
                  </div>
                </div>
                <div class="pb-yun-head-right">
                  <div><strong>{{ isEn ? `Age ${activeAge}` : `${activeAge}岁` }}</strong><br /><span style="font-size:0.7rem">{{ tr('日主', 'DM') }} {{ chart.dayMaster }}</span></div>
                  <button type="button" class="pb-jin-btn" :title="tr('回到今年今月', 'Jump to current year/month')" @click="snapToToday(chart); showToast(tr('已回到当前岁运', 'Returned to current year/month'))">{{ tr('今', 'Now') }}</button>
                </div>
              </div>

              <div class="pb-matrix-row">
                <div class="pb-matrix-label">
                  <span>{{ tr('大运', 'Luck') }}</span>
                  <input v-model="groupYearsByDayun" type="checkbox" class="pb-mini-switch" :aria-label="tr('按大运分组展示流年', 'Group years by decadal luck')" :title="tr('按大运分组展示流年', 'Group years by decadal luck')" />
                </div>
                <div class="pb-strip-scroll">
                  <button
                    v-for="(d, idx) in decadals"
                    :key="d.startYear"
                    type="button"
                    class="pb-mcell"
                    :class="{ 'is-active': idx === activeDecadalIdx }"
                    @click="selectDayun(idx)"
                  >
                    <span class="pb-mc-sub">{{ d.startYear }}</span>
                    <span class="pb-mc-sub">{{ isEn ? `${d.startAge}y` : `${d.startAge}岁` }}</span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="stemElClass(d.stemKey)">{{ d.heavenlyStem }}</span>
                      <span class="pb-mc-g">{{ fmtGodTiny(shortTenGod(d.tenGod), isEn) }}</span>
                    </span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="branchElClass(d.branchKey)">{{ d.earthlyBranch }}</span>
                      <span class="pb-mc-g">{{ fmtGodTiny(dayunBranchGod(d.branchKey), isEn) }}</span>
                    </span>
                  </button>
                </div>
              </div>

              <div class="pb-matrix-row">
                <div class="pb-matrix-label">
                  <span>{{ tr('流年', 'Year') }}</span>
                  <span style="font-weight:400;opacity:.7;font-size:0.66rem">{{ tr('小运', 'Sm.') }}</span>
                </div>
                <div v-if="groupYearsByDayun" class="pb-grouped-grid">
                  <div v-for="(d, dIdx) in decadals" :key="d.startYear" class="pb-gcol">
                    <div class="pb-gcol-head">{{ d.startYear }}</div>
                    <button
                      v-for="y in d.yearlyList"
                      :key="y.year"
                      type="button"
                      class="pb-gcol-item"
                      :class="{ 'is-active': y.year === activeYear }"
                      @click="selectYear(y.year, dIdx)"
                    >
                      <span>{{ y.ganZhi }}</span>
                      <span class="pb-mc-sub">{{ String(y.year).slice(2) }}</span>
                    </button>
                  </div>
                </div>
                <div v-else class="pb-strip-scroll">
                  <button
                    v-for="y in currentYearRows"
                    :key="y.year"
                    type="button"
                    class="pb-mcell"
                    :class="{ 'is-active': y.year === activeYear }"
                    :title="
                      y.hasAlert
                        ? tr(`${y.year} ${y.ganZhi}年（立春换年）· 岁运并临或天克地冲`, `${y.year} ${y.ganZhi} (Lichun year) · Identical luck/year or full clash`)
                        : tr(`${y.year} ${y.ganZhi}年（${y.year} 立春起至 ${y.year + 1} 立春前）`, `${y.year} ${y.ganZhi} (Lichun ${y.year} to Lichun ${y.year + 1})`)
                    "
                    @click="selectYear(y.year)"
                  >
                    <span class="pb-mc-sub">{{ y.year }}</span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="`wx-${y.stemEl}`">{{ y.heavenlyStem }}</span>
                      <span class="pb-mc-g">{{ fmtGodTiny(y.stemGodShort, isEn) }}</span>
                    </span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="`wx-${y.branchEl}`">{{ y.earthlyBranch }}</span>
                      <span class="pb-mc-g">{{ fmtGodTiny(y.branchGodShort, isEn) }}</span>
                    </span>
                    <span class="pb-mc-xy">{{ y.xiaoYun }}</span>
                    <span v-if="y.hasAlert" class="pb-alert-dot" aria-hidden="true"></span>
                  </button>
                </div>
              </div>

              <div class="pb-matrix-row">
                <div class="pb-matrix-label"><span>{{ tr('流月', 'Month') }}</span></div>
                <div class="pb-strip-scroll">
                  <button
                    v-for="(m, idx) in solarMonths"
                    :key="m.jie"
                    type="button"
                    class="pb-mcell"
                    :class="{ 'is-active': idx === activeMonthIdx }"
                    :title="`${fmtJieShort(m.jie, isEn)} ${(activeYear ?? 0) + (idx === 11 ? 1 : 0)}/${m.dateLabel} · ${m.ganZhi}`"
                    @click="activeMonthIdx = idx"
                  >
                    <span class="pb-mc-sub">{{ fmtJieShort(m.jie, isEn) }}</span>
                    <span class="pb-mc-sub">{{ m.dateLabel }}</span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="stemElClass(m.stemKey)">{{ m.stem }}</span>
                      <span class="pb-mc-g">{{ fmtGodTiny(m.stemGodShort, isEn) }}</span>
                    </span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="branchElClass(m.branchKey)">{{ m.branch }}</span>
                      <span class="pb-mc-g">{{ fmtGodTiny(m.branchGodShort, isEn) }}</span>
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div class="pb-season-bar pb-season-compact" :aria-label="tr('当令五行旺相休囚死', 'Seasonal Five-Element phases')">
              <div v-for="p in seasonPhases" :key="p.phase" class="pb-season-cell" :class="`wx-bg-${p.el}`">
                {{ isEn ? `${fmtElShort(p.el, true)} ${fmtSeasonPhase(p.phase, true)}` : `${p.label}${p.phase}` }}
              </div>
            </div>

            <div class="pb-card pb-card-pad">
              <div class="pb-notes-title">
                <span>{{ tr('五行统计', 'Five Elements') }}</span>
                <div class="pb-wx-tabs" role="group">
                  <button type="button" class="pb-wx-tab" :aria-pressed="wxMode === 'score'" @click="wxMode = 'score'">{{ tr('能量', 'Weight') }}</button>
                  <button type="button" class="pb-wx-tab" :aria-pressed="wxMode === 'surface'" @click="wxMode = 'surface'">{{ tr('个数', 'Count') }}</button>
                  <button type="button" class="pb-wx-tab" :aria-pressed="wxMode === 'hidden'" @click="wxMode = 'hidden'">{{ tr('含藏干', '+Hidden') }}</button>
                </div>
              </div>
              <div class="pb-wx-bars">
                <div v-for="b in wxBars" :key="b.el" class="pb-wx-row">
                  <span :class="`wx-${b.el}`" style="font-family:var(--font-serif);font-weight:700">{{ b.label }}</span>
                  <div class="pb-wx-track"><div class="pb-wx-fill" :style="{ width: b.pct, background: `var(--wx-${b.el})` }"></div></div>
                  <span style="text-align:right;font-weight:600;color:var(--sl-color-white)">{{ b.valStr }}</span>
                  <span style="text-align:right;font-size:0.74rem;color:var(--sl-color-gray-3)">{{ b.godCat }}</span>
                </div>
              </div>
              <div class="pb-strength-summary">
                <div class="pb-strength-row">
                  <span>{{ tr('日主旺衰：', 'Strength: ') }}<strong style="color:var(--sl-color-white)">{{ fmtBaziTermBi(chart.fiveElements.strength, isEn) }}</strong></span>
                  <span>{{ tr('同党', 'Same') }} {{ chart.fiveElements.samePartyScore.toFixed(1) }}% / {{ tr('异党', 'Opp.') }} {{ chart.fiveElements.oppositePartyScore.toFixed(1) }}%</span>
                </div>
                <div class="pb-party-bar">
                  <div class="pb-party-same" :style="{ width: `${chart.fiveElements.samePartyScore.toFixed(1)}%` }"></div>
                  <div class="pb-party-opp" :style="{ width: `${chart.fiveElements.oppositePartyScore.toFixed(1)}%` }"></div>
                </div>
                <div class="pb-strength-row">
                  <span>
                    {{ tr('喜用参考：', 'Favorable: ') }}
                    <strong style="color:var(--sl-color-white)">
                      {{
                        chart.fiveElements.favorableElements.length
                          ? chart.fiveElements.favorableElements.map((e) => fmtBaziTerm(e, isEn)).join(isEn ? ', ' : '、')
                          : tr('中和', 'Balanced')
                      }}
                    </strong>
                  </span>
                  <span>
                    {{
                      chart.fiveElements.missing.length
                        ? isEn
                          ? `Missing ${chart.fiveElements.missing.map((e) => fmtBaziTerm(e, true)).join(', ')}`
                          : `全盘缺 ${chart.fiveElements.missing.join('、')}`
                        : tr('五行俱全', 'All 5 present')
                    }}
                  </span>
                </div>
                <div v-if="geju" class="pb-strength-row" style="margin-top:0.42rem;padding-top:0.42rem;border-top:1px dashed var(--xx-border)">
                  <span>
                    {{ tr('子平格局：', 'Structure: ') }}
                    <strong style="color:var(--xx-seal)">{{ isEn ? geju.primary.nameEn : geju.primary.name }}</strong>
                    <template v-if="gejuExtraList.length">
                      · {{ gejuExtraList.map((x) => (isEn ? x.nameEn : x.name)).join(isEn ? ', ' : '、') }}
                    </template>
                  </span>
                  <button type="button" class="pb-hint-pill" @click="scrollToGeju">{{ tr('正外十八格详批 ↓', '36-Pattern Details ↓') }}</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ZiPing Primary Structure & Inner/Outer 18 Patterns Card -->
        <section v-if="geju" id="pb-geju-section" class="pb-card pb-card-pad pb-geju-card" :aria-label="tr('子平格局与正外十八格判读', 'ZiPing Structure and Inner/Outer 18 analysis')">
          <div class="pb-geju-head">
            <div class="pb-geju-head-left">
              <h2 class="pb-geju-title">{{ tr('子平格局 · 正外十八格', 'ZiPing Structure · Inner & Outer 18') }}</h2>
              <span class="pb-geju-sub">{{ isEn ? geju.overviewEn : geju.overview }}</span>
            </div>
            <div class="pb-geju-head-actions">
              <button
                type="button"
                class="pb-hint-pill"
                @click="showGejuCatalog = !showGejuCatalog"
              >
                {{
                  showGejuCatalog
                    ? tr('收起正外十八格全目 ↑', 'Hide 36-Pattern Matrix ↑')
                    : tr('正外十八格全目 (36) ↓', '36-Pattern Matrix ↓')
                }}
              </button>
              <a class="pb-doc-link" :href="lp('/guide/begin/009_geju_orgin')">{{ tr('正外十八格详解 →', 'Origins & 36 Patterns →') }}</a>
              <a class="pb-doc-link" :href="lp('/guide/high/004_geju')">{{ tr('定格局指南 →', 'Structure Guide →') }}</a>
            </div>
          </div>

          <!-- Primary ZiPing Structure -->
          <div class="pb-geju-primary">
            <div class="pb-geju-pri-head">
              <div class="pb-geju-pri-badges">
                <span class="pb-geju-tag is-primary">{{ isEn ? geju.primary.groupLabelEn : geju.primary.groupLabel }}</span>
                <span v-if="geju.primary.classicalTag" class="pb-geju-tag is-classic">
                  {{ isEn ? geju.primary.classicalTagEn : geju.primary.classicalTag }}
                </span>
                <strong class="pb-geju-name">{{ isEn ? geju.primary.nameEn : geju.primary.name }}</strong>
                <span v-if="geju.secondary" class="pb-geju-sec-pill">
                  {{ tr('兼格：', 'Sec: ') }}{{ isEn ? geju.secondary.nameEn : geju.secondary.name }}
                </span>
              </div>
              <a
                class="pb-ref-quote-link"
                :href="geju.primary.docHref"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ geju.primary.docTitle }} ↗
              </a>
            </div>
            <div class="pb-geju-grid-notes">
              <div class="pb-geju-note-item">
                <span class="pb-geju-note-k">{{ tr('取格依据', 'Basis') }}</span>
                <span class="pb-geju-note-v">{{ geju.primary.basis }}</span>
              </div>
              <div class="pb-geju-note-item">
                <span class="pb-geju-note-k">{{ tr('格局气象', 'Profile') }}</span>
                <span class="pb-geju-note-v">{{ geju.primary.summary }}</span>
              </div>
              <div class="pb-geju-note-item">
                <span class="pb-geju-note-k">{{ tr('成败喜忌', 'Balance') }}</span>
                <span class="pb-geju-note-v">{{ geju.primary.xiJi }}</span>
              </div>
            </div>
            <p v-if="geju.primary.caution" class="pb-geju-caution">
              <strong>{{ tr('辨析提醒：', 'Note: ') }}</strong>{{ geju.primary.caution }}
            </p>
            <p v-if="geju.secondary" class="pb-geju-sec-line">
              <strong>{{ tr('兼格说明：', 'Secondary note: ') }}</strong>{{ geju.secondary.basis }} {{ geju.secondary.xiJi }}
            </p>
          </div>

          <!-- Classical Geju Commentary (格局批语 · 引用站内《格局起源》《定格局》，支持自定义编辑) -->
          <div class="pb-geju-commentary" :class="`is-${geju.commentary.tone}`">
            <div class="pb-geju-comm-head">
              <strong class="pb-geju-comm-title">
                {{ tr('格局批语', 'Structure Commentary') }}
                <small v-if="activeCustomGejuNote && !editingGejuNote" style="font-weight: 400; color: var(--sl-color-gray-3); margin-left: 0.35rem;">
                  （{{ tr('自定', 'Custom') }}）
                </small>
              </strong>
              <div class="pb-geju-comm-right">
                <span class="pb-geju-comm-grade" :class="`is-${geju.commentary.tone}`">
                  {{ isEn ? geju.commentary.gradeEn : geju.commentary.grade }}
                </span>
                <button
                  v-if="!editingGejuNote"
                  type="button"
                  class="pb-geju-comm-btn"
                  @click="startEditGejuNote"
                >
                  {{ activeCustomGejuNote ? tr('修改批语', 'Edit') : tr('自定义批语', 'Customize') }}
                </button>
              </div>
            </div>

            <div v-if="editingGejuNote" class="pb-geju-comm-editor">
              <textarea
                v-model="gejuNoteDraft"
                class="pb-geju-comm-textarea"
                :placeholder="tr('输入你对该命盘格局的批语（仅存本地浏览器）', 'Write your custom commentary (saved locally)')"
              ></textarea>
              <div class="pb-geju-comm-edit-actions">
                <button type="button" class="pb-geju-comm-btn is-primary" @click="saveCustomGejuNote">
                  {{ tr('保存', 'Save') }}
                </button>
                <button type="button" class="pb-geju-comm-btn" @click="editingGejuNote = false">
                  {{ tr('取消', 'Cancel') }}
                </button>
                <button v-if="activeCustomGejuNote" type="button" class="pb-geju-comm-btn" @click="clearCustomGejuNote">
                  {{ tr('恢复自动批语', 'Reset Auto') }}
                </button>
              </div>
            </div>
            <template v-else>
              <p class="pb-geju-comm-body">
                {{ activeCustomGejuNote || (isEn ? geju.commentary.bodyEn : geju.commentary.body) }}
              </p>
              <p class="pb-geju-comm-action">
                <span>{{ tr('岁运提示：', 'Luck-Cycle Note: ') }}</span>{{ isEn ? geju.commentary.actionEn : geju.commentary.action }}
              </p>
              <p class="pb-geju-comm-quote">
                「{{ geju.commentary.quote }}」
                <a class="pb-geju-comm-qlink" :href="geju.commentary.quoteHref" target="_blank" rel="noopener noreferrer">
                  —— {{ geju.commentary.quoteSrc }} ↗
                </a>
              </p>
            </template>
          </div>

          <!-- Matched Inner & Outer 18 Special Patterns -->
          <div v-if="gejuExtraList.length" class="pb-geju-extras">
            <div class="pb-geju-extras-label">
              {{ tr(`本盘兼合《渊海子平》正外十八格（${gejuExtraList.length} 项）`, `Matched Yuanhai Ziping Inner/Outer 18 Structures (${gejuExtraList.length})`) }}
            </div>
            <div class="pb-geju-extras-grid">
              <article v-for="item in gejuExtraList" :key="item.id" class="pb-geju-extra-card">
                <div class="pb-geju-extra-top">
                  <div class="pb-geju-pri-badges">
                    <span
                      class="pb-geju-tag"
                      :class="item.group === 'inner18' ? 'is-inner' : 'is-outer'"
                    >
                      {{ isEn ? item.groupLabelEn : item.groupLabel }}
                    </span>
                    <strong class="pb-geju-extra-name">{{ isEn ? item.nameEn : item.name }}</strong>
                    <span class="pb-geju-status" :class="item.status === '成格' ? 'is-formed' : 'is-ref'">
                      {{ item.status }}
                    </span>
                  </div>
                  <a
                    class="pb-ref-quote-link"
                    :href="item.docHref"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ tr('原典 ↗', 'Source ↗') }}
                  </a>
                </div>
                <p class="pb-geju-extra-text">{{ item.basis }}</p>
                <p class="pb-geju-extra-xiji"><span>{{ tr('喜忌：', 'Key: ') }}</span>{{ item.xiJi }}</p>
                <p v-if="item.caution" class="pb-geju-extra-caution">{{ item.caution }}</p>
              </article>
            </div>
          </div>

          <!-- Expandable 36-Pattern Matrix (Inner 18 + Outer 18) -->
          <div v-if="showGejuCatalog" class="pb-geju-catalog">
            <div class="pb-geju-cat-col">
              <div class="pb-geju-cat-head">{{ tr('内十八格（《渊海子平》）', 'Inner 18 Structures (Yuanhai Ziping)') }}</div>
              <div class="pb-geju-cat-chips">
                <span
                  v-for="(c, idx) in INNER_18_CATALOG"
                  :key="c.id"
                  class="pb-geju-cat-chip"
                  :class="{ 'is-hit': c.matchIds.some((id) => matchedGejuIds.has(id)) }"
                >
                  <small>{{ idx + 1 }}</small>{{ isEn ? c.en : c.zh }}
                </span>
              </div>
            </div>
            <div class="pb-geju-cat-col">
              <div class="pb-geju-cat-head">{{ tr('外十八格（《渊海子平》）', 'Outer 18 Structures (Yuanhai Ziping)') }}</div>
              <div class="pb-geju-cat-chips">
                <span
                  v-for="(c, idx) in OUTER_18_CATALOG"
                  :key="c.id"
                  class="pb-geju-cat-chip"
                  :class="{ 'is-hit': c.matchIds.some((id) => matchedGejuIds.has(id)) }"
                >
                  <small>{{ idx + 1 }}</small>{{ isEn ? c.en : c.zh }}
                </span>
              </div>
            </div>
          </div>
        </section>

        <!-- Lower Balanced Split: 干支留意 (Left) + 四柱关系图示 (Right) -->
        <div class="pb-notes-split">
          <div class="pb-notes-col">
            <div v-if="transitLayers" class="pb-notes-card">
              <h2 class="pb-notes-title">
                <span>{{ tr('岁运干支留意', 'Transit Interactions') }}</span>
                <a class="pb-doc-link" :href="lp('/guide/high/007_dayun')">{{ tr('查大运流年 →', 'Luck Cycles Guide →') }}</a>
              </h2>
              <div class="pb-notes-line">
                <span class="pb-notes-key">{{ tr('岁运天干：', 'Stems:') }}</span>
                <div class="pb-notes-pills">
                  <span v-for="it in transitLayers.stems" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ fmtInteractionDesc(it.description, isEn) }}</span>
                  <span v-if="!transitLayers.stems.length" class="pb-empty">{{ tr('无显著作用', 'None notable') }}</span>
                </div>
              </div>
              <div class="pb-notes-line">
                <span class="pb-notes-key">{{ tr('岁运地支：', 'Branches:') }}</span>
                <div class="pb-notes-pills">
                  <span v-for="it in transitLayers.branches" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ fmtInteractionDesc(it.description, isEn) }}</span>
                  <span v-if="!transitLayers.branches.length" class="pb-empty">{{ tr('无显著作用', 'None notable') }}</span>
                </div>
              </div>
              <div class="pb-notes-line">
                <span class="pb-notes-key">{{ tr('岁运整柱：', 'Pillars:') }}</span>
                <div class="pb-notes-pills">
                  <span v-for="it in transitLayers.pillars" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ fmtInteractionDesc(it.description, isEn) }}</span>
                  <span v-if="!transitLayers.pillars.length" class="pb-empty">{{ tr('无显著作用', 'None notable') }}</span>
                </div>
              </div>
            </div>

            <div class="pb-notes-card">
              <h2 class="pb-notes-title">
                <span>{{ tr('原局干支留意', 'Natal Interactions') }}</span>
                <a class="pb-doc-link" :href="lp('/guide/high/006_hecong')">{{ tr('论刑冲合害 →', 'Combinations & Clashes →') }}</a>
              </h2>
              <div class="pb-notes-line">
                <span class="pb-notes-key">{{ tr('原局天干：', 'Stems:') }}</span>
                <div class="pb-notes-pills">
                  <span v-for="it in natalLayers.stems" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ fmtInteractionDesc(it.description, isEn) }}</span>
                  <span v-if="!natalLayers.stems.length" class="pb-empty">{{ tr('无显著作用', 'None notable') }}</span>
                </div>
              </div>
              <div class="pb-notes-line">
                <span class="pb-notes-key">{{ tr('原局地支：', 'Branches:') }}</span>
                <div class="pb-notes-pills">
                  <span v-for="it in natalLayers.branches" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ fmtInteractionDesc(it.description, isEn) }}</span>
                  <span v-if="!natalLayers.branches.length" class="pb-empty">{{ tr('无显著作用', 'None notable') }}</span>
                </div>
              </div>
              <div class="pb-notes-line">
                <span class="pb-notes-key">{{ tr('原局整柱：', 'Pillars:') }}</span>
                <div class="pb-notes-pills">
                  <span v-for="it in natalLayers.pillars" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ fmtInteractionDesc(it.description, isEn) }}</span>
                  <span v-if="!natalLayers.pillars.length" class="pb-empty">{{ tr('无显著作用', 'None notable') }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="pb-card pb-card-pad pb-arc-card">
            <h2 class="pb-notes-title">
              <span>{{ tr('四柱关系图示', 'Pillar Interaction Arcs') }}</span>
              <a class="pb-doc-link" href="/docs/子平真诠/008第07章 论刑冲会合解法" target="_blank" rel="noopener noreferrer">{{ tr('古籍：论刑冲会合 ↗', 'Ziping Zhenquan (ZH) ↗') }}</a>
            </h2>
            <div class="pb-arc-diagram">
              <svg :viewBox="`0 0 440 ${arcData.height}`" role="img" :aria-label="tr('四柱刑冲合会关系弧线图', 'Arc diagram of pillar combinations, clashes, and punishments')">
                <path
                  v-for="(a, idx) in arcData.arcs"
                  :key="`path-${idx}`"
                  :d="a.d"
                  fill="none"
                  :stroke="a.stroke"
                  stroke-width="1.5"
                  :stroke-dasharray="a.dash"
                  opacity="0.88"
                />
                <g v-for="(p, i) in chart.pillarList" :key="p.key">
                  <text :x="[55, 165, 275, 385][i]" :y="arcData.textY" text-anchor="middle" font-size="13" font-family="var(--font-serif)" font-weight="700" fill="var(--sl-color-white)">{{ p.heavenlyStem }}{{ p.earthlyBranch }}</text>
                  <text :x="[55, 165, 275, 385][i]" :y="arcData.subY" text-anchor="middle" font-size="9" fill="var(--sl-color-gray-3)">{{ fmtPillarLabel(p.name, isEn) }}</text>
                </g>
                <g v-for="(a, idx) in arcData.arcs" :key="`lbl-${idx}`">
                  <rect :x="a.mid - a.pillW / 2" :y="a.labelY - 6.5" :width="a.pillW" height="13" rx="3" fill="var(--xx-surface)" />
                  <text :x="a.mid" :y="a.labelY + 2.5" text-anchor="middle" font-size="8.8" :fill="a.stroke" font-weight="600">{{ a.label }}</text>
                </g>
              </svg>
              <div class="pb-arc-legend">
                <span style="color:var(--wx-wood)">{{ tr('─ 合 / 会', '─ Combine / Meet') }}</span>
                <span style="color:var(--xx-seal)">{{ tr('─ 冲 / 克', '─ Clash') }}</span>
                <span style="color:var(--xx-gold)">{{ tr('╌ 刑 / 害 / 破', '╌ Punish / Harm / Break') }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- VIEW 2: 基本排盘 -->
      <div v-show="viewTab === 'basic'">
        <div class="pb-grid-2">
          <div class="pb-card">
            <div class="pb-table-scroll">
              <table class="pb-pro-table is-basic" :aria-label="tr('基本排盘四柱表', 'Basic Four Pillars chart')">
                <colgroup>
                  <col class="pb-c-label" />
                  <col v-for="c in natalCols" :key="c.key" />
                </colgroup>
                <thead>
                  <tr><th>{{ tr('日期', 'Pillar') }}</th><th v-for="c in natalCols" :key="c.key">{{ fmtPillarLabel(c.label, isEn) }}</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="pb-rl">{{ tr('主星', 'Star') }}</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-tengod-cell" :class="{ 'is-day': c.isDay }">
                      <button
                        type="button"
                        class="pb-term-btn is-god"
                        :class="{ 'is-day': c.isDay }"
                        @click="openTenGod(c.tenGod, c.label, `${c.stem}${c.branch}`, c, '透干')"
                      >
                        {{ isEn ? fmtGodShort(c.tenGod, true) : c.tenGod }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('天干', 'Stem') }}</td>
                    <td v-for="c in natalCols" :key="c.key">
                      <span class="pb-glyph-badge">
                        <span class="pb-glyph-lg" :class="stemElClass(c.stemKey)">{{ c.stem }}</span>
                        <span class="pb-el-dot" :class="`wx-bg-${EL_SHORT[heavenlyStems[c.stemKey].fiveElement]}`">{{ isEn ? fmtElShort(EL_SHORT[heavenlyStems[c.stemKey].fiveElement], true).slice(0, 1) : EL_LABEL[EL_SHORT[heavenlyStems[c.stemKey].fiveElement]] }}</span>
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('地支', 'Br.') }}</td>
                    <td v-for="c in natalCols" :key="c.key">
                      <span class="pb-glyph-badge">
                        <span class="pb-glyph-lg" :class="branchElClass(c.branchKey)">{{ c.branch }}</span>
                        <span class="pb-el-dot" :class="`wx-bg-${EL_SHORT[earthlyBranches[c.branchKey].fiveElement]}`">{{ isEn ? fmtElShort(EL_SHORT[earthlyBranches[c.branchKey].fiveElement], true).slice(0, 1) : EL_LABEL[EL_SHORT[earthlyBranches[c.branchKey].fiveElement]] }}</span>
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('藏干', 'Hid.') }}</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-cang-cell">
                      <div v-for="h in c.hiddenStems" :key="h.stemKey" class="pb-cang-item">
                        <span class="pb-cang-stem" :class="`wx-${EL_SHORT[h.elementKey]}`">{{ h.heavenlyStem }}</span>
                        <span class="pb-cang-god">{{ isEn ? fmtElShort(EL_SHORT[h.elementKey], true) : EL_LABEL[EL_SHORT[h.elementKey]] }}</span>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('副星', 'Sub') }}</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-cang-cell">
                      <div v-for="h in c.hiddenStems" :key="h.stemKey" class="pb-cang-item">
                        <button
                          type="button"
                          class="pb-term-btn is-cang-god"
                          @click="openTenGod(h.tenGod, `${c.label}${tr('副星', ' Sub')}`, `${h.heavenlyStem} · ${h.tenGod}`, c, '藏干', h.heavenlyStem)"
                        >
                          {{ isEn ? fmtGodShort(h.tenGod, true) : h.tenGod }}
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('星运', 'Stage') }}</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-sub-td">
                      <button
                        type="button"
                        class="pb-term-btn is-stage"
                        @click="openChangSheng(c.changSheng12, '星运', c.label, `${c.stem}${c.branch}`, c)"
                      >
                        {{ fmtBaziTerm(c.changSheng12, isEn) }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('自坐', 'Self') }}</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-sub-td">
                      <button
                        type="button"
                        class="pb-term-btn is-stage"
                        @click="openChangSheng(c.selfSitting, '自坐', c.label, `${c.stem}${c.branch}`, c)"
                      >
                        {{ fmtBaziTerm(c.selfSitting, isEn) }}
                      </button>
                    </td>
                  </tr>
                  <tr><td class="pb-rl">{{ tr('空亡', 'Void') }}</td><td v-for="c in natalCols" :key="c.key" class="pb-sub-td">{{ c.kongWang.join('') }}</td></tr>
                  <tr>
                    <td class="pb-rl">{{ tr('纳音', 'NaYin') }}</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-nayin-td">
                      <button
                        type="button"
                        class="pb-term-btn is-nayin"
                        @click="openNaYin(c.naYin, c.label, `${c.stem}${c.branch}`, c)"
                      >
                        {{ fmtBaziTerm(c.naYin, isEn) }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">{{ tr('神煞', 'Stars') }}</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-ss-td">
                      <div class="pb-ss-stack">
                        <template v-if="c.shenSha.length">
                          <button
                            v-for="s in c.shenSha"
                            :key="s.key"
                            type="button"
                            class="pb-term-btn is-ss"
                            :class="`is-${s.category}`"
                            @click="openShenSha(s.name, c.label, `${c.stem}${c.branch}`, c)"
                          >
                            {{ fmtBaziTerm(s.name, isEn) }}
                          </button>
                        </template>
                        <span v-else class="pb-ss-dash">—</span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="pb-chart-hint">
              <span class="pb-chart-hint-text">{{ tr('点击表中「十神 / 星运 / 自坐 / 纳音 / 神煞」可查详解与古籍', 'Click any Ten God, Stage, NaYin, or Star for notes & classic quotes (ZH)') }}</span>
            </div>
          </div>

          <div class="pb-card pb-card-pad">
            <div class="pb-notes-title">
              <span>{{ tr('五行与强弱参考', 'Five Elements & Strength') }}</span>
              <a class="pb-doc-link" :href="lp('/guide/high/003_qiangruo')">{{ tr('看强弱 →', 'Strength Guide →') }}</a>
            </div>
            <div class="pb-wx-bars">
              <div v-for="b in wxBars" :key="b.el" class="pb-wx-row">
                <span :class="`wx-${b.el}`" style="font-family:var(--font-serif);font-weight:700">{{ b.label }}</span>
                <div class="pb-wx-track"><div class="pb-wx-fill" :style="{ width: b.pct, background: `var(--wx-${b.el})` }"></div></div>
                <span style="text-align:right;font-weight:600;color:var(--sl-color-white)">{{ b.valStr }}</span>
                <span style="text-align:right;font-size:0.74rem;color:var(--sl-color-gray-3)">{{ b.godCat }}</span>
              </div>
            </div>
            <div class="pb-strength-summary">
              <div class="pb-strength-row">
                <span>{{ tr('日主旺衰：', 'Strength: ') }}<strong style="color:var(--sl-color-white)">{{ fmtBaziTermBi(chart.fiveElements.strength, isEn) }}</strong></span>
                <span>{{ tr('同党', 'Same') }} {{ chart.fiveElements.samePartyScore.toFixed(1) }}% / {{ tr('异党', 'Opp.') }} {{ chart.fiveElements.oppositePartyScore.toFixed(1) }}%</span>
              </div>
              <div class="pb-party-bar">
                <div class="pb-party-same" :style="{ width: `${chart.fiveElements.samePartyScore.toFixed(1)}%` }"></div>
                <div class="pb-party-opp" :style="{ width: `${chart.fiveElements.oppositePartyScore.toFixed(1)}%` }"></div>
              </div>
              <div class="pb-strength-row">
                <span>
                  {{ tr('喜用参考：', 'Favorable: ') }}
                  <strong style="color:var(--sl-color-white)">
                    {{
                      chart.fiveElements.favorableElements.length
                        ? chart.fiveElements.favorableElements.map((e) => fmtBaziTerm(e, isEn)).join(isEn ? ', ' : '、')
                        : tr('中和', 'Balanced')
                    }}
                  </strong>
                </span>
                <span>
                  {{
                    chart.fiveElements.missing.length
                      ? isEn
                        ? `Missing ${chart.fiveElements.missing.map((e) => fmtBaziTerm(e, true)).join(', ')}`
                        : `全盘缺 ${chart.fiveElements.missing.join('、')}`
                      : tr('五行俱全', 'All 5 present')
                  }}
                </span>
              </div>
              <div v-if="geju" class="pb-strength-row" style="margin-top:0.42rem;padding-top:0.42rem;border-top:1px dashed var(--xx-border)">
                <span>
                  {{ tr('子平格局：', 'Structure: ') }}
                  <strong style="color:var(--xx-seal)">{{ isEn ? geju.primary.nameEn : geju.primary.name }}</strong>
                  <template v-if="gejuExtraList.length">
                    · {{ gejuExtraList.map((x) => (isEn ? x.nameEn : x.name)).join(isEn ? ', ' : '、') }}
                  </template>
                </span>
                <a class="pb-doc-link" :href="lp('/guide/begin/009_geju_orgin')">{{ tr('正外十八格 →', '36 Patterns →') }}</a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- VIEW 3: 基本信息 -->
      <div v-show="viewTab === 'info'">
        <div class="pb-kv-grid">
          <div v-for="[k, v] in infoKvPairs" :key="k" class="pb-kv-item">
            <span class="pb-kv-key">{{ k }}</span>
            <span class="pb-kv-val">{{ v }}</span>
          </div>
        </div>
        <div class="pb-season-bar">
          <div v-for="p in seasonPhases" :key="p.phase" class="pb-season-cell" :class="`wx-bg-${p.el}`">
            {{ isEn ? `${fmtElShort(p.el, true)} ${fmtSeasonPhase(p.phase, true)}` : `${p.label}${p.phase}` }}
          </div>
        </div>
      </div>

      <!-- Pro View Teasers: keep Pro tab focused, open full panels via tabs -->
      <div v-if="chart.pillarList.length === 4 && viewTab === 'pro'" class="pb-pro-teasers" :aria-label="tr('延展研读入口', 'Extended study panels')">
        <button type="button" class="pb-teaser-card" @click="viewTab = 'cases'; window.scrollTo({ top: 0, behavior: 'smooth' })">
          <div>
            <span class="pb-teaser-title">{{ tr('古籍案例与日时断', 'Classical Cases & Day-Hour Readings') }}</span>
            <span class="pb-teaser-sub">{{ tr('比对《滴天髓阐微》《神峰通考》《三命通会》《千里命稿》等千余例（两柱及以上同）', 'Match 1,200+ charts from Di Tian Sui, Shenfeng, Sanming & more (2+ pillars)') }}</span>
          </div>
          <span class="pb-teaser-arrow">{{ tr('查看 →', 'Open →') }}</span>
        </button>
        <button type="button" class="pb-teaser-card" @click="viewTab = 'blind'; window.scrollTo({ top: 0, behavior: 'smooth' })">
          <div>
            <span class="pb-teaser-title">{{ tr('传统盲派口诀匹配', 'Blind School Verse Matching') }}</span>
            <span class="pb-teaser-sub">{{ tr('自动匹配宾主做功、十神婚姻与刑冲穿墓口诀', 'Auto-match Guest/Host, Ten Gods, Marriage & Tomb verses (ZH)') }}</span>
          </div>
          <span class="pb-teaser-arrow">{{ tr('查看 →', 'Open →') }}</span>
        </button>
        <button type="button" class="pb-teaser-card" @click="viewTab = 'fengshui'; window.scrollTo({ top: 0, behavior: 'smooth' })">
          <div>
            <span class="pb-teaser-title">{{ tr('风水调候与逢凶化吉', 'Feng Shui & Harmonization') }}</span>
            <span class="pb-teaser-sub">{{ tr('八宅命卦、喜用方位、流年飞星与通关化煞', 'Kua directions, favorable colors, Flying Stars & bridging (ZH)') }}</span>
          </div>
          <span class="pb-teaser-arrow">{{ tr('查看 →', 'Open →') }}</span>
        </button>
      </div>

      <!-- VIEW 4: 古籍四柱比对与日时断 -->
      <ClassicalCaseMatcher
        v-if="chart.pillarList.length === 4 && viewTab === 'cases'"
        :year-gz="`${chart.pillarList[0].heavenlyStem}${chart.pillarList[0].earthlyBranch}`"
        :month-gz="`${chart.pillarList[1].heavenlyStem}${chart.pillarList[1].earthlyBranch}`"
        :day-gz="`${chart.pillarList[2].heavenlyStem}${chart.pillarList[2].earthlyBranch}`"
        :hour-gz="`${chart.pillarList[3].heavenlyStem}${chart.pillarList[3].earthlyBranch}`"
        @open-full="viewTab = 'cases'"
        @apply-pillars="onApplyClassicalPillars"
      />

      <!-- VIEW 5: 传统盲派口诀自动匹配 -->
      <BlindSchoolPanel
        v-if="chart.pillarList.length === 4 && viewTab === 'blind'"
        :chart="chart"
        @open-full="viewTab = 'blind'"
      />

      <!-- VIEW 6: 风水调候与逢凶化吉 -->
      <FengShuiPanel
        v-if="chart.pillarList.length === 4 && viewTab === 'fengshui'"
        :chart="chart"
      />
    </template>

    <section v-else class="xt-card xt-empty-stage" style="margin-top:0.95rem" :aria-label="tr('等待排盘', 'Awaiting birth data')">
      <div class="xt-empty-glyph" aria-hidden="true">命</div>
      <h2 class="xt-empty-title">{{ tr('待录生辰 · 命盘未起', 'Enter Birth Data to Cast Chart') }}</h2>
      <p class="xt-empty-desc">
        {{
          tr(
            '在上方录入公历、农历出生信息或四柱干支，点击「确认排盘」后方呈专业四柱细盘、大运流年、古籍比对与盲派口诀。',
            'Enter a Gregorian date, Lunar date, or Four Pillars above, then click Cast Chart to view the full matrix, luck cycles, classical matches, and Blind School verses.',
          )
        }}
      </p>
    </section>

    <BaziRefModal
      :term="activeRef"
      :context-label="activeRefContext"
      :insight="activeRefInsight"
      :extra-note="activeRefExtra"
      :chart-shen-sha="allChartShenSha"
      :chart-na-yin="allChartNaYin"
      @close="activeRef = null; activeRefInsight = null; activeRefExtra = null"
      @select="onSelectQuickRef"
    />

    <div class="pb-toast" :class="{ 'is-visible': !!toastMsg }" role="status" aria-live="polite">
      {{ toastMsg }}
    </div>
  </main>
</template>
