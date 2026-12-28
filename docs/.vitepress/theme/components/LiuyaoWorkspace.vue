<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  buildLiuYaoChart,
  castLiuYaoByTime,
  tossThreeCoins,
  type LiuYaoChart,
  type YaoValue,
} from '../lib/liuyao';
import { analyzeLiuYaoClassics, type ClassicTone } from '../lib/liuyaoClassics';
import { fmtBranch, fmtEl, fmtGz, fmtLiuQin, fmtSixGod, fmtYaoPos, useUiLang } from '../lib/i18n';

type CastMode = 'coin' | 'manual' | 'time';
const { isEn, lp, tr } = useUiLang();

const mode = ref<CastMode>('coin');
const question = ref('');
const yongShenTopic = ref('世应');
const tossedValues = ref<YaoValue[]>([]);
const lastCoins = ref<[2 | 3, 2 | 3, 2 | 3]>([3, 2, 3]);
const manualValues = ref<YaoValue[]>([7, 8, 9, 7, 8, 7]);
const chart = ref<LiuYaoChart | null>(null);

const yaoOptions = computed<Array<{ val: YaoValue; label: string }>>(() => [
  { val: 7, label: tr('少阳（— 静）', 'Young Yang (— static)') },
  { val: 8, label: tr('少阴（- - 静）', 'Young Yin (- - static)') },
  { val: 9, label: tr('老阳（O 动变阴）', 'Old Yang (○ moves to Yin)') },
  { val: 6, label: tr('老阴（X 动变阳）', 'Old Yin (× moves to Yang)') },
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

function tossOnce() {
  if (tossedValues.value.length >= 6) {
    tossedValues.value = [];
    chart.value = null;
  }
  const res = tossThreeCoins();
  lastCoins.value = res.coins;
  tossedValues.value = [...tossedValues.value, res.value];
  if (tossedValues.value.length === 6) {
    chart.value = buildLiuYaoChart(tossedValues.value, new Date());
  }
}

function tossAllSix() {
  const vals: YaoValue[] = [];
  let last: [2 | 3, 2 | 3, 2 | 3] = [3, 2, 3];
  for (let i = 0; i < 6; i++) {
    const r = tossThreeCoins();
    vals.push(r.value);
    last = r.coins;
  }
  lastCoins.value = last;
  tossedValues.value = vals;
  chart.value = buildLiuYaoChart(vals, new Date());
}

function resetCoins() {
  tossedValues.value = [];
  chart.value = null;
}

function castManual() {
  chart.value = buildLiuYaoChart([...manualValues.value], new Date());
}

function castByTimeNow() {
  const vals = castLiuYaoByTime(new Date());
  chart.value = buildLiuYaoChart(vals, new Date());
}

const displayLines = computed(() => {
  if (!chart.value) return [];
  return [...chart.value.lines].reverse();
});

const activeTopicInfo = computed(() => TOPIC_MAP[yongShenTopic.value] || TOPIC_MAP['世应']);
const classicInfo = computed(() => (chart.value ? analyzeLiuYaoClassics(chart.value, yongShenTopic.value) : null));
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

      <!-- 模式 1：铜钱摇卦 -->
      <div v-if="mode === 'coin'" class="ly-coin-stage">
        <div class="ly-coins-row" :aria-label="tr('三枚铜钱', 'Three coins')">
          <div
            v-for="(c, i) in lastCoins"
            :key="i"
            class="ly-coin"
            :class="tossedValues.length === 0 ? 'is-idle' : (c === 3 ? 'is-front' : 'is-back')"
          >
            <span class="ly-coin-inner">{{ tossedValues.length === 0 ? '卜' : (c === 3 ? tr('字', 'H') : tr('花', 'T')) }}</span>
          </div>
        </div>
        <div class="ly-coin-progress">
          <span v-for="i in 6" :key="i" class="ly-step-dot" :class="{ 'is-done': tossedValues.length >= i }">
            {{ isEn ? POS_SHORT_EN[i - 1] : POS_NAMES[i - 1] }}{{ tossedValues[i - 1] ? `(${tossedValues[i - 1]})` : '' }}
          </span>
        </div>
        <div class="ly-coin-btns">
          <button type="button" class="xt-btn is-primary" @click="tossOnce">
            {{ tossedValues.length < 6
              ? (isEn ? `Toss Line ${tossedValues.length + 1}` : `摇第 ${tossedValues.length + 1} 爻`)
              : tr('重摇第一爻', 'Start Over') }}
          </button>
          <button type="button" class="xt-btn" @click="tossAllSix">{{ tr('一键摇满六爻', 'Auto-Toss All 6') }}</button>
        </div>
        <button v-if="tossedValues.length || chart" type="button" class="xt-btn is-ghost ly-reset-link" @click="resetCoins">{{ tr('清空重摇', 'Clear') }}</button>
      </div>

      <!-- 模式 2：手动录卦 -->
      <div v-else-if="mode === 'manual'" class="ly-manual-stage">
        <div class="ly-manual-grid">
          <div v-for="idx in [5, 4, 3, 2, 1, 0]" :key="idx" class="xt-field">
            <label>{{ fmtYaoPos(POS_NAMES[idx], isEn) }}</label>
            <select v-model.number="manualValues[idx]">
              <option v-for="opt in yaoOptions" :key="opt.val" :value="opt.val">{{ opt.label }}</option>
            </select>
          </div>
        </div>
        <div class="ly-action-bar">
          <button type="button" class="xt-btn is-primary" @click="castManual">{{ tr('装卦排盘', 'Generate Hexagram') }}</button>
          <button v-if="chart" type="button" class="xt-btn is-ghost" @click="resetCoins">{{ tr('清空卦象', 'Clear') }}</button>
        </div>
      </div>

      <!-- 模式 3：时间起卦 -->
      <div v-else class="ly-time-stage">
        <p class="ly-time-desc">{{ tr('以当前农历年支、月、日、时支按先天八卦数起卦，并自动取独动爻。', 'Casts hexagram using current Lunar year, month, day, and hour numbers.') }}</p>
        <div class="ly-action-bar">
          <button type="button" class="xt-btn is-primary" @click="castByTimeNow">{{ tr('以当前时刻起卦', 'Cast Using Now') }}</button>
          <button v-if="chart" type="button" class="xt-btn is-ghost" @click="resetCoins">{{ tr('清空卦象', 'Clear') }}</button>
        </div>
      </div>
    </section>

    <!-- 排盘结果 -->
    <section v-if="chart" class="xt-card" :aria-label="tr('六爻装卦结果', 'LiuYao chart')">
      <div class="ly-res-head">
        <div class="ly-res-meta">
          <div class="ly-hex-title">
            <strong>{{ chart.mainHex.fullName }}</strong>
            <span class="xt-badge is-gold">{{ chart.mainHex.palace }}{{ tr('宫·', ' · ') }}{{ fmtEl(chart.mainHex.palaceElement, isEn) }}</span>
            <span v-if="chart.mainHex.special" class="xt-badge is-warn">{{ chart.mainHex.special }}卦</span>
            <template v-if="chart.changedHex">
              <span class="ly-arrow">{{ tr('之', '→') }}</span>
              <strong>{{ chart.changedHex.fullName }}</strong>
            </template>
          </div>
          <div class="ly-gz-line">
            {{ chart.castTimeStr }} · {{ fmtGz(chart.yearGz, isEn) }} <strong>{{ fmtGz(chart.monthGz, isEn) }}</strong> <strong>{{ fmtGz(chart.dayGz, isEn) }}</strong> {{ fmtGz(chart.hourGz, isEn) }} · {{ tr('日空', 'Void') }} <strong>{{ chart.kongWang.join('') }}</strong>
          </div>
          <div v-if="question.trim()" class="ly-q-line">{{ tr('占问：', 'Query: ') }}{{ question.trim() }}</div>
        </div>
        <button type="button" class="xt-btn is-ghost ly-clear-btn" @click="resetCoins">{{ tr('清空', 'Clear') }}</button>
      </div>

      <!-- 桌面端：传统六爻装卦表 -->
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
            <tr v-for="line in displayLines" :key="line.index" :class="{ 'is-moving-row': line.isMoving }">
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
                <div class="ly-bar" :class="{ 'is-yang': line.isYang, 'is-yin': !line.isYang, 'is-moving': line.isMoving }">
                  <span v-if="line.isYang" class="ly-solid"></span>
                  <template v-else>
                    <span class="ly-half"></span>
                    <span class="ly-gap"></span>
                    <span class="ly-half"></span>
                  </template>
                  <em v-if="line.isMoving" class="ly-move-mark">{{ line.value === 9 ? '○' : '×' }}</em>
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
        <div v-for="line in displayLines" :key="`m-${line.index}`" class="ly-m-row" :class="{ 'is-moving-row': line.isMoving }">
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
          <div class="ly-bar ly-m-bar" :class="{ 'is-yang': line.isYang, 'is-yin': !line.isYang, 'is-moving': line.isMoving }">
            <span v-if="line.isYang" class="ly-solid"></span>
            <template v-else>
              <span class="ly-half"></span>
              <span class="ly-gap"></span>
              <span class="ly-half"></span>
            </template>
            <em v-if="line.isMoving" class="ly-move-mark">{{ line.value === 9 ? '○' : '×' }}</em>
          </div>
        </div>
      </div>

      <!-- 古籍卦辞 · 大象 · 焦点爻辞 -->
      <div v-if="classicInfo" class="ly-guaci-block">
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

      <!-- 取辞法则与核心爻辞 -->
      <div v-if="classicInfo" class="ly-rule-box">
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

      <!-- 取用参考与世应详批（默认展开，直给解释） -->
      <details v-if="classicInfo" class="xt-disclosure" open>
        <summary>{{ tr(`取用参考与断卦提要（${yongShenTopic} · ${classicInfo.focusReport.targetName}）`, `Focus Spirit & Reading Notes (${activeTopicInfo.labelEn})`) }}</summary>
        <div class="xt-disclosure-body">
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
      </details>

      <!-- 动爻动化详批 -->
      <details v-if="classicInfo && classicInfo.movingDetails.length > 0" class="xt-disclosure" open>
        <summary>{{ tr(`动爻变化详批（共 ${classicInfo.movingDetails.length} 爻 · 回头生克 / 进退神 / 爻辞）`, `Moving Line Details (${classicInfo.movingDetails.length})`) }}</summary>
        <div class="xt-disclosure-body ly-card-stack">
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
      </details>

      <!-- 古籍命中断语（《黄金策》《增删卜易》《卜筮正宗》） -->
      <details v-if="classicInfo && classicInfo.citations.length > 0" class="xt-disclosure" open>
        <summary>{{ tr(`本卦命中古籍断语与白话注释（${classicInfo.citations.length} 条）`, `Matched Classical Citations & Notes (${classicInfo.citations.length})`) }}</summary>
        <div class="xt-disclosure-body ly-card-stack">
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
      </details>

      <!-- 飞神与伏神详批 -->
      <details v-if="classicInfo && classicInfo.flyingHidden.length > 0" class="xt-disclosure">
        <summary>{{ tr(`缺亲伏神与飞神生克（共 ${classicInfo.flyingHidden.length} 处 · 《增删卜易》）`, `Hidden & Flying Spirits (${classicInfo.flyingHidden.length})`) }}</summary>
        <div class="xt-disclosure-body ly-card-stack">
          <article v-for="fh in classicInfo.flyingHidden" :key="fh.positionLabel + fh.fuDesc" class="ly-cite-card">
            <div class="ly-cite-top">
              <strong>{{ fh.positionLabel }} · 伏 {{ fh.fuDesc }} / 飞 {{ fh.feiDesc }}</strong>
              <span class="xt-badge" :class="toneClass(fh.tone)">{{ fh.relationTag }}</span>
            </div>
            <p class="ly-plain-note">{{ fh.annotation }}</p>
          </article>
          <a class="ly-doc-link" href="/docs/增删卜易/004卷之二" target="_self">{{ tr('精读《增删卜易·飞伏神章》原文 ↗', 'Read Zengshan Buyi Vol. 2 ↗') }}</a>
        </div>
      </details>
    </section>

    <section v-else class="xt-card xt-empty-stage" :aria-label="tr('等待起卦', 'Awaiting cast')">
      <div class="xt-empty-glyph" aria-hidden="true">卦</div>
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

.ly-coin-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.85rem;
  padding: 0.65rem 0 0.2rem;
}

.ly-coins-row {
  display: flex;
  gap: 1rem;
}

.ly-coin {
  width: 3.4rem;
  height: 3.4rem;
  border-radius: 50%;
  border: 2.5px solid var(--xx-gold);
  background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--xx-gold) 32%, var(--xx-surface)), var(--xx-surface-soft));
  display: grid;
  place-items: center;
  box-shadow: 0 4px 12px rgba(58, 45, 30, 0.14);
}

.ly-coin.is-front {
  border-color: var(--xx-seal);
}

.ly-coin.is-idle {
  border-style: dashed;
  border-color: var(--xx-border-strong);
  background: var(--xx-surface-soft);
  box-shadow: none;
}

.ly-coin.is-idle .ly-coin-inner {
  color: var(--sl-color-gray-3);
}

.ly-coin-inner {
  width: 1.45rem;
  height: 1.45rem;
  border: 1.5px solid currentColor;
  display: grid;
  place-items: center;
  font-family: var(--font-serif);
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--xx-seal);
}

.ly-coin-progress {
  display: grid;
  grid-template-columns: repeat(6, auto);
  justify-content: center;
  gap: 0.36rem;
  width: 100%;
}

.ly-step-dot {
  padding: 0.22rem 0.52rem;
  border-radius: 999px;
  font-size: 0.74rem;
  text-align: center;
  white-space: nowrap;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
  color: var(--sl-color-gray-3);
}

.ly-step-dot.is-done {
  border-color: var(--xx-seal);
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
  font-weight: 600;
}

.ly-coin-btns {
  display: flex;
  flex-wrap: nowrap;
  justify-content: center;
  gap: 0.55rem;
  width: 100%;
  max-width: 22rem;
}

.ly-coin-btns .xt-btn {
  flex: 1;
}

.ly-reset-link {
  margin-top: -0.3rem;
  font-size: 0.78rem;
  min-height: 1.9rem;
}

.ly-action-bar {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  margin-top: 0.75rem;
}

.ly-manual-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr));
  gap: 0.6rem;
}

.ly-time-stage {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem 1rem;
}

.ly-time-stage .ly-action-bar {
  margin-top: 0;
}

.ly-time-desc {
  margin: 0;
  font-size: 0.84rem;
  color: var(--sl-color-gray-2);
}

.ly-res-head {
  display: flex;
  flex-wrap: nowrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.55rem 0.9rem;
  padding-bottom: 0.75rem;
  margin-bottom: 0.85rem;
  border-bottom: 1px dashed var(--xx-border);
}

.ly-res-meta {
  min-width: 0;
  flex: 1;
}

.ly-clear-btn {
  flex-shrink: 0;
  min-height: 1.9rem;
  padding: 0.2rem 0.55rem;
  font-size: 0.78rem;
}

.ly-hex-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  font-family: var(--font-serif);
  font-size: 1.14rem;
  color: var(--sl-color-white);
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

.ly-table tr.is-moving-row {
  background: color-mix(in srgb, var(--xx-seal-soft) 50%, transparent);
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

.ly-guaci-block {
  margin-top: 0.9rem;
  padding: 0.72rem 0.88rem;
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
  margin-top: 0.75rem;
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

.ly-card-stack {
  display: flex;
  flex-direction: column;
  gap: 0.58rem;
}

.ly-cite-card {
  padding: 0.65rem 0.78rem;
  border-radius: 0.5rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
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

  .ly-coin-progress {
    grid-template-columns: repeat(3, minmax(0, 1fr));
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
</style>
