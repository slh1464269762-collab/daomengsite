export {};

let teardown: (() => void) | undefined;
const timers = new Set<ReturnType<typeof setTimeout>>();

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const legacyDocument = document as unknown as { execCommand(commandId: string): boolean };
  const copied = legacyDocument.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('Copy command was unavailable');
}

function temporaryLabel(element: HTMLElement, text: string, original: string) {
  element.textContent = text;
  const timer = setTimeout(() => {
    element.textContent = original;
    timers.delete(timer);
  }, 1800);
  timers.add(timer);
}

function setupArticle() {
  teardown?.();
  timers.forEach(clearTimeout);
  timers.clear();
  const controller = new AbortController();
  const { signal } = controller;
  const copyStatus = document.querySelector<HTMLElement>('[data-copy-status]');

  document.querySelectorAll<HTMLPreElement>('.article-body pre').forEach((pre) => {
    if (pre.parentElement?.classList.contains('code-block')) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'code-block';
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy';
    button.textContent = '复制';
    button.setAttribute('aria-label', '复制代码');
    button.addEventListener('click', async () => {
      try {
        await copyText(pre.querySelector('code')?.textContent ?? pre.textContent ?? '');
        temporaryLabel(button, '已复制', '复制');
        if (copyStatus) copyStatus.textContent = '代码已复制到剪贴板。';
      } catch {
        temporaryLabel(button, '复制失败', '复制');
        if (copyStatus) copyStatus.textContent = '代码复制失败，请手动选择代码复制。';
      }
    }, { signal });
    wrapper.appendChild(button);
  });

  const shareButton = document.querySelector<HTMLButtonElement>('[data-share-link]');
  const shareLabel = document.querySelector<HTMLElement>('[data-share-label]');
  shareButton?.addEventListener('click', async () => {
    try {
      await copyText(window.location.href.split('#')[0]);
      if (shareLabel) temporaryLabel(shareLabel, '链接已复制', '复制文章链接');
      if (copyStatus) copyStatus.textContent = '文章链接已复制到剪贴板。';
    } catch {
      if (shareLabel) temporaryLabel(shareLabel, '复制失败，请使用地址栏', '复制文章链接');
      if (copyStatus) copyStatus.textContent = '文章链接复制失败，请使用浏览器地址栏复制。';
    }
  }, { signal });

  const headings = Array.from(document.querySelectorAll<HTMLElement>('.article-body h2[id], .article-body h3[id]'));
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));
  let frame = 0;

  const updateToc = () => {
    frame = 0;
    if (!headings.length) return;
    let active = headings[0];
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= 180) active = heading;
      else break;
    }
    links.forEach((link) => {
      const selected = link.dataset.tocLink === active.id;
      if (selected) link.setAttribute('data-active', 'true');
      else link.removeAttribute('data-active');
      if (selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };

  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(updateToc);
  };
  window.addEventListener('scroll', onScroll, { passive: true, signal });
  window.addEventListener('resize', onScroll, { passive: true, signal });
  updateToc();

  teardown = () => {
    controller.abort();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
}

document.addEventListener('astro:page-load', setupArticle);
document.addEventListener('astro:before-swap', () => teardown?.());
