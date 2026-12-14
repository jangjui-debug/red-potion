"""Generate the v0.44 town sprites and a nearest-neighbor 2× contact sheet."""

import math
from pathlib import Path
import random
import struct
import zlib

GAME = Path(__file__).resolve().parents[1]
OUT = GAME / 'art/px/town'
SHADOW = '30293c50'
STONE = ('534744', '97816d', '796457', 'cbb190', 'ead1aa')
WOOD = ('493137', '926447', 'bd8957')
ROOFS = {
    'potion_shop': ('703834', 'a34d3e', 'c2694e', 'e48b63'),
    'alchemy_workshop': ('49425d', '645479', '87729a', 'ad91b4'),
    'blacksmith': ('324958', '456679', '648499', '8eabba'),
    'watchtower': ('4b4142', '796447', 'a98d59', 'c7ac72'),
    'adventurer_guild': ('25464a', '326269', '498385', '6ca4a1'),
    'potion_depot': ('623739', '913f3a', 'b55c47', 'd97956'),
}


class Canvas:
    def __init__(self, width, height, seed=44):
        self.w, self.h = width, height
        self.rows = [bytearray(width * 4) for _ in range(height)]
        self.rng = random.Random(seed)

    def rect(self, x, y, w, h, color):
        x0, x1 = max(0, x), min(self.w, x + w)
        if x0 >= x1:
            return
        rgba = bytes.fromhex(color)
        if len(rgba) == 3:
            rgba += b'\xff'
        span = rgba * (x1 - x0)
        for yy in range(max(0, y), min(self.h, y + h)):
            self.rows[yy][x0 * 4:x1 * 4] = span

    def poly(self, points, color):
        edges = list(zip(points, points[1:] + points[:1]))
        for y in range(math.floor(min(p[1] for p in points)), math.ceil(max(p[1] for p in points))):
            yy = y + .5
            cuts = sorted(a + (c - a) * (yy - b) / (d - b)
                          for (a, b), (c, d) in edges if min(b, d) <= yy < max(b, d))
            for a, b in zip(cuts[::2], cuts[1::2]):
                x = math.ceil(a - .5)
                self.rect(x, y, math.ceil(b - .5) - x, 1, color)

    def oval(self, x, y, rx, ry, color):
        for dy in range(-ry, ry + 1):
            dx = int(rx * math.sqrt(max(0, 1 - (dy / ry) ** 2)))
            self.rect(x - dx, y + dy, dx * 2 + 1, 1, color)

    def png(self, path, scale=1):
        def chunk(tag, data):
            body = tag + data
            return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body))
        scanlines = []
        for row in self.rows:
            if scale != 1:
                row = b''.join(row[i:i + 4] * scale for i in range(0, len(row), 4))
            scanlines.extend([b'\0' + row] * scale)
        header = struct.pack('>IIBBBBB', self.w * scale, self.h * scale, 8, 6, 0, 0, 0)
        path.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header)
                         + chunk(b'IDAT', zlib.compress(b''.join(scanlines), 9)) + chunk(b'IEND', b''))


def iso(x, y, u, v, z=0):
    return (x + u - v, y + (u + v) / 2 - z)


def slab(c, x, y, radius, height, colors=STONE, shadow=False):
    edge, light, dark, top, trim = colors
    if shadow:
        c.poly([(x, y - radius / 2), (x + radius + 18, y + 8),
                (x + 18, y + radius / 2 + 7), (x - radius, y)], SHADOW)
    left, front, right, back = [(x - radius, y), (x, y + radius / 2),
                                 (x + radius, y), (x, y - radius / 2)]
    up = lambda p, z=height: (p[0], p[1] - z)
    for a, b, fill in [(left, front, light), (front, right, dark)]:
        c.poly([a, b, up(b), up(a)], edge)
        c.poly([up(a, 1), up(b, 1), up(b, height - 1), up(a, height - 1)], fill)
        for dx in range(10, radius - 3, 15):
            px, py = a[0] + dx, round(a[1] + (b[1] - a[1]) * dx / radius)
            c.rect(px, py - height + 2, 1, max(1, height - 3), edge)
    c.poly([up(left), up(front), up(right), up(back)], top)
    for a, b in [(left, front), (front, right)]:
        c.poly([up(a), up(b), up(b, height + 1), up(a, height + 1)], trim)
    for _ in range(radius * 3):
        dx = c.rng.randrange(-radius + 1, radius)
        limit = (radius - abs(dx)) // 2
        if limit > 2:
            dy = c.rng.randrange(-limit + 1, limit - 1)
            c.rect(x + dx, y - height + dy, c.rng.randrange(1, 3), 1, c.rng.choice((light, trim)))


def wall(c, x, y, width, height, slope, dark=False):
    def patch(u, v, w, h, color):
        c.poly([(x + a, y + b + a * slope) for a, b in
                [(u, v), (u + w, v), (u + w, v + h), (u, v + h)]], color)
    patch(0, 0, width, height, '5e4940')
    shades = ('9d7d62', 'ab896a', 'b29575', '94755c') if dark else ('c8a785', 'd7b792', 'c3a17d', 'b59271')
    for row, v in enumerate(range(1, height - 1, 9)):
        for u in range(-8 * (row % 2), width, 17):
            a, b = max(1, u), min(width - 1, u + 16)
            if b > a:
                size = min(8, height - v - 1)
                patch(a, v, b - a, size, c.rng.choice(shades))
                patch(a, v, b - a, 1, shades[1])
                if b - a > 5 and size > 3:
                    patch(a + 3, v + 3, 3, 1, c.rng.choice(shades))
    for u in (0, width - 5):
        patch(u, 0, 5, height, WOOD[0])
        patch(u + 1, 0, 2, height - 1, WOOD[2] if not dark else WOOD[1])
    return patch


def window(patch, x, y, lit=True, w=15, h=21):
    patch(x - 2, y - 2, w + 4, h + 4, WOOD[0])
    patch(x, y, w, h, 'f9c579' if lit else '3a3549')
    patch(x, y, w, 3, 'ad694f' if lit else '262636')
    patch(x + w // 2, y, 2, h, WOOD[0])
    patch(x, y + h // 2, w, 2, WOOD[0])
    patch(x - 3, y + h, w + 6, 3, 'ddae7a')


def badge(c, x, y, kind):
    c.poly([(x-12,y-12),(x+12,y-12),(x+12,y+8),(x+7,y+13),(x-7,y+13),(x-12,y+8)], WOOD[0])
    c.rect(x-10,y-10,20,19,'dfae6c')
    if kind == 'alchemy_workshop':
        c.poly([(x-3,y-8),(x+3,y-8),(x+3,y-2),(x+8,y+6),(x+6,y+8),
                (x-6,y+8),(x-8,y+6),(x-3,y-2)],'513c69')
        c.poly([(x-3,y),(x+3,y),(x+6,y+6),(x-6,y+6)],'9874bd')
        c.rect(x-4,y-8,8,2,'fff0c8')
        c.rect(x-3,y+3,2,2,'ffe0f3')
    elif kind in ('potion_shop', 'potion_depot'):
        c.poly([(x-3,y-5),(x+3,y-5),(x+3,y-1),(x+7,y+3),(x+6,y+8),
                (x-6,y+8),(x-7,y+3),(x-3,y-1)],'ad363d')
        c.rect(x-4,y-7,8,3,'fcdb9b')
        c.rect(x-4,y+2,2,3,'fff0c8')
    elif kind == 'blacksmith':
        c.poly([(x-9,y-3),(x+9,y-3),(x+5,y+1),(x+2,y+1),(x+2,y+5),
                (x+5,y+5),(x+5,y+7),(x-6,y+7),(x-6,y+5),(x-3,y+5),(x-3,y)],'394751')
    else:
        c.poly([(x-7,y-6),(x+7,y-6),(x+6,y+3),(x,y+8),(x-6,y+3)],'376e72')
        c.rect(x-1,y-4,2,9,'fff1ab')
        c.rect(x-4,y-1,8,2,'fff1ab')


def roof(c, x, y, r, colors, rise):
    def plane(u, v, face):
        return iso(x, y, u, v, rise * (1 - abs(face) / r))
    ridge = lambda t: plane(t, 0, 0)
    def point(u, v, sign):
        return plane(u, v * sign, v)
    for sign in (-1, 1):
        def tile(a, b, d, e, color):
            c.poly([point(a, d, sign), point(b, d, sign),
                    point(b, e, sign), point(a, e, sign)], color)
        tile(-r, r, 0, r, colors[0])
        for row, v in enumerate(range(1, r, 7)):
            for u in range(-r - 8 * (row % 2), r, 16):
                a, b = max(-r + 1, u), min(r - 1, u + 15)
                e = min(r - 1, v + 6)
                if b > a and e > v:
                    tile(a, b, v, e, c.rng.choice(colors[1:3] if sign == 1 else colors[:2]))
                    if sign == 1:
                        tile(a, b, v, min(e, v + 1), c.rng.choice(colors[2:]))
    c.poly([ridge(-r), ridge(r), (ridge(r)[0], ridge(r)[1]+3),
            (ridge(-r)[0], ridge(-r)[1]+3)], colors[3])
    for start, end in [((-r, r), (r, r)), ((r, -r), (r, r))]:
        a, b = plane(*start, r), plane(*end, r)
        c.poly([a, b, (b[0], b[1]+4), (a[0], a[1]+4)], WOOD[0])
        c.poly([a, b, (b[0], b[1]+2), (a[0], a[1]+2)], colors[3])


def crate(c, x, y, size=12):
    slab(c, x, y, size, size, ('483438','9b6845','6f4e42','bc8b59','d6a477'))
    c.poly([(x-size+2,y-size+2),(x-2,y-1),(x-2,y+2),
            (x-size+2,y-size+5)],'d0a46a')


def bottle(c, x, y, color):
    c.rect(x-4,y-7,8,8,'462b39')
    c.rect(x-3,y-6,6,6,color)
    c.rect(x-2,y-10,4,4,'e5bd88')
    c.rect(x-2,y-5,1,3,'ffe6bf')


def house(kind, stage=1):
    depot = kind == 'potion_depot'
    x, y, radius = (140, 184, 128) if depot else (108, 184, 96)
    c = Canvas(304 if depot else 240, 256 if depot else 240)
    slab(c, x, y, radius, 5, shadow=True)
    slab(c, x, y-5, radius-5, 5)
    r = 46 if depot else 33 if kind == 'watchtower' else 38
    height = 71 if depot else 96 if kind == 'watchtower' else 67
    end = y + r - 10
    top = end - height
    left = wall(c, x-r*2, top-r, r*2, height, .5)
    right = wall(c, x, top, r*2, height, -.5, True)
    if kind == 'watchtower':
        window(left, 15, 13, stage >= 2)
        window(right, 25, 13, stage >= 2)
        for side in (left, right):
            side(0, 44, r*2, 5, WOOD[0])
            side(0, 44, r*2, 2, WOOD[2])
            if stage >= 2:
                for u in range(4, r * 2 - 6, 12):
                    side(u, 36, 4, 9, WOOD[2])
                side(0, 34, r * 2, 4, WOOD[0])
    elif depot:
        for u in (8, 49):
            right(u, 16, 35, 45, '453139')
            right(u, 31, 35, 3, 'b58052')
            right(u, 46, 35, 3, 'b58052')
        window(left, 23, 17)
    else:
        window(left, 16, 20)
        window(right, 45, 20)
        if stage >= 2:
            for side in (left, right):
                side(3, 12, r*2-6, 3, WOOD[1])
            window(left, 49, 21, True, 12, 17)
    door = 27 if kind == 'adventurer_guild' else 22
    bottom = height - 1
    right(7, bottom-36, door+4, 36, WOOD[0])
    right(9, bottom-34, door, 34, WOOD[1])
    for u in (12, 18, 24):
        right(u, bottom-33, 1, 33, WOOD[0])
    right(27, bottom-14, 2, 3, 'f5cd82')
    slab(c, x+19, end-6, 19, 3)
    slab(c, x+16, end-9, 15, 3)
    c.poly([(x,top),(x+r*2,top-r),(x+r,top-r/2-31)],'a78364')
    roof(c, x, y-10-height, r+4, ROOFS[kind], 33 if kind != 'watchtower' else 37)
    if kind in ('blacksmith', 'alchemy_workshop', 'potion_shop') or (stage >= 3 and not depot):
        chx, chy = x+32, y-10-height-34
        wall(c, chx, chy, 14, 31, .5)
        wall(c, chx+14, chy+7, 12, 31, -.5, True)
        slab(c, chx+13, chy+1, 15, 4)
        c.poly([(chx+5,chy-3),(chx+13,chy-7),(chx+20,chy-3),(chx+13,chy+1)],'4b3a42')
    if kind == 'watchtower' and stage == 3:
        for dx, dy in [(-48, -39), (47, -40)]:
            c.rect(x+dx-2, y+dy, 4, 12, WOOD[0])
            c.oval(x+dx, y+dy, 7, 3, '4c3f40')
            c.rect(x+dx-2, y+dy-3, 4, 3, 'f4b76d')
    if kind == 'adventurer_guild':
        for dx, dy in [(-50, -31), (57, -34)]:
            c.poly([(x+dx-7,y+dy),(x+dx+8,y+dy+3),(x+dx+8,y+dy+30),
                    (x+dx,y+dy+24),(x+dx-7,y+dy+26)], '315258')
            c.poly([(x+dx-4,y+dy+3),(x+dx+6,y+dy+5),(x+dx+6,y+dy+25),
                    (x+dx,y+dy+21),(x+dx-4,y+dy+23)], '498385')
            c.rect(x+dx,y+dy+8,2,11,'f5cf91')
            c.rect(x+dx-2,y+dy+11,6,2,'f5cf91')
    badge(c, x-12, end-24, kind)
    if stage >= 2 and not depot:
        c.rect(x+34, end-30, 9, 12, WOOD[0])
        c.rect(x+36, end-28, 5, 7, 'ffc477')
    if stage >= 3 and not depot:
        fy = y-10-height-43
        c.rect(x-25, fy-18, 3, 28, WOOD[0])
        c.poly([(x-22,fy-17),(x+6,fy-14),(x,fy-8),(x+6,fy-3),(x-22,fy-6)],ROOFS[kind][2])
        c.rect(x-18,fy-12,9,2,'f3d7a1')
    if kind == 'blacksmith':
        ay = end - 10
        slab(c, x-55, ay, 12, 8, ('4d4039','8a6450','604a40','c28e63','d9aa78'))
        c.poly([(x-70,ay-17),(x-38,ay-15),(x-47,ay-10),(x-51,ay-10),
                (x-51,ay-5),(x-61,ay-5),(x-61,ay-12)],'394751')
        c.rect(x-67,ay-17,23,2,'91a7ab')
    if kind in ('potion_shop','alchemy_workshop'):
        crate(c,x-49,end-6,10)
        bottle(c,x-51,end-16,'ba4653' if kind == 'potion_shop' else '9a79bf')
        bottle(c,x-44,end-14,'68a399')
    if depot:
        for j in range(4):
            crate(c, x-53+j*27, end-12+j*4, 12)
            if j < stage // 25:
                bottle(c, x-57+j*27, end-25+j*4, 'bc4353')
                bottle(c, x-49+j*27, end-23+j*4, 'e89457')
    return c


def tower_band(c, x, y, radius, height, palette, courses=1):
    outline, light, mid, dark, gleam = palette
    depth = max(5, radius // 5)

    def arc(dx):
        return depth * math.sqrt(max(0, 1 - (dx / radius) ** 2))

    def stone(a, b, v, h, color):
        points = [(x + dx, y + v + arc(dx)) for dx in range(a, b, 2)]
        points.append((x + b, y + v + arc(b)))
        c.poly(points + [(px, py + h) for px, py in reversed(points)], color)

    stone(-radius, radius, 0, height, outline)
    for row in range(courses):
        v = row * height // courses + 1
        h = (row + 1) * height // courses - v
        for start in range(-radius - (row % 2) * 8, radius, 16):
            a, b = max(start, -radius + 1), min(start + 15, radius - 1)
            if b <= a:
                continue
            colors = (light, mid, gleam) if a < -radius / 5 else (mid, light) if a < radius / 3 else (dark, mid)
            stone(a, b, v, h, c.rng.choice(colors))
            if b - a > 4 and h > 3:
                stone(a, b - 2, v, 1, colors[0])
                stone(a + 2, a + 5, v + 3, 1, colors[-1])
    c.oval(x, y, radius, depth, outline)
    c.oval(x, y - 1, radius - 2, max(1, depth - 2), light)
    c.poly([(x-radius+2,y),(x-radius//2,y-depth+2),(x+7,y-depth+2),(x,y-2)],gleam)


def arch(c, x, y, w, h, palette, opened, gate=False):
    edge, light, mid, dark, gleam = palette

    def shape(r, top, base):
        return [(x-r,base),(x-r,top+r)] + [
            (x + round(r*math.cos(math.pi + math.pi*i/12)),
             top+r + round(r*math.sin(math.pi + math.pi*i/12))) for i in range(1,13)
        ] + [(x+r,base)]
    c.poly(shape(w+5,y-h-5,y+2),edge)
    c.poly(shape(w+3,y-h-3,y+1),light)
    c.poly(shape(w,y-h,y), '304e58' if opened else '242435')
    if opened:
        c.poly(shape(w-3,y-h+4,y), '172e3c' if gate else 'f1b15e')
        if gate:
            c.poly([(x-w+3,y),(x-12,y-15),(x+12,y-15),(x+w-3,y)],'4f8a8a')
            for dy, width in [(3,17),(8,14),(12,11)]:
                c.rect(x-width,y-dy,width*2,1,'a4dbbf')
        else:
            c.rect(x-w+5,y-5,2,4,'ffefaa')
    if gate and not opened:
        for dx in range(-w+4,w,6):
            start = y-h+w-round(math.sqrt(w*w-dx*dx))+2
            c.rect(x+dx,start,3,y-start,'677480')
            c.rect(x+dx,start,1,y-start,'9ca0a0')
        for dy in (11,25):
            c.rect(x-w,y-dy,w*2,3,'515964')
    elif not gate:
        c.rect(x-1,y-h+3,2,h-3,edge)
        c.rect(x-w,y-9,w*2,2,edge)
    c.rect(x-w-5,y,w*2+10,3,gleam)
    c.rect(x-3,y-h-6,6,4,gleam)


def regional_tower(region, opened):
    x, y = 140, 400
    c = Canvas(310, 474)
    stone = ('3f3947','99919f','746f83','5e5a6e','c1b9bb') if region == 2 else (
        '41424e','a6a6a5','7f8b8b','596971','cbc6ac')
    roof_colors = ('492e43','693953','8c4761','ba697c') if region == 2 else (
        '263d4b','315b68','447b82','72a1a0')
    base = (stone[0], stone[1], stone[3], stone[2], stone[4])
    slab(c,x,y,128,6,base,True)
    slab(c,x,y-6,122,6,base)
    for upper, bottom, radius in [(308,409,79),(238,311,67),(172,241,55),(114,175,42)]:
        tower_band(c,x,upper,radius,bottom-upper,stone,8 if radius == 79 else 6)
        tower_band(c,x,upper+3,radius+5,9,stone)
        tower_band(c,x,bottom-5,radius+3,6,stone)
        for dx in (-radius//2,radius//2):
            arch(c,x+dx,upper+46+(6 if radius == 79 else 0),8,24,stone,opened)
        c.rect(x-3,upper+16,6,7,roof_colors[0])
        c.rect(x-1,upper+16,2,5,roof_colors[3])
    tower_band(c,x,110,48,8,stone)
    c.poly([(x-51,113),(x-33,101),(x-14,73),(x,44),(x+15,77),
            (x+34,101),(x+51,113),(x+27,128),(x,132),(x-30,127)],roof_colors[0])
    c.poly([(x,48),(x-8,96),(x-23,126),(x-47,113),(x-31,101),(x-13,74)],roof_colors[2])
    c.poly([(x,48),(x+5,98),(x+19,128),(x,131),(x-23,126),(x-8,96)],roof_colors[1])
    for row, (yy, width) in enumerate([(76,14),(87,21),(98,29),(110,43),(119,30)]):
        for xx in range(-width, width-4, 9):
            c.rect(x+xx, yy+(abs(xx)//12 if row < 4 else -abs(xx)//9), 5, 1,
                   roof_colors[3 if xx < 0 else 2])
    c.rect(x-1,29,3,27,'d7ac71')
    c.poly([(x+2,30),(x+22,32),(x+43,29),(x+35,38),(x+43,44),
            (x+23,46),(x+2,41)],roof_colors[2])
    c.poly([(x+3,31),(x+23,34),(x+40,30),(x+34,33),(x+22,37),(x+3,34)],roof_colors[3])
    if opened:
        bright, dim = ('fae1ff','c47cea') if region == 2 else ('d5fff1','63dacb')
        c.poly([(x,41),(x+8,54),(x,68),(x-8,54)],dim)
        c.poly([(x,41),(x,59),(x-8,54)],bright)
        c.rect(x-1,51,2,6,'fff6d7')
    arch(c,x,427,23,62,stone,opened,True)
    for dx in (-48,48):
        c.rect(x+dx-3,409,6,17,stone[0])
        c.oval(x+dx,409,8,3,stone[1])
        c.oval(x+dx,408,6,2,stone[0])
    # Treads run across the arch and descend toward the square.
    for yy, width in [(454,27),(447,25),(440,23),(433,21)]:
        c.poly([(x-width,yy),(x+width,yy),(x+width,yy+4),(x-width,yy+4)],stone[0])
        c.rect(x-width+1,yy+1,width*2-2,2,stone[3])
        c.poly([(x-width,yy),(x-width+5,yy-7),(x+width-5,yy-7),
                (x+width,yy)],stone[2])
        c.rect(x-width+1,yy-1,width*2-2,1,stone[4])
    return c


def prop(kind):
    x, y = 44, 75
    c = Canvas(96, 96)
    if kind == 'streetlamp':
        slab(c,x,y,11,4,shadow=True)
        c.rect(x-3,25,6,46,'4f3b3b')
        c.rect(x-2,25,2,43,'b48e63')
        c.rect(x-9,17,18,21,'483642')
        c.rect(x-6,20,12,14,'dc8754')
        c.rect(x-4,20,7,11,'ffcf74')
        c.rect(x+1,20,2,14,'89604e')
        c.poly([(x-12,18),(x,8),(x+12,18)],'4d5055')
        c.rect(x-2,7,4,4,'d8b17a')
    elif kind == 'supplies':
        c.poly([(23,58),(66,61),(79,73),(45,81),(16,72)],SHADOW)
        crate(c,54,69,14)
        crate(c,42,57,11)
        c.oval(29,66,10,4,WOOD[0])
        c.rect(19,46,21,20,WOOD[0])
        c.rect(21,46,16,20,WOOD[1])
        c.rect(23,46,4,20,WOOD[2])
        c.oval(29,46,10,4,'c89a65')
        for yy in [50,62]:
            c.rect(19,yy,21,3,'4c4750')
            c.rect(22,yy,5,1,'90918a')
    elif kind == 'flowerbed':
        slab(c,x,y,24,6,shadow=True)
        slab(c,x,y-5,22,3,('4e4937','746245','66543c','574433','988059'))
        for _ in range(43):
            dx = c.rng.randrange(-20,21)
            dy = c.rng.randrange(-10+abs(dx)//2,11-abs(dx)//2)
            c.rect(x+dx,y-10+dy,2,4,c.rng.choice(('54764e','7f9554','91a963')))
            if c.rng.random() < .38:
                c.rect(x+dx-1,y-12+dy,4,3,c.rng.choice(('f2ad98','ffe2a1','ca839e')))
    elif kind in ('fence', 'bench'):
        c.poly([(15,60),(52,60),(75,73),(45,79)],SHADOW)
        for dx,dy in [(-21,-9),(19,10)]:
            c.rect(x+dx-3,y+dy-25,7,25,WOOD[0])
            c.rect(x+dx-2,y+dy-23,3,21,WOOD[2])
        for yy in ((-24,-13) if kind == 'fence' else (-24,)):
            c.poly([(20, y+yy-11),(66,y+yy+12),(66,y+yy+17),(20,y+yy-6)],WOOD[0])
            c.poly([(20,y+yy-11),(66,y+yy+12),(66,y+yy+14),(20,y+yy-9)],WOOD[2])
        if kind == 'bench':
            for px, py in [(12,y-14),(51,y+5)]:
                c.rect(px,py,5,9,WOOD[0])
                c.rect(px,py,2,8,WOOD[1])
            c.poly([(20,y-22),(65,y),(53,y+6),(8,y-16)],WOOD[2])
            c.poly([(8,y-16),(53,y+6),(53,y+9),(8,y-13)],WOOD[1])
    elif kind == 'tree':
        c.poly([(22,65),(54,61),(75,70),(50,81),(25,77)],SHADOW)
        c.poly([(34,75),(40,63),(40,45),(49,45),(51,65),(58,72),(48,77)],WOOD[0])
        c.rect(42,51,5,22,WOOD[2])
        for dx,dy,w,h in [(-14,46,17,14),(15,46,18,14),(5,27,22,21),(-10,29,21,18),(0,43,22,18)]:
            c.oval(x+dx,dy,w,h,'3e5944')
            c.oval(x+dx-1,dy-2,w-2,h-2,'668955')
            c.oval(x+dx-4,dy-5,w-7,h-7,'83a458')
            for _ in range(10):
                xx, yy = c.rng.randrange(-w//2,w//2), c.rng.randrange(-h//2,h//2)
                c.rect(x+dx+xx,dy+yy-2,2,1,'a0b965')
    elif kind == 'banner':
        slab(c,x,y,10,4,shadow=True)
        c.rect(x-3,10,6,60,WOOD[0])
        c.rect(x-2,10,2,60,WOOD[2])
        c.rect(x-9,17,42,4,'a88057')
        c.poly([(x+3,20),(x+29,20),(x+29,54),(x+16,48),(x+3,55)],'623e56')
        c.poly([(x+5,22),(x+27,22),(x+27,50),(x+16,45),(x+5,51)],'a14f61')
        c.poly([(x+16,26),(x+22,33),(x+16,41),(x+10,33)],'efbe80')
        c.rect(x-3,8,6,5,'e5b474')
    return c


def main():
    groups = [
        [(f'{kind}_lv{stage}', house(kind, stage)) for stage in (1,2,3)]
        for kind in ('potion_shop','alchemy_workshop','blacksmith','watchtower')
    ]
    groups.append([('adventurer_guild', house('adventurer_guild'))] +
                  [(f'potion_depot_{step}',house('potion_depot',step)) for step in (0,25,50,75,100)])
    groups.append([(f'regional_tower_{region}_{state}',regional_tower(region,state == 'open'))
                   for region in (1,2) for state in ('closed','open')])
    groups.append([(f'decor_{kind}',prop(kind)) for kind in
                   ('streetlamp','supplies','flowerbed','fence','tree','banner','bench')])
    for group in groups:
        for name, canvas in group:
            canvas.png(OUT / (name + '.png'))

    # Pair building rows so each upgrade set reads left to right.
    rows = [groups[0]+groups[1],groups[2]+groups[3],groups[4],groups[5],groups[6]]
    width = max(sum(c.w+12 for _, c in row) for row in rows)+12
    height = sum(max(c.h for _, c in row)+16 for row in rows)+16
    sheet = Canvas(width,height)
    sheet.rect(0,0,width,height,'30313e')
    y = 16
    for row in rows:
        x = 12
        h = max(c.h for _,c in row)
        for _,c in row:
            sheet.rect(x-2,y-2,c.w+4,h+4,'555563')
            sheet.rect(x,y,c.w,h,'777582')
            for dy, scanline in enumerate(c.rows, y+h-c.h):
                dst = sheet.rows[dy]
                for sx in range(c.w):
                    i, j = sx*4,(x+sx)*4
                    a = scanline[i+3]
                    if a == 255:
                        dst[j:j+4] = scanline[i:i+4]
                    elif a:
                        dst[j:j+3] = bytes((scanline[i+k]*a + dst[j+k]*(255-a))//255 for k in range(3))
            x += c.w+12
        y += h+16
    sheet.png(GAME / 'preview_town_art.png',scale=2)


if __name__ == '__main__':
    main()
