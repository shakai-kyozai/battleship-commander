import json,numpy as np,sys,os
SUP=os.environ.get('SUP','1')=='1'
T=json.load(open('/tmp/lute/tpl.json'))
for k in sys.argv[1:]:
    t=T[k];n=t['src'];c=np.load('/tmp/lute/glb/%s_comp.npy'%n);P=np.load('/tmp/lute/glb/%s_P.npy'%n);C=np.load('/tmp/lute/glb/%s_C.npy'%n)
    o=np.argsort(c,kind='stable');cs=c[o];br=np.flatnonzero(np.diff(cs))+1;st=np.r_[0,br];en=np.r_[br,len(cs)]
    big=cs[st[np.argmax(en-st)]];lab=np.zeros(len(c),np.int8);deck=t['deck'];cell=t['cell']
    # 煙突の所（暗くて高い島の z の範囲）
    FZ=[]
    for s,e in zip(st,en):
        idx=o[s:e];q=P[idx];lo,hi=q.min(0),q.max(0)
        if cs[s]!=big and C[idx].mean()<.3 and hi[1]>deck+cell and abs((lo[0]+hi[0])/2)<30 and lo[1]>deck-cell:FZ.append((lo[2],hi[2]))
    for s,e in zip(st,en):
        idx=o[s:e];q=P[idx];lo,hi=q.min(0),q.max(0);zc=(lo[2]+hi[2])/2;xc=(lo[0]+hi[0])/2
        if cs[s]==big:lab[idx]=5;continue
        if t['fun'][0]<=zc<=t['fun'][1] and abs(xc)<30 and hi[1]>deck+cell*.4:lab[idx]=3;continue
        if t['br'][0]<=zc<=t['br'][1] and hi[1]>t['brClip']+1:lab[idx]=1;continue
        if (hi[1]<=deck+3 or lo[1]<deck-12) and lo[1]>t['keel']-3:lab[idx]=5
        elif SUP and lo[1]>deck-12 and hi[1]>deck+1:
            # 上部構造物（先生 2026-12-19「上部構造物が消えるのはもったいない」）：艦橋・煙突の所のほかは船体の絵に入れる
            if any(a-8<=zc<=b+8 for a,b in FZ) or t['br'][0]-4<=zc<=t['br'][1]+4:continue
            lab[idx]=4
    # 煙突：いちばん大きい暗い島（本体）と、その幅の中の暗い小さな島（帯・はしご）だけ
    fi=[i for i in np.unique(c[lab==3])]
    if fi:
        main=max(fi,key=lambda i:(c==i).sum());mx=np.abs(P[c==main,0]).max()+4
        for i in fi:
            m=c==i
            if C[m].mean()>=.3 or np.abs(P[m,0]).max()>mx:lab[m]=0
    if SUP:
        # 煙突の写し：煙突（ラベル3）の島と同じ頂点の数の島は、ほかの煙突（ゲームでは機関室ごとに煙突の絵をかくので船体の絵に入れない）
        ns=set()
        for s,e in zip(st,en):
            idx=o[s:e]
            if lab[idx[0]]==3:ns.add(e-s)
        Z=[]
        for s,e in zip(st,en):
            idx=o[s:e]
            if cs[s]==big or lab[idx[0]] not in (4,5):continue
            q=P[idx];lo,hi=q.min(0),q.max(0)
            if (e-s) in ns or (abs((lo[0]+hi[0])/2)<30 and hi[1]>deck+cell*1.2 and hi[1]-lo[1]>1.4*cell and hi[2]-lo[2]<80):Z.append((lo[2],hi[2]))
        for s,e in zip(st,en):
            idx=o[s:e]
            if cs[s]==big or lab[idx[0]] not in (4,5):continue
            q=P[idx];zc=(q[:,2].min()+q[:,2].max())/2
            if q[:,1].max()>deck+3 and any(a-6<=zc<=b+6 for a,b in Z):lab[idx]=0
    m=lab==1
    if m.any():
        ys=P[m,1];cut=t['brClip']+0.55*(ys.max()-t['brClip'])
        for s,e in zip(st,en):
            idx=o[s:e]
            if lab[idx[0]]==1 and P[idx,1].min()>=cut:lab[idx]=2
    json.dump(lab.tolist(),open('/tmp/lute/m/lab_%s.json'%k,'w'));print(k,np.bincount(lab,minlength=6))
