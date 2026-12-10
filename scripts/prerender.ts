import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PAGES, injectHead, robotsTxt, sitemapXml } from '../src/seo';

const siteUrl = process.env.SITE_URL ?? 'https://scruple.eu';
const siteName = process.env.SITE_NAME ?? new URL(siteUrl).hostname;
const dist = join(import.meta.dir, '..', 'dist');
const template = readFileSync(join(dist, 'index.html'), 'utf8');

for (const page of PAGES) {
  const html = injectHead(template, page, siteUrl, siteName);
  const dir = page.path === '/' ? dist : join(dist, page.path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}

writeFileSync(join(dist, 'robots.txt'), robotsTxt(siteUrl));
writeFileSync(join(dist, 'sitemap.xml'), sitemapXml(siteUrl));
console.log(`prerendered ${PAGES.length} pages for ${siteUrl}`);
