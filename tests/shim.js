// test-only stand-in for chrome.* backed by localStorage; forces open shadow roots so the test can inspect the UI
(() => {
  const K = '__shim_store';
  const read = () => JSON.parse(localStorage.getItem(K) || '{}');
  const write = (o) => localStorage.setItem(K, JSON.stringify(o));
  const listeners = new Set();
  const fire = (changes) => setTimeout(() => listeners.forEach((fn) => fn(changes, 'local')), 0);
  globalThis.chrome = {
    storage: {
      local: {
        async get(keys) { const s = read(); const ks = typeof keys === 'string' ? [keys] : keys; const o = {}; for (const k of ks) if (k in s) o[k] = s[k]; return o; },
        async set(obj) { const s = read(); const ch = {}; for (const [k, v] of Object.entries(obj)) { ch[k] = { oldValue: s[k], newValue: v }; s[k] = v; } write(s); fire(ch); },
        async remove(keys) { const s = read(); const ch = {}; for (const k of [].concat(keys)) { if (k in s) { ch[k] = { oldValue: s[k] }; delete s[k]; } } write(s); if (Object.keys(ch).length) fire(ch); },
      },
      onChanged: { addListener: (f) => listeners.add(f), removeListener: (f) => listeners.delete(f) },
    },
    runtime: { id: 'test', sendMessage: async (m) => { globalThis.__badge = m.count; }, onMessage: { addListener() {}, removeListener() {} } },
  };
  const orig = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (init) { return orig.call(this, { ...init, mode: 'open' }); };
})();
