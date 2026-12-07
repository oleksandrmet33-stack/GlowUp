(() => {
  'use strict';
  const PI = globalThis.__PI;

  // ids that look framework-generated change between loads, so never anchor on them
  const GENERATED_ID = /\d{3,}|^[^A-Za-z]|:|^(?:ember|react|radix|headlessui|mui|rc-|__next|ng-|v-)/i;
  const MAX_DEPTH = 80;

  function stableId(el) {
    const id = el.id;
    if (!id || GENERATED_ID.test(id)) return false;
    try {
      return document.querySelectorAll('#' + CSS.escape(id)).length === 1;
    } catch {
      return false;
    }
  }

  function segment(el) {
    const tag = el.localName;
    let part = CSS.escape(tag);
    const parent = el.parentElement;
    if (parent) {
      let index = 0;
      let count = 0;
      for (const sib of parent.children) {
        if (sib.localName !== tag) continue;
        count++;
        if (sib === el) index = count;
      }
      if (count > 1) part += `:nth-of-type(${index})`;
    }
    return part;
  }

  /** Unique CSS path for a light-DOM element of this document, or null. */
  function build(el) {
    if (!(el instanceof Element) || !el.isConnected) return null;
    if (el.getRootNode() !== document) return null; // inside a shadow root: not addressable from document
    if (el === document.documentElement) return 'html';
    const parts = [];
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
      if (stableId(node)) {
        parts.unshift('#' + CSS.escape(node.id));
        break;
      }
      parts.unshift(segment(node));
      if (parts.length > MAX_DEPTH) return null;
    }
    const sel = parts.join(' > ');
    return query(sel) === el ? sel : null;
  }

  function isValid(sel) {
    if (typeof sel !== 'string' || !sel.trim()) return false;
    try {
      document.createDocumentFragment().querySelector(sel);
      return true;
    } catch {
      return false;
    }
  }

  function query(sel) {
    try {
      return document.querySelector(sel);
    } catch {
      return null;
    }
  }

  function count(sel) {
    try {
      return document.querySelectorAll(sel).length;
    } catch {
      return -1;
    }
  }

  function clip(s, n) {
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  function parts(el) {
    return {
      tag: el.localName,
      id: el.id ? clip(el.id, 28) : '',
      cls: Array.from(el.classList).slice(0, 3).map((c) => clip(c, 22)),
    };
  }

  function label(el) {
    const p = parts(el);
    return clip(p.tag + (p.id ? '#' + p.id : '') + p.cls.slice(0, 2).map((c) => '.' + c).join(''), 64);
  }

  PI.selector = { build, isValid, query, count, parts, label };
})();
