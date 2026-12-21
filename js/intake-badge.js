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
  var API = { intakeState: intakeState, newState: newState, T: T };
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
        bySlug.forEach(function (el) { var v = map[el.getAttribute('data-intake-slug')]; if (v) { el.setAttribute('data-intake', v); el.removeAttribute('data-intake-slug'); } else el.remove(); });
        intake();
      }).catch(function () { bySlug.forEach(function (el) { el.remove(); }); });
    }
    intake();
  }
  function intake() {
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
