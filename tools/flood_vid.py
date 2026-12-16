#!/usr/bin/env python3
# 先生の「艦内に流れこむ海水」の動画2本を、連番の絵 data/FLOODV.js にする（元の動画はリポジトリに入れない）
#   python3 tools/flood_vid.py fall=落ちる水の動画.mp4 churn=泡立つ水面の動画.mp4
#  fall ：横長（1280×720）。黒い背景に、天井の口から落ちる水の柱と、下でわき上がるしぶき。
#         x 200〜1080・y 70〜600 を切る（上の口の向こうの景色と、下の水面は入れない）。
#  churn：縦長（720×1280）。下のほうの泡立つ水面（y 990〜1280）だけを切り、白い泡だけを残す（緑がかった水はすき通す）。
# どちらも動画の始めと終わりがつながらないので、こま 48 からの L こまの終わり X こまを始めに重ねて（クロスフェード）ループにし、
# 2こまごと（12fps）にする。明るさですき通り具合を決め、色は「黒の上に重ねて元の動画と同じ」になるように直す。ふちはだんだんすき通す。
import sys,os,io,json,base64,subprocess
import numpy as np
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','FLOODV.js')
CFG={
 'fall': dict(crop='880:530:200:70',W=128,H=78,COLS=8,lo=14,span=95,gam=.8,edge=(.08,.10,.16)),
 'churn':dict(crop='720:290:0:990',W=144,H=58,COLS=8,lo=135,span=90,gam=1.3,edge=(.22,.12,.18)),
}
S0,L,X,ST,FPS=48,120,24,2,12
out={}
for a in sys.argv[1:]:
    key,path=a.split('=',1);c=CFG[key];W,H=c['W'],c['H']
    raw=subprocess.run(['ffmpeg','-v','error','-i',path,'-vf','crop=%s,scale=%d:%d:flags=lanczos'%(c['crop'],W,H),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
    F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.float32)
    loop=[F[S0+i]*(i/X)+F[S0+i+L]*(1-i/X) if i<X else F[S0+i] for i in range(L)]
    idx=list(range(0,L,ST));n=len(idx);COLS=c['COLS'];rows=(n+COLS-1)//COLS
    yy=np.linspace(0,1,H)[:,None];xx=np.linspace(0,1,W)[None,:];et,es,eb=c['edge']
    edge=np.clip(yy/et,0,1)*np.clip((1-yy)/eb,0,1)*np.clip(np.minimum(xx,1-xx)/es,0,1)
    sheet=np.zeros((rows*H,COLS*W,4),np.uint8)
    for j,i in enumerate(idx):
        f=loop[i];m=f.mean(2)
        k=np.clip((m-c['lo'])/c['span'],0,1)**c['gam']
        al=k*edge
        # 色：泡は白く、水は少し青緑のまま（明るさを少し上げる）
        col=np.clip(f*1.15+12,0,255)
        y,x=(j//COLS)*H,(j%COLS)*W
        sheet[y:y+H,x:x+W,:3]=col.astype(np.uint8);sheet[y:y+H,x:x+W,3]=(al*255).astype(np.uint8)
    bb=io.BytesIO();Image.fromarray(sheet,'RGBA').save(bb,'WEBP',quality=70,alpha_quality=65,method=6,exact=False)
    out[key]={'w':W,'h':H,'cols':COLS,'n':n,'fps':FPS,'src':'data:image/webp;base64,'+base64.b64encode(bb.getvalue()).decode()}
    print(key,'frames',n,'sheet',sheet.shape,'webp',len(bb.getvalue()))
open(OUT,'w',encoding='utf-8').write('const FLOODV='+json.dumps(out,separators=(',',':'))+';\n')
print('bytes',os.path.getsize(OUT))
