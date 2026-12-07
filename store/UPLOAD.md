# Uploading Glowup to the Chrome Web Store

Package: `dist/glowup-<version>.zip` (build it with `./tools/package.sh`). Run `python3 tools/check_release.py` before every upload. It must print READY.

## 1. One-time setup
1. Go to https://chrome.google.com/webstore/devconsole and sign in with the Google account that should own the listing.
2. Pay the one-time developer registration fee, then verify your contact email (the dashboard asks for this before you can publish).
3. Host the privacy policy. It is already built into the website as `docs/privacy.html`. Push the repo to GitHub, enable **Settings → Pages → `main` / `docs`**, and the URL is `https://oleksandrmet33-stack.github.io/glowup/privacy.html`.

## 2. Upload
1. Click **New item**, then upload the zip from `dist/`.

## 3. Store listing tab
Copy everything from `store/LISTING.md`:
- **Description:** the description block.
- **Category:** Tools. **Language:** English.
- **Store icon:** `store/store-icon-128.png`
- **Screenshots:** all 5 `store/screenshot-*.png`, in order 1 to 5.
- **Small promo tile:** `store/promo-small-440x280.png`
- **Marquee promo tile (optional):** `store/promo-marquee-1400x560.png`

## 4. Privacy practices tab
- **Single purpose:** paste from `LISTING.md`.
- **Permission justifications:** one per permission, pasted from `LISTING.md` (storage, activeTab, scripting, host permission).
- **Remote code:** select "No, I am not using remote code".
- **Data usage:** tick nothing. Check all three certification boxes.
- **Privacy policy URL:** `https://oleksandrmet33-stack.github.io/glowup/privacy.html` (step 1.3).

## 5. Distribution tab
Public, all regions (or limit it however you like). Free.

## 6. Submit for review
Click **Submit for review**. Because Glowup runs on every site (it has to, to re-apply your edits when a page loads), the review can take longer than for small extensions. The permission justification already explains why.

## Updating later
1. Bump `version` in `manifest.json`. It must be higher than the published version.
2. Run `./tools/package.sh`, then `python3 tools/check_release.py`.
3. In the dashboard, open **Package** and choose **Upload new package**, then submit for review again.
