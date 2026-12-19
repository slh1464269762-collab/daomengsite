export {};

interface PagefindResult {
  url: string;
  excerpt: string;
  meta: { title?: string };
}

interface PagefindSearch {
  results: Array<{ data: () => Promise<PagefindResult> }>;
}

interface PagefindApi {
  init: () => Promise<void>;
  search: (query: string) => Promise<PagefindSearch>;
}

let teardown: (() => void) | undefined;
let pagefindPromise: Promise<PagefindApi> | undefined;

function loadPagefind(): Promise<PagefindApi> {
  if (!pagefindPromise) {
    pagefindPromise = (async () => {
      const modulePath = '/pagefind/pagefind.js';
      const pagefind = await import(/* @vite-ignore */ modulePath) as PagefindApi;
      await pagefind.init();
      return pagefind;
    })().catch((error) => {
      pagefindPromise = undefined;
      throw error;
    });
  }
  return pagefindPromise;
}

function setupPagefindSearch() {
  teardown?.();
  const input = document.querySelector<HTMLInputElement>('[data-pagefind-input]');
  const form = document.querySelector<HTMLFormElement>('[data-search-form]');
  const status = document.querySelector<HTMLElement>('[data-pagefind-status]');
  const results = document.querySelector<HTMLElement>('[data-pagefind-results]');
  if (!input || !form || !status || !results) return;

  const controller = new AbortController();
  const { signal } = controller;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let version = 0;

  const clearResults = () => { results.replaceChildren(); };
  const showIndexError = () => {
    status.textContent = '搜索索引尚未生成。开发模式请先构建并预览，或先使用文章列表筛选。';
    results.innerHTML = '<a class="text-link" href="/blog/">前往文章列表 →</a>';
  };

  const renderResults = (items: PagefindResult[], query: string) => {
    clearResults();
    status.textContent = items.length ? `找到 ${items.length} 条与“${query}”相关的结果。` : `没有找到与“${query}”相关的内容。`;
    if (!items.length) return;

    const list = document.createElement('div');
    list.className = 'border-t border-line';
    for (const result of items) {
      const article = document.createElement('article');
      article.className = 'pagefind-result border-b border-line py-6';
      const heading = document.createElement('h2');
      heading.className = 'font-display text-xl font-semibold';
      const link = document.createElement('a');
      link.href = result.url;
      link.className = 'transition-colors hover:text-brand';
      link.textContent = result.meta.title || '未命名页面';
      heading.appendChild(link);
      const excerpt = document.createElement('p');
      excerpt.className = 'mt-2 text-sm leading-7 text-muted';
      // Excerpts are generated from our own static content by Pagefind and contain only its highlight markup.
      excerpt.innerHTML = result.excerpt;
      article.append(heading, excerpt);
      list.appendChild(article);
    }
    results.appendChild(list);
  };

  const searchFallback = async (query: string, currentVersion: number) => {
    try {
      const response = await fetch('/search-index.json', { signal });
      if (!response.ok) throw new Error('Article index unavailable');
      const posts = await response.json() as Array<{ title: string; description: string; tags: string[]; content: string; url: string }>;
      const normalizedQuery = query.toLocaleLowerCase('zh-CN');
      const items = posts.filter((post) => (
        `${post.title} ${post.description} ${post.tags.join(' ')} ${post.content}`.toLocaleLowerCase('zh-CN').includes(normalizedQuery)
      )).slice(0, 12).map((post) => ({
        url: post.url,
        excerpt: post.description,
        meta: { title: post.title },
      }));
      if (currentVersion !== version) return;
      renderResults(items, query);
    } catch {
      if (currentVersion === version) showIndexError();
    }
  };

  const search = async () => {
    const query = input.value.trim();
    const currentVersion = ++version;
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);

    if (!query) {
      clearResults();
      status.textContent = '输入关键词，搜索文章、标签和页面。';
      return;
    }
    status.textContent = '正在搜索…';
    try {
      const pagefind = await loadPagefind();
      const response = await pagefind.search(query);
      if (currentVersion !== version) return;
      const items = await Promise.all(response.results.slice(0, 12).map((result) => result.data()));
      if (currentVersion !== version) return;
      renderResults(items, query);
    } catch {
      if (currentVersion === version) await searchFallback(query, currentVersion);
    }
  };

  const debouncedSearch = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(search, 180);
  };
  input.addEventListener('input', debouncedSearch, { signal });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (timer) clearTimeout(timer);
    void search();
  }, { signal });

  const initialQuery = new URLSearchParams(window.location.search).get('q');
  if (initialQuery) {
    input.value = initialQuery;
    void search();
  }
  teardown = () => {
    version += 1;
    if (timer) clearTimeout(timer);
    controller.abort();
  };
}

document.addEventListener('astro:page-load', setupPagefindSearch);
document.addEventListener('astro:before-swap', () => teardown?.());
