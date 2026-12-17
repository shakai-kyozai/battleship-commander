// Mixamo の動き（FBX）→ 水兵・士官の関節の体（game.js の rgDraw）の形の表 data/MOCAP.js
// 使い方：
//   mkdir /tmp/t3 && cd /tmp/t3 && npm i three@0.160.0
//   node tools/mocap_conv.js /tmp/t3/node_modules/three <FBX のフォルダ> Walking Running Idle
// （名前は FBX のファイル名から .fbx を取ったもの。表のキーもその名前）
// 元の FBX はリポジトリに入れない（Mixamo の動きは商用のゲームでも使えるが、元のファイルは配らない）。
// しくみ：three.js の FBXLoader で骨の位置を 15fps で取り出し、横から少しななめ（ANG）に見た形で
//   crouch（腰の下がり）・lean（胴の前かがみ）・hN/hF（手前／奥の手）・fN/fF（足）・headX（うなずき）に直す。
//   体は2頭身なので、手・足は人の腕・脚の長さで割ってから、体の腕・脚の長さを掛ける。よく動くほうの手を手前にする。
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const [THREE_DIR,FBX_DIR,...NAMES]=process.argv.slice(2);
if(!THREE_DIR||!FBX_DIR||!NAMES.length){console.log('node tools/mocap_conv.js <three のフォルダ> <FBX のフォルダ> 名前…');process.exit(1)}
const FPS=15,ANG=.6,LEG=86,ARM=55,sL=19.5/LEG,sA=20.5/ARM,ANK=8.8,HIP0=95.5;
const PAGE=`<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script><script type="module">
import * as THREE from 'three';import {FBXLoader} from '/three/examples/jsm/loaders/FBXLoader.js';
window.conv=async(name,fps)=>{const obj=await new FBXLoader().loadAsync('/fbx/'+encodeURIComponent(name)+'.fbx');
 const clip=obj.animations.reduce((a,b)=>b.duration>a.duration?b:a);const mx=new THREE.AnimationMixer(obj);mx.clipAction(clip).play();
 const B={};obj.traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig\\d*:?/,'')]=o});
 const need=['Hips','Neck','Head','HeadTop_End','LeftArm','LeftHand','RightArm','RightHand','LeftUpLeg','LeftFoot','RightUpLeg','RightFoot'];
 const v=new THREE.Vector3(),n=Math.max(2,Math.round(clip.duration*fps)),F=[];
 for(let i=0;i<n;i++){mx.setTime(i/fps);obj.updateMatrixWorld(true);const o={};for(const k of need){B[k].getWorldPosition(v);o[k]=[v.x,v.y,v.z]}F.push(o)}
 return{dur:clip.duration,F}};window.ready=true;</script>`;
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);let f=null;
  if(u==='/'){r.writeHead(200,{'content-type':'text/html'});return r.end(PAGE)}
  if(u.startsWith('/three/'))f=path.join(THREE_DIR,u.slice(7));else if(u.startsWith('/fbx/'))f=path.join(FBX_DIR,u.slice(5));
  if(!f||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'application/octet-stream'});fs.createReadStream(f).pipe(r)});
const r1=v=>Math.round(v*10)/10,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),ca=Math.cos(ANG),sa=Math.sin(ANG);
const varOf=(F,k)=>{const m=[0,0,0];let s=0;for(const f of F)for(let i=0;i<3;i++)m[i]+=f[k][i]/F.length;for(const f of F)for(let i=0;i<3;i++)s+=(f[k][i]-m[i])**2;return s};
function toRig(F0){const swap=varOf(F0,'RightHand')>varOf(F0,'LeftHand')*1.2,sw=k=>!swap?k:k.startsWith('Left')?'Right'+k.slice(4):k.startsWith('Right')?'Left'+k.slice(5):k;
  const F=F0.map(f=>{const o={};for(const k in f)o[sw(k)]=swap?[-f[k][0],f[k][1],f[k][2]]:f[k];return o});
  return F.map(f=>{const hz=f.Hips[2]*ca+f.Hips[0]*sa,U=k=>f[k][2]*ca+f[k][0]*sa-hz,V=k=>f[k][1];
    const hipY=(V('LeftUpLeg')+V('RightUpLeg'))/2,cr=cl((HIP0-hipY)*sL/9,-.1,1.6);
    const du=U('Neck')-(U('LeftUpLeg')+U('RightUpLeg'))/2,dv=V('Neck')-hipY,lean=cl(Math.atan2(du,dv),-.6,1.2);
    const rot=(px,py)=>{const hy=-20+cr*9,dy=py-hy,c=Math.cos(lean),s=Math.sin(lean);return[px*c-dy*s,hy+px*s+dy*c]};
    const hand=(S,H,b)=>{const dy=V(H)-V(S);return[b[0]+(U(H)-U(S))*sA,b[1]-(dy>0?dy*2.2:dy)*sA]};
    const hN=hand('LeftArm','LeftHand',rot(2,-50)),hF=hand('RightArm','RightHand',rot(-2,-50));
    const foot=k=>[U(k)*sL+2,-Math.max(0,V(k)-ANK)*sL];
    const nod=(U('HeadTop_End')-U('Head'))-(du/dv)*(V('HeadTop_End')-V('Head'));
    const yaw=Math.atan2(f.LeftUpLeg[2]-f.RightUpLeg[2],f.LeftUpLeg[0]-f.RightUpLeg[0]);
    return[cr,lean,...hN,...hF,...foot('LeftFoot'),...foot('RightFoot'),cl(nod*.2,-4,4),Math.abs(yaw)>1.57?1:0].map(r1)})}
srv.listen(0,async()=>{const port=srv.address().port,b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
  await p.goto('http://localhost:'+port+'/');await p.waitForFunction('window.ready');const out={};
  for(const nm of NAMES){const r=await p.evaluate(([n,f])=>conv(n,f),[nm,FPS]);if(r.F.length<4){console.log(nm,'短すぎるので外した');continue}out[nm]={fps:FPS,fr:toRig(r.F)};console.log(nm,r.dur.toFixed(2)+'秒',out[nm].fr.length+'こま')}
  const js='// Mixamo（Adobe）の動きを、横から見た関節の体（rgDraw）の形に直した表。tools/mocap_conv.js で作る。元の FBX は入れない。\n// 1こま＝[crouch,lean,hNx,hNy,hFx,hFy,fNx,fNy,fFx,fFy,headX,裏向き]\nconst MOCAP='+JSON.stringify(out)+';\n';
  fs.writeFileSync(path.join(__dirname,'..','data','MOCAP.js'),js);console.log('data/MOCAP.js',js.length,'bytes');await b.close();srv.close()});
