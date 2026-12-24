<script setup lang="ts">
import { useData, useRoute } from 'vitepress';
import { onMounted, ref, watch } from 'vue';

const { isDark, frontmatter } = useData();
const route = useRoute();
const containerEl = ref<HTMLElement | null>(null);

function currentGiscusTheme(): string {
  return isDark.value ? 'dark_dimmed' : 'light';
}

function mountGiscus() {
  if (typeof window === 'undefined' || !containerEl.value) return;
  if (frontmatter.value.comment === false) return;

  containerEl.value.innerHTML = '';

  const script = document.createElement('script');
  script.src = 'https://giscus.app/client.js';
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.setAttribute('data-repo', 'Dclef/xuanxueguide');
  script.setAttribute('data-repo-id', 'R_kgDOKH40cA');
  script.setAttribute('data-category', 'Announcements');
  script.setAttribute('data-category-id', 'DIC_kwDOKH40cM4CYqBc');
  script.setAttribute('data-mapping', 'pathname');
  script.setAttribute('data-strict', '0');
  script.setAttribute('data-reactions-enabled', '1');
  script.setAttribute('data-emit-metadata', '0');
  script.setAttribute('data-input-position', 'top');
  script.setAttribute('data-theme', currentGiscusTheme());
  script.setAttribute('data-lang', 'zh-CN');
  script.setAttribute('data-loading', 'lazy');

  containerEl.value.appendChild(script);
}

function syncGiscusTheme() {
  if (typeof window === 'undefined' || !containerEl.value) return;
  const iframe = containerEl.value.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
  if (!iframe?.contentWindow) return;
  iframe.contentWindow.postMessage(
    { giscus: { setConfig: { theme: currentGiscusTheme() } } },
    'https://giscus.app',
  );
}

onMounted(() => {
  mountGiscus();
});

watch(
  () => route.path,
  () => {
    mountGiscus();
  },
);

watch(isDark, () => {
  syncGiscusTheme();
});
</script>

<template>
  <section
    v-if="frontmatter.comment !== false"
    class="xx-giscus-wrap"
    aria-label="评论交流区"
  >
    <div class="xx-giscus-head">
      <span class="xx-giscus-title">交流讨论</span>
      <span class="xx-giscus-sub">使用 GitHub 账号参与本页留言与勘误</span>
    </div>
    <div ref="containerEl" class="xx-giscus-host"></div>
  </section>
</template>
