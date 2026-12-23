/* verify-email.js — DXB Property Expert (2026-12-23)
   One-time 6-digit email verification for every form on the site.
   dxbVerifyEmail(email) -> Promise<boolean>
     - resolves true at once if this email was already verified on this device;
     - otherwise sends a code (netlify/functions/email-verify), shows a small
       window to enter it, and resolves true when it is correct (false if the
       visitor closes the window).
   dxbIsVerified(email) -> boolean, dxbEmailProof(email) -> proof string or ''.
   Text follows the page language (<html lang>): en / fa / ar. */
(function () {
  var KEY = 'dxb_verified_emails';
  var T = {
    en: { h: 'Confirm your email', p: 'We sent a 6-digit code to', ok: 'Confirm', resend: 'Send the code again', wait: 'Send again in {s}s', change: 'Change email', sending: 'Sending the code...', checking: 'Checking...', bad: 'That code is not correct. Please check and try again.', expired: 'This code has expired. Please send a new one.', tries: 'Too many tries. Please send a new code.', fail: 'We could not send the code right now. Please check the email address or try again in a moment.', spam: 'Not in your inbox? Check Spam / Promotions.', close: 'Close' },
    fa: { h: 'تأیید ایمیل', p: 'یک کد ۶ رقمی فرستادیم به', ok: 'تأیید', resend: 'ارسال دوباره‌ی کد', wait: 'ارسال دوباره تا {s} ثانیه‌ی دیگر', change: 'اصلاح ایمیل', sending: 'در حال ارسال کد...', checking: 'در حال بررسی...', bad: 'کد درست نیست. لطفاً دوباره بررسی کنید.', expired: 'اعتبار این کد تمام شده. لطفاً کد جدید بگیرید.', tries: 'تعداد تلاش‌ها زیاد شد. لطفاً کد جدید بگیرید.', fail: 'الان نتوانستیم کد را بفرستیم. لطفاً آدرس ایمیل را بررسی کنید یا چند لحظه بعد دوباره امتحان کنید.', spam: 'در صندوق ورودی نیست؟ پوشه‌ی Spam یا Promotions را نگاه کنید.', close: 'بستن' },
    ar: { h: 'تأكيد البريد الإلكتروني', p: 'أرسلنا رمزاً من 6 أرقام إلى', ok: 'تأكيد', resend: 'إرسال الرمز مرة أخرى', wait: 'إعادة الإرسال بعد {s} ثانية', change: 'تعديل البريد', sending: 'جارٍ إرسال الرمز...', checking: 'جارٍ التحقق...', bad: 'الرمز غير صحيح. يرجى المحاولة مرة أخرى.', expired: 'انتهت صلاحية هذا الرمز. يرجى طلب رمز جديد.', tries: 'محاولات كثيرة. يرجى طلب رمز جديد.', fail: 'تعذّر إرسال الرمز الآن. يرجى التحقق من البريد أو المحاولة بعد قليل.', spam: 'لم تجده في البريد الوارد؟ تحقق من مجلد Spam أو Promotions.', close: 'إغلاق' }
  };
  function lang() { var l = (document.documentElement.lang || 'en').slice(0, 2); return T[l] ? l : 'en'; }
  function norm(e) { return String(e || '').trim().toLowerCase(); }
  function store() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(email, proof) { try { var s = store(); s[norm(email)] = proof || '1'; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  window.dxbIsVerified = function (email) { return !!store()[norm(email)]; };
  window.dxbEmailProof = function (email) { return store()[norm(email)] || ''; };

  function css() {
    if (document.getElementById('dxbv-css')) return;
    var st = document.createElement('style'); st.id = 'dxbv-css';
    st.textContent = '#dxbv{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,Vazirmatn,Tahoma,sans-serif}' +
      '#dxbv .b{background:#fff;color:#111;width:100%;max-width:380px;border-radius:6px;padding:26px 22px 20px;box-shadow:0 20px 50px rgba(0,0,0,.25);position:relative}' +
      '#dxbv h3{font-size:17px;font-weight:700;margin:0 0 8px}#dxbv .p{font-size:13px;color:#555;line-height:1.6;margin:0 0 4px}#dxbv .e{font-size:13px;font-weight:600;direction:ltr;unicode-bidi:embed;word-break:break-all}' +
      '#dxbv input{width:100%;box-sizing:border-box;font-size:26px;letter-spacing:10px;text-align:center;padding:12px;border:1px solid rgba(0,0,0,.15);border-radius:4px;margin:16px 0 10px;direction:ltr;font-family:inherit;outline:none}#dxbv input:focus{border-color:#111}' +
      '#dxbv .go{width:100%;background:#111;color:#fff;border:none;border-radius:3px;padding:13px;font-size:12px;font-weight:700;letter-spacing:1px;cursor:pointer;font-family:inherit}#dxbv .go[disabled]{opacity:.5;cursor:default}' +
      '#dxbv .m{font-size:12px;min-height:18px;margin:2px 0 8px;line-height:1.5}#dxbv .m.err{color:#b42318}#dxbv .m.inf{color:#888}' +
      '#dxbv .row{display:flex;justify-content:space-between;gap:10px;margin-top:12px;font-size:12px}#dxbv .lnk{background:none;border:none;color:#1f9d55;cursor:pointer;padding:0;font-family:inherit;font-size:12px}#dxbv .lnk[disabled]{color:#aaa;cursor:default}' +
      '#dxbv .x{position:absolute;top:10px;inset-inline-end:12px;background:none;border:none;font-size:20px;color:#999;cursor:pointer}#dxbv .s{font-size:11px;color:#999;margin-top:10px;line-height:1.5}';
    document.head.appendChild(st);
  }

  function api(body) {
    return fetch('/.netlify/functions/email-verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }).catch(function () { return { ok: false, reason: 'net' }; });
  }

  var pending = null;
  window.dxbVerifyEmail = function (email) {
    email = norm(email);
    if (!email) return Promise.resolve(false);
    if (window.dxbIsVerified(email)) return Promise.resolve(true);
    if (pending) return pending;
    pending = new Promise(function (resolve) {
      var t = T[lang()], token = '', timer = null;
      css();
      var w = document.createElement('div'); w.id = 'dxbv';
      w.setAttribute('dir', (lang() === 'en') ? 'ltr' : 'rtl');
      w.innerHTML = '<div class="b" role="dialog" aria-modal="true"><button class="x" aria-label="' + t.close + '">×</button>' +
        '<h3>' + t.h + '</h3><div class="p">' + t.p + '</div><div class="e"></div>' +
        '<input inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" aria-label="code">' +
        '<div class="m inf"></div><button class="go" disabled>' + t.ok + '</button>' +
        '<div class="row"><button class="lnk rs" disabled></button><button class="lnk ch">' + t.change + '</button></div>' +
        '<div class="s">' + t.spam + '</div></div>';
      document.body.appendChild(w);
      var q = function (s) { return w.querySelector(s); };
      var inp = q('input'), go = q('.go'), msg = q('.m'), rs = q('.rs');
      q('.e').textContent = email;
      function say(text, err) { msg.textContent = text || ''; msg.className = 'm ' + (err ? 'err' : 'inf'); }
      function done(ok) { clearInterval(timer); if (w.parentNode) w.parentNode.removeChild(w); pending = null; resolve(ok); }
      function countdown() {
        var s = 30; rs.disabled = true; rs.textContent = t.wait.replace('{s}', s);
        clearInterval(timer); timer = setInterval(function () { s--; if (s <= 0) { clearInterval(timer); rs.disabled = false; rs.textContent = t.resend; } else rs.textContent = t.wait.replace('{s}', s); }, 1000);
      }
      function send() {
        say(t.sending); countdown();
        api({ action: 'send', email: email, lang: lang() }).then(function (r) {
          if (r && r.ok && r.token) { token = r.token; say(''); try { inp.focus(); } catch (e) {} }
          else if (r && r.reason === 'wait') { say(''); }
          else { say(t.fail, true); clearInterval(timer); rs.disabled = false; rs.textContent = t.resend; }
        });
      }
      function check() {
        var code = inp.value.replace(/\D/g, '');
        if (code.length !== 6 || !token) return;
        go.disabled = true; say(t.checking);
        api({ action: 'check', email: email, code: code, token: token }).then(function (r) {
          if (r && r.verified) { save(email, r.proof); done(true); return; }
          go.disabled = false;
          var reason = r && r.reason;
          say(reason === 'expired' ? t.expired : reason === 'tries' ? t.tries : reason === 'net' ? t.fail : t.bad, true);
          inp.select();
        });
      }
      inp.addEventListener('input', function () { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); go.disabled = inp.value.length !== 6; if (inp.value.length === 6) check(); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
      go.addEventListener('click', check);
      rs.addEventListener('click', send);
      q('.ch').addEventListener('click', function () { done(false); });
      q('.x').addEventListener('click', function () { done(false); });
      send();
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 50);
    });
    return pending;
  };

  // Every lead sent to submit-lead carries the proof that its email was
  // confirmed on this device, so AmirReza's lead alert shows "✅ verified".
  var _fetch = window.fetch;
  if (_fetch) window.fetch = function (u, o) {
    try {
      if (typeof u === 'string' && u.indexOf('/.netlify/functions/submit-lead') >= 0 && o && typeof o.body === 'string') {
        var b = JSON.parse(o.body), pr = b && b.email ? window.dxbEmailProof(b.email) : '';
        if (pr && pr !== '1' && !b.emailProof) { b.emailProof = pr; o = Object.assign({}, o, { body: JSON.stringify(b) }); }
      }
    } catch (e) {}
    return _fetch.call(window, u, o);
  };
})();
