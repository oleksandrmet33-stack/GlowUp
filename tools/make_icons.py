#!/usr/bin/env python3
"""Writes icons/icon{16,32,48,128}.png: flat vermilion tile, black selection corners and cursor.
Pure standard library, so it runs anywhere: python3 tools/make_icons.py"""
import pathlib
import struct
import zlib

BG = (255, 91, 46)      # vermilion
INK = (22, 21, 20)      # near-black
SS = 4  # supersampling per axis


def png_bytes(w, h, rgba_rows):
    raw = b"".join(b"\x00" + bytes(row) for row in rgba_rows)

    def chunk(tag, data):
        body = tag + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


_RAW_CURSOR = [(0.40, 0.36), (0.40, 0.76), (0.505, 0.66), (0.58, 0.81), (0.655, 0.775), (0.58, 0.625), (0.73, 0.625)]


CURSOR_HEIGHT = 0.36  # leaves clear space between the arrow and every corner bracket


def _centroid(poly):
    """Area centroid (shoelace), i.e. where the shape's visual weight sits."""
    a = cx = cy = 0.0
    for i in range(len(poly)):
        x0, y0 = poly[i]
        x1, y1 = poly[(i + 1) % len(poly)]
        cross = x0 * y1 - x1 * y0
        a += cross
        cx += (x0 + x1) * cross
        cy += (y0 + y1) * cross
    a *= 0.5
    return cx / (6 * a), cy / (6 * a)


def _centered(poly):
    """Scale the arrow to CURSOR_HEIGHT, then put its visual centre (centroid) at (0.5, 0.5)."""
    ys = [y for _, y in poly]
    k = CURSOR_HEIGHT / (max(ys) - min(ys))
    scaled = [(x * k, y * k) for x, y in poly]
    cx, cy = _centroid(scaled)
    return [(x + 0.5 - cx, y + 0.5 - cy) for x, y in scaled]


CURSOR = _centered(_RAW_CURSOR)


def inside(poly, x, y):
    hit = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def corner_brackets(x, y):
    """Four L-shaped selection corners."""
    lo, hi, arm, w = 0.20, 0.80, 0.17, 0.075
    for cx, cy, sx, sy in ((lo, lo, 1, 1), (hi, lo, -1, 1), (lo, hi, 1, -1), (hi, hi, -1, -1)):
        dx, dy = (x - cx) * sx, (y - cy) * sy
        if 0 <= dx <= arm and 0 <= dy <= w:
            return True
        if 0 <= dy <= arm and 0 <= dx <= w:
            return True
    return False


def sample(x, y):
    """Colour at normalised (x, y) in [0,1]^2, or None when outside the shape."""
    r = 0.22
    dx = max(abs(x - 0.5) - (0.5 - r), 0.0)
    dy = max(abs(y - 0.5) - (0.5 - r), 0.0)
    if dx * dx + dy * dy > r * r:
        return None
    return INK if (inside(CURSOR, x, y) or corner_brackets(x, y)) else BG


# 16px is hand-placed on the pixel grid: anti-aliased geometry turns to mush at this size.
PIXELS_16 = """
................
................
................
...XXX....XXX...
...X........X...
...X..X.....X...
......XX........
......XXX.......
......XXXX......
......XXXXX.....
...X..X.XX..X...
...X.....XX.X...
...XXX....XXX...
................
................
................
"""


def render_16():
    rows = render(16, ink=False)
    grid = [line for line in PIXELS_16.strip().splitlines()]
    for y, line in enumerate(grid):
        for x, ch in enumerate(line):
            if ch == "X":
                rows[y][x * 4:x * 4 + 4] = [*INK, 255]
    return rows


def render(size, ink=True):
    rows = []
    for py in range(size):
        row = []
        for px in range(size):
            acc = [0.0, 0.0, 0.0]
            hits = 0
            for sy in range(SS):
                for sx in range(SS):
                    c = sample((px + (sx + 0.5) / SS) / size, (py + (sy + 0.5) / SS) / size)
                    if c is not None and not ink:
                        c = BG
                    if c is None:
                        continue
                    hits += 1
                    for i in range(3):
                        acc[i] += c[i]
            if hits:
                row += [round(acc[0] / hits), round(acc[1] / hits), round(acc[2] / hits), round(255 * hits / (SS * SS))]
            else:
                row += [0, 0, 0, 0]
        rows.append(row)
    return rows


def main():
    out = pathlib.Path(__file__).resolve().parent.parent / "icons"
    out.mkdir(exist_ok=True)
    for size in (16, 32, 48, 128):
        (out / f"icon{size}.png").write_bytes(png_bytes(size, size, render_16() if size == 16 else render(size)))
        print(f"wrote icons/icon{size}.png")
    # Web Store listing icon: 96x96 artwork centred in a transparent 128x128 canvas
    art = render(96)
    pad = [0, 0, 0, 0] * 16
    rows = [[0, 0, 0, 0] * 128 for _ in range(16)] + [pad + r + pad for r in art] + [[0, 0, 0, 0] * 128 for _ in range(16)]
    store = out.parent / "store"
    store.mkdir(exist_ok=True)
    (store / "store-icon-128.png").write_bytes(png_bytes(128, 128, rows))
    print("wrote store/store-icon-128.png")


if __name__ == "__main__":
    main()
