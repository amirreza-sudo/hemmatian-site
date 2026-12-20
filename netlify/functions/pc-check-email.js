// pc-check-email.js — DXB Property Expert (added 2026-12-20)
//
// "Already registered" sign-in for the Price Checker on a new device: the visitor
// types only their email. This checks whether that email is already a contact in
// Brevo (every site registration is added there by submit-lead). It answers only
// { registered: true|false } — never the person's name, phone or anything else.
//
// POST { email }  ->  { ok:true, registered:bool }  (fails soft: { ok:false })

const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: HEADERS, body: '{"ok":false}' };
  let email = '';
  try { email = String(JSON.parse(event.body || '{}').email || '').trim().toLowerCase(); } catch (e) {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true, registered: false }) };
  }
  const key = process.env.BREVO_API_KEY;
  if (!key) return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: false }) };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch('https://api.brevo.com/v3/contacts/' + encodeURIComponent(email), {
      headers: { 'api-key': key, 'Accept': 'application/json' },
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (res.status === 200) return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true, registered: true }) };
    if (res.status === 404) return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true, registered: false }) };
    console.error('pc-check-email: Brevo HTTP', res.status);
    return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: false }) };
  } catch (e) {
    clearTimeout(timer);
    console.error('pc-check-email error:', e && e.message);
    return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: false }) };
  }
};
