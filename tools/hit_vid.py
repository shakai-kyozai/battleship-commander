#!/usr/bin/env python3
# 先生の「艦内の区画で砲弾がさく裂する」動画2本を、連番の絵 data/HITV.js にする（元の動画はリポジトリに入れない）
#   python3 tools/hit_vid.py 1本目.mp4 2本目.mp4 [3本目.mp4]
# 3本目（r3、先生 2026-12-17「やっぱ最初の爆発も」）：先に送られた「艦内の部屋で砲弾がさく裂する（火の玉と破片）」4秒。
#   中心 642,364 の空中で火の玉になる。床が写っていないので、火の玉が部屋のまん中に来るように切る
# どちらも 1280×720・8秒・24fps。床の上でさく裂し、破片が横へ飛び、火の玉が黒い煙の柱になって部屋をうめる。
#   1本目（r1）：はじめの数こまだけ小さな箱が写る（閃光の明るさにまぎれる）。床は y 約620、中心 x 約630
#   2本目（r2）：木の部屋の枠が写る（左右の柱 x 50〜170・1115〜1245、上の梁 y 30〜122、床の梁 y 590 より下）。
#                枠の内側だけを切り出す（枠は動かない）
# はじめ1秒は細かく（2こまごと）、あとは5こまごと＝46こま。こまの時刻は ts。
# 黒い背景は明るさでぬく：炎・光は明るさどおり、灰色の煙は濃く残して部屋を暗くする。はじめの光で全体がうすく明るい分は
# ふちの帯の明るさを引く。ふちは「うすい所から先に消える」＋ゆらぐふちで、四角く見せない（床の所だけは残す）。
import sys,os,io,json,base64,subprocess
import numpy as np
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','HITV.js')
W,H,COLS=192,96,8
IDX=list(range(0,24,2))+list(range(24,192,5))
CROP={'r1':(150,160,960,480),'r2':(172,118,944,472),'r3':(62,74,1160,580)}
IDXK={'r3':list(range(0,24,2))+list(range(24,96,2))}   # 4秒の動画はこまを多めに   # x,y,幅,高さ（下のはしが床）
def smooth(x,a,b):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def noise(t):
    g=np.random.default_rng(7).random((6,10))
    a=np.asarray(Image.fromarray((g*255).astype(np.uint8)).resize((W*3,H*3),Image.BICUBIC),np.float32)/255.
    oy=int(t*H*.5)%(H*2);return a[oy:oy+H,W:W*2]-.5
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);U=(xx+.5)/W;V=(yy+.5)/H
BAND=(np.abs(U-.5)*2>.86)|(V<.12)
def edge(t):
    n=noise(t)*.14
    return (1-smooth(np.abs(U-.5)*2+n,.66,.97))*(1-smooth(1-V+n,.72,.97))*(1-smooth(V,.975,1.0)*.6)
def build(key,src):
    x0,y0,cw,ch=CROP[key]
    raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-vf','crop=%d:%d:%d:%d,scale=%d:%d:flags=area'%(cw,ch,x0,y0,W,H),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
    F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.float32)
    idx=[i for i in IDXK.get(key,IDX) if i<len(F)];n=len(idx);rows=(n+COLS-1)//COLS
    sheet=np.zeros((rows*H,COLS*W,4),np.uint8)
    for j,i in enumerate(idx):
        f=F[i];e=max(0.,1-j/14)                                   # はじめの光の間（約1.2秒）だけ、部屋全体のうすい照り返しを引く
        bg=(np.percentile(f.max(2)[BAND],60)+30)*e                # （あとは煙が画面いっぱいなので引かない）
        fs=np.clip(f-bg,0,255);m=fs.max(2)
        sat=(m-fs.min(2))/np.maximum(m,1)                         # 色の濃さ（煙は灰色、炎・光は色つき）
        fire=np.clip((m-4)/180.,0,1)**(.75+.35*e)                         # 炎・光は明るさどおりにすき通る
        smoke=np.clip((m-4)/26.,0,1)*(1-smooth(sat,.6,.95)*e)*min(1,j/6)  # 灰色の煙は濃く（はじめの閃光のまわりは暗い輪にしない）
        al0=np.maximum(fire,smoke)
        col=np.clip(fs/np.maximum(al0,1e-3)[...,None],0,255)
        al=np.clip(al0-(1-edge(j/max(1,n-1))),0,1)               # うすい所から先にふちで消える
        y,x=(j//COLS)*H,(j%COLS)*W
        sheet[y:y+H,x:x+W,:3]=col.astype(np.uint8);sheet[y:y+H,x:x+W,3]=(al*255).astype(np.uint8)
    bb=io.BytesIO();Image.fromarray(sheet,'RGBA').save(bb,'WEBP',quality=64,alpha_quality=60,method=6,exact=False)
    Image.fromarray(sheet,'RGBA').save('/tmp/hitv_%s.png'%key)
    print(key,'frames',n,'sheet',sheet.shape,'webp',len(bb.getvalue()))
    return {'n':n,'ts':[round(i/24.,3) for i in idx],'src':'data:image/webp;base64,'+base64.b64encode(bb.getvalue()).decode()}
D={'w':W,'h':H,'cols':COLS,'fy':1.0}
D['v']=[build('r%d'%(i+1),a) for i,a in enumerate(sys.argv[1:4])]
open(OUT,'w',encoding='utf-8').write('const HITV='+json.dumps(D,separators=(',',':'))+';\n')
print('bytes',os.path.getsize(OUT))
