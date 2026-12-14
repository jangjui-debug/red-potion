"""Generate v0.47 landmark and terrain PNGs using the local pixel-art canvas."""
import argparse
import json
import math
import runpy
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOWN = runpy.run_path(str(ROOT / 'tools/draw-town.py'))
Canvas, slab, tower_band, SHADOW = (TOWN[key] for key in ('Canvas', 'slab', 'tower_band', 'SHADOW'))
ART = ROOT / 'art/px'
X, Y = 104, 222
STONE = ('302d30', '777467', '545651', '8e8976', 'b3a68a')
MOSS = ('282e2a', '626957', '414c41', '81836a', '9b9d75')
ASH = ('2e303c', '737785', '4f5365', '9794a0', 'b1abc0')
WOOD = ('392821', '885638', '63412f', 'ab7647', 'c99558')
BLACK = ('23202b', '4d405c', '352c46', '5b4a68', '847092')
KEYS = ('cave', 'lookout', 'den', 'watch', 'mine', 'fort', 'crypt', 'spire')


def line(c, a, b, width, color):
    dx, dy = b[0] - a[0], b[1] - a[1]
    steps = max(abs(dx), abs(dy), 1)
    for i in range(steps + 1):
        c.rect(round(a[0] + dx * i / steps) - width // 2,
               round(a[1] + dy * i / steps) - width // 2, width, width, color)


def bone(c, x, y, length=15):
    line(c, (x, y), (x + length, y - length // 4), 3, 'a79a78')
    c.rect(x - 1, y - 2, 4, 5, 'cabe99')
    c.rect(x + length - 2, y - length // 4 - 2, 4, 5, 'dfd0a8')


def skull(c, x, y, size=8):
    c.oval(x, y, size, size - 2, '403535')
    c.oval(x - 1, y - 1, size - 2, size - 3, 'ded1ae')
    c.rect(x - size // 2, y, size, size - 1, 'bdb08e')
    for dx in (-size // 2, 1):
        c.rect(x + dx, y - 2, max(2, size // 3), 3, '453633')
    c.rect(x - 1, y + 2, 2, 2, '55443b')


def post(c, x, y, h, w=9, stake=False):
    c.poly([(x-w//2,y),(x-w//2,y-h+5),(x,y-h),(x+w//2,y-h+5),(x+w//2,y),(x,y+3)], WOOD[0])
    c.rect(x-w//2+1, y-h+6, w//2, h-7, WOOD[1])
    c.rect(x-w//2+2, y-h+7, 1, h-10, WOOD[4])
    c.rect(x+1, y-h+10, max(1,w//3), h-10, WOOD[2])
    if stake:
        c.poly([(x-w//2,y-h+6),(x,y-h-7),(x+w//2,y-h+6)], WOOD[3])
        line(c, (x-w//2+1,y-h+5),(x,y-h-6), 1, WOOD[4])
    for py in range(y-h+15, y-4, 13):
        c.rect(x+1,py,1,5,WOOD[0])


def banner(c, x, y, color, marked=True):
    post(c, x, y, 63, 6)
    c.poly([(x-17,y-58),(x+16,y-60),(x+15,y-30),(x+6,y-35),
            (x+1,y-26),(x-6,y-33),(x-16,y-30)], color)
    line(c, (x-18,y-59),(x+17,y-61), 3, WOOD[4])
    line(c, (x-14,y-54),(x-14,y-34), 2, '503033')
    if marked:
        skull(c, x, y-44, 7)


def portal(c, x, y, width, height, palette, rough=False):
    def arch(r, h, base):
        return [(x-r,base),(x-r,y-h+r)] + [
            (x+round(math.cos(math.pi+i*math.pi/12)*r),
             y-h+r+round(math.sin(math.pi+i*math.pi/12)*r)) for i in range(1, 13)
        ] + [(x+r,base)]
    c.poly(arch(width+9, height+11, y+1), palette[0])
    c.poly(arch(width+6, height+8, y+1), palette[1])
    c.poly(arch(width+1, height+1, y+1), '100f17')
    c.poly(arch(width-4, height-4, y), '1d1b24')
    c.poly([(x-width+2,y),(x-11,y-13),(x+13,y-13),(x+width-2,y)], palette[2])
    for side in (-1, 1):
        for h in range(7, height-width+1, 10):
            line(c,(x+side*(width+1),y-h),(x+side*(width+6),y-h-1), 1, palette[0])
    c.poly([(x-5,y-height-7),(x+5,y-height-7),(x+4,y-height+2),(x-4,y-height+2)],palette[4])
    if rough:
        line(c,(x+5,y-height-8),(x+2,y-height-2),2,palette[0])
        line(c,(x+2,y-height-2),(x+7,y-height+3),1,palette[0])


def boulder(c, x, y, r, h, palette):
    edge, lit, dark, top, trim = palette
    p = [(x-r,y-3),(x-r+7,y-h//2),(x-r//2,y-h+8),(x+4,y-h),
         (x+r//2,y-h+6),(x+r-3,y-h//2),(x+r,y-6),(x+r//3,y+6),(x-r//3,y+7)]
    c.poly(p, edge)
    c.poly(p[1:6]+[(x+r//4,y-h//2),(x-9,y-h//3),(x-r//2,y-3)],top)
    c.poly([(x+4,y-h),(x+r//2,y-h+6),(x+r-3,y-h//2),(x+r-2,y-6),
            (x+r//3,y+3),(x+r//4,y-h//2)],dark)
    c.poly([(x-r+3,y-5),(x-r+10,y-h//2),(x-r//2,y-h+11),(x+4,y-h+3),(x-9,y-h//2-1)],lit)
    line(c,(x-r//2,y-h+10),(x+3,y-h+3),2,trim)
    for _ in range(r*2):
        dx=c.rng.randrange(-r+2,r-1)
        dy=c.rng.randrange(-h,6)
        px,py=x+dx,y+dy
        col=bytes(c.rows[py][px*4:px*4+3]).hex() if 0<=py<c.h and 0<=px<c.w else ''
        if col in (lit,dark,top):
            c.rect(px,py,c.rng.choice((1,2,3)),1,c.rng.choice((lit,dark,top)))


def lantern(c, x, foot, h, cool=False):
    post(c,x,foot,h,5)
    y=foot-h+4
    c.rect(x-5,y-8,10,14,'302a2b')
    c.rect(x-4,y-6,8,10,'436d80' if cool else 'a3553a')
    c.rect(x-2,y-5,4,7,'8cdbef' if cool else 'ffd083')
    c.rect(x-6,y-9,12,2,'82796b')
    c.rect(x-5,y+5,10,2,'493c37')


def ground(c, palette, path=True):
    c.oval(X, Y-19, 89, 28, SHADOW)
    slab(c, X, Y-28, 79, 7, palette)
    for _ in range(47):
        dx=c.rng.randint(-70,70)
        y=Y-c.rng.randint(9,35)+abs(dx)//10
        if abs(dx)>23 or y<Y-28:
            slab(c,X+dx,y,c.rng.randint(2,8),c.rng.randint(1,4),palette)
    if path:
        for dy,r in [(23,8),(16,13),(10,16),(4,20)]:
            slab(c,X+(dy%5-2)*2,Y+dy,r,2,palette)


def rock_cave(c, roots=False):
    p = MOSS if roots else STONE
    for dx, dy, r, h in [(-34,-31,37,76),(23,-39,50,88),(3,-30,48,106),
                         (-47,-21,33,63),(44,-24,29,57),(-30,-17,23,50),(33,-14,24,50)]:
        boulder(c,X+dx,Y+dy,r,h,p)
    portal(c,X,Y,23,48,p,True)
    if roots:
        wood = ('312a25','594131','8c6645')
        for pts in [[(25,-12),(17,-54),(34,-85),(27,-128),(36,-151)],
                    [(-47,-17),(-44,-39),(-11,-69),(27,-122)],
                    [(65,-15),(52,-48),(36,-58),(25,-107)],
                    [(-65,-19),(-49,-46),(-50,-74),(-33,-100),(-6,-113),(29,-133)],
                    [(7,-115),(-10,-139),(-30,-144),(-45,-154)],
                    [(31,-111),(55,-128),(61,-146),(74,-155)]]:
            pts=[(X+x,Y+y) for x,y in pts]
            for i,(a,b) in enumerate(zip(pts,pts[1:])):
                w=max(4,13-i*2)
                line(c,a,b,w,wood[0])
                line(c,(a[0]-2,a[1]),(b[0]-2,b[1]),w//2,wood[1])
                line(c,(a[0]-3,a[1]+1),(b[0]-3,b[1]+1),1,wood[2])
        for dx in (40,45,50):
            line(c,(X+dx,Y-46),(X+dx-7,Y-31),2,'c9b391')
        for dx in [-55,-42,48]:
            bone(c,X+dx,Y+3+(dx%7))
    else:
        for side in (-1,1):
            line(c,(X+side*37,Y-26),(X+side*85,Y-47),5,WOOD[0])
            for i in range(4):
                post(c,X+side*(42+12*i),Y-12-i*4,27+(i%3)*4,7,True)
        post(c,X-65,Y-25,72,9,True)
        skull(c,X-65,Y-86,11)
        bone(c,X+47,Y+3)
        skull(c,X+62,Y-1,6)


def wooden_deck(c, x, y, radius, height, roof=True):
    for dx in (-radius+5, radius-5, -radius//2):
        post(c,x+dx,y-abs(dx)//5,height,10)
    line(c,(x-radius+5,y-9),(x+radius-5,y-height+10),7,WOOD[1])
    line(c,(x+radius-5,y-11),(x-radius+6,y-height+11),6,WOOD[2])
    slab(c,x,y-height,radius,11,WOOD)
    for dx in range(-radius+5,radius-2,8):
        post(c,x+dx,y-height+abs(dx)//6,25,7,True)
    line(c,(x-radius,y-height-13),(x,y-height-4),5,WOOD[3])
    line(c,(x,y-height-4),(x+radius,y-height-13),5,WOOD[2])
    if roof:
        for dx in (-radius+5,radius-5):
            post(c,x+dx,y-height-18,26,6)
        c.poly([(x-radius-5,y-height-37),(x,y-height-76),
                (x+radius+5,y-height-41),(x,y-height-28)], WOOD[0])
        c.poly([(x-radius-1,y-height-38),(x,y-height-72),(x+5,y-height-53),(x,y-height-31)],'8b5542')
        c.poly([(x,y-height-72),(x+radius,y-height-41),(x,y-height-31),(x+5,y-height-53)],'594039')
        for dy in (39,48,57):
            line(c,(x-(70-dy),y-height-dy),(x,y-height-dy+5),2,'a96b4a')


def ladder(c,x,y,h):
    for dx in (0,12):
        line(c,(x+dx,y),(x+dx+10,y-h),4,WOOD[3])
    for dy in range(5,h-1,9):
        a=x+dy*10//h
        line(c,(a,y-dy),(a+12,y-dy+2),3,WOOD[4])


def structure(key, n):
    c=Canvas(208,252,172+n)
    palette = {'crypt':ASH,'spire':BLACK,'lookout':WOOD,'fort':WOOD,'den':MOSS}.get(key,STONE)
    ground(c,palette)
    if key in ('cave','den'):
        rock_cave(c,key=='den')
    elif key=='lookout':
        boulder(c,X,Y-22,53,51,MOSS)
        wooden_deck(c,X-4,Y-21,47,74)
        banner(c,X+49,Y-43,'77423a')
        ladder(c,X-62,Y-4,93)
        portal(c,X,Y,20,35,STONE)
    elif key=='watch':
        tower_band(c,X-7,Y-128,47,117,MOSS,11)
        # Sawtooth breach with a dark inner wall, exposed stone and hanging vines.
        c.poly([(89,78),(105,72),(118,86),(130,73),(147,81),(153,95),(149,107),
                (135,113),(127,105),(117,132),(109,124),(104,145),(96,135),(91,116)], '303732')
        c.poly([(98,94),(110,100),(119,96),(131,92),(140,103),(128,107),(117,128),(110,122),(104,137)], '51574b')
        for dx, dy, h in [(-45,-124,24),(-28,-123,16),(22,-125,9),(34,-122,13)]:
            slab(c,X+dx,Y+dy,9,h,MOSS)
        for start,end in [(-50,-38),(-25,-11),(39,24)]:
            x=X+start
            for dy in range(0,63,5):
                endx=round(X+start+(end-start)*dy/63+math.sin(dy/9)*4)
                line(c,(x,Y-120+dy),(endx,Y-115+dy),2,'485b3c')
                c.rect(endx+(-4 if dy%2 else 1),Y-116+dy,5,2,'829158')
                x=endx
        portal(c,X,Y,21,48,MOSS,True)
    elif key=='mine':
        for dx, dy, r, h in [(-37,-28,38,75),(21,-30,55,109),(6,-19,52,88),(43,-16,40,48)]:
            boulder(c,X+dx,Y+dy,r,h,STONE)
        c.poly([(X-30,Y),(X-27,Y-59),(X+25,Y-59),(X+32,Y)], '151720')
        for dx in (-31,29):
            post(c,X+dx,Y,65,14)
        c.poly([(X-42,Y-67),(X+36,Y-72),(X+42,Y-58),(X-38,Y-54)],WOOD[0])
        c.poly([(X-40,Y-66),(X+36,Y-70),(X+39,Y-62),(X-38,Y-57)],WOOD[3])
        for dx in (-33,24):
            c.rect(X+dx,Y-64,4,4,'c2b89f')
        for dy in range(-7,25,5):
            c.rect(X-15,Y+dy,31,2,WOOD[1])
        for dx in (-9,9):
            line(c,(X+dx,Y-14),(X+dx*2,Y+26),2,'afa8a0')
        slab(c,X+54,Y-10,20,16,WOOD)
        for dx in (39,62):
            c.oval(X+dx,Y-3,6,5,'3a3535')
            c.oval(X+dx,Y-3,3,2,'838283')
        for dx,dy in [(46,-26),(56,-22),(63,-27),(-51,-5),(-65,-11)]:
            boulder(c,X+dx,Y+dy,8,11,ASH)
            c.rect(X+dx-3,Y+dy-7,3,2,'b48b62')
    elif key=='fort':
        for side in (-1,1):
            wooden_deck(c,X+side*56,Y-33,32,57,False)
            for i in range(7):
                post(c,X+side*(22+i*8),Y-6-i*3,73-i*2,10,True)
            line(c,(X+side*19,Y-41),(X+side*73,Y-52),6,WOOD[2])
            banner(c,X+side*61,Y-91,'773c39')
        portal(c,X,Y,23,55,WOOD)
        slab(c,X,Y-64,39,11,WOOD)
        skull(c,X,Y-78,13)
    elif key=='crypt':
        slab(c,X,Y-23,67,94,ASH)
        for dy in range(27,108,12):
            for dx in range(-57,61,14):
                sy=Y-dy+(67-abs(dx))//2-13
                c.rect(X+dx+(dy%4),sy,12,2,'625e71')
        slab(c,X,Y-116,71,7,ASH)
        c.poly([(X-67,Y-115),(X-25,Y-157),(X+21,Y-162),(X+69,Y-116),(X+5,Y-98)],ASH[0])
        c.poly([(X-62,Y-115),(X-24,Y-153),(X+21,Y-158),(X+1,Y-103)],ASH[3])
        c.poly([(X+21,Y-158),(X+63,Y-117),(X+1,Y-103)],ASH[2])
        for dx in (-51,51):
            slab(c,X+dx,Y-10,12,69,ASH)
            slab(c,X+dx,Y-81,15,7,ASH)
        portal(c,X,Y-4,24,58,ASH,True)
        for dy in (1,7,13,19):
            w=11+dy//2
            c.rect(X-w,Y+dy,w*2,4,ASH[2])
            c.rect(X-w,Y+dy,w*2,1,ASH[4])
        for dx,dy in [(-75,-24),(-63,-9),(67,-19),(78,-35)]:
            slab(c,X+dx,Y+dy,7,24,ASH)
            c.rect(X+dx-3,Y+dy-22,4,1,'a3a2b0')
    else:
        for dx,r,h in [(-43,24,82),(42,25,99),(0,45,126)]:
            slab(c,X+dx,Y-27,r,h,BLACK)
            slab(c,X+dx,Y-h-28,r+3,8,BLACK)
            y=Y-h-35
            c.poly([(X+dx-r-2,y),(X+dx-5,y-43),(X+dx,y-57),(X+dx+7,y-42),(X+dx+r+2,y)],BLACK[0])
            c.poly([(X+dx-r,y-1),(X+dx,y-53),(X+dx+3,y-22),(X+dx,y+3)],BLACK[1])
            line(c,(X+dx,y-52),(X+dx+3,y-8),2,'856391')
            for d in range(14,h-16,18):
                c.rect(X+dx-3,Y-26-d,6,11,'282034')
                c.rect(X+dx-1,Y-27-d,2,7,'ae68d5')
        portal(c,X,Y,21,46,BLACK,True)
        for dx in (-43,43):
            skull(c,X+dx,Y-36,11)
            bone(c,X+dx-7,Y-17)
    lantern(c, X-33, Y-3, 31, key in ('crypt','spire'))
    lantern(c, X+34, Y-3, 31, key in ('crypt','spire'))
    return c


def prop(name):
    c=Canvas(112,116,52+len(name))
    x,y=56,94
    c.oval(x,y,46,13,SHADOW)
    if name=='bone_heap':
        for dx,dy,l in [(-25,1,20),(-20,-8,13),(-5,5,17),(5,-4,22),(19,1,12)]:
            bone(c,x+dx,y+dy,l)
        skull(c,x-6,y-4)
    elif name=='spear_heap':
        for dx in (-19,2,19):
            line(c,(x+dx,y),(x+dx+9,y-43),3,WOOD[3])
            c.poly([(x+dx+4,y-39),(x+dx+13,y-57),(x+dx+12,y-38)],'b0a9a0')
        for dx in (-16,4,19):
            bone(c,x+dx-8,y-3)
        skull(c,x+6,y-4)
    elif name=='iron_fence':
        for dx in range(-34,32,11):
            h=25+(dx%13)
            line(c,(x+dx,y-dx//4),(x+dx+dx//10,y-dx//4-h),4,'4c494e')
            c.rect(x+dx+dx//10-1,y-dx//4-h-4,3,5,'78777c')
        line(c,(x-36,y+1),(x+26,y-26),3,'68646c')
    elif name=='hide_tent':
        c.poly([(9,90),(43,40),(64,38),(102,79),(68,97)],'463332')
        c.poly([(13,88),(44,42),(62,40),(67,94)],'a07151')
        c.poly([(62,40),(100,79),(68,94)],'744a3d')
        c.poly([(45,59),(56,94),(34,91)],'302526')
        line(c,(44,42),(50,92),2,'c69b67')
        line(c,(63,41),(68,94),2,'c69b67')
        for i in range(6):
            c.rect(71+i*3,67+i*2,3,1,'b07f58')
    elif name=='campfire':
        for dx in range(-19,20,6):
            slab(c,x+dx,y-abs(dx)//3,6,4,STONE)
        line(c,(x-14,y-1),(x+13,y-11),5,WOOD[0])
        line(c,(x-13,y-10),(x+12,y-1),4,WOOD[1])
        c.oval(x,y-5,9,3,'ad5132')
    elif name=='grave_arch':
        for dx in (-25,24):
            slab(c,x+dx,y-7,11,58 if dx<0 else 50,ASH)
        c.poly([(x-34,y-61),(x-25,y-79),(x-5,y-89),(x+4,y-79),
                (x-16,y-73),(x-24,y-54)],ASH[2])
        line(c,(x-26,y-75),(x-5,y-88),3,ASH[4])
        slab(c,x+30,y-1,10,8,ASH)
    elif name=='old_oak':
        for pts in [[(34,94),(48,80),(50,42),(42,13)],[(79,97),(60,82),(57,47),(69,20)],
                    [(55,85),(55,51),(31,35),(20,18)],[(55,54),(72,48),(89,31),(96,18)]]:
            for a,b in zip(pts,pts[1:]):
                line(c,a,b,14,'423629')
                line(c,(a[0]-3,a[1]),(b[0]-3,b[1]),5,'896747')
        for xx,yy,r in [(25,25,20),(40,23,23),(69,23,24),(87,30,19),(60,13,18)]:
            c.oval(xx,yy,r,12,'3b5033')
            c.oval(xx-1,yy-3,r-2,9,'637544')
            for j in range(8):
                c.rect(xx+c.rng.randrange(-r+5,r-4),yy+c.rng.randrange(-7,1),4,2,'829055')
    else:
        for dx,dy,r,h in [(-22,-5,23,34),(12,-13,25,55),(31,-1,17,29),(-1,1,20,32)]:
            boulder(c,x+dx,y+dy,r,h,STONE)
    return c


def tile(name, variant, colors):
    c=Canvas(64,32,111+variant*71)
    base, light, dark = colors
    # The 64×32 diamond covers the isometric plane without a border stroke.
    c.poly([(32,0),(64,16),(32,32),(0,16)],base)
    if name in ('outer_fog','far_fog'):
        count=50
    else:
        count=145
    for _ in range(count):
        x,y=c.rng.randrange(1,62),c.rng.randrange(1,31)
        w=c.rng.randrange(1,5)
        if abs(x-31.5)+2*abs(y-15.5)>=31-w:
            continue
        c.rect(x,y,w,1,c.rng.choice((light,dark)))
        if name in ('forest_edge','rock_edge','approach') and c.rng.random() < .19:
            c.rect(x+1,y+1,max(1,w-1),1,dark)
    if name=='flowers':
        for _ in range(8):
            x,y=c.rng.randint(19,44),c.rng.randint(9,22)
            c.rect(x,y,1,1,c.rng.choice(('e1c599','ccb2a0','b88771')))
    if name=='rock_edge':
        for x,y,r in [(22,15,7),(38,10,6),(37,22,9),(49,16,7)]:
            slab(c,x+variant-1,y,r,3+variant,STONE)
    if name=='approach':
        for x,y,r in [(20,15,7),(35,10,8),(40,19,8),(27,22,5)]:
            slab(c,x+variant-1,y,r,2,STONE)
    return c


def main():
    target=ART/'entrances'
    target.mkdir(exist_ok=True)
    sheet=Canvas(1728,282)
    sheet.rect(0,0,sheet.w,sheet.h,'242b29')
    for n,key in enumerate(KEYS):
        c=structure(key,n)
        c.png(target/(key+'.png'))
        ox,oy=4+n*216,8
        sheet.rect(ox+1,oy,206,259,'313a34')
        for y,row in enumerate(c.rows):
            for x in range(c.w):
                rgba=row[x*4:x*4+4]
                if rgba[3]:
                    color=rgba[:3].hex() if rgba[3]==255 else '222825'
                    sheet.rect(ox+x,oy+y,1,1,color)
        # Swatches correspond to each entrance's in-game biome/lighting.
        sheet.rect(ox+20,oy+256,168,2,('9b8e73','a0784e','7d885e','84887a','aa805d','a46149','7eb8cc','a879c8')[n])
    sheet.png(ROOT/'preview_v047_entrances.png')
    for name in ('bone_heap','spear_heap','iron_fence','hide_tent','campfire','grave_arch','old_oak','ridge'):
        prop(name).png(ART/'props'/(name+'.png'))
    tiles={
        'grass':('8a9e5f','8fa365','82965a'),
        'grass_dark':('829558','899c60','7c8e55'),
        'flowers':('8a9e5f','8fa365','82965a'),
        'ash':('898782','938e87','807e7c'),
        'orcland':('a47757','ae805d','986d52'),
        'forest_edge':('4d6147','51674b','425541'),
        'rock_edge':('5a5a50','656456','505049'),
        'outer_shade':('3b4b40','465549','36453c'),
        'outer_fog':('303e36','37453c','2b3933'),
        'far_fog':('293731','2e3c36','26342e'),
        'approach':('8d805f','9a8b69','786d51'),
    }
    for name,colors in tiles.items():
        for n in range(3):
            tile(name,n,colors).png(ART/'tiles'/f'{name}_{n}.png')


def map_preview(jsc):
    data = json.loads(subprocess.check_output(
        [jsc, 'tools/v047-map.js', '--', '.', 'preview'], cwd=ROOT, text=True))
    scale, pad = 4, 15
    size = len(data['tiles']) * scale + 2 * pad
    c = Canvas(size, size)
    c.rect(0, 0, size, size, '25322e')
    colors = {
        'grass': '7e915a', 'tallgrass': '718553', 'flowers': '84965e', 'rocky2': '68794e',
        'gAsh': '8a8785', 'gOrc': 'ab7e5c', 'water': '587f86',
        'dirt': 'b89a70', 'dirt2': 'b89a70', 'approach': 'bdac8e', 'landmarkBase': '544946',
        'forestEdge': '3d5745', 'rockEdge': '55594f', 'outerShade': '37483f', 'outerFog': '2d3d35',
        'farFog': '293731', 'wall': '25322e', 'castleWall': '70685d',
        'troad': 'bdad93', 'tcourt': 'bdad93', 'tplaza': 'd1c5a9', 'talley': 'a78e6b',
        'tyard': '82905f', 'tbld': 'a28c7c',
    }
    for y, row in enumerate(data['tiles']):
        for x, kind in enumerate(row):
            px, py = pad + x * scale, pad + y * scale
            c.rect(px, py, scale, scale, colors[kind])
            if kind == 'forestEdge' and c.rng.random() < .67:
                c.rect(px+1, py, 1, 3, '52674c')
                c.rect(px, py+1, 3, 1, '52674c')
            elif kind == 'rockEdge' and c.rng.random() < .65:
                c.rect(px+1, py+1, 2, 1, '696a5c')
    for x, y in data['doors']:
        x, y = round(x * scale) + pad, round(y * scale) + pad
        c.oval(x, y, 7, 7, '352c2e')
        c.oval(x, y, 5, 5, 'd19c63')
        c.rect(x-1, y-1, 3, 3, 'fff1d2')
    x, y = (round(value * scale) + pad for value in data['gate'])
    c.poly([(x,y-5),(x+5,y),(x,y+5),(x-5,y)], '92b6c1')
    c.png(ROOT/'preview_v047_map.png')


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--jsc', help='also generate the world preview with this JavaScriptCore executable')
    options = parser.parse_args()
    main()
    if options.jsc:
        map_preview(options.jsc)
