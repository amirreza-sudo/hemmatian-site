/* Payment calculator — dxbpropertyexpert.com (#calc)
 * Two modes: Quick estimate and Exact developer schedule.
 * The engine (PayCalc.compute / PayCalc.quickItems) is pure and is tested in scripts/test-paycalc.mjs.
 * Money is handled in fils (1/100 AED) as integers; nothing is prorated or "fixed" silently:
 * a schedule that does not add up to 100% is reported as unallocated (or over-allocated) balance.
 * Nothing on this calculator is sent anywhere.
 */
(function (root) {
  'use strict';

  /* ---------------- dates: months as integers (year*12 + month-1) ---------------- */
  function parseMonth(s) {
    if (s == null) return null;
    var m = String(s).trim().match(/^(\d{4})-(\d{1,2})$/);
    if (!m) return null;
    var y = +m[1], mo = +m[2];
    if (mo < 1 || mo > 12 || y < 2000 || y > 2100) return null;
    return y * 12 + mo - 1;
  }
  function monthStr(n) { var y = Math.floor(n / 12), m = n % 12 + 1; return y + '-' + (m < 10 ? '0' : '') + m; }

  /* when: {t:'m', v:<month int>} | {t:'q', y:2031, q:2} | {t:'tbd'} */
  function sortKey(w) { return w.t === 'm' ? w.v : w.t === 'q' ? w.y * 12 + (w.q - 1) * 3 + 2 : Infinity; }
  function yearOf(w) { return w.t === 'm' ? Math.floor(w.v / 12) : w.t === 'q' ? w.y : null; }

  var toFils = function (aed) { return Math.round(aed * 100); };

  /* ---------------- Quick mode -> items ---------------- */
  // q: {price, bookingPct, bookingDate, handoverPct, handoverDate ('' or 'TBD' allowed),
  //     method:'count'|'even', freq (1,3,6,12), firstDate, instPct, count, lastDate}
  function quickItems(q, msgs) {
    var items = [], warn = msgs.warnings, err = msgs.errors;
    var bd = parseMonth(q.bookingDate);
    if (bd == null) err.push(['badDate', 'booking']);
    items.push({ kind: 'booking', label: '', when: bd == null ? { t: 'tbd' } : { t: 'm', v: bd }, pct: num(q.bookingPct) });
    var freq = +q.freq;
    var first = parseMonth(q.firstDate);
    var count, pct, estimate = false;
    if (q.method === 'even') {
      var last = parseMonth(q.lastDate);
      if (first == null) err.push(['badDate', 'first']);
      if (last == null) err.push(['badDate', 'last']);
      if (first != null && last != null) {
        if (last < first) err.push(['lastBeforeFirst']);
        else if ((last - first) % freq !== 0) err.push(['intervalMismatch', monthStr(first), monthStr(last), freq]);
        else {
          count = (last - first) / freq + 1;
          var rem = 100 - num(q.bookingPct) - num(q.handoverPct);
          if (!(rem > 0)) err.push(['nothingToSpread']);
          else { pct = rem / count; estimate = true; }
        }
      }
    } else {
      count = num(q.count);
      pct = num(q.instPct);
      if (!(count >= 1) || Math.floor(count) !== count || count > 600) { err.push(['badCount']); count = null; }
      if (!(pct > 0)) err.push(['badPct', 'instalment']);
      if (first == null) err.push(['badDate', 'first']);
    }
    if (count && first != null && pct > 0) {
      for (var i = 0; i < count; i++) {
        items.push({ kind: 'inst', label: '', n: i + 1, of: count, when: { t: 'm', v: first + i * freq }, pct: pct, estimate: estimate });
      }
    }
    var hdTxt = String(q.handoverDate || '').trim();
    var hd = parseMonth(hdTxt);
    if (hdTxt && hdTxt.toUpperCase() !== 'TBD' && hd == null) err.push(['badDate', 'handover']);
    var hp = num(q.handoverPct);
    if (hp > 0) items.push({ kind: 'handover', label: '', when: hd == null ? { t: 'tbd' } : { t: 'm', v: hd }, pct: hp });
    else if (String(q.handoverPct == null ? '' : q.handoverPct).trim() !== '' && hp !== 0) err.push(['badPct', 'handover']);
    if (estimate) warn.push(['evenEstimate', round4(pct), count]);
    return items;
  }

  function num(v) { if (v === '' || v == null) return NaN; var n = typeof v === 'number' ? v : parseFloat(String(v).replace(/,/g, '')); return n; }
  function round4(x) { return Math.round(x * 10000) / 10000; }

  /* ---------------- core computation ---------------- */
  // input: {price, items:[{kind,label,when,pct|aed}], fees:{dldPct, dldWhen:'booking'|'none', otherAed, vatPct}, today:<month int>}
  function compute(input, pre) {
    var msgs = pre || { errors: [], warnings: [] };
    var price = num(input.price);
    if (!(price > 0) || !isFinite(price)) { msgs.errors.push(['badPrice']); return { ok: false, errors: msgs.errors, warnings: msgs.warnings }; }
    var priceF = toFils(price);
    var fees = input.fees || {};
    // registration: regPct = total fee for all parties (e.g. Dubai DLD 4%), buyerSharePct = buyer's part of it (Dubai default 100: the buyer pays the full 4%)
    var when = fees.regWhen || fees.dldWhen;
    var vatPct = num(fees.vatPct) || 0, otherOff = when === 'none';
    var regPct = when === 'none' ? 0 : (isNaN(num(fees.regPct != null ? fees.regPct : fees.dldPct)) ? 0 : num(fees.regPct != null ? fees.regPct : fees.dldPct));
    var share = fees.buyerSharePct == null || fees.buyerSharePct === '' ? 100 : num(fees.buyerSharePct);
    var otherF = otherOff ? 0 : toFils(num(fees.otherAed) || 0);
    if (vatPct < 0 || vatPct > 100) msgs.errors.push(['badPct', 'vat']);
    if (regPct < 0 || regPct > 100) msgs.errors.push(['badPct', 'dld']);
    if (!(share >= 0 && share <= 100)) msgs.errors.push(['badPct', 'share']);
    if (otherF < 0) msgs.errors.push(['negative', 'other']);

    var bookings = 0, handovers = 0, hoKey = null, bookKey = null;
    var rows = [];
    input.items.forEach(function (it, idx) {
      var r = { idx: idx, kind: it.kind, label: it.label, n: it.n, of: it.of, when: it.when || { t: 'tbd' }, estimate: !!it.estimate };
      if (it.aed != null && it.aed !== '') {
        var a = num(it.aed);
        if (!(a > 0)) { msgs.errors.push(['badRowValue', idx + 1]); a = 0; }
        r.fils = toFils(a); r.pct = r.fils / priceF * 100; r.byAed = true;
      } else {
        var p = num(it.pct);
        if (!(p > 0) || p > 100) { msgs.errors.push(['badRowValue', idx + 1]); p = 0; }
        r.pct = p; r.exact = priceF * p / 100; r.fils = Math.round(r.exact);
      }
      if (it.kind === 'booking') { bookings++; bookKey = sortKey(r.when); }
      if (it.kind === 'handover') { handovers++; hoKey = sortKey(r.when); }
      rows.push(r);
    });
    if (bookings !== 1) msgs.errors.push(['oneBooking']);
    if (handovers > 1) msgs.errors.push(['oneHandover']);

    // order checks (entered order vs dates) — warn, never reorder silently without saying so
    var dated = rows.filter(function (r) { return r.when.t !== 'tbd'; });
    for (var i = 1; i < dated.length; i++) if (sortKey(dated[i].when) < sortKey(dated[i - 1].when)) { msgs.warnings.push(['outOfOrder', dated[i].idx + 1]); break; }
    rows.forEach(function (r) {
      var k = sortKey(r.when);
      if (bookKey != null && isFinite(bookKey) && isFinite(k) && k < bookKey) msgs.errors.push(['beforeBooking', r.idx + 1]);
      if (hoKey != null && isFinite(hoKey) && isFinite(k) && r.kind !== 'handover' && k > hoKey) { r.postHandover = true; }
    });
    if (input.mode === 'quick' && rows.some(function (r) { return r.postHandover && r.kind === 'inst'; })) msgs.warnings.push(['afterHandover']);
    if (hoKey != null && bookKey != null && isFinite(hoKey) && isFinite(bookKey) && hoKey <= bookKey) msgs.errors.push(['handoverBeforeBooking']);
    if (rows.some(function (r) { return r.when.t === 'tbd'; })) msgs.warnings.push(['hasTbd']);

    // reconciliation
    var schedF = rows.reduce(function (s, r) { return s + r.fils; }, 0);
    var exactSum = rows.reduce(function (s, r) { return s + (r.byAed ? r.fils : r.exact); }, 0);
    var roundingF = Math.round(exactSum) - schedF;            // from rounding % amounts to fils
    var unallocF = priceF - Math.round(exactSum);              // what the schedule does not cover (or over-covers if negative)
    var pctSum = rows.reduce(function (s, r) { return s + r.pct; }, 0);
    if (unallocF > 0) msgs.warnings.push(['unallocated', round4(100 - pctSum), unallocF]);
    if (unallocF < 0) msgs.errors.push(['overAllocated', round4(pctSum), -unallocF]);
    if (roundingF !== 0) msgs.warnings.push(['rounding', roundingF]);

    // fees and VAT, kept apart from principal
    var regTotalF = Math.round(priceF * regPct / 100);
    var dldF = Math.round(regTotalF * (share >= 0 && share <= 100 ? share : 0) / 100);   // buyer's share only
    var feeRow = String(when || '').indexOf('row:') === 0 ? +String(when).slice(4) : null;
    if (feeRow != null && !rows[feeRow]) { msgs.errors.push(['badFeeRow']); feeRow = null; }
    rows.forEach(function (r) {
      r.vat = Math.round(r.fils * vatPct / 100);
      r.fee = 0;
      if (feeRow != null ? r.idx === feeRow : r.kind === 'booking') r.fee = dldF + otherF;
    });

    // timeline: dated rows sorted; TBD rows separate
    var timed = rows.filter(function (r) { return r.when.t !== 'tbd'; }).sort(function (a, b) { return sortKey(a.when) - sortKey(b.when) || a.idx - b.idx; });
    var tbd = rows.filter(function (r) { return r.when.t === 'tbd'; });
    var cum = 0;
    timed.forEach(function (r) { cum += r.fils; r.cum = cum; r.balance = priceF - cum; });

    var yearsMap = {};
    timed.forEach(function (r) {
      var y = yearOf(r.when);
      var Y = yearsMap[y] || (yearsMap[y] = { year: y, principal: 0, fees: 0, vat: 0, count: 0, booking: false, handover: false, post: false });
      Y.principal += r.fils; Y.fees += r.fee; Y.vat += r.vat; Y.count++;
      if (r.kind === 'booking') Y.booking = true;
      if (r.kind === 'handover') Y.handover = true;
      if (r.postHandover) Y.post = true;
    });
    var years = Object.keys(yearsMap).map(Number).sort(function (a, b) { return a - b; }).map(function (y) { return yearsMap[y]; });
    var c2 = 0;
    years.forEach(function (Y) { c2 += Y.principal; Y.cash = Y.principal + Y.fees + Y.vat; Y.paidByEnd = c2; Y.balanceAfter = priceF - c2; });

    var today = input.today;
    var paidToDate = 0, next = null, biggest = null;
    timed.forEach(function (r) {
      if (r.when.t === 'm' && today != null && r.when.v < today) paidToDate += r.fils;
      if (next == null && today != null && sortKey(r.when) >= today) next = r;
    });
    rows.forEach(function (r) { if (!biggest || r.fils > biggest.fils) biggest = r; });

    return {
      ok: msgs.errors.length === 0, errors: msgs.errors, warnings: msgs.warnings,
      priceF: priceF, rows: timed, tbd: tbd, years: years,
      totals: {
        scheduled: schedF, unallocated: unallocF, rounding: roundingF, pctSum: round4(pctSum),
        dld: dldF, regTotal: regTotalF, regBuyer: dldF, other: otherF, vat: rows.reduce(function (s, r) { return s + r.vat; }, 0),
        fees: dldF + otherF, cash: schedF + dldF + otherF + rows.reduce(function (s, r) { return s + r.vat; }, 0),
        tbdPrincipal: tbd.reduce(function (s, r) { return s + r.fils; }, 0), tbdFees: tbd.reduce(function (s, r) { return s + r.fee + r.vat; }, 0)
      },
      paidToDate: paidToDate, next: next, biggest: biggest
    };
  }

  /* ---------------- AED -> USD, EUR and Toman text (also used by the Price Checker) ---------------- */
  // usdRate = USD per 1 AED, tmn = Toman per 1 AED; both come from index.html (AED_USD, AED_TMN)
  // eurUsd = USD per 1 EUR (ECB reference rate); optional
  var FXW = { en: ['B', 'M', 'Toman'], fa: ['میلیارد', 'میلیون', 'تومان'], ar: ['مليار', 'مليون', 'تومان'] };
  function fxText(aed, usdRate, tmn, lang, eurUsd) {
    var w = FXW[lang] || FXW.en, t = aed * tmn, a = Math.abs(t), sp = lang === 'fa' || lang === 'ar' ? ' ' : '';
    var n = function (x, d) { return x.toLocaleString('en-US', { maximumFractionDigits: d }); };
    return {
      aed: 'AED ' + n(Math.round(aed), 0),
      usd: '$' + n(Math.round(aed * usdRate), 0),
      eur: eurUsd > 0 ? '€' + n(Math.round(aed * usdRate / eurUsd), 0) : '',
      toman: (a >= 999.5e6 ? n(t / 1e9, 2) + sp + w[0] + ' ' : a >= 1e6 ? n(t / 1e6, a < 1e7 ? 1 : 0) + sp + w[1] + ' ' : n(Math.round(t), 0) + ' ') + w[2]
    };
  }

  var API = { fxText: fxText, parseMonth: parseMonth, monthStr: monthStr, quickItems: quickItems, compute: compute, sortKey: sortKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.PayCalc = API;

  /* =====================================================================
   *  UI
   * ===================================================================== */
  if (typeof document === 'undefined') return;

  var LANG = (document.documentElement.lang || 'en').slice(0, 2);
  if (['en', 'fa', 'ar'].indexOf(LANG) < 0) LANG = 'en';
  var T = {
    en: {
      quick: 'Quick estimate',
      project: 'Project (optional)', projNone: 'Custom — no project', priceNote: 'Editable estimate', emirate: 'Emirate', eDXB: 'Dubai', eAUH: 'Abu Dhabi', regime: 'Registration system', rDLD: 'DLD — Dubai Land Department', rDARI: 'DARI / ADREC — Abu Dhabi standard', rADGM: 'ADGM — AccessRP (Al Reem); enter the figure yourself', rUnk: 'Not sure — show a standard estimate', pmode: 'Property', mReady: 'Ready / resale', mOff: 'Off-plan', regPct: 'Registration fee, total for all parties (%)', shareL: 'Buyer’s share of that fee (%)', shareHint: 'Change it if your contract or the developer says otherwise', reset: 'Reset to standard', regWhen: 'Buyer’s registration share paid', regTotalC: 'Registration — total, all parties', regBuyerC: 'Your share (buyer)', otherHint: 'Trustee, admin or NOC fees you were quoted. Do not include the registration % here.',
  nDLD: 'Standard Dubai estimate: the buyer pays the full 4% DLD registration fee, off-plan or resale. If your contract splits it differently, change the buyer’s share.', nDARI: 'Standard Abu Dhabi estimate: 2% total on DARI, on the price or valuation, whichever is higher; 1% each by default. The legal range is 1–4%. On off-plan sales the developer states who pays.', nADGM: 'ADGM (AccessRP) follows its own fee schedule, basis and payer. No standard figure is used: enter it from the schedule that applies to your transaction.', nUnk: 'Standard estimate only — the registration system for this property is not confirmed.', needManual: 'Enter the AccessRP registration figure to include it.', exact: 'Exact developer schedule',
      quickHint: 'Enter the plan as the developer described it. Nothing is changed or added for you.',
      exactHint: 'Copy the schedule from the developer’s payment plan or your sale agreement, line by line.',
      price: 'Property price', curL: 'Price currency', cAED: 'AED', cUSD: 'USD', cEUR: 'EUR', sFirst: 'To pay at booking, incl. fees', sEach: 'Each instalment', fxNote: 'Amounts are due in AED. Dollar at 1 USD = {0} AED.{3} Toman at the open-market rate, 1 AED ≈ {1} Toman{2}; it changes, so use it as a guide.', fxDate: ', updated {0}', fxEur: ' Euro at 1 EUR ≈ {0} AED (ECB reference rate, {1}).', bookPct: 'Booking payment (%)', bookDate: 'Booking month', hoPct: 'Handover payment (%)', hoDate: 'Expected handover month', hoDateHint: 'Leave empty if not confirmed',
      method: 'Instalments', mCount: 'I know the % and the number of instalments', mEven: 'Spread the rest evenly between two dates (estimate)',
      freq: 'Every', f1: 'month', f3: '3 months', f6: '6 months', f12: '12 months',
      first: 'First instalment month', instPct: 'Each instalment (%)', count: 'Number of instalments', last: 'Last instalment month',
      fees: 'Fees and VAT (kept apart from the price)', dldPct: 'DLD registration fee (%)', dldWhen: 'DLD fee paid', dldB: 'with the booking payment', dldN: 'leave out', dldRow: 'with line',
      other: 'Other registration / admin fees (AED, estimate)', vat: 'Commercial property: VAT on each payment', vatPct: 'VAT (%)',
      preset: 'Start from a published plan', presetNone: 'Blank schedule', addRow: 'Add a line', remove: 'Remove line',
      colWhen: 'When', colType: 'Date type', colLabel: 'Description', colVal: 'Amount', colKind: 'Type',
      tM: 'Month', tO: 'Months after booking', tQ: 'Quarter', tT: 'To be confirmed',
      kB: 'Booking', kI: 'Instalment', kH: 'Handover', kO: 'Milestone',
      calc: 'Calculate', print: 'Print', csv: 'Download CSV',
      byYear: 'Cash needed by calendar year', year: 'Year', payments: 'Payments', principal: 'Price instalments', feesVat: 'Fees + VAT', cash: 'Total cash', paidBy: 'Paid by year end', balance: 'Contract balance after',
      sched: 'Full schedule', date: 'Due', item: 'Payment', share: 'Share', amount: 'Amount', vatC: 'VAT', feeC: 'Fees', cumC: 'Paid so far', balC: 'Balance',
      tbdH: 'Date to be confirmed', tbdNote: 'These payments have no confirmed date, so they are not placed in a year.',
      sTotal: 'Price', sSched: 'Scheduled in this plan', sUnal: 'Not in this schedule', sFees: 'DLD + other fees', sVat: 'VAT', sCash: 'Total cash incl. fees and VAT',
      sBig: 'Biggest payment', sNext: 'Next payment', sPaid: 'Due before this month (if paid on schedule)',
      booking: 'Booking', handover: 'Handover', inst: 'Instalment', post: 'after handover', est: 'estimate',
      illus: 'Illustrative only — not a developer offer. Check the official payment plan and your sale agreement.',
      e: {
        badPrice: 'Enter a property price above zero.', badDate: 'Enter a valid month ({0}).', badCount: 'The number of instalments must be a whole number from 1.',
        badPct: 'Enter a percentage above 0 ({0}).', lastBeforeFirst: 'The last instalment month is before the first.',
        intervalMismatch: 'From {0} to {1} does not divide into steps of {2} months. Check the dates or the frequency.',
        nothingToSpread: 'Booking and handover already reach 100% or more; there is nothing left to spread.',
        badRowValue: 'Line {0}: enter an amount above zero (and at most 100%).', oneBooking: 'The schedule needs exactly one booking line.', oneHandover: 'Use only one handover line.',
        beforeBooking: 'Line {0} is dated before the booking.', handoverBeforeBooking: 'Handover is dated on or before the booking.',
        overAllocated: 'The schedule adds up to {0}% — AED {1} more than the price. Check the percentages.', negative: 'Amounts cannot be negative ({0}).', badFeeRow: 'The line chosen for the DLD fee no longer exists.'
      },
      w: {
        needManual: 'Enter the AccessRP registration figure to include it.',
        outOfOrder: 'Line {0} is earlier than the line above it. The schedule below is shown in date order.',
        afterHandover: 'Some instalments fall after the handover month. Check the plan; they are marked “after handover”.',
        hasTbd: 'Some payments have no confirmed date. They are counted in the totals but not in any year.',
        unallocated: 'Your schedule covers {0}% less than the price: AED {1} is not in the plan you entered. Nothing was added to cover it.',
        rounding: 'Rounding the percentages to the fil changes the total by AED {0}.',
        evenEstimate: 'Even estimate: {1} instalments of {0}% each. This is a calculation, not the developer’s plan.'
      },
      fields: { booking: 'booking', handover: 'handover', first: 'first instalment', last: 'last instalment', instalment: 'instalment', vat: 'VAT', dld: 'registration fee', share: 'buyer share', other: 'other fees' }
    },
    fa: {
      quick: 'برآورد سریع',
      project: 'پروژه (اختیاری)', projNone: 'دلخواه — بدون پروژه', priceNote: 'برآورد قابل ویرایش', emirate: 'امارت', eDXB: 'دبی', eAUH: 'ابوظبی', regime: 'سامانه‌ی ثبت', rDLD: 'DLD — اداره‌ی اراضی دبی', rDARI: 'DARI / ADREC — استاندارد ابوظبی', rADGM: 'ADGM — AccessRP (الریم)؛ عدد را خودتان وارد کنید', rUnk: 'مطمئن نیستم — برآورد استاندارد نشان بده', pmode: 'نوع ملک', mReady: 'آماده / دست‌دوم', mOff: 'پیش‌فروش', regPct: 'هزینه‌ی ثبت، جمع برای همه‌ی طرفین (٪)', shareL: 'سهم خریدار از این هزینه (٪)', shareHint: 'اگر قرارداد یا سازنده چیز دیگری گفته، تغییرش دهید', reset: 'بازگشت به استاندارد', regWhen: 'زمان پرداخت سهم خریدار از هزینه‌ی ثبت', regTotalC: 'هزینه‌ی ثبت — جمع همه‌ی طرفین', regBuyerC: 'سهم شما (خریدار)', otherHint: 'هزینه‌های دفتر ثبت، اداری یا NOC که به شما اعلام شده. درصد ثبت را اینجا وارد نکنید.',
  nDLD: 'برآورد استاندارد دبی: خریدار کل ۴٪ هزینه‌ی ثبت DLD را می‌پردازد، چه پیش‌فروش و چه دست‌دوم. اگر قرارداد شما تقسیم دیگری دارد، سهم خریدار را تغییر دهید.', nDARI: 'برآورد استاندارد ابوظبی: جمعاً ۲٪ در DARI، بر اساس قیمت یا ارزش‌گذاری، هر کدام بیشتر باشد؛ به‌طور پیش‌فرض ۱٪ برای هر طرف. بازه‌ی قانونی ۱ تا ۴٪ است. در پیش‌فروش، سازنده مشخص می‌کند چه کسی می‌پردازد.', nADGM: 'ADGM (AccessRP) جدول هزینه، مبنا و پرداخت‌کننده‌ی خودش را دارد. هیچ عدد استانداردی استفاده نمی‌شود: عدد را از جدول مربوط به معامله‌ی خودتان وارد کنید.', nUnk: 'فقط برآورد استاندارد — سامانه‌ی ثبت این ملک تأیید نشده است.', needManual: 'برای حساب شدن، عدد ثبت AccessRP را وارد کنید.', exact: 'برنامه‌ی دقیق سازنده',
      quickHint: 'برنامه را همان‌طور که سازنده گفته وارد کنید. چیزی برایتان تغییر یا اضافه نمی‌شود.',
      exactHint: 'برنامه را خط به خط از طرح پرداخت سازنده یا قرارداد خریدتان وارد کنید.',
      price: 'قیمت ملک', curL: 'واحد قیمت', cAED: 'درهم', cUSD: 'دلار', cEUR: 'یورو', sFirst: 'پرداخت اول هنگام رزرو، با هزینه‌ها', sEach: 'مبلغ هر قسط', fxNote: 'مبلغ قرارداد به درهم است. دلار: هر ۱ دلار = {0} درهم.{3} تومان با نرخ بازار آزاد: هر درهم ≈ {1} تومان{2}؛ این نرخ تغییر می‌کند، پس معادل تومانی تقریبی است.', fxDate: '، به‌روزرسانی {0}', fxEur: ' یورو: هر ۱ یورو ≈ {0} درهم (نرخ مرجع بانک مرکزی اروپا، {1}).', bookPct: 'پرداخت رزرو (٪)', bookDate: 'ماه رزرو', hoPct: 'پرداخت تحویل (٪)', hoDate: 'ماه پیش‌بینی‌شده‌ی تحویل', hoDateHint: 'اگر قطعی نیست خالی بگذارید',
      method: 'اقساط', mCount: 'درصد و تعداد اقساط را می‌دانم', mEven: 'باقی‌مانده را بین دو تاریخ مساوی تقسیم کن (برآورد)',
      freq: 'هر', f1: 'ماه', f3: '۳ ماه', f6: '۶ ماه', f12: '۱۲ ماه',
      first: 'ماه اولین قسط', instPct: 'هر قسط (٪)', count: 'تعداد اقساط', last: 'ماه آخرین قسط',
      fees: 'هزینه‌ها و مالیات بر ارزش افزوده (جدا از قیمت)', dldPct: 'هزینه‌ی ثبت DLD (٪)', dldWhen: 'زمان پرداخت هزینه‌ی DLD', dldB: 'همراه پرداخت رزرو', dldN: 'حساب نشود', dldRow: 'همراه خط',
      other: 'سایر هزینه‌های ثبت و اداری (درهم، تخمینی)', vat: 'ملک تجاری: مالیات بر ارزش افزوده روی هر پرداخت', vatPct: 'مالیات بر ارزش افزوده (٪)',
      preset: 'شروع از یک طرح منتشرشده', presetNone: 'برنامه‌ی خالی', addRow: 'افزودن خط', remove: 'حذف خط',
      colWhen: 'زمان', colType: 'نوع تاریخ', colLabel: 'توضیح', colVal: 'مبلغ', colKind: 'نوع',
      tM: 'ماه', tO: 'چند ماه بعد از رزرو', tQ: 'فصل (سه‌ماهه)', tT: 'هنوز مشخص نیست',
      kB: 'رزرو', kI: 'قسط', kH: 'تحویل', kO: 'مرحله',
      calc: 'محاسبه', print: 'چاپ', csv: 'دانلود CSV',
      byYear: 'پول لازم در هر سال میلادی', year: 'سال', payments: 'پرداخت‌ها', principal: 'اقساط قیمت', feesVat: 'هزینه + مالیات', cash: 'کل پرداخت', paidBy: 'پرداخت‌شده تا پایان سال', balance: 'مانده‌ی قرارداد',
      sched: 'برنامه‌ی کامل', date: 'سررسید', item: 'پرداخت', share: 'سهم', amount: 'مبلغ', vatC: 'مالیات', feeC: 'هزینه‌ها', cumC: 'جمع پرداخت', balC: 'مانده',
      tbdH: 'تاریخ نامشخص', tbdNote: 'این پرداخت‌ها تاریخ قطعی ندارند، برای همین در هیچ سالی قرار نگرفته‌اند.',
      sTotal: 'قیمت', sSched: 'در این برنامه', sUnal: 'خارج از این برنامه', sFees: 'DLD و سایر هزینه‌ها', sVat: 'مالیات بر ارزش افزوده', sCash: 'کل پرداخت با هزینه‌ها و مالیات',
      sBig: 'بزرگ‌ترین پرداخت', sNext: 'پرداخت بعدی', sPaid: 'سررسید پیش از این ماه (اگر طبق برنامه پرداخت شود)',
      booking: 'رزرو', handover: 'تحویل', inst: 'قسط', post: 'بعد از تحویل', est: 'برآورد',
      illus: 'فقط نمونه است و پیشنهاد سازنده نیست. طرح پرداخت رسمی و قرارداد خرید را بررسی کنید.',
      e: {
        badPrice: 'قیمت ملک را بیشتر از صفر وارد کنید.', badDate: 'یک ماه معتبر وارد کنید ({0}).', badCount: 'تعداد اقساط باید عدد صحیح و حداقل ۱ باشد.',
        badPct: 'درصدی بیشتر از صفر وارد کنید ({0}).', lastBeforeFirst: 'ماه آخرین قسط پیش از اولین قسط است.',
        intervalMismatch: 'فاصله‌ی {0} تا {1} به گام‌های {2} ماهه تقسیم نمی‌شود. تاریخ‌ها یا فاصله را بررسی کنید.',
        nothingToSpread: 'رزرو و تحویل با هم ۱۰۰٪ یا بیشتر است؛ چیزی برای تقسیم نمانده.',
        badRowValue: 'خط {0}: مبلغی بیشتر از صفر (و حداکثر ۱۰۰٪) وارد کنید.', oneBooking: 'برنامه باید دقیقاً یک خط رزرو داشته باشد.', oneHandover: 'فقط یک خط تحویل بگذارید.',
        beforeBooking: 'تاریخ خط {0} پیش از رزرو است.', handoverBeforeBooking: 'تاریخ تحویل هم‌زمان یا پیش از رزرو است.',
        overAllocated: 'جمع برنامه {0}٪ است — {1} درهم بیشتر از قیمت. درصدها را بررسی کنید.', negative: 'مبلغ نمی‌تواند منفی باشد ({0}).', badFeeRow: 'خطی که برای هزینه‌ی DLD انتخاب شده دیگر وجود ندارد.'
      },
      w: {
        needManual: 'برای حساب شدن، عدد ثبت AccessRP را وارد کنید.',
        outOfOrder: 'خط {0} از خط بالایی‌اش زودتر است. برنامه‌ی پایین به ترتیب تاریخ نشان داده شده.',
        afterHandover: 'بعضی اقساط بعد از ماه تحویل هستند. طرح را بررسی کنید؛ با برچسب «بعد از تحویل» آمده‌اند.',
        hasTbd: 'بعضی پرداخت‌ها تاریخ قطعی ندارند. در جمع کل حساب شده‌اند ولی در هیچ سالی نه.',
        unallocated: 'برنامه‌ی شما {0}٪ کمتر از قیمت را پوشش می‌دهد: {1} درهم در برنامه‌ای که وارد کردید نیست. چیزی برای پوشاندنش اضافه نشده.',
        rounding: 'گرد کردن درصدها به فلس، جمع را {0} درهم تغییر می‌دهد.',
        evenEstimate: 'برآورد مساوی: {1} قسط، هر کدام {0}٪. این یک محاسبه است، نه طرح سازنده.'
      },
      fields: { booking: 'رزرو', handover: 'تحویل', first: 'اولین قسط', last: 'آخرین قسط', instalment: 'قسط', vat: 'مالیات', dld: 'هزینه‌ی ثبت', share: 'سهم خریدار', other: 'سایر هزینه‌ها' }
    },
    ar: {
      quick: 'تقدير سريع',
      project: 'المشروع (اختياري)', projNone: 'مخصص — بدون مشروع', priceNote: 'تقدير قابل للتعديل', emirate: 'الإمارة', eDXB: 'دبي', eAUH: 'أبوظبي', regime: 'نظام التسجيل', rDLD: 'دائرة الأراضي والأملاك في دبي', rDARI: 'داري / مركز أبوظبي العقاري — المعيار في أبوظبي', rADGM: 'سوق أبوظبي العالمي — AccessRP (الريم)؛ أدخل الرقم بنفسك', rUnk: 'غير متأكد — اعرض تقديراً معيارياً', pmode: 'العقار', mReady: 'جاهز / إعادة بيع', mOff: 'على المخطط', regPct: 'رسوم التسجيل، الإجمالي لكل الأطراف (%)', shareL: 'حصة المشتري من هذه الرسوم (%)', shareHint: 'غيّرها إذا نص العقد أو المطوّر على غير ذلك', reset: 'العودة إلى المعيار', regWhen: 'موعد دفع حصة المشتري من التسجيل', regTotalC: 'التسجيل — الإجمالي لكل الأطراف', regBuyerC: 'حصتك (المشتري)', otherHint: 'رسوم أمين التسجيل أو الإدارية أو عدم الممانعة المعلنة لك. لا تُدخل نسبة التسجيل هنا.',
  nDLD: 'تقدير معياري لدبي: يدفع المشتري كامل رسوم تسجيل الدائرة 4%، على المخطط أو إعادة البيع. إذا نص عقدك على تقسيم مختلف، فغيّر حصة المشتري.', nDARI: 'تقدير معياري لأبوظبي: 2% إجمالاً عبر داري، على السعر أو التقييم أيهما أعلى؛ 1% على كل طرف افتراضياً. والنطاق القانوني 1–4%. في البيع على المخطط يحدد المطوّر من يدفع.', nADGM: 'لسوق أبوظبي العالمي (AccessRP) جدول رسوم وأساس ودافع خاص به. لا يُستخدم رقم معياري: أدخله من الجدول المنطبق على معاملتك.', nUnk: 'تقدير معياري فقط — نظام التسجيل لهذا العقار غير مؤكد.', needManual: 'أدخل رقم تسجيل AccessRP لاحتسابه.', exact: 'جدول المطوّر الدقيق',
      quickHint: 'أدخل الخطة كما وصفها المطوّر. لا يُغيَّر أو يُضاف شيء نيابة عنك.',
      exactHint: 'انسخ الجدول سطراً سطراً من خطة سداد المطوّر أو من اتفاقية البيع.',
      price: 'سعر العقار', curL: 'عملة السعر', cAED: 'درهم', cUSD: 'دولار', cEUR: 'يورو', sFirst: 'المطلوب عند الحجز، مع الرسوم', sEach: 'قيمة كل قسط', fxNote: 'المبالغ مستحقة بالدرهم. الدولار: 1 دولار = {0} درهم.{3} التومان بسعر السوق الحرة: الدرهم ≈ {1} تومان{2}؛ وهو سعر متغير، لذا فالقيمة تقريبية.', fxDate: '، آخر تحديث {0}', fxEur: ' اليورو: 1 يورو ≈ {0} درهم (السعر المرجعي للبنك المركزي الأوروبي، {1}).', bookPct: 'دفعة الحجز (%)', bookDate: 'شهر الحجز', hoPct: 'دفعة التسليم (%)', hoDate: 'شهر التسليم المتوقع', hoDateHint: 'اتركه فارغاً إن لم يتأكد',
      method: 'الأقساط', mCount: 'أعرف النسبة وعدد الأقساط', mEven: 'وزّع الباقي بالتساوي بين تاريخين (تقدير)',
      freq: 'كل', f1: 'شهر', f3: '3 أشهر', f6: '6 أشهر', f12: '12 شهراً',
      first: 'شهر القسط الأول', instPct: 'كل قسط (%)', count: 'عدد الأقساط', last: 'شهر القسط الأخير',
      fees: 'الرسوم وضريبة القيمة المضافة (منفصلة عن السعر)', dldPct: 'رسوم تسجيل الدائرة (%)', dldWhen: 'تُدفع رسوم الدائرة', dldB: 'مع دفعة الحجز', dldN: 'لا تُحتسب', dldRow: 'مع السطر',
      other: 'رسوم تسجيل وإدارية أخرى (درهم، تقديرية)', vat: 'عقار تجاري: ضريبة على كل دفعة', vatPct: 'ضريبة القيمة المضافة (%)',
      preset: 'ابدأ من خطة منشورة', presetNone: 'جدول فارغ', addRow: 'إضافة سطر', remove: 'حذف السطر',
      colWhen: 'الموعد', colType: 'نوع التاريخ', colLabel: 'الوصف', colVal: 'المبلغ', colKind: 'النوع',
      tM: 'شهر', tO: 'أشهر بعد الحجز', tQ: 'ربع سنة', tT: 'لم يتحدد بعد',
      kB: 'حجز', kI: 'قسط', kH: 'تسليم', kO: 'مرحلة',
      calc: 'احسب', print: 'طباعة', csv: 'تنزيل CSV',
      byYear: 'المبالغ المطلوبة في كل سنة ميلادية', year: 'السنة', payments: 'الدفعات', principal: 'أقساط السعر', feesVat: 'رسوم + ضريبة', cash: 'إجمالي النقد', paidBy: 'المدفوع بنهاية السنة', balance: 'رصيد العقد بعدها',
      sched: 'الجدول الكامل', date: 'الاستحقاق', item: 'الدفعة', share: 'النسبة', amount: 'المبلغ', vatC: 'الضريبة', feeC: 'الرسوم', cumC: 'المدفوع حتى الآن', balC: 'الرصيد',
      tbdH: 'تاريخ غير محدد', tbdNote: 'هذه الدفعات بلا تاريخ مؤكد، لذلك لم توضع في أي سنة.',
      sTotal: 'السعر', sSched: 'المجدول في هذه الخطة', sUnal: 'خارج هذا الجدول', sFees: 'رسوم الدائرة وغيرها', sVat: 'الضريبة', sCash: 'إجمالي النقد مع الرسوم والضريبة',
      sBig: 'أكبر دفعة', sNext: 'الدفعة التالية', sPaid: 'المستحق قبل هذا الشهر (إذا دُفع حسب الجدول)',
      booking: 'الحجز', handover: 'التسليم', inst: 'قسط', post: 'بعد التسليم', est: 'تقدير',
      illus: 'للتوضيح فقط وليس عرضاً من المطوّر. راجع خطة السداد الرسمية واتفاقية البيع.',
      e: {
        badPrice: 'أدخل سعراً أكبر من صفر.', badDate: 'أدخل شهراً صحيحاً ({0}).', badCount: 'عدد الأقساط يجب أن يكون عدداً صحيحاً من 1.',
        badPct: 'أدخل نسبة أكبر من صفر ({0}).', lastBeforeFirst: 'شهر القسط الأخير قبل الأول.',
        intervalMismatch: 'المدة من {0} إلى {1} لا تنقسم إلى خطوات كل {2} أشهر. راجع التواريخ أو التكرار.',
        nothingToSpread: 'الحجز والتسليم معاً 100% أو أكثر؛ لا يبقى شيء للتوزيع.',
        badRowValue: 'السطر {0}: أدخل مبلغاً أكبر من صفر (وبحد أقصى 100%).', oneBooking: 'يجب أن يحتوي الجدول على سطر حجز واحد فقط.', oneHandover: 'استخدم سطر تسليم واحداً فقط.',
        beforeBooking: 'تاريخ السطر {0} قبل الحجز.', handoverBeforeBooking: 'تاريخ التسليم في يوم الحجز أو قبله.',
        overAllocated: 'مجموع الجدول {0}% — أي {1} درهم أكثر من السعر. راجع النسب.', negative: 'لا يمكن أن تكون المبالغ سالبة ({0}).', badFeeRow: 'السطر المختار لرسوم الدائرة لم يعد موجوداً.'
      },
      w: {
        needManual: 'أدخل رقم تسجيل AccessRP لاحتسابه.',
        outOfOrder: 'السطر {0} أبكر من السطر الذي فوقه. يظهر الجدول أدناه مرتباً حسب التاريخ.',
        afterHandover: 'بعض الأقساط بعد شهر التسليم. راجع الخطة؛ هي معلَّمة «بعد التسليم».',
        hasTbd: 'بعض الدفعات بلا تاريخ مؤكد. محسوبة في الإجمالي وليست في أي سنة.',
        unallocated: 'جدولك يغطي {0}% أقل من السعر: {1} درهم ليست في الخطة التي أدخلتها. لم يُضف شيء لتغطيتها.',
        rounding: 'تقريب النسب إلى الفلس يغيّر الإجمالي بمقدار {0} درهم.',
        evenEstimate: 'تقدير متساوٍ: {1} أقساط بنسبة {0}% لكل منها. هذا حساب وليس خطة المطوّر.'
      },
      fields: { booking: 'الحجز', handover: 'التسليم', first: 'القسط الأول', last: 'القسط الأخير', instalment: 'القسط', vat: 'الضريبة', dld: 'رسوم التسجيل', share: 'حصة المشتري', other: 'رسوم أخرى' }
    }
  }[LANG];

  /* Presets come only from /launches/calc.json (built from data/launches/*.json: open launches with dated, documented inputs). */
  var PROJECTS = [], PRESETS = [];
  var STD = { dubai: { dld: 4, unknown: 4, share: 100 }, abudhabi: { dari: 2, adgm: null, unknown: 2, share: 50 } };   // standard estimates; see FEES notes

  var el = document.getElementById('paycalc');
  if (!el) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (f) { var a = Math.round(f / 100); return 'AED ' + a.toLocaleString('en-US'); };
  var fmtExact = function (f) { return 'AED ' + (f / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  /* same amount in dollar and Toman, small, under the AED figure */
  var hasFx = typeof AED_USD !== 'undefined' && typeof AED_TMN !== 'undefined' && AED_USD > 0 && AED_TMN > 0;
  var EUR = typeof EUR_USD !== 'undefined' && EUR_USD > 0 ? EUR_USD : 0;
  // AED per 1 unit of the currency the price is typed in
  var perUnit = function (c) { return !hasFx || c === 'AED' ? 1 : c === 'EUR' && EUR ? EUR / AED_USD : 1 / AED_USD; };
  var fxOf = function (f) { return fxText(f / 100, AED_USD, AED_TMN, LANG, EUR); };
  var fxSub = function (f) { if (!hasFx || !f) return ''; var x = fxOf(f); return '<small class="pcx-fx"><span dir="ltr">≈ ' + x.usd + (x.eur ? ' · ' + x.eur : '') + '</span><span dir="auto">' + x.toman + '</span></small>'; };
  var money2 = function (f) { return fmt(f) + fxSub(f); };
  var pctTxt = function (p) { return (Math.round(p * 10000) / 10000).toLocaleString('en-US', { maximumFractionDigits: 4 }) + '%'; };
  var fill = function (s, a) { return String(s).replace(/\{(\d)\}/g, function (_, i) { var v = a[+i]; return v == null ? '' : v; }); };
  var now = new Date(); var thisMonth = now.getFullYear() * 12 + now.getMonth();
  var defBook = monthStr(thisMonth + 1);

  function field(id, label, input, hint) { return '<div class="pcx-f"><label for="' + id + '">' + esc(label) + '</label>' + input + (hint && hint.trim() ? '<small id="' + id + '-h">' + esc(hint) + '</small>' : '') + '</div>'; }
  function inp(id, type, val, extra) { return '<input id="' + id + '" name="' + id + '" type="' + type + '" value="' + esc(val == null ? '' : val) + '"' + (extra || '') + '>'; }
  function sel(id, opts, v) { return '<select id="' + id + '" name="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
  var NUM = ' inputmode="decimal" step="any" min="0"';

  el.innerHTML =
    '<div class="pcx-tabs" role="tablist">' +
    '<button type="button" role="tab" id="pcx-t-q" aria-selected="true" aria-controls="pcx-q">' + esc(T.quick) + '</button>' +
    '<button type="button" role="tab" id="pcx-t-x" aria-selected="false" aria-controls="pcx-x">' + esc(T.exact) + '</button></div>' +
    '<form id="pcx-form" novalidate>' +
    '<div class="pcx-g">' + field('pcx-proj', T.project, sel('pcx-proj', [['', T.projNone]], '')) + field('pcx-price', T.price, '<div class="pcx-pu">' + inp('pcx-price', 'text', '2,000,000', ' inputmode="numeric" autocomplete="off"') + sel('pcx-cur', hasFx ? [['AED', T.cAED], ['USD', T.cUSD]].concat(EUR ? [['EUR', T.cEUR]] : []) : [['AED', T.cAED]], 'AED').replace('<select', '<select aria-label="' + esc(T.curL) + '"') + '</div><small class="pcx-eq" id="pcx-eq" aria-live="polite"></small>') + '</div><p class="pcx-note" id="pcx-pnote" hidden></p>' +
    '<div id="pcx-q" role="tabpanel" aria-labelledby="pcx-t-q"><p class="pcx-hint">' + esc(T.quickHint) + '</p><div class="pcx-g">' +
      field('pcx-bp', T.bookPct, inp('pcx-bp', 'number', '10', NUM)) + field('pcx-bd', T.bookDate, inp('pcx-bd', 'month', defBook, ' placeholder="YYYY-MM"')) +
      field('pcx-hp', T.hoPct, inp('pcx-hp', 'number', '50', NUM)) + field('pcx-hd', T.hoDate, inp('pcx-hd', 'month', '', ' placeholder="YYYY-MM"'), T.hoDateHint) +
    '</div><fieldset class="pcx-fs"><legend>' + esc(T.method) + '</legend>' +
      '<label class="pcx-r"><input type="radio" name="pcx-m" id="pcx-m-c" value="count" checked> ' + esc(T.mCount) + '</label>' +
      '<label class="pcx-r"><input type="radio" name="pcx-m" id="pcx-m-e" value="even"> ' + esc(T.mEven) + '</label>' +
      '<div class="pcx-g">' + field('pcx-fq', T.freq, sel('pcx-fq', [[1, T.f1], [3, T.f3], [6, T.f6], [12, T.f12]], 6)) + field('pcx-fd', T.first, inp('pcx-fd', 'month', '', ' placeholder="YYYY-MM"')) +
      '<div class="pcx-onc">' + field('pcx-ip', T.instPct, inp('pcx-ip', 'number', '5', NUM)) + '</div><div class="pcx-onc">' + field('pcx-ic', T.count, inp('pcx-ic', 'number', '8', ' inputmode="numeric" step="1" min="1"')) + '</div>' +
      '<div class="pcx-one" hidden>' + field('pcx-ld', T.last, inp('pcx-ld', 'month', '', ' placeholder="YYYY-MM"')) + '</div></div></fieldset></div>' +
    '<div id="pcx-x" role="tabpanel" aria-labelledby="pcx-t-x" hidden><p class="pcx-hint">' + esc(T.exactHint) + '</p>' +
      '<div class="pcx-g">' + field('pcx-pre', T.preset, sel('pcx-pre', [['', T.presetNone]], '')) + field('pcx-xbd', T.bookDate, inp('pcx-xbd', 'month', defBook, ' placeholder="YYYY-MM"')) + '</div>' +
      '<div id="pcx-rows"></div><button type="button" class="pcx-b2" id="pcx-add">+ ' + esc(T.addRow) + '</button></div>' +
    '<fieldset class="pcx-fs"><legend>' + esc(T.fees) + '</legend><div class="pcx-g">' +
      field('pcx-em', T.emirate, sel('pcx-em', [['dubai', T.eDXB], ['abudhabi', T.eAUH]], 'dubai')) + field('pcx-rg', T.regime, sel('pcx-rg', [['dld', T.rDLD], ['unknown', T.rUnk]], 'dld')) +
      field('pcx-md', T.pmode, sel('pcx-md', [['offplan', T.mOff], ['ready', T.mReady]], 'offplan')) +
      field('pcx-dld', T.regPct, inp('pcx-dld', 'number', '4', NUM)) + field('pcx-sh', T.shareL, inp('pcx-sh', 'number', '100', NUM), T.shareHint) +
      field('pcx-dw', T.regWhen, sel('pcx-dw', [['booking', T.dldB], ['none', T.dldN]], 'booking')) +
      field('pcx-oth', T.other, inp('pcx-oth', 'number', '0', NUM), T.otherHint) +
      '<div class="pcx-f"><label class="pcx-r"><input type="checkbox" id="pcx-vat"> ' + esc(T.vat) + '</label>' + inp('pcx-vr', 'number', '5', NUM + ' aria-label="' + esc(T.vatPct) + '" disabled') + '</div>' +
    '</div><p class="pcx-note" id="pcx-rnote"></p><button type="button" class="pcx-b2" id="pcx-reset">' + esc(T.reset) + '</button></fieldset>' +
    '<div class="pcx-act"><button type="submit" class="pcx-b1">' + esc(T.calc) + '</button><button type="button" class="pcx-b2" id="pcx-print">' + esc(T.print) + '</button><button type="button" class="pcx-b2" id="pcx-csv">' + esc(T.csv) + '</button></div>' +
    '</form><div id="pcx-out" aria-live="polite"></div>';

  var mode = 'quick';
  function setMode(m) {
    mode = m;
    $('pcx-t-q').setAttribute('aria-selected', m === 'quick'); $('pcx-t-x').setAttribute('aria-selected', m === 'exact');
    $('pcx-q').hidden = m !== 'quick'; $('pcx-x').hidden = m !== 'exact';
    run();
  }
  $('pcx-t-q').onclick = function () { setMode('quick'); };
  $('pcx-t-x').onclick = function () { setMode('exact'); };
  function methodUI() { var ev = $('pcx-m-e').checked; el.querySelectorAll('.pcx-onc').forEach(function (d) { d.hidden = ev; }); el.querySelector('.pcx-one').hidden = !ev; }
  $('pcx-m-c').onchange = $('pcx-m-e').onchange = function () { methodUI(); run(); };
  $('pcx-vat').onchange = function () { $('pcx-vr').disabled = !this.checked; run(); };
  /* the price can be typed in AED, USD or EUR; the engine always works in AED */
  var priceTyped = false, curWas = 'AED';
  function priceAed() { var n = num($('pcx-price').value); return Math.round(n * perUnit($('pcx-cur').value) * 100) / 100; }
  function priceEq() {
    var a = priceAed(), q = $('pcx-eq');
    if (!hasFx || !(a > 0) || !isFinite(a)) { q.innerHTML = ''; return; }
    var x = fxText(a, AED_USD, AED_TMN, LANG, EUR), c = $('pcx-cur').value;
    q.innerHTML = '<span dir="ltr">≈ ' + [c !== 'AED' && x.aed, c !== 'USD' && x.usd, c !== 'EUR' && x.eur].filter(Boolean).join(' · ') + '</span> · <span dir="auto">' + x.toman + '</span>';
  }
  $('pcx-price').addEventListener('input', function () { priceTyped = true; });
  // a price the visitor typed keeps its number when the currency changes; the example or project price is converted
  $('pcx-cur').addEventListener('change', function () {
    var was = curWas; curWas = this.value;
    if (priceTyped) return;
    var n = num($('pcx-price').value); if (!(n > 0)) return;
    $('pcx-price').value = Math.round(n * perUnit(was) / perUnit(this.value)).toLocaleString('en-US');
  });
  $('pcx-price').addEventListener('blur', function () { var n = num(this.value); if (n > 0) this.value = n.toLocaleString('en-US', { maximumFractionDigits: 2 }); });

  /* exact rows */
  var rowsEl = $('pcx-rows'), rid = 0;
  function rowHTML(r) {
    var i = ++rid;
    return '<div class="pcx-row" data-i="' + i + '">' +
      field('pcx-k' + i, T.colKind, sel('pcx-k' + i, [['booking', T.kB], ['inst', T.kI], ['other', T.kO], ['handover', T.kH]], r.kind)) +
      field('pcx-dt' + i, T.colType, sel('pcx-dt' + i, [['m', T.tM], ['o', T.tO], ['q', T.tQ], ['t', T.tT]], r.t)) +
      field('pcx-dv' + i, T.colWhen, inp('pcx-dv' + i, 'text', r.v, ' placeholder="2027-07 / 6 / 2031-Q2"')) +
      field('pcx-lb' + i, T.colLabel, inp('pcx-lb' + i, 'text', r.label || '')) +
      '<div class="pcx-f"><label for="pcx-vv' + i + '">' + esc(T.colVal) + '</label><div class="pcx-vu">' + inp('pcx-vv' + i, 'number', r.val, NUM) + sel('pcx-vu' + i, [['pct', '%'], ['aed', 'AED']], r.unit || 'pct') + '</div></div>' +
      '<button type="button" class="pcx-x" aria-label="' + esc(T.remove) + '">×</button></div>';
  }
  function addRow(r) { rowsEl.insertAdjacentHTML('beforeend', rowHTML(r)); }
  function blank() {
    rowsEl.innerHTML = ''; rid = 0;
    addRow({ kind: 'booking', t: 'o', v: '0', val: '' }); addRow({ kind: 'inst', t: 'm', v: '', val: '' }); addRow({ kind: 'handover', t: 't', v: '', val: '' });
  }
  blank();
  $('pcx-add').onclick = function () { addRow({ kind: 'inst', t: 'm', v: '', val: '' }); };
  rowsEl.addEventListener('click', function (e) { if (e.target.classList.contains('pcx-x')) { e.target.closest('.pcx-row').remove(); run(); } });
  $('pcx-pre').onchange = function () {
    var p = PRESETS.filter(function (x) { return x.id === $('pcx-pre').value; })[0];
    rowsEl.innerHTML = ''; rid = 0;
    if (!p) { blank(); run(); return; }
    p.rows.forEach(function (r) { addRow({ kind: r[0], t: r[1], v: r[2], val: r[3], label: r[4] ? r[4][LANG] : '' }); });
    feeOptions(); $('pcx-dw').value = p.feeRow != null ? 'row:' + p.feeRow : 'booking'; var vat = p.vat != null ? !!p.vat : !!(p._proj && p._proj.vat); $('pcx-vat').checked = vat; $('pcx-vr').disabled = !vat;
    run();
  };

  function feeOptions() {
    var cur = $('pcx-dw').value, opts = [['booking', T.dldB], ['none', T.dldN]];
    if (mode === 'exact') rowsEl.querySelectorAll('.pcx-row').forEach(function (row, k) {
      var i = row.getAttribute('data-i'), lb = $('pcx-lb' + i).value.trim() || ({ booking: T.kB, inst: T.kI, other: T.kO, handover: T.kH })[$('pcx-k' + i).value];
      opts.push(['row:' + k, T.dldRow + ' ' + (k + 1) + ' — ' + lb]);
    });
    var html = opts.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('');
    if ($('pcx-dw').innerHTML !== html) { $('pcx-dw').innerHTML = html; $('pcx-dw').value = opts.some(function (o) { return o[0] === cur; }) ? cur : 'booking'; }
  }

  function readExact(msgs) {
    var bd = parseMonth($('pcx-xbd').value);
    var items = [];
    rowsEl.querySelectorAll('.pcx-row').forEach(function (row, k) {
      var i = row.getAttribute('data-i'), t = $('pcx-dt' + i).value, v = $('pcx-dv' + i).value.trim(), when;
      if (t === 't') when = { t: 'tbd' };
      else if (t === 'm') { var m = parseMonth(v); if (m == null) { msgs.errors.push(['badDate', '#' + (k + 1)]); when = { t: 'tbd' }; } else when = { t: 'm', v: m }; }
      else if (t === 'o') { var o = num(v); if (!(o >= 0) || Math.floor(o) !== o) { msgs.errors.push(['badDate', '#' + (k + 1)]); when = { t: 'tbd' }; } else if (bd == null) { msgs.errors.push(['badDate', T.fields.booking]); when = { t: 'tbd' }; } else when = { t: 'm', v: bd + o }; }
      else { var q = v.match(/^(\d{4})-?Q([1-4])$/i); if (!q) { msgs.errors.push(['badDate', '#' + (k + 1)]); when = { t: 'tbd' }; } else when = { t: 'q', y: +q[1], q: +q[2] }; }
      var it = { kind: $('pcx-k' + i).value, when: when, label: $('pcx-lb' + i).value.trim() };
      if ($('pcx-vu' + i).value === 'aed') it.aed = $('pcx-vv' + i).value; else it.pct = $('pcx-vv' + i).value;
      items.push(it);
    });
    return items;
  }

  function whenTxt(r) {
    if (r.when.t === 'm') { var d = new Date(Math.floor(r.when.v / 12), r.when.v % 12, 1); return d.toLocaleDateString(LANG === 'en' ? 'en-GB' : LANG === 'fa' ? 'fa-IR-u-ca-gregory' : 'ar-AE-u-ca-gregory', { month: 'short', year: 'numeric' }); }
    if (r.when.t === 'q') return 'Q' + r.when.q + ' ' + r.when.y;
    return T.tT;
  }
  function itemTxt(r) {
    var base = r.label || (r.kind === 'booking' ? T.booking : r.kind === 'handover' ? T.handover : r.kind === 'inst' ? T.inst + (r.n ? ' ' + r.n + '/' + r.of : '') : T.kO);
    var tags = [];
    if (r.postHandover) tags.push(T.post);
    if (r.estimate) tags.push(T.est);
    return esc(base) + (tags.length ? ' <em>(' + esc(tags.join(', ')) + ')</em>' : '');
  }

  var last = null;
  function run() {
    feeOptions(); priceEq();
    var msgs = { errors: [], warnings: [] };
    var items = mode === 'quick' ? quickItems({
      bookingPct: $('pcx-bp').value, bookingDate: $('pcx-bd').value, handoverPct: $('pcx-hp').value, handoverDate: $('pcx-hd').value,
      method: $('pcx-m-e').checked ? 'even' : 'count', freq: $('pcx-fq').value, firstDate: $('pcx-fd').value, instPct: $('pcx-ip').value, count: $('pcx-ic').value, lastDate: $('pcx-ld').value
    }, msgs) : readExact(msgs);
    var res = compute({ mode: mode, price: priceAed(), items: items, today: thisMonth,
      fees: { regPct: $('pcx-dld').value, buyerSharePct: $('pcx-sh').value, regWhen: $('pcx-dw').value, otherAed: $('pcx-oth').value, vatPct: $('pcx-vat').checked ? $('pcx-vr').value : 0 } }, msgs);
    if ($('pcx-rg').value === 'adgm' && $('pcx-dld').value === '' && $('pcx-dw').value !== 'none') res.warnings.push(['needManual']);
    last = res; render(res);
  }

  function msgLine(m, dict) {
    var key = m[0], a = m.slice(1);
    var money = function (f) { return (f / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); };
    if (key === 'unallocated' || key === 'overAllocated') a = [a[0], money(a[1])];
    if (key === 'rounding') a = [money(a[0])];
    a = a.map(function (x) { return T.fields[x] || x; });
    return fill(dict[key] || key, a);
  }

  function render(r) {
    var o = $('pcx-out');
    var h = '';
    if (r.errors.length) h += '<div class="pcx-err" role="alert"><ul>' + r.errors.map(function (m) { return '<li>' + esc(msgLine(m, T.e)) + '</li>'; }).join('') + '</ul></div>';
    if (r.warnings && r.warnings.length) h += '<div class="pcx-warn"><ul>' + r.warnings.map(function (m) { return '<li>' + esc(msgLine(m, T.w)) + '</li>'; }).join('') + '</ul></div>';
    if (!r.priceF || r.errors.length) { o.innerHTML = h; return; }
    var t = r.totals, all = r.rows.concat(r.tbd);
    var bk = all.filter(function (x) { return x.kind === 'booking'; })[0], bkF = bk ? bk.fils + bk.fee + bk.vat : 0;
    var ins = all.filter(function (x) { return x.kind === 'inst'; }), same = ins.length > 1 && ins.every(function (x) { return x.fils === ins[0].fils; });
    h += '<div class="pcx-sum">' +
      card(T.sTotal, fmt(r.priceF), '', r.priceF) +
      (bk ? card(T.sFirst, fmt(bkF), 'b', bkF) : '') +
      (same ? card(T.sEach, fmt(ins[0].fils) + ' × ' + ins.length, '', ins[0].fils) : '') +
      card(T.sSched, fmt(t.scheduled) + ' · ' + pctTxt(t.pctSum), '', t.scheduled) +
      (t.unallocated ? card(T.sUnal, fmt(t.unallocated), 'w', t.unallocated) : '') +
      (t.regTotal !== t.regBuyer ? card(T.regTotalC, fmt(t.regTotal), '', t.regTotal) : '') + card(T.regBuyerC, fmt(t.regBuyer), '', t.regBuyer) + (t.other ? card(T.sFees, fmt(t.other), '', t.other) : '') + (t.vat ? card(T.sVat, fmt(t.vat), '', t.vat) : '') + card(T.sCash, fmt(t.cash), 'b', t.cash) +
      (r.biggest ? card(T.sBig, fmt(r.biggest.fils) + ' — ' + stripTags(itemTxt(r.biggest)) + ', ' + whenTxt(r.biggest), '', r.biggest.fils) : '') +
      (r.next ? card(T.sNext, fmt(r.next.fils) + ' — ' + whenTxt(r.next), '', r.next.fils) : '') +
      (r.paidToDate ? card(T.sPaid, fmt(r.paidToDate), '', r.paidToDate) : '') +
      '</div>';
    h += '<h3 class="pcx-h">' + esc(T.byYear) + '</h3><div class="pcx-scroll"><table class="pcx-t"><thead><tr><th scope="col">' + esc(T.year) + '</th><th scope="col">' + esc(T.payments) + '</th><th scope="col">' + esc(T.principal) + '</th><th scope="col">' + esc(T.feesVat) + '</th><th scope="col">' + esc(T.cash) + '</th><th scope="col">' + esc(T.paidBy) + '</th><th scope="col">' + esc(T.balance) + '</th></tr></thead><tbody>' +
      r.years.map(function (Y) {
        var marks = [Y.booking ? T.booking : '', Y.handover ? T.handover : '', Y.post ? T.post : ''].filter(Boolean).join(' · ');
        return '<tr><th scope="row">' + Y.year + '</th><td>' + Y.count + (marks ? ' <em>(' + esc(marks) + ')</em>' : '') + '</td><td class="n">' + money2(Y.principal) + '</td><td class="n">' + money2(Y.fees + Y.vat) + '</td><td class="n"><b>' + fmt(Y.cash) + '</b>' + fxSub(Y.cash) + '</td><td class="n">' + money2(Y.paidByEnd) + '</td><td class="n">' + money2(Y.balanceAfter) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    if (r.tbd.length) h += '<h3 class="pcx-h">' + esc(T.tbdH) + '</h3><p class="pcx-note">' + esc(T.tbdNote) + '</p><ul class="pcx-tbd">' + r.tbd.map(function (x) { return '<li>' + itemTxt(x) + ': <b>' + fmt(x.fils) + '</b> (' + pctTxt(x.pct) + ')' + fxSub(x.fils) + (x.fee || x.vat ? ' + ' + esc(T.feesVat) + ' ' + money2(x.fee + x.vat) : '') + '</li>'; }).join('') + '</ul>';
    h += '<details class="pcx-det"><summary>' + esc(T.sched) + '</summary><div class="pcx-scroll"><table class="pcx-t"><thead><tr><th scope="col">' + esc(T.date) + '</th><th scope="col">' + esc(T.item) + '</th><th scope="col">' + esc(T.share) + '</th><th scope="col">' + esc(T.amount) + '</th><th scope="col">' + esc(T.feeC) + '</th><th scope="col">' + esc(T.vatC) + '</th><th scope="col">' + esc(T.cumC) + '</th><th scope="col">' + esc(T.balC) + '</th></tr></thead><tbody>' +
      r.rows.map(function (x) { return '<tr><td>' + esc(whenTxt(x)) + '</td><td>' + itemTxt(x) + '</td><td class="n">' + pctTxt(x.pct) + '</td><td class="n">' + fmtExact(x.fils) + fxSub(x.fils) + '</td><td class="n">' + (x.fee ? money2(x.fee) : '—') + '</td><td class="n">' + (x.vat ? money2(x.vat) : '—') + '</td><td class="n">' + money2(x.cum) + '</td><td class="n">' + money2(x.balance) + '</td></tr>'; }).join('') +
      '</tbody></table></div></details>';
    var rn = $('pcx-rnote'); h += rn && rn.textContent ? '<p class="pcx-note">' + esc(rn.textContent) + '</p>' : '';
    if (hasFx) {
      var cn = document.getElementById('cnote'), dm = cn && cn.textContent.match(/\d{4}-\d{2}-\d{2}/);   // date of the Toman rate, from the note under the calculator
      h += '<p class="pcx-note">' + esc(fill(T.fxNote, [(1 / AED_USD).toFixed(2), AED_TMN.toLocaleString('en-US'), dm ? fill(T.fxDate, [dm[0]]) : '', EUR ? fill(T.fxEur, [perUnit('EUR').toFixed(2), EUR_DATE]) : ''])) + '</p>';
    }
    h += '<p class="pcx-note">' + esc(T.illus) + '</p>';
    o.innerHTML = h;
  }
  function stripTags(s) { return s.replace(/<[^>]+>/g, ''); }
  function card(k, v, cls, f) { return '<div class="pcx-c' + (cls ? ' pcx-c' + cls : '') + '"><span>' + esc(k) + '</span><b>' + esc(v) + '</b>' + (f == null ? '' : fxSub(f)) + '</div>'; }

  $('pcx-form').addEventListener('submit', function (e) { e.preventDefault(); run(); });
  $('pcx-form').addEventListener('input', function () { clearTimeout(run.t); run.t = setTimeout(run, 250); });
  $('pcx-form').addEventListener('change', function () { run(); });
  $('pcx-print').onclick = function () { document.body.classList.add('pcx-printing'); window.print(); setTimeout(function () { document.body.classList.remove('pcx-printing'); }, 500); };
  $('pcx-csv').onclick = function () {
    if (!last || !last.rows) return;
    var lines = [[T.date, T.item, T.share, T.amount, T.feeC, T.vatC, T.cumC, T.balC].concat(hasFx ? [T.amount + ' (USD)', T.amount + ' (EUR)', T.amount + ' (Toman)'] : []).join(',')];
    last.rows.concat(last.tbd).forEach(function (x) { lines.push(['"' + whenTxt(x) + '"', '"' + stripTags(itemTxt(x)).replace(/"/g, "'") + '"', x.pct.toFixed(4), (x.fils / 100).toFixed(2), ((x.fee || 0) / 100).toFixed(2), ((x.vat || 0) / 100).toFixed(2), x.cum != null ? (x.cum / 100).toFixed(2) : '', x.balance != null ? (x.balance / 100).toFixed(2) : ''].concat(hasFx ? [Math.round(x.fils / 100 * AED_USD), EUR ? Math.round(x.fils / 100 * AED_USD / EUR) : '', Math.round(x.fils / 100 * AED_TMN)] : []).join(',')); });
    var blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'payment-schedule.csv'; document.body.appendChild(a); a.click(); a.remove();
  };
  function regimeUI(keep) {
    var em = $('pcx-em').value, cur = $('pcx-rg').value;
    var opts = em === 'dubai' ? [['dld', T.rDLD], ['unknown', T.rUnk]] : [['dari', T.rDARI], ['adgm', T.rADGM], ['unknown', T.rUnk]];
    $('pcx-rg').innerHTML = opts.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('');
    $('pcx-rg').value = keep && opts.some(function (o) { return o[0] === cur; }) ? cur : opts[0][0];
  }
  function applyStandard() {
    var em = $('pcx-em').value, rg = $('pcx-rg').value, st = STD[em];
    var v = st[rg]; $('pcx-dld').value = v == null ? '' : v; $('pcx-sh').value = st.share;
    regNote();
  }
  function regNote() {
    var rg = $('pcx-rg').value; $('pcx-rnote').textContent = rg === 'dld' ? T.nDLD : rg === 'dari' ? T.nDARI : rg === 'adgm' ? T.nADGM : T.nUnk + ' ' + ($('pcx-em').value === 'dubai' ? T.nDLD : T.nDARI);
  }
  $('pcx-em').onchange = function () { regimeUI(false); applyStandard(); run(); };
  $('pcx-rg').onchange = function () { applyStandard(); run(); };
  $('pcx-reset').onclick = function () { applyStandard(); run(); };
  function fillPresetSelect(slug) {
    var list = slug ? PRESETS.filter(function (p) { return p._proj && p._proj.slug === slug; }) : PRESETS;
    $('pcx-pre').innerHTML = [['', T.presetNone]].concat(list.map(function (p) { return [p.id, p.name[LANG] || p.name.en]; })).map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>'; }).join('');
    if (slug !== undefined) return;
    $('pcx-proj').innerHTML = [['', T.projNone]].concat(PROJECTS.map(function (p) { return [p.slug, (p.name && (p.name[LANG] || p.name.en)) || p.slug]; })).map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>'; }).join('');
  }
  $('pcx-proj').onchange = function () {
    var p = PROJECTS.filter(function (x) { return x.slug === $('pcx-proj').value; })[0], n = $('pcx-pnote');
    fillPresetSelect($('pcx-proj').value || null);
    if (!p) { n.hidden = true; n.textContent = ''; run(); return; }
    $('pcx-cur').value = curWas = 'AED'; priceTyped = false;
    $('pcx-price').value = Number(p.startPrice).toLocaleString('en-US');
    n.textContent = T.priceNote + ': ' + ((p.startPriceNote && (p.startPriceNote[LANG] || p.startPriceNote.en)) || '');
    n.hidden = false;
    $('pcx-em').value = p.emirate; regimeUI(false); $('pcx-rg').value = p.regime; applyStandard(); if (p.buyerSharePct != null) $('pcx-sh').value = p.buyerSharePct; $('pcx-md').value = p.mode || 'offplan';
    $('pcx-vat').checked = !!p.vat; $('pcx-vr').disabled = !p.vat;
    if (p.plans && p.plans.length) { setMode('exact'); $('pcx-pre').value = p.plans[0].id; $('pcx-pre').onchange(); } else run();
  };
  regimeUI(true); regNote();
  try {
    fetch('/launches/calc.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
      PROJECTS = (list || []).filter(function (p) { return p && p.startPrice > 0; });
      PRESETS = []; PROJECTS.forEach(function (p) { (p.plans || []).forEach(function (pl) { pl._proj = p; PRESETS.push(pl); }); });
      fillPresetSelect();
      // deep link: /?calc=<slug>#calc preselects a project preset
      try { var want = new URLSearchParams(location.search).get('calc'); if (want && PROJECTS.some(function (p) { return p.slug === want; })) { $('pcx-proj').value = want; $('pcx-proj').onchange(); } } catch (e) {}
    }).catch(function () {});
  } catch (e) {}
  methodUI();
  // sensible illustrative defaults for the quick mode (the user changes all of them)
  $('pcx-fd').value = monthStr(thisMonth + 7); $('pcx-hd').value = '';
  run();
})(typeof window !== 'undefined' ? window : globalThis);
