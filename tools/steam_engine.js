// 機関室の蒸気機関（"Steam Engine Lowpoly" by Kaan Kırcalı, CC BY 4.0）の GLB から、動く絵の連番を作る → data/STEAMENG.js
// 使い方：node tools/steam_engine.js <GLB> <three の束 t3.js>
//   t3.js は tools/char3d の entry.js から作る（npm i three@0.160.0 esbuild && npx esbuild tools/char3d/entry.js --bundle --minify --format=iife --outfile=t3.js）。
//   元の GLB と t3.js はリポジトリに入れない。
// 模型の動き（Take 001：はずみ車が1回転する 0.667秒）を N こまに。ベルトと上の小さな車（工場の機械へ動力を送る部分）は船に合わないので外す。
// 無傷 ok・損傷 hit（すす・少し暗い）は N こま、大破 wreck は止まった1こま（傾き・焼け・上を斜めに欠く）。
const {chromium}=require(process.env.PW||'/opt/node-tools/node_modules/playwright');const fs=require('fs'),path=require('path'),os=require('os');
const N=16,FW=240,glb=process.argv[2],t3=process.argv[3];if(!glb||!t3){console.log('node tools/steam_engine.js <glb> <t3.js>');process.exit(1)}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'seng-'));fs.copyFileSync(glb,path.join(tmp,'m.glb'));fs.copyFileSync(t3,path.join(tmp,'t3.js'));
fs.writeFileSync(path.join(tmp,'r.html'),`<html><body style="margin:0"><script src="t3.js"></script><script>const {THREE,GLTFLoader}=window.T3;
window.go=async(N,FW)=>{const r=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setClearColor(0,0);r.outputColorSpace=THREE.SRGBColorSpace;
const sc=new THREE.Scene();sc.add(new THREE.AmbientLight(0xdfe6ee,2.6));const d=new THREE.DirectionalLight(0xffffff,3.2);d.position.set(2,4,5);sc.add(d);const d2=new THREE.DirectionalLight(0x9fb4d0,1.6);d2.position.set(-4,1,2);sc.add(d2);
const g=await new Promise((ok,ng)=>new GLTFLoader().load('m.glb',ok,null,ng)),m=g.scene;sc.add(m);
const HIDE=['UstKasnak_low','kayis_kucuk_low','kayis_buyuk_low'];m.traverse(o=>{if(HIDE.includes(o.name)||o.isSkinnedMesh)o.visible=false;if(o.isMesh&&o.material){o.material.metalness=Math.min(o.material.metalness??0,.35);o.material.roughness=Math.max(o.material.roughness??1,.5)}});
const mix=new THREE.AnimationMixer(m),clip=g.animations[0];mix.clipAction(clip).play();const T=clip.duration;
const yaw=.22,pitch=.14,dir=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
// 見える部品だけの、カメラから見た大きさ（全部のこまを合わせる）
const cam=new THREE.OrthographicCamera(-1,1,1,-1,.01,1e5);cam.position.copy(dir.clone().multiplyScalar(3000));cam.lookAt(0,0,0);cam.updateMatrixWorld(true);const inv=cam.matrixWorldInverse;
const bb=new THREE.Box3(),v=new THREE.Vector3();for(let i=0;i<N;i++){mix.setTime(i/N*T);m.updateMatrixWorld(true);m.traverse(o=>{if(!o.isMesh||!o.visible)return;let p=o;while(p){if(!p.visible)return;p=p.parent}const a=o.geometry.attributes.position;for(let j=0;j<a.count;j++){v.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld).applyMatrix4(inv);bb.expandByPoint(v)}})}
const pad=.02,w=bb.max.x-bb.min.x,h=bb.max.y-bb.min.y,FH=Math.round(FW*h/w);cam.left=bb.min.x-w*pad;cam.right=bb.max.x+w*pad;cam.bottom=bb.min.y-h*pad;cam.top=bb.max.y+h*pad;cam.updateProjectionMatrix();
const fw=Math.round(FW*(1+2*pad)),fh=Math.round(FH*(1+2*pad));r.setSize(fw*2,fh*2);
const frames=[];for(let i=0;i<N;i++){mix.setTime(i/N*T);m.updateMatrixWorld(true);r.render(sc,cam);const c=document.createElement('canvas');c.width=fw;c.height=fh;const cx=c.getContext('2d');cx.filter='brightness(1.15) contrast(1.08) saturate(.85)';cx.drawImage(r.domElement,0,0,fw,fh);frames.push(c)}
// 決まった乱数（すすの位置を毎回同じに）
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;const soot=[];for(let i=0;i<14;i++)soot.push([rnd(),rnd(),.08+rnd()*.16,.25+rnd()*.35]);
const hitOf=src=>{const c=document.createElement('canvas');c.width=fw;c.height=fh;const x=c.getContext('2d');x.filter='brightness(.78) saturate(.7)';x.drawImage(src,0,0);x.filter='none';x.globalCompositeOperation='source-atop';
  for(const [a,b,rr,al] of soot){const gr=x.createRadialGradient(a*fw,b*fh,0,a*fw,b*fh,rr*fw);gr.addColorStop(0,'rgba(18,14,10,'+al+')');gr.addColorStop(1,'rgba(18,14,10,0)');x.fillStyle=gr;x.fillRect(0,0,fw,fh)}return c};
const wreckOf=src=>{const c=document.createElement('canvas');c.width=fw;c.height=fh;const x=c.getContext('2d');x.save();x.translate(fw/2,fh);x.rotate(-.06);x.filter='brightness(.5) saturate(.45) sepia(.25)';x.drawImage(src,-fw/2,-fh);x.restore();x.filter='none';
  x.globalCompositeOperation='source-atop';for(const [a,b,rr,al] of soot){const gr=x.createRadialGradient(a*fw,b*fh,0,a*fw,b*fh,rr*fw*1.4);gr.addColorStop(0,'rgba(8,6,4,'+Math.min(.85,al*1.8)+')');gr.addColorStop(1,'rgba(8,6,4,0)');x.fillStyle=gr;x.fillRect(0,0,fw,fh)}
  x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(fw*.55,0);x.lineTo(fw,0);x.lineTo(fw,fh*.32);x.lineTo(fw*.86,fh*.22);x.lineTo(fw*.74,fh*.12);x.closePath();x.fill();return c};
const sheet=L=>{const cols=Math.min(8,L.length),C=document.createElement('canvas');C.width=fw*cols;C.height=fh*Math.ceil(L.length/cols);const x=C.getContext('2d');L.forEach((f,i)=>x.drawImage(f,(i%cols)*fw,Math.floor(i/cols)*fh));return C.toDataURL('image/webp',.85)};
return {fw,fh,T,ok:sheet(frames),hit:sheet(frames.map(hitOf)),wreck:sheet([wreckOf(frames[0])])}};</script></body></html>`);
(async()=>{const br=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});const p=await br.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+path.join(tmp,'r.html'));const o=await p.evaluate(([n,fw])=>go(n,fw),[N,FW]);await br.close();
const js='const STEAMENG='+JSON.stringify({n:N,cols:8,fw:o.fw,fh:o.fh,loop:+o.T.toFixed(3),ok:o.ok,hit:o.hit,wreck:o.wreck})+';\n';fs.writeFileSync(path.join(__dirname,'../data/STEAMENG.js'),js);console.log('data/STEAMENG.js',js.length,'bytes',o.fw,'x',o.fh)})();
