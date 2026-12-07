# Contributing

Thanks for helping out.

## Setup
No build step and no dependencies. Load the repo folder in `chrome://extensions` with **Developer mode → Load unpacked**, and click reload on the extension after each change.

## Before opening a PR
```sh
node tests/run.mjs                 # 42 browser checks in headless Chrome (set CHROME_PATH if needed)
./tools/package.sh                 # builds dist/glowup-<version>.zip
python3 tools/check_release.py     # validates the zip and store images
```

## Ground rules
- Keep it local-only: no network requests, no analytics, no remote code. `check_release.py` enforces this.
- No dependencies or bundlers in the extension.
- If you change `manifest.json` content scripts, update `CONTENT_FILES` in `background.js` (the checker compares them).
- New behaviour gets a check in `tests/run.mjs`.
