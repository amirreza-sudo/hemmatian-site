// sell-docs.js — DXB Property Expert (added 2026-12-23)
//
// Off-plan resale listings (Buy & Sell → Sell): the seller uploads the developer's
// Statement of Account (SOA) and, if they have it, the developer's resale NOC.
// The Google Apps Script backend only stores the ID and Title Deed/Oqood files,
// so these two documents are sent straight to AmirReza's Telegram (same bot and
// chat as the lead alerts), as files, with the listing summary as caption.
//
// POST { kind:'SOA'|'NOC', name, email, summary, filename, dataUrl }
//   -> { ok:true } | { ok:false, reason }

const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = /^(application\/pdf|image\/(jpeg|jpg|png|webp|heic|heif))$/i;

function esc(s) { return String(s || '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])); }

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: HEADERS, body: '{"ok":false}' };
  let d;
  try { d = JSON.parse(event.body || '{}'); } catch (e) { return { statusCode: 400, headers: HEADERS, body: '{"ok":false,"reason":"bad-json"}' }; }
  const kind = d.kind === 'NOC' ? 'NOC' : 'SOA';
  const m = String(d.dataUrl || '').match(/^data:([^;]+);base64,(.+)$/);
  if (!m || !ALLOWED.test(m[1])) return { statusCode: 200, headers: HEADERS, body: '{"ok":false,"reason":"type"}' };
  const buf = Buffer.from(m[2], 'base64');
  if (!buf.length || buf.length > MAX_BYTES) return { statusCode: 200, headers: HEADERS, body: '{"ok":false,"reason":"size"}' };

  const token = process.env.TELEGRAM_BOT_TOKEN, chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) { console.error('sell-docs: missing Telegram env'); return { statusCode: 200, headers: HEADERS, body: '{"ok":false,"reason":"config"}' }; }

  const ext = (m[1].split('/')[1] || 'pdf').replace('jpeg', 'jpg');
  const safeName = String(d.name || 'Seller').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 40) || 'Seller';
  const filename = `${kind}_${safeName.replace(/\s+/g, '_')}.${ext}`;
  const caption = (`📎 <b>${kind === 'SOA' ? 'Statement of Account (SOA)' : 'Developer NOC'}</b> — off-plan resale listing\n` +
    `👤 ${esc(d.name)}${d.email ? ' · ' + esc(d.email) : ''}\n` +
    (d.summary ? '🏠 ' + esc(d.summary) : '')).slice(0, 1000);

  try {
    const form = new FormData();
    form.append('chat_id', chatId);
    form.append('caption', caption);
    form.append('parse_mode', 'HTML');
    form.append('document', new Blob([buf], { type: m[1] }), filename);
    const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: 'POST', body: form });
    if (!res.ok) { console.error('sell-docs: Telegram HTTP', res.status, (await res.text()).slice(0, 200)); return { statusCode: 200, headers: HEADERS, body: '{"ok":false,"reason":"telegram"}' }; }
    return { statusCode: 200, headers: HEADERS, body: '{"ok":true}' };
  } catch (e) {
    console.error('sell-docs error:', e && e.message);
    return { statusCode: 200, headers: HEADERS, body: '{"ok":false,"reason":"error"}' };
  }
};
