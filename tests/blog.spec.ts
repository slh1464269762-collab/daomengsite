import { test, expect } from '@playwright/test';
import sharp from 'sharp';

test('home page renders the introduction, latest posts and SEO metadata', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/到梦site/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('把日常写成注脚');
  await expect(page.locator('article')).toHaveCount(4);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://daomengsite.pages.dev/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://daomengsite.pages.dev/og-default.png');
});

test('new sample posts are the latest three and the homepage intro is updated', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('记录学习与工作中的技术笔记。', { exact: true })).toBeVisible();
  const latestSection = page.locator('section').filter({ has: page.getByRole('heading', { name: '继续阅读', exact: true }) });
  await expect(latestSection.locator('article h3')).toHaveText([
    '一篇讲清楚 JavaScript 闭包',
    'Git 常用命令速查',
    '用 Astro 搭建个人博客的记录',
  ]);
});

test('new sample posts render details, tags, TOC, code highlighting and reading time', async ({ page }) => {
  const cases = [
    { slug: 'javascript-closure', title: '一篇讲清楚 JavaScript 闭包', tag: 'JavaScript', toc: 5, code: true },
    { slug: 'git-cheatsheet', title: 'Git 常用命令速查', tag: 'Git', toc: 4, code: true },
    { slug: 'astro-blog-setup', title: '用 Astro 搭建个人博客的记录', tag: '博客', toc: 4, code: false },
  ];
  for (const item of cases) {
    await page.goto(`/blog/${item.slug}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(item.title);
    await expect(page.locator('article header').getByText(/约 \d+ 分钟/)).toBeVisible();
    await expect(page.locator('nav[aria-label="文章目录"] [data-toc-link]')).toHaveCount(item.toc);
    if (item.code) {
      await expect(page.locator('.article-body pre.astro-code').first()).toBeVisible();
      await expect(page.locator('.code-copy').first()).toBeAttached();
    }
    await page.goto(`/tags/${encodeURIComponent(item.tag)}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(item.tag);
    await expect(page.locator('article')).toHaveCount(1);
    await expect(page.locator('article h2')).toHaveText(item.title);
  }
});

test('article search filters results and can be cleared', async ({ page }) => {
  await page.goto('/blog/');
  const items = page.locator('[data-search-item]');
  await expect(items).toHaveCount(9);
  await page.getByLabel('搜索文章标题、摘要或标签').fill('Astro');
  await expect(page.locator('[data-search-item]:visible')).toHaveCount(2);
  await expect(page.locator('[data-search-status]')).toContainText('找到 2 篇');
  await page.getByLabel('搜索文章标题、摘要或标签').fill('没有这篇文章');
  await expect(page.locator('[data-search-empty]')).toBeVisible();
  await page.locator('[data-empty-clear]').click();
  await expect(page.locator('[data-search-item]:visible')).toHaveCount(9);
});

test('theme toggle persists across reloads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await page.locator('[data-theme-toggle]').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('meta[data-theme-color]')).toHaveAttribute('content', '#191411');
  await page.locator('nav[aria-label="主导航"]').getByRole('link', { name: '文章' }).click();
  await expect(page).toHaveURL(/\/blog\/$/);
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');
});

test('theme toggle reveals the new theme in a circle from the button', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.locator('[data-theme-toggle]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme-transition', 'expand');

  const geometry = await page.evaluate(() => {
    const style = document.documentElement.style;
    return {
      radius: Number.parseFloat(style.getPropertyValue('--theme-radius')),
      animation: getComputedStyle(document.documentElement, '::view-transition-new(root)').animationName,
    };
  });
  expect(geometry.radius).toBeGreaterThan(500);
  expect(geometry.animation).toBe('theme-expand');
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('html')).not.toHaveAttribute('data-theme-transition', 'expand', { timeout: 3000 });
});

test('reduced motion uses only a short theme cross-fade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('[data-theme-toggle]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme-transition', 'fade');
  const animation = await page.evaluate(() => getComputedStyle(document.documentElement, '::view-transition-new(root)').animationName);
  expect(animation).toBe('vt-fade-in');
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('html')).not.toHaveAttribute('data-theme-transition', 'fade', { timeout: 3000 });
});

test('article page includes a working TOC, highlighted code and copy controls', async ({ page }) => {
  await page.goto('/blog/astro-content-collections/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Astro');
  await expect(page.locator('nav[aria-label="文章目录"] [data-toc-link]')).toHaveCount(6);
  await expect(page.locator('.astro-code').first()).toBeVisible();
  await expect(page.locator('.code-copy').first()).toBeAttached();
  await expect(page.locator('meta[property="article:published_time"]')).toBeAttached();
  await page.locator('nav[aria-label="文章目录"] [data-toc-link]').first().click();
  await expect.poll(() => decodeURIComponent(page.url())).toMatch(/#内容应该只是内容$/);
  await page.locator('.code-copy').first().click();
  await expect(page.locator('.code-copy').first()).toHaveText('已复制');
  await expect(page.locator('[data-copy-status]')).toHaveText('代码已复制到剪贴板。');
});

test('tag index links to filtered tag pages', async ({ page }) => {
  await page.goto('/tags/');
  await page.getByRole('link', { name: /^Astro/ }).click();
  await expect(page).toHaveURL(/\/tags\/Astro\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Astro');
  await expect(page.locator('article')).toHaveCount(2);
  await page.goto('/tags/%E6%95%B0%E5%AD%97%E8%8A%B1%E5%9B%AD/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('数字花园');
  await expect(page.locator('article')).toHaveCount(2);
});

test('mobile navigation works without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('[data-menu-toggle]').click();
  await expect(page.locator('[data-mobile-menu]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-mobile-menu]')).toBeHidden();
  await expect(page.locator('[data-menu-toggle]')).toBeFocused();
  await page.locator('[data-menu-toggle]').click();
  await page.locator('[data-mobile-menu]').getByRole('link', { name: '文章' }).click();
  await expect(page).toHaveURL(/\/blog\/$/);
  await expect(page.locator('[data-mobile-menu]')).toBeHidden();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('sticky navigation becomes frosted after scrolling', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('[data-site-header]');
  await expect(header).toHaveCSS('position', 'sticky');
  await expect(header).toHaveAttribute('data-scrolled', 'false');
  await page.evaluate(() => window.scrollTo(0, 500));
  await expect(header).toHaveAttribute('data-scrolled', 'true');
  await expect(header).toHaveCSS('backdrop-filter', /blur\(18px\)/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(header).toHaveAttribute('data-scrolled', 'false');
});

test('items reveal in sequence on scroll and reduced motion keeps them visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto('/blog/');
  const lastCard = page.locator('[data-search-item]').last();
  await expect(lastCard).toHaveClass(/reveal-pending/);
  await expect(lastCard).toHaveCSS('opacity', '0');
  await lastCard.scrollIntoViewIfNeeded();
  await expect(lastCard).toHaveCSS('opacity', '1');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tags/');
  const lastTag = page.locator('[data-reveal-group] > a').last();
  await expect(lastTag).toHaveCSS('opacity', '1');
  await expect(lastTag).not.toHaveClass(/reveal-pending/);
});

test('Pagefind searches the built site and opens a result', async ({ page, request }) => {
  const index = await request.get('/pagefind/pagefind.js');
  expect(index.status()).toBe(200);
  await page.goto('/');
  await page.getByRole('link', { name: '打开全站搜索' }).click();
  await page.getByLabel('搜索全站内容').fill('Astro');
  await expect(page.locator('[data-header-search-status]')).toContainText('找到', { timeout: 15_000 });
  const result = page.locator('[data-header-search-results] a[href="/blog/astro-content-collections/"]');
  await expect(result).toBeVisible();
  await result.click();
  await expect(page).toHaveURL(/\/blog\/astro-content-collections\/$/);
});

test('header search expands and shows multi-line recommendations', async ({ page }) => {
  await page.goto('/');
  const container = page.locator('[data-header-search]');
  const form = page.locator('[data-header-search-form]');
  await expect(form).toHaveCSS('width', '0px');
  await page.getByRole('link', { name: '打开全站搜索' }).click();
  await expect(container).toHaveAttribute('data-open', 'true');
  await expect(page.getByLabel('搜索全站内容')).toBeFocused();
  await expect.poll(() => form.evaluate((element) => element.getBoundingClientRect().width)).toBeGreaterThan(200);
  await expect(page.locator('.header-search-shell')).toHaveCSS('border-top-width', '1px');
  await expect(page.getByLabel('搜索全站内容')).toHaveCSS('outline-style', 'none');
  await expect(page.getByLabel('搜索全站内容')).toHaveCSS('box-shadow', 'none');
  await expect(page.locator('[data-search-default]')).toContainText('推荐内容');
  await expect(page.locator('.header-search-recommendation')).toHaveCount(3);
  await expect(page.locator('[data-search-default]')).toContainText('热门标签');
  await page.keyboard.press('Escape');
  await expect(container).toHaveAttribute('data-open', 'false');
  await expect(page.getByRole('link', { name: '打开全站搜索' })).toBeFocused();
});

test('expanded header search fits a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('link', { name: '打开全站搜索' }).click();
  await expect(page.getByLabel('搜索全站内容')).toBeVisible();
  await expect(page.locator('[data-search-popover]')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    pageWidth: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    popoverWidth: document.querySelector<HTMLElement>('[data-search-popover]')!.getBoundingClientRect().width,
  }));
  expect(dimensions.pageWidth).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.popoverWidth).toBeLessThanOrEqual(dimensions.viewport - 32);
});

test('search falls back to the article index when Pagefind is unavailable', async ({ page }) => {
  await page.route('**/pagefind/pagefind.js', (route) => route.abort());
  await page.goto('/');
  await page.getByRole('link', { name: '打开全站搜索' }).click();
  await page.getByLabel('搜索全站内容').fill('Astro');
  await expect(page.locator('[data-header-search-status]')).toContainText('找到', { timeout: 15_000 });
  await expect(page.locator('[data-header-search-results]').getByRole('link', { name: '用 Astro 内容集合打造顺畅的写作工作流' })).toBeVisible();
});

test('article OG images exist, Giscus and Umami load when configured, Plausible stays off', async ({ page, request }) => {
  await page.goto('/blog/astro-content-collections/');
  const imageUrl = 'https://daomengsite.pages.dev/og/blog/astro-content-collections.png';
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', imageUrl);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', imageUrl);
  const image = await request.get('/og/blog/astro-content-collections.png');
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toContain('image/png');
  await expect(page.locator('[data-giscus]')).toHaveCount(1);
  await expect(page.locator('script[src*="giscus.app/client.js"]')).toHaveCount(1);
  const umami = page.locator('script[src*="cloud.umami.is/script.js"]');
  await expect(umami).toHaveCount(1);
  await expect(umami).toHaveAttribute('data-website-id', '375a7e8f-e867-41ff-8d37-16f430f193e6');
  await expect(page.locator('script[src*="plausible"]')).toHaveCount(0);
  await expect(page.locator('[data-giscus-disabled]')).toHaveCount(0);
});

test('RSS, sitemap and robots endpoints are generated', async ({ request }) => {
  const rss = await request.get('/rss.xml');
  expect(rss.status()).toBe(200);
  const rssText = await rss.text();
  expect(rssText).toContain('<rss');
  expect((rssText.match(/<item>/g) ?? []).length).toBe(9);
  expect(rssText).not.toContain('<readingTime>');

  const sitemap = await request.get('/sitemap-index.xml');
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain('sitemap-0.xml');
  const sitemapPages = await request.get('/sitemap-0.xml');
  expect(sitemapPages.status()).toBe(200);
  expect(await sitemapPages.text()).toContain('astro-content-collections');

  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain('https://daomengsite.pages.dev/sitemap-index.xml');
});

test('subscription page is readable and RSS stays a standard XML feed', async ({ page, request }) => {
  const response = await request.get('/rss.xml');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('xml');
  const xml = await response.text();
  expect((xml.match(/<item>/g) ?? []).length).toBe(9);

  await page.goto('/feed/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('让新文章，主动来找你');
  await expect(page.locator('code')).toHaveText('https://daomengsite.pages.dev/rss.xml');
  await expect(page.locator('main article')).toHaveCount(9);
  await page.getByRole('button', { name: '复制 RSS 地址' }).click();
  await expect(page.locator('[data-feed-copy-status]')).toContainText('RSS 地址已复制');
  await page.getByRole('link', { name: 'Git 常用命令速查', exact: true }).click();
  await expect(page).toHaveURL(/\/blog\/git-cheatsheet\/$/);
});

test('RSS entry points are hidden while direct feed access remains available', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: '订阅 RSS' })).toHaveCount(0);
  await expect(page.locator('footer').getByRole('link', { name: 'RSS', exact: true })).toHaveCount(0);

  await page.goto('/feed/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('让新文章，主动来找你');

  const sitemap = await request.get('/sitemap-0.xml');
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).not.toContain('/feed/');
  const rss = await request.get('/rss.xml');
  expect(rss.status()).toBe(200);
  expect(rss.headers()['content-type']).toContain('xml');
});

test('pages keep a single h1, do not skip heading levels and provide image alt text', async ({ page }) => {
  for (const path of ['/', '/blog/', '/tags/', '/tags/Astro/', '/about/', '/search/', '/blog/astro-content-collections/']) {
    await page.goto(path);
    const levels = await page.locator('main :is(h1,h2,h3,h4,h5,h6)').evaluateAll(
      (nodes) => nodes.map((node) => Number(node.tagName.slice(1))),
    );
    expect(levels.filter((level) => level === 1), `h1 count on ${path}`).toHaveLength(1);
    expect(levels[0], `first heading on ${path}`).toBe(1);
    for (let index = 1; index < levels.length; index += 1) {
      expect(levels[index], `heading jump on ${path}`).toBeLessThanOrEqual(levels[index - 1] + 1);
    }
    const missingAlt = await page.locator('img:not([alt])').count();
    expect(missingAlt, `image without alt on ${path}`).toBe(0);
  }
});

test('404 page returns the 404 status and offers a way home', async ({ page, request }) => {
  const response = await request.get('/this-page-does-not-exist/');
  expect(response.status()).toBe(404);
  await page.goto('/this-page-does-not-exist/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('这一页，暂时不在花园里');
  await page.getByRole('link', { name: '返回首页' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('把日常写成注脚');
});

test('client router persists the header and slides the active indicator', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('header[data-astro-transition-persist="site-header"]');
  await expect(header).toHaveCount(1);
  await header.evaluate((el) => el.setAttribute('data-vt-marker', 'kept'));
  await expect(page.locator('nav[data-desktop-nav] [data-nav-link][aria-current="page"]')).toHaveText('首页');
  await expect(page.locator('.nav-indicator')).toHaveAttribute('data-ready', '');

  await page.locator('nav[data-desktop-nav]').getByRole('link', { name: '文章' }).click();
  await expect(page).toHaveURL(/\/blog\/$/);

  // The same DOM node survived the navigation (a fresh render would drop the marker).
  await expect(page.locator('header[data-vt-marker="kept"]')).toHaveCount(1);
  await expect(page.locator('nav[data-desktop-nav] [data-nav-link][aria-current="page"]')).toHaveText('文章');

  // The underline's transform is aligned with the newly active link.
  const position = await page.evaluate(() => {
    const nav = document.querySelector<HTMLElement>('[data-desktop-nav]')!;
    const active = nav.querySelector<HTMLElement>('[data-nav-link][aria-current="page"]')!;
    const indicator = document.querySelector<HTMLElement>('.nav-indicator')!;
    return { left: active.offsetLeft, style: indicator.getAttribute('style') || '' };
  });
  expect(position.style).toContain(`translateX(${position.left}px)`);

  // Fresh navigation returns the page to the top.
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('post titles share a view-transition-name between list and detail', async ({ page }) => {
  await page.goto('/blog/');
  const listName = await page
    .locator('h2', { hasText: '用 Astro 内容集合打造顺畅的写作工作流' })
    .evaluate((el) => getComputedStyle(el).viewTransitionName);
  expect(listName).toBe('post-title-astro-content-collections');

  await page.goto('/blog/astro-content-collections/');
  const detailName = await page.locator('h1').evaluate((el) => getComputedStyle(el).viewTransitionName);
  expect(detailName).toBe('post-title-astro-content-collections');
});

test('back navigation restores the previous scroll position', async ({ page }) => {
  await page.goto('/blog/');
  await page.evaluate(() => window.scrollTo(0, 900));
  // Let the router's scroll listener settle before navigating away.
  await page.waitForTimeout(400);
  const anchor = await page.evaluate(() => window.scrollY);
  expect(anchor).toBeGreaterThan(500);

  await page.locator('nav[data-desktop-nav]').getByRole('link', { name: '关于' }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

  await page.goBack();
  await expect(page).toHaveURL(/\/blog\/$/);
  // Astro's built-in scroll restoration returns to the previous in-page position
  // (not the top, as on a fresh forward navigation). The exact pixel is governed
  // by the router's scroll listener, so assert the semantic rather than a value.
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
});

test('site uses the square logo as favicon, the full logo as header brand, and the personal avatar for profile images', async ({ page, request }) => {
  for (const path of ['/favicon.ico', '/favicon-32x32.png', '/favicon-16x16.png', '/apple-touch-icon.png', '/site.webmanifest']) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
  const icon = await sharp(await (await request.get('/favicon-32x32.png')).body()).raw().toBuffer({ resolveWithObject: true });
  for (const [x, y] of [[0, 0], [icon.info.width - 1, 0], [0, icon.info.height - 1], [icon.info.width - 1, icon.info.height - 1], [icon.info.width / 2, 0]]) {
    const offset = (Math.floor(y) * icon.info.width + Math.floor(x)) * icon.info.channels;
    expect(icon.data[offset], `red channel at favicon edge ${x},${y}`).toBeLessThan(80);
  }
  await page.goto('/');
  await expect(page.locator('link[rel="icon"][href="/favicon.ico?v=2"]')).toHaveCount(1);
  const brandLink = page.locator('header a[aria-label="到梦site首页"]');
  await expect(brandLink.locator('img.brand-logo-light')).toHaveAttribute('alt', '');
  await expect(brandLink.locator('img.brand-logo-light')).toHaveAttribute('src', /brand-logo\./);
  await expect(brandLink.locator('img.brand-logo-dark')).toHaveAttribute('src', /brand-logo-dark\./);
  await expect(brandLink.locator('img.brand-logo-light')).toBeVisible();
  await expect(brandLink.locator('img.brand-logo-dark')).toBeHidden();
  await page.locator('[data-theme-toggle]').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(brandLink.locator('img.brand-logo-light')).toBeHidden();
  await expect(brandLink.locator('img.brand-logo-dark')).toBeVisible();
  await expect(page.locator('aside img')).toHaveAttribute('alt', '苏立浩的头像');
  await expect(page.locator('aside img')).toHaveAttribute('src', /avatar\./);

  await page.goto('/about/');
  await expect(page.locator('main img')).toHaveAttribute('alt', '苏立浩的头像');
  await expect(page.locator('main img')).toHaveAttribute('src', /avatar\./);

  await page.goto('/blog/astro-content-collections/');
  await expect(page.locator('main footer img')).toHaveAttribute('alt', '苏立浩的头像');
  await expect(page.locator('main footer img')).toHaveAttribute('src', /avatar\./);
});
