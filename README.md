<p align="center">
  <img src="docs/assets/og.png" alt="Glowup: Edit any website. It stays edited." width="820">
</p>

<p align="center">
  <b>Inspect element, except your changes survive the reload.</b><br>
  Rewrite text, restyle anything, delete the junk. Glowup puts it back every time you visit.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/glowup-edit-any-website-e/ekjogeegglklicdlmjbglcnnnbhepahb"><b>Add to Chrome</b></a> ·
  <a href="https://oleksandrmet33-stack.github.io/GlowUp/">Website</a> ·
  <a href="https://oleksandrmet33-stack.github.io/GlowUp/#try">Try it in your browser</a> ·
  <a href="../../releases/latest">Download</a> ·
  <a href="https://oleksandrmet33-stack.github.io/GlowUp/privacy.html">Privacy</a>
</p>

---

## Features

- **Edit text and HTML**, in a side editor or by typing directly on the page
- **Restyle anything** with any CSS property and color pickers, applied with `!important`
- **Edit attributes**: links, image sources, classes, anything
- **Hide or delete elements**. While picking, Shift-click hides and Alt-click deletes, both saved instantly
- **Custom CSS per site**, applied on every page of the domain
- **Find and replace text** across a whole site, including text that loads later
- **Original vs edited**: press `C` to flip between the real site and your version
- **Stay in control**: per-edit on/off switches, pause a site, reset everything, export/import as JSON
- **Light, dark or auto theme**

Edits re-apply on every visit, including on single-page apps that redraw themselves (React, Vue and similar). By default an edit applies to the whole site. A toggle limits it to one page.

## Install

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/glowup-edit-any-website-e/ekjogeegglklicdlmjbglcnnnbhepahb)** (recommended)

**Manually:**
1. Download `glowup-<version>.zip` from [Releases](../../releases/latest) and unzip it, or clone this repo.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder.

## Shortcuts

| Key | What it does |
|---|---|
| `Alt`+`Shift`+`E` | Open / close Glowup |
| `P` | Pick an element (`↑`/`↓` parent/child, `Enter` select, `Esc` cancel) |
| `Shift`+click | Hide the element under the cursor, saved instantly |
| `Alt`/`⌥`+click | Delete the element under the cursor, saved instantly |
| `Delete` / `Backspace` | Delete the selected element |
| `C` | Toggle original / edited page |
| `⌘S` / `Ctrl+S` | Save the selected element |

## Privacy

Glowup keeps everything in `chrome.storage.local` on your computer. It has no servers, makes no network requests, and has no analytics. `tools/check_release.py` fails the build if any network or remote code shows up. Full policy: [docs/privacy.html](docs/privacy.html).

## Development

No build step, no dependencies.

```sh
node tests/run.mjs               # 42 checks in headless Chrome (set CHROME_PATH if needed)
./tools/package.sh               # build dist/glowup-<version>.zip
python3 tools/check_release.py   # validate the zip + store images against Web Store rules
python3 tools/make_icons.py      # regenerate icons from code
```

Pushing a tag such as `v1.3.3` runs the [release workflow](.github/workflows/release.yml), which builds, validates and attaches the zip to a GitHub Release.

```
manifest.json        MV3 manifest
background.js        toolbar button, shortcut, badge
src/
  boot.js            resets state when re-injected
  selector.js        builds and resolves CSS selectors for picked elements
  store.js           chrome.storage schema + validation
  engine.js          applies edits, re-applies on DOM changes, text rules, delete, compare
  ui.js, ui-style.js the panel (closed shadow DOM, so pages can't restyle it)
  main.js            wiring
docs/                website (GitHub Pages) + privacy policy
store/               Web Store listing copy, screenshots, promo art, upload guide
tests/               headless-Chrome test harness
tools/               packaging, release checks, icon generator
```

### How edits stay put
- Styles and hide rules live in one constructed stylesheet that is attached at `document_start`, so there is barely any flash of the original.
- Text, HTML, attribute and delete edits are re-applied by a single `MutationObserver` whenever the page redraws them.
- Deleted elements are replaced by an empty, hidden element of the same tag. That keeps `:nth-of-type` positions stable, so other edits don't slide onto the wrong element.

### Known limits
- Elements inside a page's own shadow DOM and inside iframes can't be targeted.
- Selectors are structural. If a site changes its layout, an edit can stop matching. It then shows as "not on page" in the Saved list.
- On React-style sites, a later redraw of an area where you deleted an element can throw errors in the page itself. Hide is the safer choice there.

## Website

The landing page lives in [`docs/`](docs/). It is plain HTML, CSS and JS with self-hosted fonts and no third-party requests. To publish it: **Settings → Pages → Deploy from a branch → `main` / `docs`**. Then set `CONFIG.repo` (and `CONFIG.store` once the listing is live) at the top of [`docs/js/site.js`](docs/js/site.js).

## License

[MIT](LICENSE)
