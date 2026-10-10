/**
 * @file apps/owner/src/components/theme/theme-script.ts
 * @description Inline pre-hydration bootstrap script to resolve theme before initial paint
 *
 * Prevents flash of incorrect theme (FOUC) by executing synchronously in <head>
 * before React hydration begins.
 */

export const THEME_STORAGE_KEY = 'rd-theme';

export const themeBootstrapScript = `(function() {
  try {
    var key = '${THEME_STORAGE_KEY}';
    var stored = localStorage.getItem(key);
    var pref = (stored === 'dark' || stored === 'light' || stored === 'system') ? stored : 'system';
    if (stored !== null && stored !== pref) {
      try { localStorage.setItem(key, 'system'); } catch (e) {}
    }
    var resolved = pref;
    if (pref === 'system') {
      var darkQuery = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
      resolved = darkQuery && darkQuery.matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', resolved);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();`;
