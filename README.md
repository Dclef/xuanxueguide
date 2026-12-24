# 玄学指南

基于 **纯 VitePress 1.6 + Vue 3 + Mermaid** 构建的静态东方命理入门指南，内置仿问真八字专业细盘结构的纯前端 **八字排盘工作台**（`/paiban`）。

- 线上站点：[https://xuanxue.dclef.com](https://xuanxue.dclef.com)
- 古籍原文：[https://xuanxue.dclef.com/docs/](https://xuanxue.dclef.com/docs/)（部署时自动拉取并合并 [Dclef/xuanxuedocs](https://github.com/Dclef/xuanxuedocs)）
- 排盘引擎：[Dclef/bazi](https://github.com/Dclef/bazi)（MIT，内置于 `docs/.vitepress/theme/lib/bazi/`，已修复 `matchedDaYun.getXiaoYun()` 小运读取）

## 本地开发与构建

```bash
npm install
npm run dev         # 本地开发预览
npm run docs:build  # 构建纯静态产物至 docs/.vitepress/dist
npm run preview     # 预览构建产物 (4321)
```

## 目录说明

- `docs/`：Markdown 指南正文、首页（`index.md`）、排盘页（`paiban.md`）、赞助页（`support.md`）
- `docs/.vitepress/config.mts`：VitePress 站点配置、导航、侧边栏与本地搜索
- `docs/.vitepress/theme/Layout.vue`：默认主题扩展与宣纸/墨石双主题 Mermaid 流程图按需渲染
- `docs/.vitepress/theme/components/HeritageHome.vue`：极简宣纸首页与实时干支历法
- `docs/.vitepress/theme/components/PaibanWorkspace.vue`：专业细盘 / 基本排盘 / 基本信息三视图工作台
- `docs/.vitepress/theme/lib/`：`Dclef/bazi` 内核、12 节气流月与 `旺相休囚死` 辅助函数、Canvas 2D PNG 导出
- `.github/workflows/deploy-docs.yml`：GitHub Actions 官方 Pages 纯静态部署

## 反馈与赞助

- [提交 Issue](https://github.com/Dclef/xuanxueguide/issues/new)
- [Fork & PR](https://github.com/Dclef/xuanxueguide/pulls)
- 赞助页：[/support](https://xuanxue.dclef.com/support)

![](https://cdn.jsdelivr.net/gh/dclef/CDN/renpy/support.png)
