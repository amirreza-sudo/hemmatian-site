#!/usr/bin/env node
/* build-i18n.mjs — builds the Farsi and Arabic versions of the site.
 *
 * index.html (English) stays the single source of truth: every data update
 * (FX rate, market data, launches) is made there only. On every Netlify deploy
 * this script writes:
 *   /fa/index.html  — Farsi  (dxbpropertyexpert.com/fa/)
 *   /ar/index.html  — Arabic (dxbpropertyexpert.com/ar/)
 * with the visible text translated in the HTML itself (so Google can read it),
 * the right <html lang/dir>, title, description, canonical and hreflang tags,
 * plus a small runtime that also translates text the page builds later in JS
 * (calculator tables, Price Checker results, …).
 *
 * Translations live in i18n/fa.json and i18n/ar.json:
 *   meta   — title / description / og texts for that language
 *   blocks — exact HTML snippets replaced as a whole (for text with inline tags)
 *   text   — English visible text  -> translation (exact match, whitespace-normalised)
 *   attr   — placeholder / alt / title / aria-label values -> translation
 *   dyn    — extra exact strings that only appear at runtime
 *   patterns — [regex, replacement] pairs for text that changes (dates, numbers),
 *            used both in the built HTML and at runtime
 *   frag   — substrings replaced inside runtime text (for sentences built with numbers)
 *
 * The script never fails the deploy for a missing translation: it prints a list
 * of English text it could not translate (run with --report to see all of it).
 * No npm dependencies.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

// does /<lang>/<dir>/<slug>/ get built? guides: only the languages in data/guides/<slug>.json; launches: data/launches/*.json are
// built in every language, offer pages (build-offers.mjs) only in English and Farsi; areas and Abu Dhabi pages exist in every language
function hasLangCopy(dir, slug, lang) {
  if (!slug) return true;
  if (dir === 'guides') {
    const f = path.join(ROOT, 'data', 'guides', `${slug}.json`);
    if (!fs.existsSync(f)) return true;
    try { return !!JSON.parse(fs.readFileSync(f, 'utf8')).text?.[lang]; } catch { return true; }
  }
  if (dir === 'launches') {
    if (fs.existsSync(path.join(ROOT, 'data', 'launches', `${slug}.json`))) return true;
    return lang === 'fa';
  }
  return true;
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://dxbpropertyexpert.com';
const LANGS = ['fa', 'ar'];
const REPORT = process.argv.includes('--report');

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const decode = s => s
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'")
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&rarr;/g, '→').replace(/&larr;/g, '←')
  .replace(/&middot;/g, '·').replace(/&times;/g, '×').replace(/&copy;/g, '©');
const norm = s => decode(s).replace(/\s+/g, ' ').trim();
const escText = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = s => escText(s).replace(/"/g, '&quot;');

// Text that never needs translating: numbers, prices, sizes, emails, brand-only tokens.
const KEEP = /^(?:[\d\s.,:;%+\-–—~×/·()$€£≈=<>|#★✓✔→←▶•*]|AED|USD|sq\.?\s?ft|sqft|m²|K|M|B|BR|DLD|RERA|NOC|SPA|ICP|EN|FA|AR|IG|TG|n)*$/i;
const KEEP_EXACT = new Set(['Palm Central', 'The Beach Collection', '5XX XXX XXXX',
  'Villa Cyan Sky', 'Villa Baia Luna', 'Villa Wave Crest', 'Villa Ocean Whisper', 'Villa Bluejay', 
  'dxbpropertyexpert.com', 'html', '🇬🇧 English', 'فارسی', 'العربية', 'Instagram (فارسی)']);
const needsTranslation = t => /[A-Za-z]{2}/.test(t) && !KEEP.test(t) && !KEEP_EXACT.has(t) && !/@|^https?:/.test(t);

const TOKEN = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<textarea\b[^>]*>[\s\S]*?<\/textarea\s*>|<[^>]+>|[^<]+/g;
const ATTRS = /\b(placeholder|alt|title|aria-label)="([^"]*)"/g;

function applyPatterns(t, pats) {
  for (const [re, rep] of pats || []) {
    const r = new RegExp(re);
    if (r.test(t)) return t.replace(r, rep);
  }
  return null;
}

function translateHtml(html, dict, missing) {
  // 1. Whole-snippet replacements (text with inline <br>/<em>/<b>…)
  for (const [from, to] of Object.entries(dict.blocks || {})) html = html.split(from).join(to);

  const text = dict.text || {}, attr = dict.attr || {};
  const out = [];
  let pendingOption = -1; // index in `out` of an <option> tag that has no value=""
  let selfTr = false;     // launch sections translate their own data-pcf/data-pjf texts at runtime
  for (const m of html.matchAll(TOKEN)) {
    let tok = m[0];
    if (tok[0] !== '<') {                                   // a text node
      const key = norm(tok);
      const pat = key && text[key] === undefined ? applyPatterns(key, dict.patterns) : null;
      if (pat !== null) {
        const lead = tok.match(/^\s*/)[0], trail = tok.match(/\s*$/)[0];
        tok = lead + escText(pat) + trail;
      } else if (key && text[key] !== undefined) {
        const lead = tok.match(/^\s*/)[0], trail = tok.match(/\s*$/)[0];
        // An <option> without value uses its text as the value: keep the English value
        // so the site's logic (area keys, etc.) still works.
        if (pendingOption >= 0) out[pendingOption] = out[pendingOption].replace(/^<option\b/i, `<option value="${escAttr(key)}"`);
        tok = lead + escText(text[key]) + trail;
      } else if (key && needsTranslation(key) && !selfTr) missing.add(key);
      pendingOption = -1;
      out.push(tok);
      continue;
    }
    if (/^<(script|style|!--|textarea)/i.test(tok)) { out.push(tok); pendingOption = -1; continue; }
    tok = tok.replace(ATTRS, (all, name, val) => {
      const k = norm(val);
      if (k && attr[k] !== undefined) return `${name}="${escAttr(attr[k])}"`;
      if (k && text[k] !== undefined) return `${name}="${escAttr(text[k])}"`;
      if (k && needsTranslation(k) && name !== 'title') missing.add('[attr] ' + k);
      return all;
    });
    out.push(tok);
    selfTr = /\sdata-p(cf|jf)=/.test(tok);
    pendingOption = /^<option\b/i.test(tok) && !/\bvalue=/i.test(tok) ? out.length - 1 : -1;
  }
  return out.join('');
}

function headTags(lang, meta) {
  const url = l => (l === 'en' ? `${SITE}/` : `${SITE}/${l}/`);
  const alt = ['en', 'fa', 'ar'].map(l => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${url('en')}">`;
  const ogLocale = { en: 'en_US', fa: 'fa_IR', ar: 'ar_AE' }[lang];
  return [
    `<meta name="description" content="${escAttr(meta.description)}">`,
    `<link rel="canonical" href="${url(lang)}">`,
    alt,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="DXB Property Expert">`,
    `<meta property="og:title" content="${escAttr(meta.title)}">`,
    `<meta property="og:description" content="${escAttr(meta.description)}">`,
    `<meta property="og:url" content="${url(lang)}">`,
    `<meta property="og:image" content="${SITE}/broker.jpg">`,
    `<meta property="og:locale" content="${ogLocale}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join('\n');
}

function runtime(lang, dict) {
  const dyn = Object.assign({}, dict.text || {}, dict.dyn || {});
  const frag = Object.entries(dict.frag || {}).sort((a, b) => b[0].length - a[0].length);
  const pats = dict.patterns || [];
  // Translate text the page creates after load (outside the AI chat panel).
  return `<script>window.SITE_LANG=${JSON.stringify(lang)};</script>
<script>(function(){var D=${JSON.stringify(dyn)},F=${JSON.stringify(frag)},P=${JSON.stringify(pats)}.map(function(p){return [new RegExp(p[0]),p[1]];});
function n(s){return s.replace(/\\s+/g,' ').trim();}
function tr(s){var k=n(s);if(!k)return null;var L=s.match(/^\\s*/)[0],T=s.match(/\\s*$/)[0];if(D.hasOwnProperty(k))return L+D[k]+T;var o=k,c=false;for(var j=0;j<P.length;j++){if(P[j][0].test(o)){o=o.replace(P[j][0],P[j][1]);c=true;break;}}for(var i=0;i<F.length;i++){if(o.indexOf(F[i][0])>-1){o=o.split(F[i][0]).join(F[i][1]);c=true;}}return c?L+o+T:null;}
function skip(el){for(;el&&el.nodeType===1;el=el.parentNode){var t=el.tagName;if(t==='SCRIPT'||t==='STYLE'||t==='TEXTAREA'||el.id==='dxb-agent-panel'||el.isContentEditable)return true;}return false;}
function walk(root){if(root.nodeType===3){if(!skip(root.parentNode)){var r=tr(root.data);if(r!==null&&r!==root.data)root.data=r;}return;}
if(root.nodeType!==1||skip(root))return;var ph=root.getAttribute&&root.getAttribute('placeholder');if(ph){var p=tr(ph);if(p!==null)root.setAttribute('placeholder',p);}
for(var c=root.firstChild;c;c=c.nextSibling)walk(c);}
window.i18nWalk=walk;var A=window.alert;window.alert=function(m){var r=tr(String(m));return A.call(window,r===null?m:r);};
function start(){walk(document.body);new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(walk);});}).observe(document.body,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();})();</script>`;
}

const jsonld = lang => JSON.stringify({
  '@context': 'https://schema.org', '@type': 'RealEstateAgent',
  name: 'AmirReza Hemmatian — DXB Property Expert', url: lang === 'en' ? `${SITE}/` : `${SITE}/${lang}/`,
  image: `${SITE}/broker.jpg`, telephone: '+971542347774',
  address: { '@type': 'PostalAddress', addressLocality: 'Dubai', addressCountry: 'AE' },
  areaServed: { '@type': 'City', name: 'Dubai' }, knowsLanguage: ['en', 'fa', 'ar'],
  sameAs: ['https://www.instagram.com/amirreza_realtor', 'https://www.instagram.com/amirreza.hemmatian', 'https://t.me/amirrez_realtor'],
});

// Launch sections keep their own EN/FA/AR texts in a `var T={…}` block and switch them with JS.
// Pre-fill those texts at build time too, so Google (which may not run the script) reads the
// Farsi / Arabic page in its own language. The runtime switch still runs and sets the same text.
function objAt(start) {            // evaluates the object literal that starts at src[start] === '{'
  let i = start, d = 0, q = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) break; }
  }
  return vm.runInNewContext('(' + src.slice(start, i + 1) + ')');
}
function launchDict(attr) {
  const use = src.indexOf(`querySelectorAll('[data-${attr}]')`);
  if (use < 0) return null;
  const start = src.lastIndexOf('var T={', use);
  if (start < 0) return null;
  try {
    const T = objAt(start + 6);
    // extra texts (reservation wizard) kept in a second block `var T2={…}` after T
    const t2 = src.indexOf('var T2={', start);
    if (t2 > 0 && t2 < use + 20000) {
      const T2 = objAt(t2 + 7);
      for (const l of Object.keys(T2)) T[l] = Object.assign({}, T[l] || {}, T2[l]);
    }
    return T;
  } catch (e) { console.warn(`launch dict ${attr}: ${e.message}`); return null; }
}
const LAUNCH = { pcf: launchDict('pcf'), pjf: launchDict('pjf') };
function prefillLaunches(html, lang) {
  let n = 0;
  for (const [attr, T] of Object.entries(LAUNCH)) {
    if (!T || !T[lang]) continue;
    const re = new RegExp(`(<(\\w+)\\b[^>]*\\sdata-${attr}="([^"]+)"[^>]*>)([\\s\\S]*?)(</\\2>)`, 'g');
    html = html.replace(re, (all, open, tag, key, inner, close) => {
      const v = T[lang][key];
      if (typeof v !== 'string' || new RegExp(`<${tag}\\b`, 'i').test(inner)) return all;
      n++; return open + v + close;
    });
  }
  return { html, n };
}

let total = 0;
for (const lang of LANGS) {
  const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n', `${lang}.json`), 'utf8'));
  const missing = new Set();
  let html = src;
  const head = html.slice(0, html.indexOf('</head>'));
  let body = html.slice(html.indexOf('</head>'));
  const pre = prefillLaunches(body, lang);
  body = translateHtml(pre.html, dict, missing);

  let h = head
    .replace(/<html[^>]*>/i, `<html lang="${lang}" dir="rtl">`)
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escText(dict.meta.title)}</title>`)
    // drop the English page's own SEO tags; this page gets its own below
    .replace(/<meta name="description"[^>]*>\n?/gi, '')
    .replace(/<link rel="(canonical|alternate)"[^>]*>\n?/gi, '')
    .replace(/<meta property="og:[^>]*>\n?/gi, '')
    .replace(/<meta name="twitter:[^>]*>\n?/gi, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/gi, '');
  // (a function replacement, so "$1" inside the translation patterns is left alone)
  const extra = `\n${headTags(lang, dict.meta)}\n<script type="application/ld+json">${jsonld(lang)}</script>\n${runtime(lang, dict)}`;
  h = h.replace(/<title>[\s\S]*?<\/title>/i, m => m + extra);
  body = body.replace(/<body([^>]*)>/i, (all, attrs) => `<body${attrs} class="${lang}" dir="rtl">`)
    .replace(/(id="lbl">)EN/, `$1${lang.toUpperCase()}`);

  // internal links to pages that are built in every language go to this language's copy
  // (a guide or launch that has no copy in this language keeps its English link, so it never points to a missing page)
  body = body.replace(/href="\/(guides|areas|launches|abu-dhabi)\/([^"\/#?]*)/g, (m, dir, slug) =>
    hasLangCopy(dir, slug, lang) ? `href="/${lang}/${dir}/${slug}` : m);
  fs.mkdirSync(path.join(ROOT, lang), { recursive: true });
  fs.writeFileSync(path.join(ROOT, lang, 'index.html'), h + body);
  total += missing.size;
  console.log(`[i18n] ${lang}/index.html written — ${missing.size} English text item(s) without a translation`);
  if (missing.size) [...missing].slice(0, REPORT ? Infinity : 15).forEach(t => console.log(`   · ${REPORT ? t : t.slice(0, 120)}`));
}

// sitemap.xml with hreflang alternates
const today = new Date().toISOString().slice(0, 10);
const loc = l => (l === 'en' ? `${SITE}/` : `${SITE}/${l}/`);
const alts = ['en', 'fa', 'ar'].map(l => `    <xhtml:link rel="alternate" hreflang="${l}" href="${loc(l)}"/>`).join('\n') +
  `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${loc('en')}"/>`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
  ['en', 'fa', 'ar'].map(l => `  <url>\n    <loc>${loc(l)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n${alts}\n  </url>`).join('\n') +
  `\n</urlset>\n`);
console.log('[i18n] sitemap.xml written');
if (total && !REPORT) console.log('[i18n] run "node scripts/build-i18n.mjs --report" for the full list');
