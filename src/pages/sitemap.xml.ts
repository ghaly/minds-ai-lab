// Plan du site pour les moteurs de recherche, généré à partir des pages et des actualités.
import type { APIRoute } from 'astro';
import { langList, navPages } from '../i18n/ui';
import { news, pageUrl } from '../lib/data';

export const GET: APIRoute = ({ site }) => {
  const paths = [...navPages, ...news.map((n) => `news/${n.slug}`)];
  const abs = (lang: (typeof langList)[number], p: string) => new URL(pageUrl(lang, p), site).href;
  const urls = paths.flatMap((p) => langList.map((lang) => `  <url>\n    <loc>${abs(lang, p)}</loc>\n${langList
    .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${abs(l, p)}"/>`).join('\n')}\n  </url>`));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
