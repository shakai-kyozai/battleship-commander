// 先生の水密扉（ハッチ）の3D（GLB）から、水圧で飛ぶ扉の回る絵の連番を作る → data/HATCHFLY.js
// 使い方：node tools/hatch_fly.js <GLB のファイル>   （元の GLB はリポジトリに入れない）
// 縦の軸で1回転（N こま）。画面の中の回転は flood2.js がキャンバスで足す。
const {chromium}=require(process.env.PW||'/opt/node-tools/node_modules/playwright');const fs=require('fs'),path=require('path'),os=require('os');
const N=24,PX=128,glb=process.argv[2];if(!glb){console.log('node tools/hatch_fly.js <glb>');process.exit(1)}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hfly-'));fs.copyFileSync(glb,path.join(tmp,'h.glb'));fs.copyFileSync(path.join(__dirname,'../lib/three.js'),path.join(tmp,'three.js'));
fs.writeFileSync(path.join(tmp,'r.html'),`<html><body style="margin:0"><script src="three.js"></script><script>const THREE=window.T3;
window.go=async(N,P)=>{const W=P*2,r=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setSize(W,W);r.setClearColor(0,0);r.outputColorSpace=THREE.SRGBColorSpace;
const sc=new THREE.Scene();sc.add(new THREE.AmbientLight(0xffffff,1.1));const d=new THREE.DirectionalLight(0xffffff,2.2);d.position.set(2,3,4);sc.add(d);const d2=new THREE.DirectionalLight(0xaabbff,.7);d2.position.set(-3,1,-2);sc.add(d2);
const g=await new Promise((ok,ng)=>new THREE.GLTFLoader().load('h.glb',ok,null,ng)),m=g.scene;m.traverse(o=>{if(o.isMesh&&o.material)o.material.metalness=Math.min(o.material.metalness??0,.3)});
const b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());m.position.sub(c);const pv=new THREE.Group();pv.add(m);sc.add(pv);
const R=Math.max(s.x,s.y,s.z)*.6,cam=new THREE.OrthographicCamera(-R,R,R,-R,.01,100);cam.position.set(0,0,10);cam.lookAt(0,0,0);const out=[];
for(let i=0;i<N;i++){pv.rotation.set(.18,i/N*Math.PI*2,0);r.render(sc,cam);const c2=document.createElement('canvas');c2.width=c2.height=P;c2.getContext('2d').drawImage(r.domElement,0,0,P,P);out.push(c2)}
const C=document.createElement('canvas');C.width=P*6;C.height=P*Math.ceil(N/6);const x=C.getContext('2d');out.forEach((c3,i)=>x.drawImage(c3,(i%6)*P,Math.floor(i/6)*P));
return {src:C.toDataURL('image/webp',.82),h:s.y/Math.max(s.x,s.y,s.z)/1.2}};</script></body></html>`);
(async()=>{const br=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});const p=await br.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+path.join(tmp,'r.html'));const o=await p.evaluate(([n,px])=>go(n,px),[N,PX]);await br.close();
const js='const HATCHFLY='+JSON.stringify({n:N,px:PX,cols:6,h:+o.h.toFixed(3),src:o.src})+';\n';fs.writeFileSync(path.join(__dirname,'../data/HATCHFLY.js'),js);console.log('data/HATCHFLY.js',js.length,'bytes')})();
