#!/usr/bin/env python3
# 先生の「黒煙の上がる炎」の動画（黒い背景）を、外に見える火災の連番の絵 data/FIRESMK.js にする（元の動画はリポジトリに入れない）
#   python3 tools/smoke_vid.py 動画.mp4
# 動画（4秒・96こま）は始めと終わりがつながっていないので、こま 72〜95 をこま 0〜23 に重ねて消していき（クロスフェード）、
# 72こまのループを作る。それを2こまごとに 36こま（12fps で3秒）。
# 炎と煙の柱のある範囲（1280×720 の x 200〜1080）を切って 128×104 に。黒い煙は背景よりわずかに明るいだけなので、
# 暗い所から強めにすき通り具合を上げ、色は「黒の上に重ねて元の動画と同じ」になるように直す（煙は暗い灰色のまま）。
# 上のふちと左右のふちは、だんだんすき通るようにする（切れ目を見せない）。
import sys,os,io,json,base64,subprocess
import numpy as np
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','FIRESMK.js')
W,H,COLS,FPS,L,X,ST=128,104,6,12,72,24,2
raw=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vf','crop=880:720:200:0,scale=%d:%d:flags=lanczos'%(W,H),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.float32)
loop=[F[i]*(i/X)+F[i+L]*(1-i/X) if i<X else F[i] for i in range(L)]
idx=list(range(0,L,ST));n=len(idx);rows=(n+COLS-1)//COLS
yy=np.linspace(0,1,H)[:,None];xx=np.linspace(0,1,W)[None,:]
edge=np.clip(yy/.28,0,1)**1.5*np.clip(np.minimum(xx,1-xx)/.12,0,1)
sheet=np.zeros((rows*H,COLS*W,4),np.uint8)
for j,i in enumerate(idx):
    f=loop[i];m=f.max(2)
    al=np.clip((m-3)/22.0,0,1)**.65*edge
    col=np.clip(f/np.maximum(np.clip((m-3)/22.0,0,1)**.65,1e-3)[...,None],0,255)
    col=np.where((m>3)[...,None],col,0)
    y,x=(j//COLS)*H,(j%COLS)*W
    sheet[y:y+H,x:x+W,:3]=col.astype(np.uint8);sheet[y:y+H,x:x+W,3]=(al*255).astype(np.uint8)
bb=io.BytesIO();Image.fromarray(sheet,'RGBA').save(bb,'WEBP',quality=72,alpha_quality=70,method=6,exact=False)
D={'w':W,'h':H,'cols':COLS,'n':n,'fps':FPS,'src':'data:image/webp;base64,'+base64.b64encode(bb.getvalue()).decode()}
open(OUT,'w',encoding='utf-8').write('const FIRESMK='+json.dumps(D,separators=(',',':'))+';\n')
print('frames',n,'sheet',sheet.shape,'bytes',os.path.getsize(OUT))
