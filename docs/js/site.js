/* Glowup site: scripted hero demo, live playground, small interactions. No dependencies. */
(() => {
  'use strict';

  // ── Edit these two once the repo and the store listing exist ──────────────
  const CONFIG = {
    repo: 'https://github.com/oleksandrmet33-stack/GlowUp',
    store: 'https://chromewebstore.google.com/detail/glowup-edit-any-website-e/ekjogeegglklicdlmjbglcnnnbhepahb',
  };
  // ───────────────────────────────────────────────────────────────────────────

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tpl = $('#site-tpl');

  /* ---------- links, year, nav ---------- */
  const links = {
    repo: CONFIG.repo,
    releases: `${CONFIG.repo}/releases/latest`,
    issues: `${CONFIG.repo}/issues/new`,
    store: CONFIG.store || `${CONFIG.repo}/releases/latest`,
  };
  for (const a of $$('[data-link]')) a.href = links[a.dataset.link] || a.href;
  if (CONFIG.store) $$('[data-store-pending]').forEach((n) => n.remove());
  for (const y of $$('[data-year]')) y.textContent = String(new Date().getFullYear());
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const targets = $$('.sec-head, .card, .steps li, .ledger, .shot-frame, .faq details, .pg, .cta-in > *');
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach((t, i) => {
      t.classList.add('reveal');
      t.style.transitionDelay = `${(i % 3) * 60}ms`;
      io.observe(t);
    });
  }

  /* ---------- helpers for the fake site ---------- */
  function renderSite(host) {
    host.replaceChildren(tpl.content.cloneNode(true));
  }

  function boxIn(container, el) {
    const c = container.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
  }

  function placeBox(box, container, el, label) {
    const b = boxIn(container, el);
    box.style.transform = `translate(${b.x}px, ${b.y}px)`;
    box.style.width = `${b.w}px`;
    box.style.height = `${b.h}px`;
    box.classList.add('show');
    const lab = box.querySelector('.hl-label');
    if (lab && label != null) lab.innerHTML = label;
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ================================================================
     HERO DEMO: a scripted, looping tour of the extension
     ================================================================ */
  const demo = $('#demo');
  if (demo) {
    const vp = $('.viewport', demo);
    const site = $('[data-site]', demo);
    const hover = $('.hl-hover', demo);
    const sel = $('.hl-sel', demo);
    const cursor = $('.cursor', demo);
    const panel = $('.mini-panel', demo);
    const pill = $('.cmp-pill', demo);
    const cap = $('.demo-step', demo);
    const badge = $('.badge', demo);
    const mp = {
      tag: $('.mp-tag', demo), state: $('.mp-state', demo), text: $('.mp-text', demo),
      sw: $('.mp-sw', demo), val: $('.mp-val', demo), save: $('.mp-save', demo),
    };
    const NEW_TITLE = 'Free notes. No catch.';
    const ACCENT = '#FF5B2E';
    let visible = true;
    let cursorPos = { x: 0, y: 0 };

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.15 }).observe(demo);

    const sleep = async (ms) => {
      const end = performance.now() + ms;
      while (performance.now() < end || !visible || document.hidden) {
        await new Promise((r) => setTimeout(r, Math.min(80, Math.max(16, end - performance.now()))));
      }
    };
    const step = (t) => { cap.textContent = t; };
    const q = (s) => $(s, site);

    function moveTo(target, fx = 0.35, fy = 0.55) {
      let x;
      let y;
      if (target instanceof Element) {
        const b = boxIn(vp, target);
        x = b.x + b.w * fx;
        y = b.y + b.h * fy;
      } else {
        ({ x, y } = target);
      }
      cursorPos = { x, y };
      cursor.style.setProperty('--pos', `translate(${x}px, ${y}px)`);
      cursor.style.transform = `translate(${x}px, ${y}px)`;
      return sleep(800);
    }

    async function click() {
      cursor.classList.remove('click');
      void cursor.offsetWidth;
      cursor.classList.add('click');
      await sleep(220);
    }

    async function retype(setter, from, to) {
      let cur = from;
      let i = 0;
      while (i < Math.min(cur.length, to.length) && cur[i] === to[i]) i++;
      while (cur.length > i) {
        cur = cur.slice(0, -1);
        setter(cur);
        await sleep(22);
      }
      for (const ch of to.slice(i)) {
        cur += ch;
        setter(cur);
        await sleep(48);
      }
    }

    function applyEdits() {
      const h1 = q('.s-h1');
      h1.textContent = NEW_TITLE;
      const b = q('.s-primary');
      b.style.background = ACCENT;
      b.style.borderRadius = '99px';
      q('.s-cookie').classList.add('gone');
    }

    function resetDemo() {
      renderSite(site);
      [hover, sel].forEach((b) => b.classList.remove('show', 'zap'));
      panel.classList.remove('show', 'dirty');
      pill.classList.remove('show');
      badge.classList.remove('show');
      badge.textContent = '0';
      mp.tag.textContent = '—';
      mp.state.textContent = 'select an element';
      mp.text.textContent = '';
      mp.sw.style.background = '#2952ff';
      mp.val.textContent = '—';
      mp.save.classList.remove('done');
      mp.save.textContent = 'Save ⌘S';
    }

    async function loop() {
      for (;;) {
        resetDemo();
        await moveTo({ x: vp.clientWidth * 0.62, y: vp.clientHeight * 0.75 });
        step('Open Glowup with Alt+Shift+E');
        await sleep(500);
        panel.classList.add('show');
        await sleep(700);

        // pick + rewrite the headline
        step('Pick any element');
        const h1 = q('.s-h1');
        await moveTo(h1, 0.3, 0.5);
        placeBox(hover, vp, h1, `<span class="t">h1</span><span class="d">${Math.round(h1.offsetWidth)}×${Math.round(h1.offsetHeight)}</span>`);
        await sleep(450);
        await click();
        hover.classList.remove('show');
        placeBox(sel, vp, h1);
        mp.tag.textContent = 'h1';
        mp.state.textContent = 'unsaved';
        mp.text.textContent = h1.textContent;
        await sleep(500);
        step('Rewrite it');
        panel.classList.add('dirty');
        await retype((t) => { h1.textContent = t; mp.text.textContent = t; placeBox(sel, vp, h1); }, h1.textContent, NEW_TITLE);
        await sleep(600);

        // restyle the button
        step('Restyle anything');
        const btn = q('.s-primary');
        await moveTo(btn, 0.5, 0.55);
        placeBox(hover, vp, btn, '<span class="t">a.btn</span>');
        await sleep(350);
        await click();
        hover.classList.remove('show');
        placeBox(sel, vp, btn);
        mp.tag.textContent = 'a.btn';
        mp.text.textContent = btn.textContent;
        await sleep(450);
        mp.sw.style.background = ACCENT;
        mp.val.textContent = ACCENT.toLowerCase();
        btn.style.background = ACCENT;
        await sleep(450);
        btn.style.borderRadius = '99px';
        await sleep(300);
        placeBox(sel, vp, btn);
        await sleep(600);

        // shift-click the cookie banner away
        step('Shift-click to hide the junk');
        const cookie = q('.s-cookie');
        sel.classList.remove('show');
        await moveTo(cookie, 0.4, 0.5);
        hover.classList.add('zap');
        placeBox(hover, vp, cookie, '<span class="t">div.cookie</span><span class="z">click to hide</span>');
        await sleep(650);
        await click();
        hover.classList.remove('show', 'zap');
        cookie.classList.add('gone');
        await sleep(700);

        // save
        step('Save');
        if (panel.offsetParent) {
          await moveTo(mp.save, 0.5, 0.6);
          await click();
        }
        mp.save.classList.add('done');
        mp.save.textContent = '✓ Saved';
        panel.classList.remove('dirty');
        badge.textContent = '3';
        badge.classList.add('show');
        await sleep(900);

        // reload: the page comes back original, then Glowup reapplies
        step('Reload the page…');
        const reloadIcon = $('.reload', demo);
        const vr = vp.getBoundingClientRect();
        const rr = reloadIcon.getBoundingClientRect();
        await moveTo({ x: Math.max(8, rr.left - vr.left + 4), y: 6 });
        await click();
        demo.classList.add('reloading');
        sel.classList.remove('show');
        panel.classList.remove('show');
        await sleep(650);
        renderSite(site);
        applyEdits();
        demo.classList.remove('reloading');
        step('Still there. Every visit.');
        await moveTo({ x: vp.clientWidth * 0.7, y: vp.clientHeight * 0.8 });
        await sleep(1500);

        // compare
        step('Press C: original vs. edited');
        renderSite(site);
        pill.classList.add('show');
        await sleep(1700);
        pill.classList.remove('show');
        applyEdits();
        step('Your version is back');
        await sleep(2200);
      }
    }

    if (reduceMotion) {
      renderSite(site);
      applyEdits();
      cursor.style.display = 'none';
      step('Your edits, applied on every visit');
    } else {
      renderSite(site);
      requestAnimationFrame(() => loop());
    }
  }

  /* ================================================================
     PLAYGROUND: real picking + editing, persisted to localStorage
     ================================================================ */
  const pgView = $('.pg-view');
  if (pgView) {
    const KEY = 'glowup-playground-v1';
    const pgSite = $('[data-pg-site]');
    const hover = $('.pg-hover', pgView);
    const tools = $('.pg-tools', pgView);
    const tag = $('.pg-tag', tools);
    const count = $('.pg-count');
    const PICKABLE = '.s-logo, .s-links > span, .s-btn, .s-cookie, .s-eyebrow, .s-h1, .s-lead, .s-card, .s-card b, .s-card span';
    let edits = load();
    let selected = null;

    for (const b of $$('[data-color]', tools)) b.style.setProperty('--c', b.dataset.color);

    function load() {
      try {
        const v = JSON.parse(localStorage.getItem(KEY) || '{}');
        return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
      } catch {
        return {};
      }
    }
    function persist() {
      try { localStorage.setItem(KEY, JSON.stringify(edits)); } catch { /* storage blocked */ }
      const n = Object.keys(edits).length;
      count.textContent = `${n} edit${n === 1 ? '' : 's'} saved`;
    }
    const label = (el) => `${el.localName === 'h4' ? 'h1' : el.localName}${el.classList[0] ? '.' + el.classList[0].replace(/^s-/, '') : ''}`;

    function build() {
      renderSite(pgSite);
      $$(PICKABLE, pgSite).forEach((el, i) => {
        el.dataset.pick = String(i);
        el.tabIndex = 0;
      });
      for (const [k, e] of Object.entries(edits)) {
        const el = pgSite.querySelector(`[data-pick="${CSS.escape(k)}"]`);
        if (!el) continue;
        if (typeof e.text === 'string') el.textContent = e.text;
        if (typeof e.color === 'string') el.style.color = e.color;
        if (e.hidden) el.classList.add('pg-hidden');
        if (e.deleted) el.remove();
      }
      persist();
    }

    function patch(el, change) {
      const k = el.dataset.pick;
      edits[k] = { ...(edits[k] || {}), ...change };
      persist();
    }

    function deselect() {
      if (selected) selected.style.outline = '';
      selected = null;
      tools.hidden = true;
    }

    function select(el) {
      deselect();
      selected = el;
      el.style.outline = '2px solid #FF5B2E';
      el.style.outlineOffset = '2px';
      hover.classList.remove('show');
      tag.textContent = label(el);
      tools.hidden = false;
      const b = boxIn(pgView, el);
      const tw = tools.offsetWidth;
      const th = tools.offsetHeight;
      const x = Math.min(Math.max(8, b.x), pgView.clientWidth - tw - 8);
      const y = b.y - th - 10 >= 6 ? b.y - th - 10 : b.y + b.h + 10;
      tools.style.left = `${x}px`;
      tools.style.top = `${y}px`;
    }

    pgView.addEventListener('pointermove', (e) => {
      const el = e.target.closest && e.target.closest('[data-pick]');
      if (!el || el === selected || el.isContentEditable) {
        hover.classList.remove('show');
        return;
      }
      placeBox(hover, pgView, el, `<span class="t">${esc(label(el))}</span>`);
    });
    pgView.addEventListener('pointerleave', () => hover.classList.remove('show'));

    pgView.addEventListener('click', (e) => {
      if (tools.contains(e.target)) return;
      const el = e.target.closest('[data-pick]');
      if (el && el.isContentEditable) return;
      if (el) select(el);
      else deselect();
    });
    pgView.addEventListener('keydown', (e) => {
      const el = e.target.closest && e.target.closest('[data-pick]');
      if (el && !el.isContentEditable && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        select(el);
      }
      if (e.key === 'Escape') deselect();
    });

    tools.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || !selected) return;
      const el = selected;
      switch (b.dataset.tool) {
        case 'text': {
          tools.hidden = true;
          el.style.outline = '';
          el.contentEditable = 'true';
          el.focus();
          const r = document.createRange();
          r.selectNodeContents(el);
          getSelection().removeAllRanges();
          getSelection().addRange(r);
          const done = () => {
            el.contentEditable = 'false';
            el.removeEventListener('blur', done);
            el.removeEventListener('keydown', onKey);
            patch(el, { text: el.textContent });
            selected = null;
          };
          const onKey = (ev) => {
            if (ev.key === 'Enter' || ev.key === 'Escape') {
              ev.preventDefault();
              el.blur();
            }
          };
          el.addEventListener('blur', done);
          el.addEventListener('keydown', onKey);
          break;
        }
        case 'color':
          el.style.color = b.dataset.color;
          patch(el, { color: b.dataset.color });
          break;
        case 'hide':
          el.classList.add('pg-hidden');
          patch(el, { hidden: true });
          deselect();
          break;
        case 'delete':
          patch(el, { deleted: true });
          deselect();
          el.remove();
          break;
        default:
          break;
      }
    });

    $('[data-pg="reload"]').addEventListener('click', () => {
      deselect();
      pgView.classList.add('reloading');
      setTimeout(() => {
        build();
        pgView.classList.remove('reloading');
      }, reduceMotion ? 0 : 450);
    });
    $('[data-pg="reset"]').addEventListener('click', () => {
      edits = {};
      deselect();
      build();
    });

    build();
  }

  /* ---------- feature card: original/edited toggle ---------- */
  for (const t of $$('[data-compare-toggle]')) {
    const sample = t.parentElement.querySelector('.cmp-sample b');
    t.addEventListener('click', () => {
      const on = t.getAttribute('aria-pressed') !== 'true';
      t.setAttribute('aria-pressed', String(on));
      sample.style.opacity = '0';
      setTimeout(() => {
        sample.textContent = on ? sample.dataset.b : sample.dataset.a;
        sample.style.opacity = '1';
      }, 150);
    });
  }

  /* ---------- screenshot tabs ---------- */
  const shotImg = $('.shot-frame img');
  if (shotImg) {
    const srcs = shotImg.dataset.srcs.split('|');
    const alts = ['Glowup panel editing styles', 'Glowup Site tab with custom CSS and text replacement', 'Glowup Saved tab listing edits', 'Glowup in light theme comparing original and edited page'];
    const tabs = $$('.shots [role="tab"]');
    const show = (i) => {
      tabs.forEach((t, j) => t.setAttribute('aria-selected', String(i === j)));
      shotImg.style.opacity = '0';
      setTimeout(() => {
        shotImg.src = srcs[i];
        shotImg.alt = alts[i];
        shotImg.onload = () => { shotImg.style.opacity = '1'; };
      }, 150);
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
  }
})();
