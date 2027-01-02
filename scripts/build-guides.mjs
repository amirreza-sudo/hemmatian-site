// Builds one page per guide from data/guides/<slug>.json, in the languages that guide has.
//   /guides/<slug>/   /fa/guides/<slug>/   (/ar/guides/<slug>/ only when the JSON has Arabic text)
// hreflang links only point to languages that really exist for that guide.
// Runs on every Netlify deploy after build-launches.mjs and adds the pages to sitemap.xml.
// The generated folders are not in git (.gitignore). Edit the JSON, not the output.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render as budgetHtml, snapshot as budgetSnap } from './budget-options.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://dxbpropertyexpert.com';
const WA = 'https://wa.me/971542347774';
const PFX = { en: '', fa: '/fa', ar: '/ar' };
const DIR = { en: 'ltr', fa: 'rtl', ar: 'rtl' };
const LBL = { en: 'EN', fa: 'FA', ar: 'AR' };
// same look as the area pages: reuse their stylesheet
const CSS = fs.readFileSync(path.join(ROOT, 'scripts', 'build-areas.mjs'), 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1];
const EXTRA = `
.art{max-width:760px}
.art h2{margin-top:44px}
.art h3{font-size:17px;font-weight:500;margin:26px 0 6px}
.art p,.art li{color:var(--ink2)}
.art ul,.art ol{padding-inline-start:22px}
.art li{margin:4px 0}
.art a{color:var(--g2)}
.toc{border:1px solid var(--line);border-radius:14px;padding:16px 20px;margin:8px 0 10px}
.toc b{display:block;font-size:13px;color:var(--ink3);font-weight:400;margin-bottom:6px}
.toc ol{margin:0;padding-inline-start:20px}.toc a{color:var(--ink2);text-decoration:none}.toc a:hover{color:var(--g2)}
.cmp{overflow-x:auto;margin:14px 0}
.cmp table{border-collapse:collapse;width:100%;min-width:560px;font-size:14.5px}
.cmp th,.cmp td{border-bottom:1px solid var(--line);padding:11px 10px;text-align:start;vertical-align:top}
.cmp th{color:var(--ink3);font-weight:400;font-size:13px}
.cmp td:first-child{color:var(--ink3);width:24%}
.cmp td small{display:block;color:var(--ink3);font-size:12px;margin-top:3px}
.chk li{list-style:none;position:relative;padding-inline-start:4px}
.chk li:before{content:"☐";position:absolute;inset-inline-start:-22px;color:var(--ink3)}
.box{border:1px solid var(--line);border-radius:14px;padding:16px 20px;margin:18px 0}
.box b{color:var(--ink)}
.rel{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px;margin-top:10px}
.rel a{display:block;border:1px solid var(--line);border-radius:14px;padding:14px 16px;text-decoration:none;color:var(--ink)}
.rel a span{display:block;font-size:12.5px;color:var(--ink3);margin-top:3px}
.rel a:hover{border-color:var(--g2)}
.src{font-size:13px;color:var(--ink3)}.src li{color:var(--ink3)}.src a{color:var(--ink2)}
.meta{font-size:12.5px;color:var(--ink3);margin:0 0 18px}
.cta2{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.cta2 a{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:999px;text-decoration:none;font-size:14px}
.cta2 .p{background:var(--g);color:#fff}.cta2 .s{border:1px solid var(--line);color:var(--ink)}
`;

const UI = {
  en: { brand: 'AmirReza Hemmatian', tag: 'Dubai Real Estate Expert · DXB Property Expert', cta: 'Free consultation', home: 'Home', guides: 'Guides',
    toc: 'On this page', by: 'By', ans: 'Short answer:', upd: 'Last reviewed', src: 'Sources', rel: 'Related', foot: 'Information only, not legal, tax or financial advice. Check current rules with the authority before you act.', agent: 'AmirReza Hemmatian — Dubai real estate' },
  fa: { brand: 'امیررضا همتیان', tag: 'کارشناس املاک دبی · DXB Property Expert', cta: 'مشاوره‌ی رایگان', home: 'خانه', guides: 'راهنماها',
    toc: 'در این صفحه', by: 'نویسنده:', ans: 'پاسخ کوتاه:', upd: 'آخرین بازبینی', src: 'منابع', rel: 'مطالب مرتبط', foot: 'این صفحه فقط اطلاع‌رسانی است و مشاوره‌ی حقوقی، مالیاتی یا مالی نیست. پیش از هر تصمیم، قوانین روز را از مرجع رسمی بپرسید.', agent: 'امیررضا همتیان — املاک دبی' },
  ar: { brand: 'أمير رضا همتيان', tag: 'خبير عقارات دبي · DXB Property Expert', cta: 'استشارة مجانية', home: 'الرئيسية', guides: 'الأدلة',
    toc: 'في هذه الصفحة', by: 'بقلم', ans: 'الإجابة المختصرة:', upd: 'آخر مراجعة', src: 'المصادر', rel: 'ذو صلة', foot: 'للمعلومات فقط وليست استشارة قانونية أو ضريبية أو مالية.', agent: 'أمير رضا همتيان — عقارات دبي' },
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtDate = (iso, l) => new Date(iso + 'T12:00:00Z').toLocaleDateString({ en: 'en-GB', fa: 'fa-IR', ar: 'ar-AE' }[l], { day: 'numeric', month: 'long', year: 'numeric', ...(l === 'fa' ? { calendar: 'gregory' } : {}) });

// {{BUDGET}} / {{BUDGET_DATE}} in a guide: price ranges from the CRM snapshot (scripts/budget-options.mjs)
// In Farsi/Arabic a signed number such as +31.4% would show as 31.4%+ : keep it left-to-right (text only, never inside tags)
const ltrSigned = (h, l) => l === 'en' ? h : h.replace(/<[^>]+>|(?<![\p{L}\d])[+−-]\d[\d.,]*\d?%?/gu, m => m[0] === '<' ? m : `<bdi dir="ltr">${m}</bdi>`);
const TMN = +(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/AED_TMN=(\d+)/) || [])[1];
const budget = (s, l) => s.includes('{{BUDGET') ? s.replace('{{BUDGET}}', () => budgetHtml(budgetSnap(), l, TMN)).replace('{{BUDGET_DATE}}', () => fmtDate(budgetSnap().asOf, l)) : s;

function page(d, l, langs) {
  const u = UI[l], t = d.text[l];
  const url = `${SITE}${PFX[l]}/guides/${d.slug}/`;
  const alt = langs.map(x => `<link rel="alternate" hreflang="${x}" href="${SITE}${PFX[x]}/guides/${d.slug}/">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${SITE}/guides/${d.slug}/">`;
  const loc = s => budget(s, l).replace(/href="\/(?!fa\/|ar\/)(guides|areas|launches)\//g, `href="${PFX[l]}/$1/`).replace(/href="\/#/g, `href="${PFX[l]}/#`);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: u.home, item: `${SITE}${PFX[l]}/` },
      { '@type': 'ListItem', position: 2, name: u.guides, item: `${SITE}${PFX[l]}/${d.crumb || '#office-guides'}` },
      { '@type': 'ListItem', position: 3, name: t.short, item: url }] },
    { '@context': 'https://schema.org', '@type': 'Article', headline: t.h1, description: t.desc, inLanguage: l, dateModified: d.reviewed, datePublished: d.published,
      mainEntityOfPage: url, author: { '@type': 'Person', name: 'AmirReza Hemmatian', url: `${SITE}/` }, publisher: { '@type': 'Organization', name: 'DXB Property Expert', url: `${SITE}/` } },
  ];
  const secs = t.sections;
  return `<!DOCTYPE html>
<html lang="${l}" dir="${DIR[l]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url}">
${alt}
<meta property="og:type" content="article"><meta property="og:title" content="${esc(t.title)}"><meta property="og:description" content="${esc(t.desc)}"><meta property="og:url" content="${url}">${d.image ? `<meta property="og:image" content="${SITE}${d.image}">` : ''}
<meta name="theme-color" content="#050505">
<link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="icon" href="/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap${l === 'en' ? '' : '&family=Vazirmatn:wght@400;500;700'}">
<style>${CSS}${EXTRA}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<nav class="nav"><div class="w">
  <a class="brand" href="${PFX[l]}/"><b>${u.brand}</b><span>${u.tag}</span></a>
  <div class="nr"><div class="lg">${langs.map(x => `<a href="${PFX[x]}/guides/${d.slug}/" hreflang="${x}" lang="${x}"${x === l ? ' aria-current="page"' : ''}>${LBL[x]}</a>`).join('')}</div><a class="c" href="${PFX[l]}/#contact">${u.cta}</a></div>
</div></nav>
<header class="hero"><div class="w art">
  <nav class="crumb" aria-label="Breadcrumb"><a href="${PFX[l]}/">${u.home}</a> › <a href="${PFX[l]}/${d.crumb || '#office-guides'}">${u.guides}</a> › ${esc(t.short)}</nav>
  <h1>${esc(t.h1)}</h1>
  <p class="meta">${u.by} <a href="${PFX[l]}/" style="color:inherit">${u.brand}</a> · ${u.upd}: <time datetime="${d.reviewed}">${fmtDate(d.reviewed, l)}</time></p>
  <p>${loc(t.intro)}</p>
  ${t.answer ? `<div class="box"><b>${u.ans}</b> ${loc(t.answer)}</div>` : ''}
  <div class="toc"><b>${u.toc}</b><ol>${secs.map(s => `<li><a href="#${s.id}">${esc(s.h)}</a></li>`).join('')}</ol></div>
</div></header>
<main>
${secs.map(s => `<section id="${s.id}"><div class="w art"><h2>${esc(s.h)}</h2>
${ltrSigned(loc(s.html), l)}
</div></section>`).join('\n')}
<section id="next"><div class="w art">
  <h2>${esc(t.ctaH)}</h2>
  <p>${loc(t.ctaP)}</p>
  <div class="cta2"><a class="p" href="${PFX[l]}${d.ctaHref || '/#contact'}">${esc(t.ctaBtn)}</a><a class="s" href="${WA}?text=${encodeURIComponent(t.waText)}">WhatsApp</a></div>
  ${t.related?.length ? `<h3 style="margin-top:34px">${u.rel}</h3><div class="rel">${t.related.map(([h, s, href]) => `<a href="${loc(`href="${href}"`).slice(6, -1)}">${esc(h)}<span>${esc(s)}</span></a>`).join('')}</div>` : ''}
</div></section>
<section id="sources"><div class="w art">
  <h2>${u.src}</h2>
  <ol class="src">${d.sources.map(s => `<li><a href="${s.url}" rel="noopener" target="_blank">${esc(s.name[l] || s.name.en)}</a> — ${esc(s.note[l] || s.note.en)} (${u.upd}: <time datetime="${s.checked}">${fmtDate(s.checked, l)}</time>)</li>`).join('')}</ol>
</div></section>
</main>
<footer><div class="w">${u.foot} · <a href="${PFX[l]}/">${u.agent}</a></div></footer>
</body>
</html>
`;
}

const dir = path.join(ROOT, 'data', 'guides');
const made = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const langs = ['en', 'fa', 'ar'].filter(l => d.text[l]);
  for (const l of langs) {
    const out = path.join(ROOT, PFX[l].slice(1), 'guides', d.slug);
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'index.html'), page(d, l, langs));
  }
  made.push([d.slug, langs]);
  console.log(`[guides] ${d.slug}: ${langs.join(', ')}`);
}

const sm = path.join(ROOT, 'sitemap.xml');
if (fs.existsSync(sm) && made.length) {
  let x = fs.readFileSync(sm, 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  const add = made.flatMap(([s, langs]) => langs.map(l => `  <url><loc>${SITE}${PFX[l]}/guides/${s}/</loc><lastmod>${today}</lastmod>${langs.map(a => `<xhtml:link rel="alternate" hreflang="${a}" href="${SITE}${PFX[a]}/guides/${s}/"/>`).join('')}</url>`)).join('\n');
  x = x.replace('</urlset>', add + '\n</urlset>');
  fs.writeFileSync(sm, x);
  console.log(`[guides] sitemap.xml: +${made.reduce((n, [, ls]) => n + ls.length, 0)} urls`);
}

// Farsi/Arabic home pages: point guide links to the same-language guide when it exists
for (const l of ['fa', 'ar']) {
  const f = path.join(ROOT, l, 'index.html');
  if (!fs.existsSync(f)) continue;
  let h = fs.readFileSync(f, 'utf8');
  for (const [s, langs] of made) if (langs.includes(l)) h = h.split(`href="/guides/${s}/`).join(`href="/${l}/guides/${s}/`);
  fs.writeFileSync(f, h);
}
