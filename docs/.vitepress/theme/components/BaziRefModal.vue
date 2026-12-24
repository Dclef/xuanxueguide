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

export interface ExtraClassicNote {
  title: string;
  text: string;
  href: string;
  linkLabel?: string;
}

const props = defineProps<{
  term: BaziTermReference | null;
  contextLabel?: string;
  extraNote?: ExtraClassicNote | null;
  chartShenSha?: string[];
  chartNaYin?: string[];
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'select', term: BaziTermReference): void;
}>();

const derivationLabel = computed(() => {
  if (!props.term) return '取法定义';
  switch (props.term.kind) {
    case 'tenGod':
      return '取法定义';
    case 'shenSha':
      return '查法口诀';
    case 'changSheng':
      return '宫位推法';
    case 'naYin':
      return '纳音归属';
  }
});

const careerLabel = computed(() => {
  if (!props.term) return '现实映射';
  if (props.term.kind === 'tenGod') return '事业六亲';
  if (props.term.kind === 'naYin') return '论命定位';
  return '现实映射';
});

const quickLabel = computed(() => {
  if (!props.term) return '';
  switch (props.term.kind) {
    case 'tenGod':
      return '切换查看其他十神：';
    case 'shenSha':
      return '本盘神煞速览：';
    case 'changSheng':
      return '十二长生速览：';
    case 'naYin':
      return '本盘纳音速览：';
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
      :aria-label="`${term.title || term.key}释义与古籍参考`"
      @click.self="emit('close')"
    >
      <article class="pb-ref-modal">
        <header class="pb-ref-head">
          <div class="pb-ref-title-wrap">
            <div class="pb-ref-badges">
              <span class="pb-ref-badge" :class="`is-${term.tone}`">{{ term.badge }}</span>
              <span v-if="contextLabel" class="pb-ref-context">{{ contextLabel }}</span>
            </div>
            <h2 class="pb-ref-title">{{ term.title || term.key }}</h2>
            <p v-if="term.alias" class="pb-ref-alias">{{ term.alias }}</p>
          </div>
          <button
            type="button"
            class="pb-ref-close"
            aria-label="关闭说明弹窗"
            @click="emit('close')"
          >
            ✕
          </button>
        </header>

        <div class="pb-ref-body">
          <p class="pb-ref-summary">{{ term.summary }}</p>

          <dl class="pb-ref-dl">
            <div class="pb-ref-dl-row">
              <dt>{{ derivationLabel }}</dt>
              <dd>{{ term.derivation }}</dd>
            </div>
            <div class="pb-ref-dl-row">
              <dt>命理象意</dt>
              <dd>{{ term.meaning }}</dd>
            </div>
            <div v-if="term.careerOrLife" class="pb-ref-dl-row">
              <dt>{{ careerLabel }}</dt>
              <dd>{{ term.careerOrLife }}</dd>
            </div>
            <div v-if="term.pillarTips" class="pb-ref-dl-row">
              <dt>四柱落位</dt>
              <dd>{{ term.pillarTips }}</dd>
            </div>
            <div class="pb-ref-dl-row">
              <dt>喜忌参断</dt>
              <dd>{{ term.favorable }}</dd>
            </div>
          </dl>

          <section
            v-if="extraNote || term.classics.length"
            class="pb-ref-classics"
            aria-label="古籍原文参考"
          >
            <div class="pb-ref-sec-title">
              <span class="pb-ref-sec-dot" aria-hidden="true"></span>
              古籍原文参考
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
                    {{ extraNote.linkLabel || '阅读原文 ↗' }}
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
                    阅读原文 ↗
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
                {{ name }}
              </button>
            </div>
          </section>
        </div>

        <footer class="pb-ref-foot">
          <span class="pb-ref-note">子平论命须以月令格局与全局五行喜忌为本，单星、纳音、长生与神煞皆作辅参。</span>
          <a
            v-if="term.guideHref"
            class="pb-ref-guide-link"
            :href="term.guideHref"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ term.guideLabel || '查看入门指南' }} →
          </a>
        </footer>
      </article>
    </div>
  </Teleport>
</template>
