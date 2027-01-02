// 20/80 offer page (English + Farsi):  /launches/20-80-offer/  and  /fa/launches/20-80-offer/
// Runs LAST in the Netlify build. Also adds the sitemap entries and the links from the home page (Launches, Calculator).
// General page: it names no developer, project, unit or price. Do not add them without an advertising permit number and QR.
// After offerEnd (Dubai time) the dated banner and the DLD-fee wording disappear by themselves; the page and its form stay.
// Deploy previews get a "Preview" bar, noindex and a form that sends nothing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://dxbpropertyexpert.com';
const WA = 'https://wa.me/971542347774';
const LANGS = ['en', 'fa'];
const PFX = { en: '', fa: '/fa' };
const d = { slug: '20-80-offer', leadSource: 'launch-20-80-offer', offerEnd: '2026-12-29T23:59:59+04:00' };
// Offer ended 29 Dec 2026 and was not extended (AmirReza, 2 Jan 2027): no page, no links, no boxes are built.
// Old links to the page are redirected in netlify.toml. For a new offer: update the texts and offerEnd, then set ACTIVE to true.
const ACTIVE = false;
if (!ACTIVE) { console.log(`[offers] ${d.slug}: off, nothing built`); process.exit(0); }
const PREVIEW = ['deploy-preview', 'branch-deploy'].includes(process.env.CONTEXT) || process.env.OFFERS_PREVIEW === '1';

const areas = fs.readFileSync(path.join(ROOT, 'scripts', 'build-areas.mjs'), 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1];
const formCss = fs.readFileSync(path.join(ROOT, 'scripts', 'build-launches.mjs'), 'utf8').match(/form\.f\{[\s\S]*?(?=\.ph img)/)[0];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fa = s => String(s).replace(/\d/g, c => '۰۱۲۳۴۵۶۷۸۹'[c]);
const ENDED = Date.now() > Date.parse(d.offerEnd);

const T = {
  en: {
    title: '20/80 Payment Plan Homes in Dubai: Pay 80% on Handover',
    desc: 'Buy a home in Dubai with a 20/80 plan: 20% at the start, no instalments until handover, then 80%. See an example and ask which homes are available.',
    brand: 'AmirReza Hemmatian', tag: 'Dubai Real Estate Expert · DXB Property Expert', consult: 'Free consultation', home: 'Home', launches: 'Launches',
    h1on: '20/80 offer · homes in Dubai', h1off: 'Homes in Dubai with a 20/80 payment plan',
    inon: 'Pay 20% now. Pay nothing more until your home is ready, about three to four years depending on the home. Pay the other 80% on handover. On selected homes, the 4% DLD registration fee is covered for you.',
    inoff: 'Pay 20% at the start and 80% when your home is handed over. Tell AmirReza what you are looking for and he will send you the homes and terms available today.',
    until: 'Until', day: '29 DEC', wd: 'Tuesday · 2026', c1: 'now', c0: 'until handover', c0b: 'about 3–4 years', c2: 'on handover', c3: 'DLD fee covered', c3b: 'on selected homes',
    cta: 'See the terms & register', wa: 'Ask on WhatsApp', fine: 'For selected homes, while available. AmirReza sends you the project, the unit price, the handover date and the written terms before you pay anything.',
    payH: 'How you pay', steps: [
      ['20%', 'Now', 'This is your first payment, made with your sale contract. Need two or three months to complete it? Ask, and AmirReza will request it for you.'],
      ['0%', 'Until handover', 'No instalments while your home is being built. That is about three to four years, depending on the home.'],
      ['80%', 'On handover', 'You pay the rest when the home is ready, in cash or with a mortgage if a bank approves you.']],
    prH: 'What that looks like', prL: 'An example for a home of AED 2,000,000. It is not the price of a particular home.',
    rows: [['Now', 'AED 400,000'], ['Until handover', 'AED 0'], ['On handover', 'AED 1,600,000']], fee: ['4% DLD fee, covered on selected homes', 'Up to AED 80,000 saved'],
    calc: 'Try your own numbers in the calculator', guide: 'Read the full 20/80 guide',
    whyH: 'Why buyers choose it', why: ['Your money stays free while the home is being built', 'You have years to prepare the 80%', 'A home worth AED 2 million or more can make you eligible to apply for the Golden Visa', 'Before you sign, know where the 80% will come from'],
    faqH: 'Before you book', faq: [
      ['Which homes have this offer?', 'Selected apartments and villas in Dubai. Availability changes daily, so AmirReza checks it for you and sends the options that fit your budget.'],
      ['Is the 4% DLD fee always covered?', 'No. It is covered on selected homes, and your written offer says so. On other homes you pay the share set in your contract.', 1],
      ['Do I get a title deed straight away?', 'First your purchase is registered in Oqood, the Dubai Land Department’s off-plan register. The final title deed is issued after the home is completed and paid for.'],
      ['Can I sell before handover?', 'It depends on the developer’s rules and your contract. AmirReza sends you the resale clause before you sign.'],
      ['Will I get a Golden Visa?', 'Property worth AED 2 million or more can make you eligible to apply. The authorities decide on each application, which includes a medical test and being inside the UAE. Buying does not guarantee a visa.'],
      ['Does this form reserve a home?', 'No. It sends your request to AmirReza. No payment is taken on this site.']],
    fH: 'Get the current 20/80 options', fL: 'Why leave your details? So AmirReza can call you within the next day or two, before these homes sell out. He will give you the terms for 1, 2 and 3-bedroom apartments and for 4 and 5-bedroom townhouses and villas.',
    why1: 'Leave your details and AmirReza will call you with the apartments, townhouses and villas available now, before they sell out.', get: 'Get the current options',
    name: 'Full name', phone: 'WhatsApp number with country code', email: 'Email', opt: '(optional)', prop: 'Type of home', budget: 'Budget', goal: 'Goal', choose: 'Choose…',
    props: ['1-bedroom apartment', '2-bedroom apartment', '3-bedroom apartment', '4-bedroom townhouse or villa', '5-bedroom townhouse or villa', 'Not sure yet'],
    budgets: ['Up to AED 2M', 'AED 2M – 3M', 'AED 3M – 5M', 'AED 5M – 8M', 'Above AED 8M'], goals: ['To live in', 'Rental income', 'Long-term investment', 'Residency (Golden Visa)'],
    cons: 'I agree that AmirReza may contact me on WhatsApp, by phone or by email about this request.', mkt: 'Also send me occasional news about Dubai property.',
    send: 'Send my request', sending: 'Sending…', req: 'Please fill in this field.', badP: 'Start with + and your country code, for example +971 50 000 0000.', badE: 'Please check this email address.', reqC: 'Please tick this box so AmirReza can reply.',
    okH: 'Thank you. Your request is with AmirReza.', okP: 'He will call you or message you on WhatsApp within the next day or two.', noH: 'The form could not be sent', noP: 'Please message AmirReza on WhatsApp: ', dry: 'Preview only: the form works, and nothing was sent.',
    src: 'Sources', srcT: 'Golden Visa and registration rules: Dubai Land Department, dubailand.gov.ae.',
    prev: 'PREVIEW · not published', foot: '© 2026 AmirReza Hemmatian · DXB Property Expert',
    homeEv: 'Homes in Dubai with a 20/80 payment plan →', calcL: 'Pay 20% now and 80% on handover: see the 20/80 offer →',
  },
  fa: {
    title: 'آفر ۲۰/۸۰ خرید خانه در دبی: ۸۰٪ را هنگام تحویل بپردازید',
    desc: 'خرید خانه در دبی با طرح ۲۰/۸۰: ۲۰٪ در شروع، بدون قسط تا زمان تحویل و ۸۰٪ هنگام تحویل. یک مثال ببینید و واحدهای موجود امروز را بپرسید.',
    brand: 'امیررضا همتیان', tag: 'مشاور املاک دبی · DXB Property Expert', consult: 'مشاوره‌ی رایگان', home: 'خانه', launches: 'پروژه‌های جدید',
    h1on: 'آفر ۲۰/۸۰ · خرید خانه در دبی', h1off: 'خرید خانه در دبی با طرح پرداخت ۲۰/۸۰',
    inon: '۲۰٪ را الان بدهید. تا آماده شدن خانه، حدود سه تا چهار سال بسته به واحد، هیچ قسطی نپردازید. ۸۰٪ را هنگام تحویل بدهید. در واحدهای منتخب، ۴٪ هزینه‌ی ثبت سند در DLD هم برایتان پوشش داده می‌شود.',
    inoff: '۲۰٪ را در شروع و ۸۰٪ را هنگام تحویل خانه می‌پردازید. به امیررضا بگویید دنبال چه هستید تا واحدها و شرایط امروز را برایتان بفرستد.',
    until: 'تا', day: '۲۹ دسامبر', wd: 'سه‌شنبه · ۲۰۲۶', c1: 'الان', c0: 'تا زمان تحویل', c0b: 'حدود ۳ تا ۴ سال', c2: 'هنگام تحویل', c3: 'تخفیف هزینه‌ی سند', c3b: 'در واحدهای منتخب',
    cta: 'مشاهده شرایط و ثبت درخواست', wa: 'سؤال در واتساپ', fine: 'برای واحدهای منتخب و تا وقتی موجود باشند. پیش از هر پرداختی، امیررضا نام پروژه، قیمت واحد، تاریخ تحویل و شرایط کتبی را برایتان می‌فرستد.',
    payH: 'چطور پرداخت می‌کنید', steps: [
      ['۲۰٪', 'الان', 'این پرداخت اول شماست و همراه قرارداد خرید انجام می‌شود. دو یا سه ماه فرصت لازم دارید؟ بگویید تا امیررضا برایتان درخواست بدهد.'],
      ['۰٪', 'تا زمان تحویل', 'در دوران ساخت هیچ قسطی ندارید. این دوره بسته به واحد حدود سه تا چهار سال است.'],
      ['۸۰٪', 'هنگام تحویل', 'بقیه را وقتی خانه آماده شد می‌پردازید؛ نقدی، یا با وام اگر بانک تأیید کند.']],
    prH: 'با یک مثال', prL: 'مثال برای یک خانه‌ی ۲ میلیون درهمی. این قیمت واحد خاصی نیست.',
    rows: [['الان', '۴۰۰٬۰۰۰ درهم'], ['تا زمان تحویل', '۰ درهم'], ['هنگام تحویل', '۱٬۶۰۰٬۰۰۰ درهم']], fee: ['۴٪ هزینه‌ی ثبت سند، با پوشش در واحدهای منتخب', 'تا ۸۰٬۰۰۰ درهم صرفه‌جویی'],
    calc: 'اعداد خودتان را در ماشین‌حساب امتحان کنید', guide: 'راهنمای کامل طرح ۲۰/۸۰',
    whyH: 'چرا خریدارها این طرح را انتخاب می‌کنند', why: ['در دوران ساخت، پولتان آزاد می‌ماند', 'برای آماده کردن ۸۰٪ چند سال وقت دارید', 'خانه‌ی ۲ میلیون درهمی یا بیشتر می‌تواند شما را واجد شرایط درخواست گلدن ویزا کند', 'پیش از امضا بدانید ۸۰٪ را از کجا می‌پردازید'],
    faqH: 'پیش از رزرو', faq: [
      ['این آفر برای کدام خانه‌هاست؟', 'آپارتمان‌ها و ویلاهای منتخب در دبی. موجودی هر روز عوض می‌شود؛ امیررضا آن را بررسی می‌کند و گزینه‌های مناسب بودجه‌ی شما را می‌فرستد.'],
      ['۴٪ هزینه‌ی سند همیشه پوشش داده می‌شود؟', 'نه. فقط در واحدهای منتخب، و در پیشنهاد کتبی شما نوشته می‌شود. در بقیه‌ی واحدها سهمی را که در قرارداد آمده می‌پردازید.', 1],
      ['سند را همان اول می‌گیرم؟', 'اول خرید شما در Oqood، سامانه‌ی پیش‌فروش اداره‌ی زمین دبی، ثبت می‌شود. سند نهایی پس از تکمیل ساخت و تسویه صادر می‌شود.'],
      ['می‌توانم پیش از تحویل بفروشم؟', 'بستگی به قوانین سازنده و قرارداد شما دارد. امیررضا بند فروش مجدد را پیش از امضا برایتان می‌فرستد.'],
      ['گلدن ویزا می‌گیرم؟', 'ملک ۲ میلیون درهمی یا بیشتر می‌تواند شما را واجد شرایط درخواست کند. تصمیم با مراجع رسمی است و آزمایش پزشکی و حضور در امارات لازم است. خرید ملک ویزا را تضمین نمی‌کند.'],
      ['با این فرم خانه رزرو می‌شود؟', 'نه. این فرم درخواست شما را به امیررضا می‌رساند. در این سایت پولی دریافت نمی‌شود.']],
    fH: 'دریافت گزینه‌های امروز ۲۰/۸۰', fL: 'چرا مشخصاتتان را بنویسید؟ تا امیررضا در یکی دو روز آینده، پیش از تمام شدن این واحدها، با شما تماس بگیرد. او شرایط آپارتمان‌های یک، دو و سه‌خوابه و تاون‌هاوس‌ها و ویلاهای چهار و پنج‌خوابه را برایتان توضیح می‌دهد.',
    why1: 'مشخصاتتان را بنویسید تا امیررضا پیش از تمام شدن واحدها تماس بگیرد و آپارتمان‌ها، تاون‌هاوس‌ها و ویلاهای موجود را معرفی کند.', get: 'دریافت گزینه‌های امروز',
    name: 'نام و نام خانوادگی', phone: 'شماره‌ی واتساپ با کد کشور', email: 'ایمیل', opt: '(اختیاری)', prop: 'نوع خانه', budget: 'بودجه', goal: 'هدف', choose: 'انتخاب کنید…',
    props: ['آپارتمان یک‌خوابه', 'آپارتمان دوخوابه', 'آپارتمان سه‌خوابه', 'تاون‌هاوس یا ویلای چهارخوابه', 'تاون‌هاوس یا ویلای پنج‌خوابه', 'هنوز مطمئن نیستم'],
    budgets: ['تا ۲ میلیون درهم', '۲ تا ۳ میلیون درهم', '۳ تا ۵ میلیون درهم', '۵ تا ۸ میلیون درهم', 'بیش از ۸ میلیون درهم'], goals: ['سکونت', 'درآمد اجاره', 'سرمایه‌گذاری بلندمدت', 'اقامت (گلدن ویزا)'],
    cons: 'موافقم امیررضا درباره‌ی همین درخواست در واتساپ، تلفنی یا با ایمیل با من تماس بگیرد.', mkt: 'گاهی اخبار املاک دبی را هم برایم بفرستید.',
    send: 'ارسال درخواست', sending: 'در حال ارسال…', req: 'لطفاً این قسمت را پر کنید.', badP: 'شماره را با + و کد کشور بنویسید؛ مثلاً ‎+98 912 000 0000', badE: 'لطفاً ایمیل را بررسی کنید.', reqC: 'برای اینکه امیررضا بتواند پاسخ دهد، این گزینه را تیک بزنید.',
    okH: 'ممنون. درخواست شما به امیررضا رسید.', okP: 'در یکی دو روز آینده تلفنی یا در واتساپ با شما تماس می‌گیرد.', noH: 'فرم ارسال نشد', noP: 'لطفاً در واتساپ به امیررضا پیام دهید: ', dry: 'فقط پیش‌نمایش: فرم درست کار می‌کند و چیزی ارسال نشد.',
    src: 'منابع', srcT: 'گلدن ویزا و قوانین ثبت: اداره‌ی زمین دبی، dubailand.gov.ae.',
    prev: 'پیش‌نمایش · منتشر نشده', foot: '© ۲۰۲۶ امیررضا همتیان · DXB Property Expert',
    homeEv: 'خرید خانه در دبی با طرح ۲۰/۸۰ ←', calcL: '۲۰٪ الان، ۸۰٪ هنگام تحویل: آفر ۲۰/۸۰ را ببینید ←',
  },
};
const EN = { prop: T.en.props, budget: T.en.budgets, goal: T.en.goals };

// dated banner, shared by the page and the home-page Launches section
const BCSS = `.sb{display:grid;grid-template-columns:minmax(0,1fr) minmax(230px,30%);border:1px solid rgba(255,255,255,.22);background:#000;color:#fff;text-decoration:none;font-family:Inter,Vazirmatn,Tahoma,sans-serif}
.sb-l{padding:clamp(22px,4vw,44px)}.sb-k{font-size:15px;font-weight:400;margin:0 0 10px;color:rgba(255,255,255,.8)}
.sb-n{font-size:clamp(72px,13vw,156px);line-height:.95;font-weight:300;letter-spacing:-.045em;direction:ltr;unicode-bidi:isolate;display:inline-block;margin:0}
.sb-t{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:clamp(20px,3vw,34px);border-top:1px solid rgba(255,255,255,.28)}
.sb-t div{padding:14px 12px 0 0}html[dir=rtl] .sb-t div,.sb[dir=rtl] .sb-t div{padding:14px 0 0 12px}
.sb-t b{display:block;font-size:clamp(22px,2.6vw,30px);font-weight:500;line-height:1.3}.sb-t span{display:block;font-size:14px;line-height:1.6;color:rgba(255,255,255,.82)}
.sb-r{background:#fff;color:#000;padding:clamp(22px,3vw,34px);display:flex;flex-direction:column;justify-content:center}
.sb-r span{font-size:15px}.sb-r strong{white-space:nowrap;font-size:clamp(44px,4.6vw,58px);line-height:1.08;font-weight:600;letter-spacing:-.03em;margin:2px 0 6px}.sb-r .fa{letter-spacing:0;font-size:clamp(34px,3.4vw,44px);line-height:1.4}
.sb-go{display:inline-block;margin-top:22px;background:#000;color:#fff;font-size:14.5px;font-weight:500;line-height:1.5;padding:12px 18px;text-align:center}
@media(max-width:760px){.sb{grid-template-columns:1fr}.sb-t{grid-template-columns:1fr 1fr}.sb-go{margin-top:14px}}`;
function banner(l, href, tag) {
  const t = T[l];
  return `<a class="sb" dir="${l === 'fa' ? 'rtl' : 'ltr'}" href="${href}"><div class="sb-l"><${tag} class="sb-k">${t.h1on}</${tag}><p class="sb-n">${l === 'fa' ? '۲۰/۸۰' : '20/80'}</p><div class="sb-t"><div><b>${l === 'fa' ? '۲۰٪' : '20%'}</b><span>${t.c1}</span></div><div><b>${l === 'fa' ? '۰٪' : '0%'}</b><span>${t.c0}<br>${t.c0b}</span></div><div><b>${l === 'fa' ? '۸۰٪' : '80%'}</b><span>${t.c2}</span></div><div><b>${l === 'fa' ? '۴٪' : '4%'}</b><span>${t.c3}<br>${t.c3b}</span></div></div></div><div class="sb-r"><span>${t.until}</span><strong${l === 'fa' ? ' class="fa"' : ''}>${t.day}</strong><span>${t.wd}</span><span class="sb-go">${t.cta}</span></div></a>`;
}

const EXTRA = `${BCSS}
.on,.off{display:none}html[data-offer=on] .on{display:revert}html[data-offer=off] .off{display:revert}html[data-offer=off] .btn.off{display:inline-flex}
.pv{background:#fff;color:#000;text-align:center;font-size:13px;font-weight:500;padding:8px 16px}
.top{padding:28px 0 34px}.top h1{font-size:clamp(28px,3.6vw,42px);font-weight:400;line-height:1.3;margin:26px 0 12px;text-wrap:balance}.top .in{color:var(--ink2);max-width:680px;margin:0 0 20px}
.b1.w1{background:#fff;color:#000}
.stp{display:grid;gap:0;border-top:1px solid rgba(255,255,255,.4);margin-top:26px}.stp>div{padding:16px 20px 0 0;border-inline-start:1px solid var(--line);padding-inline-start:16px}.stp b{font-size:34px;font-weight:300;line-height:1.2;display:block}.stp h3{font-size:15.5px;font-weight:500;margin:4px 0 6px}.stp p{margin:0;font-size:14.5px;color:var(--ink2);max-width:46ch}
.stp{grid-template-columns:repeat(3,minmax(0,1fr))}
.pt{width:100%;max-width:720px;border-collapse:collapse;font-variant-numeric:tabular-nums}.pt td{border-top:1px solid var(--line);padding:14px 0;font-size:16px}.pt .p{font-weight:500;text-align:end;white-space:nowrap;padding-inline-start:16px}.pt .fee td{color:var(--g2)}
.lk{display:flex;gap:10px 26px;flex-wrap:wrap;margin-top:18px;font-size:14.5px}.lk a{color:var(--ink)}
.ft{display:grid;grid-template-columns:1fr 1fr;gap:34px}.ft h3{font-size:16px;font-weight:500;margin:0 0 8px}.ft ul{margin:0;padding-inline-start:18px;color:var(--ink2)}.ft li{margin:4px 0}
.ft.one{grid-template-columns:1fr}.ft.one li{font-size:16px;margin:8px 0}
.f button{background:#fff;color:#000;font-weight:500}.f .full .err{margin-inline-start:30px}
@media(max-width:760px){.stp{grid-template-columns:1fr;border-top:0}.stp>div{border-inline-start:0;border-top:1px solid rgba(255,255,255,.3);padding:14px 0 18px}.ft{grid-template-columns:1fr}}
`;

function page(l) {
  const t = T[l], url = `${SITE}${PFX[l]}/launches/${d.slug}/`;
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
  <p class="in"><b style="font-weight:500;color:var(--ink)">${t.why1}</b></p>
  <div class="btns"><a class="btn b1 w1" href="#interest">${t.get}</a><a class="btn b2" href="${WA}">${t.wa}</a></div>
  <p class="note on">${t.fine}</p>
</div></header>
<section><div class="w"><h2>${t.payH}</h2><div class="stp">${t.steps.map(([p, h, x]) => `<div><b>${p}</b><h3>${h}</h3><p>${x}</p></div>`).join('')}</div></div></section>
<section><div class="w"><h2>${t.prH}</h2><p class="lead">${t.prL}</p>
  <table class="pt"><tbody>${t.rows.map(([a, b]) => `<tr><td>${a}</td><td class="p">${b}</td></tr>`).join('')}</tbody><tbody class="on fee"><tr><td>${t.fee[0]}</td><td class="p">${t.fee[1]}</td></tr></tbody></table>
  <div class="lk"><a href="${PFX[l]}/#calc">${t.calc}</a><a href="${PFX[l]}/guides/20-80-payment-plan-dubai/">${t.guide}</a></div></div></section>
<section><div class="w"><h2>${t.whyH}</h2><div class="ft one"><ul>${t.why.map(x => `<li>${x}</li>`).join('')}</ul></div></div></section>
<section id="interest"><div class="w"><h2>${t.fH}</h2><p class="lead">${t.fL}</p>
  <form class="f" id="f" novalidate>
    ${field('name', t.name, '<input type="text" id="name" autocomplete="name" required maxlength="100" aria-describedby="name-e">')}
    ${field('phone', t.phone, '<input type="tel" id="phone" autocomplete="tel" inputmode="tel" required maxlength="25" dir="ltr" placeholder="+971 …" aria-describedby="phone-e">')}
    ${field('email', t.email, '<input type="email" id="email" autocomplete="email" maxlength="150" dir="ltr" aria-describedby="email-e">', 1)}
    ${field('prop', t.prop, select('prop', t.props))}
    ${field('budget', t.budget, select('budget', t.budgets))}
    ${field('goal', t.goal, select('goal', t.goals))}
    <div class="full"><label class="chk" for="cons"><input type="checkbox" id="cons" required aria-describedby="cons-e"><span>${t.cons}</span></label><div class="err" id="cons-e"></div></div>
    <label class="chk full" for="mkt"><input type="checkbox" id="mkt"><span>${t.mkt} <i>${t.opt}</i></span></label>
    <button type="submit">${t.send}</button>
  </form><div class="ok" id="ok" hidden role="status"></div></div></section>
<section><div class="w"><h2>${t.faqH}</h2>${t.faq.map(([q, a, o], i) => `<details${o ? ' class="on"' : ''}${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}
  <p class="note">${t.src}: ${t.srcT}</p></div></section>
<footer><div class="w">${t.foot} · <a href="${PFX[l]}/">dxbpropertyexpert.com</a></div></footer>
<script>
{
  const U = ${JSON.stringify(Object.fromEntries(['req', 'badP', 'badE', 'reqC', 'send', 'sending', 'okH', 'okP', 'noH', 'noP', 'dry'].map(k => [k, t[k]])))}, EN = ${JSON.stringify(EN)}, DRY = ${PREVIEW}, WA = ${JSON.stringify(WA)};
  const $ = id => document.getElementById(id), f = $('f'), ok = $('ok');
  const lat = s => s.replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632);
  // campaign source from the link (utm_source=instagram|whatsapp|telegram|linkedin …), kept for this visit
  const utm = (() => { const q = new URLSearchParams(location.search), o = {}; for (const k of ['source', 'medium', 'campaign']) { const v = (q.get('utm_' + k) || '').replace(/[^\\w.-]/g, '').slice(0, 40); if (v) o[k] = v; }
    try { if (o.source) sessionStorage.setItem('offer_utm', JSON.stringify(o)); else return JSON.parse(sessionStorage.getItem('offer_utm') || '{}'); } catch (e) {} return o; })();
  document.querySelectorAll('.lg a').forEach(a => { if (location.search) a.href += location.search; });
  const box = (h, p, link) => { ok.innerHTML = ''; const b = document.createElement('b'), q = document.createElement('p'); b.textContent = h; q.textContent = p; if (link) { const a = document.createElement('a'); a.href = WA; a.dir = 'ltr'; a.textContent = '+971 54 234 7774'; q.append(a); } ok.append(b, q); ok.hidden = false; };
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    let first = null; const phone = lat($('phone').value).replace(/[\\s().-]/g, '').replace(/^00/, '+'), email = $('email').value.trim();
    const bad = { phone: !$('phone').value.trim() ? U.req : /^\\+[1-9]\\d{7,14}$/.test(phone) ? '' : U.badP, email: !email || /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email) ? '' : U.badE, cons: $('cons').checked ? '' : U.reqC };
    for (const id of ['name', 'phone', 'email', 'prop', 'budget', 'goal', 'cons']) { const m = id in bad ? bad[id] : $(id).value.trim() ? '' : U.req; $(id + '-e').textContent = m; $(id).setAttribute('aria-invalid', m ? 'true' : 'false'); if (m && !first) first = $(id); }
    if (first) return first.focus();
    const offer = document.documentElement.dataset.offer === 'on';
    const goal = ['20/80 ' + (offer ? 'offer (until 29 Dec)' : 'page'), EN.prop[$('prop').value], 'Goal: ' + EN.goal[$('goal').value], 'Page: ${l.toUpperCase()}', 'Contact consent: yes', 'Marketing emails: ' + ($('mkt').checked ? 'yes' : 'no'), 'From: ' + ([utm.source, utm.medium, utm.campaign].filter(Boolean).join(' / ') || 'direct')].join(' · ');
    // marketingConsent stays false: no list, no automatic email. The visitor's choice travels in the text above.
    const body = { name: $('name').value.trim(), phone, email, budget: EN.budget[$('budget').value], goal, role: 'buyer', source: ${JSON.stringify(d.leadSource)}, marketingConsent: false };
    if (DRY) { window.__lead = body; f.hidden = true; return box(U.okH, U.dry); }
    if (email && window.dxbVerifyEmail && !(await window.dxbVerifyEmail(email))) return;
    const btn = f.querySelector('button'); btn.disabled = true; btn.textContent = U.sending;
    try { const r = await fetch('/.netlify/functions/submit-lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw 0; f.reset(); f.hidden = true; box(U.okH, U.okP); try { if (window.fbq) fbq('track', 'Lead', { content_name: '20-80 offer' }); } catch (e) {} }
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
  const p = path.join(ROOT, file), S = `<!--offer2080-${key}:s-->`, E = `<!--offer2080-${key}:e-->`;
  let h = fs.readFileSync(p, 'utf8');
  const a = h.indexOf(S); if (a >= 0) h = h.slice(0, a) + h.slice(h.indexOf(E) + E.length);
  const i = anchor(h); if (i < 0) throw new Error(`[offers] anchor "${key}" not found in ${file}`);
  fs.writeFileSync(p, h.slice(0, i) + S + html + E + h.slice(i));
}
const after = (h, k, from = 0) => { const i = h.indexOf(k, from); return i < 0 ? -1 : i + k.length; };
for (const l of LANGS) {
  const t = T[l], href = `${PFX[l]}/launches/${d.slug}/`, dir = l === 'en' ? '' : `${l}/`, end = JSON.stringify(d.offerEnd);
  inject(`${dir}index.html`, 'launch', h => { const s = h.indexOf('id="launches"'); return s < 0 ? -1 : after(h, '</style>', s); },
    `<style>${BCSS}</style><div class="lc-wrap" style="margin-bottom:48px">${ENDED ? '' : `<div id="offer2080-on">${banner(l, href, 'h3')}</div>`}<p id="offer2080-off" class="lc-sub" style="margin:0"${ENDED ? '' : ' hidden'}><a class="lc-go" href="${href}">${t.homeEv}</a></p></div>${ENDED ? '' : `<script>if(Date.now()>Date.parse(${end})){document.getElementById('offer2080-on').remove();document.getElementById('offer2080-off').hidden=false}</script>`}`);
  inject(`${dir}index.html`, 'calc', h => after(h, '<div id="paycalc"></div>'), `<p class="pcx-lead" style="margin-top:18px"><a href="${href}" style="color:#fff">${t.calcL}</a></p>`);
}
// Small 20/80 box on the most visited guide and area pages (EN + FA only: the offer page has no Arabic version).
// Before offerEnd it shows the dated offer; after it, a plain link to the same page (switched in the browser too).
const BOX = {
  en: { kOn: '20/80 offer · until 29 Dec', kOff: '20/80 payment plan', t: 'Pay 20% now, nothing until handover, 80% on handover.', aOn: 'See the offer →', aOff: 'See homes with a 20/80 plan →' },
  fa: { kOn: 'آفر ۲۰/۸۰ · تا ۲۹ دسامبر', kOff: 'طرح پرداخت ۲۰/۸۰', t: '۲۰٪ الان، تا تحویل هیچ قسطی نیست، ۸۰٪ هنگام تحویل.', aOn: 'دیدن آفر ←', aOff: 'دیدن خانه‌های با طرح ۲۰/۸۰ ←' },
};
const BOXCSS = '.ob{display:flex;align-items:center;gap:14px 22px;flex-wrap:wrap;border:1px solid rgba(255,255,255,.28);background:#000;color:#fff;text-decoration:none;padding:14px 18px;margin:18px 0 22px;max-width:680px}.ob:hover{border-color:#fff}.ob,.ob .t,.ob .a{color:#fff!important;text-decoration:none!important}.ob .k{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.7)!important;flex-basis:100%}html[lang=fa] .ob .k{letter-spacing:0;font-size:12.5px}.ob .t{flex:1;min-width:220px;font-size:15px;line-height:1.6}.ob .a{font-weight:600;white-space:nowrap;border-bottom:1px solid #fff}';
const BOX_PAGES = [
  ['guides/property-investor-residence', 'toc'], ['guides/buying-off-plan-dubai', 'toc'], ['guides/dubai-property-purchase-costs', 'toc'],
  ['areas/jvc', 'btns'], ['areas/dubai-south', 'btns'], ['areas/dubai-hills-estate', 'btns'],
];
for (const l of LANGS) {
  const b = BOX[l], href = `${PFX[l]}/launches/${d.slug}/`, dir = l === 'en' ? '' : `${l}/`, end = JSON.stringify(d.offerEnd);
  const html = `<style>${BOXCSS}</style><a class="ob" href="${href}" data-offer-box><span class="k">${ENDED ? b.kOff : b.kOn}</span><span class="t">${b.t}</span><span class="a">${ENDED ? b.aOff : b.aOn}</span></a>`
    + (ENDED ? '' : `<script>if(Date.now()>Date.parse(${end})){var o=document.querySelector('[data-offer-box]');o.querySelector('.k').textContent=${JSON.stringify(b.kOff)};o.querySelector('.a').textContent=${JSON.stringify(b.aOff)}}</script>`);
  for (const [pg, cls] of BOX_PAGES) {
    const f = `${dir}${pg}/index.html`;
    if (!fs.existsSync(path.join(ROOT, f))) { console.warn(`[offers] box skipped, missing ${f}`); continue; }
    inject(f, 'box', h => { const i = h.indexOf(`<div class="${cls}">`); return i; }, html);
  }
}
console.log(`[offers] ${d.slug}: en, fa ${PREVIEW ? '(PREVIEW, noindex, form sends nothing)' : 'published'}${ENDED ? ', offer ended' : ''}`);
