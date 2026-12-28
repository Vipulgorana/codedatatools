/* Code Data Tools theme init — loaded synchronously in <head> before first paint (CSP: script-src 'self').
   Keep tiny and dependency-free. Mirrors src/lib/theme.ts (covered by unit + E2E tests).
   Light is the default for everyone; only a saved "dark" choice changes it (ADR-064). */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var pref = 'light';
  try {
    if (window.localStorage.getItem('cdt:theme') === 'dark') pref = 'dark';
  } catch {
    /* storage unavailable (private mode, blocked): stay light */
  }
  if (pref === 'dark') {
    root.classList.add('dark');
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
      meta.setAttribute('media', meta.getAttribute('data-scheme') === 'dark' ? 'all' : 'not all');
    });
  }
  root.setAttribute('data-theme-pref', pref);
})();
