// First file of the content-script bundle. If an older copy is alive in this
// isolated world (re-injection after an extension reload), shut it down first.
(() => {
  'use strict';
  const prev = globalThis.__PI;
  if (prev && typeof prev.teardown === 'function') {
    try { prev.teardown(); } catch { /* orphaned context */ }
  }
  globalThis.__PI = { version: '1.3.3' };
})();
