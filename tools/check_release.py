#!/usr/bin/env python3
"""Validates dist/glowup-<version>.zip and store/ images against Chrome Web Store requirements.
Usage: python3 tools/check_release.py"""
import json, pathlib, re, struct, sys, tempfile, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
problems = []


def chk(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        problems.append(msg)


def png_size(b):
    if b[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack(">II", b[16:24])


version = json.loads((ROOT / "manifest.json").read_text())["version"]
zpath = ROOT / "dist" / f"glowup-{version}.zip"
chk(zpath.exists(), f"{zpath.relative_to(ROOT)} exists (run tools/package.sh)")
if not zpath.exists():
    sys.exit(1)
with tempfile.TemporaryDirectory() as tmp, zipfile.ZipFile(zpath) as z:
    z.extractall(tmp)
    root = pathlib.Path(tmp)
    files = {str(p.relative_to(root)) for p in root.rglob("*") if p.is_file()}
    chk("manifest.json" in files, "manifest.json at zip root")
    m = json.loads((root / "manifest.json").read_text())
    chk(m["manifest_version"] == 3, "manifest_version 3")
    chk(len(m["name"]) <= 75, f"name {len(m['name'])}/75 chars")
    chk(len(m["description"]) <= 132, f"description {len(m['description'])}/132 chars")
    chk(re.fullmatch(r"\d+(\.\d+){0,3}", m["version"]) is not None, f"version {m['version']}")
    for k, v in {**m["icons"], **m["action"]["default_icon"]}.items():
        chk((root / v).exists() and png_size((root / v).read_bytes()) == (int(k), int(k)), f"{v} is a {k}x{k} PNG")
    refs = {m["background"]["service_worker"], *m["content_scripts"][0]["js"], *m["icons"].values()}
    chk(refs <= files, "every manifest reference is packaged")
    listed = re.findall(r"'(src/[^']+\.js)'", (root / "background.js").read_text())
    chk(listed == m["content_scripts"][0]["js"], "background.js injection list == manifest content_scripts")
    code = "\n".join((root / f).read_text() for f in files if f.endswith(".js"))
    chk(not re.search(r"\beval\s*\(|new Function\s*\(", code), "no eval / new Function")
    chk(not re.search(r"\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|importScripts", code), "no network calls")
    chk(not re.search(r"https?://(?!www\.w3\.org)", code), "no remote URLs / remote code")
    chk("console.log" not in code, "no console.log")
    chk(not any(f.endswith((".md", ".py", ".sh")) or f.startswith(("store/", "tools/")) or ".DS_Store" in f for f in files), "no dev files packaged")

for name, size in {"store-icon-128.png": (128, 128), "promo-small-440x280.png": (440, 280), "promo-marquee-1400x560.png": (1400, 560)}.items():
    p = ROOT / "store" / name
    chk(p.exists() and png_size(p.read_bytes()) == size, f"store/{name} is {size[0]}x{size[1]}")
shots = sorted((ROOT / "store").glob("screenshot-*.png"))
chk(1 <= len(shots) <= 5, f"{len(shots)} screenshots (store allows 1-5)")
for s in shots:
    chk(png_size(s.read_bytes()) in {(1280, 800), (640, 400)}, f"store/{s.name} is 1280x800 or 640x400")
for p in [*shots, ROOT / "store" / "promo-small-440x280.png", ROOT / "store" / "promo-marquee-1400x560.png"]:
    b = p.read_bytes()
    chk(b[24] == 8 and b[25] == 2, f"store/{p.name} is 24-bit PNG with no alpha")
chk("<ADD YOUR SUPPORT EMAIL" not in (ROOT / "store" / "PRIVACY.md").read_text(), "PRIVACY.md contact filled in")

print("\nREADY" if not problems else f"\n{len(problems)} problem(s)")
sys.exit(1 if problems else 0)
