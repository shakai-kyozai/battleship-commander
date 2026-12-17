#!/usr/bin/env python3
# 艦首の白波の連番の絵 data/BOWV.js を作る（動画の素材なしで、泡の模様を計算でかく）
#   python3 tools/bow_gen.py
#  bow ：艦首の白波（横から見た形）。艦首の前に盛り上がって前へくずれる波と、艦首の手前の舷側（左舷）をかけ上がる泡。
#        絵の ax・ay ＝艦首と喫水線の交わる所。左が前（艦首の向き）。
#  side：艦首のうしろ、舷側にそって後ろへ流れる泡の帯（左はしが艦首の白波につながる）。
# どちらも 24こま・12fps でつながってくり返す（泡の模様は「流れの地図」の2枚重ねで動かす）。白い泡＋明るさで決めたすき通り。
# 先生の動画（Firefly など）にかえるときは、同じ形（w・h・cols・n・fps・ax・ay・src）の BOWV を作れば、絵だけが入れかわる。
import os,io,json,base64
import numpy as np
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','BOWV.js')
rng=np.random.default_rng(7)
P=256;N=24;FPS=12;U=72.0  # 模様の大きさ・こま数・1マスの点の数

def fbm_periodic(n,beta=2.2):
    k=np.fft.fftfreq(n)[:,None];l=np.fft.rfftfreq(n)[None,:];r=np.sqrt(k*k+l*l);r[0,0]=1
    spec=(rng.normal(size=r.shape)+1j*rng.normal(size=r.shape))/r**(beta/2);spec[0,0]=0
    a=np.fft.irfft2(spec,s=(n,n));a=(a-a.min())/(a.max()-a.min());return a

def worley_periodic(n,cell):
    # 格子ごとに1つの点（ゆらした点）。近い3×3の点から F1・F2
    g=n//cell;pts=(np.stack(np.meshgrid(np.arange(g),np.arange(g),indexing='xy'),-1)+rng.random((g,g,2)))*cell
    yy,xx=np.mgrid[0:n,0:n].astype(np.float32);cx=(xx//cell).astype(int);cy=(yy//cell).astype(int);d=[]
    for oy in (-1,0,1):
        for ox in (-1,0,1):
            px=pts[(cy+oy)%g,(cx+ox)%g];qx=px[...,0];qy=px[...,1]
            dx=np.abs(xx-qx);dx=np.minimum(dx,n-dx);dy=np.abs(yy-qy);dy=np.minimum(dy,n-dy);d.append(np.sqrt(dx*dx+dy*dy))
    d=np.sort(np.stack(d),axis=0);return d[0],d[1]

def stretch(a,sx):
    # 横にのばした模様（流れの筋）：横の向きにぼかす
    k=int(sx);out=np.zeros_like(a)
    for i in range(-k,k+1):out+=np.roll(a,i,axis=1)*np.exp(-(i/(k*.5+1e-6))**2)
    return (out-out.min())/(out.max()-out.min())

# 泡の模様：細かい泡の輪×むら＋流れの筋
f1,f2=worley_periodic(P,8);bub=np.clip(1-(f2-f1)/2.2,0,1)
g1,g2=worley_periodic(P,16);bub2=np.clip(1-(g2-g1)/3.0,0,1)
nz=fbm_periodic(P);nz2=fbm_periodic(P,1.6);st=stretch(fbm_periodic(P,1.4),10)
patch=np.clip((nz-.35)*2.2,0,1)
FOAM=np.clip(.45*bub*(.5+patch)+.25*bub2+.55*patch+.45*(st-.45),0,1)
DETAIL=nz2

def samp(T,x,y):
    x=np.mod(x,P);y=np.mod(y,P);x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=x-x0;fy=y-y0;x1=(x0+1)%P;y1=(y0+1)%P
    return (T[y0,x0]*(1-fx)+T[y0,x1]*fx)*(1-fy)+(T[y1,x0]*(1-fx)+T[y1,x1]*fx)*fy

def flowed(T,X,Y,vx,vy,ph,sc=1.0):
    # 流れの地図：半こまずれた2枚を三角の重みでまぜる（ph が 0→1 で元にもどる）
    out=0
    for o in (0.0,.5):
        p=(ph+o)%1;w=1-abs(2*p-1)
        out=out+w*samp(T,X*sc-vx*p,Y*sc-vy*p+o*97)
    return out

def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)

def pack(frames,W,H,cols):
    n=len(frames);rows=(n+cols-1)//cols;sheet=np.zeros((rows*H,cols*W,4),np.uint8)
    for j,f in enumerate(frames):
        y,x=(j//cols)*H,(j%cols)*W;sheet[y:y+H,x:x+W]=f
    bb=io.BytesIO();Image.fromarray(sheet,'RGBA').save(bb,'WEBP',quality=72,alpha_quality=70,method=6,exact=False)
    return bb.getvalue(),sheet

def rgba(al,shade):
    al=np.clip(al,0,1);c=np.zeros(al.shape+(4,),np.float32)
    top=np.array([250,253,255],np.float32);low=np.array([170,205,226],np.float32)
    c[...,:3]=top*(1-shade[...,None])+low*shade[...,None];c[...,3]=al*255
    return c.astype(np.uint8)

def drops(img_a,img_s,W,H,parts,ph):
    # しぶきのつぶ：それぞれ決まった周期で飛び上がって落ちる（ph でくり返す）
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    for (x0,y0,vx,vy,r,o) in parts:
        p=(ph+o)%1;x=x0+vx*p;y=y0-vy*p+ (vy*1.15)*p*p
        if y>H-2: continue
        rr=r*(1-.45*p);d=((xx-x)**2+(yy-y)**2)/(rr*rr)
        a=np.clip(1-d,0,1)**1.3*(1-p**2)*.95;img_a[:]=np.maximum(img_a,a)
    return img_a

# ===== 艦首の白波 =====
BW,BH=264,104;AX=BW-int(1.25*U);AY=BH-int(.34*U)
yy,xx=np.mgrid[0:BH,0:BW].astype(np.float32)
u=(AX-xx)/U   # 艦首から前へ（マス）。負は舷側（艦首より後ろ）
h=(AY-yy)/U   # 喫水線から上へ（マス）
fw=np.maximum(u,0);aft=np.maximum(-u,0);bl=ss(-.12,.12,u)
# 前の波：艦首で高く、前へ低くなる（少し先に2つめのこぶ）
Hc=.58*np.exp(-(fw/.5)**1.25)+.10*np.exp(-((fw-.95)/.4)**2)+.06*np.exp(-(fw/2.2)**2)+.03
# 舷側をかけ上がる泡：艦首で高く、後ろへ低く
Hh=.58+.08*np.exp(-((aft-.2)/.18)**2)-.58*(1-np.exp(-(aft/.75)**1.6))+.07*(1-np.exp(-(aft/.75)**1.6))
Hp=Hc*bl+Hh*(1-bl)
edge=ss(.0,.10,Hp-h)  # 上のふち
bot=ss(-.16,-.02,h)    # 下（水の中）はすき通す
# 流れ：前の波は前（左）へ・下へ、舷側の泡は後ろ（右）へ・下へ
bl=ss(-.35,.35,u);vx=-60.0*bl+70.0*(1-bl);vy=26.0*bl+18.0*(1-bl)
part=[]
for i in range(20):
    a=rng.random();part.append((AX-rng.random()*.7*U,AY-(.35+.35*rng.random())*U,-(40+90*a),(30+50*rng.random()),1.0+1.8*rng.random(),rng.random()))
for i in range(9):  # 舷側の手前に上がる細かいしぶき
    part.append((AX+rng.random()*.5*U,AY-(.3+.4*rng.random())*U,(10+40*rng.random()),(18+30*rng.random()),1.1+1.6*rng.random(),rng.random()))
bow=[]
for f in range(N):
    ph=f/N
    fo=flowed(FOAM,xx,yy,vx,vy,ph);de=flowed(DETAIL,xx,yy,vx*.6,vy*.6,ph,1.7)
    crest=ss(.25,0,np.abs(Hp-h-.06))  # ふち近くは白い泡がこい
    dens=np.clip(.35+.75*fo+.25*crest-.15*de,0,1)
    # 艦首のすぐ前・舷側の根もとはまっ白
    core=np.exp(-(u/.35)**2)*ss(-.1,.25,h)*ss(0,.12,Hp-h)
    al=np.clip(edge*bot*(dens*.85)+core*.5,0,1)
    # 上のふちのゆらぎ（泡がちぎれる）
    al*=ss(.15,.5,fo+4*np.maximum(Hp-h,0))
    al=drops(al,None,BW,BH,part,ph)
    # 左右のはしはだんだん消す
    al*=ss(0,26,xx)*ss(BW,BW-8,xx)
    shade=np.clip(ss(.25,-.2,h)*.8+(1-dens)*.4,0,1)
    bow.append(rgba(al,shade))
bsrc,bs=pack(bow,BW,BH,6)

# ===== 舷側にそって流れる泡の帯 =====
SW,SH=320,58;SY=SH-int(.24*U)
yy,xx=np.mgrid[0:SH,0:SW].astype(np.float32)
s=xx/U;h=(SY-yy)/U
Hs=.07+.11*np.exp(-(s/1.1)**1.3)+.03*np.exp(-((s-2.2)/.5)**2)
fade=ss(SW,SW*.35,xx)
side=[]
for f in range(N):
    ph=f/N
    fo=flowed(FOAM,xx*1.0,yy*1.6,95.0,6.0,ph);de=flowed(DETAIL,xx,yy,70.0,4.0,ph,1.5)
    top=Hs+.025*np.sin(s*5.0+ph*6.2832)+.03*(de-.5)
    edge=ss(0,.05,top-h);bot=ss(-.12,-.01,h)
    line=np.exp(-((h-.0)/.045)**2)  # 喫水線のまっ白な線
    dens=np.clip(.25+.85*fo-.2*de,0,1)
    al=np.clip(edge*bot*dens*.85*fade+line*.55*ss(SW,SW*.15,xx),0,1)
    al*=ss(0,6,xx)
    shade=np.clip(ss(.12,-.15,h)*.7+(1-dens)*.35,0,1)
    side.append(rgba(al,shade))
ssrc,sh2=pack(side,SW,SH,4)

out={'bow':{'w':BW,'h':BH,'cols':6,'n':N,'fps':FPS,'ax':AX,'ay':AY,'u':U,'src':'data:image/webp;base64,'+base64.b64encode(bsrc).decode()},
     'side':{'w':SW,'h':SH,'cols':4,'n':N,'fps':FPS,'ax':0,'ay':SY,'u':U,'src':'data:image/webp;base64,'+base64.b64encode(ssrc).decode()}}
open(OUT,'w',encoding='utf-8').write('const BOWV='+json.dumps(out,separators=(',',':'))+';\n')
# 確かめ用の写し（黒い背景にならべた絵）
if os.environ.get('BOWV_PREVIEW'):
    for nm,sh in (('bow',bs),('side',sh2)):
        a=sh[...,3:4].astype(np.float32)/255;bg=np.zeros_like(sh[...,:3],np.float32);bg[:]=(20,70,105)
        Image.fromarray((sh[...,:3]*a+bg*(1-a)).astype(np.uint8)).save(os.environ['BOWV_PREVIEW']+'_'+nm+'.png')
print('bow',len(bsrc),'side',len(ssrc),'bytes',os.path.getsize(OUT))
