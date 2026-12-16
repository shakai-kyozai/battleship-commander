#!/usr/bin/env python3
"""血痕の素材（白い背景に染みをならべた絵）を、体に重ねる小さなスタンプの表 data/BLDS.js にする。

使い方: python3 tools/blood_stamps.py sp=A1_1.png sp=A1_2.png so=A2_1.png dr=A3_1.png sm=A4.png [--sheet 見本.png]
  種類  sp=飛び散り  so=にじみ  dr=したたり  sm=こすれ
  白を透明にし、染みを1こずつ切り分け、色をゲームの血の色にそろえ、64px のますにならべた WebP を1つ作る。
  元の絵はリポジトリに入れない（大きいので）。

床と壁の血痕（data/BLDW.js）: python3 tools/blood_stamps.py --wall po=B1.png dg=B2.png ws=B3_1.png wd=B4_1.png hd=B5_1.png [--sheet 見本.png]
  種類  po=床の血だまり  dg=引きずった跡  ws=壁の飛び散り  wd=壁をつたう跡  hd=手のあと・ずり落ちた跡
  壁と床には「かけ合わせ」で重ねるので、体用より明るい赤にする。種類ごとにますの大きさがちがう（1種類＝1段）。
"""
import sys,io,base64,json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

CELL=64
KEEP={'sp':12,'so':8,'dr':10,'sm':6}          # 種類ごとに残す数（大きくてはっきりしたものから）
DIL={'dr':2,'sm':3}            # はなれたしずくを1つにまとめる幅（px）
DARK=np.array([70,6,6.]);MID=np.array([135,16,13.]);LITE=np.array([165,30,24.])   # ゲームの血の色（game.js DIRT.col.blood）

# 床と壁用：種類ごとの [ますの幅, 高さ, 残す数, 分け方]
WALL={'po':[80,80,6,'lab'],'dg':[224,40,3,'rows'],'ws':[96,96,10,'core'],'wd':[64,144,6,'cols'],'hd':[56,144,6,'cols']}
WPAL=[np.array([104,12,10.]),np.array([168,34,28.]),np.array([206,78,62.])]

def bands(mask,axis):
    """たて（cols）または横（rows）にならんだ染みを、すきまで分ける"""
    pr=mask.sum(axis=0 if axis=='cols' else 1)>10;out=[];st=None;gap=0
    for i,v in enumerate(list(pr)+[False]*40):
        if v:
            if st is None:st=i
            gap=0
        elif st is not None:
            gap+=1
            if gap>=(45 if axis=='cols' else 20):
                if i-gap-st>40:out.append((st,i-gap+1))
                st=None
    return out

def wall_stamps(path,kind):
    im=np.asarray(Image.open(path).convert('RGB')).astype(float)
    a0=1-np.minimum(im[...,1],im[...,2])/255;lum=im.mean(axis=2)/255;mask=a0>.12;how=WALL[kind][3]
    lab=np.zeros(mask.shape,int)
    if how in('cols','rows'):
        for j,(u,v) in enumerate(bands(mask,how)):
            if how=='cols':lab[:,u:v]=j+1
            else:lab[u:v,:]=j+1
        lab=lab*mask;n=lab.max()
    else:
        if how=='core':seeds,n=ndi.label(ndi.gaussian_filter(a0,22)>.16)
        else:seeds,n=ndi.label(ndi.binary_dilation(mask,iterations=4))
        dist,idx=ndi.distance_transform_edt(seeds==0,return_indices=True);lab=seeds[idx[0],idx[1]]*mask*(dist<(170 if how=='core' else 30))
    if not n:return []
    area=ndi.sum(mask,lab,range(1,n+1));big=area.max();ins=mask&(a0>.5)
    hi=np.percentile(a0[mask&(a0>.3)],88);l0,l1=np.percentile(lum[ins],4),np.percentile(lum[ins],96);out=[]
    for i in np.argsort(-area):
        if area[i]<big*.15:break
        m=lab==i+1;a=np.clip((a0-.05)/(hi-.05),0,1)*m
        ys,xs=np.where(a>.07);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
        a=a[y0:y1,x0:x1];t=np.clip((lum[y0:y1,x0:x1]-l0)/max(.05,l1-l0),0,1)[...,None]
        if kind=='ws':a=a**.8
        D,M,L=WPAL;rgb=np.where(t<.5,D+(M-D)*(t*2),M+(L-M)*(t*2-1))
        out.append((area[i],Image.fromarray(np.dstack([rgb,a*255]).astype(np.uint8),'RGBA')))
    return out

def wall_main(args,sheet):
    by={k:[] for k in WALL}
    for a in args:
        k,p=a.split('=',1);by[k]+=wall_stamps(p,k)
    W=max(WALL[k][0]*WALL[k][2] for k in WALL);H=sum(WALL[k][1] for k in WALL);A=Image.new('RGBA',(W,H),(0,0,0,0));y=0;K={}
    for k,(cw,ch,keep,_) in WALL.items():
        L=sorted(by[k],key=lambda q:-q[0])[:keep];K[k]={'y':y,'w':cw,'h':ch,'n':len(L)}
        for i,(_,s) in enumerate(L):
            if kind_fill(k):s=s.resize((cw-2,ch-2),Image.LANCZOS)
            else:s.thumbnail((cw-2,ch-2),Image.LANCZOS)
            # つたう跡・手のあとは上をそろえる（上から下へのびるので）。ほかはまん中
            A.paste(s,(i*cw+(cw-s.width)//2,y+(1 if k in('wd','hd') else (ch-s.height)//2)))
        y+=ch
    b=io.BytesIO();A.save(b,'WEBP',quality=72,alpha_quality=85,method=6)
    js='const BLDW='+json.dumps({'k':K,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()},separators=(',',':'))+';\n'
    open('data/BLDW.js','w').write(js);print({k:K[k]['n'] for k in K},len(js),'bytes')
    if sheet:
        S=Image.new('RGBA',A.size,(150,156,160,255));S.alpha_composite(A);S.save(sheet)

def kind_fill(k):return k=='dg'      # 引きずった跡は、ますいっぱいに引きのばす

def stamps(path,kind):
    im=np.asarray(Image.open(path).convert('RGB')).astype(float)
    a0=1-np.minimum(im[...,1],im[...,2])/255          # 白でない度合い（赤いインクは G・B が低い）
    lum=im.mean(axis=2)/255
    mask=a0>.15
    if kind=='so':                                    # にじみはとなりとくっついているので、深くけずった芯から分ける
        seeds,n=ndi.label(ndi.binary_erosion(mask,iterations=48))
    elif kind=='sp':                                  # 飛び散りは、ぼかして濃い所を芯にし、近いしずくをその芯にまとめる
        seeds,n=ndi.label(ndi.gaussian_filter(a0,16)>.2)
    else:
        seeds,n=ndi.label(ndi.binary_dilation(mask,iterations=DIL[kind]))
    dist,idx=ndi.distance_transform_edt(seeds==0,return_indices=True)
    lab=seeds[idx[0],idx[1]]*mask*(dist<(70 if kind!='so' else 60))
    if not n:return []
    area=ndi.sum(mask,lab,range(1,n+1));big=area.max()
    hi=np.percentile(a0[mask&(a0>.3)],90);ins=mask&(a0>.5)
    l0,l1=np.percentile(lum[ins],4),np.percentile(lum[ins],96)
    out=[]
    for i in np.argsort(-area):
        if area[i]<big*.18:break
        m=lab==i+1;ys,xs=np.where(m);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
        if y0<2 or x0<2 or y1>im.shape[0]-2 or x1>im.shape[1]-2:continue    # 絵のふちで切れたものは使わない
        if kind=='so' and max(y1-y0,x1-x0)>1.5*min(y1-y0,x1-x0):continue   # 分けきれずにつながったものは使わない
        mm=m[y0:y1,x0:x1];a=np.clip((a0[y0:y1,x0:x1]-.06)/(hi-.06),0,1)*mm
        t=np.clip((lum[y0:y1,x0:x1]-l0)/max(.05,l1-l0),0,1)               # 0＝こい、1＝うすい
        if kind=='so':                                # べたっとした面を、ふちへ向かってうすく・中心をこく
            d=ndi.distance_transform_edt(mm);e=np.clip(d/(d.max()*.55),0,1)**.8
            a=a*e*(.5+.5*(1-t))
        elif kind=='sp':a=a**.75                      # 細いしぶきを少し強める
        rgb=np.where(t[...,None]<.5,DARK+(MID-DARK)*(t[...,None]*2),MID+(LITE-MID)*(t[...,None]*2-1))
        out.append((area[i],Image.fromarray(np.dstack([rgb,a*255]).astype(np.uint8),'RGBA')))
    return out

def main():
    args=[a for a in sys.argv[1:] if '=' in a];sheet=sys.argv[sys.argv.index('--sheet')+1] if '--sheet' in sys.argv else None
    if '--wall' in sys.argv:return wall_main(args,sheet)
    by={k:[] for k in KEEP}
    for a in args:
        k,p=a.split('=',1);by[k]+=stamps(p,k)
    cells=[];kinds={}
    for k in KEEP:
        L=sorted(by[k],key=lambda q:-q[0])[:KEEP[k]];kinds[k]=[len(cells),len(L)]
        for _,s in L:
            s.thumbnail((CELL-2,CELL-2),Image.LANCZOS);c=Image.new('RGBA',(CELL,CELL),(0,0,0,0));c.paste(s,((CELL-s.width)//2,(CELL-s.height)//2));cells.append(c)
    n=len(cells);cols=8;rows=-(-n//cols);A=Image.new('RGBA',(cols*CELL,rows*CELL),(0,0,0,0))
    for i,c in enumerate(cells):A.paste(c,((i%cols)*CELL,(i//cols)*CELL))
    b=io.BytesIO();A.save(b,'WEBP',quality=82,alpha_quality=90,method=6)
    js='const BLDS='+json.dumps({'c':CELL,'cols':cols,'n':n,'k':kinds,'src':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()},separators=(',',':'))+';\n'
    open('data/BLDS.js','w').write(js);print(kinds,n,'stamps',len(js),'bytes')
    if sheet:
        S=Image.new('RGBA',A.size,(120,130,140,255));S.alpha_composite(A);S.save(sheet)

if __name__=='__main__':main()
