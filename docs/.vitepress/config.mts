import { defineConfig } from 'vitepress';

const zhSidebar = [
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
    text: '进阶 · 子平实操',
    collapsed: false,
    items: [
      { text: '子平实操导读', link: '/guide/high/' },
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
      { text: '辅助参考：盲派宾主与做功', link: '/guide/high/016_mangpai' },
    ],
  },
];

const enSidebar = [
  { text: 'Guide Overview', link: '/en/guide/' },
  {
    text: 'Foundations · History & Theory',
    collapsed: false,
    items: [
      { text: 'Overview & Reading List', link: '/en/guide/begin/' },
      { text: 'Introduction to Destiny Studies', link: '/en/guide/begin/001_ming_history' },
      { text: 'Yin-Yang & Five Elements', link: '/en/guide/begin/002_yinyang_history' },
      { text: 'History of Destiny Analysis', link: '/en/guide/begin/003_ming_history' },
      { text: 'ShenSha, Seasons & Interactions', link: '/en/guide/begin/004_shensha_orgin' },
      { text: 'NaYin Five Elements', link: '/en/guide/begin/005_nayin_orgin' },
      { text: 'ZiPing Five Elements', link: '/en/guide/begin/006_ziping_orgin' },
      { text: 'Origins of Temperament & Health', link: '/en/guide/begin/007_xingqing_jibing_orgin' },
      { text: 'Origins of Six Relatives, Wealth & Officer', link: '/en/guide/begin/008_liuqin_orgin' },
      { text: 'Origins of Chart Structures', link: '/en/guide/begin/009_geju_orgin' },
      { text: 'Song–Ming BaZi Summary', link: '/en/guide/begin/010_songming_zongjie' },
      { text: 'Ming–Qing BaZi Summary', link: '/en/guide/begin/011_mingqing_zongjie' },
      { text: 'Modern BaZi Summary', link: '/en/guide/begin/012_moden_zongjie' },
    ],
  },
  {
    text: 'Advanced · ZiPing Reading',
    collapsed: false,
    items: [
      { text: 'ZiPing Guide Overview', link: '/en/guide/high/' },
      { text: 'Charting the Four Pillars', link: '/en/guide/high/001_paiban' },
      { text: 'Mapping the Ten Gods', link: '/en/guide/high/002_shishen' },
      { text: 'Judging Day Master Strength', link: '/en/guide/high/003_qiangruo' },
      { text: 'Determining Structures (Geju)', link: '/en/guide/high/004_geju' },
      { text: 'Selecting the Useful God', link: '/en/guide/high/005_yongshen' },
      { text: 'Clashes, Combines & Harms', link: '/en/guide/high/006_hecong' },
      { text: 'Decadal & Annual Luck', link: '/en/guide/high/007_dayun' },
      { text: 'Reading the Six Relatives', link: '/en/guide/high/008_liuqin' },
      { text: 'Character Analysis', link: '/en/guide/high/009_xingqin' },
      { text: 'Career Analysis', link: '/en/guide/high/010_shiye' },
      { text: 'On Female Charts', link: '/en/guide/high/011_nv' },
      { text: 'Wealth, Status & Longevity', link: '/en/guide/high/012_fugui' },
      { text: 'Adversity & Misfortune', link: '/en/guide/high/013_pinjian' },
      { text: 'On Health & Illness', link: '/en/guide/high/014_jibing' },
      { text: 'On Temperament & Personality', link: '/en/guide/high/015_xingqing' },
      { text: 'Auxiliary: Blind School Notes', link: '/en/guide/high/016_mangpai' },
    ],
  },
];

export default defineConfig({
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
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      title: '玄学指南',
      description: '简约清净的东方命理史论、实操指南与纯前端专业八字排盘工具',
      themeConfig: {
        siteTitle: '玄学指南',
        nav: [
          { text: '首页', link: '/' },
          { text: '指南', link: '/guide/', activeMatch: '^/guide/' },
          { text: '排盘', link: '/paiban', activeMatch: '^/paiban' },
          {
            text: '工具',
            activeMatch: '^/(calendar|hehun|liuyao|meihua|qimen|liuren|chenggu)',
            items: [
              { text: '万年历与黄历', link: '/calendar' },
              { text: '八字合婚 · 合盘', link: '/hehun' },
              { text: '六爻纳甲排盘', link: '/liuyao' },
              { text: '梅花易数起卦', link: '/meihua' },
              { text: '奇门遁甲排盘', link: '/qimen' },
              { text: '大六壬排课', link: '/liuren' },
              { text: '袁天罡称骨', link: '/chenggu' },
            ],
          },
          { text: '原文', link: '/docs/', target: '_self' },
          { text: '赞助', link: '/support' },
        ],
        sidebar: {
          '/guide/': zhSidebar,
        },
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
        langMenuLabel: '切换语言',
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
    },
    en: {
      label: 'English',
      lang: 'en-US',
      link: '/en/',
      title: 'Xuanxue Guide',
      description: 'Minimalist classical Chinese metaphysics guide, BaZi chart engine, and traditional divination tools',
      themeConfig: {
        siteTitle: 'Xuanxue Guide',
        nav: [
          { text: 'Home', link: '/en/' },
          { text: 'Guide', link: '/en/guide/', activeMatch: '^/en/guide/' },
          { text: 'BaZi Chart', link: '/en/paiban', activeMatch: '^/en/paiban' },
          {
            text: 'Tools',
            activeMatch: '^/en/(calendar|hehun|liuyao|meihua|qimen|liuren|chenggu)',
            items: [
              { text: 'Perpetual Calendar', link: '/en/calendar' },
              { text: 'BaZi Synastry', link: '/en/hehun' },
              { text: 'LiuYao Divination', link: '/en/liuyao' },
              { text: 'MeiHua YiShu', link: '/en/meihua' },
              { text: 'Qimen Dunjia', link: '/en/qimen' },
              { text: 'Da Liu Ren', link: '/en/liuren' },
              { text: 'ChengGu Bone Weight', link: '/en/chenggu' },
            ],
          },
          { text: 'Texts (ZH)', link: '/docs/', target: '_self' },
          { text: 'Support', link: '/en/support' },
        ],
        sidebar: {
          '/en/guide/': enSidebar,
        },
        editLink: {
          pattern: 'https://github.com/Dclef/xuanxueguide/edit/master/docs/:path',
          text: 'Edit this page on GitHub',
        },
        outline: { level: [2, 3], label: 'On this page' },
        docFooter: { prev: 'Previous', next: 'Next' },
        darkModeSwitchLabel: 'Appearance',
        lightModeSwitchTitle: 'Switch to Rice Paper light mode',
        darkModeSwitchTitle: 'Switch to Obsidian dark mode',
        sidebarMenuLabel: 'Menu',
        returnToTopLabel: 'Back to top',
        langMenuLabel: 'Change language',
        notFound: {
          title: 'Page Not Found',
          quote: 'This address does not exist or assets were updated. Please return home or refresh.',
          linkLabel: 'Return home',
          linkText: 'Return home',
        },
        footer: {
          message: 'For classical culture study and traditional metaphysics reference only',
          copyright: 'GPL-3.0 Licensed · Dclef',
        },
      },
    },
  },
  themeConfig: {
    logo: '/Bagua.svg',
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
        locales: {
          en: {
            translations: {
              button: { buttonText: 'Search', buttonAriaLabel: 'Search documentation' },
              modal: {
                noResultsText: 'No results found',
                resetButtonTitle: 'Clear query',
                footer: { selectText: 'Select', navigateText: 'Navigate', closeText: 'Close' },
              },
            },
          },
        },
      },
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/Dclef/xuanxueguide' }],
  },
  markdown: {
    container: {
      tipLabel: 'Tip',
      warningLabel: 'Warning',
      dangerLabel: 'Caution',
      infoLabel: 'Note',
      detailsLabel: 'Details',
    },
  },
});
