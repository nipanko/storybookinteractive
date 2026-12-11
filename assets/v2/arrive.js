/* Runs in <head>, before the page paints: when you arrive from another of our pages (with motion on),
   the page starts under the tile cover so fx.js can clear it away. Nothing is stored. */
(function () {
  try {
    var r = document.referrer, nav = performance.getEntriesByType('navigation')[0];
    if (!r || new URL(r).origin !== location.origin || (nav && nav.type !== 'navigate')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches && !/[?&]motion\b/.test(location.search)) return;
    document.documentElement.classList.add('arriving');
  } catch (e) { /* old browser: no cover, the page just shows */ }
})();
