export {};

interface SearchResult {
  url: string;
  excerpt: string;
  meta: { title?: string };
}

interface SearchResponse {
  results: Array<{ data: () => Promise<SearchResult> }>;
}

interface SearchApi {
  init: () => Promise<void>;
  search: (query: string) => Promise<SearchResponse>;
}

let teardown: (() => void) | undefined;
let pagefindPromise: Promise<SearchApi> | undefined;

function loadPagefind(): Promise<SearchApi> {
  if (!pagefindPromise) {
    pagefindPromise = (async () => {
      const modulePath = '/pagefind/pagefind.js';
      const pagefind = await import(/* @vite-ignore */ modulePath) as SearchApi;
      await pagefind.init();
      return pagefind;
    })().catch((error) => {
      pagefindPromise = undefined;
      throw error;
    });
  }
  return pagefindPromise;
}

function setupHeaderSearch() {
  teardown?.();
  const container = document.querySelector<HTMLElement>('[data-header-search]');
  const openLink = container?.querySelector<HTMLAnchorElement>('[data-search-open]');
  const form = container?.querySelector<HTMLFormElement>('[data-header-search-form]');
  const input = container?.querySelector<HTMLInputElement>('[data-header-search-input]');
  const closeButton = container?.querySelector<HTMLButtonElement>('[data-search-close]');
  const popover = container?.querySelector<HTMLElement>('[data-search-popover]');
  const defaultContent = container?.querySelector<HTMLElement>('[data-search-default]');
  const status = container?.querySelector<HTMLElement>('[data-header-search-status]');
  const results = container?.querySelector<HTMLElement>('[data-header-search-results]');
  if (!container || !openLink || !form || !input || !closeButton || !popover || !defaultContent || !status || !results) return;

  const controller = new AbortController();
  const { signal } = controller;
  let debounce: ReturnType<typeof setTimeout> | undefined;
  let focusTimer: ReturnType<typeof setTimeout> | undefined;
  let version = 0;
  let isOpen = false;

  const setOpen = (open: boolean, restoreFocus = false) => {
    isOpen = open;
    container.dataset.open = String(open);
    openLink.setAttribute('aria-expanded', String(open));
    form.setAttribute('aria-hidden', String(!open));
    popover.setAttribute('aria-hidden', String(!open));
    popover.inert = !open;
    input.tabIndex = open ? 0 : -1;
    closeButton.tabIndex = open ? 0 : -1;
    if (open) {
      focusTimer = setTimeout(() => input.focus(), 140);
    } else {
      version += 1;
      input.value = '';
      results.replaceChildren();
      defaultContent.hidden = false;
      status.textContent = '输入关键词，搜索全站内容。';
      if (focusTimer) clearTimeout(focusTimer);
      if (restoreFocus) openLink.focus();
    }
  };

  const renderResults = (items: SearchResult[], query: string) => {
    results.replaceChildren();
    status.textContent = items.length ? `找到 ${items.length} 条与“${query}”相关的结果。` : `没有找到与“${query}”相关的内容。`;
    for (const result of items) {
      const link = document.createElement('a');
      link.href = result.url;
      link.className = 'header-search-result';
      const title = document.createElement('span');
      title.textContent = result.meta.title || '未命名页面';
      const excerpt = document.createElement('small');
      excerpt.innerHTML = result.excerpt;
      link.append(title, excerpt);
      link.addEventListener('click', () => setOpen(false), { signal });
      results.appendChild(link);
    }
  };

  const fallbackSearch = async (query: string) => {
    const response = await fetch('/search-index.json', { signal });
    if (!response.ok) throw new Error('Search index unavailable');
    const posts = await response.json() as Array<{ title: string; description: string; tags: string[]; content: string; url: string }>;
    const normalized = query.toLocaleLowerCase('zh-CN');
    return posts.filter((post) => (
      `${post.title} ${post.description} ${post.tags.join(' ')} ${post.content}`.toLocaleLowerCase('zh-CN').includes(normalized)
    )).slice(0, 6).map((post) => ({ url: post.url, excerpt: post.description, meta: { title: post.title } }));
  };

  const search = async () => {
    const query = input.value.trim();
    const currentVersion = ++version;
    defaultContent.hidden = Boolean(query);
    if (!query) {
      results.replaceChildren();
      status.textContent = '输入关键词，搜索全站内容。';
      return;
    }
    status.textContent = '正在搜索…';
    try {
      let items: SearchResult[];
      try {
        const pagefind = await loadPagefind();
        const response = await pagefind.search(query);
        items = await Promise.all(response.results.slice(0, 6).map((result) => result.data()));
      } catch {
        items = await fallbackSearch(query);
      }
      if (currentVersion === version) renderResults(items, query);
    } catch {
      if (currentVersion === version) status.textContent = '搜索暂时不可用，请稍后再试。';
    }
  };

  openLink.addEventListener('click', (event) => {
    event.preventDefault();
    setOpen(!isOpen);
  }, { signal });
  closeButton.addEventListener('click', () => setOpen(false, true), { signal });
  input.addEventListener('input', () => {
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(search, 180);
  }, { signal });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void search();
  }, { signal });
  defaultContent.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false), { signal }));
  document.addEventListener('pointerdown', (event) => {
    if (isOpen && !container.contains(event.target as Node)) setOpen(false);
  }, { signal });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) setOpen(false, true);
  }, { signal });

  setOpen(false);
  teardown = () => {
    version += 1;
    if (debounce) clearTimeout(debounce);
    if (focusTimer) clearTimeout(focusTimer);
    controller.abort();
  };
}

document.addEventListener('astro:page-load', setupHeaderSearch);
document.addEventListener('astro:before-swap', () => teardown?.());
