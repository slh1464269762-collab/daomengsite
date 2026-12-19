export {};

let memoryTheme: 'light' | 'dark' | null = null;
let teardown: (() => void) | undefined;
let indicatorReady = false;

function storedTheme(): 'light' | 'dark' | null {
  try {
    const value = localStorage.getItem('theme');
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function currentTheme(): 'light' | 'dark' {
  return memoryTheme ?? storedTheme() ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}

function applyTheme(theme: 'light' | 'dark') {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  document.querySelector('[data-theme-color]')?.setAttribute('content', theme === 'dark' ? '#191411' : '#ffffff');
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    const label = theme === 'dark' ? '切换浅色模式' : '切换深色模式';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.setAttribute('aria-pressed', String(theme === 'dark'));
  });
  document.dispatchEvent(new CustomEvent('nanyu:theme-change', { detail: { theme } }));
}

function isLinkActive(href: string | null, pathname: string): boolean {
  if (!href) return false;
  return pathname === href || (href !== '/' && pathname.startsWith(href));
}

/** Keep the persisted header's active link styling and underline in sync with the new URL. */
function syncNav(pathname: string) {
  const activeHref = ([...document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]')].find((link) => isLinkActive(link.getAttribute('href'), pathname)))?.getAttribute('href');

  document.querySelectorAll<HTMLAnchorElement>('[data-nav-link], [data-mobile-link]').forEach((link) => {
    const active = isLinkActive(link.getAttribute('href'), pathname);
    link.classList.toggle('text-brand', active);
    link.classList.toggle('font-medium', active);
    link.classList.toggle('text-muted', !active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  const desktopNav = document.querySelector<HTMLElement>('[data-desktop-nav]');
  const indicator = document.querySelector<HTMLElement>('.nav-indicator');
  const activeLink = activeHref && desktopNav?.querySelector<HTMLAnchorElement>(`[data-nav-link][href="${CSS.escape(activeHref)}"]`);
  if (indicator && activeLink && desktopNav) {
    indicator.style.transform = `translateX(${activeLink.offsetLeft}px)`;
    indicator.style.width = `${activeLink.offsetWidth}px`;
    if (!indicatorReady) {
      requestAnimationFrame(() => indicator.setAttribute('data-ready', ''));
      indicatorReady = true;
    }
  }
}

function setupHeader() {
  teardown?.();
  const controller = new AbortController();
  const { signal } = controller;
  const menuButton = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-mobile-menu]');
  const openIcon = document.querySelector<HTMLElement>('[data-menu-icon="open"]');
  const closeIcon = document.querySelector<HTMLElement>('[data-menu-icon="close"]');
  const siteHeader = document.querySelector<HTMLElement>('[data-site-header]');

  const updateHeader = () => {
    if (siteHeader) siteHeader.dataset.scrolled = String(window.scrollY > 12);
  };
  window.addEventListener('scroll', updateHeader, { passive: true, signal });
  updateHeader();

  const setMenu = (open: boolean) => {
    if (!menuButton || !menu) return;
    menu.classList.toggle('hidden', !open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    openIcon?.classList.toggle('hidden', open);
    closeIcon?.classList.toggle('hidden', !open);
  };

  menuButton?.addEventListener('click', () => {
    setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
  }, { signal });
  menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false), { signal }));

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      memoryTheme = next;
      try { localStorage.setItem('theme', next); } catch { /* The visual toggle still works. */ }
      applyTheme(next);
    }, { signal });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuButton.focus();
    }
  }, { signal });
  window.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
    if (event.matches) setMenu(false);
  }, { signal });
  window.addEventListener('resize', () => syncNav(location.pathname), { passive: true, signal });

  applyTheme(currentTheme());
  syncNav(location.pathname);
  teardown = () => controller.abort();
}

document.addEventListener('astro:page-load', setupHeader);
document.addEventListener('astro:after-swap', () => {
  // The persisted header keeps its DOM; re-sync its active state and theme against the new URL.
  applyTheme(currentTheme());
  syncNav(location.pathname);
});
document.addEventListener('astro:before-swap', (event) => {
  teardown?.();
  const theme = currentTheme();
  const root = event.newDocument.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  event.newDocument.querySelector('[data-theme-color]')?.setAttribute('content', theme === 'dark' ? '#191411' : '#ffffff');
});

const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
systemTheme.addEventListener('change', () => {
  if (!storedTheme()) applyTheme(currentTheme());
});