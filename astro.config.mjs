import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Deployed URL, used for canonical URLs, RSS and sitemap.
export default defineConfig({
  site: 'https://daomengsite.pages.dev',
  output: 'static',
  integrations: [sitemap({ filter: (page) => !page.includes('/feed/') })],
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
