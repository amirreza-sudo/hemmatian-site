// "What each budget can buy" in the investment guide, from AmirReza's CRM.
//   node scripts/budget-options.mjs   runs on every Netlify deploy, before build-guides.mjs
// Reads the public ?action=match endpoint of the site's Apps Script (location, type, bedrooms, size and price only)
// and keeps just price ranges per budget, property type and kind of location in data/budget-options.json.
// Source (AmirReza, 2 Jan 2027): only the off-plan projects in the CRM's Inventory. Never resale, ready or rental rows.
// Rule (AmirReza, 2 Jan 2027): never name a project or community here; describe the kind of location instead.
// If the CRM cannot be reached or looks wrong, the committed snapshot and its own date stay. Never fails the deploy.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SNAP = path.join(ROOT, 'data', 'budget-options.json');
const TOP_SHOWN = 25e6;   // in the last budget, options that start above this are left out to keep the list short
const BANDS = [[0, 1e6], [1e6, 2e6], [2e6, 3e6], [3e6, 5e6], [5e6, Infinity]];

// The guide is about Dubai only: other emirates are skipped. First match wins; a location that matches nothing is skipped and logged.
const ZONES = [
  ['skip', /abu dhabi|adgm|yas island|saadiyat|fahid|reem|maryah|\brak\b|ras al khaimah/i],
  ['centre', /downtown|business bay|city walk|sheikh zayed road|design district|world trade|difc/i],
  ['near', /meydan|mohammed bin rashid|mbr city|al jad+af|creek harbour|festival city|nad al sheba/i],
  ['sea', /dubai marina|jbr|beach residence|palm|dubai harbour|dubai islands|maritime city|mina rashid|^jumeirah$|mjl|madinat jumeirah|port de lamer|sufouh|world island/i],
  ['green', /damac|dubai hills|town square|tilal|the valley|al barari|jumeirah park|emirates hills|investment park|al ain road/i],
  ['growth', /jvc|jvt|jumeirah village|arjan|majan|motor city|city of arabia|science park|production city|falcon city|dubai ?land|academic city|furjan|dubai south|emaar south|expo city|lake towers|jlt|jebel ali/i],
];
const ZONE_ORDER = ['centre', 'near', 'sea', 'growth', 'green'];
export const zoneOf = loc => (ZONES.find(([, re]) => re.test(loc)) || [null])[0];

function kindOf(m, top) {
  if (m.type === 'Office') return 'office';
  if (m.type === 'Retail') return 'shop';
  if (m.type === 'Penthouse') return 'pent';
  const n = m.beds === 'Studio' ? 0 : Math.floor(parseFloat(m.beds));
  if (!(n >= 0)) return null;
  if (m.type === 'Apartment') return top ? (n <= 2 ? 'a12' : n === 3 ? 'a3' : 'a4') : 'a' + Math.min(n, 4);
  const t = m.type === 'Villa' ? 'v' : m.type === 'Townhouse' ? 't' : null;
  if (!t || n < 2) return null;
  return top ? t + (n <= 4 ? '34' : '5') : t + Math.min(n, 5);
}
const KIND_ORDER = ['a0', 'a12', 'a1', 'a2', 'a3', 'a4', 'pent', 't2', 't3', 't4', 't34', 't5', 'v2', 'v3', 'v4', 'v34', 'v5', 'office', 'shop'];

export function aggregate(d) {
  const unknown = new Set(), bands = BANDS.map(() => ({}));
  for (const m of d.matches) {
    if (m.src !== 'inventory' || m.status !== 'Off-Plan') continue;
    const p = +m.price, loc = String(m.location || '');
    if (!(p >= 350000) || (m.size > 150 && p / m.size < 600)) continue;   // typing errors
    let z = zoneOf(loc);
    if (!z) { unknown.add(loc); continue; }
    if (z === 'skip') continue;
    const i = BANDS.findIndex(([a, b]) => p >= a && p < b), k = kindOf(m, i === BANDS.length - 1);
    if (!k) continue;
    if (/^[tv]\d/.test(k) && (z === 'growth' || z === 'centre')) z = 'green';   // houses there are in villa communities
    const c = (bands[i][k] ||= {})[z] ||= [p, p];
    c[0] = Math.min(c[0], p); c[1] = Math.max(c[1], p);
  }
  return { asOf: d.asOf, bands, unknown: [...unknown] };
}
export const usable = a => /^\d{4}-\d{2}-\d{2}$/.test(a.asOf || '') && a.bands.every(b => Object.keys(b).length >= 2);

const T = {
  en: {
    kinds: { a0: 'Studio', a1: 'One-bedroom apartment', a2: 'Two-bedroom apartment', a3: 'Three-bedroom apartment', a4: 'Apartment, four bedrooms or more', a12: 'One- or two-bedroom apartment', pent: 'Penthouse',
      t2: 'Two-bedroom townhouse', t3: 'Three-bedroom townhouse', t4: 'Four-bedroom townhouse', t34: 'Townhouse, three or four bedrooms', t5: 'Townhouse, five bedrooms or more',
      v2: 'Two-bedroom villa', v3: 'Three-bedroom villa', v4: 'Four-bedroom villa', v34: 'Villa, three or four bedrooms', v5: 'Villa, five bedrooms or more', office: 'Office', shop: 'Shop' },
    zones: { centre: 'city centre', near: 'close to the centre', sea: 'by the sea', growth: 'growing neighbourhoods', green: 'villa communities' },
    bands: ['Under AED 1 million', 'AED 1–2 million', 'AED 2–3 million', 'AED 3–5 million', 'AED 5 million and above'],
    sep: '; ', range: (a, b) => `${a}–${b}`, one: a => `about ${a}`, from: a => `from ${a}`,
    usd: (a, b) => !a ? `up to about USD ${b}` : !b ? `from about USD ${a}` : `about USD ${a}–${b}`, k: 'K', m: 'M' },
  fa: {
    kinds: { a0: 'استودیو', a1: 'آپارتمان یک‌خوابه', a2: 'آپارتمان دوخوابه', a3: 'آپارتمان سه‌خوابه', a4: 'آپارتمان چهارخوابه و بزرگ‌تر', a12: 'آپارتمان یک یا دوخوابه', pent: 'پنت‌هاوس',
      t2: 'تاون‌هاوس دوخوابه', t3: 'تاون‌هاوس سه‌خوابه', t4: 'تاون‌هاوس چهارخوابه', t34: 'تاون‌هاوس سه یا چهارخوابه', t5: 'تاون‌هاوس پنج‌خوابه و بزرگ‌تر',
      v2: 'ویلای دوخوابه', v3: 'ویلای سه‌خوابه', v4: 'ویلای چهارخوابه', v34: 'ویلای سه یا چهارخوابه', v5: 'ویلای پنج‌خوابه و بزرگ‌تر', office: 'دفتر اداری', shop: 'مغازه' },
    zones: { centre: 'مرکز شهر', near: 'نزدیک مرکز شهر', sea: 'کنار دریا', growth: 'محله‌های رو به رشد', green: 'شهرک‌های ویلایی' },
    bands: ['زیر ۱ میلیون درهم', '۱ تا ۲ میلیون درهم', '۲ تا ۳ میلیون درهم', '۳ تا ۵ میلیون درهم', '۵ میلیون درهم و بیشتر'],
    sep: '؛ ', range: (a, b) => `${a} تا ${b}`, one: a => `حدود ${a}`, from: a => `از ${a}`,
    usd: (a, b) => !a ? `تا حدود ${b} دلار` : !b ? `از حدود ${a} دلار` : `حدود ${a} تا ${b} دلار`, k: ' هزار', m: ' میلیون',
    tmn: (a, b) => !a ? `تا حدود ${b} میلیارد تومان` : !b ? `از حدود ${a} میلیارد تومان` : `حدود ${a} تا ${b} میلیارد تومان` },
  ar: {
    kinds: { a0: 'استوديو', a1: 'شقة بغرفة نوم', a2: 'شقة بغرفتي نوم', a3: 'شقة بثلاث غرف نوم', a4: 'شقة بأربع غرف نوم أو أكثر', a12: 'شقة بغرفة أو غرفتي نوم', pent: 'بنتهاوس',
      t2: 'تاون هاوس بغرفتي نوم', t3: 'تاون هاوس بثلاث غرف', t4: 'تاون هاوس بأربع غرف', t34: 'تاون هاوس بثلاث أو أربع غرف', t5: 'تاون هاوس بخمس غرف أو أكثر',
      v2: 'فيلا بغرفتي نوم', v3: 'فيلا بثلاث غرف', v4: 'فيلا بأربع غرف', v34: 'فيلا بثلاث أو أربع غرف', v5: 'فيلا بخمس غرف أو أكثر', office: 'مكتب', shop: 'محل تجاري' },
    zones: { centre: 'وسط المدينة', near: 'قرب وسط المدينة', sea: 'على البحر', growth: 'أحياء نامية', green: 'مجمعات الفلل' },
    bands: ['أقل من مليون درهم', '1–2 مليون درهم', '2–3 ملايين درهم', '3–5 ملايين درهم', '5 ملايين درهم فأكثر'],
    sep: '؛ ', range: (a, b) => `${a} إلى ${b}`, one: a => `نحو ${a}`, from: a => `من ${a}`,
    usd: (a, b) => !a ? `حتى نحو ${b} دولار` : !b ? `من نحو ${a} دولار` : `نحو ${a} إلى ${b} دولار`, k: ' ألف', m: ' مليون' },
};
const digits = (s, l) => l === 'fa' ? String(s).replace(/\d/g, x => '۰۱۲۳۴۵۶۷۸۹'[x]).replace(/\./g, '٫') : String(s);

export function render(a, l, tmnRate) {
  const t = T[l], mil = (n, lim) => { let c = Math.round(n / 1e4); if (c * 1e4 >= lim) c = Math.floor(n / 1e4); return digits(String(c / 100), l); };
  const usd = n => { const u = n / 3.65; return digits(u >= 1e6 ? (u / 1e6).toFixed(2) + t.m : Math.round(u / 1e3) + t.k, l); };
  const tmn = n => digits(Math.round(n * tmnRate / 1e9), l);
  return a.bands.map((b, i) => {
    const [lo, hi] = BANDS[i], top = hi === Infinity;
    const conv = f => [lo ? f(lo) : '', top ? '' : f(hi)];
    const money = [t.usd(...conv(usd)), ...(t.tmn && tmnRate ? [t.tmn(...conv(tmn))] : [])].join(' · ');
    const lines = KIND_ORDER.map(k => [k, ZONE_ORDER.filter(z => b[k]?.[z] && (!top || b[k][z][0] < TOP_SHOWN))]).filter(([, zs]) => zs.length).map(([k, zs]) => `<li><b>${t.kinds[k]}:</b> ${zs.map(z => {
      const [x, y] = b[k][z];
      return `${t.zones[z]} (${top ? t.from(mil(x, hi)) : y - x < 5e4 ? t.one(mil(x, hi)) : t.range(mil(x, hi), mil(y, hi))})`;
    }).join(t.sep)}</li>`);
    return `<h3>${t.bands[i]}</h3><p class="meta" style="margin:0 0 6px">${money}</p><ul>${lines.join('')}</ul>`;
  }).join('');
}
// plain English lines for the site's assistant (netlify/functions/dxb-agent.js bundles the snapshot)
const plain = a => render(a, 'en').split('<h3>').slice(1).map((b, i) => b.replace(/<p class="meta"[^>]*>(.*?)<\/p>/, ' ($1)').replace(/<li>/g, '\n  - ').replace(/<[^>]+>/g, '') + missing(a.bands[i])).join('\n');
const missing = b => { const no = [['townhouse', /^t\d/], ['villa', /^v\d/], ['office', /^office$/], ['shop', /^shop$/]].filter(([, re]) => !Object.keys(b).some(k => re.test(k))).map(x => x[0]); return no.length ? `\n  - NOT available in this budget, never offer: ${no.join(', ')}` : ''; };
export const snapshot = () => JSON.parse(fs.readFileSync(SNAP, 'utf8'));

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const url = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/)[0];
    const res = await fetch(url + '?action=match&min=0&max=999999999&type=&beds=&status=', { signal: AbortSignal.timeout(25000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const d = await res.json();
    if (!d.ok || !Array.isArray(d.matches) || d.matches.length < 150) throw new Error('too few CRM rows');
    const { unknown, ...a } = aggregate(d);
    if (!usable(a)) throw new Error('a budget has too few options');
    a.text = plain(a);
    fs.writeFileSync(SNAP, JSON.stringify(a, null, 1) + '\n');
    console.log(`[budget] ${d.matches.length} CRM rows, as of ${a.asOf}` + (unknown.length ? '; locations not mapped: ' + unknown.join(', ') : ''));
  } catch (e) { console.log('[budget] kept the committed snapshot: ' + e.message); }
}
