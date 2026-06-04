# -*- coding: utf-8 -*-
"""Bigu — brand sheet generator."""
import math
from PIL import Image, ImageDraw, ImageFont

FONTS = r"C:\Users\isaia\AppData\Roaming\Claude\local-agent-mode-sessions\skills-plugin\3ec366f5-2530-4d50-9fa3-2ed47b985ba4\4b15d42a-9020-45dc-9408-fa1afa123084\skills\canvas-design\canvas-fonts"

# Palette
INK      = "#0B1F2A"   # deep petrol (background)
INK2     = "#0F2A38"   # panel
TEAL     = "#11C5B0"   # primary - rich teal (giro/energy)
TEAL_D   = "#0A8C7E"
CORAL    = "#FF6B4A"   # accent - warm coral (marketplace energy)
AMBER    = "#FFB23E"   # secondary accent
CLOUD    = "#F4F7F6"   # near white
MUTE     = "#7E97A1"   # muted text
LINE     = "#1C3A48"

W, H = 2400, 3100
SCALE = 2  # supersample
img = Image.new("RGB", (W*SCALE, H*SCALE), INK)
d = ImageDraw.Draw(img)

def F(name, size):
    return ImageFont.truetype(f"{FONTS}\\{name}", size*SCALE)

def hx(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i+2], 16) for i in (0, 2, 4))

def text(xy, s, font, fill, anchor="la", ls=0):
    if ls == 0:
        d.text((xy[0]*SCALE, xy[1]*SCALE), s, font=font, fill=fill, anchor=anchor)
    else:
        # letter spacing
        x = xy[0]*SCALE
        total = 0
        widths = []
        for ch in s:
            w = d.textlength(ch, font=font)
            widths.append(w)
            total += w + ls*SCALE
        total -= ls*SCALE
        if anchor.startswith("m"):
            x -= total/2
        for ch, w in zip(s, widths):
            d.text((x, xy[1]*SCALE), ch, font=font, fill=fill, anchor="l"+anchor[1])
            x += w + ls*SCALE

def rrect(box, r, fill=None, outline=None, width=1):
    b = [v*SCALE for v in box]
    d.rounded_rectangle(b, radius=r*SCALE, fill=fill, outline=outline, width=width*SCALE)

# ---------- background texture: faint orbital rings ----------
cx, cy = W*SCALE//2, int(H*0.30)*SCALE
for rr in range(120, 1400, 70):
    d.ellipse([cx-rr, cy-rr, cx+rr, cy+rr], outline=hx(LINE), width=1*SCALE)

# ---------- THE GIRO MARK ----------
# An open ring with an arrowhead -> circulation / giro
def giro_mark(ox, oy, R, thick, c_main, c_accent):
    bbox = [ox-R, oy-R, ox+R, oy+R]
    # main arc (gap at top-right where arrow sits)
    d.arc([v*SCALE for v in bbox], start=300, end=210, fill=hx(c_main), width=thick*SCALE)
    # second inner accent arc
    r2 = R-thick-10
    bb2=[ox-r2, oy-r2, ox+r2, oy+r2]
    d.arc([v*SCALE for v in bb2], start=120, end=30, fill=hx(c_accent), width=thick*SCALE)
    # arrowhead at end of main arc (angle ~300deg)
    ang = math.radians(300)
    ex = ox + R*math.cos(ang)
    ey = oy + R*math.sin(ang)
    a = thick*1.5
    p1 = (ex + a*math.cos(ang+math.radians(80)), ey + a*math.sin(ang+math.radians(80)))
    p2 = (ex + a*math.cos(ang-math.radians(20)), ey + a*math.sin(ang-math.radians(20)))
    p3 = (ex + a*1.9*math.cos(ang+math.radians(150)), ey + a*1.9*math.sin(ang+math.radians(150)))
    d.polygon([(p1[0]*SCALE,p1[1]*SCALE),(p2[0]*SCALE,p2[1]*SCALE),(p3[0]*SCALE,p3[1]*SCALE)], fill=hx(c_main))
    # arrowhead at inner accent end (angle 30)
    ang2 = math.radians(30)
    ex2 = ox + r2*math.cos(ang2); ey2 = oy + r2*math.sin(ang2)
    p1=(ex2 + a*math.cos(ang2+math.radians(80)), ey2 + a*math.sin(ang2+math.radians(80)))
    p2=(ex2 + a*math.cos(ang2-math.radians(20)), ey2 + a*math.sin(ang2-math.radians(20)))
    p3=(ex2 + a*1.9*math.cos(ang2+math.radians(150)), ey2 + a*1.9*math.sin(ang2+math.radians(150)))
    d.polygon([(p1[0]*SCALE,p1[1]*SCALE),(p2[0]*SCALE,p2[1]*SCALE),(p3[0]*SCALE,p3[1]*SCALE)], fill=hx(c_accent))

giro_mark(W//2, int(H*0.205), 250, 46, TEAL, CORAL)

# ---------- WORDMARK ----------
wm = F("BricolageGrotesque-Bold.ttf", 220)
text((W//2, int(H*0.345)), "bigu", wm, hx(CLOUD), anchor="mm", ls=2)
# dot accent over the i could be a coral circle — add a small coral dot
# tagline
tg = F("InstrumentSans-Regular.ttf", 46)
text((W//2, int(H*0.408)), "GIRO DE ESTOQUE DA MODA", tg, hx(TEAL), anchor="mm", ls=14)

# divider
d.line([int(W*0.30)*SCALE, int(H*0.44)*SCALE, int(W*0.70)*SCALE, int(H*0.44)*SCALE], fill=hx(LINE), width=2*SCALE)

# ---------- TAGLINE (PT) ----------
tl = F("InstrumentSerif-Italic.ttf", 78)
text((W//2, int(H*0.475)), "Estoque parado vira caixa.", tl, hx(CLOUD), anchor="mm")
tl2 = F("InstrumentSerif-Italic.ttf", 78)
text((W//2, int(H*0.503)), "Oportunidade vira giro.", tl2, hx(AMBER), anchor="mm")

# ================= PALETTE =================
label = F("DMMono-Regular.ttf", 34)
text((int(W*0.12), int(H*0.565)), "01 — PALETA", label, hx(MUTE), anchor="lm", ls=8)
d.line([int(W*0.12)*SCALE, int(H*0.582)*SCALE, int(W*0.88)*SCALE, int(H*0.582)*SCALE], fill=hx(LINE), width=2*SCALE)

swatches = [
    ("TEAL", TEAL, "#11C5B0", "Primária"),
    ("PETROL", INK, "#0B1F2A", "Base"),
    ("CORAL", CORAL, "#FF6B4A", "Acento"),
    ("AMBER", AMBER, "#FFB23E", "Secundária"),
    ("CLOUD", CLOUD, "#F4F7F6", "Texto"),
]
n = len(swatches)
gx0, gx1 = int(W*0.12), int(W*0.88)
gap = 30
sw = (gx1-gx0 - gap*(n-1)) // n
sy = int(H*0.60)
sh = 320
nm = F("BricolageGrotesque-Bold.ttf", 40)
cd = F("DMMono-Regular.ttf", 30)
rl = F("InstrumentSans-Regular.ttf", 30)
for i,(name,col,hexc,role) in enumerate(swatches):
    x = gx0 + i*(sw+gap)
    rrect([x, sy, x+sw, sy+sh], 22, fill=hx(col), outline=hx(LINE) if col==INK else None, width=2)
    txtcol = hx(INK) if name in ("CLOUD","TEAL","AMBER") else hx(CLOUD)
    text((x+24, sy+sh-90), name, nm, txtcol, anchor="lm")
    text((x+24, sy+sh-46), hexc, cd, txtcol, anchor="lm")
    text((x, sy+sh+44), role.upper(), rl, hx(MUTE), anchor="lm", ls=4)

# ================= TYPOGRAPHY =================
ty = int(H*0.745)
text((int(W*0.12), ty), "02 — TIPOGRAFIA", label, hx(MUTE), anchor="lm", ls=8)
d.line([int(W*0.12)*SCALE, int(ty+18)*SCALE, int(W*0.88)*SCALE, int(ty+18)*SCALE], fill=hx(LINE), width=2*SCALE)

# Display
big = F("BricolageGrotesque-Bold.ttf", 130)
text((int(W*0.12), ty+140), "Aa", big, hx(TEAL), anchor="lm")
meta = F("DMMono-Regular.ttf", 32)
text((int(W*0.24), ty+110), "DISPLAY / TÍTULOS", meta, hx(CLOUD), anchor="lm", ls=4)
text((int(W*0.24), ty+155), "Bricolage Grotesque — Bold", rl, hx(MUTE), anchor="lm")

# Body
big2 = F("InstrumentSans-Regular.ttf", 110)
text((int(W*0.12), ty+330), "Aa", big2, hx(CLOUD), anchor="lm")
text((int(W*0.24), ty+300), "TEXTO / INTERFACE", meta, hx(CLOUD), anchor="lm", ls=4)
text((int(W*0.24), ty+345), "Instrument Sans — Regular", rl, hx(MUTE), anchor="lm")

# Mono
big3 = F("DMMono-Regular.ttf", 96)
text((int(W*0.12), ty+520), "Aa", big3, hx(CORAL), anchor="lm")
text((int(W*0.24), ty+490), "DADOS / NÚMEROS", meta, hx(CLOUD), anchor="lm", ls=4)
text((int(W*0.24), ty+535), "DM Mono — Regular", rl, hx(MUTE), anchor="lm")

# ---------- footer ----------
ft = F("DMMono-Regular.ttf", 30)
text((int(W*0.12), int(H*0.965)), "BIGU — BRAND SHEET", ft, hx(MUTE), anchor="lm", ls=6)
text((int(W*0.88), int(H*0.965)), "v0.1 · 2026", ft, hx(MUTE), anchor="rm", ls=6)

# downscale
out = img.resize((W, H), Image.LANCZOS)
out.save(r"C:\Users\isaia\OneDrive\ISAIAS MACHADO\ax-production\brand\bigu_brand_sheet.png")
print("saved")
