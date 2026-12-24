<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  buildLiuYaoChart,
  castLiuYaoByTime,
  tossThreeCoins,
  type LiuYaoChart,
  type YaoValue,
} from '../lib/liuyao';

type CastMode = 'coin' | 'manual' | 'time';

const mode = ref<CastMode>('coin');
const question = ref('');
const yongShenTopic = ref('世应');
const tossedValues = ref<YaoValue[]>([]);
const lastCoins = ref<[2 | 3, 2 | 3, 2 | 3]>([3, 2, 3]);
const manualValues = ref<YaoValue[]>([7, 8, 9, 7, 8, 7]);
const chart = ref<LiuYaoChart | null>(null);

const YAO_OPTIONS: Array<{ val: YaoValue; label: string; short: string }> = [
  { val: 7, label: '少阳（— 静）', short: '少阳' },
  { val: 8, label: '少阴（- - 静）', short: '少阴' },
  { val: 9, label: '老阳（O 动变阴）', short: '老阳动' },
  { val: 6, label: '老阴（X 动变阳）', short: '老阴动' },
];

const TOPIC_MAP: Record<string, { god: string; tip: string }> = {
  世应: { god: '世爻 / 应爻', tip: '综合问事以世爻代表自己、应爻代表对方或所求之事，看世应生克与旺衰。' },
  财帛: { god: '妻财', tip: '求财营谋以妻财为用神，喜子孙发动生财、忌兄弟劫财。' },
  功名: { god: '官鬼', tip: '求职升迁、考试仕途常以官鬼与父母并看，喜财生官、忌子孙伤官。' },
  学业: { god: '父母', tip: '文书考学、签约置业以父母为用神，喜官鬼相生、忌妻财克父母。' },
  姻缘: { god: '妻财 / 官鬼', tip: '男占婚以妻财为用、女占婚以官鬼为用，兼看世应相生相合与否。' },
  康宁: { god: '子孙 / 官鬼', tip: '问健康平安喜子孙旺相（福神解忧），忌官鬼持世或动克世爻。' },
};

const POS_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

function elClass(el: string): string {
  if (el === '木') return 'wx-wood';
  if (el === '火') return 'wx-fire';
  if (el === '土') return 'wx-earth';
  if (el === '金') return 'wx-metal';
  return 'wx-water';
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
  // 自上爻(5)至初爻(0)传统由上往下展示
  return [...chart.value.lines].reverse();
});

const activeTopicInfo = computed(() => TOPIC_MAP[yongShenTopic.value] || TOPIC_MAP['世应']);
</script>

<template>
  <main class="xt-wrap">
    <header class="xt-header">
      <div>
        <div class="xt-title-row">
          <span class="xt-seal">纳甲</span>
          <h1 class="xt-title">六爻纳甲排盘</h1>
        </div>
        <p class="xt-subtitle">京房八宫纳甲 · 铜钱摇卦 / 手动指定 / 时间起卦 · 六亲六神世应伏神空亡</p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" href="/meihua">梅花易数 →</a>
        <a class="xt-btn" href="/docs/增删卜易/" target="_self">《增删卜易》原文 ↗</a>
      </div>
    </header>

    <!-- 起卦操作台 -->
    <section class="xt-card">
      <div class="xt-card-head">
        <div class="xt-seg-group" role="tablist" aria-label="六爻起卦方式">
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'coin' }" @click="mode = 'coin'">铜钱摇卦</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'manual' }" @click="mode = 'manual'">手动录卦</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'time' }" @click="mode = 'time'">时间起卦</button>
        </div>

        <div class="ly-topic-pick">
          <label for="ly-topic">用神参考</label>
          <select id="ly-topic" v-model="yongShenTopic">
            <option v-for="k in Object.keys(TOPIC_MAP)" :key="k" :value="k">{{ k }}</option>
          </select>
        </div>
      </div>

      <div class="xt-field" style="margin-bottom:0.8rem">
        <label for="ly-q">所占事项（仅本地页面显示，不上传不保存）</label>
        <input id="ly-q" v-model="question" type="text" placeholder="默念所问之事，例如：近期项目推进是否顺遂（可选）" />
      </div>

      <!-- 模式 1：铜钱摇卦 -->
      <div v-if="mode === 'coin'" class="ly-coin-stage">
        <div class="ly-coins-row" aria-label="三枚铜钱">
          <div
            v-for="(c, i) in lastCoins"
            :key="i"
            class="ly-coin"
            :class="tossedValues.length === 0 ? 'is-idle' : (c === 3 ? 'is-front' : 'is-back')"
          >
            <span class="ly-coin-inner">{{ tossedValues.length === 0 ? '卜' : (c === 3 ? '字' : '花') }}</span>
          </div>
        </div>
        <div class="ly-coin-progress">
          <span v-for="i in 6" :key="i" class="ly-step-dot" :class="{ 'is-done': tossedValues.length >= i }">
            {{ POS_NAMES[i - 1] }}{{ tossedValues[i - 1] ? `(${tossedValues[i - 1]})` : '' }}
          </span>
        </div>
        <div class="ly-coin-btns">
          <button type="button" class="xt-btn is-primary" @click="tossOnce">
            {{ tossedValues.length < 6 ? `摇第 ${tossedValues.length + 1} 爻（${POS_NAMES[tossedValues.length]}）` : '重新摇第一爻' }}
          </button>
          <button type="button" class="xt-btn" @click="tossAllSix">一键摇满六爻</button>
          <button v-if="tossedValues.length || chart" type="button" class="xt-btn is-ghost" @click="resetCoins">清空重摇</button>
        </div>
      </div>

      <!-- 模式 2：手动录卦 -->
      <div v-else-if="mode === 'manual'" class="ly-manual-stage">
        <div class="ly-manual-grid">
          <div v-for="idx in [5, 4, 3, 2, 1, 0]" :key="idx" class="xt-field">
            <label>{{ POS_NAMES[idx] }}</label>
            <select v-model.number="manualValues[idx]">
              <option v-for="opt in YAO_OPTIONS" :key="opt.val" :value="opt.val">{{ opt.label }}</option>
            </select>
          </div>
        </div>
        <div style="margin-top:0.75rem;display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="button" class="xt-btn is-primary" @click="castManual">装卦排盘</button>
          <button v-if="chart" type="button" class="xt-btn is-ghost" @click="resetCoins">清空卦象</button>
        </div>
      </div>

      <!-- 模式 3：时间起卦 -->
      <div v-else class="ly-time-stage">
        <p class="ly-time-desc">以当前农历年支、月、日、时支按先天八卦数起卦，并自动取独动爻。</p>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button v-if="chart" type="button" class="xt-btn is-ghost" @click="resetCoins">清空卦象</button>
          <button type="button" class="xt-btn is-primary" @click="castByTimeNow">以当前时刻起卦</button>
        </div>
      </div>
    </section>

    <!-- 排盘结果 -->
    <section v-if="chart" class="xt-card" aria-label="六爻装卦结果">
      <div class="ly-res-head">
        <div>
          <div class="ly-hex-title">
            <strong>{{ chart.mainHex.fullName }}</strong>
            <span class="xt-badge is-gold">{{ chart.mainHex.palace }}宫（{{ chart.mainHex.palaceElement }}）</span>
            <span v-if="chart.mainHex.special" class="xt-badge is-warn">{{ chart.mainHex.special }}卦</span>
            <template v-if="chart.changedHex">
              <span class="ly-arrow">之</span>
              <strong>{{ chart.changedHex.fullName }}</strong>
              <span class="xt-badge">{{ chart.changedHex.palace }}宫</span>
            </template>
          </div>
          <div class="ly-gz-line">
            起卦：{{ chart.castTimeStr }} · {{ chart.yearGz }}年 <strong>{{ chart.monthGz }}月</strong> <strong>{{ chart.dayGz }}日</strong> {{ chart.hourGz }}时 · 日空：<strong>{{ chart.kongWang.join('') }}</strong>
          </div>
          <div v-if="question.trim()" class="ly-q-line">占问：{{ question.trim() }}</div>
        </div>
        <button type="button" class="xt-btn is-ghost" @click="resetCoins">清空卦象</button>
      </div>

      <!-- 传统六爻装卦表 -->
      <div class="ly-table-wrap">
        <table class="ly-table">
          <thead>
            <tr>
              <th>六神</th>
              <th>伏神</th>
              <th>本卦（{{ chart.mainHex.fullName }}）</th>
              <th>卦象</th>
              <th>世应 / 标记</th>
              <th v-if="chart.changedHex">变卦（{{ chart.changedHex.fullName }}）</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="line in displayLines" :key="line.index" :class="{ 'is-moving-row': line.isMoving }">
              <td class="ly-god">{{ line.sixGod }}</td>
              <td class="ly-fushen">
                <span v-if="line.fuShen" :class="elClass(line.fuShen.element)">
                  {{ line.fuShen.liuQin }}{{ line.fuShen.branch }}{{ line.fuShen.element }}
                </span>
                <span v-else class="ly-muted">—</span>
              </td>
              <td class="ly-main-yao">
                <span class="ly-pos">{{ line.positionLabel }}</span>
                <strong :class="elClass(line.element)">
                  {{ line.liuQin }} {{ line.stem }}{{ line.branch }}{{ line.element }}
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
                <span v-if="line.isShi" class="xt-badge is-warn">世</span>
                <span v-if="line.isYing" class="xt-badge is-gold">应</span>
                <span v-if="line.isKong" class="xt-badge">空</span>
                <span v-if="line.isYuePo" class="xt-badge is-warn">月破</span>
                <span v-if="line.isRiChong" class="xt-badge is-good">{{ line.isMoving ? '日冲' : '暗动/日破' }}</span>
              </td>
              <td v-if="chart.changedHex" class="ly-changed-cell">
                <template v-if="line.changed">
                  <strong :class="elClass(line.changed.element)">
                    → {{ line.changed.liuQin }} {{ line.changed.stem }}{{ line.changed.branch }}{{ line.changed.element }}
                  </strong>
                </template>
                <span v-else class="ly-muted">静</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 卦辞与读盘提示 -->
      <div class="ly-notes">
        <div class="ly-note-box">
          <strong>《周易》本卦卦辞（{{ chart.mainHex.fullName }}）：</strong>
          <span>{{ chart.mainHex.guaCi }}</span>
        </div>
        <div class="ly-note-box">
          <strong>取用提示（{{ yongShenTopic }} → {{ activeTopicInfo.god }}）：</strong>
          <span>{{ activeTopicInfo.tip }}</span>
        </div>
        <ul class="ly-tip-list">
          <li v-for="(tip, idx) in chart.summaryTips" :key="idx">{{ tip }}</li>
        </ul>
      </div>
    </section>

    <section v-else class="xt-card xt-empty-stage" aria-label="等待起卦">
      <div class="xt-empty-glyph" aria-hidden="true">卦</div>
      <h2 class="xt-empty-title">待君起卦 · 卦象未生</h2>
      <p class="xt-empty-desc">静心默念所问之事，在上方摇满六爻、手动录卦或点击「以当前时刻起卦」后，此处方呈本变卦象与纳甲六亲。</p>
    </section>

    <!-- 联动玄学原文六爻古籍 -->
    <div class="xt-doc-strip">
      <span>延伸精读「玄学原文 · 卜部」六爻典籍：</span>
      <div class="xt-doc-links">
        <a href="/docs/增删卜易/" target="_self">《增删卜易》 ↗</a>
        <a href="/docs/卜筮正宗/" target="_self">《卜筮正宗》 ↗</a>
        <a href="/docs/黄金策/" target="_self">《黄金策》 ↗</a>
        <a href="/docs/断易天机/" target="_self">《断易天机》 ↗</a>
      </div>
    </div>

    <p class="xt-note">遵循京房八宫纳甲与传统古法装卦，纯前端运行，仅供易学传统文化学习参考。</p>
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
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem;
}

.ly-step-dot {
  padding: 0.18rem 0.52rem;
  border-radius: 999px;
  font-size: 0.74rem;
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
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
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
  gap: 0.75rem;
}

.ly-time-desc {
  margin: 0;
  font-size: 0.84rem;
  color: var(--sl-color-gray-2);
}

.ly-res-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.65rem 1rem;
  padding-bottom: 0.75rem;
  margin-bottom: 0.85rem;
  border-bottom: 1px dashed var(--xx-border-strong);
}

.ly-hex-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  font-family: var(--font-serif);
  font-size: 1.15rem;
  color: var(--sl-color-white);
}

.ly-arrow {
  color: var(--xx-seal);
  font-weight: 700;
}

.ly-gz-line {
  margin-top: 0.3rem;
  font-size: 0.81rem;
  color: var(--sl-color-gray-2);
}

.ly-q-line {
  margin-top: 0.25rem;
  font-size: 0.84rem;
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
  background: color-mix(in srgb, var(--xx-seal-soft) 55%, transparent);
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
  height: 0.44rem;
  border-radius: 2px;
  background: var(--sl-color-white);
}

.ly-half {
  width: 43%;
  height: 0.44rem;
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
  margin-left: 0.32rem;
  font-style: normal;
  font-weight: 700;
  color: var(--xx-seal);
  font-size: 0.86rem;
}

.ly-tags-cell {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.ly-muted {
  color: var(--sl-color-gray-4);
}

.ly-notes {
  margin-top: 0.9rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.ly-note-box {
  padding: 0.62rem 0.8rem;
  border-radius: 0.55rem;
  background: var(--sl-color-bg);
  border: 1px solid var(--xx-border);
  font-size: 0.82rem;
  line-height: 1.58;
}

.ly-tip-list {
  margin: 0.15rem 0 0;
  padding-left: 1.15rem;
  font-size: 0.81rem;
  line-height: 1.62;
  color: var(--sl-color-gray-2);
}
</style>
