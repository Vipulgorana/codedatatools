/* CodeDataTools theme init — loaded synchronously in <head> before first paint (CSP: script-src 'self').
   Keep tiny and dependency-free. Mirrors src/lib/theme.ts (covered by unit + E2E tests).
   "system" = no class: CSS light-dark()/color-scheme follows the OS, including live changes. */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var pref = 'system';
  try {
    var stored = window.localStorage.getItem('cdt:theme');
    if (stored === 'light' || stored === 'dark') pref = stored;
  } catch {
    /* storage unavailable (private mode, blocked): fall back to system */
  }
  if (pref !== 'system') {
    root.classList.add(pref);
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
      meta.setAttribute('media', meta.getAttribute('data-scheme') === pref ? 'all' : 'not all');
    });
  }
  root.setAttribute('data-theme-pref', pref);
})();
