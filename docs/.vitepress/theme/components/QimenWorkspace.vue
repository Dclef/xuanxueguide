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
import { fmtElShort, fmtGz } from '../lib/i18n';

type QmTab = 'patterns' | 'table' | 'classics';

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
const isCasting = ref(false);
const castSeq = ref(0);
const copied = ref(false);
const history = ref<HistoryItem[]>([]);

let timerId: ReturnType<typeof setTimeout> | null = null;
function clearTimer() {
  if (timerId !== null) {
    clearTimeout(timerId);
    timerId = null;
  }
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
});

onBeforeUnmount(() => clearTimer());

function setNow() {
  datetimeInput.value = toLocalInputValue(new Date());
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

  clearTimer();
  isCasting.value = true;
  timerId = setTimeout(() => {
    result.value = computedRes;
    selectedPalace.value = computedRes.zhiFuPalace || 1;
    activeTab.value = 'patterns';
    castSeq.value++;
    isCasting.value = false;
    saveHistory(computedRes, dt.getTime());
    timerId = null;
  }, 380);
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
  clearTimer();
  isCasting.value = false;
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
    // ignore clipboard denial
  }
}

const idleBlueprint = [
  { num: 4, zh: '巽', en: 'Xun', dir: 'SE', dirZh: '东南' },
  { num: 9, zh: '离', en: 'Li', dir: 'S', dirZh: '正南' },
  { num: 2, zh: '坤', en: 'Kun', dir: 'SW', dirZh: '西南' },
  { num: 3, zh: '震', en: 'Zhen', dir: 'E', dirZh: '正东' },
  { num: 5, zh: '中', en: 'Center', dir: '5', dirZh: '中宫' },
  { num: 7, zh: '兑', en: 'Dui', dir: 'W', dirZh: '正西' },
  { num: 8, zh: '艮', en: 'Gen', dir: 'NE', dirZh: '东北' },
  { num: 1, zh: '坎', en: 'Kan', dir: 'N', dirZh: '正北' },
  { num: 6, zh: '乾', en: 'Qian', dir: 'NW', dirZh: '西北' },
];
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
              '转盘时家奇门 · 拆补 / 茅山 / 手动定局 · 九宫四盘与八十一组十干克应',
              'Rotating-plate Hour Qimen · ChaiBu / MaoShan / Manual Ju · 9 Palaces & 81 Ten-Stem Responses',
            )
          }}
        </p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" :href="isEn ? '/en/liuren' : '/liuren'">{{ tr('大六壬 →', 'Da Liu Ren →') }}</a>
        <a class="xt-btn" href="/docs/奇门法窍/001卷一" target="_self">{{ tr('《奇门法窍》原文 ↗', 'QiMen FaQiao ↗') }}</a>
      </div>
    </header>

    <!-- 起局控制区 -->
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
              <button
                type="button"
                class="xt-seg"
                :class="{ 'is-active': manualIsYang }"
                @click="manualIsYang = true"
              >
                {{ tr('阳遁', 'Yang Dun') }}
              </button>
              <button
                type="button"
                class="xt-seg"
                :class="{ 'is-active': !manualIsYang }"
                @click="manualIsYang = false"
              >
                {{ tr('阴遁', 'Yin Dun') }}
              </button>
            </div>
            <label class="qm-ju-select">
              <span>{{ tr('局数', 'Ju') }}</span>
              <select v-model.number="manualJu" class="xt-input">
                <option v-for="n in 9" :key="n" :value="n">
                  {{ isEn ? `Ju ${n}` : `${n} 局` }}
                </option>
              </select>
            </label>
          </div>

          <p class="qm-hint">
            <template v-if="method === 'chaibu'">
              {{
                tr(
                  '拆补法以节气准确交节为界，依日柱符头（子午卯酉上元、寅申巳亥中元、辰戌丑未下元）定局；中五宫天禽与寄干随天芮同行于坤二。',
                  'ChaiBu uses exact solar terms and the day pillar’s FuTou branch to pick Upper/Middle/Lower yuan; Center-5 TianQin rides with TianRui.',
                )
              }}
            </template>
            <template v-else-if="method === 'maoshan'">
              {{
                tr(
                  '茅山法严格自交节时刻起每 120 小时为一元（上/中/下元），不另拆补超神。',
                  'MaoShan divides each solar term strictly into 120-hour segments from the exact solar term timestamp.',
                )
              }}
            </template>
            <template v-else>
              {{
                tr(
                  '手动定局适合对照古籍盘例，直接按当前四柱与所选阴阳局数演布四盘。',
                  'Manual Ju lets you inspect any of the 18 Yin/Yang layouts directly against classical examples.',
                )
              }}
            </template>
          </p>
        </div>

        <!-- 起局前洛书空盘意象 -->
        <div class="qm-idle-box" :class="{ 'is-casting': isCasting }" aria-hidden="true">
          <div class="qm-idle-grid">
            <div v-for="cell in idleBlueprint" :key="cell.num" class="qm-idle-cell" :class="{ 'is-center': cell.num === 5 }">
              <span class="qm-idle-dir">{{ isEn ? cell.dir : cell.dirZh }}</span>
              <strong class="qm-idle-tri">{{ isEn ? cell.en : `${cell.zh}${cell.num}` }}</strong>
            </div>
          </div>
          <span class="qm-idle-caption">
            {{ isCasting ? tr('转动九宫星门…', 'Rotating palaces…') : tr('洛书九宫 · 静待起局', 'Lo Shu Grid · Ready to Cast') }}
          </span>
        </div>
      </div>

      <div v-if="history.length" class="qm-history">
        <span class="qm-hist-label">{{ tr('最近起局', 'Recent') }}</span>
        <div class="qm-hist-list">
          <button
            v-for="item in history"
            :key="item.key"
            type="button"
            class="qm-hist-chip"
            @click="replayHistory(item)"
          >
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
              {{ result.isYang ? tr('阳遁', 'Yang') : tr('阴遁', 'Yin') }}{{ result.ju }}{{ tr('局', '') }}
            </span>
            <strong>{{ result.jieQi }} · {{ isEn ? result.yuanEn : result.yuan }}</strong>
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
          <button type="button" class="xt-btn" @click="copySummary">
            {{ copied ? tr('已复制', 'Copied') : tr('复制摘要', 'Copy') }}
          </button>
          <button type="button" class="xt-btn" @click="clearResult">{{ tr('清空', 'Clear') }}</button>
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
            <!-- 中五宫 -->
            <div v-if="num === 5" class="qm-cell is-center">
              <div class="qm-center-inner">
                <span class="qm-center-label">{{ tr('中五宫', 'Center 5') }}</span>
                <strong class="qm-center-stem">{{ result.palaces[5].earthStem }}</strong>
                <span class="qm-center-note">{{ tr('天禽随天芮', 'TianQin → TianRui') }}</span>
              </div>
            </div>

            <!-- 外八宫 -->
            <button
              v-else
              type="button"
              class="qm-cell is-outer"
              :class="{
                'is-selected': selectedPalace === num,
                'is-zhifu': result.palaces[num].isZhiFu,
                'is-void': result.palaces[num].isVoid,
              }"
              :style="{ animationDelay: `${idx * 28}ms` }"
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

        <!-- 选中宫位详析 -->
        <aside v-if="currentPalace && currentPalace.num !== 5" class="qm-inspector" :aria-label="tr('选中宫位详情', 'Selected palace detail')">
          <div class="qm-ins-head">
            <div>
              <h3>
                {{ isEn ? `${currentPalace.trigramEn} Palace ${currentPalace.num}` : `${currentPalace.trigram}${currentPalace.num}宫` }}
              </h3>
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

      <!-- 底部多维页签 -->
      <div class="qm-tabs">
        <button type="button" class="qm-tab" :class="{ 'is-active': activeTab === 'patterns' }" @click="activeTab = 'patterns'">
          {{ tr('克应与吉凶格', 'Formations') }}
          <span class="qm-tab-n">{{ result.globalPatterns.length }}</span>
        </button>
        <button type="button" class="qm-tab" :class="{ 'is-active': activeTab === 'table' }" @click="activeTab = 'table'">
          {{ tr('八宫速览', 'Summary Table') }}
        </button>
        <button type="button" class="qm-tab" :class="{ 'is-active': activeTab === 'classics' }" @click="activeTab = 'classics'">
          {{ tr('古籍参读', 'Classics') }}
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
          {{ tr('本局无显著全局大格，可点击上方任意宫位查看十干克应与门星神组合。', 'No major global formations flagged; click any palace above to inspect stem responses.') }}
        </p>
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

.qm-hint {
  margin: 0;
  font-size: 0.77rem;
  line-height: 1.55;
  color: var(--sl-color-gray-3);
}

/* 空盘洛书示意图 */
.qm-idle-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.45rem;
}

.qm-idle-grid {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.3rem;
  padding: 0.45rem;
  border-radius: 0.7rem;
  border: 1px solid var(--xx-border);
  background: var(--xx-surface-soft);
  transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
}

.qm-idle-box.is-casting .qm-idle-grid {
  transform: scale(0.96) rotate(4deg);
}

.qm-idle-cell {
  aspect-ratio: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.1rem;
  border-radius: 0.42rem;
  border: 1px dashed var(--xx-border-strong);
  background: var(--xx-surface);
}

.qm-idle-cell.is-center {
  border-style: solid;
  background: var(--xx-gold-soft);
}

.qm-idle-dir {
  font-size: 0.62rem;
  color: var(--sl-color-gray-3);
}

.qm-idle-tri {
  font-family: var(--font-serif);
  font-size: 0.85rem;
  color: var(--sl-color-gray-1);
}

.qm-idle-caption {
  font-size: 0.73rem;
  color: var(--sl-color-gray-3);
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

.qm-hist-clear:hover {
  color: var(--xx-seal);
}

.qm-refreshing {
  opacity: 0.5;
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
  gap: 0.45rem;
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
  animation: qm-palace-in 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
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

/* 详情面板 */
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

/* 页签 */
.qm-tabs {
  margin-top: 1rem;
  display: flex;
  gap: 0.25rem;
  border-bottom: 1px solid var(--xx-border);
}

.qm-tab {
  padding: 0.48rem 0.85rem;
  border: none;
  background: transparent;
  color: var(--sl-color-gray-3);
  font-size: 0.83rem;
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
    transform: translateY(6px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (max-width: 880px) {
  .qm-form-grid,
  .qm-board-layout {
    grid-template-columns: 1fr;
  }

  .qm-idle-box {
    max-width: 15rem;
    margin: 0 auto;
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
  .qm-cell.is-outer,
  .qm-idle-grid {
    animation: none !important;
    transition: none !important;
  }
}
</style>
