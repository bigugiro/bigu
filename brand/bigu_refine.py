# -*- coding: utf-8 -*-
"""Bigu - Concept A (Giro Ring) refined + vibrant palette options."""
import math
from PIL import Image, ImageDraw, ImageFont

FONTS=r"C:\Users\isaia\AppData\Roaming\Claude\local-agent-mode-sessions\skills-plugin\3ec366f5-2530-4d50-9fa3-2ed47b985ba4\4b15d42a-9020-45dc-9408-fa1afa123084\skills\canvas-design\canvas-fonts"
INK="#0B1020"; PAPER="#FFFFFF"; CARD="#F5F6FA"; MUTE="#8A90A6"; LINE="#E6E8F0"

S=2; W,H=2400,3000
img=Image.new("RGB",(W*S,H*S),PAPER); d=ImageDraw.Draw(img)
def F(n,s): return ImageFont.truetype(f"{FONTS}\\{n}",s*S)
def hx(c): c=c.lstrip("#"); return tuple(int(c[i:i+2],16) for i in (0,2,4))
def T(xy,s,f,fill,a="la",ls=0):
    if ls==0: d.text((xy[0]*S,xy[1]*S),s,font=f,fill=fill,anchor=a); return
    x=xy[0]*S; ws=[d.textlength(ch,font=f) for ch in s]; tot=sum(ws)+ls*S*(len(s)-1)
    if a[0]=="m": x-=tot/2
    for ch,w in zip(s,ws): d.text((x,xy[1]*S),ch,font=f,fill=fill,anchor="l"+a[1]); x+=w+ls*S
def rr(b,r,fill=None,outline=None,width=1):
    d.rounded_rectangle([v*S for v in b],radius=r*S,fill=fill,outline=outline,width=width*S)

def giro(cx,cy,R,thick,c_main,c_dot,gap=(310,210),ah=1.4):
    d.arc([(cx-R)*S,(cy-R)*S,(cx+R)*S,(cy+R)*S],start=gap[0],end=gap[1],fill=hx(c_main),width=thick*S)
    ang=math.radians(gap[0]); ex,ey=cx+R*math.cos(ang),cy+R*math.sin(ang); a=thick*ah
    p=[(ex+a*math.cos(ang+math.radians(78)),ey+a*math.sin(ang+math.radians(78))),
       (ex+a*math.cos(ang-math.radians(22)),ey+a*math.sin(ang-math.radians(22))),
       (ex+a*1.7*math.cos(ang+math.radians(152)),ey+a*1.7*math.sin(ang+math.radians(152)))]
    d.polygon([(q[0]*S,q[1]*S) for q in p],fill=hx(c_main))
    dr=thick*0.95
    d.ellipse([(cx-dr)*S,(cy-dr)*S,(cx+dr)*S,(cy+dr)*S],fill=hx(c_dot))

# header
T((W//2,140),"GIRO RING — REFINO",F("DMMono-Regular.ttf",34),hx(MUTE),"mm",ls=10)
d.line([int(W*0.1)*S,200*S,int(W*0.9)*S,200*S],fill=hx(LINE),width=2*S)

# HERO lockup (option 1 vibrant: electric teal + magenta)
V1_M="#00E0C7"; V1_D="#FF2D78"
giro(int(W*0.32),520,160,42,V1_M,V1_D)
T((int(W*0.46),500),"bigu",F("BricolageGrotesque-Bold.ttf",170),hx(INK),"lm",ls=1)
T((int(W*0.465),610),"GIRO DE ESTOQUE DA MODA",F("InstrumentSans-Regular.ttf",36),hx(V1_M),"lm",ls=8)

d.line([int(W*0.1)*S,820*S,int(W*0.9)*S,820*S],fill=hx(LINE),width=2*S)
T((int(W*0.1),890),"ESCOLHA A PALETA VIBRANTE",F("DMMono-Regular.ttf",32),hx(MUTE),"lm",ls=8)

# 3 palette options as cards
opts=[
 ("V1 · Neon Reef", "#00E0C7", "#FF2D78", "#0B1020", ["#00E0C7","#FF2D78","#7C5CFF","#0B1020"]),
 ("V2 · Electric Sunset","#12D9A0","#FF5C2B","#FFC400", ["#12D9A0","#FF5C2B","#FFC400","#101426"]),
 ("V3 · Violet Pulse","#6C4CFF","#FF3DA6","#19E3C2", ["#6C4CFF","#FF3DA6","#19E3C2","#0E0B1F"]),
]
cy0=980; chh=580
for i,(name,main,dot,extra,pal) in enumerate([(o[0],o[1],o[2],o[3],o[4]) for o in opts]):
    y=cy0+i*(chh+40)
    rr([int(W*0.1),y,int(W*0.9),y+chh],26,fill=hx(CARD))
    # logo on this palette, on dark chip
    rr([int(W*0.13),y+50,int(W*0.40),y+chh-50],20,fill=hx(pal[3]))
    giro(int(W*0.205),y+chh//2-20,95,26,main,dot)
    T((int(W*0.205),y+chh-110),"bigu",F("BricolageGrotesque-Bold.ttf",70),hx(PAPER),"mm")
    # name + swatches
    T((int(W*0.44),y+90),name,F("BricolageGrotesque-Bold.ttf",54),hx(INK),"lm")
    sx=int(W*0.44); sw=150; sgap=24; sy=y+200
    roles=["Primária","Acento","Apoio","Base"]
    for j,c in enumerate(pal):
        x=sx+j*(sw+sgap)
        rr([x,sy,x+sw,sy+150],16,fill=hx(c),outline=hx(LINE) if c.upper() in("#0B1020","#101426","#0E0B1F") else None,width=2)
        T((x,sy+185),c.upper(),F("DMMono-Regular.ttf",24),hx(INK),"lm")
        T((x,sy+220),roles[j],F("InstrumentSans-Regular.ttf",24),hx(MUTE),"lm")

T((W//2,2900),"BIGU · GIRO RING · PALETAS VIBRANTES · v0.3",F("DMMono-Regular.ttf",26),hx(MUTE),"mm",ls=6)
img.resize((W,H),Image.LANCZOS).save(r"C:\Users\isaia\OneDrive\ISAIAS MACHADO\ax-production\brand\bigu_refine.png")
print("ok")
