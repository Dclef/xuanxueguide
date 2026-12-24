<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import {
  TEN_GOD_ORDER,
  type BaziTermReference,
  lookupShenShaRef,
  lookupTenGodRef,
} from '../data/bazi-reference';

const props = defineProps<{
  term: BaziTermReference | null;
  contextLabel?: string;
  chartShenSha?: string[];
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'select', term: BaziTermReference): void;
}>();

const quickItems = computed(() => {
  if (!props.term) return [];
  if (props.term.kind === 'tenGod') {
    return ['日主', ...TEN_GOD_ORDER];
  }
  const uniq = Array.from(new Set(props.chartShenSha || []));
  if (uniq.length && !uniq.includes(props.term.key)) {
    uniq.unshift(props.term.key);
  }
  return uniq;
});

function selectQuick(name: string) {
  if (!props.term) return;
  const found = props.term.kind === 'tenGod' ? lookupTenGodRef(name) : lookupShenShaRef(name);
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
      :aria-label="`${term.title}释义与古籍参考`"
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
              <dt>{{ term.kind === 'tenGod' ? '取法定义' : '查法口诀' }}</dt>
              <dd>{{ term.derivation }}</dd>
            </div>
            <div class="pb-ref-dl-row">
              <dt>命理象意</dt>
              <dd>{{ term.meaning }}</dd>
            </div>
            <div class="pb-ref-dl-row">
              <dt>喜忌参断</dt>
              <dd>{{ term.favorable }}</dd>
            </div>
          </dl>

          <section v-if="term.classics.length" class="pb-ref-classics" aria-label="古籍原文参考">
            <div class="pb-ref-sec-title">
              <span class="pb-ref-sec-dot" aria-hidden="true"></span>
              古籍原文参考
            </div>
            <div class="pb-ref-quote-list">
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
            <div class="pb-ref-quick-label">
              {{ term.kind === 'tenGod' ? '切换查看其他十神：' : '本盘神煞速览：' }}
            </div>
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
          <span class="pb-ref-note">子平论命须以月令格局与全局五行喜忌为本，神煞与单星皆作辅参。</span>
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
