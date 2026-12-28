<script setup lang="ts">
import DefaultTheme from 'vitepress/theme';
import { useData, useRoute, onContentUpdated } from 'vitepress';
import { nextTick, onMounted, watch } from 'vue';
import GiscusComment from './components/GiscusComment.vue';
import { useUiLang } from './lib/i18n';

const { Layout } = DefaultTheme;
const { isDark } = useData();
const route = useRoute();
const { isEn } = useUiLang();

function getThemeVars() {
  if (!isDark.value) {
    return {
      theme: 'base' as const,
      themeVariables: {
        fontFamily: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif",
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
  // when onMounted, onContentUpdated, and route.path watchers fire together.
  const targets: Array<{ card: HTMLElement; source: string }> = [];

  blocks.forEach((pre) => {
    const code = pre.querySelector('code');
    const source = (code?.textContent ?? pre.textContent ?? '').trim();
    if (!source) return;
    const wrap = pre.closest('.language-mermaid') ?? pre;
    const fig = document.createElement('figure');
    fig.className = 'xx-mermaid-card';
    fig.dataset.mermaidSource = source;
    fig.innerHTML =
      '<div class="xx-mermaid-stage"></div>' +
      `<figcaption class="xx-mermaid-caption">${isEn.value ? 'Flowchart · Auto-adapts to Rice Paper / Obsidian theme' : '流程图 · 支持宣纸/墨石主题自动适配'}</figcaption>`;
    wrap.replaceWith(fig);
    targets.push({ card: fig, source });
  });

  existing.forEach((fig) => {
    const source = fig.dataset.mermaidSource ?? '';
    if (source) targets.push({ card: fig, source });
  });

  if (!targets.length) return;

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
    flowchart: { htmlLabels: true, curve: 'basis', padding: 18, nodeSpacing: 44, rankSpacing: 48 },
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
    } catch (err) {
      if (!card.isConnected) continue;
      card.classList.add('is-error');
      const msg = err instanceof Error ? err.message : (isEn.value ? 'Syntax error' : '语法解析失败');
      stage.innerHTML = `<pre>${source.replaceAll('<', '&lt;')}</pre><p class="xx-mermaid-err">${isEn.value ? 'Diagram render failed: ' : '流程图渲染失败：'}${msg.replaceAll('<', '&lt;')}</p>`;
    }
  }
}

onMounted(() => renderMermaidBlocks(false));
onContentUpdated(() => renderMermaidBlocks(false));
watch(isDark, () => {
  renderMermaidBlocks(true);
});
watch(
  () => route.path,
  () => {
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
</template>
