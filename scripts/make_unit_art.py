
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image, ImageDraw, ImageChops
from unitart_lib import *

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "art", "units")
SETS = ["african", "east", "indic", "latin", "norse", "slavic", "west"]
BASES = os.path.join(os.path.dirname(__file__), "unitart_bases")

def load(s, n):
    if n == "archer":
        return Image.open(os.path.join(BASES, s + "-archer.png")).convert("RGBA")
    return Image.open(os.path.join(ROOT, s, n + ".png")).convert("RGBA")

def pad(im, left=0, top=0, right=0, bottom=0):
    out = Image.new("RGBA", (int(im.width + left + right), int(im.height + top + bottom)), (0, 0, 0, 0))
    out.alpha_composite(im, (int(left), int(top)))
    return out

def overlay(base, cv):
    base.alpha_composite(cv.result(), (0, 0))
    return base

def underlay(base, cv):
    bg = cv.result()
    bg.alpha_composite(base, (0, 0))
    return bg

def trim(im, margin=2):
    b = im.getbbox()
    if not b: return im
    x0, y0, x1, y1 = b
    return im.crop((max(0, x0 - margin), max(0, y0 - margin), min(im.width, x1 + margin), min(im.height, y1 + margin)))

def bez(p0, p1, p2, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
        out.append((x, y))
    return out

def curve_rod(c, pts, w, pal=WOOD):
    for a, b in zip(pts, pts[1:]):
        c.rod(a, b, w + 2.2, (OUTLINE[:3], OUTLINE[:3], OUTLINE[:3]), outline=False)
    for a, b in zip(pts, pts[1:]):
        c.rod(a, b, w, pal, outline=False)

def oars(c, x0, x1, y, n, length=26, w=3.0, slant=0.55):
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        c.rod((x, y), (x - length * slant, y + length), w, WOOD)
        bx, by = x - length * slant, y + length
        c.rod((bx, by - 2), (bx - 3, by + 6), w * 1.8, WOOD_DK, outline=False)

def cannons(c, x0, x1, y, n, length=12):
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        c.poly([(x - 5, y - 4), (x + 5, y - 4), (x + 5, y + 5), (x - 5, y + 5)], (24, 18, 12))
        c.rod((x + 1, y + 1), (x - length * 0.45, y + length * 0.35), 4.6, IRON)
        ex, ey = x - length * 0.45, y + length * 0.35
        c.ellipse([ex - 2.6, ey - 2.2, ex + 2.6, ey + 2.2], (8, 8, 8), outline=True, ow=0.8)

def trireme(s):
    im = load(s, "galley")
    im = pad(im, left=16, bottom=18)
    W, H = im.size
    c = Canvas(W, H)
    oars(c, W * 0.22, W * 0.80, H * 0.58, 8, length=34, w=3.4, slant=0.5)
    oars(c, W * 0.25, W * 0.77, H * 0.64, 7, length=32, w=3.4, slant=0.5)
    oars(c, W * 0.28, W * 0.74, H * 0.70, 6, length=30, w=3.4, slant=0.5)
    im = underlay(im, c)
    c2 = Canvas(W, H)
    bx, by = W * 0.07, H * 0.80
    c2.poly([(bx + 14, by - 4), (bx - 14, by + 5), (bx - 10, by + 9), (bx + 16, by + 5)], BRONZE[1])
    c2.poly([(bx + 12, by - 3), (bx - 12, by + 5), (bx - 4, by + 5), (bx + 12, by)], BRONZE[0], outline=False)
    im = overlay(im, c2)
    return trim(im)

def galleass(s):
    im = load(s, "galley")
    im = pad(im, left=26, right=6, bottom=12, top=10)
    W, H = im.size
    c = Canvas(W, H)
    oars(c, W * 0.30, W * 0.78, H * 0.67, 6, length=28, w=3.0, slant=0.5)
    im = underlay(im, c)
    c2 = Canvas(W, H)
    # broadside guns: large dark ports with iron barrels sticking out
    for i in range(4):
        x = W * 0.34 + (W * 0.74 - W * 0.34) * (i + 0.5) / 4
        y = H * 0.64
        c2.poly([(x - 8, y - 7), (x + 8, y - 7), (x + 8, y + 8), (x - 8, y + 8)], (20, 15, 10))
        c2.rod((x + 2, y + 1), (x - 12, y + 8), 7.0, IRON)
        c2.ellipse([x - 16, y + 4, x - 8, y + 12], (6, 6, 6), outline=True, ow=1.0)
    # tall forecastle at the bow with crenellations
    fx, fy = W * 0.17, H * 0.62
    fw, fh = 24, 46
    c2.poly([(fx - fw, fy + 4), (fx + fw, fy - 2), (fx + fw, fy - fh), (fx - fw, fy - fh + 6)], WOOD[1])
    c2.poly([(fx - fw, fy + 4), (fx - fw * 0.3, fy + 2), (fx - fw * 0.3, fy - fh + 4), (fx - fw, fy - fh + 6)], WOOD[0], outline=False)
    for k in range(1, 4):
        yy = fy - k * 10
        c2.line((fx - fw + 1, yy + 4), (fx + fw - 1, yy - 1), (WOOD[2][0], WOOD[2][1], WOOD[2][2], 210), 1.2)
    for k in range(3):
        mx = fx - fw + 3 + k * 16
        my = fy - fh + 6 - k * 2
        c2.poly([(mx, my), (mx + 9, my - 1), (mx + 9, my - 9), (mx, my - 8)], WOOD[1])
    # long bow cannon pointing forward-left out of the forecastle
    c2.rod((fx + 8, fy - fh + 16), (fx - fw - 16, fy - fh + 26), 9.0, BRONZE)
    ex, ey = fx - fw - 16, fy - fh + 26
    c2.ellipse([ex - 4, ey - 5, ex + 4, ey + 5], (20, 14, 8), outline=True, ow=1.0)
    im = overlay(im, c2)
    return trim(im)

def frigate(s):
    im = load(s, "galley")
    W0, H0 = im.size
    top0 = int(H0 * 0.24)
    im = pad(im, left=8, right=8, top=top0, bottom=4)
    W, H = im.size
    c = Canvas(W, H)
    sail = (224, 212, 182)
    def mast(mx, top, bot, sw, tiers):
        c.rod((mx, bot), (mx, top), 4.2, WOOD_DK)
        th = (bot - top - 10) / tiers
        for t in range(tiers):
            y0 = top + 4 + t * th
            y1 = y0 + th - 5
            w0 = sw * (1 - 0.12 * t)
            c.rod((mx - w0 / 2 - 3, y0 + 1), (mx + w0 / 2 + 3, y0 - 2), 2.6, WOOD_DK)
            pts = [(mx - w0 / 2, y0 + 2), (mx + w0 / 2, y0 - 1), (mx + w0 / 2 + 2, y1), (mx - w0 / 2 + 2, y1 + 3)]
            shade = tuple(int(v * (1 - 0.05 * t)) for v in sail)
            c.poly(pts, shade)
            c.poly([(mx + w0 * 0.18, y0), (mx + w0 / 2, y0 - 1), (mx + w0 / 2 + 2, y1), (mx + w0 * 0.2, y1 + 2)], tuple(int(v * 0.86) for v in shade), outline=False)
            c.line((mx - w0 * 0.15, y0 + 2), (mx - w0 * 0.15 + 2, y1 + 2), (170, 156, 126, 200), 1.0)
    # Both masts stand on the deck and extend down behind the hull.
    mast(8 + W0 * 0.20, top0 + H0 * 0.06, top0 + H0 * 0.78, W0 * 0.27, 3)
    mast(8 + W0 * 0.76, 4, top0 + H0 * 0.78, W0 * 0.34, 3)
    im = underlay(im, c)
    c2 = Canvas(W, H)
    rows = {
        "african": (0.85, 0.91), "east": (0.79, 0.89), "indic": (0.83, 0.91),
        "latin": (0.76, 0.84), "norse": (0.85, 0.91), "slavic": (0.84, 0.91),
        "west": (0.85, 0.91),
    }[s]
    for row in rows:
        for i in range(5):
            x = 8 + W0 * (0.27 + i * 0.115)
            y = top0 + H0 * row
            c2.poly([(x - 5, y - 3.5), (x + 5, y - 3.5), (x + 5, y + 3.5), (x - 5, y + 3.5)], (24, 18, 12), ow=0.7)
            c2.rod((x + 1, y), (x - 4, y + 1), 3.2, IRON, outline=False)
    guns = c2.result()
    base_alpha = im.getchannel("A")
    guns.putalpha(ImageChops.multiply(guns.getchannel("A"), base_alpha))
    im.alpha_composite(guns)
    return trim(im)

def pikeman(s):
    im = load(s, "spearman")
    im = pad(im, left=26, right=44, top=80)
    W, H = im.size
    c = Canvas(W, H)
    p0 = (4, H - 6)
    p1 = (W - 16, 18)
    c.rod(p0, p1, 4.0, WOOD)
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    spearhead(c, (p1[0] + dx * 0.05, p1[1] + dy * 0.05), (dx, dy), length=24, width=7)
    im = overlay(im, c)
    return trim(im)

HORN = ((214, 184, 120), (176, 142, 84), (112, 84, 44))

def composite_bowman(s):
    im = load(s, "archer")
    im = pad(im, left=10, right=34, top=16, bottom=10)
    W, H = im.size
    c = Canvas(W, H)
    # recurve bow on the right side, tips curling forward (right)
    bx = W - 30
    top = (bx, 14)
    grip = (bx - 22, H * 0.48)
    bot = (bx, H - 16)
    upper = bez(top, (bx - 30, H * 0.24), grip)
    lower = bez(grip, (bx - 30, H * 0.72), bot)
    curve_rod(c, upper, 6.0, HORN)
    curve_rod(c, lower, 6.0, HORN)
    # recurved tips
    curve_rod(c, bez(top, (bx + 8, 10), (bx + 12, 20), 8), 3.4, WOOD_DK)
    curve_rod(c, bez(bot, (bx + 8, H - 12), (bx + 12, H - 22), 8), 3.4, WOOD_DK)
    sy = H * 0.48
    c.line(top, (bx + 2, sy), (236, 230, 210, 255), 1.4)
    c.line((bx + 2, sy), bot, (236, 230, 210, 255), 1.4)
    # arrow from the grip forward to the right
    c.rod((grip[0] - 30, sy), (bx + 16, sy), 2.4, WOOD)
    spearhead(c, (bx + 24, sy), (1, 0), length=10, width=5)
    # grip wrap
    c.rod((grip[0], sy - 9), (grip[0], sy + 9), 6.0, ((160, 60, 50), (120, 40, 34), (70, 22, 18)))
    im = overlay(im, c)
    return trim(im)

def crossbowman(s):
    im = load(s, "archer")
    im = pad(im, left=16, right=30, top=6, bottom=6)
    W, H = im.size
    c = Canvas(W, H)
    cy = H * 0.52
    x0 = W * 0.30
    fx = W - 34
    # stock pointing right, with a dropped butt
    c.rod((x0, cy + 10), (fx + 16, cy - 2), 8.0, WOOD_DK)
    c.poly([(x0 - 4, cy + 4), (x0 + 14, cy + 2), (x0 + 10, cy + 26), (x0 - 10, cy + 24)], WOOD[1])
    # steel prod (bow) across the front, seen at an angle
    upper = bez((fx - 6, cy - 46), (fx + 16, cy - 24), (fx + 4, cy - 3))
    lower = bez((fx + 4, cy - 3), (fx + 16, cy + 18), (fx - 6, cy + 40))
    curve_rod(c, upper, 4.6, STEEL)
    curve_rod(c, lower, 4.6, STEEL)
    # string
    c.line((fx - 6, cy - 46), (x0 + 30, cy + 2), (236, 230, 210, 255), 1.4)
    c.line((x0 + 30, cy + 2), (fx - 6, cy + 40), (236, 230, 210, 255), 1.4)
    # bolt
    c.rod((x0 + 32, cy + 1), (fx + 22, cy - 4), 2.4, WOOD)
    spearhead(c, (fx + 30, cy - 4.5), (1, -0.08), length=10, width=5)
    # stirrup at the front
    c.arc([fx + 12, cy - 12, fx + 28, cy + 8], 280, 80, OUTLINE, 2.0)
    # trigger
    c.line((x0 + 22, cy + 8), (x0 + 26, cy + 18), OUTLINE, 2.0)
    im = overlay(im, c)
    return trim(im)

def blade(c, base, tip, width, pal=STEEL):
    dx, dy = tip[0] - base[0], tip[1] - base[1]
    L = (dx * dx + dy * dy) ** 0.5
    dx, dy = dx / L, dy / L
    nx, ny = -dy, dx
    hw = width / 2
    sh = (tip[0] - dx * width * 0.9, tip[1] - dy * width * 0.9)
    pts = [(base[0] + nx * hw, base[1] + ny * hw), (sh[0] + nx * hw * 0.8, sh[1] + ny * hw * 0.8), tip,
           (sh[0] - nx * hw * 0.8, sh[1] - ny * hw * 0.8), (base[0] - nx * hw, base[1] - ny * hw)]
    c.poly(pts, pal[1])
    c.poly([(base[0] + nx * hw, base[1] + ny * hw), (sh[0] + nx * hw * 0.8, sh[1] + ny * hw * 0.8), tip, sh, base], pal[0], outline=False)
    c.line(base, sh, (pal[2][0], pal[2][1], pal[2][2], 220), 1.0)

def longswordsman(s):
    im = load(s, "swordsman")
    im = pad(im, left=20, right=30, top=60)
    W, H = im.size
    c = Canvas(W, H)
    base = (W * 0.40, H * 0.62)
    tip = (W * 0.86, H * 0.06)
    dx, dy = tip[0] - base[0], tip[1] - base[1]
    L = (dx * dx + dy * dy) ** 0.5
    ux, uy = dx / L, dy / L
    nx, ny = -uy, ux
    blade(c, base, tip, 9.0)
    # crossguard
    gx, gy = base[0] - ux * 2, base[1] - uy * 2
    c.rod((gx - nx * 16, gy - ny * 16), (gx + nx * 16, gy + ny * 16), 4.0, IRON)
    # grip + pommel
    hx, hy = base[0] - ux * 26, base[1] - uy * 26
    c.rod((gx, gy), (hx, hy), 5.0, WOOD_DK)
    c.ellipse([hx - 5, hy - 5, hx + 5, hy + 5], IRON[1])
    im = overlay(im, c)
    return trim(im)

def rifle(c, butt, muzzle, w=4.0, bayonet=False):
    dx, dy = muzzle[0] - butt[0], muzzle[1] - butt[1]
    L = (dx * dx + dy * dy) ** 0.5
    ux, uy = dx / L, dy / L
    # wooden stock
    mid = (butt[0] + dx * 0.55, butt[1] + dy * 0.55)
    c.rod(butt, mid, w * 1.6, WOOD)
    c.rod(mid, muzzle, w * 0.8, IRON)
    # barrel band
    if bayonet:
        spearhead(c, (muzzle[0] + ux * 16, muzzle[1] + uy * 16), (ux, uy), length=16, width=3.5)

def great_war_infantry(s):
    im = load(s, "warrior")
    im = pad(im, left=20, right=30, top=20)
    W, H = im.size
    # khaki tint on clothing: shift whole figure slightly toward khaki
    a = np.array(im).astype(float)
    lum = a[:, :, :3].mean(axis=2, keepdims=True)
    kh = np.concatenate([lum * 1.02, lum * 0.94, lum * 0.66], axis=2)
    a[:, :, :3] = a[:, :, :3] * 0.45 + kh * 0.55
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    c = Canvas(W, H)
    rifle(c, (W * 0.22, H * 0.78), (W * 0.86, H * 0.30), w=4.2, bayonet=True)
    im = overlay(im, c)
    # Brodie-style helmet over the head: (center x, top y, half width) in original warrior coords
    hx, hy, hw = HELMET[s]
    pad_l, pad_t = 20, 20
    hx += pad_l; hy += pad_t
    c2 = Canvas(im.size[0], im.size[1])
    helm = ((150, 142, 104), (108, 102, 70), (62, 58, 38))
    # dome
    d = ImageDraw.Draw(c2.im)
    SS_ = 4
    d.pieslice([(hx - hw * 0.78) * SS_, (hy - 4) * SS_, (hx + hw * 0.78) * SS_, (hy + hw * 1.05) * SS_], 180, 360, fill=helm[1] + (255,), outline=OUTLINE, width=int(1.2 * SS_))
    d.pieslice([(hx - hw * 0.62) * SS_, (hy - 2) * SS_, (hx + hw * 0.1) * SS_, (hy + hw * 0.7) * SS_], 180, 300, fill=helm[0] + (255,))
    # brim
    c2.ellipse([hx - hw * 1.25, hy + hw * 0.38, hx + hw * 1.25, hy + hw * 0.78], helm[1])
    c2.arc([hx - hw * 1.25, hy + hw * 0.38, hx + hw * 1.25, hy + hw * 0.78], 180, 360, helm[0] + (255,), 1.6)
    # band
    c2.line((hx - hw * 0.76, hy + hw * 0.36), (hx + hw * 0.76, hy + hw * 0.36), (40, 34, 20, 255), 1.6)
    im = overlay(im, c2)
    return trim(im)

HELMET = {
    "african": (86, 8, 22),
    "east": (68, 4, 20),
    "indic": (80, 4, 22),
    "latin": (88, 2, 20),
    "norse": (72, 14, 21),
    "slavic": (76, 8, 22),
    "west": (70, 4, 21),
}

def lancer(s):
    im = load(s, "horseman")
    im = pad(im, left=20, right=50, top=70)
    W, H = im.size
    c = Canvas(W, H)
    p0 = (W * 0.30, H * 0.62)
    p1 = (W - 12, 14)
    c.rod(p0, p1, 4.2, WOOD)
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    spearhead(c, (p1[0] + dx * 0.04, p1[1] + dy * 0.04), (dx, dy), length=22, width=7)
    # pennon
    px, py = p1[0] - dx * 0.08, p1[1] - dy * 0.08
    c.poly([(px, py), (px - 22, py + 6), (px - 16, py + 12), (px - 24, py + 18), (px + 1, py + 10)], (150, 40, 36))
    im = overlay(im, c)
    return trim(im)

def cavalry(s):
    im = load(s, "horseman")
    im = pad(im, left=10, right=10, top=8)
    W, H = im.size
    c = Canvas(W, H)
    butt = (W * 0.30, H * 0.46)
    muzzle = (W * 0.86, H * 0.31)
    dx, dy = muzzle[0] - butt[0], muzzle[1] - butt[1]
    L = (dx * dx + dy * dy) ** 0.5
    ux, uy = dx / L, dy / L
    nx, ny = uy, -ux  # upper side for a right-pointing gun

    def at(t, off=0):
        return (butt[0] + dx * t + nx * off, butt[1] + dy * t + ny * off)

    # dark, short iron barrel with a blunt muzzle
    c.rod(at(0.38, 3), at(1.0, 3), 7.0, IRON)
    c.rod(at(0.95, 3), at(1.0, 3), 9.0, IRON)
    # full wooden stock: dropped, wide butt, narrow wrist, and fore-end under the barrel
    c.poly([at(0, 7), at(0.30, 4), at(0.43, 5), at(0.78, 1),
            at(0.78, -4), at(0.43, -4), at(0.30, -9), at(0, -16)], WOOD[1])
    c.poly([at(0.01, 5), at(0.30, 3), at(0.43, 4), at(0.76, 0.5),
            at(0.43, 0), at(0.30, -1), at(0.01, -2)], WOOD[0], outline=False)
    c.rod(at(0, 7), at(0, -16), 3.5, WOOD_DK)
    # lock, hammer and trigger guard
    c.poly([at(0.39, 4), at(0.51, 4), at(0.51, -3), at(0.39, -3)], IRON[1])
    c.rod(at(0.40, 2), at(0.36, 10), 3.0, IRON)
    c.line(at(0.36, -5), at(0.39, -13), OUTLINE, 2.2)
    c.line(at(0.39, -13), at(0.48, -12), OUTLINE, 2.2)
    c.line(at(0.48, -12), at(0.50, -4), OUTLINE, 2.2)
    for t in (0.62, 0.76):
        c.rod(at(t, 6.5), at(t, -4.5), 2.6, BRONZE, outline=False)
    im = overlay(im, c)
    return trim(im)

def trebuchet(s):
    im = load(s, "catapult")
    W0, H0 = im.size
    im = pad(im, left=10, right=10, top=int(H0 * 0.55))
    W, H = im.size
    c = Canvas(W, H)
    piv = (W * 0.52, H * 0.52)
    # long arm: short end with counterweight down-left, long end up-right
    short = (W * 0.26, H * 0.62)
    long_ = (W * 0.90, H * 0.04)
    c.rod(short, long_, 7.0, WOOD)
    # counterweight box
    c.rod(short, (short[0] - 2, short[1] + 14), 2.4, IRON)
    cw = (short[0] - 2, short[1] + 14)
    c.poly([(cw[0] - 20, cw[1]), (cw[0] + 18, cw[1] - 2), (cw[0] + 20, cw[1] + 36), (cw[0] - 18, cw[1] + 38)], WOOD_DK[1])
    c.poly([(cw[0] - 20, cw[1]), (cw[0] - 10, cw[1] - 1), (cw[0] - 8, cw[1] + 37), (cw[0] - 18, cw[1] + 38)], WOOD_DK[0], outline=False)
    for k in range(1, 4):
        c.line((cw[0] - 19, cw[1] + k * 9), (cw[0] + 19, cw[1] + k * 9 - 2), (20, 14, 8, 180), 1.0)
    # sling
    c.line(long_, (long_[0] + 10, long_[1] + 40), (220, 210, 180, 255), 1.4)
    c.line(long_, (long_[0] - 4, long_[1] + 42), (220, 210, 180, 255), 1.4)
    c.ellipse([long_[0] - 2, long_[1] + 38, long_[0] + 12, long_[1] + 50], (90, 88, 84))
    # pivot pin
    c.ellipse([piv[0] - 4, piv[1] - 4, piv[0] + 4, piv[1] + 4], IRON[1])
    im = overlay(im, c)
    return trim(im)

def artillery(s):
    im = load(s, "catapult")
    im = pad(im, left=30, right=10, top=30)
    W, H = im.size
    c = Canvas(W, H)
    breech = (W * 0.70, H * 0.62)
    muzzle = (W * 0.12, H * 0.30)
    dx, dy = muzzle[0] - breech[0], muzzle[1] - breech[1]
    L = (dx * dx + dy * dy) ** 0.5
    ux, uy = dx / L, dy / L
    nx, ny = -uy, ux
    # tapered barrel as polygon
    wb, wm = 11, 7
    pts = [(breech[0] + nx * wb, breech[1] + ny * wb), (muzzle[0] + nx * wm, muzzle[1] + ny * wm),
           (muzzle[0] - nx * wm, muzzle[1] - ny * wm), (breech[0] - nx * wb, breech[1] - ny * wb)]
    c.poly(pts, BRONZE[1])
    c.poly([(breech[0] + nx * wb, breech[1] + ny * wb), (muzzle[0] + nx * wm, muzzle[1] + ny * wm),
            (muzzle[0] + nx * wm * 0.2, muzzle[1] + ny * wm * 0.2), (breech[0] + nx * wb * 0.2, breech[1] + ny * wb * 0.2)], BRONZE[0], outline=False)
    c.poly([(breech[0] - nx * wb * 0.4, breech[1] - ny * wb * 0.4), (muzzle[0] - nx * wm * 0.4, muzzle[1] - ny * wm * 0.4),
            (muzzle[0] - nx * wm, muzzle[1] - ny * wm), (breech[0] - nx * wb, breech[1] - ny * wb)], BRONZE[2], outline=False)
    # muzzle ring
    c.rod((muzzle[0] + nx * (wm + 1.5), muzzle[1] + ny * (wm + 1.5)), (muzzle[0] - nx * (wm + 1.5), muzzle[1] - ny * (wm + 1.5)), 3.0, BRONZE, outline=True)
    # cascabel
    c.ellipse([breech[0] - ux * 8 - 5, breech[1] - uy * 8 - 5, breech[0] - ux * 8 + 5, breech[1] - uy * 8 + 5], BRONZE[1])
    # carriage trail
    c.rod((W * 0.62, H * 0.66), (W * 0.92, H * 0.86), 7.0, WOOD)
    im = overlay(im, c)
    return trim(im)

def gatling(s):
    im = load(s, "catapult")
    im = pad(im, left=30, right=6, top=20)
    W, H = im.size
    c = Canvas(W, H)
    breech = (W * 0.66, H * 0.52)
    muzzle = (W * 0.14, H * 0.40)
    dx, dy = muzzle[0] - breech[0], muzzle[1] - breech[1]
    L = (dx * dx + dy * dy) ** 0.5
    nx, ny = -dy / L, dx / L
    for k in (-2, -1, 0, 1, 2):
        off = k * 3.6
        c.rod((breech[0] + nx * off, breech[1] + ny * off), (muzzle[0] + nx * off, muzzle[1] + ny * off), 3.0, IRON)
    # muzzle plate and mid clamp holding the barrels together
    for t in (0.0, 0.55):
        px_, py_ = muzzle[0] + (breech[0] - muzzle[0]) * t, muzzle[1] + (breech[1] - muzzle[1]) * t
        c.rod((px_ + nx * 10, py_ + ny * 10), (px_ - nx * 10, py_ - ny * 10), 4.0, BRONZE)
    # breech housing
    c.rod((breech[0] - dx * 0.02, breech[1] - dy * 0.02), (breech[0] + dx * 0.18, breech[1] + dy * 0.18), 16, BRONZE)
    # crank
    c.rod((breech[0] + 10, breech[1] + 2), (breech[0] + 16, breech[1] + 14), 2.4, IRON)
    # hopper on top
    hx, hy = breech[0] - 4, breech[1] - 12
    c.poly([(hx - 7, hy - 16), (hx + 7, hy - 16), (hx + 4, hy), (hx - 4, hy)], IRON[1])
    im = overlay(im, c)
    return trim(im)

BUILD = {
    "trireme": trireme, "galleass": galleass, "frigate": frigate,
    "compositeBowman": composite_bowman, "pikeman": pikeman, "crossbowman": crossbowman,
    "trebuchet": trebuchet, "longswordsman": longswordsman, "lancer": lancer, "cavalry": cavalry,
    "gatlingGun": gatling, "artillery": artillery, "greatWarInfantry": great_war_infantry,
}

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/m3/newart"
    sets = sys.argv[2].split(",") if len(sys.argv) > 2 else SETS
    for s in sets:
        os.makedirs(os.path.join(out, s), exist_ok=True)
        for k, fn in BUILD.items():
            fn(s).save(os.path.join(out, s, k + ".png"))
    print("done", out)
