<script setup lang="ts">
import { useData } from 'vitepress';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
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
import { bazi } from '../lib/bazi';
import type { DecadalHoroscopeItem, IFunctionalAstrolabe, Interaction } from '../lib/bazi';
import { earthlyBranches, heavenlyStems } from '../lib/bazi/data';
import { exportChartAsPng } from '../lib/export-card';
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

type InputMode = 'solar' | 'lunar' | 'pillars';
type GenderCode = 'male' | 'female';
type ViewTab = 'pro' | 'basic' | 'cases' | 'blind' | 'info';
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
const SHICHEN_LABELS = [
  '早子 (00:00–00:59)',
  '丑时 (01:00–02:59)',
  '寅时 (03:00–04:59)',
  '卯时 (05:00–06:59)',
  '辰时 (07:00–08:59)',
  '巳时 (09:00–10:59)',
  '午时 (11:00–12:59)',
  '未时 (13:00–14:59)',
  '申时 (15:00–16:59)',
  '酉时 (17:00–18:59)',
  '戌时 (19:00–20:59)',
  '亥时 (21:00–22:59)',
  '晚子 (23:00–23:59)',
];

const cityGroups = Array.from(new Set(CITY_LONGITUDES.map((c) => c.group))).map((group) => ({
  group,
  items: CITY_LONGITUDES.filter((c) => c.group === group),
}));

const { isDark } = useData();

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
  showToast('已清空历史');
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
  lunarYear.value = y;
  lunarMonth.value = now.getMonth() + 1;
  lunarDay.value = now.getDate();
  lunarHour.value = hourToTimeIndex(now.getHours());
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

function snapToToday(c: IFunctionalAstrolabe) {
  if (!decadals.value.length) return;
  const now = new Date();
  const y = now.getFullYear();
  const dyIdx = decadals.value.findIndex((d) => y >= d.startYear && y <= d.endYear);
  activeDecadalIdx.value = dyIdx >= 0 ? dyIdx : 0;
  const dec = decadals.value[activeDecadalIdx.value];
  const yr = dec?.yearlyList.find((item) => item.year === y);
  activeYear.value = yr ? yr.year : dec?.yearlyList[0]?.year ?? y;
  solarMonths.value = computeSolarTermMonths(c, activeYear.value);
  const currentMonthGz = c.horoscope(now).monthly.ganZhi;
  const mIdx = solarMonths.value.findIndex((sm) => sm.ganZhi === currentMonthGz);
  activeMonthIdx.value = mIdx >= 0 ? mIdx : Math.max(0, now.getMonth() - 1);
}

function calculate(record = true) {
  errorMsg.value = '';
  try {
    const dayDivide = lateCurrent.value ? 'current' : 'forward';
    let c: IFunctionalAstrolabe;
    if (mode.value === 'solar') {
      if (!solarDate.value) throw new Error('请选择公历日期。');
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
      c = bazi.byPillars({
        year: pillarYear.value.trim(),
        month: pillarMonth.value.trim(),
        day: pillarDay.value.trim(),
        hour: pillarHour.value.trim(),
        gender: gender.value,
        language: 'zh-CN',
      });
    }

    chart.value = c;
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
        mode.value === 'solar' ? c.solarDate : mode.value === 'lunar' ? c.lunarDate : '四柱直排';
      saveHistory(label, c.chineseDate, q);
    }
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '排盘参数有误。';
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
  const yr = activeYear.value ?? new Date().getFullYear();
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
    label: EL_LABEL[el],
    valStr: wxMode.value === 'score' ? `${vals[i].toFixed(1)}%` : `${vals[i]}个`,
    pct: `${Math.min(100, (vals[i] / maxVal) * 100).toFixed(1)}%`,
    godCat: computeTenGodElementLabel(dmKey, el),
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
const activeRefExtra = ref<ExtraClassicNote | null>(null);

function openTenGod(name: string, colLabel?: string, ganZhi?: string) {
  const found = lookupTenGodRef(name);
  if (!found) return;
  activeRef.value = found;
  activeRefExtra.value = null;
  activeRefContext.value = colLabel ? `${colLabel}${ganZhi ? ` · ${ganZhi}` : ''}` : '';
}

function openShenSha(name: string, colLabel?: string, ganZhi?: string) {
  const found = lookupShenShaRef(name);
  if (!found) return;
  activeRef.value = found;
  activeRefExtra.value = null;
  activeRefContext.value = colLabel ? `${colLabel}${ganZhi ? ` · ${ganZhi}` : ''}` : '';
}

function openChangSheng(stage: string, roleLabel: '星运' | '自坐' | '', colLabel?: string, ganZhi?: string) {
  const found = lookupChangShengRef(stage);
  if (!found) return;
  activeRef.value = found;
  activeRefExtra.value = null;
  const parts = [colLabel && roleLabel ? `${colLabel}${roleLabel}` : colLabel || roleLabel, ganZhi].filter(Boolean);
  activeRefContext.value = parts.join(' · ');
}

async function openNaYin(nayinName: string, colLabel?: string, ganZhi?: string) {
  const found = lookupNaYinRef(nayinName);
  if (!found) return;
  activeRef.value = found;
  activeRefContext.value = colLabel ? `${colLabel}纳音${ganZhi ? ` · ${ganZhi}` : ''}` : ganZhi || '';
  activeRefExtra.value = null;

  if (ganZhi && ganZhi.length === 2) {
    await ensurePillarClassicsLoaded();
    const note = nayin60Map.value[ganZhi];
    if (note && activeRef.value?.key === found.key) {
      activeRefExtra.value = {
        title: `《三命通会 · 释六十甲子性质吉凶》· ${ganZhi} ${nayinName}`,
        text: note,
        href: nayin60Href.value,
        linkLabel: '六十甲子全文 ↗',
      };
    }
  }
}

function onSelectQuickRef(term: BaziTermReference) {
  activeRef.value = term;
  activeRefContext.value = '';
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
  showToast(`已载入${p.label || '古籍命例'}：${p.y} ${p.m} ${p.d} ${p.h}`);
}

const infoKvPairs = computed<Array<[string, string]>>(() => {
  const c = chart.value;
  if (!c) return [];
  const hs = activeHoroscope.value;
  return [
    ['命造', `${c.yinYang}（${c.gender}）`],
    ['日主属性', `${c.dayMaster}（${c.dayMasterYinYang}${c.dayMasterElement}）`],
    ['农历', mode.value !== 'pillars' ? `${c.lunarDate} ${c.time}` : '四柱直排'],
    ['阳历', mode.value !== 'pillars' ? c.rawDates.solarDateTime.slice(0, 16) : '四柱直排'],
    ['真太阳时', mode.value !== 'pillars' ? c.trueSolarDate.slice(0, 16) : '—'],
    ['生肖 / 星座', mode.value !== 'pillars' ? `${c.zodiac} / ${c.sign}` : '—'],
    ['出生节气', mode.value !== 'pillars' ? formatSolarTermDistance(c) : '—'],
    [
      '节气时刻',
      mode.value !== 'pillars'
        ? `${c.solarTerms.prevJie} ${c.solarTerms.prevJieDate.slice(5, 16)} · ${c.solarTerms.nextJie} ${c.solarTerms.nextJieDate.slice(5, 16)}`
        : '—',
    ],
    ['胎元', `${c.taiYuan.ganZhi}（${c.taiYuan.naYin}）`],
    ['胎息', `${c.taiXi.ganZhi}（${c.taiXi.naYin}）`],
    ['命宫', `${c.mingGong.ganZhi}（${c.mingGong.naYin}）`],
    ['身宫', `${c.shenGong.ganZhi}（${c.shenGong.naYin}）`],
    ['空亡（年/日）', `${c.kongWang.year.join('')} · ${c.kongWang.day.join('')}`],
    [
      '起运交脱',
      hs
        ? `${hs.startYun.years}年${hs.startYun.months}月${hs.startYun.days}天（${hs.startYun.startSolarDate.slice(0, 10)}）`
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
      label: it.type.replace('天干', '').replace('地支', ''),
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
      pillW: Math.max(30, r.label.length * 10 + 8),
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
  showForm.value = false;
}

function onNow() {
  mode.value = 'solar';
  showTaiMingShen.value = false;
  setDefaultsToNow();
  calculate(true);
  showForm.value = false;
  showToast('已切换至即时排盘');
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
        showToast('已载入我的档案，点击「确认排盘」即可起盘');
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
    showToast('四柱直排无出生日期，请用公历或农历');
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
  showToast('已设为我的命造档案');
}

async function onCopyAi() {
  const c = chart.value;
  if (!c) return;
  const lines = [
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
    `- 原局留意：${c.interactions.map((i) => i.description).join('；') || '无显著作用'}`,
  ];
  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    showToast('已复制 AI 指令');
  } catch {
    showToast('无法访问剪贴板');
  }
}

async function onCopyText() {
  const c = chart.value;
  if (!c) return;
  const txt = `【玄学指南 · 八字命盘】\n${c.yinYang} · ${c.chineseDate}\n十神：${c.pillarList.map((p) => p.tenGod).join('  ')}\n纳音：${c.pillarList.map((p) => p.naYin).join('  ')}\n三垣：${c.taiYuan.ganZhi} / ${c.mingGong.ganZhi} / ${c.shenGong.ganZhi}\n${window.location.href}`;
  try {
    await navigator.clipboard.writeText(txt);
    showToast('已复制文本盘面');
  } catch {
    showToast('无法访问剪贴板');
  }
}

async function onShare() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showToast('已复制分享链接');
  } catch {
    showToast('无法访问剪贴板');
  }
}

function onExport() {
  if (!chart.value) return;
  exportChartAsPng(chart.value, isDark.value ? 'dark' : 'light');
  showToast('已下载命盘图片');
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
    <section v-if="chart" class="pb-case-banner" aria-label="当前命盘信息">
      <div class="pb-case-left">
        <div class="pb-zodiac-crest" aria-hidden="true">
          {{ mode === 'pillars' ? chart.dayMaster : chart.zodiac }}
        </div>
        <div class="pb-case-meta">
          <div class="pb-case-title-row">
            <h1 class="pb-case-title">{{ chart.chineseDate }}</h1>
            <span class="pb-case-badge">{{ chart.yinYang }} · {{ chart.dayMaster }}{{ chart.dayMasterElement }}</span>
            <label v-if="mode !== 'pillars'" class="pb-switch-wrap">
              <input v-model="showTaiMingShen" type="checkbox" class="pb-switch-input" />
              <span>胎命身</span>
            </label>
          </div>
          <div v-if="mode !== 'pillars'" class="pb-case-line">
            阴历：{{ chart.lunarDate }} {{ chart.time }}<span class="pb-case-jie">（{{ chart.solarTerms.prevJie }} → {{ chart.solarTerms.nextJie }}）</span>
          </div>
          <div v-if="mode !== 'pillars'" class="pb-case-line">
            阳历：{{ chart.rawDates.solarDateTime.slice(0, 16) }}
            <template v-if="tstEnabled"> · 真太阳时：{{ chart.trueSolarDate.slice(0, 16) }}</template>
          </div>
          <div v-else class="pb-case-line">
            四柱直排 · 胎元 {{ chart.taiYuan.ganZhi }} / 命宫 {{ chart.mingGong.ganZhi }} / 身宫 {{ chart.shenGong.ganZhi }}
          </div>
        </div>
      </div>

      <div class="pb-case-actions">
        <button type="button" class="pb-banner-btn" @click="showForm = !showForm">
          <span class="pb-lbl-full">编辑生辰</span>
          <span class="pb-lbl-short">编辑</span>
        </button>
        <button type="button" class="pb-banner-btn is-white" @click="onCopyAi">
          <span class="pb-lbl-full">AI 指令</span>
          <span class="pb-lbl-short">AI</span>
        </button>
        <button type="button" class="pb-banner-btn" @click="resetChart">
          <span class="pb-lbl-full">清空</span>
          <span class="pb-lbl-short">重排</span>
        </button>
      </div>
    </section>

    <header v-else class="xt-header" style="margin-bottom:0.85rem">
      <div>
        <div class="xt-title-row">
          <span class="xt-seal">排盘</span>
          <h1 class="xt-title">子平八字排盘</h1>
        </div>
        <p class="xt-subtitle">公历 / 农历 / 四柱直排与真太阳时校准</p>
      </div>
      <div class="xt-header-links">
        <button v-if="hasSavedProfile" type="button" class="xt-btn" @click="loadMyProfile">带入我的档案</button>
        <button type="button" class="xt-btn" @click="onNow">即时起盘 →</button>
        <button v-if="history.length" type="button" class="xt-btn" @click="showHistory = !showHistory">历史 ({{ history.length }})</button>
      </div>
    </header>

    <form v-if="showForm" class="pb-form-panel" novalidate @submit.prevent="onSubmit">
      <div class="pb-form-top">
        <div class="pb-field">
          <span class="pb-field-label">起盘方式</span>
          <div class="pb-segmented" role="group">
            <button type="button" :aria-pressed="mode === 'solar'" @click="mode = 'solar'">公历</button>
            <button type="button" :aria-pressed="mode === 'lunar'" @click="mode = 'lunar'">农历</button>
            <button type="button" :aria-pressed="mode === 'pillars'" @click="mode = 'pillars'">四柱</button>
          </div>
        </div>

        <div class="pb-field">
          <span class="pb-field-label">性别</span>
          <div class="pb-segmented" role="group">
            <button type="button" :aria-pressed="gender === 'male'" @click="gender = 'male'">乾造</button>
            <button type="button" :aria-pressed="gender === 'female'" @click="gender = 'female'">坤造</button>
          </div>
        </div>

        <div v-if="mode === 'solar'" class="pb-mode-group">
          <div class="pb-field">
            <label for="pb-sd">公历日期</label>
            <input id="pb-sd" v-model="solarDate" type="date" class="pb-input" min="1901-01-01" max="2099-12-31" />
          </div>
          <div class="pb-field">
            <label for="pb-st">时间</label>
            <input id="pb-st" v-model="solarTime" type="time" class="pb-input" />
          </div>
          <div class="pb-field">
            <label for="pb-sc">时辰</label>
            <select id="pb-sc" v-model.number="solarShichen" class="pb-select" @change="onShichenChange">
              <option v-for="(l, i) in SHICHEN_LABELS" :key="l" :value="i">{{ l }}</option>
            </select>
          </div>
        </div>

        <div v-else-if="mode === 'lunar'" class="pb-mode-group">
          <div class="pb-field">
            <label for="pb-ly">农历年</label>
            <input id="pb-ly" v-model.number="lunarYear" type="number" class="pb-input" style="width:4.8rem" min="1901" max="2099" />
          </div>
          <div class="pb-field">
            <label for="pb-lm">月</label>
            <input id="pb-lm" v-model.number="lunarMonth" type="number" class="pb-input" style="width:3.8rem" min="1" max="12" />
          </div>
          <div class="pb-field">
            <label for="pb-ld">日</label>
            <input id="pb-ld" v-model.number="lunarDay" type="number" class="pb-input" style="width:3.8rem" min="1" max="30" />
          </div>
          <label class="pb-check-inline" style="height:2.2rem">
            <input v-model="lunarLeap" type="checkbox" />
            <span>闰月</span>
          </label>
          <div class="pb-field">
            <label for="pb-lh">时辰</label>
            <select id="pb-lh" v-model.number="lunarHour" class="pb-select">
              <option v-for="(l, i) in SHICHEN_LABELS" :key="l" :value="i">{{ l }}</option>
            </select>
          </div>
        </div>

        <div v-else class="pb-mode-group">
          <div class="pb-field"><label>年柱</label><input v-model="pillarYear" type="text" class="pb-input pb-input-gz" maxlength="2" /></div>
          <div class="pb-field"><label>月柱</label><input v-model="pillarMonth" type="text" class="pb-input pb-input-gz" maxlength="2" /></div>
          <div class="pb-field"><label>日柱</label><input v-model="pillarDay" type="text" class="pb-input pb-input-gz" maxlength="2" /></div>
          <div class="pb-field"><label>时柱</label><input v-model="pillarHour" type="text" class="pb-input pb-input-gz" maxlength="2" /></div>
        </div>

        <button type="submit" class="pb-btn pb-btn-primary">确认排盘</button>
      </div>

      <div v-if="mode !== 'pillars'" class="pb-form-options">
        <div class="pb-option-cluster">
          <label class="pb-check-inline">
            <input v-model="tstEnabled" type="checkbox" />
            <span>真太阳时经度校准</span>
          </label>
          <template v-if="tstEnabled">
            <select v-model="selectedCityLon" class="pb-select" style="height:1.95rem;font-size:0.8rem" @change="onCityChange">
              <option value="">常用城市</option>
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
          <span>晚子时（23:00–23:59）按当日日柱计</span>
        </label>
      </div>

      <div v-if="errorMsg" class="pb-error" role="alert">{{ errorMsg }}</div>
    </form>

    <div v-if="chart" class="pb-subbar">
      <nav class="pb-view-tabs" aria-label="排盘视图">
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'pro'" @click="viewTab = 'pro'">专业细盘</button>
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'basic'" @click="viewTab = 'basic'">基本排盘</button>
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'cases'" @click="viewTab = 'cases'">古籍案例</button>
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'blind'" @click="viewTab = 'blind'">盲派口诀</button>
        <button type="button" class="pb-view-tab" :aria-pressed="viewTab === 'info'" @click="viewTab = 'info'">基本信息</button>
      </nav>

      <div class="pb-util-row">
        <button type="button" class="pb-btn" @click="onNow">
          <span class="pb-lbl-full">即时起盘</span>
          <span class="pb-lbl-short">即时</span>
        </button>
        <button type="button" class="pb-btn" @click="onSaveProfile">
          <span class="pb-lbl-full">设为档案</span>
          <span class="pb-lbl-short">档案</span>
        </button>
        <button type="button" class="pb-btn" @click="showHistory = !showHistory">
          <span class="pb-lbl-full">历史{{ history.length ? ` (${history.length})` : '' }}</span>
          <span class="pb-lbl-short">历史</span>
        </button>
        <button type="button" class="pb-btn" @click="onCopyText">复制</button>
        <button type="button" class="pb-btn" @click="onShare">分享</button>
        <button type="button" class="pb-btn" @click="onExport">
          <span class="pb-lbl-full">导出图</span>
          <span class="pb-lbl-short">存图</span>
        </button>
      </div>
    </div>

    <section v-if="showHistory" class="pb-history">
      <div class="pb-history-head">
        <span>本地历史命例</span>
        <button type="button" class="pb-btn" style="padding:0.16rem 0.52rem;font-size:0.74rem" @click="clearHistory">清空</button>
      </div>
      <div class="pb-history-list">
        <span v-if="!history.length" class="pb-empty">暂无历史记录</span>
        <div v-for="item in history" :key="item.id" class="pb-history-item" @click="restoreHistory(item)">
          <span>{{ item.gender === 'male' ? '乾' : '坤' }} · {{ item.chineseDate }} · {{ item.label }}</span>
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
                aria-label="专业细盘四柱表"
              >
                <colgroup>
                  <col class="pb-c-label" />
                  <col v-for="c in proCols" :key="c.key" />
                </colgroup>
                <thead>
                  <tr>
                    <th>日期</th>
                    <th
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      {{ c.label }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="pb-rl">主星</td>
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
                        :title="`点击查看「${c.tenGod}」释义与古籍参考`"
                        @click="openTenGod(c.tenGod, c.label, `${c.stem}${c.branch}`)"
                      >
                        {{ c.tenGod }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">天干</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <span class="pb-glyph-lg" :class="stemElClass(c.stemKey)">{{ c.stem }}</span>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">地支</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <span class="pb-glyph-lg" :class="branchElClass(c.branchKey)">{{ c.branch }}</span>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">藏干</td>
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
                          :title="`点击查看「${h.tenGod}」释义与古籍参考`"
                          @click="openTenGod(h.tenGod, `${c.label}藏干`, `${h.heavenlyStem} · ${h.tenGod}`)"
                        >
                          {{ h.tenGod }}
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">星运</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      class="pb-sub-td"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <button
                        type="button"
                        class="pb-term-btn is-stage"
                        :title="`点击查看十二长生「${c.changSheng12}」释义`"
                        @click="openChangSheng(c.changSheng12, '星运', c.label, `${c.stem}${c.branch}`)"
                      >
                        {{ c.changSheng12 }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">自坐</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      class="pb-sub-td"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <button
                        type="button"
                        class="pb-term-btn is-stage"
                        :title="`点击查看十二长生「${c.selfSitting}」释义`"
                        @click="openChangSheng(c.selfSitting, '自坐', c.label, `${c.stem}${c.branch}`)"
                      >
                        {{ c.selfSitting }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">空亡</td>
                    <td v-for="(c, i) in proCols" :key="c.key" class="pb-sub-td" :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }">{{ c.kongWang.join('') }}</td>
                  </tr>
                  <tr>
                    <td class="pb-rl">纳音</td>
                    <td
                      v-for="(c, i) in proCols"
                      :key="c.key"
                      class="pb-nayin-td"
                      :class="{ 'pb-sep-left': i === auxCols.length, 'pb-col-aux': !c.isNatal }"
                    >
                      <button
                        type="button"
                        class="pb-term-btn is-nayin"
                        :title="`点击查看纳音「${c.naYin}」及${c.stem}${c.branch}古籍性质`"
                        @click="openNaYin(c.naYin, c.label, `${c.stem}${c.branch}`)"
                      >
                        {{ c.naYin }}
                      </button>
                    </td>
                  </tr>
                  <tr v-if="!ssGrouped">
                    <td class="pb-rl">
                      神煞<br />
                      <button type="button" class="pb-ss-toggle-btn" title="切换神煞分组/列排" @click="ssGrouped = true">⇆</button>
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
                            :title="`点击查看「${s.name}」释义与古籍参考`"
                            @click="openShenSha(s.name, c.label, `${c.stem}${c.branch}`)"
                          >
                            {{ s.name }}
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
                <span class="pb-ss-glabel">原局神煞</span>
                <button
                  v-for="[n, cat] in groupedShenSha.natal"
                  :key="n"
                  type="button"
                  class="pb-chip is-clickable"
                  :class="cat"
                  @click="openShenSha(n, '原局神煞')"
                >
                  {{ n }}
                </button>
                <button type="button" class="pb-ss-toggle-btn" style="margin:0 0 0 auto" title="切回列排" @click="ssGrouped = false">⇆</button>
              </div>
              <div v-if="groupedShenSha.aux.length" class="pb-ss-grow">
                <span class="pb-ss-glabel">{{ showTaiMingShen ? '三垣神煞' : '岁运神煞' }}</span>
                <button
                  v-for="[n, cat] in groupedShenSha.aux"
                  :key="n"
                  type="button"
                  class="pb-chip is-clickable"
                  :class="cat"
                  @click="openShenSha(n, showTaiMingShen ? '三垣神煞' : '岁运神煞')"
                >
                  {{ n }}
                </button>
              </div>
            </div>

            <div class="pb-chart-hint">
              <span class="pb-chart-hint-text">点击表中「十神 / 星运 / 自坐 / 纳音 / 神煞」可查详解与古籍</span>
              <div class="pb-chart-hint-btns">
                <button
                  v-if="isMobile && mode !== 'pillars' && !showTaiMingShen"
                  type="button"
                  class="pb-hint-pill is-muted"
                  @click="showMonthColOnMobile = !showMonthColOnMobile"
                >
                  {{ showMonthColOnMobile ? '藏流月列' : '+流月列' }}
                </button>
                <button type="button" class="pb-hint-pill" @click="openTenGod('正官')">十神</button>
                <button type="button" class="pb-hint-pill" @click="openChangSheng(natalCols[2]?.changSheng12 || '长生', '星运', '日柱')">长生</button>
                <button
                  v-if="allChartNaYin.length"
                  type="button"
                  class="pb-hint-pill"
                  @click="openNaYin(natalCols[0]?.naYin || allChartNaYin[0], '年柱', `${natalCols[0]?.stem || ''}${natalCols[0]?.branch || ''}`)"
                >
                  纳音
                </button>
                <button
                  v-if="allChartShenSha.length"
                  type="button"
                  class="pb-hint-pill"
                  @click="openShenSha(allChartShenSha[0], '本盘神煞')"
                >
                  神煞({{ allChartShenSha.length }})
                </button>
              </div>
            </div>
          </div>

          <!-- Right: Stacked Transit Matrix + Seasonal Bar + Five Elements -->
          <div class="pb-pro-right">
            <div v-if="mode !== 'pillars' && decadals.length" class="pb-card">
              <div v-if="activeHoroscope" class="pb-yun-head">
                <div>
                  <div>起运：<strong>出生后 {{ activeHoroscope.startYun.years }}年{{ activeHoroscope.startYun.months }}月{{ activeHoroscope.startYun.days }}天{{ activeHoroscope.startYun.hours }}时起运</strong></div>
                  <div>交运：<strong>{{ activeHoroscope.startYun.startSolarDate.slice(0, 16) }}</strong> · {{ activeHoroscope.startYun.isForward ? '顺排' : '逆排' }} · {{ chart.kongWang.day.join('') }}空亡（日）</div>
                </div>
                <div class="pb-yun-head-right">
                  <div><strong>{{ activeAge }}岁</strong><br /><span style="font-size:0.7rem">日主 {{ chart.dayMaster }}</span></div>
                  <button type="button" class="pb-jin-btn" title="回到今年今月" @click="snapToToday(chart); showToast('已回到当前岁运')">今</button>
                </div>
              </div>

              <div class="pb-matrix-row">
                <div class="pb-matrix-label">
                  <span>大运</span>
                  <input v-model="groupYearsByDayun" type="checkbox" class="pb-mini-switch" aria-label="按大运分组展示流年" title="按大运分组展示流年" />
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
                    <span class="pb-mc-sub">{{ d.startAge }}岁</span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="stemElClass(d.stemKey)">{{ d.heavenlyStem }}</span>
                      <span class="pb-mc-g">{{ shortTenGod(d.tenGod) }}</span>
                    </span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="branchElClass(d.branchKey)">{{ d.earthlyBranch }}</span>
                      <span class="pb-mc-g">{{ dayunBranchGod(d.branchKey) }}</span>
                    </span>
                  </button>
                </div>
              </div>

              <div class="pb-matrix-row">
                <div class="pb-matrix-label">
                  <span>流年</span>
                  <span style="font-weight:400;opacity:.7;font-size:0.66rem">小运</span>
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
                    :title="y.hasAlert ? '岁运并临或天克地冲' : `${y.year}年`"
                    @click="selectYear(y.year)"
                  >
                    <span class="pb-mc-sub">{{ y.year }}</span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="`wx-${y.stemEl}`">{{ y.heavenlyStem }}</span>
                      <span class="pb-mc-g">{{ y.stemGodShort }}</span>
                    </span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="`wx-${y.branchEl}`">{{ y.earthlyBranch }}</span>
                      <span class="pb-mc-g">{{ y.branchGodShort }}</span>
                    </span>
                    <span class="pb-mc-xy">{{ y.xiaoYun }}</span>
                    <span v-if="y.hasAlert" class="pb-alert-dot" aria-hidden="true"></span>
                  </button>
                </div>
              </div>

              <div class="pb-matrix-row">
                <div class="pb-matrix-label"><span>流月</span></div>
                <div class="pb-strip-scroll">
                  <button
                    v-for="(m, idx) in solarMonths"
                    :key="m.jie"
                    type="button"
                    class="pb-mcell"
                    :class="{ 'is-active': idx === activeMonthIdx }"
                    @click="activeMonthIdx = idx"
                  >
                    <span class="pb-mc-sub">{{ m.jie }}</span>
                    <span class="pb-mc-sub">{{ m.dateLabel }}</span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="stemElClass(m.stemKey)">{{ m.stem }}</span>
                      <span class="pb-mc-g">{{ m.stemGodShort }}</span>
                    </span>
                    <span class="pb-mc-pair">
                      <span class="pb-mc-ch" :class="branchElClass(m.branchKey)">{{ m.branch }}</span>
                      <span class="pb-mc-g">{{ m.branchGodShort }}</span>
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div class="pb-season-bar pb-season-compact" aria-label="当令五行旺相休囚死">
              <div v-for="p in seasonPhases" :key="p.phase" class="pb-season-cell" :class="`wx-bg-${p.el}`">
                {{ p.label }}{{ p.phase }}
              </div>
            </div>

            <div class="pb-card pb-card-pad">
              <div class="pb-notes-title">
                <span>五行统计</span>
                <div class="pb-wx-tabs" role="group">
                  <button type="button" class="pb-wx-tab" :aria-pressed="wxMode === 'score'" @click="wxMode = 'score'">能量</button>
                  <button type="button" class="pb-wx-tab" :aria-pressed="wxMode === 'surface'" @click="wxMode = 'surface'">个数</button>
                  <button type="button" class="pb-wx-tab" :aria-pressed="wxMode === 'hidden'" @click="wxMode = 'hidden'">含藏干</button>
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
                  <span>日主旺衰：<strong style="color:var(--sl-color-white)">{{ chart.fiveElements.strength }}</strong></span>
                  <span>同党 {{ chart.fiveElements.samePartyScore.toFixed(1) }}% / 异党 {{ chart.fiveElements.oppositePartyScore.toFixed(1) }}%</span>
                </div>
                <div class="pb-party-bar">
                  <div class="pb-party-same" :style="{ width: `${chart.fiveElements.samePartyScore.toFixed(1)}%` }"></div>
                  <div class="pb-party-opp" :style="{ width: `${chart.fiveElements.oppositePartyScore.toFixed(1)}%` }"></div>
                </div>
                <div class="pb-strength-row">
                  <span>喜用参考：<strong style="color:var(--sl-color-white)">{{ chart.fiveElements.favorableElements.join('、') || '中和' }}</strong></span>
                  <span>{{ chart.fiveElements.missing.length ? `全盘缺 ${chart.fiveElements.missing.join('、')}` : '五行俱全' }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Lower Balanced Split: 干支留意 (Left) + 四柱关系图示 (Right) -->
        <div class="pb-notes-split">
          <div class="pb-notes-col">
            <div v-if="transitLayers" class="pb-notes-card">
              <h2 class="pb-notes-title">
                <span>岁运干支留意</span>
                <a class="pb-doc-link" href="/guide/high/007_dayun">查大运流年 →</a>
              </h2>
              <div class="pb-notes-line">
                <span class="pb-notes-key">岁运天干：</span>
                <div class="pb-notes-pills">
                  <span v-for="it in transitLayers.stems" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ it.description }}</span>
                  <span v-if="!transitLayers.stems.length" class="pb-empty">无显著作用</span>
                </div>
              </div>
              <div class="pb-notes-line">
                <span class="pb-notes-key">岁运地支：</span>
                <div class="pb-notes-pills">
                  <span v-for="it in transitLayers.branches" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ it.description }}</span>
                  <span v-if="!transitLayers.branches.length" class="pb-empty">无显著作用</span>
                </div>
              </div>
              <div class="pb-notes-line">
                <span class="pb-notes-key">岁运整柱：</span>
                <div class="pb-notes-pills">
                  <span v-for="it in transitLayers.pillars" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ it.description }}</span>
                  <span v-if="!transitLayers.pillars.length" class="pb-empty">无显著作用</span>
                </div>
              </div>
            </div>

            <div class="pb-notes-card">
              <h2 class="pb-notes-title">
                <span>原局干支留意</span>
                <a class="pb-doc-link" href="/guide/high/006_hecong">论刑冲合害 →</a>
              </h2>
              <div class="pb-notes-line">
                <span class="pb-notes-key">原局天干：</span>
                <div class="pb-notes-pills">
                  <span v-for="it in natalLayers.stems" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ it.description }}</span>
                  <span v-if="!natalLayers.stems.length" class="pb-empty">无显著作用</span>
                </div>
              </div>
              <div class="pb-notes-line">
                <span class="pb-notes-key">原局地支：</span>
                <div class="pb-notes-pills">
                  <span v-for="it in natalLayers.branches" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ it.description }}</span>
                  <span v-if="!natalLayers.branches.length" class="pb-empty">无显著作用</span>
                </div>
              </div>
              <div class="pb-notes-line">
                <span class="pb-notes-key">原局整柱：</span>
                <div class="pb-notes-pills">
                  <span v-for="it in natalLayers.pillars" :key="it.description" class="pb-inter-pill" :class="interClass(it)">{{ it.description }}</span>
                  <span v-if="!natalLayers.pillars.length" class="pb-empty">无显著作用</span>
                </div>
              </div>
            </div>
          </div>

          <div class="pb-card pb-card-pad pb-arc-card">
            <h2 class="pb-notes-title">
              <span>四柱关系图示</span>
              <a class="pb-doc-link" href="/docs/子平真诠/008第07章 论刑冲会合解法" target="_blank" rel="noopener noreferrer">古籍：论刑冲会合 ↗</a>
            </h2>
            <div class="pb-arc-diagram">
              <svg :viewBox="`0 0 440 ${arcData.height}`" role="img" aria-label="四柱刑冲合会关系弧线图">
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
                  <text :x="[55, 165, 275, 385][i]" :y="arcData.subY" text-anchor="middle" font-size="9" fill="var(--sl-color-gray-3)">{{ p.name }}</text>
                </g>
                <g v-for="(a, idx) in arcData.arcs" :key="`lbl-${idx}`">
                  <rect :x="a.mid - a.pillW / 2" :y="a.labelY - 6.5" :width="a.pillW" height="13" rx="3" fill="var(--xx-surface)" />
                  <text :x="a.mid" :y="a.labelY + 2.5" text-anchor="middle" font-size="8.8" :fill="a.stroke" font-weight="600">{{ a.label }}</text>
                </g>
              </svg>
              <div class="pb-arc-legend">
                <span style="color:var(--wx-wood)">─ 合 / 会</span>
                <span style="color:var(--xx-seal)">─ 冲 / 克</span>
                <span style="color:var(--xx-gold)">╌ 刑 / 害 / 破</span>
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
              <table class="pb-pro-table is-basic" aria-label="基本排盘四柱表">
                <colgroup>
                  <col class="pb-c-label" />
                  <col v-for="c in natalCols" :key="c.key" />
                </colgroup>
                <thead>
                  <tr><th>日期</th><th v-for="c in natalCols" :key="c.key">{{ c.label }}</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="pb-rl">主星</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-tengod-cell" :class="{ 'is-day': c.isDay }">
                      <button
                        type="button"
                        class="pb-term-btn is-god"
                        :class="{ 'is-day': c.isDay }"
                        @click="openTenGod(c.tenGod, c.label, `${c.stem}${c.branch}`)"
                      >
                        {{ c.tenGod }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">天干</td>
                    <td v-for="c in natalCols" :key="c.key">
                      <span class="pb-glyph-badge">
                        <span class="pb-glyph-lg" :class="stemElClass(c.stemKey)">{{ c.stem }}</span>
                        <span class="pb-el-dot" :class="`wx-bg-${EL_SHORT[heavenlyStems[c.stemKey].fiveElement]}`">{{ EL_LABEL[EL_SHORT[heavenlyStems[c.stemKey].fiveElement]] }}</span>
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">地支</td>
                    <td v-for="c in natalCols" :key="c.key">
                      <span class="pb-glyph-badge">
                        <span class="pb-glyph-lg" :class="branchElClass(c.branchKey)">{{ c.branch }}</span>
                        <span class="pb-el-dot" :class="`wx-bg-${EL_SHORT[earthlyBranches[c.branchKey].fiveElement]}`">{{ EL_LABEL[EL_SHORT[earthlyBranches[c.branchKey].fiveElement]] }}</span>
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">藏干</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-cang-cell">
                      <div v-for="h in c.hiddenStems" :key="h.stemKey" class="pb-cang-item">
                        <span class="pb-cang-stem" :class="`wx-${EL_SHORT[h.elementKey]}`">{{ h.heavenlyStem }}</span>
                        <span class="pb-cang-god">{{ EL_LABEL[EL_SHORT[h.elementKey]] }}</span>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">副星</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-cang-cell">
                      <div v-for="h in c.hiddenStems" :key="h.stemKey" class="pb-cang-item">
                        <button
                          type="button"
                          class="pb-term-btn is-cang-god"
                          @click="openTenGod(h.tenGod, `${c.label}副星`, `${h.heavenlyStem} · ${h.tenGod}`)"
                        >
                          {{ h.tenGod }}
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">星运</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-sub-td">
                      <button
                        type="button"
                        class="pb-term-btn is-stage"
                        @click="openChangSheng(c.changSheng12, '星运', c.label, `${c.stem}${c.branch}`)"
                      >
                        {{ c.changSheng12 }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">自坐</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-sub-td">
                      <button
                        type="button"
                        class="pb-term-btn is-stage"
                        @click="openChangSheng(c.selfSitting, '自坐', c.label, `${c.stem}${c.branch}`)"
                      >
                        {{ c.selfSitting }}
                      </button>
                    </td>
                  </tr>
                  <tr><td class="pb-rl">空亡</td><td v-for="c in natalCols" :key="c.key" class="pb-sub-td">{{ c.kongWang.join('') }}</td></tr>
                  <tr>
                    <td class="pb-rl">纳音</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-nayin-td">
                      <button
                        type="button"
                        class="pb-term-btn is-nayin"
                        @click="openNaYin(c.naYin, c.label, `${c.stem}${c.branch}`)"
                      >
                        {{ c.naYin }}
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td class="pb-rl">神煞</td>
                    <td v-for="c in natalCols" :key="c.key" class="pb-ss-td">
                      <div class="pb-ss-stack">
                        <template v-if="c.shenSha.length">
                          <button
                            v-for="s in c.shenSha"
                            :key="s.key"
                            type="button"
                            class="pb-term-btn is-ss"
                            :class="`is-${s.category}`"
                            @click="openShenSha(s.name, c.label, `${c.stem}${c.branch}`)"
                          >
                            {{ s.name }}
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
              <span class="pb-chart-hint-text">点击表中「十神 / 星运 / 自坐 / 纳音 / 神煞」可查详解与古籍</span>
            </div>
          </div>

          <div class="pb-card pb-card-pad">
            <div class="pb-notes-title">
              <span>五行与强弱参考</span>
              <a class="pb-doc-link" href="/guide/high/003_qiangruo">看强弱 →</a>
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
                <span>日主旺衰：<strong style="color:var(--sl-color-white)">{{ chart.fiveElements.strength }}</strong></span>
                <span>同党 {{ chart.fiveElements.samePartyScore.toFixed(1) }}% / 异党 {{ chart.fiveElements.oppositePartyScore.toFixed(1) }}%</span>
              </div>
              <div class="pb-party-bar">
                <div class="pb-party-same" :style="{ width: `${chart.fiveElements.samePartyScore.toFixed(1)}%` }"></div>
                <div class="pb-party-opp" :style="{ width: `${chart.fiveElements.oppositePartyScore.toFixed(1)}%` }"></div>
              </div>
              <div class="pb-strength-row">
                <span>喜用参考：<strong style="color:var(--sl-color-white)">{{ chart.fiveElements.favorableElements.join('、') || '中和' }}</strong></span>
                <span>{{ chart.fiveElements.missing.length ? `全盘缺 ${chart.fiveElements.missing.join('、')}` : '五行俱全' }}</span>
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
            {{ p.label }}{{ p.phase }}
          </div>
        </div>
      </div>

      <!-- Pro View Teasers: keep Pro tab focused, open full panels via tabs -->
      <div v-if="chart.pillarList.length === 4 && viewTab === 'pro'" class="pb-pro-teasers" aria-label="延展研读入口">
        <button type="button" class="pb-teaser-card" @click="viewTab = 'cases'; window.scrollTo({ top: 0, behavior: 'smooth' })">
          <div>
            <span class="pb-teaser-title">古籍案例与日时断</span>
            <span class="pb-teaser-sub">比对《三命通会》《穷通宝鉴》等历代四柱原例</span>
          </div>
          <span class="pb-teaser-arrow">查看 →</span>
        </button>
        <button type="button" class="pb-teaser-card" @click="viewTab = 'blind'; window.scrollTo({ top: 0, behavior: 'smooth' })">
          <div>
            <span class="pb-teaser-title">传统盲派口诀匹配</span>
            <span class="pb-teaser-sub">自动匹配宾主做功、十神婚姻与刑冲穿墓口诀</span>
          </div>
          <span class="pb-teaser-arrow">查看 →</span>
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
    </template>

    <section v-else class="xt-card xt-empty-stage" style="margin-top:0.95rem" aria-label="等待排盘">
      <div class="xt-empty-glyph" aria-hidden="true">命</div>
      <h2 class="xt-empty-title">待录生辰 · 命盘未起</h2>
      <p class="xt-empty-desc">在上方录入公历、农历出生信息或四柱干支，点击「确认排盘」后方呈专业四柱细盘、大运流年、古籍比对与盲派口诀。</p>
    </section>

    <BaziRefModal
      :term="activeRef"
      :context-label="activeRefContext"
      :extra-note="activeRefExtra"
      :chart-shen-sha="allChartShenSha"
      :chart-na-yin="allChartNaYin"
      @close="activeRef = null; activeRefExtra = null"
      @select="onSelectQuickRef"
    />

    <div class="pb-toast" :class="{ 'is-visible': !!toastMsg }" role="status" aria-live="polite">
      {{ toastMsg }}
    </div>
  </main>
</template>
