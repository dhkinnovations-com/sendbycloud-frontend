/**
 * Before React: never show Sign in / Sign up if localStorage indicates a session.
 */
(function () {
  function sessionLikely() {
    try {
      var ls = window.localStorage;
      if (ls.getItem('sbc_logged_in') === '1') return true;
      if ((ls.getItem('name') || '').trim()) return true;
      if (ls.getItem('profileImage') || ls.getItem('profilePicture')) return true;
      if (ls.getItem('token')) return true;
      var raw = ls.getItem('persist:root');
      if (raw && raw.indexOf('"isAuthenticated":true') !== -1) return true;
    } catch (e) {}
    return false;
  }

  function hideGuestAuthPills() {
    var root = document.getElementById('root');
    if (!root) return;
    root.querySelectorAll('.global-navbar a[href="/login"], .global-navbar a[href="/register"]').forEach(function (link) {
      var pill = link.parentElement;
      while (pill && pill !== root) {
        if (pill.className && String(pill.className).indexOf('sbc-nav-guest') !== -1) {
          pill.style.setProperty('display', 'none', 'important');
          break;
        }
        if (pill.className && String(pill.className).indexOf('rounded-full') !== -1) {
          pill.style.setProperty('display', 'none', 'important');
          break;
        }
        pill = pill.parentElement;
      }
    });
  }

  function mountBootCapsule() {
    if (!sessionLikely() || document.getElementById('sbc-auth-boot-shim')) return;

    var name = (window.localStorage.getItem('name') || '').trim();
    var img = window.localStorage.getItem('profileImage') || window.localStorage.getItem('profilePicture') || '';

    document.documentElement.classList.add('sbc-has-session');

    var shim = document.createElement('div');
    shim.id = 'sbc-auth-boot-shim';
    shim.setAttribute('aria-hidden', 'true');
    shim.style.cssText =
      'position:fixed;top:14px;right:16px;z-index:80;display:flex;align-items:center;gap:8px;height:44px;padding:0 10px;border-radius:9999px;background:#131316;border:1px solid rgba(255,255,255,.08);box-shadow:0 4px 24px rgba(0,0,0,.35);pointer-events:none;';

    if (img) {
      shim.innerHTML =
        '<img src="' + img.replace(/"/g, '&quot;') + '" alt="" style="width:36px;height:36px;border-radius:9999px;object-fit:cover" referrerpolicy="no-referrer" />' +
        (name
          ? '<span style="display:none;color:#fff;font:700 13px/1 system-ui;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" class="sbc-auth-shim-name">' +
            name.replace(/</g, '&lt;') +
            '</span>'
          : '<span class="sbc-auth-shim-name" style="display:none;width:88px;height:14px;border-radius:9999px;background:rgba(255,255,255,.15)"></span>');
    } else {
      shim.innerHTML =
        '<span style="display:block;width:36px;height:36px;border-radius:9999px;background:rgba(255,255,255,.12)"></span>' +
        (name
          ? '<span style="display:none;color:#fff;font:700 13px/1 system-ui" class="sbc-auth-shim-name">' +
            name.replace(/</g, '&lt;') +
            '</span>'
          : '<span class="sbc-auth-shim-name" style="display:none;width:88px;height:14px;border-radius:9999px;background:rgba(255,255,255,.12)"></span>');
    }

    var style = document.createElement('style');
    style.textContent = '@media(min-width:768px){#sbc-auth-boot-shim .sbc-auth-shim-name{display:block!important}}';
    document.head.appendChild(style);
    document.body.appendChild(shim);
  }

  function run() {
    if (!sessionLikely()) return;
    document.documentElement.classList.add('sbc-has-session');
    hideGuestAuthPills();
    mountBootCapsule();
  }

  if (sessionLikely()) {
    document.documentElement.classList.add('sbc-has-session');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
