/**
 * Runs synchronously before React — no guest auth flash for returning users.
 */
(function () {
  function sessionLikely() {
    try {
      var ls = window.localStorage;
      if (ls.getItem('sbc_logged_in') === '1') return true;
      if (ls.getItem('name')) return true;
      if (ls.getItem('profileImage') || ls.getItem('profilePicture')) return true;
      if (ls.getItem('token')) return true;
      var raw = ls.getItem('persist:root');
      if (raw && raw.indexOf('"isAuthenticated":true') !== -1) return true;
    } catch (e) {
      return false;
    }
    return false;
  }

  if (!sessionLikely()) return;

  document.documentElement.classList.add('sbc-has-session');

  function hideGuestPills() {
    var root = document.getElementById('root');
    if (!root) return;
    root.querySelectorAll('.global-navbar a[href="/login"], .global-navbar a[href="/register"]').forEach(function (link) {
      var track = link.closest('div');
      if (track && track.className && track.className.indexOf('rounded-full') !== -1) {
        track.style.setProperty('visibility', 'hidden', 'important');
      }
    });
  }

  function mountBootShim() {
    if (document.getElementById('sbc-auth-boot-shim')) return;
    var shim = document.createElement('div');
    shim.id = 'sbc-auth-boot-shim';
    shim.setAttribute('aria-hidden', 'true');
    shim.style.cssText =
      'position:fixed;top:14px;right:16px;z-index:80;display:flex;align-items:center;gap:8px;height:44px;padding:0 10px;border-radius:9999px;background:#131316;border:1px solid rgba(255,255,255,.08);box-shadow:0 4px 24px rgba(0,0,0,.35);pointer-events:none;';
    shim.innerHTML =
      '<span style="display:block;width:36px;height:36px;border-radius:9999px;background:rgba(255,255,255,.12);animation:sbc-pulse 1.2s ease-in-out infinite"></span>' +
      '<span style="display:none;width:88px;height:14px;border-radius:9999px;background:rgba(255,255,255,.12);animation:sbc-pulse 1.2s ease-in-out infinite" class="sbc-auth-shim-name"></span>';
    var style = document.createElement('style');
    style.textContent =
      '@keyframes sbc-pulse{0%,100%{opacity:.55}50%{opacity:1}}@media(min-width:768px){#sbc-auth-boot-shim .sbc-auth-shim-name{display:block!important}}';
    document.head.appendChild(style);
    document.body.appendChild(shim);
  }

  function run() {
    hideGuestPills();
    mountBootShim();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
