// Tests for the payment calculator engine (js/paycalc.js). Run: node scripts/test-paycalc.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require('../js/paycalc.js');
let fail = 0, pass = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `\n      got:  ${JSON.stringify(got)}\n      want: ${JSON.stringify(want)}`}`); };
const aed = f => f / 100;
const M = s => P.parseMonth(s);
const fees = { dldPct: 4, dldWhen: 'booking', otherAed: 0, vatPct: 0 };
const byYear = r => Object.fromEntries(r.years.map(y => [y.year, aed(y.principal)]));
const run = (q, extra = {}) => { const msgs = { errors: [], warnings: [] }; const items = P.quickItems(q, msgs); return P.compute({ mode: 'quick', price: q.price, items, fees, today: M('2026-12'), ...extra }, msgs); };
const keys = a => a.map(m => m[0]);

// 1) Owner's reference case: AED 2,000,000, 10% Jan 2027, 8 x 5% Jul 2027..Jan 2031 (6-monthly), 50% handover Jun 2031
const base = { price: '2,000,000', bookingPct: 10, bookingDate: '2027-01', handoverPct: 50, handoverDate: '2031-06', method: 'count', freq: 6, firstDate: '2027-07', instPct: 5, count: 8 };
let r = run(base);
eq('ref: no errors', r.errors, []);
eq('ref: principal by year', byYear(r), { 2027: 300000, 2028: 200000, 2029: 200000, 2030: 200000, 2031: 1100000 });
eq('ref: grand total', aed(r.years.reduce((s, y) => s + y.principal, 0)), 2000000);
eq('ref: unallocated 0, rounding 0', [r.totals.unallocated, r.totals.rounding], [0, 0]);
eq('ref: last instalment Jan 2031', P.monthStr(r.rows.filter(x => x.kind === 'inst').pop().when.v), '2031-01');
eq('ref: DLD fee separate (80,000) and not in principal', [aed(r.totals.dld), aed(r.totals.scheduled)], [80000, 2000000]);
eq('ref: 2027 cash incl. DLD = 380,000', aed(r.years[0].cash), 380000);
eq('ref: balance after 2030 = 1,100,000', aed(r.years[3].balanceAfter), 1100000);
eq('ref: biggest payment = handover 1,000,000', [r.biggest.kind, aed(r.biggest.fils)], ['handover', 1000000]);
eq('ref: booking and handover flagged', r.years.map(y => [y.year, y.booking, y.handover]), [[2027, true, false], [2028, false, false], [2029, false, false], [2030, false, false], [2031, false, true]]);
eq('ref: next payment from Dec 2026 = booking Jan 2027', [r.next.kind, P.monthStr(r.next.when.v)], ['booking', '2027-01']);

// 1b) AED -> USD / Toman text (1 USD = 3.65 AED)
eq('fx: AED 365 = $100', P.fxText(365, 1 / 3.65, 81300, 'en').usd, '$100');
eq('fx: AED 2M', P.fxText(2000000, 1 / 3.65, 81300, 'en'), { aed: 'AED 2,000,000', usd: '$547,945', eur: '', toman: '162.6B Toman' });
eq('fx: euro via ECB rate', P.fxText(2000000, 1 / 3.65, 81300, 'en', 1.0585).eur, '€517,662');
const { applyEcb } = await import('./update-eur.mjs');
const ecb = (t, r) => `<Cube time='${t}'><Cube currency='USD' rate='${r}'/></Cube>`, eurLine = "const EUR_USD=1.0585, EUR_DATE='2026-12-31';";
eq('ecb: newer rate applied; older, absurd and broken data ignored', [applyEcb(eurLine, ecb('2027-01-04', '1.0601')), applyEcb(eurLine, ecb('2026-12-30', '1.06')), applyEcb(eurLine, ecb('2027-01-04', '10.6')), applyEcb(eurLine, 'x')], ["const EUR_USD=1.0601, EUR_DATE='2027-01-04';", null, null, null]);
eq('fx: Farsi units', [P.fxText(100000, 1 / 3.65, 81300, 'fa').toman, P.fxText(1900, 1 / 3.65, 81300, 'fa').toman], ['8.13 میلیارد تومان', '154 میلیون تومان']);

// 2) Same plan via "even split between two dates"
r = run({ ...base, method: 'even', lastDate: '2031-01', instPct: '', count: '' });
eq('even: 8 instalments of 5%', [r.rows.filter(x => x.kind === 'inst').length, r.rows.find(x => x.kind === 'inst').pct], [8, 5]);
eq('even: same yearly totals', byYear(r), { 2027: 300000, 2028: 200000, 2029: 200000, 2030: 200000, 2031: 1100000 });
eq('even: flagged as estimate', keys(r.warnings), ['evenEstimate']);

// 3) 5% booking, 30 monthly x 1.5% (45%), 50% handover
r = run({ ...base, bookingPct: 5, freq: 1, firstDate: '2027-03', instPct: 1.5, count: 30 });
eq('5% booking: no errors, fully allocated', [r.errors, r.totals.pctSum, r.totals.unallocated], [[], 100, 0]);
eq('5% booking: 2027 = 5% + 10 x 1.5% = 400,000', aed(r.years[0].principal), 400000);

// 4) Mismatched sum: 10 + 8x5 + 40 = 90% -> unallocated 10% (200,000) reported, not added
r = run({ ...base, handoverPct: 40 });
eq('mismatch: warning, not error', [r.errors.length, keys(r.warnings)], [0, ['unallocated']]);
eq('mismatch: unallocated AED 200,000, scheduled 1,800,000', [aed(r.totals.unallocated), aed(r.totals.scheduled)], [200000, 1800000]);
eq('mismatch: nothing silently added (rows = 10)', r.rows.length, 10);

// 5) Over-allocation is an error
r = run({ ...base, handoverPct: 60 });
eq('over 100%: error', keys(r.errors), ['overAllocated']);

// 6) Validation: zero/negative price, negative %, bad count, out-of-range interval, handover before booking
eq('price 0 -> error', keys(run({ ...base, price: '0' }).errors), ['badPrice']);
eq('negative booking % -> error', keys(run({ ...base, bookingPct: -10 }).errors).includes('badRowValue'), true);
eq('count 2.5 -> error', keys(run({ ...base, count: 2.5 }).errors).includes('badCount'), true);
eq('even split, uneven interval -> error', keys(run({ ...base, method: 'even', firstDate: '2027-07', lastDate: '2031-02' }).errors), ['intervalMismatch']);
eq('handover before booking -> error', keys(run({ ...base, handoverDate: '2026-06' }).errors).includes('handoverBeforeBooking'), true);
eq('instalments after handover -> warning', keys(run({ ...base, handoverDate: '2030-06' }).warnings).includes('afterHandover'), true);
eq('first instalment before booking -> error', keys(run({ ...base, firstDate: '2026-07' }).errors).includes('beforeBooking'), true);
eq('handover date TBD -> kept, warned, not in any year', (() => { const x = run({ ...base, handoverDate: '' }); return [keys(x.warnings), aed(x.totals.tbdPrincipal), x.years.map(y => y.year)]; })(), [['hasTbd'], 1000000, [2027, 2028, 2029, 2030, 2031]]);

// 7) Rounding: 3 x 33.3333% on AED 1,000,001 -> rounding difference reported in fils, totals reconcile
r = run({ price: '1000001', bookingPct: 33.3333, bookingDate: '2027-01', handoverPct: 33.3334, handoverDate: '2029-01', method: 'count', freq: 12, firstDate: '2028-01', instPct: 33.3333, count: 1 });
eq('rounding: fully allocated', r.totals.unallocated, 0);
eq('rounding: scheduled + rounding = price', r.totals.scheduled + r.totals.rounding, r.priceF);

// 8) Exact mode: irregular milestones + post-handover + quarter + TBD + AED-value row
const items = [
  { kind: 'booking', when: { t: 'm', v: M('2027-01') }, pct: 10 },
  { kind: 'other', when: { t: 'tbd' }, pct: 10, label: 'On SPA signing' },
  { kind: 'inst', when: { t: 'm', v: M('2027-09') }, pct: 10 },
  { kind: 'other', when: { t: 'm', v: M('2028-05') }, aed: 300000, label: '50% construction' },
  { kind: 'handover', when: { t: 'q', y: 2029, q: 4 }, pct: 25 },
  { kind: 'inst', when: { t: 'm', v: M('2030-06') }, pct: 15, label: 'Post-handover 1' },
  { kind: 'inst', when: { t: 'm', v: M('2031-06') }, pct: 15, label: 'Post-handover 2' },
];
r = P.compute({ mode: 'exact', price: 2000000, items, fees: { dldPct: 4, dldWhen: 'booking', otherAed: 5000, vatPct: 5 }, today: M('2026-12') });
eq('exact: no errors', r.errors, []);
eq('exact: years', byYear(r), { 2027: 400000, 2028: 300000, 2029: 500000, 2030: 300000, 2031: 300000 });
eq('exact: TBD row kept out of years (200,000)', aed(r.totals.tbdPrincipal), 200000);
eq('exact: post-handover rows flagged', r.rows.filter(x => x.postHandover).length, 2);
eq('exact: VAT 5% on principal only = 100,000', aed(r.totals.vat), 100000);
eq('exact: fees = DLD 80,000 + other 5,000', aed(r.totals.fees), 85000);
eq('exact: cash = price + fees + VAT', aed(r.totals.cash), 2185000);
eq('exact: Q4 2029 shown as quarter, year 2029', [r.rows.find(x => x.kind === 'handover').when, r.years[2].handover], [{ t: 'q', y: 2029, q: 4 }, true]);

// 9) Exact mode: out-of-order entry -> warning, displayed sorted; two bookings -> error
r = P.compute({ mode: 'exact', price: 1000000, items: [items[0], { kind: 'inst', when: { t: 'm', v: M('2028-01') }, pct: 40 }, { kind: 'inst', when: { t: 'm', v: M('2027-06') }, pct: 50 }], fees, today: M('2026-12') });
eq('out of order -> warning', keys(r.warnings).includes('outOfOrder'), true);
eq('out of order -> sorted', r.rows.map(x => P.monthStr(x.when.v)), ['2027-01', '2027-06', '2028-01']);
eq('two bookings -> error', keys(P.compute({ mode: 'exact', price: 1e6, items: [items[0], items[0]], fees, today: 0 }).errors), ['oneBooking']);


// 10) AHS-style: DLD fee attached to the "on signing" line (date TBD) -> fee not placed in a year
r = P.compute({ mode: 'exact', price: 4780000, items: [
  { kind: 'booking', when: { t: 'm', v: M('2027-01') }, pct: 5 }, { kind: 'other', when: { t: 'tbd' }, pct: 20 },
  ...['2027-04','2027-07','2027-10','2028-01','2028-04'].map(d => ({ kind: 'inst', when: { t: 'm', v: M(d) }, pct: 5 })),
  { kind: 'handover', when: { t: 'm', v: M('2028-06') }, pct: 50 }], fees: { dldPct: 4, dldWhen: 'row:1', otherAed: 0, vatPct: 5 }, today: M('2026-12') });
eq('AHS: years principal', byYear(r), { 2027: 956000, 2028: 2868000 });
eq('AHS: DLD on signing line (TBD), not in 2027', [aed(r.years[0].fees), aed(r.totals.tbdFees)], [0, 191200 + 47800]);
eq('AHS: cash = price + 4% + 5% VAT', aed(r.totals.cash), 4780000 + 191200 + 239000);
eq('fee row out of range -> error', keys(P.compute({ mode: 'exact', price: 1e6, items: [items[0]], fees: { dldPct: 4, dldWhen: 'row:5' }, today: 0 }).errors).includes('badFeeRow'), true);


// 11) Registration fee model: total for all parties vs buyer's share (no double counting)
const ref2m = { price: 2000000, items: [{ kind: 'booking', when: { t: 'm', v: M('2027-01') }, pct: 100 }], today: M('2026-12') };
const regRun = f => P.compute({ mode: 'exact', ...ref2m, fees: f });
r = regRun({ regPct: 4, buyerSharePct: 50, regWhen: 'booking', otherAed: 0 });
eq('Dubai DLD standard: AED 2M -> total 80,000, buyer share 40,000', [aed(r.totals.regTotal), aed(r.totals.regBuyer)], [80000, 40000]);
eq('Dubai: only buyer share is in cash', aed(r.totals.cash), 2040000);
r = regRun({ regPct: 2, buyerSharePct: 50, regWhen: 'booking', otherAed: 0 });
eq('Abu Dhabi DARI standard: AED 2M -> total 40,000, buyer share 20,000', [aed(r.totals.regTotal), aed(r.totals.regBuyer)], [40000, 20000]);
r = regRun({ regPct: 4, buyerSharePct: 100, regWhen: 'booking', otherAed: 0 });
eq('override: contract puts all 4% on buyer -> 80,000', aed(r.totals.regBuyer), 80000);
r = regRun({ regPct: 4, buyerSharePct: 50, regWhen: 'booking', otherAed: 4000 });
eq('other fees separate, not added to registration', [aed(r.totals.regBuyer), aed(r.totals.other), aed(r.totals.fees)], [40000, 4000, 44000]);
r = regRun({ regPct: 4, buyerSharePct: 50, regWhen: 'booking', otherAed: 0, vatPct: 5 });
eq('VAT only on price instalments, not on registration', aed(r.totals.vat), 100000);
r = regRun({ regPct: 4, buyerSharePct: 50, regWhen: 'none', otherAed: 4000 });
eq('registration left out -> 0 (and other fees too)', [aed(r.totals.regTotal), aed(r.totals.fees)], [0, 0]);
r = regRun({ regPct: '', buyerSharePct: 50, regWhen: 'booking' });
eq('ADGM manual field empty -> 0, not a guessed figure', aed(r.totals.regTotal), 0);
eq('buyer share 120% -> error', keys(regRun({ regPct: 4, buyerSharePct: 120, regWhen: 'booking' }).errors).includes('badPct'), true);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
