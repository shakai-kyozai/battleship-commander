#!/usr/bin/env python3
# 先生の炎の動画（黒い背景のループ動画）を、火災の炎の連番の絵 data/FIREV.js にする（元の動画はリポジトリに入れない）
#   python3 tools/fire_vid.py 動画.mp4 [はじめのこま 1] [終わりのこま 95] [何こまごと 2]
# 動画のこま 1 と 95 がほぼ同じ絵（つなぎ目のないループ）なので、1〜93 を2こまごとに 47こま使う（12fps で約4秒）。
# 炎のある横の範囲（1280×720 の x 120〜1200）を切り、144×96 に縮め、明るさをすき通り具合に直した WebP（黒い背景をぬく）。
import sys,os,io,json,base64,subprocess
import numpy as np
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','FIREV.js')
W,H,COLS,FPS=144,96,8,12
src=sys.argv[1];a=int(sys.argv[2]) if len(sys.argv)>2 else 1;b=int(sys.argv[3]) if len(sys.argv)>3 else 95;st=int(sys.argv[4]) if len(sys.argv)>4 else 2
raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-vf','crop=1080:720:120:0,scale=%d:%d:flags=lanczos'%(W,H),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.float32)
idx=list(range(a,b-1,st));n=len(idx);rows=(n+COLS-1)//COLS
sheet=np.zeros((rows*H,COLS*W,4),np.uint8)
for j,i in enumerate(idx):
    f=F[i];m=f.max(2)
    al=np.clip((m-14)/180.0,0,1)**.75          # 暗い所（黒の背景・ノイズ）はすき通る
    col=np.clip(f/np.maximum(al[...,None],1e-3),0,255)  # 黒の上に重ねたときに動画と同じ色（色はうすめない）
    y,x=(j//COLS)*H,(j%COLS)*W
    sheet[y:y+H,x:x+W,:3]=col.astype(np.uint8);sheet[y:y+H,x:x+W,3]=(al*255).astype(np.uint8)
bb=io.BytesIO();Image.fromarray(sheet,'RGBA').save(bb,'WEBP',quality=72,alpha_quality=70,method=6,exact=False)
D={'w':W,'h':H,'cols':COLS,'n':n,'fps':FPS,'src':'data:image/webp;base64,'+base64.b64encode(bb.getvalue()).decode()}
open(OUT,'w',encoding='utf-8').write('const FIREV='+json.dumps(D,separators=(',',':'))+';\n')
print('frames',n,'sheet',sheet.shape,'bytes',os.path.getsize(OUT))
