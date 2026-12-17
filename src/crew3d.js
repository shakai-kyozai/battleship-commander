// ===== 3Dの水兵（試し。先生 2026-12-17「すすめて」） =====
// 機関室（CREWMO.rooms と同じ部屋）の水兵を、先生の3Dの水兵の模型（ローポリ版・約9,500三角形）でかく。見た目だけ（計算は変えない）。
// 設定の「水兵の3D（試し）」（localStorage bsc_crew3d、URL の ?crew3d・?crew3d=0）。はじめは切。重さを確かめるための試作。
// しくみ：模型は1つだけ。水兵ごとに骨の回転を決めて、小さな WebGL のキャンバス（C3D.cell px のこまを cols×rows）の1こまにかき、全部かいたら2Dのキャンバス C3D.c2 へ1回で写す。
//   艦内の図には、前のこまでかいたその人のこまを貼る（1こま遅れ。drawCrew のあとでまとめてかく）。こまが足りない人・光らせている人は今までの2Dの体。
// 動きは Mixamo の動き（data/CREW3D.js。tools/crew3d_pack.js、骨の当て方は tools/char3d と同じ）。仕事・ひと息・歩きの種類は crewmo.js の流れのまま。
// 模型の帽子の実在の海軍の印（星・文字）は消してある（公開リポジトリ・架空の海軍の決まり）。
const C3D={on:false,ok:false,fail:false,busy:false,
  cell:128,cols:8,rows:4,   // こまの大きさ（px）と数。同時に3Dでかける人数＝cols×rows
  min:40,                   // 1マスがこれ以上のときだけ（drawCrew の「近く」と同じ）
  fill:.78,                 // こまの高さのうち、立った体が占める割合（手を上げる分をあける）
  foot:.94,                 // 足もとの高さ（こまの上から）
  size:.88,                 // 体の高さ＝水兵の大きさ h×この割合（2Dの体は約0.85）
  blend:.3,                 // 動きのつなぎ（秒）
  side:.5,                  // 横向きのとき、こちらへ少し向ける角度（ラジアン）
  turn:6,                   // 向きを変える速さ
  ink:.012,
  skip:2,                   // 軽い画質（QL.lite）のとき、何こまに1回かきなおすか（人ごとにずらす）                 // 輪郭の太さ（体の高さに対して）。0 でなし
  // 2Dの動きの名前 → 3Dの動き（[動き, はじめ, おわり, 速さ]。はじめ・おわりの秒の間をくり返す）
  map:{valve:['push'],stoke:['button'],shovel:['button'],gauge:['point'],oil:['kneel',3.2,7.4],wrench:['button'],
    mo_walk:['walk'],mo_wipe:['wipe'],mo_stretch:['stretch'],mo_lookA:['lookA'],mo_talk:['talk'],mo_crouch:['kneel',3.2,7.4],mo_drink:['idle']},
  ms:0,n:0,q:[]};
const C3S=new WeakMap();
function c3dWant(){if(/[?&]crew3d=0/.test(location.search))return false;if(/[?&]crew3d/.test(location.search))return true;try{return localStorage.getItem('bsc_crew3d')==='1'}catch(e){return false}}
function c3dSet(on){C3D.on=!!on;try{localStorage.setItem('bsc_crew3d',on?'1':'0')}catch(e){}if(on)c3dInit()}
function c3dInit(){if(C3D.ok||C3D.fail||C3D.busy)return;if(typeof T3==='undefined'||typeof CREW3D==='undefined'){C3D.fail=true;return}
  C3D.busy=true;const T=T3;
  try{const cv=document.createElement('canvas');cv.width=C3D.cell*C3D.cols;cv.height=C3D.cell*C3D.rows;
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
  mesh.frustumCulled=false;if(mesh.material){mesh.material.envMapIntensity=0}
  for(const k in CREW3D.fing){const b=bones[k],v=CREW3D.fing[k];if(b)b.quaternion.set(v[0],v[1],v[2],v[3])}
  // 腰の高さの差（世界の上向き）を、腰の親の中の向きに直しておく
  root.updateMatrixWorld(true);const H=bones.Hips,par=H.parent,wp=new T.Vector3();H.getWorldPosition(wp);
  const a=par.worldToLocal(wp.clone()),b=par.worldToLocal(wp.clone().add(new T.Vector3(0,1,0)));const up=b.sub(a);
  const box=new T.Box3().setFromObject(mesh);const Hm=box.max.y-box.min.y,hh=wp.y-box.min.y;
  // 輪郭：同じ骨で動く裏返しの殻を、法線の向きに少しふくらませる
  if(C3D.ink>0){const sh=mesh.clone();const m=new T.MeshBasicMaterial({color:0x1d2024,side:1});const w=C3D.ink*Hm;
    m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\ntransformed+=normalize(objectNormal)*'+w.toFixed(5)+';')};
    sh.material=m;sh.frustumCulled=false;mesh.parent.add(sh)}
  const piv=new T.Group();root.position.set(-wp.x,0,-wp.z);piv.add(root);sc.add(piv);
  const V=Hm/C3D.fill,bot=box.min.y-V*(1-C3D.foot),cam=new T.OrthographicCamera(-V/2,V/2,bot+V,bot,.1,40);cam.position.set(0,0,10);cam.lookAt(0,0,0);
  // 動きの表をほどく（x・y・z は Int16、w は計算）
  const clips={};for(const k in CREW3D.clips){const c=CREW3D.clips[k];const dq=new Int16Array(Uint8Array.from(atob(c.q),x=>x.charCodeAt(0)).buffer),dy=new Int16Array(Uint8Array.from(atob(c.y),x=>x.charCodeAt(0)).buffer);clips[k]={n:c.n,d:c.d,q:dq,y:dy}}
  const BL=CREW3D.bones.map(k=>bones[k]||null);
  const c2=document.createElement('canvas');c2.width=cv.width;c2.height=cv.height;
  Object.assign(C3D,{c2,x2:c2.getContext('2d'),T,R,sc,cv,cam,piv,H,lp:H.position.clone(),up:up.multiplyScalar(hh),Hm,clips,BL,nb:BL.length,ok:true,owner:new Array(C3D.cols*C3D.rows).fill(null),pose:new Float32Array(BL.length*4+1)})}
// 動き k の t 秒の姿勢を out（骨ごとの x,y,z,w と、最後に腰の高さ）に
function c3dPose(spec,t,out){const C=C3D.clips[spec[0]];if(!C)return false;const nb=C3D.nb,f=CREW3D.fps;
  let a=spec[1]||0,b=Math.min(C.d,spec[2]||C.d);if(b-a<.2){a=0;b=C.d}const L=b-a,tt=a+((t%L)+L)%L;
  const p=Math.min(C.n-1e-6,tt*f),i=Math.floor(p),u=p-i,j=spec[2]?Math.min(C.n-1,i+1):(i+1)%C.n;
  for(let k=0;k<nb;k++){let o=(i*nb+k)*3,x0=C.q[o]/32767,y0=C.q[o+1]/32767,z0=C.q[o+2]/32767,w0=Math.sqrt(Math.max(0,1-x0*x0-y0*y0-z0*z0));
    o=(j*nb+k)*3;let x1=C.q[o]/32767,y1=C.q[o+1]/32767,z1=C.q[o+2]/32767,w1=Math.sqrt(Math.max(0,1-x1*x1-y1*y1-z1*z1));
    if(x0*x1+y0*y1+z0*z1+w0*w1<0){x1=-x1;y1=-y1;z1=-z1;w1=-w1}
    let x=x0+(x1-x0)*u,y=y0+(y1-y0)*u,z=z0+(z1-z0)*u,w=w0+(w1-w0)*u;const n=Math.hypot(x,y,z,w)||1;out[k*4]=x/n;out[k*4+1]=y/n;out[k*4+2]=z/n;out[k*4+3]=w/n}
  out[nb*4]=(C.y[i]+(C.y[j]-C.y[i])*u)/20000;return true}
function c3dMix(A,B,u,out){const nb=C3D.nb;for(let k=0;k<nb;k++){const o=k*4;let s=A[o]*B[o]+A[o+1]*B[o+1]+A[o+2]*B[o+2]+A[o+3]*B[o+3]<0?-1:1;
    let x=A[o]+(B[o]*s-A[o])*u,y=A[o+1]+(B[o+1]*s-A[o+1])*u,z=A[o+2]+(B[o+2]*s-A[o+2])*u,w=A[o+3]+(B[o+3]*s-A[o+3])*u;const n=Math.hypot(x,y,z,w)||1;out[o]=x/n;out[o+1]=y/n;out[o+2]=z/n;out[o+3]=w/n}
  out[nb*4]=A[nb*4]+(B[nb*4]-A[nb*4])*u}
// この水兵を3Dでかくか
function c3dUse(q,o,rid){if(!C3D.on||!C3D.ok||o.cs<C3D.min||!q.w||q.w.rot||q.chunk)return false;const R=S.SH&&S.SH.byId[rid];
  if(!R||typeof CREWMO==='undefined'||!CREWMO.rooms[R.t])return false;const m=q.m;if(m.scare&&m.scare.until>S.t)return false;if(typeof hlOn==='function'&&hlOn(m.id))return false;return true}
function c3dKey(q){if(q.w.tool&&RGM[q.w.tool])return q.w.tool;if(q.dcw)return RG_DC[q.w.prop]||null;return q.w.a==='stoke'&&q.w.prop==='shovel'?'shovel':RG_ACT[q.w.a]||null}
function c3dCell(st){const O=C3D.owner,now=C3D.n;if(st.cell!=null&&O[st.cell]===st)return st.cell;
  let best=-1;for(let i=0;i<O.length;i++){if(!O[i]||now-O[i].seen>30){best=i;break}}if(best<0)return -1;
  if(O[best])O[best].cell=null;O[best]=st;st.cell=best;st.drawn=false;return best}
{const _rt=rgTry;rgTry=function(q,o,rid,h,cost,col){
  if(!c3dUse(q,o,rid))return _rt(q,o,rid,h,cost,col);
  const key=c3dKey(q),spec=key&&C3D.map[key];if(!spec)return _rt(q,o,rid,h,cost,col);
  const m=q.m;let st=C3S.get(m);if(!st){st={from:new Float32Array(C3D.nb*4+1),last:new Float32Array(C3D.nb*4+1),k:null,bt:-9,yaw:null,cell:null,drawn:false,seen:0};C3S.set(m,st)}
  // 向き：2Dの体と同じ決め方（mot.f）。RGM を呼ぶのは crewmo の流れ（MOST）を進めるためでもある
  m.ph=m.ph!=null?m.ph:((m.id*.731)%1);let f=1;try{const mot=RGM[key](S.t,m,rgCtx(key,rid));if(mot)f=rgFace(q,o,rid,mot)}catch(e){}
  const FL=typeof MOST==='function'?MOST(m).fl:null;let t=S.t*(1+((m.id*.618)%1)*.12)+m.ph*7.3,sp=1;
  if(key==='mo_walk'&&FL&&FL.sp!=null)sp=Math.max(.6,Math.min(1.4,FL.sp/.22));
  else if(FL&&FL.k==='idle'&&FL.u!=null&&FL.dur)t=FL.u*FL.dur;
  st.seen=C3D.n;const cell=c3dCell(st);if(cell<0)return _rt(q,o,rid,h,cost,col);
  C3D.q.push({st,spec,key,t:t*sp,f});
  if(!st.drawn)return _rt(q,o,rid,h,cost,col);
  // 前のこまでかいた絵を貼る（足もとを q.y にそろえる）
  const c=C3D.cell,sx=(cell%C3D.cols)*c,sy=Math.floor(cell/C3D.cols)*c,k=h*C3D.size/(c*C3D.fill);
  g.drawImage(C3D.c2,sx,sy,c,c,q.x-c*k/2,q.y-c*C3D.foot*k,c*k,c*k);return true}}
// drawCrew のあとで、この図の3Dの水兵をまとめてかく
function c3dFlush(){const L=C3D.q;if(!L.length||!C3D.ok)return;const t0=performance.now(),R=C3D.R,c=C3D.cell,P=C3D.pose,B=C3D.BL,nb=C3D.nb,rows=C3D.rows;
  const sk=typeof QL!=='undefined'&&QL.lite?C3D.skip:1;
  for(const it of L){const st=it.st;if(st.cell==null)continue;if(sk>1&&st.drawn&&(st.cell+C3D.n)%sk)continue;
    if(st.k!==it.key){if(st.k){st.from.set(st.last);st.bt=S.t}st.k=it.key}
    if(!c3dPose(it.spec,it.t,P))continue;const u=Math.min(1,(S.t-st.bt)/C3D.blend);if(u<1)c3dMix(st.from,P,u*u*(3-2*u),P);st.last.set(P);
    for(let k=0;k<nb;k++){const b=B[k];if(b)b.quaternion.set(P[k*4],P[k*4+1],P[k*4+2],P[k*4+3])}
    C3D.H.position.copy(C3D.lp).addScaledVector(C3D.up,P[nb*4]);
    const dt=Math.max(0,Math.min(.1,S.t-(st.lt==null?S.t:st.lt)));st.lt=S.t;
    const want=it.f===-1?-Math.PI/2+C3D.side:it.f===1?Math.PI/2-C3D.side:0;/* 模型は +Z（こちら）が前 */if(st.yaw==null)st.yaw=want;else{let d=want-st.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));st.yaw+=d*Math.min(1,(dt||1/60)*C3D.turn)}
    C3D.piv.rotation.y=st.yaw;
    const x=(st.cell%C3D.cols)*c,y=(rows-1-Math.floor(st.cell/C3D.cols))*c;R.setViewport(x,y,c,c);R.setScissor(x,y,c,c);R.render(C3D.sc,C3D.cam);st.drawn=true}
  // WebGL のキャンバスを2Dのキャンバスへ1回だけ写す（人ごとに WebGL から貼ると、そのたびに読み出しが起きて重い）
  const X=C3D.x2;X.globalCompositeOperation='copy';X.drawImage(C3D.cv,0,0);X.globalCompositeOperation='source-over';
  L.length=0;C3D.n++;C3D.seenAt=performance.now();const ms=performance.now()-t0;C3D.ms=C3D.ms*.9+ms*.1}
{const _dc=drawCrew;drawCrew=function(o,mode){const r=_dc.apply(this,arguments);if(C3D.q.length)c3dFlush();return r}}
// 設定の画面に「水兵の3D（試し）」（escmenu.js の効果音・3Dモードの下）
(function(){if(typeof setPanel!=='function')return;const _sp=setPanel;setPanel=function(show){const r=_sp.apply(this,arguments);const a=document.getElementById('set3d');
  if(a&&!document.getElementById('setC3d')){const l=document.createElement('label');l.className='setr sw';l.innerHTML='<input type="checkbox" id="setC3d"><span><b>水兵の3D（試し）</b><small id="setC3dS">機関室の水兵を3Dの模型でかきます。重い端末では切ってください</small></span>';
    a.closest('label').after(l);document.getElementById('setC3d').onchange=e=>c3dSet(e.target.checked)}
  const b=document.getElementById('setC3d');if(show&&b){b.checked=C3D.on&&!C3D.fail;const n=document.getElementById('setC3dS');if(n&&C3D.fail)n.textContent='この端末では使えません（WebGL がありません）'}
  return r}})();
// 重さの表示（3Dが入のときだけ、左下に小さく）：3Dでかいている人数・3Dにかかった時間・画面のこま数。Chromebook で確かめる用
function c3dStat(){let el=document.getElementById('c3dStat');const show=C3D.on&&C3D.ok&&C3D.seenAt&&performance.now()-C3D.seenAt<1500;
  if(!show){if(el)el.style.display='none';return}
  if(!el){el=document.createElement('div');el.id='c3dStat';el.style.cssText='position:fixed;left:6px;bottom:6px;z-index:60;background:rgba(10,18,26,.78);color:#cfe3f0;font:12px "BIZ UDPGothic",sans-serif;padding:3px 8px;border-radius:6px;pointer-events:none';document.body.appendChild(el)}
  const n=C3D.owner.filter(o=>o&&C3D.n-o.seen<5).length,fps=C3D.ft>0?1000/C3D.ft:0;
  el.style.display='block';el.textContent=(typeof QL!=='undefined'&&QL.lite?'軽い画質：':'')+'模型の水兵 '+n+'人・模型をかく時間 '+C3D.ms.toFixed(1)+'ms・画面 '+fps.toFixed(0)+'こま/秒'}
(function(){let l=0;const f=t=>{if(l){const d=t-l;C3D.ft=C3D.ft?C3D.ft*.95+d*.05:d}l=t;requestAnimationFrame(f)};requestAnimationFrame(f);setInterval(c3dStat,500)})();
if(c3dWant())c3dSet(true);
