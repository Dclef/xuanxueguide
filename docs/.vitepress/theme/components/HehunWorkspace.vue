<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { bazi } from '../lib/bazi';
import type { IFunctionalAstrolabe, SynastryRelationType, SynastryReport } from '../lib/bazi';
import { earthlyBranches, heavenlyStems } from '../lib/bazi/data';
import { EL_SHORT } from '../lib/paiban-helpers';
import { fmtEl, shichenOptions13, useUiLang } from '../lib/i18n';

interface PersonInput {
  name: string;
  mode: 'solar' | 'lunar';
  gender: 'male' | 'female';
  solarDate: string;
  time: string;
  lunarYear: number;
  lunarMonth: number;
  lunarDay: number;
  lunarLeap: boolean;
  lunarHour: number;
}

const PROFILE_KEY = 'xx_user_profile_v1';
const { isEn, baziLang, lp, tr } = useUiLang();

const relationType = ref<SynastryRelationType>('marriage');
const errorMsg = ref('');

const personA = reactive<PersonInput>({
  name: isEn.value ? 'Person A' : '甲方',
  mode: 'solar',
  gender: 'male',
  solarDate: '1994-06-18',
  time: '09:30',
  lunarYear: 1994,
  lunarMonth: 5,
  lunarDay: 10,
  lunarLeap: false,
  lunarHour: 5,
});

const personB = reactive<PersonInput>({
  name: isEn.value ? 'Person B' : '乙方',
  mode: 'solar',
  gender: 'female',
  solarDate: '1996-11-08',
  time: '15:20',
  lunarYear: 1996,
  lunarMonth: 9,
  lunarDay: 28,
  lunarLeap: false,
  lunarHour: 8,
});

const chartA = ref<IFunctionalAstrolabe | null>(null);
const chartB = ref<IFunctionalAstrolabe | null>(null);
const report = ref<SynastryReport | null>(null);
const gejuA = computed(() => (chartA.value ? bazi.analyzeGeju(chartA.value) : null));
const gejuB = computed(() => (chartB.value ? bazi.analyzeGeju(chartB.value) : null));

const shichenOpts = computed(() => shichenOptions13(isEn.value));

function hourToTimeIndex(hour: number): number {
  if (hour === 0) return 0;
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}

function buildChart(p: PersonInput): IFunctionalAstrolabe {
  if (p.mode === 'solar') {
    const hh = parseInt((p.time || '12:00').split(':')[0] || '12', 10);
    return bazi.withOptions({
      type: 'solar',
      dateStr: `${p.solarDate} ${p.time || '12:00'}:00`,
      timeIndex: hourToTimeIndex(Number.isFinite(hh) ? hh : 12),
      gender: p.gender,
      language: baziLang.value,
    });
  }
  return bazi.byLunar(
    `${p.lunarYear}-${p.lunarMonth}-${p.lunarDay}`,
    p.lunarHour,
    p.gender,
    p.lunarLeap,
    true,
    baziLang.value,
  );
}

function calculate() {
  errorMsg.value = '';
  try {
    const a = buildChart(personA);
    const b = buildChart(personB);
    chartA.value = a;
    chartB.value = b;
    report.value = bazi.analyzeSynastry(a, b, {
      relationType: relationType.value,
      nameA: personA.name || tr('甲方', 'Person A'),
      nameB: personB.name || tr('乙方', 'Person B'),
    });
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : tr('排盘失败，请检查出生日期是否有效', 'Failed to generate chart. Please verify birth dates.');
  }
}

function switchRelation(next: SynastryRelationType) {
  relationType.value = next;
  if (report.value) calculate();
}

function resetReport() {
  report.value = null;
  chartA.value = null;
  chartB.value = null;
  errorMsg.value = '';
}

function loadMyProfileToA() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.solarDate && saved.time) {
      personA.mode = 'solar';
      personA.solarDate = saved.solarDate;
      personA.time = saved.time;
      personA.gender = saved.gender === 'female' ? 'female' : 'male';
      if (report.value) calculate();
    }
  } catch {
    // ignore
  }
}

const hasSavedProfile = ref(false);

function stemElClass(chart: IFunctionalAstrolabe, idx: number): string {
  const key = chart.pillarList[idx].stemKey;
  return `wx-${EL_SHORT[heavenlyStems[key].fiveElement]}`;
}

function branchElClass(chart: IFunctionalAstrolabe, idx: number): string {
  const key = chart.pillarList[idx].branchKey;
  return `wx-${EL_SHORT[earthlyBranches[key].fiveElement]}`;
}

const scoreToneClass = computed(() => {
  const s = report.value?.totalScore ?? 0;
  if (s >= 78) return 'is-good';
  if (s >= 66) return 'is-gold';
  return 'is-warn';
});

onMounted(() => {
  try {
    hasSavedProfile.value = Boolean(localStorage.getItem(PROFILE_KEY));
  } catch {
    hasSavedProfile.value = false;
  }
});
</script>

<template>
  <main class="xt-wrap">
    <header class="xt-header">
      <div>
        <div class="xt-title-row">
          <span class="xt-seal">{{ tr('合盘', '合婚') }}</span>
          <h1 class="xt-title">{{ tr('八字合婚 · 双人合盘', 'BaZi Synastry & Compatibility') }}</h1>
        </div>
        <p class="xt-subtitle">{{ tr('由自研 bazi API 驱动 · 五行喜用互补 · 日主十神 · 夫妻宫契合 · 四柱交叉刑冲合会', 'Elemental balance · Day Master Ten Gods · Spouse Palace · Cross-chart interactions') }}</p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" :href="lp('/paiban')">{{ tr('单人八字排盘 →', 'Single BaZi Chart →') }}</a>
        <a class="xt-btn" href="/docs/盲派口诀技法/004婚姻与男女命传统歌诀" target="_self">{{ tr('婚姻口诀原文 ↗', 'Marriage Verses (ZH) ↗') }}</a>
      </div>
    </header>

    <!-- 输入区 -->
    <section class="xt-card">
      <div class="xt-card-head">
        <div class="xt-seg-group" role="tablist" :aria-label="tr('合盘关系类型', 'Relationship type')">
          <button
            type="button"
            class="xt-seg-btn"
            :class="{ 'is-active': relationType === 'marriage' }"
            @click="switchRelation('marriage')"
          >{{ tr('姻缘合婚', 'Marriage') }}</button>
          <button
            type="button"
            class="xt-seg-btn"
            :class="{ 'is-active': relationType === 'partner' }"
            @click="switchRelation('partner')"
          >{{ tr('事业合伙', 'Business Partner') }}</button>
          <button
            type="button"
            class="xt-seg-btn"
            :class="{ 'is-active': relationType === 'friend' }"
            @click="switchRelation('friend')"
          >{{ tr('知交挚友', 'Friendship') }}</button>
        </div>
      </div>

      <div class="hh-input-grid">
        <div v-for="(person, idx) in [personA, personB]" :key="idx" class="hh-person-box">
          <div class="hh-person-head">
            <strong>{{ idx === 0 ? tr('甲方命造', 'Person A') : tr('乙方命造', 'Person B') }}</strong>
            <div class="xt-seg-group">
              <button type="button" class="xt-seg-btn" :class="{ 'is-active': person.mode === 'solar' }" @click="person.mode = 'solar'">{{ tr('公历', 'Solar') }}</button>
              <button type="button" class="xt-seg-btn" :class="{ 'is-active': person.mode === 'lunar' }" @click="person.mode = 'lunar'">{{ tr('农历', 'Lunar') }}</button>
            </div>
          </div>

          <div class="hh-fields">
            <div class="xt-field">
              <label>{{ tr('称谓', 'Name') }}</label>
              <input v-model="person.name" type="text" maxlength="16" />
            </div>
            <div class="xt-field">
              <label>{{ tr('性别', 'Gender') }}</label>
              <select v-model="person.gender">
                <option value="male">{{ tr('男（乾造）', 'Male (乾造)') }}</option>
                <option value="female">{{ tr('女（坤造）', 'Female (坤造)') }}</option>
              </select>
            </div>
            <template v-if="person.mode === 'solar'">
              <div class="xt-field">
                <label>{{ tr('出生公历', 'Birth Date') }}</label>
                <input v-model="person.solarDate" type="date" />
              </div>
              <div class="xt-field">
                <label>{{ tr('出生时间', 'Birth Time') }}</label>
                <input v-model="person.time" type="time" />
              </div>
            </template>
            <template v-else>
              <div class="xt-field">
                <label>{{ tr('农历年', 'Lunar Year') }}</label>
                <input v-model.number="person.lunarYear" type="number" min="1900" max="2100" />
              </div>
              <div class="xt-field">
                <label>{{ tr('农历月 / 日', 'Month / Day') }}</label>
                <div class="hh-md-inline">
                  <input v-model.number="person.lunarMonth" type="number" min="1" max="12" aria-label="Month" />
                  <input v-model.number="person.lunarDay" type="number" min="1" max="30" aria-label="Day" />
                </div>
              </div>
              <div class="xt-field">
                <label>{{ tr('时辰', 'Hour') }}</label>
                <select v-model.number="person.lunarHour">
                  <option v-for="(lbl, hi) in shichenOpts" :key="lbl" :value="hi">{{ lbl }}</option>
                </select>
              </div>
              <div class="xt-field">
                <label>{{ tr('是否闰月', 'Leap Month') }}</label>
                <select v-model="person.lunarLeap">
                  <option :value="false">{{ tr('平月', 'Regular') }}</option>
                  <option :value="true">{{ tr('闰月', 'Leap') }}</option>
                </select>
              </div>
            </template>
          </div>
        </div>
      </div>

      <div class="hh-submit-row">
        <button v-if="hasSavedProfile" type="button" class="xt-btn" @click="loadMyProfileToA">{{ tr('带入档案至甲方', 'Load My Profile as A') }}</button>
        <button v-if="report" type="button" class="xt-btn is-ghost" @click="resetReport">{{ tr('清空报告', 'Clear') }}</button>
        <button type="button" class="xt-btn is-primary hh-submit-btn" @click="calculate">{{ tr('立即合盘分析', 'Analyze Compatibility') }}</button>
      </div>

      <p v-if="errorMsg" class="hh-err" role="alert">{{ errorMsg }}</p>
    </section>

    <!-- 分析结果 -->
    <template v-if="report && chartA && chartB">
      <!-- 总评仪表卡 -->
      <section class="xt-card hh-summary-card">
        <div class="hh-score-ring" :class="scoreToneClass">
          <div class="hh-score-num">{{ report.totalScore }}</div>
          <div class="hh-score-grade">
            {{
              isEn
                ? ({ 上等契合: 'Excellent Match', 良缘相合: 'Strong Match', 平和可修: 'Balanced Match', 磨合考验: 'Growth Needed' }[report.grade] || report.grade)
                : report.grade
            }}
          </div>
        </div>
        <div class="hh-summary-body">
          <div class="hh-summary-tags">
            <span class="xt-badge is-gold">
              {{
                isEn
                  ? ({ 姻缘合婚: 'Marriage', 事业合伙: 'Business', 知交挚友: 'Friendship' }[report.relationLabel] || report.relationLabel)
                  : report.relationLabel
              }}
            </span>
            <span class="xt-badge">{{ personA.name }} → {{ personB.name }}: {{ report.dayMasterAtoB }}</span>
            <span class="xt-badge">{{ personB.name }} → {{ personA.name }}: {{ report.dayMasterBtoA }}</span>
          </div>
          <p class="hh-overview">
            <template v-if="isEn">
              {{ personA.name }} ({{ chartA.pillars.day.ganZhi }}) &amp; {{ personB.name }} ({{ chartB.pillars.day.ganZhi }}) score <strong>{{ report.totalScore }}/100</strong> for {{ { marriage: 'Marriage', partner: 'Business', friend: 'Friendship' }[report.relationType] }}. <span style="opacity:.8">(Detailed classical notes below are in ZH.)</span>
            </template>
            <template v-else>{{ report.overview }}</template>
          </p>
          <div class="hh-pillars-compare">
            <div class="hh-chart-strip">
              <div class="hh-strip-head">
                <span class="hh-who">{{ personA.name }} ({{ chartA.yinYang }} · {{ chartA.zodiac }})</span>
                <span class="hh-fav">
                  <template v-if="gejuA">{{ tr('格局：', 'Geju: ') }}<strong>{{ isEn ? gejuA.primary.nameEn : gejuA.primary.name }}</strong> · </template>
                  {{ tr('喜用：', 'Favorable: ') }}{{ chartA.fiveElements.favorableElements.map((e) => fmtEl(e, isEn)).join(isEn ? ', ' : '、') || tr('中和', 'Balanced') }}
                </span>
              </div>
              <div class="hh-4p">
                <span v-for="(p, i) in chartA.pillarList" :key="p.key" class="hh-p-chip">
                  <em :class="stemElClass(chartA, i)">{{ p.heavenlyStem }}</em>
                  <em :class="branchElClass(chartA, i)">{{ p.earthlyBranch }}</em>
                </span>
              </div>
            </div>
            <div class="hh-chart-strip">
              <div class="hh-strip-head">
                <span class="hh-who">{{ personB.name }} ({{ chartB.yinYang }} · {{ chartB.zodiac }})</span>
                <span class="hh-fav">
                  <template v-if="gejuB">{{ tr('格局：', 'Geju: ') }}<strong>{{ isEn ? gejuB.primary.nameEn : gejuB.primary.name }}</strong> · </template>
                  {{ tr('喜用：', 'Favorable: ') }}{{ chartB.fiveElements.favorableElements.map((e) => fmtEl(e, isEn)).join(isEn ? ', ' : '、') || tr('中和', 'Balanced') }}
                </span>
              </div>
              <div class="hh-4p">
                <span v-for="(p, i) in chartB.pillarList" :key="p.key" class="hh-p-chip">
                  <em :class="stemElClass(chartB, i)">{{ p.heavenlyStem }}</em>
                  <em :class="branchElClass(chartB, i)">{{ p.earthlyBranch }}</em>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 核心结论与五维度（渐进展开，不再一股脑堆长列表） -->
      <section class="xt-card">
        <div class="xt-card-head">
          <h2 class="xt-card-title">{{ tr('五大维度量化拆解', 'Five-Dimension Breakdown') }}</h2>
          <span class="hh-hint-sm">{{ tr('点击维度展开细则', 'Tap a dimension for details') }}</span>
        </div>
        <div class="hh-dim-list">
          <details v-for="dim in report.dimensions" :key="dim.key" class="hh-dim-item">
            <summary class="hh-dim-summary">
              <div class="hh-dim-top">
                <strong>
                  {{
                    isEn
                      ? ({
                          elements: 'Five-Element Complementarity',
                          dayMaster: 'Day Master & Ten Gods',
                          spousePalace: relationType === 'marriage' ? 'Spouse Palace (Day Branch)' : 'Day Branch Harmony',
                          pillars: 'Cross-Chart Interactions',
                          luckSync: 'Decadal Luck Alignment',
                        }[dim.key] || dim.title)
                      : dim.title
                  }}
                </strong>
                <span class="hh-dim-meta">{{ tr('权重', 'Weight') }} {{ Math.round(dim.weight * 100) }}% · <strong>{{ dim.score }} {{ tr('分', 'pts') }}</strong></span>
              </div>
              <div class="hh-bar-track">
                <div class="hh-bar-fill" :style="{ width: `${dim.score}%` }"></div>
              </div>
              <p class="hh-dim-sum">{{ dim.summary }}</p>
            </summary>
            <ul class="hh-dim-details">
              <li v-for="(line, li) in dim.details" :key="li">{{ line }}</li>
            </ul>
          </details>
        </div>

        <details class="xt-disclosure" open>
          <summary>{{ tr('契合亮点与相处建议', 'Highlights & Relationship Guidance') }}</summary>
          <div class="xt-disclosure-body hh-advice-block">
            <h4>{{ tr('优势亮点', 'Strengths') }}</h4>
            <ul>
              <li v-for="(h, i) in report.highlights" :key="`h${i}`">{{ h }}</li>
            </ul>
            <h4>{{ tr('磨合留意', 'Watchouts') }}</h4>
            <ul>
              <li v-for="(c, i) in report.cautions" :key="`c${i}`">{{ c }}</li>
            </ul>
            <h4>{{ tr('经营建议', 'Suggestions') }}</h4>
            <ul>
              <li v-for="(a, i) in report.advice" :key="`a${i}`">{{ a }}</li>
            </ul>
          </div>
        </details>

        <details class="xt-disclosure">
          <summary>{{ tr(`四柱交叉刑冲合会（${report.crossInteractions.length} 处）`, `Cross-Chart Interactions (${report.crossInteractions.length})`) }}</summary>
          <div class="xt-disclosure-body">
            <div v-if="report.crossInteractions.length" class="hh-inter-tags">
              <span v-for="(it, idx) in report.crossInteractions" :key="idx" class="hh-inter-pill">
                <strong>{{ it.type }}</strong> · {{ it.description }}
              </span>
            </div>
            <p v-else class="hh-empty">{{ tr('两盘四柱间无显著干支刑冲合会，互动平和稳定。', 'No major clashes or combinations found between the two charts.') }}</p>
          </div>
        </details>
      </section>
    </template>

    <section v-else class="xt-card xt-empty-stage" :aria-label="tr('等待合盘', 'Awaiting submission')">
      <div class="xt-empty-glyph" aria-hidden="true">合</div>
      <h2 class="xt-empty-title">{{ tr('待录双造 · 合盘未启', 'Enter Both Birth Charts') }}</h2>
      <p class="xt-empty-desc">{{ tr('录入甲乙双方生辰信息并选定关系类型，点击「立即合盘分析」后方呈五维度量化合盘报告。', 'Fill in Person A and Person B, choose a relationship mode, and click Analyze Compatibility.') }}</p>
    </section>

    <div class="xt-doc-strip">
      <span>{{ tr('结合经典典籍深入理解夫妻宫与合婚原理：', 'Further reading on Spouse Palace & synastry:') }}</span>
      <div class="xt-doc-links">
        <a :href="lp('/guide/high/011_nv')">{{ tr('玄学指南 · 论女命 →', 'Guide · Female Charts →') }}</a>
        <a :href="lp('/guide/high/006_hecong')">{{ tr('玄学指南 · 论刑冲克合害 →', 'Guide · Interactions →') }}</a>
        <a href="/docs/盲派口诀技法/004婚姻与男女命传统歌诀" target="_self">{{ tr('传统盲派婚姻口诀 ↗', 'Marriage Verses (ZH) ↗') }}</a>
      </div>
    </div>

    <p class="xt-note">{{ tr('所有测算均在本地浏览器完成，不上传任何生辰隐私；合盘结论仅供相处沟通与文化参考。', 'All calculations run locally in your browser; synastry notes are for cultural reflection only.') }}</p>
  </main>
</template>

<style scoped>
.hh-input-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem 1.4rem;
}

.hh-person-box {
  padding: 0.25rem 0;
}

.hh-person-box + .hh-person-box {
  padding-left: 1.4rem;
  border-left: 1px dashed var(--xx-border);
}

.hh-person-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.65rem;
  font-family: var(--font-serif);
  font-size: 0.96rem;
}

.hh-person-head .xt-seg-btn {
  padding: 0.26rem 0.62rem;
  font-size: 0.78rem;
}

.hh-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.55rem 0.65rem;
}

.hh-md-inline {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.35rem;
}

.hh-submit-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.55rem;
  margin-top: 1rem;
  padding-top: 0.85rem;
  border-top: 1px dashed var(--xx-border);
}

.hh-submit-btn {
  min-width: 9.5rem;
}

.hh-err {
  margin: 0.65rem 0 0;
  color: var(--xx-inauspicious);
  font-size: 0.82rem;
}

.hh-summary-card {
  display: grid;
  grid-template-columns: 8.2rem minmax(0, 1fr);
  gap: 1.2rem;
  align-items: center;
}

.hh-score-ring {
  width: 7.4rem;
  height: 7.4rem;
  border-radius: 50%;
  border: 2.5px solid var(--xx-gold);
  background: var(--xx-surface-soft);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: 0 auto;
}

.hh-score-ring.is-good { border-color: var(--xx-auspicious); }
.hh-score-ring.is-warn { border-color: var(--xx-seal); }

.hh-score-num {
  font-family: var(--font-serif);
  font-size: 2.15rem;
  font-weight: 700;
  line-height: 1;
  color: var(--sl-color-white);
}

.hh-score-grade {
  margin-top: 0.25rem;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--xx-seal);
}

.hh-summary-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.36rem;
  margin-bottom: 0.52rem;
}

.hh-overview {
  margin: 0 0 0.78rem;
  font-size: 0.88rem;
  line-height: 1.62;
  color: var(--sl-color-white);
}

.hh-pillars-compare {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.hh-chart-strip {
  display: flex;
  flex-direction: column;
  gap: 0.36rem;
  padding: 0.56rem 0.75rem;
  border-radius: 0.55rem;
  background: var(--xx-surface-soft);
  font-size: 0.8rem;
}

.hh-strip-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.75rem;
}

.hh-who {
  font-weight: 700;
  color: var(--sl-color-white);
}

.hh-4p {
  display: flex;
  flex-wrap: nowrap;
  gap: 0.42rem;
}

.hh-p-chip {
  font-family: var(--font-serif);
  font-size: 0.94rem;
  font-weight: 700;
  padding: 0.1rem 0.44rem;
  border-radius: 0.32rem;
  background: var(--xx-surface);
}

.hh-p-chip em {
  font-style: normal;
}

.hh-fav {
  font-size: 0.76rem;
  color: var(--sl-color-gray-2);
}

.hh-hint-sm {
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
}

.hh-dim-list {
  display: flex;
  flex-direction: column;
}

.hh-dim-item {
  border-bottom: 1px dashed var(--xx-border);
}

.hh-dim-item:last-child {
  border-bottom: none;
}

.hh-dim-summary {
  list-style: none;
  padding: 0.72rem 0.1rem;
  cursor: pointer;
}

.hh-dim-summary::-webkit-details-marker {
  display: none;
}

.hh-dim-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 0.88rem;
}

.hh-dim-meta {
  font-size: 0.76rem;
  color: var(--sl-color-gray-2);
}

.hh-dim-meta strong {
  color: var(--xx-seal);
}

.hh-bar-track {
  height: 0.38rem;
  border-radius: 999px;
  background: var(--xx-surface-soft);
  margin: 0.42rem 0 0.38rem;
  overflow: hidden;
}

.hh-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--xx-gold), var(--xx-seal));
}

.hh-dim-sum {
  margin: 0;
  font-size: 0.8rem;
  line-height: 1.5;
  color: var(--sl-color-gray-2);
}

.hh-dim-details {
  margin: 0;
  padding: 0 0 0.75rem 1.15rem;
  font-size: 0.79rem;
  line-height: 1.58;
  color: var(--sl-color-gray-2);
}

.hh-inter-tags {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 0.4rem 0.7rem;
}

.hh-inter-pill {
  padding: 0.38rem 0.58rem;
  border-radius: 0.42rem;
  background: var(--xx-surface-soft);
  font-size: 0.78rem;
  line-height: 1.48;
}

.hh-advice-block h4 {
  margin: 0.6rem 0 0.25rem;
  font-family: var(--font-serif);
  font-size: 0.88rem;
  color: var(--xx-seal);
}

.hh-advice-block h4:first-child {
  margin-top: 0;
}

.hh-advice-block ul {
  margin: 0;
  padding-left: 1.1rem;
  font-size: 0.82rem;
  line-height: 1.62;
}

.hh-empty {
  font-size: 0.82rem;
  color: var(--sl-color-gray-3);
}

@media (max-width: 820px) {
  .hh-input-grid,
  .hh-summary-card {
    grid-template-columns: 1fr;
  }

  .hh-person-box + .hh-person-box {
    padding-left: 0;
    padding-top: 0.85rem;
    border-left: none;
    border-top: 1px dashed var(--xx-border);
  }
}

@media (max-width: 640px) {
  .hh-submit-row {
    justify-content: stretch;
  }

  .hh-submit-btn {
    flex: 1;
    height: 2.55rem;
    font-size: 0.92rem;
  }

  .hh-inter-tags {
    grid-template-columns: 1fr;
  }
}
</style>
