---
title: "用 Astro 内容集合打造顺畅的写作工作流"
date: 2026-11-28
description: "从 Markdown frontmatter 到类型安全的内容查询，搭一个简单、可靠且不会阻碍写作的 Astro 博客内容层。"
tags: ["Astro", "Web 开发", "内容管理"]
cover: "./images/cover-astro.png"
coverAlt: "绿色内容面板与轨道线条构成的抽象插画"
featured: true
---

好的写作工具应该尽量隐身。新建一个 Markdown 文件、补全 frontmatter、写下正文，剩下的工作交给构建系统——这正是 Astro 内容集合最吸引我的地方。

## 内容应该只是内容

文章不需要和页面组件混在一起。把所有文章放进 `src/content/blog/`，写作时面对的是一个清晰的目录，而不是路由、状态管理和接口请求。

一个最小但实用的 frontmatter 可以这样设计：

```yaml
---
title: "文章标题"
date: 2026-11-28
description: "用于列表和 SEO 的简短摘要。"
tags: ["Astro", "Web 开发"]
cover: "./images/cover.png"
coverAlt: "准确描述封面画面的替代文本"
---
```

其中 `description` 同时服务于文章列表与搜索结果摘要，`coverAlt` 则提醒我们：封面不只是装饰，也需要可访问性。

## 用集合约束内容

内容集合的价值，在于把“约定”变成真正可检查的 schema。缺少标题、日期写错或忘记封面时，构建会立即指出问题。

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/blog',
  }),
  schema: ({ image }) => z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().max(160),
    tags: z.array(z.string()).min(1),
    cover: image(),
    coverAlt: z.string(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
```

### 图片也进入构建管线

通过 `image()` 校验封面后，可以使用 Astro 的 `<Image />` 组件生成响应式图片。不同尺寸的设备加载不同资源，不必为了首页的一张小卡片下载原始大图。

## 查询保持纯粹

我把所有文章查询集中在一个工具模块里：过滤草稿、按日期倒序、生成标签统计。页面只负责呈现，不在多个组件里重复排序规则。

```ts
const posts = await getCollection('blog', ({ data }) => !data.draft);
const sorted = posts.sort(
  (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
);
```

### 在构建期完成，而不是运行时

这些操作都发生在静态构建阶段。访客得到的是普通 HTML，不必等待客户端请求文章列表，也不会在搜索框出现前先看到一段加载动画。

## 最后，让工具退到幕后

内容系统越复杂，越应该定期问一句：它是否让写作更容易了？

对我而言，理想状态始终是打开编辑器就能开始。类型检查、图片优化、RSS 和 sitemap 都应该是可靠的后台工作，而不是写作之前必须处理的家务。
