{
const {THREE,GLTFLoader,FBXLoader,OrbitControls,SkeletonUtils,mergeGeometries,MeshoptDecoder}=window.T3;
const $=id=>document.getElementById(id);
const Q=THREE.Quaternion,V=THREE.Vector3;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- 画面 ---------- */
const cv=$('stage');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio||1,2));
R.outputColorSpace=THREE.SRGBColorSpace;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.info.autoReset=false;
const scene=new THREE.Scene();
const BG={room:0x2b3238,white:0xe9e9e4,green:0x1f9e52};
scene.background=new THREE.Color(BG.room);
const cam=new THREE.PerspectiveCamera(28,1,.05,300);
const ctl=new OrbitControls(cam,cv);ctl.target.set(0,1,0);ctl.enableDamping=true;
const hemi=new THREE.HemisphereLight(0xdfe8ff,0x3a3328,1.1);scene.add(hemi);
const key=new THREE.DirectionalLight(0xfff1dc,2.2);key.position.set(-4,7,5);key.castShadow=true;
key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-3,right:3,top:4,bottom:-1,near:.5,far:30});scene.add(key);
const rim=new THREE.DirectionalLight(0x9fc4ff,1.0);rim.position.set(4,3,-5);scene.add(rim);
for(const l of[hemi,key,rim])l.layers.enable(1);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshStandardMaterial({color:0x3b434b,roughness:.85,metalness:.15}));
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(60,12,0x7b8794,0x56606b);grid.position.y=.002;scene.add(grid);

/* ---------- 状態 ---------- */
const ST={model:null,wrap:null,name:'',size:0,custom:false,bones:[],rest:new Map(),hips:null,minY:0,
  clips:[],srcs:[],cur:null,actors:[],fade:.35,speed:1,inPlace:true,loop:true,paused:false,
  look:'orig',headK:1,showBones:false,count:1,shift:true,view:'q',seq:0};
const H=2; // 背の高さをこの大きさにそろえる（床の1マス＝艦内の1マス＝背の2.5倍）

function say(t,bad){const e=$('msg');e.textContent=t;e.className=bad?'bad':''}

/* ---------- 骨の名前を合わせる ---------- */
const strip=n=>n.replace(/^.*[:|]/,'').replace(/^mixamorig\d*_?/i,'');
const MID=['hips','spine','spine1','spine2','neck','head'];
const CT=[['hips',/^(hips|pelvis)$/],['spine',/^(spine|spine0|spine00|torso|waist|abdomen)$/],['spine1',/^(spine0?1|chest)$/],
 ['spine2',/^(spine0?2|upperchest)$/],['neck',/^(neck|neck0?1)$/],['head',/^head$/],['shoulder',/^(shoulder|clavicle|collar)$/],
 ['arm',/^(arm|upperarm)$/],['forearm',/^(forearm|lowerarm|elbow)$/],['hand',/^(hand|wrist)$/],
 ['upleg',/^(upleg|upperleg|thigh|hip)$/],['leg',/^(leg|lowerleg|calf|shin|knee)$/],['foot',/^(foot|ankle)$/],['toe',/^(toebase|toes?|ball)$/]];
function canon(raw){
  let n=strip(raw).toLowerCase(),side='';
  if(/left/.test(n))side='l';else if(/right/.test(n))side='r';
  n=n.replace(/left|right/g,' ');
  if(!side){const m=n.match(/(^|[_.\s-])([lr])($|[_.\s-])/);if(m){side=m[2];n=n.replace(m[0],' ')}}
  n=n.replace(/[^a-z0-9]/g,'');
  for(const[k,r]of CT)if(r.test(n)){const mid=MID.includes(k);if(mid===!!side)return null;return side+k}
  return null}
function bonesOf(o){const a=[],seen=new Set();o.traverse(x=>{if(x.isBone&&!seen.has(x)){seen.add(x);a.push(x)}});return a}
function matchBones(srcB,dstB){
  const byN=new Map(),byC=new Map();
  for(const b of srcB){const s=strip(b.name).toLowerCase();if(!byN.has(s))byN.set(s,b);const c=canon(b.name);if(c&&!byC.has(c))byC.set(c,b)}
  const m=new Map();
  for(const b of dstB){if(ST.first&&!ST.first.has(b))continue;let s=byN.get(strip(b.name).toLowerCase());if(!s){const c=canon(b.name);if(c)s=byC.get(c)}if(s)m.set(b,s)}
  return m}
const HN=new Set(['neck','head']);
const findHips=bs=>bs.find(b=>canon(b.name)==='hips')||bs[0]||null;

/* ---------- 模型をそろえる（背の高さ H・足を床に） ---------- */
function setModel(obj,name,size,custom){
  obj.updateMatrixWorld(true);
  obj.traverse(o=>{if(o.isMesh){o.frustumCulled=false}});
  const box=new THREE.Box3().setFromObject(obj);
  const h=Math.max(1e-6,box.max.y-box.min.y),k=H/h;
  const shift=new THREE.Group();shift.add(obj);
  shift.position.set(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2);
  const wrap=new THREE.Group();wrap.add(shift);wrap.scale.setScalar(k);
  wrap.updateMatrixWorld(true);
  ST.model=obj;ST.wrap=wrap;ST.name=name;ST.size=size;ST.custom=custom;
  ST.bones=bonesOf(obj);ST.rest=new Map();
  for(const b of ST.bones){
    const p=b.parent;p.updateMatrixWorld(true);
    const pm=new THREE.Matrix3().setFromMatrix4(p.matrixWorld);
    ST.rest.set(b,{lq:b.quaternion.clone(),lp:b.position.clone(),wq:b.getWorldQuaternion(new Q()),wp:b.getWorldPosition(new V()),
      pwq:p.getWorldQuaternion(new Q()),pm,pinv:pm.clone().invert()})}
  {const seen=new Set();ST.first=new Set(ST.bones.filter(b=>!seen.has(b.name)&&seen.add(b.name)))}
  ST.hips=findHips(ST.bones);
  ST.minY=ST.bones.length?Math.min(...ST.bones.map(b=>ST.rest.get(b).wp.y)):0;
  // 模型の中の動き
  ST.clips=ST.clips.filter(c=>!c.own&&!c.sample);
  for(const c of (obj.animations||[]))if(c.duration>0)addClip({own:true,name:(!c.name||c.name==='mixamo.com'?base(name)||'動き':c.name),clip:c,dur:c.duration,src:'模型の中'});
  if(obj.userData.sampleClips)for(const c of obj.userData.sampleClips)addClip({sample:true,name:c.name,clip:c,dur:c.duration,src:'見本'});
  // 読んである動きを、新しい模型に合わせなおす
  rebakeAll();
  rebuildActors();info();listClips();
  const first=ST.clips.find(c=>c.ok!==false);if(first)play(first.id);else ST.cur=null;
}

/* ---------- 動きを当てる（骨の世界の回転の差を写す） ---------- */
function bake(srcRoot,clip,label){
  const dstB=ST.bones;if(!dstB.length)throw new Error('この模型には骨（リグ）がありません');
  const srcB=bonesOf(srcRoot),map=matchBones(srcB,dstB);
  if(map.size<5)throw new Error('骨の名前が合いません（合った骨 '+map.size+'）');
  for(const b of srcB){const r=b.userData.r0;if(r){b.position.copy(r.p);b.quaternion.copy(r.q);b.scale.copy(r.s)}}
  srcRoot.updateMatrixWorld(true);
  const sR=new Map();for(const b of srcB)sR.set(b,{iq:b.getWorldQuaternion(new Q()).invert(),p:b.getWorldPosition(new V())});
  const sMin=Math.min(...srcB.map(b=>sR.get(b).p.y));
  const dH=ST.hips,sH=dH&&(map.get(dH)||findHips(srcB));
  const ratio=sH?(ST.rest.get(dH).wp.y-ST.minY)/Math.max(1e-6,sR.get(sH).p.y-sMin):1;
  const mixer=new THREE.AnimationMixer(srcRoot);mixer.clipAction(clip).play();
  const fps=30,n=Math.max(2,Math.ceil(clip.duration*fps)+1),times=new Float32Array(n);
  const vals=new Map();for(const b of map.keys())vals.set(b,new Float32Array(n*4));
  const dW=new Float32Array(n*3),W=new Map(),q=new Q(),l=new Q(),pi=new Q(),p=new V(),dp=new Q(),dpi=new Q(),rel=new Q(),id=new Q();
  for(let i=0;i<n;i++){
    const t=Math.min(clip.duration,i/fps);times[i]=t;mixer.setTime(t);srcRoot.updateMatrixWorld(true);
    for(const b of dstB){
      const r=ST.rest.get(b),pw=(b.parent&&W.get(b.parent))||r.pwq,s=map.get(b);
      let w=W.get(b)||new Q();
      if(s){s.getWorldQuaternion(q);q.multiply(sR.get(s).iq);
        if(ST.headK!==1&&HN.has(canon(b.name))){dp.copy(pw).multiply(dpi.copy(r.pwq).invert());rel.copy(dp).invert().multiply(q);q.copy(dp).multiply(id.slerp(rel,ST.headK));id.identity()}
        w.copy(q).multiply(r.wq)}else w.copy(pw).multiply(r.lq);
      W.set(b,w);
      if(s){pi.copy(pw).invert();l.copy(pi).multiply(w);const a=vals.get(b);
        if(i){const o=(i-1)*4;if(a[o]*l.x+a[o+1]*l.y+a[o+2]*l.z+a[o+3]*l.w<0){l.x=-l.x;l.y=-l.y;l.z=-l.z;l.w=-l.w}}
        a.set([l.x,l.y,l.z,l.w],i*4)}}
    if(sH){sH.getWorldPosition(p).sub(sR.get(sH).p).multiplyScalar(ratio);dW.set([p.x,p.y,p.z],i*3)}
    W.clear();
  }
  mixer.stopAllAction();mixer.uncacheRoot(srcRoot);
  return {name:label,dur:clip.duration,times,vals,dW:sH?dW:null,matched:map.size,total:ST.first.size}
}
function bakeSrc(s){
  for(const c of s.clips){
    const label=s.clips.length>1?s.name+'：'+(c.name||'動き'):s.name;
    try{const b=bake(s.root,c,label);addClip({name:label,baked:b,dur:b.dur,src:'骨 '+b.matched+'/'+b.total})}
    catch(e){addClip({name:label,ok:false,dur:c.duration,src:e.message})}}
}
function rebakeAll(){ST.clips=ST.clips.filter(c=>c.own||c.sample);for(const s of ST.srcs)bakeSrc(s)}
function addClip(c){c.id='c'+(++ST.seq);c.cache={};ST.clips.push(c)}

function hipsTrack(inPlace,getLocal,n,times){
  const r=ST.rest.get(ST.hips),a=new Float32Array(n*3),w=new V(),v=new V();
  for(let i=0;i<n;i++){getLocal(i,v);w.copy(v).sub(r.lp).applyMatrix3(r.pm);if(inPlace){w.x=0;w.z=0}
    v.copy(w).applyMatrix3(r.pinv).add(r.lp);a.set([v.x,v.y,v.z],i*3)}
  return new THREE.VectorKeyframeTrack(ST.hips.name+'.position',times,a)}
function makeClip(c,inPlace){
  if(c.baked){const b=c.baked,tr=[];
    for(const[bone,a]of b.vals)tr.push(new THREE.QuaternionKeyframeTrack(bone.name+'.quaternion',b.times,a));
    if(b.dW&&ST.hips){const r=ST.rest.get(ST.hips),d=new V();
      tr.push(hipsTrack(inPlace,(i,v)=>{d.fromArray(b.dW,i*3).applyMatrix3(r.pinv);v.copy(r.lp).add(d)},b.times.length,b.times))}
    return new THREE.AnimationClip(c.name,b.dur,tr)}
  const clip=c.clip.clone();
  if(inPlace&&ST.hips){const i=clip.tracks.findIndex(t=>t.name===ST.hips.name+'.position');
    if(i>=0){const t=clip.tracks[i];clip.tracks[i]=hipsTrack(true,(k,v)=>v.fromArray(t.values,k*3),t.times.length,t.times)}}
  return clip}

/* ---------- 人をならべる（負荷を見る） ---------- */
function newActor(i){
  const root=SkeletonUtils.clone(ST.wrap);
  const row=Math.floor((i-1)/10),col=(i-1)%10;
  if(i>0)root.position.set(2.4+row*2.2,0,(col-4.5)*1.35);
  root.traverse(o=>{if(o.isMesh){o.castShadow=i===0;o.frustumCulled=false;o.userData.m0=o.material;if(i===0)o.layers.enable(1)}});
  scene.add(root);
  const A={root,mixer:new THREE.AnimationMixer(root),acts:new Map(),cur:null,i};
  A.mixer.timeScale=ST.speed;applyLook(A);return A}
function dropActor(A){A.mixer.stopAllAction();scene.remove(A.root);if(A.help)scene.remove(A.help)}
function rebuildActors(){
  ST.actors.forEach(dropActor);ST.actors=[];
  if(!ST.wrap)return;
  for(let i=0;i<ST.count;i++)ST.actors.push(newActor(i));
  bonesHelper()}
function setCount(n){
  n=Math.max(1,Math.min(60,n|0));
  while(ST.actors.length>n)dropActor(ST.actors.pop());
  const c=ST.clips.find(x=>x.id===ST.cur);
  while(ST.actors.length<n){const A=newActor(ST.actors.length);ST.actors.push(A);if(c)playOn(A,c,0)}
  const was=ST.count>1;ST.count=n;if(was!==(n>1))view(ST.view)}
function bonesHelper(){
  const A=ST.actors[0];if(!A)return;if(A.help){scene.remove(A.help);A.help=null}
  if(ST.showBones){A.help=new THREE.SkeletonHelper(A.root);A.help.material.depthTest=false;A.help.renderOrder=9;scene.add(A.help)}}

/* ---------- 見た目（元のまま／2Dの絵に近く） ---------- */
const grad=(()=>{const d=new Uint8Array([90,90,90,255,175,175,175,255,255,255,255,255]);const t=new THREE.DataTexture(d,3,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
function toonOf(m){if(!m)return m;if(Array.isArray(m))return m.map(toonOf);
  if(!m.userData.toon)m.userData.toon=new THREE.MeshToonMaterial({color:m.color?m.color.clone():0xffffff,map:m.map||null,gradientMap:grad,
    vertexColors:!!m.vertexColors,transparent:!!m.transparent,opacity:m.opacity??1,alphaTest:m.alphaTest||0,side:m.side});
  return m.userData.toon}
function outlineMat(th){const m=new THREE.MeshBasicMaterial({color:0x15181c,side:THREE.BackSide});
  m.onBeforeCompile=s=>{s.uniforms.uO={value:th};s.vertexShader='uniform float uO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*uO;')};
  return m}
function applyLook(A){
  const toon=ST.look==='toon',add=[];
  A.root.updateMatrixWorld(true);
  A.root.traverse(o=>{if(!o.isMesh||o.userData.isOl)return;
    o.material=toon?toonOf(o.userData.m0):o.userData.m0;
    if(toon&&!o.userData.ol&&o.geometry.attributes.normal)add.push(o);
    if(o.userData.ol)o.userData.ol.visible=toon});
  for(const o of add){const ws=o.getWorldScale(new V()).x||1,th=.012/ws;let ol;
    if(o.isSkinnedMesh){ol=new THREE.SkinnedMesh(o.geometry,outlineMat(th));ol.bind(o.skeleton,o.bindMatrix);
      ol.position.copy(o.position);ol.quaternion.copy(o.quaternion);ol.scale.copy(o.scale);o.parent.add(ol)}
    else{ol=new THREE.Mesh(o.geometry,outlineMat(th));o.add(ol)}
    ol.userData.isOl=true;ol.frustumCulled=false;if(A.i===0)ol.layers.enable(1);o.userData.ol=ol}}

/* ---------- 再生 ---------- */
function playOn(A,c,fade){
  const k=c.id+(ST.inPlace?'p':'m');let act=A.acts.get(k);
  if(!act){const clip=c.cache[k]||(c.cache[k]=makeClip(c,ST.inPlace));act=A.mixer.clipAction(clip);A.acts.set(k,act)}
  const prev=A.cur;act.reset();act.setLoop(ST.loop?THREE.LoopRepeat:THREE.LoopOnce,Infinity);act.clampWhenFinished=true;
  if(A.i>0&&ST.shift)act.time=(A.i*.37)%Math.max(.01,c.dur);
  act.play();
  if(prev&&prev!==act){if(fade>0)act.crossFadeFrom(prev,fade,false);else prev.stop()}
  A.cur=act}
function play(id,fade){
  const c=ST.clips.find(x=>x.id===id);if(!c||c.ok===false)return;
  ST.cur=id;const f=fade??ST.fade;for(const A of ST.actors)playOn(A,c,f);
  if(ST.paused)setPaused(false);listClips()}
function setPaused(p){ST.paused=p;$('pp').textContent=p?'▶ 再生':'❚❚ 止める'}
function curClip(){return ST.clips.find(x=>x.id===ST.cur)}

/* ---------- 見本の兵士（仮の形。骨の名前は Mixamo と同じ） ---------- */
function sampleSoldier(){
  const N=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'];
  const P={Hips:[null,0,.72,0],Spine:['Hips',0,.08,0],Spine1:['Spine',0,.1,0],Spine2:['Spine1',0,.1,0],Neck:['Spine2',0,.1,0],Head:['Neck',0,.06,0],
    LeftShoulder:['Spine2',.06,.07,0],LeftArm:['LeftShoulder',.1,0,0],LeftForeArm:['LeftArm',.21,0,0],LeftHand:['LeftForeArm',.19,0,0],
    RightShoulder:['Spine2',-.06,.07,0],RightArm:['RightShoulder',-.1,0,0],RightForeArm:['RightArm',-.21,0,0],RightHand:['RightForeArm',-.19,0,0],
    LeftUpLeg:['Hips',.11,-.06,0],LeftLeg:['LeftUpLeg',0,-.3,0],LeftFoot:['LeftLeg',0,-.28,0],LeftToeBase:['LeftFoot',0,-.06,.1],
    RightUpLeg:['Hips',-.11,-.06,0],RightLeg:['RightUpLeg',0,-.3,0],RightFoot:['RightLeg',0,-.28,0],RightToeBase:['RightFoot',0,-.06,.1]};
  const B={},bones=[];
  for(const n of N){const b=new THREE.Bone();b.name='mixamorig'+n;const p=P[n];b.position.set(p[1],p[2],p[3]);if(p[0])B[p[0]].add(b);B[n]=b;bones.push(b)}
  const root=new THREE.Group();root.add(B.Hips);root.updateMatrixWorld(true);
  const wp=n=>B[n].getWorldPosition(new V());
  const parts=[],C={navy:0x2f4778,navy2:0x26365c,white:0xf2f2ee,skin:0xf1c9a5,black:0x16181c,blue:0x3d6fb5,boot:0x2a211b,red:0xb8362f};
  const put=(g,bone,col,m)=>{g=g.toNonIndexed?g:g;if(m)g.applyMatrix4(m);const n=g.attributes.position.count,i=N.indexOf(bone);
    const si=new Uint16Array(n*4),sw=new Float32Array(n*4),cl=new Float32Array(n*3),c=new THREE.Color(col).convertSRGBToLinear();
    for(let j=0;j<n;j++){si[j*4]=i;sw[j*4]=1;cl.set([c.r,c.g,c.b],j*3)}
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
    g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));if(g.attributes.uv)g.deleteAttribute('uv');parts.push(g)};
  const M=(x,y,z,rx,ry,rz,s)=>new THREE.Matrix4().compose(new V(x,y,z),new Q().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new V(...(s||[1,1,1])));
  const cap=(r,len)=>new THREE.CapsuleGeometry(r,len,4,10);
  const seg=(a,b,r,bone,col)=>{const A=wp(a),Bp=wp(b),mid=A.clone().add(Bp).multiplyScalar(.5),d=Bp.clone().sub(A),L=d.length();
    const q=new Q().setFromUnitVectors(new V(0,1,0),d.normalize());put(cap(r,Math.max(.01,L-r*.6)),bone,col,new THREE.Matrix4().compose(mid,q,new V(1,1,1)))};
  // 体
  put(cap(.2,.18),'Spine1',C.navy,M(0,.93,0,0,0,0,[1,1,.8]));
  put(cap(.19,.08),'Hips',C.navy2,M(0,.7,0,0,0,0,[1,1,.85]));
  put(new THREE.BoxGeometry(.36,.05,.24),'Hips',C.black,M(0,.76,0));
  put(new THREE.BoxGeometry(.3,.16,.05),'Spine2',C.blue,M(0,1.05,-.15,.2));            // セーラーの えり（せなか）
  put(new THREE.ConeGeometry(.06,.14,4),'Spine2',C.red,M(0,.98,.17,Math.PI,0,0));        // スカーフ
  // 頭
  put(new THREE.SphereGeometry(.43,24,16),'Head',C.skin,M(0,1.5,0,0,0,0,[1,.95,.95]));
  put(new THREE.CylinderGeometry(.4,.42,.16,24),'Head',C.white,M(0,1.82,0));
  put(new THREE.CylinderGeometry(.43,.43,.05,24),'Head',C.navy,M(0,1.75,0));
  for(const s of[1,-1]){put(new THREE.SphereGeometry(.045,10,8),'Head',C.black,M(.14*s,1.5,.39,0,0,0,[1,1.4,.6]));
    put(new THREE.SphereGeometry(.03,8,6),'Head',0xe59a8a,M(.25*s,1.4,.34,0,0,0,[1.4,1,.5]))}
  put(new THREE.SphereGeometry(.45,20,14,0,Math.PI*2,0,Math.PI*.42),'Head',0x3a2a20,M(0,1.52,-.04,-.5,0,0,[1,1,1])); // うしろ髪
  // 腕・脚
  for(const S of['Left','Right']){
    seg(S+'Arm',S+'ForeArm',.07,S+'Arm',C.navy);seg(S+'ForeArm',S+'Hand',.06,S+'ForeArm',C.navy);
    const h=wp(S+'Hand');put(new THREE.SphereGeometry(.07,12,8),S+'Hand',C.skin,M(h.x+(S==='Left'?.04:-.04),h.y,h.z));
    seg(S+'UpLeg',S+'Leg',.085,S+'UpLeg',C.navy2);seg(S+'Leg',S+'Foot',.075,S+'Leg',C.navy2);
    const f=wp(S+'Foot');put(new THREE.BoxGeometry(.15,.1,.26),S+'Foot',C.boot,M(f.x,.05,.04))}
  const geo=mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
  const mesh=new THREE.SkinnedMesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75}));
  root.add(mesh);root.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));
  // 見本の動き（手で作った仮のもの）
  const qt=(n,f,T)=>{const tm=[],v=[];for(let i=0;i<=30;i++){const t=i/30*T;tm.push(t);const e=f(t*Math.PI*2/T);v.push(...new Q().setFromEuler(new THREE.Euler(e[0],e[1],e[2],'XYZ')).toArray())}
    return new THREE.QuaternionKeyframeTrack('mixamorig'+n+'.quaternion',tm,v)};
  const walk=[qt('LeftUpLeg',a=>[.55*Math.sin(a),0,0],1),qt('RightUpLeg',a=>[-.55*Math.sin(a),0,0],1),
    qt('LeftLeg',a=>[.6*Math.max(0,Math.sin(a+1.6)),0,0],1),qt('RightLeg',a=>[.6*Math.max(0,-Math.sin(a+1.6)),0,0],1),
    qt('LeftArm',a=>[-.5*Math.sin(a),0,-1.25],1),qt('RightArm',a=>[.5*Math.sin(a),0,1.25],1),
    qt('Spine1',a=>[.08,.12*Math.sin(a),0],1)];
  const pos=[];const tm=[];for(let i=0;i<=30;i++){const t=i/30;tm.push(t);pos.push(0,.72+.025*Math.cos(t*Math.PI*4),0)}
  walk.push(new THREE.VectorKeyframeTrack('mixamorigHips.position',tm,pos));
  const idle=[qt('LeftArm',a=>[.05,0,-1.3+.03*Math.sin(a)],3),qt('RightArm',a=>[.05,0,1.3-.03*Math.sin(a)],3),
    qt('Spine1',a=>[.04*Math.sin(a),0,0],3),qt('Head',a=>[0,.35*Math.sin(a*.5)*Math.max(0,Math.sin(a*.5)),0],3)];
  root.animations=[];root.userData.sampleClips=[new THREE.AnimationClip('見本：足ぶみ',1,walk),new THREE.AnimationClip('見本：待機',3,idle)];
  return root}

/* ---------- ファイルを読む ---------- */
function readFile(f){
  const buf=f.arrayBuffer(),ext=(f.name.split('.').pop()||'').toLowerCase();
  return buf.then(b=>new Promise((ok,ng)=>{
    if(ext==='fbx'){try{const o=new FBXLoader().parse(b,'');ok({root:o,clips:o.animations||[]})}catch(e){ng(e)}}
    else if(ext==='glb'||ext==='gltf'||ext==='vrm'){const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);
      L.parse(b,'',g=>{const r=g.scene;r.animations=g.animations||[];ok({root:r,clips:g.animations||[]})},e=>ng(e))}
    else ng(new Error('読めない形です（GLB・GLTF・FBX）'))}))}
function keepRest(o){o.traverse(b=>{if(b.isBone)b.userData.r0={p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}})}
const base=n=>n.replace(/\.[^.]+$/,'');
async function loadModel(f){
  say('「'+f.name+'」を読んでいます…');
  try{const r=await readFile(f);let has=false;r.root.traverse(o=>{if(o.isMesh)has=true});
    if(!has)throw new Error('形（メッシュ）がありません。動きだけのファイルは「動きを足す」から読んでください');
    setModel(r.root,f.name,f.size,true);
    say('「'+f.name+'」を読みました。'+(ST.bones.length?'骨 '+ST.first.size+' 本。':'骨（リグ）がないので、動きは当たりません。'),!ST.bones.length)}
  catch(e){say('読めませんでした：'+(e.message||e),true)}}
async function loadAnims(files){
  let n=0,bad=0;
  for(const f of files){say('「'+f.name+'」を読んでいます…');
    try{const r=await readFile(f);if(!r.clips.length)throw new Error('動きが入っていません');
      keepRest(r.root);const s={name:base(f.name),root:r.root,clips:r.clips.filter(c=>c.duration>0)};ST.srcs.push(s);
      const before=ST.clips.length;bakeSrc(s);const add=ST.clips.slice(before);n+=add.filter(c=>c.ok!==false).length;bad+=add.filter(c=>c.ok===false).length;
      const g=add.find(c=>c.ok!==false);if(g)play(g.id)}
    catch(e){bad++;addClip({name:base(f.name),ok:false,dur:0,src:e.message||String(e)})}}
  listClips();say('動きを '+n+' こ足しました。'+(bad?'合わなかったもの '+bad+' こ（一覧に赤で出ています）':''),bad>0&&!n)}

/* ---------- 一覧と情報 ---------- */
function listClips(){
  $('clips').innerHTML=ST.clips.length?ST.clips.map(c=>'<button class="clip'+(c.id===ST.cur?' on':'')+(c.ok===false?' ng':'')+'" data-id="'+c.id+'"'+(c.ok===false?' disabled':'')+'><b>'+esc(c.name)+'</b><span>'+(c.dur?c.dur.toFixed(1)+' 秒・':'')+esc(c.src)+'</span></button>').join(''):'<p class="note">まだ動きがありません。</p>';
  $('ncl').textContent=ST.clips.filter(c=>c.ok!==false).length}
function info(){
  let tri=0,mats=new Set(),tex=new Set();
  ST.model.traverse(o=>{if(o.isMesh){const g=o.geometry;tri+=(g.index?g.index.count:g.attributes.position.count)/3;
    [].concat(o.material).forEach(m=>{if(!m)return;mats.add(m);for(const k of['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(m[k])tex.add(m[k])})}});
  let px=0;tex.forEach(t=>{const i=t.image;if(i&&i.width)px+=i.width*i.height});
  const rows=[['模型',ST.custom?ST.name:'見本の兵士（仮の形）'],['ファイル',ST.size?(ST.size/1048576).toFixed(2)+' MB':'—'],['三角形',Math.round(tri).toLocaleString()+' こ'],
    ['骨',ST.first.size+' 本'],['材質',mats.size+' こ'],['絵（テクスチャ）',tex.size?tex.size+' 枚・'+(px/1e6).toFixed(1)+' 百万画素':'なし']];
  $('info').innerHTML=rows.map(r=>'<dt>'+r[0]+'</dt><dd>'+esc(r[1])+'</dd>').join('');
  $('mname').textContent=rows[0][1]}

/* ---------- カメラ ---------- */
function view(v){ST.view=v;document.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  if(v==='free')return;const far=ST.count>1,d=far?15:6.2,a=v==='s'?0:v==='q'?.6:Math.PI/2;
  const tx=far?3:0;cam.position.set(tx-Math.cos(a)*d,far?3:1.15,Math.sin(a)*d);ctl.target.set(tx,1,0);ctl.update()}

/* ---------- ゲームの大きさで見る（背 22・46・90 px） ---------- */
const GS=[[22,4],[46,2],[90,1]].map(([h,zk])=>{const H2=Math.round(h/.78),W2=Math.round(H2*.8);
  const rt=new THREE.WebGLRenderTarget(W2,H2,{samples:4});rt.texture.colorSpace=THREE.SRGBColorSpace;
  const c=document.createElement('canvas');c.width=W2;c.height=H2;
  const z=document.createElement('canvas');z.width=W2*zk;z.height=H2*zk;
  return {h,zk,W:W2,H:H2,rt,buf:new Uint8Array(W2*H2*4),c,z,img:new ImageData(W2,H2)}});
$('gsize').innerHTML=GS.map((g,i)=>'<figure><div class="gs" id="gs'+i+'"></div><figcaption>'+['全体図','近く','いちばん近く'][i]+'（背 '+g.h+' px'+(g.zk>1?'・右は'+g.zk+'倍':'')+'）</figcaption></figure>').join('');
GS.forEach((g,i)=>{$('gs'+i).append(...(g.zk>1?[g.c,g.z]:[g.c]))});
const ocam=new THREE.OrthographicCamera(-1,1,1,-1,.1,50);ocam.layers.set(1);
function drawGame(){
  const A=ST.actors[0];if(!A)return;const hp=new V(0,0,0);
  if(!ST.inPlace&&ST.hips){A.root.getObjectByName(ST.hips.name)?.getWorldPosition(hp);hp.y=0}
  const a=ST.view==='s'?0:ST.view==='f'?Math.PI/2:.6,top=2.45/.78*.5;
  const bg=scene.background,fl=floor.visible;scene.background=new THREE.Color(0x3a3f44);
  for(const g of GS){ocam.top=top+.0;ocam.bottom=-top;ocam.right=top*.8;ocam.left=-top*.8;ocam.updateProjectionMatrix();
    ocam.position.set(hp.x-Math.cos(a)*10,1.12,hp.z+Math.sin(a)*10);ocam.lookAt(hp.x,1.12,hp.z);
    R.setRenderTarget(g.rt);R.render(scene,ocam);R.readRenderTargetPixels(g.rt,0,0,g.W,g.H,g.buf);
    const d=g.img.data,w4=g.W*4;for(let y=0;y<g.H;y++)d.set(g.buf.subarray((g.H-1-y)*w4,(g.H-y)*w4),y*w4);
    g.c.getContext('2d').putImageData(g.img,0,0);if(g.zk>1){const zc=g.z.getContext('2d');zc.imageSmoothingEnabled=false;zc.drawImage(g.c,0,0,g.z.width,g.z.height)}}
  R.setRenderTarget(null);scene.background=bg;floor.visible=fl}

/* ---------- まわす ---------- */
const clock=new THREE.Clock();let fc=0,acc=0,frames=0,lastF=performance.now(),fps=0;
function size(){const r=cv.parentElement.getBoundingClientRect();R.setSize(r.width,r.height,false);cam.aspect=r.width/Math.max(1,r.height);cam.updateProjectionMatrix()}
new ResizeObserver(size).observe(cv.parentElement);
function tick(){
  requestAnimationFrame(tick);
  const dt=Math.min(.1,clock.getDelta()),t0=performance.now();
  if(!ST.paused)for(const A of ST.actors)A.mixer.update(dt);
  ctl.update();R.info.reset();R.render(scene,cam);
  const tri=R.info.render.triangles,calls=R.info.render.calls;
  const t1=performance.now();acc+=t1-t0;frames++;
  if(++fc%2===0)drawGame();
  if(t1-lastF>500){fps=frames*1000/(t1-lastF);$('perf').textContent=(acc/frames).toFixed(1)+' ms';$('fps').textContent=Math.round(fps);
    $('tri').textContent=Math.round(tri).toLocaleString();$('calls').textContent=calls;acc=0;frames=0;lastF=t1;
    const ms=parseFloat($('perf').textContent);$('perfbar').style.width=Math.min(100,ms/16.7*100)+'%';$('perfbar').className=ms>8||fps<30?'hot':ms>4||fps<55?'warm':''}
  const A=ST.actors[0],c=curClip();
  if(A&&A.cur&&c&&!$('tl').matches(':active')){const tt=A.cur.time%Math.max(.001,c.dur);$('tl').value=Math.round(tt/c.dur*1000);$('tt').textContent=tt.toFixed(2)+' / '+c.dur.toFixed(2)+' 秒'}
}

/* ---------- 操作 ---------- */
$('clips').addEventListener('click',e=>{const b=e.target.closest('.clip');if(b)play(b.dataset.id)});
$('fm').addEventListener('change',e=>{const f=e.target.files[0];if(f)loadModel(f);e.target.value=''});
$('fa').addEventListener('change',e=>{const f=[...e.target.files];if(f.length)loadAnims(f);e.target.value=''});
$('sample').addEventListener('click',()=>{ST.srcs.length?setModel(sampleSoldier(),'',0,false):setModel(sampleSoldier(),'',0,false);say('見本の兵士にもどしました。')});
$('pp').addEventListener('click',()=>setPaused(!ST.paused));
$('step').addEventListener('click',()=>{setPaused(true);for(const A of ST.actors)A.mixer.update(1/30)});
$('tl').addEventListener('input',e=>{const c=curClip();if(!c)return;setPaused(true);const t=e.target.value/1000*c.dur;for(const A of ST.actors)if(A.cur){A.cur.time=t;A.mixer.update(0)}});
const rng=(id,f)=>$(id).addEventListener('input',e=>f(+e.target.value));
rng('spd',v=>{ST.speed=v;$('spdv').textContent='×'+v.toFixed(2);for(const A of ST.actors)A.mixer.timeScale=v});
rng('fade',v=>{ST.fade=v;$('fadev').textContent=v.toFixed(2)+' 秒'});
rng('cnt',v=>{setCount(v);$('cntv').textContent=v+' 人'});
$('headk').addEventListener('input',e=>{$('headkv').textContent=e.target.value+'%'});
$('headk').addEventListener('change',e=>{ST.headK=e.target.value/100;const nm=curClip()?.name;rebakeAll();for(const A of ST.actors){A.mixer.stopAllAction();A.acts.clear();A.cur=null}
  listClips();const c=ST.clips.find(x=>x.name===nm&&x.ok!==false)||ST.clips.find(x=>x.ok!==false);if(c)play(c.id,0)});
$('inpl').addEventListener('change',e=>{ST.inPlace=e.target.checked;if(ST.cur)play(ST.cur,0)});
$('loop').addEventListener('change',e=>{ST.loop=e.target.checked;if(ST.cur)play(ST.cur,0)});
$('shift').addEventListener('change',e=>{ST.shift=e.target.checked;if(ST.cur)play(ST.cur,0)});
$('look').addEventListener('change',e=>{ST.look=e.target.value;ST.actors.forEach(applyLook)});
$('bones').addEventListener('change',e=>{ST.showBones=e.target.checked;bonesHelper()});
$('bg').addEventListener('change',e=>{scene.background=new THREE.Color(BG[e.target.value]);floor.visible=grid.visible=e.target.value==='room'});
document.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>view(b.dataset.v)));
ctl.addEventListener('start',()=>{if(ST.view!=='free'){ST.view='free';document.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v==='free'))}});
// ファイルを落とす：GLB・GLTF・VRM は模型、FBX は動き（模型の札の上に落とすと模型）
addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('drag')});
addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')});
addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drag');const fs=[...e.dataTransfer.files];if(!fs.length)return;
  const onModel=!!e.target.closest('#cardModel'),isM=f=>/\.(glb|gltf|vrm)$/i.test(f.name)||onModel;
  const m=fs.find(isM),an=fs.filter(f=>f!==m&&/\.(fbx|glb|gltf)$/i.test(f.name));
  (m?loadModel(m):Promise.resolve()).then(()=>an.length&&loadAnims(an))});
addEventListener('keydown',e=>{if(e.target.matches('input,select,button'))return;if(e.code==='Space'){e.preventDefault();setPaused(!ST.paused)}
  if(e.key==='ArrowRight'){setPaused(true);for(const A of ST.actors)A.mixer.update(1/30)}});
window.C3D={ST,play,loadAnims,loadModel,setCount,view};

setModel(sampleSoldier(),'',0,false);view('q');size();tick();
$('boot').remove();
}
