<script setup lang="ts">
import { ref } from 'vue';
import {
  castMeiHuaByNumbers,
  castMeiHuaByText,
  castMeiHuaByTime,
  type MeiHuaResult,
  type TiYongRelation,
} from '../lib/meihua';
import { fmtEl, fmtTrigram, useUiLang } from '../lib/i18n';

type CastMode = 'time' | 'number' | 'text';
const { isEn, lp, tr } = useUiLang();

const mode = ref<CastMode>('time');
const num1 = ref<number | undefined>(undefined);
const num2 = ref<number | undefined>(undefined);
const num3 = ref<number | undefined>(undefined);
const textInput = ref('');
const errorMsg = ref('');
const result = ref<MeiHuaResult | null>(null);

function stageLabel(s: string): string {
  if (!isEn.value) return s;
  if (s.includes('本卦')) return 'Original Hexagram (本卦)';
  if (s.includes('互卦')) return 'Mutual Hexagram (互卦)';
  if (s.includes('变卦')) return 'Changed Hexagram (变卦)';
  return s;
}

function relLabel(r: string): string {
  if (!isEn.value) return r;
  const map: Record<string, string> = {
    体克用: 'Ti controls Yong (体克用)',
    用克体: 'Yong controls Ti (用克体)',
    体生用: 'Ti generates Yong (体生用)',
    用生体: 'Yong generates Ti (用生体)',
    体用比和: 'Harmony (比和)',
  };
  return map[r] || r;
}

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
      errorMsg.value = tr(
        '请先输入第一数与第二数（均为大于 0 的整数）后再起卦。',
        'Please enter both the first and second numbers (integers > 0) before casting.',
      );
      return;
    }
    const n3 = num3.value !== undefined && Number.isFinite(Number(num3.value)) && Number(num3.value) >= 1
      ? Number(num3.value)
      : undefined;
    result.value = castMeiHuaByNumbers(n1, n2, n3, new Date());
  } else {
    const txt = textInput.value.trim();
    if (!txt) {
      errorMsg.value = tr('请先输入心念汉字或词句后再起卦。', 'Please enter a word or phrase before casting.');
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
          <span class="xt-seal">{{ tr('梅花', '梅') }}</span>
          <h1 class="xt-title">{{ tr('梅花易数起卦', 'MeiHua YiShu Divination') }}</h1>
        </div>
        <p class="xt-subtitle">{{ tr('邵康节先天八卦数 · 时间 / 报数 / 测字起卦 · 本互变三卦与体用生克', 'Pre-Heaven Trigram numbers · Time / Number / Text · Ti-Yong analysis') }}</p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" :href="lp('/liuyao')">{{ tr('六爻纳甲 →', 'LiuYao Najia →') }}</a>
        <a class="xt-btn" href="/docs/梅花易数/" target="_self">{{ tr('《梅花易数》原文 ↗', 'MeiHua Classic (ZH) ↗') }}</a>
      </div>
    </header>

    <section class="xt-card">
      <div class="xt-card-head">
        <div class="xt-seg-group" role="tablist" :aria-label="tr('梅花起卦方式', 'Casting method')">
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'time' }" @click="switchMode('time')">{{ tr('时间起卦', 'By Time') }}</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'number' }" @click="switchMode('number')">{{ tr('报数起卦', 'By Numbers') }}</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': mode === 'text' }" @click="switchMode('text')">{{ tr('测字起卦', 'By Text') }}</button>
        </div>
        <div class="mh-top-actions">
          <button v-if="result" type="button" class="xt-btn is-ghost" @click="resetResult">{{ tr('清空卦象', 'Clear') }}</button>
          <button type="button" class="xt-btn is-primary" @click="runCast">{{ tr('立即起卦', 'Cast Hexagram') }}</button>
        </div>
      </div>

      <div v-if="mode === 'time'" class="mh-mode-note">
        {{ tr(
          '以当前农历年支数、月数、日数相加除以 8 取上卦，再加时支数除以 8 取下卦、除以 6 取动爻。',
          'Sums current Lunar Year Branch, Month, and Day mod 8 for the Upper Trigram; adds Hour Branch mod 8 for the Lower Trigram and mod 6 for the moving line.',
        ) }}
      </div>

      <div v-else-if="mode === 'number'" class="xt-form-row">
        <div class="xt-field">
          <label for="mh-n1">{{ tr('第一数（上卦）', 'First Number (Upper)') }}</label>
          <input id="mh-n1" v-model.number="num1" type="number" min="1" :placeholder="tr('如：3', 'e.g. 3')" @keyup.enter="runCast" />
        </div>
        <div class="xt-field">
          <label for="mh-n2">{{ tr('第二数（下卦）', 'Second Number (Lower)') }}</label>
          <input id="mh-n2" v-model.number="num2" type="number" min="1" :placeholder="tr('如：8', 'e.g. 8')" @keyup.enter="runCast" />
        </div>
        <div class="xt-field">
          <label for="mh-n3">{{ tr('第三数（可选，定动爻）', 'Third Number (optional, Moving Line)') }}</label>
          <input id="mh-n3" v-model.number="num3" type="number" min="1" :placeholder="tr('留空则合当前时辰', 'Blank uses current hour')" @keyup.enter="runCast" />
        </div>
      </div>

      <div v-else class="xt-field">
        <label for="mh-txt">{{ tr('输入心念汉字或词句', 'Enter word or phrase') }}</label>
        <input id="mh-txt" v-model="textInput" type="text" maxlength="20" :placeholder="tr('如：行止、花开、问前程', 'e.g. harmony, 行止')" @keyup.enter="runCast" />
      </div>

      <p v-if="errorMsg" class="mh-err" role="alert">{{ errorMsg }}</p>
    </section>

    <!-- 三卦推演结果 -->
    <section v-if="result" class="xt-card" :aria-label="tr('梅花易数本互变结果', 'MeiHua hexagram results')">
      <div class="mh-meta-bar">
        <span class="mh-meta-main"><strong>{{ isEn ? ({ 时间起卦: 'By Time', 报数起卦: 'By Numbers', 测字起卦: 'By Characters' }[result.methodLabel] || result.methodLabel) : result.methodLabel }}</strong> · {{ result.castTimeStr }} · {{ result.ganZhiLine }}</span>
        <span class="xt-badge is-warn">
          {{ isEn
            ? `Line ${result.movingYao} moving · ${result.tiSide === 'upper' ? 'Upper Ti / Lower Yong' : 'Lower Ti / Upper Yong'}`
            : `第 ${result.movingYao} 爻动 · ${result.tiSide === 'upper' ? '上体下用' : '下体上用'}` }}
        </span>
      </div>
      <p class="mh-basis">{{ result.basisDetail }}</p>

      <div class="mh-three-grid">
        <article v-for="st in stagesOf(result)" :key="st.stage" class="mh-stage-card">
          <div class="mh-stage-top">
            <span class="mh-stage-lbl">{{ stageLabel(st.stage) }}</span>
            <span class="xt-badge" :class="toneBadge(st.tone)">{{ relLabel(st.relation) }} · {{ st.verdict }}</span>
          </div>

          <div class="mh-hex-hero">
            <div class="mh-trigrams">
              <div class="mh-tri-row">
                <span class="mh-tri-sym">{{ st.upper.symbol }}</span>
                <span>{{ isEn ? `Upper ${fmtTrigram(st.upper.name, true)} · ${fmtEl(st.upper.element, true)}` : `上${st.upper.name}（${st.upper.nature} · ${st.upper.element}）` }}</span>
                <em class="mh-ty-tag">{{ st.tiSide === 'upper' ? tr('体', 'Ti') : tr('用', 'Yong') }}</em>
              </div>
              <div class="mh-tri-row">
                <span class="mh-tri-sym">{{ st.lower.symbol }}</span>
                <span>{{ isEn ? `Lower ${fmtTrigram(st.lower.name, true)} · ${fmtEl(st.lower.element, true)}` : `下${st.lower.name}（${st.lower.nature} · ${st.lower.element}）` }}</span>
                <em class="mh-ty-tag">{{ st.tiSide === 'lower' ? tr('体', 'Ti') : tr('用', 'Yong') }}</em>
              </div>
            </div>
            <div class="mh-hex-name">
              <strong>{{ st.hex.fullName }}</strong>
              <small>{{ st.hex.palace }}{{ tr('宫', ' Palace') }}</small>
            </div>
          </div>

          <p class="mh-stage-note">{{ st.note }}</p>
          <p class="mh-gua-ci">{{ tr('卦辞：', 'Judgment (ZH): ') }}{{ st.hex.guaCi }}</p>
        </article>
      </div>

      <div class="mh-overall">
        <strong>{{ tr('体用总评：', 'Summary (ZH): ') }}</strong>{{ result.overallNote }}
      </div>
    </section>

    <section v-else class="xt-card xt-empty-stage" :aria-label="tr('等待起卦', 'Awaiting cast')">
      <div class="xt-empty-glyph" aria-hidden="true">梅</div>
      <h2 class="xt-empty-title">{{ tr('心念既定 · 待起梅花', 'Ready to Cast MeiHua') }}</h2>
      <p class="xt-empty-desc">{{ tr('选择时间、报数或测字方式并录入起卦依据，点击「立即起卦」后方呈本卦、互卦、变卦与体用生克。', 'Choose Time, Numbers, or Text above, then click Cast Hexagram to reveal the Original, Mutual, and Changed hexagrams with Ti-Yong analysis.') }}</p>
    </section>

    <div class="xt-doc-strip">
      <span>{{ tr('延伸阅读「玄学原文 · 卜部」梅花典籍：', 'Classical sources (Chinese archives):') }}</span>
      <div class="xt-doc-links">
        <a href="/docs/梅花易数/" target="_self">{{ tr('《梅花易数》全卷 ↗', 'MeiHua YiShu ↗') }}</a>
        <a href="/docs/皇极经世/" target="_self">{{ tr('《皇极经世》 ↗', 'Huangji Jingshi ↗') }}</a>
      </div>
    </div>

    <p class="xt-note">{{ tr('梅花易数以体用生克为纲，须结合当下情势灵活参悟，仅供传统文化学习参考。', 'MeiHua YiShu uses Ti-Yong elemental interactions for traditional cultural study and reflection only.') }}</p>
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
