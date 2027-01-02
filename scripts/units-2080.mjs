// Real homes with a 20/80 plan, for the 20/80 guide ({{UNITS2080}}), from the off-plan projects in AmirReza's CRM Inventory.
//   node scripts/units-2080.mjs   runs on every Netlify deploy, before build-guides.mjs
// Same public ?action=match endpoint and rules as budget-options.mjs: no project, developer or community names.
// Shown by kind of home (place, lifestyle, when the 80% is due), with the lowest price per bedroom count in each kind.
// If the CRM cannot be reached, the committed snapshot and its own date stay. Never fails the deploy.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zoneOf } from './budget-options.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SNAP = path.join(ROOT, 'data', 'units-2080.json');
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// "Q4 2028", "Mon Mar 15 2027 …" or "Ready; balance 22 Feb 2027" → { q, y, ready }
export function due(s) {
  s = String(s || ''); const ready = /ready/i.test(s);
  const a = s.match(/Q([1-4])\s*(20\d\d)/i); if (a) return { q: +a[1], y: +a[2], ready };
  const m = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i), y = s.match(/\b20\d\d\b/);
  return m && y ? { q: Math.floor(MON.indexOf(m[1].toLowerCase()) / 3) + 1, y: +y[0], ready } : { ready };
}
export const pick = d => ({ asOf: d.asOf, units: d.matches
  .filter(m => m.src === 'inventory' && m.status === 'Off-Plan' && /^20\s*\/\s*80$/.test(String(m.plan).trim()) && +m.price >= 350000)
  .map(m => ({ ref: m.ref, type: m.type, beds: String(m.beds || ''), size: +m.size || 0, price: +m.price, zone: zoneOf(String(m.location || '')), ...due(m.handover) }))
  .filter(u => u.zone !== 'skip')
  .sort((a, b) => a.price - b.price) });
export const snapshot = () => JSON.parse(fs.readFileSync(SNAP, 'utf8'));

const T = {
  en: { th: ['Home', 'Price from', '20% at the start', '80% at handover', 'Handover', ''], zone: { centre: 'city centre', near: 'close to the centre', sea: 'by the sea', growth: 'growing neighbourhood', green: 'villa community' },
    type: { Apartment: 'apartment', Penthouse: 'penthouse', Villa: 'villa', Townhouse: 'townhouse', Office: 'Office', Retail: 'Shop' }, home: (b, t) => b ? `${b}-bedroom ${t}` : t, studio: 'Studio',
    sqft: 'sq ft', aed: n => `AED ${n}`, usd: n => `about USD ${n}`, q: (q, y) => `Q${q} ${y}`, ready: 'Ready', readyBy: w => `Ready; 80% by ${w}`, ask: 'Ask', wa: (h, p, r) => `Hello AmirReza, I saw this home with a 20/80 plan in your guide: ${h}, AED ${p} (ref ${r}). Please send me the details.`,
    asOf: d => `From AmirReza’s current files, ${d}. The 4% DLD fee is added to the 20%.`, none: 'Ask AmirReza which homes have a 20/80 plan today.' },
  fa: { th: ['خانه', 'قیمت از', '۲۰٪ اول', '۸۰٪ هنگام تحویل', 'تحویل', ''], zone: { centre: 'مرکز شهر', near: 'نزدیک مرکز شهر', sea: 'کنار دریا', growth: 'محله‌ی رو به رشد', green: 'شهرک ویلایی' },
    type: { Apartment: 'آپارتمان', Penthouse: 'پنت‌هاوس', Villa: 'ویلا', Townhouse: 'تاون‌هاوس', Office: 'دفتر اداری', Retail: 'مغازه' }, home: (b, t) => b ? `${t} ${b} خوابه` : t, studio: 'استودیو',
    sqft: 'فوت مربع', aed: n => `${n} درهم`, usd: n => `حدود ${n} دلار`, tmn: n => `حدود ${n} میلیارد تومان`, q: (q, y) => `سه‌ماهه‌ی ${['اول', 'دوم', 'سوم', 'چهارم'][q - 1]} ${y}`, ready: 'آماده', readyBy: w => `آماده؛ ۸۰٪ تا ${w}`, ask: 'سؤال', wa: (h, p, r) => `سلام امیررضا، این خانه با طرح ۲۰/۸۰ را در راهنمای سایت دیدم: ${h}، ${p} درهم (کد ${r}). لطفاً جزئیاتش را بفرستید.`,
    asOf: d => `از فایل‌های فعلی امیررضا، ${d}. ۴٪ هزینه‌ی DLD به ۲۰٪ اول اضافه می‌شود.`, none: 'از امیررضا بپرسید امروز کدام خانه‌ها طرح ۲۰/۸۰ دارند.' },
  ar: { th: ['المنزل', 'السعر من', '20% في البداية', '80% عند التسليم', 'التسليم', ''], zone: { centre: 'وسط المدينة', near: 'قرب وسط المدينة', sea: 'على البحر', growth: 'حي نامٍ', green: 'مجمع فلل' },
    type: { Apartment: 'شقة', Penthouse: 'بنتهاوس', Villa: 'فيلا', Townhouse: 'تاون هاوس', Office: 'مكتب', Retail: 'محل تجاري' }, home: (b, t) => b ? `${t}، غرف النوم: ${b}` : t, studio: 'استوديو',
    sqft: 'قدم مربع', aed: n => `${n} درهم`, usd: n => `نحو ${n} دولار`, q: (q, y) => `الربع ${['الأول', 'الثاني', 'الثالث', 'الرابع'][q - 1]} ${y}`, ready: 'جاهز', readyBy: w => `جاهز؛ 80% حتى ${w}`, ask: 'اسأل', wa: (h, p, r) => `مرحباً أمير رضا، رأيت هذا المنزل بخطة 20/80 في دليل الموقع: ${h}، ${p} درهم (المرجع ${r}). أرجو إرسال التفاصيل.`,
    asOf: d => `من ملفات أمير رضا الحالية، ${d}. تُضاف رسوم الدائرة 4% إلى دفعة 20%.`, none: 'اسأل أمير رضا عن المنازل المتاحة اليوم بخطة 20/80.' },
};
const loc = (s, l) => l === 'fa' ? String(s).replace(/\d/g, c => '۰۱۲۳۴۵۶۷۸۹'[c]).replace(/,/g, '٬').replace(/\./g, '٫') : String(s);
const num = (n, l) => loc(Math.round(n).toLocaleString('en-US'), l);

const K = {
  en: {
    seaLater: ['Apartments by the sea, still being built', 'Life close to the beach and the waterfront, with the sea as part of every day. The 80% is due more than a year from now, so this is the kind that shows what 20/80 does best: a low payment now, time to prepare the rest, and the option to sell before handover.'],
    seaSoon: ['Apartments by the sea, handover soon', 'The same waterfront life without a long wait. The 80% is due within months, so it suits a buyer who has the money or a mortgage ready and wants to move in or start renting out soon.'],
    pent: ['Penthouses by the sea', 'Large homes with space, privacy and wide views. For a family that wants a main home by the water, or an investor looking for a rare home rather than the lowest price.'],
    growth: ['Apartments in growing neighbourhoods', 'A lower starting price, with shops, parks and daily services around you. It suits a first purchase in Dubai and investors who want to rent to people who live and work in the city.'],
    city: ['Homes in and near the city centre', 'Close to offices, restaurants and the main sights. It suits people who want a short way to work and investors who rent to professionals.'],
    green: ['Homes in villa communities', 'More space, greenery and quiet streets. It suits families who plan to stay for years, and investors who prefer long-term tenants.'] },
  fa: {
    seaLater: ['آپارتمان کنار دریا، در حال ساخت', 'زندگی نزدیک ساحل، جایی که دریا بخشی از هر روزتان است. موعد ۸۰٪ بیش از یک سال دیگر است؛ پس مزیت ۲۰/۸۰ اینجا از همه بیشتر دیده می‌شود: الان پرداخت کم، فرصت برای آماده کردن بقیه، و امکان فروش پیش از تحویل.'],
    seaSoon: ['آپارتمان کنار دریا، نزدیک تحویل', 'همان زندگی ساحلی، بدون انتظار طولانی. موعد ۸۰٪ چند ماه دیگر است؛ پس مناسب کسی است که پول یا وامش آماده است و می‌خواهد زود ساکن شود یا خانه را اجاره بدهد.'],
    pent: ['پنت‌هاوس کنار دریا', 'خانه‌های بزرگ با فضای باز، حریم خصوصی و چشم‌انداز وسیع. مناسب خانواده‌ای که خانه‌ی اصلی‌اش را کنار آب می‌خواهد، یا سرمایه‌گذاری که دنبال خانه‌ی کمیاب است، نه پایین‌ترین قیمت.'],
    growth: ['آپارتمان در محله‌های رو به رشد', 'قیمت شروع پایین‌تر، با فروشگاه، پارک و خدمات روزمره در اطراف. مناسب اولین خرید در دبی و سرمایه‌گذاری که می‌خواهد به ساکنان و شاغلان شهر اجاره بدهد.'],
    city: ['خانه در مرکز شهر و نزدیک آن', 'نزدیک دفاتر، رستوران‌ها و دیدنی‌های اصلی شهر. مناسب کسی که راه کوتاه تا محل کار می‌خواهد و سرمایه‌گذاری که به متخصصان شاغل اجاره می‌دهد.'],
    green: ['خانه در شهرک‌های ویلایی', 'فضای بیشتر، محیط سبز و خیابان‌های آرام. مناسب خانواده‌هایی که می‌خواهند چند سال بمانند و سرمایه‌گذارانی که مستأجر بلندمدت ترجیح می‌دهند.'] },
  ar: {
    seaLater: ['شقق على البحر قيد الإنشاء', 'حياة قريبة من الشاطئ والواجهة البحرية، والبحر جزء من يومك. موعد دفع 80% بعد أكثر من سنة، لذلك تظهر هنا ميزة خطة 20/80 بأوضح صورة: دفعة منخفضة الآن، ووقت لتجهيز الباقي، وإمكانية البيع قبل التسليم.'],
    seaSoon: ['شقق على البحر قريبة التسليم', 'الحياة البحرية نفسها من دون انتظار طويل. موعد دفع 80% خلال أشهر، لذلك تناسب من لديه المبلغ أو التمويل جاهزاً ويريد السكن أو التأجير قريباً.'],
    pent: ['بنتهاوس على البحر', 'منازل كبيرة بمساحات واسعة وخصوصية وإطلالات مفتوحة. تناسب عائلة تريد منزلها الرئيسي قرب الماء، أو مستثمراً يبحث عن منزل نادر لا عن أقل سعر.'],
    growth: ['شقق في أحياء نامية', 'سعر بداية أقل، مع متاجر وحدائق وخدمات يومية حولك. تناسب الشراء الأول في دبي والمستثمر الذي يريد التأجير لمن يسكنون ويعملون في المدينة.'],
    city: ['منازل في وسط المدينة وبالقرب منه', 'قريبة من المكاتب والمطاعم وأبرز المعالم. تناسب من يريد طريقاً قصيراً إلى العمل والمستثمر الذي يؤجر للمهنيين.'],
    green: ['منازل في مجمعات الفلل', 'مساحة أكبر وخضرة وشوارع هادئة. تناسب العائلات التي تنوي البقاء سنوات والمستثمرين الذين يفضلون المستأجر طويل الأمد.'] },
};
const ORDER = ['seaLater', 'growth', 'seaSoon', 'pent', 'city', 'green'];
// "soon" = the 80% falls due within about a year of the snapshot date
const soon = (u, asOf) => u.ready || !u.q || (u.y * 12 + u.q * 3) - (+asOf.slice(0, 4) * 12 + +asOf.slice(5, 7)) <= 12;
const kind = (u, asOf) => u.type === 'Office' || u.type === 'Retail' ? null : u.zone === 'sea' ? (u.type === 'Penthouse' ? 'pent' : soon(u, asOf) ? 'seaSoon' : 'seaLater') : u.zone === 'growth' || u.zone === 'green' ? u.zone : u.zone ? 'city' : null;

export function render(s, l, tmn, wa, fmtDate) {
  const t = T[l], out = [], nw = x => `<span style="white-space:nowrap">${x}</span>`;
  for (const k of ORDER) {
    const best = {};   // units come sorted by price: the first of each bedroom count is the lowest
    for (const u of s.units) if (kind(u, s.asOf) === k) best[u.type + u.beds] ||= u;
    const list = Object.values(best); if (!list.length) continue;
    const rows = list.map(u => {
      const h = u.beds === 'Studio' ? t.studio : t.home(loc(u.beds, l), t.type[u.type]), when = u.q ? t.q(u.q, loc(u.y, l)) : '';
      const conv = [t.usd(num(Math.round(u.price / 3650) * 1000, l)), t.tmn && tmn ? t.tmn(num(u.price * tmn / 1e9, l)) : ''].filter(Boolean).map(nw).join('<br>');
      const msg = t.wa(`${h}${l === 'en' ? ', ' : '، '}${t.zone[u.zone]}`, num(u.price, l), u.ref);
      return `<tr><td style="color:var(--ink)">${h}${u.size ? `<small>${num(u.size, l)} ${t.sqft}</small>` : ''}</td><td>${nw(t.aed(num(u.price, l)))}<small>${conv}</small></td><td>${nw(t.aed(num(u.price * .2, l)))}</td><td>${nw(t.aed(num(u.price * .8, l)))}</td><td>${u.ready ? (when ? t.readyBy(when) : t.ready) : when}</td><td><a href="${wa}?text=${encodeURIComponent(msg)}">${t.ask}</a></td></tr>`;
    }).join('');
    out.push(`<h3>${K[l][k][0]}</h3><p>${K[l][k][1]}</p><div class="cmp"><table style="min-width:700px"><thead><tr>${t.th.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`);
  }
  return out.length ? out.join('') + `<p class="meta">${t.asOf(fmtDate(s.asOf, l))}</p>` : `<p>${t.none}</p>`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const url = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/)[0];
    const res = await fetch(url + '?action=match&min=0&max=999999999&type=&beds=&status=', { signal: AbortSignal.timeout(25000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const d = await res.json();
    if (!d.ok || !Array.isArray(d.matches) || d.matches.length < 150 || !/^\d{4}-\d{2}-\d{2}$/.test(d.asOf || '')) throw new Error('unexpected CRM reply');
    const s = pick(d);
    fs.writeFileSync(SNAP, JSON.stringify(s, null, 1) + '\n');
    console.log(`[20/80] ${s.units.length} homes, as of ${s.asOf}`);
  } catch (e) { console.log('[20/80] kept the committed snapshot: ' + e.message); }
}
