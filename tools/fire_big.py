#!/usr/bin/env python3
# 先生の「大きな炎と黒煙の柱」の動画（縦 720×1280・8秒・黒い背景）を、外に見える大きな火災の連番 data/FIREBIG.js にする（元の動画はリポジトリに入れない）
#   python3 tools/fire_big.py 動画.mp4
# ループ：始めと終わりがつながらないので、こま 24〜167 の 144こまに、こま 168〜191 をはじめの24こまへ重ねて消していく（クロスフェード）。2こまごとに72こま・12fps（6秒）。
# ふち（先生の注文「四角く切り取ったように見せない」）：煙は上のふちで、炎は左右のふちで切れている。
#   ふちに近いほど「うすい所から先に消える」ようにする（すき通り具合から、ふちまでの近さの分を引く）。かたまりの形のまま消えるので、まっすぐな線が出ない。
#   上は高さの45%、左右は幅の22%前後、下は4%をかけて消す。角は丸くなる（上下左右の消え方をかけ合わせる）。
#   煙の中の暗いくぼみで穴があかないよう、すき通り具合を少しぼかしてかたまりにしてから消す。
import sys,os,io,json,base64,subprocess
import numpy as np
from PIL import ImageFilter
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','FIREBIG.js')
W,H,COLS,FPS,B0,L,X,ST=90,160,8,12,24,144,24,2
raw=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vf','scale=%d:%d:flags=lanczos'%(W,H),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.float32)
loop=[F[B0+i]*(i/X)+F[B0+i+L]*(1-i/X) if i<X else F[B0+i] for i in range(L)]
idx=list(range(0,L,ST));n=len(idx);rows=(n+COLS-1)//COLS
yy=np.linspace(0,1,H)[:,None];xx=np.linspace(0,1,W)[None,:]
ss=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1))
rng=np.random.default_rng(7);PH=rng.uniform(0,6.283,12)
def edgeAt(u):  # u＝ループの中の時刻 0〜1。ふちの線をゆらがせ、煙といっしょに上へ流す（ループの1周で整数回まわるのでつなぎ目なし）
    T=2*np.pi
    nz=lambda y,a,b,c:.5+.25*np.sin(T*(1.6*y+2*u)+PH[a])+.15*np.sin(T*(3.1*y+3*u)+PH[b])+.1*np.sin(T*(5.3*y+1*u)+PH[c])
    mL=.1+.2*nz(yy,0,1,2)*(1-.4*yy);mR=.1+.2*nz(yy,3,4,5)*(1-.4*yy)   # 左右のふちから消す幅（上ほど広く＝柱が細くなる）
    xL=xx/mL;xR=(1-xx)/mR
    cx=np.abs(xx-.5)*2;tp=.2+.3*cx**2+.18*(.5+.25*np.sin(T*(1.3*xx+u)+PH[6])+.25*np.sin(T*(2.7*xx+2*u)+PH[7]))  # 上から消す高さ（横の位置でゆらぐ。左右ほど深く＝丸い頭）。下の角も丸く消す
    return np.clip(ss(yy/tp)*ss((1-yy)/(.04+.16*cx**3))*ss(np.minimum(xL,xR)),0,1)
sheet=np.zeros((rows*H,COLS*W,4),np.uint8)
for j,i in enumerate(idx):
    f=loop[i];m=f.max(2);e=edgeAt(i/L)
    a0=np.clip((m-4)/26.0,0,1)**.7               # 黒い煙は背景よりわずかに明るいだけなので強めに
    col=np.where((m>4)[...,None],np.clip(f/np.maximum(a0,1e-3)[...,None],0,255),0)
    # 煙の中の暗いくぼみで穴があかないよう、すき通り具合を少しぼかして「かたまり」にする（元の値と大きい方）
    ab=np.asarray(Image.fromarray((a0*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2)),np.float32)/255
    a1=np.maximum(a0,np.clip(ab*1.35,0,1))
    a=np.clip((a1-(1-e))/np.maximum(e,1e-3),0,1)*ss(e/.3)  # うすい所から先に消え、ふちに向かってやわらかく0へ
    y,x=(j//COLS)*H,(j%COLS)*W
    sheet[y:y+H,x:x+W,:3]=col.astype(np.uint8);sheet[y:y+H,x:x+W,3]=(a*255).astype(np.uint8)
bb=io.BytesIO();Image.fromarray(sheet,'RGBA').save(bb,'WEBP',quality=70,alpha_quality=70,method=6,exact=False)
D={'w':W,'h':H,'cols':COLS,'n':n,'fps':FPS,'src':'data:image/webp;base64,'+base64.b64encode(bb.getvalue()).decode()}
open(OUT,'w',encoding='utf-8').write('const FIREBIG='+json.dumps(D,separators=(',',':'))+';\n')
print('frames',n,'sheet',sheet.shape,'bytes',os.path.getsize(OUT))
