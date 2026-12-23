// email-verify.js — DXB Property Expert (added 2026-12-23)
//
// 6-digit email verification used by every form on the site.
//   POST { action:'send',  email, lang }          -> { ok, token }   (emails the code)
//   POST { action:'check', email, code, token }   -> { ok, verified, proof }
// Stateless: the code is never stored. The token carries the email, the expiry
// and an HMAC of (email, code, expiry); "check" recomputes it. "proof" is an HMAC
// of the email that the page keeps so the same device is not asked again, and
// that submit-lead can show as "email verified" on the lead alert.
// The code is sent from amirreza@dxbpropertyexpert.com through Brevo
// (domain authenticated in Brevo). The HMAC key is EMAIL_CODE_SECRET if set,
// otherwise derived from BREVO_API_KEY — no new environment variable needed.

const crypto = require('crypto');
const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const TTL_MS = 10 * 60 * 1000;
const lastSend = new Map();   // warm-instance throttle: email -> time
const tries = new Map();      // warm-instance wrong-code counter: token -> count

function key() {
  const base = process.env.EMAIL_CODE_SECRET || process.env.BREVO_API_KEY || '';
  return crypto.createHash('sha256').update('dxb-email-verify|' + base).digest();
}
function hmac(s) { return crypto.createHmac('sha256', key()).update(s).digest('base64url'); }
function normEmail(e) { return String(e || '').trim().toLowerCase(); }
function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 200; }
function proofFor(email) { return hmac('verified|' + normEmail(email)); }
function safeEq(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }

const TEXT = {
  en: { subj: 'Your code: {c} — DXB Property Expert', h: 'Your verification code', p: 'Enter this code on dxbpropertyexpert.com to confirm your email. It is valid for 10 minutes.', ig: 'If you did not request it, you can ignore this email.', dir: 'ltr' },
  fa: { subj: 'کد تأیید شما: {c} — DXB Property Expert', h: 'کد تأیید شما', p: 'این کد را در سایت dxbpropertyexpert.com وارد کنید تا ایمیل شما تأیید شود. این کد ۱۰ دقیقه اعتبار دارد.', ig: 'اگر شما درخواست نکرده‌اید، این ایمیل را نادیده بگیرید.', dir: 'rtl' },
  ar: { subj: 'رمزك: {c} — DXB Property Expert', h: 'رمز التحقق الخاص بك', p: 'أدخل هذا الرمز في موقع dxbpropertyexpert.com لتأكيد بريدك الإلكتروني. الرمز صالح لمدة 10 دقائق.', ig: 'إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة.', dir: 'rtl' }
};

async function sendCode(email, code, lang) {
  const t = TEXT[lang] || TEXT.en;
  const html = '<div dir="' + t.dir + '" style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:28px 24px;color:#111">' +
    '<div style="font-size:13px;letter-spacing:1px;color:#888;margin-bottom:18px">AmirReza Hemmatian · DXB Property Expert</div>' +
    '<div style="font-size:18px;font-weight:700;margin-bottom:12px">' + t.h + '</div>' +
    '<div style="font-size:34px;font-weight:700;letter-spacing:8px;padding:16px 0;direction:ltr;text-align:center;border:1px solid #e5e5e5;border-radius:4px;margin:8px 0 16px">' + code + '</div>' +
    '<div style="font-size:14px;line-height:1.7;color:#333">' + t.p + '</div>' +
    '<div style="font-size:12px;line-height:1.6;color:#999;margin-top:18px">' + t.ig + '</div></div>';
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'AmirReza | DXB Property Expert', email: 'amirreza@dxbpropertyexpert.com' },
      to: [{ email }],
      subject: t.subj.replace('{c}', code),
      htmlContent: html,
      textContent: t.h + ': ' + code + '\n\n' + t.p + '\n' + t.ig,
      tags: ['email-verification']
    })
  });
  if (!res.ok) throw new Error('Brevo HTTP ' + res.status + ' ' + (await res.text()).slice(0, 200));
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: HEADERS, body: '{"ok":false}' };
  let d = {};
  try { d = JSON.parse(event.body || '{}'); } catch (e) {}
  const email = normEmail(d.email);
  if (!validEmail(email)) return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: false, reason: 'email' }) };

  if (d.action === 'send') {
    if (!process.env.BREVO_API_KEY) return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: false, reason: 'config' }) };
    const last = lastSend.get(email) || 0;
    if (Date.now() - last < 25000) return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: false, reason: 'wait' }) };
    lastSend.set(email, Date.now());
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const exp = Date.now() + TTL_MS;
    const token = Buffer.from(JSON.stringify({ e: email, x: exp, h: hmac(email + '|' + code + '|' + exp) })).toString('base64url');
    try {
      await sendCode(email, code, String(d.lang || 'en').slice(0, 2));
      return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true, token }) };
    } catch (e) {
      console.error('email-verify send error:', e && e.message);
      return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: false, reason: 'send' }) };
    }
  }

  if (d.action === 'check') {
    const code = String(d.code || '').replace(/\D/g, '');
    let t = null;
    try { t = JSON.parse(Buffer.from(String(d.token || ''), 'base64url').toString('utf8')); } catch (e) {}
    if (!t || t.e !== email || !t.x || !t.h) return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true, verified: false, reason: 'token' }) };
    if (Date.now() > t.x) return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true, verified: false, reason: 'expired' }) };
    const tk = String(d.token).slice(-24), n = tries.get(tk) || 0;
    if (n >= 6) return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true, verified: false, reason: 'tries' }) };
    if (code.length !== 6 || !safeEq(hmac(email + '|' + code + '|' + t.x), t.h)) {
      tries.set(tk, n + 1);
      return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true, verified: false, reason: 'code' }) };
    }
    return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true, verified: true, proof: proofFor(email) }) };
  }

  return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: false, reason: 'action' }) };
};

exports.proofFor = proofFor;
