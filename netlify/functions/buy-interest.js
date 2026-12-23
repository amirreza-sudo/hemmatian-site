// buy-interest.js — DXB Property Expert (added 2026-12-23)
//
// When a visitor taps "I'm interested" on a Buy match, the site's Apps Script
// looks up the reference code (OP-/RS-/LC- row in the CRM, WEB- site launch),
// and posts the FULL details here — project, developer, unit, owner — so they
// reach AmirReza privately on Telegram (same bot/chat as the lead alerts).
// The visitor never sees these details; the page only knows the reference code.
//
// POST { k, ref, client:{name,phone,email,lang}, clicked:"…", source:"…", details:[[label,value],…] }

const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const SHARED_KEY = 'dxb-buy-interest-2026';   // must match the Apps Script

function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])); }

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: HEADERS, body: '{"ok":false}' };
  let d;
  try { d = JSON.parse(event.body || '{}'); } catch (e) { return { statusCode: 400, headers: HEADERS, body: '{"ok":false}' }; }
  if (d.k !== SHARED_KEY) return { statusCode: 403, headers: HEADERS, body: '{"ok":false}' };
  const token = process.env.TELEGRAM_BOT_TOKEN, chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) { console.error('buy-interest: missing Telegram env'); return { statusCode: 200, headers: HEADERS, body: '{"ok":false}' }; }

  const c = d.client || {};
  const lines = [
    '🔥 <b>Buy interest — website</b> (' + esc(d.ref) + ')',
    '👤 ' + esc(c.name || '—') + (c.phone ? ' · ' + esc(c.phone) : '') + (c.email ? ' · ' + esc(c.email) : '') + (c.lang ? ' · ' + esc(String(c.lang).toUpperCase()) : ''),
    '',
    '👀 <b>Client tapped:</b> ' + esc(d.clicked || ''),
    '📂 <b>Source:</b> ' + esc(d.source || 'unknown'),
  ];
  (Array.isArray(d.details) ? d.details : []).slice(0, 20).forEach(function(p) {
    if (p && p[1] !== '' && p[1] !== undefined && p[1] !== null) lines.push('• <b>' + esc(p[0]) + ':</b> ' + esc(p[1]));
  });
  if (d.warning) lines.push('', '⚠️ ' + esc(d.warning));
  lines.push('', '💬 The client is opening WhatsApp with you now.');

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: lines.join('\n').slice(0, 4000), parse_mode: 'HTML', disable_web_page_preview: true })
    });
    if (!res.ok) { console.error('buy-interest: Telegram HTTP', res.status); return { statusCode: 200, headers: HEADERS, body: '{"ok":false}' }; }
    return { statusCode: 200, headers: HEADERS, body: '{"ok":true}' };
  } catch (e) {
    console.error('buy-interest error:', e && e.message);
    return { statusCode: 200, headers: HEADERS, body: '{"ok":false}' };
  }
};
