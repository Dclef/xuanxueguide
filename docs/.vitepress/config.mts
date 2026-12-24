import { defineConfig } from 'vitepress';

export default defineConfig({
  lang: 'zh-CN',
  title: '玄学指南',
  description: '简约清净的东方命理史论、实操指南与纯前端专业八字排盘工具',
  base: '/',
  cleanUrls: true,
  ignoreDeadLinks: [/^\/docs(?:\/|$)/],
  sitemap: {
    hostname: 'https://xuanxue.dclef.com',
  },
  head: [
    ['link', { rel: 'icon', href: '/favicon.ico' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    [
      'link',
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;600;700&display=swap',
      },
    ],
    [
      'script',
      {},
      `(() => {
  const k = 'vitepress-theme-appearance';
  if (!localStorage.getItem(k)) {
    localStorage.setItem(k, 'light');
  }
})();`,
    ],
    ['script', { async: '', src: 'https://www.googletagmanager.com/gtag/js?id=G-MTZ658KRPR' }],
    [
      'script',
      {},
      `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-MTZ658KRPR');`,
    ],
  ],
  appearance: true,
  themeConfig: {
    logo: '/Bagua.svg',
    siteTitle: '玄学指南',
    nav: [
      { text: '首页', link: '/' },
      { text: '指南', link: '/guide/', activeMatch: '^/guide/' },
      { text: '排盘', link: '/paiban', activeMatch: '^/paiban' },
      {
        text: '工具',
        activeMatch: '^/(calendar|hehun|liuyao|meihua|chenggu)',
        items: [
          { text: '万年历与黄历', link: '/calendar' },
          { text: '八字合婚 · 合盘', link: '/hehun' },
          { text: '六爻纳甲排盘', link: '/liuyao' },
          { text: '梅花易数起卦', link: '/meihua' },
          { text: '袁天罡称骨', link: '/chenggu' },
        ],
      },
      { text: '原文', link: '/docs/', target: '_self' },
      { text: '赞助', link: '/support' },
    ],
    sidebar: {
      '/guide/': [
        { text: '指南总览', link: '/guide/' },
        {
          text: '初阶 · 史论起源',
          collapsed: false,
          items: [
            { text: '初阶总览与书目推荐', link: '/guide/begin/' },
            { text: '命理介绍', link: '/guide/begin/001_ming_history' },
            { text: '阴阳五行学说', link: '/guide/begin/002_yinyang_history' },
            { text: '命理发展历史', link: '/guide/begin/003_ming_history' },
            { text: '神煞、四时和刑冲会和', link: '/guide/begin/004_shensha_orgin' },
            { text: '纳音五行', link: '/guide/begin/005_nayin_orgin' },
            { text: '子平五行', link: '/guide/begin/006_ziping_orgin' },
            { text: '性情和疾病起源', link: '/guide/begin/007_xingqing_jibing_orgin' },
            { text: '六亲和财官起源', link: '/guide/begin/008_liuqin_orgin' },
            { text: '格局起源', link: '/guide/begin/009_geju_orgin' },
            { text: '宋明八字总结', link: '/guide/begin/010_songming_zongjie' },
            { text: '明清八字总结', link: '/guide/begin/011_mingqing_zongjie' },
            { text: '近现代八字总结', link: '/guide/begin/012_moden_zongjie' },
          ],
        },
        {
          text: '进阶 · 实操断法',
          collapsed: false,
          items: [
            { text: '进阶实操导读', link: '/guide/high/' },
            { text: '排八字', link: '/guide/high/001_paiban' },
            { text: '排十神', link: '/guide/high/002_shishen' },
            { text: '看强弱', link: '/guide/high/003_qiangruo' },
            { text: '定格局', link: '/guide/high/004_geju' },
            { text: '取用神', link: '/guide/high/005_yongshen' },
            { text: '论刑冲克合害', link: '/guide/high/006_hecong' },
            { text: '查大运流年', link: '/guide/high/007_dayun' },
            { text: '推六亲', link: '/guide/high/008_liuqin' },
            { text: '评性情', link: '/guide/high/009_xingqin' },
            { text: '断事业', link: '/guide/high/010_shiye' },
            { text: '论女命', link: '/guide/high/011_nv' },
            { text: '富贵吉寿', link: '/guide/high/012_fugui' },
            { text: '贫贱凶夭', link: '/guide/high/013_pinjian' },
            { text: '论疾病', link: '/guide/high/014_jibing' },
            { text: '论性情', link: '/guide/high/015_xingqing' },
            { text: '盲派入门：宾主与做功', link: '/guide/high/016_mangpai' },
          ],
        },
      ],
    },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            noResultsText: '未找到相关内容',
            resetButtonTitle: '清除查询',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
          },
        },
      },
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/Dclef/xuanxueguide' }],
    editLink: {
      pattern: 'https://github.com/Dclef/xuanxueguide/edit/master/docs/:path',
      text: '在 GitHub 上编辑此页',
    },
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    darkModeSwitchLabel: '外观主题',
    lightModeSwitchTitle: '切换到宣纸浅色',
    darkModeSwitchTitle: '切换到墨黑暗色',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '返回顶部',
    notFound: {
      title: '页面未找到',
      quote: '当前地址不存在或构建资源已更新，请返回首页或刷新页面重试。',
      linkLabel: '返回首页',
      linkText: '返回首页',
    },
    footer: {
      message: '内容仅供传统文化学习与命理学研究参考',
      copyright: 'GPL-3.0 Licensed · Dclef',
    },
  },
  markdown: {
    container: {
      tipLabel: '提示',
      warningLabel: '注意',
      dangerLabel: '警示',
      infoLabel: '说明',
      detailsLabel: '展开详情',
    },
  },
});
