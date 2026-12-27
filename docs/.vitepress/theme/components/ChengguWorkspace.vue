<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  calcChengGuFromLunar,
  calcChengGuFromSolar,
  formatWeight,
  type ChengGuResult,
} from '../lib/chenggu';
import { fmtBranch, fmtGz, shichenOptions12, useUiLang } from '../lib/i18n';

const PROFILE_KEY = 'xx_user_profile_v1';
const { isEn, lp, tr } = useUiLang();

const mode = ref<'solar' | 'lunar'>('solar');
const solarDate = ref('1995-05-15');
const solarHour = ref(10);
const lunarYear = ref(1995);
const lunarMonth = ref(4);
const lunarDay = ref(16);
const lunarLeap = ref(false);
const lunarHour = ref(10);
const hasSavedProfile = ref(false);
const errorMsg = ref('');

const result = ref<ChengGuResult | null>(null);

const hourOptions = computed(() => shichenOptions12(isEn.value));

function fmtW(w: number): string {
  if (!isEn.value) return formatWeight(w);
  const liang = Math.floor(w / 10);
  const qian = w % 10;
  return `${liang} liang ${qian} qian`;
}

function calculate() {
  errorMsg.value = '';
  try {
    if (mode.value === 'solar') {
      result.value = calcChengGuFromSolar(solarDate.value, solarHour.value);
    } else {
      result.value = calcChengGuFromLunar(
        lunarYear.value,
        lunarMonth.value,
        lunarDay.value,
        lunarLeap.value,
        lunarHour.value,
      );
    }
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : tr('日期无效，请核对后重试', 'Invalid date, please check and try again.');
  }
}

function resetResult() {
  result.value = null;
  errorMsg.value = '';
}

function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.solarDate) {
      mode.value = 'solar';
      solarDate.value = saved.solarDate;
      const hh = parseInt((saved.time || '12:00').split(':')[0] || '12', 10);
      solarHour.value = Number.isFinite(hh) ? hh : 12;
      if (result.value) calculate();
    }
  } catch {
    // ignore
  }
}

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
          <span class="xt-seal">{{ tr('称骨', '骨重') }}</span>
          <h1 class="xt-title">{{ tr('袁天罡称骨算命', 'Yuan Tiangang Bone Weight (ChengGu)') }}</h1>
        </div>
        <p class="xt-subtitle">{{ tr('传统民俗四项骨重歌诀 · 支持公历自动转农历 · 附白话注疏', 'Traditional four-part folk weight verse · auto Solar-to-Lunar conversion') }}</p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" :href="lp('/paiban')">{{ tr('专业八字排盘 →', 'BaZi Chart →') }}</a>
        <a class="xt-btn" :href="lp('/calendar')">{{ tr('万年历查询 →', 'Calendar →') }}</a>
      </div>
    </header>

    <section class="xt-card">
      <div class="xt-card-head">
        <div class="xt-seg-group">
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'solar' }" @click="mode = 'solar'">{{ tr('按公历录入', 'Solar Date') }}</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'lunar' }" @click="mode = 'lunar'">{{ tr('按农历录入', 'Lunar Date') }}</button>
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap">
          <button v-if="hasSavedProfile" type="button" class="xt-btn" @click="loadProfile">{{ tr('带入我的档案', 'Load Profile') }}</button>
          <button v-if="result" type="button" class="xt-btn is-ghost" @click="resetResult">{{ tr('清空结果', 'Clear') }}</button>
          <button type="button" class="xt-btn is-primary" @click="calculate">{{ tr('立即称骨', 'Calculate Weight') }}</button>
        </div>
      </div>

      <div v-if="mode === 'solar'" class="xt-form-row">
        <div class="xt-field">
          <label for="cg-date">{{ tr('出生公历', 'Birth Date (Solar)') }}</label>
          <input id="cg-date" v-model="solarDate" type="date" />
        </div>
        <div class="xt-field">
          <label for="cg-hour">{{ tr('出生时辰', 'Birth Hour (Shichen)') }}</label>
          <select id="cg-hour" v-model.number="solarHour">
            <option v-for="o in hourOptions" :key="o.h" :value="o.h">{{ o.label }}</option>
          </select>
        </div>
      </div>

      <div v-else class="xt-form-row">
        <div class="xt-field">
          <label>{{ tr('农历年', 'Lunar Year') }}</label>
          <input v-model.number="lunarYear" type="number" min="1900" max="2100" />
        </div>
        <div class="xt-field">
          <label>{{ tr('农历月', 'Lunar Month') }}</label>
          <input v-model.number="lunarMonth" type="number" min="1" max="12" />
        </div>
        <div class="xt-field">
          <label>{{ tr('农历日', 'Lunar Day') }}</label>
          <input v-model.number="lunarDay" type="number" min="1" max="30" />
        </div>
        <div class="xt-field">
          <label>{{ tr('时辰', 'Hour') }}</label>
          <select v-model.number="lunarHour">
            <option v-for="o in hourOptions" :key="o.h" :value="o.h">{{ o.label }}</option>
          </select>
        </div>
        <div class="xt-field">
          <label>{{ tr('闰月', 'Leap Month') }}</label>
          <select v-model="lunarLeap">
            <option :value="false">{{ tr('平月', 'Regular') }}</option>
            <option :value="true">{{ tr('闰月', 'Leap') }}</option>
          </select>
        </div>
      </div>
      <p v-if="errorMsg" class="cg-err">{{ errorMsg }}</p>
    </section>

    <section v-if="result" class="xt-card cg-result-card">
      <div class="cg-hero">
        <div>
          <span class="xt-badge is-gold">{{ result.level }}</span>
          <div class="cg-weight">{{ isEn ? fmtW(result.yearWeight + result.monthWeight + result.dayWeight + result.hourWeight) : result.totalLabel }}</div>
          <div class="cg-lunar">{{ result.lunarLabel }}</div>
        </div>
        <div class="cg-breakdown">
          <div class="cg-part"><span>{{ tr('年柱', 'Year') }} ({{ fmtGz(result.yearGz, isEn) }})</span><strong>{{ fmtW(result.yearWeight) }}</strong></div>
          <div class="cg-part"><span>{{ tr('农历月', 'Lunar Month') }}</span><strong>{{ fmtW(result.monthWeight) }}</strong></div>
          <div class="cg-part"><span>{{ tr('农历日', 'Lunar Day') }}</span><strong>{{ fmtW(result.dayWeight) }}</strong></div>
          <div class="cg-part"><span>{{ isEn ? `${fmtBranch(result.hourName[0], true)} Hour` : result.hourName }}</span><strong>{{ fmtW(result.hourWeight) }}</strong></div>
        </div>
      </div>

      <blockquote class="cg-poem">{{ result.poem }}</blockquote>
      <p class="cg-note"><strong>{{ tr('白话浅解：', 'Traditional Gloss (ZH): ') }}</strong>{{ result.note }}</p>
    </section>

    <section v-else class="xt-card xt-empty-stage" :aria-label="tr('等待称骨', 'Awaiting input')">
      <div class="xt-empty-glyph" aria-hidden="true">秤</div>
      <h2 class="xt-empty-title">{{ tr('待录生辰 · 称骨未启', 'Enter Birth Date to Weigh') }}</h2>
      <p class="xt-empty-desc">{{ tr('选择公历或农历出生日期与时辰，点击「立即称骨」后方显四项骨重明细与古法歌诀。', 'Select Solar or Lunar birth date and hour, then click Calculate Weight to display the four weights and classical verse.') }}</p>
    </section>

    <div class="xt-doc-strip">
      <span>{{ tr('称骨歌诀属清代流传民俗简法，若需严谨系统命理推演，建议使用子平四柱排盘：', 'ChengGu is a simplified folk verse. For systematic classical analysis, try the BaZi Four Pillars Chart:') }}</span>
      <div class="xt-doc-links">
        <a :href="lp('/paiban')">{{ tr('前往专业八字排盘 →', 'Open BaZi Chart →') }}</a>
        <a :href="lp('/guide/begin/')">{{ tr('阅读命理史论入门 →', 'Read BaZi Foundations →') }}</a>
      </div>
    </div>

    <p class="xt-note">{{ tr('称骨算命属传统民俗趣味歌诀，仅作文化娱乐参考，切勿机械对号入座。', 'ChengGu is traditional folklore verse provided strictly for cultural study and entertainment.') }}</p>
  </main>
</template>

<style scoped>
.cg-err {
  margin: 0.65rem 0 0;
  color: var(--xx-inauspicious);
  font-size: 0.82rem;
}

.cg-hero {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 0.95rem;
  border-bottom: 1px dashed var(--xx-border);
}

.cg-weight {
  margin-top: 0.35rem;
  font-family: var(--font-serif);
  font-size: clamp(1.9rem, 4vw, 2.5rem);
  font-weight: 700;
  color: var(--xx-seal);
  letter-spacing: 0.06em;
  line-height: 1.15;
}

.cg-lunar {
  margin-top: 0.22rem;
  font-size: 0.83rem;
  color: var(--sl-color-gray-2);
}

.cg-breakdown {
  display: grid;
  grid-template-columns: repeat(4, minmax(5.5rem, 1fr));
  gap: 0.5rem 0.85rem;
}

.cg-part {
  display: flex;
  flex-direction: column;
  gap: 0.16rem;
  padding: 0.42rem 0.55rem;
  border-radius: 0.5rem;
  background: var(--xx-surface-soft);
  text-align: center;
}

.cg-part span {
  font-size: 0.72rem;
  color: var(--sl-color-gray-3);
}

.cg-part strong {
  font-family: var(--font-serif);
  font-size: 0.94rem;
  color: var(--sl-color-white);
}

.cg-poem {
  margin: 0.95rem 0 0.8rem;
  padding: 1.1rem 1.25rem;
  border-radius: 0.65rem;
  background: var(--xx-surface-soft);
  border: none;
  font-family: var(--font-serif);
  font-size: 1.06rem;
  line-height: 1.95;
  letter-spacing: 0.05em;
  text-align: center;
  color: var(--sl-color-white);
}

.cg-note {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.68;
  color: var(--sl-color-gray-1);
}

@media (max-width: 640px) {
  .cg-breakdown {
    width: 100%;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.48rem;
  }

  .cg-poem {
    text-align: left;
    font-size: 1rem;
    padding: 0.95rem 1rem;
  }
}
</style>
