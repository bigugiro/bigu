# -*- coding: utf-8 -*-
"""Bigu - Final brand kit. Giro Ring + Neon Reef palette."""
import math
from PIL import Image, ImageDraw, ImageFont

FONTS=r"C:\Users\isaia\AppData\Roaming\Claude\local-agent-mode-sessions\skills-plugin\3ec366f5-2530-4d50-9fa3-2ed47b985ba4\4b15d42a-9020-45dc-9408-fa1afa123084\skills\canvas-design\canvas-fonts"
# Neon Reef
TEAL="#00E0C7"; MAG="#FF2D78"; VIO="#7C5CFF"; INK="#0B1020"; INK2="#141A2E"
PAPER="#FFFFFF"; CARD="#0F1426"; MUTE="#6E7693"; LINE="#222A42"; CLOUD="#EAEDF5"

S=2; W,H=2400,3300
img=Image.new("RGB",(W*S,H*S),INK); d=ImageDraw.Draw(img)
def F(n,s): return ImageFont.truetype(f"{FONTS}\\{n}",s*S)
def hx(c): c=c.lstrip("#"); return tuple(int(c[i:i+2],16) for i in (0,2,4))
def T(xy,s,f,fill,a="la",ls=0):
    if ls==0: d.text((xy[0]*S,xy[1]*S),s,font=f,fill=fill,anchor=a); return
    x=xy[0]*S; ws=[d.textlength(ch,font=f) for ch in s]; tot=sum(ws)+ls*S*(len(s)-1)
    if a[0]=="m": x-=tot/2
    for ch,w in zip(s,ws): d.text((x,xy[1]*S),ch,font=f,fill=fill,anchor="l"+a[1]); x+=w+ls*S
def rr(b,r,fill=None,outline=None,width=1):
    d.rounded_rectangle([v*S for v in b],radius=r*S,fill=fill,outline=outline,width=width*S)

def giro(cx,cy,R,thick,c_main,c_dot,gap=(310,210)):
    d.arc([(cx-R)*S,(cy-R)*S,(cx+R)*S,(cy+R)*S],start=gap[0],end=gap[1],fill=hx(c_main),width=thick*S)
    ang=math.radians(gap[0]); ex,ey=cx+R*math.cos(ang),cy+R*math.sin(ang); a=thick*1.4
    p=[(ex+a*math.cos(ang+math.radians(78)),ey+a*math.sin(ang+math.radians(78))),
       (ex+a*math.cos(ang-math.radians(22)),ey+a*math.sin(ang-math.radians(22))),
       (ex+a*1.7*math.cos(ang+math.radians(152)),ey+a*1.7*math.sin(ang+math.radians(152)))]
    d.polygon([(q[0]*S,q[1]*S) for q in p],fill=hx(c_main))
    dr=thick*0.95
    d.ellipse([(cx-dr)*S,(cy-dr)*S,(cx+dr)*S,(cy+dr)*S],fill=hx(c_dot))

# faint orbital bg
cx0,cy0=W*S//2,int(H*0.22)*S
for r in range(150,1300,90):
    d.ellipse([cx0-r,cy0-r,cx0+r,cy0+r],outline=hx(LINE),width=1*S)

# HERO
giro(W//2-300,int(H*0.20),190,46,TEAL,MAG)
T((W//2+30,int(H*0.20)-90),"bigu",F("BricolageGrotesque-Bold.ttf",230),hx(CLOUD),"lm",ls=1)
T((W//2,int(H*0.295)),"GIRO DE ESTOQUE DA MODA",F("InstrumentSans-Regular.ttf",44),hx(TEAL),"mm",ls=14)
T((W//2,int(H*0.345)),"Estoque parado vira caixa. Oportunidade vira giro.",
  F("InstrumentSerif-Italic.ttf",62),hx(CLOUD),"mm")

d.line([int(W*0.1)*S,int(H*0.385)*S,int(W*0.9)*S,int(H*0.385)*S],fill=hx(LINE),width=2*S)

# ---- LOGO VARIATIONS row ----
T((int(W*0.1),int(H*0.405)),"01 — LOGO",F("DMMono-Regular.ttf",34),hx(MUTE),"lm",ls=8)
vy=int(H*0.43); vh=260
# horizontal on dark
rr([int(W*0.1),vy,int(W*0.37),vy+vh],22,fill=hx(INK2))
giro(int(W*0.155),vy+vh//2,58,16,TEAL,MAG)
T((int(W*0.205),vy+vh//2),"bigu",F("BricolageGrotesque-Bold.ttf",70),hx(CLOUD),"lm")
# horizontal on light
rr([int(W*0.385),vy,int(W*0.655),vy+vh],22,fill=hx(PAPER))
giro(int(W*0.44),vy+vh//2,58,16,TEAL,MAG)
T((int(W*0.49),vy+vh//2),"bigu",F("BricolageGrotesque-Bold.ttf",70),hx(INK),"lm")
# app icon
rr([int(W*0.67),vy,int(W*0.67)+vh,vy+vh],56,fill=hx(INK))
giro(int(W*0.67)+vh//2,vy+vh//2,62,17,TEAL,MAG)
T((int(W*0.79),vy+vh+44),"APP ICON",F("DMMono-Regular.ttf",26),hx(MUTE),"mm",ls=4)

# ---- PALETTE ----
py=int(H*0.555)
T((int(W*0.1),py),"02 — PALETA · NEON REEF",F("DMMono-Regular.ttf",34),hx(MUTE),"lm",ls=8)
d.line([int(W*0.1)*S,(py+30)*S,int(W*0.9)*S,(py+30)*S],fill=hx(LINE),width=2*S)
sw=[("TEAL","#00E0C7","Primária"),("MAGENTA","#FF2D78","Acento"),
    ("VIOLET","#7C5CFF","Apoio"),("INK","#0B1020","Base"),("CLOUD","#EAEDF5","Texto")]
gx0,gx1=int(W*0.1),int(W*0.9); gap=28; n=len(sw); cw=(gx1-gx0-gap*(n-1))//n
sy=py+70; sh=300
for i,(nm,hexc,role) in enumerate(sw):
    x=gx0+i*(cw+gap)
    rr([x,sy,x+cw,sy+sh],20,fill=hx(hexc),outline=hx(LINE) if hexc=="#0B1020" else None,width=2)
    tc=hx(INK) if nm in("TEAL","CLOUD") else hx(PAPER)
    T((x+22,sy+sh-86),nm,F("BricolageGrotesque-Bold.ttf",38),tc,"lm")
    T((x+22,sy+sh-42),hexc,F("DMMono-Regular.ttf",28),tc,"lm")
    T((x,sy+sh+40),role.upper(),F("InstrumentSans-Regular.ttf",28),hx(MUTE),"lm",ls=3)

# ---- TYPOGRAPHY ----
ty=int(H*0.755)
T((int(W*0.1),ty),"03 — TIPOGRAFIA",F("DMMono-Regular.ttf",34),hx(MUTE),"lm",ls=8)
d.line([int(W*0.1)*S,(ty+30)*S,int(W*0.9)*S,(ty+30)*S],fill=hx(LINE),width=2*S)
rows=[("BricolageGrotesque-Bold.ttf",118,TEAL,"DISPLAY / TÍTULOS","Bricolage Grotesque — Bold"),
      ("InstrumentSans-Regular.ttf",104,CLOUD,"TEXTO / INTERFACE","Instrument Sans — Regular"),
      ("DMMono-Regular.ttf",90,MAG,"DADOS / NÚMEROS","DM Mono — Regular")]
for i,(fn,fs,col,lab,sub) in enumerate(rows):
    yy=ty+120+i*180
    T((int(W*0.1),yy),"Aa",F(fn,fs),hx(col),"lm")
    T((int(W*0.26),yy-28),lab,F("DMMono-Regular.ttf",32),hx(CLOUD),"lm",ls=4)
    T((int(W*0.26),yy+22),sub,F("InstrumentSans-Regular.ttf",30),hx(MUTE),"lm")

T((int(W*0.1),int(H*0.975)),"BIGU · BRAND KIT · NEON REEF · v1.0",F("DMMono-Regular.ttf",28),hx(MUTE),"lm",ls=5)
T((int(W*0.9),int(H*0.975)),"2026",F("DMMono-Regular.ttf",28),hx(MUTE),"rm",ls=5)

img.resize((W,H),Image.LANCZOS).save(r"C:\Users\isaia\OneDrive\ISAIAS MACHADO\ax-production\brand\bigu_brandkit.png")
print("ok")
