<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { fmtGz, useUiLang } from '../lib/i18n';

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

interface PillarClassicsPayload {
  sanmingYueHref: string;
  sanmingYue: Record<string, string>;
  baziYueling: Record<string, { chapter: string; href: string; text: string }>;
  nayin60Href: string;
  nayin60: Record<string, string>;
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

const { isEn, tr } = useUiLang();

const loading = ref(true);
const loadErr = ref('');
const allCases = ref<ClassicalCase[]>([]);
const rishiMap = ref<Record<string, RishiEntry>>({});
const qiongtongMap = ref<Record<string, QiongtongEntry>>({});
const pillarClassics = ref<PillarClassicsPayload | null>(null);
const showAllReadingsInCompact = ref(false);

const reqY = ref(false);
const reqM = ref(false);
const reqD = ref(false);
const reqH = ref(false);
const selectedBook = ref('');
const showArchiveStats = ref(false);
const visibleLimit = ref(12);

const CLASSIC_LINKS: Array<{ label: string; labelEn: string; href: string; countHint?: string }> = [
  { label: '《滴天髓阐微》', labelEn: 'Di Tian Sui', href: '/docs/滴天髓阐微/', countHint: '501' },
  { label: '《神峰通考》', labelEn: 'Shenfeng Tongkao', href: '/docs/神锋通考/', countHint: '289' },
  { label: '《千里命稿》', labelEn: 'Qianli Minggao', href: '/docs/千里名稿/', countHint: '143' },
  { label: '《三命通会》', labelEn: 'Sanming Tonghui', href: '/docs/三命通会/', countHint: '119' },
  { label: '《五行精纪》', labelEn: 'Wuxing Jingji', href: '/docs/五行精纪/', countHint: '105' },
  { label: '《子平真诠》', labelEn: 'Ziping Zhenquan', href: '/docs/子平真诠/', countHint: '32' },
  { label: '《渊海子平》', labelEn: 'Yuanhai Ziping', href: '/docs/渊海子平/', countHint: '23' },
  { label: '《盲派命理总编》', labelEn: 'Blind School Compendium', href: '/docs/盲派命理总编/', countHint: '12' },
];

const hasRequiredFilter = computed(() => reqY.value || reqM.value || reqD.value || reqH.value);
const hasAnyFilter = computed(() => hasRequiredFilter.value || !!selectedBook.value);

const bookStats = computed(() => {
  const counts = new Map<string, number>();
  for (const item of allCases.value) {
    counts.set(item.book, (counts.get(item.book) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([book, count]) => ({ book, count }))
    .sort((a, b) => b.count - a.count);
});

const currentRishi = computed<RishiEntry | null>(() => {
  if (!props.dayGz || !props.hourGz) return null;
  return rishiMap.value[`${props.dayGz}-${props.hourGz}`] || null;
});

const currentQiongtong = computed<QiongtongEntry | null>(() => {
  if (!props.dayGz || !props.monthGz) return null;
  return qiongtongMap.value[`${props.dayGz[0]}-${props.monthGz[1]}`] || null;
});

const currentSanmingYue = computed<{ text: string; href: string } | null>(() => {
  if (!props.dayGz || !props.monthGz || !pillarClassics.value) return null;
  const text = pillarClassics.value.sanmingYue[`${props.dayGz[0]}-${props.monthGz[1]}`];
  if (!text) return null;
  return { text, href: pillarClassics.value.sanmingYueHref };
});

const currentBaziYueling = computed<{ chapter: string; href: string; text: string } | null>(() => {
  if (!props.dayGz || !props.monthGz || !pillarClassics.value) return null;
  return pillarClassics.value.baziYueling[`${props.dayGz[0]}-${props.monthGz[1]}`] || null;
});

const extraReadingsCount = computed(
  () => (currentSanmingYue.value ? 1 : 0) + (currentBaziYueling.value ? 1 : 0),
);

const showExtraReadings = computed(() => !props.compact || showAllReadingsInCompact.value);

const allScoredMatches = computed<MatchedCase[]>(() => {
  const out: MatchedCase[] = [];
  for (const item of allCases.value) {
    const hitY = item.y === props.yearGz;
    const hitM = item.m === props.monthGz;
    const hitD = item.d === props.dayGz;
    const hitH = item.h === props.hourGz;
    const hitCount = (hitY ? 1 : 0) + (hitM ? 1 : 0) + (hitD ? 1 : 0) + (hitH ? 1 : 0);
    // 严格保持两柱及以上相同，过滤单柱偶合
    if (hitCount < 2) continue;
    const score =
      hitCount * 100 + (hitD ? 30 : 0) + (hitM ? 22 : 0) + (hitH ? 18 : 0) + (hitY ? 10 : 0);
    const hitLabels: string[] = [];
    if (hitY) hitLabels.push(tr('年柱同', 'Year'));
    if (hitM) hitLabels.push(tr('月柱同', 'Month'));
    if (hitD) hitLabels.push(tr('日柱同', 'Day'));
    if (hitH) hitLabels.push(tr('时柱同', 'Hour'));
    out.push({ item, hitY, hitM, hitD, hitH, hitCount, score, hitLabels });
  }
  out.sort((a, b) => b.score - a.score);
  return out;
});

const matchStats = computed(() => {
  let exact4 = 0;
  let three = 0;
  let two = 0;
  for (const m of allScoredMatches.value) {
    if (m.hitCount === 4) exact4++;
    else if (m.hitCount === 3) three++;
    else two++;
  }
  return { exact4, three, two, total: allScoredMatches.value.length };
});

const pillarFilteredMatches = computed<MatchedCase[]>(() => {
  if (!hasRequiredFilter.value) return allScoredMatches.value;
  return allScoredMatches.value.filter(
    (m) =>
      (!reqY.value || m.hitY) &&
      (!reqM.value || m.hitM) &&
      (!reqD.value || m.hitD) &&
      (!reqH.value || m.hitH),
  );
});

const matchedBookChips = computed(() => {
  const counts = new Map<string, number>();
  for (const m of pillarFilteredMatches.value) {
    counts.set(m.item.book, (counts.get(m.item.book) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([book, count]) => ({ book, count }))
    .sort((a, b) => b.count - a.count);
});

const filteredMatches = computed<MatchedCase[]>(() => {
  if (!selectedBook.value) return pillarFilteredMatches.value;
  return pillarFilteredMatches.value.filter((m) => m.item.book === selectedBook.value);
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
  selectedBook.value = '';
  visibleLimit.value = 12;
}

function applyPreset(preset: 'all' | 'all4' | 'dh' | 'md' | 'd' | 'h' | 'm' | 'y') {
  reqY.value = preset === 'all4' || preset === 'y';
  reqM.value = preset === 'all4' || preset === 'md' || preset === 'm';
  reqD.value = preset === 'all4' || preset === 'dh' || preset === 'md' || preset === 'd';
  reqH.value = preset === 'all4' || preset === 'dh' || preset === 'h';
  selectedBook.value = '';
  visibleLimit.value = 12;
}

const activeFilterSummary = computed(() => {
  const parts: string[] = [];
  if (reqY.value) parts.push(`${tr('年柱', 'Year')} ${props.yearGz}`);
  if (reqM.value) parts.push(`${tr('月柱', 'Month')} ${props.monthGz}`);
  if (reqD.value) parts.push(`${tr('日柱', 'Day')} ${props.dayGz}`);
  if (reqH.value) parts.push(`${tr('时柱', 'Hour')} ${props.hourGz}`);
  if (selectedBook.value) parts.push(`《${selectedBook.value}》`);
  return parts.join(' + ');
});

onMounted(async () => {
  try {
    const [casesRes, rishiRes, qtRes, pcRes] = await Promise.all([
      fetch('/data/classical-cases.json'),
      fetch('/data/rishi-sanming.json'),
      fetch('/data/qiongtong-yueling.json'),
      fetch('/data/pillar-classics.json'),
    ]);
    if (!casesRes.ok || !rishiRes.ok || !qtRes.ok) {
      throw new Error('data fetch failed');
    }
    allCases.value = (await casesRes.json()) as ClassicalCase[];
    rishiMap.value = (await rishiRes.json()) as Record<string, RishiEntry>;
    qiongtongMap.value = (await qtRes.json()) as Record<string, QiongtongEntry>;
    if (pcRes.ok) {
      pillarClassics.value = (await pcRes.json()) as PillarClassicsPayload;
    }
  } catch {
    loadErr.value = tr(
      '古籍案例索引加载失败，请刷新重试。',
      'Failed to load classical case index. Please refresh and retry.',
    );
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <section class="pb-card pb-card-pad pb-classic-section" :aria-label="tr('古籍同柱案例与原典断语参考', 'Classical chart matches and source readings')">
    <div class="pb-classic-head">
      <div>
        <h2 class="pb-classic-title">
          {{ tr('古籍四柱比对与原典断语', 'Classical Cases & Source Readings') }}
          <span v-if="!loading && allCases.length" class="pb-classic-count">
            {{ isEn ? `${allCases.length} verified charts · ${bookStats.length} books (2+ pillars)` : `${allCases.length} 则古例 · ${bookStats.length} 部典籍（历法校验 · 两柱及以上）` }}
          </span>
        </h2>
        <p class="pb-classic-sub">
          <template v-if="isEn">
            Matching <strong>{{ fmtGz(yearGz, true) }} · {{ fmtGz(monthGz, true) }} · {{ fmtGz(dayGz, true) }} · {{ fmtGz(hourGz, true) }}</strong>
            against classical Day-Hour judgments, Monthly Command essays, and historical charts sharing <strong>2+ pillars</strong>. Excerpts remain in original Chinese (ZH).
          </template>
          <template v-else>
            按当前命盘
            <strong>{{ yearGz }} · {{ monthGz }} · {{ dayGz }} · {{ hourGz }}</strong>
            自动检索日时断语、月令专论，并筛选<strong>两柱及以上相同</strong>的古籍四柱原例
          </template>
        </p>
      </div>
      <div class="pb-classic-head-right">
        <span v-if="matchStats.exact4 > 0" class="pb-match-stat is-exact">{{ isEn ? `4/4 Match: ${matchStats.exact4}` : `四柱全同 ${matchStats.exact4} 例` }}</span>
        <span v-if="matchStats.three > 0" class="pb-match-stat is-high">{{ isEn ? `3/4 Match: ${matchStats.three}` : `三柱同 ${matchStats.three} 例` }}</span>
        <span v-if="matchStats.two > 0" class="pb-match-stat is-mid">{{ isEn ? `2/4 Match: ${matchStats.two}` : `两柱同 ${matchStats.two} 例` }}</span>
        <span v-if="!loading && matchStats.total === 0" class="pb-match-stat">{{ tr('两柱及以上 0 例', '0 matches (2+ pillars)') }}</span>
        <button v-if="compact" type="button" class="pb-hint-pill" @click="emit('open-full')">
          {{ isEn ? `Full Filter (${matchStats.total}) →` : `完整筛选 (${matchStats.total}) →` }}
        </button>
      </div>
    </div>

    <p v-if="loading" class="pb-empty" style="margin:0.8rem 0">{{ tr('正在比对古籍库中的四柱原例与原典断语…', 'Matching classical cases and original readings…') }}</p>
    <p v-else-if="loadErr" class="pb-error">{{ loadErr }}</p>

    <template v-else>
      <!-- Exact Pillar Readings: 4 Classical Sources -->
      <div
        v-if="currentRishi || currentQiongtong || currentSanmingYue || currentBaziYueling"
        class="pb-exact-readings"
      >
        <div v-if="currentRishi" class="pb-reading-box">
          <div class="pb-reading-head">
            <div class="pb-reading-badges">
              <span class="pb-reading-tag is-seal">{{ tr('日柱 + 时柱断', 'Day + Hour (ZH)') }}</span>
              <span class="pb-reading-pillar">{{ isEn ? `${dayGz} / ${hourGz}` : `${dayGz}日 ${hourGz}时` }}</span>
            </div>
            <a
              class="pb-ref-quote-link"
              :href="currentRishi.href"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ tr('《三命通会》全文 ↗', 'Sanming Tonghui (ZH) ↗') }}
            </a>
          </div>
          <div class="pb-reading-source">《三命通会》· {{ currentRishi.chapter }}</div>
          <p class="pb-reading-text">{{ currentRishi.text }}</p>
        </div>

        <div v-if="currentQiongtong" class="pb-reading-box">
          <div class="pb-reading-head">
            <div class="pb-reading-badges">
              <span class="pb-reading-tag is-navy">{{ tr('日干 + 月令调候', 'Climate Balance (ZH)') }}</span>
              <span class="pb-reading-pillar">{{ isEn ? `${dayGz[0]} · ${monthGz[1]}` : `${dayGz[0]}日 · ${monthGz[1]}月` }}</span>
            </div>
            <a
              class="pb-ref-quote-link"
              :href="currentQiongtong.href"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ tr('《穷通宝鉴》全文 ↗', 'Qiongtong Baojian (ZH) ↗') }}
            </a>
          </div>
          <div class="pb-reading-source">《穷通宝鉴》· {{ currentQiongtong.chapter }}</div>
          <p class="pb-reading-text">{{ currentQiongtong.text }}</p>
        </div>

        <div v-if="showExtraReadings && currentSanmingYue" class="pb-reading-box">
          <div class="pb-reading-head">
            <div class="pb-reading-badges">
              <span class="pb-reading-tag is-gold">{{ tr('月支得日干吉凶', 'Month Branch (ZH)') }}</span>
              <span class="pb-reading-pillar">{{ isEn ? `${monthGz[1]} · ${dayGz[0]}` : `${monthGz[1]}月 · ${dayGz[0]}日` }}</span>
            </div>
            <a
              class="pb-ref-quote-link"
              :href="currentSanmingYue.href"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ tr('《三命通会·卷四》↗', 'Sanming Vol. 4 (ZH) ↗') }}
            </a>
          </div>
          <div class="pb-reading-source">《三命通会 · 卷四 · 论十二月支得日干吉凶》</div>
          <p class="pb-reading-text">{{ currentSanmingYue.text }}</p>
        </div>

        <div v-if="showExtraReadings && currentBaziYueling" class="pb-reading-box">
          <div class="pb-reading-head">
            <div class="pb-reading-badges">
              <span class="pb-reading-tag is-jade">{{ tr('月令日干专论', 'Monthly Command (ZH)') }}</span>
              <span class="pb-reading-pillar">{{ isEn ? `${dayGz[0]} in ${monthGz[1]}` : `${dayGz[0]}日生${monthGz[1]}月` }}</span>
            </div>
            <a
              class="pb-ref-quote-link"
              :href="currentBaziYueling.href"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ tr('《八字月令》全文 ↗', 'Bazi Yueling (ZH) ↗') }}
            </a>
          </div>
          <div class="pb-reading-source">《八字月令》· {{ currentBaziYueling.chapter }}</div>
          <p class="pb-reading-text">{{ currentBaziYueling.text }}</p>
        </div>
      </div>

      <div v-if="compact && extraReadingsCount > 0" class="pb-reading-expand-row">
        <button
          type="button"
          class="pb-hint-pill"
          @click="showAllReadingsInCompact = !showAllReadingsInCompact"
        >
          {{
            showAllReadingsInCompact
              ? tr('收起月令补充原典 ↑', 'Hide Extra Monthly Classics ↑')
              : isEn
                ? `Show ${extraReadingsCount} More Monthly Readings (ZH) ↓`
                : `展开其余 ${extraReadingsCount} 部月令原典（《三命通会·卷四》《八字月令》）↓`
          }}
        </button>
      </div>

      <!-- Cross-book quick links & archive breakdown (hidden in compact teaser) -->
      <div v-if="!compact" class="pb-classic-library-bar">
        <span class="pb-classic-lib-lbl">{{ tr('其余原典直达：', 'More classics:') }}</span>
        <a
          v-for="cl in CLASSIC_LINKS"
          :key="cl.href"
          class="pb-classic-lib-link"
          :href="cl.href"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ isEn ? cl.labelEn : cl.label }}<small v-if="cl.countHint">{{ cl.countHint }}</small> ↗
        </a>
        <button
          type="button"
          class="pb-hint-pill"
          @click="showArchiveStats = !showArchiveStats"
        >
          {{
            showArchiveStats
              ? tr('收起全部典籍分布 ↑', 'Hide Breakdown ↑')
              : tr(`典籍分布（${bookStats.length} 部）↓`, `${bookStats.length} Books ↓`)
          }}
        </button>
      </div>
      <div v-if="!compact && showArchiveStats" class="pb-archive-stats">
        <span v-for="bs in bookStats" :key="bs.book" class="pb-archive-chip">
          《{{ bs.book }}》<b>{{ bs.count }}</b>
        </span>
      </div>

      <!-- Interactive Pillar Filter Bar -->
      <div class="pb-pillar-filter-bar">
        <div class="pb-pillar-toggles" role="group" :aria-label="tr('按年/月/日/时柱筛选古籍案例', 'Filter classical cases by pillar')">
          <span class="pb-pf-label">{{ tr('按柱必含：', 'Must match:') }}</span>
          <button
            type="button"
            class="pb-pillar-chip"
            :class="{ 'is-active': reqY }"
            @click="reqY = !reqY"
          >
            {{ tr('年柱', 'Year') }} <b>{{ yearGz }}</b>
          </button>
          <button
            type="button"
            class="pb-pillar-chip"
            :class="{ 'is-active': reqM }"
            @click="reqM = !reqM"
          >
            {{ tr('月柱', 'Month') }} <b>{{ monthGz }}</b>
          </button>
          <button
            type="button"
            class="pb-pillar-chip"
            :class="{ 'is-active': reqD }"
            @click="reqD = !reqD"
          >
            {{ tr('日柱', 'Day') }} <b>{{ dayGz }}</b>
          </button>
          <button
            type="button"
            class="pb-pillar-chip"
            :class="{ 'is-active': reqH }"
            @click="reqH = !reqH"
          >
            {{ tr('时柱', 'Hour') }} <b>{{ hourGz }}</b>
          </button>
        </div>

        <div class="pb-pillar-presets">
          <button type="button" class="pb-preset-btn" :class="{ 'is-active': !hasAnyFilter }" @click="applyPreset('all')">{{ tr('两柱及以上', '2+ Pillars') }}</button>
          <button type="button" class="pb-preset-btn" :class="{ 'is-active': reqY && reqM && reqD && reqH }" @click="applyPreset('all4')">{{ tr('四柱全同', 'All 4') }}</button>
          <button type="button" class="pb-preset-btn" :class="{ 'is-active': !reqY && !reqM && reqD && reqH }" @click="applyPreset('dh')">{{ tr('同日+时', 'Day+Hour') }}</button>
          <button type="button" class="pb-preset-btn" :class="{ 'is-active': !reqY && reqM && reqD && !reqH }" @click="applyPreset('md')">{{ tr('同月+日', 'Mo+Day') }}</button>
        </div>
      </div>

      <!-- Book-source filter bar for current 2+ pillar match set -->
      <div v-if="!compact && matchedBookChips.length > 1" class="pb-book-filter-bar" role="group" :aria-label="tr('按典籍来源筛选命中案例', 'Filter matched cases by classic source')">
        <span class="pb-pf-label">{{ tr('按典籍：', 'Source:') }}</span>
        <button
          type="button"
          class="pb-book-chip"
          :class="{ 'is-active': !selectedBook }"
          @click="selectedBook = ''; visibleLimit = 12"
        >
          {{ tr('全部典籍', 'All Books') }} <small>({{ pillarFilteredMatches.length }})</small>
        </button>
        <button
          v-for="bc in matchedBookChips"
          :key="bc.book"
          type="button"
          class="pb-book-chip"
          :class="{ 'is-active': selectedBook === bc.book }"
          @click="selectedBook = selectedBook === bc.book ? '' : bc.book; visibleLimit = 12"
        >
          《{{ bc.book }}》<small>({{ bc.count }})</small>
        </button>
      </div>

      <!-- Matched Classical 4-Pillar Cases Grid -->
      <div v-if="displayedMatches.length > 0" class="pb-case-grid">
        <article
          v-for="(m, idx) in displayedMatches"
          :key="`${m.item.y}-${m.item.m}-${m.item.d}-${m.item.h}-${m.item.book}-${idx}`"
          class="pb-classic-card is-top-hit"
        >
          <div class="pb-cc-top">
            <div class="pb-cc-badges">
              <span
                class="pb-cc-tier"
                :class="m.hitCount >= 3 ? 'is-exact' : 'is-mid'"
              >
                {{
                  m.hitCount === 4
                    ? tr('四柱全同', '4/4 Match')
                    : m.hitCount === 3
                      ? tr('三柱同', '3/4 Match')
                      : tr('两柱同', '2/4 Match')
                }}
              </span>
              <span v-for="hl in m.hitLabels" :key="hl" class="pb-cc-hit-tag">{{ hl }}</span>
              <span v-if="m.item.lbl" class="pb-cc-person">{{ m.item.lbl }}</span>
            </div>
            <span class="pb-cc-book">《{{ m.item.book }}》· {{ m.item.ch }}</span>
          </div>

          <div class="pb-cc-pillars" :aria-label="tr('古例四柱', 'Classical case pillars')">
            <span class="pb-cc-gz" :class="{ 'is-match': m.hitY }">
              <small>{{ tr('年', 'Y') }}</small>{{ m.item.y }}
            </span>
            <span class="pb-cc-gz" :class="{ 'is-match': m.hitM }">
              <small>{{ tr('月', 'M') }}</small>{{ m.item.m }}
            </span>
            <span class="pb-cc-gz" :class="{ 'is-match': m.hitD }">
              <small>{{ tr('日', 'D') }}</small>{{ m.item.d }}
            </span>
            <span class="pb-cc-gz" :class="{ 'is-match': m.hitH }">
              <small>{{ tr('时', 'H') }}</small>{{ m.item.h }}
            </span>
          </div>

          <p class="pb-cc-excerpt">{{ m.item.ex }}</p>

          <div class="pb-cc-foot">
            <button
              type="button"
              class="pb-cc-action"
              :title="tr('将此古籍命例的四柱载入当前排盘工作台', 'Load these four pillars into the BaZi chart workspace')"
              @click="emit('apply-pillars', { y: m.item.y, m: m.item.m, d: m.item.d, h: m.item.h, label: m.item.lbl || `《${m.item.book}》${tr('古例', 'case')}` })"
            >
              {{ tr('排此古例', 'Load Chart') }}
            </button>
            <a
              class="pb-ref-quote-link"
              :href="m.item.href"
              target="_blank"
              rel="noopener noreferrer"
              :title="m.item.href.startsWith('http') ? tr('跳转至公版维基文库查看原书全文', 'View public-domain source on Wikisource') : tr('阅读站内原文', 'Read source in library')"
            >
              {{ m.item.href.startsWith('http') ? tr('维基文库 ↗', 'Wikisource ↗') : tr('阅读原文 ↗', 'Source (ZH) ↗') }}
            </a>
          </div>
        </article>
      </div>

      <div v-else class="pb-cc-empty">
        <p v-if="hasAnyFilter">
          <template v-if="isEn">
            Among {{ allCases.length }} indexed classical charts, none share 2+ pillars while matching
            <strong>{{ activeFilterSummary }}</strong>.
          </template>
          <template v-else>
            已收录的 {{ allCases.length }} 则古籍四柱原例中，暂未见同时满足
            <strong>{{ activeFilterSummary }}</strong>
            且两柱及以上相同的命造。
          </template>
        </p>
        <p v-else>
          <template v-if="isEn">
            Among {{ allCases.length }} indexed classical charts, none share <strong>2+ pillars</strong> with this chart (single-pillar coincidences are filtered out). Refer to the classic source readings above.
          </template>
          <template v-else>
            已收录的 {{ allCases.length }} 则古籍四柱原例中，暂未见与当前命盘<strong>两柱及以上相同</strong>的古例（单柱偶合已过滤）。可直接参考上方各部原典链接与日时断语。
          </template>
        </p>
        <button v-if="hasAnyFilter && matchStats.total > 0" type="button" class="pb-hint-pill" @click="clearFilters">
          {{ isEn ? `Show all 2+ pillar matches (${matchStats.total})` : `切回全部两柱及以上古例（${matchStats.total} 例）` }}
        </button>
      </div>

      <div v-if="!compact && filteredMatches.length > visibleLimit" class="pb-cc-more">
        <button type="button" class="pb-btn" @click="visibleLimit += 12">
          {{ isEn ? `Load More Cases (${filteredMatches.length - visibleLimit} left)` : `加载更多古籍案例（剩余 ${filteredMatches.length - visibleLimit} 例）` }}
        </button>
      </div>
      <div v-else-if="compact && filteredMatches.length > 4" class="pb-cc-more">
        <button type="button" class="pb-btn" @click="emit('open-full')">
          {{ isEn ? `View All ${filteredMatches.length} Matched Cases →` : `查看全部 ${filteredMatches.length} 则古籍匹配案例 →` }}
        </button>
      </div>
    </template>
  </section>
</template>
