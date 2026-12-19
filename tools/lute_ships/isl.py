import json,struct,numpy as np,sys
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
f,out=sys.argv[1],sys.argv[2]
b=open(f,'rb').read();L=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+L]);bin0=20+L+8
def acc(i):
    a=J['accessors'][i];bv=J['bufferViews'][a['bufferView']];o=bin0+bv.get('byteOffset',0)+a.get('byteOffset',0)
    nc={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']];dt={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}[a['componentType']]
    r=np.frombuffer(b,dt,a['count']*nc,o);return (r.reshape(a['count'],nc) if nc>1 else r),a
pr=J['meshes'][0]['primitives'][0];P,_=acc(pr['attributes']['POSITION']);P=P.copy();I,_=acc(pr['indices']);I=I.astype(np.int64).reshape(-1,3)
C,ca=acc(pr['attributes']['COLOR_0']);C=C.astype(np.float32)
if ca['componentType']!=5126:C=C/ (255 if ca['componentType']==5121 else 65535)
q=np.round(P*200).astype(np.int64);_,w=np.unique(q,axis=0,return_inverse=True);w=w.ravel();m=w.max()+1
e=np.concatenate([w[I[:,[0,1]]],w[I[:,[1,2]]]]);G=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(m,m))
n,lab=connected_components(G,directed=False);comp=lab[w]
np.save(out+'_comp.npy',comp);np.save(out+'_P.npy',P);np.save(out+'_C.npy',C[:,:3])
u,cnt=np.unique(comp,return_counts=True);h=u[np.argmax(cnt)];Q=P[comp==h]
print(f.split('/')[-1],'verts',len(P),'islands',n,'hullverts',len(Q),'z %.0f..%.0f'%(Q[:,2].min(),Q[:,2].max()),'y %.1f..%.1f'%(Q[:,1].min(),Q[:,1].max()), 'x',Q[:,0].min(),Q[:,0].max())
