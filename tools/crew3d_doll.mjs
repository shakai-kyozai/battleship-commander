// 3Dの水兵の「人形」の模型を作る（先生 2026-12-17「この動作確認の兵士みたいなスタイルがいい」）。
// tools/char3d の「見本の兵士（仮の形）」と同じ作り：球・円柱・カプセルの部品を骨1本ずつに付けた、骨の名前が Mixamo と同じ人形。
// 色は頂点の色（絵なし）。マゼンタ（帽子の帯・スカーフ）は crew3d.js がその人の班の色にかえる。
//   npm i three@0.160.0 @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//   node tools/crew3d_doll.mjs <出す.glb>   （そのあと tools/char3d で動きを取り出し、tools/crew3d_pack.js で data/CREW3D.js に）
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Document,NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {quantize,reorder} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
const out=process.argv[2]||'doll.glb',V=THREE.Vector3,Q=THREE.Quaternion;
// 骨（親・親からの位置）。回転はすべて0（T ポーズ）
const N=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'];
const P={Hips:[null,0,.72,0],Spine:['Hips',0,.08,0],Spine1:['Spine',0,.1,0],Spine2:['Spine1',0,.1,0],Neck:['Spine2',0,.1,0],Head:['Neck',0,.06,0],
  LeftShoulder:['Spine2',.06,.07,0],LeftArm:['LeftShoulder',.1,0,0],LeftForeArm:['LeftArm',.21,0,0],LeftHand:['LeftForeArm',.19,0,0],
  RightShoulder:['Spine2',-.06,.07,0],RightArm:['RightShoulder',-.1,0,0],RightForeArm:['RightArm',-.21,0,0],RightHand:['RightForeArm',-.19,0,0],
  LeftUpLeg:['Hips',.11,-.06,0],LeftLeg:['LeftUpLeg',0,-.3,0],LeftFoot:['LeftLeg',0,-.28,0],LeftToeBase:['LeftFoot',0,-.06,.1],
  RightUpLeg:['Hips',-.11,-.06,0],RightLeg:['RightUpLeg',0,-.3,0],RightFoot:['RightLeg',0,-.28,0],RightToeBase:['RightFoot',0,-.06,.1]};
const W={};for(const n of N){const p=P[n];W[n]=new V(p[1],p[2],p[3]);if(p[0])W[n].add(W[p[0]])}
const C={navy:0x2f4778,navy2:0x26365c,white:0xf2f2ee,skin:0xf1c9a5,black:0x16181c,blue:0x3d6fb5,boot:0x2a211b,role:0xff00ff,hair:0x3a2a20,cheek:0xe59a8a};
const parts=[];
const put=(g,bone,col,m)=>{if(m)g.applyMatrix4(m);if(g.attributes.uv)g.deleteAttribute('uv');const n=g.attributes.position.count,i=N.indexOf(bone);
  const si=new Uint16Array(n*4),sw=new Float32Array(n*4),cl=new Float32Array(n*3),c=new THREE.Color(col);c.convertSRGBToLinear();
  for(let j=0;j<n;j++){si[j*4]=i;sw[j*4]=1;cl[j*3]=c.r;cl[j*3+1]=c.g;cl[j*3+2]=c.b}
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));parts.push(g)};
const M=(x,y,z,rx,ry,rz,s)=>new THREE.Matrix4().compose(new V(x,y,z),new Q().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new V(...(s||[1,1,1])));
const cap=(r,len)=>new THREE.CapsuleGeometry(r,len,3,8);
const seg=(a,b,r,bone,col)=>{const A=W[a],B=W[b],mid=A.clone().add(B).multiplyScalar(.5),d=B.clone().sub(A),L=d.length();
  put(cap(r,Math.max(.01,L-r*.6)),bone,col,new THREE.Matrix4().compose(mid,new Q().setFromUnitVectors(new V(0,1,0),d.normalize()),new V(1,1,1)))};
// 体（ゲームの小ささでも読めるように、見本より腕・脚を少し太く）
put(cap(.2,.18),'Spine1',C.navy,M(0,.93,0,0,0,0,[1,1,.8]));
put(cap(.19,.08),'Hips',C.navy2,M(0,.7,0,0,0,0,[1,1,.85]));
put(new THREE.BoxGeometry(.36,.05,.24),'Hips',C.black,M(0,.76,0));
put(new THREE.BoxGeometry(.3,.16,.05),'Spine2',C.blue,M(0,1.05,-.15,.2));             // セーラーのえり（せなか）
put(new THREE.ConeGeometry(.07,.16,4),'Spine2',C.role,M(0,.98,.17,Math.PI,0,0));        // スカーフ（班の色）
// 頭
put(new THREE.SphereGeometry(.43,20,14),'Head',C.skin,M(0,1.5,0,0,0,0,[1,.95,.95]));
put(new THREE.CylinderGeometry(.4,.42,.16,20),'Head',C.white,M(0,1.82,0));
put(new THREE.CylinderGeometry(.435,.435,.06,20),'Head',C.role,M(0,1.75,0));            // 帽子の帯（班の色）
for(const s of[1,-1]){put(new THREE.SphereGeometry(.05,8,6),'Head',C.black,M(.14*s,1.5,.39,0,0,0,[1,1.4,.6]));
  put(new THREE.SphereGeometry(.035,6,4),'Head',C.cheek,M(.25*s,1.4,.34,0,0,0,[1.4,1,.5]))}
put(new THREE.SphereGeometry(.45,16,8,0,Math.PI*2,0,Math.PI*.42),'Head',C.hair,M(0,1.52,-.04,-.5,0,0)); // うしろ髪
// 腕・脚
for(const S of['Left','Right']){
  seg(S+'Arm',S+'ForeArm',.08,S+'Arm',C.navy);seg(S+'ForeArm',S+'Hand',.07,S+'ForeArm',C.navy);
  const h=W[S+'Hand'];put(new THREE.SphereGeometry(.08,10,8),S+'Hand',C.skin,M(h.x+(S==='Left'?.045:-.045),h.y,h.z));
  seg(S+'UpLeg',S+'Leg',.095,S+'UpLeg',C.navy2);seg(S+'Leg',S+'Foot',.085,S+'Leg',C.navy2);
  const f=W[S+'Foot'];put(new THREE.BoxGeometry(.16,.1,.27),S+'Foot',C.boot,M(f.x,.05,.04))}
const geo=mergeGeometries(parts);
// GLB に書く
const doc=new Document(),buf=doc.createBuffer();
const acc=(arr,type)=>doc.createAccessor().setArray(arr).setType(type).setBuffer(buf);
const prim=doc.createPrimitive()
  .setAttribute('POSITION',acc(new Float32Array(geo.attributes.position.array),'VEC3'))
  .setAttribute('NORMAL',acc(new Float32Array(geo.attributes.normal.array),'VEC3'))
  .setAttribute('COLOR_0',acc(new Float32Array(geo.attributes.color.array),'VEC3'))
  .setAttribute('JOINTS_0',acc(new Uint16Array(geo.attributes.skinIndex.array),'VEC4'))
  .setAttribute('WEIGHTS_0',acc(new Float32Array(geo.attributes.skinWeight.array),'VEC4'))
  .setIndices(acc(geo.attributes.position.count>65535?new Uint32Array(geo.index.array):new Uint16Array(geo.index.array),'SCALAR'))
  .setMaterial(doc.createMaterial('crew').setBaseColorFactor([1,1,1,1]).setRoughnessFactor(.75).setMetallicFactor(0));
const mesh=doc.createMesh('crew').addPrimitive(prim);
const BN={};for(const n of N){const p=P[n];BN[n]=doc.createNode('mixamorig:'+n).setTranslation([p[1],p[2],p[3]]);if(p[0])BN[p[0]].addChild(BN[n])}
const ibm=new Float32Array(N.length*16);N.forEach((n,i)=>{const w=W[n];ibm.set([1,0,0,0,0,1,0,0,0,0,1,0,-w.x,-w.y,-w.z,1],i*16)});
const skin=doc.createSkin('crew').setSkeleton(BN.Hips).setInverseBindMatrices(acc(ibm,'MAT4'));for(const n of N)skin.addJoint(BN[n]);
const mn=doc.createNode('crew').setMesh(mesh).setSkin(skin);
doc.createScene('crew').addChild(BN.Hips).addChild(mn);
await MeshoptEncoder.ready;await MeshoptDecoder.ready;
await doc.transform(reorder({encoder:MeshoptEncoder}),quantize({quantizeNormal:10,quantizePosition:14,quantizeColor:8}));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
await io.write(out,doc);
const fs=await import('fs');console.log(out,fs.statSync(out).size,'bytes',geo.index.count/3,'triangles',geo.attributes.position.count,'vertices');
