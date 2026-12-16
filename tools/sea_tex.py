#!/usr/bin/env python3
# 操艦の「近くの海」の海面と白波の絵を data/SEATEX.js にまとめる（元の絵はリポジトリに入れない）
#   python3 tools/sea_tex.py 海面のキー=絵 … wave=白波1 wave=白波2 …
#   例：python3 tools/sea_tex.py deep=ocean.png south=ocean_south.png wave=wave1.png wave=wave2.png
# 海面：つなぎ目のない絵を 512px の WebP に。白波：黒い背景の白い泡。明るさをすき通り具合に直した白い絵（WebP）にする。
# すでにある data/SEATEX.js に、同じキーは入れかえ・新しいキーは足す（白波は wave= を1つでも書くと全部入れかえ）。
import sys,os,io,json,base64,re
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','SEATEX.js')
SZ=512
def uri(im,q,**kw):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6,**kw);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def sea(p):
    return uri(Image.open(p).convert('RGB').resize((SZ,SZ),Image.LANCZOS),78)
def wave(p):
    L=Image.open(p).convert('L').resize((SZ,SZ),Image.LANCZOS)
    A=L.point(lambda v:0 if v<14 else min(255,int(((v-14)/200.0)**.8*255)))
    W=Image.new('L',(SZ,SZ),255);return uri(Image.merge('RGBA',(W,W,W,A)),72,alpha_quality=70,exact=False)
D={'size':SZ,'sea':{},'wave':[]}
if os.path.exists(OUT):
    m=re.match(r'const SEATEX=(.*);\s*$',open(OUT,encoding='utf-8').read(),re.S)
    if m:D=json.loads(m.group(1))
wv=[]
for a in sys.argv[1:]:
    k,p=a.split('=',1)
    if k=='wave':wv.append(wave(p))
    else:D['sea'][k]=sea(p)
if wv:D['wave']=wv
open(OUT,'w',encoding='utf-8').write('const SEATEX='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
print('sea:',list(D['sea'].keys()),'wave:',len(D['wave']),os.path.getsize(OUT),'bytes')
