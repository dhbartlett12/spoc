
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SS = 4  # supersampling

WOOD = ((150, 112, 70), (104, 74, 44), (58, 40, 24))
WOOD_DK = ((112, 82, 52), (76, 54, 32), (40, 28, 16))
STEEL = ((214, 218, 222), (140, 146, 152), (62, 66, 72))
IRON = ((120, 122, 124), (62, 64, 66), (26, 27, 28))
BRONZE = ((214, 176, 96), (150, 112, 52), (78, 56, 24))
KHAKI = ((150, 138, 96), (112, 100, 66), (66, 58, 36))
OUTLINE = (28, 20, 12, 255)

def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))

class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new("RGBA", (w * SS, h * SS), (0, 0, 0, 0))
    def S(self, pts):
        return [(x * SS, y * SS) for x, y in pts]
    def poly(self, pts, fill, outline=True, ow=1.2):
        d = ImageDraw.Draw(self.im)
        p = self.S(pts)
        d.polygon(p, fill=fill + (255,))
        if outline:
            d.line(p + [p[0]], fill=OUTLINE, width=max(1, int(ow * SS)), joint="curve")
    def line(self, p0, p1, color, w):
        d = ImageDraw.Draw(self.im)
        d.line(self.S([p0, p1]), fill=color, width=max(1, int(w * SS)))
    def ellipse(self, box, fill, outline=True, ow=1.2):
        d = ImageDraw.Draw(self.im)
        b = [box[0] * SS, box[1] * SS, box[2] * SS, box[3] * SS]
        d.ellipse(b, fill=fill + (255,) if fill else None, outline=OUTLINE if outline else None, width=max(1, int(ow * SS)))
    def arc(self, box, a0, a1, color, w):
        d = ImageDraw.Draw(self.im)
        b = [box[0] * SS, box[1] * SS, box[2] * SS, box[3] * SS]
        d.arc(b, a0, a1, fill=color, width=max(1, int(w * SS)))

    # shaded cylinder from p0 to p1
    def rod(self, p0, p1, w, pal=WOOD, outline=True, ow=1.1):
        (x0, y0), (x1, y1) = p0, p1
        dx, dy = x1 - x0, y1 - y0
        L = max(1e-6, (dx * dx + dy * dy) ** 0.5)
        nx, ny = -dy / L, dx / L
        # make normal point up-left for consistent light
        if ny > 0 or (abs(ny) < 1e-6 and nx > 0):
            nx, ny = -nx, -ny
        hw = w / 2
        hi, mid, sh = pal
        # outline
        if outline:
            q = [(x0 + nx * (hw + ow), y0 + ny * (hw + ow)), (x1 + nx * (hw + ow), y1 + ny * (hw + ow)),
                 (x1 - nx * (hw + ow), y1 - ny * (hw + ow)), (x0 - nx * (hw + ow), y0 - ny * (hw + ow))]
            self.poly(q, OUTLINE[:3], outline=False)
        bands = [(0.55, 1.0, hi), (0.0, 0.55, mid), (-1.0, 0.0, sh), (-0.55, 0.0, mid)]
        bands = [(0.45, 1.0, hi), (-0.35, 0.45, mid), (-1.0, -0.35, sh)]
        for a, b, col in bands:
            q = [(x0 + nx * hw * b, y0 + ny * hw * b), (x1 + nx * hw * b, y1 + ny * hw * b),
                 (x1 + nx * hw * a, y1 + ny * hw * a), (x0 + nx * hw * a, y0 + ny * hw * a)]
            self.poly(q, col, outline=False)

    def result(self):
        return self.im.resize((self.w, self.h), Image.LANCZOS)

def wheel(c, cx, cy, r, spokes=8, pal=WOOD):
    c.ellipse([cx - r, cy - r * 0.92, cx + r, cy + r * 0.92], pal[1])
    c.ellipse([cx - r * 0.78, cy - r * 0.72, cx + r * 0.78, cy + r * 0.72], pal[2], outline=False)
    for i in range(spokes):
        a = i * np.pi * 2 / spokes + 0.2
        c.rod((cx, cy), (cx + np.cos(a) * r * 0.8, cy + np.sin(a) * r * 0.74), max(1.6, r * 0.13), pal, outline=False)
    c.ellipse([cx - r * 0.2, cy - r * 0.19, cx + r * 0.2, cy + r * 0.19], IRON[1])
    c.arc([cx - r, cy - r * 0.92, cx + r, cy + r * 0.92], 170, 300, pal[0] + (255,), max(1.2, r * 0.1))

def spearhead(c, tip, direction, length=16, width=6, pal=STEEL):
    dx, dy = direction
    L = (dx * dx + dy * dy) ** 0.5
    dx, dy = dx / L, dy / L
    nx, ny = -dy, dx
    bx, by = tip[0] - dx * length, tip[1] - dy * length
    mx, my = tip[0] - dx * length * 0.35, tip[1] - dy * length * 0.35
    pts = [tip, (mx + nx * width / 2, my + ny * width / 2), (bx + nx * width / 5, by + ny * width / 5),
           (bx - nx * width / 5, by - ny * width / 5), (mx - nx * width / 2, my - ny * width / 2)]
    c.poly(pts, pal[1])
    c.poly([tip, (mx + nx * width / 2, my + ny * width / 2), (bx, by)], pal[0], outline=False)
