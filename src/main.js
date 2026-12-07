(() => {
  'use strict';
  const PI = globalThis.__PI;

  const onMessage = (msg, _sender, sendResponse) => {
    if (msg && msg.type === 'persist-inspect:toggle') {
      PI.ui.toggle();
      sendResponse({ ok: true });
    }
  };
  chrome.runtime.onMessage.addListener(onMessage);

  PI.teardown = () => {
    try { chrome.runtime.onMessage.removeListener(onMessage); } catch { /* gone */ }
    try { PI.ui.destroy(); } catch { /* not mounted */ }
    try { PI.engine.destroy(); } catch { /* gone */ }
  };

  PI.engine.init().catch((err) => console.warn('[persist-inspect] init failed:', err));
})();
