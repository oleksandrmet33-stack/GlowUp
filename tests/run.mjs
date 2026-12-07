import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

// Usage: node tests/run.mjs   (set CHROME_PATH if Chrome is not in the default macOS location)
const H = dirname(fileURLToPath(import.meta.url));
const OUT = join(H, 'out');
mkdirSync(OUT, { recursive: true });
const PROFILE = mkdtempSync(join(tmpdir(), 'glowup-test-'));
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9333', '--allow-file-access-from-files', '--no-first-run',
  '--user-data-dir=' + PROFILE, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50; i++) { try { targets = await (await fetch('http://127.0.0.1:9333/json/list')).json(); if (targets.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map();
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result.result.value; };
const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, 'base64')); };
const mouse = async (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
const results = [];
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); };
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false });
await send('Page.enable');
const load = async () => { await send('Page.navigate', { url: `file://${H}/page.html` }); await sleep(700); await ev(`new Promise(r=>{const t=()=>__PI.engine.state.loaded?r(1):setTimeout(t,30);t()})`); };
await load();
await ev(`localStorage.clear()`); await load();

// 1) programmatic edit + save
await ev(`(async () => {
  const E = __PI.engine; const h1 = document.querySelector('h1');
  E.beginDraft(h1);
  E.updateDraft(d => { E.captureContent(d, h1); d.content = {mode:'text', value:'Hacked Title'}; d.styles.color = 'rgb(255, 0, 128)'; E.captureAttr(d, h1, 'title'); d.attrs.title = 'tip'; });
  await E.save();
  const ad = document.querySelector('.ad'); E.dropDraft(); E.beginDraft(ad); E.updateDraft(d => { d.hidden = true; d.scope = 'site'; }); await E.save();
  const a = document.querySelector('a'); E.dropDraft(); E.beginDraft(a); E.updateDraft(d => { E.captureAttr(d, a, 'href'); d.attrs.href = 'https://example.com/'; E.captureContent(d,a); d.content={mode:'html', value:'<b>bold link</b>'} }); await E.save(); E.dropDraft();
})()`);
check('badge count after saves', (await ev('__badge')) === 3, await ev('__badge'));

// 2) reload: edits must come back
await load();
const st = await ev(`(() => { const h1 = document.querySelector('h1'), a=document.querySelector('a'); return { text: h1.textContent, color: getComputedStyle(h1).color, title: h1.getAttribute('title'), ad: getComputedStyle(document.querySelector('.ad')).display, href: a.getAttribute('href'), linkHtml: a.innerHTML, n: __PI.engine.state.edits.length } })()`);
check('text survives reload', st.text === 'Hacked Title', st.text);
check('style survives reload', st.color === 'rgb(255, 0, 128)', st.color);
check('attr survives reload', st.title === 'tip', st.title);
check('hide survives reload', st.ad === 'none', st.ad);
check('html+attr survive reload', st.href === 'https://example.com/' && st.linkHtml === '<b>bold link</b>', JSON.stringify([st.href, st.linkHtml]));

// 3) framework-style re-render: replace h1 with fresh original
const rr = await ev(`new Promise(r => { const old = document.querySelector('h1'); const n = document.createElement('h1'); n.textContent='Original Title'; old.replaceWith(n); setTimeout(()=>r(document.querySelector('h1').textContent), 50); })`);
check('re-applied after re-render', rr === 'Hacked Title', rr);
const rr2 = await ev(`new Promise(r => { document.querySelector('h1').textContent = 'Framework wrote this'; setTimeout(()=>r(document.querySelector('h1').textContent), 50); })`);
check('re-applied after text overwrite', rr2 === 'Hacked Title', rr2);

// 4) reset single edit
const rs = await ev(`(async () => { const E=__PI.engine; const e = E.state.edits.find(x=>x.selector.includes('h1')); await E.reset(e.id); const h1=document.querySelector('h1'); return {t:h1.textContent, c:getComputedStyle(h1).color, title:h1.getAttribute('title')} })()`);
check('reset restores text', rs.t === 'Original Title', rs.t);
check('reset restores style', rs.c === 'rgb(34, 34, 34)', rs.c);
check('reset restores attr', rs.title === null, String(rs.title));
await load();
check('reset persisted', (await ev(`document.querySelector('h1').textContent`)) === 'Original Title');

// 5) pause
const pz = await ev(`(async () => { await __PI.engine.setPaused(true); const a=document.querySelector('a'); return [getComputedStyle(document.querySelector('.ad')).display, a.getAttribute('href'), a.innerHTML] })()`);
check('pause reverts', pz[0] === 'block' && pz[1] === '#x' && pz[2] === 'a link', JSON.stringify(pz));
await load();
check('pause persists across reload', (await ev(`getComputedStyle(document.querySelector('.ad')).display`)) === 'block');
await ev(`__PI.engine.setPaused(false)`);
check('resume re-applies', (await ev(`getComputedStyle(document.querySelector('.ad')).display`)) === 'none');

// 6) UI: open, pick via real mouse events, edit, save via UI, screenshots
await ev(`__PI.ui.toggle()`); await sleep(600);
await shot('ui-1-empty');
const sr = `document.querySelector('persist-inspect-root').shadowRoot`;
await ev(`${sr}.querySelector('.head [data-act=pick]').click()`);
const box = await ev(`(() => { const r = document.querySelectorAll('.card h3')[1].getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2] })()`);
await mouse('mouseMoved', box[0], box[1]); await sleep(300);
await shot('ui-2-picking');
await mouse('mousePressed', box[0], box[1]); await mouse('mouseReleased', box[0], box[1]); await sleep(500);
check('pick selected element', (await ev(`__PI.engine.state.draft && __PI.engine.state.draft.selector`)) !== null, await ev(`__PI.engine.state.draft && __PI.engine.state.draft.selector`));
await ev(`(() => { const ta = ${sr}.querySelector('[data-field=content]'); ta.value = 'Edited via UI ✨'; ta.dispatchEvent(new Event('input', {bubbles:true, composed:true})); })()`);
await sleep(200);
check('live preview', (await ev(`document.querySelectorAll('.card h3')[1].textContent`)) === 'Edited via UI ✨');
check('dirty flag', await ev(`__PI.engine.isDirty()`) === true);
await shot('ui-3-content');
await ev(`${sr}.querySelector('[data-tab=style]').click()`); await sleep(150);
await ev(`${sr}.querySelector('[data-act=quick][data-prop=color]').click()`); await sleep(100);
await ev(`(() => { const i = ${sr}.querySelector('.srow [data-field=style-value]'); i.value = '#d946ef'; i.dispatchEvent(new Event('input', {bubbles:true, composed:true})); })()`);
await ev(`${sr}.querySelector('[data-act=quick][data-prop=font-size]').click()`); await sleep(100);
await ev(`(() => { const i = [...${sr}.querySelectorAll('.srow')].find(r=>r.dataset.prop==='font-size').querySelector('[data-field=style-value]'); i.value = '28px'; i.dispatchEvent(new Event('input', {bubbles:true, composed:true})); i.blur() })()`);
await sleep(500);
await shot('ui-4-style');
await ev(`${sr}.querySelector('[data-tab=attrs]').click()`); await sleep(500);
await shot('ui-5-attrs');
await ev(`${sr}.querySelector('.foot [data-act=save]').click()`); await sleep(500);
check('ui save not dirty', await ev(`__PI.engine.isDirty()`) === false);
await shot('ui-6-saved-toast');
await ev(`${sr}.querySelector('[data-tab=saved]').click()`); await sleep(700);
await shot('ui-7-saved-list');
// guard: dirty + select other element
await ev(`${sr}.querySelector('.foot [data-act=hide]').click()`); await sleep(100);
await ev(`${sr}.querySelector('.head [data-act=close]').click()`); await sleep(400);
check('close blocked by unsaved guard', await ev(`!!${sr}.querySelector('.guard-in')`));
await shot('ui-8-guard');
await ev(`${sr}.querySelector('[data-act=guard-discard]').click()`); await sleep(400);
check('guard discard closes + reverts hide', await ev(`getComputedStyle(document.querySelectorAll('.card h3')[1]).display`) === 'block');
await load();
const fin = await ev(`(() => { const h = document.querySelectorAll('.card h3')[1]; return [h.textContent, getComputedStyle(h).color, getComputedStyle(h).fontSize] })()`);
check('UI-saved edit survives reload', fin[0] === 'Edited via UI ✨' && fin[1] === 'rgb(217, 70, 239)' && fin[2] === '28px', JSON.stringify(fin));
const cmp = await ev(`(() => { const h = document.querySelectorAll('.card h3')[1]; __PI.engine.setCompare(true); const on = [h.textContent, getComputedStyle(h).fontSize]; __PI.engine.setCompare(false); const off = [h.textContent, getComputedStyle(h).fontSize]; return {on, off} })()`);
check('compare shows original', cmp.on[0] === 'Card two' && cmp.on[1] !== '28px', JSON.stringify(cmp.on));
check('compare release restores edits', cmp.off[0] === 'Edited via UI ✨' && cmp.off[1] === '28px', JSON.stringify(cmp.off));
const imp = await ev(`(async () => { const e = __PI.store.normalizeEdit({ id: 'imp-1', selector: '.lead', styles: { 'letter-spacing': '3px' } }, 'site'); const r = await __PI.engine.importAll([e], null); return [r.added, getComputedStyle(document.querySelector('.lead')).letterSpacing] })()`);
check('import applies', imp[0] === 1 && imp[1] === '3px', JSON.stringify(imp));
await load();
check('import persists', (await ev(`getComputedStyle(document.querySelector('.lead')).letterSpacing`)) === '3px');
// site CSS + text rules
const site = await ev(`new Promise(async (res) => { const E=__PI.engine;
  E.updateSite(s => { s.css = 'body { background: rgb(1, 2, 3) !important; }'; s.rules.push({id:'r1', find:'text', replace:'TXT', caseSensitive:false, wholeWord:true, enabled:true}); });
  setTimeout(() => res([getComputedStyle(document.body).backgroundColor, document.querySelector('.card p').textContent]), 600); })`);
check('site css applies', site[0] === 'rgb(1, 2, 3)', site[0]);
check('text rule applies (whole word)', site[1] === 'Some TXT', site[1]);
const dyn = await ev(`new Promise(r => { const p = document.createElement('p'); p.className='dyn'; p.textContent = 'new text here, context stays'; document.body.append(p); setTimeout(() => r(p.textContent), 50); })`);
check('text rule on new nodes, whole-word respected', dyn === 'new TXT here, context stays', dyn);
await load();
check('site settings persist', (await ev(`[getComputedStyle(document.body).backgroundColor, document.querySelector('.card p').textContent].join('|')`)) === 'rgb(1, 2, 3)|Some TXT');
const cmp2 = await ev(`(() => { __PI.engine.setCompare(true); const a = document.querySelector('.card p').textContent; __PI.engine.setCompare(false); return [a, document.querySelector('.card p').textContent] })()`);
check('compare reverts + restores text rules', cmp2[0] === 'Some text' && cmp2[1] === 'Some TXT', JSON.stringify(cmp2));
const ruleOff = await ev(`new Promise(r => { __PI.engine.updateSite(s => { s.rules[0].enabled = false; }); setTimeout(() => r(document.querySelector('.card p').textContent), 50); })`);
check('disabling rule restores text', ruleOff === 'Some text', ruleOff);
// per-edit toggle
const tog = await ev(`(async () => { const E=__PI.engine; const e = E.state.edits.find(x => x.selector.includes('h3')); await E.setEnabled(e.id, false); const h = document.querySelectorAll('.card h3')[1]; const offT = h.textContent; await E.setEnabled(e.id, true); return [offT, h.textContent] })()`);
check('edit toggle off/on', tog[0] === 'Card two' && tog[1] === 'Edited via UI ✨', JSON.stringify(tog));
// zap
const z = await ev(`(async () => { const el = document.querySelectorAll('.card')[2]; const l = await __PI.engine.zap(el); return [l, getComputedStyle(el).display] })()`);
check('zap hides + saves', z[0] && z[1] === 'none', JSON.stringify(z));
await load();
check('zap persists', (await ev(`getComputedStyle(document.querySelectorAll('.card')[2]).display`)) === 'none');
// compare is a toggle in the UI
await ev(`(() => { const r = document.querySelector('persist-inspect-root'); if (!r || getComputedStyle(r).display === 'none') __PI.ui.toggle(); })()`); await sleep(300);
await ev(`${sr}.querySelector('.head [data-act=compare]').click()`); await sleep(600);
const t1 = await ev(`[__PI.engine.isComparing(), document.querySelectorAll('.cards > div')[1].querySelector('h3').textContent, !!${sr}.querySelector('.strip [data-act=compare]')]`);
check('compare toggles on and stays on', t1[0] === true && t1[1] === 'Card two' && t1[2] === true, JSON.stringify(t1));
await ev(`${sr}.querySelector('.strip [data-act=compare]').click()`); await sleep(200);
const t2 = await ev(`[__PI.engine.isComparing(), document.querySelectorAll('.cards > div')[1].querySelector('h3').textContent]`);
check('compare toggles back off', t2[0] === false && t2[1] === 'Edited via UI ✨', JSON.stringify(t2));
await ev(`__PI.ui.toggle()`); await sleep(300);
// delete
const before = await ev(`document.querySelectorAll('.cards > div')[1].querySelector('h3').textContent`);
const del = await ev(`(async () => { const E=__PI.engine; const first = document.querySelector('.cards .card'); const l = await E.removeElement(first);
  return [l, document.body.textContent.includes('Card one'), document.querySelectorAll('.cards > div:nth-of-type(2) h3')[0].textContent] })()`);
check('delete removes element', del[0] && del[1] === false, JSON.stringify(del));
check('other edits do not shift after delete', del[2] === before, del[2]);
await load();
const del2 = await ev(`[document.body.textContent.includes('Card one'), document.querySelector('.cards > div:nth-of-type(2) h3').textContent, document.querySelectorAll('[data-glowup-deleted]').length]`);
check('delete persists across reload, no cascade', del2[0] === false && del2[1] === before && del2[2] === 1, JSON.stringify(del2));
const del3 = await ev(`(async () => { const E=__PI.engine; const e = E.state.edits.find(x => x.deleted); await E.setEnabled(e.id, false); const on = document.querySelector('.cards > div:nth-of-type(1)').textContent.includes('Card one'); await E.setEnabled(e.id, true); const off = document.body.textContent.includes('Card one'); await E.reset(e.id); return [on, off, document.querySelector('.cards > div:nth-of-type(1) h3').textContent, document.querySelectorAll('[data-glowup-deleted]').length] })()`);
check('toggle off restores in place, on deletes, reset restores', del3[0] === true && del3[1] === false && del3[2] === 'Card one' && del3[3] === 0, JSON.stringify(del3));
// UI: alt-click in picker deletes
await ev(`(() => { if (!document.querySelector('persist-inspect-root')?.shadowRoot?.querySelector('.panel')?.offsetParent) __PI.ui.toggle(); })()`); await sleep(300);
await ev(`${sr}.querySelector('.head [data-act=pick]').click()`);
const pt = await ev(`(() => { const r = document.querySelector('.lead').getBoundingClientRect(); return [r.x + 20, r.y + r.height/2] })()`);
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt[0], y: pt[1], modifiers: 1 });
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt[0], y: pt[1], button: 'left', clickCount: 1, modifiers: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt[0], y: pt[1], button: 'left', clickCount: 1, modifiers: 1 });
await sleep(400);
check('alt-click deletes via picker', (await ev(`!document.querySelector('.lead')`)) === true);
console.log(results.join('\n'));
const failed = results.filter((r) => r.startsWith('FAIL')).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
ws.close(); chrome.kill();
try { rmSync(PROFILE, { recursive: true, force: true }); } catch {}
process.exit(failed ? 1 : 0);
