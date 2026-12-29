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
const QN = { en: ['Q1', 'Q2', 'Q3', 'Q4'], fa: ['سه‌ماهه‌ی اول', 'سه‌ماهه‌ی دوم', 'سه‌ماهه‌ی سوم', 'سه‌ماهه‌ی چهارم'], ar: ['الربع الأول', 'الربع الثاني', 'الربع الثالث', 'الربع الرابع'] };
const ym = (s, l) => { const [y, m] = s.split('-'); if (m[0] === 'Q') return `${QN[l][+m[1] - 1]} ${faNum(y, l)}`; return `${MONTHS[l][+m - 1]} ${faNum(y, l)}`; };
const dmy = (s, l) => { const [y, m, d] = s.split('-'); return l === 'en' ? `${+d} ${MONTHS.en[+m - 1]} ${y}` : `${faNum(+d, l)} ${MONTHS[l][+m - 1]} ${faNum(y, l)}`; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = n => n.toLocaleString('en-US');

const UI = {
  en: {
    brand: 'AmirReza Hemmatian', tag: 'Dubai Real Estate Expert · DXB Property Expert', cta: 'Free consultation',
    home: 'Home', areas: 'Areas', wa: 'Free consultation on WhatsApp', toRent: 'Rent table',
    kYield: 'Gross rental yield', kPsf: 'Median price per sq ft', kGrowth: 'Price growth over 3 years', kDeals: 'Sales in 12 months',
    kSrc: (m) => `Property Monitor (sales index and yield, ${m}) · Sales count: Property Finder, last 12 months (DLD data)`,
    kSrcPF: (m) => `Property Finder (DLD transactions): price per sq ft ${m}, yield and sales count for the last 12 months`, priceEbPF: 'Prices · DLD transactions',
    topEb: (a, b) => `Best-selling projects · ${a} – ${b}`, topH: (n) => `Best-selling projects in ${n}`,
    topLead: 'Ranked by sales registered with the DLD. Off-plan means buying from the developer before completion; ready means buying a completed unit on the resale market.',
    tOff: 'Off-plan', tRdy: 'Ready (resale)', deals: 'Registered sales', types: 'Unit types', range: 'Price range', medPsf: 'Median per sq ft', hand: 'Handover', pay: 'Payment plan',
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
    exEb: 'A simple example', exH: (n) => `What rent does an AED 1M apartment in ${n} earn?`, exLead: (y) => `At a ${y} gross yield:`,
    ex1: 'Purchase price', ex2: 'Approx. yearly rent (gross)', ex3: 'DLD transfer fee (4%)',
    faqEb: 'Questions', faqH: (n) => `Before you buy or rent in ${n}`,
    ctaH: (n) => `Looking for the right unit in ${n}?`, ctaP: 'Tell us your budget and goal; AmirReza will personally send you the best options.',
    foot: 'Data: Property Monitor and Property Finder (transactions registered with the Dubai Land Department).', agent: 'AmirReza Hemmatian · DXB Property Expert',
    beds: (a, b) => (a === 0 ? 'Studio' : `${a} BR`) + (b > a ? ` – ${b} BR` : ''), approx: '≈',
  },
  fa: {
    brand: 'امیررضا همتیان', tag: 'کارشناس املاک دبی · DXB Property Expert', cta: 'مشاوره‌ی رایگان',
    home: 'خانه', areas: 'مناطق', wa: 'مشاوره‌ی رایگان در واتساپ', toRent: 'جدول اجاره‌ها',
    kYield: 'بازده ناخالص اجاره', kPsf: 'میانه‌ی قیمت هر فوت', kGrowth: 'رشد قیمت در ۳ سال', kDeals: 'معامله‌ی فروش در ۱۲ ماه',
    kSrc: (m) => `Property Monitor (شاخص فروش و بازده، ${m}) · تعداد معاملات: Property Finder، ۱۲ ماه اخیر (داده‌ی DLD)`,
    kSrcPF: (m) => `Property Finder (معاملات DLD): قیمت هر فوت ${m}، بازده و تعداد معاملات ۱۲ ماه اخیر`, priceEbPF: 'قیمت · معاملات DLD',
    topEb: (a, b) => `پروژه‌های پرفروش · ${a} تا ${b}`, topH: (n) => `پرفروش‌ترین پروژه‌های ${n}`,
    topLead: 'رتبه‌بندی بر اساس معاملات فروش ثبت‌شده در DLD. آف‌پلن یعنی خرید از سازنده قبل از تحویل؛ آماده یعنی خرید واحد تحویل‌شده (ریسیل).',
    tOff: 'آف‌پلن', tRdy: 'آماده (ریسیل)', deals: 'معاملات ثبت‌شده', types: 'نوع واحد', range: 'بازه‌ی قیمت', medPsf: 'میانه‌ی هر فوت', hand: 'تحویل', pay: 'شرایط پرداخت',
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
    exEb: 'یک مثال ساده', exH: (n) => `آپارتمان یک‌میلیون درهمی در ${n} چقدر اجاره می‌دهد؟`, exLead: (y) => `با بازده ناخالص ${y}:`,
    ex1: 'قیمت خرید', ex2: 'اجاره‌ی سالانه‌ی تقریبی (ناخالص)', ex3: 'هزینه‌ی انتقال DLD (۴٪)',
    faqEb: 'سؤال‌های رایج', faqH: (n) => `قبل از خرید یا اجاره در ${n}`,
    ctaH: (n) => `دنبال واحد مناسب در ${n} هستید؟`, ctaP: 'بودجه و هدفتان را بگویید؛ امیررضا شخصاً بهترین گزینه‌ها را برایتان می‌فرستد.',
    foot: 'داده‌ها: Property Monitor و Property Finder (معاملات ثبت‌شده در اداره‌ی اراضی دبی).', agent: 'امیررضا همتیان · DXB Property Expert',
    beds: (a, b) => (a === 0 ? 'استودیو' : `${faNum(a, 'fa')} خواب`) + (b > a ? ` تا ${faNum(b, 'fa')} خواب` : ''), approx: '≈',
  },
  ar: {
    brand: 'أمير رضا همتيان', tag: 'خبير العقارات في دبي · DXB Property Expert', cta: 'استشارة مجانية',
    home: 'الرئيسية', areas: 'المناطق', wa: 'استشارة مجانية عبر واتساب', toRent: 'جدول الإيجارات',
    kYield: 'العائد الإيجاري الإجمالي', kPsf: 'وسيط سعر القدم المربع', kGrowth: 'نمو الأسعار خلال 3 سنوات', kDeals: 'صفقات بيع خلال 12 شهراً',
    kSrc: (m) => `Property Monitor (مؤشر المبيعات والعائد، ${m}) · عدد الصفقات: Property Finder، آخر 12 شهراً (بيانات DLD)`,
    kSrcPF: (m) => `Property Finder (معاملات DLD): سعر القدم ${m}، والعائد وعدد الصفقات لآخر 12 شهراً`, priceEbPF: 'الأسعار · معاملات DLD',
    topEb: (a, b) => `المشاريع الأكثر مبيعاً · ${a} – ${b}`, topH: (n) => `المشاريع الأكثر مبيعاً في ${n}`,
    topLead: 'الترتيب حسب صفقات البيع المسجلة لدى دائرة الأراضي. على الخارطة يعني الشراء من المطوّر قبل الإنجاز؛ الجاهز يعني شراء وحدة مكتملة في سوق إعادة البيع.',
    tOff: 'على الخارطة', tRdy: 'جاهز (إعادة بيع)', deals: 'الصفقات المسجلة', types: 'أنواع الوحدات', range: 'نطاق السعر', medPsf: 'وسيط القدم المربع', hand: 'التسليم', pay: 'خطة الدفع',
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
    exEb: 'مثال بسيط', exH: (n) => `كم تدرّ شقة بمليون درهم في ${n}؟`, exLead: (y) => `بعائد إجمالي ${y}:`,
    ex1: 'سعر الشراء', ex2: 'الإيجار السنوي التقريبي (إجمالي)', ex3: 'رسوم نقل الملكية DLD (4%)',
    faqEb: 'أسئلة شائعة', faqH: (n) => `قبل الشراء أو الإيجار في ${n}`,
    ctaH: (n) => `تبحث عن الوحدة المناسبة في ${n}؟`, ctaP: 'أخبرنا بميزانيتك وهدفك؛ وسيرسل لك أمير رضا شخصياً أفضل الخيارات.',
    foot: 'البيانات: Property Monitor وProperty Finder (معاملات مسجلة لدى دائرة الأراضي والأملاك في دبي).', agent: 'أمير رضا همتيان · DXB Property Expert',
    beds: (a, b) => (a === 0 ? 'استوديو' : `${a} غرف`) + (b > a ? ` – ${b} غرف` : ''), approx: '≈',
  },
};

const CSS = `:root{color-scheme:dark;--bg:#050505;--bg2:#0b0b0b;--line:rgba(255,255,255,.09);--ink:#f5f5f3;--ink2:rgba(245,245,243,.74);--ink3:rgba(245,245,243,.5);--g:#5a7a3a;--g2:#8fb866}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:300 16px/1.8 var(--f);overflow-x:clip}
html[lang=en]{--f:Inter,system-ui,sans-serif}html[lang=fa],html[lang=ar]{--f:Vazirmatn,Tahoma,sans-serif}html[lang=fa] body,html[lang=ar] body{line-height:1.95}
b,strong{font-weight:500}
.w{max-width:1120px;margin:0 auto;padding:0 22px}
h2{font-size:clamp(21px,2.2vw,27px);line-height:1.4;margin:0 0 10px;font-weight:400}
.eb{display:block;font-size:12.5px;font-weight:400;color:var(--ink3);margin-bottom:6px;letter-spacing:.2px}
.lead{color:var(--ink2);max-width:720px;margin:0 0 24px}
.n,.num{font-family:Inter,var(--f);direction:ltr;unicode-bidi:isolate;white-space:nowrap}
section{padding:60px 0;border-top:1px solid var(--line)}
.note{font-size:12.5px;color:var(--ink3);margin-top:14px;max-width:820px;line-height:1.8}
a{color:inherit}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
.nav{position:sticky;top:0;z-index:5;background:rgba(5,5,5,.9);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.nav .w{display:flex;justify-content:space-between;align-items:center;gap:14px;height:60px}
.brand{text-decoration:none}.brand b{display:block;font-size:15px;font-weight:500;line-height:1.3}.brand span{font-size:11.5px;color:var(--ink3)}
.nr{display:flex;align-items:center;gap:10px}
.lg{display:flex;gap:2px;border:1px solid var(--line);border-radius:999px;padding:3px}
.lg a{font-size:12px;text-decoration:none;color:var(--ink2);padding:3px 9px;border-radius:999px}.lg a[aria-current]{background:var(--ink);color:var(--bg)}
.nav .c{background:var(--g);color:#fff;text-decoration:none;font-weight:400;font-size:13.5px;padding:7px 16px;border-radius:999px;white-space:nowrap}
@media(max-width:600px){.nav .c{display:none}.brand span{display:none}}
.hero{padding:48px 0 36px}
.hg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px;align-items:center}
.crumb{font-size:12.5px;color:var(--ink3);margin-bottom:12px}.crumb a{color:var(--ink2);text-decoration:none}
.hero h1{font-size:clamp(26px,3vw,36px);line-height:1.35;margin:0 0 14px;font-weight:400}
.hero h1 em{font-style:normal}
.hero p{color:var(--ink2);margin:0 0 24px;max-width:560px}
.btns{display:flex;gap:10px;flex-wrap:wrap}
.btn{display:inline-flex;align-items:center;min-height:42px;padding:0 20px;border-radius:999px;font-weight:400;text-decoration:none;font-size:14.5px}
.b1{background:var(--g);color:#fff}.b2{border:1px solid var(--line);color:var(--ink)}
.ph{position:relative;border-radius:14px;overflow:hidden;aspect-ratio:16/10;background:#111}
.ph img{width:100%;height:100%;object-fit:cover;display:block}
.ph span{position:absolute;bottom:12px;inset-inline-start:14px;z-index:1;color:#fff;font-size:12.5px;text-shadow:0 1px 6px rgba(0,0,0,.6)}
.kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:36px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.kpi div{padding:18px 18px;border-inline-start:1px solid var(--line)}.kpi div:first-child{border-inline-start:0;padding-inline-start:0}
.kpi b{display:block;font:400 clamp(20px,2vw,25px)/1.3 Inter,sans-serif;white-space:nowrap}
html[dir=rtl] .kpi b{direction:ltr;text-align:right}
.kpi span{font-size:13px;color:var(--ink3)}
.src{font-size:12px;color:var(--ink3);margin-top:10px}
@media(max-width:900px){.hg{grid-template-columns:1fr}.ph{order:-1}.kpi{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi div:nth-child(3){border-inline-start:0;padding-inline-start:0}.kpi div:nth-child(n+3){border-top:1px solid var(--line)}}
.tabs{display:flex;gap:6px;margin:0 0 20px;flex-wrap:wrap}
.tabs button{font:inherit;font-weight:400;font-size:14px;min-height:38px;padding:0 18px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink2);cursor:pointer}
.tabs button[aria-selected=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.tabs button:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.pj{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.pc{border:1px solid var(--line);border-radius:14px;padding:20px;display:flex;flex-direction:column;gap:12px}
.pc .h{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.pc h3{margin:0;font-size:17px;line-height:1.4;font-weight:500}.pc h3 small{display:block;font-size:12.5px;font-weight:300;color:var(--ink3)}
.rk{flex:none;font:400 13px Inter,sans-serif;color:var(--ink3)}
.pc dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 14px;margin:0;font-size:14px}
.pc dt{color:var(--ink3)}.pc dd{margin:0;text-align:end}
.pc .pp{font-size:13px;color:var(--ink2);border-top:1px solid var(--line);padding-top:10px}
[hidden]{display:none!important}
@media(max-width:760px){.pj{grid-template-columns:1fr}}
.rt{width:100%;border-collapse:collapse;font-size:15px}
.rt th,.rt td{padding:13px 10px;border-bottom:1px solid var(--line);text-align:start}
.rt th{font-size:12.5px;color:var(--ink3);font-weight:400}
.rt td.v{font:500 16px Inter,sans-serif;white-space:nowrap}
.rt td.m{color:var(--ink2);white-space:nowrap;font-family:Inter,sans-serif}
.rt tr td:first-child{font-weight:400}
@media(max-width:640px){.rt thead{display:none}.rt tr{display:grid;padding:12px 0;border-bottom:1px solid var(--line)}.rt td{display:flow-root;border:0;padding:3px 0;padding-inline-start:9em;text-align:start}.rt td::before{content:attr(data-l);float:inline-start;width:8.5em;margin-inline-start:-9em;color:var(--ink3);font:300 13px var(--f)}.rt td:first-child{font-weight:500}}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:44px;align-items:start}
.bars{display:grid;gap:14px}
.bar{display:grid;grid-template-columns:110px minmax(0,1fr) 110px;gap:12px;align-items:center}
.bar i{display:block;height:6px;border-radius:6px;background:rgba(255,255,255,.08);position:relative;overflow:hidden}
.bar i::after{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:var(--p);background:rgba(255,255,255,.7);border-radius:6px}
.bar b{font:400 15px Inter,sans-serif;white-space:nowrap;text-align:end}
.bar span{color:var(--ink2);font-size:13.5px}
.gp{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:22px 28px;margin:26px 0 34px}.gp h3{font-size:16px;font-weight:500;margin:0 0 6px;color:var(--ink)}.gp p{color:var(--ink2);font-size:15px;line-height:1.75;margin:0}
.facts{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
.facts li{display:flex;justify-content:space-between;gap:14px;padding:12px 0;border-bottom:1px solid var(--line);font-size:14.5px}
.facts span{color:var(--ink3)}
@media(max-width:900px){.two{grid-template-columns:1fr;gap:30px}}
.calc{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.calc div{padding:18px;border-inline-start:1px solid var(--line)}.calc div:first-child{border-inline-start:0;padding-inline-start:0}
.calc b{display:block;font:400 22px/1.35 Inter,sans-serif;white-space:nowrap}
html[dir=rtl] .calc b{direction:ltr;text-align:right}
.calc span{color:var(--ink3);font-size:13.5px}
@media(max-width:760px){.calc{grid-template-columns:1fr}.calc div{border-inline-start:0;padding-inline-start:0;border-top:1px solid var(--line)}.calc div:first-child{border-top:0}}
details{border-bottom:1px solid var(--line);padding:14px 0;max-width:820px}
summary{cursor:pointer;font-weight:400;font-size:16px;list-style:none;display:flex;justify-content:space-between;gap:16px}
summary::-webkit-details-marker{display:none}
summary::after{content:"+";color:var(--ink3);font-size:20px;line-height:1.2}details[open] summary::after{content:"−"}
details p{color:var(--ink2);margin:8px 0 0}
.cta{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;border:1px solid var(--line);border-radius:14px;padding:20px 22px}
.cta h2{margin:0 0 2px;font-size:18px}.cta p{margin:0;color:var(--ink2);font-size:14.5px}
footer{border-top:1px solid var(--line);padding:24px 0 40px;font-size:12.5px;color:var(--ink3)}
footer a{color:var(--ink2)}`;

function page(d, l) {
  const u = UI[l], t = d.text[l], N = t.short;
  const url = `${SITE}${PFX[l]}/areas/${d.slug}/`;
  const alt = LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${SITE}${PFX[x]}/areas/${d.slug}/">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${SITE}/areas/${d.slug}/">`;
  const cmp = d.compare || {};
  const about = t.about.replace('{downtown}', cmp.downtown).replace('{hills}', cmp.hills);
  const mx = Math.max(1, ...d.priceBars.map(b => b[1]));
  const bars = d.priceBars.map(([m, v, ap]) => `<div class="bar"><span>${ym(m, l)}</span><i style="--p:${Math.round(v / mx * 100)}%"></i><b class="num">${ap ? '≈ ' : ''}AED ${fmt(v)}</b></div>`).join('');
  const card = (x, i, top, off) => `<article class="pc"><div class="h"><h3><bdi dir="ltr">${esc(x.n)}</bdi>${x.dev ? `<small><bdi dir="ltr">${esc(x.dev)}</bdi></small>` : ''}</h3><span class="rk">${i + 1}</span></div>
<dl><dt>${u.deals}</dt><dd class="num">${x.c}</dd><dt>${u.types}</dt><dd>${u.beds(x.beds[0], x.beds[1])}</dd><dt>${u.range}</dt><dd class="num">AED ${x.p}</dd><dt>${u.medPsf}</dt><dd class="num">AED ${x.f}</dd>${off && x.h ? `<dt>${u.hand}</dt><dd>${ym(x.h, l)}</dd>` : ''}</dl>
${off && x.pp ? `<div class="pp">${u.pay}: ${esc(x.pp[l])}</div>` : ''}</article>`;
  const maxR = Math.max(...d.rents.map(r => r[1]));
  const rentRows = d.rents.filter(r => r[1] > 0).map(r => `<tr><td data-l="${u.rCols[0]}">${u.rTypes[r[0]]}</td><td class="v" data-l="${u.rCols[1]}"><span class="num">AED ${fmt(r[1])}</span></td><td class="m" data-l="${u.rCols[2]}"><span class="num">${r[2] ? 'AED ' + fmt(r[2]) : '–'}</span></td><td class="m" data-l="${u.rCols[3]}"><span class="num">≈ AED ${fmt(Math.round(r[1] / 12 / 100) * 100)}</span></td><td class="m" data-l="${u.rCols[4]}"><span class="num">${fmt(r[3])}</span></td></tr>`).join('');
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
      <div class="btns"><a class="btn b1" href="${WA}">${u.wa}</a>${d.rents.length ? `<a class="btn b2" href="#rent">${u.toRent}</a>` : ''}</div>
    </div>
    <div class="ph"><img src="${d.image}" width="1600" height="928" alt="${esc(t.name)}" fetchpriority="high"><span>${esc(d.text.en.name)}</span></div>
  </div>
  <div class="kpi">${d.kpiList ? d.kpiList.map(([v, lb]) => `<div><b>${typeof v === 'object' ? v[l] : v}</b><span>${lb[l]}</span></div>`).join('') : `
    <div class="y"><b>${d.kpi.yield}</b><span>${u.kYield}</span></div>
    <div><b>${d.kpi.psf}</b><span>${u.kPsf}</span></div>
    <div><b>${d.kpi.growth3y}</b><span>${d.growthLabel ? d.growthLabel[l] : u.kGrowth}</span></div>
    <div><b>${d.kpi.deals12m}</b><span>${u.kDeals}</span></div>`}
  </div>
  <div class="src">${d.srcText ? d.srcText[l] : d.kpiSrc === 'pf' ? u.kSrcPF(ym(d.rentMonth, l)) : u.kSrc(ym(d.rentMonth, l))}</div>
</div></header>

${d.guide ? `<section id="guide"><div class="w">
  <span class="eb">${d.guide.eb[l]}</span>
  <h2>${d.guide.h[l]}</h2>
  <p class="lead">${esc(d.guide.lead[l])}</p>
  ${d.guide.points ? `<div class="gp">${d.guide.points[l].map(([h, p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div>` : ''}
  ${d.guide.rows ? `${d.guide.th ? `<h3 style="font-size:18px;font-weight:500;margin:0 0 12px">${d.guide.th[l]}</h3>` : ''}<div class="tb"><table class="rt"><thead><tr>${d.guide.cols[l].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${d.guide.rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${d.guide.cols[l][i]}"><span${i ? ' class="num"' : ''}>${typeof c === 'object' ? c[l] : esc(c)}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
  ${d.guide.note ? `<p class="note">${d.guide.note[l]}</p>` : ''}
</div></section>` : ''}

${d.offplan.length ? `<section id="top"><div class="w">
  <span class="eb">${u.topEb(dmy(d.topPeriod.from, l), dmy(d.topPeriod.to, l))}</span>
  <h2>${u.topH(N)}</h2>
  <p class="lead">${u.topLead}</p>
  ${d.ready.length ? `<div class="tabs" role="tablist"><button role="tab" aria-selected="true" aria-controls="p-off">${u.tOff}</button><button role="tab" aria-selected="false" aria-controls="p-rdy">${u.tRdy}</button></div>` : ''}
  <div class="pj" id="p-off" role="tabpanel">${d.offplan.map((x, i) => card(x, i, d.offplan[0].c, true)).join('')}</div>
  ${d.ready.length ? `<div class="pj" id="p-rdy" role="tabpanel" hidden>${d.ready.map((x, i) => card(x, i, d.ready[0].c, false)).join('')}</div>` : ''}
  <p class="note">${u.topSrc}</p>
</div></section>` : ''}

${d.rents.length ? `<section id="rent"><div class="w">
  <span class="eb">${u.rentEb}</span>
  <h2>${u.rentH(N)}</h2>
  <p class="lead">${u.rentLead(ym(d.rentMonth, l))}</p>
  <div class="tb"><table class="rt"><thead><tr>${u.rCols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rentRows}</tbody></table></div>
  <p class="note">${u.rentSrc}</p>
</div></section>` : ''}

<section><div class="w two">
  ${d.priceBars.length ? `<div>
    <span class="eb">${d.kpiSrc === 'pf' ? u.priceEbPF : u.priceEb}</span>
    <h2>${d.priceHead ? d.priceHead[l] : u.priceH(d.kpi.growth3y.replace('+', ''))}</h2>
    <p class="lead">${d.priceLead ? d.priceLead[l] : u.priceLead}</p>
    <div class="bars">${bars}</div>
  </div>` : ''}
  <div>
    <span class="eb">${u.aboutEb}</span>
    <h2>${u.aboutH}</h2>
    <p class="lead" style="margin-bottom:18px">${esc(about)}</p>
    <ul class="facts">
      <li><span>${u.fOwn}</span><b>${d.facts.own ? d.facts.own[l] : u.fOwnV}</b></li>
      ${d.facts.median ? `<li><span>${u.fMed}</span><b class="num">${d.facts.median}</b></li>` : ''}
      <li><span>${u.fDist}</span><b>${esc(d.facts.districts[l])}</b></li>
      ${rent1 ? `<li><span>${u.fRent1}</span><b class="num">AED ${fmt(rent1[1])} ${u.perYr}</b></li>` : ''}
    </ul>
  </div>
</div></section>

${d.kpi && d.kpi.yield ? `<section><div class="w">
  <span class="eb">${u.exEb}</span>
  <h2>${u.exH(N)}</h2>
  <p class="lead">${u.exLead(d.kpi.yield)}</p>
  <div class="calc">
    <div><span>${u.ex1}</span><b>AED 1,000,000</b></div>
    <div class="g"><span>${u.ex2}</span><b>AED ${fmt(Math.round(1e6 * parseFloat(d.kpi.yield) / 100))}</b></div>
    <div><span>${u.ex3}</span><b>AED 40,000</b></div>
  </div>
</div></section>` : ''}

<section><div class="w">
  <span class="eb">${u.faqEb}</span>
  <h2>${u.faqH(N)}</h2>
  ${t.faq.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n  ')}
</div></section>

<section><div class="w"><div class="cta">
  <div><h2>${u.ctaH(N)}</h2><p>${u.ctaP}</p></div>
  <a class="btn b1" href="${WA}"><span class="num">WhatsApp +971 54 234 7774</span></a>
</div></div></section>
<footer><div class="w">${d.kpiSrc === 'ext' && d.srcText ? d.srcText[l] : u.foot} · <a href="${PFX[l]}/">${u.agent}</a></div></footer>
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

// point home-page area links to the same-language area page
for (const l of ['fa', 'ar']) {
  const f = path.join(ROOT, l, 'index.html');
  if (fs.existsSync(f)) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/href="\/areas\//g, `href="/${l}/areas/`));
}

// compact data file for the site's AI concierge (netlify/functions/dxb-agent.js reads /areas/data.json)
{
  const all = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const RN = { studio: 'Studio', '1br': '1BR', '2br': '2BR apt', '3br': '3BR apt', villa: 'Villa/townhouse' };
    const proj = (x, off) => `${x.n}${x.dev ? ' (' + x.dev + ')' : ''}: ${x.c} sales, ${x.beds[0] === x.beds[1] ? (x.beds[0] || 'studio') : (x.beds[0] || 'studio') + '-' + x.beds[1]} bed, AED ${x.p}, median AED ${x.f}/sqft` +
      (off && x.h ? `, handover ${x.h}` : '') + (off && x.pp ? `, plan: ${x.pp.en}` : '');
    all.push({
      area: d.text.en.name, page: `${SITE}/areas/${d.slug}/`, pageFa: `${SITE}/fa/areas/${d.slug}/`, pageAr: `${SITE}/ar/areas/${d.slug}/`,
      dataDate: d.asOf,
      headline: d.kpiList ? d.kpiList.map(([v, lb]) => `${lb.en}: ${typeof v === 'object' ? v.en : v}`).join('; ')
        : `gross yield ${d.kpi.yield}; median price/sqft ${d.kpi.psf}; ${d.growthLabel ? d.growthLabel.en : 'price growth over 3 years'} ${d.kpi.growth3y}; sales in 12 months ${d.kpi.deals12m}`,
      medianSalePrice: d.facts.median,
      rentsAnnualAED: d.rents.length ? `median yearly rent of new leases in ${d.rentMonth}: ` + d.rents.filter(r => r[1] > 0).map(r => `${RN[r[0]]} ${r[1].toLocaleString('en-US')}`).join(', ') : 'no reliable rent data yet (few or no completed homes)',
      topOffPlan: d.offplan.length ? `(${d.topPeriod.from} to ${d.topPeriod.to}) ` + d.offplan.map(x => proj(x, true)).join(' | ') : 'no DLD transaction data on this page',
      topReady: d.ready.length ? d.ready.map(x => proj(x, false)).join(' | ') : 'none yet'
    });
  }
  fs.writeFileSync(path.join(ROOT, 'areas', 'data.json'), JSON.stringify(all));
  console.log(`[areas] areas/data.json: ${all.length} areas`);
}
