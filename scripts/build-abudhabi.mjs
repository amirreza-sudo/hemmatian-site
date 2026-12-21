// Abu Dhabi editorial pages (EN/FA/AR). Source HTML lives in static-pages/abu-dhabi-src/<lang>/abu-dhabi/...
// Runs on every Netlify deploy after build-guides.mjs: copies the pages to /abu-dhabi/, /fa/abu-dhabi/, /ar/abu-dhabi/
// and adds them, with hreflang alternates, to sitemap.xml. Editorial only: no forms, prices, availability or bookings.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'static-pages', 'abu-dhabi-src');
const SITE = 'https://dxbpropertyexpert.com';
const PFX = { en: '', fa: '/fa', ar: '/ar' };
const LANGS = ['en', 'fa', 'ar'];

function walk(dir, rel = '') {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = path.join(rel, e.name);
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), r));
    else if (e.name === 'index.html') out.push(rel);
  }
  return out;
}

const pages = new Map(); // "abu-dhabi/..." -> [langs]
for (const l of LANGS) {
  for (const rel of walk(path.join(SRC, l))) {
    const html = fs.readFileSync(path.join(SRC, l, rel, 'index.html'), 'utf8');
    if (/<form[\s>]/i.test(html)) throw new Error(`[abudhabi] ${l}/${rel}: forms are not allowed on editorial pages`);
    const dest = path.join(ROOT, PFX[l].replace(/^\//, ''), rel);
    fs.mkdirSync(dest, { recursive: true });
    fs.writeFileSync(path.join(dest, 'index.html'), html);
    const key = rel.split(path.sep).join('/');
    pages.set(key, [...(pages.get(key) || []), l]);
  }
}
for (const [k, ls] of pages) console.log(`[abudhabi] /${k}/: ${ls.join(', ')}`);

const sm = path.join(ROOT, 'sitemap.xml');
if (fs.existsSync(sm) && pages.size) {
  let x = fs.readFileSync(sm, 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  const add = [...pages].flatMap(([k, ls]) => ls.map(l => `  <url><loc>${SITE}${PFX[l]}/${k}/</loc><lastmod>${today}</lastmod>${ls.map(a => `<xhtml:link rel="alternate" hreflang="${a}" href="${SITE}${PFX[a]}/${k}/"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/${k}/"/></url>`)).join('\n');
  x = x.replace('</urlset>', add + '\n</urlset>');
  fs.writeFileSync(sm, x);
  console.log(`[abudhabi] sitemap.xml: +${[...pages.values()].reduce((n, ls) => n + ls.length, 0)} urls`);
}
