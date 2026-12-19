export {};

let teardown: (() => void) | undefined;

function setupFeed() {
  teardown?.();
  const button = document.querySelector<HTMLButtonElement>('[data-copy-feed]');
  const status = document.querySelector<HTMLElement>('[data-feed-copy-status]');
  if (!button) return;

  const controller = new AbortController();
  button.addEventListener('click', async () => {
    const text = button.dataset.feedUrl ?? '';
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement('textarea');
        input.value = text;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        const copied = (document as unknown as { execCommand(command: string): boolean }).execCommand('copy');
        input.remove();
        if (!copied) throw new Error('Copy failed');
      }
      button.textContent = '已复制';
      if (status) status.textContent = 'RSS 地址已复制，粘贴到你的阅读器即可订阅。';
    } catch {
      if (status) status.textContent = '自动复制失败，请手动选择上方地址复制。';
    }
  }, { signal: controller.signal });
  teardown = () => controller.abort();
}

document.addEventListener('astro:page-load', setupFeed);
document.addEventListener('astro:before-swap', () => teardown?.());
