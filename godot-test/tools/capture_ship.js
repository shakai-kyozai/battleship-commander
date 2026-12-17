const { chromium } = require('playwright');
const fs=require('fs');
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8003/index.html?notitle');
  await p.waitForFunction(()=>typeof goBattle==='function');
  await p.evaluate(()=>{DSG=fresh('cr2');changed();SAIL=fresh('cr2');goBattle('survive');});
  await p.waitForTimeout(2000); await p.keyboard.press('4'); await p.waitForTimeout(2500);
  await p.screenshot({path:'/tmp/port/cap/ref.png'});
  const out = await p.evaluate(()=>{
    const SC=2, D=S.SH.D, o=shipLayout(D,MECH_BOX);
    // 線の位置の記録（水兵の位置）
    const pp={}; for(const k in (CREWPP||{})) if(k!=='_o') pp[k]=[CREWPP[k].x,CREWPP[k].y];
    const stubs=['drawCrew','drawOfficers','drawOfficerBodies','drawFire','drawWater','drawSmoke','drawSmokeOut','drawFunnelSmoke','drawStars','drawAir','drawAirFx','drawShellsIn','sideColumns','sideGuns','drawHurt','drawDead','drawSwimmers','drawPhoneCalls','drawBowWave','drawHoses','drawIncIn','drawHoistFx','drawCasings','drawSwimRings','drawAAPosts','drawDevMarks'];
    const keep={}; for(const n of stubs){ try{ keep[n]=eval(n); eval(n+'=function(){}'); }catch(e){} }
    const g0=g; const cv=document.createElement('canvas'); cv.width=CW*SC; cv.height=CH*SC; const cx=cv.getContext('2d'); cx.scale(SC,SC);
    g=cx; let err=null; try{ drawShip(MECH_BOX,'full'); }catch(e){err=e.message} 
    // 海（PixiJS を使わない形）
    const sv=document.createElement('canvas'); sv.width=CW; sv.height=CH; const sx=sv.getContext('2d'); g=sx; sx.fillStyle='#7fb2d6'; sx.fillRect(0,0,CW,CH); let err2=null; try{ sideSea(o,{x:0,y:0,w:CW,h:CH}); }catch(e){err2=e.message}
    g=g0; for(const n in keep) eval(n+'=keep[n]');
    // 水兵の絵
    const cost={}, spr={}, poses=['st','w1','wm','w2','wn','k1','k2','r1','r2','c1','c2'];
    const crew=S.crew.map(m=>{const V=S.SH.divs[m.div],col=V?V.col:DATA.crewCol.dc,t=m.dep?'wo':m.div==='dc'?'dc':V?V.t:'bridge';const key=t+'|'+col+'|'+(m.id%3)+'|'+(m.id%2);
      if(!spr[key]){spr[key]={};for(const ps of poses){const im=caSprite(caCost(t),col,m.id%3,m.id%2,ps);spr[key][ps]=im.toDataURL?im.toDataURL():null;}}
      return {id:m.id,div:m.div,home:m.home,c:m.c,d:m.d,key,dc:m.div==='dc'}});
    const rooms=S.SH.rooms.map(r=>({id:r.id,t:r.t,n:r.n,c:r.c,d:r.d,w:r.w,h:r.h,cells:r.cells,part:!!r.part}));
    const edges=S.SH.edges.map(e=>({a:e.a,b:e.b,k:e.k,c:e.c,d:e.d}));
    return {o:{x:o.x,y:o.y,cs:o.cs},sc:SC,cw:CW,ch:CH,box:MECH_BOX,err,err2,base:cv.toDataURL('image/png'),sea:sv.toDataURL('image/png'),crew,spr,rooms,edges,pp,seaY:(typeof seaY==='function'?seaY(o):null)};
  });
  console.log('err',out.err,out.err2,'crew',out.crew.length,'keys',Object.keys(out.spr).length,'pp',Object.keys(out.pp).length, 'seaY',out.seaY);
  const w=(n,d)=>fs.writeFileSync('/tmp/port/cap/'+n,Buffer.from(d.split(',')[1],'base64'));
  w('base.png',out.base); w('sea.png',out.sea);
  const sprs={}; let i=0; for(const k in out.spr){ sprs[k]={}; for(const ps in out.spr[k]){ const f='spr_'+(i)+'_'+ps+'.png'; w(f,out.spr[k][ps]); sprs[k][ps]=f;} i++; }
  delete out.base; delete out.sea; out.spr=sprs;
  fs.writeFileSync('/tmp/port/cap/ship.json',JSON.stringify(out));
  await b.close();
})();
