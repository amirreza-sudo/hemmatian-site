// geo.js — DXB Property Expert (added 2026-12-13)
//
// Returns only the visitor's 2-letter country code, read from the headers Netlify
// adds to every request. Used by the Meta Pixel consent logic in index.html to show
// the cookie notice only where it is legally required (EU/EEA, UK, Switzerland).
// Nothing is stored or logged; no IP address is returned.

exports.handler = async (event) => {
  const h = event.headers || {};
  let country = (h['x-country'] || h['x-nf-country'] || h['cf-ipcountry'] || '').toUpperCase();
  if (!country && h['x-nf-geo']) {
    try {
      const geo = JSON.parse(Buffer.from(h['x-nf-geo'], 'base64').toString('utf8'));
      country = String((geo.country && (geo.country.code || geo.country)) || '').toUpperCase();
    } catch (e) { /* ignore */ }
  }
  if (!/^[A-Z]{2}$/.test(country)) country = '';
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'private, no-store',
    },
    body: JSON.stringify({ country }),
  };
};
