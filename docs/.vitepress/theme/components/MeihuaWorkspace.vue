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
const num1 = ref(3);
const num2 = ref(8);
const num3 = ref<number | undefined>(undefined);
const textInput = ref('春风得意');
const result = ref<MeiHuaResult>(castMeiHuaByTime(new Date()));

function runCast() {
  if (mode.value === 'time') {
    result.value = castMeiHuaByTime(new Date());
  } else if (mode.value === 'number') {
    result.value = castMeiHuaByNumbers(num1.value || 1, num2.value || 1, num3.value, new Date());
  } else {
    result.value = castMeiHuaByText(textInput.value || '易', new Date());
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
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'time' }" @click="mode = 'time'; runCast()">时间起卦</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'number' }" @click="mode = 'number'; runCast()">报数起卦</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'text' }" @click="mode = 'text'; runCast()">测字起卦</button>
        </div>
        <button type="button" class="xt-btn is-primary" @click="runCast">立即起卦</button>
      </div>

      <div v-if="mode === 'time'" class="mh-mode-note">
        以当前农历年支数、月数、日数相加除以 8 取上卦，再加时支数除以 8 取下卦、除以 6 取动爻。
      </div>

      <div v-else-if="mode === 'number'" class="xt-form-row">
        <div class="xt-field">
          <label for="mh-n1">第一数（上卦）</label>
          <input id="mh-n1" v-model.number="num1" type="number" min="1" />
        </div>
        <div class="xt-field">
          <label for="mh-n2">第二数（下卦）</label>
          <input id="mh-n2" v-model.number="num2" type="number" min="1" />
        </div>
        <div class="xt-field">
          <label for="mh-n3">第三数（可选，定动爻）</label>
          <input id="mh-n3" v-model.number="num3" type="number" min="1" placeholder="留空则合当前时辰" />
        </div>
      </div>

      <div v-else class="xt-field">
        <label for="mh-txt">输入心念汉字或词句</label>
        <input id="mh-txt" v-model="textInput" type="text" maxlength="20" placeholder="例如：行止、花开、问前程" />
      </div>
    </section>

    <!-- 三卦推演结果 -->
    <section class="xt-card" aria-label="梅花易数本互变结果">
      <div class="mh-meta-bar">
        <span><strong>{{ result.methodLabel }}</strong> · {{ result.castTimeStr }} · {{ result.ganZhiLine }}</span>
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
.mh-mode-note {
  font-size: 0.83rem;
  color: var(--sl-color-gray-2);
  line-height: 1.55;
}

.mh-meta-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.84rem;
}

.mh-basis {
  margin: 0.38rem 0 0.85rem;
  font-size: 0.78rem;
  color: var(--sl-color-gray-3);
}

.mh-three-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.8rem;
}

.mh-stage-card {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding: 0.85rem;
  border-radius: 0.65rem;
  background: var(--sl-color-bg);
  border: 1px solid var(--xx-border-strong);
}

.mh-stage-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem;
}

.mh-stage-lbl {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--sl-color-gray-2);
}

.mh-hex-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  padding: 0.58rem 0.65rem;
  border-radius: 0.5rem;
  background: var(--xx-surface);
  border: 1px dashed var(--xx-border-strong);
}

.mh-trigrams {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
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
  padding: 0.05rem 0.32rem;
  border-radius: 0.25rem;
  background: var(--xx-gold-soft);
  color: var(--xx-gold);
  font-weight: 700;
}

.mh-hex-name {
  text-align: right;
  font-family: var(--font-serif);
}

.mh-hex-name strong {
  display: block;
  font-size: 1.06rem;
  color: var(--sl-color-white);
}

.mh-hex-name small {
  font-size: 0.72rem;
  color: var(--sl-color-gray-3);
}

.mh-stage-note {
  margin: 0;
  font-size: 0.81rem;
  line-height: 1.56;
  color: var(--sl-color-gray-1);
}

.mh-gua-ci {
  margin: auto 0 0;
  padding-top: 0.45rem;
  border-top: 1px dashed var(--xx-border);
  font-family: var(--font-serif);
  font-size: 0.76rem;
  color: var(--sl-color-gray-2);
}

.mh-overall {
  margin-top: 0.9rem;
  padding: 0.72rem 0.9rem;
  border-radius: 0.58rem;
  background: var(--xx-surface-soft);
  border-left: 3px solid var(--xx-seal);
  font-size: 0.85rem;
  line-height: 1.62;
}

@media (max-width: 860px) {
  .mh-three-grid {
    grid-template-columns: 1fr;
  }
}
</style>
