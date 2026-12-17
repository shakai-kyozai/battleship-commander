// ===== 3Dの水兵（試し。先生 2026-12-17「すすめて」「先ほど取り込んだアニメーションをすべて使ってみて」） =====
// 艦内の水兵を3Dの「人形」（tools/crew3d_doll.mjs：球・円柱・カプセルを骨に付けた形、3,572三角形・頂点の色。先生「この動作確認の兵士みたいなスタイルがいい」）でかく。見た目だけ（計算は変えない）。
// 設定の「水兵の3D（試し）」（localStorage bsc_crew3d、URL の ?crew3d・?crew3d=0）。はじめは切。かく範囲は艦内の全部か機関室だけ（bsc_crew3d_sc、C3D.scope）。
// しくみ：模型は1つだけ。水兵ごとに骨の回転を決めて、小さな WebGL のキャンバス（C3D.cell px のこまを cols×rows）の1こまにかき、全部かいたら2Dのキャンバス C3D.c2 へ1回で写す。
//   艦内の図には、前のこまでかいたその人のこまを貼る（1こま遅れ。drawCrew のあとでまとめてかく）。こまが足りない人・光らせている人は今までの2Dの体。
// 動きは Mixamo の動き42本（data/CREW3D.js。tools/crew3d_pack.js、骨の当て方は tools/char3d と同じ）。場面ごとの動きの表は C3D.map（仕事）と C3D.st（歩く・走る・はしご・転ぶ・倒れる など）。
//   1つの場面に動きが2つ以上あるときは、人ごと・C3D.alt 秒ごとに入れかえる。once の動きは1回だけ流して最後の形で止まる。
// 役の色：模型のマゼンタの所（帽子の帯・ネッカチーフ・そでのワッペン）を、その人の班の色にかえる（シェーダーで。C3D.role）。
// 顔：あとで顔の絵を貼れるように、頭の前に板を置いてある（c3dFace(絵)。はじめはかくさない。位置は C3D.face）。
// 模型の帽子に実在の海軍の印はない（公開リポジトリ・架空の海軍の決まり）。
const C3D={on:false,ok:false,fail:false,busy:false,
  scope:'all',              // かく範囲：'all'＝艦内の全部、'eng'＝機関室だけ（CREWMO.rooms と同じ部屋）
  cell:128,cols:8,rows:8,   // こまの大きさ（px）と数。同時に3Dでかける人数＝cols×rows（キャンバスは W px 四方）
  W:1024,sizes:[128,96,64,48],  // こまの大きさは、画面の上の水兵の大きさと人数に合わせて、この中から自動でえらぶ（c3dFit。遠くの図は小さなこまで人数をふやす）
  min:40,                   // 1マスがこれ以上のときだけ（drawCrew の「近く」と同じ）
  fill:.78,                 // こまの高さのうち、立った体が占める割合（手を上げる分をあける）
  foot:.94,                 // 足もとの高さ（こまの上から）
  size:.88,                 // 体の高さ＝水兵の大きさ h×この割合（2Dの体は約0.85）
  blend:.6,                 // 動きのつなぎ（秒）：前の動きを流したまま、次の動きと重ねる
  blendLoco:.5,             // 歩き・走り・階段などの切りかえのつなぎ（足の運びをそろえる）
  blendOnce:.25,            // 倒れる・はしごののぼり始めなど、1回だけの動きへのつなぎ
  loco:{walk:1,run:1,run1:1,stairs:1,hurtRun:1,box:1,wbWalk:1,wbWalk1:1},  // 足で進む動き（つなぎを短く）
  swim:{on:true,tread:.4,swim:.12,edge:.3},  // 泳ぐ：足もとを水面から下へ（体の高さに対して）。立ち泳ぎ・泳ぐ・上がる
  flipClip:{climb:1},       // 取り出した向きが逆の動き（読みこみのときに半回転する）
  turnLad:18,               // はしごへ向き直る速さ（背中を見せるまでを速く）
  side:.5,                  // 横向きのとき、こちらへ少し向ける角度（ラジアン）
  turn:6,                   // 向きを変える速さ
  ink:.012,                 // 輪郭の太さ（体の高さに対して）。0 でなし
  skip:2,                   // 軽い画質（QL.lite）のとき、何こまに1回かきなおすか（人ごとにずらす）
  alt:14,                   // 同じ場面に動きが2つ以上あるとき、何秒ごとに入れかえるか
  loopMix:.35,              // 切り出した動き（cut）をくり返すときの、つなぎ目をまぜる秒
  role:true,                // マゼンタの印を班の色にかえる
  face:{y:.36,w:.62,h:.7,ey:.36,z:.004},  // 顔の板：頭（帽子をふくむ）の高さの下から y（目の高さ）、幅はその高さの頭の幅の w、高さは幅の h、絵の目の高さ（上から）ey、前へ z（体の高さに対して）
  faceOn:false,             // 先生の顔の絵（data/CREW3DX.js）を貼る（人形の模型は目が形なので使わない）。表情は動きと状態で切りかえる（c3dEx）
  blink:4.1,                // まばたき（秒ごと）
  // 仕事（2Dの動きの名前）→ 3Dの動き。'動き' か {c:動き, a:はじめ, b:おわり, once}
  map:{valve:['push2','button','push'],stoke:['button','push1'],shovel:['push1','button'],gauge:['point','pointF','point1'],oil:['kneel','kneelPt'],wrench:['button','push1'],
    helm:['wbIdle'],load:['push1','sumo'],aaload:['push2'],aapoint:['pointF'],chart:['button','lookA'],look:['lookA'],phone:['talk1','secret'],pump:['push2','sumo'],
    tend:['kneel'],kit:['kneelPt'],torp:['push','push1'],pass:['wbDump'],
    hose:['wbIdle'],ext:['pointF'],hammer:['button'],plank:['plant'],shore:['push'],torch:['kneelPt'],crowbar:['sumo'],clamp:['button'],driver:['button'],
    mo_walk:['walk'],mo_wipe:['wipe'],mo_stretch:['stretch'],mo_lookA:['lookA'],mo_talk:['talk','talk1','talk2','secret'],mo_crouch:['kneel','kneelPt'],mo_drink:['idle'],
    _work:['button','push2']},
  // 仕事のほかの場面
  st:{walk:['walk'],run:['run1','run'],climb:['climb','climb','climbW'],climbIn:[{c:'climbIn',a:.1,once:1}],climbTop:[{c:'climbTop',a:.9,once:1}],stairs:['stairs'],swim:['swim'],tread:['tread'],swimEdge:[{c:'swimEdge',a:.4,once:1}],
    cart:['wbWalk','wbWalk1'],cartIdle:['wbIdle'],stretcher:['wbWalk','wbWalk1'],stretcherIdle:['wbIdle'],carry:['box'],carryIdle:[{c:'box',a:0,b:.12}],flee:['run1'],cower:['kneel'],
    pcHurtRun:['hurtRun'],pcHurtIdle:['hurtIdle'],
    fall:[{c:'hitFall',once:1}],swept:[{c:'hitCar',a:2.6,once:1}],tilt:[{c:'hitFall',once:1}],hurt:[{c:'hitLeg',b:1.6,once:1}],hit:[{c:'hitCar',a:2.5,once:1}],lay:['lay'],
    dead:[{c:'dying',once:1},{c:'dying1',once:1},{c:'hitCar',a:2.5,once:1}],
    idle:['idle','idle','lookA','stretch'],talk:['talk1','talk','talk2','secret'],yell:['yell'],stop:[{c:'stop',a:1.1,once:1}]},
  // 先生 2026-12-17：Hit By Car＝水密扉などにぶつかった・戦死、Hit To The Legs＝負傷（起き上がる所は入れない）、Injured Run・Injured Idle＝士官（プレイヤー）の負傷、
  //   Jogging With Box＝砲弾・荷物を運ぶ、Sumo High Pull＝重いものを引っぱる仕事、Wheelbarrow＝担架
  pcHurt:50,                // 士官の体力がこれより少ないと、負傷した歩き・立ち姿（Injured Run・Injured Idle）
  hitWin:.6,                // 飛んできた扉・板に当たった（m.bhHit）のと、負傷・戦死の時刻のずれがこの秒以内なら Hit By Car
  ms:0,n:0,q:[]};
const C3S=new WeakMap();
function c3dWant(){if(/[?&]crew3d=0/.test(location.search))return false;if(/[?&]crew3d/.test(location.search))return true;try{return localStorage.getItem('bsc_crew3d')==='1'}catch(e){return false}}
try{const v=localStorage.getItem('bsc_crew3d_sc');if(v==='eng'||v==='all')C3D.scope=v}catch(e){}
function c3dSet(on){C3D.on=!!on;try{localStorage.setItem('bsc_crew3d',on?'1':'0')}catch(e){}if(on)c3dInit()}
function c3dScope(v){C3D.scope=v==='eng'?'eng':'all';try{localStorage.setItem('bsc_crew3d_sc',C3D.scope)}catch(e){}}
function c3dInit(){if(C3D.ok||C3D.fail||C3D.busy)return;if(typeof T3==='undefined'||typeof CREW3D==='undefined'){C3D.fail=true;return}
  C3D.busy=true;const T=T3;
  try{const cv=document.createElement('canvas');cv.width=C3D.W;cv.height=C3D.W;
    const R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
    R.setClearColor(0,0);R.outputColorSpace=T.SRGBColorSpace;R.setPixelRatio(1);R.setScissorTest(true);
    const sc=new T.Scene();sc.add(new T.HemisphereLight(0xf4f1ea,0x4a4540,2.2));const dl=new T.DirectionalLight(0xffffff,1.6);dl.position.set(2,4,6);sc.add(dl);
    const bin=Uint8Array.from(atob(CREW3D.glb),c=>c.charCodeAt(0)).buffer;
    const ld=new T.GLTFLoader();ld.setMeshoptDecoder(T.MeshoptDecoder);
    ld.parse(bin,'',gl=>{try{c3dSetup(T,R,sc,cv,gl.scene)}catch(e){console.warn('crew3d',e);C3D.fail=true}C3D.busy=false},e=>{console.warn('crew3d',e);C3D.fail=true;C3D.busy=false})}
  catch(e){console.warn('crew3d',e);C3D.fail=true;C3D.busy=false}}
function c3dSetup(T,R,sc,cv,root){
  const nm=b=>b.name.replace(/^mixamorig:?/,''),bones={};let mesh=null;
  root.traverse(o=>{if(o.isBone&&!bones[nm(o)])bones[nm(o)]=o;if(o.isSkinnedMesh&&!mesh)mesh=o});if(!mesh||!bones.Hips)throw new Error('骨がありません');
  mesh.frustumCulled=false;const mat=mesh.material;C3D.mat=mat;C3D.tex0=mat&&mat.map;
  // 役の色：マゼンタ（赤と青が強く、緑が弱い）の所を uRole の色に。明るさは元の絵の赤・青の強さ
  const role={value:new T.Color(1,0,1)};
  if(mat){mat.envMapIntensity=0;mat.onBeforeCompile=s=>{s.uniforms.uRole=role;s.fragmentShader='uniform vec3 uRole;\n'+s.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n{vec3 c=diffuseColor.rgb;float mg=clamp((min(c.r,c.b)-c.g*1.6)*3.0,0.0,1.0);diffuseColor.rgb=mix(c,uRole*max(.35,max(c.r,c.b)),mg);}')};mat.needsUpdate=true}
  for(const k in CREW3D.fing){const b=bones[k],v=CREW3D.fing[k];if(b)b.quaternion.set(v[0],v[1],v[2],v[3])}
  // 腰の高さの差（世界の上向き）を、腰の親の中の向きに直しておく
  root.updateMatrixWorld(true);const H=bones.Hips,par=H.parent,wp=new T.Vector3();H.getWorldPosition(wp);
  const a=par.worldToLocal(wp.clone()),b=par.worldToLocal(wp.clone().add(new T.Vector3(0,1,0)));const up=b.sub(a);
  const box=new T.Box3().setFromObject(mesh);const Hm=box.max.y-box.min.y,hh=wp.y-box.min.y;
  // 輪郭：同じ骨で動く裏返しの殻を、法線の向きに少しふくらませる
  if(C3D.ink>0){const sh=mesh.clone();const m=new T.MeshBasicMaterial({color:0x1d2024,side:1});const w=C3D.ink*Hm;
    m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\ntransformed+=normalize(objectNormal)*'+w.toFixed(5)+';')};
    sh.material=m;sh.frustumCulled=false;mesh.parent.add(sh)}
  // 顔の板（あとで顔の絵を貼る）：頭の骨に強く付いた頂点の箱から、顔の前の位置を決めて、頭の骨の子にする
  let faceM=null;try{const G=mesh.geometry,P=G.attributes.position,SI=G.attributes.skinIndex,SW=G.attributes.skinWeight,hi=mesh.skeleton.bones.indexOf(bones.Head),v=new T.Vector3(),L=[];
    for(let i=0;i<P.count;i++){let w=0;for(let j=0;j<4;j++)if(SI.getComponent(i,j)===hi)w+=SW.getComponent(i,j);if(w<.5)continue;v.fromBufferAttribute(P,i);if(mesh.applyBoneTransform)mesh.applyBoneTransform(i,v);else if(mesh.boneTransform)mesh.boneTransform(i,v);v.applyMatrix4(mesh.matrixWorld);L.push(v.clone())}
    if(L.length>20){const hb=new T.Box3().setFromPoints(L),hH=hb.max.y-hb.min.y,F=C3D.face,y=hb.min.y+hH*F.y;
      // 顔の帯（目の高さのまわり）の頂点：横のまん中・頭の幅・いちばん前
      const hp=new T.Vector3();bones.Head.getWorldPosition(hp);const cx=hp.x,B=L.filter(p=>Math.abs(p.y-y)<hH*.1),D=B.map(p=>Math.abs(p.x-cx)).sort((a,b)=>a-b),hw=D[Math.floor(D.length*.8)]||hH*.3;
      let z=-9;for(const p of L)if(Math.abs(p.y-y)<hH*.22&&Math.abs(p.x-cx)<hw*.5)z=Math.max(z,p.z);// 帽子のリボンは外す（横のはしの2割）・鼻の先より前
      // 顔のまるみに合わせて、板を横に曲げる（半径＝頭の幅の半分）
      const W=hw*2*F.w,Hp=W*F.h,gm=new T.PlaneGeometry(W,Hp,8,1),pa=gm.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i);pa.setZ(i,-(x*x)/(2*hw))}pa.needsUpdate=true;
      faceM=new T.Mesh(gm,new T.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
      faceM.position.set(cx,y-(.5-F.ey)*Hp,z+Hm*F.z);faceM.visible=false;faceM.renderOrder=2;root.add(faceM);root.updateMatrixWorld(true);bones.Head.attach(faceM)}}catch(e){console.warn('crew3d face',e)}
  const piv=new T.Group();root.position.set(-wp.x,0,-wp.z);piv.add(root);sc.add(piv);
  // 床の下にもぐらないように（Hit By Car・Hit To The Legs などは、取り出した腰の高さが低く、体が床の下に入る）：骨ごとに、その骨に付いた頂点のはしの点をとっておき、
  //   かくたびに体のいちばん下が床（立った形のいちばん下）より下なら持ち上げる（c3dGround）
  try{piv.updateMatrixWorld(true);const G=mesh.geometry,P=G.attributes.position,SI=G.attributes.skinIndex,SW=G.attributes.skinWeight,SB=mesh.skeleton.bones,v=new T.Vector3(),inv=new T.Matrix4(),pts=SB.map(()=>[]);
    for(let i=0;i<P.count;i++){let bi=-1,bw=0;for(let j=0;j<4;j++){const w=SW.getComponent(i,j);if(w>bw){bw=w;bi=SI.getComponent(i,j)}}if(bi<0)continue;v.fromBufferAttribute(P,i).applyMatrix4(mesh.matrixWorld);pts[bi].push(v.clone())}
    const D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[1,1,1],[1,1,-1],[1,-1,1],[1,-1,-1],[-1,1,1],[-1,1,-1],[-1,-1,1],[-1,-1,-1]];
    const GP=[];let fl=1e9;SB.forEach((bn,bi)=>{const L=pts[bi];if(!L.length)return;inv.copy(bn.matrixWorld).invert();const loc=L.map(q=>q.clone().applyMatrix4(inv)),keep=new Set();
      for(const d of D){let best=null,bs=-1e9;for(const q of loc){const s=q.x*d[0]+q.y*d[1]+q.z*d[2];if(s>bs){bs=s;best=q}}keep.add(best)}
      GP.push([bn,[...keep]]);for(const q of L)fl=Math.min(fl,q.y)});
    C3D.gp=GP;C3D.floor=fl;C3D.gv=new T.Vector3()}catch(e){console.warn('crew3d ground',e)}
  const V=Hm/C3D.fill,bot=box.min.y-V*(1-C3D.foot),cam=new T.OrthographicCamera(-V/2,V/2,bot+V,bot,.1,40);cam.position.set(0,0,10);cam.lookAt(0,0,0);
  // 動きの表をほどく（x・y・z は Int16、w は計算）
  const clips={};for(const k in CREW3D.clips){const c=CREW3D.clips[k];const dq=new Int16Array(Uint8Array.from(atob(c.q),x=>x.charCodeAt(0)).buffer),dy=new Int16Array(Uint8Array.from(atob(c.y),x=>x.charCodeAt(0)).buffer);clips[k]={n:c.n,d:c.d,cut:!!c.cut,q:dq,y:dy}}
  // 向きが逆の動き（Climbing Ladder は体が奥を向いて取り出されていた）は、腰の回転を上向きの軸のまわりに半回転してそろえる（C3D.flipClip）
  {const u=up.clone().normalize(),nb=CREW3D.bones.length,hi=CREW3D.bones.indexOf('Hips');
    for(const k in C3D.flipClip){const C=clips[k];if(!C||hi<0)continue;for(let i=0;i<C.n;i++){const o=(i*nb+hi)*3,bx=C.q[o]/32767,by=C.q[o+1]/32767,bz=C.q[o+2]/32767,bw=Math.sqrt(Math.max(0,1-bx*bx-by*by-bz*bz));
      let x=u.x*bw+u.y*bz-u.z*by,y=-u.x*bz+u.y*bw+u.z*bx,z=u.x*by-u.y*bx+u.z*bw,w=-(u.x*bx+u.y*by+u.z*bz);if(w<0){x=-x;y=-y;z=-z}
      C.q[o]=Math.round(x*32767);C.q[o+1]=Math.round(y*32767);C.q[o+2]=Math.round(z*32767)}}}
  const BL=CREW3D.bones.map(k=>bones[k]||null);
  // つなぎで姿勢をくらべる骨（指・先のはしは見ない）と、はじめとおわりが合わない動きの印（くり返すときにつなぎ目をまぜる）
  C3D.bw=CREW3D.bones.map(k=>/Hand[A-Z]|Thumb|Index|Middle|Ring|Pinky|HeadTop|Toe_End/.test(k)?0:1);C3D.nb=BL.length;
  {const A=new Float32Array(BL.length*4+1),B=new Float32Array(BL.length*4+1),f=CREW3D.fps;
    for(const k in clips){const C=clips[k];if(C.cut||C.n<4)continue;let mx=0;
      for(let i=1;i<C.n;i++){c3dAt(C,(i-1)/f,A,false);c3dAt(C,i/f,B,false);mx=Math.max(mx,c3dDist(A,B))}
      c3dAt(C,0,A,false);c3dAt(C,(C.n-1)/f,B,false);if(c3dDist(A,B)>mx*2+20)C.cut=true}}
  const c2=document.createElement('canvas');c2.width=cv.width;c2.height=cv.height;
  Object.assign(C3D,{c2,x2:c2.getContext('2d'),T,R,sc,cv,cam,piv,H,lp:H.position.clone(),up:up.multiplyScalar(hh),Hm,clips,BL,nb:BL.length,ok:true,uRole:role,faceM,colC:{},
    owner:new Array(C3D.cols*C3D.rows).fill(null),pose:new Float32Array(BL.length*4+1),tmp:new Float32Array(BL.length*4+1),tmp2:new Float32Array(BL.length*4+1)});
  if(C3D.faceSrc)c3dFace(C3D.faceSrc);else c3dExtra()}
// 負傷の色の絵（先生の負傷の模型の色の絵。形と UV はもとの水兵と同じなので、色の絵だけを入れかえる）と、顔の絵（表情×10人）を読む
function c3dExtra(){if(typeof CREW3DX==='undefined'||!C3D.ok)return;const T=C3D.T,X=CREW3DX,b=C3D.tex0;C3D.injT={};
  if(b)for(const k in X.inj){const im=new Image();im.onload=()=>{const t=new T.CanvasTexture(im);t.flipY=b.flipY;t.colorSpace=b.colorSpace;t.wrapS=b.wrapS;t.wrapT=b.wrapT;t.needsUpdate=true;C3D.injT[k]=t};im.src=X.inj[k]}
  const F=C3D.faceM,A=X.face;if(!F||!A||!C3D.faceOn)return;const im=new Image();
  im.onload=()=>{const M=F.material;if(M.map)M.map.dispose();const t=new T.CanvasTexture(im);t.colorSpace=T.SRGBColorSpace;t.repeat.set(1/A.n,1/A.exp.length);t.needsUpdate=true;M.map=t;M.needsUpdate=true;C3D.fa=A};im.src=A.src}
// この人の負傷の絵：'L' 軽傷・'M' 中傷・'H' 重傷・'B' やけど・null（流血の表現が切のときは使わない）
//   負傷者（S.hurt）：火・蒸気＝やけど、重い傷＝重傷、軽い傷＝中傷。戦死（S.dead）：火・蒸気＝やけど、ほか＝重傷。
//   働いている水兵：近くの被弾の血をあびた（dirt の blood）＝軽傷。士官：体力（p.hp）とすす
function c3dInj(key){if(!key||!C3D.injT||typeof GORE_ON!=='undefined'&&!GORE_ON)return null;const burn=c=>c==='fire'||c==='steam';
  if(key.sev)return burn(key.cause)?'B':key.sev==='H'?'H':'M';
  if(key.p){const p=key.p,hp=p.hp==null?100:p.hp,so=p.dirt&&p.dirt.soot?p.dirt.soot.a:0;if(hp>=80)return null;if(so>.5&&hp<60)return 'B';return hp<25?'H':hp<50?'M':'L'}
  if('alive' in key){const B=key.dirt&&key.dirt.blood;return B&&B.a>.55?'L':null}
  if(key.cause!=null)return burn(key.cause)?'B':'H';return null}
// 表情（CREW3DX.face.exp の段）：0 ふつう・1 集中・2 話す・3 さけぶ・4 おどろく・5 ひと息（目を閉じる）・6 おびえる・7 泳ぐ（息をこらえる）
const C3EX={swim:7,tread:7,swimEdge:1,yell:3,talk:2,talk1:2,talk2:2,secret:2,hitFall:4,hitCar:4,hitLeg:4,dying:4,dying1:4,hurtIdle:6,hurtRun:6,wipe:5,stretch:5,lay:5,
  button:1,push:1,push1:1,push2:1,sumo:1,point:1,point1:1,pointF:1,kneel:1,kneelPt:1,wbIdle:1,wbDump:1,wbWalk:1,wbWalk1:1,plant:1,run:1,run1:1,box:1,climb:1,climbW:1,climbIn:1,climbTop:1,stairs:1};
// 顔の絵のこま（段×16＋列。列＝人ごとに決まった顔）。-1＝貼らない
function c3dEx(key,sp){if(!C3D.fa||!key)return -1;const id=key.id!=null?key.id:0,col=((id%C3D.fa.n)+C3D.fa.n)%C3D.fa.n;let r=C3EX[sp.c];if(r==null)r=0;
  if(key.sev)r=sp.c==='lay'?(key.sev==='H'?5:6):4;              // 負傷者：倒れる間はおどろき、そのあと重い傷は目を閉じ、軽い傷はおびえる
  else if(!('alive' in key)&&!key.p&&key.cause!=null)r=sp.once&&S.t-(key.t||0)<1?4:5;  // 戦死：倒れはじめはおどろき、そのあと目を閉じる
  else if(key.scare&&key.scare.until>S.t)r=key.scare.k==='fall'?4:6;
  else if(key.p&&key.p.hp!=null&&key.p.hp<35&&r<2)r=6;
  if(r<2&&((S.t+id*1.37)%C3D.blink)<.13)r=5;                     // まばたき
  return r*16+col}
// 顔の絵を貼る（先生の顔の絵ができたら。src＝canvas・img・絵の URL。null でかくす）。今は全員同じ顔
function c3dFace(src){C3D.faceSrc=src;C3D.fa=null;const F=C3D.faceM;if(!C3D.ok||!F)return;const T=C3D.T,M=F.material;
  if(!src){F.visible=false;return}
  const set=im=>{if(M.map)M.map.dispose();M.map=new T.CanvasTexture(im);M.map.colorSpace=T.SRGBColorSpace;M.needsUpdate=true;F.visible=true};
  if(typeof src==='string'){const im=new Image();im.onload=()=>set(im);im.src=src}else set(src)}
// 動きの名前をそろえる：'動き' → {c,a,b,once,k}
function c3dSpec(v){if(v&&v.k)return v;const o=typeof v==='string'?{c:v}:Object.assign({},v);o.k=o.c+'|'+(o.a||'')+'|'+(o.b||'')+'|'+(o.once?1:'');return o}
(function(){const f=L=>{for(const k in L)L[k]=L[k].map(c3dSpec)};f(C3D.map);f(C3D.st)})();
function c3dPick(L,m){if(!L||!L.length)return null;if(L.length<2)return L[0];const id=m&&m.id!=null?m.id:0;return L[(id+Math.floor((S.t+id*3.7)/C3D.alt))%L.length]}
// 1つの時刻の姿勢（wrap＝最後のこまのあとは最初のこまへ）
function c3dAt(C,tt,out,wrap){const nb=C3D.nb,f=CREW3D.fps;const p=Math.max(0,Math.min(C.n-1e-6,tt*f)),i=Math.floor(p),u=p-i,j=wrap?(i+1)%C.n:Math.min(C.n-1,i+1);
  for(let k=0;k<nb;k++){let o=(i*nb+k)*3,x0=C.q[o]/32767,y0=C.q[o+1]/32767,z0=C.q[o+2]/32767,w0=Math.sqrt(Math.max(0,1-x0*x0-y0*y0-z0*z0));
    o=(j*nb+k)*3;let x1=C.q[o]/32767,y1=C.q[o+1]/32767,z1=C.q[o+2]/32767,w1=Math.sqrt(Math.max(0,1-x1*x1-y1*y1-z1*z1));
    if(x0*x1+y0*y1+z0*z1+w0*w1<0){x1=-x1;y1=-y1;z1=-z1;w1=-w1}
    let x=x0+(x1-x0)*u,y=y0+(y1-y0)*u,z=z0+(z1-z0)*u,w=w0+(w1-w0)*u;const n=Math.hypot(x,y,z,w)||1;out[k*4]=x/n;out[k*4+1]=y/n;out[k*4+2]=z/n;out[k*4+3]=w/n}
  out[nb*4]=(C.y[i]+(C.y[j]-C.y[i])*u)/20000}
// 動き spec の t 秒の姿勢を out（骨ごとの x,y,z,w と、最後に腰の高さ）に
//   once：1回だけ（a から t 秒、終わりで止まる）。切り出した動き・はじめとおわりを決めた動き：つなぎ目をまぜてくり返す。そのほか：そのままくり返す
function c3dPose(spec,t,out){const C=C3D.clips[spec.c];if(!C)return false;
  const a=spec.a||0,b=Math.min(C.d,spec.b||C.d);
  if(spec.once){c3dAt(C,Math.min(b,a+Math.max(0,t)),out,false);return true}
  if(spec.a!=null||spec.b!=null||C.cut){const w=Math.min(C3D.loopMix,(b-a)/4),L=b-a-w,s=((t%L)+L)%L;
    if(s<w){c3dAt(C,b-w+s,out,false);c3dAt(C,a+s,C3D.tmp,false);c3dMix(out,C3D.tmp,s/w,out)}else c3dAt(C,a+s,out,false);return true}
  c3dAt(C,((t%C.d)+C.d)%C.d,out,true);return true}
function c3dMix(A,B,u,out){const nb=C3D.nb;for(let k=0;k<nb;k++){const o=k*4;let s=A[o]*B[o]+A[o+1]*B[o+1]+A[o+2]*B[o+2]+A[o+3]*B[o+3]<0?-1:1;
    let x=A[o]+(B[o]*s-A[o])*u,y=A[o+1]+(B[o+1]*s-A[o+1])*u,z=A[o+2]+(B[o+2]*s-A[o+2])*u,w=A[o+3]+(B[o+3]*s-A[o+3])*u;const n=Math.hypot(x,y,z,w)||1;out[o]=x/n;out[o+1]=y/n;out[o+2]=z/n;out[o+3]=w/n}
  out[nb*4]=A[nb*4]+(B[nb*4]-A[nb*4])*u}
// この場所（マス c,d）を3Dでかく範囲か
function c3dIn(c,d){if(C3D.scope!=='eng')return true;const id=roomAt(S,c,d),R=id&&S.SH.byId[id];return !!(R&&typeof CREWMO!=='undefined'&&CREWMO.rooms[R.t])}
function c3dReady(o){return C3D.on&&C3D.ok&&!C3D.inner&&!!o&&o.cs>=C3D.min&&!!S}
// この水兵を3Dでかくか（仕事の絵）
function c3dUse(q,o,rid){if(!c3dReady(o)||!q.w||q.w.rot||q.chunk)return false;const R=S.SH&&S.SH.byId[rid];if(!R)return false;
  if(C3D.scope==='eng'&&!(typeof CREWMO!=='undefined'&&CREWMO.rooms[R.t]))return false;const m=q.m;if(m.scare&&m.scare.until>S.t)return false;if(typeof hlOn==='function'&&hlOn(m.id))return false;return true}
// 仕事のほかの絵（歩く・はしご・立っている など）
function c3dMine(m){return !!(m&&Array.isArray(m.path)&&m.alive&&c3dReady(C3D.o)&&c3dIn(m.c,m.d)&&!(typeof hlOn==='function'&&hlOn(m.id)))}
function c3dKey(q){if(q.w.tool&&RGM[q.w.tool])return q.w.tool;if(q.dcw)return RG_DC[q.w.prop]||null;return q.w.a==='stoke'&&q.w.prop==='shovel'?'shovel':RG_ACT[q.w.a]||null}
function c3dCell(st){const O=C3D.owner,now=C3D.n;if(st.cell!=null&&O[st.cell]===st)return st.cell;
  // あいているこま、なければ、この図でまだかいていない人のうち、いちばん長く見ていない人のこまを使う
  let best=-1,bs=now;for(let i=0;i<O.length;i++){if(!O[i]){best=i;break}if(O[i].seen<bs){bs=O[i].seen;best=i}}if(best<0)return -1;
  if(O[best])O[best].cell=null;O[best]=st;st.cell=best;st.drawn=false;return best}
function c3dSt(key){let st=C3S.get(key);if(!st){st={from:new Float32Array(C3D.nb*4+1),last:new Float32Array(C3D.nb*4+1),k:null,bt:-9,yaw:null,cell:null,drawn:false,seen:0,mvT:-9,ladT:-9,flT:null};C3S.set(key,st)}return st}
// 3Dの体を1人かく：spec の動きの t 秒、向き f（-1 左・1 右・0 正面・2 うしろ）、足もと (x,y)、大きさ h、班の色 col。
//   前のこまの絵を今の変換のまま貼る（呼ぶ側の回転・ずらしがそのまま効く）。まだ絵がないときは false（2Dでかく）
function c3dFig(key,x,y,h,col,spec,t,f){if(!spec||!C3D.clips[spec.c])return false;
  // 画面の外の人はかかない（こまを使わない）。呼ぶ側が回しているときは位置がわからないので調べない
  {const M=g.getTransform();if(!M.b&&!M.c){if(typeof offV==='function'&&offV(x-h,y-h*1.4,h*2,h*1.6))return true;
    // 図の枠（VB）がない図（応急指揮所の盤など）は、キャンバスの外の人をかかない
    const X=M.a*x+M.e,Y=M.d*y+M.f,R=Math.abs(M.a)*h*1.2;if(X<-R||Y<-R||X>cv.width+R||Y>cv.height+R*1.5)return true}}
  {const M=g.getTransform();C3D.need=Math.max(C3D.need||0,h*C3D.size/C3D.fill*Math.hypot(M.a,M.b));C3D.want=(C3D.want||0)+1}
  const st=c3dSt(key);st.seen=C3D.n;const cell=c3dCell(st);if(cell<0)return false;
  if(st.qn!==C3D.n){st.qn=C3D.n;C3D.q.push({st,spec,key:spec.k,t,f,col,inj:c3dInj(key),ex:c3dEx(key,spec)})}if(!st.drawn)return false;
  const c=C3D.cell,sx=(cell%C3D.cols)*c,sy=Math.floor(cell/C3D.cols)*c,k=h*C3D.size/(c*C3D.fill);
  g.drawImage(C3D.c2,sx,sy,c,c,x-c*k/2,y-c*C3D.foot*k,c*k,c*k);return true}
// 体のいちばん下が床より下なら持ち上げる（泳ぐ・はしごの動きはそのまま）
function c3dGround(spec){const P=C3D.piv;P.position.y=0;if(!C3D.gp||C3D.noGround[spec.c])return;P.updateMatrixWorld(true);const v=C3D.gv;let mn=1e9;
  for(const [bn,L] of C3D.gp){const M=bn.matrixWorld;for(const q of L){v.copy(q).applyMatrix4(M);if(v.y<mn)mn=v.y}}if(mn<C3D.floor-1e-3)P.position.y=C3D.floor-mn}
C3D.noGround={swim:1,tread:1,swimEdge:1,climb:1,climbW:1,climbIn:1,climbTop:1};
// 飛んできた水密扉・隔壁の板に当たって負傷・戦死した人か（rules_sim.js の bhDebStep が m.bhHit に時刻を入れる）
function c3dHitBy(id,t){const m=S.crew&&S.crew.find(q=>q.id===id);return !!(m&&m.bhHit!=null&&Math.abs(t-m.bhHit)<C3D.hitWin)}
// 3Dで箱を持つ形でかいている、砲弾を運ぶ水兵か（game.js が台車のかわりに、かかえた砲弾をかく）
//   答えは向き（-1・1）か 0
function c3dBoxed(m){const st=C3S.get(m);return st&&st.box!=null&&C3D.n-st.box<=2&&st.drawn&&C3D.n-st.seen<=2?(st.dir||1):0}
// 人ごとの時刻（同じ動きでもずれる）
function c3dT(m){const id=m&&m.id!=null?m.id:0;return S.t*(1+((id*.618)%1)*.12)+((id*.731)%1)*7.3}
// 話している（ふきだし）か：'yell'＝さけぶ、'talk'＝話す、null
function c3dSays(m){const B=S.bub;if(!B)return null;for(const b of B){if(b.who!=='crew'||b.id!==m.id||S.t<b.t0||S.t>b.t0+2.4)continue;
  const L=typeof PANICL!=='undefined'?PANICL:{};return (L.brave||[]).includes(b.text)||(L.flee||[]).includes(b.text)||(L.fall||[]).includes(b.text)||/！$/.test(b.text||'')?'yell':'talk'}return null}
// 歩いている人の動き：運ぶ・台車・逃げる・はしご・階段・走る・歩く
function c3dMove(m,run){const sc=m.scare&&m.scare.until>S.t?m.scare:null,nx=m.path&&m.path[0];
  if(sc&&sc.k==='flee')return C3D.st.flee;if(m.carry==='h'||m.carry==='b')return C3D.st.stretcher;if(m.carry===1){C3S.get(m)&&(C3S.get(m).box=C3D.n);return C3D.st.carry}if(typeof CARTL!=='undefined'&&CARTL.has(m.id))return C3D.st.cart;
  if(nx&&nx.lad&&typeof stairSame==='function'&&stairSame(m.c,m.d,nx.d))return nx.d<m.d?C3D.st.stairs:C3D.st.walk;
  return run?C3D.st.run:C3D.st.walk}
function c3dDir(m,st){const nx=m.path&&m.path[0];const d=nx?Math.sign(nx.c-m.c):0;if(d)st.dir=d;return st.dir||1}
// ===== 仕事の絵（rgTry を包む） =====
{const _rt=rgTry;rgTry=function(q,o,rid,h,cost,col){
  if(!c3dUse(q,o,rid))return _rt(q,o,rid,h,cost,col);
  const key=c3dKey(q),m=q.m,spec=c3dPick((key&&C3D.map[key])||C3D.map._work,m);
  // 向き：2Dの体と同じ決め方（mot.f）。RGM を呼ぶのは crewmo の流れ（MOST）を進めるためでもある
  m.ph=m.ph!=null?m.ph:((m.id*.731)%1);let f=1;try{if(key&&RGM[key]){const mot=RGM[key](S.t,m,rgCtx(key,rid));if(mot)f=rgFace(q,o,rid,mot)}}catch(e){}
  const FL=typeof MOST==='function'?MOST(m).fl:null;let t=c3dT(m),sp=1;
  if(key==='mo_walk'&&FL&&FL.sp!=null)sp=Math.max(.6,Math.min(1.4,FL.sp/.22));
  else if(FL&&FL.k==='idle'&&FL.u!=null&&FL.dur)t=FL.u*FL.dur;
  if(c3dFig(m,q.x,q.y,h,col,spec,t*sp,f))return true;
  C3D.inner=true;try{return _rt(q,o,rid,h,cost,col)}finally{C3D.inner=false}}}
// ===== 歩く・走る（rgWalk を包む）・はしご（rgClimb を包む） =====
{const _rw=rgWalk;rgWalk=function(x,y,h,cost,col,m,dir,run,tw){
  if(c3dMine(m)){const st=c3dSt(m);st.mvT=S.t;st.dir=dir||st.dir;if(c3dFig(m,x,y,h,col,c3dPick(c3dMove(m,run),m),c3dT(m),dir||1))return}
  C3D.inner=true;try{return _rw.apply(this,arguments)}finally{C3D.inner=false}}}
function c3dLad(m){const st=c3dSt(m),nx=m.path&&m.path[0];st.mvT=S.t;const fresh=S.t-st.ladT>.4;if(fresh)st.lad0=S.t;st.ladT=S.t;
  const up=nx&&nx.d<m.d,f=nx?Math.max(0,Math.min(1,m.stepT/((DATA.crew.ladder||1)+(nx.door?DES.wall.door:0)))):0;
  if(S.t-st.lad0<1.1&&up)return [C3D.st.climbIn[0],S.t-st.lad0];
  if(up&&!(m.path[1]&&m.path[1].lad)&&f>.55)return [C3D.st.climbTop[0],(f-.55)/.45*1.6];
  return [c3dPick(C3D.st.climb,m),up?c3dT(m):-c3dT(m)]}
{const _rc=rgClimb;rgClimb=function(x,y,h,cost,col,m,tw,down){
  if(c3dMine(m)){const [sp,t]=c3dLad(m);if(c3dFig(m,x,y,h,col,sp,t,2))return}
  C3D.inner=true;try{return _rc.apply(this,arguments)}finally{C3D.inner=false}}}
// ===== 士官（プレイヤーの分身・自動の役の士官。先生 2026-12-17「プレイヤーキャラクターに当てはめて動作確認」） =====
// pcMoDraw（crewmo.js：物理で動く士官の体）と、はしごの rgClimb を包む。模型は水兵と同じ（士官の制服の模型はまだない）。印の色は役の色（PCCOL）。C3D.pc＝false で今までの体
C3D.pc=true;C3D.pcKeys=[];
function c3dPcKey(i){return C3D.pcKeys[i]||(C3D.pcKeys[i]={id:900+i})}
function c3dPcOn(o){return C3D.pc&&c3dReady(o||C3D.o)}
{const _pm=pcMoDraw;pcMoDraw=function(x,y,ang,h,p,r,i,walk,run,tw){
  if(!p||h<14||!c3dPcOn())return _pm.apply(this,arguments);
  const key=c3dPcKey(i),st=c3dSt(key),P=p.ph||{},sp=Math.abs(p.vx||0),dir=sp>.02?(p.vx<0?-1:1):(st.dir||p.dir||1);st.dir=dir;
  let spec,t=c3dT(key),f=dir;
  if(P.trip){if(st.trT==null)st.trT=S.t;spec=C3D.st.tilt[0];t=S.t-st.trT}else st.trT=null;
  if(!spec&&P.air)spec={c:'climbIn',a:.6,b:1.2,k:'air'};
  if(!spec&&p.carry==='shell')spec=walk?C3D.st.carry[0]:C3D.st.carryIdle[0];
  const hurt=p.hp!=null&&p.hp<C3D.pcHurt;
  if(!spec&&p.hose){spec=p.mv&&p.mv.spr?c3dSpec('pointF'):walk?C3D.st.walk[0]:C3D.st.cartIdle[0]}
  if(!spec&&walk&&hurt){spec=C3D.st.pcHurtRun[0];t*=Math.max(.5,Math.min(1.4,sp/.7))}
  if(!spec&&walk&&run){spec=C3D.st.run[0];t*=Math.max(.6,Math.min(1.6,sp/.9))}
  if(!spec&&walk){spec=C3D.st.walk[0];t*=Math.max(.5,Math.min(1.6,sp/.5))}
  if(!spec&&p.working){spec=c3dPick(C3D.map._work,key);f=0}
  if(!spec){const say=c3dSays({id:p.id});spec=say?c3dPick(C3D.st[say],key):hurt?C3D.st.pcHurtIdle[0]:c3dPick(C3D.st.idle,key);f=0}
  if(walk)st.mvT=S.t;
  key.p=p;g.save();g.translate(x,y);g.rotate(ang);const ok=c3dFig(key,0,0,h,PCCOL[r],spec,t,f);g.restore();if(ok)return true;
  C3D.inner=true;try{return _pm.apply(this,arguments)}finally{C3D.inner=false}}}
{const _rc=rgClimb;rgClimb=function(x,y,h,cost,col,m,tw,down){
  if(m&&!Array.isArray(m.path)&&cost===CA_OFF&&m.id!=null&&m.id<9&&c3dPcOn()){const key=c3dPcKey(m.id);key.p=m;if(c3dFig(key,x,y,h,col,c3dPick(C3D.st.climb,key),c3dT(key),2))return}
  return _rc.apply(this,arguments)}}
// 士官は、近くの図（RIG.k）より遠いときも、はしごを rgClimb でかく（3Dのときだけ）
{const _ob=drawOfficerBodies;drawOfficerBodies=function(o){if(!c3dPcOn(o))return _ob.apply(this,arguments);const k0=RIG.k;RIG.k=Math.min(k0,C3D.min);try{return _ob.apply(this,arguments)}finally{RIG.k=k0;C3D.pcCur=null}}}
// 物理で動かない士官は caDraw でかかれるので、いまかいている士官を覚えておく（pcXY は士官ごとに最初に呼ばれる）
{const _xy=pcXY;pcXY=function(o,p){if(S&&S.pc)for(let i=0;i<ROLES.length;i++)if(S.pc[ROLES[i]]===p){C3D.pcCur={p,i,r:ROLES[i]};break}return _xy.apply(this,arguments)}}
function c3dPcPose(pose,h,col){const c=C3D.pcCur,p=c.p,key=c3dPcKey(c.i);key.p=p;const st=c3dSt(key),nx=p.path&&p.path[0],vx=p.vx||0;
  const dir=nx?Math.sign(nx.c-p.c)||st.dir||1:Math.abs(vx)>.02?Math.sign(vx):st.dir||1;st.dir=dir;let spec=null,t=c3dT(key),f=dir;
  if(pose==='c1'||pose==='c2'){spec=c3dPick(C3D.st.climb,key);f=2}
  else if(/^[rw]/.test(pose)&&p.hp!=null&&p.hp<C3D.pcHurt&&p.carry!=='shell')spec=C3D.st.pcHurtRun[0];
  else if(/^r/.test(pose))spec=C3D.st.run[0];
  else if(/^w/.test(pose))spec=p.carry==='shell'?C3D.st.carry[0]:C3D.st.walk[0];
  else if(pose==='k1'||pose==='k2'){spec=c3dPick(C3D.map._work,key);f=0}
  else if(pose==='up')spec={c:'climbIn',a:.6,b:1.2,k:'air'};
  else{spec=p.carry==='shell'?C3D.st.carryIdle[0]:p.hose?C3D.st.cartIdle[0]:p.hp!=null&&p.hp<C3D.pcHurt?C3D.st.pcHurtIdle[0]:c3dPick(C3D.st.idle,key);f=0}
  return [key,spec,t,f]}
// ===== そのほかの2Dの体（caDraw を包む。CAM＝今かいている水兵）：遠めの歩き・はしご・台車・運ぶ・立っている・おびえる・転ぶ =====
{const _cd=caDraw;caDraw=function(x,y,h,cost,col,skin,face,pose){const m=typeof CAM!=='undefined'?CAM:null;
  if(!m&&cost===CA_OFF&&C3D.pcCur&&!C3D.inner&&c3dPcOn()){const [key,spec,t,f]=c3dPcPose(pose,h,col);if(c3dFig(key,x,y,h,col,spec,t,f))return;C3D.inner=true;try{return _cd.apply(this,arguments)}finally{C3D.inner=false}}
  if(!c3dMine(m))return _cd.apply(this,arguments);
  const st=c3dSt(m),sc=m.scare&&m.scare.until>S.t?m.scare:null,moving=m.path.length>0;let spec=null,t=c3dT(m),f=0,un=0;
  const FL=typeof fallOf==='function'&&C3D.o?fallOf(m,C3D.o,moving):null,sw=typeof sweptPose==='function'?sweptPose(m):null;
  if(FL)un=FL.rot;if(FL&&Math.abs(FL.rot)>.3){if(st.flT==null)st.flT=S.t;spec=C3D.st.tilt[0];t=S.t-st.flT;f=FL.rot>0?-1:1}else st.flT=null;
  if(!spec&&sw){spec=C3D.st.swept[0];t=sw.a;f=-(m.swDir||1);un=sw.rot}
  if(!spec&&sc&&sc.k==='fall'){spec=C3D.st.fall[0];t=S.t-sc.t0;f=-(sc.dir||1)}
  if(!spec&&sc&&sc.k==='cower'){spec=c3dPick(C3D.st.cower,m)}
  if(!spec&&(pose==='c1'||pose==='c2')){const L=c3dLad(m);spec=L[0];t=L[1];f=2}
  if(!spec&&moving){f=c3dDir(m,st);st.mvT=S.t;spec=c3dPick(c3dMove(m,/^r/.test(pose)||m.div==='dc'&&m.task&&(m.task.room||m.task.med)),m)}
  if(!spec&&(m.carry==='h'||m.carry==='b'))spec=c3dPick(C3D.st.stretcherIdle,m);
  if(!spec&&m.carry===1){spec=C3D.st.carryIdle[0];st.box=C3D.n;f=st.dir||1}
  if(!spec&&(pose==='p1'||pose==='p2'))spec=c3dPick(C3D.st.cartIdle,m);
  if(!spec&&(pose==='k1'||pose==='k2'))spec=c3dPick(C3D.map._work,m);
  if(!spec){const say=c3dSays(m),rid=roomAt(S,m.c,m.d),R=rid&&S.rooms[rid];
    if(say)spec=c3dPick(C3D.st[say],m);else if(R&&R.fire>0)spec=c3dPick(C3D.st.yell,m);else if(S.t-st.mvT<1.4){spec=C3D.st.stop[0];t=S.t-st.mvT;f=st.dir||0}else spec=c3dPick(C3D.st.idle,m)}
  // 呼ぶ側が体を回していたら（転ぶ・流される）、その回転をもどして3Dの動きでたおす
  let ok;if(un){g.save();g.translate(x,y);g.rotate(-un);ok=c3dFig(m,0,0,h,col,spec,t,f);g.restore()}else ok=c3dFig(m,x,y,h,col,spec,t,f);
  if(ok)return;C3D.inner=true;try{return _cd.apply(this,arguments)}finally{C3D.inner=false}}}
// ===== 負傷して倒れる（drawHurt を包む）：倒れる動き → 横になって手当てを待つ =====
{const _dh=drawHurt;drawHurt=function(o){if(!c3dReady(o)||!S.hurt||!S.hurt.length)return _dh.apply(this,arguments);const k=o.cs,h=k*.4,mine=[];
  for(const H of S.hurt){if(H.bay||H.by!==null||!c3dIn(H.c,H.d))continue;const x=o.x+(H.c+.2+.6*gh(H.id,5))*k,yf=o.y+(H.d+1)*k-3,dir=gh(H.id,6)<.5?-1:1,age=S.t-H.t;
    if(offV(x-h,yf-h,h*2,h*1.2))continue;
    const hs=c3dHitBy(H.id,H.t)?C3D.st.hit[0]:C3D.st.hurt[0],hT=c3dLen(hs),sp=age<hT?hs:c3dPick(C3D.st.lay,H);
    if(age>=hT){g.fillStyle=GORE_ON?GORE.blood:'rgba(0,0,0,.22)';g.beginPath();g.ellipse(x-dir*h*.35,yf-1,h*(H.sev==='H'?.5:.3),h*.07,0,0,7);g.fill()}
    if(c3dFig(H,x,yf,h,H.col||DATA.crewCol.dc,sp,age<hT?age:c3dT(H),-dir)){mine.push(H);if(age>=hT)medCross(x,yf-h*.95+Math.sin(S.t*3+H.id)*k*.03,k*(H.sev==='H'?.08:.06))}}
  for(const H of mine)H.by=-7;try{return _dh.apply(this,arguments)}finally{for(const H of mine)if(H.by===-7)H.by=null}}}
// ===== 泳ぐ（swimPose を包む。先生 2026-12-17「泳ぐアニメーションを3種類」）：艦内の水の中の水兵・士官と、海に出た人。
//   動いている＝泳ぐ（Swimming）、止まっている＝立ち泳ぎ（Treading Water）、水のない所へ上がる一歩＝泳いで上がる（Swimming To Edge）。
//   水面より上はそのまま、下はうすく（今までの2Dと同じ）。足もとの深さ C3D.swim（体の高さに対して）。顔は「泳ぐ・おぼれる」の表情
{const _sf=swimFig;swimFig=function(o,rid,x,m){C3D.swM=m;try{return _sf.apply(this,arguments)}finally{C3D.swM=null}}}
{const _ds=drawSwimmers;drawSwimmers=function(o){C3D.swO=o;try{return _ds.apply(this,arguments)}finally{C3D.swO=null}}}
function c3dSwimKey(id,cost){const m=C3D.swM;
  if(m){if(cost===CA_OFF&&!Array.isArray(m.path)&&S.pc){const r=ROLES[m.id],p=r&&S.pc[r];if(!p)return null;const k=c3dPcKey(m.id);k.p=p;return [k,p.c,p.d,Math.abs(p.vx||0)>.01,null]}
    return [m,m.c,m.d,m.path&&m.path.length>0,m.path&&m.path[0]]}
  const q=S.swim&&S.swim.find(q=>q.id===id);if(!q)return null;const st=c3dSt(q);if(st.qx==null||Math.abs(q.x-st.qx)>1e-4){st.qmv=S.t;st.qx=q.x}
  let k=q;if(q.pc){const i=ROLES.indexOf(q.pc);k=c3dPcKey(i);k.p=S.pc&&S.pc[q.pc]}return [k,null,null,S.t-(st.qmv||-9)<.4,null,1]}
{const _sp=swimPose;swimPose=function(x,sy,h,cost,col,skin,face,dir,id,t){
  const o=C3D.swM?C3D.o:C3D.swO,K=c3dReady(o)&&C3D.swim.on?c3dSwimKey(id,cost):null;
  if(!K||(K[5]?C3D.scope==='eng':!c3dIn(Math.round(K[1]),Math.round(K[2]))))return _sp.apply(this,arguments);
  const [key,c,d,mv,nx]=K,st=c3dSt(key);let spec,tt=c3dT(key),dp=C3D.swim.tread;
  if(mv&&nx&&!nx.lad&&!swimAt(S,nx.c,nx.d)){if(st.edT==null)st.edT=S.t;spec=C3D.st.swimEdge[0];tt=S.t-st.edT;dp=C3D.swim.edge}else{st.edT=null;if(mv){spec=C3D.st.swim[0];dp=C3D.swim.swim}else spec=C3D.st.tread[0]}
  st.sw=S.t;const hb=h*C3D.size,yf=sy+hb*dp,f=dir<0?-1:1;
  g.save();g.beginPath();g.rect(x-h*1.6,sy-h*1.6,h*3.2,h*1.6);g.clip();const ok=c3dFig(key,x,yf,h,col,spec,tt,f);g.restore();
  if(!ok)return _sp.apply(this,arguments);
  g.save();g.beginPath();g.rect(x-h*1.6,sy,h*3.2,h*1.4);g.clip();g.globalAlpha=.4;c3dFig(key,x,yf,h,col,spec,tt,f);g.restore();g.globalAlpha=1}}
// ===== 戦死する（deadC を包む）：はじめの数秒だけ倒れる動き、そのあとは今までの絵（血など） =====
{const _dd=deadC;deadC=function(D,o,k,big,h){const age=S.t-D.t;
  if(big&&c3dReady(o)&&!D.role&&!D.out&&!(GORE_ON&&D.cause==='shell')&&D.cause!=='drown'&&c3dIn(D.c,D.d)){const sp=c3dHitBy(D.id,D.t)?C3D.st.hit[0]:c3dPick(C3D.st.dead,D),C=C3D.clips[sp.c];
    if(C&&age<c3dLen(sp)+.2){const x=o.x+(D.c+bodyDX(D))*k+k*(.15+.7*gh(D.id,1)),yf=o.y+(D.d+1)*k-3,dir=gh(D.id,2)<.5?-1:1;if(c3dFig(D,x,yf,h,D.col||'#888',sp,age,-dir))return}}
  return _dd.apply(this,arguments)}}
// 動きのつなぎ（先生 2026-12-17「動作と動作を滑らかにつなぐことはできない？」）：この人の今の動きの時刻（te）を決め、切りかえを覚える
//   動きが変わったら：前の動きは流したまま（st.fs の st.ft 秒から st.fr の速さ）重ね、次のくり返す動きは今の姿勢にいちばん近い所から始める（歩き↔走り↔階段は足の運びがそろう）。
//   同じ動きのまま時刻がとんだとき（次のひと息・次の負傷など）も、前の姿勢から重ねる
// 2つの姿勢のちがい（骨ごとの角度の合計、度）
function c3dDist(A,B){let s=0;const W=C3D.bw;for(let k=0;k<C3D.nb;k++){if(W&&!W[k])continue;const o=k*4;s+=2*Math.acos(Math.min(1,Math.abs(A[o]*B[o]+A[o+1]*B[o+1]+A[o+2]*B[o+2]+A[o+3]*B[o+3])))}return s*57.2958}
// くり返す動きの中で、今の姿勢 P0 にいちばん近い時刻（はじめから何秒）。そこから始めると、つなぎでの体の動きが小さい
function c3dBest(sp,P0){const C=C3D.clips[sp.c];if(!C)return 0;const L=c3dLen(sp),n=Math.min(48,Math.max(8,Math.round(L*CREW3D.fps))),Q=C3D.tmp2;let bt=0,bd=1e9;
  for(let i=0;i<n;i++){const t=L*i/n;c3dPose(sp,t,Q);const d=c3dDist(P0,Q);if(d<bd){bd=d;bt=t}}return bt}
function c3dLen(sp){const C=C3D.clips[sp.c],a=sp.a||0;return Math.max(.1,Math.min(C.d,sp.b||C.d)-a)}
function c3dTe(st,it){const sp=it.spec;
  if(st.k!==it.key){const old=st.spec;
    if(st.k){st.from.set(st.last);st.bt=S.t;st.fs=old||null;st.ft=st.te||0;st.fr=st.rt||1;
      st.bl=sp.once?C3D.blendOnce:old&&C3D.loco[old.c]&&C3D.loco[sp.c]?C3D.blendLoco:C3D.blend}
    st.off=0;
    if(st.k&&!sp.once)st.off=it.t-c3dBest(sp,st.last);
    st.k=it.key;st.spec=sp;st.pt=null}
  else if(st.pt!=null&&Math.abs(it.t-st.pt)>2*Math.abs(S.t-st.ps)+.25){st.from.set(st.last);st.bt=S.t;st.fs=null;st.bl=sp.once?C3D.blendOnce:C3D.blend}
  const te=sp.once?it.t:it.t-(st.off||0);
  if(st.pt!=null&&S.t>st.ps){const r=(te-st.te)/(S.t-st.ps);if(Math.abs(r)<3)st.rt=r}
  st.pt=it.t;st.ps=S.t;st.te=te;return te}
// drawCrew のあとで、この図の3Dの水兵をまとめてかく
function c3dFlush(){const L=C3D.q;if(!L.length||!C3D.ok)return;const t0=performance.now(),R=C3D.R,c=C3D.cell,P=C3D.pose,B=C3D.BL,nb=C3D.nb,rows=C3D.rows;
  const sk=typeof QL!=='undefined'&&QL.lite?C3D.skip:1;
  for(const it of L){const st=it.st;if(st.cell==null)continue;if(sk>1&&st.drawn&&(st.cell+C3D.n)%sk)continue;
    const te=c3dTe(st,it);if(!c3dPose(it.spec,te,P))continue;
    const u=Math.min(1,(S.t-st.bt)/(st.bl||C3D.blend));
    if(u<1){const O=st.fs&&c3dPose(st.fs,st.ft+(S.t-st.bt)*st.fr,C3D.tmp2)?C3D.tmp2:st.from;c3dMix(O,P,u*u*(3-2*u),P)}
    if(C3D.onPose)C3D.onPose(st,st.last,P);st.last.set(P);
    for(let k=0;k<nb;k++){const b=B[k];if(b)b.quaternion.set(P[k*4],P[k*4+1],P[k*4+2],P[k*4+3])}
    C3D.H.position.copy(C3D.lp).addScaledVector(C3D.up,P[nb*4]);
    const dt=Math.max(0,Math.min(.1,S.t-(st.lt==null?S.t:st.lt)));st.lt=S.t;
    const want=it.f===-1?-Math.PI/2+C3D.side:it.f===1?Math.PI/2-C3D.side:it.f===2?Math.PI:0;/* 模型は +Z（こちら）が前 */if(st.yaw==null)st.yaw=want;else{let d=want-st.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));st.yaw+=d*Math.min(1,(dt||1/60)*(it.f===2||st.lf===2?C3D.turnLad:C3D.turn))}st.lf=it.f;
    C3D.piv.rotation.y=st.yaw;c3dGround(it.spec);
    if(C3D.mat){const tx=(it.inj&&C3D.injT&&C3D.injT[it.inj])||C3D.tex0;if(tx&&C3D.mat.map!==tx)C3D.mat.map=tx}
    if(C3D.fa&&C3D.faceM){const F=C3D.faceM,e=it.ex;F.visible=e>=0;if(e>=0){const A=C3D.fa;F.material.map.offset.set((e&15)/A.n,1-((e>>4)+1)/A.exp.length)}}
    if(C3D.role){const cc=it.col||'#ff00ff';let C=C3D.colC[cc];if(!C){C=C3D.colC[cc]=new C3D.T.Color();try{C.setStyle(cc)}catch(e){C.setRGB(1,0,1)}}C3D.uRole.value.copy(C)}
    const x=(st.cell%C3D.cols)*c,y=C3D.W-(Math.floor(st.cell/C3D.cols)+1)*c;R.setViewport(x,y,c,c);R.setScissor(x,y,c,c);R.render(C3D.sc,C3D.cam);st.drawn=true}
  // WebGL のキャンバスを2Dのキャンバスへ1回だけ写す（人ごとに WebGL から貼ると、そのたびに読み出しが起きて重い）
  const X=C3D.x2;X.globalCompositeOperation='copy';X.drawImage(C3D.cv,0,0);X.globalCompositeOperation='source-over';
  L.length=0;C3D.n++;C3D.seenAt=performance.now();const ms=performance.now()-t0;C3D.ms=C3D.ms*.9+ms*.1;c3dFit()}
// こまの大きさをえらぶ：画面の上の体の大きさ（need px）が入るいちばん小さいこま。ただし、かく人数が入りきらないときは小さいこまにして、みんなを3Dでかく
//   （入りきらない人は2Dの体になり、2つの絵がまざって見えるため）。同じ答えが続いたら切りかえる
function c3dFit(){const need=C3D.need||0,want=C3D.want||0;C3D.need=0;C3D.want=0;if(!want)return;const Z=C3D.sizes;
  let i=0;while(i<Z.length-1&&Z[i+1]>=need*.9)i++;while(i<Z.length-1&&Math.floor(C3D.W/Z[i])**2<want*1.1)i++;const s=Z[i];
  if(s===C3D.cell){C3D.fitN=0;return}if(s!==C3D.fitS){C3D.fitS=s;C3D.fitN=0}if(++C3D.fitN<8)return;
  for(const o of C3D.owner)if(o){o.cell=null;o.drawn=false}C3D.cell=s;C3D.cols=C3D.rows=Math.floor(C3D.W/s);C3D.owner=new Array(C3D.cols*C3D.rows).fill(null);C3D.fitN=0}
{const _dc=drawCrew;drawCrew=function(o,mode){C3D.o=o;const r=_dc.apply(this,arguments);if(C3D.q.length)c3dFlush();return r}}
// 設定の画面に「水兵の3D（試し）」（escmenu.js の効果音・3Dモードの下）
(function(){if(typeof setPanel!=='function')return;const _sp=setPanel;setPanel=function(show){const r=_sp.apply(this,arguments);const a=document.getElementById('set3d');
  if(a&&!document.getElementById('setC3d')){const l=document.createElement('label');l.className='setr sw';l.innerHTML='<input type="checkbox" id="setC3d"><span><b>水兵の3D（試し）</b><small id="setC3dS">艦内の水兵を3Dの模型でかきます。重い端末では切ってください</small><select id="setC3dSc" style="margin-top:4px;font:inherit"><option value="all">艦内の全部</option><option value="eng">機関室だけ</option></select></span>';
    a.closest('label').after(l);document.getElementById('setC3d').onchange=e=>c3dSet(e.target.checked);const sl=document.getElementById('setC3dSc');sl.onclick=e=>e.stopPropagation();sl.onchange=e=>c3dScope(e.target.value)}
  const b=document.getElementById('setC3d');if(show&&b){b.checked=C3D.on&&!C3D.fail;const sl=document.getElementById('setC3dSc');if(sl)sl.value=C3D.scope;const n=document.getElementById('setC3dS');if(n&&C3D.fail)n.textContent='この端末では使えません（WebGL がありません）'}
  return r}})();
// 重さの表示（3Dが入のときだけ、左下に小さく）：3Dでかいている人数・3Dにかかった時間・画面のこま数。Chromebook で確かめる用
function c3dStat(){let el=document.getElementById('c3dStat');const show=C3D.on&&C3D.ok&&C3D.seenAt&&performance.now()-C3D.seenAt<1500;
  if(!show){if(el)el.style.display='none';return}
  if(!el){el=document.createElement('div');el.id='c3dStat';el.style.cssText='position:fixed;left:6px;bottom:6px;z-index:60;background:rgba(10,18,26,.78);color:#cfe3f0;font:12px "BIZ UDPGothic",sans-serif;padding:3px 8px;border-radius:6px;pointer-events:none';document.body.appendChild(el)}
  const n=C3D.owner.filter(o=>o&&C3D.n-o.seen<5).length,fps=C3D.ft>0?1000/C3D.ft:0;
  el.style.display='block';el.textContent=(typeof QL!=='undefined'&&QL.lite?'軽い画質：':'')+'模型の水兵 '+n+'人・模型をかく時間 '+C3D.ms.toFixed(1)+'ms・画面 '+fps.toFixed(0)+'こま/秒'}
(function(){let l=0;const f=t=>{if(l){const d=t-l;C3D.ft=C3D.ft?C3D.ft*.95+d*.05:d}l=t;requestAnimationFrame(f)};requestAnimationFrame(f);setInterval(c3dStat,500)})();
if(c3dWant())c3dSet(true);
