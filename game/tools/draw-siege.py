"""Draw the v0.46 damage sprites and a 2× pixel-art contact sheet."""
import math
import runpy
from pathlib import Path
import struct
import zlib

ROOT = Path(__file__).resolve().parents[1]
town = runpy.run_path(str(ROOT / 'tools/draw-town.py'))
Canvas, slab, SHADOW = town['Canvas'], town['slab'], town['SHADOW']
ASSETS = ROOT / 'art/px'


def read_png(path):
    data = path.read_bytes()
    w, h, depth, mode, _, _, _ = struct.unpack_from('>IIBBBBB', data, 16)
    assert (depth, mode) == (8, 6)
    blocks = []
    offset = 8
    while offset < len(data):
        n, tag = struct.unpack_from('>I4s', data, offset)
        if tag == b'IDAT':
            blocks.append(data[offset + 8:offset + 8 + n])
        offset += 12 + n
    stream = zlib.decompress(b''.join(blocks))
    c = Canvas(w, h)
    prior = bytearray(w * 4)
    for y, row in enumerate(c.rows):
        start = y * (w * 4 + 1)
        filt = stream[start]
        for i, raw in enumerate(stream[start + 1:start + 1 + w * 4]):
            a, b, d = (row[i - 4] if i >= 4 else 0), prior[i], (prior[i - 4] if i >= 4 else 0)
            if filt == 4:
                distances = abs(b - d), abs(a - d), abs(a + b - 2 * d)
                pred = (a, b, d)[distances.index(min(distances))]
            else:
                pred = (0, a, b, (a + b) // 2)[filt]
            row[i] = (raw + pred) & 255
        prior = row
    return c


def rubbled(w, h, ax, ay, span, seed, fire=False):
    c = Canvas(w, h, seed)
    c.oval(ax, ay, span, max(4, span // 6), SHADOW)
    for i in range(span * 2 // 3):
        dx = c.rng.randint(-span + 6, span - 6)
        x = ax + dx
        y = ay + c.rng.randint(-span // 5, span // 8)
        r = c.rng.randint(2, 6 + span // 12)
        stone = ('534744', '97816d', '796457', 'cbb190', 'ead1aa')
        slab(c, x, y, r, c.rng.randint(2, 8), stone)
        if fire and i % 13 == 0:
            c.poly([(x - 6, y), (x - 8, y - 8), (x - 2, y - 20), (x, y - 11),
                    (x + 6, y - 16), (x + 7, y - 3), (x + 3, y + 2)], 'b94f34')
            c.poly([(x - 3, y), (x - 4, y - 7), (x + 1, y - 14),
                    (x + 4, y - 4), (x + 2, y + 1)], 'ffab55')
    return c


def damage(source, ax, ay, stage, seed):
    c = Canvas(source.w, source.h, seed)
    c.rows = [row.copy() for row in source.rows]
    opaque = [(x, y) for y, row in enumerate(source.rows) for x in range(source.w) if row[4*x+3] == 255]
    top = min(y for _, y in opaque)
    bottom = min(ay - 8, max(y for _, y in opaque))
    if stage == 2:
        for x, y in opaque:
            lip = top + (ay - top) * (.38 + .18 * math.sin(x * .18) + .12 * math.sin(x * .39))
            if y < lip and x > ax - source.w * .33:
                c.rect(x, y, 1, 1, '00000000')
    for start in [ax - source.w // 4, ax + source.w // 7, ax + source.w // 3]:
        x = start
        for y in range(top + 5 + c.rng.randrange(10), bottom):
            if y % 3 == 0:
                x += c.rng.randrange(-2, 3)
            if 1 <= x < c.w - 1 and c.rows[y][4*x + 3] == 255:
                c.rect(x, y, 1 + (stage == 2), 1, '30252b')
                if c.rows[y][4*(x-1) + 3] == 255:
                    c.rect(x-1, y, 1, 1, 'b69573')
    return c


def scaffold():
    c = Canvas(106, 86)
    for z in (0, 22, 44):
        for x in (19, 50, 82):
            y = 69 + (x - 50) // 5
            c.rect(x, y-z-25, 5, 28, '624038')
            c.rect(x+1, y-z-25, 2, 26, 'bd8957')
        c.poly([(15, 66-z), (83, 75-z), (91, 70-z), (22, 61-z)], 'a77653')
        c.poly([(19, 62-z), (47, 45-z), (50, 47-z), (21, 65-z)], 'd1a472')
        c.poly([(51, 49-z), (82, 70-z), (80, 73-z), (48, 52-z)], '8f603d')
    return c


def main():
    anchors = {'gate_east': (70, 100), 'gate_south': (73, 100),
               'gate_west': (73, 100), 'gate_north': (70, 100),
               'wall_nw': (32, 58), 'wall_ne': (31, 58)}
    variants = []
    for i, (key, (ax, ay)) in enumerate(anchors.items()):
        source = read_png(ASSETS / 'castle' / f'{key}.png')
        variants.append(source)
        for stage in (1, 2, 3):
            c = (damage(source, ax, ay, stage, i + 46) if stage < 3 else
                 rubbled(source.w, source.h, ax, ay, min(ax - 3, 55), i + 46))
            c.png(ASSETS / 'castle' / f'{key}_damage{stage}.png')
            variants.append(c)
    ruins = rubbled(176, 106, 88, 76, 73, 46, True)
    scaffold_art = scaffold()
    ruins.png(ASSETS / 'town/town_ruins.png')
    scaffold_art.png(ASSETS / 'castle/scaffold.png')
    cell_w, cell_h = 168, 140
    preview = Canvas(cell_w * 4, cell_h * 7)
    for y in range(preview.h):
        for x in range(0, preview.w, 8):
            bg = ('24242f', '292936')[(x // 8 + y // 8) % 2]
            preview.rect(x, y, 8, 1, bg)
    variants.extend((ruins, scaffold_art))
    for i, sprite in enumerate(variants):
        left = i % 4 * cell_w + (cell_w - sprite.w) // 2
        top = i // 4 * cell_h + (cell_h - sprite.h) // 2
        if i == 24:
            left += 18
        for y, row in enumerate(sprite.rows):
            yy = top + y
            for x in range(sprite.w):
                rgba = row[x*4:x*4+4]
                if not rgba[3]:
                    continue
                xx = left + x
                bg = preview.rows[yy][xx*4:xx*4+3]
                rgb = bytes((fg * rgba[3] + base * (255 - rgba[3])) // 255
                            for fg, base in zip(rgba, bg))
                preview.rect(xx, yy, 1, 1, rgb.hex())
    preview.png(ROOT / 'preview_v046_art.png', scale=2)


if __name__ == '__main__':
    main()
