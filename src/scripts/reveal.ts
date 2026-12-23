import { animate, type JSAnimation } from 'animejs';

let teardown: (() => void) | undefined;

function setupReveal() {
  teardown?.();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) return;

  // Per-element stagger delay: standalone [data-reveal] elements reveal
  // immediately, children of a [data-reveal-group] cascade in 65ms steps.
  const delays = new Map<HTMLElement, number>();
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((element) => {
    delays.set(element, 0);
  });
  document.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
    Array.from(group.children).forEach((child, index) => {
      if (!(child instanceof HTMLElement)) return;
      delays.set(child, Math.min(index, 5) * 65);
    });
  });

  const animations = new Set<JSAnimation>();

  const clearInlineState = (element: HTMLElement) => {
    element.style.removeProperty('opacity');
    element.style.removeProperty('transform');
    element.style.removeProperty('will-change');
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target as HTMLElement;
      observer.unobserve(element);
      const animation = animate(element, {
        opacity: [0, 1],
        y: [18, 0],
        duration: 650,
        delay: delays.get(element) ?? 0,
        ease: 'outCubic',
        onComplete: () => {
          animations.delete(animation);
          clearInlineState(element);
        },
      });
      animations.add(animation);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

  // Establish the hidden starting state from JS only, so content stays
  // fully visible when JS is unavailable or motion is reduced.
  delays.forEach((_delay, element) => {
    element.style.opacity = '0';
    element.style.transform = 'translateY(18px)';
    element.style.willChange = 'opacity, transform';
  });
  delays.forEach((_delay, element) => observer.observe(element));

  teardown = () => {
    observer.disconnect();
    animations.forEach((animation) => animation.revert());
    animations.clear();
    // Restore any element still waiting to reveal so a swapped-in page
    // never inherits a hidden inline state.
    delays.forEach((_delay, element) => clearInlineState(element));
  };
}

document.addEventListener('astro:page-load', setupReveal);
document.addEventListener('astro:before-swap', () => teardown?.());
