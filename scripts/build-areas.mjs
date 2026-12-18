// Builds one page per Dubai area in English, Farsi and Arabic from data/areas/<slug>.json.
//   /areas/<slug>/   /fa/areas/<slug>/   /ar/areas/<slug>/
// Runs on every Netlify deploy after build-i18n.mjs (see netlify.toml) and adds the pages to sitemap.xml.
// The generated folders are not in git (.gitignore). Edit the JSON (numbers, texts) or the template below.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://dxbpropertyexpert.com';
const WA = 'https://wa.me/971542347774';
const LANGS = ['en', 'fa', 'ar'];
const PFX = { en: '', fa: '/fa', ar: '/ar' };
const DIR = { en: 'ltr', fa: 'rtl', ar: 'rtl' };

const FA_DIG = '۰۱۲۳۴۵۶۷۸۹';
const MONTHS = {
  en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  fa: ['ژانویه','فوریه','مارس','آوریل','مه','ژوئن','ژوئیه','اوت','سپتامبر','اکتبر','نوامبر','دسامبر'],
  ar: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
};
const faNum = (s, l) => l === 'fa' ? String(s).replace(/\d/g, d => FA_DIG[d]) : String(s);
const ym = (s, l) => { const [y, m] = s.split('-'); return `${MONTHS[l][+m - 1]} ${faNum(y, l)}`; };
const dmy = (s, l) => { const [y, m, d] = s.split('-'); return l === 'en' ? `${+d} ${MONTHS.en[+m - 1]} ${y}` : `${faNum(+d, l)} ${MONTHS[l][+m - 1]} ${faNum(y, l)}`; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = n => n.toLocaleString('en-US');

const UI = {
  en: {
    brand: 'AmirReza Hemmatian', tag: 'Dubai Real Estate Expert · DXB Property Expert', cta: 'Free consultation',
    home: 'Home', areas: 'Dubai areas', wa: 'Free consultation on WhatsApp', toRent: 'Rent table',
    kYield: 'Gross rental yield', kPsf: 'Median price per sq ft', kGrowth: 'Price growth over 3 years', kDeals: 'Sales in 12 months',
    kSrc: (m) => `Property Monitor (sales index and yield, ${m}) · Sales count: Property Finder, last 12 months (DLD data)`,
    topEb: (a, b) => `Best-selling projects · ${a} – ${b}`, topH: (n) => `This month's best-selling projects in ${n}`,
    topLead: 'Ranked by sales registered with the DLD. Off-plan means buying from the developer before completion; ready means buying a completed unit on the resale market.',
    tOff: 'Off-plan', tRdy: 'Ready (resale)', deals: 'Sales this month', types: 'Unit types', range: 'Price range', medPsf: 'Median per sq ft', hand: 'Handover', pay: 'Payment plan',
    topSrc: 'Source: sales registered with the DLD, via Property Finder; payment plans as announced by the developers.',
    rentEb: 'Rents · leases registered with the DLD', rentH: (n) => `Average rent in ${n} by unit type`,
    rentLead: (m) => `Median yearly rent in leases registered in ${m}. "New lease" means a new tenant; "renewal" means the same tenant renewing.`,
    rCols: ['Unit type', 'New lease (yearly)', 'Renewal (yearly)', 'Approx. monthly', 'Leases in 12 months'],
    rTypes: { studio: 'Studio', '1br': '1 bedroom', '2br': '2 bedrooms', '3br': '3 bedrooms', villa: 'Villa / townhouse' },
    cmpQ: (n) => `Want to compare rents in ${n} with JVT, Downtown, Meydan or DIFC?`, cmpA: 'Rent comparison for all Dubai areas →',
    rentSrc: 'Source: leases registered with the DLD, via Property Finder. 2 and 3 bedrooms are apartments. Monthly figure = yearly ÷ 12.',
    priceEb: 'Prices · Property Monitor', priceH: (g) => `Prices are up ${g} in 3 years`, priceLead: 'Median price per square foot (all unit types):',
    aboutEb: 'At a glance', aboutH: 'Who is it for?',
    fOwn: 'Ownership', fOwnV: 'Freehold, all nationalities', fMed: 'Median sale price', fDist: 'Most traded parts', fRent1: '1-bedroom rent', perYr: '/ yr',
    exEb: 'A simple example', exH: (n) => `What rent does an AED 1M apartment in ${n} earn?`, exLead: (y) => `At a ${y} gross yield (Property Monitor):`,
    ex1: 'Purchase price', ex2: 'Approx. yearly rent (gross)', ex3: 'DLD transfer fee (4%)',
    faqEb: 'Questions', faqH: (n) => `Before you buy or rent in ${n}`,
    ctaH: (n) => `Looking for the right unit in ${n}?`, ctaP: 'Tell us your budget and goal; AmirReza will personally send you the best options.',
    foot: 'Data: Property Monitor and Property Finder (transactions registered with the Dubai Land Department).', agent: 'AmirReza Hemmatian, real estate agent at Bancor Real Estate',
    beds: (a, b) => (a === 0 ? 'Studio' : `${a} BR`) + (b > a ? ` – ${b} BR` : ''), approx: '≈',
  },
  fa: {
    brand: 'امیررضا همتیان', tag: 'کارشناس املاک دبی · DXB Property Expert', cta: 'مشاوره‌ی رایگان',
    home: 'خانه', areas: 'مناطق دبی', wa: 'مشاوره‌ی رایگان در واتساپ', toRent: 'جدول اجاره‌ها',
    kYield: 'بازده ناخالص اجاره', kPsf: 'میانه‌ی قیمت هر فوت', kGrowth: 'رشد قیمت در ۳ سال', kDeals: 'معامله‌ی فروش در ۱۲ ماه',
    kSrc: (m) => `Property Monitor (شاخص فروش و بازده، ${m}) · تعداد معاملات: Property Finder، ۱۲ ماه اخیر (داده‌ی DLD)`,
    topEb: (a, b) => `پروژه‌های پرفروش · ${a} تا ${b}`, topH: (n) => `پرفروش‌ترین پروژه‌های ${n} در این ماه`,
    topLead: 'رتبه‌بندی بر اساس معاملات فروش ثبت‌شده در DLD. آف‌پلن یعنی خرید از سازنده قبل از تحویل؛ آماده یعنی خرید واحد تحویل‌شده (ریسیل).',
    tOff: 'آف‌پلن', tRdy: 'آماده (ریسیل)', deals: 'معاملات این ماه', types: 'نوع واحد', range: 'بازه‌ی قیمت', medPsf: 'میانه‌ی هر فوت', hand: 'تحویل', pay: 'شرایط پرداخت',
    topSrc: 'منبع: معاملات ثبت‌شده در DLD از طریق Property Finder؛ شرایط پرداخت طبق اعلام سازنده.',
    rentEb: 'اجاره · قراردادهای ثبت‌شده در DLD', rentH: (n) => `میانگین اجاره در ${n} به تفکیک نوع واحد`,
    rentLead: (m) => `میانه‌ی اجاره‌ی سالانه در قراردادهای ثبت‌شده‌ی ${m}. «قرارداد جدید» یعنی مستأجر تازه؛ «تمدید» یعنی همان مستأجر قبلی.`,
    rCols: ['نوع واحد', 'قرارداد جدید (سالانه)', 'تمدید (سالانه)', 'ماهانه‌ی تقریبی', 'قراردادها در ۱۲ ماه'],
    rTypes: { studio: 'استودیو', '1br': '۱ خوابه', '2br': '۲ خوابه', '3br': '۳ خوابه', villa: 'ویلا / تاون‌هاوس' },
    cmpQ: (n) => `می‌خواهید اجاره‌ی ${n} را با JVT، داون‌تاون، میدان یا DIFC مقایسه کنید؟`, cmpA: 'جدول مقایسه‌ی اجاره در همه‌ی مناطق دبی ←',
    rentSrc: 'منبع: قراردادهای اجاره‌ی ثبت‌شده در DLD از طریق Property Finder. ۲ و ۳ خوابه آپارتمان است. ماهانه = سالانه ÷ ۱۲.',
    priceEb: 'قیمت · Property Monitor', priceH: (g) => `قیمت در ۳ سال ${g} بالا رفته`, priceLead: 'میانه‌ی قیمت هر فوت مربع (همه‌ی نوع واحدها):',
    aboutEb: 'در یک نگاه', aboutH: 'برای چه کسی مناسب است؟',
    fOwn: 'مالکیت', fOwnV: 'فری‌هولد، برای همه‌ی ملیت‌ها', fMed: 'میانه‌ی قیمت معاملات', fDist: 'پرمعامله‌ترین بخش‌ها', fRent1: 'اجاره‌ی ۱ خوابه', perYr: '/ yr',
    exEb: 'یک مثال ساده', exH: (n) => `آپارتمان یک‌میلیون درهمی در ${n} چقدر اجاره می‌دهد؟`, exLead: (y) => `با بازده ناخالص ${y} (Property Monitor):`,
    ex1: 'قیمت خرید', ex2: 'اجاره‌ی سالانه‌ی تقریبی (ناخالص)', ex3: 'هزینه‌ی انتقال DLD (۴٪)',
    faqEb: 'سؤال‌های رایج', faqH: (n) => `قبل از خرید یا اجاره در ${n}`,
    ctaH: (n) => `دنبال واحد مناسب در ${n} هستید؟`, ctaP: 'بودجه و هدفتان را بگویید؛ امیررضا شخصاً بهترین گزینه‌ها را برایتان می‌فرستد.',
    foot: 'داده‌ها: Property Monitor و Property Finder (معاملات ثبت‌شده در اداره‌ی اراضی دبی).', agent: 'امیررضا همتیان، مشاور املاک در Bancor Real Estate',
    beds: (a, b) => (a === 0 ? 'استودیو' : `${faNum(a, 'fa')} خواب`) + (b > a ? ` تا ${faNum(b, 'fa')} خواب` : ''), approx: '≈',
  },
  ar: {
    brand: 'أمير رضا همتيان', tag: 'خبير العقارات في دبي · DXB Property Expert', cta: 'استشارة مجانية',
    home: 'الرئيسية', areas: 'مناطق دبي', wa: 'استشارة مجانية عبر واتساب', toRent: 'جدول الإيجارات',
    kYield: 'العائد الإيجاري الإجمالي', kPsf: 'وسيط سعر القدم المربع', kGrowth: 'نمو الأسعار خلال 3 سنوات', kDeals: 'صفقات بيع خلال 12 شهراً',
    kSrc: (m) => `Property Monitor (مؤشر المبيعات والعائد، ${m}) · عدد الصفقات: Property Finder، آخر 12 شهراً (بيانات DLD)`,
    topEb: (a, b) => `المشاريع الأكثر مبيعاً · ${a} – ${b}`, topH: (n) => `المشاريع الأكثر مبيعاً في ${n} هذا الشهر`,
    topLead: 'الترتيب حسب صفقات البيع المسجلة لدى دائرة الأراضي. على الخارطة يعني الشراء من المطوّر قبل الإنجاز؛ الجاهز يعني شراء وحدة مكتملة في سوق إعادة البيع.',
    tOff: 'على الخارطة', tRdy: 'جاهز (إعادة بيع)', deals: 'صفقات هذا الشهر', types: 'أنواع الوحدات', range: 'نطاق السعر', medPsf: 'وسيط القدم المربع', hand: 'التسليم', pay: 'خطة الدفع',
    topSrc: 'المصدر: صفقات مسجلة لدى دائرة الأراضي عبر Property Finder؛ خطط الدفع كما أعلنها المطوّرون.',
    rentEb: 'الإيجارات · عقود مسجلة لدى دائرة الأراضي', rentH: (n) => `متوسط الإيجار في ${n} حسب نوع الوحدة`,
    rentLead: (m) => `وسيط الإيجار السنوي في العقود المسجلة في ${m}. «عقد جديد» يعني مستأجراً جديداً؛ «تجديد» يعني المستأجر نفسه.`,
    rCols: ['نوع الوحدة', 'عقد جديد (سنوي)', 'تجديد (سنوي)', 'شهري تقريباً', 'العقود خلال 12 شهراً'],
    rTypes: { studio: 'استوديو', '1br': 'غرفة نوم', '2br': 'غرفتا نوم', '3br': '3 غرف نوم', villa: 'فيلا / تاون هاوس' },
    cmpQ: (n) => `هل تريد مقارنة الإيجار في ${n} مع JVT وداون تاون وميدان وDIFC؟`, cmpA: 'مقارنة الإيجارات في كل مناطق دبي ←',
    rentSrc: 'المصدر: عقود إيجار مسجلة لدى دائرة الأراضي عبر Property Finder. الغرفتان و3 غرف شقق. الشهري = السنوي ÷ 12.',
    priceEb: 'الأسعار · Property Monitor', priceH: (g) => `ارتفعت الأسعار ${g} خلال 3 سنوات`, priceLead: 'وسيط سعر القدم المربع (جميع أنواع الوحدات):',
    aboutEb: 'لمحة سريعة', aboutH: 'لمن تناسب؟',
    fOwn: 'الملكية', fOwnV: 'تملك حر لجميع الجنسيات', fMed: 'وسيط سعر الصفقات', fDist: 'الأكثر تداولاً', fRent1: 'إيجار غرفة نوم', perYr: '/ yr',
    exEb: 'مثال بسيط', exH: (n) => `كم تدرّ شقة بمليون درهم في ${n}؟`, exLead: (y) => `بعائد إجمالي ${y} (Property Monitor):`,
    ex1: 'سعر الشراء', ex2: 'الإيجار السنوي التقريبي (إجمالي)', ex3: 'رسوم نقل الملكية DLD (4%)',
    faqEb: 'أسئلة شائعة', faqH: (n) => `قبل الشراء أو الإيجار في ${n}`,
    ctaH: (n) => `تبحث عن الوحدة المناسبة في ${n}؟`, ctaP: 'أخبرنا بميزانيتك وهدفك؛ وسيرسل لك أمير رضا شخصياً أفضل الخيارات.',
    foot: 'البيانات: Property Monitor وProperty Finder (معاملات مسجلة لدى دائرة الأراضي والأملاك في دبي).', agent: 'أمير رضا همتيان، وسيط عقاري في Bancor Real Estate',
    beds: (a, b) => (a === 0 ? 'استوديو' : `${a} غرف`) + (b > a ? ` – ${b} غرف` : ''), approx: '≈',
  },
};

const CSS = `:root{color-scheme:dark;--bg:#050505;--bg2:#0c0c0c;--bg3:#141414;--line:rgba(255,255,255,.08);--ink:#f3f1ec;--ink2:rgba(243,241,236,.76);--ink3:rgba(243,241,236,.52);--g:#5a7a3a;--g2:#8fb866;--gs:rgba(90,122,58,.16)}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16.5px/1.85 var(--f);overflow-x:clip}
html[lang=en]{--f:Inter,system-ui,sans-serif}html[lang=fa],html[lang=ar]{--f:Vazirmatn,Tahoma,sans-serif}html[lang=fa] body,html[lang=ar] body{line-height:1.95}
.w{max-width:1200px;margin:0 auto;padding:0 22px}
h2{font-size:clamp(25px,3vw,36px);line-height:1.3;margin:0 0 12px;font-weight:800;letter-spacing:-.3px}
.eb{display:inline-block;font-size:13px;font-weight:500;color:var(--g2);margin-bottom:8px}
.lead{color:var(--ink2);max-width:760px;margin:0 0 26px}
.n,.num{font-family:Inter,var(--f);direction:ltr;unicode-bidi:isolate;white-space:nowrap}
section{padding:72px 0;border-top:1px solid var(--line)}
.note{font-size:13px;color:var(--ink3);margin-top:16px;max-width:820px;line-height:1.8}
a{color:inherit}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
.nav{position:sticky;top:0;z-index:5;background:rgba(5,5,5,.88);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.nav .w{display:flex;justify-content:space-between;align-items:center;gap:14px;height:64px}
.brand{text-decoration:none}.brand b{display:block;font-size:17px;font-weight:700;line-height:1.3}.brand span{font-size:11.5px;color:var(--ink3)}
.nr{display:flex;align-items:center;gap:10px}
.lg{display:flex;gap:2px;border:1px solid var(--line);border-radius:999px;padding:3px}
.lg a{font-size:12.5px;text-decoration:none;color:var(--ink2);padding:4px 10px;border-radius:999px}.lg a[aria-current]{background:var(--ink);color:var(--bg)}
.nav .c{background:var(--g);color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:9px 18px;border-radius:999px;white-space:nowrap}
@media(max-width:600px){.nav .c{display:none}.brand span{display:none}}
.hero{padding:56px 0 40px;background:radial-gradient(1200px 500px at 85% -10%,rgba(90,122,58,.28),transparent 60%),var(--bg)}
.hg{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:44px;align-items:center}
.crumb{font-size:13px;color:var(--ink3);margin-bottom:14px}.crumb a{color:var(--ink2);text-decoration:none}
.hero h1{font-size:clamp(32px,4.6vw,58px);line-height:1.12;margin:0 0 18px;font-weight:900;letter-spacing:-1px}
.hero h1 em{font-style:normal;color:var(--g2)}
.hero p{color:var(--ink2);margin:0 0 28px;max-width:580px;font-size:17px}
.btns{display:flex;gap:12px;flex-wrap:wrap}
.btn{display:inline-flex;align-items:center;min-height:50px;padding:0 24px;border-radius:999px;font-weight:700;text-decoration:none;font-size:15.5px}
.b1{background:var(--g);color:#fff}.b2{border:1px solid var(--line);color:var(--ink)}
.ph{position:relative;border-radius:22px;overflow:hidden;aspect-ratio:16/10;background:#111;box-shadow:0 30px 80px rgba(0,0,0,.45)}
.ph img{width:100%;height:100%;object-fit:cover;display:block}
.ph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 60%,rgba(0,0,0,.55))}
.ph span{position:absolute;bottom:14px;inset-inline-start:16px;z-index:1;color:#fff;font-size:13px}
.kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:44px;border:1px solid var(--line);border-radius:18px;overflow:hidden;background:var(--bg2)}
.kpi div{padding:20px 22px;border-inline-start:1px solid var(--line)}.kpi div:first-child{border:0}
.kpi b{display:block;font:800 clamp(24px,2.6vw,34px)/1.15 Inter,sans-serif;white-space:nowrap}
html[dir=rtl] .kpi b{direction:ltr;text-align:right}
.kpi .y b{color:var(--g2);font-size:clamp(30px,3.2vw,42px)}
.kpi span{font-size:13.5px;color:var(--ink3)}
.src{font-size:12.5px;color:var(--ink3);margin-top:12px}
@media(max-width:900px){.hg{grid-template-columns:1fr}.ph{order:-1}.kpi{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi div:nth-child(3){border:0}.kpi div:nth-child(n+3){border-top:1px solid var(--line)}}
.tabs{display:flex;gap:8px;margin:0 0 22px;flex-wrap:wrap}
.tabs button{font:inherit;font-weight:700;font-size:15px;min-height:46px;padding:0 22px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink2);cursor:pointer}
.tabs button[aria-selected=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.tabs button:focus-visible{outline:2px solid var(--g2);outline-offset:2px}
.pj{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.pc{background:var(--bg2);border:1px solid var(--line);border-radius:18px;padding:22px 22px 18px;display:flex;flex-direction:column;gap:12px}
.pc .h{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.pc h3{margin:0;font-size:20px;line-height:1.35;font-weight:800}.pc h3 small{display:block;font-size:13px;font-weight:400;color:var(--ink3)}
.rk{flex:none;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font:800 18px Inter,sans-serif;background:var(--gs);color:var(--g2)}
.pc dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:0;font-size:14.5px}
.pc dt{color:var(--ink3)}.pc dd{margin:0;text-align:end}
.bar2{height:6px;border-radius:6px;background:var(--gs);overflow:hidden}.bar2 i{display:block;height:100%;background:var(--g2);border-radius:6px}
.pc .pp{font-size:13.5px;color:var(--ink2);background:var(--bg3);border-radius:12px;padding:10px 12px}
[hidden]{display:none!important}
@media(max-width:760px){.pj{grid-template-columns:1fr}}
.tb{border:1px solid var(--line);border-radius:18px;overflow:hidden;background:var(--bg2);padding:4px 8px}
.rt{width:100%;border-collapse:collapse;font-size:15.5px}
.rt th,.rt td{padding:14px;border-bottom:1px solid var(--line);text-align:start}
.rt tr:last-child td{border-bottom:0}
.rt th{font-size:13px;color:var(--ink3);font-weight:500}
.rt td.v{font:700 19px Inter,sans-serif;white-space:nowrap}
.rt td.m{color:var(--ink2);white-space:nowrap;font-family:Inter,sans-serif}
.rt tr td:first-child{font-weight:700}
.rbar{display:inline-block;height:8px;border-radius:8px;background:var(--g2);vertical-align:middle;margin-inline-start:10px;opacity:.85}
@media(max-width:640px){.rt thead{display:none}.rt tr{display:grid;padding:12px 0;border-bottom:1px solid var(--line)}.rt td{display:flow-root;border:0;padding:3px 0;padding-inline-start:9em;text-align:start}.rt td::before{content:attr(data-l);float:inline-start;width:8.5em;margin-inline-start:-9em;color:var(--ink3);font:400 13px var(--f)}.rbar{display:none}}
.cmp{margin-top:22px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;background:var(--gs);border-radius:16px;padding:18px 20px}
.cmp p{margin:0;color:var(--ink2)}.cmp a{color:var(--g2);font-weight:700;text-decoration:none}
.two{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:44px;align-items:start}
.bars{display:grid;gap:16px}
.bar{display:grid;grid-template-columns:110px minmax(0,1fr) 120px;gap:12px;align-items:center}
.bar i{display:block;height:36px;border-radius:8px;background:var(--gs);position:relative;overflow:hidden}
.bar i::after{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:var(--p);background:var(--g);border-radius:8px}
.bar b{font:700 16px Inter,sans-serif;white-space:nowrap;text-align:end}
.bar span{color:var(--ink2);font-size:14px}
.facts{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:18px;overflow:hidden;background:var(--bg2)}
.facts li{display:flex;justify-content:space-between;gap:14px;padding:13px 18px;border-bottom:1px solid var(--line);font-size:15px}
.facts li:last-child{border:0}.facts span{color:var(--ink3)}
@media(max-width:900px){.two{grid-template-columns:1fr;gap:30px}}
.calc{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.calc div{background:var(--bg2);border:1px solid var(--line);border-radius:18px;padding:22px}
.calc b{display:block;font:800 28px/1.25 Inter,sans-serif;white-space:nowrap}
html[dir=rtl] .calc b{direction:ltr;text-align:right}
.calc span{color:var(--ink2);font-size:14.5px}.calc .g b{color:var(--g2)}
@media(max-width:760px){.calc{grid-template-columns:1fr}}
details{border-bottom:1px solid var(--line);padding:16px 0;max-width:880px}
summary{cursor:pointer;font-weight:700;font-size:17px;list-style:none;min-height:32px;display:flex;justify-content:space-between;gap:16px}
summary::-webkit-details-marker{display:none}
summary::after{content:"+";color:var(--g2);font-size:24px;line-height:1}details[open] summary::after{content:"−"}
details p{color:var(--ink2);margin:8px 0 0}
.cta{background:linear-gradient(135deg,#2f4a1c,#5a7a3a);color:#fff;border-radius:24px;padding:42px 34px;display:flex;justify-content:space-between;align-items:center;gap:22px;flex-wrap:wrap}
.cta h2{margin:0 0 6px;color:#fff}.cta p{margin:0;opacity:.9}.cta .btn{background:#fff;color:#1c3a12}
footer{border-top:1px solid var(--line);padding:26px 0 44px;font-size:13px;color:var(--ink3)}
footer a{color:var(--ink2)}`;

function page(d, l) {
  const u = UI[l], t = d.text[l], N = t.short;
  const url = `${SITE}${PFX[l]}/areas/${d.slug}/`;
  const alt = LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${SITE}${PFX[x]}/areas/${d.slug}/">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${SITE}/areas/${d.slug}/">`;
  const about = t.about.replace('{downtown}', d.compare.downtown).replace('{hills}', d.compare.hills);
  const mx = Math.max(...d.priceBars.map(b => b[1]));
  const bars = d.priceBars.map(([m, v, ap]) => `<div class="bar"><span>${ym(m, l)}</span><i style="--p:${Math.round(v / mx * 100)}%"></i><b class="num">${ap ? '≈ ' : ''}AED ${fmt(v)}</b></div>`).join('');
  const card = (x, i, top, off) => `<article class="pc"><div class="h"><h3><bdi dir="ltr">${esc(x.n)}</bdi>${x.dev ? `<small><bdi dir="ltr">${esc(x.dev)}</bdi></small>` : ''}</h3><span class="rk">${i + 1}</span></div>
<div class="bar2"><i style="width:${Math.round(x.c / top * 100)}%"></i></div>
<dl><dt>${u.deals}</dt><dd class="num">${x.c}</dd><dt>${u.types}</dt><dd>${u.beds(x.beds[0], x.beds[1])}</dd><dt>${u.range}</dt><dd class="num">AED ${x.p}</dd><dt>${u.medPsf}</dt><dd class="num">AED ${x.f}</dd>${off ? `<dt>${u.hand}</dt><dd>${ym(x.h, l)}</dd>` : ''}</dl>
${off ? `<div class="pp">${u.pay}: ${esc(x.pp[l])}</div>` : ''}</article>`;
  const maxR = Math.max(...d.rents.map(r => r[1]));
  const rentRows = d.rents.map(r => `<tr><td data-l="${u.rCols[0]}">${u.rTypes[r[0]]}</td><td class="v" data-l="${u.rCols[1]}"><span class="num">AED ${fmt(r[1])}</span><span class="rbar" style="width:${Math.round(r[1] / maxR * 70)}px"></span></td><td class="m" data-l="${u.rCols[2]}"><span class="num">AED ${fmt(r[2])}</span></td><td class="m" data-l="${u.rCols[3]}"><span class="num">≈ AED ${fmt(Math.round(r[1] / 12 / 100) * 100)}</span></td><td class="m" data-l="${u.rCols[4]}"><span class="num">${fmt(r[3])}</span></td></tr>`).join('');
  const rent1 = d.rents.find(r => r[0] === '1br');
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: u.home, item: `${SITE}${PFX[l]}/` },
      { '@type': 'ListItem', position: 2, name: u.areas, item: `${SITE}${PFX[l]}/#areas` },
      { '@type': 'ListItem', position: 3, name: t.name, item: url }] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  return `<!DOCTYPE html>
<html lang="${l}" dir="${DIR[l]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url}">
${alt}
<meta property="og:type" content="article"><meta property="og:title" content="${esc(t.title)}"><meta property="og:description" content="${esc(t.desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}${d.image}">
<meta name="theme-color" content="#050505">
<link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="icon" href="/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900${l === 'en' ? '' : '&family=Vazirmatn:wght@400;500;700;800;900'}&display=swap">
<link rel="preload" as="image" href="${d.image}">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<nav class="nav"><div class="w">
  <a class="brand" href="${PFX[l]}/"><b>${u.brand}</b><span>${u.tag}</span></a>
  <div class="nr"><div class="lg">${LANGS.map(x => `<a href="${PFX[x]}/areas/${d.slug}/" hreflang="${x}"${x === l ? ' aria-current="page"' : ''}>${{ en: 'EN', fa: 'FA', ar: 'AR' }[x]}</a>`).join('')}</div><a class="c" href="${WA}">${u.cta}</a></div>
</div></nav>
<header class="hero"><div class="w">
  <div class="hg">
    <div>
      <div class="crumb"><a href="${PFX[l]}/">${u.home}</a> › <a href="${PFX[l]}/#areas">${u.areas}</a> › ${esc(t.short)}</div>
      <h1>${t.h1}</h1>
      <p>${esc(t.intro)}</p>
      <div class="btns"><a class="btn b1" href="${WA}">${u.wa}</a><a class="btn b2" href="#rent">${u.toRent}</a></div>
    </div>
    <div class="ph"><img src="${d.image}" width="1920" height="1114" alt="${esc(t.name)}" fetchpriority="high"><span>${esc(d.text.en.name)}</span></div>
  </div>
  <div class="kpi">
    <div class="y"><b>${d.kpi.yield}</b><span>${u.kYield}</span></div>
    <div><b>${d.kpi.psf}</b><span>${u.kPsf}</span></div>
    <div><b>${d.kpi.growth3y}</b><span>${u.kGrowth}</span></div>
    <div><b>${d.kpi.deals12m}</b><span>${u.kDeals}</span></div>
  </div>
  <div class="src">${u.kSrc(ym(d.rentMonth, l))}</div>
</div></header>

<section id="top"><div class="w">
  <span class="eb">${u.topEb(dmy(d.topPeriod.from, l), dmy(d.topPeriod.to, l))}</span>
  <h2>${u.topH(N)}</h2>
  <p class="lead">${u.topLead}</p>
  <div class="tabs" role="tablist"><button role="tab" aria-selected="true" aria-controls="p-off">${u.tOff}</button><button role="tab" aria-selected="false" aria-controls="p-rdy">${u.tRdy}</button></div>
  <div class="pj" id="p-off" role="tabpanel">${d.offplan.map((x, i) => card(x, i, d.offplan[0].c, true)).join('')}</div>
  <div class="pj" id="p-rdy" role="tabpanel" hidden>${d.ready.map((x, i) => card(x, i, d.ready[0].c, false)).join('')}</div>
  <p class="note">${u.topSrc}</p>
</div></section>

<section id="rent"><div class="w">
  <span class="eb">${u.rentEb}</span>
  <h2>${u.rentH(N)}</h2>
  <p class="lead">${u.rentLead(ym(d.rentMonth, l))}</p>
  <div class="tb"><table class="rt"><thead><tr>${u.rCols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rentRows}</tbody></table></div>
  <p class="note">${u.rentSrc}</p>
</div></section>

<section><div class="w two">
  <div>
    <span class="eb">${u.priceEb}</span>
    <h2>${u.priceH(d.kpi.growth3y.replace('+', '') )}</h2>
    <p class="lead">${u.priceLead}</p>
    <div class="bars">${bars}</div>
  </div>
  <div>
    <span class="eb">${u.aboutEb}</span>
    <h2>${u.aboutH}</h2>
    <p class="lead" style="margin-bottom:18px">${esc(about)}</p>
    <ul class="facts">
      <li><span>${u.fOwn}</span><b>${u.fOwnV}</b></li>
      <li><span>${u.fMed}</span><b class="num">${d.facts.median}</b></li>
      <li><span>${u.fDist}</span><b>${esc(d.facts.districts[l])}</b></li>
      <li><span>${u.fRent1}</span><b class="num">AED ${fmt(rent1[1])} ${u.perYr}</b></li>
    </ul>
  </div>
</div></section>

<section><div class="w">
  <span class="eb">${u.exEb}</span>
  <h2>${u.exH(N)}</h2>
  <p class="lead">${u.exLead(d.kpi.yield)}</p>
  <div class="calc">
    <div><span>${u.ex1}</span><b>AED 1,000,000</b></div>
    <div class="g"><span>${u.ex2}</span><b>AED ${fmt(Math.round(1e6 * parseFloat(d.kpi.yield) / 100))}</b></div>
    <div><span>${u.ex3}</span><b>AED 40,000</b></div>
  </div>
</div></section>

<section><div class="w">
  <span class="eb">${u.faqEb}</span>
  <h2>${u.faqH(N)}</h2>
  ${t.faq.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n  ')}
</div></section>

<section><div class="w"><div class="cta">
  <div><h2>${u.ctaH(N)}</h2><p>${u.ctaP}</p></div>
  <a class="btn" href="${WA}"><span class="num">WhatsApp +971 54 234 7774</span></a>
</div></div></section>
<footer><div class="w">${u.foot} · <a href="${PFX[l]}/">${u.agent}</a></div></footer>
<script>{const t=[...document.querySelectorAll('[role=tab]')];const p=b=>t.forEach(x=>{const on=x===b;x.setAttribute('aria-selected',on);document.getElementById(x.getAttribute('aria-controls')).hidden=!on});t.forEach((b,i)=>{b.onclick=()=>p(b);b.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){const n=t[(i+1)%t.length];n.focus();p(n)}}})}</script>
</body>
</html>
`;
}

const dir = path.join(ROOT, 'data', 'areas');
const urls = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const l of LANGS) {
    const out = path.join(ROOT, PFX[l].slice(1), 'areas', d.slug);
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'index.html'), page(d, l));
  }
  urls.push(d.slug);
  console.log(`[areas] ${d.slug}: en, fa, ar`);
}

// add the area pages to sitemap.xml (written by build-i18n.mjs)
const sm = path.join(ROOT, 'sitemap.xml');
if (fs.existsSync(sm)) {
  let x = fs.readFileSync(sm, 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  const add = urls.flatMap(s => LANGS.map(l => `  <url><loc>${SITE}${PFX[l]}/areas/${s}/</loc><lastmod>${today}</lastmod>${LANGS.map(a => `<xhtml:link rel="alternate" hreflang="${a}" href="${SITE}${PFX[a]}/areas/${s}/"/>`).join('')}</url>`)).join('\n');
  x = x.replace('</urlset>', add + '\n</urlset>');
  fs.writeFileSync(sm, x);
  console.log(`[areas] sitemap.xml: +${urls.length * 3} urls`);
}
