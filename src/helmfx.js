// ===== 操艦の「近くの海」：自艦のまわりを大きく見せる丸い窓（見た目だけ。計算は rules_sim.js） =====
// 海図は数 km を1画面に入れるので、自艦は1秒に1ピクセルも動かない。ここでは半径 HFX.view（m）だけを大きくかき、
//   ・流れる波と航跡で、進んでいること・曲がっていることが見える
//   ・今の舵と速さで進む先（HFX.ahead 秒）を点線でかく
//   ・敵弾の落下点を「当たる形」（船の長さ×幅 DATA.evade）の実寸でかき、このまま進むと当たる（赤）／それる（緑）を色で知らせる
//   ・かわしたら「回避！」と数える
const HFX={view:500,R:128,cx:232,cy:334,ahead:16,trail:[],lastT:-1,pops:[],t:-1};
// 今の旋回と速さのまま進んだときの位置（計算は rules_sim.js の leadPos と同じ）
function hfxPath(T,n){const P=[];for(let i=0;i<=n;i++){const q=leadPos(S,T*i/n,true);q.t=T*i/n;P.push(q)}return P}
function hfxThreat(s){const fl=s.tLand-S.t;if(fl<0)return false;const p=leadPos(S,fl,true);return shellHits(S,s.x,s.y,p.x,p.y,p.h)}
// 細長い「当たる形」（落下点を中心に、着弾のときの船の向きで）
function hfxCap(p,h,L,w){g.save();g.translate(p.x,p.y);g.rotate(rad(h));g.beginPath();g.arc(0,-L/2,w,Math.PI,0);g.lineTo(w,L/2);g.arc(0,L/2,w,0,Math.PI);g.closePath();g.restore()}
function hfxTrack(){const sh=S.ship;if(S.t<HFX.t-.5)HFX.trail=[];HFX.t=S.t;
  HFX.pops=S.fx.filter(f=>S.t-f.t<3.2&&S.t>=f.t&&(f.k==='splash'&&f.big||f.k==='hitMe'&&!f.bomb)).map(f=>({t:f.t,x:f.x,y:f.y,k:f.k==='hitMe'?'hit':f.dodge?'dodge':f.near?'near':'far'}));
  if(S.t-HFX.lastT>.25||S.t<HFX.lastT){HFX.lastT=S.t;HFX.trail.push({x:sh.x,y:sh.y,v:Math.abs(sh.spd)});if(HFX.trail.length>120)HFX.trail.shift()}}
// 海図の上：進む先の線と、落下点の強調
function hfxMap(){const sh=S.ship,M=MAP,sc=MAPR/HV.range,c=HV.c||1;const W=(x,y)=>({x:M.cx+(x-sh.x)*sc,y:M.cy-(y-sh.y)*sc*c});
  const T=Math.max(HFX.ahead,Math.min(90,26/Math.max(.2,Math.abs(sh.spd)*sc))),P=hfxPath(T,24);g.save();g.setLineDash([5,5]);g.strokeStyle='rgba(140,255,170,.85)';g.lineWidth=2;g.beginPath();P.forEach((p,i)=>{const q=W(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.stroke();g.setLineDash([]);
  for(const s of S.salvos){if(s.done)continue;const fl=s.tLand-S.t,th=hfxThreat(s),p=W(s.x,s.y),r=Math.max(12,evadeHalf(S).L*.5*sc*1.4)+Math.max(0,fl)*1.2,bl=.55+.45*Math.sin(S.t*10);
    g.strokeStyle=th?'rgba(255,60,60,'+bl+')':'rgba(140,255,170,.8)';g.lineWidth=th?3:1.5;g.beginPath();g.ellipse(p.x,p.y,r,r*c,0,0,7);g.stroke()}
  g.restore()}
// 近くの海の窓
function hfxLens(){const sh=S.ship,L=HFX,R=L.R,sc=R/L.view,cx=L.cx,cy=L.cy,E=evadeHalf(S),hr=E.w*1.5;const W=(x,y)=>({x:cx+(x-sh.x)*sc,y:cy-(y-sh.y)*sc});
  let danger=false;for(const s of S.salvos)if(!s.done&&hfxThreat(s))danger=true;
  g.save();
  // わく
  g.fillStyle='rgba(8,20,30,.55)';g.beginPath();g.arc(cx,cy,R+9,0,7);g.fill();
  g.save();g.beginPath();g.arc(cx,cy,R,0,7);g.clip();
  const gd=g.createRadialGradient(cx,cy,0,cx,cy,R);gd.addColorStop(0,'#1a6f9c');gd.addColorStop(1,'#0c4a70');g.fillStyle=gd;g.fillRect(cx-R,cy-R,2*R,2*R);
  // 流れる波（海に固定。船が進むと後ろへ流れる）
  const cell=46,i0=Math.floor((sh.x-L.view)/cell),i1=Math.ceil((sh.x+L.view)/cell),j0=Math.floor((sh.y-L.view)/cell),j1=Math.ceil((sh.y+L.view)/cell);g.lineWidth=1.6;
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const h=hash(i,j);if(h>.6)continue;const p=W((i+hash(j,i))*cell,(j+hash(i+7,j))*cell),a=.16+.2*(.5+.5*Math.sin(S.t*1.3+h*40)),l=5+h*8;g.strokeStyle='rgba(205,235,255,'+a+')';g.beginPath();g.moveTo(p.x-l,p.y);g.quadraticCurveTo(p.x-l/2,p.y-3,p.x,p.y);g.quadraticCurveTo(p.x+l/2,p.y+3,p.x+l,p.y);g.stroke()}
  // 100m の目盛り
  g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1;g.setLineDash([4,6]);for(let d=200;d<L.view;d+=200){g.beginPath();g.arc(cx,cy,d*sc,0,7);g.stroke()}g.setLineDash([]);
  // 航跡（白い泡。速いほど太い）
  for(let i=1;i<L.trail.length;i++){const a=W(L.trail[i-1].x,L.trail[i-1].y),b=W(L.trail[i].x,L.trail[i].y),f=i/L.trail.length;if(Math.hypot(b.x-a.x,b.y-a.y)>60)continue;g.strokeStyle='rgba(240,250,255,'+(f*.55)+')';g.lineWidth=(3+L.trail[i].v*.5)*(1.6-f*.9);g.lineCap='round';g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
  // 進む先（5秒ごとに印）
  {const P=hfxPath(L.ahead,32);g.setLineDash([7,6]);g.strokeStyle=danger?'rgba(255,120,110,.95)':'rgba(140,255,170,.95)';g.lineWidth=2.5;g.beginPath();P.forEach((p,i)=>{const q=W(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.stroke();g.setLineDash([]);
    g.font='bold 11px '+FONT;g.textAlign='center';for(const p of P){if(!p.t||Math.abs(p.t/5-Math.round(p.t/5))>.01)continue;const q=W(p.x,p.y);g.fillStyle='#eafff0';g.beginPath();g.arc(q.x,q.y,3,0,7);g.fill();g.fillText(Math.round(p.t)+'秒',q.x+16,q.y+4)}}
  // 敵の魚雷
  for(const q of S.torps){if(q.own)continue;const p=W(q.x,q.y),a=rad(q.hdg),f=W(q.x+Math.sin(a)*900,q.y+Math.cos(a)*900),b=W(q.x-Math.sin(a)*Math.min(q.run,400),q.y-Math.cos(a)*Math.min(q.run,400));
    g.strokeStyle='rgba(255,90,80,.35)';g.lineWidth=2;g.setLineDash([3,6]);g.beginPath();g.moveTo(p.x,p.y);g.lineTo(f.x,f.y);g.stroke();g.setLineDash([]);g.strokeStyle='rgba(255,235,230,.8)';g.lineWidth=3;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(p.x,p.y);g.stroke();g.fillStyle='#ff5252';g.beginPath();g.arc(p.x,p.y,4,0,7);g.fill()}
  // 落下点（当たる半径の実寸）。外の輪が着弾までの時間でちぢむ
  for(const s of S.salvos){if(s.done)continue;const fl=Math.max(0,s.tLand-S.t),th=hfxThreat(s),p=W(s.x,s.y),r=E.L*.5*sc,bl=.5+.5*Math.sin(S.t*12),q=leadPos(S,fl,true);
    g.fillStyle=th?'rgba(255,50,50,'+(.22+.2*bl)+')':'rgba(140,255,170,.12)';hfxCap(p,q.h,E.L*sc,E.w*sc);g.fill();g.strokeStyle=th?'#ff5252':'#8cffaa';g.lineWidth=2.5;g.stroke();
    g.strokeStyle=th?'rgba(255,120,110,.8)':'rgba(140,255,170,.6)';g.lineWidth=1.5;g.beginPath();g.arc(p.x,p.y,r+fl*2.5,0,7);g.stroke();
    g.fillStyle='#fff';g.font='bold 15px '+FONT;g.textAlign='center';g.fillText(fl.toFixed(0),p.x,p.y+5)}
  // 水柱と「回避！」
  for(const o of L.pops){const a=S.t-o.t,p=W(o.x,o.y);if(o.k!=='hit'){const k=Math.min(1,a/.35),f=Math.max(0,1-a/3);g.fillStyle='rgba(255,255,255,'+(.85*f)+')';g.beginPath();g.ellipse(p.x,p.y,hr*sc*(.25+.35*k),hr*sc*(.25+.35*k),0,0,7);g.fill();g.strokeStyle='rgba(255,255,255,'+f+')';g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,hr*sc*(.4+a*.5),0,7);g.stroke()}
    else{g.fillStyle='rgba(255,150,60,'+Math.max(0,.8-a)+')';g.beginPath();g.arc(cx,cy,30+a*40,0,7);g.fill()}}
  // 自艦（実寸に近い大きさ）
  {const mL=Math.max(30,E.L*sc),B=Math.max(8,mL*.17);g.save();g.translate(cx,cy);g.rotate(rad(sh.hdg));
    const k=Math.min(1,Math.abs(sh.spd)/14);if(k>.08){g.strokeStyle='rgba(255,255,255,'+(.75*k)+')';g.lineWidth=2;const ph=(S.t*1.6)%1;for(let i=0;i<3;i++){const f=(i+ph)/3,y=-mL/2+f*mL*.9,w=B*(.6+f*2.2*k);g.globalAlpha=1-f;g.beginPath();g.moveTo(-w,y+6);g.quadraticCurveTo(0,y-10*k,w,y+6);g.stroke()}g.globalAlpha=1}
    g.fillStyle='#e3e8ec';g.strokeStyle='#26323c';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-mL/2);g.quadraticCurveTo(B/2,-mL/4,B/2,mL/3);g.lineTo(B/3,mL/2);g.lineTo(-B/3,mL/2);g.lineTo(-B/2,mL/3);g.quadraticCurveTo(-B/2,-mL/4,0,-mL/2);g.fill();g.stroke();
    g.fillStyle='#6d7a86';g.fillRect(-B*.28,-mL*.12,B*.56,mL*.24);g.restore()}
  g.restore();
  // わくの線と、窓の外の落下点・魚雷の矢印
  g.strokeStyle=danger?'rgba(255,82,82,'+(.6+.4*Math.sin(S.t*10))+')':'#c9a24a';g.lineWidth=danger?5:3;g.beginPath();g.arc(cx,cy,R+2,0,7);g.stroke();
  const edge=(x,y,col,txt)=>{const dx=x-sh.x,dy=y-sh.y,d=Math.hypot(dx,dy);if(d<=L.view)return;const a=Math.atan2(dx,dy),ex=cx+Math.sin(a)*(R-2),ey=cy-Math.cos(a)*(R-2);g.save();g.translate(ex,ey);g.rotate(a);g.fillStyle=col;g.beginPath();g.moveTo(0,-13);g.lineTo(8,3);g.lineTo(-8,3);g.fill();g.restore();if(txt){g.fillStyle='#fff';g.font='bold 12px '+FONT;g.textAlign='center';g.fillText(txt,cx+Math.sin(a)*(R-24),cy-Math.cos(a)*(R-24)+4)}};
  for(const s of S.salvos)if(!s.done)edge(s.x,s.y,hfxThreat(s)?'#ff5252':'#8cffaa',Math.max(0,s.tLand-S.t).toFixed(0));
  for(const q of S.torps)if(!q.own)edge(q.x,q.y,'#ff8a65','魚雷');
  // 「回避！」の文字
  for(const o of L.pops){if(o.k==='far')continue;const a=S.t-o.t;if(a>2.2)continue;const f=Math.min(1,a/.15),al=a>1.6?(2.2-a)/.6:1;g.globalAlpha=al;g.textAlign='center';g.font='bold '+Math.round(30*(.7+.3*f))+'px '+FONT;g.lineWidth=5;g.strokeStyle='rgba(0,0,0,.7)';
    const t=o.k==='hit'?'被弾！':o.k==='dodge'?'回避！':'至近弾',col=o.k==='hit'?'#ff7043':o.k==='dodge'?'#8cffaa':'#fff3b0';g.strokeText(t,cx,cy-R*.45-a*10);g.fillStyle=col;g.fillText(t,cx,cy-R*.45-a*10);g.globalAlpha=1}
  // 見出しと数
  g.textAlign='center';g.font='bold 14px '+FONT;g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.6)';const cap='近くの海（半径'+L.view+'m）';g.strokeText(cap,cx,cy-R-16);g.fillStyle='#f3e6c0';g.fillText(cap,cx,cy-R-16);
  const msg=danger?'このまま進むと当たります。舵を切ってください':S.salvos.some(s=>!s.done)?'落下点からそれています':'';if(msg){g.font='bold 13px '+FONT;g.strokeText(msg,cx,cy+R+24);g.fillStyle=danger?'#ff8a80':'#b9f6ca';g.fillText(msg,cx,cy+R+24)}
  g.font='bold 13px '+FONT;g.textAlign='left';const sc2='回避 '+((S.stats&&S.stats.dodge)||0)+'回　被弾 '+(S.hits||0)+'回';g.strokeText(sc2,cx-R,cy+R+44);g.fillStyle='#fff';g.fillText(sc2,cx-R,cy+R+44);
  g.restore()}
{const _dh=drawHelm;drawHelm=function(){const r=_dh.apply(this,arguments);try{if(S&&S.ship&&S.salvos&&S.torps&&!S.sink){hfxTrack();hfxMap();hfxLens()}}catch(e){if(!HFX.err){HFX.err=1;console.error(e)}}return r}}
