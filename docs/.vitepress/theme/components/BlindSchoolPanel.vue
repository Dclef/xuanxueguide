<script setup lang="ts">
import { computed, ref } from 'vue';
import { bazi } from '../lib/bazi';
import type { BlindRuleCategory, IFunctionalAstrolabe } from '../lib/bazi';
import { useUiLang } from '../lib/i18n';

const props = defineProps<{
  chart: IFunctionalAstrolabe;
  compact?: boolean;
}>();

const emit = defineEmits<{
  (e: 'open-full'): void;
}>();

const { isEn, lp, tr } = useUiLang();
const activeCat = ref<'all' | BlindRuleCategory>('all');

const summary = computed(() => bazi.matchBlindSchool(props.chart));

const categoryCounts = computed(() => {
  const counts: Record<string, number> = { all: summary.value.hits.length };
  for (const h of summary.value.hits) {
    counts[h.category] = (counts[h.category] || 0) + 1;
  }
  return counts;
});

const visibleHits = computed(() => {
  const list =
    activeCat.value === 'all'
      ? summary.value.hits
      : summary.value.hits.filter((h) => h.category === activeCat.value);
  return props.compact ? list.slice(0, 4) : list;
});

const catOptions = computed<Array<{ key: 'all' | BlindRuleCategory; label: string }>>(() => [
  { key: 'all', label: tr('全部命中', 'All Matched') },
  { key: 'person', label: tr('看人画像', 'Personality') },
  { key: 'pillar', label: tr('年月日时', '4 Pillars') },
  { key: 'work', label: tr('做功财官', 'Work & Wealth') },
  { key: 'tenGod', label: tr('十神六亲', 'Ten Gods') },
  { key: 'marriage', label: tr('婚姻宫位', 'Marriage') },
  { key: 'interaction', label: tr('刑冲穿墓', 'Clashes & Tombs') },
  { key: 'health', label: tr('疾病寒燥', 'Wellness') },
  { key: 'shensha', label: tr('神煞日柱', 'Stars & Day') },
]);
</script>

<template>
  <section class="pb-card bs-section" :aria-label="tr('盲派口诀自动匹配', 'Blind School verses')">
    <header class="bs-head">
      <div class="bs-title-group">
        <span class="bs-seal">{{ tr('盲诀', '盲派') }}</span>
        <div>
          <h3 class="bs-title">{{ tr('盲派口诀辅助匹配', 'Blind School Verse Matching (Auxiliary)') }}</h3>
          <p class="bs-sub">
            {{ summary.dayPillarRelation }} · {{ isEn ? `${summary.hits.length} verses matched (auxiliary to ZiPing)` : `命中 ${summary.hits.length} 条口诀（仅作子平法辅助参考）` }}
          </p>
        </div>
      </div>
      <div class="bs-head-links">
        <a class="pb-doc-link" :href="lp('/guide/high/016_mangpai')">{{ tr('辅助说明 →', 'Auxiliary Guide →') }}</a>
        <a class="pb-doc-link" href="/docs/盲派口诀技法/" target="_self">{{ tr('口诀原文全卷 ↗', 'Source Verses (ZH) ↗') }}</a>
      </div>
    </header>

    <div class="bs-overview">
      <p><strong>{{ tr('宾主格局：', 'Guest & Host (ZH): ') }}</strong>{{ summary.guestHostNote }}</p>
      <p><strong>{{ tr('体用基调：', 'Body & Use (ZH): ') }}</strong>{{ summary.bodyUseNote }}</p>
    </div>

    <div v-if="!compact" class="bs-filters" role="tablist" :aria-label="tr('按类别筛选盲派口诀', 'Filter verses by category')">
      <button
        v-for="cat in catOptions"
        :key="cat.key"
        type="button"
        class="bs-filter-btn"
        :class="{ 'is-active': activeCat === cat.key }"
        @click="activeCat = cat.key"
      >
        {{ cat.label }}
        <span class="bs-count">{{ categoryCounts[cat.key] || 0 }}</span>
      </button>
    </div>

    <div v-if="visibleHits.length" class="bs-grid">
      <article v-for="hit in visibleHits" :key="hit.id" class="bs-hit-card" :class="`is-${hit.tone}`">
        <div class="bs-hit-top">
          <span class="bs-hit-cat">{{ hit.categoryLabel }}</span>
          <h4 class="bs-hit-title">{{ hit.title }}</h4>
        </div>
        <div class="bs-hit-trigger">{{ tr('触发依据：', 'Trigger (ZH): ') }}{{ hit.trigger }}</div>
        <blockquote class="bs-hit-verse">「{{ hit.verse }}」</blockquote>
        <p class="bs-hit-desc">{{ hit.interpretation }}</p>
        <div class="bs-hit-foot">
          <a class="bs-src-link" :href="hit.docHref" target="_self">{{ hit.docTitle }} ↗</a>
        </div>
      </article>
    </div>
    <p v-else class="bs-empty">{{ tr('当前分类暂无命中口诀，可切换查看其它分类。', 'No verses matched in this category.') }}</p>

    <footer v-if="compact && summary.hits.length > visibleHits.length" class="bs-more-bar">
      <button type="button" class="pb-btn" @click="emit('open-full')">
        {{ isEn ? `View all ${summary.hits.length} verses →` : `展开全部 ${summary.hits.length} 条命中口诀 →` }}
      </button>
    </footer>
  </section>
</template>

<style scoped>
.bs-section {
  margin-top: 0.9rem;
  padding: 1rem 1.1rem;
}

.bs-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem 1rem;
  padding-bottom: 0.72rem;
  border-bottom: 1px dashed var(--xx-border-strong);
}

.bs-title-group {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.bs-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.36rem;
  background: var(--xx-seal);
  color: #fffaf4;
  font-family: var(--font-serif);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  flex-shrink: 0;
}

.bs-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.04rem;
  font-weight: 700;
  color: var(--sl-color-white);
}

.bs-sub {
  margin: 0.14rem 0 0;
  font-size: 0.78rem;
  color: var(--sl-color-gray-2);
}

.bs-sub strong {
  color: var(--xx-seal);
}

.bs-head-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.8rem;
}

.bs-overview {
  margin-top: 0.72rem;
  padding: 0.65rem 0.85rem;
  border-radius: 0.55rem;
  background: var(--xx-surface-soft);
  font-size: 0.82rem;
  line-height: 1.62;
  color: var(--sl-color-gray-1);
}

.bs-overview p {
  margin: 0.18rem 0;
}

.bs-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.38rem;
  margin-top: 0.85rem;
}

.bs-filter-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.28rem 0.68rem;
  border-radius: 999px;
  border: 1px solid var(--xx-border);
  background: transparent;
  color: var(--sl-color-gray-2);
  font-size: 0.78rem;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.bs-filter-btn.is-active {
  border-color: var(--xx-seal);
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
  font-weight: 600;
}

.bs-count {
  font-size: 0.72rem;
  opacity: 0.8;
}

.bs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(17.5rem, 1fr));
  gap: 0.25rem 1.4rem;
  margin-top: 0.65rem;
}

.bs-hit-card {
  display: flex;
  flex-direction: column;
  gap: 0.36rem;
  padding: 0.9rem 0.1rem;
  border-bottom: 1px dashed var(--xx-border);
}

.bs-hit-top {
  display: flex;
  align-items: center;
  gap: 0.48rem;
}

.bs-hit-cat {
  padding: 0.1rem 0.44rem;
  border-radius: 999px;
  background: var(--xx-surface-soft);
  color: var(--sl-color-gray-2);
  font-size: 0.7rem;
  font-weight: 600;
  white-space: nowrap;
}

.bs-hit-card.is-auspicious .bs-hit-cat {
  background: var(--xx-auspicious-bg);
  color: var(--xx-auspicious);
}

.bs-hit-card.is-caution .bs-hit-cat {
  background: var(--xx-inauspicious-bg);
  color: var(--xx-inauspicious);
}

.bs-hit-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--sl-color-white);
}

.bs-hit-trigger {
  font-size: 0.75rem;
  color: var(--sl-color-gray-3);
  line-height: 1.45;
}

.bs-hit-verse {
  margin: 0.12rem 0;
  padding: 0.15rem 0;
  font-family: var(--font-serif);
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.6;
  color: var(--xx-seal);
}

.bs-hit-desc {
  margin: 0;
  font-size: 0.81rem;
  line-height: 1.6;
  color: var(--sl-color-gray-1);
  flex: 1;
}

.bs-hit-foot {
  font-size: 0.74rem;
}

.bs-src-link {
  color: var(--xx-gold);
  text-decoration: none;
  font-weight: 500;
}

.bs-src-link:hover {
  color: var(--xx-seal);
  text-decoration: underline;
}

.bs-empty {
  margin: 0.9rem 0 0.2rem;
  font-size: 0.82rem;
  color: var(--sl-color-gray-3);
}

.bs-more-bar {
  display: flex;
  justify-content: center;
  margin-top: 0.85rem;
}
</style>
