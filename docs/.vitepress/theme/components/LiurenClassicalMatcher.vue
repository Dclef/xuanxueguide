<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';
import {
  type LiurenClassicCase,
  type LiurenClassicsDataset,
  getCachedLiurenClassics,
  loadLiurenClassics,
} from '../lib/divinationClassicsCache';
import type { LiurenResult } from '../lib/liuren';

const props = defineProps<{
  result: LiurenResult;
  isEn: boolean;
}>();

const tr = (zh: string, en: string) => (props.isEn ? en : zh);

const initial = getCachedLiurenClassics();
const dataset = shallowRef<LiurenClassicsDataset | null>(initial);
const loading = ref(!initial);
const errMsg = ref('');

// 仿八字古籍匹配筛选器
const reqDay = ref(false);
const reqYj = ref(false);
const reqHour = ref(false);
const reqKeTi = ref(false);
const selectedBook = ref('');
const visibleLimit = ref(10);

onMounted(async () => {
  if (dataset.value) return;
  try {
    dataset.value = await loadLiurenClassics();
  } catch {
    errMsg.value = tr('古籍课例库加载失败，请刷新重试。', 'Failed to load classical case archive.');
  } finally {
    loading.value = false;
  }
});

const keTiKeywords = computed(() => {
  const set = new Set<string>();
  const zm = props.result.zongMen.replace('法', '').split('·');
  for (const z of zm) if (z) set.add(z);
  for (const k of props.result.keTi) if (k) set.add(k);
  return [...set];
});

const matchedKeJing = computed(() => {
  if (!dataset.value) return [];
  const kws = keTiKeywords.value;
  return dataset.value.keJing.filter((kj) => kws.some((k) => kj.name.includes(k) || kj.short.includes(k))).slice(0, 3);
});

const scoredCases = computed(() => {
  if (!dataset.value) return [] as Array<LiurenClassicCase & { score: number; hitTags: string[] }>;
  const r = props.result;
  const kws = keTiKeywords.value;
  const out: Array<LiurenClassicCase & { score: number; hitTags: string[] }> = [];

  for (const c of dataset.value.cases) {
    if (selectedBook.value && c.book !== selectedBook.value) continue;
    const hitDay = c.dayGz === r.dayGz;
    const hitDayStem = !!c.dayGz && c.dayGz[0] === r.dayGz[0];
    const hitYj = !!c.yueJiang && c.yueJiang === r.yueJiangBranch;
    const hitHour = !!c.hourBranch && c.hourBranch === r.hourBranch;
    const hitKe = c.keTi.some((k) => kws.includes(k));

    if (reqDay.value && !hitDay) continue;
    if (reqYj.value && !hitYj) continue;
    if (reqHour.value && !hitHour) continue;
    if (reqKeTi.value && !hitKe) continue;

    let score = 0;
    const hitTags: string[] = [];
    if (hitDay) {
      score += 6;
      hitTags.push(`同${r.dayGz}日`);
    } else if (hitDayStem) {
      score += 1;
    }
    if (hitYj) {
      score += 3;
      hitTags.push(`同${r.yueJiangBranch}将`);
    }
    if (hitHour) {
      score += 2;
      hitTags.push(`同${r.hourBranch}时`);
    }
    if (hitKe) {
      score += 4;
      const shared = c.keTi.filter((k) => kws.includes(k));
      hitTags.push(`同${shared[0]}课`);
    }

    if (score >= 2 || reqDay.value || reqYj.value || reqHour.value || reqKeTi.value || selectedBook.value) {
      out.push({ ...c, score, hitTags });
    }
  }
  out.sort((a, b) => b.score - a.score);
  return out;
});

const displayedCases = computed(() => scoredCases.value.slice(0, visibleLimit.value));
const totalArchiveCount = computed(() => dataset.value?.cases.length ?? 0);
const duananCount = computed(() => dataset.value?.cases.filter((c) => c.book === '大六壬断案').length ?? 0);
const zhinanCount = computed(() => dataset.value?.cases.filter((c) => c.book === '注解大六壬指南').length ?? 0);
</script>

<template>
  <div class="lc-wrap">
    <p v-if="loading" class="lc-status">{{ tr('正在检索站内《大六壬断案》《大六壬指南》《六壬大全》课例库…', 'Loading Da Liu Ren classical case archive…') }}</p>
    <p v-else-if="errMsg" class="lc-status is-err">{{ errMsg }}</p>

    <template v-else-if="dataset">
      <div class="lc-head">
        <div>
          <strong>{{ tr('古籍课例同参 · 仿八字古籍匹配', 'Classical Case Matcher') }}</strong>
          <span class="lc-sub">
            {{
              tr(
                `已索引 ${totalArchiveCount} 则真实古案（《大六壬断案》${duananCount} + 《大六壬指南》${zhinanCount}）与 ${dataset.keJing.length} 篇《课经集》`,
                `Indexed ${totalArchiveCount} classical cases & ${dataset.keJing.length} KeJing archetypes`,
              )
            }}
          </span>
        </div>
        <span class="lc-badge">{{ scoredCases.length }} {{ tr('条匹配', 'matches') }}</span>
      </div>

      <!-- 《六壬大全 · 课经集》自动匹配 -->
      <div v-if="matchedKeJing.length" class="lc-kejing-row">
        <article v-for="kj in matchedKeJing" :key="kj.name" class="lc-kj-card">
          <div class="lc-card-top">
            <span class="lc-tag">《六壬大全 · 课经集》· {{ kj.name }}</span>
            <a :href="kj.href" target="_self" class="lc-src">{{ tr('原文 ↗', 'Source ↗') }}</a>
          </div>
          <p class="lc-quote">{{ kj.excerpt }}</p>
        </article>
      </div>

      <!-- 筛选条（同日/同将/同时/同课体/书目） -->
      <div class="lc-filters">
        <label class="lc-check"><input v-model="reqDay" type="checkbox" /> {{ tr(`必含同日(${result.dayGz})`, `Same Day (${result.dayGz})`) }}</label>
        <label class="lc-check"><input v-model="reqYj" type="checkbox" /> {{ tr(`必含同将(${result.yueJiangBranch})`, `Same General (${result.yueJiangBranch})`) }}</label>
        <label class="lc-check"><input v-model="reqHour" type="checkbox" /> {{ tr(`必含同时(${result.hourBranch})`, `Same Hour (${result.hourBranch})`) }}</label>
        <label class="lc-check"><input v-model="reqKeTi" type="checkbox" /> {{ tr('必含同课体', 'Same KeTi') }}</label>
        <select v-model="selectedBook" class="xt-input lc-book-sel">
          <option value="">{{ tr('全部典籍', 'All Classics') }}</option>
          <option value="大六壬断案">{{ tr(`大六壬断案 (${duananCount})`, `DuanAn (${duananCount})`) }}</option>
          <option value="注解大六壬指南">{{ tr(`注解大六壬指南 (${zhinanCount})`, `ZhiNan (${zhinanCount})`) }}</option>
        </select>
      </div>

      <!-- 匹配课例卡片 -->
      <div v-if="displayedCases.length" class="lc-cases">
        <article v-for="c in displayedCases" :key="c.id" class="lc-case-card">
          <div class="lc-card-top">
            <div class="lc-c-title">
              <strong>{{ c.title }}</strong>
              <span class="lc-book-tag">《{{ c.book }}》· {{ c.sub }}</span>
              <span v-for="ht in c.hitTags" :key="ht" class="lc-hit-pill">{{ ht }}</span>
            </div>
            <a :href="c.href" target="_self" class="lc-src">{{ tr('查阅原文 ↗', 'Source ↗') }}</a>
          </div>
          <p class="lc-c-meta">{{ c.header }}</p>
          <p class="lc-quote">{{ c.excerpt }}</p>
        </article>
      </div>
      <p v-else class="lc-status">{{ tr('当前严格筛选下暂无完全重合的古案，可取消部分勾选项扩大匹配范围。', 'No exact matches with current filters; relax one or more checkboxes.') }}</p>

      <div v-if="scoredCases.length > visibleLimit" class="lc-more">
        <button type="button" class="xt-btn" @click="visibleLimit += 10">
          {{ tr(`再展开 10 则（剩余 ${scoredCases.length - visibleLimit} 则）`, `Show 10 More (${scoredCases.length - visibleLimit} left)`) }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.lc-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.72rem;
}

.lc-status {
  margin: 0;
  font-size: 0.8rem;
  color: var(--sl-color-gray-3);
}

.lc-status.is-err {
  color: var(--xx-seal);
}

.lc-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem 0.8rem;
}

.lc-head strong {
  font-family: var(--font-serif);
  font-size: 0.94rem;
  color: var(--sl-color-white);
  margin-right: 0.55rem;
}

.lc-sub {
  font-size: 0.76rem;
  color: var(--sl-color-gray-3);
}

.lc-badge {
  padding: 0.14rem 0.5rem;
  border-radius: 999px;
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
  font-size: 0.72rem;
  font-weight: 700;
}

.lc-kejing-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 0.55rem;
}

.lc-kj-card,
.lc-case-card {
  padding: 0.66rem 0.82rem;
  border-radius: 0.58rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.lc-kj-card {
  border-left: 3px solid var(--xx-gold);
}

.lc-card-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.6rem;
}

.lc-tag {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--xx-gold);
}

.lc-c-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
}

.lc-c-title strong {
  font-family: var(--font-serif);
  font-size: 0.9rem;
  color: var(--sl-color-white);
}

.lc-book-tag {
  font-size: 0.72rem;
  color: var(--sl-color-gray-3);
}

.lc-hit-pill {
  padding: 0.06rem 0.38rem;
  border-radius: 999px;
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
  font-size: 0.68rem;
  font-weight: 700;
}

.lc-src {
  font-size: 0.73rem;
  color: var(--xx-seal);
  text-decoration: none;
  white-space: nowrap;
}

.lc-src:hover {
  text-decoration: underline;
}

.lc-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.48rem 0.85rem;
  padding: 0.5rem 0.72rem;
  border-radius: 0.52rem;
  background: var(--xx-surface-soft);
  font-size: 0.78rem;
}

.lc-check {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  cursor: pointer;
  color: var(--sl-color-gray-1);
}

.lc-book-sel {
  margin-left: auto;
  width: auto;
  min-width: 9.5rem;
  height: 2rem;
  font-size: 0.77rem;
}

.lc-cases {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.lc-c-meta {
  margin: 0.22rem 0 0;
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
}

.lc-quote {
  margin: 0.24rem 0 0;
  font-family: var(--font-serif);
  font-size: 0.81rem;
  line-height: 1.62;
  color: var(--sl-color-gray-1);
}

.lc-more {
  display: flex;
  justify-content: center;
}

@media (max-width: 640px) {
  .lc-book-sel {
    margin-left: 0;
    width: 100%;
  }
}
</style>
