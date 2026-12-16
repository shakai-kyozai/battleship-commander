#!/usr/bin/env python3
# 先生の「エンジンが火を噴く」動画（黒い背景・左に炎の出口、右へ炎と黒い煙がのびる）を、撃墜された敵機の炎の尾 data/PLFIRE.js にする
#   python3 tools/plane_fire.py 動画.mp4
# 左はしのエンジンの筒（x 0〜110）は使わない。x 110〜1280・y 100〜700 を 160×82 に。
# こま 6〜100（火がつく → 炎と煙がのびきる）を2こまごとに 48こま、12fps（約4秒）。落ちはじめから1回だけ流し、そのあとは最後の12こまをくり返す。
# 黒い背景は明るさでぬく（煙は暗い茶色なので強めにすき通り具合を上げる）。右・上・下のふちはだんだんすき通る。
import sys,os,io,json,base64,subprocess
import numpy as np
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','PLFIRE.js')
W,H,COLS,FPS,A,B,ST=160,82,8,12,6,100,2
raw=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vf','crop=1170:600:110:100,scale=%d:%d:flags=lanczos'%(W,H),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.float32)
idx=list(range(A,B,ST));n=len(idx);rows=(n+COLS-1)//COLS
yy=np.linspace(0,1,H)[:,None];xx=np.linspace(0,1,W)[None,:]
edge=np.clip((1-xx)/.25,0,1)**1.3*np.clip(np.minimum(yy,1-yy)/.18,0,1)
sheet=np.zeros((rows*H,COLS*W,4),np.uint8)
for j,i in enumerate(idx):
    f=F[i];m=f.max(2);a0=np.clip((m-4)/28.0,0,1)**.65
    col=np.where((m>4)[...,None],np.clip(f/np.maximum(a0,1e-3)[...,None],0,255),0)
    y,x=(j//COLS)*H,(j%COLS)*W
    sheet[y:y+H,x:x+W,:3]=col.astype(np.uint8);sheet[y:y+H,x:x+W,3]=(a0*edge*255).astype(np.uint8)
bb=io.BytesIO();Image.fromarray(sheet,'RGBA').save(bb,'WEBP',quality=72,alpha_quality=70,method=6,exact=False)
D={'w':W,'h':H,'cols':COLS,'n':n,'fps':FPS,'loop':12,'src':'data:image/webp;base64,'+base64.b64encode(bb.getvalue()).decode()}
open(OUT,'w',encoding='utf-8').write('const PLFIRE='+json.dumps(D,separators=(',',':'))+';\n')
print('frames',n,'sheet',sheet.shape,'bytes',os.path.getsize(OUT))
