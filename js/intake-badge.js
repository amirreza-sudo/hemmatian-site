/* Office intake badge for launch pages (days only).
 * data-intake="YYYY-MM-DD" is AmirReza's office intake date — NOT a developer deadline.
 * Open through that calendar date in Dubai (UTC+4); no hours/minutes/seconds are shown or invented.
 * After it: the badge turns into a consultation link. With no date, nothing is rendered.
 * Pure function `intakeState` is tested in scripts/test-intake-badge.mjs.
 */
(function (root) {
  'use strict';
  function dubaiDayNumber(ms) { return Math.floor((ms + 4 * 3600e3) / 86400e3); }   // calendar day in UTC+4
  function intakeState(dateStr, nowMs) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || '');
    if (!m) return { state: 'none' };
    var end = Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400e3;      // day number of the intake date
    var today = dubaiDayNumber(nowMs);
    var left = end - today;                                     // 0 = last day
    return left >= 0 ? { state: 'open', daysLeft: left } : { state: 'closed' };
  }
  var T = {
    en: { left: function (n) { return n === 0 ? 'Last day' : n === 1 ? '1 day left' : n + ' days left'; }, closed: 'Office requests closed — book a consultation', isNew: 'New on our site' },
    fa: { left: function (n) { return n === 0 ? 'آخرین روز' : n.toLocaleString('fa-IR') + ' روز مانده'; }, closed: 'مهلت درخواست در دفتر تمام شد — مشاوره بگیرید', isNew: 'جدید در سایت ما' },
    ar: { left: function (n) { return n === 0 ? 'آخر يوم' : n === 1 ? 'يوم واحد متبقٍ' : n.toLocaleString('ar-EG') + ' يوماً متبقية'; }, closed: 'انتهى استقبال الطلبات في المكتب — احجز استشارة', isNew: 'جديد على موقعنا' }
  };
  // "New" label: shown for 7 Dubai calendar days counted from the date the item was actually published on our site.
  function newState(fromStr, nowMs) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromStr || '');
    if (!m) return false;
    var start = Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400e3, d = dubaiDayNumber(nowMs) - start;
    return d >= 0 && d < 7;
  }
  // Live countdown (days / hours / minutes / seconds) to an end instant with explicit offset, e.g. 2027-01-25T23:59:59+04:00
  var C = {
    en: { lbl: 'Office requests close in', u: ['Days', 'Hours', 'Min', 'Sec'] },
    fa: { lbl: 'پایان مهلت درخواست در دفتر', u: ['روز', 'ساعت', 'دقیقه', 'ثانیه'] },
    ar: { lbl: 'ينتهي استقبال الطلبات في المكتب خلال', u: ['يوم', 'ساعة', 'دقيقة', 'ثانية'] }
  };
  function parts(endMs, nowMs) {
    var d = endMs - nowMs; if (!(d > 0)) return null;
    return [Math.floor(d / 864e5), Math.floor(d % 864e5 / 36e5), Math.floor(d % 36e5 / 6e4), Math.floor(d % 6e4 / 1e3)];
  }
  function endOfDubaiDay(dateStr) { return /^\d{4}-\d{2}-\d{2}$/.test(dateStr || '') ? Date.parse(dateStr + 'T23:59:59+04:00') : NaN; }
  var API = { intakeState: intakeState, newState: newState, parts: parts, endOfDubaiDay: endOfDubaiDay, T: T, C: C };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.IntakeBadge = API;
  if (typeof document === 'undefined') return;
  function pageLang() { var l = (document.documentElement.lang || 'en').slice(0, 2); return T[l] ? l : 'en'; }
  function run() {
    document.querySelectorAll('[data-new-from]').forEach(function (el) {
      if (newState(el.getAttribute('data-new-from'), Date.now())) { el.textContent = (T[pageLang()] || T.en).isNew; el.hidden = false; } else el.remove();
    });
    var bySlug = document.querySelectorAll('[data-intake-slug]');
    if (bySlug.length && typeof fetch === 'function') {
      fetch('/launches/intake.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (map) {
        bySlug.forEach(function (el) { var v = map[el.getAttribute('data-intake-slug')]; if (!v) { el.remove(); return; } el.removeAttribute('data-intake-slug'); if (el.classList.contains('cdn')) el.setAttribute('data-cd-end', v + 'T23:59:59+04:00'); else el.setAttribute('data-intake', v); });
        intake();
      }).catch(function () { bySlug.forEach(function (el) { el.remove(); }); });
    }
    intake();
  }
  function num(n, lang) { var s = String(n).padStart(2, '0'); return lang === 'fa' ? s.replace(/\d/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'[c]; }) : lang === 'ar' ? s.replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[c]; }) : s; }
  var live = [];
  function countdowns() {
    if (!document.getElementById('cdn-css')) { var st = document.createElement('style'); st.id = 'cdn-css'; st.textContent = '.cdn{margin:6px 0 12px}.cdn-l{font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#f59e0b;margin-bottom:7px;font-weight:600}html[lang=fa] .cdn-l,html[lang=ar] .cdn-l{letter-spacing:0;font-size:12.5px;text-transform:none}.cdn-b{display:flex;gap:8px}.cdn-b>div{min-width:60px;text-align:center;background:rgba(5,5,5,.6);border:1px solid rgba(245,158,11,.45);border-radius:6px;padding:9px 6px}.cdn-b b{display:block;font:700 25px/1 Inter,Vazirmatn,sans-serif;color:#fff;font-variant-numeric:tabular-nums}.cdn-b span{display:block;font-size:9.5px;letter-spacing:1px;text-transform:uppercase;color:rgba(255,255,255,.62);margin-top:5px}html[lang=fa] .cdn-b span,html[lang=ar] .cdn-b span{letter-spacing:0;font-size:11px}.cdn-n{font-size:12px;color:rgba(255,255,255,.55);margin-top:7px}.cdn-closed a{color:#8fb866;font-weight:600}@media(max-width:600px){.cdn-b{gap:4px;max-width:100%}.cdn-b>div{flex:1 1 0;min-width:0;max-width:60px;padding:7px 2px}.cdn-b b{font-size:17px}.cdn-b span{font-size:8.5px}html[lang=fa] .cdn-b span,html[lang=ar] .cdn-b span{font-size:10px}}'; document.head.appendChild(st); }
    document.querySelectorAll('.cdn[data-cd-end]:not([data-cd-on])').forEach(function (el) {
      var lang = el.getAttribute('data-lang') || pageLang(), c = C[lang] || C.en, end = Date.parse(el.getAttribute('data-cd-end'));
      if (isNaN(end)) { el.remove(); return; }
      el.setAttribute('data-cd-on', '1');
      el.innerHTML = '<div class="cdn-l">' + c.lbl + '</div><div class="cdn-b">' + c.u.map(function (u) { return '<div><b>--</b><span>' + u + '</span></div>'; }).join('') + '</div>' + (el.getAttribute('data-cd-note') ? '<div class="cdn-n">' + el.getAttribute('data-cd-note') + '</div>' : '');
      live.push({ el: el, end: end, lang: lang });
    });
    tick();
  }
  function tick() {
    var now = Date.now();
    live = live.filter(function (x) {
      var v = parts(x.end, now);
      if (!v) { var t = T[x.lang] || T.en; x.el.innerHTML = '<a href="' + (x.el.getAttribute('data-consult') || '/#contact') + '">' + t.closed + '</a>'; x.el.classList.add('cdn-closed'); return false; }
      var bs = x.el.querySelectorAll('.cdn-b b'); for (var i = 0; i < 4; i++) bs[i].textContent = num(v[i], x.lang);
      return true;
    });
  }
  setInterval(function () { if (live.length) tick(); }, 1000);
  function intake() {
    countdowns();
    document.querySelectorAll('[data-intake]').forEach(function (el) {
      var lang = el.getAttribute('data-lang') || pageLang(), s = intakeState(el.getAttribute('data-intake'), Date.now()), t = T[lang] || T.en;
      var d = el.querySelector('.ib-d');
      if (s.state === 'open' && d) d.textContent = t.left(s.daysLeft);
      if (s.state === 'closed') { el.innerHTML = '<a href="' + (el.getAttribute('data-consult') || '/#contact') + '">' + t.closed + '</a>'; el.classList.add('ib-closed'); }
      if (s.state === 'none') el.remove();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})(typeof window !== 'undefined' ? window : globalThis);
