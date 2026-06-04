# -*- coding: utf-8 -*-
"""Bigu - 4 logo concepts on light background, clearer/more legible."""
import math
from PIL import Image, ImageDraw, ImageFont

FONTS = r"C:\Users\isaia\AppData\Roaming\Claude\local-agent-mode-sessions\skills-plugin\3ec366f5-2530-4d50-9fa3-2ed47b985ba4\4b15d42a-9020-45dc-9408-fa1afa123084\skills\canvas-design\canvas-fonts"

TEAL="#0FB5A1"; TEAL_D="#0A8C7E"; CORAL="#FF6B4A"; AMBER="#FFB23E"
INK="#0B1F2A"; PAPER="#FFFFFF"; CARD="#F4F7F6"; MUTE="#8C9BA3"; LINE="#E2E8E9"

S=2; W,H=2400,3000
img=Image.new("RGB",(W*S,H*S),PAPER); d=ImageDraw.Draw(img)
def F(n,s): return ImageFont.truetype(f"{FONTS}\\{n}", s*S)
def hx(c): c=c.lstrip("#"); return tuple(int(c[i:i+2],16) for i in (0,2,4))
def T(xy,s,f,fill,a="la",ls=0):
    if ls==0: d.text((xy[0]*S,xy[1]*S),s,font=f,fill=fill,anchor=a); return
    x=xy[0]*S; ws=[d.textlength(ch,font=f) for ch in s]; tot=sum(ws)+ls*S*(len(s)-1)
    if a[0]=="m": x-=tot/2
    for ch,w in zip(s,ws): d.text((x,xy[1]*S),ch,font=f,fill=fill,anchor="l"+a[1]); x+=w+ls*S
def rr(b,r,fill=None,outline=None,width=1):
    d.rounded_rectangle([v*S for v in b],radius=r*S,fill=fill,outline=outline,width=width*S)

# ---- header ----
T((W//2,150),"bigu",F("BricolageGrotesque-Bold.ttf",90),hx(INK),"mm",ls=1)
T((W//2,250),"DIREÇÕES DE LOGO — ESCOLHA UMA",F("DMMono-Regular.ttf",34),hx(MUTE),"mm",ls=10)
d.line([int(W*0.1)*S,310*S,int(W*0.9)*S,310*S],fill=hx(LINE),width=2*S)

# grid 2x2 cards
cw,ch=int(W*0.40),620
gx=[int(W*0.07),int(W*0.53)]
gy=[400,1080]

def card(ix,iy,title,sub):
    x,y=gx[ix],gy[iy]
    rr([x,y,x+cw,y+ch],28,fill=hx(CARD))
    T((x+40,y+ch-110),title,F("BricolageGrotesque-Bold.ttf",44),hx(INK),"lm")
    T((x+40,y+ch-58),sub,F("InstrumentSans-Regular.ttf",30),hx(MUTE),"lm")
    return x+cw//2, y+ (ch-130)//2 + 30   # center for the mark

# ---------- Concept A: clean ring + arrow (giro) ----------
cx,cy=card(0,0,"A · Giro Ring","anel de circulação")
R=130
d.arc([(cx-R)*S,(cy-R)*S,(cx+R)*S,(cy+R)*S],start=310,end=210,fill=hx(TEAL),width=34*S)
ang=math.radians(310); ex,ey=cx+R*math.cos(ang),cy+R*math.sin(ang); a=46
p=[(ex+a*math.cos(ang+math.radians(75)),ey+a*math.sin(ang+math.radians(75))),
   (ex+a*math.cos(ang-math.radians(25)),ey+a*math.sin(ang-math.radians(25))),
   (ex+a*1.7*math.cos(ang+math.radians(155)),ey+a*1.7*math.sin(ang+math.radians(155)))]
d.polygon([(q[0]*S,q[1]*S) for q in p],fill=hx(TEAL))
d.ellipse([(cx-42)*S,(cy-42)*S,(cx+42)*S,(cy+42)*S],fill=hx(CORAL))

# ---------- Concept B: 'b' monogram in rounded square (app icon) ----------
cx,cy=card(1,0,"B · Monograma","app icon 'b'")
sq=150
rr([cx-sq,cy-sq,cx+sq,cy+sq],52,fill=hx(TEAL))
T((cx,cy+8),"b",F("BricolageGrotesque-Bold.ttf",230),hx(PAPER),"mm")
# little coral dot/arrow accent
d.ellipse([(cx+58)*S,(cy-118)*S,(cx+108)*S,(cy-68)*S],fill=hx(CORAL))

# ---------- Concept C: two arrows forming exchange/cycle ----------
cx,cy=card(0,1,"C · Troca","duas setas / ciclo")
R=120
# top arc teal
d.arc([(cx-R)*S,(cy-R)*S,(cx+R)*S,(cy+R)*S],start=180,end=360,fill=hx(TEAL),width=30*S)
# bottom arc coral
d.arc([(cx-R)*S,(cy-R)*S,(cx+R)*S,(cy+R)*S],start=0,end=180,fill=hx(CORAL),width=30*S)
# arrowheads
for ang0,col in [(0,hx(TEAL)),(180,hx(CORAL))]:
    ang=math.radians(ang0); ex,ey=cx+R*math.cos(ang),cy+R*math.sin(ang); a=40
    p=[(ex+a*math.cos(ang+math.radians(90)),ey+a*math.sin(ang+math.radians(90))),
       (ex+a*math.cos(ang-math.radians(10)),ey+a*math.sin(ang-math.radians(10))),
       (ex+a*1.6*math.cos(ang+math.radians(170)),ey+a*1.6*math.sin(ang+math.radians(170)))]
    d.polygon([(q[0]*S,q[1]*S) for q in p],fill=col)

# ---------- Concept D: wordmark-forward, dot on i as giro ----------
cx,cy=card(1,1,"D · Wordmark","tipográfico + ponto giro")
T((cx,cy+10),"bigu",F("BricolageGrotesque-Bold.ttf",150),hx(INK),"mm",ls=2)
# replace dot over 'i' region with coral ring — approximate position
T((cx-2,cy-92),"·",F("BricolageGrotesque-Bold.ttf",150),hx(CORAL),"mm")

# ---------- footer: lockup preview both bg ----------
fy=1800
T((int(W*0.07),fy),"APLICAÇÃO",F("DMMono-Regular.ttf",32),hx(MUTE),"lm",ls=8)
d.line([int(W*0.07)*S,(fy+30)*S,int(W*0.93)*S,(fy+30)*S],fill=hx(LINE),width=2*S)

# light lockup
ly=fy+90
rr([int(W*0.07),ly,int(W*0.48),ly+360],24,fill=hx(PAPER),outline=hx(LINE),width=2)
mx,my=int(W*0.155),ly+150; R=70
d.arc([(mx-R)*S,(my-R)*S,(mx+R)*S,(my+R)*S],start=310,end=210,fill=hx(TEAL),width=20*S)
d.ellipse([(mx-22)*S,(my-22)*S,(mx+22)*S,(my+22)*S],fill=hx(CORAL))
T((mx+120,my-6),"bigu",F("BricolageGrotesque-Bold.ttf",90),hx(INK),"lm")
T((int(W*0.10),ly+300),"fundo claro",F("InstrumentSans-Regular.ttf",30),hx(MUTE),"lm")

# dark lockup
rr([int(W*0.52),ly,int(W*0.93),ly+360],24,fill=hx(INK))
mx=int(W*0.605)
d.arc([(mx-R)*S,(my-R)*S,(mx+R)*S,(my+R)*S],start=310,end=210,fill=hx(TEAL),width=20*S)
d.ellipse([(mx-22)*S,(my-22)*S,(mx+22)*S,(my+22)*S],fill=hx(CORAL))
T((mx+120,my-6),"bigu",F("BricolageGrotesque-Bold.ttf",90),hx(PAPER),"lm")
T((int(W*0.55),ly+300),"fundo escuro",F("InstrumentSans-Regular.ttf",30),hx(MUTE),"lm")

T((W//2,2880),"BIGU · CONCEITOS DE LOGO · v0.2",F("DMMono-Regular.ttf",28),hx(MUTE),"mm",ls=6)

img.resize((W,H),Image.LANCZOS).save(r"C:\Users\isaia\OneDrive\ISAIAS MACHADO\ax-production\brand\bigu_concepts.png")
print("ok")
