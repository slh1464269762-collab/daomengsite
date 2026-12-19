---
title: "用 Astro 搭建个人博客的记录"
date: 2026-12-10
description: "从零搭建一个极简博客的完整流程，以及踩过的几个坑。"
tags: ["Astro", "博客"]
cover: "./images/cover-astro.png"
coverAlt: "棕色内容面板与轨道线条构成的抽象插画"
draft: false
---

## 为什么选 Astro

博客本质是内容网站：文章是静态的，访问要快，维护要省心。Astro 默认输出零 JavaScript 的静态页面，加载速度很好，写作用 Markdown 即可。

## 基本流程

1. 初始化项目：`npm create astro@latest`
2. 安装 Tailwind：`npx astro add tailwind`
3. 在 `src/content/blog/` 下写文章
4. 推送到 GitHub，由 Cloudflare Pages 自动构建部署

## 踩过的坑

- **日期格式**：frontmatter 里的日期要写成 `2026-12-10` 这种标准格式，否则 schema 校验会报错。
- **图片路径**：放在 `src/assets/` 里通过组件引用，才能享受自动压缩；放在 `public/` 则不会被处理。
- **部署目录**：构建输出是 `dist`，填错会导致线上空白页。

## 小结

先把文章发出去，再慢慢调样式。博客的价值在内容，不在主题。
