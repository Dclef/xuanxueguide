<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import {
  CHANG_SHENG_ORDER,
  TEN_GOD_ORDER,
  type BaziTermReference,
  lookupChangShengRef,
  lookupNaYinRef,
  lookupShenShaRef,
  lookupTenGodRef,
} from '../data/bazi-reference';
import type { RefChartInsight } from '../lib/refContext';
import { fmtBaziTerm, fmtBaziTermBi, useUiLang } from '../lib/i18n';

export interface ExtraClassicNote {
  title: string;
  text: string;
  href: string;
  linkLabel?: string;
}

const props = defineProps<{
  term: BaziTermReference | null;
  contextLabel?: string;
  insight?: RefChartInsight | null;
  extraNote?: ExtraClassicNote | null;
  chartShenSha?: string[];
  chartNaYin?: string[];
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'select', term: BaziTermReference): void;
}>();

const { isEn, lp, tr } = useUiLang();

const modalTitle = computed(() => {
  if (!props.term) return '';
  if (!isEn.value) return props.term.title || props.term.key;
  return fmtBaziTermBi(props.term.key, true);
});

const derivationLabel = computed(() => {
  if (!props.term) return tr('取法定义', 'Definition');
  switch (props.term.kind) {
    case 'tenGod':
      return tr('取法定义', 'Definition (ZH)');
    case 'shenSha':
      return tr('查法口诀', 'Rule (ZH)');
    case 'changSheng':
      return tr('宫位推法', 'Derivation (ZH)');
    case 'naYin':
      return tr('纳音归属', 'Classification (ZH)');
  }
});

const careerLabel = computed(() => {
  if (!props.term) return tr('现实映射', 'Life Mapping');
  if (props.term.kind === 'tenGod') return tr('事业六亲', 'Career & Kin (ZH)');
  if (props.term.kind === 'naYin') return tr('论命定位', 'Role in Reading (ZH)');
  return tr('现实映射', 'Life Mapping (ZH)');
});

const quickLabel = computed(() => {
  if (!props.term) return '';
  switch (props.term.kind) {
    case 'tenGod':
      return tr('切换查看其他十神：', 'Switch Ten God:');
    case 'shenSha':
      return tr('本盘神煞速览：', 'Chart Auxiliary Stars:');
    case 'changSheng':
      return tr('十二长生速览：', '12 Growth Stages:');
    case 'naYin':
      return tr('本盘纳音速览：', 'Chart NaYin:');
  }
});

const quickItems = computed(() => {
  if (!props.term) return [];
  if (props.term.kind === 'tenGod') {
    return ['日主', ...TEN_GOD_ORDER];
  }
  if (props.term.kind === 'changSheng') {
    return [...CHANG_SHENG_ORDER];
  }
  if (props.term.kind === 'naYin') {
    const uniq = Array.from(new Set(props.chartNaYin || []));
    if (!uniq.includes(props.term.key)) uniq.unshift(props.term.key);
    return uniq;
  }
  const uniq = Array.from(new Set(props.chartShenSha || []));
  if (uniq.length && !uniq.includes(props.term.key)) {
    uniq.unshift(props.term.key);
  }
  return uniq;
});

function selectQuick(name: string) {
  if (!props.term) return;
  let found: BaziTermReference | null = null;
  if (props.term.kind === 'tenGod') found = lookupTenGodRef(name);
  else if (props.term.kind === 'shenSha') found = lookupShenShaRef(name);
  else if (props.term.kind === 'changSheng') found = lookupChangShengRef(name);
  else if (props.term.kind === 'naYin') found = lookupNaYinRef(name);
  if (found) emit('select', found);
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.term) {
    emit('close');
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="term"
      class="pb-ref-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="isEn ? `${modalTitle} reference` : `${term.title || term.key}释义与古籍参考`"
      @click.self="emit('close')"
    >
      <article class="pb-ref-modal">
        <header class="pb-ref-head">
          <div class="pb-ref-title-wrap">
            <div class="pb-ref-badges">
              <span class="pb-ref-badge" :class="`is-${term.tone}`">
                {{
                  isEn
                    ? term.kind === 'tenGod'
                      ? 'Ten God'
                      : term.kind === 'shenSha'
                        ? 'Auxiliary Star'
                        : term.kind === 'changSheng'
                          ? 'Growth Stage'
                          : 'NaYin'
                    : term.badge
                }}
              </span>
              <span v-if="contextLabel" class="pb-ref-context">{{ contextLabel }}</span>
            </div>
            <h2 class="pb-ref-title">{{ modalTitle }}</h2>
            <p v-if="term.alias" class="pb-ref-alias">{{ isEn ? `Source note (ZH): ${term.alias}` : term.alias }}</p>
          </div>
          <button
            type="button"
            class="pb-ref-close"
            :aria-label="tr('关闭说明弹窗', 'Close reference dialog')"
            @click="emit('close')"
          >
            ✕
          </button>
        </header>

        <div class="pb-ref-body">
          <p class="pb-ref-summary">{{ term.summary }}</p>

          <section
            v-if="insight"
            class="pb-ref-insight"
            :aria-label="insight.scopeTitle"
          >
            <div class="pb-ref-insight-head">
              <div class="pb-ref-insight-title">
                <span class="pb-ref-sec-dot" aria-hidden="true"></span>
                <span>{{ insight.scopeTitle }}</span>
              </div>
              <span class="pb-ref-verdict" :class="`is-${insight.verdictTone}`">
                {{ insight.verdictLabel }}
              </span>
            </div>

            <div class="pb-ref-insight-block">
              <span class="pb-ref-ik">{{ tr('落位意义', 'Placement') }}</span>
              <p class="pb-ref-iv">{{ insight.placementText }}</p>
            </div>

            <div class="pb-ref-insight-block">
              <span class="pb-ref-ik">{{ tr('喜忌旺衰', 'Balance') }}</span>
              <p class="pb-ref-iv">
                {{ insight.favorabilityText }}
                <span v-if="insight.gejuLinkText" class="pb-ref-geju-inline">
                  {{ insight.gejuLinkText }}
                </span>
              </p>
            </div>

            <div v-if="insight.presenceText" class="pb-ref-insight-block">
              <span class="pb-ref-ik">{{ tr('同星分布', 'Presence') }}</span>
              <p class="pb-ref-iv pb-ref-presence">{{ insight.presenceText }}</p>
            </div>

            <div class="pb-ref-insight-block">
              <span class="pb-ref-ik">{{ tr('干支联动', 'Linkages') }}</span>
              <ul v-if="insight.links.length" class="pb-ref-links">
                <li v-for="lnk in insight.links" :key="lnk.id" class="pb-ref-link-item">
                  <div class="pb-ref-link-top">
                    <span class="pb-ref-link-tag" :class="`is-${lnk.tone}`">{{ lnk.tag }}</span>
                    <span class="pb-ref-link-desc">{{ lnk.desc }}</span>
                  </div>
                  <p class="pb-ref-link-meaning">{{ lnk.meaning }}</p>
                </li>
              </ul>
              <p v-else class="pb-ref-iv pb-ref-no-link">
                {{ tr('此柱与当前原局及活跃岁运暂无显性刑冲合会，能量相对独立，以本星象意与喜忌为主参。', 'No major clash or combination with current pillars — read primarily via star role and balance.') }}
              </p>
            </div>

            <p class="pb-ref-action" :class="`is-${insight.verdictTone}`">{{ insight.actionTip }}</p>
          </section>

          <div v-if="insight" class="pb-ref-sec-title pb-ref-dict-title">
            <span class="pb-ref-dict-bar" aria-hidden="true"></span>
            {{ tr('通用词条释义', 'General Definition') }}
          </div>

          <dl class="pb-ref-dl">
            <div class="pb-ref-dl-row">
              <dt>{{ derivationLabel }}</dt>
              <dd>{{ term.derivation }}</dd>
            </div>
            <div class="pb-ref-dl-row">
              <dt>{{ tr('命理象意', 'Symbolism (ZH)') }}</dt>
              <dd>{{ term.meaning }}</dd>
            </div>
            <div v-if="term.careerOrLife" class="pb-ref-dl-row">
              <dt>{{ careerLabel }}</dt>
              <dd>{{ term.careerOrLife }}</dd>
            </div>
            <div v-if="term.pillarTips" class="pb-ref-dl-row">
              <dt>{{ tr('四柱落位', 'Pillar Placement (ZH)') }}</dt>
              <dd>{{ term.pillarTips }}</dd>
            </div>
            <div class="pb-ref-dl-row">
              <dt>{{ tr('喜忌参断', 'Favorable / Avoid (ZH)') }}</dt>
              <dd>{{ term.favorable }}</dd>
            </div>
          </dl>

          <section
            v-if="extraNote || term.classics.length"
            class="pb-ref-classics"
            :aria-label="tr('古籍原文参考', 'Classical source quotes')"
          >
            <div class="pb-ref-sec-title">
              <span class="pb-ref-sec-dot" aria-hidden="true"></span>
              {{ tr('古籍原文参考', 'Classical Source Quotes (ZH)') }}
            </div>
            <div class="pb-ref-quote-list">
              <div v-if="extraNote" class="pb-ref-quote-card is-highlight">
                <div class="pb-ref-quote-head">
                  <span class="pb-ref-quote-book">{{ extraNote.title }}</span>
                  <a
                    class="pb-ref-quote-link"
                    :href="extraNote.href"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ extraNote.linkLabel || tr('阅读原文 ↗', 'Source (ZH) ↗') }}
                  </a>
                </div>
                <blockquote class="pb-ref-quote-text">“{{ extraNote.text }}”</blockquote>
              </div>

              <div v-for="c in term.classics" :key="c.book" class="pb-ref-quote-card">
                <div class="pb-ref-quote-head">
                  <span class="pb-ref-quote-book">{{ c.book }}</span>
                  <a
                    class="pb-ref-quote-link"
                    :href="c.href"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ tr('阅读原文 ↗', 'Source (ZH) ↗') }}
                  </a>
                </div>
                <blockquote class="pb-ref-quote-text">“{{ c.quote }}”</blockquote>
              </div>
            </div>
          </section>

          <section v-if="quickItems.length > 1" class="pb-ref-quick">
            <div class="pb-ref-quick-label">{{ quickLabel }}</div>
            <div class="pb-ref-quick-pills">
              <button
                v-for="name in quickItems"
                :key="name"
                type="button"
                class="pb-ref-qpill"
                :class="{ 'is-active': name === term.key }"
                @click="selectQuick(name)"
              >
                {{ isEn ? `${fmtBaziTerm(name, true)}` : name }}
              </button>
            </div>
          </section>
        </div>

        <footer class="pb-ref-foot">
          <span class="pb-ref-note">
            {{
              tr(
                '子平论命须以月令格局与全局五行喜忌为本，单星、纳音、长生与神煞皆作辅参。',
                'In ZiPing analysis, the Monthly Command and global Five-Element balance are primary; single stars, NaYin, growth stages, and ShenSha serve only as secondary references.',
              )
            }}
          </span>
          <a
            v-if="term.guideHref"
            class="pb-ref-guide-link"
            :href="lp(term.guideHref)"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ isEn ? 'Read Guide' : term.guideLabel || '查看入门指南' }} →
          </a>
        </footer>
      </article>
    </div>
  </Teleport>
</template>
