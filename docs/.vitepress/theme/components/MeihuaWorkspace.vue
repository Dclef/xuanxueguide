<script setup lang="ts">
import { ref } from 'vue';
import {
  castMeiHuaByNumbers,
  castMeiHuaByText,
  castMeiHuaByTime,
  type MeiHuaResult,
  type TiYongRelation,
} from '../lib/meihua';

type CastMode = 'time' | 'number' | 'text';

const mode = ref<CastMode>('time');
const num1 = ref<number | undefined>(undefined);
const num2 = ref<number | undefined>(undefined);
const num3 = ref<number | undefined>(undefined);
const textInput = ref('');
const errorMsg = ref('');
const result = ref<MeiHuaResult | null>(null);

function switchMode(next: CastMode) {
  mode.value = next;
  errorMsg.value = '';
}

function resetResult() {
  result.value = null;
  errorMsg.value = '';
}

function runCast() {
  errorMsg.value = '';
  if (mode.value === 'time') {
    result.value = castMeiHuaByTime(new Date());
  } else if (mode.value === 'number') {
    const n1 = Number(num1.value);
    const n2 = Number(num2.value);
    if (!Number.isFinite(n1) || n1 < 1 || !Number.isFinite(n2) || n2 < 1) {
      errorMsg.value = '请先输入第一数与第二数（均为大于 0 的整数）后再起卦。';
      return;
    }
    const n3 = num3.value !== undefined && Number.isFinite(Number(num3.value)) && Number(num3.value) >= 1
      ? Number(num3.value)
      : undefined;
    result.value = castMeiHuaByNumbers(n1, n2, n3, new Date());
  } else {
    const txt = textInput.value.trim();
    if (!txt) {
      errorMsg.value = '请先输入心念汉字或词句后再起卦。';
      return;
    }
    result.value = castMeiHuaByText(txt, new Date());
  }
}

function stagesOf(r: MeiHuaResult): TiYongRelation[] {
  return [r.main, r.mutual, r.changed];
}

function toneBadge(t: TiYongRelation['tone']): string {
  if (t === 'auspicious') return 'is-good';
  if (t === 'caution') return 'is-warn';
  return 'is-gold';
}
</script>

<template>
  <main class="xt-wrap">
    <header class="xt-header">
      <div>
        <div class="xt-title-row">
          <span class="xt-seal">梅花</span>
          <h1 class="xt-title">梅花易数起卦</h1>
        </div>
        <p class="xt-subtitle">邵康节先天八卦数 · 时间 / 报数 / 测字起卦 · 本互变三卦与体用生克</p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" href="/liuyao">六爻纳甲 →</a>
        <a class="xt-btn" href="/docs/梅花易数/" target="_self">《梅花易数》原文 ↗</a>
      </div>
    </header>

    <section class="xt-card">
      <div class="xt-card-head">
        <div class="xt-seg-group" role="tablist" aria-label="梅花起卦方式">
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'time' }" @click="switchMode('time')">时间起卦</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'number' }" @click="switchMode('number')">报数起卦</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'text' }" @click="switchMode('text')">测字起卦</button>
        </div>
        <div class="mh-top-actions">
          <button v-if="result" type="button" class="xt-btn is-ghost" @click="resetResult">清空卦象</button>
          <button type="button" class="xt-btn is-primary" @click="runCast">立即起卦</button>
        </div>
      </div>

      <div v-if="mode === 'time'" class="mh-mode-note">
        以当前农历年支数、月数、日数相加除以 8 取上卦，再加时支数除以 8 取下卦、除以 6 取动爻。
      </div>

      <div v-else-if="mode === 'number'" class="xt-form-row">
        <div class="xt-field">
          <label for="mh-n1">第一数（上卦）</label>
          <input id="mh-n1" v-model.number="num1" type="number" min="1" placeholder="如：3" @keyup.enter="runCast" />
        </div>
        <div class="xt-field">
          <label for="mh-n2">第二数（下卦）</label>
          <input id="mh-n2" v-model.number="num2" type="number" min="1" placeholder="如：8" @keyup.enter="runCast" />
        </div>
        <div class="xt-field">
          <label for="mh-n3">第三数（可选，定动爻）</label>
          <input id="mh-n3" v-model.number="num3" type="number" min="1" placeholder="留空则合当前时辰" @keyup.enter="runCast" />
        </div>
      </div>

      <div v-else class="xt-field">
        <label for="mh-txt">输入心念汉字或词句</label>
        <input id="mh-txt" v-model="textInput" type="text" maxlength="20" placeholder="如：行止、花开、问前程" @keyup.enter="runCast" />
      </div>

      <p v-if="errorMsg" class="mh-err" role="alert">{{ errorMsg }}</p>
    </section>

    <!-- 三卦推演结果 -->
    <section v-if="result" class="xt-card" aria-label="梅花易数本互变结果">
      <div class="mh-meta-bar">
        <span class="mh-meta-main"><strong>{{ result.methodLabel }}</strong> · {{ result.castTimeStr }} · {{ result.ganZhiLine }}</span>
        <span class="xt-badge is-warn">第 {{ result.movingYao }} 爻动 · {{ result.tiSide === 'upper' ? '上体下用' : '下体上用' }}</span>
      </div>
      <p class="mh-basis">{{ result.basisDetail }}</p>

      <div class="mh-three-grid">
        <article v-for="st in stagesOf(result)" :key="st.stage" class="mh-stage-card">
          <div class="mh-stage-top">
            <span class="mh-stage-lbl">{{ st.stage }}</span>
            <span class="xt-badge" :class="toneBadge(st.tone)">{{ st.relation }} · {{ st.verdict }}</span>
          </div>

          <div class="mh-hex-hero">
            <div class="mh-trigrams">
              <div class="mh-tri-row">
                <span class="mh-tri-sym">{{ st.upper.symbol }}</span>
                <span>上{{ st.upper.name }}（{{ st.upper.nature }} · {{ st.upper.element }}）</span>
                <em class="mh-ty-tag">{{ st.tiSide === 'upper' ? '体' : '用' }}</em>
              </div>
              <div class="mh-tri-row">
                <span class="mh-tri-sym">{{ st.lower.symbol }}</span>
                <span>下{{ st.lower.name }}（{{ st.lower.nature }} · {{ st.lower.element }}）</span>
                <em class="mh-ty-tag">{{ st.tiSide === 'lower' ? '体' : '用' }}</em>
              </div>
            </div>
            <div class="mh-hex-name">
              <strong>{{ st.hex.fullName }}</strong>
              <small>{{ st.hex.palace }}宫</small>
            </div>
          </div>

          <p class="mh-stage-note">{{ st.note }}</p>
          <p class="mh-gua-ci">卦辞：{{ st.hex.guaCi }}</p>
        </article>
      </div>

      <div class="mh-overall">
        <strong>体用总评：</strong>{{ result.overallNote }}
      </div>
    </section>

    <section v-else class="xt-card xt-empty-stage" aria-label="等待起卦">
      <div class="xt-empty-glyph" aria-hidden="true">梅</div>
      <h2 class="xt-empty-title">心念既定 · 待起梅花</h2>
      <p class="xt-empty-desc">选择时间、报数或测字方式并录入起卦依据，点击「立即起卦」后方呈本卦、互卦、变卦与体用生克。</p>
    </section>

    <div class="xt-doc-strip">
      <span>延伸阅读「玄学原文 · 卜部」梅花典籍：</span>
      <div class="xt-doc-links">
        <a href="/docs/梅花易数/" target="_self">《梅花易数》全卷 ↗</a>
        <a href="/docs/皇极经世/" target="_self">《皇极经世》 ↗</a>
      </div>
    </div>

    <p class="xt-note">梅花易数以体用生克为纲，须结合当下情势灵活参悟，仅供传统文化学习参考。</p>
  </main>
</template>

<style scoped>
.mh-top-actions {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.mh-err {
  margin: 0.65rem 0 0;
  color: var(--xx-inauspicious);
  font-size: 0.82rem;
}

.mh-mode-note {
  font-size: 0.83rem;
  color: var(--sl-color-gray-2);
  line-height: 1.58;
}

.mh-meta-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 0.75rem;
  font-size: 0.84rem;
}

.mh-meta-main {
  line-height: 1.45;
}

.mh-basis {
  margin: 0.35rem 0 0.85rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px dashed var(--xx-border);
  font-size: 0.77rem;
  line-height: 1.5;
  color: var(--sl-color-gray-3);
}

.mh-three-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0;
}

.mh-stage-card {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding: 0.25rem 1.05rem;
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
  justify-content: space-between;
  gap: 0.6rem;
  padding: 0.62rem 0.72rem;
  border-radius: 0.55rem;
  background: var(--xx-surface-soft);
}

.mh-trigrams {
  display: flex;
  flex-direction: column;
  gap: 0.26rem;
  font-size: 0.78rem;
}

.mh-tri-row {
  display: flex;
  align-items: center;
  gap: 0.32rem;
}

.mh-tri-sym {
  font-size: 1.15rem;
  line-height: 1;
  color: var(--xx-seal);
}

.mh-ty-tag {
  font-style: normal;
  font-size: 0.68rem;
  padding: 0.04rem 0.32rem;
  border-radius: 0.25rem;
  background: var(--xx-surface);
  color: var(--xx-gold);
  font-weight: 700;
}

.mh-hex-name {
  text-align: right;
  font-family: var(--font-serif);
  flex-shrink: 0;
}

.mh-hex-name strong {
  display: block;
  font-size: 1.08rem;
  color: var(--sl-color-white);
}

.mh-hex-name small {
  font-size: 0.72rem;
  color: var(--sl-color-gray-3);
}

.mh-stage-note {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.6;
  color: var(--sl-color-gray-1);
}

.mh-gua-ci {
  margin: auto 0 0;
  padding-top: 0.35rem;
  font-family: var(--font-serif);
  font-size: 0.77rem;
  line-height: 1.55;
  color: var(--sl-color-gray-2);
}

.mh-overall {
  margin-top: 0.95rem;
  padding: 0.72rem 0.9rem;
  border-radius: 0.58rem;
  background: var(--xx-surface-soft);
  font-size: 0.84rem;
  line-height: 1.65;
}

@media (max-width: 860px) {
  .mh-three-grid {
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
</style>
