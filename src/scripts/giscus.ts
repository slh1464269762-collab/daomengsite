export {};

let teardown: (() => void) | undefined;

function setupGiscus() {
  teardown?.();
  const section = document.querySelector<HTMLElement>('[data-giscus]');
  const container = document.querySelector<HTMLElement>('[data-giscus-container]');
  if (!section || !container || container.querySelector('script')) return;

  const controller = new AbortController();
  const { signal } = controller;
  const theme = () => document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  const script = document.createElement('script');
  script.src = 'https://giscus.app/client.js';
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.setAttribute('data-repo', section.dataset.repo ?? '');
  script.setAttribute('data-repo-id', section.dataset.repoId ?? '');
  script.setAttribute('data-category', section.dataset.category ?? '');
  script.setAttribute('data-category-id', section.dataset.categoryId ?? '');
  script.setAttribute('data-mapping', 'pathname');
  script.setAttribute('data-strict', '0');
  script.setAttribute('data-reactions-enabled', '1');
  script.setAttribute('data-emit-metadata', '0');
  script.setAttribute('data-input-position', 'top');
  script.setAttribute('data-theme', theme());
  script.setAttribute('data-lang', 'zh-CN');
  script.setAttribute('data-loading', 'lazy');
  container.appendChild(script);

  document.addEventListener('nanyu:theme-change', () => {
    const frame = document.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
    frame?.contentWindow?.postMessage({ giscus: { setConfig: { theme: theme() } } }, 'https://giscus.app');
  }, { signal });
  teardown = () => controller.abort();
}

document.addEventListener('astro:page-load', setupGiscus);
document.addEventListener('astro:before-swap', () => teardown?.());
