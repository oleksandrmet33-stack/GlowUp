(() => {
  'use strict';
  const PI = globalThis.__PI;
  const { selector, store } = PI;

  const PROP_RE = /^(?:--[A-Za-z0-9_-]+|-?[A-Za-z][A-Za-z0-9-]*)$/;
  const UNSAFE_CSS = /[{};]|\/\*|\*\//;
  const SKIP_TEXT_PARENTS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TEMPLATE', 'INPUT', 'SELECT', 'OPTION', 'IFRAME']);
  const MAX_TEXT_NODES_PER_WALK = 200000;
  const DELETED_ATTR = 'data-glowup-deleted';

  // ---------- pure helpers ----------

  const isEmptyObj = (o) => {
    for (const _ in o) return false;
    return true;
  };
  const clone = (o) => structuredClone(o);
  const liveStyles = (e) => Object.entries(e.styles).filter(([, v]) => String(v).trim() !== '');
  const hasDomEdits = (e) => !!e.deleted || !!e.content || !isEmptyObj(e.attrs);
  const hasChanges = (e) => !!e && (e.hidden || hasDomEdits(e) || liveStyles(e).length > 0);
  const sortedEntries = (o) => Object.keys(o).sort().map((k) => [k, o[k]]);
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function fingerprint(e) {
    if (!e) return '';
    const styles = sortedEntries(e.styles).filter(([, v]) => String(v).trim() !== '');
    return JSON.stringify([e.selector, e.scope, e.hidden, !!e.deleted, styles, sortedEntries(e.attrs), e.content]);
  }

  /** Stylesheet text for every style / hide edit. Unsafe or malformed pieces are skipped. */
  function buildCss(edits) {
    const rules = [];
    for (const e of edits) {
      if (UNSAFE_CSS.test(e.selector) || !selector.isValid(e.selector)) continue;
      const decls = [];
      for (const [p, v] of liveStyles(e)) {
        const prop = p.trim();
        const val = String(v).trim().replace(/\s*!important\s*$/i, '');
        if (!PROP_RE.test(prop) || !val || UNSAFE_CSS.test(val)) continue;
        decls.push(`${prop}: ${val} !important;`);
      }
      if (e.hidden) decls.push('display: none !important;');
      if (decls.length) rules.push(`${e.selector} { ${decls.join(' ')} }`);
    }
    return rules.join('\n');
  }

  /** Text rules to regexes. Plain-text matching only; replacement is literal (no $1 patterns). */
  function compileRules(rules) {
    const out = [];
    for (const r of rules) {
      if (!r.enabled || !r.find) continue;
      let src = escapeRe(r.find);
      if (r.wholeWord) src = `(?<![\\p{L}\\p{N}_])${src}(?![\\p{L}\\p{N}_])`;
      try {
        out.push({ re: new RegExp(src, r.caseSensitive ? 'gu' : 'giu'), to: r.replace });
      } catch { /* unreachable for escaped input */ }
    }
    return out;
  }

  function replaceText(text, compiled) {
    let s = text;
    for (const c of compiled) {
      c.re.lastIndex = 0;
      s = s.replace(c.re, () => c.to);
    }
    return s;
  }

  // ---------- state ----------

  const state = {
    pageKey: null,
    edits: [],
    site: { css: '', rules: [] },
    draft: null,
    baseline: '',
    paused: false,
    loaded: false,
    editingEl: null,
    errors: new Map(),
  };

  const subs = new Set();
  const sheet = new CSSStyleSheet();
  const siteSheet = new CSSStyleSheet();
  const pickSheet = new CSSStyleSheet();
  pickSheet.replaceSync('html, html * { cursor: crosshair !important; }');
  const htmlApplied = new WeakMap();
  const deletedNodes = new Map(); // edit id -> [{ ph, el }] removed this page load

  let lastCss = null;
  let lastSiteCss = null;
  let observer = null;
  let observerKey = '';
  let urlTimer = 0;
  let lastBadge = -1;
  let storageListener = null;
  let comparing = false;
  let siteTimer = 0;
  let siteDirty = false;

  function adopt(s, on) {
    try {
      const cur = document.adoptedStyleSheets;
      const has = cur.includes(s);
      if (on && !has) document.adoptedStyleSheets = [...cur, s];
      else if (!on && has) document.adoptedStyleSheets = cur.filter((x) => x !== s);
    } catch { /* document not ready */ }
  }

  const off = () => state.paused || comparing;

  /** Saved edits that are switched on, with the draft standing in for its saved copy. */
  function effectiveEdits() {
    const { edits, draft } = state;
    const out = [];
    let found = false;
    for (const e of edits) {
      if (draft && e.id === draft.id) {
        found = true;
        out.push(draft);
      } else if (!e.disabled) {
        out.push(e);
      }
    }
    if (draft && !found && hasChanges(draft)) out.push(draft);
    return out;
  }

  function emit(reason) {
    for (const fn of subs) {
      try { fn(reason); } catch (err) { console.error('[glowup]', err); }
    }
    const n = state.edits.filter((e) => !e.disabled).length;
    if (n !== lastBadge) {
      lastBadge = n;
      try {
        chrome.runtime.sendMessage({ type: 'persist-inspect:badge', count: n }).catch(() => {});
      } catch { /* context invalidated */ }
    }
  }

  function reportError(e, what, err) {
    const msg = `${what}: ${err && err.message ? err.message : String(err)}`;
    if (state.errors.get(e.id) === msg) return;
    state.errors.set(e.id, msg);
    queueMicrotask(() => emit('error'));
  }

  // ---------- element DOM edits ----------

  /**
   * Swap the element for an empty hidden element of the same tag. Keeping a same-tag stand-in
   * keeps :nth-of-type indexes stable, so this selector (and every other edit's) still points
   * where it did instead of sliding onto the next sibling.
   */
  function deleteNode(e, el) {
    if (el.hasAttribute(DELETED_ATTR)) return;
    try {
      const ph = document.createElementNS(el.namespaceURI, el.localName);
      ph.setAttribute(DELETED_ATTR, '');
      ph.style.setProperty('display', 'none', 'important');
      el.replaceWith(ph);
      const list = deletedNodes.get(e.id) || [];
      list.push({ ph, el });
      deletedNodes.set(e.id, list);
    } catch (err) {
      reportError(e, 'delete', err);
    }
  }

  /** Put deleted elements back; returns the last restored element. */
  function restoreDeleted(id) {
    const list = deletedNodes.get(id);
    deletedNodes.delete(id);
    let back = null;
    for (const { ph, el } of list || []) {
      try {
        if (ph.isConnected) {
          ph.replaceWith(el);
          back = el;
        }
      } catch { /* parent gone */ }
    }
    return back;
  }

  function applyDom(e, el) {
    if (e.deleted) {
      deleteNode(e, el);
      return;
    }
    const c = e.content;
    if (c) {
      if (c.mode === 'text') {
        if (el.textContent !== c.value) el.textContent = c.value;
      } else {
        const rec = htmlApplied.get(el);
        if (!rec || rec.src !== c.value || el.innerHTML !== rec.out) {
          try {
            el.innerHTML = c.value;
            htmlApplied.set(el, { src: c.value, out: el.innerHTML });
          } catch (err) {
            reportError(e, 'html', err);
          }
        }
      }
    }
    for (const [name, v] of Object.entries(e.attrs)) {
      try {
        if (v === null) {
          if (el.hasAttribute(name)) el.removeAttribute(name);
        } else {
          if (el.getAttribute(name) !== v) el.setAttribute(name, v);
          if (name === 'value' && 'value' in el && el.value !== v) el.value = v;
        }
      } catch (err) {
        reportError(e, `attribute ${name}`, err);
      }
    }
  }

  function restoreContent(e, el) {
    htmlApplied.delete(el);
    if (e.original.html == null) return;
    try {
      if (el.innerHTML !== e.original.html) el.innerHTML = e.original.html;
    } catch { /* page blocks html sinks */ }
  }

  function restoreAttr(e, el, name) {
    if (!Object.prototype.hasOwnProperty.call(e.original.attrs, name)) return;
    const o = e.original.attrs[name];
    try {
      if (o == null) el.removeAttribute(name);
      else el.setAttribute(name, o);
      if (name === 'value' && 'value' in el) el.value = o ?? '';
    } catch { /* invalid name */ }
  }

  function revertDom(e, el) {
    if (deletedNodes.has(e.id)) {
      const back = restoreDeleted(e.id);
      if (back) el = back;
    }
    if (!el || el.hasAttribute(DELETED_ATTR)) return;
    if (e.content) restoreContent(e, el);
    for (const name of Object.keys(e.attrs)) restoreAttr(e, el, name);
  }

  function revertEdit(e) {
    if (!hasDomEdits(e)) return;
    revertDom(e, selector.query(e.selector));
  }

  /** Run our own DOM writes, then drop the mutation records they caused. */
  function quiet(fn) {
    try {
      fn();
    } finally {
      if (observer) observer.takeRecords();
    }
  }

  function applyDomAll() {
    if (off()) return;
    quiet(() => {
      for (const e of effectiveEdits()) {
        if (!hasDomEdits(e)) continue;
        const el = selector.query(e.selector);
        if (!el || el === state.editingEl) continue;
        applyDom(e, el);
        if (textActive && e.content && !e.deleted) walkText(el);
      }
    });
  }

  function applyCss() {
    const css = off() ? '' : buildCss(effectiveEdits());
    if (css !== lastCss) {
      try { sheet.replaceSync(css); } catch { /* malformed text is dropped */ }
      lastCss = css;
    }
    const siteCss = off() ? '' : state.site.css;
    if (siteCss !== lastSiteCss) {
      try { siteSheet.replaceSync(siteCss); } catch { /* malformed text is dropped */ }
      lastSiteCss = siteCss;
    }
    adopt(siteSheet, true);
    adopt(sheet, true); // after siteSheet so element edits win ties
  }

  /** One observer for element edits and text rules (two would steal each other's records). */
  function configureObserver() {
    const list = off() ? [] : effectiveEdits().filter(hasDomEdits);
    if (!list.length && !textActive) {
      if (observer) observer.disconnect();
      observer = null;
      observerKey = '';
      return;
    }
    const cfg = { childList: true, subtree: true };
    if (textActive || list.some((e) => e.content)) cfg.characterData = true;
    const names = [...new Set(list.flatMap((e) => Object.keys(e.attrs)))].sort();
    if (names.length) {
      cfg.attributes = true;
      cfg.attributeFilter = names;
    }
    const key = JSON.stringify(cfg);
    if (observer && key === observerKey) return;
    if (!observer) observer = new MutationObserver(onMutations);
    observer.disconnect();
    observer.observe(document, cfg);
    observerKey = key;
  }

  // ---------- site-wide text replacement ----------

  let compiled = [];
  let rulesKey = null;
  let textActive = false;
  let textOrig = new WeakMap(); // text node -> page's own text
  let textWritten = new WeakMap(); // text node -> what we wrote
  let touched = new Set();

  function skipText(node) {
    const p = node.parentNode;
    if (!p || p.nodeType !== 1) return true;
    if (SKIP_TEXT_PARENTS.has(p.nodeName)) return true;
    if (p.isContentEditable) return true; // never rewrite what the user is typing into
    return false;
  }

  function processText(node) {
    if (skipText(node)) return;
    const mine = textOrig.has(node) && node.data === textWritten.get(node);
    const orig = mine ? textOrig.get(node) : node.data;
    const out = replaceText(orig, compiled);
    if (out === orig) {
      if (mine) node.data = orig;
      textOrig.delete(node);
      textWritten.delete(node);
      touched.delete(node);
      return;
    }
    textOrig.set(node, orig);
    textWritten.set(node, out);
    touched.add(node);
    if (node.data !== out) node.data = out;
  }

  function walkText(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      processText(root);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && SKIP_TEXT_PARENTS.has(root.nodeName)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    let count = 0;
    while ((n = w.nextNode()) && count++ < MAX_TEXT_NODES_PER_WALK) processText(n);
  }

  function revertText() {
    for (const node of touched) {
      if (node.isConnected && node.data === textWritten.get(node)) node.data = textOrig.get(node);
    }
    touched = new Set();
    textOrig = new WeakMap();
    textWritten = new WeakMap();
  }

  function onMutations(records) {
    if (off()) return;
    applyDomAll();
    if (!textActive) return;
    quiet(() => {
      for (const r of records) {
        if (r.type === 'characterData') processText(r.target);
        else if (r.type === 'childList') for (const n of r.addedNodes) walkText(n);
      }
    });
  }

  /** Recompile rules if they changed; returns true when a full-document pass is needed. */
  function syncTextRules() {
    const key = JSON.stringify(state.site.rules);
    let full = false;
    if (key !== rulesKey) {
      rulesKey = key;
      compiled = compileRules(state.site.rules);
      full = true;
    }
    const on = !off() && compiled.length > 0;
    if (!on) {
      if (textActive) quiet(revertText);
      textActive = false;
      return false;
    }
    if (!textActive) full = true;
    textActive = true;
    return full;
  }

  function walkAllText() {
    quiet(() => {
      for (const n of [...touched]) if (!n.isConnected) touched.delete(n);
      walkText(document.documentElement);
    });
  }

  // ---------- orchestration ----------

  function applyAll(reason = 'apply') {
    applyCss();
    const fullText = syncTextRules();
    configureObserver();
    applyDomAll();
    if (fullText) walkAllText();
    emit(reason);
  }

  async function reload() {
    let data;
    try {
      data = await store.load(location.href);
    } catch {
      return; // extension context gone
    }
    const prev = new Map(state.edits.map((e) => [e.id, e]));
    const wasPaused = state.paused;
    const next = new Map(data.edits.map((e) => [e.id, e]));
    quiet(() => {
      for (const [id, e] of prev) {
        if (state.draft && state.draft.id === id) continue;
        const n = next.get(id);
        const leaving = !n || (n.disabled && !e.disabled) || (data.paused && !wasPaused);
        if (leaving && !e.disabled) revertEdit(e);
      }
    });
    state.edits = data.edits;
    state.paused = data.paused;
    if (!siteDirty) state.site = data.site;
    state.loaded = true;
    applyAll('reload');
  }

  function checkUrl() {
    adopt(siteSheet, true);
    adopt(sheet, true); // pages sometimes overwrite document.adoptedStyleSheets
    let key;
    try { key = store.pageId(location.href); } catch { return; }
    if (key === state.pageKey) return;
    state.pageKey = key;
    if (PI.ui && PI.ui.onNavigate) PI.ui.onNavigate();
    reload();
  }

  async function init() {
    state.pageKey = store.pageId(location.href);
    storageListener = (changes, area) => {
      if (area !== 'local') return;
      try {
        if (store.touches(location.href, Object.keys(changes))) reload();
      } catch { /* bad url */ }
    };
    chrome.storage.onChanged.addListener(storageListener);
    urlTimer = setInterval(checkUrl, 500);
    const [prefs] = await Promise.all([store.loadUi(), reload()]);
    PI.prefs = { ...prefs, ...(PI.prefs || {}) };
  }

  function destroy() {
    clearInterval(urlTimer);
    clearTimeout(siteTimer);
    if (observer) observer.disconnect();
    observer = null;
    try { chrome.storage.onChanged.removeListener(storageListener); } catch { /* gone */ }
    adopt(sheet, false);
    adopt(siteSheet, false);
    adopt(pickSheet, false);
    subs.clear();
  }

  // ---------- drafts ----------

  function newEdit(sel, el, overrides = {}) {
    const now = Date.now();
    const pref = PI.prefs && PI.prefs.defaultScope === 'page' ? 'page' : 'site';
    return {
      id: crypto.randomUUID(),
      selector: sel,
      label: selector.label(el),
      scope: pref,
      hidden: false,
      disabled: false,
      deleted: false,
      styles: {},
      attrs: {},
      content: null,
      original: { html: null, attrs: {} },
      createdAt: now,
      updatedAt: now,
      ...overrides,
    };
  }

  function findEditFor(el) {
    return state.edits.find((e) => selector.query(e.selector) === el) || null;
  }

  function beginDraft(el) {
    const existing = findEditFor(el);
    const sel = existing ? existing.selector : selector.build(el);
    if (!sel) return null;
    state.draft = existing ? clone(existing) : newEdit(sel, el);
    state.baseline = fingerprint(existing || state.draft);
    applyAll('draft');
    return state.draft;
  }

  function updateDraft(fn) {
    if (!state.draft) return;
    fn(state.draft);
    applyAll('apply');
  }

  function isDirty() {
    return !!state.draft && fingerprint(state.draft) !== state.baseline;
  }

  function isSaved(id) {
    return state.edits.some((e) => e.id === id);
  }

  /** Must run before the facet is first modified on the element. */
  function captureContent(d, el) {
    if (d.original.html == null) d.original.html = el.innerHTML;
  }

  function captureAttr(d, el, name) {
    if (!Object.prototype.hasOwnProperty.call(d.original.attrs, name)) {
      d.original.attrs[name] = el.getAttribute(name);
    }
  }

  function revertContent(el) {
    const d = state.draft;
    if (!d || !d.content) return;
    quiet(() => restoreContent(d, el));
    d.content = null;
    applyAll('apply');
  }

  function revertAttr(el, name) {
    const d = state.draft;
    if (!d || !(name in d.attrs)) return;
    quiet(() => restoreAttr(d, el, name));
    delete d.attrs[name];
    applyAll('apply');
  }

  /** Point the draft at another selector; originals are re-captured from the new element. */
  function retarget(oldEl, newEl, sel) {
    const d = state.draft;
    if (!d) return;
    if (oldEl && oldEl !== newEl) {
      quiet(() => revertDom(d, oldEl));
      if (d.content) d.original.html = newEl.innerHTML;
      for (const name of Object.keys(d.attrs)) d.original.attrs[name] = newEl.getAttribute(name);
      d.label = selector.label(newEl);
    }
    d.selector = sel;
    applyAll('apply');
  }

  function dropDraft() {
    const d = state.draft;
    const saved = d && state.edits.find((e) => e.id === d.id);
    // a switched-off edit was previewed while selected: take the preview back off
    if (saved && saved.disabled) quiet(() => revertEdit(d));
    state.draft = null;
    state.baseline = '';
    applyAll('draft');
  }

  function discard(el) {
    const d = state.draft;
    if (!d) return;
    if (!isDirty()) return dropDraft();
    const saved = state.edits.find((e) => e.id === d.id) || null;
    state.draft = null;
    state.baseline = '';
    if (el) {
      quiet(() => {
        revertDom(d, el);
        if (saved && !saved.disabled && !off()) applyDom(saved, el);
      });
    }
    applyAll('draft');
  }

  async function save() {
    const d = state.draft;
    if (!d) return 'none';
    for (const [k, v] of Object.entries(d.styles)) if (String(v).trim() === '') delete d.styles[k];
    d.updatedAt = Date.now();
    const idx = state.edits.findIndex((e) => e.id === d.id);
    const next = state.edits.filter((e) => e.id !== d.id);
    let result;
    if (hasChanges(d)) {
      const copy = clone(d);
      if (idx >= 0) next.splice(idx, 0, copy);
      else next.push(copy);
      result = 'saved';
    } else {
      result = idx >= 0 ? 'removed' : 'empty';
    }
    state.edits = next;
    state.baseline = fingerprint(d);
    applyAll('save');
    await store.persist(location.href, state.edits);
    return result;
  }

  async function reset(id, el) {
    const saved = state.edits.find((e) => e.id === id) || null;
    const draft = state.draft && state.draft.id === id ? state.draft : null;
    const target = el || selector.query((draft || saved || {}).selector || '');
    if (target) {
      quiet(() => {
        if (draft) revertDom(draft, target);
        if (saved) revertDom(saved, target);
      });
    }
    state.edits = state.edits.filter((e) => e.id !== id);
    state.errors.delete(id);
    if (draft) {
      state.draft = null;
      state.baseline = '';
    }
    applyAll('reset');
    await store.persist(location.href, state.edits);
  }

  async function resetAll() {
    quiet(() => {
      for (const e of state.draft ? [state.draft, ...state.edits] : state.edits) revertEdit(e);
    });
    state.edits = [];
    state.draft = null;
    state.baseline = '';
    state.errors.clear();
    applyAll('reset');
    await store.persist(location.href, state.edits);
  }

  /** Switch a saved edit off or on without deleting it. */
  async function setEnabled(id, on) {
    const e = state.edits.find((x) => x.id === id);
    if (!e) return;
    const isDraft = state.draft && state.draft.id === id;
    if (!on && !e.disabled && !isDraft) quiet(() => revertEdit(e));
    e.disabled = !on;
    if (isDraft) state.draft.disabled = !on;
    applyAll('reload');
    await store.persist(location.href, state.edits);
  }

  /** Hide an element and save immediately (zap mode). */
  async function zap(el) {
    const existing = findEditFor(el);
    if (existing && state.draft && state.draft.id === existing.id) return null;
    let label;
    if (existing) {
      existing.hidden = true;
      existing.disabled = false;
      existing.updatedAt = Date.now();
      label = existing.label;
    } else {
      const sel = selector.build(el);
      if (!sel) return null;
      const e = newEdit(sel, el, { hidden: true });
      state.edits = [...state.edits, e];
      label = e.label;
    }
    applyAll('reload');
    await store.persist(location.href, state.edits);
    return label;
  }

  /** Delete an element from the page and save immediately. Reset or switching the edit off restores it. */
  async function removeElement(el) {
    if (state.draft && selector.query(state.draft.selector) === el) return null;
    const existing = findEditFor(el);
    let label;
    if (existing) {
      existing.deleted = true;
      existing.disabled = false;
      existing.updatedAt = Date.now();
      label = existing.label;
    } else {
      const sel = selector.build(el);
      if (!sel) return null;
      const e = newEdit(sel, el, { deleted: true });
      state.edits = [...state.edits, e];
      label = e.label;
    }
    applyAll('reload');
    await store.persist(location.href, state.edits);
    return label;
  }

  async function setPaused(paused) {
    if (paused === state.paused) return;
    if (paused) quiet(() => effectiveEdits().forEach(revertEdit));
    state.paused = paused;
    applyAll('pause');
    await store.setPaused(location.href, paused);
  }

  /** Temporarily show the untouched page (hold to compare). Nothing is persisted. */
  function setCompare(on) {
    if (on === comparing || (on && state.paused)) return;
    if (on) quiet(() => effectiveEdits().forEach(revertEdit));
    comparing = on;
    applyAll('compare');
  }

  // ---------- site options (autosaved) ----------

  function updateSite(fn) {
    fn(state.site);
    siteDirty = true;
    applyAll('site');
    clearTimeout(siteTimer);
    siteTimer = setTimeout(async () => {
      try {
        await store.persistSite(location.href, state.site);
        siteDirty = false;
        emit('site-saved');
      } catch {
        emit('site-error');
      }
    }, 400);
  }

  /** Merge validated edits (same id replaces) and site options, then persist. */
  async function importAll(list, site) {
    const byId = new Map(state.edits.map((e) => [e.id, e]));
    let added = 0;
    for (const e of list) {
      if (!byId.has(e.id)) added++;
      byId.set(e.id, e);
    }
    state.edits = [...byId.values()];
    if (site) {
      if (site.css.trim() && site.css !== state.site.css) {
        state.site.css = state.site.css.trim() ? `${state.site.css}\n\n/* imported */\n${site.css}` : site.css;
      }
      const ruleIds = new Set(state.site.rules.map((r) => r.id));
      for (const r of site.rules) if (!ruleIds.has(r.id)) state.site.rules.push(r);
    }
    applyAll('reload');
    await store.persist(location.href, state.edits);
    if (site) await store.persistSite(location.href, state.site);
    return { added, replaced: list.length - added };
  }

  function setPickCursor(on) {
    adopt(pickSheet, on);
  }

  function subscribe(fn) {
    subs.add(fn);
    return () => subs.delete(fn);
  }

  PI.engine = {
    PROP_RE,
    state,
    buildCss,
    compileRules,
    replaceText,
    fingerprint,
    hasChanges,
    init,
    destroy,
    subscribe,
    beginDraft,
    updateDraft,
    isDirty,
    isSaved,
    captureContent,
    captureAttr,
    revertContent,
    revertAttr,
    retarget,
    dropDraft,
    discard,
    save,
    reset,
    resetAll,
    setEnabled,
    zap,
    removeElement,
    isPlaceholder: (el) => !!el && el.hasAttribute(DELETED_ATTR),
    setPaused,
    setCompare,
    isComparing: () => comparing,
    updateSite,
    importAll,
    setPickCursor,
  };
})();
