<script setup lang="ts">
import { computed } from 'vue';
import type { IFunctionalAstrolabe } from '../lib/bazi';
import { buildFengShuiSummary, type WuXingCN } from '../lib/bazi/astro/fengShui';
import { useUiLang } from '../lib/i18n';
import FengShuiHouseMap from './FengShuiHouseMap.vue';

const props = defineProps<{
  chart: IFunctionalAstrolabe;
}>();

const { tr } = useUiLang();
const summary = computed(() => buildFengShuiSummary(props.chart));

function elClass(el: WuXingCN): string {
  if (el === '木') return 'wx-wood';
  if (el === '火') return 'wx-fire';
  if (el === '土') return 'wx-earth';
  if (el === '金') return 'wx-metal';
  return 'wx-water';
}
</script>

<template>
  <section class="pb-card fs-section" :aria-label="tr('八字风水调候与逢凶化吉', 'BaZi Feng Shui & Harmonization')">
    <header class="fs-head">
      <div class="fs-title-group">
        <span class="fs-seal">{{ tr('风水', '宅') }}</span>
        <div>
          <h3 class="fs-title">{{ tr('八字风水调候与逢凶化吉', 'Feng Shui & Environmental Harmonization') }}</h3>
          <p class="fs-sub">
            {{ summary.lichunYear }}{{ tr('年命卦：', ' Kua: ') }}<strong>{{ summary.kuaName }}</strong>（{{ summary.groupLabel }}）
            · {{ tr('喜用参考：', 'Favorable: ') }}<strong>{{ summary.favorableEls.join('、') || tr('中和平衡', 'Balanced') }}</strong>
          </p>
        </div>
      </div>
      <div class="fs-head-links">
        <a class="pb-doc-link" href="/docs/阳宅十书/" target="_self">{{ tr('《阳宅十书》 ↗', 'Yangzhai Shishu (ZH) ↗') }}</a>
        <a class="pb-doc-link" href="/docs/宅经/" target="_self">{{ tr('《宅经》 ↗', 'Zhai Jing (ZH) ↗') }}</a>
      </div>
    </header>

    <div class="fs-overview">
      <p><strong>{{ tr('八宅定位：', 'Eight Mansions (ZH): ') }}</strong>{{ summary.groupMatchNote }}</p>
      <p v-if="summary.bestMatchDirs.length">
        <strong>{{ tr('命卦 × 喜用黄金交集：', 'Best Overlapping Directions: ') }}</strong>
        {{ summary.bestMatchDirs.map((d) => `${d.dirLabel}（${d.star}·${d.element}）`).join('、') }}
      </p>
    </div>

    <!-- 静态 2D / 3D 房屋方位示意图 -->
    <FengShuiHouseMap :summary="summary" />

    <!-- 1. 逢凶化吉实操建议卡（优先给用户最关心的「怎么化解」） -->
    <div class="fs-block-head">
      <h4>{{ tr('本盘「逢凶化吉」环境与生活调和建议', 'Actionable Harmonization Tips') }}</h4>
      <span class="fs-block-sub">{{ tr('由浅入深 · 零法事零套路 · 联动喜用/通关/寒燥/冲穿', 'Practical, low-cost, classical balance') }}</span>
    </div>
    <div class="fs-card-grid">
      <article v-for="card in summary.harmonyCards" :key="card.id" class="fs-card" :class="`is-${card.tone}`">
        <div class="fs-card-top">
          <span class="fs-tag">{{ card.tag }}</span>
          <h5 class="fs-card-title">{{ card.title }}</h5>
        </div>
        <p class="fs-basis">{{ card.basis }}</p>
        <ul class="fs-actions">
          <li v-for="(act, idx) in card.actions" :key="idx">{{ act }}</li>
        </ul>
        <p class="fs-avoid"><strong>{{ tr('避忌：', 'Avoid: ') }}</strong>{{ card.avoid }}</p>
        <div v-if="card.docHref" class="fs-card-foot">
          <a class="fs-src-link" :href="card.docHref" target="_self">{{ card.docTitle }} ↗</a>
        </div>
      </article>
    </div>

    <!-- 2. 八宅命卦八方位吉凶速查 -->
    <details class="xt-disclosure" open style="margin-top:0.9rem">
      <summary>{{ tr(`八宅命卦八方位吉凶（${summary.kuaName} · ${summary.groupLabel}）`, `Eight-Mansion Directions (${summary.kuaName})`) }}</summary>
      <div class="xt-disclosure-body">
        <div class="fs-dir-grid">
          <article
            v-for="d in summary.directions"
            :key="d.dir"
            class="fs-dir-card"
            :class="[d.isAuspicious ? 'is-ausp' : 'is-caut', { 'is-golden': d.isAuspicious && d.isFavorableMatch }]"
          >
            <div class="fs-dir-top">
              <strong>{{ d.dirLabel }} · {{ d.trigram }}（<span :class="elClass(d.element)">{{ d.element }}</span>）</strong>
              <span class="xt-badge" :class="d.isAuspicious ? 'is-good' : 'is-warn'">{{ d.star }}</span>
            </div>
            <div v-if="d.isFavorableMatch || d.isUnfavorableMatch" class="fs-dir-flags">
              <span v-if="d.isFavorableMatch" class="fs-mini-good">{{ tr('契合八字喜用', 'Matches Favorable Element') }}</span>
              <span v-if="d.isUnfavorableMatch" class="fs-mini-warn">{{ tr('忌神方位', 'Unfavorable Element') }}</span>
            </div>
            <p class="fs-dir-tip">{{ d.tip }}</p>
          </article>
        </div>
      </div>
    </details>

    <!-- 3. 当年流年九宫飞星方阵（南上北下传统排法） -->
    <details class="xt-disclosure" style="margin-top:0.75rem">
      <summary>{{ tr(`${summary.flyingYear} ${summary.flyingYearGz}年 · 流年九宫飞星方位图（南上北下）`, `${summary.flyingYear} (${summary.flyingYearGz}) Annual Flying Stars`) }}</summary>
      <div class="xt-disclosure-body">
        <p class="fs-flying-note">{{ tr('按传统洛书顺飞排盘（立春换年，上方为正南，下方为正北，左东右西）。流年飞星每年轮换，五黄与二黑位宜静宜洁。', 'Traditional Lo Shu layout (South on top, North on bottom, East left, West right).') }}</p>
        <div class="fs-luoshu-grid">
          <div v-for="cell in summary.flyingGrid" :key="cell.dir" class="fs-luoshu-cell" :class="`is-${cell.tone}`">
            <div class="fs-cell-head">
              <span class="fs-cell-dir">{{ cell.dirLabel }}</span>
              <span class="fs-cell-num" :class="elClass(cell.element)">{{ cell.starNum }}</span>
            </div>
            <strong class="fs-cell-name">{{ cell.starName }}（{{ cell.element }}）</strong>
            <p class="fs-cell-desc">{{ cell.meaning }}</p>
            <p class="fs-cell-remedy">{{ cell.remedy }}</p>
          </div>
        </div>
      </div>
    </details>

    <!-- 4. 五行方位配色材质速查 -->
    <details class="xt-disclosure" style="margin-top:0.75rem">
      <summary>{{ tr('五行方位、色系与日常调候速查表', 'Five-Element Colors, Materials & Habits') }}</summary>
      <div class="xt-disclosure-body fs-table-scroll">
        <table class="fs-table">
          <thead>
            <tr>
              <th>{{ tr('五行', 'Element') }}</th>
              <th>{{ tr('对应方位', 'Directions') }}</th>
              <th>{{ tr('色系参考', 'Colors') }}</th>
              <th>{{ tr('材质与布置', 'Materials & Setup') }}</th>
              <th>{{ tr('日常习惯', 'Habits') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in summary.elementGuides" :key="row.element" :class="{ 'is-fav-row': row.isFav }">
              <td>
                <strong :class="elClass(row.element)">{{ row.element }}</strong>
                <span v-if="row.isFav" class="fs-fav-dot">{{ tr('喜', 'Fav') }}</span>
              </td>
              <td>{{ row.dirs }}</td>
              <td>{{ row.colors }}</td>
              <td>{{ row.decor }}</td>
              <td>{{ row.habits }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>

    <p class="fs-disclaimer">{{ summary.disclaimer }}</p>
  </section>
</template>

<style scoped>
.fs-section {
  margin-top: 0.9rem;
  padding: 1rem 1.1rem;
}

.fs-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem 1rem;
  padding-bottom: 0.72rem;
  border-bottom: 1px dashed var(--xx-border-strong);
}

.fs-title-group {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.fs-seal {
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
  flex-shrink: 0;
}

.fs-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.04rem;
  font-weight: 700;
  color: var(--sl-color-white);
}

.fs-sub {
  margin: 0.14rem 0 0;
  font-size: 0.78rem;
  color: var(--sl-color-gray-2);
}

.fs-sub strong {
  color: var(--xx-seal);
}

.fs-head-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.8rem;
}

.fs-overview {
  margin-top: 0.72rem;
  padding: 0.65rem 0.85rem;
  border-radius: 0.55rem;
  background: var(--xx-surface-soft);
  font-size: 0.82rem;
  line-height: 1.62;
  color: var(--sl-color-gray-1);
}

.fs-overview p {
  margin: 0.18rem 0;
}

.fs-block-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.3rem 0.75rem;
  margin: 0.95rem 0 0.58rem;
}

.fs-block-head h4 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 0.94rem;
  color: var(--sl-color-white);
}

.fs-block-sub {
  font-size: 0.74rem;
  color: var(--sl-color-gray-3);
}

.fs-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(17.5rem, 1fr));
  gap: 0.68rem;
}

.fs-card {
  display: flex;
  flex-direction: column;
  gap: 0.38rem;
  padding: 0.78rem 0.88rem;
  border-radius: 0.55rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.fs-card.is-auspicious {
  border-left: 3px solid var(--xx-auspicious, #2e7d5b);
}

.fs-card.is-caution {
  border-left: 3px solid var(--xx-seal);
}

.fs-card.is-neutral {
  border-left: 3px solid var(--xx-gold);
}

.fs-card-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.fs-tag {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 0.08rem 0.42rem;
  border-radius: 999px;
  background: var(--xx-surface-soft);
  color: var(--xx-gold);
}

.fs-card-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 0.9rem;
  color: var(--sl-color-white);
}

.fs-basis,
.fs-avoid {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.56;
  color: var(--sl-color-gray-2);
}

.fs-actions {
  margin: 0.1rem 0;
  padding-left: 1.05rem;
  font-size: 0.8rem;
  line-height: 1.58;
  color: var(--sl-color-gray-1);
}

.fs-card-foot {
  margin-top: auto;
  padding-top: 0.25rem;
}

.fs-src-link {
  font-size: 0.74rem;
  color: var(--xx-seal);
  text-decoration: none;
  font-weight: 600;
}

.fs-src-link:hover {
  text-decoration: underline;
}

.fs-dir-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(13.5rem, 1fr));
  gap: 0.55rem;
}

.fs-dir-card {
  padding: 0.62rem 0.74rem;
  border-radius: 0.48rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.fs-dir-card.is-golden {
  border-color: var(--xx-gold);
  background: color-mix(in srgb, var(--xx-gold) 8%, var(--sl-color-bg));
}

.fs-dir-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem;
  font-size: 0.82rem;
}

.fs-dir-flags {
  display: flex;
  gap: 0.35rem;
  margin-top: 0.25rem;
  font-size: 0.68rem;
  font-weight: 700;
}

.fs-mini-good {
  color: var(--xx-auspicious, #2e7d5b);
}

.fs-mini-warn {
  color: var(--xx-seal);
}

.fs-dir-tip {
  margin: 0.28rem 0 0;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--sl-color-gray-2);
}

.fs-flying-note {
  margin: 0 0 0.55rem;
  font-size: 0.76rem;
  color: var(--sl-color-gray-3);
}

.fs-luoshu-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.52rem;
}

.fs-luoshu-cell {
  padding: 0.62rem 0.7rem;
  border-radius: 0.48rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.fs-luoshu-cell.is-caution {
  background: color-mix(in srgb, var(--xx-seal-soft) 55%, var(--sl-color-bg));
}

.fs-luoshu-cell.is-auspicious {
  background: color-mix(in srgb, var(--xx-gold) 7%, var(--sl-color-bg));
}

.fs-cell-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.fs-cell-dir {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--sl-color-gray-3);
}

.fs-cell-num {
  font-family: var(--font-serif);
  font-size: 1.15rem;
  font-weight: 700;
}

.fs-cell-name {
  display: block;
  margin-top: 0.1rem;
  font-size: 0.8rem;
  color: var(--sl-color-white);
}

.fs-cell-desc,
.fs-cell-remedy {
  margin: 0.18rem 0 0;
  font-size: 0.72rem;
  line-height: 1.46;
  color: var(--sl-color-gray-2);
}

.fs-table-scroll {
  overflow-x: auto;
}

.fs-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.79rem;
}

.fs-table th,
.fs-table td {
  padding: 0.48rem 0.55rem;
  border-bottom: 1px solid var(--xx-border);
  text-align: left;
  vertical-align: top;
}

.fs-table th {
  background: var(--xx-surface-soft);
  color: var(--sl-color-gray-2);
  white-space: nowrap;
}

.fs-table tr.is-fav-row {
  background: color-mix(in srgb, var(--xx-gold) 8%, transparent);
}

.fs-fav-dot {
  display: inline-block;
  margin-left: 0.3rem;
  padding: 0.02rem 0.3rem;
  border-radius: 0.25rem;
  background: var(--xx-seal-soft);
  color: var(--xx-seal);
  font-size: 0.66rem;
  font-weight: 700;
}

.fs-disclaimer {
  margin: 0.85rem 0 0;
  font-size: 0.73rem;
  line-height: 1.5;
  color: var(--sl-color-gray-3);
}

@media (max-width: 720px) {
  .fs-luoshu-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.32rem;
  }

  .fs-luoshu-cell {
    padding: 0.42rem 0.4rem;
  }

  .fs-cell-name {
    font-size: 0.72rem;
  }

  .fs-cell-desc,
  .fs-cell-remedy {
    font-size: 0.65rem;
  }
}
</style>
