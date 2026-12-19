# 到梦site · Astro 个人博客

一个内容优先、暖白纸张质感的个人博客模板。使用 **Astro 7 + Tailwind CSS 4**，支持中文排版、深浅色模式、平滑页面切换和完整静态输出。

> 站点「到梦site」，作者苏立浩。9 篇文章为示例内容，可直接替换。评论（Giscus）与访问统计（Umami Cloud）均已配置启用。没有后端服务或数据库。

## 功能

- 首页：个人简介、精选最新文章、热门标签
- 文章列表：响应式卡片、即时关键词搜索（按 `/` 聚焦搜索框）
- 文章详情：封面、阅读时间、标签、上一篇 / 下一篇、复制文章链接
- 文章目录：桌面端右侧悬浮与滚动高亮，移动端折叠目录
- Markdown 内容集合：frontmatter 类型校验、草稿过滤
- Shiki 双主题代码高亮与代码复制
- 深色 / 浅色 / 跟随系统，使用 `localStorage` 记忆选择
- Astro Client Router 平滑过渡，支持减少动态效果的系统设置
- 标签总览与独立的标签文章页
- Pagefind 全站静态搜索：右上角图标横向展开，显示最新文章与热门标签，无需搜索服务器
- 可配置的 Giscus 评论（GitHub Discussions）
- 可选 Umami / Plausible 访问统计，未配置时不加载
- 完整 SEO：canonical、Open Graph、Twitter Card、JSON-LD
- 构建时自动生成每篇文章的 1200×630 Open Graph 分享图
- RSS、 sitemap、 robots.txt、404 页面
- 本地封面与 Astro 响应式图片优化，不依赖随机网络图片

## 本地运行

### 环境要求

- Node.js **22.23.4 或更高版本**（推荐当前 LTS）
- npm 9.6.5 或更高版本

### 启动开发服务器

如果终端位于本工作区根目录：

```bash
cd personal-blog
npm install
npm run dev
```

如果已经进入 `personal-blog`，只需执行后两条命令。

Windows PowerShell 如果提示“禁止运行 `npm.ps1`”，不需要修改系统执行策略，把 `npm` 换成 `npm.cmd` 即可：

```powershell
npm.cmd install
npm.cmd run dev
```

打开终端显示的地址，默认是：

```text
http://localhost:4321
```

修改 `.astro`、`.ts`、`.css` 或 Markdown 文件后，开发服务器会自动更新。局域网预览可执行：

```bash
npm run dev -- --host 0.0.0.0
```

### 类型检查、构建与预览

```bash
npm run check       # Astro、TypeScript 与内容 schema 检查
npm run build       # 生成 OG 图、静态站点和 Pagefind 索引到 dist/
npm run test:build  # 检查构建后的内部链接、图片和锚点
npm run preview     # 本地预览构建结果，默认 http://localhost:4321
```

部署时将 `dist/` 发布到任意静态托管服务即可。

Pagefind 索引在构建后生成。`npm run dev` 中的搜索页会使用轻量文章索引作为回退；要体验包含页面和标签的完整 Pagefind 搜索，请使用 `npm run build && npm run preview`。文章列表页的即时筛选也可正常使用。

## 写一篇新文章

在 `src/content/blog/` 新建一个 `.md` 文件，例如 `my-first-post.md`：

```markdown
---
title: "我的第一篇文章"
date: 2026-12-18
description: "一句适合文章列表和搜索结果的摘要，建议控制在 80 字以内。"
tags: ["随笔", "写作"]
cover: "./images/cover-garden.png"
coverAlt: "准确描述封面图片内容的替代文本"
featured: false
draft: false
---

这里开始写正文。页面标题会自动使用 frontmatter 的 title，正文不要再写一级标题。

## 第一个章节

内容……

### 一个子章节

二、三级标题会自动进入文章目录。
```

### frontmatter 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 文章标题 |
| `date` | 是 | 发布日期，支持 `YYYY-MM-DD` |
| `description` | 是 | 摘要，同时用于 SEO，最长 160 字符 |
| `tags` | 是 | 至少一个标签 |
| `cover` | 是 | 相对于当前 Markdown 的本地图片路径 |
| `coverAlt` | 是 | 封面的无障碍替代文本 |
| `featured` | 否 | 首页精选候选，默认 `false` |
| `draft` | 否 | 设为 `true` 后不生成页面，默认 `false` |

建议把新封面放入 `src/content/blog/images/`。`image()` schema 会检查图片，Astro 会输出多尺寸优化资源。草稿仍保留在源目录，但不会进入页面、RSS 或 sitemap。

## 修改为自己的信息

### 1. 站点资料

编辑 `src/site.ts`：

- `name` / `shortName`：站点名称
- `author`：作者名
- `description`：默认 SEO 与 RSS 描述
- `email` / `github` / `location`：联系方式和位置
- `nav`：顶部导航

同时修改 `src/pages/index.astro` 和 `src/pages/about.astro` 中的个人介绍。

### 2. 正式域名

当前配置为已上线的 `https://daomengsite.pages.dev`（`astro.config.mjs` 的 `site` 与 `src/site.ts` 的 `url`）。它统一影响 canonical、Open Graph、RSS、robots.txt 和 sitemap，确保这些链接实际可访问。将来注册并绑定 `daomengsite.com` 后，把两处同步改成自定义域名并重新构建部署即可。

### 3. 配色与字体

- 颜色变量：`src/styles/global.css` 顶部的 `:root` 与 `html.dark`
- 当前主色：咖啡棕 `#7c4a2d`；强调色：焦糖棕 `#a85b28`；白底棕色点缀
- 标题：Noto Serif SC；正文与界面：Inter，中文正文回退到系统中文字体
- 字体自托管：`@fontsource-variable/inter` 与 `@fontsource-variable/noto-serif-sc`，在 `src/layouts/BaseLayout.astro` 引入，无 Google Fonts 外链

字体文件随构建打包为本地 woff2，并设置 `font-display: swap`，加载期间自动使用系统回退字体；中文按 unicode-range 分片按需加载，不再依赖 Google Fonts。

## RSS 与 sitemap

构建后自动生成：

- `/rss.xml`
- `/sitemap-index.xml`
- `/sitemap-0.xml`
- `/robots.txt`

新增公开文章后重新构建即可，无需手工维护这些文件。

RSS 的可见入口默认隐藏，避免普通访客误点。`/feed/` 订阅说明页保留直链访问，可阅读文章列表并一键复制 RSS 地址，但设置了 `noindex` 且不写入 sitemap。`/rss.xml` 保留标准 XML 和 XML MIME 类型，供 Feedly、Inoreader、Follow 等阅读器订阅。注意：隐藏入口不是权限控制，拿到直链的人仍可访问。

## 评论：Giscus

评论使用 Giscus 和 GitHub Discussions，文章通过 pathname 关联讨论。先在 GitHub 仓库启用 Discussions、安装 Giscus App，再从 https://giscus.app/ 获取配置。

复制 `.env.example` 为 `.env`，填写：

```bash
PUBLIC_GISCUS_REPO="owner/repository"
PUBLIC_GISCUS_REPO_ID="你的仓库 ID"
PUBLIC_GISCUS_CATEGORY="General"
PUBLIC_GISCUS_CATEGORY_ID="你的分类 ID"
```

重启开发服务器或重新构建后生效。四项必须全部填写；未配置时生产页面不会加载 Giscus。评论会跟随网站的深浅色主题。

## 访问统计：Umami 或 Plausible

统计是可选项，只需配置一种。未配置时不会发出任何统计请求。**本站已启用 Umami Cloud**（Website ID 已写入 `.env`）。以下为通用配置说明：

Umami：

```bash
PUBLIC_ANALYTICS_PROVIDER="umami"
PUBLIC_ANALYTICS_WEBSITE_ID="你的 Website ID"
# 使用 Umami Cloud 时可省略；自托管时填写脚本地址：
PUBLIC_ANALYTICS_SCRIPT_URL="https://analytics.example.com/script.js"
```

Plausible：

```bash
PUBLIC_ANALYTICS_PROVIDER="plausible"
PUBLIC_ANALYTICS_DOMAIN="blog.example.com"
# 官方服务可省略；自托管时填写脚本地址：
PUBLIC_ANALYTICS_SCRIPT_URL="https://plausible.example.com/js/script.js"
```

修改环境变量后需要重启或重新构建。公开统计脚本只包含配置 ID，不要把 secret/API key 放进 `PUBLIC_*` 变量。

## 自动 Open Graph 分享图

`scripts/generate-og-images.mjs` 会读取每篇 Markdown 的标题、日期、标签和本地封面，输出：

- `public/og/blog/<文章 ID>.png`：每篇文章的 1200×630 分享图
- `public/og-default.png`：站点默认分享图

可单独执行：

```bash
npm run generate:og
```

`npm run build` 会自动执行该脚本，因此新增或修改文章后无需手工制作分享图。脚本使用 Sharp 和系统字体，可通过 `OG_FONT_FAMILY` 指定字体；跨平台部署时请确保构建环境安装中文字体，例如 Noto Sans CJK SC。

## 浏览器测试（可选）

先构建，再执行：

```bash
npm run build
npx playwright install chromium  # 第一次运行测试时安装浏览器
npm run test:e2e
```

如果系统已安装 Edge，可复用它而不下载 Chromium。PowerShell：

```powershell
$env:PLAYWRIGHT_CHANNEL = "msedge"
npm run test:e2e
```

测试覆盖首页、文章筛选、Pagefind 搜索、主题持久化、文章目录与代码复制、标签路由、移动端导航、滚动动画、OG 图片、RSS 和 sitemap。

## 目录结构

```text
personal-blog/
├── public/                    # 静态资源、默认 OG 图、头像、图标
├── scripts/
│   ├── generate_covers.py     # 可选：示例封面生成脚本（需要 Pillow）
│   ├── generate-og-images.mjs # 自动 OG 分享图（Sharp）
│   └── validate-build.mjs     # 静态链接与锚点检查
├── src/
│   ├── components/            # 导航、页脚、文章卡片、标签、TOC
│   ├── content/blog/          # Markdown 文章与本地封面
│   ├── layouts/BaseLayout.astro
│   ├── pages/
│   │   ├── index.astro        # 首页
│   │   ├── about.astro        # 关于我
│   │   ├── blog/              # 文章列表和动态文章详情
│   │   ├── search.astro       # Pagefind 全站搜索
│   │   ├── tags/              # 标签总览和动态标签页
│   │   ├── rss.xml.ts
│   │   └── robots.txt.ts
│   ├── scripts/               # 主题、菜单、搜索、TOC、复制交互
│   ├── styles/global.css      # Tailwind 与全局排版
│   ├── utils/blog.ts          # 查询、日期、标签、阅读时间
│   ├── content.config.ts      # 内容集合和 frontmatter schema
│   └── site.ts                # 个人资料与导航
├── tests/blog.spec.ts
├── astro.config.mjs
├── playwright.config.ts
└── package.json
```

## 部署提示

这是纯静态项目，适用于 Cloudflare Pages、Netlify、Vercel、GitHub Pages 或普通 Nginx。构建命令使用 `npm run build`，输出目录使用 `dist`。

如果部署到 GitHub Pages 的子路径（例如 `/blog/`），还需要在 Astro 配置中设置 `base`，并相应检查站内资源路径；独立域名或根路径部署不需要额外设置。
