// pc-locations.js — DXB Property Expert (added 2026-12-20)
//
// Type-ahead search for the Price Checker's "Project / Building" and "Area"
// fields. Proxies Property Finder's public location search (the same one their
// own search box uses), so every Dubai tower, project, community and
// sub-community they list is searchable, and new ones appear automatically.
//
// GET ?q=jumeirah%20living[&kind=area]
//   -> { ok:true, items:[{ name, type, path, slug, community, communitySlug }] }
// kind=area keeps only communities / sub-communities.
//
// Fails soft: on any error returns { ok:false, items:[] } with HTTP 200 and the
// page falls back to its own built-in list of areas and projects.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
  'Cache-Control': 'public, max-age=3600'
};
const cache = new Map(); // warm-instance cache: query -> {at, items}
const TTL = 6 * 60 * 60 * 1000;

function slugify(s) {
  return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function mapItem(a) {
  const parts = String(a.path_name || '').split(',').map(s => s.trim()).filter(Boolean);
  if (parts[0] && parts[0].toLowerCase() === 'dubai') parts.shift();
  const type = String(a.location_type || '').toUpperCase();
  const isCommunity = type === 'COMMUNITY';
  const community = isCommunity ? a.name : (parts[0] || '');
  let communitySlug = '';
  const link = a.links && a.links.community_insights_page_link;
  if (isCommunity) communitySlug = a.current_language_slug || a.url_slug || '';
  else if (link && /\/dubai\/([^/?#]+)/.test(link)) communitySlug = link.match(/\/dubai\/([^/?#]+)/)[1];
  else if (community) communitySlug = slugify(community);
  return {
    name: a.name,
    type,
    path: parts.join(', '),
    slug: a.current_language_slug || a.url_slug || '',
    community,
    communitySlug
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS, body: '' };
  const p = event.queryStringParameters || {};
  const q = String(p.q || '').trim().slice(0, 60);
  const areaOnly = p.kind === 'area';
  if (q.length < 2) return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: true, items: [] }) };

  const key = (areaOnly ? 'a:' : 'p:') + q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) {
    return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: true, items: hit.items, cached: true }) };
  }

  // (2026-12-23) If the full text finds nothing — e.g. "Orise by Beyond", where the
  // developer's name is not part of the project name — retry with fewer words.
  async function search(text) {
    const url = 'https://www.propertyfinder.ae/b2c-location/api/v1/en/locations?locale=en&filters.name=' +
      encodeURIComponent(text) + '&pagination.limit=25';
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; DXBPropertyExpertBot/1.0; +https://dxbpropertyexpert.com)',
          'Accept': 'application/json'
        },
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error('http ' + res.status);
      const j = await res.json();
      return ((j && j.data && j.data.attributes) || [])
        .filter(a => a && a.name && a.url_city_slug_value && a.url_city_slug_value.en === 'dubai');
    } finally { clearTimeout(timer); }
  }
  try {
    const words = q.split(/\s+/).filter(Boolean);
    let raw = await search(q);
    for (let n = words.length - 1; !raw.length && n >= 1; n--) {
      const shorter = words.slice(0, n).join(' ');
      if (shorter.length < 2) break;
      raw = await search(shorter);
    }
    let items = raw
      .filter(a => String(a.location_type || '').toUpperCase() !== 'CITY')
      .map(mapItem)
      .filter(i => i.slug);
    if (areaOnly) items = items.filter(i => i.type === 'COMMUNITY' || i.type === 'SUBCOMMUNITY');
    items = items.slice(0, 12);
    cache.set(key, { at: Date.now(), items });
    return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: true, items }) };
  } catch (e) {
    return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: false, items: [], reason: String((e && e.message) || e) }) };
  }
};
