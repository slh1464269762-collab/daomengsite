export {};

let teardown: (() => void) | undefined;

function setupSearch() {
  teardown?.();
  const input = document.querySelector<HTMLInputElement>('[data-blog-search]');
  if (!input) return;

  const controller = new AbortController();
  const { signal } = controller;
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-search-item]'));
  const empty = document.querySelector<HTMLElement>('[data-search-empty]');
  const clearButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-search-clear], [data-empty-clear]'));
  const clearIcon = document.querySelector<HTMLElement>('[data-search-clear]');
  const hint = document.querySelector<HTMLElement>('[data-search-hint]');
  const status = document.querySelector<HTMLElement>('[data-search-status]');

  const apply = () => {
    const query = input.value.trim().toLocaleLowerCase('zh-CN');
    let visible = 0;
    items.forEach((item) => {
      const matches = !query || (item.dataset.searchText ?? '').includes(query);
      item.classList.toggle('hidden', !matches);
      if (matches) visible += 1;
    });
    empty?.classList.toggle('hidden', visible !== 0);
    clearIcon?.classList.toggle('hidden', !query);
    hint?.classList.toggle('hidden', Boolean(query) || document.activeElement === input);
    if (status) {
      status.textContent = query
        ? `找到 ${visible} 篇与“${input.value.trim()}”相关的文章。`
        : '输入关键词，即刻筛选文章。';
    }
  };

  const clear = () => {
    input.value = '';
    apply();
    input.focus();
  };

  input.addEventListener('input', apply, { signal });
  input.addEventListener('focus', apply, { signal });
  input.addEventListener('blur', apply, { signal });
  clearButtons.forEach((button) => button.addEventListener('click', clear, { signal }));
  document.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement | null;
    const isTyping = target?.matches('input, textarea, select, [contenteditable="true"]');
    if (event.key === '/' && !isTyping) {
      event.preventDefault();
      input.focus();
    }
    if (event.key === 'Escape' && document.activeElement === input) clear();
  }, { signal });

  const initialQuery = new URLSearchParams(window.location.search).get('q');
  if (initialQuery) input.value = initialQuery;
  apply();
  teardown = () => controller.abort();
}

document.addEventListener('astro:page-load', setupSearch);
document.addEventListener('astro:before-swap', () => teardown?.());
