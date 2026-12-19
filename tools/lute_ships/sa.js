const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');const T=JSON.parse(fs.readFileSync('tpl.json')),DR=JSON.parse(fs.readFileSync('draft.json'));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8766/sa.html');await p.waitForFunction(()=>window.ready);fs.mkdirSync('sa',{recursive:true});
for(const k of (process.argv.slice(2).length?process.argv.slice(2):Object.keys(T))){const t=T[k],wl=t.deck-(1-DR[k])*t.cell;const r=await p.evaluate(([u,w])=>load(u,w),['glb/'+(/^(hino|wald|albe|vest|volg)/.test(t.src)?t.src:'lute_'+t.src)+'.glb',wl]);
 const len=300,H=Math.ceil(r.top*len/r.L)+30,W=330,ay=H-12;
 for(let i=0;i<9;i++){const d=await p.evaluate(a=>shot(...a),[W,H,ay,len,i*22.5,2]);fs.writeFileSync(`sa/${k}_${i}.png`,Buffer.from(d.split(',')[1],'base64'))}
 fs.writeFileSync(`sa/${k}.json`,JSON.stringify({W,H,ay,len,wl}));console.log(k,W,H)}
await b.close()})();
