"""Draw the field atlas and swatches with the project's standard-library PNG canvas."""
import math
import random
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
Canvas = runpy.run_path(str(ROOT / 'tools/draw-town.py'))['Canvas']

# Base, shadow, mottling, midtone, light, accent. The ordering is shared by related ground.
MATERIALS = {
    'grass':       ('627744 405433 576c3c 70844a 839556 a5a565', 'blade'),
    'grass_dark':  ('4c643e 33492f 435a35 586f43 70814b 939355', 'blade'),
    'flowers':     ('617743 3e5332 566c39 75884a e7c47b c592ad', 'flower'),
    'dirt':        ('92764f 65513b 826846 a1845a b5986c c7ad82', 'grain'),
    'road':        ('9d8158 70583e 8d714d aa8c61 bca076 cab28b', 'grain'),
    'ash':         ('666778 444454 5b5b6a 737486 8a8998 a6a0aa', 'grain'),
    'orcland':     ('80553f 553a34 714837 916047 a87251 c68f63', 'grain'),
    'sand':        ('ab9167 786849 9b845e b8a077 c8b187 e1c99a', 'grain'),
    'water':       ('416c77 345a68 3b6470 4c7c85 66969b 9bc1b5', 'water'),
    'cobble':      ('77746a 504e49 67645e 827e72 948e7d b1a58d', 'paving'),
    'plaza':       ('888177 5b5755 777069 928a7f a49b8c bbb1a0', 'paving'),
    'clover':      ('607644 3f5535 556c3d 6c874a 8c9e54 b0af68', 'clover'),
    'moss_grass':  ('596d40 3f5130 4d6038 677a46 7e8d4c 9da05b', 'moss'),
    'short_grass': ('727848 4d5835 646b40 82854e 94945b b1a570', 'stubble'),
    'leaf_litter': ('596344 3b4632 4b573a 6d714b 9c7c4e be965d', 'leaf'),
    'gravel_grass':('6a744b 464e38 5d6643 7b8256 a09876 bdb092', 'pebble'),
    'wheel_ruts':  ('977951 6b5338 856745 a4895e b59970 cab28b', 'rut'),
    'gravel_road': ('9a815d 6c604d 897251 a8906d baa17b d0b895', 'pebble'),
    'dry_mud':     ('927353 68543b 826447 9d805d b1946a c4a67a', 'crack'),
    'wet_mud':     ('8e7254 4d4943 6b5b4c 9b8164 ad9578 a0b6ad', 'pool'),
    'stepping':    ('9b805c 5e554a 877251 88857a a7a391 c1b9a1', 'stepping'),
    'ash_cracks':  ('626274 414352 555666 707184 85869a a6a4af', 'crack'),
    'ash_stubble': ('696777 494654 5c5969 767383 929084 a9a28a', 'stubble'),
    'bone_dust':   ('6a6978 474655 5d5b6c 767485 a59c98 c8b9a5', 'grain'),
    'moss_flags':  ('686879 484751 59596a 777986 849075 a5a78c', 'flags'),
    'mist_moss':   ('626d7d 454b5a 555f70 707e8c 879b9b abb6ad', 'moss'),
    'red_cracks':  ('855641 533331 734533 965d46 b57b59 ca9469', 'crack'),
    'footprint_mud':('79523f 4d3632 694736 865d48 a37052 b38562', 'track'),
    'trampled':    ('845d44 5a4132 735039 956c4e ae885a c29b65', 'stubble'),
    'scorched':    ('664a3f 362e30 503b37 765243 90624d b78160', 'char'),
    'scree':       ('805746 523c37 6a4b40 8d6453 aa8166 c4a081', 'pebble'),
    'wet_sand':    ('988365 615a4b 857457 a48f70 b5a184 cac2a1', 'grain'),
    'reed_mud':    ('85795d 514e3d 74694e 938569 a1a072 bab081', 'reed'),
}
DETAILS = ('meadow_detail', 'grave_detail', 'orc_detail', 'puddle_detail', 'water_glint')
WIDTH, HEIGHT = 64, 32


def local(x, y):
    return (x + .5 - 32) / 64 + (y + .5) / 32, (32 - x - .5) / 64 + (y + .5) / 32


PIXELS = [(x, y, u, v) for y in range(HEIGHT) for x in range(WIDTH)
          for u, v in [local(x, y)] if 0 <= u < 1 and 0 <= v < 1]


def path(c, points, color):
    for (x, y), (ex, ey) in zip(points, points[1:]):
        length = max(abs(ex-x), abs(ey-y), 1)
        for step in range(length + 1):
            c.rect(round(x + (ex-x)*step/length), round(y + (ey-y)*step/length), 1, 1, color)


def material(name, variant):
    palette, motif = MATERIALS[name]
    base, dark, low, mid, light, accent = palette.split()
    seed = (list(MATERIALS).index(name) + 1) * 751 + variant * 67
    rng = random.Random(seed)
    c = Canvas(WIDTH, HEIGHT)
    c.poly([(32, 0), (64, 16), (32, 32), (0, 16)], base)
    # Broad, low-contrast islands continue right through the diamond's footprint.
    for _ in range(11):
        c.oval(rng.randrange(64), rng.randrange(32), rng.randrange(3, 13),
               rng.randrange(1, 4), rng.choice((low, low, mid)))
    if motif in ('paving', 'flags', 'stepping'):
        for y in range(3, 31, 5 if motif == 'paving' else 8):
            offset = rng.randrange(8)
            for x in range(offset, 61, 11 if motif == 'paving' else 15):
                if motif != 'paving' and rng.random() < .42:
                    continue
                dx, dy = rng.randint(-1, 1), rng.randint(-1, 1)
                c.oval(x+dx, y+dy+1, 5, 2, dark)
                c.oval(x+dx, y+dy, 5, 2, mid)
                c.rect(x+dx-2, y+dy-1, 4, 1, light)
                c.rect(x+dx+2, y+dy, 2, 1, low)
    if motif == 'water':
        for index in range(40):
            x, y, _, _ = rng.choice(PIXELS)
            tone = accent if index == 0 else rng.choice((dark, low, mid, mid, light))
            c.rect(x, y, rng.randrange(2, 12), 1, tone)
    else:
        for _ in range(58):
            x, y, _, _ = rng.choice(PIXELS)
            c.rect(x, y, rng.choice((1, 1, 2, 3)), 1, rng.choice((dark, low, low, low, mid, mid, light)))
    for _ in range(18 if motif in ('blade', 'flower', 'clover', 'stubble', 'reed') else 9):
        x, y, _, _ = rng.choice(PIXELS)
        if motif in ('blade', 'flower', 'stubble', 'reed', 'clover'):
            height = rng.randint(1, 3) + (motif == 'reed')
            c.rect(x-2, y, 5, 1, dark)
            path(c, [(x-2, y-1), (x, y), (x+1, y-height)], light)
            c.rect(x+2, y-2, 1, 2, mid)
            if motif in ('flower', 'clover') and rng.random() < .50:
                c.rect(x-2, y-height, 3, 1, accent if motif == 'flower' else light)
                c.rect(x-1, y-height-1, 1, 3, light if motif == 'flower' else mid)
        elif motif in ('pebble', 'leaf', 'moss', 'char'):
            size = rng.choice((1, 1, 2, 3))
            c.rect(x-1, y, size+2, 2, dark)
            c.rect(x, y-1, size, 2, low if motif == 'char' else light)
            c.rect(x+size-1, y-1, 1, 1, mid if motif == 'char' else accent)
        elif motif == 'crack':
            points = [(x-3, y-2), (x, y), (x+3, y-1), (x+6, y+2)]
            path(c, [(a, b+1) for a, b in points], light)
            path(c, points, dark)
            path(c, [(x, y), (x-1, y+3)], dark)
        elif motif == 'pool':
            c.oval(x, y, 7, 2, low)
            c.oval(x-1, y, 5, 1, dark)
            c.rect(x-2, y, 3, 1, accent)
        elif motif == 'track':
            c.rect(x-1, y-1, 3, 3, dark)
            c.rect(x+1, y-1, 2, 1, low)
            c.rect(x, y+2, 2, 1, mid)
        elif motif != 'water':
            c.rect(x, y, 2, 1, accent)
    if motif == 'rut':
        for offset in (-5, 5):
            direction = -1 if variant & 1 else 1
            for x in range(13, 51):
                y = 16 + offset + direction * ((x-32)//2)
                if rng.random() > .15:
                    c.rect(x, y, 1, rng.randint(1, 2), low)
                    c.rect(x, y+2, 1, 1, mid)
    clipped = Canvas(WIDTH, HEIGHT)
    for x, y, _, _ in PIXELS:
        clipped.rows[y][x*4:x*4+4] = c.rows[y][x*4:x*4+4]
    return clipped


def detail(name, variant):
    c = Canvas(WIDTH, HEIGHT)
    rng = random.Random(5371 + variant * 59)
    for index in range(2 + variant % 3):
        x, y = rng.randint(19, 43), rng.randint(12, 20)
        if name == 'meadow_detail':
            if variant % 4 == 0:
                c.rect(x-2, y, 5, 2, '424737')
                c.rect(x-1, y-1, 3 + (index % 2), 2, '9c987b')
                c.rect(x-1, y-2, 2, 1, 'b3ab8f')
            elif variant % 4 == 1:
                c.rect(x, y, 1, 3, 'd8c0a4')
                c.rect(x-2, y-1, 5, 2, '965143')
                c.rect(x-1, y-2, 3, 1, 'd98464')
            else:
                path(c, [(x-2,y), (x,y+1), (x+2,y-3)], '495736')
                c.rect(x+1, y-4, 2, 2, 'ddbc77' if variant % 4 == 2 else '96a75c')
                c.rect(x-3, y+2, 3, 1, 'a1824d')
        elif name == 'grave_detail':
            path(c, [(x-3,y), (x+3,y-2)], 'b5a997' if variant & 1 else '94939e')
            c.rect(x-4, y-1, 2, 2, 'd3c2a9' if variant & 1 else '797985')
            c.rect(x+1, y, 4, 1, '4a4956')
        elif name == 'orc_detail':
            c.oval(x, y, 4, 1, '4f3834')
            if variant & 1:
                path(c, [(x-4,y+1), (x+3,y-2)], 'ad8662')
                c.rect(x+2, y-3, 2, 2, 'ada094')
                c.rect(x-4, y, 2, 1, 'c29977')
        elif name == 'puddle_detail':
            c.oval(x, y, 5, 2, '6f6054')
            c.rect(x-3, y, 6, 1, '827c6e')
            c.rect(x-2, y-1, 2, 1, 'b4b8a7')
        elif index == 0:
            c.rect(x-3 + variant % 3, y, 4 + variant % 3, 1, '84aaac')
            c.rect(x + variant % 3, y+1, 4, 1, '639399')
    return c


def mask(tile, index):
    """Opposite edges use the same along-edge profile with opposite displacement."""
    c = Canvas(WIDTH, HEIGHT)
    for x, y, u, v in PIXELS:
        tag, profile = divmod(index, 2)
        if index < 8:
            distance, along = ((u, v), (1-u, v), (v, u), (1-v, u))[tag]
            inward = 1 if tag % 2 == 0 else -1
            shape = math.sin(along*math.tau + profile*1.8) * .09 + math.sin(along*23 + profile) * .049
            reach = inward * shape * math.sin(math.pi * along)
            keep = .06 < along < .94 and (distance < reach or
                    (distance < max(0, reach) + .08 and (x*3+y*7+profile) % 11 < 3))
        else:
            corner = index - 8
            du = 1-u if corner & 1 else u
            dv = 1-v if corner & 2 else v
            reach = .33 + ((x*7+y*3) % 5) * .012
            keep = math.hypot(du, dv) < reach and du + dv < .43
        if keep:
            c.rows[y][x*4:x*4+4] = tile.rows[y][x*4:x*4+4]
    return c


def paste(canvas, tile, left, top, opaque=False):
    for y, row in enumerate(tile.rows):
        destination = canvas.rows[top+y]
        if opaque:
            destination[left*4:(left+WIDTH)*4] = row
        else:
            for offset in range(0, len(row), 4):
                if row[offset+3]:
                    start = left*4 + offset
                    destination[start:start+4] = row[offset:offset+4]


# Compact five-row labels keep the swatches identifiable at native scale.
LETTERS = dict(zip(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ_0123456789',
    ('2 5 7 5 5', '6 5 6 5 6', '3 4 4 4 3', '6 5 5 5 6', '7 4 6 4 7',
     '7 4 6 4 4', '3 4 5 5 3', '5 5 7 5 5', '7 2 2 2 7', '1 1 1 5 2',
     '5 5 6 5 5', '4 4 4 4 7', '5 7 7 5 5', '5 7 7 7 5', '2 5 5 5 2',
     '6 5 6 4 4', '2 5 5 7 3', '6 5 6 5 5', '3 4 2 1 6', '7 2 2 2 2',
     '5 5 5 5 7', '5 5 5 5 2', '5 5 7 7 5', '5 5 2 5 5', '5 5 2 2 2',
     '7 1 2 4 7', '0 0 0 0 7', '7 5 5 5 7', '2 6 2 2 7', '6 1 2 4 7',
     '6 1 2 1 6', '5 5 7 1 1', '7 4 6 1 6', '3 4 6 5 2', '7 1 2 2 2',
     '2 5 2 5 2', '2 5 3 1 6')
))


def label(canvas, text, x, y, color, scale=1):
    for index, letter in enumerate(text.upper()):
        for dy, bits in enumerate(LETTERS[letter].split()):
            for dx in range(3):
                if int(bits) & (4 >> dx):
                    canvas.rect(x + (index*4 + dx)*scale, y + dy*scale, scale, scale, color)


def main():
    names = (*MATERIALS, *DETAILS)
    atlas = Canvas(20*WIDTH, len(names)*HEIGHT)
    preview = Canvas(85 + 8*72, 16 + len(names)*40)
    preview.rect(0, 0, preview.w, preview.h, '252830')
    for column in range(8):
        label(preview, str(column + 1), 85 + column*72 + 34, 6, 'b3b6ab')
    for row, name in enumerate(names):
        top = 16 + row*40
        if row % 2 == 0:
            preview.rect(0, top, preview.w, 40, '2d3037')
        label(preview, name, 9, top + 17, 'e4d9bf')
        tiles = [(material if name in MATERIALS else detail)(name, n) for n in range(8)]
        for column, tile in enumerate(tiles):
            paste(atlas, tile, column*WIDTH, row*HEIGHT, opaque=True)
            paste(preview, tile, 85 + column*72 + 4, top + 4)
        if name in MATERIALS:
            for index in range(12):
                paste(atlas, mask(tiles[(index*3+1)%8], index), (8+index)*WIDTH, row*HEIGHT, opaque=True)
    atlas.png(ROOT / 'art/px/field_tiles.png')
    preview.png(ROOT / 'preview_v049_tiles.png', scale=2)


if __name__ == '__main__':
    main()
