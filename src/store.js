(() => {
  'use strict';
  const PI = globalThis.__PI;

  const PREFIX = 'persist-inspect:';
  const UI_KEY = PREFIX + 'ui';

  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  function originOf(u) {
    return u.protocol === 'file:' ? 'file://' : u.origin;
  }

  function keysFor(href) {
    const u = new URL(href);
    const origin = originOf(u);
    return {
      page: `${PREFIX}page:${origin}${u.pathname}`,
      site: `${PREFIX}site:${origin}`,
      paused: `${PREFIX}paused:${origin}`,
      siteopts: `${PREFIX}siteopts:${origin}`,
    };
  }

  function pageId(href) {
    const u = new URL(href);
    return originOf(u) + u.pathname;
  }

  function stringMap(raw, allowNull) {
    const out = {};
    if (!isObj(raw)) return out;
    for (const [k, v] of Object.entries(raw)) {
      if (typeof k !== 'string' || !k) continue;
      if (typeof v === 'string' || (allowNull && v === null)) out[k] = v;
    }
    return out;
  }

  /** Validate an edit read from storage. Anything malformed is dropped, never half-applied. */
  function normalizeEdit(raw, scope) {
    if (!isObj(raw)) return null;
    if (typeof raw.id !== 'string' || !raw.id) return null;
    if (typeof raw.selector !== 'string' || !raw.selector.trim()) return null;
    let content = null;
    const c = raw.content;
    if (isObj(c) && (c.mode === 'text' || c.mode === 'html') && typeof c.value === 'string') {
      content = { mode: c.mode, value: c.value };
    }
    const orig = isObj(raw.original) ? raw.original : {};
    const now = Date.now();
    return {
      id: raw.id,
      selector: raw.selector,
      label: typeof raw.label === 'string' && raw.label ? raw.label : raw.selector,
      scope,
      hidden: raw.hidden === true,
      disabled: raw.disabled === true,
      deleted: raw.deleted === true,
      styles: stringMap(raw.styles, false),
      attrs: stringMap(raw.attrs, true),
      content,
      original: {
        html: typeof orig.html === 'string' ? orig.html : null,
        attrs: stringMap(orig.attrs, true),
      },
      createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : now,
      updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : now,
    };
  }

  const MAX_CSS = 200000;

  /** Site-wide options: free-form CSS and text replacement rules. */
  function normalizeSite(raw) {
    const out = { css: '', rules: [] };
    if (!isObj(raw)) return out;
    if (typeof raw.css === 'string') out.css = raw.css.slice(0, MAX_CSS);
    if (Array.isArray(raw.rules)) {
      for (const r of raw.rules.slice(0, 200)) {
        if (!isObj(r) || typeof r.find !== 'string' || !r.find || r.find.length > 500) continue;
        out.rules.push({
          id: typeof r.id === 'string' && r.id ? r.id : crypto.randomUUID(),
          find: r.find,
          replace: typeof r.replace === 'string' ? r.replace.slice(0, 5000) : '',
          caseSensitive: r.caseSensitive === true,
          wholeWord: r.wholeWord === true,
          enabled: r.enabled !== false,
        });
      }
    }
    return out;
  }

  async function persistSite(href, site) {
    const k = keysFor(href);
    if (!site.css.trim() && !site.rules.length) await chrome.storage.local.remove(k.siteopts);
    else await chrome.storage.local.set({ [k.siteopts]: { css: site.css, rules: site.rules } });
  }

  async function load(href) {
    const k = keysFor(href);
    const r = await chrome.storage.local.get([k.page, k.site, k.paused, k.siteopts]);
    const take = (arr, scope) =>
      (Array.isArray(arr) ? arr : []).map((x) => normalizeEdit(x, scope)).filter(Boolean);
    return {
      edits: [...take(r[k.page], 'page'), ...take(r[k.site], 'site')],
      paused: r[k.paused] === true,
      site: normalizeSite(r[k.siteopts]),
    };
  }

  async function persist(href, edits) {
    const k = keysFor(href);
    const strip = ({ scope, ...rest }) => rest;
    const page = edits.filter((e) => e.scope === 'page').map(strip);
    const site = edits.filter((e) => e.scope === 'site').map(strip);
    const set = {};
    const remove = [];
    if (page.length) set[k.page] = page;
    else remove.push(k.page);
    if (site.length) set[k.site] = site;
    else remove.push(k.site);
    if (remove.length) await chrome.storage.local.remove(remove);
    if (Object.keys(set).length) await chrome.storage.local.set(set);
  }

  async function setPaused(href, paused) {
    const k = keysFor(href);
    if (paused) await chrome.storage.local.set({ [k.paused]: true });
    else await chrome.storage.local.remove(k.paused);
  }

  function touches(href, changedKeys) {
    const k = keysFor(href);
    return changedKeys.some((key) => key === k.page || key === k.site || key === k.paused || key === k.siteopts);
  }

  async function loadUi() {
    try {
      const r = await chrome.storage.local.get(UI_KEY);
      return isObj(r[UI_KEY]) ? r[UI_KEY] : {};
    } catch {
      return {};
    }
  }

  async function saveUi(value) {
    try {
      await chrome.storage.local.set({ [UI_KEY]: value });
    } catch { /* context gone */ }
  }

  PI.store = { keysFor, pageId, normalizeEdit, normalizeSite, load, persist, persistSite, setPaused, touches, loadUi, saveUi };
})();
