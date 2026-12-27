<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  calcChengGuFromLunar,
  calcChengGuFromSolar,
  formatWeight,
  type ChengGuResult,
} from '../lib/chenggu';

const PROFILE_KEY = 'xx_user_profile_v1';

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

const HOUR_OPTIONS = [
  { h: 0, label: '子时 (23:00–00:59)' },
  { h: 2, label: '丑时 (01:00–02:59)' },
  { h: 4, label: '寅时 (03:00–04:59)' },
  { h: 6, label: '卯时 (05:00–06:59)' },
  { h: 8, label: '辰时 (07:00–08:59)' },
  { h: 10, label: '巳时 (09:00–10:59)' },
  { h: 12, label: '午时 (11:00–12:59)' },
  { h: 14, label: '未时 (13:00–14:59)' },
  { h: 16, label: '申时 (15:00–16:59)' },
  { h: 18, label: '酉时 (17:00–18:59)' },
  { h: 20, label: '戌时 (19:00–20:59)' },
  { h: 22, label: '亥时 (21:00–22:59)' },
];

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
    errorMsg.value = err instanceof Error ? err.message : '日期无效，请核对后重试';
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
          <span class="xt-seal">称骨</span>
          <h1 class="xt-title">袁天罡称骨算命</h1>
        </div>
        <p class="xt-subtitle">传统民俗四项骨重歌诀 · 支持公历自动转农历 · 附白话注疏</p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" href="/paiban">专业八字排盘 →</a>
        <a class="xt-btn" href="/calendar">万年历查询 →</a>
      </div>
    </header>

    <section class="xt-card">
      <div class="xt-card-head">
        <div class="xt-seg-group">
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'solar' }" @click="mode = 'solar'">按公历录入</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'lunar' }" @click="mode = 'lunar'">按农历录入</button>
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap">
          <button v-if="hasSavedProfile" type="button" class="xt-btn" @click="loadProfile">带入我的档案</button>
          <button v-if="result" type="button" class="xt-btn is-ghost" @click="resetResult">清空结果</button>
          <button type="button" class="xt-btn is-primary" @click="calculate">立即称骨</button>
        </div>
      </div>

      <div v-if="mode === 'solar'" class="xt-form-row">
        <div class="xt-field">
          <label for="cg-date">出生公历</label>
          <input id="cg-date" v-model="solarDate" type="date" />
        </div>
        <div class="xt-field">
          <label for="cg-hour">出生时辰</label>
          <select id="cg-hour" v-model.number="solarHour">
            <option v-for="o in HOUR_OPTIONS" :key="o.h" :value="o.h">{{ o.label }}</option>
          </select>
        </div>
      </div>

      <div v-else class="xt-form-row">
        <div class="xt-field">
          <label>农历年</label>
          <input v-model.number="lunarYear" type="number" min="1900" max="2100" />
        </div>
        <div class="xt-field">
          <label>农历月</label>
          <input v-model.number="lunarMonth" type="number" min="1" max="12" />
        </div>
        <div class="xt-field">
          <label>农历日</label>
          <input v-model.number="lunarDay" type="number" min="1" max="30" />
        </div>
        <div class="xt-field">
          <label>时辰</label>
          <select v-model.number="lunarHour">
            <option v-for="o in HOUR_OPTIONS" :key="o.h" :value="o.h">{{ o.label }}</option>
          </select>
        </div>
        <div class="xt-field">
          <label>闰月</label>
          <select v-model="lunarLeap">
            <option :value="false">平月</option>
            <option :value="true">闰月</option>
          </select>
        </div>
      </div>
      <p v-if="errorMsg" class="cg-err">{{ errorMsg }}</p>
    </section>

    <section v-if="result" class="xt-card cg-result-card">
      <div class="cg-hero">
        <div>
          <span class="xt-badge is-gold">{{ result.level }}</span>
          <div class="cg-weight">{{ result.totalLabel }}</div>
          <div class="cg-lunar">{{ result.lunarLabel }}</div>
        </div>
        <div class="cg-breakdown">
          <div class="cg-part"><span>年柱（{{ result.yearGz }}）</span><strong>{{ formatWeight(result.yearWeight) }}</strong></div>
          <div class="cg-part"><span>农历月</span><strong>{{ formatWeight(result.monthWeight) }}</strong></div>
          <div class="cg-part"><span>农历日</span><strong>{{ formatWeight(result.dayWeight) }}</strong></div>
          <div class="cg-part"><span>{{ result.hourName }}</span><strong>{{ formatWeight(result.hourWeight) }}</strong></div>
        </div>
      </div>

      <blockquote class="cg-poem">{{ result.poem }}</blockquote>
      <p class="cg-note"><strong>白话浅解：</strong>{{ result.note }}</p>
    </section>

    <section v-else class="xt-card xt-empty-stage" aria-label="等待称骨">
      <div class="xt-empty-glyph" aria-hidden="true">秤</div>
      <h2 class="xt-empty-title">待录生辰 · 称骨未启</h2>
      <p class="xt-empty-desc">选择公历或农历出生日期与时辰，点击「立即称骨」后方显四项骨重明细与古法歌诀。</p>
    </section>

    <div class="xt-doc-strip">
      <span>称骨歌诀属清代流传民俗简法，若需严谨系统命理推演，建议使用子平四柱排盘：</span>
      <div class="xt-doc-links">
        <a href="/paiban">前往专业八字排盘 →</a>
        <a href="/guide/begin/">阅读命理史论入门 →</a>
      </div>
    </div>

    <p class="xt-note">称骨算命属传统民俗趣味歌诀，仅作文化娱乐参考，切勿机械对号入座。</p>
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
