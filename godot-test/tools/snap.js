const { chromium } = require('playwright');const fs=require('fs');
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8003/index.html?notitle');
  await p.waitForFunction(()=>typeof goBattle==='function');
  await p.evaluate(()=>{DSG=fresh('cr2');changed();SAIL=fresh('cr2');goBattle('survive');});
  await p.waitForTimeout(1500);
  const B = await p.evaluate(()=>{
    paused=true; const SH=S.SH;let rng=7;const rnd=()=>{rng=(rng*16807)%2147483647;return rng/2147483647};
    for(let k=0;k<60*60;k++){for(const r of ROLES)bots[r](S);step(S,1/60)}
    const rs=SH.rooms.filter(r=>!r.part);
    for(let i=0;i<6;i++){const r=rs[Math.floor(rnd()*rs.length)];S.rooms[r.id].fire=60}
    for(const r of rs)if(r.d>=4&&rnd()<.6)S.rooms[r.id].water=100*r.nc*(.2+.5*rnd());
    for(let i=0;i<5;i++){const r=rs[Math.floor(rnd()*rs.length)];S.rooms[r.id].hp=40}
    S.trim=1.5;
    const keep=['o2','co2','co','temp','fire','water','flood','hp'];
    const rooms={};for(const r of SH.rooms){const R=S.rooms[r.id],o={};for(const k of keep)o[k]=R[k]||0;o.smother=!!R.smother;o.fuelV=R.fuelV||0;o.bl=R.bl||0;o.oil=R.oil||0;rooms[r.id]=o}
    const fuelL={};for(const r of SH.rooms)fuelL[r.id]=!!fuelLeak(S,r);
    return {DATA:{air:DATA.air,temp:DATA.temp,water:DATA.water,flood:DATA.flood,duct:DATA.duct},DES:{deck:DES.deck},
      SH:{rooms:SH.rooms.map(r=>({id:r.id,t:r.t,n:r.n,c:r.c,d:r.d,w:r.w,h:r.h,nc:r.nc,nb:r.nb,cells:r.cells})),open:SH.open,edges:SH.edges,cellRoom:SH.cellRoom,D:{hull:SH.D.hull}},
      rooms,trim:S.trim,seal:S.seal||{},t:S.t,holes:S.holes||[],vl:S.vl?{rooms:S.vl.rooms,n:S.vl.n}:null,fuelL,vk:ventK(S),crew:S.crew.length};
  });
  fs.writeFileSync('/tmp/bench/bench.json',JSON.stringify(B));
  console.log('rooms',B.SH.rooms.length,'open',B.SH.open.length,'edges',B.SH.edges.length,'holes',B.holes.length,'vk',B.vk,'crew',B.crew, 'seal',Object.keys(B.seal).length);
  await p.addScriptTag({path:'/tmp/bench/bench_js.js'});
  const r = await p.evaluate(()=>{const B=JSON.parse(JSON.stringify(window.__B||null));return 0});
  const res = await p.evaluate(B=>{jsBench(B,600);const r=jsBench(B,3600);return {ms:r.ms,per:r.per,rooms:r.rooms}}, B);
  fs.writeFileSync('/tmp/bench/bench_js_result.json',JSON.stringify(res.rooms));
  console.log('Chrome JS 3600回',res.ms.toFixed(1),'ms 1回',(res.per*1000).toFixed(1),'µs');
  await b.close();
})();
