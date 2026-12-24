<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

interface ClassicalCase {
  y: string;
  m: string;
  d: string;
  h: string;
  book: string;
  ch: string;
  href: string;
  lbl: string;
  ex: string;
}

interface RishiEntry {
  chapter: string;
  href: string;
  intro: string;
  text: string;
}

interface QiongtongEntry {
  chapter: string;
  href: string;
  text: string;
}

interface MatchedCase {
  item: ClassicalCase;
  hitY: boolean;
  hitM: boolean;
  hitD: boolean;
  hitH: boolean;
  hitCount: number;
  score: number;
  hitLabels: string[];
}

const props = defineProps<{
  yearGz: string;
  monthGz: string;
  dayGz: string;
  hourGz: string;
  compact?: boolean;
}>();

const emit = defineEmits<{
  (e: 'open-full'): void;
  (e: 'apply-pillars', pillars: { y: string; m: string; d: string; h: string; label?: string }): void;
}>();

const loading = ref(true);
const loadErr = ref('');
const allCases = ref<ClassicalCase[]>([]);
const rishiMap = ref<Record<string, RishiEntry>>({});
const qiongtongMap = ref<Record<string, QiongtongEntry>>({});

// Pillar filter toggles (empty = show all cases with >=1 matching pillar, sorted by match score)
const reqY = ref(false);
const reqM = ref(false);
const reqD = ref(false);
const reqH = ref(false);
const visibleLimit = ref(12);

const hasRequiredFilter = computed(() => reqY.value || reqM.value || reqD.value || reqH.value);

const currentRishi = computed<RishiEntry | null>(() => {
  if (!props.dayGz || !props.hourGz) return null;
  return rishiMap.value[`${props.dayGz}-${props.hourGz}`] || null;
});

const currentQiongtong = computed<QiongtongEntry | null>(() => {
  if (!props.dayGz || !props.monthGz) return null;
  const dayStem = props.dayGz[0];
  const monthBranch = props.monthGz[1];
  return qiongtongMap.value[`${dayStem}-${monthBranch}`] || null;
});

const allScoredMatches = computed<MatchedCase[]>(() => {
  const out: MatchedCase[] = [];
  for (const item of allCases.value) {
    const hitY = item.y === props.yearGz;
    const hitM = item.m === props.monthGz;
    const hitD = item.d === props.dayGz;
    const hitH = item.h === props.hourGz;
    const hitCount = (hitY ? 1 : 0) + (hitM ? 1 : 0) + (hitD ? 1 : 0) + (hitH ? 1 : 0);
    if (hitCount === 0) continue;
    // Weight day & month slightly higher in classical Bazi comparison (日主 + 月令 + 时柱 > 年柱)
    const score =
      hitCount * 100 + (hitD ? 30 : 0) + (hitM ? 22 : 0) + (hitH ? 18 : 0) + (hitY ? 10 : 0);
    const hitLabels: string[] = [];
    if (hitY) hitLabels.push('年柱同');
    if (hitM) hitLabels.push('月柱同');
    if (hitD) hitLabels.push('日柱同');
    if (hitH) hitLabels.push('时柱同');
    out.push({ item, hitY, hitM, hitD, hitH, hitCount, score, hitLabels });
  }
  out.sort((a, b) => b.score - a.score);
  return out;
});

const matchStats = computed(() => {
  let exact4 = 0;
  let three = 0;
  let two = 0;
  let one = 0;
  for (const m of allScoredMatches.value) {
    if (m.hitCount === 4) exact4++;
    else if (m.hitCount === 3) three++;
    else if (m.hitCount === 2) two++;
    else one++;
  }
  return { exact4, three, two, one, total: allScoredMatches.value.length };
});

const filteredMatches = computed<MatchedCase[]>(() => {
  if (!hasRequiredFilter.value) return allScoredMatches.value;
  return allScoredMatches.value.filter(
    (m) =>
      (!reqY.value || m.hitY) &&
      (!reqM.value || m.hitM) &&
      (!reqD.value || m.hitD) &&
      (!reqH.value || m.hitH),
  );
});

const displayedMatches = computed<MatchedCase[]>(() => {
  const limit = props.compact ? 4 : visibleLimit.value;
  return filteredMatches.value.slice(0, limit);
});

function clearFilters() {
  reqY.value = false;
  reqM.value = false;
  reqD.value = false;
  reqH.value = false;
  visibleLimit.value = 12;
}

function applyPreset(preset: 'all' | 'all4' | 'dh' | 'md' | 'd' | 'h' | 'm' | 'y') {
  reqY.value = preset === 'all4' || preset === 'y';
  reqM.value = preset === 'all4' || preset === 'md' || preset === 'm';
  reqD.value = preset === 'all4' || preset === 'dh' || preset === 'md' || preset === 'd';
  reqH.value = preset === 'all4' || preset === 'dh' || preset === 'h';
  visibleLimit.value = 12;
}

const activeFilterSummary = computed(() => {
  const parts: string[] = [];
  if (reqY.value) parts.push(`年柱 ${props.yearGz}`);
  if (reqM.value) parts.push(`月柱 ${props.monthGz}`);
  if (reqD.value) parts.push(`日柱 ${props.dayGz}`);
  if (reqH.value) parts.push(`时柱 ${props.hourGz}`);
  return parts.join(' + ');
});

onMounted(async () => {
  try {
    const [casesRes, rishiRes, qtRes] = await Promise.all([
      fetch('/data/classical-cases.json'),
      fetch('/data/rishi-sanming.json'),
      fetch('/data/qiongtong-yueling.json'),
    ]);
    if (!casesRes.ok || !rishiRes.ok || !qtRes.ok) {
      throw new Error('数据加载失败');
    }
    allCases.value = (await casesRes.json()) as ClassicalCase[];
    rishiMap.value = (await rishiRes.json()) as Record<string, RishiEntry>;
    qiongtongMap.value = (await qtRes.json()) as Record<string, QiongtongEntry>;
  } catch {
    loadErr.value = '古籍案例索引加载失败，请刷新重试。';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <section class="pb-card pb-card-pad pb-classic-section" aria-label="古籍同柱案例与日时断参考">
    <div class="pb-classic-head">
      <div>
        <h2 class="pb-classic-title">
          古籍四柱比对与日时断
          <span v-if="!loading && allCases.length" class="pb-classic-count">
            已检索 {{ allCases.length }} 则四柱古例
          </span>
        </h2>
        <p class="pb-classic-sub">
          按当前命盘
          <strong>{{ yearGz }} · {{ monthGz }} · {{ dayGz }} · {{ hourGz }}</strong>
          逐柱检索《三命通会》《子平真诠》《滴天髓》《穷通宝鉴》《神峰通考》《千里命稿》等原典
        </p>
      </div>
      <div class="pb-classic-head-right">
        <span v-if="matchStats.exact4 > 0" class="pb-match-stat is-exact">四柱全同 {{ matchStats.exact4 }} 例</span>
        <span v-if="matchStats.three > 0" class="pb-match-stat is-high">三柱同 {{ matchStats.three }} 例</span>
        <span v-if="matchStats.two > 0" class="pb-match-stat is-mid">两柱同 {{ matchStats.two }} 例</span>
        <span v-if="matchStats.one > 0" class="pb-match-stat">单柱同 {{ matchStats.one }} 例</span>
        <button v-if="compact" type="button" class="pb-hint-pill" @click="emit('open-full')">
          完整筛选 ({{ matchStats.total }}) →
        </button>
      </div>
    </div>

    <p v-if="loading" class="pb-empty" style="margin:0.8rem 0">正在比对古籍库中的四柱原例与日时断语…</p>
    <p v-else-if="loadErr" class="pb-error">{{ loadErr }}</p>

    <template v-else>
      <!-- Exact Pillar Readings: 三命通会 日柱+时柱断 & 穷通宝鉴 日干+月令 -->
      <div v-if="currentRishi || currentQiongtong" class="pb-exact-readings">
        <div v-if="currentRishi" class="pb-reading-box">
          <div class="pb-reading-head">
            <div class="pb-reading-badges">
              <span class="pb-reading-tag is-seal">日柱 + 时柱精准匹配</span>
              <span class="pb-reading-pillar">{{ dayGz }}日 {{ hourGz }}时</span>
            </div>
            <a
              class="pb-ref-quote-link"
              :href="currentRishi.href"
              target="_blank"
              rel="noopener noreferrer"
            >
              《三命通会》全文 ↗
            </a>
          </div>
          <div class="pb-reading-source">《三命通会》· {{ currentRishi.chapter }}</div>
          <p class="pb-reading-text">{{ currentRishi.text }}</p>
        </div>

        <div v-if="currentQiongtong" class="pb-reading-box">
          <div class="pb-reading-head">
            <div class="pb-reading-badges">
              <span class="pb-reading-tag is-navy">日干 + 月令调候</span>
              <span class="pb-reading-pillar">{{ dayGz[0] }}日 · {{ monthGz[1] }}月</span>
            </div>
            <a
              class="pb-ref-quote-link"
              :href="currentQiongtong.href"
              target="_blank"
              rel="noopener noreferrer"
            >
              《穷通宝鉴》全文 ↗
            </a>
          </div>
          <div class="pb-reading-source">《穷通宝鉴》· {{ currentQiongtong.chapter }}</div>
          <p class="pb-reading-text">{{ currentQiongtong.text }}</p>
        </div>
      </div>

      <!-- Interactive Pillar Filter Bar -->
      <div class="pb-pillar-filter-bar">
        <div class="pb-pillar-toggles" role="group" aria-label="按年/月/日/时柱筛选古籍案例">
          <span class="pb-pf-label">按柱必含：</span>
          <button
            type="button"
            class="pb-pillar-chip"
            :class="{ 'is-active': reqY }"
            @click="reqY = !reqY"
          >
            年柱 <b>{{ yearGz }}</b>
          </button>
          <button
            type="button"
            class="pb-pillar-chip"
            :class="{ 'is-active': reqM }"
            @click="reqM = !reqM"
          >
            月柱 <b>{{ monthGz }}</b>
          </button>
          <button
            type="button"
            class="pb-pillar-chip"
            :class="{ 'is-active': reqD }"
            @click="reqD = !reqD"
          >
            日柱 <b>{{ dayGz }}</b>
          </button>
          <button
            type="button"
            class="pb-pillar-chip"
            :class="{ 'is-active': reqH }"
            @click="reqH = !reqH"
          >
            时柱 <b>{{ hourGz }}</b>
          </button>
        </div>

        <div class="pb-pillar-presets">
          <button type="button" class="pb-preset-btn" :class="{ 'is-active': !hasRequiredFilter }" @click="applyPreset('all')">全部相似</button>
          <button type="button" class="pb-preset-btn" :class="{ 'is-active': reqY && reqM && reqD && reqH }" @click="applyPreset('all4')">四柱全同</button>
          <button type="button" class="pb-preset-btn" :class="{ 'is-active': !reqY && !reqM && reqD && reqH }" @click="applyPreset('dh')">同日+时</button>
          <button type="button" class="pb-preset-btn" :class="{ 'is-active': !reqY && reqM && reqD && !reqH }" @click="applyPreset('md')">同月+日</button>
        </div>
      </div>

      <!-- Matched Classical 4-Pillar Cases Grid -->
      <div v-if="displayedMatches.length > 0" class="pb-case-grid">
        <article
          v-for="(m, idx) in displayedMatches"
          :key="`${m.item.y}-${m.item.m}-${m.item.d}-${m.item.h}-${m.item.book}-${idx}`"
          class="pb-classic-card"
          :class="{ 'is-top-hit': m.hitCount >= 2 }"
        >
          <div class="pb-cc-top">
            <div class="pb-cc-badges">
              <span
                class="pb-cc-tier"
                :class="m.hitCount >= 3 ? 'is-exact' : m.hitCount === 2 ? 'is-mid' : 'is-one'"
              >
                {{ m.hitCount === 4 ? '四柱全同' : m.hitCount === 3 ? '三柱同' : m.hitCount === 2 ? '两柱同' : '单柱同' }}
              </span>
              <span v-for="hl in m.hitLabels" :key="hl" class="pb-cc-hit-tag">{{ hl }}</span>
              <span v-if="m.item.lbl" class="pb-cc-person">{{ m.item.lbl }}</span>
            </div>
            <span class="pb-cc-book">《{{ m.item.book }}》· {{ m.item.ch }}</span>
          </div>

          <div class="pb-cc-pillars" aria-label="古例四柱">
            <span class="pb-cc-gz" :class="{ 'is-match': m.hitY }">
              <small>年</small>{{ m.item.y }}
            </span>
            <span class="pb-cc-gz" :class="{ 'is-match': m.hitM }">
              <small>月</small>{{ m.item.m }}
            </span>
            <span class="pb-cc-gz" :class="{ 'is-match': m.hitD }">
              <small>日</small>{{ m.item.d }}
            </span>
            <span class="pb-cc-gz" :class="{ 'is-match': m.hitH }">
              <small>时</small>{{ m.item.h }}
            </span>
          </div>

          <p class="pb-cc-excerpt">{{ m.item.ex }}</p>

          <div class="pb-cc-foot">
            <button
              type="button"
              class="pb-cc-action"
              title="将此古籍命例的四柱载入当前排盘工作台"
              @click="emit('apply-pillars', { y: m.item.y, m: m.item.m, d: m.item.d, h: m.item.h, label: m.item.lbl || `《${m.item.book}》古例` })"
            >
              排此古例
            </button>
            <a
              class="pb-ref-quote-link"
              :href="m.item.href"
              target="_blank"
              rel="noopener noreferrer"
            >
              阅读原文 ↗
            </a>
          </div>
        </article>
      </div>

      <div v-else class="pb-cc-empty">
        <p v-if="hasRequiredFilter">
          已收录的 {{ allCases.length }} 则古籍四柱原例中，暂未见同时满足
          <strong>{{ activeFilterSummary }}</strong>
          的完全一致命造（全空间共 518,400 种四柱组合）。
        </p>
        <p v-else>
          当前四柱暂未在 {{ allCases.length }} 则古籍原例中找到同柱案例，可直接参考上方《三命通会》日时断与《穷通宝鉴》月令调候。
        </p>
        <button v-if="hasRequiredFilter" type="button" class="pb-hint-pill" @click="clearFilters">
          切回全部相似案例（{{ matchStats.total }} 例）
        </button>
      </div>

      <div v-if="!compact && filteredMatches.length > visibleLimit" class="pb-cc-more">
        <button type="button" class="pb-btn" @click="visibleLimit += 12">
          加载更多古籍案例（剩余 {{ filteredMatches.length - visibleLimit }} 例）
        </button>
      </div>
      <div v-else-if="compact && filteredMatches.length > 4" class="pb-cc-more">
        <button type="button" class="pb-btn" @click="emit('open-full')">
          查看全部 {{ filteredMatches.length }} 则古籍匹配案例 →
        </button>
      </div>
    </template>
  </section>
</template>
