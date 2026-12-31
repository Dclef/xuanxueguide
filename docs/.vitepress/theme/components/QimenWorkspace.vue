<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useData } from 'vitepress';
import {
  LOSHU_GRID_ORDER,
  QIMEN_GATES,
  QIMEN_SPIRITS,
  QIMEN_STARS,
  castQimen,
  type QimenMethod,
  type QimenPalace,
  type QimenResult,
} from '../lib/qimen';
import { QIMEN_CLASSICS, type QmVerdict } from '../lib/qimenClassics';
import { loadQimenClassics } from '../lib/divinationClassicsCache';
import { fmtElShort, fmtGz, fmtJieShort } from '../lib/i18n';
import QimenClassicalMatcher from './QimenClassicalMatcher.vue';

type QmTab = 'patterns' | 'classics_ref' | 'table' | 'books';

interface HistoryItem {
  key: string;
  ts: number;
  label: string;
  method: QimenMethod;
  manualIsYang: boolean;
  manualJu: number;
  topic: string;
}

const HISTORY_KEY = 'xx_qimen_history_v1';

// 先天/洛书外八宫视觉方位（上南离9、下北坎1、左东震3、右西兑7）
const COMPASS_SLOTS = [
  { num: 9, zh: '离9', en: 'Li', deg: 0 },
  { num: 2, zh: '坤2', en: 'Kun', deg: 45 },
  { num: 7, zh: '兑7', en: 'Dui', deg: 90 },
  { num: 6, zh: '乾6', en: 'Qian', deg: 135 },
  { num: 1, zh: '坎1', en: 'Kan', deg: 180 },
  { num: 8, zh: '艮8', en: 'Gen', deg: 225 },
  { num: 3, zh: '震3', en: 'Zhen', deg: 270 },
  { num: 4, zh: '巽4', en: 'Xun', deg: 315 },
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

const method = ref<QimenMethod>('chaibu');
const topic = ref('');
const datetimeInput = ref(toLocalInputValue(new Date()));
const manualIsYang = ref(true);
const manualJu = ref(1);

const result = ref<QimenResult | null>(null);
const selectedPalace = ref<number>(1);
const activeTab = ref<QmTab>('patterns');
const showLegend = ref(false);
const isCasting = ref(false);
const castStageText = ref('');
const spinTick = ref(0);
const spinDir = ref<1 | -1>(1);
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
    // ignore storage failures
  }
  // 后台预热古籍语料，打开「古籍参考」零等待
  if (typeof window !== 'undefined') {
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
    const warm = () => {
      loadQimenClassics().catch(() => {});
    };
    if (idle) idle(warm);
    else setTimeout(warm, 800);
  }
});

onBeforeUnmount(() => clearTimers());

function setNow() {
  datetimeInput.value = toLocalInputValue(new Date());
}

function compassPt(deg: number, r: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: 100 + Math.cos(rad) * r, y: 100 + Math.sin(rad) * r };
}

function saveHistory(res: QimenResult, ts: number) {
  const dun = isEn.value ? (res.isYang ? 'Yang ' : 'Yin ') : res.isYang ? '阳' : '阴';
  const label = isEn.value ? `${res.hourGz} · ${dun}${res.ju} Ju` : `${res.hourGz} · ${dun}${res.ju}局`;
  const entry: HistoryItem = {
    key: `${ts}-${res.method}-${res.isYang ? 1 : 0}-${res.ju}`,
    ts,
    label,
    method: method.value,
    manualIsYang: manualIsYang.value,
    manualJu: manualJu.value,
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
  const computedRes = castQimen(dt, {
    method: method.value,
    manualIsYang: manualIsYang.value,
    manualJu: manualJu.value,
  });

  clearTimers();
  spinDir.value = computedRes.isYang ? 1 : -1;
  isCasting.value = true;
  spinTick.value++;
  castStageText.value = tr('① 节气定局…', '① Setting Ju…');

  schedule(() => {
    castStageText.value = tr('② 飞布地盘三奇六仪…', '② Flying Earth stems…');
  }, 240);
  schedule(() => {
    castStageText.value = tr('③ 值符转天盘九星…', '③ Rotating 9 Stars…');
  }, 500);
  schedule(() => {
    castStageText.value = tr('④ 值使飞八门、布八神…', '④ Setting Gates & Spirits…');
  }, 730);
  schedule(() => {
    result.value = computedRes;
    selectedPalace.value = computedRes.zhiFuPalace || 1;
    activeTab.value = 'patterns';
    castSeq.value++;
    isCasting.value = false;
    castStageText.value = '';
    saveHistory(computedRes, dt.getTime());
  }, 940);
}

function replayHistory(item: HistoryItem) {
  method.value = item.method;
  manualIsYang.value = item.manualIsYang;
  manualJu.value = item.manualJu;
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

const currentPalace = computed<QimenPalace | null>(() => {
  if (!result.value) return null;
  return result.value.palaces[selectedPalace.value] ?? result.value.palaces[1] ?? null;
});

const outerPalacesList = computed<QimenPalace[]>(() => {
  if (!result.value) return [];
  return [1, 8, 3, 4, 9, 2, 7, 6].map((n) => result.value!.palaces[n]);
});

const plainReading = computed(() => {
  const r = result.value;
  if (!r) return null;
  const dayP = outerPalacesList.value.find((p) => p.isDayStem);
  const hourP = outerPalacesList.value.find((p) => p.isHourStem);
  const zfP = r.palaces[r.zhiFuPalace];
  const zsP = r.palaces[r.zhiShiPalace];
  const relMap: Record<string, string> = {
    木火: '我生事（需主动投入）',
    火土: '我生事（需主动投入）',
    土金: '我生事（需主动投入）',
    金水: '我生事（需主动投入）',
    水木: '我生事（需主动投入）',
    火木: '事生我（顺势得益）',
    土火: '事生我（顺势得益）',
    金土: '事生我（顺势得益）',
    水金: '事生我（顺势得益）',
    木水: '事生我（顺势得益）',
    木土: '我克事（主导可控）',
    火金: '我克事（主导可控）',
    土水: '我克事（主导可控）',
    金木: '我克事（主导可控）',
    水火: '我克事（主导可控）',
    土木: '事克我（阻力较强）',
    金火: '事克我（阻力较强）',
    水土: '事克我（阻力较强）',
    木金: '事克我（阻力较强）',
    火水: '事克我（阻力较强）',
  };
  let pairNote = '';
  if (dayP && hourP) {
    if (dayP.num === hourP.num) pairNote = tr('日干与时干同宫，人与事贴合紧密。', 'Day & Hour stems share the same palace — direct alignment.');
    else if (dayP.element === hourP.element) pairNote = tr('日干宫与时干宫比和，推进相对平和。', 'Day & Hour palaces share the same element — balanced.');
    else if (!isEn.value) pairNote = `宫位生克：${relMap[dayP.element + hourP.element] ?? '平和'}。`;
  }
  return {
    dayP,
    hourP,
    zfP,
    zsP,
    pairNote,
  };
});

const verdictClass = (v: QmVerdict) =>
  v === 'auspicious' ? 'is-good' : v === 'inauspicious' ? 'is-bad' : 'is-mid';

const verdictText = (v: QmVerdict) =>
  v === 'auspicious' ? tr('吉', 'Good') : v === 'inauspicious' ? tr('凶', 'Caution') : tr('平', 'Mixed');

function methodLabel(m: QimenMethod): string {
  if (m === 'chaibu') return tr('拆补法', 'ChaiBu');
  if (m === 'maoshan') return tr('茅山法', 'MaoShan');
  return tr('手动定局', 'Manual Ju');
}

function starShort(name: string): string {
  return isEn.value ? QIMEN_STARS[name]?.en ?? name : name;
}
function gateShort(name: string): string {
  return isEn.value ? QIMEN_GATES[name]?.en ?? name : name;
}
function spiritShort(name: string): string {
  return isEn.value ? QIMEN_SPIRITS[name]?.en ?? name : name;
}

function gateNatureClass(gate: string): string {
  const n = QIMEN_GATES[gate]?.nature;
  return n === 'auspicious' ? 'is-gate-good' : n === 'inauspicious' ? 'is-gate-bad' : 'is-gate-mid';
}

function jumpToPalaceFromPattern(detail: string) {
  const m = detail.match(/([1-9])宫/);
  if (m) selectedPalace.value = Number(m[1]);
}

function jumpToPalace(num: number) {
  if (num !== 5) selectedPalace.value = num;
}

async function copySummary() {
  if (!result.value) return;
  const r = result.value;
  const dun = r.isYang ? '阳遁' : '阴遁';
  const lines = [
    `【奇门遁甲 · 转盘时家】${r.datetime}（${methodLabel(r.method)}）`,
    topic.value.trim() ? `所占：${topic.value.trim()}` : '',
    `四柱：${r.yearGz} ${r.monthGz} ${r.dayGz} ${r.hourGz}  ${r.lunarLabel}`,
    `局数：${r.jieQi}${r.yuan}（符头${r.futouGz}）· ${dun}${r.ju}局`,
    `旬首：${r.xunShouGz}（${r.xunShouStem}） · 旬空：${r.voidBranches.join('')} · 驿马：${r.horseBranch}`,
    `值符：${r.zhiFuStar}（落${r.palaces[r.zhiFuPalace].trigram}${r.zhiFuPalace}宫） · 值使：${r.zhiShiGate}（落${r.palaces[r.zhiShiPalace].trigram}${r.zhiShiPalace}宫）`,
    '',
    ...outerPalacesList.value.map(
      (p) =>
        `${p.trigram}${p.num}宫：${p.spirit} | ${p.star}${p.hasTianQin ? '·禽' : ''} | ${p.gate} | 天${p.heavenStem}${p.heavenAttachStem ? `(${p.heavenAttachStem})` : ''}/地${p.earthStem} · ${p.response?.name ?? ''}${p.flags.jiXing ? ' [击刑]' : ''}${p.flags.menPo ? ' [门迫]' : ''}${p.flags.ruMu ? ' [入墓]' : ''}`,
    ),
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
  <div class="xt-wrap qm-page">
    <header class="xt-header">
      <div>
        <div class="xt-title-row">
          <span class="xt-seal">{{ tr('奇门', 'QM') }}</span>
          <h1 class="xt-title">{{ tr('奇门遁甲排盘', 'Qimen Dunjia') }}</h1>
        </div>
        <p class="xt-subtitle">
          {{
            tr(
              '转盘时家奇门 · 拆补 / 茅山 / 手动定局 · 九宫四盘 · 联动《奇门遁甲秘笈大全》《奇门法窍》',
              'Rotating-plate Hour Qimen · 9 Palaces · Auto-linked to Qimen Secret Compendium & FaQiao',
            )
          }}
        </p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" :href="isEn ? '/en/liuren' : '/liuren'">{{ tr('大六壬 →', 'Da Liu Ren →') }}</a>
        <a class="xt-btn" href="/docs/奇门法窍/001卷一" target="_self">{{ tr('《奇门法窍》原文 ↗', 'QiMen FaQiao ↗') }}</a>
      </div>
    </header>

    <!-- 起局控制区 + 演盘旋转罗盘动画 -->
    <section class="xt-card" :aria-label="tr('奇门起局设置', 'Qimen cast controls')">
      <div class="qm-top-bar">
        <div class="xt-seg-group" role="tablist" :aria-label="tr('定局法', 'Ju method')">
          <button
            v-for="m in (['chaibu', 'maoshan', 'manual'] as QimenMethod[])"
            :key="m"
            type="button"
            role="tab"
            :aria-selected="method === m"
            class="xt-seg"
            :class="{ 'is-active': method === m }"
            @click="method = m"
          >
            {{ methodLabel(m) }}
          </button>
        </div>

        <div class="qm-top-actions">
          <button v-if="result" type="button" class="xt-btn" @click="clearResult">
            {{ tr('清空盘局', 'Clear') }}
          </button>
          <button type="button" class="xt-btn is-primary" :disabled="isCasting" @click="runCast()">
            {{ isCasting ? tr('演局飞盘中…', 'Casting…') : tr('立即起局', 'Cast Plate') }}
          </button>
        </div>
      </div>

      <div class="qm-form-grid">
        <div class="qm-fields">
          <div class="xt-field">
            <label for="qm-topic">{{ tr('所占事项（选填，仅存本地）', 'Question / Topic (optional, local only)') }}</label>
            <input
              id="qm-topic"
              v-model="topic"
              type="text"
              class="xt-input"
              :placeholder="tr('如：合作推进时机、求职面试方略', 'e.g., timing for partnership, interview outlook')"
            />
          </div>

          <div class="qm-time-row">
            <div class="xt-field qm-dt-field">
              <label for="qm-dt">{{ tr('起局时间（23:00 换日）', 'Cast Time (day turns at 23:00)') }}</label>
              <input id="qm-dt" v-model="datetimeInput" type="datetime-local" class="xt-input" />
            </div>
            <button type="button" class="xt-btn qm-now-btn" @click="setNow">
              {{ tr('此刻', 'Now') }}
            </button>
          </div>

          <div v-if="method === 'manual'" class="qm-manual-row">
            <div class="xt-seg-group">
              <button type="button" class="xt-seg" :class="{ 'is-active': manualIsYang }" @click="manualIsYang = true">
                {{ tr('阳遁', 'Yang Dun') }}
              </button>
              <button type="button" class="xt-seg" :class="{ 'is-active': !manualIsYang }" @click="manualIsYang = false">
                {{ tr('阴遁', 'Yin Dun') }}
              </button>
            </div>
            <label class="qm-ju-select">
              <span>{{ tr('局数', 'Ju') }}</span>
              <select v-model.number="manualJu" class="xt-input">
                <option v-for="n in 9" :key="n" :value="n">{{ isEn ? `Ju ${n}` : `${n} 局` }}</option>
              </select>
            </label>
          </div>

          <!-- 30 秒看懂奇门提示 -->
          <div class="qm-quick-guide">
            <strong>{{ tr('三步看懂奇门盘：', '3-Step Quick Read:') }}</strong>
            <span>{{ tr('① 日干落宫 = 你自己；时干落宫 = 你问的事', '① Day stem = You; Hour stem = Matter') }}</span>
            <span>{{ tr('② 值符 = 大势方向；值使 = 落地执行', '② Chief = Trend; Envoy = Action') }}</span>
            <span>{{ tr('③ 看门星神吉凶与「古籍参考」断语', '③ Check Gate/Star/Spirit & Classic Verses') }}</span>
          </div>
        </div>

        <!-- 旋转八卦九宫演盘罗盘（每次点击立即起局重播 720°+ 动画！） -->
        <div class="qm-compass-box" :aria-label="tr('奇门转盘罗盘', 'Qimen rotating compass')">
          <div class="qm-compass-wrap">
            <template v-if="spinTick > 0">
              <span :key="`qm-rip-a-${spinTick}`" class="qm-ripple is-first" aria-hidden="true"></span>
              <span :key="`qm-rip-b-${spinTick}`" class="qm-ripple is-second" aria-hidden="true"></span>
            </template>
            <svg class="qm-compass-svg" viewBox="0 0 200 200" role="img" :aria-label="tr('洛书九宫盘', 'Lo Shu compass')">
              <circle cx="100" cy="100" r="93" class="qm-ring-outer" />
              <circle cx="100" cy="100" r="56" class="qm-ring-inner" />
              <polygon points="100,11 95,3 105,3" class="qm-notch" aria-hidden="true" />
              <g
                :key="`qm-rotor-${spinTick}`"
                class="qm-rotor"
                :class="{ 'is-spinning': isCasting && spinTick > 0 }"
                :style="{ '--qm-turn': `${spinDir * 720}deg` }"
              >
                <g v-for="slot in COMPASS_SLOTS" :key="slot.num">
                  <line
                    :x1="compassPt(slot.deg + 22.5, 56).x"
                    :y1="compassPt(slot.deg + 22.5, 56).y"
                    :x2="compassPt(slot.deg + 22.5, 92).x"
                    :y2="compassPt(slot.deg + 22.5, 92).y"
                    class="qm-spoke"
                  />
                  <circle
                    :cx="compassPt(slot.deg, 74).x"
                    :cy="compassPt(slot.deg, 74).y"
                    r="14"
                    class="qm-slot-bg"
                    :class="{ 'is-active': result && result.zhiFuPalace === slot.num }"
                  />
                  <text
                    :x="compassPt(slot.deg, 74).x"
                    :y="compassPt(slot.deg, 74).y + 4"
                    text-anchor="middle"
                    class="qm-slot-txt"
                    :class="{ 'is-active': result && result.zhiFuPalace === slot.num }"
                  >
                    {{ isEn ? slot.en : slot.zh }}
                  </text>
                </g>
              </g>
              <circle cx="100" cy="100" r="44" class="qm-core-bg" />
              <text x="100" y="96" text-anchor="middle" class="qm-core-title">
                {{
                  isCasting
                    ? (spinDir > 0 ? tr('阳顺演局', 'Yang Spin') : tr('阴逆演局', 'Yin Spin'))
                    : result
                      ? `${result.isYang ? tr('阳', 'Y') : tr('阴', 'I')}${result.ju}${tr('局', '')}`
                      : tr('奇门待起', 'Ready')
                }}
              </text>
              <text x="100" y="114" text-anchor="middle" class="qm-core-sub">
                {{ result ? `${fmtJieShort(result.jieQi, isEn)}·${isEn ? result.yuanEn : result.yuan}` : tr('点击立即起局', 'Cast Plate') }}
              </text>
            </svg>
          </div>
          <span class="qm-stage-caption" :class="{ 'is-live': isCasting }">
            {{
              isCasting
                ? castStageText
                : result
                  ? tr(`已落盘：值符 ${result.zhiFuStar} → ${result.palaces[result.zhiFuPalace].trigram}${result.zhiFuPalace}宫`, `Chief ${result.zhiFuStar} → Palace ${result.zhiFuPalace}`)
                  : tr('阳遁顺旋 · 阴遁逆旋', 'Yang spins CW · Yin spins CCW')
            }}
          </span>
        </div>
      </div>

      <div v-if="history.length" class="qm-history">
        <span class="qm-hist-label">{{ tr('最近起局', 'Recent') }}</span>
        <div class="qm-hist-list">
          <button v-for="item in history" :key="item.key" type="button" class="qm-hist-chip" @click="replayHistory(item)">
            {{ item.label }}
          </button>
        </div>
        <button type="button" class="qm-hist-clear" @click="clearHistory">{{ tr('清空记录', 'Clear') }}</button>
      </div>
    </section>

    <!-- 奇门结果区 -->
    <section
      v-if="result"
      :key="`qm-res-${castSeq}`"
      class="xt-card xt-reveal"
      :class="{ 'qm-refreshing': isCasting }"
      :aria-label="tr('奇门遁甲九宫排盘结果', 'Qimen Dunjia plate result')"
    >
      <div class="qm-meta-bar">
        <div class="qm-meta-main">
          <div class="qm-meta-headline">
            <span class="qm-ju-badge" :class="result.isYang ? 'is-yang' : 'is-yin'">
              {{ result.isYang ? tr('阳遁', 'Yang ') : tr('阴遁', 'Yin ') }}{{ result.ju }}{{ tr('局', ' Ju') }}
            </span>
            <strong>{{ fmtJieShort(result.jieQi, isEn) }} · {{ isEn ? result.yuanEn : result.yuan }}</strong>
            <span class="qm-meta-sub">{{ methodLabel(result.method) }} · {{ result.datetime }}</span>
          </div>
          <div class="qm-meta-chips">
            <span>{{ tr('四柱', 'Pillars') }}：{{ fmtGz(result.yearGz, isEn) }} {{ fmtGz(result.monthGz, isEn) }} {{ fmtGz(result.dayGz, isEn) }} {{ fmtGz(result.hourGz, isEn) }}</span>
            <span>{{ tr('符头', 'FuTou') }}：{{ result.futouGz }}</span>
            <span>{{ tr('旬首', 'Xun') }}：{{ result.xunShouGz }}({{ result.xunShouStem }})</span>
            <span>{{ tr('旬空', 'Void') }}：{{ result.voidBranches.join('') }}</span>
            <span>{{ tr('驿马', 'Horse') }}：{{ result.horseBranch }}</span>
            <span>{{ tr('值符', 'Chief') }}：{{ starShort(result.zhiFuStar) }}({{ result.zhiFuPalace }})</span>
            <span>{{ tr('值使', 'Envoy') }}：{{ gateShort(result.zhiShiGate) }}({{ result.zhiShiPalace }})</span>
          </div>
        </div>
        <div class="qm-meta-actions">
          <button type="button" class="xt-btn" @click="showLegend = !showLegend">
            {{ showLegend ? tr('隐藏图例', 'Hide Legend') : tr('看不懂？看图例', 'How to Read?') }}
          </button>
          <button type="button" class="xt-btn" @click="copySummary">
            {{ copied ? tr('已复制', 'Copied') : tr('复制摘要', 'Copy') }}
          </button>
          <button type="button" class="xt-btn" @click="clearResult">{{ tr('清空', 'Clear') }}</button>
        </div>
      </div>

      <!-- 一分钟白话读局卡 -->
      <div v-if="plainReading" class="qm-plain-card">
        <div class="qm-plain-head">
          <strong>{{ tr('一分钟白话读局', 'Plain-Language Overview') }}</strong>
        </div>
        <div class="qm-plain-items">
          <button v-if="plainReading.dayP" type="button" class="qm-pi-chip" @click="jumpToPalace(plainReading.dayP.num)">
            <em>{{ tr('你 / 求测人（日干）', 'You (Day Stem)') }}</em>
            <strong>{{ plainReading.dayP.trigram }}{{ plainReading.dayP.num }}宫 · {{ gateShort(plainReading.dayP.gate) }}</strong>
          </button>
          <button v-if="plainReading.hourP" type="button" class="qm-pi-chip" @click="jumpToPalace(plainReading.hourP.num)">
            <em>{{ tr('所问之事（时干）', 'Matter (Hour Stem)') }}</em>
            <strong>{{ plainReading.hourP.trigram }}{{ plainReading.hourP.num }}宫 · {{ gateShort(plainReading.hourP.gate) }}</strong>
          </button>
          <button v-if="plainReading.zfP" type="button" class="qm-pi-chip" @click="jumpToPalace(plainReading.zfP.num)">
            <em>{{ tr('大势（值符）', 'Trend (Chief)') }}</em>
            <strong>{{ plainReading.zfP.trigram }}{{ plainReading.zfP.num }}宫 · {{ starShort(result.zhiFuStar) }}</strong>
          </button>
          <button v-if="plainReading.zsP" type="button" class="qm-pi-chip" @click="jumpToPalace(plainReading.zsP.num)">
            <em>{{ tr('落实（值使）', 'Action (Envoy)') }}</em>
            <strong>{{ plainReading.zsP.trigram }}{{ plainReading.zsP.num }}宫 · {{ gateShort(result.zhiShiGate) }}</strong>
          </button>
        </div>
        <p v-if="plainReading.pairNote" class="qm-plain-note">{{ plainReading.pairNote }}</p>
      </div>

      <!-- 可展开盘面解剖图例 -->
      <div v-if="showLegend" class="qm-legend-box">
        <div class="qm-legend-sample">
          <div class="qm-ls-row"><span>↖ <b>值符</b>（八神·暗助）</span><span><b>符/使/空/马</b> ↗</span></div>
          <div class="qm-ls-row"><span>← <b>天蓬</b>（九星·天时）</span><span class="qm-ls-red"><b>戊</b>（天盘干） →</span></div>
          <div class="qm-ls-row"><span>← <b class="is-gate-good">开门</b>（绿吉/金平/红凶）</span><span><b>己</b>（地盘干） →</span></div>
          <div class="qm-ls-row is-foot"><span>↙ 宫位（如巽4）</span><span>刑/迫/墓/日/时 ↘</span></div>
        </div>
        <div class="qm-legend-tips">
          <p><strong>{{ tr('符号速记：', 'Symbol Glossary:') }}</strong></p>
          <p>{{ tr('· 符 = 值符（大势/贵人）　· 使 = 值使（执行/枢纽）', '· 符 = Chief Star · 使 = Envoy Gate') }}</p>
          <p>{{ tr('· 空 = 旬空（暂时虚浮未落）　· 马 = 驿马（主变动/出行）', '· 空 = Void · 马 = Horse (movement)') }}</p>
          <p>{{ tr('· 刑 = 六仪击刑（摩擦损耗）　· 迫 = 门迫（门克宫，吉门减力）　· 墓 = 入墓（能量受困）', '· 刑 = Punishment · 迫 = Gate Oppression · 墓 = Grave') }}</p>
          <p>{{ tr('· 日 = 日干落宫（求测人）　· 时 = 时干落宫（所占之事）', '· 日 = Day Stem palace · 时 = Hour Stem palace') }}</p>
        </div>
      </div>

      <div v-if="result.globalPatterns.length" class="qm-alert-strip">
        <button
          v-for="(tag, idx) in result.globalPatterns.slice(0, 8)"
          :key="`${tag.label}-${idx}`"
          type="button"
          class="qm-pat-pill"
          :class="verdictClass(tag.verdict)"
          :title="isEn ? tag.detailEn : tag.detail"
          @click="jumpToPalaceFromPattern(tag.detail)"
        >
          {{ isEn ? tag.labelEn : tag.label }}
        </button>
      </div>

      <!-- 主布局：左侧 3x3 洛书九宫 + 右侧选中宫位详情 -->
      <div class="qm-board-layout">
        <div class="qm-loshu-grid" role="grid" :aria-label="tr('洛书九宫盘', 'Lo Shu 9-Palace Grid')">
          <template v-for="(num, idx) in LOSHU_GRID_ORDER" :key="num">
            <div v-if="num === 5" class="qm-cell is-center">
              <div class="qm-center-inner">
                <span class="qm-center-label">{{ tr('中五宫', 'Center 5') }}</span>
                <strong class="qm-center-stem">{{ result.palaces[5].earthStem }}</strong>
                <span class="qm-center-note">{{ tr('天禽随天芮', 'TianQin → TianRui') }}</span>
              </div>
            </div>

            <button
              v-else
              type="button"
              class="qm-cell is-outer"
              :class="{
                'is-selected': selectedPalace === num,
                'is-zhifu': result.palaces[num].isZhiFu,
                'is-void': result.palaces[num].isVoid,
              }"
              :style="{ animationDelay: `${idx * 45}ms` }"
              @click="selectedPalace = num"
            >
              <div class="qm-cell-top">
                <span class="qm-spirit">{{ spiritShort(result.palaces[num].spirit) }}</span>
                <div class="qm-micro-flags">
                  <span v-if="result.palaces[num].isZhiFu" class="qm-mf is-seal" :title="tr('值符', 'ZhiFu')">符</span>
                  <span v-if="result.palaces[num].isZhiShi" class="qm-mf is-gold" :title="tr('值使', 'ZhiShi')">使</span>
                  <span v-if="result.palaces[num].isVoid" class="qm-mf is-void" :title="tr('旬空', 'Void')">空</span>
                  <span v-if="result.palaces[num].isHorse" class="qm-mf is-horse" :title="tr('驿马', 'Horse')">马</span>
                </div>
              </div>

              <div class="qm-cell-mid">
                <span class="qm-star">
                  {{ starShort(result.palaces[num].star) }}<em v-if="result.palaces[num].hasTianQin" class="qm-qin-dot">·禽</em>
                </span>
                <span class="qm-hstem">
                  <strong>{{ result.palaces[num].heavenStem }}</strong>
                  <small v-if="result.palaces[num].heavenAttachStem">{{ result.palaces[num].heavenAttachStem }}</small>
                </span>
              </div>

              <div class="qm-cell-bot">
                <span class="qm-gate" :class="gateNatureClass(result.palaces[num].gate)">
                  {{ gateShort(result.palaces[num].gate) }}
                </span>
                <span class="qm-estem">{{ result.palaces[num].earthStem }}</span>
              </div>

              <div class="qm-cell-foot">
                <span class="qm-p-idx">{{ isEn ? `${result.palaces[num].trigramEn} ${num}` : `${result.palaces[num].trigram}${num}` }}</span>
                <span class="qm-warn-dots">
                  <em v-if="result.palaces[num].flags.jiXing || result.palaces[num].flags.jiXingAttach" class="qm-wd">刑</em>
                  <em v-if="result.palaces[num].flags.menPo" class="qm-wd">迫</em>
                  <em v-if="result.palaces[num].flags.ruMu" class="qm-wd">墓</em>
                  <em v-if="result.palaces[num].isDayStem" class="qm-wd is-role">日</em>
                  <em v-if="result.palaces[num].isHourStem" class="qm-wd is-role">时</em>
                </span>
              </div>
            </button>
          </template>
        </div>

        <aside v-if="currentPalace && currentPalace.num !== 5" class="qm-inspector" :aria-label="tr('选中宫位详情', 'Selected palace detail')">
          <div class="qm-ins-head">
            <div>
              <h3>{{ isEn ? `${currentPalace.trigramEn} Palace ${currentPalace.num}` : `${currentPalace.trigram}${currentPalace.num}宫` }}</h3>
              <p class="qm-ins-sub">
                {{ isEn ? currentPalace.dirEn : currentPalace.dir }} · {{ fmtElShort(currentPalace.element, isEn) }} ·
                {{ tr('地支', 'Branches') }} {{ currentPalace.branches.join('、') }}
              </p>
            </div>
            <div class="qm-ins-badges">
              <span v-if="currentPalace.isDayStem" class="qm-role-badge">{{ tr('日干落宫', 'Day Stem') }}</span>
              <span v-if="currentPalace.isHourStem" class="qm-role-badge is-gold">{{ tr('时干落宫', 'Hour Stem') }}</span>
            </div>
          </div>

          <div v-if="currentPalace.response" class="qm-ins-response" :class="verdictClass(currentPalace.response.verdict)">
            <div class="qm-resp-top">
              <strong>
                {{ currentPalace.heavenStem }}+{{ currentPalace.earthStem }} ·
                {{ isEn ? currentPalace.response.nameEn : currentPalace.response.name }}
              </strong>
              <span class="qm-v-badge" :class="verdictClass(currentPalace.response.verdict)">
                {{ verdictText(currentPalace.response.verdict) }}
              </span>
            </div>
            <p>{{ isEn ? currentPalace.response.summaryEn : currentPalace.response.summary }}</p>
          </div>

          <div v-if="currentPalace.attachResponse" class="qm-ins-response qm-resp-attach" :class="verdictClass(currentPalace.attachResponse.verdict)">
            <div class="qm-resp-top">
              <strong>
                {{ tr('寄干', 'Attached') }} {{ currentPalace.heavenAttachStem }}+{{ currentPalace.earthStem }} ·
                {{ isEn ? currentPalace.attachResponse.nameEn : currentPalace.attachResponse.name }}
              </strong>
              <span class="qm-v-badge" :class="verdictClass(currentPalace.attachResponse.verdict)">
                {{ verdictText(currentPalace.attachResponse.verdict) }}
              </span>
            </div>
            <p>{{ isEn ? currentPalace.attachResponse.summaryEn : currentPalace.attachResponse.summary }}</p>
          </div>

          <dl class="qm-ins-dl">
            <div>
              <dt>{{ tr('神盘 · 八神', 'Spirit') }}</dt>
              <dd>
                <strong>{{ spiritShort(currentPalace.spirit) }}</strong>
                <span v-if="result.isYang && QIMEN_SPIRITS[currentPalace.spirit]?.altYang" class="qm-alt-note">
                  （{{ tr('古阳作', 'Yang alt: ') }}{{ QIMEN_SPIRITS[currentPalace.spirit].altYang }}）
                </span>
                — {{ isEn ? QIMEN_SPIRITS[currentPalace.spirit]?.meaningEn : QIMEN_SPIRITS[currentPalace.spirit]?.meaning }}
              </dd>
            </div>
            <div>
              <dt>{{ tr('天盘 · 九星', 'Star') }}</dt>
              <dd>
                <strong>{{ starShort(currentPalace.star) }}</strong>
                — {{ isEn ? QIMEN_STARS[currentPalace.star]?.meaningEn : QIMEN_STARS[currentPalace.star]?.meaning }}
              </dd>
            </div>
            <div>
              <dt>{{ tr('人盘 · 八门', 'Gate') }}</dt>
              <dd>
                <strong>{{ gateShort(currentPalace.gate) }}</strong>
                — {{ isEn ? QIMEN_GATES[currentPalace.gate]?.meaningEn : QIMEN_GATES[currentPalace.gate]?.meaning }}
              </dd>
            </div>
          </dl>

          <div v-if="currentPalace.patterns.length" class="qm-ins-pats">
            <div v-for="p in currentPalace.patterns" :key="p.label" class="qm-ins-pat-item" :class="verdictClass(p.verdict)">
              <strong>{{ isEn ? p.labelEn : p.label }}</strong>
              <span>{{ isEn ? p.detailEn : p.detail }}</span>
            </div>
          </div>

          <p v-if="currentPalace.flags.yiMuNote" class="qm-footnote">
            {{ tr('注：乙奇临乾六（戌），古法亦有「乙阴木墓戌」之说，主流以坤二未墓论。', 'Note: Some classical texts also treat Qian-6 (Xu) as Yi grave; Kun-2 (Wei) is primary.') }}
          </p>
        </aside>
      </div>

      <!-- 底部多维页签（新增仿八字「古籍参考」） -->
      <div class="qm-tabs">
        <button type="button" class="qm-tab" :class="{ 'is-active': activeTab === 'patterns' }" @click="activeTab = 'patterns'">
          {{ tr('克应与吉凶格', 'Formations') }}
          <span class="qm-tab-n">{{ result.globalPatterns.length }}</span>
        </button>
        <button type="button" class="qm-tab" :class="{ 'is-active': activeTab === 'classics_ref' }" @click="activeTab = 'classics_ref'">
          {{ tr('古籍参考', 'Classics Ref') }}
          <span class="qm-tab-n">81</span>
        </button>
        <button type="button" class="qm-tab" :class="{ 'is-active': activeTab === 'table' }" @click="activeTab = 'table'">
          {{ tr('八宫速览', 'Table') }}
        </button>
        <button type="button" class="qm-tab" :class="{ 'is-active': activeTab === 'books' }" @click="activeTab = 'books'">
          {{ tr('典籍目录', 'Books') }}
        </button>
      </div>

      <div v-if="activeTab === 'patterns'" class="qm-tab-body">
        <div v-if="result.globalPatterns.length" class="qm-pat-grid">
          <div
            v-for="(p, idx) in result.globalPatterns"
            :key="`${p.label}-${idx}`"
            class="qm-pat-card"
            :class="verdictClass(p.verdict)"
            @click="jumpToPalaceFromPattern(p.detail)"
          >
            <div class="qm-resp-top">
              <strong>{{ isEn ? p.labelEn : p.label }}</strong>
              <span class="qm-v-badge" :class="verdictClass(p.verdict)">{{ verdictText(p.verdict) }}</span>
            </div>
            <p>{{ isEn ? p.detailEn : p.detail }}</p>
          </div>
        </div>
        <p v-else class="qm-empty-note">
          {{ tr('本局无显著全局大格，可点击上方任意宫位或切至「古籍参考」查看十干克应原文。', 'No major global formations flagged; click any palace or switch to Classics Ref.') }}
        </p>
      </div>

      <div v-else-if="activeTab === 'classics_ref'" class="qm-tab-body">
        <QimenClassicalMatcher
          v-if="currentPalace"
          :result="result"
          :palace="currentPalace"
          :is-en="isEn"
        />
      </div>

      <div v-else-if="activeTab === 'table'" class="qm-tab-body qm-table-wrap">
        <table class="qm-table">
          <thead>
            <tr>
              <th>{{ tr('宫位', 'Palace') }}</th>
              <th>{{ tr('八神', 'Spirit') }}</th>
              <th>{{ tr('九星', 'Star') }}</th>
              <th>{{ tr('八门', 'Gate') }}</th>
              <th>{{ tr('天/地', 'H/E') }}</th>
              <th>{{ tr('十干克应', 'Response') }}</th>
              <th>{{ tr('标记', 'Flags') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="p in outerPalacesList"
              :key="p.num"
              :class="{ 'is-row-sel': selectedPalace === p.num }"
              @click="selectedPalace = p.num"
            >
              <td><strong>{{ isEn ? `${p.trigramEn} ${p.num}` : `${p.trigram}${p.num}` }}</strong></td>
              <td>{{ spiritShort(p.spirit) }}</td>
              <td>{{ starShort(p.star) }}{{ p.hasTianQin ? '·禽' : '' }}</td>
              <td :class="gateNatureClass(p.gate)">{{ gateShort(p.gate) }}</td>
              <td>{{ p.heavenStem }}<small v-if="p.heavenAttachStem">({{ p.heavenAttachStem }})</small>/{{ p.earthStem }}</td>
              <td>{{ p.response ? (isEn ? p.response.nameEn : p.response.name) : '—' }}</td>
              <td class="qm-td-flags">
                <span v-if="p.isZhiFu">符</span>
                <span v-if="p.isZhiShi">使</span>
                <span v-if="p.isVoid">空</span>
                <span v-if="p.isHorse">马</span>
                <span v-if="p.flags.jiXing">刑</span>
                <span v-if="p.flags.menPo">迫</span>
                <span v-if="p.flags.ruMu">墓</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="qm-tab-body qm-classic-grid">
        <a
          v-for="refItem in QIMEN_CLASSICS"
          :key="refItem.href"
          :href="refItem.href"
          target="_self"
          class="qm-classic-card"
        >
          <strong>{{ isEn ? refItem.titleEn : refItem.title }} ↗</strong>
          <span>{{ isEn ? refItem.noteEn : refItem.note }}</span>
        </a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.qm-top-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem 1rem;
  padding-bottom: 0.78rem;
  margin-bottom: 0.85rem;
  border-bottom: 1px dashed var(--xx-border);
}

.qm-top-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.qm-form-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 14.5rem;
  gap: 1.15rem 1.4rem;
  align-items: center;
}

.qm-fields {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.qm-time-row {
  display: flex;
  align-items: flex-end;
  gap: 0.5rem;
}

.qm-dt-field {
  flex: 1;
  min-width: 0;
}

.qm-now-btn {
  height: 2.38rem;
  white-space: nowrap;
}

.qm-manual-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}

.qm-ju-select {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.8rem;
  color: var(--sl-color-gray-2);
}

.qm-ju-select .xt-input {
  width: 6.4rem;
}

.qm-quick-guide {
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

.qm-quick-guide strong {
  color: var(--sl-color-white);
  font-size: 0.78rem;
}

/* 旋转八卦演盘罗盘 */
.qm-compass-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.42rem;
}

.qm-compass-wrap {
  position: relative;
  width: 12.2rem;
  height: 12.2rem;
}

.qm-ripple {
  position: absolute;
  inset: 0.4rem;
  border-radius: 50%;
  border: 2px solid var(--xx-seal);
  opacity: 0;
  pointer-events: none;
  animation: qm-ripple-out 0.88s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.qm-ripple.is-second {
  border-color: var(--xx-gold);
  animation-delay: 0.18s;
  animation-duration: 0.92s;
}

@keyframes qm-ripple-out {
  0% {
    transform: scale(0.42);
    opacity: 0.8;
  }
  100% {
    transform: scale(1.22);
    opacity: 0;
  }
}

.qm-compass-svg {
  width: 100%;
  height: 100%;
}

.qm-ring-outer {
  fill: var(--xx-surface-soft);
  stroke: var(--xx-border-strong);
  stroke-width: 1.4;
}

.qm-ring-inner {
  fill: none;
  stroke: var(--xx-border);
  stroke-dasharray: 2.5 3;
}

.qm-notch {
  fill: var(--xx-seal);
}

.qm-spoke {
  stroke: var(--xx-border);
  stroke-width: 1;
}

.qm-slot-bg {
  fill: var(--xx-surface);
  stroke: var(--xx-border);
  stroke-width: 1;
}

.qm-slot-bg.is-active {
  fill: var(--xx-seal-soft);
  stroke: var(--xx-seal);
}

.qm-slot-txt {
  font-family: var(--font-serif);
  font-size: 9.5px;
  font-weight: 700;
  fill: var(--sl-color-gray-1);
}

.qm-slot-txt.is-active {
  fill: var(--xx-seal);
}

.qm-core-bg {
  fill: var(--xx-surface);
  stroke: var(--xx-border-strong);
  stroke-width: 1;
}

.qm-core-title {
  font-family: var(--font-serif);
  font-size: 13px;
  font-weight: 700;
  fill: var(--xx-seal);
}

.qm-core-sub {
  font-size: 8.5px;
  fill: var(--sl-color-gray-3);
}

.qm-rotor {
  transform-box: view-box;
  transform-origin: 100px 100px;
}

.qm-rotor.is-spinning {
  animation: qm-spin 0.92s cubic-bezier(0.18, 0.84, 0.24, 1) both;
}

@keyframes qm-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(var(--qm-turn, 720deg));
  }
}

.qm-stage-caption {
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
  text-align: center;
  min-height: 1.15rem;
}

.qm-stage-caption.is-live {
  color: var(--xx-seal);
  font-weight: 600;
}

.qm-history {
  margin-top: 0.85rem;
  padding-top: 0.68rem;
  border-top: 1px dashed var(--xx-border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.65rem;
}

.qm-hist-label {
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
}

.qm-hist-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  flex: 1;
}

.qm-hist-chip {
  padding: 0.2rem 0.56rem;
  border-radius: 999px;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
  color: var(--sl-color-gray-2);
  font-size: 0.74rem;
  cursor: pointer;
}

.qm-hist-chip:hover {
  border-color: var(--xx-seal);
  color: var(--xx-seal);
}

.qm-hist-clear {
  border: none;
  background: transparent;
  color: var(--sl-color-gray-3);
  font-size: 0.73rem;
  cursor: pointer;
}

.qm-refreshing {
  opacity: 0.45;
  transition: opacity 0.2s ease;
}

.qm-meta-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.65rem 1rem;
  padding-bottom: 0.72rem;
  border-bottom: 1px dashed var(--xx-border);
}

.qm-meta-headline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.65rem;
  font-family: var(--font-serif);
  font-size: 1.02rem;
  color: var(--sl-color-white);
}

.qm-meta-sub {
  font-family: var(--font-sans);
  font-size: 0.78rem;
  color: var(--sl-color-gray-3);
}

.qm-ju-badge {
  padding: 0.16rem 0.5rem;
  border-radius: 0.34rem;
  font-size: 0.78rem;
  font-weight: 700;
}

.qm-ju-badge.is-yang {
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
}

.qm-ju-badge.is-yin {
  background: var(--xx-gold-soft);
  color: var(--xx-gold);
}

.qm-meta-chips {
  margin-top: 0.42rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.28rem 0.85rem;
  font-size: 0.78rem;
  color: var(--sl-color-gray-2);
}

.qm-meta-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.42rem;
}

/* 白话读局卡 */
.qm-plain-card {
  margin-top: 0.72rem;
  padding: 0.68rem 0.82rem;
  border-radius: 0.58rem;
  background: var(--xx-surface-soft);
  border: 1px solid var(--xx-border);
}

.qm-plain-head strong {
  font-family: var(--font-serif);
  font-size: 0.86rem;
  color: var(--sl-color-white);
}

.qm-plain-items {
  margin-top: 0.48rem;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.45rem;
}

.qm-pi-chip {
  padding: 0.4rem 0.55rem;
  border-radius: 0.44rem;
  border: 1px solid var(--xx-border);
  background: var(--xx-surface);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.12rem;
  cursor: pointer;
  text-align: left;
}

.qm-pi-chip:hover {
  border-color: var(--xx-seal);
}

.qm-pi-chip em {
  font-style: normal;
  font-size: 0.68rem;
  color: var(--sl-color-gray-3);
}

.qm-pi-chip strong {
  font-family: var(--font-serif);
  font-size: 0.84rem;
  color: var(--sl-color-white);
}

.qm-plain-note {
  margin: 0.45rem 0 0;
  font-size: 0.78rem;
  color: var(--sl-color-gray-2);
}

/* 图例解剖盒 */
.qm-legend-box {
  margin-top: 0.65rem;
  padding: 0.72rem 0.86rem;
  border-radius: 0.58rem;
  border: 1px dashed var(--xx-border-strong);
  background: var(--sl-color-bg);
  display: grid;
  grid-template-columns: minmax(14rem, 1fr) minmax(0, 1.3fr);
  gap: 0.8rem 1.2rem;
  align-items: center;
}

.qm-legend-sample {
  padding: 0.55rem 0.68rem;
  border-radius: 0.52rem;
  border: 1px solid var(--xx-seal);
  background: var(--xx-surface);
  display: flex;
  flex-direction: column;
  gap: 0.34rem;
  font-size: 0.74rem;
  color: var(--sl-color-gray-2);
}

.qm-ls-row {
  display: flex;
  justify-content: space-between;
  gap: 0.4rem;
}

.qm-ls-row.is-foot {
  padding-top: 0.22rem;
  border-top: 1px dashed var(--xx-border);
  font-size: 0.7rem;
}

.qm-ls-red b {
  color: var(--xx-seal);
}

.qm-legend-tips p {
  margin: 0.16rem 0;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--sl-color-gray-2);
}

.qm-alert-strip {
  margin-top: 0.68rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.36rem;
}

.qm-pat-pill {
  padding: 0.16rem 0.52rem;
  border-radius: 999px;
  font-size: 0.73rem;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: pointer;
}

.qm-pat-pill.is-good,
.qm-v-badge.is-good {
  background: rgba(45, 118, 86, 0.11);
  color: #256448;
  border-color: rgba(45, 118, 86, 0.22);
}

.dark .qm-pat-pill.is-good,
.dark .qm-v-badge.is-good {
  color: #8fd2b0;
  border-color: rgba(143, 210, 176, 0.28);
}

.qm-pat-pill.is-mid,
.qm-v-badge.is-mid {
  background: var(--xx-gold-soft);
  color: var(--xx-gold);
  border-color: rgba(166, 124, 55, 0.24);
}

.qm-pat-pill.is-bad,
.qm-v-badge.is-bad {
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
  border-color: rgba(154, 43, 35, 0.24);
}

.qm-board-layout {
  margin-top: 0.9rem;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(17.5rem, 1fr);
  gap: 1rem;
  align-items: start;
}

.qm-loshu-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.45rem;
}

.qm-cell {
  min-height: 7.45rem;
  padding: 0.52rem 0.56rem 0.44rem;
  border-radius: 0.62rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
  text-align: left;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.22rem;
}

.qm-cell.is-outer {
  cursor: pointer;
  animation: qm-palace-in 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.qm-cell.is-outer:hover {
  border-color: var(--xx-border-strong);
  transform: translateY(-1px);
}

.qm-cell.is-zhifu {
  background: var(--xx-surface-soft);
}

.qm-cell.is-selected {
  border-color: var(--xx-seal);
  box-shadow: 0 0 0 2px var(--xx-seal-soft);
}

.qm-cell.is-center {
  background: var(--xx-surface-soft);
  border-style: dashed;
  align-items: center;
  justify-content: center;
}

.qm-center-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  text-align: center;
}

.qm-center-label {
  font-size: 0.72rem;
  color: var(--sl-color-gray-3);
}

.qm-center-stem {
  font-family: var(--font-serif);
  font-size: 1.5rem;
  color: var(--xx-gold);
  line-height: 1.1;
}

.qm-center-note {
  font-size: 0.67rem;
  color: var(--sl-color-gray-3);
}

.qm-cell-top,
.qm-cell-mid,
.qm-cell-bot,
.qm-cell-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem;
}

.qm-spirit {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--sl-color-gray-2);
}

.qm-micro-flags {
  display: flex;
  gap: 0.16rem;
}

.qm-mf {
  font-size: 0.63rem;
  font-weight: 700;
  padding: 0.04rem 0.24rem;
  border-radius: 0.22rem;
  line-height: 1.25;
}

.qm-mf.is-seal {
  background: var(--xx-seal);
  color: #fffaf4;
}

.qm-mf.is-gold {
  background: var(--xx-gold-soft);
  color: var(--xx-gold);
}

.qm-mf.is-void {
  border: 1px dashed var(--sl-color-gray-3);
  color: var(--sl-color-gray-3);
}

.qm-mf.is-horse {
  background: rgba(45, 118, 86, 0.13);
  color: #256448;
}

.dark .qm-mf.is-horse {
  color: #8fd2b0;
}

.qm-star {
  font-family: var(--font-serif);
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--sl-color-white);
}

.qm-qin-dot {
  font-style: normal;
  font-size: 0.7rem;
  color: var(--xx-gold);
}

.qm-hstem {
  display: inline-flex;
  align-items: baseline;
  gap: 0.14rem;
  font-family: var(--font-serif);
}

.qm-hstem strong {
  font-size: 1.12rem;
  color: var(--xx-seal);
  line-height: 1;
}

.qm-hstem small {
  font-size: 0.7rem;
  color: var(--xx-gold);
}

.qm-gate {
  font-family: var(--font-serif);
  font-size: 0.88rem;
  font-weight: 700;
}

.is-gate-good {
  color: #256448;
}
.dark .is-gate-good {
  color: #8fd2b0;
}
.is-gate-bad {
  color: var(--xx-seal);
}
.is-gate-mid {
  color: var(--xx-gold);
}

.qm-estem {
  font-family: var(--font-serif);
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--sl-color-gray-1);
}

.qm-cell-foot {
  padding-top: 0.16rem;
  border-top: 1px dashed var(--xx-border);
  font-size: 0.68rem;
  color: var(--sl-color-gray-3);
}

.qm-warn-dots {
  display: flex;
  gap: 0.16rem;
}

.qm-wd {
  font-style: normal;
  font-size: 0.64rem;
  font-weight: 700;
  color: var(--xx-seal);
}

.qm-wd.is-role {
  color: var(--xx-gold);
}

.qm-inspector {
  padding: 0.85rem 0.95rem;
  border-radius: 0.7rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.qm-ins-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.4rem;
  padding-bottom: 0.55rem;
  border-bottom: 1px dashed var(--xx-border);
}

.qm-ins-head h3 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.12rem;
  color: var(--sl-color-white);
}

.qm-ins-sub {
  margin: 0.14rem 0 0;
  font-size: 0.76rem;
  color: var(--sl-color-gray-3);
}

.qm-ins-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  align-items: flex-start;
}

.qm-role-badge {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 0.12rem 0.42rem;
  border-radius: 999px;
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
}

.qm-role-badge.is-gold {
  background: var(--xx-gold-soft);
  color: var(--xx-gold);
}

.qm-ins-response {
  margin-top: 0.65rem;
  padding: 0.62rem 0.74rem;
  border-radius: 0.52rem;
  border-left: 3px solid var(--xx-gold);
  background: var(--xx-surface);
}

.qm-ins-response.is-good {
  border-left-color: #256448;
}
.qm-ins-response.is-bad {
  border-left-color: var(--xx-seal);
}

.qm-resp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: var(--sl-color-white);
}

.qm-ins-response p {
  margin: 0.26rem 0 0;
  font-size: 0.78rem;
  line-height: 1.55;
  color: var(--sl-color-gray-2);
}

.qm-v-badge {
  padding: 0.06rem 0.38rem;
  border-radius: 0.26rem;
  font-size: 0.68rem;
  font-weight: 700;
  border: 1px solid transparent;
  flex-shrink: 0;
}

.qm-ins-dl {
  margin: 0.7rem 0 0;
  display: flex;
  flex-direction: column;
  gap: 0.48rem;
}

.qm-ins-dl dt {
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--sl-color-gray-3);
}

.qm-ins-dl dd {
  margin: 0.1rem 0 0;
  font-size: 0.79rem;
  line-height: 1.55;
  color: var(--sl-color-gray-1);
}

.qm-alt-note {
  font-size: 0.73rem;
  color: var(--sl-color-gray-3);
}

.qm-ins-pats {
  margin-top: 0.68rem;
  display: flex;
  flex-direction: column;
  gap: 0.38rem;
}

.qm-ins-pat-item {
  padding: 0.44rem 0.6rem;
  border-radius: 0.42rem;
  font-size: 0.76rem;
  line-height: 1.5;
  background: var(--xx-surface-soft);
  display: flex;
  flex-direction: column;
  gap: 0.08rem;
}

.qm-ins-pat-item.is-good strong {
  color: #256448;
}
.dark .qm-ins-pat-item.is-good strong {
  color: #8fd2b0;
}
.qm-ins-pat-item.is-bad strong {
  color: var(--xx-seal);
}
.qm-ins-pat-item.is-mid strong {
  color: var(--xx-gold);
}

.qm-footnote {
  margin: 0.55rem 0 0;
  font-size: 0.71rem;
  color: var(--sl-color-gray-3);
}

.qm-tabs {
  margin-top: 1rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  border-bottom: 1px solid var(--xx-border);
}

.qm-tab {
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

.qm-tab.is-active {
  color: var(--xx-seal);
  border-bottom-color: var(--xx-seal);
}

.qm-tab-n {
  padding: 0.04rem 0.36rem;
  border-radius: 999px;
  font-size: 0.68rem;
  background: var(--xx-surface-soft);
  color: var(--sl-color-gray-2);
}

.qm-tab-body {
  padding-top: 0.8rem;
}

.qm-pat-grid,
.qm-classic-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.6rem;
}

.qm-pat-card,
.qm-classic-card {
  padding: 0.66rem 0.78rem;
  border-radius: 0.55rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.qm-pat-card {
  cursor: pointer;
}

.qm-pat-card:hover,
.qm-classic-card:hover {
  border-color: var(--xx-seal);
}

.qm-pat-card p {
  margin: 0.24rem 0 0;
  font-size: 0.77rem;
  line-height: 1.52;
  color: var(--sl-color-gray-2);
}

.qm-classic-card {
  display: flex;
  flex-direction: column;
  gap: 0.22rem;
  text-decoration: none;
}

.qm-classic-card strong {
  font-family: var(--font-serif);
  font-size: 0.87rem;
  color: var(--xx-seal);
}

.qm-classic-card span {
  font-size: 0.76rem;
  line-height: 1.5;
  color: var(--sl-color-gray-2);
}

.qm-empty-note {
  margin: 0;
  font-size: 0.8rem;
  color: var(--sl-color-gray-3);
}

.qm-table-wrap {
  overflow-x: auto;
}

.qm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
}

.qm-table th,
.qm-table td {
  padding: 0.48rem 0.55rem;
  border-bottom: 1px solid var(--xx-border);
  text-align: left;
  white-space: nowrap;
}

.qm-table th {
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
  font-weight: 600;
}

.qm-table tbody tr {
  cursor: pointer;
}

.qm-table tbody tr:hover,
.qm-table tbody tr.is-row-sel {
  background: var(--xx-surface-soft);
}

.qm-td-flags {
  display: flex;
  gap: 0.24rem;
  color: var(--xx-seal);
  font-size: 0.72rem;
  font-weight: 700;
}

@keyframes qm-palace-in {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.94);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (max-width: 880px) {
  .qm-form-grid,
  .qm-board-layout,
  .qm-legend-box {
    grid-template-columns: 1fr;
  }

  .qm-plain-items {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .qm-compass-wrap {
    width: 11.2rem;
    height: 11.2rem;
  }
}

@media (max-width: 640px) {
  .qm-pat-grid,
  .qm-classic-grid {
    grid-template-columns: 1fr;
  }

  .qm-cell {
    min-height: 6.4rem;
    padding: 0.4rem 0.42rem 0.36rem;
  }

  .qm-star,
  .qm-gate {
    font-size: 0.78rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .qm-rotor,
  .qm-ripple,
  .qm-cell.is-outer {
    animation: none !important;
    transition: none !important;
  }
}
</style>
