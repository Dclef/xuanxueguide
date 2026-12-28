<script setup lang="ts">
import DefaultTheme from 'vitepress/theme';
import { useData, useRoute, onContentUpdated } from 'vitepress';
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import GiscusComment from './components/GiscusComment.vue';
import { useUiLang } from './lib/i18n';

const { Layout } = DefaultTheme;
const { isDark } = useData();
const route = useRoute();
const { isEn, tr } = useUiLang();

// Fullscreen Mermaid diagram lightbox state
const zoomOpen = ref(false);
const zoomSvg = ref('');
const zoomTitle = ref('');
const zoomScale = ref(1);
const panX = ref(0);
const panY = ref(0);
const isDragging = ref(false);
let dragStartX = 0;
let dragStartY = 0;
let originX = 0;
let originY = 0;

function openZoom(svgEl: SVGSVGElement, title = '') {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.style.maxWidth = 'none';
  clone.style.maxHeight = 'none';
  clone.style.width = '';
  clone.style.height = '';

  const vb = clone.getAttribute('viewBox');
  let vw = 0;
  let vh = 0;
  if (vb) {
    const parts = vb.trim().split(/\s+/).map(Number);
    if (parts.length === 4 && parts.every((n) => Number.isFinite(n)) && parts[2] > 0 && parts[3] > 0) {
      vw = parts[2];
      vh = parts[3];
    }
  }
  if (!vw || !vh) {
    const rect = svgEl.getBoundingClientRect();
    vw = rect.width || 800;
    vh = rect.height || 600;
  }

  // Fit entire diagram comfortably within modal canvas (accounting for bar, hint & SVG padding)
  const maxW = Math.min(window.innerWidth * 0.88, 1320);
  const maxH = Math.max(240, window.innerHeight - 180);
  const fit = Math.min(maxW / vw, maxH / vh, 2.2);
  const targetW = Math.max(240, Math.round(vw * fit));
  const targetH = Math.max(120, Math.round(vh * fit));

  clone.setAttribute('width', String(targetW));
  clone.setAttribute('height', String(targetH));
  clone.style.width = `${targetW}px`;
  clone.style.height = `${targetH}px`;

  const rawId = svgEl.getAttribute('id') ?? '';
  let markup = clone.outerHTML;
  if (rawId) {
    markup = markup.replaceAll(rawId, `${rawId}-zoom`);
  }

  zoomSvg.value = markup;
  zoomTitle.value = title || (isEn.value ? 'Diagram Preview' : '流程图放大查看');
  zoomScale.value = 1;
  panX.value = 0;
  panY.value = 0;
  zoomOpen.value = true;
  document.body.style.overflow = 'hidden';
}

function closeZoom() {
  zoomOpen.value = false;
  zoomSvg.value = '';
  isDragging.value = false;
  document.body.style.overflow = '';
}

function adjustZoom(delta: number) {
  zoomScale.value = Math.min(5, Math.max(0.5, +(zoomScale.value + delta).toFixed(2)));
}

function resetZoom() {
  zoomScale.value = 1;
  panX.value = 0;
  panY.value = 0;
}

function onZoomWheel(e: WheelEvent) {
  e.preventDefault();
  adjustZoom(e.deltaY < 0 ? 0.18 : -0.18);
}

function onDragStart(e: PointerEvent) {
  if ((e.target as HTMLElement)?.closest('button')) return;
  isDragging.value = true;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  originX = panX.value;
  originY = panY.value;
  (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
}

function onDragMove(e: PointerEvent) {
  if (!isDragging.value) return;
  panX.value = originX + (e.clientX - dragStartX);
  panY.value = originY + (e.clientY - dragStartY);
}

function onDragEnd() {
  isDragging.value = false;
}

function onKeydown(e: KeyboardEvent) {
  if (!zoomOpen.value) return;
  if (e.key === 'Escape') closeZoom();
  else if (e.key === '+' || e.key === '=') adjustZoom(0.25);
  else if (e.key === '-') adjustZoom(-0.25);
  else if (e.key === '0') resetZoom();
}

function getThemeVars() {
  if (!isDark.value) {
    return {
      theme: 'base' as const,
      themeVariables: {
        fontFamily: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif",
        fontSize: '14px',
        background: '#fffdf9',
        primaryColor: '#f5efe3',
        primaryTextColor: '#1f1b16',
        primaryBorderColor: '#8f3226',
        secondaryColor: '#f4e3df',
        secondaryTextColor: '#1f1b16',
        secondaryBorderColor: '#8a5e1e',
        tertiaryColor: '#efe8db',
        tertiaryTextColor: '#302a23',
        tertiaryBorderColor: '#b7aa97',
        lineColor: '#6f6253',
        titleColor: '#8f3226',
        edgeLabelBackground: '#fffdf9',
        clusterBkg: '#f6f1e8',
        clusterBorder: '#c9b9a3',
        nodeTextColor: '#1f1b16',
      },
    };
  }
  return {
    theme: 'base' as const,
    themeVariables: {
      fontFamily: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif",
      fontSize: '14px',
      background: '#1b1814',
      primaryColor: '#26211c',
      primaryTextColor: '#f2ece2',
      primaryBorderColor: '#c96857',
      secondaryColor: '#301d19',
      secondaryTextColor: '#f2ece2',
      secondaryBorderColor: '#c7a96b',
      tertiaryColor: '#211d18',
      tertiaryTextColor: '#dfd7ca',
      tertiaryBorderColor: '#564e44',
      lineColor: '#a89b88',
      titleColor: '#e2897a',
      edgeLabelBackground: '#1b1814',
      clusterBkg: '#171411',
      clusterBorder: '#4c4338',
      nodeTextColor: '#f2ece2',
    },
  };
}

function attachZoomHandlers(fig: HTMLElement, stage: HTMLElement) {
  if (fig.dataset.zoomBound === '1') return;
  fig.dataset.zoomBound = '1';

  const openFromCard = () => {
    const svgEl = stage.querySelector('svg');
    if (!svgEl) return;
    openZoom(svgEl);
  };

  stage.addEventListener('click', openFromCard);
  stage.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openFromCard();
    }
  });
  const btn = fig.querySelector<HTMLButtonElement>('.xx-mermaid-zoom-btn');
  btn?.addEventListener('click', (e) => {
    e.stopPropagation();
    openFromCard();
  });
}

async function renderMermaidBlocks(forceExisting = false) {
  if (typeof window === 'undefined') return;
  await nextTick();
  const blocks = Array.from(
    document.querySelectorAll<HTMLElement>('div.language-mermaid pre'),
  );
  const existing = forceExisting
    ? Array.from(
        document.querySelectorAll<HTMLElement>('.xx-mermaid-card[data-mermaid-source]'),
      )
    : [];
  if (!blocks.length && !existing.length) return;

  // Replace raw <pre> blocks synchronously before async import to prevent double-processing
  const targets: Array<{ card: HTMLElement; source: string }> = [];
  const zoomText = isEn.value ? 'Expand' : '放大查看';
  const captionText = isEn.value
    ? 'Click diagram to zoom · Auto-adapts to theme'
    : '点击图片可放大拖动 · 支持宣纸/墨石主题';

  blocks.forEach((pre) => {
    const code = pre.querySelector('code');
    const source = (code?.textContent ?? pre.textContent ?? '').trim();
    if (!source) return;
    const wrap = pre.closest('.language-mermaid') ?? pre;
    const fig = document.createElement('figure');
    fig.className = 'xx-mermaid-card';
    fig.dataset.mermaidSource = source;
    fig.innerHTML =
      `<div class="xx-mermaid-toolbar"><button type="button" class="xx-mermaid-zoom-btn" aria-label="${zoomText}">⤢ ${zoomText}</button></div>` +
      '<div class="xx-mermaid-stage" role="button" tabindex="0"></div>' +
      `<figcaption class="xx-mermaid-caption">${captionText}</figcaption>`;
    wrap.replaceWith(fig);
    targets.push({ card: fig, source });
  });

  existing.forEach((fig) => {
    const source = fig.dataset.mermaidSource ?? '';
    if (source) targets.push({ card: fig, source });
  });

  if (!targets.length) return;

  // Wait for webfonts (e.g., Noto Sans SC) so SVG label bounding boxes match real glyph metrics
  try {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 1200)),
      ]);
    }
  } catch {
    // Ignore font API errors
  }

  let mermaid;
  try {
    ({ default: mermaid } = await import('mermaid'));
  } catch {
    targets.forEach(({ card }) => {
      if (!card.isConnected) return;
      card.classList.add('is-error');
      const stage = card.querySelector<HTMLElement>('.xx-mermaid-stage');
      if (stage) {
        stage.innerHTML = `<p class="xx-mermaid-err">${isEn.value ? 'Failed to load diagram script. Please refresh.' : '流程图脚本加载失败，请刷新页面重试。'}</p>`;
      }
    });
    return;
  }

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    // Mermaid v11 reads top-level htmlLabels (not deprecated flowchart.htmlLabels);
    // false forces native SVG <text>/<tspan> labels, preventing foreignObject clipping across webfonts
    htmlLabels: false,
    flowchart: {
      curve: 'basis',
      padding: 16,
      nodeSpacing: 30,
      rankSpacing: 44,
    },
    ...getThemeVars(),
  });

  for (let i = 0; i < targets.length; i++) {
    const { card, source } = targets[i];
    if (!card.isConnected) continue;
    const stage = card.querySelector<HTMLElement>('.xx-mermaid-stage');
    if (!stage) continue;
    try {
      const { svg } = await mermaid.render(`vp-mermaid-${Date.now()}-${i}`, source);
      if (!card.isConnected) continue;
      stage.innerHTML = svg;
      card.classList.remove('is-error');
      // Normalize viewBox width/height so lightbox zooming stays crisp and unconstrained
      const svgEl = stage.querySelector('svg');
      if (svgEl) {
        svgEl.style.maxWidth = '100%';
        svgEl.style.height = 'auto';
        // Give SVG a small buffer margin so strokes on outer nodes never graze viewBox edges
        const vb = svgEl.getAttribute('viewBox');
        if (vb) {
          const parts = vb.trim().split(/\s+/).map(Number);
          if (parts.length === 4 && parts.every((n) => Number.isFinite(n))) {
            const pad = 8;
            svgEl.setAttribute(
              'viewBox',
              `${parts[0] - pad} ${parts[1] - pad} ${parts[2] + pad * 2} ${parts[3] + pad * 2}`,
            );
          }
        }
      }
      attachZoomHandlers(card, stage);
    } catch (err) {
      if (!card.isConnected) continue;
      card.classList.add('is-error');
      const msg = err instanceof Error ? err.message : (isEn.value ? 'Syntax error' : '语法解析失败');
      stage.innerHTML = `<pre>${source.replaceAll('<', '&lt;')}</pre><p class="xx-mermaid-err">${isEn.value ? 'Diagram render failed: ' : '流程图渲染失败：'}${msg.replaceAll('<', '&lt;')}</p>`;
    }
  }
}

onMounted(() => {
  renderMermaidBlocks(false);
  window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  document.body.style.overflow = '';
});
onContentUpdated(() => renderMermaidBlocks(false));
watch(isDark, () => {
  renderMermaidBlocks(true);
});
watch(
  () => route.path,
  () => {
    closeZoom();
    renderMermaidBlocks(false);
  },
);
</script>

<template>
  <Layout>
    <template #doc-after>
      <GiscusComment />
    </template>
  </Layout>

  <Teleport to="body">
    <div
      v-if="zoomOpen"
      class="xx-mermaid-modal"
      role="dialog"
      aria-modal="true"
      :aria-label="zoomTitle"
      @click.self="closeZoom"
    >
      <div class="xx-mermaid-modal-bar">
        <span class="xx-mermaid-modal-title">{{ zoomTitle }}</span>
        <div class="xx-mermaid-modal-controls">
          <button type="button" @click="adjustZoom(-0.25)" :aria-label="tr('缩小', 'Zoom out')">−</button>
          <span class="xx-mermaid-modal-pct">{{ Math.round(zoomScale * 100) }}%</span>
          <button type="button" @click="adjustZoom(0.25)" :aria-label="tr('放大', 'Zoom in')">＋</button>
          <button type="button" @click="resetZoom">{{ isEn ? 'Fit' : '适应' }}</button>
          <button type="button" class="is-close" @click="closeZoom" :aria-label="isEn ? 'Close' : '关闭'">×</button>
        </div>
      </div>
      <div
        class="xx-mermaid-modal-canvas"
        :class="{ 'is-dragging': isDragging }"
        @wheel="onZoomWheel"
        @pointerdown="onDragStart"
        @pointermove="onDragMove"
        @pointerup="onDragEnd"
        @pointercancel="onDragEnd"
      >
        <div
          class="xx-mermaid-modal-inner"
          :style="{ transform: `translate(${panX}px, ${panY}px) scale(${zoomScale})` }"
          v-html="zoomSvg"
        />
      </div>
      <div class="xx-mermaid-modal-hint">
        {{ isEn ? 'Scroll to zoom · Drag to pan · Press Esc to close' : '滚轮缩放 · 按住拖拽平移 · 按 Esc 关闭' }}
      </div>
    </div>
  </Teleport>
</template>
