# 38隻の配置の文字の図を自動で作る（ひな型の作り方を部品の組み合わせにした）
import json,sys,math,os
K=json.load(open('/tmp/lute/keys38.json'));A=json.load(open('/tmp/lute/auto38.json'))
INFO={};[INFO.update(json.load(open('/tmp/lute/info_%s.json'%nv))) for nv in ['wald','albe','vest','volg']]
OV=json.load(open('/tmp/lute/gen/over.json')) if __import__('os').path.exists('/tmp/lute/gen/over.json') else {}
def guns(src):
    J=json.load(open('/mnt/project-files/%s.json'%src));t=A[src]['tur'].rsplit('_',1)[0]
    g=[x for x in J['guns'] if x['exportName'].replace(' ','_').rsplit('_',1)[0]==t and abs(x['worldPosition'][0])<6]
    if src=='volg_bb_A':g=[x for x in J['guns'] if x['partName'] in(os.environ.get('NODEPFX','@').replace('_',' ').strip(),'Cannon Turret') and abs(x['worldPosition'][0])<6]
    return sorted(x['worldPosition'][2] for x in g)
class B:
    def __init__(s,n):s.R=[[] for _ in range(n)];s.h=[]
    def add(s,cols,hat=()):
        x=len(s.R[0])
        for i,c in enumerate(cols):s.R[i]+=list(c)
        for dc,r in hat:s.h.append((x+dc,r))
    @property
    def w(s):return len(s.R[0])
def ch(rows):  # rows top→bottom strings of equal width
    return rows
def build(k,src,nf,na,ne,extra):
    kind=A[src]['kind'];rows=INFO[k]['rows'];n=len(rows)
    us=[(r.index('#'),len(r)-1-r[::-1].index('#')) for r in rows]
    trim=1 if kind=='dd' else 2
    S=max(a for a,b in us)+trim;E=min(b for a,b in us)-trim
    nr=n+1;b=B(nr)  # 段2＋船体の段
    def C(*rs):return list(rs)
    if kind=='dd':
        if nf==2:b.add(C('..TT','TTTT','TTMM'))
        else:b.add(C('...','cTT','mTT'),[(0,4)])
        b.add(C('RR','cb','Py'),[(0,3),(0,4),(1,3)])
        for i in range(ne):b.add(C('...','EEc','EEK') if i<ne-1 else C('..O','EEc','EEK'),[(2,3)] if i==ne-1 else [])
        mid=[]
        for i in range(na):mid.append(C('A','c','b'))
        body_end=None
        aft=C('TT..','TTTT','MMTT') if extra['na2']==2 else C('.','c','m')
        aftw=len(aft[0])+(0 if extra['na2']==2 else 2)
        fill=E-S+1-b.w-aftw
        cols=[]
        for i in range(fill):
            if i<na:cols.append(('A','c','b'))
            else:cols.append(('.','c','b') if i%3==0 else ('.','b','b'))
        for c in cols:b.add([c[0],c[1],c[2]],[(0,3)] if c[0]=='A' else [])
        if extra['na2']==2:b.add(C('.TT..','cTTTT','KMMTT'))
        else:b.add(C('...','TTc','TTm'),[(2,4)])
    else:
        hull_rows=n
        def col(top,mid,bot):return C(top,*mid,bot)
        # 前の主砲
        if kind=='cr':
            if nf>=2:b.add(C('...TT','TTHTT','TTHXS','##MMb'))
            else:b.add(C('...','cTT','cTT','cMM'))
            b.add(C('RRc','cBB','cBB','cGP'),[(0,3)])
            mods=[C('A..','EEc','EEc','YYc'),C('S..','EEc','EEc','ZKc'),C('A..','EEc','EEc','KKc')][:ne]
            fillm=C('..c','BBc','BBc','FKc')
            if nf2:=extra['na2']==2:aft=C('TT...','TTHTT','SXHTT','bMM##')
            else:aft=C('...','TTc','TTc','MMc')
        else:
            if nf>=2:b.add(C('....TT','TTcHTT','TTcHbS','HScHGK','MMMMKP'))
            else:b.add(C('....','cTTc','cTTc','cHKc','cMMc'))
            b.add(C('RRc','BBc','BBc','YYc','KKc'),[(2,3)])
            mods=[C('..c','EEc','EEc','KPc','KKc'),C('A.c','EEc','EEc','KKc','PKc'),C('..c','EEc','EEc','KPc','KKc'),C('A.c','EEc','EEc','KKc','KPc')][:ne]
            fillm=C('S.c','BBc','BBc','ZFc','BBc')
            if extra['na2']==2:aft=C('TT....','TTHcTT','SbHcTT','GSHcSH','PKMMMM')
            else:aft=C('....','cTTc','cTTc','cKHc','cMMc')
        bw=b.w;need=sum(len(m[0]) for m in mods)+len(aft[0])
        free=E-S+1-bw-need
        nfill=max(0,free//3);rest=free-3*nfill
        seq=[]
        # 居住区を機関のあいだに
        for i,m in enumerate(mods):
            seq.append(m)
            if nfill>0 and i<len(mods)-1:seq.append(fillm);nfill-=1
        for _ in range(nfill):seq.append(fillm)
        for m in seq:b.add(m)
        for i in range(rest):b.add(C(*(['.']+['K' if j%2 else 'c' for j in range(hull_rows)])))
        b.add(aft)
    # 段2〜の行を外形の中に置く
    out=[]
    for i in range(nr):
        row=list('.'*S)+b.R[i]
        if i>0:
            a0,b0=us[i-1]
            row=[('#' if a0+trim<=j<=b0-trim else '.') if j<S or j>=S+b.w else (row[j] if a0<=j<=b0 else '.') for j in range(max(len(row),b0+1))]
        out.append(''.join(row).rstrip('.') if i==0 else ''.join(row))
    txt='\n'.join('r%d %s'%(i+2,s) for i,s in enumerate(out))
    if b.h:txt+='\nhatch '+' '.join('%d,%d'%(S+c,r) for c,r in b.h)
    return txt
for src,k in K.items():
    if len(sys.argv)>1 and k not in sys.argv[1:]:continue
    kind=A[src]['kind'];g=guns(src);z0=A[src]['z'][0];z1=A[src]['z'][1];mid=(z0+z1)/2
    fw=[z for z in g if z<mid];af=[z for z in g if z>=mid]
    nf=min(2,len(fw)) or 1;na2=min(2,len(af));o=OV.get(k,{})
    nf=o.get('nf',nf);na2=o.get('na2',na2)
    J=json.load(open('/mnt/project-files/%s.json'%src))
    nfun=J['propulsion']['smokestackCount'];ne=o.get('ne',max({'dd':1,'cr':2,'bb':3}[kind],min({'dd':2,'cr':3,'bb':4}[kind],nfun)))
    naa=o.get('na',1);import subprocess
    best=None
    for e in range(ne,0,-1):
      for (f2,a2) in [(nf,na2),(nf,max(1,na2-1)),(max(1,nf-1),na2),(1,1)]:
        t=build(k,src,f2,naa,e,{'na2':a2});open('/tmp/lute/lay/%s.txt'%k,'w').write(t+'\n')
        r=subprocess.run(['node','lay.js',k],cwd='/tmp/lute/lay',capture_output=True,text=True).stdout
        if 'ready true' in r and ' bad ' not in r and 'unreach' not in r:best=(e,f2,a2);break
      if best:break
    import re;m=re.search(r'W (\d+) maxW (\d+) spd ([\d.]+)',r);print(k,src,'guns',len(g),'funnels',nfun,'->',best,m.groups() if m else r[:300])
