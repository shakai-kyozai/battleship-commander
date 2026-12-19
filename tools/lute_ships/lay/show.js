const R=require('./rules.js');const k=process.argv[2];const D=R.fresh(k);const A=R.analyze(D);
const L={bridge:'R',turret:'T',aa:'A',mag:'M',engine:'E',tank:'K',pump:'P',shop:'S',berth:'B',corridor:'c',hoist:'H',torp:'O',sickbay:'Y',morgue:'Z',gen:'G',mess:'F',cabin:'N',cic:'C',dcc:'D',vent:'V',vtower:'W',duct:'U',ballast:'L'};
const g=D.hull.map(r=>r.split(''));D.units.forEach(u=>{const d=R.dims(u);for(let y=0;y<d.h;y++)for(let x=0;x<d.w;x++)g[u.r+y][u.c+x]=L[u.t]||'?'});
g.forEach((r,i)=>console.log('r'+i,r.join('')));console.log('hatch',D.hatches.map(h=>h.c+','+h.r).join(' '));console.log('wall',D.walls.map(h=>h.c+','+h.r).join(' '));
console.log('W',A.W,'maxW',A.maxW,'spd',A.spd.toFixed(1),'crew',A.crew,'beds',A.beds,'ready',A.ready,JSON.stringify(A.cnt));for(const c of A.checks)console.log(c.lv,c.t);
