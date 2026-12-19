// 文字の図から最初の船を作り、rules_sim.js の決まりで調べる。node lay.js <k>  → <k>.json
const fs=require('fs');const R=require('./rules.js');const k=process.argv[2];const T=JSON.parse(fs.readFileSync('/tmp/lute/tpl.json'))[k];
const txt=fs.readFileSync(k+'.txt','utf8');const rows=['','','','','','',''];for(const l of txt.split('\n'))if(/^r\d /.test(l))rows[+l[1]]=l.slice(3);
const Wd=70;for(let i=0;i<7;i++)rows[i]=rows[i].padEnd(Wd,'.');
const L={R:['bridge'],T:['turret'],A:['aa'],a:['aa',0,0,2],d:['aa',0,0,4],M:['mag'],m:['mag',0,1],W:['mag',1],E:['engine'],K:['tank'],P:['pump'],S:['shop'],B:['berth'],b:['berth',0,1],V:['berth',1],c:['corridor'],H:['hoist'],O:['torp'],
 Y:['sickbay'],y:['sickbay',0,1],Z:['morgue'],G:['gen'],F:['mess'],N:['cabin'],C:['cic'],D:['dcc'],X:['vent'],L:['ballast'],Q:['vtower'],U:['duct']};
const hull=rows.map(s=>s.replace(/[^.]/g,'#'));const seen=new Set(),units=[];
rows.forEach((s,r)=>{for(let c=0;c<s.length;c++){const ch=s[c];if(ch==='.'||ch==='#'||seen.has(c+','+r))continue;const t=L[ch];if(!t)throw 'bad '+ch;
  const u={t:t[0],c,r};if(t[1])u.rot=true;if(t[2])u.s=1;if(t[3])u.v=t[3];const d=R.dims(u);for(let y=0;y<d.h;y++)for(let x=0;x<d.w;x++){if(rows[r+y][c+x]!==ch)throw `unit ${ch} at ${c},${r} broken`;seen.add((c+x)+','+(r+y))}units.push(u)}});
const D={cls:k,hull,units,walls:[],hatches:[]};
const m=R.occMap(D);for(let r=1;r<7;r++)for(let c=0;c<Wd;c++){const a=m[c+','+(r-1)],b=m[c+','+r];if(a===undefined||b===undefined||a===b)continue;if(units[a].t==='corridor'&&units[b].t==='corridor')D.hatches.push({c,r})}
const ex=(txt.match(/^hatch (.*)$/m)||[,''])[1].trim();if(ex)for(const p of ex.split(/\s+/)){const [c,r]=p.split(',').map(Number);D.hatches.push({c,r})}
const wl=(txt.match(/^wall (.*)$/m)||[,''])[1].trim();if(wl)for(const p of wl.split(/\s+/)){const [c,r]=p.split(',').map(Number);D.walls.push({c,r})}
const A=R.analyze(D);
console.log(k,'W',A.W,'maxW',A.maxW,'spd',A.spd.toFixed(1),'crew',A.crew,'beds',A.beds,'trim',A.trim.toFixed(2),'ready',A.ready,'cnt',JSON.stringify(A.cnt));
for(const c of A.checks)if(c.lv!=='ok')console.log(' ',c.lv,c.t);
const un=D.units.map((u,i)=>A.reach[i]?null:u.t+'@'+u.c+','+u.r).filter(Boolean);if(un.length)console.log(' unreach',un.join(' '));
D.units.forEach((u,i)=>{const e=R.canPlace(D,u,i);if(e)console.log(' bad',u.t,u.c,u.r,e)});
if(A.tur)A.tur.forEach((t,i)=>{if(t&&!t.fed)console.log(' turret not fed',D.units[i].c,D.units[i].r)});
fs.writeFileSync(k+'.json',JSON.stringify({hull,start:units,hatches:D.hatches,walls:D.walls}));
