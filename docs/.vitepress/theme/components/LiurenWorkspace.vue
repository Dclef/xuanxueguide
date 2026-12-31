<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useData } from 'vitepress';
import {
  BIFA_100,
  BRANCHES,
  CELESTIAL_GENERALS,
  LIUQIN_EN,
  MONTH_GENERAL_META,
  castLiuren,
  type LiurenPalace,
  type LiurenResult,
} from '../lib/liuren';
import { LIUREN_CLASSICS } from '../lib/liurenClassics';
import { loadLiurenClassics } from '../lib/divinationClassicsCache';
import { BRANCH_EN_SHORT, fmtGz, fmtJieShort } from '../lib/i18n';
import LiurenClassicalMatcher from './LiurenClassicalMatcher.vue';

type LrTab = 'summary' | 'classics_ref' | 'bifa' | 'books';

interface HistoryItem {
  key: string;
  ts: number;
  label: string;
  manualYueJiangIdx: number | null;
  forceDayNight: 'auto' | 'day' | 'night';
  topic: string;
}

const HISTORY_KEY = 'xx_liuren_history_v1';

// 传统方盘 4x4 排布（上南巳午未申，下北寅丑子亥）
const RING_CELLS: Array<{ branchIdx: number; row: number; col: number }> = [
  { branchIdx: 5, row: 1, col: 1 }, // 巳
  { branchIdx: 6, row: 1, col: 2 }, // 午
  { branchIdx: 7, row: 1, col: 3 }, // 未
  { branchIdx: 8, row: 1, col: 4 }, // 申
  { branchIdx: 9, row: 2, col: 4 }, // 酉
  { branchIdx: 10, row: 3, col: 4 }, // 戌
  { branchIdx: 11, row: 4, col: 4 }, // 亥
  { branchIdx: 0, row: 4, col: 3 }, // 子
  { branchIdx: 1, row: 4, col: 2 }, // 丑
  { branchIdx: 2, row: 4, col: 1 }, // 寅
  { branchIdx: 3, row: 3, col: 1 }, // 卯
  { branchIdx: 4, row: 2, col: 1 }, // 辰
];

const { lang } = useData();
const isEn = computed(() => lang.value.startsWith('en'));
const tr = (zh: string, en: string) => (isEn.value ? en : zh);

function toLocalInputValue(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function parseLocalInput(val: string): Date {
  const m = val.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return new Date();
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), 0);
}

const topic = ref('');
const datetimeInput = ref(toLocalInputValue(new Date()));
const manualYueJiang = ref<number>(-1);
const forceDayNight = ref<'auto' | 'day' | 'night'>('auto');

const result = ref<LiurenResult | null>(null);
const selectedEarthIdx = ref<number>(0);
const activeTab = ref<LrTab>('summary');
const showLegend = ref(false);
const showAllBifa = ref(false);
const bifaQuery = ref('');
const isCasting = ref(false);
const castStageText = ref('');
const spinTick = ref(0);
const castSeq = ref(0);
const copied = ref(false);
const history = ref<HistoryItem[]>([]);

let timers: Array<ReturnType<typeof setTimeout>> = [];
function clearTimers() {
  for (const t of timers) clearTimeout(t);
  timers = [];
}
function schedule(fn: () => void, ms: number) {
  timers.push(setTimeout(fn, ms));
}

onMounted(() => {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) history.value = parsed.slice(0, 6);
    }
  } catch {
    // ignore storage errors
  }
  // 后台预热 322 则六壬古案库
  if (typeof window !== 'undefined') {
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
    const warm = () => {
      loadLiurenClassics().catch(() => {});
    };
    if (idle) idle(warm);
    else setTimeout(warm, 800);
  }
});

onBeforeUnmount(() => clearTimers());

function setNow() {
  datetimeInput.value = toLocalInputValue(new Date());
}

function ringPt(idx: number, r: number) {
  // 巳在左上偏南，顺时针 12 支，每支 30°
  const deg = (idx - 6) * 30;
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: 100 + Math.cos(rad) * r, y: 100 + Math.sin(rad) * r };
}

function saveHistory(res: LiurenResult, ts: number) {
  const chuanTxt = res.transmissions.map((t) => t.branch).join('');
  const label = `${res.dayGz}·${res.hourBranch}时 · ${chuanTxt}`;
  const entry: HistoryItem = {
    key: `${ts}-${res.yueJiangIdx}-${forceDayNight.value}`,
    ts,
    label,
    manualYueJiangIdx: manualYueJiang.value >= 0 ? manualYueJiang.value : null,
    forceDayNight: forceDayNight.value,
    topic: topic.value.trim(),
  };
  history.value = [entry, ...history.value.filter((h) => h.key !== entry.key)].slice(0, 6);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value));
  } catch {
    // ignore
  }
}

function runCast(overrideDate?: Date) {
  const dt = overrideDate ?? parseLocalInput(datetimeInput.value);
  if (overrideDate) datetimeInput.value = toLocalInputValue(overrideDate);
  const computedRes = castLiuren(dt, {
    manualYueJiangIdx: manualYueJiang.value >= 0 ? manualYueJiang.value : null,
    forceDayNight: forceDayNight.value,
  });

  clearTimers();
  isCasting.value = true;
  spinTick.value++;
  castStageText.value = tr('① 月将加占时，旋转天盘…', '① Placing Month General on Hour…');

  schedule(() => {
    castStageText.value = tr('② 依据十干寄宫立四课…', '② Forming Four Lessons…');
  }, 260);
  schedule(() => {
    castStageText.value = tr('③ 九宗门推演初中末三传…', '③ Deriving Three Transmissions…');
  }, 520);
  schedule(() => {
    castStageText.value = tr('④ 昼夜贵人顺逆布十二天将…', '④ Placing 12 Celestial Generals…');
  }, 750);
  schedule(() => {
    result.value = computedRes;
    selectedEarthIdx.value = computedRes.hourBranchIdx;
    activeTab.value = 'summary';
    castSeq.value++;
    isCasting.value = false;
    castStageText.value = '';
    saveHistory(computedRes, dt.getTime());
  }, 960);
}

function replayHistory(item: HistoryItem) {
  manualYueJiang.value = item.manualYueJiangIdx ?? -1;
  forceDayNight.value = item.forceDayNight;
  topic.value = item.topic;
  runCast(new Date(item.ts));
}

function clearHistory() {
  history.value = [];
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

function clearResult() {
  clearTimers();
  isCasting.value = false;
  castStageText.value = '';
  result.value = null;
}

const currentPalace = computed<LiurenPalace | null>(() => {
  if (!result.value) return null;
  return result.value.palaces[selectedEarthIdx.value] ?? result.value.palaces[0] ?? null;
});

const fourLessonsRtl = computed(() => {
  if (!result.value) return [];
  return [result.value.lessons[3], result.value.lessons[2], result.value.lessons[1], result.value.lessons[0]];
});

const filteredBifa = computed(() => {
  const q = bifaQuery.value.trim();
  if (!q) return BIFA_100;
  return BIFA_100.filter((l) => l.num.includes(q) || l.verse.includes(q));
});

const ringDelay = (branchIdx: number) => `${((branchIdx + 12) % 12) * 32}ms`;

function genMeta(name: string) {
  return CELESTIAL_GENERALS[name];
}

function genClass(name: string): string {
  const n = CELESTIAL_GENERALS[name]?.nature;
  return n === 'auspicious' ? 'is-gen-good' : n === 'inauspicious' ? 'is-gen-bad' : 'is-gen-mid';
}

function generalLabel(name: string, short = false): string {
  const meta = CELESTIAL_GENERALS[name];
  if (!meta) return name;
  if (isEn.value) return short ? meta.en.slice(0, 4) : meta.en;
  return short ? meta.short : meta.zh;
}

async function copySummary() {
  if (!result.value) return;
  const r = result.value;
  const lines = [
    `【大六壬排课】${r.datetime}（${r.lunarLabel}）`,
    topic.value.trim() ? `所占：${topic.value.trim()}` : '',
    `四柱：${r.yearGz} ${r.monthGz} ${r.dayGz} ${r.hourGz}`,
    `月将：${r.yueJiangBranch}（${r.yueJiangName} · ${r.prevQiName}后）加占时 ${r.hourBranch} · ${r.isDayGui ? '昼贵' : '夜贵'}${r.guiRenBranch}（${r.guiRenForward ? '顺' : '逆'}）`,
    `旬空：${r.voidBranches.join('')} · 宗门：${r.zongMen}（${r.keTi.join('、')}）`,
    `四课（右→左）：${r.lessons.slice().reverse().map((l) => `${l.upperBranch}/${l.lowerLabel}(${l.general})`).join('  ')}`,
    `三传：${r.transmissions.map((t) => `${t.stage} ${t.dunGan}${t.branch}·${t.general}·${t.liuQin}${t.isVoid ? '[空]' : ''}`).join('  →  ')}`,
    `神煞：禄${r.shenSha.lu} 刃${r.shenSha.ren} 德${r.shenSha.de} 马${r.shenSha.horse} 桃${r.shenSha.peach}`,
  ].filter(Boolean);
  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    copied.value = true;
    setTimeout(() => (copied.value = false), 1600);
  } catch {
    // ignore
  }
}
</script>

<template>
  <div class="xt-wrap lr-page">
    <header class="xt-header">
      <div>
        <div class="xt-title-row">
          <span class="xt-seal">{{ tr('六壬', 'LR') }}</span>
          <h1 class="xt-title">{{ tr('大六壬排课', 'Da Liu Ren') }}</h1>
        </div>
        <p class="xt-subtitle">
          {{
            tr(
              '中气换将 · 天圆地方双层式盘 · 四课三传九宗门 · 联动 322 则《断案》《指南》古案与《毕法赋》',
              'Heaven-Earth Plate · Four Lessons & Three Transmissions · 322 Classical Cases & Bifa Fu',
            )
          }}
        </p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" :href="isEn ? '/en/qimen' : '/qimen'">{{ tr('奇门遁甲 →', 'Qimen Dunjia →') }}</a>
        <a class="xt-btn" href="/docs/毕法赋/000毕法赋" target="_self">{{ tr('《毕法赋》原文 ↗', 'Bifa Fu ↗') }}</a>
      </div>
    </header>

    <!-- 起课控制区 + 天圆地方旋转式盘动画 -->
    <section class="xt-card" :aria-label="tr('大六壬起课设置', 'Da Liu Ren cast controls')">
      <div class="lr-top-bar">
        <div class="xt-seg-group" role="tablist" :aria-label="tr('昼夜贵人', 'Day/Night Nobleman')">
          <button
            v-for="opt in ([
              { v: 'auto', zh: '自动昼夜贵', en: 'Auto' },
              { v: 'day', zh: '强制昼贵', en: 'Day' },
              { v: 'night', zh: '强制夜贵', en: 'Night' },
            ] as const)"
            :key="opt.v"
            type="button"
            class="xt-seg"
            :class="{ 'is-active': forceDayNight === opt.v }"
            @click="forceDayNight = opt.v"
          >
            {{ tr(opt.zh, opt.en) }}
          </button>
        </div>

        <div class="lr-top-actions">
          <button v-if="result" type="button" class="xt-btn" @click="clearResult">
            {{ tr('清空课盘', 'Clear') }}
          </button>
          <button type="button" class="xt-btn is-primary" :disabled="isCasting" @click="runCast()">
            {{ isCasting ? tr('演转式盘中…', 'Casting…') : tr('立即起课', 'Cast Lesson') }}
          </button>
        </div>
      </div>

      <div class="lr-form-grid">
        <div class="lr-fields">
          <div class="xt-field">
            <label for="lr-topic">{{ tr('所占事项（选填，仅存本地）', 'Question / Topic (optional, local only)') }}</label>
            <input
              id="lr-topic"
              v-model="topic"
              type="text"
              class="xt-input"
              :placeholder="tr('如：求职面试结果、出行平安、合作进展', 'e.g., interview outcome, travel, project shift')"
            />
          </div>

          <div class="lr-row-2">
            <div class="lr-time-wrap">
              <div class="xt-field lr-dt-field">
                <label for="lr-dt">{{ tr('占时（23:00 换日）', 'Cast Time (day turns at 23:00)') }}</label>
                <input id="lr-dt" v-model="datetimeInput" type="datetime-local" class="xt-input" />
              </div>
              <button type="button" class="xt-btn lr-now-btn" @click="setNow">
                {{ tr('此刻', 'Now') }}
              </button>
            </div>

            <div class="xt-field">
              <label for="lr-yj">{{ tr('月将选择（默认过中气换将）', 'Month General (auto at major term)') }}</label>
              <select id="lr-yj" v-model.number="manualYueJiang" class="xt-input">
                <option :value="-1">{{ tr('自动 · 过中气换将', 'Auto · Exact Major Term') }}</option>
                <option v-for="(b, idx) in BRANCHES" :key="b" :value="idx">
                  {{
                    isEn
                      ? `${BRANCH_EN_SHORT[b] || b} (${MONTH_GENERAL_META[b].nameEn} · ${fmtJieShort(MONTH_GENERAL_META[b].jieQi, true)})`
                      : `${b}（${MONTH_GENERAL_META[b].name} · ${MONTH_GENERAL_META[b].jieQi}）`
                  }}
                </option>
              </select>
            </div>
          </div>

          <!-- 30 秒看懂大六壬导读 -->
          <div class="lr-quick-guide">
            <strong>{{ tr('三步看懂大六壬：', '3-Step Quick Read:') }}</strong>
            <span>{{ tr('① 三传：初传看起因，中传看过程，末传看结局', '① Transmissions: Start → Process → Outcome') }}</span>
            <span>{{ tr('② 四课：从右向左看，前两课代表我方(日干)，后两课代表对方(日支)', '② Four Lessons (R→L): Right 2 = You, Left 2 = Other') }}</span>
            <span>{{ tr('③ 天将：青龙/贵人/六合偏吉，白虎/腾蛇/玄武偏防阻', '③ Generals: Dragon/Noble aid; Tiger/Snake warn') }}</span>
          </div>
        </div>

        <!-- 传统天圆地方旋转式盘动画（圆天盘覆于方地盘之上） -->
        <div class="lr-disc-box" :aria-label="tr('天圆地方六壬式盘', 'Heaven-Earth ShiPan')">
          <div class="lr-disc-wrap">
            <template v-if="spinTick > 0">
              <span :key="`lr-rip-a-${spinTick}`" class="lr-ripple is-first" aria-hidden="true"></span>
              <span :key="`lr-rip-b-${spinTick}`" class="lr-ripple is-second" aria-hidden="true"></span>
            </template>
            <svg class="lr-disc-svg" viewBox="0 0 200 200" role="img" :aria-label="tr('六壬天圆地方盘', 'ShiPan disc')">
              <!-- 外方地盘 -->
              <rect x="8" y="8" width="184" height="184" rx="18" class="lr-earth-plate" />
              <rect x="16" y="16" width="168" height="168" rx="13" class="lr-earth-inner" />
              <!-- 旋转圆天盘 -->
              <g
                :key="`lr-heaven-${spinTick}`"
                class="lr-heaven-rotor"
                :class="{ 'is-spinning': isCasting && spinTick > 0 }"
              >
                <circle cx="100" cy="100" r="78" class="lr-heaven-circle" />
                <circle cx="100" cy="100" r="52" class="lr-heaven-ring" />
                <g v-for="(b, idx) in BRANCHES" :key="b">
                  <text
                    :x="ringPt(idx, 65).x"
                    :y="ringPt(idx, 65).y + 4"
                    text-anchor="middle"
                    class="lr-disc-branch"
                    :class="{ 'is-yj': result && result.yueJiangIdx === idx }"
                  >
                    {{ b }}
                  </text>
                </g>
              </g>
              <circle cx="100" cy="100" r="42" class="lr-core-bg" />
              <polygon points="100,20 95,12 105,12" class="lr-notch" aria-hidden="true" />
              <text x="100" y="96" text-anchor="middle" class="lr-core-title">
                {{
                  isCasting
                    ? tr('月将加时', 'Turning')
                    : result
                      ? `${result.yueJiangBranch}加${result.hourBranch}`
                      : tr('式盘待起', 'Ready')
                }}
              </text>
              <text x="100" y="114" text-anchor="middle" class="lr-core-sub">
                {{ result ? (isEn ? result.zongMenEn : result.zongMen) : tr('天覆地载', 'Heaven / Earth') }}
              </text>
            </svg>
          </div>
          <span class="lr-stage-caption" :class="{ 'is-live': isCasting }">
            {{
              isCasting
                ? castStageText
                : result
                  ? tr(`已落课：${result.yueJiangBranch}(${result.yueJiangName}) 加占时 ${result.hourBranch}`, `General ${result.yueJiangBranch} placed on ${result.hourBranch}`)
                  : tr('点击「立即起课」，天盘旋加占时', 'Click Cast Lesson to rotate Heaven disc')
            }}
          </span>
        </div>
      </div>

      <div v-if="history.length" class="lr-history">
        <span class="lr-hist-label">{{ tr('最近起课', 'Recent') }}</span>
        <div class="lr-hist-list">
          <button v-for="item in history" :key="item.key" type="button" class="lr-hist-chip" @click="replayHistory(item)">
            {{ item.label }}
          </button>
        </div>
        <button type="button" class="lr-hist-clear" @click="clearHistory">{{ tr('清空记录', 'Clear') }}</button>
      </div>
    </section>

    <!-- 课盘结果区 -->
    <section
      v-if="result"
      :key="`lr-res-${castSeq}`"
      class="xt-card xt-reveal"
      :class="{ 'lr-refreshing': isCasting }"
      :aria-label="tr('大六壬课盘结果', 'Da Liu Ren lesson result')"
    >
      <div class="lr-meta-bar">
        <div>
          <div class="lr-meta-headline">
            <span class="lr-zm-badge">{{ isEn ? result.zongMenEn : result.zongMen }}</span>
            <span v-for="(k, i) in result.keTi" :key="k" class="lr-kt-badge">
              {{ isEn ? result.keTiEn[i] : k }}
            </span>
            <span class="lr-meta-sub">{{ result.datetime }} · {{ isEn ? result.lunarLabelEn : result.lunarLabel }}</span>
          </div>
          <div class="lr-meta-chips">
            <span>{{ tr('四柱', 'Pillars') }}：{{ fmtGz(result.yearGz, isEn) }} {{ fmtGz(result.monthGz, isEn) }} {{ fmtGz(result.dayGz, isEn) }} {{ fmtGz(result.hourGz, isEn) }}</span>
            <span>{{ tr('月将', 'General') }}：{{ result.yueJiangBranch }}（{{ isEn ? result.yueJiangNameEn : result.yueJiangName }} · {{ fmtJieShort(result.prevQiName, isEn) }}）</span>
            <span>{{ tr('贵人', 'Noble') }}：{{ result.isDayGui ? tr('昼贵', 'Day ') : tr('夜贵', 'Night ') }}{{ result.guiRenBranch }}（{{ result.guiRenForward ? tr('顺', 'CW') : tr('逆', 'CCW') }}）</span>
            <span>{{ tr('旬空', 'Void') }}：{{ result.voidBranches.join('') }}</span>
          </div>
        </div>
        <div class="lr-meta-actions">
          <button type="button" class="xt-btn" @click="showLegend = !showLegend">
            {{ showLegend ? tr('隐藏图例', 'Hide Legend') : tr('看不懂？看图例', 'How to Read?') }}
          </button>
          <button type="button" class="xt-btn" @click="copySummary">
            {{ copied ? tr('已复制', 'Copied') : tr('复制摘要', 'Copy') }}
          </button>
          <button type="button" class="xt-btn" @click="clearResult">{{ tr('清空', 'Clear') }}</button>
        </div>
      </div>

      <!-- 一分钟白话读课卡 -->
      <div class="lr-plain-card">
        <div class="lr-plain-head">
          <strong>{{ tr('一分钟白话读课', 'Plain-Language Overview') }}</strong>
          <span class="lr-plain-method">{{ isEn ? result.methodNoteEn : result.methodNote }}</span>
        </div>
        <div class="lr-plain-flow">
          <div v-for="(t, i) in result.transmissions" :key="t.stage" class="lr-pf-step">
            <em>
              {{
                i === 0
                  ? tr('① 起因（初传）', '① Start (1st)')
                  : i === 1
                    ? tr('② 发展（中传）', '② Process (2nd)')
                    : tr('③ 结局（末传）', '③ Outcome (3rd)')
              }}
            </em>
            <strong>
              {{ t.dunGan }}{{ t.branch }} ·
              <span :class="genClass(t.general)">{{ generalLabel(t.general) }}</span>
              <small>({{ isEn ? LIUQIN_EN[t.liuQin] : t.liuQin }}{{ t.isVoid ? tr('·空', '·Void') : '' }})</small>
            </strong>
          </div>
        </div>
      </div>

      <!-- 可展开盘面解剖图例 -->
      <div v-if="showLegend" class="lr-legend-box">
        <div class="lr-legend-sample">
          <div class="lr-ls-row"><span class="is-gen-bad">↖ <b>虎</b>（十二天将）</span><span><b>初/中/末 · 空</b> ↗</span></div>
          <div class="lr-ls-mid"><b>未</b> <small>癸</small>（天盘支 + 旬遁干）</div>
          <div class="lr-ls-row"><span>↙ <b>亥</b>（地盘支）</span><span><b>将/时/干/支</b> ↘</span></div>
        </div>
        <div class="lr-legend-tips">
          <p><strong>{{ tr('看盘顺序与符号：', 'Reading Order & Symbols:') }}</strong></p>
          <p>{{ tr('· 先看中央「初→中→末」三传，了解事情如何起、怎么变、往哪落。', '· Read 1st → 2nd → 3rd transmissions first for event trajectory.') }}</p>
          <p>{{ tr('· 再看中央下方「四课」（传统从右向左）：右一二课看我方（日干），左三四课看对方/环境（日支）。', '· Read Four Lessons right-to-left: right pair = You (Day Stem), left pair = Other/Context (Day Branch).') }}</p>
          <p>{{ tr('· 标记：「将」= 月将、「时」= 占时位、「干」= 日干寄宫、「支」= 日支、「空」= 旬空（暂时未实）。', '· Tags: 将=General, 时=Hour, 干=Stem Lodge, 支=Day Branch, 空=Void.') }}</p>
        </div>
      </div>

      <!-- 主式盘（左：四方天地盘 + 中央四课三传；右：选中宫位 + 三传卡） -->
      <div class="lr-board-layout">
        <div class="lr-plate-grid" role="grid" :aria-label="tr('大六壬天地式盘', 'Heaven-Earth Plate')">
          <button
            v-for="cell in RING_CELLS"
            :key="cell.branchIdx"
            type="button"
            class="lr-p-cell"
            :class="{
              'is-selected': selectedEarthIdx === cell.branchIdx,
              'is-chuan': result.palaces[cell.branchIdx].inChuan.length > 0,
              'is-void': result.palaces[cell.branchIdx].isVoid,
            }"
            :style="{ gridRow: cell.row, gridColumn: cell.col, animationDelay: ringDelay(cell.branchIdx) }"
            @click="selectedEarthIdx = cell.branchIdx"
          >
            <div class="lr-pc-top">
              <span class="lr-pc-gen" :class="genClass(result.palaces[cell.branchIdx].general)">
                {{ generalLabel(result.palaces[cell.branchIdx].general, true) }}
              </span>
              <span class="lr-pc-badges">
                <em v-for="c in result.palaces[cell.branchIdx].inChuan" :key="c" class="lr-c-dot">{{ c }}</em>
                <em v-if="result.palaces[cell.branchIdx].isVoid" class="lr-v-dot">空</em>
              </span>
            </div>
            <div class="lr-pc-mid">
              <strong class="lr-pc-heaven">{{ result.palaces[cell.branchIdx].heavenBranch }}</strong>
              <small class="lr-pc-dun">{{ result.palaces[cell.branchIdx].dunGan }}</small>
            </div>
            <div class="lr-pc-bot">
              <span class="lr-pc-earth">{{ result.palaces[cell.branchIdx].earthBranch }}</span>
              <span class="lr-pc-tags">
                <template v-if="result.palaces[cell.branchIdx].isYueJiang">{{ tr('将', 'G') }}</template>
                <template v-if="result.palaces[cell.branchIdx].isZhanShi">{{ tr('时', 'H') }}</template>
                <template v-if="result.palaces[cell.branchIdx].isDayBranch">{{ tr('支', 'B') }}</template>
                <template v-if="result.palaces[cell.branchIdx].isDayJiGong">{{ tr('干', 'S') }}</template>
              </span>
            </div>
          </button>

          <!-- 式盘中心：三传 + 四课（右→左） -->
          <div class="lr-plate-center">
            <div class="lr-chuan-box">
              <div v-for="t in result.transmissions" :key="t.stage" class="lr-chuan-row">
                <span class="lr-ch-stage">{{ isEn ? t.stageEn : t.stage }}</span>
                <span class="lr-ch-gz">{{ t.dunGan }}<strong>{{ t.branch }}</strong></span>
                <span class="lr-ch-gen" :class="genClass(t.general)">{{ generalLabel(t.general, true) }}</span>
                <span class="lr-ch-lq">{{ isEn ? LIUQIN_EN[t.liuQin] : t.liuQin }}</span>
                <em v-if="t.isVoid" class="lr-v-dot">空</em>
              </div>
            </div>

            <div class="lr-sike-box" :aria-label="tr('四课（右至左）', 'Four Lessons (right to left)')">
              <div v-for="l in fourLessonsRtl" :key="l.index" class="lr-sike-col" :class="{ 'has-ke': l.relation !== '无' }">
                <span class="lr-sk-gen" :class="genClass(l.general)">{{ generalLabel(l.general, true) }}</span>
                <strong class="lr-sk-up">{{ l.upperBranch }}</strong>
                <span class="lr-sk-lo">{{ l.lowerLabel }}</span>
                <span
                  class="lr-sk-rel"
                  :title="l.relation === '贼' ? tr('下贼上', 'Bottom controls Top') : l.relation === '克' ? tr('上克下', 'Top controls Bottom') : ''"
                >
                  {{ l.relation === '无' ? '·' : isEn ? (l.relation === '贼' ? 'Z' : 'K') : l.relation }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <aside class="lr-inspector">
          <div class="lr-ins-sec">
            <h3>{{ tr('三传详析', 'Three Transmissions') }}</h3>
            <div class="lr-trans-cards">
              <div v-for="t in result.transmissions" :key="t.stage" class="lr-tr-card">
                <div class="lr-tr-head">
                  <strong>{{ isEn ? t.stageEn : t.stage }} · {{ t.dunGan }}{{ t.branch }}</strong>
                  <span :class="['lr-gen-pill', genClass(t.general)]">{{ generalLabel(t.general) }}</span>
                </div>
                <p class="lr-tr-meta">
                  {{ tr('六亲', 'Relation') }}：{{ isEn ? LIUQIN_EN[t.liuQin] : t.liuQin }} ·
                  {{ tr('乘地', 'Seat') }}：{{ t.earthUnder }} ·
                  {{ t.isVoid ? tr('旬空', 'Void') : tr('填实', 'Solid') }}
                </p>
              </div>
            </div>
          </div>

          <div v-if="currentPalace" class="lr-ins-sec">
            <h3>
              {{ tr('宫位', 'Palace') }} · {{ tr('地', 'E:') }}{{ currentPalace.earthBranch }} / {{ tr('天', 'H:') }}{{ currentPalace.heavenBranch }}
            </h3>
            <p class="lr-p-detail">
              <strong>{{ generalLabel(currentPalace.general) }}</strong>
              — {{ isEn ? genMeta(currentPalace.general)?.meaningEn : genMeta(currentPalace.general)?.meaning }}
            </p>
            <p class="lr-p-sub">
              {{ tr('旬遁', 'DunGan') }}：{{ currentPalace.dunGan }}
              <template v-if="currentPalace.isVoid"> · {{ tr('旬空', 'Void') }}</template>
              <template v-if="currentPalace.isYueJiang"> · {{ tr('月将', 'Month General') }}</template>
              <template v-if="currentPalace.isZhanShi"> · {{ tr('占时位', 'Cast Hour') }}</template>
            </p>
          </div>

          <div class="lr-ins-sec">
            <h3>{{ tr('核心神煞', 'Key Stars') }}</h3>
            <div class="lr-ss-grid">
              <span><em>{{ tr('禄', 'Lu') }}</em>{{ result.shenSha.lu }}</span>
              <span><em>{{ tr('刃', 'Ren') }}</em>{{ result.shenSha.ren }}</span>
              <span><em>{{ tr('德', 'De') }}</em>{{ result.shenSha.de }}</span>
              <span><em>{{ tr('马', 'Horse') }}</em>{{ result.shenSha.horse }}</span>
              <span><em>{{ tr('桃', 'Peach') }}</em>{{ result.shenSha.peach }}</span>
              <span><em>{{ tr('空', 'Void') }}</em>{{ result.shenSha.voidBranches.join('') }}</span>
            </div>
          </div>
        </aside>
      </div>

      <!-- 底部页签（新增仿八字「古籍参考」） -->
      <div class="lr-tabs">
        <button type="button" class="lr-tab" :class="{ 'is-active': activeTab === 'summary' }" @click="activeTab = 'summary'">
          {{ tr('四课总览', 'Four Lessons') }}
        </button>
        <button type="button" class="lr-tab" :class="{ 'is-active': activeTab === 'classics_ref' }" @click="activeTab = 'classics_ref'">
          {{ tr('古籍参考', 'Classics Ref') }}
          <span class="lr-tab-n">322</span>
        </button>
        <button type="button" class="lr-tab" :class="{ 'is-active': activeTab === 'bifa' }" @click="activeTab = 'bifa'">
          {{ tr('《毕法赋》参断', 'Bifa Fu') }}
          <span class="lr-tab-n">{{ result.bifaMatches.length }}</span>
        </button>
        <button type="button" class="lr-tab" :class="{ 'is-active': activeTab === 'books' }" @click="activeTab = 'books'">
          {{ tr('典籍目录', 'Books') }}
        </button>
      </div>

      <div v-if="activeTab === 'summary'" class="lr-tab-body lr-lessons-grid">
        <div v-for="l in result.lessons" :key="l.index" class="lr-lesson-card">
          <div class="lr-l-top">
            <strong>{{ isEn ? l.labelEn : l.label }}</strong>
            <span v-if="l.relation !== '无'" class="lr-rel-badge">
              {{ l.relation === '贼' ? tr('下贼上', 'Bottom Clash') : tr('上克下', 'Top Clash') }}
            </span>
          </div>
          <p class="lr-l-body">
            {{ tr('上神', 'Top') }} <strong>{{ l.upperBranch }}</strong>（<span :class="genClass(l.general)">{{ generalLabel(l.general) }}</span>）
            / {{ tr('下位', 'Bottom') }} <strong>{{ l.lowerLabel }}</strong>
          </p>
        </div>
      </div>

      <div v-else-if="activeTab === 'classics_ref'" class="lr-tab-body">
        <LiurenClassicalMatcher :result="result" :is-en="isEn" />
      </div>

      <div v-else-if="activeTab === 'bifa'" class="lr-tab-body">
        <div class="lr-bifa-matches">
          <div v-for="b in result.bifaMatches" :key="b.id" class="lr-bifa-card">
            <div class="lr-b-head">
              <strong>{{ b.num }}：{{ b.verse }}</strong>
              <a href="/docs/毕法赋/000毕法赋" target="_self" class="lr-b-link">{{ tr('原文 ↗', 'Source ↗') }}</a>
            </div>
            <p>{{ isEn ? b.reasonEn : b.reason }}</p>
          </div>
        </div>

        <div class="lr-bifa-all-bar">
          <button type="button" class="xt-btn" @click="showAllBifa = !showAllBifa">
            {{ showAllBifa ? tr('收起一百法目录', 'Hide 100 Laws') : tr('展开《毕法赋》一百法全目', 'Browse All 100 Laws') }}
          </button>
          <input
            v-if="showAllBifa"
            v-model="bifaQuery"
            type="search"
            class="xt-input lr-bifa-search"
            :placeholder="tr('搜索法号或关键字，如：空亡、贵人、禄', 'Filter laws…')"
          />
        </div>
        <div v-if="showAllBifa" class="lr-bifa-list">
          <div v-for="law in filteredBifa" :key="law.id" class="lr-bifa-row">
            <span class="lr-bl-num">{{ law.num }}</span>
            <span>{{ law.verse }}</span>
          </div>
        </div>
      </div>

      <div v-else class="lr-tab-body lr-classic-grid">
        <a
          v-for="refItem in LIUREN_CLASSICS"
          :key="refItem.href"
          :href="refItem.href"
          target="_self"
          class="lr-classic-card"
        >
          <strong>{{ isEn ? refItem.titleEn : refItem.title }} ↗</strong>
          <span>{{ isEn ? refItem.noteEn : refItem.note }}</span>
        </a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.lr-top-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem 1rem;
  padding-bottom: 0.78rem;
  margin-bottom: 0.85rem;
  border-bottom: 1px dashed var(--xx-border);
}

.lr-top-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.lr-form-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 14.5rem;
  gap: 1.15rem 1.4rem;
  align-items: center;
}

.lr-fields {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.lr-row-2 {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 0.65rem;
  align-items: end;
}

.lr-time-wrap {
  display: flex;
  align-items: flex-end;
  gap: 0.45rem;
}

.lr-dt-field {
  flex: 1;
  min-width: 0;
}

.lr-now-btn {
  height: 2.38rem;
  white-space: nowrap;
}

.lr-quick-guide {
  padding: 0.56rem 0.74rem;
  border-radius: 0.52rem;
  background: var(--xx-surface-soft);
  border-left: 3px solid var(--xx-gold);
  display: flex;
  flex-direction: column;
  gap: 0.16rem;
  font-size: 0.76rem;
  line-height: 1.48;
  color: var(--sl-color-gray-2);
}

.lr-quick-guide strong {
  color: var(--sl-color-white);
  font-size: 0.78rem;
}

/* 天圆地方旋转式盘 */
.lr-disc-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.42rem;
}

.lr-disc-wrap {
  position: relative;
  width: 12.2rem;
  height: 12.2rem;
}

.lr-ripple {
  position: absolute;
  inset: 0.2rem;
  border-radius: 1.1rem;
  border: 2px solid var(--xx-seal);
  opacity: 0;
  pointer-events: none;
  animation: lr-ripple-out 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.lr-ripple.is-second {
  border-color: var(--xx-gold);
  animation-delay: 0.18s;
  animation-duration: 0.94s;
}

@keyframes lr-ripple-out {
  0% {
    transform: scale(0.5);
    opacity: 0.78;
  }
  100% {
    transform: scale(1.18);
    opacity: 0;
  }
}

.lr-disc-svg {
  width: 100%;
  height: 100%;
}

.lr-earth-plate {
  fill: var(--xx-surface-soft);
  stroke: var(--xx-border-strong);
  stroke-width: 1.5;
}

.lr-earth-inner {
  fill: none;
  stroke: var(--xx-border);
  stroke-dasharray: 3 3;
}

.lr-heaven-circle {
  fill: var(--xx-surface);
  stroke: var(--xx-gold);
  stroke-width: 1.5;
}

.lr-heaven-ring {
  fill: none;
  stroke: var(--xx-border);
  stroke-width: 1;
}

.lr-disc-branch {
  font-family: var(--font-serif);
  font-size: 10.5px;
  font-weight: 700;
  fill: var(--sl-color-gray-1);
}

.lr-disc-branch.is-yj {
  fill: var(--xx-seal);
}

.lr-core-bg {
  fill: var(--sl-color-bg);
  stroke: var(--xx-border-strong);
  stroke-width: 1.2;
}

.lr-notch {
  fill: var(--xx-seal);
}

.lr-core-title {
  font-family: var(--font-serif);
  font-size: 13px;
  font-weight: 700;
  fill: var(--xx-seal);
}

.lr-core-sub {
  font-size: 8.5px;
  fill: var(--sl-color-gray-3);
}

.lr-heaven-rotor {
  transform-box: view-box;
  transform-origin: 100px 100px;
}

.lr-heaven-rotor.is-spinning {
  animation: lr-heaven-spin 0.94s cubic-bezier(0.18, 0.84, 0.24, 1) both;
}

@keyframes lr-heaven-spin {
  0% {
    transform: rotate(0deg);
  }
  70% {
    transform: rotate(740deg);
  }
  100% {
    transform: rotate(720deg);
  }
}

.lr-stage-caption {
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
  text-align: center;
  min-height: 1.15rem;
}

.lr-stage-caption.is-live {
  color: var(--xx-seal);
  font-weight: 600;
}

.lr-history {
  margin-top: 0.85rem;
  padding-top: 0.68rem;
  border-top: 1px dashed var(--xx-border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.65rem;
}

.lr-hist-label {
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
}

.lr-hist-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  flex: 1;
}

.lr-hist-chip {
  padding: 0.2rem 0.56rem;
  border-radius: 999px;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
  color: var(--sl-color-gray-2);
  font-size: 0.74rem;
  cursor: pointer;
}

.lr-hist-chip:hover {
  border-color: var(--xx-seal);
  color: var(--xx-seal);
}

.lr-hist-clear {
  border: none;
  background: transparent;
  color: var(--sl-color-gray-3);
  font-size: 0.73rem;
  cursor: pointer;
}

.lr-refreshing {
  opacity: 0.45;
  transition: opacity 0.2s ease;
}

.lr-meta-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.65rem 1rem;
  padding-bottom: 0.7rem;
  border-bottom: 1px dashed var(--xx-border);
}

.lr-meta-headline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.55rem;
}

.lr-zm-badge {
  padding: 0.16rem 0.52rem;
  border-radius: 0.34rem;
  background: var(--xx-seal);
  color: #fffaf4;
  font-family: var(--font-serif);
  font-size: 0.8rem;
  font-weight: 700;
}

.lr-kt-badge {
  padding: 0.14rem 0.48rem;
  border-radius: 0.34rem;
  background: var(--xx-gold-soft);
  color: var(--xx-gold);
  font-size: 0.76rem;
  font-weight: 700;
}

.lr-meta-sub {
  font-size: 0.78rem;
  color: var(--sl-color-gray-3);
}

.lr-meta-chips {
  margin-top: 0.42rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.26rem 0.85rem;
  font-size: 0.78rem;
  color: var(--sl-color-gray-2);
}

.lr-meta-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.42rem;
}

/* 白话读课卡 */
.lr-plain-card {
  margin-top: 0.72rem;
  padding: 0.68rem 0.82rem;
  border-radius: 0.58rem;
  background: var(--xx-surface-soft);
  border: 1px solid var(--xx-border);
}

.lr-plain-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 0.7rem;
}

.lr-plain-head strong {
  font-family: var(--font-serif);
  font-size: 0.86rem;
  color: var(--sl-color-white);
}

.lr-plain-method {
  font-size: 0.76rem;
  color: var(--sl-color-gray-2);
}

.lr-plain-flow {
  margin-top: 0.48rem;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.45rem;
}

.lr-pf-step {
  padding: 0.42rem 0.58rem;
  border-radius: 0.44rem;
  border: 1px solid var(--xx-border);
  background: var(--xx-surface);
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.lr-pf-step em {
  font-style: normal;
  font-size: 0.69rem;
  color: var(--sl-color-gray-3);
}

.lr-pf-step strong {
  font-family: var(--font-serif);
  font-size: 0.85rem;
  color: var(--sl-color-white);
}

.lr-pf-step small {
  font-family: var(--font-sans);
  font-weight: 400;
  color: var(--sl-color-gray-3);
  margin-left: 0.2rem;
}

/* 图例解剖盒 */
.lr-legend-box {
  margin-top: 0.65rem;
  padding: 0.72rem 0.86rem;
  border-radius: 0.58rem;
  border: 1px dashed var(--xx-border-strong);
  background: var(--sl-color-bg);
  display: grid;
  grid-template-columns: minmax(14rem, 1fr) minmax(0, 1.35fr);
  gap: 0.8rem 1.2rem;
  align-items: center;
}

.lr-legend-sample {
  padding: 0.56rem 0.68rem;
  border-radius: 0.52rem;
  border: 1px solid var(--xx-seal);
  background: var(--xx-surface);
  display: flex;
  flex-direction: column;
  gap: 0.36rem;
  font-size: 0.74rem;
  color: var(--sl-color-gray-2);
}

.lr-ls-row {
  display: flex;
  justify-content: space-between;
  gap: 0.4rem;
}

.lr-ls-mid {
  text-align: center;
  font-family: var(--font-serif);
  color: var(--sl-color-white);
}

.lr-ls-mid small {
  color: var(--xx-gold);
}

.lr-legend-tips p {
  margin: 0.16rem 0;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--sl-color-gray-2);
}

/* 主式盘 */
.lr-board-layout {
  margin-top: 0.9rem;
  display: grid;
  grid-template-columns: minmax(0, 1.38fr) minmax(16.5rem, 1fr);
  gap: 1rem;
  align-items: start;
}

.lr-plate-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: repeat(4, minmax(5.2rem, auto));
  gap: 0.36rem;
}

.lr-p-cell {
  padding: 0.38rem 0.42rem;
  border-radius: 0.52rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  text-align: left;
  cursor: pointer;
  animation: lr-cell-in 0.38s cubic-bezier(0.22, 1, 0.36, 1) both;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.lr-p-cell:hover {
  border-color: var(--xx-border-strong);
}

.lr-p-cell.is-chuan {
  background: var(--xx-surface-soft);
}

.lr-p-cell.is-selected {
  border-color: var(--xx-seal);
  box-shadow: 0 0 0 2px var(--xx-seal-soft);
}

.lr-pc-top,
.lr-pc-bot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.2rem;
}

.lr-pc-gen {
  font-size: 0.72rem;
  font-weight: 700;
}

.is-gen-good {
  color: #256448;
}
.dark .is-gen-good {
  color: #8fd2b0;
}
.is-gen-bad {
  color: var(--xx-seal);
}
.is-gen-mid {
  color: var(--xx-gold);
}

.lr-pc-badges {
  display: flex;
  gap: 0.14rem;
}

.lr-c-dot {
  font-style: normal;
  font-size: 0.62rem;
  font-weight: 700;
  padding: 0.02rem 0.22rem;
  border-radius: 0.2rem;
  background: var(--xx-seal);
  color: #fffaf4;
}

.lr-v-dot {
  font-style: normal;
  font-size: 0.62rem;
  padding: 0.01rem 0.2rem;
  border-radius: 0.2rem;
  border: 1px dashed var(--sl-color-gray-3);
  color: var(--sl-color-gray-3);
}

.lr-pc-mid {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 0.2rem;
  font-family: var(--font-serif);
}

.lr-pc-heaven {
  font-size: 1.24rem;
  line-height: 1.05;
  color: var(--sl-color-white);
}

.lr-pc-dun {
  font-size: 0.7rem;
  color: var(--xx-gold);
}

.lr-pc-earth {
  font-family: var(--font-serif);
  font-size: 0.78rem;
  color: var(--sl-color-gray-2);
}

.lr-pc-tags {
  font-size: 0.66rem;
  font-weight: 700;
  color: var(--xx-gold);
}

.lr-plate-center {
  grid-row: 2 / 4;
  grid-column: 2 / 4;
  padding: 0.56rem;
  border-radius: 0.62rem;
  border: 1px dashed var(--xx-border-strong);
  background: var(--xx-surface);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.45rem;
}

.lr-chuan-box {
  display: flex;
  flex-direction: column;
  gap: 0.24rem;
}

.lr-chuan-row {
  display: flex;
  align-items: center;
  gap: 0.34rem;
  font-size: 0.76rem;
  padding: 0.16rem 0.36rem;
  border-radius: 0.36rem;
  background: var(--xx-surface-soft);
}

.lr-ch-stage {
  font-size: 0.69rem;
  color: var(--sl-color-gray-3);
  min-width: 2rem;
}

.lr-ch-gz strong {
  font-family: var(--font-serif);
  font-size: 0.9rem;
  color: var(--sl-color-white);
  margin-left: 0.08rem;
}

.lr-ch-gen {
  font-weight: 700;
}

.lr-ch-lq {
  margin-left: auto;
  font-size: 0.7rem;
  color: var(--sl-color-gray-2);
}

.lr-sike-box {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.22rem;
  padding-top: 0.38rem;
  border-top: 1px dashed var(--xx-border);
}

.lr-sike-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.06rem;
  padding: 0.18rem 0.1rem;
  border-radius: 0.34rem;
}

.lr-sike-col.has-ke {
  background: var(--xx-seal-soft);
}

.lr-sk-gen {
  font-size: 0.68rem;
  font-weight: 700;
}

.lr-sk-up,
.lr-sk-lo {
  font-family: var(--font-serif);
  font-size: 0.88rem;
  line-height: 1.15;
  color: var(--sl-color-white);
}

.lr-sk-lo {
  color: var(--sl-color-gray-2);
}

.lr-sk-rel {
  font-size: 0.64rem;
  font-weight: 700;
  color: var(--xx-seal);
}

.lr-inspector {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.lr-ins-sec {
  padding: 0.74rem 0.86rem;
  border-radius: 0.64rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.lr-ins-sec h3 {
  margin: 0 0 0.45rem;
  font-family: var(--font-serif);
  font-size: 0.94rem;
  color: var(--sl-color-white);
}

.lr-trans-cards {
  display: flex;
  flex-direction: column;
  gap: 0.42rem;
}

.lr-tr-card {
  padding: 0.44rem 0.6rem;
  border-radius: 0.44rem;
  background: var(--xx-surface);
}

.lr-tr-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
  font-size: 0.86rem;
  color: var(--sl-color-white);
}

.lr-gen-pill {
  font-size: 0.72rem;
  font-weight: 700;
}

.lr-tr-meta,
.lr-p-detail,
.lr-p-sub {
  margin: 0.16rem 0 0;
  font-size: 0.76rem;
  line-height: 1.5;
  color: var(--sl-color-gray-2);
}

.lr-ss-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.34rem;
}

.lr-ss-grid span {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.24rem 0.46rem;
  border-radius: 0.36rem;
  background: var(--xx-surface);
  font-family: var(--font-serif);
  font-size: 0.82rem;
  color: var(--sl-color-white);
}

.lr-ss-grid em {
  font-style: normal;
  font-family: var(--font-sans);
  font-size: 0.7rem;
  color: var(--sl-color-gray-3);
}

.lr-tabs {
  margin-top: 1rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  border-bottom: 1px solid var(--xx-border);
}

.lr-tab {
  padding: 0.48rem 0.8rem;
  border: none;
  background: transparent;
  color: var(--sl-color-gray-3);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  display: inline-flex;
  align-items: center;
  gap: 0.32rem;
}

.lr-tab.is-active {
  color: var(--xx-seal);
  border-bottom-color: var(--xx-seal);
}

.lr-tab-n {
  padding: 0.04rem 0.36rem;
  border-radius: 999px;
  font-size: 0.68rem;
  background: var(--xx-surface-soft);
  color: var(--sl-color-gray-2);
}

.lr-tab-body {
  padding-top: 0.8rem;
}

.lr-lessons-grid,
.lr-classic-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.6rem;
}

.lr-lesson-card,
.lr-bifa-card,
.lr-classic-card {
  padding: 0.66rem 0.78rem;
  border-radius: 0.55rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.lr-l-top,
.lr-b-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.84rem;
  color: var(--sl-color-white);
}

.lr-rel-badge {
  padding: 0.06rem 0.4rem;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 700;
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
}

.lr-l-body,
.lr-bifa-card p {
  margin: 0.24rem 0 0;
  font-size: 0.78rem;
  line-height: 1.54;
  color: var(--sl-color-gray-2);
}

.lr-bifa-matches {
  display: flex;
  flex-direction: column;
  gap: 0.52rem;
}

.lr-b-link {
  font-size: 0.74rem;
  color: var(--xx-seal);
  text-decoration: none;
  white-space: nowrap;
}

.lr-bifa-all-bar {
  margin-top: 0.8rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}

.lr-bifa-search {
  flex: 1;
  min-width: 12rem;
}

.lr-bifa-list {
  margin-top: 0.65rem;
  max-height: 22rem;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.3rem 0.8rem;
  padding: 0.6rem 0.75rem;
  border-radius: 0.52rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.lr-bifa-row {
  display: flex;
  gap: 0.45rem;
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--sl-color-gray-1);
}

.lr-bl-num {
  color: var(--xx-gold);
  font-weight: 600;
  white-space: nowrap;
}

.lr-classic-card {
  display: flex;
  flex-direction: column;
  gap: 0.22rem;
  text-decoration: none;
}

.lr-classic-card:hover {
  border-color: var(--xx-seal);
}

.lr-classic-card strong {
  font-family: var(--font-serif);
  font-size: 0.87rem;
  color: var(--xx-seal);
}

.lr-classic-card span {
  font-size: 0.76rem;
  line-height: 1.5;
  color: var(--sl-color-gray-2);
}

@keyframes lr-cell-in {
  from {
    opacity: 0;
    transform: scale(0.9) translateY(5px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@media (max-width: 880px) {
  .lr-form-grid,
  .lr-board-layout,
  .lr-row-2,
  .lr-legend-box,
  .lr-plain-flow {
    grid-template-columns: 1fr;
  }

  .lr-disc-wrap {
    width: 11.2rem;
    height: 11.2rem;
  }
}

@media (max-width: 640px) {
  .lr-lessons-grid,
  .lr-classic-grid,
  .lr-bifa-list {
    grid-template-columns: 1fr;
  }

  .lr-plate-grid {
    grid-template-rows: repeat(4, minmax(4.2rem, auto));
    gap: 0.22rem;
  }

  .lr-pc-heaven {
    font-size: 1rem;
  }

  .lr-chuan-row {
    font-size: 0.68rem;
    gap: 0.18rem;
    padding: 0.12rem 0.2rem;
  }

  .lr-ch-stage {
    min-width: 1.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lr-heaven-rotor,
  .lr-ripple,
  .lr-p-cell {
    animation: none !important;
    transition: none !important;
  }
}
</style>
