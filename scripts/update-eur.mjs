#!/usr/bin/env node
/* update-eur.mjs — runs first on every Netlify deploy (the rate update deploys at least twice a week).
 * Puts the latest European Central Bank EUR/USD reference rate and its date into index.html (EUR_USD, EUR_DATE).
 * If the ECB cannot be reached or the figure looks wrong, the committed rate and its own date stay. Never fails the deploy.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LINE = /const EUR_USD=([\d.]+), EUR_DATE='(\d{4}-\d{2}-\d{2})';/;
// returns the new html, or null when the rate must be left as it is
export function applyEcb(html, xml) {
  const cur = html.match(LINE), d = xml.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/), r = xml.match(/currency=['"]USD['"]\s+rate=['"]([\d.]+)['"]/);
  if (!cur || !d || !r) return null;
  const rate = +r[1];
  if (!(rate > 0) || Math.abs(rate / +cur[1] - 1) > 0.15 || d[1] < cur[2]) return null;   // wrong or older than what we have
  return html.replace(LINE, `const EUR_USD=${rate}, EUR_DATE='${d[1]}';`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const f = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html');
  try {
    const res = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const out = applyEcb(fs.readFileSync(f, 'utf8'), await res.text());
    if (out) { fs.writeFileSync(f, out); console.log('[eur] ' + out.match(LINE)[0]); } else console.log('[eur] kept the committed rate (unexpected or older ECB data)');
  } catch (e) { console.log('[eur] kept the committed rate: ' + e.message); }
}
