#!/usr/bin/env python3
# 先生の「遠くで燃える船の炎と煙」の動画2本（黒い背景・1280×720・8秒。燃えている船が写っている）から、
# 船の構造物を外して炎と煙だけを切り出し、照準器の遠くの燃える敵艦に重ねる連番 data/FIREFAR.js にする（元の動画はリポジトリに入れない）
#   python3 tools/fire_far.py a=動画1 b=動画2
# a＝まっすぐ立ちのぼる炎と煙の柱（x 440〜800・y 0〜388：甲板より上。下のクレーンの柱・腕は下のふちの消え方の中に入る）
# b＝横へ流れる炎と煙（x 350〜1000・y 90〜475：左の艦橋より右、甲板より上）
# どちらも下のふち（甲板・クレーンの腕）は高さの 18% をかけて、上と左右もゆらぐ丸いふちで「うすい所から先に」消す（四角く見せない）。
# ループ：こま 24〜167 に、こま 168〜191 をはじめの24こまへ重ねて消す。2こまごと72こま・12fps。
import sys,os,io,json,base64,subprocess
import numpy as np
from PIL import Image,ImageFilter
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','FIREFAR.js')
CFG={'a':dict(crop=(440,0,360,388),W=96,H=104,bot=.22,top=.2,sd=.3),
     'b':dict(crop=(350,90,650,385),W=150,H=88,bot=.2,top=.3,sd=.16)}
B0,L,X,ST,COLS,FPS=24,144,24,2,8,12
ss=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1))
def make(path,c):
    x,y,w,h=c['crop'];W,H=c['W'],c['H']
    raw=subprocess.run(['ffmpeg','-v','error','-i',path,'-vf','crop=%d:%d:%d:%d,scale=%d:%d:flags=lanczos'%(w,h,x,y,W,H),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
    F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.float32)
    loop=[F[B0+i]*(i/X)+F[B0+i+L]*(1-i/X) if i<X else F[B0+i] for i in range(L)]
    yy=np.linspace(0,1,H)[:,None];xx=np.linspace(0,1,W)[None,:];rng=np.random.default_rng(3);PH=rng.uniform(0,6.283,8);T=2*np.pi
    def edge(u):
        nz=lambda v,a,b:.5+.3*np.sin(T*(1.7*v+2*u)+PH[a])+.2*np.sin(T*(3.3*v+u)+PH[b])
        mL=c['sd']*(.6+.8*nz(yy,0,1));mR=c['sd']*(.6+.8*nz(yy,2,3))
        tp=c['top']*(.6+.8*nz(xx,4,5));bt=c['bot']*(.7+.6*nz(xx,6,7))
        return np.clip(ss(yy/tp)*ss((1-yy)/bt)*ss(np.minimum(xx/mL,(1-xx)/mR)),0,1)
    idx=list(range(0,L,ST));n=len(idx);rows=(n+COLS-1)//COLS
    sheet=np.zeros((rows*H,COLS*W,4),np.uint8)
    for j,i in enumerate(idx):
        f=loop[i];m=f.max(2);e=edge(i/L)
        a0=np.clip((m-15)/32.0,0,1)**.6
        # 色は少しだけ明るくもどす（黒い煙は昼の空の上でも黒く見えるよう、暗いまま）
        col=np.where((m>15)[...,None],np.clip(f/np.maximum(a0,.55)[...,None],0,255),0)
        ab=np.asarray(Image.fromarray((a0*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)),np.float32)/255
        a1=np.maximum(a0,np.clip(ab*1.25,0,1))
        a=np.clip((a1-(1-e))/np.maximum(e,1e-3),0,1)*ss(e/.3)
        yv,xv=(j//COLS)*H,(j%COLS)*W
        sheet[yv:yv+H,xv:xv+W,:3]=col.astype(np.uint8);sheet[yv:yv+H,xv:xv+W,3]=(a*255).astype(np.uint8)
    bb=io.BytesIO();Image.fromarray(sheet,'RGBA').save(bb,'WEBP',quality=70,alpha_quality=70,method=6,exact=False)
    return {'w':W,'h':H,'cols':COLS,'n':n,'fps':FPS,'src':'data:image/webp;base64,'+base64.b64encode(bb.getvalue()).decode()}
D={}
for a in sys.argv[1:]:
    k,p=a.split('=',1);D[k]=make(p,CFG[k])
open(OUT,'w',encoding='utf-8').write('const FIREFAR='+json.dumps(D,separators=(',',':'))+';\n')
print({k:(v['n'],v['w'],v['h']) for k,v in D.items()},os.path.getsize(OUT))
