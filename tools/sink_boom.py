#!/usr/bin/env python3
# 先生の「敵艦が爆発・轟沈する」動画2本（黒い背景・1280×720・8秒・24fps）から、照準器の轟沈の爆発の連番 data/SINKBOOM.js を作る（元の動画はリポジトリに入れない）
#   python3 tools/sink_boom.py a=動画1 b=動画2
# a＝動画1：水面の火の玉 → きのこ雲 → 黒い煙、水面に広がる白い輪（x 80〜1200・y 40〜540。下の水面の照り返しは下のふちで消す）
# e＝動画2の奥の爆発（x 240〜1040・y 100〜425。こま 0〜95 だけ使う＝火が弱まって船の形が見えてくる前まで。下のふちで甲板の残がいを消す）
# w＝動画2の手前の水面の波動（白い泡だけ：いちばん小さいチャンネルで、爆発の橙の照り返しをぬく）（x 0〜1280・y 405〜720。こま 24〜167。爆発から広がってこちらへ来る波の輪）
# 1回だけ流す（ループしない）。明るさで黒をぬき、はじめの光のにじみは外側の明るさを引いてぬく。
# ふちは「うすい所から先に」消し、ゆらぐ丸いふちにして四角く見せない。
import sys,os,io,json,base64,subprocess
import numpy as np
from PIL import Image,ImageFilter
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','SINKBOOM.js')
# hy＝水平線（爆発の根もと）の高さ（絵の上からの割合）
CFG={'a':dict(v='a',crop=(80,40,1120,500),W=224,H=100,fr=(0,192,4),fps=6,top=.12,bot=.16,sd=.12,th=8,k=40,bg=1.6,gl=12,hy=.8),
     'e':dict(v='b',crop=(240,100,800,325),W=192,H=78,fr=(0,96,3),fps=8,top=.25,bot=.22,sd=.2,th=10,k=50,bg=1.4,hy=.96),
     'w':dict(v='b',crop=(0,405,1280,315),W=256,H=63,fr=(24,168,3),fps=8,top=.3,bot=.18,sd=.14,th=12,k=60,bg=0,hy=0,white=1)}
COLS=8
ss=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1))
def make(path,c):
    x,y,w,h=c['crop'];W,H=c['W'],c['H']
    raw=subprocess.run(['ffmpeg','-v','error','-i',path,'-vf','crop=%d:%d:%d:%d,scale=%d:%d:flags=lanczos'%(w,h,x,y,W,H),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
    F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.float32)
    yy=np.linspace(0,1,H)[:,None];xx=np.linspace(0,1,W)[None,:];rng=np.random.default_rng(5);PH=rng.uniform(0,6.283,8);T=2*np.pi
    def edge(u):
        nz=lambda v,a,b:.5+.3*np.sin(T*(1.7*v+.6*u)+PH[a])+.2*np.sin(T*(3.3*v+.3*u)+PH[b])
        mL=c['sd']*(.6+.8*nz(yy,0,1));mR=c['sd']*(.6+.8*nz(yy,2,3))
        tp=c['top']*(.6+.8*nz(xx,4,5));bt=c['bot']*(.7+.6*nz(xx,6,7))
        return np.clip(ss(yy/tp)*ss((1-yy)/bt)*ss(np.minimum(xx/mL,(1-xx)/mR)),0,1)
    # 光のにじみ＝爆発の柱の左右の空の明るさ（上半分の x 15〜30%・70〜85%）
    ring=(yy<.5)&(((xx>.15)&(xx<.3))|((xx>.7)&(xx<.85)));ring=np.broadcast_to(ring,(H,W))
    idx=list(range(*c['fr']));n=len(idx);rows=(n+COLS-1)//COLS
    sheet=np.zeros((rows*H,COLS*W,4),np.uint8)
    for j,i in enumerate(idx):
        f=F[min(i,len(F)-1)];m=f.min(2) if c.get('white') else f.max(2);e=edge(j/n)
        bg=np.percentile(m[ring],60)*c['bg']
        if c.get('white'):# 橙の照り返し（青が少ない）をぬき、白い泡だけ残す
            m=m*np.clip((f[...,2]/np.maximum(f[...,0],1)-.5)/.3,0,1)*np.clip((215-f.max(2))/40,0,1)
        elif j<c.get('gl',0):# はじめの光のにじみ（なめらかな明るさ）を、強い火の玉の外だけ引く
            gb=np.asarray(Image.fromarray(np.clip(m,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(W/25)),np.float32)
            m=np.where(m<150,np.maximum(0,m-.85*gb*(1-j/c['gl'])*np.clip((150-m)/60,0,1)),m)
        a0=np.clip((m-bg-c['th'])/c['k'],0,1)**.6
        col=np.where((a0>0)[...,None],np.clip(f/np.maximum(a0,.55)[...,None],0,255),0)
        if c.get('white'):col=np.clip(150+col.mean(2,keepdims=True)*.6+(col-col.mean(2,keepdims=True))*.3,0,255)*np.ones((1,1,3))# 泡は白っぽく
        ab=np.asarray(Image.fromarray((a0*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)),np.float32)/255
        a1=np.maximum(a0,np.clip(ab*1.15,0,1))
        a=np.clip((a1-(1-e))/np.maximum(e,1e-3),0,1)*ss(e/.3)
        yv,xv=(j//COLS)*H,(j%COLS)*W
        sheet[yv:yv+H,xv:xv+W,:3]=col.astype(np.uint8);sheet[yv:yv+H,xv:xv+W,3]=(a*255).astype(np.uint8)
    bb=io.BytesIO();Image.fromarray(sheet,'RGBA').save(bb,'WEBP',quality=68,alpha_quality=70,method=6,exact=False)
    if os.environ.get('PREVIEW'):Image.fromarray(sheet,'RGBA').save(os.environ['PREVIEW']+c['v']+str(W)+'.png')
    return {'w':W,'h':H,'cols':COLS,'n':n,'fps':c['fps'],'hy':c['hy'],'src':'data:image/webp;base64,'+base64.b64encode(bb.getvalue()).decode()}
V={}
for a in sys.argv[1:]:
    k,p=a.split('=',1);V[k]=p
D={k:make(V[c['v']],c) for k,c in CFG.items() if c['v'] in V}
open(OUT,'w',encoding='utf-8').write('const SINKBOOM='+json.dumps(D,separators=(',',':'))+';\n')
print({k:(v['n'],v['w'],v['h']) for k,v in D.items()},os.path.getsize(OUT))
