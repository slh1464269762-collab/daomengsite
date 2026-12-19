import type { APIRoute } from 'astro';
import { site } from '../site';

export const GET: APIRoute = () => {
  const base = import.meta.env.SITE || site.url;
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap-index.xml\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
