# Chrome Web Store listing: Glowup

Paste these into the Developer Dashboard.

## Store listing tab
**Name** (comes from manifest.json): Glowup: Edit Any Website, Edits Stick

**Summary** (manifest description, 117/132 chars):
Inspect element, but it sticks. Restyle, rewrite or hide anything on a site and it stays that way after every reload.

**Category:** Tools (Developer Tools also fits)
**Language:** English

**Description:**
Glowup lets you change any website and keeps your changes. Pick an element, edit it, and save. The next time you open the site, your version is still there.

What you can do
- Edit text or HTML, or type directly into the page
- Change any CSS property, with a color picker for colors
- Edit, add or remove attributes such as links, image sources and classes
- Hide or delete elements. While picking, Shift-click hides and Alt-click deletes, both saved instantly
- Add custom CSS for a whole site
- Find and replace text on every page of a site, with match-case and whole-word options

Staying in control
- Press C to switch between the original page and your edited version
- Switch any saved edit off without deleting it
- Pause every edit on a site with one click
- Restore one element, or everything
- Export and import your edits as a JSON file
- Light, dark or automatic theme

Edits re-apply automatically on every visit, including on sites that redraw themselves (React, Vue and similar). By default they apply to the whole site. One toggle limits an edit to a single page.

Privacy: everything is stored locally in your browser. Glowup has no account, no analytics, and makes no network requests.

Glowup only changes what you see in your own browser. It does not change the website for anyone else.

Shortcuts: Alt+Shift+E opens the panel, P picks an element, C toggles original/edited, Cmd/Ctrl+S saves.

**Graphics** (all in this folder):
- Store icon: `store-icon-128.png` (96px artwork with transparent padding, as the store recommends)
- Screenshots, 1280×800: `screenshot-1-pick.png`, `screenshot-2-style.png`, `screenshot-3-saved.png`, `screenshot-4-site.png`, `screenshot-5-compare-light.png`
- Small promo tile, 440×280: `promo-small-440x280.png`
- Marquee, 1400×560 (optional): `promo-marquee-1400x560.png`

## Privacy practices tab
**Single purpose:**
Lets the user visually edit web pages (element text, styles, attributes and visibility, site-wide CSS, and text replacements) and saves those edits locally so they are re-applied whenever the user revisits the site.

**Permission justifications:**
- `storage`: saves the user's edits and panel position locally in chrome.storage.local.
- `activeTab`: lets the toolbar button and keyboard shortcut open the editor on the current tab.
- `scripting`: injects the editor into tabs that were already open before the extension was installed or updated.
- Host permission (content script on all URLs): saved edits have to be re-applied automatically as soon as a page loads, on whatever site the user edited. The script only reads the edits stored for the current site (element edits, custom CSS, text replacement rules) and applies them. It sends no data anywhere.

**Remote code:** No. All code ships inside the package.

**Data usage:** tick nothing under data collection. Certify all three statements: no selling of data, no use for purposes unrelated to the single purpose, no use for creditworthiness or lending.

**Privacy policy URL:** `https://oleksandrmet33-stack.github.io/glowup/privacy.html`. It's the website's privacy page, published once GitHub Pages is on.
