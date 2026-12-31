<script setup lang="ts">
import { Solar } from 'lunar-typescript';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import {
  castMeiHuaByNumbers,
  castMeiHuaByText,
  castMeiHuaByTime,
  type MeiHuaResult,
  type TiYongRelation,
} from '../lib/meihua';
import { TRIGRAM_BY_ID } from '../lib/liuyao';
import { analyzeMeiHuaClassics } from '../lib/meihuaClassics';
import { fmtEl, fmtTrigram, useUiLang } from '../lib/i18n';

type CastMode = 'time' | 'number' | 'text';
type MeihuaTab = 'imagery' | 'quotes';

interface MeiHuaHistoryItem {
  id: string;
  ts: number;
  mode: CastMode;
  question: string;
  num1?: number;
  num2?: number;
  num3?: number;
  textInput?: string;
  label: string;
}

// 伏羲先天八卦方位（正南在上：乾1南、兑2东南、离3东、震4东北、巽5西南、坎6西、艮7西北、坤8北）
const PRE_HEAVEN_RING: Array<{ id: number; name: string; symbol: string; deg: number }> = [
  { id: 1, name: '乾', symbol: '☰', deg: 0 },
  { id: 5, name: '巽', symbol: '☴', deg: 45 },
  { id: 6, name: '坎', symbol: '☵', deg: 90 },
  { id: 7, name: '艮', symbol: '☶', deg: 135 },
  { id: 8, name: '坤', symbol: '☷', deg: 180 },
  { id: 4, name: '震', symbol: '☳', deg: 225 },
  { id: 3, name: '离', symbol: '☲', deg: 270 },
  { id: 2, name: '兑', symbol: '☱', deg: 315 },
];

const SAMPLE_WORDS = ['行止', '花开', '问途', '明月'];
const HISTORY_KEY = 'xxg-meihua-history-v1';

const { isEn, lp, tr } = useUiLang();

const mode = ref<CastMode>('time');
const question = ref('');
const num1 = ref<number | undefined>(undefined);
const num2 = ref<number | undefined>(undefined);
const num3 = ref<number | undefined>(undefined);
const textInput = ref('');
const errorMsg = ref('');
const result = ref<MeiHuaResult | null>(null);

// Animation & UX state
const isCasting = ref(false);
const compassDeg = ref(0);
const compassFromDeg = ref(0);
const compassToDeg = ref(0);
const spinTick = ref(0);
const rippleTick = ref(0);
const castSeq = ref(0);
const activeTab = ref<MeihuaTab>('imagery');
const expandAllTabs = ref(false);
const copied = ref(false);
const history = ref<MeiHuaHistoryItem[]>([]);
const nowMoment = ref('');
const nowGanZhi = ref('');

let activeTimers: number[] = [];
let clockInterval: number | null = null;

function clearTimers() {
  for (const id of activeTimers) window.clearTimeout(id);
  activeTimers = [];
}

function schedule(fn: () => void, ms: number) {
  const id = window.setTimeout(() => {
    activeTimers = activeTimers.filter((t) => t !== id);
    fn();
  }, ms);
  activeTimers.push(id);
}

function refreshClock() {
  const now = new Date();
  const solar = Solar.fromDate(now);
  const lunar = solar.getLunar();
  const ec = lunar.getEightChar();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  nowMoment.value = `${solar.toYmd()} ${hh}:${mm}`;
  nowGanZhi.value = `${ec.getYear()}年 ${ec.getMonth()}月 ${ec.getDay()}日 ${ec.getTime()}时（农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}）`;
}

function loadHistory() {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      history.value = parsed.filter((x) => x && typeof x.ts === 'number' && typeof x.label === 'string').slice(0, 6);
    }
  } catch {
    // ignore storage errors
  }
}

function saveHistoryItem(res: MeiHuaResult, castDate: Date) {
  if (typeof window === 'undefined') return;
  const item: MeiHuaHistoryItem = {
    id: `${castDate.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    ts: castDate.getTime(),
    mode: mode.value,
    question: question.value.trim(),
    num1: mode.value === 'number' ? num1.value : undefined,
    num2: mode.value === 'number' ? num2.value : undefined,
    num3: mode.value === 'number' ? num3.value : undefined,
    textInput: mode.value === 'text' ? textInput.value.trim() : undefined,
    label: `${res.main.hex.fullName} → ${res.changed.hex.fullName}`,
  };
  history.value = [item, ...history.value.filter((x) => x.ts !== item.ts)].slice(0, 6);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value));
  } catch {
    // ignore
  }
}

function clearHistory() {
  history.value = [];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
  }
}

function restoreHistory(item: MeiHuaHistoryItem) {
  clearTimers();
  isCasting.value = false;
  errorMsg.value = '';
  mode.value = item.mode;
  question.value = item.question;
  const d = new Date(item.ts);
  if (item.mode === 'number' && item.num1 && item.num2) {
    num1.value = item.num1;
    num2.value = item.num2;
    num3.value = item.num3;
    result.value = castMeiHuaByNumbers(item.num1, item.num2, item.num3, d);
  } else if (item.mode === 'text' && item.textInput) {
    textInput.value = item.textInput;
    result.value = castMeiHuaByText(item.textInput, d);
  } else {
    result.value = castMeiHuaByTime(d);
  }
  castSeq.value++;
  activeTab.value = 'imagery';
}

onMounted(() => {
  refreshClock();
  loadHistory();
  clockInterval = window.setInterval(refreshClock, 15000);
});

onUnmounted(() => {
  clearTimers();
  if (clockInterval !== null) window.clearInterval(clockInterval);
});

const classicInfo = computed(() => (result.value ? analyzeMeiHuaClassics(result.value) : null));

function mod1(n: number, base: number): number {
  const abs = Math.max(1, Math.abs(Math.floor(n)));
  return ((abs - 1) % base) + 1;
}

// 仅在报数模式用户输入有效数字时预览上下卦编号，不提前生成卦象结果
const numberPreview = computed(() => {
  if (mode.value !== 'number') return null;
  const n1 = Number(num1.value);
  const n2 = Number(num2.value);
  const uId = Number.isFinite(n1) && n1 >= 1 ? mod1(n1, 8) : null;
  const lId = Number.isFinite(n2) && n2 >= 1 ? mod1(n2, 8) : null;
  if (!uId && !lId) return null;
  return {
    upper: uId ? TRIGRAM_BY_ID.get(uId) || null : null,
    lower: lId ? TRIGRAM_BY_ID.get(lId) || null : null,
  };
});

// 高亮罗盘上的上卦 / 下卦方位
const highlightedUpperId = computed<number | null>(() => {
  if (result.value) return result.value.main.upper.id;
  return numberPreview.value?.upper?.id ?? null;
});

const highlightedLowerId = computed<number | null>(() => {
  if (result.value) return result.value.main.lower.id;
  return numberPreview.value?.lower?.id ?? null;
});

function compassPoint(deg: number, radius: number): { x: number; y: number } {
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    x: Number((100 + radius * Math.cos(rad)).toFixed(2)),
    y: Number((100 + radius * Math.sin(rad)).toFixed(2)),
  };
}

function elClass(el: string): string {
  if (el === '木') return 'wx-wood';
  if (el === '火') return 'wx-fire';
  if (el === '土') return 'wx-earth';
  if (el === '金') return 'wx-metal';
  return 'wx-water';
}

function stageLabel(s: string): string {
  if (!isEn.value) return s;
  if (s.includes('本卦')) return 'Original (本卦)';
  if (s.includes('互卦')) return 'Mutual (互卦)';
  if (s.includes('变卦')) return 'Changed (变卦)';
  return s;
}

function stageShort(idx: number): string {
  if (idx === 0) return tr('初 · 本卦', 'Start · Orig');
  if (idx === 1) return tr('中 · 互卦', 'Mid · Mutual');
  return tr('终 · 变卦', 'End · Changed');
}

function relLabel(r: string): string {
  if (!isEn.value) return r;
  const map: Record<string, string> = {
    体克用: 'Ti controls Yong (体克用)',
    用克体: 'Yong controls Ti (用克体)',
    体生用: 'Ti generates Yong (体生用)',
    用生体: 'Yong generates Ti (用生体)',
    体用比和: 'Harmony (比和)',
  };
  return map[r] || r;
}

function switchMode(next: CastMode) {
  mode.value = next;
  errorMsg.value = '';
}

function resetResult() {
  clearTimers();
  isCasting.value = false;
  result.value = null;
  errorMsg.value = '';
}

function pickRandomNumbers() {
  num1.value = Math.floor(Math.random() * 88) + 1;
  num2.value = Math.floor(Math.random() * 88) + 1;
  num3.value = undefined;
  errorMsg.value = '';
}

function runCast() {
  if (isCasting.value) return;
  errorMsg.value = '';

  const now = new Date();
  let computedRes: MeiHuaResult;
  if (mode.value === 'time') {
    refreshClock();
    computedRes = castMeiHuaByTime(now);
  } else if (mode.value === 'number') {
    const n1 = Number(num1.value);
    const n2 = Number(num2.value);
    if (!Number.isFinite(n1) || n1 < 1 || !Number.isFinite(n2) || n2 < 1) {
      errorMsg.value = tr(
        '请先输入第一数与第二数（均为大于 0 的整数）后再起卦。',
        'Please enter both the first and second numbers (integers > 0) before casting.',
      );
      return;
    }
    const n3 = num3.value !== undefined && Number.isFinite(Number(num3.value)) && Number(num3.value) >= 1
      ? Number(num3.value)
      : undefined;
    computedRes = castMeiHuaByNumbers(n1, n2, n3, now);
  } else {
    const txt = textInput.value.trim();
    if (!txt) {
      errorMsg.value = tr('请先输入心念汉字或词句后再起卦。', 'Please enter a word or phrase before casting.');
      return;
    }
    computedRes = castMeiHuaByText(txt, now);
  }

  // 启动先天八卦盘旋定卦仪式动画（每次强制递增 spinTick 重播关键帧，保证连续起卦至少完整旋转两周）
  clearTimers();
  const upperSlot = PRE_HEAVEN_RING.find((p) => p.id === computedRes.main.upper.id);
  const targetAlign = upperSlot ? (360 - upperSlot.deg) % 360 : 0;
  const curMod = ((compassDeg.value % 360) + 360) % 360;
  const delta = (targetAlign - curMod + 360) % 360;

  compassFromDeg.value = curMod;
  compassToDeg.value = curMod + 720 + delta;
  compassDeg.value = targetAlign;
  isCasting.value = true;
  spinTick.value++;
  rippleTick.value++;

  schedule(() => {
    result.value = computedRes;
    castSeq.value++;
    activeTab.value = 'imagery';
    isCasting.value = false;
    saveHistoryItem(computedRes, now);
  }, 820);
}

function stagesOf(r: MeiHuaResult): TiYongRelation[] {
  return [r.main, r.mutual, r.changed];
}

function toneBadge(t: TiYongRelation['tone']): string {
  if (t === 'auspicious') return 'is-good';
  if (t === 'caution') return 'is-warn';
  return 'is-gold';
}

function hexLinesTopDown(code: string): Array<{ lineNum: number; isYang: boolean }> {
  // code[0..5] 自初爻至上爻 -> 输出上爻(6)至初爻(1)
  return [5, 4, 3, 2, 1, 0].map((i) => ({
    lineNum: i + 1,
    isYang: code[i] === '1',
  }));
}

async function copySummary() {
  if (!result.value) return;
  const r = result.value;
  const txt = [
    `【梅花易数起卦】${r.main.hex.fullName} → 互：${r.mutual.hex.fullName} → 变：${r.changed.hex.fullName}`,
    question.value.trim() ? `占问：${question.value.trim()}` : '',
    `方式：${r.methodLabel} · ${r.castTimeStr} · ${r.ganZhiLine}`,
    `依据：${r.basisDetail}`,
    `动爻：第 ${r.movingYao} 爻动（${r.tiSide === 'upper' ? '上体下用' : '下体上用'}）`,
    `体用演变：本卦 ${r.main.relation}（${r.main.verdict}） → 互卦 ${r.mutual.relation}（${r.mutual.verdict}） → 变卦 ${r.changed.relation}（${r.changed.verdict}）`,
    `总评：${r.overallNote}`,
  ].filter(Boolean).join('\n');
  try {
    await navigator.clipboard.writeText(txt);
    copied.value = true;
    schedule(() => {
      copied.value = false;
    }, 2000);
  } catch {
    // ignore
  }
}
</script>

<template>
  <main class="xt-wrap">
    <header class="xt-header">
      <div>
        <div class="xt-title-row">
          <span class="xt-seal">{{ tr('梅花', '梅') }}</span>
          <h1 class="xt-title">{{ tr('梅花易数起卦', 'MeiHua YiShu Divination') }}</h1>
        </div>
        <p class="xt-subtitle">{{ tr('邵康节先天八卦数 · 时间 / 报数 / 测字起卦 · 本互变三卦与体用生克', 'Pre-Heaven Trigram numbers · Time / Number / Text · Ti-Yong analysis') }}</p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" :href="lp('/liuyao')">{{ tr('六爻纳甲 →', 'LiuYao Najia →') }}</a>
        <a class="xt-btn" href="/docs/梅花易数/" target="_self">{{ tr('《梅花易数》原文 ↗', 'MeiHua Classic (ZH) ↗') }}</a>
      </div>
    </header>

    <!-- 起卦台：左侧录入 + 右侧先天八卦数罗盘 -->
    <section class="xt-card">
      <div class="xt-card-head">
        <div class="xt-seg-group" role="tablist" :aria-label="tr('梅花起卦方式', 'Casting method')">
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'time' }" @click="switchMode('time')">{{ tr('时间起卦', 'By Time') }}</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'number' }" @click="switchMode('number')">{{ tr('报数起卦', 'By Numbers') }}</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'text' }" @click="switchMode('text')">{{ tr('测字起卦', 'By Text') }}</button>
        </div>
        <div class="mh-top-actions">
          <button v-if="result" type="button" class="xt-btn is-ghost" @click="resetResult">{{ tr('清空卦象', 'Clear') }}</button>
          <button type="button" class="xt-btn is-primary" :disabled="isCasting" @click="runCast">
            {{ isCasting ? tr('先天演卦中…', 'Casting…') : tr('立即起卦', 'Cast Hexagram') }}
          </button>
        </div>
      </div>

      <div class="mh-cast-grid">
        <div class="mh-cast-inputs">
          <div class="xt-field" style="margin-bottom:0.75rem">
            <label for="mh-q">{{ tr('所占事项（选填，仅存本地）', 'Question (optional, local only)') }}</label>
            <input id="mh-q" v-model="question" type="text" :placeholder="tr('如：此行合作能否顺利落地', 'Optional note on your question')" @keyup.enter="runCast" />
          </div>

          <div v-if="mode === 'time'" class="mh-mode-block">
            <p class="mh-mode-note">
              {{ tr(
                '以当前农历年支数、月数、日数相加除以 8 取上卦，再加时支数除以 8 取下卦、除以 6 取动爻。',
                'Sums current Lunar Year Branch, Month, and Day mod 8 for the Upper Trigram; adds Hour Branch mod 8 for the Lower Trigram and mod 6 for the moving line.',
              ) }}
            </p>
            <div v-if="nowMoment" class="mh-clock-pill">
              <span class="mh-clock-dot" :class="{ 'is-casting': isCasting }" aria-hidden="true"></span>
              <strong>{{ nowMoment }}</strong>
              <span>{{ nowGanZhi }}</span>
            </div>
          </div>

          <div v-else-if="mode === 'number'" class="mh-mode-block">
            <div class="xt-form-row">
              <div class="xt-field">
                <label for="mh-n1">{{ tr('第一数（上卦）', 'First Number (Upper)') }}</label>
                <input id="mh-n1" v-model.number="num1" type="number" min="1" :placeholder="tr('如：3', 'e.g. 3')" @keyup.enter="runCast" />
              </div>
              <div class="xt-field">
                <label for="mh-n2">{{ tr('第二数（下卦）', 'Second Number (Lower)') }}</label>
                <input id="mh-n2" v-model.number="num2" type="number" min="1" :placeholder="tr('如：8', 'e.g. 8')" @keyup.enter="runCast" />
              </div>
              <div class="xt-field">
                <label for="mh-n3">{{ tr('第三数（可选，定动爻）', 'Third Number (optional)') }}</label>
                <input id="mh-n3" v-model.number="num3" type="number" min="1" :placeholder="tr('留空则合当前时辰', 'Blank = current hour')" @keyup.enter="runCast" />
              </div>
            </div>
            <div class="mh-helper-row">
              <button type="button" class="mh-chip-btn" @click="pickRandomNumbers">
                ✦ {{ tr('随心取两数', 'Random Pair') }}
              </button>
              <span v-if="numberPreview" class="mh-preview-chip">
                <template v-if="numberPreview.upper">
                  {{ tr('上卦', 'Upper') }}：<strong>{{ numberPreview.upper.symbol }} {{ numberPreview.upper.name }}({{ numberPreview.upper.id }})</strong>
                </template>
                <template v-if="numberPreview.upper && numberPreview.lower"> · </template>
                <template v-if="numberPreview.lower">
                  {{ tr('下卦', 'Lower') }}：<strong>{{ numberPreview.lower.symbol }} {{ numberPreview.lower.name }}({{ numberPreview.lower.id }})</strong>
                </template>
              </span>
            </div>
          </div>

          <div v-else class="mh-mode-block">
            <div class="xt-field">
              <label for="mh-txt">{{ tr('输入心念汉字或词句', 'Enter word or phrase') }}</label>
              <input id="mh-txt" v-model="textInput" type="text" maxlength="20" :placeholder="tr('如：行止、花开、问前程', 'e.g. harmony, 行止')" @keyup.enter="runCast" />
            </div>
            <div class="mh-helper-row">
              <span class="mh-helper-lbl">{{ tr('快捷词例：', 'Examples:') }}</span>
              <button
                v-for="w in SAMPLE_WORDS"
                :key="w"
                type="button"
                class="mh-chip-btn"
                @click="textInput = w; errorMsg = ''"
              >{{ w }}</button>
            </div>
          </div>

          <p v-if="errorMsg" class="mh-err" role="alert">{{ errorMsg }}</p>
        </div>

        <!-- 伏羲先天八卦数盘（静谧微动 + 起卦旋停定卦） -->
        <div class="mh-compass-box" :aria-label="tr('先天八卦数罗盘', 'Pre-Heaven Bagua Compass')">
          <div class="mh-compass-wrap">
            <template v-if="rippleTick > 0">
              <span
                :key="`rip-a-${rippleTick}`"
                class="mh-ink-ripple is-first"
                aria-hidden="true"
              ></span>
              <span
                :key="`rip-b-${rippleTick}`"
                class="mh-ink-ripple is-second"
                aria-hidden="true"
              ></span>
            </template>
            <svg class="mh-compass-svg" viewBox="0 0 200 200" role="img" :aria-label="tr('先天八卦盘', 'Bagua compass')">
              <!-- 静止外框刻度与正上方定卦指针 -->
              <circle cx="100" cy="100" r="93" class="mh-ring-outer" />
              <circle cx="100" cy="100" r="62" class="mh-ring-inner" />
              <polygon points="100,11 95.5,3 104.5,3" class="mh-pointer-notch" aria-hidden="true" />

              <!-- 旋转八卦盘主体（每次起卦递增 key 重播 720°+ 关键帧，确保连续起卦动画必现） -->
              <g
                :key="`rotor-${spinTick}`"
                class="mh-compass-rotor"
                :class="{ 'is-spinning': isCasting && spinTick > 0 }"
                :style="{
                  '--mh-from': `${compassFromDeg}deg`,
                  '--mh-to': `${compassToDeg}deg`,
                  '--mh-rest': `${compassDeg}deg`,
                }"
              >
                <g v-for="item in PRE_HEAVEN_RING" :key="item.id">
                  <line
                    :x1="compassPoint(item.deg + 22.5, 62).x"
                    :y1="compassPoint(item.deg + 22.5, 62).y"
                    :x2="compassPoint(item.deg + 22.5, 93).x"
                    :y2="compassPoint(item.deg + 22.5, 93).y"
                    class="mh-spoke"
                  />
                  <g
                    class="mh-sector-node"
                    :class="{
                      'is-upper': highlightedUpperId === item.id,
                      'is-lower': highlightedLowerId === item.id && highlightedUpperId !== item.id,
                      'is-both': highlightedUpperId === item.id && highlightedLowerId === item.id,
                    }"
                  >
                    <g
                      class="mh-sector-upright"
                      :class="{ 'is-spinning': isCasting && spinTick > 0 }"
                      :style="{
                        transformOrigin: `${compassPoint(item.deg, 76.5).x}px ${compassPoint(item.deg, 76.5).y}px`,
                        '--mh-u-from': `${-compassFromDeg}deg`,
                        '--mh-u-to': `${-compassToDeg}deg`,
                        '--mh-u-rest': `${-compassDeg}deg`,
                      }"
                    >
                      <circle
                        v-if="highlightedUpperId === item.id || highlightedLowerId === item.id"
                        :cx="compassPoint(item.deg, 76.5).x"
                        :cy="compassPoint(item.deg, 76.5).y"
                        r="14.5"
                        class="mh-sector-hl"
                      />
                      <text
                        :x="compassPoint(item.deg, 76.5).x"
                        :y="compassPoint(item.deg, 76.5).y - 4.2"
                        class="mh-svg-sym"
                        text-anchor="middle"
                        dominant-baseline="central"
                      >{{ item.symbol }}</text>
                      <text
                        :x="compassPoint(item.deg, 76.5).x"
                        :y="compassPoint(item.deg, 76.5).y + 6.5"
                        class="mh-svg-name"
                        text-anchor="middle"
                        dominant-baseline="central"
                      >{{ item.name }}{{ item.id }}</text>
                    </g>
                  </g>
                </g>
              </g>

              <!-- 中心静止印盘 -->
              <circle cx="100" cy="100" r="44" class="mh-core-disc" />
              <circle cx="100" cy="100" r="39" class="mh-core-dashed" />
              <text x="100" y="94" text-anchor="middle" dominant-baseline="central" class="mh-core-title">
                <template v-if="isCasting">{{ tr('演卦中', 'Cast') }}</template>
                <template v-else-if="result">{{ result.main.hex.name }}</template>
                <template v-else-if="numberPreview?.upper && numberPreview?.lower">{{ numberPreview.upper.name }}·{{ numberPreview.lower.name }}</template>
                <template v-else>{{ tr('先天盘', 'Bagua') }}</template>
              </text>
              <text x="100" y="112" text-anchor="middle" dominant-baseline="central" class="mh-core-sub">
                <template v-if="isCasting">{{ tr('定体用…', 'Spin…') }}</template>
                <template v-else-if="result">{{ isEn ? `Line ${result.movingYao}` : `第${result.movingYao}爻动` }}</template>
                <template v-else>{{ tr('乾一坤八', '1–8') }}</template>
              </text>
            </svg>
          </div>
          <div class="mh-compass-legend">
            <span><i class="mh-leg-dot is-upper"></i>{{ tr('上卦', 'Upper') }}</span>
            <span><i class="mh-leg-dot is-lower"></i>{{ tr('下卦', 'Lower') }}</span>
          </div>
        </div>
      </div>

      <!-- 最近起卦本地记录 -->
      <div v-if="history.length" class="xt-history-bar" :aria-label="tr('最近梅花记录', 'Recent casts')">
        <span class="xt-history-lbl">{{ tr('最近起卦：', 'Recent:') }}</span>
        <button
          v-for="item in history"
          :key="item.id"
          type="button"
          class="xt-history-chip"
          :title="item.question ? `${item.label} · ${item.question}` : item.label"
          @click="restoreHistory(item)"
        >
          <span>{{ item.label }}</span>
          <small v-if="item.question">· {{ item.question }}</small>
        </button>
        <button type="button" class="xt-history-clear" @click="clearHistory">{{ tr('清空记录', 'Clear history') }}</button>
      </div>
    </section>

    <!-- 三卦推演结果 -->
    <section
      v-if="result"
      :key="`mh-res-${castSeq}`"
      class="xt-card xt-reveal"
      :class="{ 'mh-res-refreshing': isCasting }"
      :aria-label="tr('梅花易数本互变结果', 'MeiHua hexagram results')"
    >
      <div class="mh-meta-bar">
        <div class="mh-meta-left">
          <span class="mh-meta-main">
            <strong>{{ isEn ? ({ 时间起卦: 'By Time', 报数起卦: 'By Numbers', 测字起卦: 'By Characters' }[result.methodLabel] || result.methodLabel) : result.methodLabel }}</strong>
            · {{ result.castTimeStr }} · {{ result.ganZhiLine }}
          </span>
          <span class="xt-badge is-warn">
            {{ isEn
              ? `Line ${result.movingYao} moving · ${result.tiSide === 'upper' ? 'Upper Ti / Lower Yong' : 'Lower Ti / Upper Yong'}`
              : `第 ${result.movingYao} 爻动 · ${result.tiSide === 'upper' ? '上体下用' : '下体上用'}` }}
          </span>
        </div>
        <div class="mh-res-actions">
          <button type="button" class="xt-btn mh-mini-btn" @click="copySummary">
            {{ copied ? tr('已复制 ✓', 'Copied ✓') : tr('复制摘要', 'Copy') }}
          </button>
          <button type="button" class="xt-btn is-ghost mh-mini-btn" @click="resetResult">{{ tr('清空', 'Clear') }}</button>
        </div>
      </div>
      <div v-if="question.trim()" class="mh-q-line">{{ tr('占问：', 'Query: ') }}{{ question.trim() }}</div>
      <p class="mh-basis">{{ result.basisDetail }}</p>

      <!-- 本 / 互 / 变 三卦卡片（逐张级联入场 + 真实六爻画线） -->
      <div class="mh-three-grid">
        <article
          v-for="(st, idx) in stagesOf(result)"
          :key="st.stage"
          class="mh-stage-card"
          :style="{ '--stage-delay': `${idx * 120}ms` }"
        >
          <div class="mh-stage-top">
            <span class="mh-stage-lbl">{{ stageLabel(st.stage) }}</span>
            <span class="xt-badge" :class="toneBadge(st.tone)">{{ relLabel(st.relation) }} · {{ st.verdict }}</span>
          </div>

          <div class="mh-hex-hero">
            <!-- 六爻实画卦象（本卦标动爻、变卦标变爻） -->
            <div class="mh-yao-stack" :aria-label="st.hex.fullName">
              <div
                v-for="ln in hexLinesTopDown(st.hex.code)"
                :key="`ml-${idx}-${ln.lineNum}`"
                class="mh-yao-line"
                :class="{
                  'is-yin': !ln.isYang,
                  'is-split': ln.lineNum === 4,
                  'is-moving': idx === 0 && ln.lineNum === result.movingYao,
                  'is-changed': idx === 2 && ln.lineNum === result.movingYao,
                }"
                :style="{ animationDelay: `${idx * 120 + (ln.lineNum - 1) * 45}ms` }"
              >
                <span v-if="ln.isYang" class="mh-y-solid"></span>
                <template v-else>
                  <span class="mh-y-half"></span>
                  <span class="mh-y-gap"></span>
                  <span class="mh-y-half"></span>
                </template>
                <em v-if="idx === 0 && ln.lineNum === result.movingYao" class="mh-y-mark">
                  {{ ln.isYang ? '○' : '×' }}
                </em>
                <em v-else-if="idx === 2 && ln.lineNum === result.movingYao" class="mh-y-chg-dot" aria-hidden="true"></em>
              </div>
            </div>

            <div class="mh-hero-right">
              <div class="mh-hex-name">
                <strong>{{ st.hex.fullName }}</strong>
                <small>{{ st.hex.palace }}{{ tr('宫', ' Palace') }}</small>
              </div>
              <div class="mh-trigrams">
                <div class="mh-tri-row">
                  <span class="mh-tri-sym">{{ st.upper.symbol }}</span>
                  <span>
                    {{ isEn ? `${fmtTrigram(st.upper.name, true)}` : `上${st.upper.name}${st.upper.nature}` }}·<b :class="elClass(st.upper.element)">{{ fmtEl(st.upper.element, isEn) }}</b>
                  </span>
                  <em class="mh-ty-tag" :class="st.tiSide === 'upper' ? 'is-ti' : 'is-yong'">{{ st.tiSide === 'upper' ? tr('体', 'Ti') : tr('用', 'Yong') }}</em>
                </div>
                <div class="mh-tri-row">
                  <span class="mh-tri-sym">{{ st.lower.symbol }}</span>
                  <span>
                    {{ isEn ? `${fmtTrigram(st.lower.name, true)}` : `下${st.lower.name}${st.lower.nature}` }}·<b :class="elClass(st.lower.element)">{{ fmtEl(st.lower.element, isEn) }}</b>
                  </span>
                  <em class="mh-ty-tag" :class="st.tiSide === 'lower' ? 'is-ti' : 'is-yong'">{{ st.tiSide === 'lower' ? tr('体', 'Ti') : tr('用', 'Yong') }}</em>
                </div>
              </div>
            </div>
          </div>

          <p class="mh-stage-note">{{ st.note }}</p>
          <div class="mh-gua-box">
            <div class="mh-gua-head">
              <span>{{ tr('《周易》卦辞', 'I Ching (ZH)') }}</span>
              <a
                v-if="classicInfo && [classicInfo.mainClassic, classicInfo.mutualClassic, classicInfo.changedClassic][idx]"
                class="mh-doc-link"
                :href="[classicInfo.mainClassic, classicInfo.mutualClassic, classicInfo.changedClassic][idx]!.docPath"
                target="_self"
              >{{ tr('原文 ↗', 'Source ↗') }}</a>
            </div>
            <p class="mh-gua-ci">{{ (classicInfo && [classicInfo.mainClassic, classicInfo.mutualClassic, classicInfo.changedClassic][idx]?.guaCi) || st.hex.guaCi }}</p>
            <p
              v-if="classicInfo && [classicInfo.mainClassic, classicInfo.mutualClassic, classicInfo.changedClassic][idx]?.daXiang"
              class="mh-daxiang"
            ><strong>{{ tr('《大象》：', 'Image: ') }}</strong>{{ [classicInfo.mainClassic, classicInfo.mutualClassic, classicInfo.changedClassic][idx]!.daXiang }}</p>
            <p class="mh-plain">{{ tr('白话：', 'Note: ') }}{{ st.hex.guaCi }}</p>
          </div>
        </article>
      </div>

      <!-- 体用五行演变时间轴（初 → 中 → 终一目了然） -->
      <div class="mh-flow-strip" :aria-label="tr('体用五行三阶演变', 'Ti-Yong three-stage progression')">
        <template v-for="(st, idx) in stagesOf(result)" :key="`flow-${idx}`">
          <div class="mh-flow-node" :class="`tone-${st.tone}`">
            <span class="mh-flow-step">{{ stageShort(idx) }}</span>
            <div class="mh-flow-els">
              <span>{{ tr('体', 'Ti') }}<b :class="elClass(st.ti.element)">{{ st.ti.name }}{{ fmtEl(st.ti.element, isEn) }}</b></span>
              <span class="mh-flow-vs">/</span>
              <span>{{ tr('用', 'Y') }}<b :class="elClass(st.yong.element)">{{ st.yong.name }}{{ fmtEl(st.yong.element, isEn) }}</b></span>
            </div>
            <span class="xt-badge" :class="toneBadge(st.tone)">{{ st.relation }} · {{ st.verdict }}</span>
          </div>
          <span v-if="idx < 2" class="mh-flow-arrow" aria-hidden="true">→</span>
        </template>
      </div>

      <div class="mh-overall">
        <strong>{{ tr('体用总评：', 'Summary (ZH): ') }}</strong>{{ result.overallNote }}
      </div>

      <!-- 动爻爻辞与四时卦气旺衰 -->
      <div v-if="classicInfo" class="mh-classic-block">
        <div class="mh-classic-grid">
          <article class="mh-info-card">
            <div class="mh-info-head">
              <span class="xt-badge is-warn">{{ tr(`本卦第 ${result.movingYao} 爻动 · 《周易》爻辞`, `Moving Line ${result.movingYao} (ZH)`) }}</span>
              <a v-if="classicInfo.mainClassic" class="mh-doc-link" :href="classicInfo.mainClassic.docPath" target="_self">{{ tr('精读本卦 ↗', 'Read Hexagram ↗') }}</a>
            </div>
            <p class="mh-yao-ci">{{ classicInfo.movingYaoCi }}</p>
            <p v-if="classicInfo.movingXiaoXiang" class="mh-daxiang"><strong>{{ tr('《小象》：', 'Small Image: ') }}</strong>{{ classicInfo.movingXiaoXiang }}</p>
          </article>

          <article class="mh-info-card">
            <div class="mh-info-head">
              <span class="xt-badge" :class="classicInfo.tiStrong ? 'is-good' : 'is-gold'">
                {{ tr(`四时卦气（${classicInfo.monthBranch}月）`, `Seasonal State (${classicInfo.monthBranch} month)`) }}
              </span>
              <span class="mh-season-tags">
                {{ tr(`体${result.main.ti.name}：${classicInfo.tiState}`, `Ti: ${classicInfo.tiState}`) }} · {{ tr(`用${result.main.yong.name}：${classicInfo.yongState}`, `Yong: ${classicInfo.yongState}`) }}
              </span>
            </div>
            <p class="mh-plain-lg">{{ classicInfo.seasonNote }}</p>
            <p class="mh-plain-lg"><strong>{{ tr('《体用总诀》取象：', 'Classic Imagery (ZH): ') }}</strong>{{ classicInfo.interactionClassicNote }}</p>
          </article>
        </div>
      </div>

      <!-- 分层详读标签栏（万物类象 / 原典要诀，支持一键全展） -->
      <div v-if="classicInfo" class="xt-subtabs-bar">
        <div class="xt-subtabs" role="tablist" :aria-label="tr('梅花延伸研读', 'MeiHua deeper study')">
          <button
            type="button"
            role="tab"
            class="xt-subtab"
            :class="{ 'is-active': !expandAllTabs && activeTab === 'imagery' }"
            :aria-selected="!expandAllTabs && activeTab === 'imagery'"
            @click="expandAllTabs = false; activeTab = 'imagery'"
          >
            {{ tr(`万物类象（${classicInfo.tiImagery.name} / ${classicInfo.yongImagery.name}）`, `Imagery (${classicInfo.tiImagery.name}/${classicInfo.yongImagery.name})`) }}
          </button>
          <button
            type="button"
            role="tab"
            class="xt-subtab"
            :class="{ 'is-active': !expandAllTabs && activeTab === 'quotes' }"
            :aria-selected="!expandAllTabs && activeTab === 'quotes'"
            @click="expandAllTabs = false; activeTab = 'quotes'"
          >
            <span>{{ tr('《梅花易数》原典要诀', 'Classic Quotes') }}</span>
            <span class="xt-subtab-cnt">{{ classicInfo.quotes.length }}</span>
          </button>
        </div>
        <button type="button" class="xt-btn is-ghost mh-expand-toggle" @click="expandAllTabs = !expandAllTabs">
          {{ expandAllTabs ? tr('分页浏览', 'Tabbed View') : tr('全部展开', 'Expand All') }}
        </button>
      </div>

      <!-- 面板 1：八卦万物类象 -->
      <div v-if="classicInfo && (expandAllTabs || activeTab === 'imagery')" key="mh-tab-imagery" class="xt-subtab-panel">
        <h3 v-if="expandAllTabs" class="mh-sec-heading">{{ tr(`八卦万物类象（体「${classicInfo.tiImagery.name}」 · 用「${classicInfo.yongImagery.name}」）`, 'Trigram Imagery') }}</h3>
        <div class="mh-img-grid">
          <article
            v-for="(item, k) in [{ role: tr('体卦（己身/主）', 'Ti (Self)'), isTi: true, data: classicInfo.tiImagery }, { role: tr('用卦（事体/客）', 'Yong (Matter)'), isTi: false, data: classicInfo.yongImagery }]"
            :key="k"
            class="mh-img-card"
          >
            <div class="mh-info-head">
              <strong>{{ item.data.name }}（{{ item.data.nature }} · <span :class="elClass(item.data.element)">{{ item.data.element }}</span>）</strong>
              <span class="xt-badge" :class="item.isTi ? 'is-warn' : 'is-gold'">{{ item.role }}</span>
            </div>
            <dl class="mh-dl">
              <dt>{{ tr('天时', 'Sky') }}</dt><dd>{{ item.data.weather }}</dd>
              <dt>{{ tr('地理', 'Place') }}</dt><dd>{{ item.data.place }}</dd>
              <dt>{{ tr('人物', 'People') }}</dt><dd>{{ item.data.people }}</dd>
              <dt>{{ tr('人事', 'Affairs') }}</dt><dd>{{ item.data.affairs }}</dd>
              <dt>{{ tr('身体', 'Body') }}</dt><dd>{{ item.data.body }}</dd>
              <dt>{{ tr('时序', 'Time') }}</dt><dd>{{ item.data.time }}</dd>
              <dt>{{ tr('动物', 'Animals') }}</dt><dd>{{ item.data.animals }}</dd>
              <dt>{{ tr('静物', 'Objects') }}</dt><dd>{{ item.data.objects }}</dd>
            </dl>
          </article>
        </div>
      </div>

      <!-- 面板 2：《梅花易数》古籍原典注释 -->
      <div v-if="classicInfo && (expandAllTabs || activeTab === 'quotes')" key="mh-tab-quotes" class="xt-subtab-panel mh-quote-stack">
        <h3 v-if="expandAllTabs" class="mh-sec-heading">{{ tr('《梅花易数》原典要诀与注释', 'MeiHua Classic Quotes') }}</h3>
        <article v-for="q in classicInfo.quotes" :key="q.id" class="mh-info-card">
          <div class="mh-info-head">
            <strong>{{ q.title }}</strong>
            <a class="mh-doc-link" :href="q.docHref" target="_self">{{ q.source }} ↗</a>
          </div>
          <p class="mh-quote">「{{ q.quote }}」</p>
          <p class="mh-plain-lg">{{ q.note }}</p>
        </article>
      </div>
    </section>

    <section v-else class="xt-card xt-empty-stage" :aria-label="tr('等待起卦', 'Awaiting cast')">
      <div class="xt-empty-emblem" aria-hidden="true">
        <svg class="xt-empty-ring" viewBox="0 0 100 100" fill="none">
          <circle cx="50" cy="50" r="46" stroke="currentColor" stroke-width="0.9" stroke-dasharray="2.5 4" />
          <circle cx="50" cy="50" r="35" stroke="currentColor" stroke-width="0.7" opacity="0.6" />
          <g fill="currentColor" font-size="8.5" text-anchor="middle" dominant-baseline="central">
            <text x="50" y="9">☰</text>
            <text x="79" y="21">☴</text>
            <text x="91" y="50">☵</text>
            <text x="79" y="79">☶</text>
            <text x="50" y="91">☷</text>
            <text x="21" y="79">☳</text>
            <text x="9" y="50">☲</text>
            <text x="21" y="21">☱</text>
          </g>
        </svg>
        <div class="xt-empty-glyph">梅</div>
      </div>
      <h2 class="xt-empty-title">{{ tr('心念既定 · 待起梅花', 'Ready to Cast MeiHua') }}</h2>
      <p class="xt-empty-desc">{{ tr('选择时间、报数或测字方式并录入起卦依据，点击「立即起卦」后先天八卦盘旋停定卦，呈本卦、互卦、变卦与体用生克。', 'Choose Time, Numbers, or Text above, then click Cast Hexagram to spin the Pre-Heaven Bagua dial and reveal Original, Mutual, and Changed hexagrams.') }}</p>
    </section>

    <div class="xt-doc-strip">
      <span>{{ tr('延伸阅读「玄学原文 · 卜部」梅花典籍：', 'Classical sources (Chinese archives):') }}</span>
      <div class="xt-doc-links">
        <a href="/docs/梅花易数/" target="_self">{{ tr('《梅花易数》全卷 ↗', 'MeiHua YiShu ↗') }}</a>
        <a href="/docs/皇极经世/" target="_self">{{ tr('《皇极经世》 ↗', 'Huangji Jingshi ↗') }}</a>
      </div>
    </div>

    <p class="xt-note">{{ tr('梅花易数以体用生克为纲，须结合当下情势灵活参悟，仅供传统文化学习参考。', 'MeiHua YiShu uses Ti-Yong elemental interactions for traditional cultural study and reflection only.') }}</p>
  </main>
</template>

<style scoped>
.mh-top-actions {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

/* 起卦台：左输入 + 右先天八卦盘 */
.mh-cast-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 12.6rem;
  gap: 1rem 1.25rem;
  align-items: center;
}

.mh-cast-inputs {
  min-width: 0;
}

.mh-mode-block {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.mh-err {
  margin: 0.55rem 0 0;
  color: var(--xx-inauspicious);
  font-size: 0.82rem;
}

.mh-mode-note {
  margin: 0;
  font-size: 0.82rem;
  color: var(--sl-color-gray-2);
  line-height: 1.58;
}

.mh-clock-pill {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
  padding: 0.32rem 0.68rem;
  border-radius: 0.45rem;
  background: var(--xx-surface-soft);
  border: 1px solid var(--xx-border);
  font-size: 0.76rem;
  color: var(--sl-color-gray-2);
  width: fit-content;
}

.mh-clock-pill strong {
  color: var(--sl-color-white);
  font-variant-numeric: tabular-nums;
}

.mh-clock-dot {
  width: 0.46rem;
  height: 0.46rem;
  border-radius: 50%;
  background: var(--xx-seal);
}

.mh-clock-dot.is-casting {
  animation: xt-seal-pulse 0.38s ease infinite;
}

.mh-helper-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.38rem 0.48rem;
}

.mh-helper-lbl {
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
}

.mh-chip-btn {
  padding: 0.2rem 0.58rem;
  border-radius: 999px;
  border: 1px solid var(--xx-border-strong);
  background: var(--xx-surface-soft);
  color: var(--sl-color-gray-1);
  font-size: 0.74rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
}

.mh-chip-btn:hover {
  border-color: var(--xx-seal);
  color: var(--xx-seal);
  background: var(--xx-surface);
}

.mh-preview-chip {
  font-size: 0.76rem;
  color: var(--sl-color-gray-2);
}

.mh-preview-chip strong {
  color: var(--xx-seal);
  font-family: var(--font-serif);
}

/* 先天八卦 SVG 罗盘 */
.mh-compass-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.32rem;
}

.mh-compass-wrap {
  position: relative;
  width: 11.4rem;
  height: 11.4rem;
  display: grid;
  place-items: center;
}

.mh-ink-ripple {
  position: absolute;
  inset: 0.45rem;
  border-radius: 50%;
  border: 1.6px solid var(--xx-seal);
  opacity: 0;
  pointer-events: none;
  animation: mh-ripple-out 0.82s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.mh-ink-ripple.is-second {
  border-color: var(--xx-gold);
  animation-delay: 0.16s;
  animation-duration: 0.86s;
}

@keyframes mh-ripple-out {
  0% {
    transform: scale(0.45);
    opacity: 0.78;
  }
  100% {
    transform: scale(1.2);
    opacity: 0;
  }
}

.mh-compass-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.mh-ring-outer {
  fill: var(--xx-surface-soft);
  stroke: var(--xx-border-strong);
  stroke-width: 1.2;
}

.mh-ring-inner {
  fill: none;
  stroke: var(--xx-border-strong);
  stroke-width: 0.9;
  stroke-dasharray: 2.5 3;
}

.mh-pointer-notch {
  fill: var(--xx-seal);
}

.mh-compass-rotor {
  transform-box: view-box;
  transform-origin: 100px 100px;
  transform: rotate(var(--mh-rest, 0deg));
}

.mh-compass-rotor.is-spinning {
  animation: mh-rotor-spin 0.82s cubic-bezier(0.18, 0.84, 0.24, 1) both;
}

@keyframes mh-rotor-spin {
  from {
    transform: rotate(var(--mh-from, 0deg));
  }
  to {
    transform: rotate(var(--mh-to, 720deg));
  }
}

.mh-sector-upright {
  transform-box: view-box;
  transform: rotate(var(--mh-u-rest, 0deg));
}

.mh-sector-upright.is-spinning {
  animation: mh-upright-spin 0.82s cubic-bezier(0.18, 0.84, 0.24, 1) both;
}

@keyframes mh-upright-spin {
  from {
    transform: rotate(var(--mh-u-from, 0deg));
  }
  to {
    transform: rotate(var(--mh-u-to, -720deg));
  }
}

.mh-res-refreshing {
  opacity: 0.46;
  transition: opacity 0.22s ease;
}

.mh-spoke {
  stroke: var(--xx-border);
  stroke-width: 0.8;
}

.mh-sector-hl {
  fill: var(--xx-seal-soft);
  stroke: var(--xx-seal);
  stroke-width: 1.1;
  transition: fill 0.2s ease, stroke 0.2s ease;
}

.mh-sector-node.is-lower .mh-sector-hl {
  fill: var(--xx-gold-soft);
  stroke: var(--xx-gold);
}

.mh-sector-node.is-both .mh-sector-hl {
  fill: var(--xx-seal-soft);
  stroke: var(--xx-seal);
  stroke-width: 1.6;
}

.mh-svg-sym {
  font-size: 11px;
  fill: var(--sl-color-gray-1);
  transition: fill 0.2s ease;
}

.mh-svg-name {
  font-family: var(--font-serif);
  font-size: 7.4px;
  font-weight: 600;
  fill: var(--sl-color-gray-3);
}

.mh-sector-node.is-upper .mh-svg-sym,
.mh-sector-node.is-upper .mh-svg-name,
.mh-sector-node.is-both .mh-svg-sym,
.mh-sector-node.is-both .mh-svg-name {
  fill: var(--xx-seal);
  font-weight: 700;
}

.mh-sector-node.is-lower .mh-svg-sym,
.mh-sector-node.is-lower .mh-svg-name {
  fill: var(--xx-gold);
  font-weight: 700;
}

.mh-core-disc {
  fill: var(--xx-surface);
  stroke: var(--xx-border-strong);
  stroke-width: 1.1;
}

.mh-core-dashed {
  fill: none;
  stroke: var(--xx-gold);
  stroke-width: 0.7;
  stroke-dasharray: 2 3;
  opacity: 0.65;
}

.mh-core-title {
  font-family: var(--font-serif);
  font-size: 13.5px;
  font-weight: 700;
  fill: var(--xx-seal);
}

.mh-core-sub {
  font-size: 8.5px;
  font-weight: 600;
  fill: var(--sl-color-gray-2);
}

.mh-compass-legend {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.7rem;
  color: var(--sl-color-gray-3);
}

.mh-compass-legend span {
  display: inline-flex;
  align-items: center;
  gap: 0.24rem;
}

.mh-leg-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  display: inline-block;
}

.mh-leg-dot.is-upper {
  background: var(--xx-seal);
}

.mh-leg-dot.is-lower {
  background: var(--xx-gold);
}

/* 结果元信息栏 */
.mh-meta-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.45rem 0.75rem;
  font-size: 0.84rem;
}

.mh-meta-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.65rem;
}

.mh-meta-main {
  line-height: 1.45;
}

.mh-res-actions {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-shrink: 0;
}

.mh-mini-btn {
  min-height: 1.9rem;
  padding: 0.2rem 0.6rem;
  font-size: 0.76rem;
}

.mh-q-line {
  margin-top: 0.28rem;
  font-size: 0.83rem;
  color: var(--xx-seal);
  font-weight: 600;
}

.mh-basis {
  margin: 0.35rem 0 0.85rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px dashed var(--xx-border);
  font-size: 0.77rem;
  line-height: 1.5;
  color: var(--sl-color-gray-3);
}

/* 本/互/变 三卦级联卡片 */
.mh-three-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0;
}

.mh-stage-card {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding: 0.25rem 1rem;
  animation: xt-fade-up 0.42s cubic-bezier(0.22, 1, 0.36, 1) var(--stage-delay, 0ms) both;
}

.mh-stage-card:first-child {
  padding-left: 0;
}

.mh-stage-card:last-child {
  padding-right: 0;
}

.mh-stage-card + .mh-stage-card {
  border-left: 1px dashed var(--xx-border);
}

.mh-stage-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem;
}

.mh-stage-lbl {
  font-size: 0.79rem;
  font-weight: 700;
  color: var(--sl-color-gray-2);
}

.mh-hex-hero {
  display: flex;
  align-items: center;
  gap: 0.72rem;
  padding: 0.65rem 0.72rem;
  border-radius: 0.58rem;
  background: var(--xx-surface-soft);
  border: 1px solid var(--xx-border);
}

/* 六爻实画卦象 */
.mh-yao-stack {
  display: flex;
  flex-direction: column;
  gap: 0.22rem;
  width: 3.45rem;
  flex-shrink: 0;
}

.mh-yao-line {
  position: relative;
  display: flex;
  align-items: center;
  width: 2.75rem;
  height: 0.34rem;
  transform-origin: center;
  animation: xt-ink-draw 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.mh-yao-line.is-split {
  margin-bottom: 0.14rem;
}

.mh-y-solid {
  width: 100%;
  height: 100%;
  border-radius: 1.5px;
  background: var(--sl-color-white);
}

.mh-y-half {
  width: 42%;
  height: 100%;
  border-radius: 1.5px;
  background: var(--sl-color-white);
}

.mh-y-gap {
  width: 16%;
}

.mh-yao-line.is-moving .mh-y-solid,
.mh-yao-line.is-moving .mh-y-half {
  background: var(--xx-seal);
}

.mh-yao-line.is-changed .mh-y-solid,
.mh-yao-line.is-changed .mh-y-half {
  background: var(--xx-gold);
}

.mh-y-mark {
  position: absolute;
  right: -0.78rem;
  font-style: normal;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--xx-seal);
  line-height: 1;
  animation: xt-seal-pulse 2.2s ease-in-out infinite;
}

.mh-y-chg-dot {
  position: absolute;
  right: -0.58rem;
  width: 0.34rem;
  height: 0.34rem;
  border-radius: 50%;
  background: var(--xx-gold);
}

.mh-hero-right {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.32rem;
}

.mh-hex-name {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.35rem;
  font-family: var(--font-serif);
}

.mh-hex-name strong {
  font-size: 1.04rem;
  color: var(--sl-color-white);
}

.mh-hex-name small {
  font-size: 0.7rem;
  color: var(--sl-color-gray-3);
  white-space: nowrap;
}

.mh-trigrams {
  display: flex;
  flex-direction: column;
  gap: 0.18rem;
  font-size: 0.74rem;
}

.mh-tri-row {
  display: flex;
  align-items: center;
  gap: 0.28rem;
  color: var(--sl-color-gray-2);
}

.mh-tri-sym {
  font-size: 0.98rem;
  line-height: 1;
  color: var(--xx-seal);
}

.mh-ty-tag {
  margin-left: auto;
  font-style: normal;
  font-size: 0.66rem;
  padding: 0.04rem 0.34rem;
  border-radius: 0.25rem;
  font-weight: 700;
}

.mh-ty-tag.is-ti {
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
}

.mh-ty-tag.is-yong {
  background: var(--xx-gold-soft);
  color: var(--xx-gold);
}

.mh-stage-note {
  margin: 0;
  font-size: 0.81rem;
  line-height: 1.58;
  color: var(--sl-color-gray-1);
}

.mh-gua-box {
  margin: auto 0 0;
  padding-top: 0.45rem;
  border-top: 1px dashed var(--xx-border);
}

.mh-gua-head,
.mh-info-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.3rem 0.6rem;
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
  margin-bottom: 0.2rem;
}

.mh-doc-link {
  font-size: 0.74rem;
  color: var(--xx-seal);
  text-decoration: none;
  font-weight: 600;
  white-space: nowrap;
}

.mh-doc-link:hover {
  text-decoration: underline;
}

.mh-gua-ci {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 0.8rem;
  line-height: 1.56;
  color: var(--sl-color-white);
}

.mh-daxiang,
.mh-plain {
  margin: 0.2rem 0 0;
  font-size: 0.75rem;
  line-height: 1.52;
  color: var(--sl-color-gray-2);
}

/* 体用五行演变时间轴 */
.mh-flow-strip {
  margin-top: 0.92rem;
  padding: 0.68rem 0.78rem;
  border-radius: 0.58rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 0.45rem;
}

.mh-flow-node {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.26rem;
  padding: 0.42rem 0.5rem;
  border-radius: 0.46rem;
  background: var(--xx-surface);
  border: 1px solid var(--xx-border);
  text-align: center;
}

.mh-flow-step {
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--sl-color-gray-3);
}

.mh-flow-els {
  display: flex;
  align-items: center;
  gap: 0.26rem;
  font-size: 0.78rem;
  color: var(--sl-color-gray-2);
}

.mh-flow-els b {
  margin-left: 0.14rem;
}

.mh-flow-vs {
  color: var(--sl-color-gray-4);
}

.mh-flow-arrow {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--xx-gold);
}

.mh-overall {
  margin-top: 0.7rem;
  padding: 0.72rem 0.9rem;
  border-radius: 0.58rem;
  background: var(--xx-surface-soft);
  font-size: 0.84rem;
  line-height: 1.65;
}

.mh-classic-block {
  margin-top: 0.8rem;
}

.mh-classic-grid,
.mh-img-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.7rem;
}

.mh-expand-toggle {
  font-size: 0.76rem;
  min-height: 1.85rem;
}

.mh-sec-heading {
  margin: 0 0 0.45rem;
  font-family: var(--font-serif);
  font-size: 0.9rem;
  color: var(--sl-color-white);
}

.mh-quote-stack {
  display: flex;
  flex-direction: column;
  gap: 0.58rem;
}

.mh-info-card,
.mh-img-card {
  padding: 0.72rem 0.84rem;
  border-radius: 0.55rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
  transition: border-color 0.16s ease;
}

.mh-info-card:hover,
.mh-img-card:hover {
  border-color: var(--xx-border-strong);
}

.mh-yao-ci,
.mh-quote {
  margin: 0.22rem 0 0;
  font-family: var(--font-serif);
  font-size: 0.86rem;
  line-height: 1.62;
  color: var(--sl-color-white);
}

.mh-season-tags {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--sl-color-gray-2);
}

.mh-plain-lg {
  margin: 0.28rem 0 0;
  font-size: 0.8rem;
  line-height: 1.6;
  color: var(--sl-color-gray-2);
}

.mh-dl {
  margin: 0.35rem 0 0;
  display: grid;
  grid-template-columns: 2.8rem minmax(0, 1fr);
  gap: 0.22rem 0.5rem;
  font-size: 0.78rem;
  line-height: 1.5;
}

.mh-dl dt {
  color: var(--xx-gold);
  font-weight: 700;
}

.mh-dl dd {
  margin: 0;
  color: var(--sl-color-gray-1);
}

@media (max-width: 860px) {
  .mh-cast-grid {
    grid-template-columns: 1fr;
  }

  .mh-compass-wrap {
    width: 10.2rem;
    height: 10.2rem;
  }

  .mh-three-grid,
  .mh-classic-grid,
  .mh-img-grid {
    grid-template-columns: 1fr;
  }

  .mh-stage-card {
    padding: 0.85rem 0;
  }

  .mh-stage-card:first-child {
    padding-top: 0.1rem;
  }

  .mh-stage-card + .mh-stage-card {
    border-left: none;
    border-top: 1px dashed var(--xx-border);
  }

  .mh-flow-strip {
    grid-template-columns: 1fr;
  }

  .mh-flow-arrow {
    text-align: center;
    transform: rotate(90deg);
  }
}

@media (max-width: 640px) {
  .mh-top-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .mh-top-actions .is-primary {
    flex: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mh-compass-rotor,
  .mh-sector-upright,
  .mh-res-refreshing {
    transition: none;
  }

  .mh-compass-rotor,
  .mh-sector-upright,
  .mh-ink-ripple,
  .mh-stage-card,
  .mh-yao-line,
  .mh-y-mark,
  .mh-clock-dot.is-casting {
    animation: none !important;
  }
}
</style>
