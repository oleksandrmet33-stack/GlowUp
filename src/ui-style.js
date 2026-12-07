(() => {
  'use strict';
  globalThis.__PI.uiCss = String.raw`
:host { all: initial; }
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; flex: none; }

/* ---------- tokens ---------- */
.pi {
  --bg: #171615;
  --raised: #201F1D;
  --sunken: #111010;
  --hover: #2A2826;
  --line: #2E2C29;
  --line2: #403D39;
  --text: #ECE9E4;
  --muted: #A19D96;
  --faint: #6F6B65;
  --accent: #FF5B2E;
  --accent-hover: #FF7350;
  --accent-ink: #1A0C06;
  --accent-soft: rgba(255, 91, 46, .14);
  --ok: #4CC38A;
  --warn: #E8B04B;
  --bad: #EF5B5B;
  --probe: #3B82F6;
  --shadow: 0 1px 0 rgba(255, 255, 255, .03) inset, 0 16px 40px rgba(0, 0, 0, .45), 0 2px 6px rgba(0, 0, 0, .3);
  --mono: ui-monospace, "SF Mono", "JetBrains Mono", "Cascadia Code", Menlo, Consolas, monospace;
  font: 450 12.5px/1.45 ui-sans-serif, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
  color: var(--text);
  -webkit-font-smoothing: antialiased;
}
.pi.light {
  --bg: #FAF9F6; --raised: #FFFFFF; --sunken: #F1EFEA; --hover: #ECE9E3; --line: #E4E1DA; --line2: #CFCBC2;
  --text: #1B1A18; --muted: #66625B; --faint: #9A958C; --accent: #E54A1D; --accent-hover: #CC3F14; --accent-ink: #FFFFFF;
  --accent-soft: rgba(229, 74, 29, .1); --ok: #1F9D62; --warn: #B7791F; --bad: #D33A3A;
  --shadow: 0 16px 40px rgba(30, 25, 15, .14), 0 2px 6px rgba(30, 25, 15, .08);
}
@media (prefers-color-scheme: light) {
  .pi.auto {
    --bg: #FAF9F6; --raised: #FFFFFF; --sunken: #F1EFEA; --hover: #ECE9E3; --line: #E4E1DA; --line2: #CFCBC2;
    --text: #1B1A18; --muted: #66625B; --faint: #9A958C; --accent: #E54A1D; --accent-hover: #CC3F14; --accent-ink: #FFFFFF;
    --accent-soft: rgba(229, 74, 29, .1); --ok: #1F9D62; --warn: #B7791F; --bad: #D33A3A;
    --shadow: 0 16px 40px rgba(30, 25, 15, .14), 0 2px 6px rgba(30, 25, 15, .08);
  }
}
.mono, code { font-family: var(--mono); }
.probe { display: none; }

/* ---------- page overlays ---------- */
.hl { position: fixed; left: 0; top: 0; width: 0; height: 0; pointer-events: none; opacity: 0; transition: opacity .12s; will-change: transform, width, height; }
.hl.show { opacity: 1; }
.hl-hover { background: rgba(59, 130, 246, .16); outline: 1px solid rgba(59, 130, 246, .9); transition: opacity .12s, transform .08s ease-out, width .08s ease-out, height .08s ease-out; }
.hl-hover.zap { background: rgba(239, 91, 91, .18); outline-color: #EF5B5B; }
.hl-select { outline: 2px solid var(--accent); outline-offset: 0; }
.hl-peek { background: rgba(59, 130, 246, .12); outline: 1px dashed rgba(59, 130, 246, .9); }
.hl-label {
  position: absolute; left: -1px; bottom: calc(100% + 4px);
  display: flex; align-items: center; white-space: nowrap;
  font: 500 11px/1 var(--mono); padding: 5px 7px; border-radius: 4px;
  background: #1B1A18; color: #ECE9E4; box-shadow: 0 4px 12px rgba(0, 0, 0, .3);
}
.hl-label.below { bottom: auto; top: calc(100% + 4px); }
.hl-label .t { color: #FF8A65; }
.hl-label .i { color: #F5C46B; }
.hl-label .c { color: #8FB8FF; }
.hl-label .d { color: #9A958C; margin-left: 8px; }
.hl-label .z { color: #EF5B5B; margin-left: 8px; }

/* ---------- panel ---------- */
.panel {
  position: fixed; top: 14px; right: 14px; width: 380px; max-height: calc(100vh - 28px);
  display: flex; flex-direction: column; pointer-events: auto; overflow: hidden;
  background: var(--bg); border: 1px solid var(--line2); border-radius: 12px; box-shadow: var(--shadow);
  animation: panel-in .16s ease-out;
  transition: opacity .15s;
}
.panel.closing { animation: panel-out .12s ease-in forwards; }
.pi.picking .panel { opacity: .35; }
.pi.picking .panel:hover { opacity: 1; }

.head { display: flex; align-items: center; gap: 10px; padding: 10px 8px 10px 12px; cursor: grab; user-select: none; border-bottom: 1px solid var(--line); }
.panel.dragging .head { cursor: grabbing; }
.mark { width: 24px; height: 24px; flex: none; }
.mark svg { width: 24px; height: 24px; }
.brand { min-width: 0; display: flex; align-items: baseline; gap: 8px; }
.title { font-weight: 650; font-size: 13px; letter-spacing: -.01em; }
.sub { color: var(--faint); font: 400 11px var(--mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 150px; }
.dirty-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--warn); align-self: center; visibility: hidden; }
.panel.is-dirty .dirty-dot { visibility: visible; }
.head-actions { margin-left: auto; display: flex; gap: 1px; }

.icon-btn {
  all: unset; box-sizing: border-box; width: 28px; height: 28px; display: grid; place-items: center; flex: none;
  border-radius: 6px; color: var(--muted); cursor: pointer; transition: background .1s, color .1s;
}
.icon-btn:hover { background: var(--hover); color: var(--text); }
.icon-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.icon-btn.on { color: var(--accent-ink); background: var(--accent); }
.icon-btn.sm { width: 24px; height: 24px; border-radius: 5px; }
.icon-btn.sm svg { width: 13px; height: 13px; }
.icon-btn.danger:hover { color: var(--bad); }
.icon-btn.warned { color: var(--warn); }
.icon-btn.toggled { color: var(--text); background: var(--hover); box-shadow: inset 0 0 0 1px var(--line2); }

.strip:empty { display: none; }
.strip { padding: 8px 12px 0; }
.strip-in { display: flex; align-items: center; gap: 8px; padding: 7px 7px 7px 10px; border-radius: 7px; background: var(--sunken); border: 1px solid var(--line); color: var(--muted); }
.strip-in.bad { color: var(--bad); border-color: color-mix(in srgb, var(--bad) 40%, transparent); }
.strip-in span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.body { overflow-y: auto; overflow-x: hidden; display: flex; flex-direction: column; min-height: 0; scrollbar-width: thin; scrollbar-color: var(--line2) transparent; }

/* target */
.target { padding: 10px 12px 12px; border-bottom: 1px solid var(--line); }
.crumbs { display: flex; flex-wrap: wrap; align-items: center; color: var(--faint); font: 400 10.5px var(--mono); margin: 0 0 6px -4px; }
.crumb { all: unset; cursor: pointer; padding: 1px 4px; border-radius: 3px; max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.crumb:hover { color: var(--text); background: var(--hover); }
.crumbs .sep { padding: 0 1px; opacity: .6; }
.tgt { display: flex; align-items: center; gap: 8px; }
.tgt-name { font: 600 13.5px var(--mono); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tgt-name .t { color: var(--accent); }
.tgt-name .i { color: var(--warn); }
.tgt-name .c { color: var(--muted); }
.meta { margin-left: auto; display: flex; gap: 6px; flex: none; align-items: center; font: 400 10.5px var(--mono); color: var(--faint); }
.state { font: 600 10px var(--mono); text-transform: uppercase; letter-spacing: .04em; }
.state.saved { color: var(--ok); }
.state.new { color: var(--faint); }
.selrow { display: flex; align-items: center; gap: 6px; margin-top: 8px; }
.selrow .input { padding: 4px 8px; font-size: 11px; color: var(--muted); }
.selrow .input:focus { color: var(--text); }
.match { flex: none; font: 500 10.5px var(--mono); }
.match.ok { color: var(--ok); }
.match.many { color: var(--warn); }
.match.none { color: var(--bad); }

/* tabs */
.tabs { position: relative; display: grid; grid-template-columns: repeat(5, 1fr); border-bottom: 1px solid var(--line); padding: 0 6px; flex: none; }
.tab { all: unset; display: flex; align-items: center; justify-content: center; gap: 5px; padding: 9px 0 10px; font-weight: 550; font-size: 12px; color: var(--muted); cursor: pointer; transition: color .1s; }
.tab:hover { color: var(--text); }
.tab.active { color: var(--text); }
.tab .count { font: 500 10px var(--mono); color: var(--faint); }
.tab .count:empty { display: none; }
.tab-ind { position: absolute; bottom: -1px; left: 6px; height: 2px; width: calc((100% - 12px) / 5); background: var(--accent); transition: transform .18s ease; }

/* views */
.view { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.view.swap > * { animation: view-in .14s ease-out both; }
.view.locked { opacity: .4; pointer-events: none; }
.section { display: flex; flex-direction: column; gap: 8px; }
.section + .section { padding-top: 12px; border-top: 1px solid var(--line); }
.row { display: flex; align-items: center; gap: 6px; }
.between { justify-content: space-between; }
.row.tight { gap: 2px; }
.label { font: 500 10px var(--mono); letter-spacing: .06em; text-transform: uppercase; color: var(--faint); display: flex; align-items: center; gap: 6px; }
.label b { color: var(--muted); font-weight: 500; }
.hint { margin: 0; color: var(--faint); font-size: 11.5px; }
.hint.warn { color: var(--warn); }
.hint.live { color: var(--accent); display: flex; align-items: center; gap: 6px; }
.hint.live::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }

/* inputs */
.input {
  all: unset; box-sizing: border-box; display: block; width: 100%; min-width: 0; cursor: text;
  padding: 7px 9px; border-radius: 6px; color: var(--text); font: 400 12px/1.45 var(--mono);
  background: var(--sunken); border: 1px solid var(--line); transition: border-color .1s;
}
.input::placeholder { color: var(--faint); }
.input:hover { border-color: var(--line2); }
.input:focus { border-color: var(--accent); }
.input:disabled { opacity: .5; text-decoration: line-through; }
.input.sm { padding: 5px 7px; font-size: 11.5px; border-radius: 5px; }
textarea.input { resize: vertical; white-space: pre-wrap; word-break: break-word; overflow: auto; }
textarea.content { min-height: 130px; max-height: 340px; }
textarea.code { min-height: 120px; max-height: 300px; tab-size: 2; white-space: pre; overflow-wrap: normal; word-break: normal; }
textarea.aval { resize: none; overflow: hidden; min-height: 27px; }

.seg { display: inline-flex; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.seg button { all: unset; padding: 4px 10px; font-size: 11.5px; font-weight: 550; color: var(--muted); cursor: pointer; }
.seg button + button { border-left: 1px solid var(--line); }
.seg button:hover { color: var(--text); background: var(--hover); }
.seg button.active { color: var(--text); background: var(--hover); box-shadow: inset 0 -2px 0 var(--accent); }

/* buttons */
.btn {
  all: unset; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 6px; flex: none;
  height: 30px; padding: 0 12px; border-radius: 6px; font-weight: 550; font-size: 12px; white-space: nowrap; cursor: pointer;
  color: var(--text); background: var(--raised); border: 1px solid var(--line2); transition: background .1s, color .1s, border-color .1s;
}
.btn svg { width: 13px; height: 13px; }
.btn:hover { background: var(--hover); }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.btn[disabled] { opacity: .4; pointer-events: none; }
.btn.sm { height: 24px; padding: 0 8px; font-size: 11.5px; border-radius: 5px; }
.btn.ghost { background: transparent; border-color: transparent; color: var(--muted); }
.btn.ghost:hover { background: var(--hover); color: var(--text); }
.btn.primary { color: var(--accent-ink); background: var(--accent); border-color: var(--accent); font-weight: 650; }
.btn.primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
.btn.primary.done { background: var(--ok); border-color: var(--ok); color: #08130D; }
.btn.danger { color: var(--bad); }
.btn.danger:hover { border-color: var(--bad); }
.btn.armed { color: #fff; background: var(--bad); border-color: var(--bad); }
.kbd { font: 500 10px/1 var(--mono); padding: 2px 4px; border-radius: 3px; border: 1px solid currentColor; opacity: .55; }

.chips { display: flex; flex-wrap: wrap; gap: 4px; }
.chip { all: unset; font: 400 11px var(--mono); padding: 3px 7px; border-radius: 4px; cursor: pointer; color: var(--muted); background: var(--sunken); border: 1px solid var(--line); transition: color .1s, border-color .1s; }
.chip:hover { color: var(--text); border-color: var(--line2); }
.chip::before { content: '+ '; color: var(--faint); }

/* style + attr rows */
.srows, .arows, .cards, .rules { display: flex; flex-direction: column; gap: 5px; }
.srow { display: grid; grid-template-columns: 22px minmax(0, 1fr) minmax(0, 1.3fr) 24px; gap: 5px; align-items: center; }
.swatch {
  position: relative; width: 22px; height: 22px; border-radius: 4px; overflow: hidden; cursor: pointer; border: 1px solid var(--line2);
  background: linear-gradient(var(--sw, transparent), var(--sw, transparent)), repeating-conic-gradient(#8a867f 0 25%, #c9c5bd 0 50%) 0 0 / 8px 8px;
}
.swatch input { position: absolute; inset: -4px; width: calc(100% + 8px); height: calc(100% + 8px); opacity: 0; cursor: pointer; border: 0; padding: 0; }
.swatch.none { cursor: default; background: none; border: 1px dashed var(--line); }
.addrow { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr) auto; gap: 5px; align-items: center; }
.addrow .btn { height: 27px; width: 27px; padding: 0; }
.mini-empty { color: var(--faint); font-size: 11.5px; padding: 9px 10px; border-radius: 6px; border: 1px dashed var(--line2); }

.arow { display: grid; grid-template-columns: 88px minmax(0, 1fr) auto; gap: 5px; align-items: start; }
.aname { display: flex; align-items: center; gap: 5px; padding-top: 5px; font: 500 11.5px var(--mono); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.arow.edited .aname { color: var(--text); }
.aname .dot { width: 5px; height: 5px; border-radius: 50%; background: var(--accent); flex: none; }
.arow.removed .aname { color: var(--faint); text-decoration: line-through; }
.aacts { display: flex; gap: 1px; padding-top: 2px; }

/* text rules */
.rule { display: grid; grid-template-columns: auto minmax(0, 1fr) 12px minmax(0, 1fr) auto; gap: 5px; align-items: center; }
.rule .arrow { color: var(--faint); font: 400 11px var(--mono); text-align: center; }
.rule.off .input { opacity: .45; }
.opt { all: unset; font: 600 10.5px var(--mono); width: 22px; height: 22px; display: grid; place-items: center; border-radius: 4px; color: var(--faint); cursor: pointer; }
.opt:hover { color: var(--text); background: var(--hover); }
.opt.on { color: var(--accent); background: var(--accent-soft); }
.rule-add { display: grid; grid-template-columns: minmax(0, 1fr) 12px minmax(0, 1fr) auto; gap: 5px; align-items: center; }
.rule-add .arrow { color: var(--faint); font: 400 11px var(--mono); text-align: center; }
.rule-add .btn { height: 27px; width: 27px; padding: 0; }
.pref { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--muted); }
.keys { display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; color: var(--muted); font-size: 11.5px; }
.keys .kbd { justify-self: start; }

/* switch */
.switch { all: unset; position: relative; width: 26px; height: 15px; border-radius: 99px; background: var(--line2); cursor: pointer; flex: none; transition: background .12s; }
.switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 11px; height: 11px; border-radius: 50%; background: var(--bg); transition: transform .12s; }
.switch.on { background: var(--accent); }
.switch.on::after { transform: translateX(11px); }

/* saved cards */
.card { display: flex; align-items: flex-start; gap: 10px; padding: 9px 8px 9px 10px; border-radius: 7px; border: 1px solid var(--line); background: var(--raised); cursor: pointer; transition: border-color .1s; }
.card:hover { border-color: var(--line2); }
.card.current { border-color: var(--accent); }
.card.missing .card-lbl, .card.missing code { opacity: .55; }
.card.off .card-main { opacity: .45; }
.card-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.card-lbl { display: flex; align-items: center; gap: 6px; font: 600 12px var(--mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.card-lbl svg { width: 12px; height: 12px; color: var(--faint); }
.card code { font-size: 10.5px; color: var(--faint); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 1px; }
.tag { font: 500 10px var(--mono); padding: 0 5px; border-radius: 3px; border: 1px solid var(--line2); color: var(--muted); }
.tag.w { color: var(--warn); border-color: color-mix(in srgb, var(--warn) 45%, transparent); }
.tag.b { color: var(--bad); border-color: color-mix(in srgb, var(--bad) 45%, transparent); }
.card-acts { display: flex; gap: 2px; align-items: center; padding-top: 1px; }
.sitecard { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 7px; border: 1px dashed var(--line2); color: var(--muted); cursor: pointer; }
.sitecard:hover { color: var(--text); border-color: var(--faint); }
.sitecard b { color: var(--text); font-weight: 600; }

/* empty */
.empty { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; padding: 22px 12px 14px; }
.illus { width: 132px; height: 84px; margin-bottom: 6px; }
.illus .frame { stroke: var(--line2); stroke-width: 1.5; stroke-dasharray: 4 3; fill: none; }
.illus .line { stroke: var(--line2); stroke-width: 5; }
.illus .handle { fill: var(--bg); stroke: var(--accent); stroke-width: 1.5; }
.illus .cursor { fill: var(--text); stroke: var(--bg); stroke-width: 1.5; }
.empty h3 { margin: 0; font-size: 14px; font-weight: 650; letter-spacing: -.01em; }
.empty p { margin: 0 0 6px; max-width: 260px; color: var(--muted); }
.tips { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; color: var(--faint); font-size: 11px; margin-top: 8px; }
.tips span { display: inline-flex; align-items: center; gap: 4px; }

.notice { display: flex; gap: 8px; align-items: flex-start; padding: 9px 10px; border-radius: 6px; font-size: 12px; color: var(--warn); border: 1px solid color-mix(in srgb, var(--warn) 40%, transparent); }

/* guard */
.guard:empty { display: none; }
.guard-in { display: flex; align-items: center; gap: 6px; padding: 9px 12px; border-top: 1px solid var(--line); background: color-mix(in srgb, var(--warn) 10%, var(--bg)); }
.guard-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.guard-txt b { font-size: 12px; font-weight: 600; }
.guard-txt span { color: var(--muted); font: 400 10.5px var(--mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* footer */
.foot { display: flex; align-items: center; gap: 2px; padding: 8px 10px; border-top: 1px solid var(--line); flex: none; }
.foot:empty { display: none; }
.foot .spacer { flex: 1; }
.foot .seg { margin-right: 4px; }
.foot .seg button { padding: 4px 7px; display: grid; place-items: center; }
.foot .seg svg { width: 13px; height: 13px; }

.panel.collapsed .strip, .panel.collapsed .body, .panel.collapsed .foot, .panel.collapsed .guard { display: none; }
.panel.collapsed .head { border-bottom-color: transparent; }

/* toasts */
.toasts { position: absolute; left: 12px; right: 12px; bottom: 56px; display: flex; flex-direction: column-reverse; align-items: center; gap: 5px; pointer-events: none; z-index: 5; }
.toast { display: flex; align-items: center; gap: 8px; max-width: 100%; padding: 7px 11px; border-radius: 6px; background: var(--text); color: var(--bg); font-weight: 550; font-size: 12px; box-shadow: 0 6px 18px rgba(0, 0, 0, .25); animation: toast-in .16s ease-out; }
.toast span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.toast.out { animation: toast-out .14s ease-in forwards; }
.toast .tdot { width: 6px; height: 6px; border-radius: 50%; flex: none; background: var(--ok); }
.toast.warn .tdot { background: var(--warn); }
.toast.bad .tdot { background: var(--bad); }
.toast.info .tdot { background: var(--faint); }

/* compare */
.cmp-pill {
  position: fixed; top: 14px; left: 50%; transform: translate(-50%, -8px); opacity: 0; pointer-events: none;
  display: flex; align-items: center; gap: 8px; padding: 7px 12px; border-radius: 6px;
  background: #1B1A18; color: #ECE9E4; font-weight: 600; font-size: 12px; box-shadow: 0 8px 24px rgba(0, 0, 0, .3);
  transition: opacity .12s, transform .12s;
}
.cmp-pill em { font-style: normal; font-weight: 400; color: #9A958C; }
.pi.comparing .cmp-pill { opacity: 1; transform: translate(-50%, 0); }
.pi.comparing .hl-select { opacity: 0; }

@keyframes panel-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
@keyframes panel-out { to { opacity: 0; transform: translateY(-4px); } }
@keyframes view-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes toast-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
@keyframes toast-out { to { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .001ms !important; transition-duration: .001ms !important; }
}
`;
})();
