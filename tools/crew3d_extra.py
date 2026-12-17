# 3Dの水兵の追加の絵（data/CREW3DX.js）を作る（先生 2026-12-17）
#   python3 tools/crew3d_extra.py <Face のフォルダ> L=<軽傷の模型.glb> M=<中傷> H=<重傷> B=<やけど>
# ①負傷の色の絵：先生の負傷の模型（もとの水兵と同じ形・同じ UV で、色の絵だけがちがう）から色の絵を取り出し、512px の WebP に
# ②顔の絵：先生の表情の絵（表情ごとに 2列×5段＝10人の顔。Swimming-Drowning は Animation のフォルダにあるので Face へ写してから）から、目・まゆ・口などの顔の部品だけを残し（肌の色から遠い所）、
#   まわりをだ円にぼかして、表情（段）×10人（列）の1枚にならべる。crew3d.js が頭の骨に付けた顔の板に、人と表情で切りかえて貼る
# 元の模型・絵はリポジトリに入れない
import sys,os,io,json,struct,base64,numpy as np
from PIL import Image
EXP=['normal','focus','Speaking','Shouting','Surprised','Taking a breather','Terrified-Cowering','Swimming-Drowning']
KEY=['normal','focus','speak','shout','surprise','breath','fear','swim']
FW,FH,N=80,56,10
def glb_base(f):
    b=open(f,'rb').read();l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);b0=20+l+8
    m=j['materials'][0]['pbrMetallicRoughness'];s=j['textures'][m['baseColorTexture']['index']]['source']
    bv=j['bufferViews'][j['images'][s]['bufferView']];o=b0+bv.get('byteOffset',0)
    return Image.open(io.BytesIO(b[o:o+bv['byteLength']])).convert('RGB')
def uri(im,q,mode='RGB'):
    o=io.BytesIO();im.save(o,'WEBP',quality=q,method=6);return 'data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode()
def faces(src):
    A=Image.new('RGBA',(FW*N,FH*len(EXP)),(0,0,0,0))
    for r,e in enumerate(EXP):
        im=np.asarray(Image.open(os.path.join(src,e+'.jpg')).convert('RGB')).astype(np.float32)
        H,W=im.shape[:2];cw,ch=W//2,H//5
        for i in range(N):
            cx,cy=i%2,i//2;c=im[cy*ch+8:(cy+1)*ch-8,cx*cw+8:(cx+1)*cw-8];h,w=c.shape[:2]
            pts=np.concatenate([c[int(h*.55):int(h*.7),int(w*.03):int(w*.15)].reshape(-1,3),c[int(h*.55):int(h*.7),int(w*.85):int(w*.97)].reshape(-1,3),c[int(h*.05):int(h*.12),int(w*.45):int(w*.55)].reshape(-1,3)])
            skin=np.median(pts,0);Y=np.array([.3,.59,.11]);d=np.sqrt(((c-skin)**2).sum(2))
            a=np.maximum(np.clip((np.abs(c@Y-skin@Y)-14)/40,0,1),np.clip((d-40)/60,0,1))
            yy,xx=np.mgrid[0:h,0:w];ex=(xx-w/2)/(w*.5);ey=(yy-h*.5)/(h*.56);a*=np.clip((1-np.sqrt(ex**2+ey**2))/.12,0,1)
            t=Image.fromarray(np.dstack([c,a*255]).astype(np.uint8),'RGBA').convert('RGBa').resize((FW,FH),Image.LANCZOS).convert('RGBA')
            A.paste(t,(i*FW,r*FH))
    return A
src=sys.argv[1];inj={}
for a in sys.argv[2:]:
    k,f=a.split('=',1);inj[k]=uri(glb_base(f).resize((512,512),Image.LANCZOS),84)
D={'inj':inj,'face':{'src':uri(faces(src),74),'w':FW,'h':FH,'n':N,'exp':KEY,'eye':.36}}
out='data/CREW3DX.js';open(out,'w').write('const CREW3DX='+json.dumps(D,separators=(',',':'))+';\n');print(out,os.path.getsize(out),{k:len(v) for k,v in inj.items()},len(D['face']['src']))
