<script setup lang="ts">
import { Solar } from 'lunar-typescript';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  buildLiuYaoChart,
  castLiuYaoByTime,
  lookupHexagram,
  tossThreeCoins,
  TRIGRAM_BY_CODE,
  type LiuYaoChart,
  type YaoValue,
} from '../lib/liuyao';
import { analyzeLiuYaoClassics, type ClassicTone } from '../lib/liuyaoClassics';
import { fmtBranch, fmtEl, fmtGz, fmtLiuQin, fmtSixGod, fmtYaoPos, useUiLang } from '../lib/i18n';

type CastMode = 'coin' | 'manual' | 'time';
type ReadingTab = 'focus' | 'moving' | 'classics' | 'hidden';

interface LiuYaoHistoryItem {
  id: string;
  ts: number;
  values: YaoValue[];
  question: string;
  topic: string;
  mainName: string;
  changedName?: string;
}

const HISTORY_KEY = 'xxg-liuyao-history-v1';
const { isEn, lp, tr } = useUiLang();

const mode = ref<CastMode>('coin');
const question = ref('');
const yongShenTopic = ref('世应');
const tossedValues = ref<YaoValue[]>([]);
const lastCoins = ref<[2 | 3, 2 | 3, 2 | 3]>([3, 2, 3]);
const manualValues = ref<YaoValue[]>([7, 8, 9, 7, 8, 7]);
const chart = ref<LiuYaoChart | null>(null);

// Animation & interaction states
const coinAnimTick = ref(0);
const isFlipping = ref(false);
const isAutoCasting = ref(false);
const isFastToss = ref(false);
const isTimeCasting = ref(false);
const castSeq = ref(0);
const activeTab = ref<ReadingTab>('focus');
const expandAllTabs = ref(false);
const copied = ref(false);
const history = ref<LiuYaoHistoryItem[]>([]);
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
      history.value = parsed.filter(
        (x) => x && Array.isArray(x.values) && x.values.length === 6 && typeof x.mainName === 'string',
      ).slice(0, 6);
    }
  } catch {
    // ignore storage errors
  }
}

function saveHistoryItem(c: LiuYaoChart, vals: YaoValue[], date: Date) {
  if (typeof window === 'undefined') return;
  const item: LiuYaoHistoryItem = {
    id: `${date.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    ts: date.getTime(),
    values: [...vals],
    question: question.value.trim(),
    topic: yongShenTopic.value,
    mainName: c.mainHex.fullName,
    changedName: c.changedHex?.fullName,
  };
  history.value = [item, ...history.value.filter((x) => x.ts !== item.ts)].slice(0, 6);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value));
  } catch {
    // ignore quota errors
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

function restoreHistory(item: LiuYaoHistoryItem) {
  clearTimers();
  isFlipping.value = false;
  isAutoCasting.value = false;
  isTimeCasting.value = false;
  question.value = item.question;
  yongShenTopic.value = item.topic || '世应';
  tossedValues.value = [...item.values];
  manualValues.value = [...item.values];
  chart.value = buildLiuYaoChart(item.values, new Date(item.ts));
  castSeq.value++;
  activeTab.value = 'focus';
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

const yaoOptions = computed<Array<{ val: YaoValue; label: string }>>(() => [
  { val: 7, label: tr('少阳（— 静）', 'Young Yang (— static)') },
  { val: 8, label: tr('少阴（- - 静）', 'Young Yin (- - static)') },
  { val: 9, label: tr('老阳（○ 动变阴）', 'Old Yang (○ moves to Yin)') },
  { val: 6, label: tr('老阴（× 动变阳）', 'Old Yin (× moves to Yang)') },
]);

const TOPIC_MAP: Record<string, { labelEn: string; god: string; godEn: string; tip: string; tipEn: string }> = {
  世应: {
    labelEn: 'Self / Other (世应)',
    god: '世爻 / 应爻',
    godEn: 'Shi / Ying Lines',
    tip: '综合问事以世爻代表自己、应爻代表对方或所求之事，看世应生克与旺衰。',
    tipEn: 'For general queries, Shi (世) represents you and Ying (应) represents the other party or situation.',
  },
  财帛: {
    labelEn: 'Wealth (财帛)',
    god: '妻财',
    godEn: 'Wealth Line (妻财)',
    tip: '求财营谋以妻财为用神，喜子孙发动生财、忌兄弟劫财。',
    tipEn: 'Wealth (妻财) is the Focus Spirit; moving Offspring (子孙) supports it while Siblings (兄弟) drain it.',
  },
  功名: {
    labelEn: 'Career (功名)',
    god: '官鬼',
    godEn: 'Officer Line (官鬼)',
    tip: '求职升迁、考试仕途常以官鬼与父母并看，喜财生官、忌子孙伤官。',
    tipEn: 'Officer (官鬼) and Parents (父母) are examined together; Wealth feeds Officer, while Offspring counters it.',
  },
  学业: {
    labelEn: 'Study / Docs (学业)',
    god: '父母',
    godEn: 'Parents Line (父母)',
    tip: '文书考学、签约置业以父母为用神，喜官鬼相生、忌妻财克父母。',
    tipEn: 'Parents (父母) governs exams, contracts, and documents; Officer feeds it while Wealth counters it.',
  },
  姻缘: {
    labelEn: 'Marriage (姻缘)',
    god: '妻财 / 官鬼',
    godEn: 'Wealth / Officer',
    tip: '男占婚以妻财为用、女占婚以官鬼为用，兼看世应相生相合与否。',
    tipEn: 'Traditionally Wealth (妻财) for men and Officer (官鬼) for women, alongside Shi–Ying harmony.',
  },
  康宁: {
    labelEn: 'Health (康宁)',
    god: '子孙 / 官鬼',
    godEn: 'Offspring / Officer',
    tip: '问健康平安喜子孙旺相（福神解忧），忌官鬼持世或动克世爻。',
    tipEn: 'Strong Offspring (子孙) brings relief and recovery; watch whether Officer (官鬼) clashes or weighs on Shi.',
  },
};

const POS_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
const POS_SHORT_EN = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'];

function elClass(el: string): string {
  if (el === '木') return 'wx-wood';
  if (el === '火') return 'wx-fire';
  if (el === '土') return 'wx-earth';
  if (el === '金') return 'wx-metal';
  return 'wx-water';
}

function toneClass(t: ClassicTone): string {
  if (t === 'auspicious') return 'is-good';
  if (t === 'caution') return 'is-warn';
  return 'is-gold';
}

function yaoValueInfo(v: YaoValue): { name: string; nameEn: string; isYang: boolean; isMoving: boolean; mark: string; coinNote: string } {
  if (v === 9) return { name: '老阳', nameEn: 'Old Yang', isYang: true, isMoving: true, mark: '○', coinNote: tr('三正（永乐通宝）→ 动变阴', '3 Obverse (Yongle) → moves to Yin') };
  if (v === 6) return { name: '老阴', nameEn: 'Old Yin', isYang: false, isMoving: true, mark: '×', coinNote: tr('三背（素背）→ 动变阳', '3 Reverse (Plain) → moves to Yang') };
  if (v === 7) return { name: '少阳', nameEn: 'Young Yang', isYang: true, isMoving: false, mark: '', coinNote: tr('两背一正 → 静阳爻', '2 Reverse 1 Obverse → Static Yang') };
  return { name: '少阴', nameEn: 'Young Yin', isYang: false, isMoving: false, mark: '', coinNote: tr('两正一背 → 静阴爻', '2 Obverse 1 Reverse → Static Yin') };
}

function finalizeChart(vals: YaoValue[]) {
  const now = new Date();
  const c = buildLiuYaoChart(vals, now);
  chart.value = c;
  castSeq.value++;
  activeTab.value = 'focus';
  saveHistoryItem(c, vals, now);
}

function tossOnce() {
  if (isAutoCasting.value || isFlipping.value) return;
  if (tossedValues.value.length >= 6) {
    tossedValues.value = [];
    chart.value = null;
  }
  const res = tossThreeCoins();
  isFastToss.value = false;
  isFlipping.value = true;
  coinAnimTick.value++;
  lastCoins.value = res.coins;

  // 0.92s flight + up to 0.14s stagger = 1.06s full arc, bounce & settle
  schedule(() => {
    tossedValues.value = [...tossedValues.value, res.value];
    isFlipping.value = false;
    if (tossedValues.value.length === 6) {
      finalizeChart(tossedValues.value);
    }
  }, 1060);
}

function tossAllSix() {
  if (isAutoCasting.value || isFlipping.value) return;
  clearTimers();
  tossedValues.value = [];
  chart.value = null;
  isFastToss.value = true;
  isAutoCasting.value = true;

  const sequence = Array.from({ length: 6 }, () => tossThreeCoins());
  sequence.forEach((step, idx) => {
    schedule(() => {
      coinAnimTick.value++;
      isFlipping.value = true;
      lastCoins.value = step.coins;
    }, idx * 640);

    schedule(() => {
      tossedValues.value = [...tossedValues.value, step.value];
      if (idx === 5) {
        isFlipping.value = false;
        isFastToss.value = false;
        isAutoCasting.value = false;
        finalizeChart(sequence.map((s) => s.value));
      }
    }, idx * 640 + 580);
  });
}

function resetCoins() {
  clearTimers();
  isFlipping.value = false;
  isFastToss.value = false;
  isAutoCasting.value = false;
  isTimeCasting.value = false;
  tossedValues.value = [];
  chart.value = null;
}

function castManual() {
  finalizeChart([...manualValues.value]);
}

function castByTimeNow() {
  if (isTimeCasting.value) return;
  clearTimers();
  isTimeCasting.value = true;
  refreshClock();
  schedule(() => {
    const vals = castLiuYaoByTime(new Date());
    tossedValues.value = vals;
    isTimeCasting.value = false;
    finalizeChart(vals);
  }, 420);
}

// Live incremental preview during coin tossing
const liveCoinSummary = computed(() => {
  const vals = tossedValues.value;
  if (vals.length === 0) return null;
  const bits = vals.map((v) => (v === 7 || v === 9 ? '1' : '0')).join('');
  if (vals.length === 6) {
    const main = lookupHexagram(bits);
    const hasMove = vals.some((v) => v === 6 || v === 9);
    const changed = hasMove
      ? lookupHexagram(vals.map((v) => (v === 6 || v === 7 ? '1' : '0')).join(''))
      : null;
    return changed
      ? `${main.fullName} ${tr('之', '→')} ${changed.fullName}`
      : `${main.fullName}（${tr('静卦', 'Static')}）`;
  }
  if (vals.length >= 3) {
    const lower = TRIGRAM_BY_CODE.get(bits.slice(0, 3));
    if (lower) {
      return isEn.value
        ? `Lower ${lower.symbol} ${lower.name} · ${6 - vals.length} lines left`
        : `下卦已定：${lower.name}${lower.nature} ${lower.symbol} · 尚余 ${6 - vals.length} 爻`;
    }
  }
  return isEn.value ? `Line ${vals.length} of 6 cast` : `已起 ${vals.length} / 6 爻`;
});

const lastTossNotice = computed(() => {
  const len = tossedValues.value.length;
  if (len === 0) return '';
  const val = tossedValues.value[len - 1];
  const info = yaoValueInfo(val);
  const pos = isEn.value ? POS_SHORT_EN[len - 1] : POS_NAMES[len - 1];
  return isEn.value
    ? `${pos}: ${info.nameEn} (${val}) · ${info.coinNote}`
    : `${pos}得「${info.name}（${val}）」：${info.coinNote}`;
});

// Live preview for Manual mode
const manualPreview = computed(() => {
  const vals = manualValues.value;
  const mainCode = vals.map((v) => (v === 7 || v === 9 ? '1' : '0')).join('');
  const main = lookupHexagram(mainCode);
  const hasMove = vals.some((v) => v === 6 || v === 9);
  const changed = hasMove
    ? lookupHexagram(vals.map((v) => (v === 6 || v === 7 ? '1' : '0')).join(''))
    : null;
  return { main, changed };
});

const displayLines = computed(() => {
  if (!chart.value) return [];
  return [...chart.value.lines].reverse();
});

const activeTopicInfo = computed(() => TOPIC_MAP[yongShenTopic.value] || TOPIC_MAP['世应']);
const classicInfo = computed(() => (chart.value ? analyzeLiuYaoClassics(chart.value, yongShenTopic.value) : null));

const availableTabs = computed<Array<{ id: ReadingTab; label: string; count?: number }>>(() => {
  const list: Array<{ id: ReadingTab; label: string; count?: number }> = [
    { id: 'focus', label: tr('取用与世应', 'Focus & Shi-Ying') },
  ];
  if (classicInfo.value?.movingDetails.length) {
    list.push({ id: 'moving', label: tr('动爻详批', 'Moving Lines'), count: classicInfo.value.movingDetails.length });
  }
  if (classicInfo.value?.citations.length) {
    list.push({ id: 'classics', label: tr('古籍断语', 'Classics'), count: classicInfo.value.citations.length });
  }
  if (classicInfo.value?.flyingHidden.length) {
    list.push({ id: 'hidden', label: tr('飞伏神', 'Hidden Spirits'), count: classicInfo.value.flyingHidden.length });
  }
  return list;
});

watch(availableTabs, (tabs) => {
  if (!tabs.some((t) => t.id === activeTab.value)) {
    activeTab.value = 'focus';
  }
});

async function copySummary() {
  if (!chart.value) return;
  const c = chart.value;
  const linesText = [...c.lines]
    .reverse()
    .map((l) => {
      const marks = [l.isShi ? '世' : '', l.isYing ? '应' : '', l.isKong ? '空' : '', l.isYuePo ? '月破' : ''].filter(Boolean).join('/');
      const chg = l.changed ? ` → ${l.changed.liuQin}${l.changed.stem}${l.changed.branch}${l.changed.element}` : '';
      return `${l.sixGod} ${l.positionLabel} ${l.liuQin}${l.stem}${l.branch}${l.element}${l.isMoving ? (l.value === 9 ? ' ○' : ' ×') : ''}${marks ? ` [${marks}]` : ''}${chg}`;
    })
    .join('\n');
  const txt = [
    `【六爻纳甲排盘】${c.mainHex.fullName}（${c.mainHex.palace}宫·${c.mainHex.palaceElement}）${c.changedHex ? ` 之 ${c.changedHex.fullName}` : ''}`,
    question.value.trim() ? `占问：${question.value.trim()}（用神：${yongShenTopic.value}）` : `用神参考：${yongShenTopic.value}`,
    `时间：${c.castTimeStr} · ${c.yearGz}年 ${c.monthGz}月 ${c.dayGz}日 ${c.hourGz}时 · 日空：${c.kongWang.join('')}`,
    linesText,
    classicInfo.value?.mainClassic ? `卦辞：${classicInfo.value.mainClassic.guaCi}` : `卦辞：${c.mainHex.guaCi}`,
  ].join('\n');
  try {
    await navigator.clipboard.writeText(txt);
    copied.value = true;
    schedule(() => {
      copied.value = false;
    }, 2000);
  } catch {
    // clipboard unavailable
  }
}
</script>

<template>
  <main class="xt-wrap">
    <header class="xt-header">
      <div>
        <div class="xt-title-row">
          <span class="xt-seal">{{ tr('纳甲', '六爻') }}</span>
          <h1 class="xt-title">{{ tr('六爻纳甲排盘', 'LiuYao Najia Divination') }}</h1>
        </div>
        <p class="xt-subtitle">{{ tr('京房八宫纳甲 · 铜钱摇卦 / 手动指定 / 时间起卦 · 六亲六神世应伏神空亡', 'Jing Fang Eight-Palace Najia · 3-Coin / Manual / Time · Six Gods & Relatives') }}</p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" :href="lp('/meihua')">{{ tr('梅花易数 →', 'MeiHua YiShu →') }}</a>
        <a class="xt-btn" href="/docs/增删卜易/" target="_self">{{ tr('《增删卜易》原文 ↗', 'Zengshan Buyi (ZH) ↗') }}</a>
      </div>
    </header>

    <!-- 起卦操作台 -->
    <section class="xt-card">
      <div class="xt-card-head">
        <div class="xt-seg-group" role="tablist" :aria-label="tr('六爻起卦方式', 'Casting method')">
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'coin' }" @click="mode = 'coin'">{{ tr('铜钱摇卦', '3-Coin Toss') }}</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'manual' }" @click="mode = 'manual'">{{ tr('手动录卦', 'Manual Entry') }}</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'time' }" @click="mode = 'time'">{{ tr('时间起卦', 'By Time') }}</button>
        </div>

        <div class="ly-topic-pick">
          <label for="ly-topic">{{ tr('用神参考', 'Focus Spirit') }}</label>
          <select id="ly-topic" v-model="yongShenTopic">
            <option v-for="(info, k) in TOPIC_MAP" :key="k" :value="k">{{ isEn ? info.labelEn : k }}</option>
          </select>
        </div>
      </div>

      <div class="xt-field" style="margin-bottom:0.85rem">
        <label for="ly-q">{{ tr('所占事项（仅本地显示，不上传）', 'Question (stored locally only, never uploaded)') }}</label>
        <input id="ly-q" v-model="question" type="text" :placeholder="tr('默念所问之事，如：近期推进是否顺遂', 'Optional note on your question')" />
      </div>

      <!-- 模式 1：铜钱摇卦（3D 翻抛动画 + 逐爻画卦台） -->
      <div v-if="mode === 'coin'" class="ly-coin-arena">
        <div class="ly-coin-stage">
          <div class="ly-coins-row" :aria-label="tr('三枚永乐通宝铜钱', 'Three Yongle Tongbao bronze coins')">
            <div v-for="(c, i) in lastCoins" :key="i" class="ly-coin-slot">
              <div
                :key="`coin-${i}-${coinAnimTick}`"
                class="ly-coin"
                :class="[
                  c === 3 ? 'is-front' : 'is-back',
                  tossedValues.length === 0 && !isFlipping ? 'is-idle' : '',
                  coinAnimTick > 0 && isFlipping ? `is-tossing toss-v${i}` : '',
                  isFastToss ? 'is-fast-toss' : '',
                ]"
                role="img"
                :aria-label="c === 3 ? tr('正面：永乐通宝（字面）', 'Obverse: Yongle Tongbao') : tr('背面：素背（光背）', 'Reverse: Plain bronze')"
              >
                <!-- 正面：明代永乐通宝（对读：上永、下乐、右通、左宝） -->
                <svg class="ly-coin-face is-obverse" viewBox="0 0 100 100" aria-hidden="true">
                  <defs>
                    <mask :id="`ly-hole-obv-${i}`">
                      <rect x="0" y="0" width="100" height="100" fill="#fff" />
                      <rect x="39" y="39" width="22" height="22" rx="1.6" fill="#000" />
                    </mask>
                    <radialGradient :id="`ly-rim-obv-${i}`" cx="34%" cy="28%" r="72%">
                      <stop offset="0%" stop-color="#f7e5ad" />
                      <stop offset="45%" stop-color="#cda252" />
                      <stop offset="82%" stop-color="#966c2b" />
                      <stop offset="100%" stop-color="#5d4016" />
                    </radialGradient>
                    <radialGradient :id="`ly-field-obv-${i}`" cx="38%" cy="32%" r="68%">
                      <stop offset="0%" stop-color="#9b7434" />
                      <stop offset="56%" stop-color="#765421" />
                      <stop offset="100%" stop-color="#4e3512" />
                    </radialGradient>
                  </defs>
                  <g :mask="`url(#ly-hole-obv-${i})`">
                    <!-- 外圆金属本体 -->
                    <circle cx="50" cy="50" r="48.5" :fill="`url(#ly-rim-obv-${i})`" />
                    <!-- 钱肉凹面 -->
                    <circle cx="50" cy="50" r="40.5" :fill="`url(#ly-field-obv-${i})`" />
                    <!-- 外廓内沿压光与暗槽 -->
                    <circle cx="50" cy="50" r="41" fill="none" stroke="#3c280c" stroke-opacity="0.45" stroke-width="1.2" />
                    <circle cx="50" cy="50" r="46.2" fill="none" stroke="#fff3c9" stroke-opacity="0.38" stroke-width="0.9" />
                    <!-- 中央凸起方廓 -->
                    <rect x="35.6" y="35.6" width="28.8" height="28.8" rx="2.2" :fill="`url(#ly-rim-obv-${i})`" stroke="#3d290c" stroke-opacity="0.4" stroke-width="0.9" />
                    <!-- 四字阴刻阴影层 -->
                    <g class="ly-coin-glyph-shadow" text-anchor="middle" dominant-baseline="central">
                      <text x="50.7" y="23.6">永</text>
                      <text x="50.7" y="78.1">乐</text>
                      <text x="78.1" y="51.1">通</text>
                      <text x="23.3" y="51.1">宝</text>
                    </g>
                    <!-- 四字阳文浮雕层 -->
                    <g class="ly-coin-glyph-front" text-anchor="middle" dominant-baseline="central">
                      <text x="50" y="22.8">永</text>
                      <text x="50" y="77.3">乐</text>
                      <text x="77.4" y="50.3">通</text>
                      <text x="22.6" y="50.3">宝</text>
                    </g>
                  </g>
                  <!-- 方孔内壁边缘线 -->
                  <rect x="39" y="39" width="22" height="22" rx="1.6" fill="none" stroke="#3c270c" stroke-opacity="0.65" stroke-width="1.1" />
                </svg>

                <!-- 背面：明代永乐通宝素背（光背铸铜包浆） -->
                <svg class="ly-coin-face is-reverse" viewBox="0 0 100 100" aria-hidden="true">
                  <defs>
                    <mask :id="`ly-hole-rev-${i}`">
                      <rect x="0" y="0" width="100" height="100" fill="#fff" />
                      <rect x="39" y="39" width="22" height="22" rx="1.6" fill="#000" />
                    </mask>
                    <radialGradient :id="`ly-rim-rev-${i}`" cx="32%" cy="26%" r="74%">
                      <stop offset="0%" stop-color="#e5cf97" />
                      <stop offset="46%" stop-color="#af8a47" />
                      <stop offset="84%" stop-color="#765624" />
                      <stop offset="100%" stop-color="#453012" />
                    </radialGradient>
                    <radialGradient :id="`ly-field-rev-${i}`" cx="36%" cy="30%" r="70%">
                      <stop offset="0%" stop-color="#876837" />
                      <stop offset="52%" stop-color="#614822" />
                      <stop offset="100%" stop-color="#3c2b12" />
                    </radialGradient>
                    <radialGradient :id="`ly-patina-rev-${i}`" cx="68%" cy="70%" r="48%">
                      <stop offset="0%" stop-color="#3a4a3a" stop-opacity="0.22" />
                      <stop offset="100%" stop-color="#3a4a3a" stop-opacity="0" />
                    </radialGradient>
                  </defs>
                  <g :mask="`url(#ly-hole-rev-${i})`">
                    <circle cx="50" cy="50" r="48.5" :fill="`url(#ly-rim-rev-${i})`" />
                    <circle cx="50" cy="50" r="40.5" :fill="`url(#ly-field-rev-${i})`" />
                    <!-- 古铜包浆与微旋铸纹 -->
                    <circle cx="50" cy="50" r="40.5" :fill="`url(#ly-patina-rev-${i})`" />
                    <circle cx="50" cy="50" r="33" fill="none" stroke="#f6e6b8" stroke-opacity="0.06" stroke-width="0.9" />
                    <circle cx="50" cy="50" r="28" fill="none" stroke="#241807" stroke-opacity="0.1" stroke-width="0.8" />
                    <circle cx="50" cy="50" r="41" fill="none" stroke="#2d200c" stroke-opacity="0.52" stroke-width="1.25" />
                    <circle cx="50" cy="50" r="46.2" fill="none" stroke="#f7e8bd" stroke-opacity="0.3" stroke-width="0.9" />
                    <!-- 素背微光弧（增强无字铸铜质感） -->
                    <path d="M22 30 A34 34 0 0 1 68 20" fill="none" stroke="#fff2c8" stroke-opacity="0.16" stroke-width="2" stroke-linecap="round" />
                    <!-- 中央凸起方廓 -->
                    <rect x="35.6" y="35.6" width="28.8" height="28.8" rx="2.2" :fill="`url(#ly-rim-rev-${i})`" stroke="#31210a" stroke-opacity="0.48" stroke-width="0.95" />
                    <rect x="37" y="37" width="26" height="26" rx="1.8" fill="none" stroke="#f7e8bd" stroke-opacity="0.24" stroke-width="0.65" />
                  </g>
                  <rect x="39" y="39" width="22" height="22" rx="1.6" fill="none" stroke="#2d1d09" stroke-opacity="0.72" stroke-width="1.1" />
                </svg>
              </div>
              <div class="ly-coin-floor" aria-hidden="true">
                <span
                  :key="`ripple-${i}-${coinAnimTick}`"
                  class="ly-coin-ripple"
                  :class="[
                    coinAnimTick > 0 && isFlipping ? `is-rippling ripple-v${i}` : '',
                    isFastToss ? 'is-fast-toss' : '',
                  ]"
                ></span>
                <span
                  :key="`shadow-${i}-${coinAnimTick}`"
                  class="ly-coin-shadow"
                  :class="[
                    coinAnimTick > 0 && isFlipping ? `is-airborne shadow-v${i}` : '',
                    isFastToss ? 'is-fast-toss' : '',
                  ]"
                ></span>
              </div>
              <span class="ly-coin-caption">
                {{
                  c === 3
                    ? (tossedValues.length === 0 && !isFlipping ? tr('正面（字）', 'Obverse') : tr('正 · 3', 'Obv · 3'))
                    : (tossedValues.length === 0 && !isFlipping ? tr('背面（素背）', 'Reverse') : tr('背 · 2', 'Rev · 2'))
                }}
              </span>
            </div>
          </div>

          <div class="ly-coin-legend" aria-hidden="true">
            <span><i class="ly-legend-dot is-obv"></i>{{ tr('永乐通宝 = 正面（字 / 3）', 'Yongle Tongbao = Obverse (3)') }}</span>
            <span><i class="ly-legend-dot is-rev"></i>{{ tr('光背素面 = 背面（背 / 2）', 'Plain bronze = Reverse (2)') }}</span>
          </div>

          <p v-if="lastTossNotice" :key="`note-${tossedValues.length}`" class="ly-toss-notice">
            {{ lastTossNotice }}
          </p>
          <p v-else class="ly-toss-hint">
            {{ tr('静心默念所问之事，点击下方按钮抛掷三枚铜钱，自初爻而上成卦', 'Focus on your question and toss the three coins from bottom line (L1) to top (L6).') }}
          </p>

          <div class="ly-coin-btns">
            <button type="button" class="xt-btn is-primary" :disabled="isAutoCasting || isFlipping" @click="tossOnce">
              <template v-if="isAutoCasting">{{ tr(`起卦中 (${tossedValues.length}/6)…`, `Casting (${tossedValues.length}/6)…`) }}</template>
              <template v-else-if="isFlipping">{{ tr('铜钱翻转中…', 'Tossing…') }}</template>
              <template v-else-if="tossedValues.length < 6">{{ isEn ? `Toss Line ${tossedValues.length + 1}` : `摇第 ${tossedValues.length + 1} 爻` }}</template>
              <template v-else>{{ tr('重摇第一爻', 'Start Over') }}</template>
            </button>
            <button type="button" class="xt-btn" :disabled="isAutoCasting || isFlipping" @click="tossAllSix">
              {{ tr('一键摇满六爻', 'Auto-Toss All 6') }}
            </button>
          </div>
          <button v-if="tossedValues.length || chart" type="button" class="xt-btn is-ghost ly-reset-link" @click="resetCoins">
            {{ tr('清空重摇', 'Clear') }}
          </button>
        </div>

        <!-- 逐爻生卦实时预览盘（自初爻向上逐一画线） -->
        <div class="ly-live-hex" :aria-label="tr('逐爻起卦预览', 'Live hexagram builder')">
          <div class="ly-live-head">
            <span>{{ tr('成卦进度', 'Hexagram Progress') }}</span>
            <strong class="ly-live-status">{{ liveCoinSummary || tr('0 / 6 爻', '0 / 6 lines') }}</strong>
          </div>
          <div class="ly-live-slots">
            <div
              v-for="idx in [5, 4, 3, 2, 1, 0]"
              :key="`slot-${idx}`"
              class="ly-live-row"
              :class="{
                'is-next': tossedValues.length === idx && !isAutoCasting,
                'is-filled': tossedValues[idx] !== undefined,
                'is-upper-split': idx === 3,
              }"
            >
              <span class="ly-live-pos">{{ isEn ? POS_SHORT_EN[idx] : POS_NAMES[idx] }}</span>
              <div class="ly-live-bar-box">
                <div
                  v-if="tossedValues[idx] !== undefined"
                  :key="`drawn-${idx}-${tossedValues[idx]}`"
                  class="ly-bar ly-bar-draw"
                  :class="{
                    'is-yang': yaoValueInfo(tossedValues[idx]).isYang,
                    'is-yin': !yaoValueInfo(tossedValues[idx]).isYang,
                    'is-moving': yaoValueInfo(tossedValues[idx]).isMoving,
                  }"
                >
                  <span v-if="yaoValueInfo(tossedValues[idx]).isYang" class="ly-solid"></span>
                  <template v-else>
                    <span class="ly-half"></span>
                    <span class="ly-gap"></span>
                    <span class="ly-half"></span>
                  </template>
                  <em v-if="yaoValueInfo(tossedValues[idx]).isMoving" class="ly-move-mark is-pulsing">
                    {{ yaoValueInfo(tossedValues[idx]).mark }}
                  </em>
                </div>
                <span v-else class="ly-bar-placeholder"></span>
              </div>
              <span class="ly-live-val">
                <template v-if="tossedValues[idx] !== undefined">
                  {{ isEn ? yaoValueInfo(tossedValues[idx]).nameEn : yaoValueInfo(tossedValues[idx]).name }}
                  <small>({{ tossedValues[idx] }})</small>
                </template>
                <template v-else-if="tossedValues.length === idx">
                  <em class="ly-next-cue">{{ tr('待摇', 'Next') }}</em>
                </template>
                <template v-else>—</template>
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 模式 2：手动录卦（附实时六爻卦象预览） -->
      <div v-else-if="mode === 'manual'" class="ly-manual-stage">
        <div class="ly-manual-layout">
          <div class="ly-manual-grid">
            <div v-for="idx in [5, 4, 3, 2, 1, 0]" :key="idx" class="xt-field">
              <label>{{ fmtYaoPos(POS_NAMES[idx], isEn) }}</label>
              <select v-model.number="manualValues[idx]">
                <option v-for="opt in yaoOptions" :key="opt.val" :value="opt.val">{{ opt.label }}</option>
              </select>
            </div>
          </div>
          <div class="ly-manual-preview">
            <span class="ly-preview-kicker">{{ tr('实时卦象预览', 'Live Preview') }}</span>
            <strong class="ly-preview-name">
              {{ manualPreview.main.fullName }}
              <template v-if="manualPreview.changed">
                <span class="ly-arrow">{{ tr('之', '→') }}</span>
                {{ manualPreview.changed.fullName }}
              </template>
            </strong>
            <div class="ly-mini-glyph">
              <div
                v-for="idx in [5, 4, 3, 2, 1, 0]"
                :key="`mp-${idx}`"
                class="ly-bar ly-bar-sm"
                :class="{
                  'is-yang': yaoValueInfo(manualValues[idx]).isYang,
                  'is-yin': !yaoValueInfo(manualValues[idx]).isYang,
                  'is-moving': yaoValueInfo(manualValues[idx]).isMoving,
                }"
              >
                <span v-if="yaoValueInfo(manualValues[idx]).isYang" class="ly-solid"></span>
                <template v-else>
                  <span class="ly-half"></span>
                  <span class="ly-gap"></span>
                  <span class="ly-half"></span>
                </template>
                <em v-if="yaoValueInfo(manualValues[idx]).isMoving" class="ly-move-mark">
                  {{ yaoValueInfo(manualValues[idx]).mark }}
                </em>
              </div>
            </div>
          </div>
        </div>
        <div class="ly-action-bar">
          <button type="button" class="xt-btn is-primary" @click="castManual">{{ tr('装卦排盘', 'Generate Hexagram') }}</button>
          <button v-if="chart" type="button" class="xt-btn is-ghost" @click="resetCoins">{{ tr('清空卦象', 'Clear') }}</button>
        </div>
      </div>

      <!-- 模式 3：时间起卦（带实时农历干支时辰） -->
      <div v-else class="ly-time-stage">
        <div class="ly-time-info">
          <p class="ly-time-desc">{{ tr('以当前农历年支、月、日、时支按先天八卦数起卦，并自动取独动爻。', 'Casts hexagram using current Lunar year, month, day, and hour numbers.') }}</p>
          <div v-if="nowMoment" class="ly-clock-pill">
            <span class="ly-clock-dot" :class="{ 'is-spinning': isTimeCasting }" aria-hidden="true"></span>
            <strong>{{ nowMoment }}</strong>
            <span>{{ nowGanZhi }}</span>
          </div>
        </div>
        <div class="ly-action-bar">
          <button type="button" class="xt-btn is-primary" :disabled="isTimeCasting" @click="castByTimeNow">
            {{ isTimeCasting ? tr('演卦排盘中…', 'Casting…') : tr('以当前时刻起卦', 'Cast Using Now') }}
          </button>
          <button v-if="chart" type="button" class="xt-btn is-ghost" @click="resetCoins">{{ tr('清空卦象', 'Clear') }}</button>
        </div>
      </div>

      <!-- 最近起卦本地记录 -->
      <div v-if="history.length" class="xt-history-bar" :aria-label="tr('最近六爻记录', 'Recent casts')">
        <span class="xt-history-lbl">{{ tr('最近起卦：', 'Recent:') }}</span>
        <button
          v-for="item in history"
          :key="item.id"
          type="button"
          class="xt-history-chip"
          :title="item.question ? `${item.mainName} · ${item.question}` : item.mainName"
          @click="restoreHistory(item)"
        >
          <span>{{ item.mainName }}{{ item.changedName ? ` → ${item.changedName}` : '' }}</span>
          <small v-if="item.question">· {{ item.question }}</small>
        </button>
        <button type="button" class="xt-history-clear" @click="clearHistory">{{ tr('清空记录', 'Clear history') }}</button>
      </div>
    </section>

    <!-- 排盘结果 -->
    <section v-if="chart" :key="`chart-${castSeq}`" class="xt-card xt-reveal" :aria-label="tr('六爻装卦结果', 'LiuYao chart')">
      <div class="ly-res-head">
        <div class="ly-res-meta">
          <div class="ly-hex-title">
            <!-- 迷你六爻本变双卦徽标 -->
            <span class="ly-head-glyph" :title="chart.mainHex.fullName" aria-hidden="true">
              <i
                v-for="line in displayLines"
                :key="`hg-${line.index}`"
                class="ly-hg-line"
                :class="{ 'is-yin': !line.isYang, 'is-moving': line.isMoving }"
              ></i>
            </span>
            <strong>{{ chart.mainHex.fullName }}</strong>
            <span class="xt-badge is-gold">{{ chart.mainHex.palace }}{{ tr('宫·', ' · ') }}{{ fmtEl(chart.mainHex.palaceElement, isEn) }}</span>
            <span v-if="chart.mainHex.special" class="xt-badge is-warn">{{ chart.mainHex.special }}卦</span>
            <template v-if="chart.changedHex">
              <span class="ly-arrow">{{ tr('之', '→') }}</span>
              <span class="ly-head-glyph" :title="chart.changedHex.fullName" aria-hidden="true">
                <i
                  v-for="line in displayLines"
                  :key="`hgc-${line.index}`"
                  class="ly-hg-line"
                  :class="{
                    'is-yin': line.changed ? !line.changed.isYang : !line.isYang,
                    'is-changed-accent': !!line.changed,
                  }"
                ></i>
              </span>
              <strong>{{ chart.changedHex.fullName }}</strong>
            </template>
          </div>
          <div class="ly-gz-line">
            {{ chart.castTimeStr }} · {{ fmtGz(chart.yearGz, isEn) }} <strong>{{ fmtGz(chart.monthGz, isEn) }}</strong> <strong>{{ fmtGz(chart.dayGz, isEn) }}</strong> {{ fmtGz(chart.hourGz, isEn) }} · {{ tr('日空', 'Void') }} <strong>{{ chart.kongWang.join('') }}</strong>
          </div>
          <div v-if="question.trim()" class="ly-q-line">{{ tr('占问：', 'Query: ') }}{{ question.trim() }}</div>
        </div>
        <div class="ly-head-actions">
          <button type="button" class="xt-btn ly-mini-btn" @click="copySummary">
            {{ copied ? tr('已复制 ✓', 'Copied ✓') : tr('复制摘要', 'Copy') }}
          </button>
          <button type="button" class="xt-btn is-ghost ly-clear-btn" @click="resetCoins">{{ tr('清空', 'Clear') }}</button>
        </div>
      </div>

      <!-- 桌面端：传统六爻装卦表（自初爻而上逐行渐显） -->
      <div class="ly-table-wrap ly-desktop-only">
        <table class="ly-table">
          <thead>
            <tr>
              <th>{{ tr('六神', 'Six Gods') }}</th>
              <th>{{ tr('伏神', 'Hidden') }}</th>
              <th>{{ tr('本卦', 'Original') }} ({{ chart.mainHex.fullName }})</th>
              <th>{{ tr('卦象', 'Lines') }}</th>
              <th>{{ tr('世应 / 标记', 'Markers') }}</th>
              <th v-if="chart.changedHex">{{ tr('变卦', 'Changed') }} ({{ chart.changedHex.fullName }})</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="line in displayLines"
              :key="line.index"
              class="ly-stagger-row"
              :class="{ 'is-moving-row': line.isMoving }"
              :style="{ '--row-delay': `${line.index * 45}ms` }"
            >
              <td class="ly-god">{{ fmtSixGod(line.sixGod, isEn) }}</td>
              <td class="ly-fushen">
                <span v-if="line.fuShen" :class="elClass(line.fuShen.element)">
                  {{ isEn ? `${fmtLiuQin(line.fuShen.liuQin, true)} ${fmtBranch(line.fuShen.branch, true)}` : `${line.fuShen.liuQin}${line.fuShen.branch}${line.fuShen.element}` }}
                </span>
                <span v-else class="ly-muted">—</span>
              </td>
              <td class="ly-main-yao">
                <span class="ly-pos">{{ isEn ? POS_SHORT_EN[line.index] : line.positionLabel }}</span>
                <strong :class="elClass(line.element)">
                  {{ isEn ? `${fmtLiuQin(line.liuQin, true)} ${fmtGz(line.stem + line.branch, true)}` : `${line.liuQin} ${line.stem}${line.branch}${line.element}` }}
                </strong>
              </td>
              <td class="ly-bar-cell">
                <div
                  class="ly-bar ly-bar-draw"
                  :class="{ 'is-yang': line.isYang, 'is-yin': !line.isYang, 'is-moving': line.isMoving }"
                  :style="{ animationDelay: `${line.index * 55 + 60}ms` }"
                >
                  <span v-if="line.isYang" class="ly-solid"></span>
                  <template v-else>
                    <span class="ly-half"></span>
                    <span class="ly-gap"></span>
                    <span class="ly-half"></span>
                  </template>
                  <em v-if="line.isMoving" class="ly-move-mark is-pulsing">{{ line.value === 9 ? '○' : '×' }}</em>
                </div>
              </td>
              <td class="ly-tags-cell">
                <div class="ly-tags-inner">
                  <span v-if="line.isShi" class="xt-badge is-warn">{{ tr('世', 'Shi 世') }}</span>
                  <span v-if="line.isYing" class="xt-badge is-gold">{{ tr('应', 'Ying 应') }}</span>
                  <span v-if="line.isKong" class="xt-badge">{{ tr('空', 'Void 空') }}</span>
                  <span v-if="line.isYuePo" class="xt-badge is-warn">{{ tr('月破', 'Broken 破') }}</span>
                  <span v-if="line.isRiChong" class="xt-badge is-good">{{ line.isMoving ? tr('日冲', 'Day Clash') : tr('暗动/日破', 'Hidden Move') }}</span>
                </div>
              </td>
              <td v-if="chart.changedHex" class="ly-changed-cell">
                <template v-if="line.changed">
                  <strong :class="elClass(line.changed.element)">
                    → {{ isEn ? `${fmtLiuQin(line.changed.liuQin, true)} ${fmtGz(line.changed.stem + line.changed.branch, true)}` : `${line.changed.liuQin} ${line.changed.stem}${line.changed.branch}${line.changed.element}` }}
                  </strong>
                </template>
                <span v-else class="ly-muted">{{ tr('静', '—') }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 手机端：零横向滚动紧凑六爻盘 -->
      <div class="ly-mobile-lines" :aria-label="tr('六爻装卦手机视图', 'Mobile hexagram lines')">
        <div
          v-for="line in displayLines"
          :key="`m-${line.index}`"
          class="ly-m-row ly-stagger-row"
          :class="{ 'is-moving-row': line.isMoving }"
          :style="{ '--row-delay': `${line.index * 45}ms` }"
        >
          <span class="ly-m-god">{{ line.sixGod }}</span>
          <div class="ly-m-info">
            <div class="ly-m-main">
              <strong :class="elClass(line.element)">{{ isEn ? `${fmtLiuQin(line.liuQin, true)} ${line.branch}` : `${line.liuQin}${line.branch}${line.element}` }}</strong>
              <span class="ly-m-pos">{{ isEn ? POS_SHORT_EN[line.index] : line.positionLabel }}</span>
              <span v-if="line.isShi" class="xt-badge is-warn">{{ tr('世', 'Shi') }}</span>
              <span v-if="line.isYing" class="xt-badge is-gold">{{ tr('应', 'Ying') }}</span>
              <span v-if="line.isKong" class="xt-badge">{{ tr('空', 'Void') }}</span>
              <span v-if="line.isYuePo" class="xt-badge is-warn">{{ tr('月破', 'Broken') }}</span>
              <span v-if="line.isRiChong" class="xt-badge is-good">{{ line.isMoving ? tr('日冲', 'Clash') : tr('暗动', 'Active') }}</span>
            </div>
            <div v-if="line.fuShen || line.changed" class="ly-m-sub">
              <span v-if="line.fuShen" :class="elClass(line.fuShen.element)">{{ tr('伏：', 'Hid: ') }}{{ line.fuShen.liuQin }}{{ line.fuShen.branch }}{{ line.fuShen.element }}</span>
              <strong v-if="line.changed" :class="elClass(line.changed.element)">{{ tr('变：', 'Chg: ') }}{{ line.changed.liuQin }}{{ line.changed.branch }}{{ line.changed.element }}</strong>
            </div>
          </div>
          <div
            class="ly-bar ly-m-bar ly-bar-draw"
            :class="{ 'is-yang': line.isYang, 'is-yin': !line.isYang, 'is-moving': line.isMoving }"
            :style="{ animationDelay: `${line.index * 55 + 60}ms` }"
          >
            <span v-if="line.isYang" class="ly-solid"></span>
            <template v-else>
              <span class="ly-half"></span>
              <span class="ly-gap"></span>
              <span class="ly-half"></span>
            </template>
            <em v-if="line.isMoving" class="ly-move-mark is-pulsing">{{ line.value === 9 ? '○' : '×' }}</em>
          </div>
        </div>
      </div>

      <!-- 核心双栏：周易卦辞大象 + 取辞法则与焦点爻辞 -->
      <div v-if="classicInfo" class="ly-core-grid">
        <div class="ly-guaci-block">
          <div class="ly-guaci-head">
            <span class="ly-guaci-lbl">{{ tr(`《周易》${chart.mainHex.fullName} · 卦辞与大象`, `I Ching (ZH) · ${chart.mainHex.fullName}`) }}</span>
            <a v-if="classicInfo.mainClassic" class="ly-doc-link" :href="classicInfo.mainClassic.docPath" target="_self">{{ tr('精读本卦原文 ↗', 'Read Hexagram ↗') }}</a>
          </div>
          <p v-if="classicInfo.mainClassic" class="ly-guaci-text">{{ classicInfo.mainClassic.guaCi }}</p>
          <p v-if="classicInfo.mainClassic?.daXiang" class="ly-daxiang"><strong>{{ tr('《大象》：', 'Image (ZH): ') }}</strong>{{ classicInfo.mainClassic.daXiang }}</p>
          <p class="ly-plain-note"><strong>{{ tr('白话释义：', 'Note (ZH): ') }}</strong>{{ chart.mainHex.guaCi }}</p>

          <div v-if="chart.changedHex && classicInfo.changedClassic" class="ly-changed-ci">
            <div class="ly-guaci-head">
              <span class="ly-guaci-lbl">{{ tr(`之卦（变卦）：${chart.changedHex.fullName}`, `Changed Hexagram (ZH): ${chart.changedHex.fullName}`) }}</span>
              <a class="ly-doc-link" :href="classicInfo.changedClassic.docPath" target="_self">{{ tr('精读变卦原文 ↗', 'Read Changed ↗') }}</a>
            </div>
            <p class="ly-guaci-sub">{{ classicInfo.changedClassic.guaCi }}</p>
            <p v-if="classicInfo.changedClassic.daXiang" class="ly-guaci-sub"><strong>{{ tr('《大象》：', 'Image: ') }}</strong>{{ classicInfo.changedClassic.daXiang }}</p>
          </div>

          <details v-if="classicInfo.mainClassic?.tuanCi" class="ly-inner-fold">
            <summary>{{ tr('展开《彖传》原文', 'Show Tuan Commentary (ZH)') }}</summary>
            <p class="ly-guaci-sub">{{ classicInfo.mainClassic.tuanCi }}</p>
          </details>
        </div>

        <div class="ly-rule-box">
          <div class="ly-rule-head">
            <span class="xt-badge is-gold">{{ classicInfo.castingRuleTitle }}</span>
            <span class="ly-rule-src">{{ tr('依《易学启蒙》与《黄金策》参读', 'Classical casting rule (ZH)') }}</span>
          </div>
          <p class="ly-quote">「{{ classicInfo.castingRuleQuote }}」</p>
          <p class="ly-plain-note">{{ classicInfo.castingRuleNote }}</p>
          <div v-if="classicInfo.focusLineYaoCi" class="ly-focus-yao">
            <span class="ly-guaci-lbl">{{ tr(`重点参读 · ${classicInfo.focusLineLabel}`, `Key Line (ZH) · ${classicInfo.focusLineLabel}`) }}</span>
            <p class="ly-guaci-text">{{ classicInfo.focusLineYaoCi }}</p>
            <p v-if="classicInfo.focusLineXiaoXiang" class="ly-guaci-sub"><strong>{{ tr('《小象》：', 'Small Image: ') }}</strong>{{ classicInfo.focusLineXiaoXiang }}</p>
          </div>
        </div>
      </div>

      <!-- 详批分层标签栏（降噪易读，支持一键全部展开） -->
      <div v-if="classicInfo" class="xt-subtabs-bar">
        <div class="xt-subtabs" role="tablist" :aria-label="tr('六爻详批分类', 'Reading sections')">
          <button
            v-for="tab in availableTabs"
            :key="tab.id"
            type="button"
            role="tab"
            class="xt-subtab"
            :class="{ 'is-active': !expandAllTabs && activeTab === tab.id }"
            :aria-selected="!expandAllTabs && activeTab === tab.id"
            @click="expandAllTabs = false; activeTab = tab.id"
          >
            <span>{{ tab.label }}</span>
            <span v-if="tab.count" class="xt-subtab-cnt">{{ tab.count }}</span>
          </button>
        </div>
        <button type="button" class="xt-btn is-ghost ly-expand-toggle" @click="expandAllTabs = !expandAllTabs">
          {{ expandAllTabs ? tr('分页浏览', 'Tabbed View') : tr('全部展开', 'Expand All') }}
        </button>
      </div>

      <!-- 面板 1：取用参考与世应详批 -->
      <div v-if="classicInfo && (expandAllTabs || activeTab === 'focus')" key="tab-focus" class="xt-subtab-panel">
        <h3 v-if="expandAllTabs" class="ly-sec-heading">{{ tr(`取用与世应（${yongShenTopic} · ${classicInfo.focusReport.targetName}）`, `Focus Spirit (${activeTopicInfo.labelEn})`) }}</h3>
        <p class="ly-topic-tip"><strong>{{ tr(`取用（${activeTopicInfo.god}）：`, `Focus (${activeTopicInfo.godEn}): `) }}</strong>{{ tr(activeTopicInfo.tip, activeTopicInfo.tipEn) }}</p>
        <p class="ly-topic-tip"><strong>{{ tr('落位诊断：', 'Placement (ZH): ') }}</strong>{{ classicInfo.focusReport.foundSummary }}</p>
        <p v-if="classicInfo.focusReport.shiYingSummary" class="ly-topic-tip"><strong>{{ tr('世应互动：', 'Shi–Ying (ZH): ') }}</strong>{{ classicInfo.focusReport.shiYingSummary }}</p>
        <p class="ly-topic-tip ly-muted-line">{{ classicInfo.focusReport.monthAdvice }}</p>
        <div class="ly-cite-card ly-topic-cite">
          <div class="ly-cite-top">
            <strong>{{ classicInfo.focusReport.topicQuote.title }}</strong>
            <a class="ly-doc-link" :href="classicInfo.focusReport.topicQuote.docHref" target="_self">{{ classicInfo.focusReport.topicQuote.source }} ↗</a>
          </div>
          <p class="ly-quote">「{{ classicInfo.focusReport.topicQuote.quote }}」</p>
          <p class="ly-plain-note">{{ classicInfo.focusReport.topicQuote.note }}</p>
        </div>
        <ul class="ly-tip-list">
          <li v-for="(tip, idx) in chart.summaryTips" :key="idx">{{ tip }}</li>
        </ul>
      </div>

      <!-- 面板 2：动爻动化详批 -->
      <div v-if="classicInfo && classicInfo.movingDetails.length > 0 && (expandAllTabs || activeTab === 'moving')" key="tab-moving" class="xt-subtab-panel ly-card-stack">
        <h3 v-if="expandAllTabs" class="ly-sec-heading">{{ tr(`动爻变化详批（共 ${classicInfo.movingDetails.length} 爻）`, `Moving Lines (${classicInfo.movingDetails.length})`) }}</h3>
        <article v-for="md in classicInfo.movingDetails" :key="md.positionLabel" class="ly-cite-card">
          <div class="ly-cite-top">
            <strong>{{ md.positionLabel }} · {{ md.fromDesc }} → {{ md.toDesc }}</strong>
            <div class="ly-tags-inner">
              <span class="xt-badge" :class="toneClass(md.tone)">{{ md.relationTag }}</span>
              <span v-for="et in md.extraTags" :key="et" class="xt-badge is-warn">{{ et }}</span>
            </div>
          </div>
          <p v-if="md.yaoCi" class="ly-guaci-sub"><strong>{{ tr('《周易》爻辞：', 'Line Text: ') }}</strong>{{ md.yaoCi }}</p>
          <p v-if="md.xiaoXiang" class="ly-guaci-sub"><strong>{{ tr('《小象》：', 'Small Image: ') }}</strong>{{ md.xiaoXiang }}</p>
          <p class="ly-plain-note">{{ md.annotation }}</p>
        </article>
      </div>

      <!-- 面板 3：古籍命中断语 -->
      <div v-if="classicInfo && classicInfo.citations.length > 0 && (expandAllTabs || activeTab === 'classics')" key="tab-classics" class="xt-subtab-panel ly-card-stack">
        <h3 v-if="expandAllTabs" class="ly-sec-heading">{{ tr(`古籍命中断语（${classicInfo.citations.length} 条）`, `Classical Citations (${classicInfo.citations.length})`) }}</h3>
        <article v-for="c in classicInfo.citations" :key="c.id" class="ly-cite-card">
          <div class="ly-cite-top">
            <div class="ly-tags-inner">
              <span class="xt-badge" :class="toneClass(c.tone)">{{ c.title }}</span>
            </div>
            <a class="ly-doc-link" :href="c.docHref" target="_self">{{ c.source }} ↗</a>
          </div>
          <p class="ly-quote">「{{ c.quote }}」</p>
          <p class="ly-plain-note">{{ c.note }}</p>
        </article>
      </div>

      <!-- 面板 4：飞神与伏神详批 -->
      <div v-if="classicInfo && classicInfo.flyingHidden.length > 0 && (expandAllTabs || activeTab === 'hidden')" key="tab-hidden" class="xt-subtab-panel ly-card-stack">
        <h3 v-if="expandAllTabs" class="ly-sec-heading">{{ tr(`缺亲伏神与飞神生克（共 ${classicInfo.flyingHidden.length} 处）`, `Hidden Spirits (${classicInfo.flyingHidden.length})`) }}</h3>
        <article v-for="fh in classicInfo.flyingHidden" :key="fh.positionLabel + fh.fuDesc" class="ly-cite-card">
          <div class="ly-cite-top">
            <strong>{{ fh.positionLabel }} · 伏 {{ fh.fuDesc }} / 飞 {{ fh.feiDesc }}</strong>
            <span class="xt-badge" :class="toneClass(fh.tone)">{{ fh.relationTag }}</span>
          </div>
          <p class="ly-plain-note">{{ fh.annotation }}</p>
        </article>
        <a class="ly-doc-link" href="/docs/增删卜易/004卷之二" target="_self">{{ tr('精读《增删卜易·飞伏神章》原文 ↗', 'Read Zengshan Buyi Vol. 2 ↗') }}</a>
      </div>
    </section>

    <section v-else class="xt-card xt-empty-stage" :aria-label="tr('等待起卦', 'Awaiting cast')">
      <div class="xt-empty-emblem" aria-hidden="true">
        <svg class="xt-empty-ring" viewBox="0 0 100 100" fill="none">
          <circle cx="50" cy="50" r="46" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 4" />
          <circle cx="50" cy="50" r="35" stroke="currentColor" stroke-width="0.7" opacity="0.65" />
          <g fill="currentColor" font-size="8.5" text-anchor="middle" dominant-baseline="central">
            <text x="50" y="9">☰</text>
            <text x="79" y="21">☱</text>
            <text x="91" y="50">☲</text>
            <text x="79" y="79">☳</text>
            <text x="50" y="91">☷</text>
            <text x="21" y="79">☶</text>
            <text x="9" y="50">☵</text>
            <text x="21" y="21">☴</text>
          </g>
        </svg>
        <div class="xt-empty-glyph">卦</div>
      </div>
      <h2 class="xt-empty-title">{{ tr('待君起卦 · 卦象未生', 'Awaiting Your Cast') }}</h2>
      <p class="xt-empty-desc">{{ tr('静心默念所问之事，在上方摇满六爻、手动录卦或点击「以当前时刻起卦」后，此处方呈本变卦象与纳甲六亲。', 'Hold your question in mind, toss six lines, enter manually, or cast by time above to reveal the hexagram.') }}</p>
    </section>

    <!-- 联动玄学原文六爻古籍 -->
    <div class="xt-doc-strip">
      <span>{{ tr('延伸精读「玄学原文 · 卜部」六爻典籍：', 'Classical LiuYao archives (Chinese):') }}</span>
      <div class="xt-doc-links">
        <a href="/docs/增删卜易/" target="_self">{{ tr('《增删卜易》 ↗', 'Zengshan Buyi ↗') }}</a>
        <a href="/docs/卜筮正宗/" target="_self">{{ tr('《卜筮正宗》 ↗', 'Bushi Zhengzong ↗') }}</a>
        <a href="/docs/黄金策/" target="_self">{{ tr('《黄金策》 ↗', 'Huangjin Ce ↗') }}</a>
        <a href="/docs/断易天机/" target="_self">{{ tr('《断易天机》 ↗', 'Duanyi Tianji ↗') }}</a>
      </div>
    </div>

    <p class="xt-note">{{ tr('遵循京房八宫纳甲与传统古法装卦，纯前端运行，仅供易学传统文化学习参考。', 'Implements Jing Fang Eight-Palace Najia purely in the browser for traditional study and reflection.') }}</p>
  </main>
</template>

<style scoped>
.ly-topic-pick {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.8rem;
}

.ly-topic-pick select {
  height: 2rem;
  padding: 0 0.5rem;
  border-radius: 0.42rem;
  border: 1px solid var(--xx-border-strong);
  background: var(--sl-color-bg);
  color: var(--sl-color-white);
}

/* 铜钱摇卦双栏舞台 */
.ly-coin-arena {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 1rem;
  align-items: center;
}

.ly-coin-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.78rem;
  padding: 0.75rem 0.5rem 0.25rem;
}

.ly-coins-row {
  display: flex;
  gap: 1.25rem;
  padding-top: 1.3rem;
  padding-bottom: 0.2rem;
}

.ly-coin-slot {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.32rem;
  perspective: 560px;
  z-index: 2;
}

.ly-coin-slot:has(.is-tossing) {
  z-index: 12;
}

.ly-coin {
  position: relative;
  width: 4.85rem;
  height: 4.85rem;
  border-radius: 50%;
  transform-style: preserve-3d;
  -webkit-transform-style: preserve-3d;
  will-change: transform;
  transition: transform 0.26s cubic-bezier(0.22, 0.9, 0.32, 1);
}

.ly-coin-slot:hover .ly-coin.is-front:not(.is-tossing) {
  transform: translateY(-5px) rotateY(14deg) rotateX(10deg);
}

.ly-coin-slot:hover .ly-coin.is-back:not(.is-tossing) {
  transform: translateY(-5px) rotateY(194deg) rotateX(10deg);
}

.ly-coin.is-idle .ly-coin-face {
  opacity: 0.96;
}

.ly-coin.is-front {
  transform: rotateY(0deg);
}

.ly-coin.is-back {
  transform: rotateY(180deg);
}

.ly-coin-face {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  filter: drop-shadow(0 5px 10px rgba(42, 28, 12, 0.24));
}

.ly-coin-face.is-obverse {
  transform: rotateY(0deg) translateZ(1px);
}

.ly-coin-face.is-reverse {
  transform: rotateY(180deg) translateZ(1px);
}

.ly-coin-glyph-shadow text,
.ly-coin-glyph-front text {
  font-family: var(--font-serif), 'STKaiti', 'KaiTi', 'Songti SC', serif;
  font-size: 17.5px;
  font-weight: 700;
  letter-spacing: 0;
}

.ly-coin-glyph-shadow text {
  fill: #2e1d08;
  fill-opacity: 0.72;
}

.ly-coin-glyph-front text {
  fill: #f6e3a8;
}

.ly-coin-caption {
  font-size: 0.69rem;
  font-weight: 600;
  color: var(--sl-color-gray-3);
  letter-spacing: 0.02em;
  line-height: 1.2;
}

.ly-coin-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.35rem 0.95rem;
  font-size: 0.72rem;
  color: var(--sl-color-gray-2);
}

.ly-coin-legend > span {
  display: inline-flex;
  align-items: center;
  gap: 0.32rem;
}

.ly-legend-dot {
  display: inline-block;
  width: 0.68rem;
  height: 0.68rem;
  border-radius: 50%;
  border: 1px solid rgba(58, 40, 16, 0.45);
}

.ly-legend-dot.is-obv {
  background: radial-gradient(circle at 35% 30%, #f7e5ad, #b88a3e);
}

.ly-legend-dot.is-rev {
  background: radial-gradient(circle at 35% 30%, #d4b978, #5e441e);
}

.ly-coin-floor {
  position: relative;
  display: grid;
  place-items: center;
  width: 3.8rem;
  height: 0.56rem;
}

.ly-coin-shadow {
  width: 3.2rem;
  height: 0.44rem;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(48, 36, 22, 0.3), transparent 72%);
  transition: transform 0.22s ease, opacity 0.22s ease;
}

.ly-coin-ripple {
  position: absolute;
  width: 3.6rem;
  height: 0.62rem;
  border-radius: 50%;
  border: 1.5px solid color-mix(in srgb, var(--xx-gold) 78%, transparent);
  opacity: 0;
  pointer-events: none;
}

.ly-coin-ripple.is-rippling {
  animation: ly-coin-ripple 0.92s ease-out both;
}
.ly-coin-ripple.is-rippling.ripple-v1 {
  animation-delay: 0.07s;
}
.ly-coin-ripple.is-rippling.ripple-v2 {
  animation-delay: 0.14s;
}
.ly-coin-ripple.is-rippling.is-fast-toss {
  animation-duration: 0.48s;
}
.ly-coin-ripple.is-rippling.is-fast-toss.ripple-v1 {
  animation-delay: 0.035s;
}
.ly-coin-ripple.is-rippling.is-fast-toss.ripple-v2 {
  animation-delay: 0.07s;
}

.ly-coin-shadow.is-airborne {
  animation: ly-shadow-arc 0.92s cubic-bezier(0.25, 0.72, 0.35, 1) both;
}
.ly-coin-shadow.is-airborne.shadow-v1 {
  animation-delay: 0.07s;
}
.ly-coin-shadow.is-airborne.shadow-v2 {
  animation-delay: 0.14s;
}
.ly-coin-shadow.is-airborne.is-fast-toss {
  animation-duration: 0.48s;
}
.ly-coin-shadow.is-airborne.is-fast-toss.shadow-v1 {
  animation-delay: 0.035s;
}
.ly-coin-shadow.is-airborne.is-fast-toss.shadow-v2 {
  animation-delay: 0.07s;
}

.ly-coin.is-front.is-tossing.toss-v0 {
  animation: ly-coin-front-0 0.92s cubic-bezier(0.22, 0.76, 0.34, 1) both;
}
.ly-coin.is-front.is-tossing.toss-v1 {
  animation: ly-coin-front-1 0.92s cubic-bezier(0.22, 0.76, 0.34, 1) 0.07s both;
}
.ly-coin.is-front.is-tossing.toss-v2 {
  animation: ly-coin-front-2 0.92s cubic-bezier(0.22, 0.76, 0.34, 1) 0.14s both;
}

.ly-coin.is-back.is-tossing.toss-v0 {
  animation: ly-coin-back-0 0.92s cubic-bezier(0.22, 0.76, 0.34, 1) both;
}
.ly-coin.is-back.is-tossing.toss-v1 {
  animation: ly-coin-back-1 0.92s cubic-bezier(0.22, 0.76, 0.34, 1) 0.07s both;
}
.ly-coin.is-back.is-tossing.toss-v2 {
  animation: ly-coin-back-2 0.92s cubic-bezier(0.22, 0.76, 0.34, 1) 0.14s both;
}

.ly-coin.is-tossing.is-fast-toss {
  animation-duration: 0.48s !important;
}
.ly-coin.is-tossing.is-fast-toss.toss-v1 {
  animation-delay: 0.035s !important;
}
.ly-coin.is-tossing.is-fast-toss.toss-v2 {
  animation-delay: 0.07s !important;
}

@keyframes ly-coin-front-0 {
  0%   { transform: translate3d(0, 0, 0) rotateY(0deg) rotateX(0deg) rotateZ(0deg) scale(1); }
  26%  { transform: translate3d(-6px, -74px, 28px) rotateY(300deg) rotateX(28deg) rotateZ(-14deg) scale(1.14); }
  52%  { transform: translate3d(-4px, -36px, 14px) rotateY(560deg) rotateX(-16deg) rotateZ(8deg) scale(1.06); }
  68%  { transform: translate3d(0, 0, 0) rotateY(705deg) rotateX(8deg) rotateZ(-4deg) scale(0.95); }
  79%  { transform: translate3d(0, -16px, 6px) rotateY(726deg) rotateX(-5deg) rotateZ(2deg) scale(1.02); }
  89%  { transform: translate3d(0, 0, 0) rotateY(717deg) rotateX(3deg) rotateZ(-1deg) scale(0.98); }
  95%  { transform: translate3d(0, -4px, 1px) rotateY(722deg) rotateX(-1deg) rotateZ(0deg) scale(1.01); }
  100% { transform: translate3d(0, 0, 0) rotateY(720deg) rotateX(0deg) rotateZ(0deg) scale(1); }
}

@keyframes ly-coin-front-1 {
  0%   { transform: translate3d(0, 0, 0) rotateY(0deg) rotateX(0deg) rotateZ(0deg) scale(1); }
  28%  { transform: translate3d(2px, -88px, 34px) rotateY(-380deg) rotateX(-30deg) rotateZ(12deg) scale(1.16); }
  54%  { transform: translate3d(-1px, -38px, 16px) rotateY(-640deg) rotateX(18deg) rotateZ(-8deg) scale(1.06); }
  68%  { transform: translate3d(0, 0, 0) rotateY(-734deg) rotateX(-8deg) rotateZ(4deg) scale(0.94); }
  79%  { transform: translate3d(0, -19px, 8px) rotateY(-714deg) rotateX(4deg) rotateZ(-2deg) scale(1.03); }
  89%  { transform: translate3d(0, 0, 0) rotateY(-723deg) rotateX(-2deg) rotateZ(1deg) scale(0.98); }
  95%  { transform: translate3d(0, -5px, 2px) rotateY(-718deg) rotateX(1deg) rotateZ(0deg) scale(1.01); }
  100% { transform: translate3d(0, 0, 0) rotateY(-720deg) rotateX(0deg) rotateZ(0deg) scale(1); }
}

@keyframes ly-coin-front-2 {
  0%   { transform: translate3d(0, 0, 0) rotateY(0deg) rotateX(0deg) rotateZ(0deg) scale(1); }
  26%  { transform: translate3d(7px, -78px, 30px) rotateY(460deg) rotateX(24deg) rotateZ(16deg) scale(1.14); }
  52%  { transform: translate3d(4px, -34px, 14px) rotateY(880deg) rotateX(-14deg) rotateZ(-8deg) scale(1.06); }
  68%  { transform: translate3d(0, 0, 0) rotateY(1062deg) rotateX(6deg) rotateZ(4deg) scale(0.95); }
  79%  { transform: translate3d(0, -15px, 6px) rotateY(1086deg) rotateX(-4deg) rotateZ(-2deg) scale(1.02); }
  89%  { transform: translate3d(0, 0, 0) rotateY(1077deg) rotateX(2deg) rotateZ(1deg) scale(0.98); }
  95%  { transform: translate3d(0, -4px, 1px) rotateY(1082deg) rotateX(-1deg) rotateZ(0deg) scale(1.01); }
  100% { transform: translate3d(0, 0, 0) rotateY(1080deg) rotateX(0deg) rotateZ(0deg) scale(1); }
}

@keyframes ly-coin-back-0 {
  0%   { transform: translate3d(0, 0, 0) rotateY(0deg) rotateX(0deg) rotateZ(0deg) scale(1); }
  26%  { transform: translate3d(-6px, -74px, 28px) rotateY(380deg) rotateX(28deg) rotateZ(-14deg) scale(1.14); }
  52%  { transform: translate3d(-4px, -36px, 14px) rotateY(720deg) rotateX(-16deg) rotateZ(8deg) scale(1.06); }
  68%  { transform: translate3d(0, 0, 0) rotateY(884deg) rotateX(8deg) rotateZ(-4deg) scale(0.95); }
  79%  { transform: translate3d(0, -16px, 6px) rotateY(908deg) rotateX(-5deg) rotateZ(2deg) scale(1.02); }
  89%  { transform: translate3d(0, 0, 0) rotateY(896deg) rotateX(3deg) rotateZ(-1deg) scale(0.98); }
  95%  { transform: translate3d(0, -4px, 1px) rotateY(902deg) rotateX(-1deg) rotateZ(0deg) scale(1.01); }
  100% { transform: translate3d(0, 0, 0) rotateY(900deg) rotateX(0deg) rotateZ(0deg) scale(1); }
}

@keyframes ly-coin-back-1 {
  0%   { transform: translate3d(0, 0, 0) rotateY(0deg) rotateX(0deg) rotateZ(0deg) scale(1); }
  28%  { transform: translate3d(2px, -88px, 34px) rotateY(-410deg) rotateX(-30deg) rotateZ(12deg) scale(1.16); }
  54%  { transform: translate3d(-1px, -38px, 16px) rotateY(-760deg) rotateX(18deg) rotateZ(-8deg) scale(1.06); }
  68%  { transform: translate3d(0, 0, 0) rotateY(-915deg) rotateX(-8deg) rotateZ(4deg) scale(0.94); }
  79%  { transform: translate3d(0, -19px, 8px) rotateY(-892deg) rotateX(4deg) rotateZ(-2deg) scale(1.03); }
  89%  { transform: translate3d(0, 0, 0) rotateY(-904deg) rotateX(-2deg) rotateZ(1deg) scale(0.98); }
  95%  { transform: translate3d(0, -5px, 2px) rotateY(-898deg) rotateX(1deg) rotateZ(0deg) scale(1.01); }
  100% { transform: translate3d(0, 0, 0) rotateY(-900deg) rotateX(0deg) rotateZ(0deg) scale(1); }
}

@keyframes ly-coin-back-2 {
  0%   { transform: translate3d(0, 0, 0) rotateY(0deg) rotateX(0deg) rotateZ(0deg) scale(1); }
  26%  { transform: translate3d(7px, -78px, 30px) rotateY(240deg) rotateX(24deg) rotateZ(16deg) scale(1.14); }
  52%  { transform: translate3d(4px, -34px, 14px) rotateY(440deg) rotateX(-14deg) rotateZ(-8deg) scale(1.06); }
  68%  { transform: translate3d(0, 0, 0) rotateY(524deg) rotateX(6deg) rotateZ(4deg) scale(0.95); }
  79%  { transform: translate3d(0, -15px, 6px) rotateY(548deg) rotateX(-4deg) rotateZ(-2deg) scale(1.02); }
  89%  { transform: translate3d(0, 0, 0) rotateY(536deg) rotateX(2deg) rotateZ(1deg) scale(0.98); }
  95%  { transform: translate3d(0, -4px, 1px) rotateY(542deg) rotateX(-1deg) rotateZ(0deg) scale(1.01); }
  100% { transform: translate3d(0, 0, 0) rotateY(540deg) rotateX(0deg) rotateZ(0deg) scale(1); }
}

@keyframes ly-shadow-arc {
  0%, 100% { transform: scale(1); opacity: 0.92; }
  27%      { transform: scale(0.38); opacity: 0.22; }
  53%      { transform: scale(0.68); opacity: 0.55; }
  68%      { transform: scale(1.12); opacity: 1; }
  79%      { transform: scale(0.82); opacity: 0.72; }
  89%      { transform: scale(1.04); opacity: 0.96; }
}

@keyframes ly-coin-ripple {
  0%, 66% { transform: scale(0.5); opacity: 0; }
  69%     { transform: scale(0.75); opacity: 0.75; }
  100%    { transform: scale(1.85); opacity: 0; }
}

.ly-toss-notice {
  margin: 0;
  padding: 0.28rem 0.72rem;
  border-radius: 999px;
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
  font-size: 0.77rem;
  font-weight: 600;
  text-align: center;
  animation: xt-fade-up 0.24s ease both;
}

.ly-toss-hint {
  margin: 0;
  font-size: 0.76rem;
  color: var(--sl-color-gray-3);
  text-align: center;
  line-height: 1.5;
  max-width: 22rem;
}

.ly-coin-btns {
  display: flex;
  flex-wrap: nowrap;
  justify-content: center;
  gap: 0.55rem;
  width: 100%;
  max-width: 21.5rem;
}

.ly-coin-btns .xt-btn {
  flex: 1;
}

.ly-reset-link {
  margin-top: -0.32rem;
  font-size: 0.78rem;
  min-height: 1.85rem;
}

/* 逐爻生卦实时预览盘 */
.ly-live-hex {
  padding: 0.72rem 0.85rem;
  border-radius: 0.62rem;
  border: 1px solid var(--xx-border);
  background: var(--xx-surface-soft);
}

.ly-live-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.52rem;
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
}

.ly-live-status {
  font-family: var(--font-serif);
  color: var(--xx-seal);
  font-size: 0.78rem;
}

.ly-live-slots {
  display: flex;
  flex-direction: column;
  gap: 0.34rem;
}

.ly-live-row {
  display: grid;
  grid-template-columns: 2.35rem minmax(0, 1fr) 4.8rem;
  align-items: center;
  gap: 0.45rem;
  padding: 0.24rem 0.42rem;
  border-radius: 0.38rem;
  border: 1px solid transparent;
  transition: background-color 0.18s ease, border-color 0.18s ease;
}

.ly-live-row.is-upper-split {
  margin-bottom: 0.18rem;
  padding-bottom: 0.38rem;
  border-bottom: 1px dashed var(--xx-border-strong);
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}

.ly-live-row.is-next {
  border-color: color-mix(in srgb, var(--xx-gold) 50%, transparent);
  background: color-mix(in srgb, var(--xx-gold-soft) 72%, transparent);
}

.ly-live-pos {
  font-size: 0.72rem;
  color: var(--sl-color-gray-3);
}

.ly-live-bar-box {
  display: flex;
  align-items: center;
  min-height: 0.78rem;
}

.ly-bar-placeholder {
  width: 5.5rem;
  height: 0.36rem;
  border-radius: 2px;
  border: 1px dashed var(--xx-border-strong);
  opacity: 0.55;
}

.ly-live-val {
  text-align: right;
  font-size: 0.73rem;
  color: var(--sl-color-gray-2);
  white-space: nowrap;
}

.ly-live-val small {
  color: var(--sl-color-gray-3);
}

.ly-next-cue {
  font-style: normal;
  color: var(--xx-gold);
  font-weight: 600;
}

/* 手动录卦带实时卦象 */
.ly-manual-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 12.2rem;
  gap: 0.85rem;
  align-items: stretch;
}

.ly-manual-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.6rem;
}

.ly-manual-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.48rem;
  padding: 0.75rem 0.7rem;
  border-radius: 0.58rem;
  border: 1px dashed var(--xx-border-strong);
  background: var(--xx-surface-soft);
  text-align: center;
}

.ly-preview-kicker {
  font-size: 0.7rem;
  color: var(--sl-color-gray-3);
}

.ly-preview-name {
  font-family: var(--font-serif);
  font-size: 0.86rem;
  color: var(--sl-color-white);
  line-height: 1.38;
}

.ly-mini-glyph {
  display: flex;
  flex-direction: column;
  gap: 0.28rem;
  margin-top: 0.12rem;
}

.ly-bar-sm {
  width: 5.2rem;
  height: 0.55rem;
}

.ly-action-bar {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  margin-top: 0.75rem;
}

/* 时间起卦 */
.ly-time-stage {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.7rem 1rem;
}

.ly-time-info {
  display: flex;
  flex-direction: column;
  gap: 0.42rem;
}

.ly-time-stage .ly-action-bar {
  margin-top: 0;
}

.ly-time-desc {
  margin: 0;
  font-size: 0.83rem;
  color: var(--sl-color-gray-2);
}

.ly-clock-pill {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
  padding: 0.3rem 0.65rem;
  border-radius: 0.45rem;
  background: var(--xx-surface-soft);
  border: 1px solid var(--xx-border);
  font-size: 0.76rem;
  color: var(--sl-color-gray-2);
  width: fit-content;
}

.ly-clock-pill strong {
  color: var(--sl-color-white);
  font-variant-numeric: tabular-nums;
}

.ly-clock-dot {
  width: 0.46rem;
  height: 0.46rem;
  border-radius: 50%;
  background: var(--xx-seal);
}

.ly-clock-dot.is-spinning {
  animation: xt-seal-pulse 0.38s ease infinite;
}

/* 结果头部 */
.ly-res-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.6rem 0.9rem;
  padding-bottom: 0.75rem;
  margin-bottom: 0.85rem;
  border-bottom: 1px dashed var(--xx-border);
}

.ly-res-meta {
  min-width: 0;
  flex: 1;
}

.ly-head-actions {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-shrink: 0;
}

.ly-mini-btn {
  min-height: 1.9rem;
  padding: 0.2rem 0.62rem;
  font-size: 0.76rem;
}

.ly-clear-btn {
  flex-shrink: 0;
  min-height: 1.9rem;
  padding: 0.2rem 0.55rem;
  font-size: 0.76rem;
}

.ly-hex-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.42rem;
  font-family: var(--font-serif);
  font-size: 1.14rem;
  color: var(--sl-color-white);
}

.ly-head-glyph {
  display: inline-flex;
  flex-direction: column;
  gap: 2px;
  width: 1.32rem;
  padding: 0.16rem 0.18rem;
  border-radius: 0.26rem;
  background: var(--xx-surface-soft);
  border: 1px solid var(--xx-border);
}

.ly-hg-line {
  display: block;
  height: 2.2px;
  width: 100%;
  background: var(--sl-color-white);
  border-radius: 1px;
}

.ly-hg-line.is-yin {
  background: linear-gradient(to right, var(--sl-color-white) 0 39%, transparent 39% 61%, var(--sl-color-white) 61% 100%);
}

.ly-hg-line.is-moving {
  background: var(--xx-seal);
}

.ly-hg-line.is-yin.is-moving {
  background: linear-gradient(to right, var(--xx-seal) 0 39%, transparent 39% 61%, var(--xx-seal) 61% 100%);
}

.ly-hg-line.is-changed-accent {
  background: var(--xx-gold);
}

.ly-hg-line.is-yin.is-changed-accent {
  background: linear-gradient(to right, var(--xx-gold) 0 39%, transparent 39% 61%, var(--xx-gold) 61% 100%);
}

.ly-arrow {
  color: var(--xx-seal);
  font-weight: 700;
}

.ly-gz-line {
  margin-top: 0.3rem;
  font-size: 0.8rem;
  line-height: 1.48;
  color: var(--sl-color-gray-2);
}

.ly-q-line {
  margin-top: 0.25rem;
  font-size: 0.83rem;
  color: var(--xx-seal);
  font-weight: 600;
}

.ly-table-wrap {
  overflow-x: auto;
}

.ly-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
}

.ly-table th,
.ly-table td {
  padding: 0.55rem 0.6rem;
  border-bottom: 1px solid var(--xx-border);
  text-align: left;
  white-space: nowrap;
}

.ly-table th {
  font-family: var(--font-serif);
  font-size: 0.8rem;
  color: var(--sl-color-gray-2);
  background: var(--xx-surface-soft);
}

.ly-table tbody tr {
  transition: background-color 0.16s ease;
}

.ly-table tbody tr:hover {
  background: color-mix(in srgb, var(--xx-surface-soft) 68%, transparent);
}

.ly-table tr.is-moving-row {
  background: color-mix(in srgb, var(--xx-seal-soft) 50%, transparent);
}

.ly-stagger-row {
  animation: xt-fade-up 0.34s cubic-bezier(0.22, 1, 0.36, 1) var(--row-delay, 0ms) both;
}

.ly-mobile-lines {
  display: none;
}

.ly-pos {
  display: inline-block;
  width: 2.3rem;
  font-size: 0.75rem;
  color: var(--sl-color-gray-3);
}

.ly-bar-cell {
  min-width: 7.4rem;
}

.ly-bar {
  display: inline-flex;
  align-items: center;
  width: 6.2rem;
  height: 0.7rem;
  position: relative;
}

.ly-bar-draw {
  transform-origin: center;
  animation: xt-ink-draw 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.ly-solid {
  width: 100%;
  height: 0.42rem;
  border-radius: 2px;
  background: var(--sl-color-white);
}

.ly-half {
  width: 43%;
  height: 0.42rem;
  border-radius: 2px;
  background: var(--sl-color-white);
}

.ly-gap {
  width: 14%;
}

.ly-bar.is-moving .ly-solid,
.ly-bar.is-moving .ly-half {
  background: var(--xx-seal);
}

.ly-move-mark {
  margin-left: 0.28rem;
  font-style: normal;
  font-weight: 700;
  color: var(--xx-seal);
  font-size: 0.82rem;
  line-height: 1;
  display: inline-block;
}

.ly-move-mark.is-pulsing {
  animation: xt-seal-pulse 2.4s ease-in-out infinite;
}

.ly-tags-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
}

.ly-muted {
  color: var(--sl-color-gray-4);
}

/* 核心双栏：卦辞大象 + 取辞法则 */
.ly-core-grid {
  margin-top: 0.9rem;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.72rem;
  align-items: stretch;
}

.ly-guaci-block {
  padding: 0.75rem 0.9rem;
  border-radius: 0.55rem;
  background: var(--xx-surface-soft);
}

.ly-guaci-lbl {
  display: block;
  font-family: var(--font-serif);
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--xx-seal);
  margin-bottom: 0.2rem;
}

.ly-guaci-head,
.ly-rule-head,
.ly-cite-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem 0.7rem;
  margin-bottom: 0.25rem;
}

.ly-doc-link {
  font-size: 0.75rem;
  color: var(--xx-seal);
  text-decoration: none;
  font-weight: 600;
  white-space: nowrap;
}

.ly-doc-link:hover {
  text-decoration: underline;
}

.ly-daxiang,
.ly-guaci-sub,
.ly-plain-note {
  margin: 0.28rem 0 0;
  font-size: 0.81rem;
  line-height: 1.62;
  color: var(--sl-color-gray-2);
}

.ly-changed-ci {
  margin-top: 0.65rem;
  padding-top: 0.55rem;
  border-top: 1px dashed var(--xx-border);
}

.ly-inner-fold {
  margin-top: 0.55rem;
  font-size: 0.79rem;
  color: var(--sl-color-gray-2);
}

.ly-inner-fold summary {
  cursor: pointer;
  color: var(--xx-seal);
  font-weight: 600;
}

.ly-rule-box {
  padding: 0.75rem 0.9rem;
  border-radius: 0.55rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.ly-rule-src {
  font-size: 0.73rem;
  color: var(--sl-color-gray-3);
}

.ly-quote {
  margin: 0.2rem 0 0;
  font-family: var(--font-serif);
  font-size: 0.86rem;
  line-height: 1.62;
  color: var(--sl-color-white);
}

.ly-focus-yao {
  margin-top: 0.6rem;
  padding-top: 0.55rem;
  border-top: 1px dashed var(--xx-border);
}

.ly-expand-toggle {
  font-size: 0.76rem;
  min-height: 1.85rem;
}

.ly-sec-heading {
  margin: 0 0 0.45rem;
  font-family: var(--font-serif);
  font-size: 0.9rem;
  color: var(--sl-color-white);
}

.ly-card-stack {
  display: flex;
  flex-direction: column;
  gap: 0.58rem;
}

.ly-cite-card {
  padding: 0.68rem 0.8rem;
  border-radius: 0.5rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
  transition: border-color 0.16s ease;
}

.ly-cite-card:hover {
  border-color: var(--xx-border-strong);
}

.ly-topic-cite {
  margin: 0.5rem 0 0.6rem;
}

.ly-muted-line {
  color: var(--sl-color-gray-3);
  font-size: 0.78rem;
}

.ly-guaci-text {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 0.9rem;
  line-height: 1.68;
  color: var(--sl-color-white);
}

.ly-topic-tip {
  margin: 0 0 0.45rem;
  font-size: 0.82rem;
  line-height: 1.58;
  color: var(--sl-color-gray-1);
}

.ly-tip-list {
  margin: 0;
  padding-left: 1.12rem;
  font-size: 0.81rem;
  line-height: 1.62;
  color: var(--sl-color-gray-2);
}

@media (max-width: 820px) {
  .ly-coin-arena,
  .ly-manual-layout,
  .ly-core-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .ly-desktop-only {
    display: none;
  }

  .ly-mobile-lines {
    display: flex;
    flex-direction: column;
  }

  .ly-m-row {
    display: grid;
    grid-template-columns: 2.3rem minmax(0, 1fr) 4.4rem;
    align-items: center;
    gap: 0.45rem;
    padding: 0.56rem 0.25rem;
    border-bottom: 1px dashed var(--xx-border);
  }

  .ly-m-row:last-child {
    border-bottom: none;
  }

  .ly-m-row.is-moving-row {
    background: color-mix(in srgb, var(--xx-seal-soft) 50%, transparent);
    margin-inline: -0.25rem;
    padding-inline: 0.5rem;
    border-radius: 0.42rem;
  }

  .ly-m-god {
    font-size: 0.74rem;
    color: var(--sl-color-gray-2);
    white-space: nowrap;
  }

  .ly-m-info {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.16rem;
  }

  .ly-m-main {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.28rem 0.34rem;
    font-size: 0.82rem;
  }

  .ly-m-pos {
    font-size: 0.7rem;
    color: var(--sl-color-gray-3);
  }

  .ly-m-main .xt-badge {
    padding: 0.04rem 0.34rem;
    font-size: 0.64rem;
  }

  .ly-m-sub {
    display: flex;
    flex-wrap: wrap;
    gap: 0.18rem 0.6rem;
    font-size: 0.72rem;
  }

  .ly-m-bar {
    width: 4.4rem;
    justify-content: flex-end;
  }

  .ly-manual-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ly-time-stage .ly-action-bar {
    width: 100%;
  }

  .ly-time-stage .is-primary {
    flex: 1;
  }
}

@media (max-width: 520px) {
  .ly-coins-row {
    gap: 0.85rem;
  }

  .ly-coin {
    width: 4.2rem;
    height: 4.2rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ly-coin,
  .ly-coin-shadow,
  .ly-coin-ripple,
  .ly-stagger-row,
  .ly-bar-draw,
  .ly-move-mark.is-pulsing,
  .ly-toss-notice,
  .ly-clock-dot.is-spinning {
    animation: none !important;
  }
}
</style>
