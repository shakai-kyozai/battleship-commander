# out3 の絵を data/ART_lute.js（ART・HULLFULL に足す）にまとめ、外形のマスと煙突の口を lay/*.json に書く
import json,io,base64,numpy as np
from PIL import Image
import sys,os
NV=os.environ.get('NV','lute');CH={'lute':'f','hino':'h','wald':'w','albe':'a','vest':'v','volg':'s'}[NV]
O='/tmp/lute/out3/';T={k:v for k,v in json.load(open('/tmp/lute/tpl.json')).items() if k[2]==CH};meta=json.load(open(O+'meta.json'))
def b64(im,q=88):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
art={};hull={};info={}
for k,m in meta.items():
    if not any(k.endswith('_'+t) or ('_'+t+'_') in k for t in T):continue
    e=dict(m)
    for st in ('ok','hit','wreck'):
        strip=Image.new('RGBA',(m['fw']*m['n'],m['fh']))
        for i in range(m['n']):strip.paste(Image.open(O+'%s_%s_%02d.png'%(k,st,i)),(i*m['fw'],0))
        e[st]=b64(strip)
    art[k]=e
for k,t in T.items():
    im=Image.open(O+'hull_%s.png'%k);bb=im.getbbox();top=bb[1];im=im.crop(bb)
    HM=O+'hull_%s.json'%k;hiY=json.load(open(HM))['hi'][1] if os.path.exists(HM) else t['hullTop']
    dp=(hiY-t['deck'])*t['ppu']-(top-4)
    hull[k]={'fw':im.width,'fh':im.height,'deckPx':dp,'cell':64,'c0':1,'img':b64(im,85)}
    A=np.array(im)[:,:,3]>40;n=int(np.ceil(im.width/64));rows=[]
    for r in range(t['rows']):
        y0=int(dp+r*64);y1=int(dp+(r+1)*64);row=''
        for c in range(n):
            x0=c*64;x1=min(im.width,(c+1)*64);fr=A[y0:y1,x0:x1].mean() if x1>x0 else 0
            row+='#' if fr*(x1-x0)/64>=.6 else '.'
        import re as _re;mm=_re.search(r'#+',row);row=''.join('#' if mm and mm.start()<=i<mm.end() else '.' for i in range(len(row)));rows.append('.'+row)  # 絵の左はしが列1
    # 煙突の口（絵の不透明な所の上のまん中、ax・ay から）
    f=Image.open(O+'funnel_%s_ok_00.png'%k);fa=np.array(f)[:,:,3]>40;ys=np.where(fa.any(1))[0];y=int(ys[0]);xs=np.where(fa[y:y+6].any(0))[0];xs=[float(np.mean(xs)),float(np.mean(xs))]
    fm=meta['funnel_'+k];mouth=[round((xs[0]+xs[-1])/2-fm['ax'],1),round(float(y-fm['ay']),1)]
    # 砲の位置（模型の z→列）
    info[k]={'rows':rows,'mouth':mouth,'len':im.width/64,'size':[im.width,im.height],'deckPx':float(dp)}
    print(k,im.size,round(dp,1),'\n  '+'\n  '.join(rows),mouth)
NM={'lute':'フランキア（lute）','hino':'アキツ（hino）','wald':'ゲルマニア（wald）','albe':'サクソン（albe）','vest':'アングロサクソン（vest）','volg':'ソユーズ（volg）'}[NV]
js='// '+NM+'の艦の絵（先生の ShipShaper の模型から tools/lute_ships の手順で書き出した。1マス＝64）\nObject.assign(ART,'+json.dumps(art)+');\nObject.assign(HULLFULL,'+json.dumps(hull)+');\n'
open('/home/user/battleship-commander/data/ART_'+NV+'.js','w').write(js);json.dump(info,open('/tmp/lute/info_'+NV+'.json','w'))
print(len(js)//1024,'KB')
