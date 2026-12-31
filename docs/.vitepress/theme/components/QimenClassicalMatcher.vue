<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';
import {
  type QimenClassicsDataset,
  getCachedQimenClassics,
  loadQimenClassics,
} from '../lib/divinationClassicsCache';
import type { QimenPalace, QimenResult } from '../lib/qimen';

const props = defineProps<{
  result: QimenResult;
  palace: QimenPalace;
  isEn: boolean;
}>();

const tr = (zh: string, en: string) => (props.isEn ? en : zh);

const initial = getCachedQimenClassics();
const dataset = shallowRef<QimenClassicsDataset | null>(initial);
const loading = ref(!initial);
const errMsg = ref('');
const browseStem = ref('');
const showAllTopics = ref(false);

onMounted(async () => {
  if (dataset.value) return;
  try {
    dataset.value = await loadQimenClassics();
  } catch {
    errMsg.value = tr('古籍语料加载失败，请刷新重试。', 'Failed to load classical excerpts.');
  } finally {
    loading.value = false;
  }
});

const stemQuote = computed(() => {
  if (!dataset.value || !props.palace.heavenStem) return '';
  return dataset.value.stemQuotes[`${props.palace.heavenStem}${props.palace.earthStem}`] ?? '';
});

const attachQuote = computed(() => {
  if (!dataset.value || !props.palace.heavenAttachStem) return '';
  return dataset.value.stemQuotes[`${props.palace.heavenAttachStem}${props.palace.earthStem}`] ?? '';
});

const gateQuote = computed(() => dataset.value?.gates[props.palace.gate] ?? null);
const starQuote = computed(() => dataset.value?.stars[props.palace.star] ?? null);

const sanQiQuote = computed(() => {
  if (!dataset.value) return '';
  const hs = props.palace.heavenStem;
  if (!['乙', '丙', '丁'].includes(hs)) return '';
  return dataset.value.sanQiPalace[`${hs}${props.palace.trigram}`] ?? '';
});

const matchedDuns = computed(() => {
  if (!dataset.value) return [];
  const names = new Set(props.result.globalPatterns.map((p) => p.label));
  return Object.entries(dataset.value.duns)
    .filter(([k]) => names.has(k))
    .map(([name, meta]) => ({ name, ...meta }));
});

const allStemEntries = computed(() => {
  if (!dataset.value) return [];
  return Object.entries(dataset.value.stemQuotes)
    .filter(([k]) => !browseStem.value || k.startsWith(browseStem.value))
    .slice(0, browseStem.value ? 18 : 9);
});
</script>

<template>
  <div class="qc-wrap">
    <p v-if="loading" class="qc-status">{{ tr('正在载入站内奇门古籍语料…', 'Loading Qimen classical archive…') }}</p>
    <p v-else-if="errMsg" class="qc-status is-err">{{ errMsg }}</p>

    <template v-else-if="dataset">
      <div class="qc-head">
        <div>
          <strong>{{ tr('本宫古籍直引 · 自动匹配', 'Auto-Matched Classic Quotes') }}</strong>
          <span class="qc-sub">
            {{
              tr(
                `源自《奇门遁甲秘笈大全》《奇门法窍》· 当前聚焦 ${palace.trigram}${palace.num}宫`,
                `From Qimen Secret Compendium & FaQiao · Palace ${palace.num}`,
              )
            }}
          </span>
        </div>
        <span class="qc-badge">81 {{ tr('组十干克应诀', 'Stem Verses') }}</span>
      </div>

      <!-- 当前宫位自动匹配卡 -->
      <div class="qc-grid">
        <article v-if="stemQuote" class="qc-card is-highlight">
          <div class="qc-card-top">
            <span class="qc-tag">{{ tr('十干克应原文', 'Stem Response') }} · {{ palace.heavenStem }}+{{ palace.earthStem }}</span>
            <a :href="dataset.stemQuoteHref" target="_self" class="qc-src">《秘笈大全》卷二 ↗</a>
          </div>
          <p class="qc-quote">{{ stemQuote }}</p>
        </article>

        <article v-if="attachQuote" class="qc-card">
          <div class="qc-card-top">
            <span class="qc-tag">{{ tr('寄干克应原文', 'Attached Stem') }} · {{ palace.heavenAttachStem }}+{{ palace.earthStem }}</span>
            <a :href="dataset.stemQuoteHref" target="_self" class="qc-src">《秘笈大全》卷二 ↗</a>
          </div>
          <p class="qc-quote">{{ attachQuote }}</p>
        </article>

        <article v-if="gateQuote" class="qc-card">
          <div class="qc-card-top">
            <span class="qc-tag">{{ tr('八门执事', 'Gate Classic') }} · {{ palace.gate }}</span>
            <a :href="gateQuote.href" target="_self" class="qc-src">《{{ gateQuote.book }}》↗</a>
          </div>
          <p class="qc-quote">{{ gateQuote.quote }}</p>
        </article>

        <article v-if="starQuote" class="qc-card">
          <div class="qc-card-top">
            <span class="qc-tag">{{ tr('九星值事', 'Star Classic') }} · {{ palace.star }}</span>
            <a :href="starQuote.href" target="_self" class="qc-src">《{{ starQuote.book }}》↗</a>
          </div>
          <p class="qc-quote">{{ starQuote.quote }}</p>
        </article>

        <article v-if="sanQiQuote" class="qc-card is-jade">
          <div class="qc-card-top">
            <span class="qc-tag">{{ tr('三奇到宫克应', 'Oddity in Palace') }} · {{ palace.heavenStem }}奇到{{ palace.trigram }}</span>
            <a :href="dataset.sanQiHref" target="_self" class="qc-src">《秘笈大全》卷四 ↗</a>
          </div>
          <p class="qc-quote">{{ sanQiQuote }}</p>
        </article>

        <article v-for="d in matchedDuns" :key="d.name" class="qc-card is-jade">
          <div class="qc-card-top">
            <span class="qc-tag">{{ tr('命中九遁', 'Matched Escape') }} · {{ d.name }}</span>
            <a :href="d.href" target="_self" class="qc-src">《秘笈大全》卷六 ↗</a>
          </div>
          <p class="qc-quote">{{ d.quote }}</p>
        </article>
      </div>

      <!-- 81 条十干克应检索 + 分类占法 -->
      <div class="qc-browse-bar">
        <span class="qc-browse-label">{{ tr('按天盘干查阅《十干克应诀》：', 'Browse by Heaven Stem:') }}</span>
        <div class="qc-stem-pills">
          <button
            type="button"
            class="qc-pill"
            :class="{ 'is-active': browseStem === '' }"
            @click="browseStem = ''"
          >
            {{ tr('精选', 'Sample') }}
          </button>
          <button
            v-for="s in ['戊', '乙', '丙', '丁', '己', '庚', '辛', '壬', '癸']"
            :key="s"
            type="button"
            class="qc-pill"
            :class="{ 'is-active': browseStem === s }"
            @click="browseStem = s"
          >
            {{ s }}
          </button>
        </div>
      </div>

      <div class="qc-list">
        <div v-for="[k, txt] in allStemEntries" :key="k" class="qc-row">
          <span class="qc-row-k">{{ k[0] }}+{{ k[1] }}</span>
          <span class="qc-row-v">{{ txt }}</span>
        </div>
      </div>

      <div class="qc-topics-wrap">
        <button type="button" class="xt-btn" @click="showAllTopics = !showAllTopics">
          {{ showAllTopics ? tr('收起分类古法占要', 'Hide Topical Guides') : tr('展开《秘笈大全》分类占要（失物 / 晴雨 / 行人 / 婚姻 / 主客）', 'Browse Topical Classical Guides') }}
        </button>
        <div v-if="showAllTopics" class="qc-grid qc-mt">
          <a
            v-for="t in dataset.topics"
            :key="t.href"
            :href="t.href"
            target="_self"
            class="qc-card qc-link-card"
          >
            <div class="qc-card-top">
              <span class="qc-tag">{{ t.topic }}</span>
              <span class="qc-src">{{ t.book }} ↗</span>
            </div>
            <p class="qc-quote">{{ t.excerpt }}</p>
          </a>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.qc-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.72rem;
}

.qc-status {
  margin: 0;
  font-size: 0.8rem;
  color: var(--sl-color-gray-3);
}

.qc-status.is-err {
  color: var(--xx-seal);
}

.qc-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 0.8rem;
}

.qc-head strong {
  font-family: var(--font-serif);
  font-size: 0.94rem;
  color: var(--sl-color-white);
  margin-right: 0.55rem;
}

.qc-sub {
  font-size: 0.76rem;
  color: var(--sl-color-gray-3);
}

.qc-badge {
  padding: 0.14rem 0.5rem;
  border-radius: 999px;
  background: var(--xx-gold-soft);
  color: var(--xx-gold);
  font-size: 0.72rem;
  font-weight: 700;
}

.qc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.6rem;
}

.qc-card {
  padding: 0.66rem 0.8rem;
  border-radius: 0.58rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.qc-card.is-highlight {
  border-left: 3px solid var(--xx-seal);
}

.qc-card.is-jade {
  border-left: 3px solid #256448;
}

.qc-link-card {
  text-decoration: none;
}

.qc-link-card:hover {
  border-color: var(--xx-seal);
}

.qc-card-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.5rem;
  margin-bottom: 0.28rem;
}

.qc-tag {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--xx-gold);
}

.qc-src {
  font-size: 0.72rem;
  color: var(--xx-seal);
  text-decoration: none;
  white-space: nowrap;
}

.qc-src:hover {
  text-decoration: underline;
}

.qc-quote {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 0.81rem;
  line-height: 1.62;
  color: var(--sl-color-gray-1);
}

.qc-browse-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.6rem;
  padding-top: 0.3rem;
}

.qc-browse-label {
  font-size: 0.76rem;
  color: var(--sl-color-gray-3);
}

.qc-stem-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.26rem;
}

.qc-pill {
  padding: 0.16rem 0.5rem;
  border-radius: 999px;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
  color: var(--sl-color-gray-2);
  font-size: 0.75rem;
  cursor: pointer;
}

.qc-pill.is-active {
  background: var(--xx-seal);
  color: #fffaf4;
  border-color: var(--xx-seal);
}

.qc-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.34rem 0.75rem;
  padding: 0.6rem 0.74rem;
  border-radius: 0.55rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.qc-row {
  display: flex;
  gap: 0.45rem;
  font-size: 0.77rem;
  line-height: 1.5;
  color: var(--sl-color-gray-1);
}

.qc-row-k {
  font-family: var(--font-serif);
  font-weight: 700;
  color: var(--xx-seal);
  white-space: nowrap;
}

.qc-mt {
  margin-top: 0.55rem;
}

@media (max-width: 720px) {
  .qc-grid,
  .qc-list {
    grid-template-columns: 1fr;
  }
}
</style>
