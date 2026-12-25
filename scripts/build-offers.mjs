// Sobha page (English + Farsi) from data/offers/sobha-dubai.json:  /launches/sobha-dubai/  and  /fa/launches/sobha-dubai/
// Runs LAST in the Netlify build. Also adds the sitemap entries and the links from the home page (Launches, Calculator) and the Meydan guide.
//
// PUBLICATION GATE: on the production site nothing at all is written until every "gate" field in the JSON is filled in
// (advertising permit number, its QR image, source of the offer terms and of the price guide, owner approval).
// Deploy previews always build it, with a "Preview" bar, noindex and a form that sends nothing.
//
// After offerEnd (Dubai time) the dated banner and offer wording disappear by themselves in the browser, and the page stays as an evergreen page with its form.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://dxbpropertyexpert.com';
const WA = 'https://wa.me/971542347774';
const LANGS = ['en', 'fa'];
const PFX = { en: '', fa: '/fa' };
const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'offers', 'sobha-dubai.json'), 'utf8'));
const g = d.gate;
const missing = ['permitNumber', 'permitQr', 'offerTermsRef', 'priceGuideFrom', 'approvedForPublication'].filter(k => !g[k]);
if (g.permitQr && !fs.existsSync(path.join(ROOT, g.permitQr))) missing.push('permitQr file');
const PREVIEW = ['deploy-preview', 'branch-deploy'].includes(process.env.CONTEXT) || process.env.OFFERS_PREVIEW === '1';
if (!PREVIEW && missing.length) {
  console.log(`[offers] ${d.slug}: NOT published, missing: ${missing.join(', ')}`);
  process.exit(0);
}

const areas = fs.readFileSync(path.join(ROOT, 'scripts', 'build-areas.mjs'), 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1];
const formCss = fs.readFileSync(path.join(ROOT, 'scripts', 'build-launches.mjs'), 'utf8').match(/form\.f\{[\s\S]*?(?=\.ph img)/)[0];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fa = s => String(s).replace(/\d/g, c => '۰۱۲۳۴۵۶۷۸۹'[c]);
const money = (n, l) => l === 'fa' ? fa(n.toLocaleString('en-US')).replace(/,/g, '٬') : n.toLocaleString('en-US');
const rows = d.groups.flatMap(x => x.rows.map(r => ({ ...r, group: x.name })));
const ENDED = Date.now() > Date.parse(d.offerEnd);

const T = {
  en: {
    title: 'Sobha Dubai Prices & Payment Plans: Hartland, Sanctuary',
    desc: 'Sobha apartments in Hartland, Meydan and villas in Sobha Sanctuary: price guide, how a 20/80 payment plan works, registration and Golden Visa rules.',
    brand: 'AmirReza Hemmatian', tag: 'Dubai Real Estate Expert · DXB Property Expert', consult: 'Free consultation', home: 'Home', launches: 'Launches',
    h1on: 'Sobha year-end offer', h1off: 'Sobha homes in Dubai',
    inon: 'Selected available Sobha apartments and villas in Dubai. Pay 20% before handover and 80% when your home is handed over, with the 4% DLD fee covered on eligible units.',
    inoff: 'Apartments in Sobha Hartland, Meydan and villas in Sobha Sanctuary. Tell AmirReza what you need and he will send you the units, prices and payment plans the developer offers today.',
    until: 'Until', day: '29 DEC', wd: 'Tuesday · 2026', c1: 'before handover', c2: 'on handover', c3: 'DLD fee covered', c3b: 'on eligible units',
    cta: 'View offer & register interest', ctaOff: 'Register interest', wa: 'Ask on WhatsApp', fine: 'Offered through AmirReza Hemmatian’s office, for selected available units. Eligibility, instalment dates and the DLD cover are confirmed in the developer’s written offer for your unit.',
    payH: 'How the 20/80 plan works', steps: [
      ['20%', 'Before handover', 'You can ask for two to three months to complete this part. AmirReza puts the request to the developer. The dates that count are those in your contract.'],
      ['0%', 'Between the two', 'On a 20/80 unit, no further share of the price falls due between the first 20% and handover.'],
      ['80%', 'On handover', 'Due when the home is handed over. Plan early how you will fund it, in cash or with a mortgage. Mortgage approval is up to the bank.']],
    prH: 'Price guide', prL: 'Figures from AmirReza’s office, 25 December 2026, in AED. The price, the phase and whether a unit qualifies are confirmed for each unit before you book.',
    cols: ['Home', 'Price guide', '20% before handover', '80% on handover'], prN: '20% and 80% are calculated from the price guide and rounded to the nearest dirham. Any other charges are listed in the developer’s offer.',
    calc: 'Plan your own payments in the calculator', mey: 'Meydan area guide: prices and rents',
    fitH: 'Who it suits', yes: ['It may suit you if', ['You want to pay less while the home is being built', 'You have a clear plan for the 80% at handover', 'You are buying to live in, or to hold after handover']], no: ['Think twice if', ['You are counting on a mortgage you have not checked', 'You need to resell before handover', 'You need a home to move into now']],
    faqH: 'Before you book', faq: [
      ['Does the offer apply to every unit?', 'No. It covers selected units that are still available. AmirReza checks your unit with the developer and sends you the written terms before you pay anything.', 1],
      ['Is Oqood the same as a title deed?', 'No. Oqood is the initial registration of an off-plan purchase with the Dubai Land Department (DLD). The final title deed is issued after completion, once the payments and handover steps are done.'],
      ['Can I resell before handover?', 'That depends on the developer’s rules and your contract, for example how much must be paid first and whether a no-objection certificate is needed. Ask for the resale clause before you sign.'],
      ['Does it qualify me for a Golden Visa?', 'Property worth AED 2 million or more can make you eligible to apply for the 10-year Golden Visa. The authorities (ICP, DLD and Dubai residency) decide on each application. DLD requires the applicant to be inside the UAE and to pass a medical test. Buying a home does not guarantee a visa, and the one-bedroom in this guide is below AED 2 million.'],
      ['Does this form reserve a unit?', 'No. It sends your request to AmirReza. No payment is taken on this site.']],
    fH: 'Register your interest', fL: 'AmirReza replies personally with the units available today and their written terms.',
    name: 'Full name', phone: 'WhatsApp number with country code', email: 'Email', opt: '(optional)', prop: 'Property', budget: 'Budget', goal: 'Goal', choose: 'Choose…', any: 'Not sure yet',
    budgets: ['Up to AED 2M', 'AED 2M – 3M', 'AED 3M – 5M', 'AED 5M – 8M', 'Above AED 8M'], goals: ['To live in', 'Rental income', 'Long-term investment', 'Residency (Golden Visa)'],
    cons: 'I agree that AmirReza may contact me on WhatsApp, by phone or by email about this request.', mkt: 'Also send me occasional news about Dubai property.',
    send: 'Send my request', sending: 'Sending…', req: 'Please fill in this field.', badP: 'Start with + and your country code, for example +971 50 000 0000.', badE: 'Please check this email address.', reqC: 'Please tick this box so AmirReza can reply.',
    okH: 'Thank you. Your request is with AmirReza.', okP: 'He will contact you on WhatsApp shortly.', noH: 'The form could not be sent', noP: 'Please message AmirReza on WhatsApp: ', dry: 'Preview only: the form works, and nothing was sent.',
    permit: 'Advertising permit', permitNo: 'Not issued yet', src: 'Sources', srcT: 'Golden Visa and registration: Dubai Land Department, dubailand.gov.ae. Independent broker page by DXB Property Expert; this is not the developer’s website.',
    prev: 'PREVIEW · not published yet · waiting for the advertising permit', foot: '© 2026 AmirReza Hemmatian · DXB Property Expert',
    homeEv: 'Sobha homes in Dubai: prices and payment plans', calcL: 'Looking at a 20/80 plan? See the Sobha price guide →', meyL: 'Sobha apartments in Hartland, Meydan', meyP: 'Price guide, payment plan and registration rules.', meyB: 'See the Sobha page',
  },
  fa: {
    title: 'خرید ملک Sobha در دبی: قیمت و شرایط پرداخت Hartland و Sanctuary',
    desc: 'آپارتمان‌های Sobha در هارتلند و میدان و ویلاهای Sobha Sanctuary: راهنمای قیمت، توضیح طرح پرداخت ۲۰/۸۰، ثبت اولیه (Oqood) و شرایط گلدن ویزا.',
    brand: 'امیررضا همتیان', tag: 'مشاور املاک دبی · DXB Property Expert', consult: 'مشاوره‌ی رایگان', home: 'خانه', launches: 'پروژه‌های جدید',
    h1on: 'پیشنهاد پایان سال Sobha', h1off: 'خانه‌های Sobha در دبی',
    inon: 'واحدهای منتخب و موجود Sobha در دبی. ۲۰٪ را پیش از تحویل و ۸۰٪ را هنگام تحویل خانه می‌پردازید و در واحدهای مشمول، هزینه‌ی ۴٪ DLD پوشش داده می‌شود.',
    inoff: 'آپارتمان در Sobha Hartland میدان و ویلا در Sobha Sanctuary. به امیررضا بگویید دنبال چه هستید تا واحدها، قیمت‌ها و شرایط پرداخت امروز سازنده را برایتان بفرستد.',
    until: 'تا', day: '۲۹ دسامبر', wd: 'سه‌شنبه · ۲۰۲۶', c1: 'پیش از تحویل', c2: 'هنگام تحویل', c3: 'پوشش هزینه‌ی DLD', c3b: 'در واحدهای مشمول',
    cta: 'مشاهده شرایط و ثبت درخواست', ctaOff: 'ثبت درخواست', wa: 'سؤال در واتساپ', fine: 'این پیشنهاد از طریق دفتر امیررضا همتیان و برای واحدهای منتخب و موجود ارائه می‌شود. مشمول بودن واحد، تاریخ قسط‌ها و پوشش هزینه‌ی DLD در پیشنهاد کتبی سازنده برای همان واحد تأیید می‌شود.',
    payH: 'طرح ۲۰/۸۰ چطور کار می‌کند', steps: [
      ['۲۰٪', 'پیش از تحویل', 'می‌توانید برای پرداخت این بخش دو تا سه ماه فرصت بخواهید. امیررضا درخواست شما را به سازنده می‌دهد. تاریخ‌های معتبر همان‌هایی است که در قرارداد شما نوشته می‌شود.'],
      ['۰٪', 'بین این دو', 'در واحدهای ۲۰/۸۰، بین ۲۰٪ اول و زمان تحویل بخش دیگری از قیمت سررسید نمی‌شود.'],
      ['۸۰٪', 'هنگام تحویل', 'هنگام تحویل خانه پرداخت می‌شود. از حالا مشخص کنید آن را نقدی می‌پردازید یا با وام. تأیید وام با بانک است.']],
    prH: 'راهنمای قیمت', prL: 'ارقام اعلام‌شده‌ی دفتر امیررضا، ۲۵ دسامبر ۲۰۲۶، به درهم. قیمت، فاز و مشمول بودن هر واحد پیش از رزرو برای همان واحد تأیید می‌شود.',
    cols: ['واحد', 'راهنمای قیمت', '۲۰٪ پیش از تحویل', '۸۰٪ هنگام تحویل'], prN: 'مبالغ ۲۰٪ و ۸۰٪ از روی راهنمای قیمت حساب و به نزدیک‌ترین درهم گرد شده‌اند. هزینه‌های دیگر، اگر باشد، در پیشنهاد سازنده نوشته می‌شود.',
    calc: 'پرداخت‌هایتان را در ماشین‌حساب برنامه‌ریزی کنید', mey: 'راهنمای منطقه‌ی میدان: قیمت و اجاره',
    fitH: 'برای چه کسی مناسب است', yes: ['احتمالاً مناسب شماست اگر', ['می‌خواهید در دوران ساخت پول کمتری بپردازید', 'برای ۸۰٪ زمان تحویل برنامه‌ی روشنی دارید', 'برای سکونت یا نگه‌داشتن ملک پس از تحویل می‌خرید']], no: ['بیشتر فکر کنید اگر', ['روی وامی حساب کرده‌اید که هنوز شرایطش را نپرسیده‌اید', 'باید پیش از تحویل بفروشید', 'همین حالا خانه‌ی آماده لازم دارید']],
    faqH: 'پیش از رزرو', faq: [
      ['این پیشنهاد برای همه‌ی واحدهاست؟', 'نه. فقط برای واحدهای منتخبی است که هنوز موجودند. امیررضا واحد شما را با سازنده بررسی می‌کند و پیش از هر پرداختی شرایط کتبی را برایتان می‌فرستد.', 1],
      ['Oqood همان سند مالکیت است؟', 'نه. Oqood ثبت اولیه‌ی خرید پیش‌فروش در اداره‌ی زمین دبی (DLD) است. سند نهایی مالکیت پس از تکمیل ساخت، تسویه‌ی پرداخت‌ها و انجام مراحل تحویل صادر می‌شود.'],
      ['می‌توانم پیش از تحویل بفروشم؟', 'بستگی به قوانین سازنده و قرارداد شما دارد؛ مثلاً اینکه اول چه درصدی باید پرداخت شده باشد و آیا گواهی عدم اعتراض لازم است. پیش از امضا، بند فروش مجدد را بخواهید.'],
      ['با این خرید گلدن ویزا می‌گیرم؟', 'ملک به ارزش ۲ میلیون درهم یا بیشتر می‌تواند شما را واجد شرایط درخواست گلدن ویزای ۱۰ساله کند. تصمیم درباره‌ی هر درخواست با مراجع رسمی (ICP، DLD و اداره‌ی اقامت دبی) است. DLD حضور متقاضی در امارات و قبولی در آزمایش پزشکی را لازم می‌داند. خرید ملک ویزا را تضمین نمی‌کند و واحد یک‌خوابه‌ی این جدول کمتر از ۲ میلیون درهم است.'],
      ['با این فرم واحد رزرو می‌شود؟', 'نه. این فرم فقط درخواست شما را به امیررضا می‌رساند. در این سایت پولی دریافت نمی‌شود.']],
    fH: 'ثبت درخواست', fL: 'امیررضا شخصاً واحدهای موجود امروز و شرایط کتبی آن‌ها را برایتان می‌فرستد.',
    name: 'نام و نام خانوادگی', phone: 'شماره‌ی واتساپ با کد کشور', email: 'ایمیل', opt: '(اختیاری)', prop: 'ملک', budget: 'بودجه', goal: 'هدف', choose: 'انتخاب کنید…', any: 'هنوز مطمئن نیستم',
    budgets: ['تا ۲ میلیون درهم', '۲ تا ۳ میلیون درهم', '۳ تا ۵ میلیون درهم', '۵ تا ۸ میلیون درهم', 'بیش از ۸ میلیون درهم'], goals: ['سکونت', 'درآمد اجاره', 'سرمایه‌گذاری بلندمدت', 'اقامت (گلدن ویزا)'],
    cons: 'موافقم امیررضا درباره‌ی همین درخواست در واتساپ، تلفنی یا با ایمیل با من تماس بگیرد.', mkt: 'گاهی اخبار املاک دبی را هم برایم بفرستید.',
    send: 'ارسال درخواست', sending: 'در حال ارسال…', req: 'لطفاً این قسمت را پر کنید.', badP: 'شماره را با + و کد کشور بنویسید؛ مثلاً ‎+98 912 000 0000', badE: 'لطفاً ایمیل را بررسی کنید.', reqC: 'برای اینکه امیررضا بتواند پاسخ دهد، این گزینه را تیک بزنید.',
    okH: 'ممنون. درخواست شما به امیررضا رسید.', okP: 'به‌زودی در واتساپ با شما تماس می‌گیرد.', noH: 'فرم ارسال نشد', noP: 'لطفاً در واتساپ به امیررضا پیام دهید: ', dry: 'فقط پیش‌نمایش: فرم درست کار می‌کند و چیزی ارسال نشد.',
    permit: 'مجوز تبلیغ', permitNo: 'هنوز صادر نشده', src: 'منابع', srcT: 'گلدن ویزا و ثبت: اداره‌ی زمین دبی، dubailand.gov.ae. این صفحه متعلق به مشاور مستقل DXB Property Expert است و سایت سازنده نیست.',
    prev: 'پیش‌نمایش · هنوز منتشر نشده · در انتظار مجوز تبلیغ', foot: '© ۲۰۲۶ امیررضا همتیان · DXB Property Expert',
    homeEv: 'خانه‌های Sobha در دبی: قیمت و شرایط پرداخت', calcL: 'طرح ۲۰/۸۰ را بررسی می‌کنید؟ راهنمای قیمت Sobha را ببینید ←', meyL: 'آپارتمان‌های Sobha در هارتلند میدان', meyP: 'راهنمای قیمت، طرح پرداخت و قوانین ثبت.', meyB: 'صفحه‌ی Sobha',
  },
};
const EN = { prop: [...rows.map(r => `${r.group.en} · ${r.type.en}`), T.en.any], budget: T.en.budgets, goal: T.en.goals };

// dated banner, shared by the page and the home-page Launches section
const BCSS = `.sb{display:grid;grid-template-columns:minmax(0,1fr) minmax(230px,30%);border:1px solid rgba(255,255,255,.22);background:#000;color:#fff;text-decoration:none;font-family:Inter,Vazirmatn,Tahoma,sans-serif}
.sb-l{padding:clamp(22px,4vw,44px)}.sb-k{font-size:15px;font-weight:400;margin:0 0 10px;color:rgba(255,255,255,.8)}
.sb-n{font-size:clamp(72px,13vw,156px);line-height:.95;font-weight:300;letter-spacing:-.045em;direction:ltr;unicode-bidi:isolate;display:inline-block;margin:0}
.sb-t{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:clamp(20px,3vw,34px);border-top:1px solid rgba(255,255,255,.28)}
.sb-t div{padding:14px 12px 0 0}html[dir=rtl] .sb-t div,.sb[dir=rtl] .sb-t div{padding:14px 0 0 12px}
.sb-t b{display:block;font-size:clamp(22px,2.6vw,30px);font-weight:500;line-height:1.3}.sb-t span{display:block;font-size:14px;line-height:1.6;color:rgba(255,255,255,.82)}
.sb-r{background:#fff;color:#000;padding:clamp(22px,3vw,34px);display:flex;flex-direction:column;justify-content:center}
.sb-r span{font-size:15px}.sb-r strong{white-space:nowrap;font-size:clamp(44px,4.6vw,58px);line-height:1.08;font-weight:600;letter-spacing:-.03em;margin:2px 0 6px}.sb-r .fa{letter-spacing:0;font-size:clamp(34px,3.4vw,44px);line-height:1.4}
.sb-go{display:inline-block;margin-top:22px;background:#000;color:#fff;font-size:14.5px;font-weight:500;line-height:1.5;padding:12px 18px;text-align:center}
@media(max-width:760px){.sb{grid-template-columns:1fr}.sb-t span{font-size:12.5px}.sb-go{margin-top:14px}}`;
function banner(l, href, tag) {
  const t = T[l];
  return `<a class="sb" dir="${l === 'fa' ? 'rtl' : 'ltr'}" href="${href}"><div class="sb-l"><${tag} class="sb-k">${t.h1on}</${tag}><p class="sb-n">${l === 'fa' ? '۲۰/۸۰' : '20/80'}</p><div class="sb-t"><div><b>${l === 'fa' ? '۲۰٪' : '20%'}</b><span>${t.c1}</span></div><div><b>${l === 'fa' ? '۸۰٪' : '80%'}</b><span>${t.c2}</span></div><div><b>${l === 'fa' ? '۴٪' : '4%'}</b><span>${t.c3}<br>${t.c3b}</span></div></div></div><div class="sb-r"><span>${t.until}</span><strong${l === 'fa' ? ' class="fa"' : ''}>${t.day}</strong><span>${t.wd}</span><span class="sb-go">${t.cta}</span></div></a>`;
}

const EXTRA = `${BCSS}
.on,.off{display:none}html[data-offer=on] .on{display:revert}html[data-offer=off] .off{display:revert}html[data-offer=off] .btn.off{display:inline-flex}html[data-offer=off] .pt :is(th,td):nth-child(n+3){display:none}
.pv{background:#fff;color:#000;text-align:center;font-size:13px;font-weight:500;padding:8px 16px}
.top{padding:28px 0 34px}.top h1{font-size:clamp(28px,3.6vw,42px);font-weight:400;line-height:1.3;margin:26px 0 12px;text-wrap:balance}.top .in{color:var(--ink2);max-width:680px;margin:0 0 20px}
.b1.w1{background:#fff;color:#000}
.stp{display:grid;gap:0;border-top:1px solid rgba(255,255,255,.4);margin-top:26px}.stp>div{padding:16px 20px 0 0;border-inline-start:1px solid var(--line);padding-inline-start:16px}.stp b{font-size:34px;font-weight:300;line-height:1.2;display:block}.stp h3{font-size:15.5px;font-weight:500;margin:4px 0 6px}.stp p{margin:0;font-size:14.5px;color:var(--ink2);max-width:46ch}
.stp{grid-template-columns:repeat(3,minmax(0,1fr))}
.pt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.pt th{font-weight:400;font-size:13px;color:var(--ink3);text-align:start;padding:10px 12px 10px 0}.pt td{border-top:1px solid var(--line);padding:14px 12px 14px 0;font-size:15.5px}html[dir=rtl] .pt th,html[dir=rtl] .pt td{padding-right:0;padding-left:12px}.pt .gr td{border-top:1px solid rgba(255,255,255,.4);font-weight:500;padding-top:18px}.pt .p{font-weight:500}
.lk{display:flex;gap:10px 26px;flex-wrap:wrap;margin-top:18px;font-size:14.5px}.lk a{color:var(--ink)}
.ft{display:grid;grid-template-columns:1fr 1fr;gap:34px}.ft h3{font-size:16px;font-weight:500;margin:0 0 8px}.ft ul{margin:0;padding-inline-start:18px;color:var(--ink2)}.ft li{margin:4px 0}
.pm{display:flex;gap:18px;align-items:center;border:1px solid var(--line);padding:16px 18px;max-width:820px}.pm .q{width:84px;height:84px;flex:none;border:1px dashed rgba(255,255,255,.4);display:grid;place-items:center;font-size:12px;color:var(--ink3)}.pm img{width:84px;height:84px;background:#fff}.pm b{display:block;font-weight:500}
.f button{background:#fff;color:#000;font-weight:500}.f .full .err{margin-inline-start:30px}
@media(max-width:760px){.stp{grid-template-columns:1fr;border-top:0}.stp>div{border-inline-start:0;border-top:1px solid rgba(255,255,255,.3);padding:14px 0 18px}.ft{grid-template-columns:1fr}
.pt thead{display:none}.pt,.pt tbody,.pt tr,.pt td{display:block}.pt tr{border-top:1px solid var(--line);padding:12px 0}.pt td,html[dir=rtl] .pt td{border:0;padding:3px 0}.pt td[data-l]{display:flex;justify-content:space-between;gap:14px}.pt td[data-l]::before{content:attr(data-l);color:var(--ink3);font-size:13.5px;font-weight:400}.pt .gr{border-top:1px solid rgba(255,255,255,.4);padding-bottom:0}.pt .gr td{border:0;padding:4px 0}}
`;

function page(l) {
  const t = T[l], url = `${SITE}${PFX[l]}/launches/${d.slug}/`, cur = l === 'fa' ? 'درهم' : 'AED';
  const m = n => l === 'fa' ? `${money(n, l)} ${cur}` : `${cur} ${money(n, l)}`;
  const showPrices = PREVIEW || g.priceGuideFrom;
  const opts = a => a.map((o, i) => `<option value="${i}">${esc(o)}</option>`).join('');
  const field = (id, lab, inner, o) => `<div><label for="${id}">${lab}${o ? ` <i>${t.opt}</i>` : ''}</label>${inner}<div class="err" id="${id}-e"></div></div>`;
  const select = (id, a) => `<select id="${id}" required aria-describedby="${id}-e"><option value="" disabled selected>${t.choose}</option>${opts(a)}</select>`;
  const alt = LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${SITE}${PFX[x]}/launches/${d.slug}/">`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE}/launches/${d.slug}/">`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [[t.home, `${PFX[l]}/`], [t.launches, `${PFX[l]}/#launches`], [t.h1off, `${PFX[l]}/launches/${d.slug}/`]].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: t.faq.filter(q => !q[2]).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  return `<!DOCTYPE html>
<html lang="${l}" dir="${l === 'fa' ? 'rtl' : 'ltr'}" data-offer="${ENDED ? 'off' : 'on'}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>if(Date.now()>Date.parse(${JSON.stringify(d.offerEnd)}))document.documentElement.dataset.offer='off'</script>
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">${PREVIEW ? '\n<meta name="robots" content="noindex,nofollow">' : ''}
<link rel="canonical" href="${url}">
${alt}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(t.title)}"><meta property="og:description" content="${esc(t.desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/img/${d.slug}/og-${l}.png"><meta property="og:locale" content="${l === 'fa' ? 'fa_IR' : 'en_AE'}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#050505">
<link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="icon" href="/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600${l === 'fa' ? '&family=Vazirmatn:wght@300;400;500;600' : ''}&display=swap">
<style>${areas}${formCss}${EXTRA}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script src="/js/verify-email.js" defer></script>
</head>
<body>
${PREVIEW ? `<div class="pv">${t.prev}</div>` : ''}
<nav class="nav"><div class="w">
  <a class="brand" href="${PFX[l]}/"><b>${t.brand}</b><span>${t.tag}</span></a>
  <div class="nr"><div class="lg">${LANGS.map(x => `<a href="${PFX[x]}/launches/${d.slug}/" hreflang="${x}"${x === l ? ' aria-current="page"' : ''}>${x.toUpperCase()}</a>`).join('')}</div><a class="c" href="${WA}">${t.consult}</a></div>
</div></nav>
<header class="top"><div class="w">
  <div class="on">${banner(l, '#interest', 'h1').replace('class="sb-k"', 'class="sb-k" style="font-size:clamp(18px,2.2vw,24px);margin:0 0 14px;line-height:1.4"')}</div>
  <h1 class="off">${t.h1off}</h1>
  <p class="in on" style="margin-top:24px">${t.inon}</p><p class="in off">${t.inoff}</p>
  <div class="btns"><a class="btn b1 w1 off" href="#interest">${t.ctaOff}</a><a class="btn b2" href="${WA}">${t.wa}</a></div>
  <p class="note on">${t.fine}</p>
</div></header>
<section><div class="w"><h2>${t.payH}</h2><div class="stp">${t.steps.map(([p, h, x]) => `<div><b>${p}</b><h3>${h}</h3><p>${x}</p></div>`).join('')}</div></div></section>
${showPrices ? `<section><div class="w"><h2>${t.prH}</h2><p class="lead">${t.prL}</p>
  <table class="pt"><thead><tr>${t.cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${d.groups.map(x => `<tr class="gr"><td colspan="4">${esc(x.name[l])}</td></tr>` + x.rows.map(r => { const a = Math.round(r.price * .2); return `<tr><td>${esc(r.type[l])}</td><td class="p" data-l="${t.cols[1]}">${m(r.price)}</td><td data-l="${t.cols[2]}">${m(a)}</td><td data-l="${t.cols[3]}">${m(r.price - a)}</td></tr>`; }).join('')).join('')}</tbody></table>
  <p class="note on">${t.prN}</p><div class="lk"><a href="${PFX[l]}/#calc">${t.calc}</a><a href="${PFX[l]}/areas/meydan/">${t.mey}</a></div></div></section>` : ''}
<section><div class="w"><h2>${t.fitH}</h2><div class="ft">${[t.yes, t.no].map(([h, a]) => `<div><h3>${h}</h3><ul>${a.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></div></section>
<section id="interest"><div class="w"><h2>${t.fH}</h2><p class="lead">${t.fL}</p>
  <form class="f" id="f" novalidate>
    ${field('name', t.name, '<input type="text" id="name" autocomplete="name" required maxlength="100" aria-describedby="name-e">')}
    ${field('phone', t.phone, '<input type="tel" id="phone" autocomplete="tel" inputmode="tel" required maxlength="25" dir="ltr" placeholder="+971 …" aria-describedby="phone-e">')}
    ${field('email', t.email, '<input type="email" id="email" autocomplete="email" maxlength="150" dir="ltr" aria-describedby="email-e">', 1)}
    ${field('prop', t.prop, select('prop', [...rows.map(r => `${r.group[l].split(' · ')[0]} · ${r.type[l]}`), t.any]))}
    ${field('budget', t.budget, select('budget', t.budgets))}
    ${field('goal', t.goal, select('goal', t.goals))}
    <div class="full"><label class="chk" for="cons"><input type="checkbox" id="cons" required aria-describedby="cons-e"><span>${t.cons}</span></label><div class="err" id="cons-e"></div></div>
    <label class="chk full" for="mkt"><input type="checkbox" id="mkt"><span>${t.mkt} <i>${t.opt}</i></span></label>
    <button type="submit">${t.send}</button>
  </form><div class="ok" id="ok" hidden role="status"></div></div></section>
<section><div class="w"><h2>${t.faqH}</h2>${t.faq.map(([q, a, o], i) => `<details${o ? ' class="on"' : ''}${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}
  <div class="pm" style="margin-top:26px">${g.permitQr ? `<img src="/${esc(g.permitQr)}" alt="${t.permit} QR">` : '<div class="q">QR</div>'}<div><b>${t.permit}</b><span class="num">${esc(g.permitNumber || t.permitNo)}</span></div></div>
  <p class="note">${t.src}: ${t.srcT}</p></div></section>
<footer><div class="w">${t.foot} · <a href="${PFX[l]}/">dxbpropertyexpert.com</a></div></footer>
<script>
{
  const U = ${JSON.stringify(Object.fromEntries(['req', 'badP', 'badE', 'reqC', 'send', 'sending', 'okH', 'okP', 'noH', 'noP', 'dry'].map(k => [k, t[k]])))}, EN = ${JSON.stringify(EN)}, DRY = ${PREVIEW}, WA = ${JSON.stringify(WA)};
  const $ = id => document.getElementById(id), f = $('f'), ok = $('ok');
  const lat = s => s.replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632);
  // campaign source from the link (utm_source=instagram|whatsapp|telegram|linkedin …), kept for this visit
  const utm = (() => { const q = new URLSearchParams(location.search), o = {}; for (const k of ['source', 'medium', 'campaign']) { const v = (q.get('utm_' + k) || '').replace(/[^\\w.-]/g, '').slice(0, 40); if (v) o[k] = v; }
    try { if (o.source) sessionStorage.setItem('sobha_utm', JSON.stringify(o)); else return JSON.parse(sessionStorage.getItem('sobha_utm') || '{}'); } catch (e) {} return o; })();
  document.querySelectorAll('.lg a').forEach(a => { if (location.search) a.href += location.search; });
  const box = (h, p, link) => { ok.innerHTML = ''; const b = document.createElement('b'), q = document.createElement('p'); b.textContent = h; q.textContent = p; if (link) { const a = document.createElement('a'); a.href = WA; a.dir = 'ltr'; a.textContent = '+971 54 234 7774'; q.append(a); } ok.append(b, q); ok.hidden = false; };
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    let first = null; const phone = lat($('phone').value).replace(/[\\s().-]/g, '').replace(/^00/, '+'), email = $('email').value.trim();
    const bad = { phone: !$('phone').value.trim() ? U.req : /^\\+[1-9]\\d{7,14}$/.test(phone) ? '' : U.badP, email: !email || /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email) ? '' : U.badE, cons: $('cons').checked ? '' : U.reqC };
    for (const id of ['name', 'phone', 'email', 'prop', 'budget', 'goal', 'cons']) { const m = id in bad ? bad[id] : $(id).value.trim() ? '' : U.req; $(id + '-e').textContent = m; $(id).setAttribute('aria-invalid', m ? 'true' : 'false'); if (m && !first) first = $(id); }
    if (first) return first.focus();
    const offer = document.documentElement.dataset.offer === 'on';
    const goal = ['Sobha ' + (offer ? 'year-end offer' : 'page'), EN.prop[$('prop').value], 'Goal: ' + EN.goal[$('goal').value], 'Page: ${l.toUpperCase()}', 'Contact consent: yes', 'Marketing emails: ' + ($('mkt').checked ? 'yes' : 'no'), 'From: ' + ([utm.source, utm.medium, utm.campaign].filter(Boolean).join(' / ') || 'direct')].join(' · ');
    // marketingConsent stays false: no list, no automatic email. The visitor's choice travels in the text above.
    const body = { name: $('name').value.trim(), phone, email, budget: EN.budget[$('budget').value], goal, role: 'buyer', source: ${JSON.stringify(d.leadSource)}, marketingConsent: false };
    if (DRY) { window.__lead = body; f.hidden = true; return box(U.okH, U.dry); }
    if (email && window.dxbVerifyEmail && !(await window.dxbVerifyEmail(email))) return;
    const btn = f.querySelector('button'); btn.disabled = true; btn.textContent = U.sending;
    try { const r = await fetch('/.netlify/functions/submit-lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw 0; f.reset(); f.hidden = true; box(U.okH, U.okP); try { if (window.fbq) fbq('track', 'Lead', { content_name: 'Sobha' }); } catch (e) {} }
    catch (e) { box(U.noH, U.noP, true); }
    btn.disabled = false; btn.textContent = U.send;
  });
}
</script>
</body>
</html>
`;
}

for (const l of LANGS) {
  const out = path.join(ROOT, PFX[l].slice(1), 'launches', d.slug);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), page(l));
}

if (!PREVIEW) {
  const sm = path.join(ROOT, 'sitemap.xml'), today = new Date().toISOString().slice(0, 10);
  const add = LANGS.map(l => `  <url><loc>${SITE}${PFX[l]}/launches/${d.slug}/</loc><lastmod>${today}</lastmod>${LANGS.map(a => `<xhtml:link rel="alternate" hreflang="${a}" href="${SITE}${PFX[a]}/launches/${d.slug}/"/>`).join('')}</url>`).join('\n');
  fs.writeFileSync(sm, fs.readFileSync(sm, 'utf8').replace('</urlset>', add + '\n</urlset>'));
}

// Links from existing pages (built output only; the source files stay as they are)
function inject(file, key, anchor, html) {
  const p = path.join(ROOT, file), S = `<!--sobha-${key}:s-->`, E = `<!--sobha-${key}:e-->`;
  let h = fs.readFileSync(p, 'utf8');
  const a = h.indexOf(S); if (a >= 0) h = h.slice(0, a) + h.slice(h.indexOf(E) + E.length);
  const i = anchor(h); if (i < 0) throw new Error(`[offers] anchor "${key}" not found in ${file}`);
  fs.writeFileSync(p, h.slice(0, i) + S + html + E + h.slice(i));
}
const after = (h, k, from = 0) => { const i = h.indexOf(k, from); return i < 0 ? -1 : i + k.length; };
for (const l of LANGS) {
  const t = T[l], href = `${PFX[l]}/launches/${d.slug}/`, dir = l === 'en' ? '' : `${l}/`, end = JSON.stringify(d.offerEnd);
  inject(`${dir}index.html`, 'launch', h => { const s = h.indexOf('id="launches"'); return s < 0 ? -1 : after(h, '</style>', s); },
    `<style>${BCSS}</style><div class="lc-wrap" style="margin-bottom:48px"><div id="sobha-on"${ENDED ? ' hidden' : ''}>${banner(l, href, 'h3')}</div><p id="sobha-off" class="lc-sub" style="margin:0"${ENDED ? '' : ' hidden'}><a class="lc-go" href="${href}">${t.homeEv}</a></p></div><script>if(Date.now()>Date.parse(${end})){document.getElementById('sobha-on').remove();document.getElementById('sobha-off').hidden=false}</script>`);
  inject(`${dir}index.html`, 'calc', h => after(h, '<div id="paycalc"></div>'), `<p class="pcx-lead" style="margin-top:18px"><a href="${href}" style="color:#fff">${t.calcL}</a></p>`);
  inject(`${dir}areas/meydan/index.html`, 'meydan', h => h.lastIndexOf('<section><div class="w"><div class="cta">'),
    `<section><div class="w"><h2>${t.meyL}</h2><p class="lead">${t.meyP}</p><a class="btn b2" href="${href}">${t.meyB}</a></div></section>`);
}
console.log(`[offers] ${d.slug}: en, fa ${PREVIEW ? '(PREVIEW, noindex, form sends nothing)' : 'published'}${ENDED ? ', offer ended' : ''}`);
