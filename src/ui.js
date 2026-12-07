(() => {
  'use strict';
  const PI = globalThis.__PI;
  const { engine, selector, store } = PI;

  const IS_MAC = /Mac|iPhone|iPad/.test(navigator.userAgent);
  const MOD = IS_MAC ? '⌘' : 'Ctrl+';
  const TABS = ['content', 'style', 'attrs', 'site', 'saved'];
  const QUICK_PROPS = [
    'color', 'background-color', 'font-size', 'font-weight', 'font-family', 'padding', 'margin',
    'border-radius', 'opacity', 'display', 'width', 'height', 'transform', 'letter-spacing', 'line-height', 'text-align',
  ];
  const SHORTHANDS = [
    'background', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'border-color',
    'border-width', 'border-style', 'margin', 'padding', 'inset', 'gap', 'font', 'flex', 'flex-flow', 'grid',
    'grid-template', 'grid-area', 'outline', 'overflow', 'transition', 'animation', 'text-decoration', 'list-style',
    'columns', 'place-items', 'place-content',
  ];
  const COLOR_PROP = /color$|^(?:background|fill|stroke)$/;
  const ATTR_NAME = /^[A-Za-z_:][-A-Za-z0-9_:.]*$/;
  const MAX_EDITOR_CHARS = 300000;
  const PICK_BLOCKED = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu'];
  const ISOLATED = ['keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'paste', 'copy', 'cut', 'wheel'];

  const ICONS = {
    mark: '<rect width="24" height="24" rx="5.28" fill="#FF5B2E"/><path d="M5.7 8.88V5.7H8.88M15.12 5.7H18.3V8.88M18.3 15.12V18.3H15.12M8.88 18.3H5.7V15.12" fill="none" stroke="#161514" stroke-width="1.8" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M9.78 7.52 L9.78 15.2 L11.79 13.28 L13.23 16.16 L14.67 15.49 L13.23 12.61 L16.11 12.61Z" fill="#161514" stroke="none"/>',
    del: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5"/>',
    crosshair: '<circle cx="12" cy="12" r="7.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    compare: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M12 4.5v15"/><path d="M12 4.5h6.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H12z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M9 5.5v13M15 5.5v13"/>',
    play: '<path d="M8 5.5v13l10-6.5z"/>',
    minus: '<path d="M5 12h14"/>',
    expand: '<path d="m6 9 6 6 6-6"/>',
    x: '<path d="M17 7 7 17M7 7l10 10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.75"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.6A10 10 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.8M6.4 6.9A16 16 0 0 0 2.5 12s3.5 6.5 9.5 6.5a9.4 9.4 0 0 0 4.6-1.2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    pencil: '<path d="M15.5 4.5l4 4L8 20H4v-4z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/>',
    file: '<path d="M14 3H6.5v18h11V6.5z"/><path d="M14 3v3.5h3.5"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="1.5"/><path d="M15.5 8.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
    alert: '<path d="M12 9v4M12 16.5v.01"/><path d="M10.3 4 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0z"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  const ILLUS = `<svg class="illus" viewBox="0 0 132 84" aria-hidden="true">
    <rect class="frame" x="16" y="14" width="90" height="48" rx="2"/>
    <path class="line" d="M28 30h52M28 44h34"/>
    <rect class="handle" x="12.5" y="10.5" width="7" height="7"/><rect class="handle" x="102.5" y="10.5" width="7" height="7"/>
    <rect class="handle" x="12.5" y="58.5" width="7" height="7"/><rect class="handle" x="102.5" y="58.5" width="7" height="7"/>
    <path class="cursor" d="M88 46v26l7-6.6 5 10 5-2.4-5-9.8h9.6z"/></svg>`;
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const host = () => location.host || 'this site';

  const ui = {
    host: null, root: null, pi: null, panel: null, view: null, probe: null,
    hlHover: null, hlSelect: null, hlPeek: null, hoverLabel: null,
    open: false, collapsed: false, picking: false, pickMod: null,
    tab: 'content', el: null, hoverEl: null, peekEl: null,
    contentMode: 'text', inline: null, guard: null,
    resetArmed: 0, pos: null, raf: 0, tick: 0, unsub: null, timers: {},
  };

  const prefs = () => PI.prefs || (PI.prefs = {});
  function savePrefs(patch) {
    Object.assign(prefs(), patch);
    store.saveUi({ ...prefs() });
  }

  function debounce(key, ms, fn) {
    clearTimeout(ui.timers[key]);
    ui.timers[key] = setTimeout(fn, ms);
  }

  // ---------- mount ----------

  function propOptions() {
    const names = new Set(SHORTHANDS);
    const cs = getComputedStyle(document.documentElement);
    for (let i = 0; i < cs.length; i++) if (!cs[i].startsWith('-webkit-')) names.add(cs[i]);
    return [...names].sort().map((n) => `<option value="${esc(n)}"></option>`).join('');
  }

  function mount() {
    if (ui.host) {
      if (!ui.host.isConnected) document.documentElement.append(ui.host);
      return;
    }
    const hostEl = document.createElement('persist-inspect-root');
    const hostCss = { all: 'initial', position: 'fixed', inset: '0', 'z-index': '2147483647', 'pointer-events': 'none', display: 'block' };
    for (const [k, v] of Object.entries(hostCss)) hostEl.style.setProperty(k, v, 'important');
    const root = hostEl.attachShadow({ mode: 'closed' });
    const css = new CSSStyleSheet();
    css.replaceSync(PI.uiCss);
    root.adoptedStyleSheets = [css];
    root.innerHTML = `
      <div class="pi auto">
        <div class="hl hl-hover"><div class="hl-label"></div></div>
        <div class="hl hl-peek"></div>
        <div class="hl hl-select"></div>
        <div class="cmp-pill">Original page <em>press C or the split button to return</em></div>
        <section class="panel" role="dialog" aria-label="Glowup">
          <header class="head">
            <div class="mark">${icon('mark')}</div>
            <div class="brand"><span class="title">Glowup</span><span class="sub"></span><span class="dirty-dot" title="Unsaved changes"></span></div>
            <div class="head-actions">
              <button class="icon-btn" data-act="pick" title="Pick an element (P). Shift-click hides it instantly">${icon('crosshair')}</button>
              <button class="icon-btn" data-act="compare" title="Toggle original page (C)">${icon('compare')}</button>
              <button class="icon-btn" data-act="pause" title="Pause edits on this site">${icon('pause')}</button>
              <button class="icon-btn" data-act="collapse" title="Collapse">${icon('minus')}</button>
              <button class="icon-btn" data-act="close" title="Close (Alt+Shift+E)">${icon('x')}</button>
            </div>
          </header>
          <div class="strip"></div>
          <div class="body">
            <div class="target" hidden></div>
            <nav class="tabs">
              <span class="tab-ind"></span>
              <button class="tab" data-tab="content">Content</button>
              <button class="tab" data-tab="style">Style</button>
              <button class="tab" data-tab="attrs">Attrs</button>
              <button class="tab" data-tab="site">Site</button>
              <button class="tab" data-tab="saved">Saved <span class="count"></span></button>
            </nav>
            <div class="view"></div>
          </div>
          <div class="guard"></div>
          <footer class="foot"></footer>
          <div class="toasts"></div>
          <datalist id="gu-props">${propOptions()}</datalist>
          <i class="probe"></i>
          <input class="file" type="file" accept=".json,application/json" hidden>
        </section>
      </div>`;

    Object.assign(ui, {
      host: hostEl,
      root,
      pi: root.querySelector('.pi'),
      panel: root.querySelector('.panel'),
      view: root.querySelector('.view'),
      probe: root.querySelector('.probe'),
      hlHover: root.querySelector('.hl-hover'),
      hlSelect: root.querySelector('.hl-select'),
      hlPeek: root.querySelector('.hl-peek'),
      hoverLabel: root.querySelector('.hl-label'),
    });

    root.addEventListener('click', (e) => {
      onClick(e).catch((err) => toast(err && err.message ? err.message : String(err), 'bad'));
    });
    root.addEventListener('input', onInput);
    root.addEventListener('change', onChange);
    root.addEventListener('keydown', onPanelKey);
    root.addEventListener('pointerover', onPeek);
    ui.view.addEventListener('pointerleave', () => { ui.peekEl = null; });
    root.querySelector('.head').addEventListener('pointerdown', onDragStart);
    root.querySelector('.file').addEventListener('change', (e) => {
      importFile(e.target).catch((err) => toast(`Import failed: ${err && err.message ? err.message : err}`, 'bad'));
    });
    for (const t of ISOLATED) hostEl.addEventListener(t, (e) => e.stopPropagation());

    document.documentElement.append(hostEl);
    applyTheme();

    store.loadUi().then((saved) => {
      PI.prefs = { ...saved, ...prefs() };
      applyTheme();
      if (Number.isFinite(saved.x) && Number.isFinite(saved.y)) placePanel(saved.x, saved.y);
      if (saved.collapsed === true) setCollapsed(true);
    });
  }

  function applyTheme() {
    if (!ui.pi) return;
    const t = ['light', 'dark'].includes(prefs().theme) ? prefs().theme : 'auto';
    ui.pi.classList.remove('auto', 'light', 'dark');
    ui.pi.classList.add(t);
  }

  // ---------- open / close ----------

  function openPanel() {
    mount();
    ui.open = true;
    ui.host.style.setProperty('display', 'block', 'important');
    ui.panel.classList.remove('closing');
    addEventListener('keydown', onGlobalKey, true);
    addEventListener('resize', onResize);
    if (!ui.unsub) ui.unsub = engine.subscribe(onEngine);
    render(true);
    startLoop();
  }

  function close() {
    if (!ui.open) return;
    if (engine.isDirty()) {
      if (ui.collapsed) setCollapsed(false);
      askGuard(close);
      return;
    }
    stopPick();
    endInline();
    compare(false);
    if (engine.state.draft) engine.dropDraft();
    Object.assign(ui, { el: null, hoverEl: null, peekEl: null, guard: null, open: false });
    removeEventListener('keydown', onGlobalKey, true);
    removeEventListener('resize', onResize);
    stopLoop();
    ui.panel.classList.add('closing');
    setTimeout(() => {
      if (ui.open) return;
      ui.host.style.setProperty('display', 'none', 'important');
      ui.panel.classList.remove('closing');
    }, 130);
  }

  function toggle() {
    if (ui.open) close();
    else openPanel();
  }

  function destroy() {
    stopPick();
    endInline();
    stopLoop();
    for (const t of Object.values(ui.timers)) clearTimeout(t);
    removeEventListener('keydown', onGlobalKey, true);
    removeEventListener('resize', onResize);
    if (ui.unsub) ui.unsub();
    if (ui.host) ui.host.remove();
    ui.open = false;
  }

  function onNavigate() {
    compare(false);
    endInline();
    stopPick();
    if (engine.state.draft) engine.discard(ui.el && ui.el.isConnected ? ui.el : null);
    ui.el = null;
    ui.guard = null;
    if (ui.open) render();
  }

  function onEngine(reason) {
    if (!ui.open) return;
    if (reason === 'reload' || reason === 'error' || reason === 'pause') {
      renderStrip();
      renderTabs();
      if (ui.tab === 'saved') renderView();
      ui.view.classList.toggle('locked', isLocked());
    }
    if (reason === 'site-saved' && ui.tab === 'site') {
      const s = ui.view.querySelector('.site-status');
      if (s) s.textContent = 'Saved';
    }
    if (reason === 'site-error') toast('Could not save site settings', 'bad');
    refreshStatus();
  }

  const isLocked = () =>
    (engine.isComparing() && ui.tab !== 'saved') || (engine.state.paused && ['content', 'style', 'attrs'].includes(ui.tab) && !!ui.el);

  // ---------- rendering ----------

  function render(animate) {
    if (!ui.root) return;
    ui.root.querySelector('.sub').textContent = location.host || location.protocol.replace(':', '');
    renderStrip();
    renderTarget();
    renderTabs();
    renderView(animate);
    renderGuard();
    renderFoot();
    refreshStatus();
  }

  function renderStrip() {
    const strip = ui.root.querySelector('.strip');
    const d = engine.state.draft;
    const err = d && engine.state.errors.get(d.id);
    if (engine.isComparing()) {
      strip.innerHTML = `<div class="strip-in">${icon('eye')}<span>Showing the original page</span>
        <button class="btn sm" data-act="compare">Back to my edits</button></div>`;
    } else if (engine.state.paused) {
      strip.innerHTML = `<div class="strip-in">${icon('pause')}<span>Edits are paused on ${esc(host())}</span>
        <button class="btn sm" data-act="pause">${icon('play')}Resume</button></div>`;
    } else if (err) {
      strip.innerHTML = `<div class="strip-in bad">${icon('alert')}<span title="${esc(err)}">${esc(err)}</span></div>`;
    } else {
      strip.innerHTML = '';
    }
  }

  function nameHtml(el) {
    const p = selector.parts(el);
    return `<span class="t">${esc(p.tag)}</span>${p.id ? `<span class="i">#${esc(p.id)}</span>` : ''}${p.cls
      .map((c) => `<span class="c">.${esc(c)}</span>`)
      .join('')}`;
  }

  function renderTarget() {
    const t = ui.root.querySelector('.target');
    const el = ui.el;
    const d = engine.state.draft;
    if (!el || !d || ui.tab === 'site' || ui.tab === 'saved') {
      t.hidden = true;
      t.innerHTML = '';
      return;
    }
    t.hidden = false;
    const chain = [];
    for (let n = el.parentElement; n && chain.length < 4; n = n.parentElement) chain.unshift(n);
    const crumbs = chain
      .map((n, i) => `<button class="crumb" data-act="crumb" data-up="${chain.length - i}" title="Select parent">${esc(selector.label(n))}</button><span class="sep">/</span>`)
      .join('');
    const r = el.getBoundingClientRect();
    const n = selector.count(d.selector);
    const match = n === 1 ? ['ok', '1 match'] : n > 1 ? ['many', `${n} matches`] : ['none', 'no match'];
    const saved = engine.isSaved(d.id);
    t.innerHTML = `
      <div class="crumbs">${crumbs}</div>
      <div class="tgt">
        <div class="tgt-name">${nameHtml(el)}</div>
        <div class="meta"><span class="state ${saved ? 'saved' : 'new'}">${saved ? 'saved' : 'unsaved'}</span><span>${Math.round(r.width)}×${Math.round(r.height)}</span></div>
      </div>
      <div class="selrow">
        <input class="input" data-field="selector" value="${esc(d.selector)}" spellcheck="false" title="CSS selector used to find this element after reload. Press Enter to apply.">
        <span class="match ${match[0]}">${match[1]}</span>
      </div>`;
  }

  function renderTabs() {
    const idx = Math.max(0, TABS.indexOf(ui.tab));
    ui.root.querySelector('.tab-ind').style.transform = `translateX(${idx * 100}%)`;
    for (const b of ui.root.querySelectorAll('.tab')) b.classList.toggle('active', b.dataset.tab === ui.tab);
    ui.root.querySelector('.tab .count').textContent = engine.state.edits.length || '';
  }

  function renderView(animate) {
    const v = ui.view;
    let html;
    if (ui.tab === 'saved') html = viewSaved();
    else if (ui.tab === 'site') html = viewSite();
    else if (!ui.el || !engine.state.draft) html = viewEmpty();
    else if (ui.tab === 'content') html = viewContent();
    else if (ui.tab === 'style') html = viewStyle();
    else html = viewAttrs();
    v.innerHTML = html;
    v.classList.toggle('locked', isLocked());
    for (const sw of v.querySelectorAll('[data-sw]')) sw.style.setProperty('--sw', sw.dataset.sw);
    for (const ta of v.querySelectorAll('textarea.aval')) grow(ta);
    if (animate) {
      v.classList.remove('swap');
      void v.offsetWidth;
      v.classList.add('swap');
    }
  }

  /** Re-render the view but keep focus and caret in the field the user is typing in. */
  function renderViewKeep() {
    const a = ui.root.activeElement;
    let key = null;
    const rowKey = (node) => {
      const row = node.closest('[data-prop],[data-name],[data-rule]');
      return row ? row.dataset.prop || row.dataset.name || row.dataset.rule : null;
    };
    if (a && ui.view.contains(a)) {
      key = { field: a.dataset.field || a.dataset.add || '', row: rowKey(a), s: a.selectionStart, e: a.selectionEnd };
    }
    renderView(false);
    if (!key) return;
    for (const f of ui.view.querySelectorAll('[data-field],[data-add]')) {
      if ((f.dataset.field || f.dataset.add) !== key.field || rowKey(f) !== key.row) continue;
      f.focus();
      try { f.setSelectionRange(key.s, key.e); } catch { /* not a text field */ }
      break;
    }
  }

  function viewEmpty() {
    return `
      <div class="empty">
        ${ILLUS}
        <h3>Select an element</h3>
        <p>Click anything on the page to change it. Saved changes are applied again every time you visit.</p>
        <button class="btn primary" data-act="pick">${icon('crosshair')}Pick element <span class="kbd">P</span></button>
        <div class="tips">
          <span><span class="kbd">↑</span><span class="kbd">↓</span> parent / child</span>
          <span><span class="kbd">⇧</span> click hides</span>
          <span><span class="kbd">${IS_MAC ? '⌥' : 'Alt'}</span> click deletes</span>
          <span><span class="kbd">Esc</span> cancel</span>
        </div>
      </div>`;
  }

  function viewContent() {
    const d = engine.state.draft;
    const el = ui.el;
    const mode = d.content ? d.content.mode : ui.contentMode;
    const value = d.content ? d.content.value : mode === 'text' ? el.textContent : el.innerHTML;
    const kids = el.children.length;
    const head = `
      <div class="row between">
        <div class="seg">
          <button class="${mode === 'text' ? 'active' : ''}" data-act="mode" data-mode="text">Text</button>
          <button class="${mode === 'html' ? 'active' : ''}" data-act="mode" data-mode="html">HTML</button>
        </div>
        <div class="row">
          ${d.content ? `<button class="btn sm ghost" data-act="content-revert" title="Back to the page's original content">${icon('undo')}Revert</button>` : ''}
          <button class="btn sm ${ui.inline ? 'primary' : ''}" data-act="inline">${icon(ui.inline ? 'check' : 'pencil')}${ui.inline ? 'Done' : 'Edit on page'}</button>
        </div>
      </div>`;
    if (value.length > MAX_EDITOR_CHARS) {
      return `${head}<div class="notice">${icon('alert')}<span>This element holds ${value.length.toLocaleString()} characters, too much for the editor. Pick a smaller element, or use Edit on page.</span></div>`;
    }
    return `${head}
      ${ui.inline ? '<p class="hint live">Typing directly into the page. Esc or Done to finish.</p>' : ''}
      <textarea class="input content" data-field="content" spellcheck="false" ${ui.inline ? 'readonly' : ''}>${esc(value)}</textarea>
      ${mode === 'text' && kids ? `<p class="hint warn">Text mode flattens the ${plural(kids, 'child element')} inside. Switch to HTML to keep the markup.</p>` : ''}
      <p class="hint">Changes preview live. <span class="kbd">${MOD}S</span> saves them.</p>`;
  }

  function viewStyle() {
    const d = engine.state.draft;
    const cs = getComputedStyle(ui.el);
    const rows = Object.entries(d.styles);
    const quick = QUICK_PROPS.filter((p) => !(p in d.styles));
    const rowHtml = ([p, v]) => {
      const shown = v || cs.getPropertyValue(p).trim();
      const sw = COLOR_PROP.test(p)
        ? `<label class="swatch" data-sw="${esc(shown)}" title="Pick a color"><input type="color" data-field="style-color" value="${toHex(shown)}"></label>`
        : '<span class="swatch none"></span>';
      return `
        <div class="srow" data-prop="${esc(p)}">
          ${sw}
          <input class="input sm" data-field="style-prop" value="${esc(p)}" list="gu-props" spellcheck="false">
          <input class="input sm" data-field="style-value" value="${esc(v)}" placeholder="${esc(cs.getPropertyValue(p).trim())}" spellcheck="false">
          <button class="icon-btn sm danger" data-act="style-del" title="Remove override">${icon('x')}</button>
        </div>`;
    };
    return `
      <div class="section">
        <div class="row between">
          <div class="label">Overrides <b>${rows.length || ''}</b></div>
          ${rows.length ? `<button class="btn sm ghost" data-act="copy-css" title="Copy as a CSS rule">${icon('copy')}Copy CSS</button>` : ''}
        </div>
        <div class="srows">${rows.length ? rows.map(rowHtml).join('') : '<div class="mini-empty">No overrides yet. Add a property below.</div>'}</div>
        <div class="addrow" data-form="style">
          <input class="input sm" data-add="prop" placeholder="property" list="gu-props" spellcheck="false">
          <input class="input sm" data-add="value" placeholder="value (empty = current)" spellcheck="false">
          <button class="btn primary" data-act="add-style" title="Add (Enter)">${icon('plus')}</button>
        </div>
      </div>
      ${quick.length ? `<div class="section"><div class="label">Common</div>
      <div class="chips">${quick.map((p) => `<button class="chip" data-act="quick" data-prop="${p}">${p}</button>`).join('')}</div></div>` : ''}
      <p class="hint">Applied with <code>!important</code>, so the page's own CSS can't override them.</p>`;
  }

  function viewAttrs() {
    const d = engine.state.draft;
    const el = ui.el;
    const names = [];
    for (const a of el.attributes) if (!(ui.inline && a.name === 'contenteditable')) names.push(a.name);
    for (const n of Object.keys(d.attrs)) if (!names.includes(n)) names.push(n);
    const rows = names.map((name) => {
      const edited = name in d.attrs;
      const removed = d.attrs[name] === null;
      const value = removed ? d.original.attrs[name] ?? '' : edited ? d.attrs[name] : el.getAttribute(name) ?? '';
      return `
        <div class="arow ${edited ? 'edited' : ''} ${removed ? 'removed' : ''}" data-name="${esc(name)}">
          <div class="aname" title="${esc(name)}">${edited ? '<span class="dot"></span>' : ''}${esc(name)}</div>
          <textarea class="input sm aval" rows="1" data-field="attr-value" spellcheck="false" ${removed ? 'disabled' : ''}>${esc(value)}</textarea>
          <div class="aacts">
            ${edited ? `<button class="icon-btn sm" data-act="attr-revert" title="Back to original">${icon('undo')}</button>` : ''}
            ${removed ? '' : `<button class="icon-btn sm danger" data-act="attr-del" title="Remove attribute">${icon('trash')}</button>`}
          </div>
        </div>`;
    });
    return `
      <div class="label">Attributes <b>${names.length || ''}</b></div>
      <div class="arows">${rows.length ? rows.join('') : '<div class="mini-empty">This element has no attributes.</div>'}</div>
      <div class="addrow" data-form="attr">
        <input class="input sm" data-add="name" placeholder="name" spellcheck="false">
        <input class="input sm" data-add="value" placeholder="value" spellcheck="false">
        <button class="btn primary" data-act="add-attr" title="Add (Enter)">${icon('plus')}</button>
      </div>`;
  }

  function viewSite() {
    const s = engine.state.site;
    const p = prefs();
    const rules = s.rules
      .map(
        (r) => `
        <div class="rule ${r.enabled ? '' : 'off'}" data-rule="${esc(r.id)}">
          <button class="switch ${r.enabled ? 'on' : ''}" data-act="rule-toggle" title="${r.enabled ? 'Turn off' : 'Turn on'}"></button>
          <input class="input sm" data-field="rule-find" value="${esc(r.find)}" spellcheck="false">
          <span class="arrow">→</span>
          <input class="input sm" data-field="rule-replace" value="${esc(r.replace)}" placeholder="(remove)" spellcheck="false">
          <div class="row tight">
            <button class="opt ${r.caseSensitive ? 'on' : ''}" data-act="rule-case" title="Match case">Aa</button>
            <button class="opt ${r.wholeWord ? 'on' : ''}" data-act="rule-word" title="Whole word">W</button>
            <button class="icon-btn sm danger" data-act="rule-del" title="Delete rule">${icon('x')}</button>
          </div>
        </div>`,
      )
      .join('');
    const seg = (field, value, opts) =>
      `<div class="seg">${opts.map(([v, l]) => `<button class="${value === v ? 'active' : ''}" data-act="pref" data-pref="${field}" data-value="${v}">${l}</button>`).join('')}</div>`;
    return `
      <div class="section">
        <div class="row between"><div class="label">Custom CSS</div><span class="hint">all of ${esc(host())}</span></div>
        <textarea class="input code" data-field="site-css" spellcheck="false" placeholder="/* Any CSS, applied on every page of this site */\nbody { font-family: Georgia, serif; }">${esc(s.css)}</textarea>
      </div>
      <div class="section">
        <div class="row between"><div class="label">Replace text <b>${s.rules.length || ''}</b></div><span class="hint">every page of this site</span></div>
        <div class="rules">${rules || ''}</div>
        <div class="rule-add" data-form="rule">
          <input class="input sm" data-add="find" placeholder="find" spellcheck="false">
          <span class="arrow">→</span>
          <input class="input sm" data-add="replace" placeholder="replace with" spellcheck="false">
          <button class="btn primary" data-act="rule-add" title="Add (Enter)">${icon('plus')}</button>
        </div>
      </div>
      <div class="section">
        <div class="label">Preferences</div>
        <div class="pref"><span>Theme</span>${seg('theme', ['light', 'dark'].includes(p.theme) ? p.theme : 'auto', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']])}</div>
        <div class="pref"><span>New edits apply to</span>${seg('defaultScope', p.defaultScope === 'page' ? 'page' : 'site', [['site', 'Whole site'], ['page', 'This page']])}</div>
        <div class="keys">
          <span class="kbd">Alt⇧E</span><span>open / close Glowup</span>
          <span class="kbd">P</span><span>pick an element, ⇧ click hides, ${IS_MAC ? '⌥' : 'Alt'} click deletes</span>
          <span class="kbd">Del</span><span>delete the selected element</span>
          <span class="kbd">C</span><span>switch between original and edited page</span>
          <span class="kbd">${MOD}S</span><span>save the selected element</span>
        </div>
      </div>
      <p class="hint site-status">Changes in this tab save automatically.</p>`;
  }

  function viewSaved() {
    const { edits, draft, errors, site } = engine.state;
    const siteBits = [];
    if (site.css.trim()) siteBits.push('custom CSS');
    if (site.rules.length) siteBits.push(plural(site.rules.length, 'text rule'));
    const siteCard = siteBits.length
      ? `<div class="sitecard" data-act="goto-site">${icon('globe')}<span><b>Site settings</b> · ${siteBits.join(', ')}</span></div>`
      : '';
    if (!edits.length) {
      return `
        ${siteCard}
        <div class="empty">
          ${ILLUS}
          <h3>No saved edits on this page</h3>
          <p>Edits saved here and site-wide edits for ${esc(host())} show up in this list.</p>
          <div class="row">
            <button class="btn primary" data-act="pick">${icon('crosshair')}Pick element</button>
            <button class="btn" data-act="import" title="Import a Glowup .json file">${icon('upload')}Import</button>
          </div>
        </div>`;
    }
    const armed = Date.now() - ui.resetArmed < 3000;
    const cards = edits.map((e) => {
      const found = !!selector.query(e.selector);
      const tags = [];
      if (e.content) tags.push(`<span class="tag">${e.content.mode}</span>`);
      const ns = Object.keys(e.styles).length;
      if (ns) tags.push(`<span class="tag">${plural(ns, 'style')}</span>`);
      const na = Object.keys(e.attrs).length;
      if (na) tags.push(`<span class="tag">${plural(na, 'attr')}</span>`);
      if (e.hidden) tags.push('<span class="tag">hidden</span>');
      if (e.deleted) tags.push('<span class="tag b">deleted</span>');
      if (!found) tags.push('<span class="tag w">not on page</span>');
      if (errors.has(e.id)) tags.push(`<span class="tag b" title="${esc(errors.get(e.id))}">error</span>`);
      const cls = [found ? '' : 'missing', draft && draft.id === e.id ? 'current' : '', e.disabled ? 'off' : ''].join(' ');
      return `
        <div class="card ${cls}" data-id="${esc(e.id)}" data-act="card-select">
          <div class="card-main">
            <div class="card-lbl" title="${e.scope === 'site' ? 'Applies to the whole site' : 'Applies to this page only'}">${icon(e.scope === 'site' ? 'globe' : 'file')}${esc(e.label)}</div>
            <code title="${esc(e.selector)}">${esc(e.selector)}</code>
            <div class="tags">${tags.join('')}</div>
          </div>
          <div class="card-acts">
            <button class="switch ${e.disabled ? '' : 'on'}" data-act="card-toggle" title="${e.disabled ? 'Turn on' : 'Turn off'}"></button>
            <button class="icon-btn sm danger" data-act="card-reset" title="Remove this edit and restore the original">${icon('undo')}</button>
          </div>
        </div>`;
    });
    return `
      ${siteCard}
      <div class="row between">
        <div class="label">${plural(edits.length, 'saved edit')}</div>
        <div class="row tight">
          <button class="icon-btn sm" data-act="export" title="Export this site's edits">${icon('download')}</button>
          <button class="icon-btn sm" data-act="import" title="Import edits">${icon('upload')}</button>
          <button class="btn sm danger ${armed ? 'armed' : ''}" data-act="reset-all">${armed ? 'Click again to confirm' : 'Reset all'}</button>
        </div>
      </div>
      <div class="cards">${cards.join('')}</div>`;
  }

  function renderGuard() {
    const g = ui.root.querySelector('.guard');
    const d = engine.state.draft;
    if (!ui.guard || !d) {
      g.innerHTML = '';
      return;
    }
    g.innerHTML = `
      <div class="guard-in">
        <div class="guard-txt"><b>Unsaved changes</b><span>${esc(d.label)}</span></div>
        <button class="btn sm ghost" data-act="guard-cancel">Keep editing</button>
        <button class="btn sm" data-act="guard-discard">Discard</button>
        <button class="btn sm primary" data-act="guard-save">Save</button>
      </div>`;
  }

  function renderFoot() {
    const f = ui.root.querySelector('.foot');
    const d = engine.state.draft;
    if (!ui.el || !d || ui.tab === 'site') {
      f.innerHTML = '';
      return;
    }
    f.innerHTML = `
      <div class="seg" title="Where this edit applies">
        <button class="${d.scope === 'site' ? 'active' : ''}" data-act="scope" data-scope="site" title="Every page on ${esc(host())}">${icon('globe')}</button>
        <button class="${d.scope === 'page' ? 'active' : ''}" data-act="scope" data-scope="page" title="This page only">${icon('file')}</button>
      </div>
      <button class="icon-btn ${d.hidden ? 'toggled' : ''}" data-act="hide" title="${d.hidden ? 'Show element again' : 'Hide element'}">${icon(d.hidden ? 'eyeOff' : 'eye')}</button>
      <button class="icon-btn" data-act="reset-el" title="Restore this element to original">${icon('undo')}</button>
      <button class="icon-btn danger" data-act="delete-el" title="Delete element (Del)">${icon('del')}</button>
      <span class="spacer"></span>
      <button class="btn ghost" data-act="discard">Discard</button>
      <button class="btn primary" data-act="save">Save <span class="kbd">${MOD}S</span></button>`;
  }

  function refreshStatus() {
    if (!ui.root) return;
    const dirty = engine.isDirty();
    ui.panel.classList.toggle('is-dirty', dirty);
    const save = ui.root.querySelector('.foot [data-act="save"]');
    if (save && !save.classList.contains('done')) save.disabled = !dirty;
    const discard = ui.root.querySelector('[data-act="discard"]');
    if (discard) discard.disabled = !dirty;
    ui.root.querySelector('.head [data-act="pick"]').classList.toggle('on', ui.picking);
    ui.root.querySelector('.head [data-act="compare"]').classList.toggle('on', engine.isComparing());
    const pause = ui.root.querySelector('.head [data-act="pause"]');
    pause.innerHTML = icon(engine.state.paused ? 'play' : 'pause');
    pause.title = engine.state.paused ? 'Resume edits on this site' : 'Pause edits on this site';
    pause.classList.toggle('warned', engine.state.paused);
    ui.root.querySelector('.tab .count').textContent = engine.state.edits.length || '';
  }

  // ---------- toasts / guard ----------

  function toast(msg, kind = 'ok') {
    if (!ui.root) return;
    const box = ui.root.querySelector('.toasts');
    while (box.children.length >= 3) box.firstElementChild.remove();
    const t = document.createElement('div');
    t.className = `toast ${kind}`;
    t.innerHTML = `<span class="tdot"></span><span>${esc(msg)}</span>`;
    box.append(t);
    setTimeout(() => {
      t.classList.add('out');
      setTimeout(() => t.remove(), 150);
    }, 2200);
  }

  function askGuard(run) {
    ui.guard = { run };
    renderGuard();
  }

  async function resolveGuard(choice) {
    const g = ui.guard;
    ui.guard = null;
    renderGuard();
    if (!g || choice === 'cancel') return;
    if (choice === 'save') {
      if (!(await doSave())) return;
    } else {
      endInline();
      engine.discard(ui.el);
    }
    g.run();
  }

  // ---------- selection ----------

  function select(el) {
    if (!(el instanceof Element) || el === ui.host) return;
    if (ui.el === el && engine.state.draft) return;
    if (engine.isDirty()) {
      askGuard(() => select(el));
      return;
    }
    endInline();
    if (engine.state.draft) engine.dropDraft();
    const d = engine.beginDraft(el);
    if (!d) {
      ui.el = null;
      toast("Can't target that element (shadow DOM or detached)", 'warn');
      render();
      return;
    }
    ui.el = el;
    ui.contentMode = d.content ? d.content.mode : el.children.length ? 'html' : 'text';
    if (ui.tab === 'saved' || ui.tab === 'site') ui.tab = 'content';
    render(true);
  }

  function relink() {
    const d = engine.state.draft;
    const n = d && selector.query(d.selector);
    if (n && n !== ui.el && !engine.isPlaceholder(n)) {
      ui.el = n;
      renderTarget();
    }
  }

  // ---------- picker (with shift-click zap) ----------

  function isOurs(e) {
    return !!ui.host && e.composedPath().includes(ui.host);
  }

  function startPick() {
    if (ui.picking) return;
    endInline();
    compare(false);
    ui.picking = true;
    ui.pi.classList.add('picking');
    addEventListener('pointermove', onPickMove, true);
    for (const t of PICK_BLOCKED) addEventListener(t, onPickBlock, true);
    addEventListener('keydown', onPickKey, true);
    addEventListener('keyup', onPickKeyUp, true);
    engine.setPickCursor(true);
    refreshStatus();
  }

  function stopPick() {
    if (!ui.picking) return;
    ui.picking = false;
    ui.hoverEl = null;
    ui.pickMod = null;
    if (ui.pi) ui.pi.classList.remove('picking');
    removeEventListener('pointermove', onPickMove, true);
    for (const t of PICK_BLOCKED) removeEventListener(t, onPickBlock, true);
    removeEventListener('keydown', onPickKey, true);
    removeEventListener('keyup', onPickKeyUp, true);
    engine.setPickCursor(false);
    refreshStatus();
  }

  const modOf = (e) => (e.altKey ? 'del' : e.shiftKey ? 'zap' : null);

  function setHover(el, force) {
    if (el === ui.hoverEl && !force) return;
    ui.hoverEl = el;
    ui.hlHover.classList.toggle('zap', !!ui.pickMod);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const hint = ui.pickMod === 'del' ? 'click to delete' : ui.pickMod === 'zap' ? 'click to hide' : '';
    ui.hoverLabel.innerHTML = `${nameHtml(el)}<span class="d">${Math.round(r.width)}×${Math.round(r.height)}</span>${hint ? `<span class="z">${hint}</span>` : ''}`;
  }

  function syncPickMod(e) {
    const m = modOf(e);
    if (m !== ui.pickMod) {
      ui.pickMod = m;
      setHover(ui.hoverEl, true);
    }
  }

  function onPickMove(e) {
    syncPickMod(e);
    if (isOurs(e)) setHover(null);
    else setHover(e.target instanceof Element ? e.target : null);
  }

  function onPickBlock(e) {
    if (isOurs(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type !== 'click') return;
    const el = ui.hoverEl || (e.target instanceof Element ? e.target : null);
    if (!el) return;
    if (e.altKey) {
      removeEl(el);
      return;
    }
    if (e.shiftKey) {
      zap(el);
      return;
    }
    stopPick();
    select(el);
  }

  async function zap(el) {
    if (el === ui.el) {
      toast('Use the eye button for the selected element', 'info');
      return;
    }
    try {
      const label = await engine.zap(el);
      if (!label) toast("Can't target that element", 'warn');
      else toast(`Hidden ${label}. Shift-click more, Esc to stop`);
      ui.hoverEl = null;
      renderTabs();
      if (ui.tab === 'saved') renderView(false);
    } catch (err) {
      toast(`Couldn't hide: ${err && err.message ? err.message : err}`, 'bad');
    }
  }

  async function removeEl(el) {
    if (el === ui.el) {
      await deleteSelected();
      return;
    }
    try {
      const label = await engine.removeElement(el);
      if (!label) toast("Can't target that element", 'warn');
      else toast(`Deleted ${label}. Restore it from Saved`);
      ui.hoverEl = null;
      renderTabs();
      if (ui.tab === 'saved') renderView(false);
    } catch (err) {
      toast(`Couldn't delete: ${err && err.message ? err.message : err}`, 'bad');
    }
  }

  async function deleteSelected() {
    const el = ui.el;
    if (!el) return;
    endInline();
    if (engine.state.draft) {
      engine.discard(el); // unsaved tweaks to an element being deleted don't matter
      if (engine.state.draft) engine.dropDraft();
    }
    ui.el = null;
    ui.guard = null;
    try {
      const label = await engine.removeElement(el);
      toast(label ? `Deleted ${label}. Restore it from Saved` : "Can't target that element", label ? 'ok' : 'warn');
    } catch (err) {
      toast(`Couldn't delete: ${err && err.message ? err.message : err}`, 'bad');
    }
    render();
  }

  function onPickKeyUp(e) {
    if (e.key === 'Shift' || e.key === 'Alt') syncPickMod(e);
  }

  function onPickKey(e) {
    const h = ui.hoverEl;
    if (e.key === 'Shift' || e.key === 'Alt') {
      syncPickMod(e);
      if (e.key === 'Alt') e.preventDefault();
      return;
    }
    if (e.key === 'Escape') stopPick();
    else if (isOurs(e)) return;
    else if (e.key === 'ArrowUp' && h && h.parentElement) setHover(h.parentElement);
    else if (e.key === 'ArrowDown' && h && h.firstElementChild) setHover(h.firstElementChild);
    else if (e.key === 'Enter' && h) {
      stopPick();
      select(h);
    } else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  // ---------- overlay loop ----------

  function place(box, el) {
    if (!el || !el.isConnected) {
      if (box.dataset.k) {
        box.classList.remove('show');
        box.dataset.k = '';
      }
      return;
    }
    const r = el.getBoundingClientRect();
    const k = `${r.left}|${r.top}|${r.width}|${r.height}`;
    if (box.dataset.k === k) return;
    box.dataset.k = k;
    box.style.transform = `translate(${r.left}px, ${r.top}px)`;
    box.style.width = `${r.width}px`;
    box.style.height = `${r.height}px`;
    box.classList.add('show');
    if (box === ui.hlHover) ui.hoverLabel.classList.toggle('below', r.top < 26);
  }

  function frame() {
    ui.raf = requestAnimationFrame(frame);
    if (ui.el && !ui.el.isConnected && ++ui.tick % 20 === 0) relink();
    place(ui.hlHover, ui.picking ? ui.hoverEl : null);
    place(ui.hlSelect, ui.el);
    place(ui.hlPeek, ui.peekEl);
  }

  function startLoop() {
    if (!ui.raf) ui.raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    cancelAnimationFrame(ui.raf);
    ui.raf = 0;
    if (!ui.root) return;
    for (const b of [ui.hlHover, ui.hlSelect, ui.hlPeek]) {
      b.classList.remove('show');
      b.dataset.k = '';
    }
  }

  function onPeek(e) {
    const card = e.target.closest && e.target.closest('.card[data-id]');
    const edit = card && engine.state.edits.find((x) => x.id === card.dataset.id);
    ui.peekEl = edit ? selector.query(edit.selector) : null;
  }

  // ---------- inline (contenteditable) editing ----------

  function startInline() {
    const el = ui.el;
    if (!el || ui.inline) return;
    engine.updateDraft((d) => engine.captureContent(d, el));
    ui.inline = { el, prev: el.getAttribute('contenteditable') };
    engine.state.editingEl = el;
    el.setAttribute('contenteditable', 'true');
    el.addEventListener('input', onInlineInput);
    el.focus({ preventScroll: true });
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch { /* not selectable */ }
    renderView(false);
  }

  function onInlineInput() {
    const el = ui.inline && ui.inline.el;
    if (!el) return;
    ui.contentMode = 'html';
    engine.updateDraft((d) => {
      d.content = { mode: 'html', value: el.innerHTML };
    });
    const ta = ui.view.querySelector('[data-field="content"]');
    if (ta) ta.value = el.innerHTML;
    refreshStatus();
  }

  function endInline() {
    if (!ui.inline) return;
    const { el, prev } = ui.inline;
    ui.inline = null;
    el.removeEventListener('input', onInlineInput);
    try {
      if (prev == null) el.removeAttribute('contenteditable');
      else el.setAttribute('contenteditable', prev);
    } catch { /* gone */ }
    if (document.activeElement === el && el.blur) el.blur();
    engine.state.editingEl = null;
    engine.updateDraft(() => {}); // re-apply now that the element is no longer being typed into
    if (ui.open && ui.tab === 'content') renderView(false);
  }

  // ---------- compare / import / export ----------

  /** Toggle between the original page and the edited one. */
  function compare(on) {
    if (on && engine.state.paused) {
      toast('Edits are paused, the page is already original', 'info');
      return;
    }
    if (on === engine.isComparing()) return;
    if (on) {
      stopPick();
      endInline();
    }
    engine.setCompare(on);
    if (!ui.pi) return;
    ui.pi.classList.toggle('comparing', engine.isComparing());
    if (ui.open) {
      renderStrip();
      ui.view.classList.toggle('locked', isLocked());
      refreshStatus();
    }
  }

  function exportEdits() {
    const { edits, site } = engine.state;
    if (!edits.length && !site.css.trim() && !site.rules.length) {
      toast('Nothing to export yet', 'info');
      return;
    }
    const payload = { app: 'glowup', format: 2, origin: location.origin, exportedAt: new Date().toISOString(), edits, site };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `glowup-${location.hostname || 'local'}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast(`Exported ${plural(edits.length, 'edit')}${site.css.trim() || site.rules.length ? ' and site settings' : ''}`);
  }

  async function importFile(input) {
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) throw new Error('file is over 5 MB');
    const data = JSON.parse(await file.text());
    const raw = Array.isArray(data) ? data : data && data.app === 'glowup' && Array.isArray(data.edits) ? data.edits : null;
    if (!raw) throw new Error('not a Glowup export');
    const list = raw.map((e) => store.normalizeEdit(e, e && e.scope === 'page' ? 'page' : 'site')).filter(Boolean);
    const site = data && data.site ? store.normalizeSite(data.site) : null;
    if (!list.length && !site) throw new Error('nothing valid inside');
    const { added, replaced } = await engine.importAll(list, site);
    ui.tab = 'saved';
    render(true);
    const from = data && typeof data.origin === 'string' && data.origin !== location.origin ? ` from ${data.origin}` : '';
    toast(`Imported ${added} new, ${replaced} updated${from}`, raw.length > list.length ? 'warn' : 'ok');
  }

  async function copyCss() {
    const d = engine.state.draft;
    if (!d) return;
    const body = Object.entries(d.styles)
      .filter(([, v]) => String(v).trim())
      .map(([p, v]) => `  ${p}: ${v};`)
      .join('\n');
    const text = `${d.selector} {\n${body}\n}\n`;
    try {
      await navigator.clipboard.writeText(text);
      toast('CSS copied');
    } catch {
      toast('Clipboard blocked on this page', 'warn');
    }
  }

  // ---------- site tab ----------

  function updateRule(id, fn) {
    engine.updateSite((s) => {
      const r = s.rules.find((x) => x.id === id);
      if (r) fn(r);
    });
  }

  function addRule() {
    const form = ui.view.querySelector('[data-form="rule"]');
    const find = form.querySelector('[data-add="find"]').value;
    const replace = form.querySelector('[data-add="replace"]').value;
    if (!find.trim()) {
      toast('Type something to find', 'warn');
      return;
    }
    if (find.length > 500) {
      toast('That search text is too long', 'bad');
      return;
    }
    engine.updateSite((s) => {
      s.rules.push({ id: crypto.randomUUID(), find, replace, caseSensitive: false, wholeWord: false, enabled: true });
    });
    renderView(false);
    const next = ui.view.querySelector('[data-form="rule"] [data-add="find"]');
    if (next) next.focus();
  }

  // ---------- actions ----------

  async function doSave() {
    if (!engine.state.draft) return false;
    endInline();
    try {
      const result = await engine.save();
      if (result === 'removed') toast('Nothing left to keep, edit removed', 'info');
      else if (result !== 'saved') toast('Nothing to save yet', 'info');
      renderTarget();
      renderFoot();
      renderTabs();
      if (ui.tab === 'saved') renderView(false);
      if (result === 'saved') flashSaved();
      refreshStatus();
      return true;
    } catch (err) {
      toast(`Save failed: ${err && err.message ? err.message : err}`, 'bad');
      return false;
    }
  }

  function flashSaved() {
    const btn = ui.root.querySelector('.foot [data-act="save"]');
    if (!btn) return;
    btn.classList.add('done');
    btn.disabled = false;
    btn.innerHTML = `${icon('check')}Saved`;
    setTimeout(() => {
      if (!btn.isConnected) return;
      btn.classList.remove('done');
      btn.innerHTML = `Save <span class="kbd">${MOD}S</span>`;
      refreshStatus();
    }, 1200);
  }

  function addStyle(propRaw, valueRaw) {
    let prop = String(propRaw || '').trim();
    if (!prop.startsWith('--')) prop = prop.toLowerCase();
    if (!engine.PROP_RE.test(prop)) {
      toast('That is not a CSS property name', 'bad');
      return;
    }
    let value = String(valueRaw ?? '').trim();
    if (!value) value = getComputedStyle(ui.el).getPropertyValue(prop).trim();
    engine.updateDraft((d) => {
      d.styles[prop] = value;
    });
    renderView(false);
    for (const row of ui.view.querySelectorAll('.srow')) {
      if (row.dataset.prop !== prop) continue;
      const input = row.querySelector('[data-field="style-value"]');
      input.focus();
      input.select();
    }
    refreshStatus();
  }

  function addAttr() {
    const form = ui.view.querySelector('[data-form="attr"]');
    let name = form.querySelector('[data-add="name"]').value.trim();
    const value = form.querySelector('[data-add="value"]').value;
    if (ui.el.namespaceURI === 'http://www.w3.org/1999/xhtml') name = name.toLowerCase();
    if (!ATTR_NAME.test(name)) {
      toast('Invalid attribute name', 'bad');
      return;
    }
    const el = ui.el;
    engine.updateDraft((d) => {
      engine.captureAttr(d, el, name);
      d.attrs[name] = value;
    });
    renderView(false);
    refreshStatus();
  }

  function applySelector(raw) {
    const d = engine.state.draft;
    const sel = raw.trim();
    if (!d || sel === d.selector) return;
    if (!selector.isValid(sel)) {
      toast('Invalid CSS selector', 'bad');
      renderTarget();
      return;
    }
    const el = selector.query(sel);
    if (!el) {
      toast('That selector matches nothing on this page', 'warn');
      renderTarget();
      return;
    }
    engine.retarget(ui.el, el, sel);
    ui.el = el;
    render();
    toast(selector.count(sel) > 1 ? 'Selector set. Styles apply to every match' : 'Selector updated', 'info');
  }

  function setTab(t) {
    if (ui.tab === t) return;
    if (t === 'site' || t === 'saved') endInline();
    ui.tab = t;
    renderTarget();
    renderTabs();
    renderView(true);
    renderFoot();
    refreshStatus();
  }

  async function onClick(e) {
    const tab = e.target.closest('[data-tab]');
    if (tab) {
      setTab(tab.dataset.tab);
      return;
    }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const el = ui.el;
    const d = engine.state.draft;
    const ruleId = b.closest('[data-rule]') && b.closest('[data-rule]').dataset.rule;
    switch (b.dataset.act) {
      case 'pick':
        if (ui.picking) stopPick();
        else startPick();
        break;
      case 'compare':
        compare(!engine.isComparing());
        break;
      case 'export':
        exportEdits();
        break;
      case 'import':
        ui.root.querySelector('.file').click();
        break;
      case 'goto-site':
        setTab('site');
        break;
      case 'pause':
        await engine.setPaused(!engine.state.paused);
        toast(engine.state.paused ? 'Paused. Showing the original site' : 'Edits are back on', 'info');
        render();
        break;
      case 'collapse':
        setCollapsed(!ui.collapsed);
        break;
      case 'close':
        close();
        break;
      case 'crumb': {
        let n = el;
        for (let i = Number(b.dataset.up); i > 0 && n && n.parentElement; i--) n = n.parentElement;
        select(n);
        break;
      }
      case 'mode': {
        const m = b.dataset.mode;
        ui.contentMode = m;
        if (d && d.content && el) {
          const value = m === 'text' ? el.textContent : el.innerHTML;
          engine.updateDraft((x) => {
            x.content = { mode: m, value };
          });
        }
        renderView(false);
        refreshStatus();
        break;
      }
      case 'inline':
        if (ui.inline) endInline();
        else startInline();
        refreshStatus();
        break;
      case 'content-revert':
        endInline();
        engine.revertContent(el);
        ui.contentMode = el.children.length ? 'html' : 'text';
        renderView(false);
        refreshStatus();
        break;
      case 'quick':
        addStyle(b.dataset.prop, '');
        break;
      case 'add-style': {
        const form = ui.view.querySelector('[data-form="style"]');
        addStyle(form.querySelector('[data-add="prop"]').value, form.querySelector('[data-add="value"]').value);
        break;
      }
      case 'style-del': {
        const p = b.closest('[data-prop]').dataset.prop;
        engine.updateDraft((x) => {
          delete x.styles[p];
        });
        renderView(false);
        refreshStatus();
        break;
      }
      case 'copy-css':
        await copyCss();
        break;
      case 'add-attr':
        addAttr();
        break;
      case 'attr-del': {
        const n = b.closest('[data-name]').dataset.name;
        engine.updateDraft((x) => {
          engine.captureAttr(x, el, n);
          x.attrs[n] = null;
        });
        renderView(false);
        refreshStatus();
        break;
      }
      case 'attr-revert':
        engine.revertAttr(el, b.closest('[data-name]').dataset.name);
        renderView(false);
        refreshStatus();
        break;
      case 'rule-add':
        addRule();
        break;
      case 'rule-toggle':
        updateRule(ruleId, (r) => { r.enabled = !r.enabled; });
        renderView(false);
        break;
      case 'rule-case':
        updateRule(ruleId, (r) => { r.caseSensitive = !r.caseSensitive; });
        renderView(false);
        break;
      case 'rule-word':
        updateRule(ruleId, (r) => { r.wholeWord = !r.wholeWord; });
        renderView(false);
        break;
      case 'rule-del':
        engine.updateSite((s) => {
          s.rules = s.rules.filter((r) => r.id !== ruleId);
        });
        renderView(false);
        break;
      case 'pref': {
        savePrefs({ [b.dataset.pref]: b.dataset.value });
        if (b.dataset.pref === 'theme') applyTheme();
        renderView(false);
        break;
      }
      case 'card-toggle': {
        e.stopPropagation();
        const id = b.closest('[data-id]').dataset.id;
        const edit = engine.state.edits.find((x) => x.id === id);
        if (edit) await engine.setEnabled(id, !!edit.disabled);
        renderView(false);
        break;
      }
      case 'card-reset': {
        e.stopPropagation();
        const id = b.closest('[data-id]').dataset.id;
        const wasCurrent = d && d.id === id;
        await engine.reset(id);
        if (wasCurrent && el) engine.beginDraft(el);
        ui.peekEl = null;
        render();
        toast('Deleted. Element restored', 'info');
        break;
      }
      case 'card-select': {
        const edit = engine.state.edits.find((x) => x.id === b.dataset.id);
        if (edit && edit.deleted) {
          toast('Deleted element. Switch it off or press undo to bring it back', 'info');
          break;
        }
        const target = edit && selector.query(edit.selector);
        if (!target) {
          toast('That element is not on this page right now', 'warn');
          break;
        }
        target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        select(target);
        break;
      }
      case 'reset-all':
        if (Date.now() - ui.resetArmed < 3000) {
          ui.resetArmed = 0;
          endInline();
          await engine.resetAll();
          if (el) engine.beginDraft(el);
          render();
          toast('All edits deleted', 'info');
        } else {
          ui.resetArmed = Date.now();
          renderView(false);
          setTimeout(() => {
            if (ui.open && ui.tab === 'saved') renderView(false);
          }, 3050);
        }
        break;
      case 'scope':
        engine.updateDraft((x) => {
          x.scope = b.dataset.scope;
        });
        renderFoot();
        refreshStatus();
        toast(b.dataset.scope === 'site' ? `Applies to all of ${host()}` : 'Applies to this page only', 'info');
        break;
      case 'hide':
        engine.updateDraft((x) => {
          x.hidden = !x.hidden;
        });
        renderFoot();
        refreshStatus();
        break;
      case 'reset-el': {
        if (!d || !el) break;
        endInline();
        const wasSaved = engine.isSaved(d.id);
        if (wasSaved) await engine.reset(d.id, el);
        else engine.discard(el);
        engine.beginDraft(el);
        render();
        toast(wasSaved ? 'Element restored to original' : 'Changes cleared', 'info');
        break;
      }
      case 'delete-el':
        await deleteSelected();
        break;
      case 'discard':
        endInline();
        engine.discard(el);
        if (el) engine.beginDraft(el);
        render();
        toast('Changes discarded', 'info');
        break;
      case 'save':
        await doSave();
        break;
      case 'guard-save':
        await resolveGuard('save');
        break;
      case 'guard-discard':
        await resolveGuard('discard');
        break;
      case 'guard-cancel':
        await resolveGuard('cancel');
        break;
      default:
        break;
    }
  }

  function onInput(e) {
    const t = e.target;
    const f = t.dataset && t.dataset.field;
    if (!f) return;
    if (f === 'site-css') {
      const value = t.value;
      debounce('css', 150, () => engine.updateSite((s) => { s.css = value; }));
      markSiteUnsaved();
      return;
    }
    if (f === 'rule-find' || f === 'rule-replace') {
      const id = t.closest('[data-rule]').dataset.rule;
      const value = t.value;
      if (f === 'rule-find' && (!value || value.length > 500)) return;
      debounce(`rule-${id}-${f}`, 220, () => updateRule(id, (r) => {
        if (f === 'rule-find') r.find = value;
        else r.replace = value;
      }));
      markSiteUnsaved();
      return;
    }
    const d = engine.state.draft;
    const el = ui.el;
    if (!d || !el) return;
    switch (f) {
      case 'content': {
        const mode = d.content ? d.content.mode : ui.contentMode;
        const hadContent = !!d.content;
        engine.updateDraft((x) => {
          engine.captureContent(x, el);
          x.content = { mode, value: t.value };
        });
        if (!hadContent) renderViewKeep(); // reveal the Revert button
        break;
      }
      case 'style-value': {
        const row = t.closest('[data-prop]');
        const p = row.dataset.prop;
        engine.updateDraft((x) => {
          x.styles[p] = t.value;
        });
        const sw = row.querySelector('.swatch:not(.none)');
        if (sw) {
          const shown = t.value || getComputedStyle(el).getPropertyValue(p).trim();
          sw.style.setProperty('--sw', shown);
          sw.querySelector('input').value = toHex(shown);
        }
        break;
      }
      case 'style-color': {
        const row = t.closest('[data-prop]');
        const p = row.dataset.prop;
        engine.updateDraft((x) => {
          x.styles[p] = t.value;
        });
        row.querySelector('[data-field="style-value"]').value = t.value;
        row.querySelector('.swatch').style.setProperty('--sw', t.value);
        break;
      }
      case 'attr-value': {
        const row = t.closest('[data-name]');
        const n = row.dataset.name;
        const wasEdited = n in d.attrs;
        engine.updateDraft((x) => {
          engine.captureAttr(x, el, n);
          x.attrs[n] = t.value;
        });
        grow(t);
        if (!wasEdited) renderViewKeep(); // show the modified dot + revert button
        break;
      }
      default:
        return;
    }
    refreshStatus();
  }

  function markSiteUnsaved() {
    const s = ui.view.querySelector('.site-status');
    if (s) s.textContent = 'Saving…';
  }

  function onChange(e) {
    const t = e.target;
    const f = t.dataset && t.dataset.field;
    if (f === 'selector') {
      applySelector(t.value);
      return;
    }
    if (f !== 'style-prop') return;
    const old = t.closest('[data-prop]').dataset.prop;
    let np = t.value.trim();
    if (!np.startsWith('--')) np = np.toLowerCase();
    if (np && !engine.PROP_RE.test(np)) {
      toast('That is not a CSS property name', 'bad');
      t.value = old;
      return;
    }
    engine.updateDraft((x) => {
      const entries = Object.entries(x.styles);
      x.styles = {};
      for (const [k, v] of entries) {
        if (k === old) {
          if (np) x.styles[np] = v;
        } else if (k !== np) {
          x.styles[k] = v;
        }
      }
    });
    renderView(false);
    refreshStatus();
  }

  function onPanelKey(e) {
    const mod = IS_MAC ? e.metaKey : e.ctrlKey;
    const t = e.target;
    if (mod && e.key.toLowerCase() === 's') {
      e.preventDefault();
      doSave();
      return;
    }
    if (e.key === 'Escape') {
      if (ui.picking) stopPick();
      else if (ui.inline) endInline();
      else if (ui.guard) resolveGuard('cancel');
      else if (ui.root.activeElement) ui.root.activeElement.blur();
      return;
    }
    if (e.key === 'Tab' && t.dataset && t.dataset.field === 'site-css') {
      e.preventDefault();
      const s = t.selectionStart;
      t.setRangeText('  ', s, t.selectionEnd, 'end');
      t.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    if (e.key === 'Enter' && t.dataset && t.dataset.add) {
      e.preventDefault();
      const form = t.closest('[data-form]').dataset.form;
      if (form === 'style') {
        const f = t.closest('[data-form]');
        addStyle(f.querySelector('[data-add="prop"]').value, f.querySelector('[data-add="value"]').value);
      } else if (form === 'attr') addAttr();
      else addRule();
      return;
    }
    if (e.key === 'Enter' && t.dataset && t.dataset.field === 'selector') {
      e.preventDefault();
      applySelector(t.value);
      return;
    }
    const typing = t.matches && t.matches('input, textarea, select');
    if (typing || mod || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'c') {
      e.preventDefault();
      compare(!engine.isComparing());
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && ui.el && !ui.inline) {
      e.preventDefault();
      deleteSelected();
    } else if (k === 'p') {
      e.preventDefault();
      if (ui.picking) stopPick();
      else startPick();
    }
  }

  function onGlobalKey(e) {
    if (ui.picking || isOurs(e)) return;
    const mod = IS_MAC ? e.metaKey : e.ctrlKey;
    if (mod && e.key.toLowerCase() === 's' && engine.isDirty()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      doSave();
      return;
    }
    if (ui.inline && e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      endInline();
      return;
    }
    const t = e.target;
    const editable = t instanceof Element && (t.matches('input, textarea, select') || t.isContentEditable);
    if ((e.key === 'Delete' || e.key === 'Backspace') && ui.el && !ui.inline && !editable && !mod && !e.altKey) {
      e.preventDefault();
      e.stopImmediatePropagation();
      deleteSelected();
      return;
    }
    // While typing into the page, keep the site's own shortcuts from eating keystrokes.
    if (ui.inline && e.target instanceof Node && ui.inline.el.contains(e.target)) e.stopImmediatePropagation();
  }

  // ---------- layout: drag, collapse, resize ----------

  function clamp(v, lo, hi) {
    return Math.min(Math.max(v, lo), hi);
  }

  function placePanel(x, y) {
    const r = ui.panel.getBoundingClientRect();
    const nx = clamp(x, 8, Math.max(8, innerWidth - r.width - 8));
    const ny = clamp(y, 8, Math.max(8, innerHeight - 56));
    ui.pos = { x: nx, y: ny };
    ui.panel.style.left = `${nx}px`;
    ui.panel.style.top = `${ny}px`;
    ui.panel.style.right = 'auto';
  }

  function onDragStart(e) {
    if (e.button !== 0 || e.target.closest('button')) return;
    const head = e.currentTarget;
    const r = ui.panel.getBoundingClientRect();
    const ox = e.clientX - r.left;
    const oy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    ui.panel.classList.add('dragging');
    const move = (ev) => placePanel(ev.clientX - ox, ev.clientY - oy);
    const up = () => {
      head.removeEventListener('pointermove', move);
      head.removeEventListener('pointerup', up);
      head.removeEventListener('pointercancel', up);
      ui.panel.classList.remove('dragging');
      savePrefs({ ...(ui.pos || {}) });
    };
    head.addEventListener('pointermove', move);
    head.addEventListener('pointerup', up);
    head.addEventListener('pointercancel', up);
    e.preventDefault();
  }

  function setCollapsed(c) {
    ui.collapsed = c;
    ui.panel.classList.toggle('collapsed', c);
    const b = ui.root.querySelector('[data-act="collapse"]');
    b.innerHTML = icon(c ? 'expand' : 'minus');
    b.title = c ? 'Expand' : 'Collapse';
    savePrefs({ collapsed: c });
  }

  function onResize() {
    if (ui.pos) placePanel(ui.pos.x, ui.pos.y);
  }

  // ---------- small utils ----------

  function grow(ta) {
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight + 2, 220)}px`;
  }

  function toHex(value) {
    const p = ui.probe;
    if (!p) return '#000000';
    p.style.color = '';
    p.style.color = value;
    if (!p.style.color) return '#000000';
    const m = getComputedStyle(p).color.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
    if (!m) return '#000000';
    return '#' + m.slice(1, 4).map((n) => clamp(Math.round(Number(n)), 0, 255).toString(16).padStart(2, '0')).join('');
  }

  PI.ui = { toggle, destroy, onNavigate, isOpen: () => ui.open };
})();
