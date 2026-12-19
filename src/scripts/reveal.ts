export {};

let teardown: (() => void) | undefined;

function setupReveal() {
  teardown?.();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) return;

  const controller = new AbortController();
  const { signal } = controller;
  const elements = new Set<HTMLElement>(document.querySelectorAll<HTMLElement>('[data-reveal]'));

  document.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
    Array.from(group.children).forEach((child, index) => {
      if (!(child instanceof HTMLElement)) return;
      child.style.setProperty('--reveal-delay', `${Math.min(index, 5) * 65}ms`);
      elements.add(child);
    });
  });

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target as HTMLElement;
      element.classList.add('reveal-visible');
      observer.unobserve(element);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

  elements.forEach((element) => {
    element.classList.add('reveal-pending', 'reveal-initialize');
    element.addEventListener('transitionend', (event) => {
      if (event.target !== element || event.propertyName !== 'opacity') return;
      element.classList.remove('reveal-pending', 'reveal-visible');
      element.style.removeProperty('--reveal-delay');
    }, { signal });
  });

  // Establish the hidden starting state without transitioning from visible to hidden.
  void document.body.offsetHeight;
  elements.forEach((element) => {
    element.classList.remove('reveal-initialize');
    observer.observe(element);
  });

  teardown = () => {
    observer.disconnect();
    controller.abort();
  };
}

document.addEventListener('astro:page-load', setupReveal);
document.addEventListener('astro:before-swap', () => teardown?.());
