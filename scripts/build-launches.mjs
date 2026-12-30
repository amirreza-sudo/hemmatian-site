// Builds one page per launch in English, Farsi and Arabic from data/launches/<slug>.json.
//   /launches/<slug>/   /fa/launches/<slug>/   /ar/launches/<slug>/
// Runs on every Netlify deploy after build-areas.mjs (see netlify.toml) and adds the pages to sitemap.xml.
// The generated folders are not in git (.gitignore). Edit the JSON (texts, prices, plans) or the template below.
// Each page has its own interest form → /.netlify/functions/submit-lead (source "launch-<slug>").
// After data.campaignEnd (Dubai time) the form is replaced by a "registration closed — WhatsApp" note.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://dxbpropertyexpert.com';
const WA = 'https://wa.me/971542347774';
const LANGS = ['en', 'fa', 'ar'];
const PFX = { en: '', fa: '/fa', ar: '/ar' };
const DIR = { en: 'ltr', fa: 'rtl', ar: 'rtl' };
// same look as the area pages: reuse their stylesheet
const CSS = fs.readFileSync(path.join(ROOT, 'scripts', 'build-areas.mjs'), 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1];
const EXTRA = `
.gal{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px;scrollbar-width:thin}
.gal figure{flex:0 0 min(78%,520px);margin:0;scroll-snap-align:start}
.gal img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:12px;display:block;background:#111}
.gal figcaption{font-size:12.5px;color:var(--ink3);margin-top:6px}
.gnav{display:flex;gap:8px;margin-top:6px}.gnav button{width:40px;height:40px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink);font-size:16px;cursor:pointer}
html[dir=rtl] .gnav button{transform:scaleX(-1)}
.st{border:1px solid var(--line);border-radius:14px;padding:16px 18px;max-width:820px}.st b{display:block;margin-bottom:4px}.st p{margin:0;color:var(--ink2);font-size:14.5px}
.tb{overflow-x:auto}.rt td.v{font:400 15px Inter,sans-serif}
.pl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:22px}.pl figure{margin:0}.pl img{width:100%;border-radius:12px;background:#f4f2ee;display:block}.pl figcaption{font-size:12.5px;color:var(--ink3);margin-top:6px}
@media(max-width:760px){.pl{grid-template-columns:1fr}}
.pay{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px}
.pay>div{border:1px solid var(--line);border-radius:14px;padding:18px 20px}.pay h3{margin:0 0 10px;font-size:15.5px;font-weight:500}
.pay ol{list-style:none;margin:0;padding:0}.pay li{display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-top:1px solid var(--line);font-size:14.5px}.pay li:first-child{border-top:0}
.pay li b{font:500 15px Inter,sans-serif;white-space:nowrap;direction:ltr;unicode-bidi:isolate}.pay li span{color:var(--ink2)}
.am{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.am div{border:1px solid var(--line);border-radius:14px;padding:16px 18px}.am b{display:block;font-size:15px;margin-bottom:2px}.am span{color:var(--ink2);font-size:14px}
@media(max-width:760px){.am{grid-template-columns:1fr}}
.loc{list-style:none;margin:0;padding:0;max-width:620px}.loc li{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--line);font-size:14.5px}.loc li b{font:400 14.5px Inter,sans-serif;white-space:nowrap}
.ib{margin:10px 0 0;font-size:14px;color:var(--ink2)}.ib .ib-d{display:inline-block;font:500 13px Inter,var(--f);padding:2px 10px;border:1px solid var(--line);border-radius:999px;margin-inline-end:6px}.ib-closed a{color:var(--g2)}
.bn .bar i{background:rgba(245,245,243,.28)}.bn .bar.me i{background:var(--g2)}.bn .bar.me span,.bn .bar.me b{color:var(--ink)}
form.f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px;max-width:820px}
.f .full{grid-column:1/-1}
.f label{display:block;font-size:13px;color:var(--ink2);margin-bottom:5px}.f label i{font-style:normal;color:var(--ink3)}
.f input[type=text],.f input[type=email],.f input[type=tel],.f select{width:100%;min-height:46px;background:#0d0d0d;border:1px solid rgba(255,255,255,.16);border-radius:10px;color:var(--ink);font:inherit;font-size:16px;padding:0 12px}
.f input:focus,.f select:focus{outline:2px solid var(--g2);outline-offset:1px}
.f .chk{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;color:var(--ink2);margin:0}
.f .chk input{width:20px;height:20px;margin-top:4px;flex:none;accent-color:var(--g)}
.f .err{color:#ff9b8a;font-size:12.5px;margin-top:3px}
.f button{grid-column:1/-1;justify-self:start;min-height:48px;padding:0 28px;border:0;border-radius:999px;background:var(--g);color:#fff;font:inherit;font-size:15px;font-weight:400;cursor:pointer}
.f button[disabled]{opacity:.6;cursor:wait}
.f .priv{font-size:12.5px;color:var(--ink3);margin:0}
.ok{border:1px solid var(--g);border-radius:14px;padding:18px 20px;max-width:820px}.ok b{display:block;margin-bottom:4px}.ok p{margin:0;color:var(--ink2);font-size:14.5px}.ok a{color:var(--g2)}
@media(max-width:600px){form.f{grid-template-columns:1fr}.f button{width:100%;justify-self:stretch}}
.ph img{object-position:center}
`;

const UI = {
  en: {
    brand: 'AmirReza Hemmatian', tag: 'Dubai Real Estate Expert · DXB Property Expert', cta: 'Free consultation',
    home: 'Home', launches: 'Launches', reg: 'Request information', waBtn: 'Ask on WhatsApp',
    galEb: 'Gallery', galPrev: 'Previous image', galNext: 'Next image', unitsEb: 'Offices', planEb: 'Floor plans', payEb: 'Payment',
    amenEb: 'Amenities', locEb: 'Access', min: 'min', benchEb: 'Market comparison', faqEb: 'Questions', srcEb: 'Sources',
    formEb: 'Office requests until 25 January', formH: 'Tell AmirReza what you are looking for',
    formLead: 'AmirReza’s office takes requests for this project until 25 January 2027. This is our office’s request deadline, not a developer deadline. Send your brief and AmirReza replies personally with the offices the developer currently offers and the booking steps. Sending this form does not reserve an office.',
    fProject: 'Project', fUse: 'Intended use', fBudget: 'Budget', fSize: 'Office size', fTiming: 'When are you planning to buy?',
    fName: 'Full name', fEmail: 'Email', fPhone: 'WhatsApp / phone (with country code)', fLang: 'Preferred language', opt: '(optional)', choose: 'Choose…',
    use: ['Own business use', 'Investment (leasing)', 'Both'], timing: ['Ready now', 'Within 1 month', '1 – 3 months', 'Just exploring'],
    notSure: 'Not sure yet', upTo: 'Up to', above: 'Above', langs: ['English', 'فارسی', 'العربية'],
    consent: 'Yes, send me occasional emails about Dubai launches and market updates. I can unsubscribe at any time.',
    priv: 'Your details are used to reply to this request. Nothing is paid on this form and no office is held by sending it; any booking follows the developer’s confirmation and terms.',
    submit: 'Send my request', sending: 'Sending…', req: 'Please fill in this field.', bad: 'Please check this entry.',
    okH: 'Thank you — your request is with AmirReza', okP: 'He will contact you on WhatsApp or by email shortly.',
    failH: 'Sorry, the form could not be sent', failP: 'Please message AmirReza on WhatsApp: ',
    closedH: 'Office requests for this campaign have closed', closedP: 'Questions? Message AmirReza on WhatsApp: ',
    ctaH: 'Talk to AmirReza about this project', ctaP: 'Prices, the developer’s current availability and the booking steps — personally, on WhatsApp.',
    foot: '© 2026 AmirReza Hemmatian · DXB Property Expert', agent: 'dxbpropertyexpert.com',
  },
  fa: {
    brand: 'امیررضا همتیان', tag: 'مشاور املاک دبی · DXB Property Expert', cta: 'مشاوره‌ی رایگان',
    home: 'خانه', launches: 'پروژه‌های جدید', reg: 'درخواست اطلاعات', waBtn: 'سؤال در واتساپ',
    galEb: 'تصاویر', galPrev: 'تصویر قبلی', galNext: 'تصویر بعدی', unitsEb: 'دفاتر', planEb: 'پلان طبقات', payEb: 'پرداخت',
    amenEb: 'امکانات', locEb: 'دسترسی', min: 'دقیقه', benchEb: 'مقایسه با بازار', faqEb: 'پرسش‌ها', srcEb: 'منابع',
    formEb: 'درخواست در دفتر تا ۲۵ ژانویه', formH: 'به امیررضا بگویید دنبال چه دفتری هستید',
    formLead: 'دفتر امیررضا تا ۲۵ ژانویه‌ی ۲۰۲۷ برای این پروژه درخواست می‌پذیرد. این مهلت دفتر ماست، نه مهلت سازنده. درخواستتان را بفرستید تا امیررضا شخصاً دفاتری را که سازنده در حال حاضر عرضه می‌کند و مراحل رزرو را برایتان بفرستد. ارسال این فرم دفتری را رزرو نمی‌کند.',
    fProject: 'پروژه', fUse: 'کاربری مورد نظر', fBudget: 'بودجه', fSize: 'متراژ دفتر', fTiming: 'چه زمانی قصد خرید دارید؟',
    fName: 'نام و نام خانوادگی', fEmail: 'ایمیل', fPhone: 'واتساپ / تلفن (با کد کشور)', fLang: 'زبان ترجیحی', opt: '(اختیاری)', choose: 'انتخاب کنید…',
    use: ['استفاده برای کسب‌وکار خودم', 'سرمایه‌گذاری (اجاره)', 'هر دو'], timing: ['همین حالا', 'تا یک ماه دیگر', '۱ تا ۳ ماه دیگر', 'فعلاً در حال بررسی'],
    notSure: 'هنوز مطمئن نیستم', upTo: 'تا', above: 'بیش از', langs: ['English', 'فارسی', 'العربية'],
    consent: 'بله، گاهی ایمیل درباره‌ی پروژه‌های جدید و اخبار بازار دبی برایم بفرستید. هر وقت بخواهم می‌توانم لغو کنم.',
    priv: 'اطلاعات شما فقط برای پاسخ به همین درخواست استفاده می‌شود. در این فرم پرداختی انجام نمی‌شود و با ارسال آن دفتری نگه داشته نمی‌شود؛ هر رزروی پس از تأیید و طبق شرایط سازنده انجام می‌شود.',
    submit: 'ارسال درخواست', sending: 'در حال ارسال…', req: 'لطفاً این قسمت را پر کنید.', bad: 'لطفاً این مورد را بررسی کنید.',
    okH: 'ممنون — درخواست شما به دست امیررضا رسید', okP: 'به‌زودی در واتساپ یا با ایمیل با شما تماس می‌گیرد.',
    failH: 'متأسفانه فرم ارسال نشد', failP: 'لطفاً در واتساپ به امیررضا پیام دهید: ',
    closedH: 'مهلت درخواست در این کمپین تمام شده است', closedP: 'سؤالی دارید؟ در واتساپ به امیررضا پیام دهید: ',
    ctaH: 'درباره‌ی این پروژه با امیررضا صحبت کنید', ctaP: 'قیمت‌ها، موجودی فعلی سازنده و مراحل رزرو — شخصاً، در واتساپ.',
    foot: '© ۲۰۲۶ امیررضا همتیان · DXB Property Expert', agent: 'dxbpropertyexpert.com',
  },
  ar: {
    brand: 'أمير رضا همتيان', tag: 'خبير العقارات في دبي · DXB Property Expert', cta: 'استشارة مجانية',
    home: 'الرئيسية', launches: 'المشاريع الجديدة', reg: 'اطلب معلومات', waBtn: 'اسأل عبر واتساب',
    galEb: 'الصور', galPrev: 'الصورة السابقة', galNext: 'الصورة التالية', unitsEb: 'المكاتب', planEb: 'مخططات الطوابق', payEb: 'السداد',
    amenEb: 'المرافق', locEb: 'الوصول', min: 'دقيقة', benchEb: 'مقارنة بالسوق', faqEb: 'أسئلة', srcEb: 'المصادر',
    formEb: 'طلبات المكتب حتى 25 يناير', formH: 'أخبر أمير رضا بما تبحث عنه',
    formLead: 'يستقبل مكتب أمير رضا الطلبات لهذا المشروع حتى 25 يناير 2027. هذا موعد مكتبنا لاستقبال الطلبات وليس موعداً من المطوّر. أرسل طلبك وسيرد أمير رضا شخصياً بالمكاتب التي يعرضها المطوّر حالياً وخطوات الحجز. إرسال هذا النموذج لا يحجز مكتباً.',
    fProject: 'المشروع', fUse: 'الاستخدام', fBudget: 'الميزانية', fSize: 'مساحة المكتب', fTiming: 'متى تخطط للشراء؟',
    fName: 'الاسم الكامل', fEmail: 'البريد الإلكتروني', fPhone: 'واتساب / الهاتف (مع رمز الدولة)', fLang: 'اللغة المفضلة', opt: '(اختياري)', choose: 'اختر…',
    use: ['لاستخدام شركتي', 'استثمار (تأجير)', 'كلاهما'], timing: ['جاهز الآن', 'خلال شهر', 'من 1 إلى 3 أشهر', 'أستكشف فقط'],
    notSure: 'لست متأكداً بعد', upTo: 'حتى', above: 'أكثر من', langs: ['English', 'فارسی', 'العربية'],
    consent: 'نعم، أرسلوا لي أحياناً رسائل عن المشاريع الجديدة وأخبار سوق دبي. يمكنني إلغاء الاشتراك في أي وقت.',
    priv: 'تُستخدم بياناتك للرد على هذا الطلب فقط. لا يتم أي دفع في هذا النموذج ولا يُحجز أي مكتب بإرساله؛ أي حجز يتم بعد تأكيد المطوّر ووفق شروطه.',
    submit: 'أرسل طلبي', sending: 'جارٍ الإرسال…', req: 'يرجى تعبئة هذا الحقل.', bad: 'يرجى التحقق من هذا الإدخال.',
    okH: 'شكراً لك — وصل طلبك إلى أمير رضا', okP: 'سيتواصل معك قريباً عبر واتساب أو البريد الإلكتروني.',
    failH: 'عذراً، تعذّر إرسال النموذج', failP: 'يرجى مراسلة أمير رضا عبر واتساب: ',
    closedH: 'انتهى استقبال الطلبات في هذه الحملة', closedP: 'لديك سؤال؟ راسل أمير رضا عبر واتساب: ',
    ctaH: 'تحدّث مع أمير رضا عن هذا المشروع', ctaP: 'الأسعار والتوفر الحالي لدى المطوّر وخطوات الحجز — شخصياً عبر واتساب.',
    foot: '© 2026 أمير رضا همتيان · DXB Property Expert', agent: 'dxbpropertyexpert.com',
  },
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tr = (v, l) => (v && typeof v === 'object' && !Array.isArray(v)) ? v[l] : v;
const fmt = n => n.toLocaleString('en-US');

function budgetLabel([a, b], l) {
  const u = UI[l], m = x => l === 'fa' ? `${x} میلیون درهم` : l === 'ar' ? `${x} مليون درهم` : `AED ${x}M`;
  if (!a) return `${u.upTo} ${m(b)}`;
  if (!b) return `${u.above} ${m(a)}`;
  return `${m(a)} – ${m(b)}`;
}


// Optional office-intake badge (days only). d.intakeDeadline = "YYYY-MM-DD" (AmirReza's office intake date, not a developer deadline); null = off.
const IB = {
  en: { until: 'AmirReza’s office takes requests until', closed: 'Office requests closed — book a consultation' },
  fa: { until: 'دفتر امیررضا تا این تاریخ درخواست می‌پذیرد:', closed: 'مهلت درخواست در دفتر تمام شد — مشاوره بگیرید' },
  ar: { until: 'يستقبل مكتب أمير رضا الطلبات حتى', closed: 'انتهى استقبال الطلبات في المكتب — احجز استشارة' },
};
function intakeBadge(d, l) {
  const v = d.intakeDeadline;
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return '';
  if (!(Date.now() < Date.parse(d.campaignEnd))) return '';   // never on a closed launch
  const day = Math.floor((Date.now() + 4 * 3600e3) / 86400e3), end = Date.parse(v + 'T00:00:00Z') / 86400e3;
  const consult = `${PFX[l]}/#contact`;
  if (end < day) return `<p class="ib ib-closed"><a href="${consult}">${IB[l].closed}</a></p>`;
  const txt = new Date(v + 'T12:00:00Z').toLocaleDateString({ en: 'en-GB', fa: 'fa-IR-u-ca-gregory', ar: 'ar-AE-u-ca-gregory' }[l], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  // live countdown (days/hours/minutes/seconds) to the end of the office-request day in Dubai; static text stays for crawlers and no-JS
  return `<div class="cdn" data-cd-end="${v}T23:59:59+04:00" data-lang="${l}" data-consult="${consult}" data-cd-note="${IB[l].until} ${txt}"><p class="ib"><span>${IB[l].until} <time datetime="${v}">${txt}</time></span></p></div><script src="/js/intake-badge.js" defer></script>`;
}

function page(d, l) {
  // optional per-launch text overrides (e.g. residential wording): d.ui = { en: {...}, fa: {...}, ar: {...} }
  const u = { ...UI[l], ...((d.ui || {})[l] || {}) }, n = tr(d.name, l);
  const url = `${SITE}${PFX[l]}/launches/${d.slug}/`;
  const alt = LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${SITE}${PFX[x]}/launches/${d.slug}/">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${SITE}/launches/${d.slug}/">`;
  const img = k => `/img/${d.slug}/${k}.webp`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: u.home, item: `${SITE}${PFX[l]}/` },
      { '@type': 'ListItem', position: 2, name: u.launches, item: `${SITE}${PFX[l]}/#launches` },
      { '@type': 'ListItem', position: 3, name: n, item: url }] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: d.faq.map(([q, a]) => ({ '@type': 'Question', name: tr(q, l), acceptedAnswer: { '@type': 'Answer', text: tr(a, l) } })) },
  ];
  const cols = d.unitCols.map(c => tr(c, l));
  const rows = d.units.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="v"' : ''} data-l="${esc(cols[i])}">${i ? `<span class="num">${esc(tr(c, l))}</span>` : esc(tr(c, l))}</td>`).join('')}</tr>`).join('');
  let bench = '';
  if (d.bench) {
    const mx = Math.max(...d.bench.map(b => Array.isArray(b[1]) ? b[1][1] : b[1]));
    bench = `<section><div class="w"><span class="eb">${u.benchEb}</span><h2>${esc(tr(d.benchH, l))}</h2>
  <div class="bars bn">${d.bench.map(([k, v]) => { const me = Array.isArray(v); const top = me ? v[1] : v;
      return `<div class="bar${me ? ' me' : ''}"><span>${esc(tr(k, l))}</span><i style="--p:${Math.round(top / mx * 100)}%"></i><b class="num">AED ${me ? fmt(v[0]) + ' – ' + fmt(v[1]) : fmt(v)}</b></div>`; }).join('')}</div>
  <p class="note">${esc(tr(d.benchNote, l))}</p></div></section>`;
  }
  const opts = list => list.map((o, i) => `<option value="${i}">${esc(o)}</option>`).join('');
  const budgets = d.budgets.map(b => budgetLabel(b, l));
  const sizes = [...d.sizes.map(s => tr(s, l)), u.notSure];
  // English labels travel with the lead so AmirReza's alert is always readable
  const EN = { use: ((d.ui || {}).en || {}).use || UI.en.use, timing: UI.en.timing, budget: d.budgets.map(b => budgetLabel(b, 'en')), size: [...d.sizes.map(s => tr(s, 'en')), UI.en.notSure], language: ['English', 'Farsi', 'Arabic'] };

  return `<!DOCTYPE html>
<html lang="${l}" dir="${DIR[l]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(tr(d.title, l))}</title>
<meta name="description" content="${esc(tr(d.desc, l))}">
<link rel="canonical" href="${url}">
${alt}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(tr(d.title, l))}"><meta property="og:description" content="${esc(tr(d.desc, l))}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}${d.image}">
<meta name="theme-color" content="#050505">
<link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="icon" href="/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600${l === 'en' ? '' : '&family=Vazirmatn:wght@400;500;700'}&display=swap">
<link rel="preload" as="image" href="${d.image}">
<style>${CSS}${EXTRA}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script src="/js/verify-email.js" defer></script>
</head>
<body>
<nav class="nav"><div class="w">
  <a class="brand" href="${PFX[l]}/"><b>${u.brand}</b><span>${u.tag}</span></a>
  <div class="nr"><div class="lg">${LANGS.map(x => `<a href="${PFX[x]}/launches/${d.slug}/" hreflang="${x}"${x === l ? ' aria-current="page"' : ''}>${{ en: 'EN', fa: 'FA', ar: 'AR' }[x]}</a>`).join('')}</div><a class="c" href="${WA}">${u.cta}</a></div>
</div></nav>
<header class="hero"><div class="w">
  <div class="hg">
    <div>
      <div class="crumb"><a href="${PFX[l]}/">${u.home}</a> › <a href="${PFX[l]}/#launches">${u.launches}</a> › ${esc(tr(d.short, l))}</div>
      <h1>${esc(n)}</h1>
      <p style="margin:-8px 0 14px;color:var(--ink3);font-size:14px">${esc(tr(d.sub, l))}</p>
      <p>${esc(tr(d.intro, l))}</p>
      <div class="btns"><a class="btn b1" href="#interest">${u.reg}</a><a class="btn b2" href="${WA}">${u.waBtn}</a></div>
    </div>
    <div class="ph"><img src="${d.image}" width="1600" height="900" alt="${esc(n)}" fetchpriority="high"></div>
  </div>
  <div class="kpi">${d.kpi.map(([v, lb]) => `<div><b>${esc(v)}</b><span>${esc(tr(lb, l))}</span></div>`).join('')}</div>
  <div class="src">${esc(tr(d.kpiSrc, l))}</div>
</div></header>

<section><div class="w"><div class="st"><b>${esc(tr(d.status[0], l))}</b><p>${esc(tr(d.status[1], l))}</p>${intakeBadge(d, l)}</div></div></section>

<section><div class="w">
  <span class="eb">${u.galEb}</span>
  <div class="gal" id="gal" tabindex="0">${d.gallery.map(([k, c], i) => `<figure><img src="${img(k)}" alt="${esc(tr(c, l))}"${i ? ' loading="lazy"' : ''}><figcaption>${esc(tr(c, l))}</figcaption></figure>`).join('')}</div>
  <div class="gnav"><button type="button" data-d="-1" aria-label="${u.galPrev}">‹</button><button type="button" data-d="1" aria-label="${u.galNext}">›</button></div>
</div></section>

<section><div class="w">
  <span class="eb">${u.unitsEb}</span>
  <h2>${esc(tr(d.unitsH, l))}</h2>
  <p class="lead">${esc(tr(d.unitsLead, l))}</p>
  <div class="tb"><table class="rt"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
  <p class="note">${esc(tr(d.unitsNote, l))}</p>
  <div class="pl">${d.plans.map(([k, c]) => `<figure><img src="${img(k)}" alt="${esc(tr(c, l))}" loading="lazy"><figcaption>${esc(tr(c, l))}</figcaption></figure>`).join('')}</div>
</div></section>

<section><div class="w two">
  <div>
    <span class="eb">${u.payEb}</span>
    <h2>${esc(tr(d.payH, l))}</h2>
    <div class="pay">${d.pay.map(([h, steps]) => `<div><h3>${esc(tr(h, l))}</h3><ol>${steps.map(([p, s]) => `<li><span>${esc(tr(s, l))}</span><b>${esc(p)}</b></li>`).join('')}</ol></div>`).join('')}</div>
    <p class="note">${esc(tr(d.payNote, l))}</p>
  </div>
  <div>
    <span class="eb">${esc(tr(d.priceH, l))}</span>
    <ul class="facts">${d.facts.map(([k, v]) => `<li><span>${esc(tr(k, l))}</span><b>${esc(tr(v, l))}</b></li>`).join('')}</ul>
    <p class="note">${esc(tr(d.factsNote, l))}</p>
  </div>
</div></section>

<section><div class="w">
  <span class="eb">${u.amenEb}</span>
  <h2>${esc(tr(d.amenH, l))}</h2>
  <div class="am">${d.amen.map(([h, p]) => `<div><b>${esc(tr(h, l))}</b><span>${esc(tr(p, l))}</span></div>`).join('')}</div>
</div></section>

<section><div class="w">
  <span class="eb">${u.locEb}</span>
  <h2>${esc(tr(d.locH, l))}</h2>
  <ul class="loc">${d.loc.map(([k, m]) => `<li><span>${esc(tr(k, l))}</span><b>${m} ${u.min}</b></li>`).join('')}</ul>
</div></section>

${bench}

<section id="interest"><div class="w">
  <span class="eb">${u.formEb}</span>
  <h2>${u.formH}</h2>
  <p class="lead">${u.formLead}</p>
  <form class="f" id="f" novalidate>
    <div class="full"><label for="project">${u.fProject}</label><select id="project" name="project"><option selected>${esc(d.projectName)}</option></select></div>
    <div><label for="use">${u.fUse}</label><select id="use" name="use" required data-k="use"><option value="" disabled selected>${u.choose}</option>${opts(u.use)}</select><div class="err"></div></div>
    <div><label for="budget">${u.fBudget}</label><select id="budget" name="budget" required data-k="budget"><option value="" disabled selected>${u.choose}</option>${opts(budgets)}</select><div class="err"></div></div>
    <div><label for="size">${u.fSize}</label><select id="size" name="size" required data-k="size"><option value="" disabled selected>${u.choose}</option>${opts(sizes)}</select><div class="err"></div></div>
    <div><label for="timing">${u.fTiming}</label><select id="timing" name="timing" required data-k="timing"><option value="" disabled selected>${u.choose}</option>${opts(u.timing)}</select><div class="err"></div></div>
    <div><label for="name">${u.fName}</label><input type="text" id="name" name="fullname" autocomplete="name" required maxlength="100"><div class="err"></div></div>
    <div><label for="email">${u.fEmail}</label><input type="email" id="email" name="email" autocomplete="email" required maxlength="150" dir="ltr"><div class="err"></div></div>
    <div><label for="phone">${u.fPhone}</label><input type="tel" id="phone" name="phone" autocomplete="tel" required maxlength="25" inputmode="tel" dir="ltr"><div class="err"></div></div>
    <div><label for="lang">${u.fLang} <i>${u.opt}</i></label><select id="lang" name="language" data-k="language"><option value=""></option>${opts(u.langs)}</select></div>
    <label class="chk full" for="consent"><input type="checkbox" id="consent" name="email_marketing_consent" value="yes"><span>${u.consent}</span></label>
    <p class="priv full">${u.priv}</p>
    <button type="submit">${u.submit}</button>
  </form>
  <div class="ok" id="ok" hidden role="status"></div>
</div></section>

<section><div class="w">
  <span class="eb">${u.faqEb}</span>
  ${d.faq.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${esc(tr(q, l))}</summary><p>${esc(tr(a, l))}</p></details>`).join('\n  ')}
  <p class="note" style="margin-top:22px">${u.srcEb}: ${esc(tr(d.srcList, l))}</p>
</div></section>

<section><div class="w"><div class="cta">
  <div><h2>${u.ctaH}</h2><p>${u.ctaP}</p></div>
  <a class="btn b1" href="${WA}"><span class="num">WhatsApp +971 54 234 7774</span></a>
</div></div></section>
<footer><div class="w">${u.foot} · <a href="${PFX[l]}/">${u.agent}</a></div></footer>
<script>
{
  const U = ${JSON.stringify({ req: u.req, bad: u.bad, sending: u.sending, submit: u.submit, okH: u.okH, okP: u.okP, failH: u.failH, failP: u.failP, closedH: u.closedH, closedP: u.closedP })};
  const EN = ${JSON.stringify(EN)};
  const SRC = ${JSON.stringify(d.leadSource)}, PROJECT = ${JSON.stringify(d.projectName)}, END = Date.parse(${JSON.stringify(d.campaignEnd)}), WA = ${JSON.stringify(WA)}, LANG = ${JSON.stringify(l)};
  const f = document.getElementById('f'), ok = document.getElementById('ok');
  const box = (h, p, link) => { ok.innerHTML = ''; const b = document.createElement('b'); b.textContent = h; const q = document.createElement('p'); q.textContent = p;
    if (link) { const a = document.createElement('a'); a.href = WA; a.textContent = '+971 54 234 7774'; a.dir = 'ltr'; q.appendChild(a); } ok.append(b, q); ok.hidden = false; };
  if (Date.now() > END) { f.hidden = true; box(U.closedH, U.closedP, true); }
  const g = document.getElementById('gal');
  document.querySelectorAll('.gnav button').forEach(b => b.onclick = () => { const w = g.firstElementChild.offsetWidth + 10; g.scrollBy({ left: +b.dataset.d * w * (document.dir === 'rtl' ? -1 : 1), behavior: 'smooth' }); });
  const lab = el => el.value === '' ? '' : EN[el.dataset.k][+el.value];
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    let first = null;
    f.querySelectorAll('[required]').forEach(el => {
      const err = el.parentElement.querySelector('.err'), v = el.value.trim(); let m = '';
      if (!v) m = U.req;
      else if (el.type === 'email' && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v)) m = U.bad;
      else if (el.type === 'tel' && v.replace(/\\D/g, '').length < 7) m = U.bad;
      if (err) err.textContent = m; el.setAttribute('aria-invalid', m ? 'true' : 'false'); if (m && !first) first = el;
    });
    if (first) { first.focus(); return; }
    // (2026-12-23) one-time 6-digit email verification on this device (js/verify-email.js)
    if (window.dxbVerifyEmail && !(await window.dxbVerifyEmail(document.getElementById('email').value.trim()))) return;
    const $ = id => document.getElementById(id), consent = $('consent').checked;
    const goal = [PROJECT, 'Use: ' + lab($('use')), 'Size: ' + lab($('size')), 'Timing: ' + lab($('timing')),
      'Language: ' + (lab($('lang')) || '—'), 'Page: ' + LANG.toUpperCase(), 'Marketing emails: ' + (consent ? 'yes' : 'no')].join(' · ');
    const payload = { name: $('name').value.trim(), email: $('email').value.trim(), phone: $('phone').value.trim(), budget: lab($('budget')), goal,
      role: 'buyer', emailSequence: 'full-5-sequence', source: SRC, marketingConsent: consent };
    const btn = f.querySelector('button'); btn.disabled = true; btn.textContent = U.sending;
    try {
      const r = await fetch('/.netlify/functions/submit-lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error(r.status);
      f.reset(); f.hidden = true; box(U.okH, U.okP);
      try { if (window.fbq) fbq('track', 'Lead', { content_name: PROJECT }); } catch (e) {}
    } catch (e) { box(U.failH, U.failP, true); }
    btn.disabled = false; btn.textContent = U.submit;
  });
}
</script>
</body>
</html>
`;
}

const dir = path.join(ROOT, 'data', 'launches');
const urls = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const l of LANGS) {
    const out = path.join(ROOT, PFX[l].slice(1), 'launches', d.slug);
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'index.html'), page(d, l));
  }
  urls.push(d.slug);
  console.log(`[launches] ${d.slug}: en, fa, ar`);
}

const sm = path.join(ROOT, 'sitemap.xml');
if (fs.existsSync(sm)) {
  let x = fs.readFileSync(sm, 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  const add = urls.flatMap(s => LANGS.map(l => `  <url><loc>${SITE}${PFX[l]}/launches/${s}/</loc><lastmod>${today}</lastmod>${LANGS.map(a => `<xhtml:link rel="alternate" hreflang="${a}" href="${SITE}${PFX[a]}/launches/${s}/"/>`).join('')}</url>`)).join('\n');
  fs.writeFileSync(sm, x.replace('</urlset>', add + '\n</urlset>'));
  console.log(`[launches] sitemap.xml: +${urls.length * 3} urls`);
}

// home-page launch cards on /fa/ and /ar/ link to the same-language launch page
for (const l of ['fa', 'ar']) {
  const f = path.join(ROOT, l, 'index.html');
  if (fs.existsSync(f)) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/href="\/launches\//g, `href="/${l}/launches/`));
}

// compact data file for the site's AI concierge (netlify/functions/dxb-agent.js reads /launches/data.json)
{
  const all = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const en = v => tr(v, 'en');
    all.push({
      name: d.projectName, developer: en(d.sub), page: `${SITE}/launches/${d.slug}/`, pageFa: `${SITE}/fa/launches/${d.slug}/`, pageAr: `${SITE}/ar/launches/${d.slug}/`,
      registrationOpenUntil: d.campaignEnd,
      summary: en(d.intro),
      keyNumbers: d.kpi.map(([v, lb]) => `${en(lb)}: ${v}`).join('; '),
      status: en(d.status[1]),
      offices: d.units.map(r => d.unitCols.map((c, i) => `${en(c)} ${en(r[i])}`).join(', ')).join(' | ') + '. ' + en(d.unitsNote),
      facts: d.facts.map(([k, v]) => `${en(k)}: ${en(v)}`).join('; ') + '. ' + en(d.factsNote),
      paymentPlan: d.pay.map(([h, s]) => `${en(h)}: ` + s.map(([p, t]) => `${p} ${en(t)}`).join(', ')).join(' || ') + '. ' + en(d.payNote),
      amenities: d.amen.map(([h, p]) => `${en(h)} — ${en(p)}`).join(' | '),
      access: d.loc.map(([k, m]) => `${en(k)} ${m} min`).join(', '),
      sources: en(d.srcList),
    });
  }
  fs.writeFileSync(path.join(ROOT, 'launches', 'data.json'), JSON.stringify(all));
  console.log(`[launches] launches/data.json: ${all.length} launches`);
}

// calculator presets (js/paycalc.js reads /launches/calc.json): only open launches that carry dated, documented "calc" inputs
{
  const out = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (!d.calc || !(Date.now() < Date.parse(d.campaignEnd))) continue;
    out.push({ slug: d.slug, name: d.short || d.name, ...d.calc });
  }
  // calculator-only presets (projects without a launch page, e.g. Abu Dhabi): data/calc/*.json, active until activeUntil
  const cdir = path.join(ROOT, 'data', 'calc');
  if (fs.existsSync(cdir)) for (const f of fs.readdirSync(cdir).filter(f => f.endsWith('.json')).sort()) {
    const d = JSON.parse(fs.readFileSync(path.join(cdir, f), 'utf8'));
    if (d.calc && Date.now() < Date.parse(d.activeUntil)) out.push({ slug: d.slug, name: d.name, ...d.calc });
  }
  fs.writeFileSync(path.join(ROOT, 'launches', 'calc.json'), JSON.stringify(out));
  // office-request deadlines for the home-page cards (js/intake-badge.js reads this; one source with the project pages)
  const intake = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (d.intakeDeadline && Date.now() < Date.parse(d.campaignEnd)) intake[d.slug] = d.intakeDeadline;
  }
  fs.writeFileSync(path.join(ROOT, 'launches', 'intake.json'), JSON.stringify(intake));
  console.log(`[launches] launches/calc.json: ${out.length} active calculator presets`);
}
