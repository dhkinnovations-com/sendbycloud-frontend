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

  function hideGuestMarketingNav() {
    var root = document.getElementById('root');
    if (!root) return;
    root.querySelectorAll('.global-navbar a[href="/secure-file-sharing"]').forEach(function (anchor) {
      var pill = anchor.parentElement;
      while (pill && pill !== root) {
        if (pill.className && String(pill.className).indexOf('items-center') !== -1 && String(pill.className).indexOf('rounded-full') !== -1) {
          pill.style.setProperty('display', 'none', 'important');
          return;
        }
        pill = pill.parentElement;
      }
    });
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

  function removeAuthBootShim() {
    var shim = document.getElementById('sbc-auth-boot-shim');
    if (shim) shim.remove();
  }

  function run() {
    if (!sessionLikely()) return;
    document.documentElement.classList.add('sbc-has-session');
    removeAuthBootShim();
    hideGuestMarketingNav();
    hideGuestAuthPills();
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
