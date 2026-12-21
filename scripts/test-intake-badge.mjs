// Tests for js/intake-badge.js — run: node scripts/test-intake-badge.mjs
import { createRequire } from 'node:module';
const { intakeState, T } = createRequire(import.meta.url)('../js/intake-badge.js');
let f = 0; const eq = (n, g, w) => { const ok = JSON.stringify(g) === JSON.stringify(w); if (!ok) f++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok ? '' : ' got ' + JSON.stringify(g)}`); };
const at = s => Date.parse(s);   // instants
eq('no date -> none', intakeState(null, at('2027-01-01T10:00:00+04:00')), { state: 'none' });
eq('bad date -> none', intakeState('25 Jan', at('2027-01-01T10:00:00+04:00')), { state: 'none' });
eq('10 days before (Dubai) -> open, 10 days', intakeState('2027-01-15', at('2027-01-05T09:00:00+04:00')), { state: 'open', daysLeft: 10 });
eq('same day morning -> last day', intakeState('2027-01-15', at('2027-01-15T00:30:00+04:00')), { state: 'open', daysLeft: 0 });
eq('same day 23:50 Dubai -> still last day', intakeState('2027-01-15', at('2027-01-15T23:50:00+04:00')), { state: 'open', daysLeft: 0 });
eq('next day 00:10 Dubai -> closed', intakeState('2027-01-15', at('2027-01-16T00:10:00+04:00')), { state: 'closed' });
eq('UTC evening before Dubai midnight counted in Dubai time', intakeState('2027-01-25', at('2027-01-25T21:00:00Z')), { state: 'closed' });
eq('25 Jan option, on 21 Dec 2026 -> 35 days', intakeState('2027-01-25', at('2026-12-21T08:00:00+04:00')), { state: 'open', daysLeft: 35 });
eq('15 Jan option, on 21 Dec 2026 -> 25 days', intakeState('2027-01-15', at('2026-12-21T08:00:00+04:00')), { state: 'open', daysLeft: 25 });
eq('labels: days only, no hours', [T.en.left(1), T.en.left(12), T.fa.left(12)], ['1 day left', '12 days left', '۱۲ روز مانده']);

// "New on our site" label: 7 Dubai calendar days from actual publication
{
  const { newState } = createRequire(import.meta.url)('../js/intake-badge.js');
  const at = (iso) => Date.parse(iso);
  const cases = [
    ['no date', newState(null, at('2026-12-22T10:00:00+04:00')), false],
    ['publication day', newState('2026-12-22', at('2026-12-22T08:00:00+04:00')), true],
    ['day 7 (last)', newState('2026-12-22', at('2026-12-28T23:50:00+04:00')), true],
    ['day 8 hidden', newState('2026-12-22', at('2026-12-29T00:10:00+04:00')), false],
    ['before publication hidden', newState('2026-12-22', at('2026-12-21T23:00:00+04:00')), false],
  ];
  for (const [n, got, want] of cases) { eq(n, got, want); }
}
console.log(f ? `${f} failed` : 'all passed'); process.exit(f ? 1 : 0);
