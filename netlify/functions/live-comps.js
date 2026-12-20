// live-comps.js — DXB Property Expert
//
// Live, per-visitor cross-check against Property Finder's public sale-transactions
// pages (DLD-sourced, server-rendered -- no login required). Called by the Price
// Checker in index.html on every submission.
//
// v2 (2026-07-18): no longer limited to a fixed list of 10 areas. Any area name
// the visitor types (including free text via the "Other" field) is resolved to a
// Property Finder URL slug dynamically -- a few known-good mappings are tried
// first (fast path), then a handful of slug guesses derived from the text itself.
// Whichever candidate actually returns real transaction data wins; if none do, we
// fail soft exactly as before. This also adds project/building-level filtering:
// if the visitor's project name matches transactions for that specific building,
// those are used instead of the area-wide average.
//
// Why only Property Finder and not Bayut too: Bayut's equivalent transactions page
// renders its table client-side via JavaScript, so a lightweight serverless fetch
// only sees an empty shell -- there is no real data to parse without running a full
// headless browser per visitor, which is too slow/fragile for a live request path.
// Bayut, Property Monitor and DXB Interact (the latter two need a personal login)
// are instead refreshed on the twice-weekly Cowork scheduled task directly into
// index.html's static MKT dataset.
//
// This function fails soft on every error path: any problem (no working slug,
// fetch timeout, HTTP error, unparsable page) returns { ok:false, reason } with
// HTTP 200, and the frontend falls back to the static MKT/CITY_BENCH figures
// already baked into index.html. Nothing here should ever be able to break the
// Price Checker.

// Known-good area-name -> Property Finder URL slug mappings, confirmed manually.
// Tried first (fast path, no guessing needed) before falling back to dynamic
// slug candidates for anything not listed here -- including free-text area names
// typed via the site's "Other" field.
const AREA_SLUGS = {
  'Business Bay': 'business-bay',
  'Downtown Dubai': 'downtown-dubai',
  'Dubai Marina': 'dubai-marina',
  'Dubai Hills Estate': 'dubai-hills-estate',
  'Palm Jumeirah': 'palm-jumeirah',
  'DAMAC Hills': 'damac-hills',
  'MBR City / Meydan': 'mohammed-bin-rashid-city',
  'JLT': 'jumeirah-lake-towers',
  'DIFC': 'difc',
  'JVT': 'jumeirah-village-triangle',
  // Added 2026-08-27 (Price Checker accuracy fix, PR TBD) — each slug below was
  // manually confirmed live against propertyfinder.ae before being hardcoded here,
  // per the "never guess a slug for the fast-path map itself" rule above.
  'The Valley': 'the-valley',
  'Arabian Ranches': 'arabian-ranches',
  'Town Square': 'town-square',
  'Al Furjan': 'al-furjan',
  'DAMAC Hills 2': 'damac-hills-2',
  // Added 2026-12-20 (site area names that differ from Property Finder's)
  'JVC (Jumeirah Village Circle)': 'jumeirah-village-circle',
  'JBR (Jumeirah Beach Residence)': 'jumeirah-beach-residence',
  'Dubai South': 'dubai-south-dubai-world-central',
  'Barsha Heights (TECOM)': 'barsha-heights-tecom'
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json'
};

function jsonResponse(body) {
  return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(body) };
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Build an ordered list of slug candidates to try for a given area name.
function slugCandidates(area) {
  const candidates = [];
  if (AREA_SLUGS[area]) candidates.push(AREA_SLUGS[area]);
  const parenMatch = area.match(/\(([^)]+)\)/);
  const withoutParen = area.replace(/\([^)]*\)/g, ' ').trim();
  if (parenMatch) candidates.push(slugify(parenMatch[1]));
  // Added 2026-08-27: visitors very often type the developer name along with the
  // community when filling in the free-text "Other" area field -- e.g. "The Valley
  // by Emaar" or "Damac Hills by Damac". Property Finder's own slugs never include
  // the developer, so a trailing " by <Developer>" (and any sub-community suffix
  // after a comma, e.g. "The Valley, Al Yufrah 1") broke slug resolution entirely
  // and silently fell back to the (much less accurate) citywide benchmark. Strip
  // both before falling back to the raw guesses.
  const withoutDeveloper = withoutParen.replace(/\s+by\s+[a-z][a-z .]*$/i, '').trim();
  const beforeComma = withoutDeveloper.split(',')[0].trim();
  if (beforeComma && beforeComma !== withoutDeveloper) candidates.push(slugify(beforeComma));
  if (withoutDeveloper && withoutDeveloper !== withoutParen) candidates.push(slugify(withoutDeveloper));
  candidates.push(slugify(withoutParen));
  candidates.push(slugify(area));
  // de-dupe while preserving order
  return candidates.filter((c, i) => c && candidates.indexOf(c) === i);
}

// Map the Price Checker's "Property Type" field to the category labels Property
// Finder uses on its transaction rows, so an area-wide average is never diluted
// by mixing villas/townhouses in with apartments (or vice versa) when no specific
// project match is found. Added 2026-08-27.
function typeCategory(type) {
  const t = String(type || '').toLowerCase();
  if (t === 'villa' || t === 'townhouse') return ['Villa', 'Townhouse'];
  return ['Apartment', 'Hotel Apartment']; // Apartment, Penthouse, Duplex all sell as "Apartment" rows on PF
}

function normalize(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

async function fetchPage(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; DXBPropertyExpertBot/1.0; +https://dxbpropertyexpert.com)',
        'Accept': 'text/html'
      },
      signal: controller.signal
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    return await res.text();
  } catch (e) {
    clearTimeout(timeout);
    return null;
  }
}

// Rewritten 2026-08-28 (Price Checker accuracy fix, round 2). The previous regex
// assumed decimal-point numbers (e.g. "1234.56") and a single trailing size
// column. Live-checked against the actual page on 2026-08-28: Property Finder's
// current table is Date | Location | Sold price | Price/ft² | Completion Status |
// Property Type | Bedrooms | Plot size (ft²) | Built-up area (ft²) -- all numbers
// are comma-grouped INTEGERS (no decimals), and there are two size columns. For
// villas/townhouses "Plot size" is the basis their displayed Price/ft² is computed
// from; for apartments the "Plot size" column actually holds the unit's own size
// and "Built-up area" shows "-". Anchoring on the fixed tokens (Ready/Off-plan,
// the property-type word, the beds pattern) after the price+psf pair, same
// approach as before, just with the corrected number format and column order.
function parseRows(text) {
  const rowRe = /([\d,]{4,15})\s+([\d,]{1,7})\s+(Ready|Off-plan)\s+(Apartment|Villa|Townhouse|Hotel Apartment|Land)\s+(Studio|\d Beds?)\s+([\d,]{1,7})\s+([\d,]{1,7}|-)/g;
  let m, comps = [], lastEnd = 0;
  while ((m = rowRe.exec(text)) && comps.length < 40) {
    const label = text.slice(lastEnd, m.index).trim().slice(-140);
    lastEnd = rowRe.lastIndex;
    const dateMatch = label.match(/(\d{1,2}\s+[A-Z][a-z]{2}\s+.?\d{2,4})/);
    // "location" strips the date prefix so the frontend can show a clean
    // project/community name (e.g. "Elora The Valley") instead of the raw
    // "27 Aug '26 Elora The Valley" text.
    const location = dateMatch ? label.slice(dateMatch.index + dateMatch[0].length).trim() : label;
    const builtUpRaw = m[7];
    comps.push({
      label,
      location,
      date: dateMatch ? dateMatch[1] : null,
      priceAED: parseInt(m[1].replace(/,/g, ''), 10),
      psf: parseInt(m[2].replace(/,/g, ''), 10),
      status: m[3],
      type: m[4],
      beds: m[5],
      // The size the displayed Price/ft² is actually based on (plot size for
      // villas/townhouses; the apartment's own unit size for apartments).
      sizeSqft: parseInt(m[6].replace(/,/g, ''), 10),
      builtUpAreaSqft: builtUpRaw === '-' ? null : parseInt(builtUpRaw.replace(/,/g, ''), 10)
    });
  }
  return comps;
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}

// ── v3 (2026-12-20) ─────────────────────────────────────────────────────────
// Property Finder changed its transactions pages (Dec 2026): the old text table
// that parseRows() read no longer exists in the HTML, so every live check was
// silently failing and falling back to the static MKT table. The same data is
// now in the page's structured __NEXT_DATA__ JSON (props.pageProps.list
// .transactionList), which is far more reliable to read. v3:
//  * reads that JSON (parseRows() kept only as a fallback);
//  * resolves the exact building/project through Property Finder's own location
//    search (or takes the exact slug the Price Checker's type-ahead already
//    picked), so "Jumeirah Living" in World Trade Center is found directly;
//  * uses that building's own sales when there are enough (>=3 of the same
//    property type), otherwise the community's;
//  * prefers same-bedroom sales when there are >=3 of them;
//  * uses the median price/sqft, so one odd sale can't skew the result.

const PF = 'https://www.propertyfinder.ae';
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; DXBPropertyExpertBot/1.0; +https://dxbpropertyexpert.com)' };

async function fetchJson(url, ms) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms || 4000);
  try {
    const r = await fetch(url, { headers: Object.assign({ Accept: 'application/json' }, UA), signal: c.signal });
    clearTimeout(t); return r.ok ? await r.json() : null;
  } catch (e) { clearTimeout(t); return null; }
}

async function pfSearch(q) {
  if (!q || q.length < 2) return [];
  const j = await fetchJson(PF + '/b2c-location/api/v1/en/locations?locale=en&filters.name=' + encodeURIComponent(q) + '&pagination.limit=20');
  const raw = (j && j.data && j.data.attributes) || [];
  return raw.filter(a => a && a.url_city_slug_value && a.url_city_slug_value.en === 'dubai').map(a => {
    const parts = String(a.path_name || '').split(',').map(x => x.trim()).filter(Boolean);
    if (parts[0] && parts[0].toLowerCase() === 'dubai') parts.shift();
    const link = a.links && a.links.community_insights_page_link;
    const type = String(a.location_type || '').toUpperCase();
    let cs = '';
    if (type === 'COMMUNITY') cs = a.current_language_slug;
    else if (link && /\/dubai\/([^/?#]+)/.test(link)) cs = link.match(/\/dubai\/([^/?#]+)/)[1];
    return { name: a.name, type, slug: a.current_language_slug, community: type === 'COMMUNITY' ? a.name : (parts[0] || ''), communitySlug: cs };
  });
}

function wordsOf(s) { return normalize(s).split(' ').filter(w => w.length > 1); }
function allIn(words, s) { const n = ' ' + normalize(s) + ' '; return words.length && words.every(w => n.indexOf(w) !== -1); }

function bedsNum(b) {
  const s = String(b || '').toLowerCase();
  if (!s) return null;
  if (s.indexOf('studio') !== -1) return 0;
  const m = s.match(/(\d+)/); return m ? parseInt(m[1], 10) : null;
}

async function fetchTxPage(slug, page) {
  const html = await fetchPage(PF + '/en/transactions/sold/dubai/' + slug + (page > 1 ? '?page=' + page : ''));
  if (!html) return null;
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (m) {
    try {
      const pp = JSON.parse(m[1]).props.pageProps;
      const list = (pp && pp.list) || {};
      return { tx: Array.isArray(list.transactionList) ? list.transactionList : [], pages: list.totalPageCount || 1, structured: true };
    } catch (e) { /* fall through to legacy */ }
  }
  // Legacy text-table fallback (pre-Dec-2026 page format)
  const rows = parseRows(stripTags(html)).map(c => ({
    price: c.priceAED, pricePerSqft: c.psf, propertyType: c.type,
    bedrooms: /studio/i.test(c.beds) ? 0 : parseInt(c.beds, 10), plotArea: c.sizeSqft,
    builtupArea: c.builtUpAreaSqft, transactionDate: c.date, locationName: c.location, status: c.status
  }));
  return { tx: rows, pages: 1, structured: false };
}

async function fetchTx(slug, maxPages) {
  const first = await fetchTxPage(slug, 1);
  if (!first) return null;
  let tx = first.tx.slice();
  const extra = [];
  for (let p = 2; p <= Math.min(first.pages, maxPages || 3); p++) extra.push(fetchTxPage(slug, p));
  (await Promise.all(extra)).forEach(r => { if (r) tx = tx.concat(r.tx); });
  return tx.filter(t => t && !t.isBulkTransaction && t.price > 0 && t.pricePerSqft > 0);
}

function pickSample(tx, propType, beds) {
  const cats = propType ? typeCategory(propType) : null;
  let s = cats ? tx.filter(t => cats.indexOf(t.propertyType) !== -1) : tx.slice();
  const typeOk = s.length > 0;
  if (!typeOk) s = tx.slice();
  let bedsMatched = false;
  if (beds !== null) {
    const sb = s.filter(t => beds >= 5 ? t.bedrooms >= 5 : t.bedrooms === beds);
    if (sb.length >= 3) { s = sb; bedsMatched = true; }
  }
  return { sample: s, typeFiltered: typeOk && !!cats, bedsMatched };
}

function median(a) {
  const v = a.slice().sort((x, y) => x - y); const n = v.length;
  if (!n) return null; return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
}

function fmtDate(d) {
  if (!d) return null;
  const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(d);
  const mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(m[2], 10) - 1];
  return parseInt(m[3], 10) + ' ' + mon + " '" + m[1].slice(2);
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS_HEADERS, body: '' };
  const p = event.queryStringParameters || {};
  const area = (p.area || '').trim();
  const project = (p.project || '').trim();
  const propType = (p.type || '').trim();
  const beds = bedsNum(p.beds);
  let slug = (p.slug || '').trim().replace(/[^a-z0-9-]/gi, '');
  let areaSlug = (p.areaSlug || '').trim().replace(/[^a-z0-9-]/gi, '');
  let buildingName = project;

  if (!area && !project && !slug) return jsonResponse({ ok: false, reason: 'no-area' });

  try {
    // 1. Resolve the exact building/project if the visitor didn't pick one from the list.
    if (!slug && project) {
      const pw = wordsOf(project), aw = wordsOf(area);
      const hits = (await pfSearch(project)).filter(h => h.type !== 'COMMUNITY' && allIn(pw, h.name));
      const best = hits.find(h => aw.length && (allIn(aw, h.community) || allIn(wordsOf(h.community), area))) || hits[0];
      if (best) { slug = best.slug; buildingName = best.name; if (!areaSlug) areaSlug = best.communitySlug; }
    }
    // 2. Resolve the community.
    if (!areaSlug && area) {
      // Site names like "JVC (Jumeirah Village Circle)": the fast-path map first,
      // then the full name in brackets, then the short name. A community always
      // wins over a building/sub-community that merely contains the same word
      // (e.g. "Marriott Residences JVC" must not be taken for JVC).
      if (AREA_SLUGS[area]) areaSlug = AREA_SLUGS[area];
      const paren = (area.match(/\(([^)]+)\)/) || [])[1];
      const queries = [paren, area.replace(/\([^)]*\)/g, ' ').trim()].filter(Boolean);
      for (let qi = 0; qi < queries.length && !areaSlug; qi++) {
        const aw = wordsOf(queries[qi]);
        const hits = await pfSearch(queries[qi]);
        const best = hits.find(h => h.type === 'COMMUNITY' && normalize(h.name) === normalize(queries[qi])) ||
                     hits.find(h => h.type === 'COMMUNITY' && allIn(aw, h.name)) ||
                     hits.find(h => h.type === 'SUBCOMMUNITY' && normalize(h.name) === normalize(queries[qi])) ||
                     (qi === queries.length - 1 ? hits.find(h => h.type === 'COMMUNITY') : null);
        if (best) areaSlug = best.slug;
      }
      if (!areaSlug) { const c = slugCandidates(area); if (c.length) areaSlug = c[0]; }
    }

    // 3. Building's own sales first, then the community's.
    let used = null, usedSlug = null, matchedProject = false;
    if (slug) {
      const tx = await fetchTx(slug, 3);
      if (tx && tx.length) {
        const pick = pickSample(tx, propType, beds);
        if (pick.typeFiltered && pick.sample.length >= 3) { used = pick; usedSlug = slug; matchedProject = true; }
      }
    }
    if (!used && areaSlug && areaSlug !== slug) {
      const tx = await fetchTx(areaSlug, 3);
      if (tx && tx.length) { used = pickSample(tx, propType, beds); usedSlug = areaSlug; }
    }
    if (!used || !used.sample.length) {
      return jsonResponse({ ok: false, reason: 'no-transactions', area, project, slug, areaSlug });
    }

    const s = used.sample;
    const psfMedian = Math.round(median(s.map(t => t.pricePerSqft)));
    const avgPrice = Math.round(s.reduce((a, t) => a + t.price, 0) / s.length);
    return jsonResponse({
      ok: true,
      area,
      resolvedSlug: usedSlug,
      buildingSlug: slug || null,
      buildingName: matchedProject ? buildingName : null,
      source: 'Property Finder — live DLD-sourced transactions',
      sourceUrl: PF + '/en/transactions/sold/dubai/' + usedSlug,
      asOf: new Date().toISOString().slice(0, 10),
      avgSalePriceAED: avgPrice,
      salesAnalyzed: s.length,
      roiPct: null,
      sampleAvgPsf: psfMedian,
      sampleCount: s.length,
      matchedProject,
      typeFiltered: used.typeFiltered,
      bedsMatched: used.bedsMatched,
      comps: s.slice(0, 5).map(t => ({
        location: t.locationName || buildingName || area,
        priceAED: t.price,
        psf: Math.round(t.pricePerSqft),
        date: fmtDate(t.transactionDate),
        status: t.status || null,
        type: t.propertyType,
        beds: t.bedrooms === 0 ? 'Studio' : (t.bedrooms + (t.bedrooms === 1 ? ' Bed' : ' Beds')),
        sizeSqft: Math.round(t.builtupArea || t.plotArea || (t.price / t.pricePerSqft)),
        builtUpAreaSqft: t.builtupArea ? Math.round(t.builtupArea) : null
      }))
    });
  } catch (e) {
    return jsonResponse({ ok: false, reason: 'error', detail: String((e && e.message) || e), area });
  }
};
