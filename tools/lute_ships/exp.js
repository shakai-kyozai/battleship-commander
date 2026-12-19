// ShipShaper の巡洋艦から 主砲塔・対空砲座・艦橋・煙突 を書き出す（1マス＝64ピクセル、船体の絵と同じ縮尺）
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');
const save=(f,d)=>fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));
const SHIP=process.env.SHIP||'cr';
const PROPS=[];// スクリュー・舵は名前（/Propellor|Rudder/）でさがす（ノード名に実在の艦名が入るので、ここには書かない）
// 1単位あたりのピクセル：巡洋艦は船体の絵の幅÷船の長さ、戦艦は（甲板25.4〜船底-58.5）を4マス＝256ピクセルに
let CFG=({cr:{glb:'m/ss_crfull.glb',lab:'m/lab.json',ppu:2067/718.94,deck:9.1},bb:{glb:'m/ss_bbfull.glb',lab:'m/lab_bb.json',ppu:256/(25.4+58.5),deck:25.4}})[SHIP]||{};

const SPECS={};// 前の巡洋艦A・戦艦A 用の表は外した（ノード名に実在の艦名があるため）
let SPEC=SPECS[SHIP];
// tpl.json のノード名の「@」「%」は、実在の艦名の入った頭の文字（ここには書かない）。環境変数 NODEPFX・NODEPFX2 で渡す
const NM=n=>n&&n.replace('@',process.env.NODEPFX||'@').replace('%',process.env.NODEPFX2||'%');let TPL=null;
if(!SPEC){TPL=JSON.parse(fs.readFileSync('tpl.json'))[SHIP];const t=TPL,k=SHIP;CFG.glb='glb/'+(/^(hino|wald|albe|vest|volg)_/.test(t.src)?t.src:'lute_'+t.src)+'.glb';CFG.lab='m/lab_'+k+'.json';CFG.ppu=t.ppu;
  SPEC={};SPEC['tur_'+k]={node:NM(t.tur),nodes:[NM(t.tur)],rot:1};if(t.aa)SPEC['aa_'+k]={node:t.aa,nodes:[t.aa],rot:1};if(t.aa2)SPEC['aa_'+k+'_2']={node:t.aa2,nodes:[t.aa2],rot:1};if(t.torp)SPEC['torp_'+k]={node:t.torp,nodes:[t.torp],rot:1};
  SPEC['br_'+k]={labs:[['low',1],['top',2]],base:t.brClip,clip:t.brClip,rf:1};SPEC['funnel_'+k]={labs:[['fun',3]],base:t.funClip,clip:t.funLow!==undefined?t.funLow:t.funClip};
  const HL=process.env.SUP==='0'?[['hull',5]]:[['hull',5,4]],CT=process.env.SUP==='0'?t.hullTop:undefined;SPEC['hull_'+k]={labs:HL,nodes:t.props,base:0,clipTop:CT,hull:1};SPEC['hullbare_'+k]={labs:HL,base:0,clipTop:CT,hull:1}}
const PPU0=CFG.ppu;const only=process.argv[2]?process.argv[2].split(','):Object.keys(SPEC).filter(k=>!SPEC[k].hull);const test=process.env.TEST;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8766/ssexp.html');await p.waitForFunction(()=>window.ready);
console.log('init',await p.evaluate(([g,l])=>init(g,l),[CFG.glb,CFG.lab]));if(TPL){const nm=await p.evaluate(()=>names());const pr=nm.filter(n=>/Propellor|Rudder/.test(n));SPEC['hull_'+SHIP].nodes=pr;console.log('props',pr)}fs.mkdirSync('out3',{recursive:true});
const meta=fs.existsSync('out3/meta.json')?JSON.parse(fs.readFileSync('out3/meta.json')):{};
for(const key of only){const sp=SPEC[key];const PPU=PPU0*(sp.sc||1);if(sp.rf&&TPL){sp.nodes=await p.evaluate(([z0,z1,y0])=>nodesIn(['range_finder','range finder'],z0,z1,y0),[TPL.br[0],TPL.br[1],TPL.brClip]);console.log('rf',sp.nodes)}
  const info=await p.evaluate(s=>build(s),sp);console.log(key,JSON.stringify(info));
  let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const q of info)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],q.lo[i]);hi[i]=Math.max(hi[i],q.hi[i])}
  if(sp.clip!==undefined)lo[1]=Math.min(0,sp.clip-(sp.base||0));else lo[1]=Math.min(lo[1],0);
  if(sp.clipTop!==undefined)hi[1]=Math.min(hi[1],sp.clipTop-(sp.base||0));
  let w,cx=0;if(sp.rot){let r=0;for(const x of [lo[0],hi[0]])for(const z of [lo[2],hi[2]])r=Math.max(r,Math.hypot(x,z));w=Math.ceil(2*r*PPU*1.04/2)*2}
  else{w=Math.ceil((hi[2]-lo[2])*PPU*1.06/2)*2;cx=(lo[2]+hi[2])/2}
  const h=Math.ceil((hi[1]-lo[1])*PPU*1.06+4),cy=lo[1]+(h/2-2)/PPU;const base={w,h,ppu:PPU,cx,cy};
  if(sp.hull){save(`out3/${key}.png`,await p.evaluate(o=>shot(o),{...base,w:Math.ceil((hi[2]-lo[2])*PPU)+8,h:Math.ceil((hi[1]-lo[1])*PPU)+8,cy:(lo[1]+hi[1])/2}));console.log(key,JSON.stringify({lo,hi,PPU}));fs.writeFileSync(`out3/${key}.json`,JSON.stringify({lo,hi,PPU}));continue}
  const guns=info.filter(q=>q.role==='gun');
  const st={ok:{},hit:{dark:.72},wreck:{dark:.45}};
  if(sp.rot)st.wreck.bend=guns.map(q=>({n:q.n,deg:16,pivot:[0,(q.lo[1]+q.hi[1])/2,q.lo[2]]}));
  if(key.startsWith('br_')&&info.find(q=>q.n==='top')){const t=info.find(q=>q.n==='top');st.wreck.bend=[{n:'top',deg:-14,pivot:[0,t.lo[1],t.hi[2]]}]}
  if(key.startsWith('funnel_')){const f=info[0];st.wreck.bend=[{n:'fun',deg:-9,pivot:[0,f.lo[1],f.hi[2]]}]}
  const nf=sp.rot?16:1;const frames=test?[0,4]:[...Array(nf).keys()];
  for(const s in st)for(const k of frames){if(test&&s==='hit')continue;save(`out3/${key}_${s}_${String(k).padStart(2,'0')}.png`,await p.evaluate(o=>shot(o),{...base,...st[s],yaw:k*22.5}))}
  meta[key]={fw:w,fh:h,n:nf,ax:w/2,ay:Math.round((h-2+lo[1]*PPU)*10)/10};console.log(key,JSON.stringify(meta[key]))}
if(!test)fs.writeFileSync('out3/meta.json',JSON.stringify(meta));await b.close()})();
