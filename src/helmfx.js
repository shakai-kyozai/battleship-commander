// ===== 操艦の画面：右に大きな「近くの海」の窓、左下に小さな紙の海図（見た目だけ。計算は rules_sim.js） =====
// 先生 2026-12-17「自艦の周辺の画面を大きくして、9km 四方のマップは小さく。左右入れ替える」
// 近くの海：自艦のまわり（1ピクセル＝1/HFX.sc m）を大きくかく。水柱・爆発・煙などのエフェクトはこちらに出す。
//   ・流れる波と航跡で、進んでいること・曲がっていることが見える
//   ・今の舵と速さで進む先（HFX.ahead 秒）を点線でかく
//   ・敵弾の落下点を「当たる形」（船の長さ×幅 DATA.evade）の実寸でかき、このまま進むと当たる（赤）／それる（緑）を色で知らせる
// 海図：紙の地図の見た目（HFX.chart=true）。game.js の drawHelm の線と印を、紙の上のインクの色に直してかく。エフェクトは小さな印だけ。
const HFX={chart:true,sc:.6,x:520,y:8,w:CW-528,h:518,ahead:16,trail:[],lastT:-1,pops:[],t:-1,
  C:{x:8,y:200,w:500,h:326},ink:{},paper:'#efe6cf'};
HFX.cx=HFX.x+HFX.w/2;HFX.cy=HFX.y+HFX.h/2+20;
// 海図の中心（game.js の MAP）を、右の紙のまん中に合わせる
// 海図の距離の輪のいちばん外（3・6・9km）が、紙の上下に入る大きさ
if(HFX.chart){MAP.cx=Math.round(HFX.C.x+HFX.C.w/2);MAP.cy=Math.round(HFX.C.y+HFX.C.h/2);MAPR=Math.round(Math.min(HFX.C.w,HFX.C.h)/2-30)}
// 操艦の画面でおした所 (x,y) → 海の点を画面に直す関数（近くの海の窓の中なら窓の縮尺、海図の中なら海図。どちらでもなければ null）
function hfxPickXY(x,y){if(!HFX.chart)return undefined;const sh=S.ship,inR=(R)=>x>=R.x&&x<=R.x+R.w&&y>=R.y&&y<=R.y+R.h;
  if(inR(HFX))return(px,py)=>({x:HFX.cx+(px-sh.x)*HFX.sc,y:HFX.cy-(py-sh.y)*HFX.sc});
  // 拡大鏡の中なら、拡大鏡の倍率で
  if(HMAG.k>=1){const G=hmagGeo();if(Math.hypot(x-G.cx,y-G.cy)<=G.R)return(px,py)=>({x:G.mcx+(px-sh.x)*G.sc,y:G.mcy-(py-sh.y)*G.sc})}
  if(inR(HFX.C)){const sc=MAPR/HMAG.base;return(px,py)=>({x:MAP.cx+(px-sh.x)*sc,y:MAP.cy-(py-sh.y)*sc})}return null}
// 操艦の画面でおした所 → 海の点（海図・拡大鏡の中だけ。ほかは null）
function hfxToSea(x,y){const sh=S.ship;if(HMAG.k>=1){const G=hmagGeo();if(Math.hypot(x-G.cx,y-G.cy)<=G.R)return{x:sh.x+(x-G.mcx)/G.sc,y:sh.y-(y-G.mcy)/G.sc}}
  const C=HFX.C;if(x<C.x||x>C.x+C.w||y<C.y||y>C.y+C.h)return null;const sc=MAPR/HMAG.base;return{x:sh.x+(x-MAP.cx)/sc,y:sh.y-(y-MAP.cy)/sc}}
// 今の旋回と速さのまま進んだときの位置（計算は rules_sim.js の leadPos と同じ）
function hfxPath(T,n){const P=[];for(let i=0;i<=n;i++){const q=leadPos(S,T*i/n,true);q.t=T*i/n;P.push(q)}return P}
function hfxThreat(s){const fl=s.tLand-S.t;if(fl<0)return false;const p=leadPos(S,fl,true);return shellHits(S,s.x,s.y,p.x,p.y,p.h)}
// 細長い「当たる形」（落下点を中心に、着弾のときの船の向きで）
function hfxCap(p,h,L,w){g.save();g.translate(p.x,p.y);g.rotate(rad(h));g.beginPath();g.arc(0,-L/2,w,Math.PI,0);g.lineTo(w,L/2);g.arc(0,L/2,w,0,Math.PI);g.closePath();g.restore()}
function hfxRR(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()}
function hfxTrack(){const sh=S.ship;if(S.t<HFX.t-.5)HFX.trail=[];HFX.t=S.t;
  HFX.pops=S.fx.filter(f=>S.t-f.t<3.2&&S.t>=f.t&&(f.k==='splash'&&f.big||f.k==='hitMe'&&!f.bomb)).map(f=>({t:f.t,x:f.x,y:f.y,k:f.k==='hitMe'?'hit':f.dodge?'dodge':f.near?'near':'far'}));
  if(S.t-HFX.lastT>.25||S.t<HFX.lastT){HFX.lastT=S.t;HFX.trail.push({x:sh.x,y:sh.y,v:Math.abs(sh.spd)});if(HFX.trail.length>120)HFX.trail.shift()}}

// ----- 紙の海図 -----
// 海の上にかくための明るい色を、紙の上のインクの色に直す（白っぽい色→紺、黄色→茶色。赤などはそのまま）
function hfxInk(v){const C=HFX.ink;if(C[v]!==undefined)return C[v];let r,gg,b,a=1,m;
  if((m=/^#([0-9a-f]{3})$/i.exec(v))){r=parseInt(m[1][0],16)*17;gg=parseInt(m[1][1],16)*17;b=parseInt(m[1][2],16)*17}
  else if((m=/^#([0-9a-f]{6})$/i.exec(v))){r=parseInt(m[1].slice(0,2),16);gg=parseInt(m[1].slice(2,4),16);b=parseInt(m[1].slice(4,6),16)}
  else if((m=/^rgba?\(([^)]+)\)$/.exec(v))){const q=m[1].split(',').map(Number);r=q[0];gg=q[1];b=q[2];a=q.length>3?q[3]:1}
  else return C[v]=v;
  let o=v;const up=a<.35?Math.min(1,a*2.4):a;
  if(Math.min(r,gg,b)>=150)o='rgba(30,48,78,'+up+')';else if(r>190&&gg>150&&b<140)o='rgba(150,92,0,'+up+')';
  if(Object.keys(C).length>4000)HFX.ink={};return HFX.ink[v]=o}
function hfxInkOn(){const P=CanvasRenderingContext2D.prototype;for(const k of ['fillStyle','strokeStyle']){const d=Object.getOwnPropertyDescriptor(P,k);Object.defineProperty(g,k,{configurable:true,get(){return d.get.call(this)},set(v){d.set.call(this,typeof v==='string'?hfxInk(v):v)}})}
  for(const k of ['createLinearGradient','createRadialGradient']){g[k]=function(){const G=P[k].apply(this,arguments),a0=G.addColorStop;G.addColorStop=function(o,c){a0.call(G,o,hfxInk(c))};return G}}}
function hfxInkOff(){for(const k of ['fillStyle','strokeStyle','createLinearGradient','createRadialGradient'])delete g[k]}
// 紙・わく・方位の印・ものさし。このあと drawHelm が、紙の中だけに線と印をかく
function hfxChartBg(sc){const C=HFX.C,sh=S.ship;
  const bg=g.createLinearGradient(0,0,0,CH);bg.addColorStop(0,'#14222e');bg.addColorStop(1,'#0c161f');g.fillStyle=bg;g.fillRect(0,0,CW,CH);
  g.fillStyle='rgba(0,0,0,.45)';hfxRR(C.x+4,C.y+5,C.w,C.h,6);g.fill();
  g.fillStyle=HFX.paper;hfxRR(C.x,C.y,C.w,C.h,6);g.fill();
  g.save();hfxRR(C.x,C.y,C.w,C.h,6);g.clip();HFX.clip=1;
  // 紙のむら（海に固定。船が進むと流れる）
  const cell=2600,i0=Math.floor((sh.x-(MAP.cx-C.x)/sc)/cell)-1,i1=Math.ceil((sh.x+(C.x+C.w-MAP.cx)/sc)/cell)+1,j0=Math.floor((sh.y-(C.y+C.h-MAP.cy)/sc)/cell)-1,j1=Math.ceil((sh.y+(MAP.cy-C.y)/sc)/cell)+1;
  if((i1-i0)*(j1-j0)<900)for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const h=hash(i,j);if(h>.5)continue;const x=MAP.cx+((i+hash(j,i))*cell-sh.x)*sc,y=MAP.cy-((j+hash(i+7,j))*cell-sh.y)*sc,r=(700+h*2200)*sc;g.fillStyle=h<.25?'rgba(120,150,170,.06)':'rgba(190,160,100,.07)';g.beginPath();g.ellipse(x,y,r*1.4,r,h*6,0,7);g.fill()}
  // ふちのかげ
  const vg=g.createRadialGradient(MAP.cx,MAP.cy,C.h*.35,MAP.cx,MAP.cy,C.w*.72);vg.addColorStop(0,'rgba(120,90,40,0)');vg.addColorStop(1,'rgba(120,90,40,.22)');g.fillStyle=vg;g.fillRect(C.x,C.y,C.w,C.h);
  hfxInkOn()}
// 飛んでいく砲弾：弧をえがいて上がり、落ちてくる（上がるほど大きく、海の上の影からはなれる）。光る尾と、うすい煙の尾。
//  o＝{x0,y0,x,y,tFire,tLand}、n＝まとめてかく弾の数（1つの斉射を何発かに見せる）、col＝弾の色、glow＝尾の色（'r,g,b'）
// 砲弾の形（とがった弾頭・銅の帯・平らな底）。x,y＝弾のまん中、an＝進む向き（画面の角度）、L＝長さ（px）、col＝本体の色。丸い玉ではなく形で魚雷と区別する
function hfxShellBody(x,y,an,L,col){const w=L*.38;g.save();g.translate(x,y);g.rotate(an);
  g.fillStyle=col;g.beginPath();g.moveTo(L*.5,0);g.quadraticCurveTo(L*.24,-w*.56,L*.02,-w/2);g.lineTo(-L*.5,-w/2);g.lineTo(-L*.5,w/2);g.lineTo(L*.02,w/2);g.quadraticCurveTo(L*.24,w*.56,L*.5,0);g.closePath();g.fill();
  g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=Math.max(.7,L*.05);g.stroke();
  g.fillStyle='#c98a3c';g.fillRect(-L*.38,-w/2,L*.1,w);
  g.fillStyle='rgba(255,255,255,.5)';g.fillRect(-L*.46,-w*.34,L*.66,w*.16);g.restore()}
// 魚雷の形（丸い頭・長い胴・十字の尾びれ・回るスクリュー）。海の中を進むので少しすけて見える。head＝頭の色（敵は赤）
function hfxTorpBody(x,y,an,L,col,head,al){const w=L*.14;g.save();g.translate(x,y);g.rotate(an);g.globalAlpha=al;
  g.fillStyle=col;g.beginPath();g.moveTo(-L*.34,-w*.5);g.lineTo(-L*.47,-w*1.55);g.lineTo(-L*.47,w*1.55);g.lineTo(-L*.34,w*.5);g.closePath();g.fill();
  g.beginPath();g.moveTo(-L*.44,-w*.5);g.lineTo(L*.34,-w*.5);g.quadraticCurveTo(L*.5,-w*.5,L*.5,0);g.quadraticCurveTo(L*.5,w*.5,L*.34,w*.5);g.lineTo(-L*.44,w*.5);g.closePath();g.fill();g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=1;g.stroke();
  g.fillStyle=head;g.beginPath();g.moveTo(L*.3,-w*.5);g.lineTo(L*.34,-w*.5);g.quadraticCurveTo(L*.5,-w*.5,L*.5,0);g.quadraticCurveTo(L*.5,w*.5,L*.34,w*.5);g.lineTo(L*.3,w*.5);g.closePath();g.fill();
  const sp=Math.abs(Math.sin(S.t*24))*w*1.3+w*.3;g.strokeStyle=col;g.lineWidth=Math.max(1,L*.035);g.beginPath();g.moveTo(-L*.5,-sp);g.lineTo(-L*.5,sp);g.stroke();
  g.fillStyle='rgba(255,255,255,.4)';g.fillRect(-L*.3,-w*.38,L*.6,w*.24);g.restore();g.globalAlpha=1}
// 魚雷の航跡：泡の白い筋と、海に残って広がる泡のつぶ。len＝かく長さ（m）、px＝筋の太さ、n＝泡の数
function hfxTorpWake(W,q,len,px,n){const a=rad(q.hdg),sx=Math.sin(a),sy=Math.cos(a),bk=Math.min(q.run||0,len),P=W(q.x,q.y);if(bk<1)return;const B=W(q.x-sx*bk,q.y-sy*bk),dd=Math.hypot(P.x-B.x,P.y-B.y)||1,nx=-(P.y-B.y)/dd,ny=(P.x-B.x)/dd;
  const gr=g.createLinearGradient(B.x,B.y,P.x,P.y);gr.addColorStop(0,'rgba(215,240,250,0)');gr.addColorStop(.7,'rgba(225,246,255,.32)');gr.addColorStop(1,'rgba(240,252,255,.7)');
  g.strokeStyle=gr;g.lineCap='round';g.lineWidth=px*2.2;g.beginPath();g.moveTo(B.x,B.y);g.lineTo(P.x,P.y);g.stroke();g.lineWidth=px*.7;g.strokeStyle='rgba(255,255,255,.55)';g.beginPath();g.moveTo((B.x+P.x*3)/4,(B.y+P.y*3)/4);g.lineTo(P.x,P.y);g.stroke();g.lineCap='butt';
  const st=len/n,sd=Math.abs(Math.round(q.hdg*7+(q.t0||0)*13))%101,run=q.run||0;g.fillStyle='#f4fbff';
  for(let k=Math.ceil((run-bk)/st);k*st<=run;k++){const d=run-k*st,f=d/len;if(f<0||f>1)continue;const h1=hash(k,sd),h2=hash(sd,k),sp=(h1-.5)*px*(1.2+f*3.5),p=W(q.x-sx*d,q.y-sy*d);
    g.globalAlpha=(1-f)*.75;g.beginPath();g.arc(p.x+nx*sp,p.y+ny*sp,px*(.22+.4*h2)*(1+f*1.4),0,7);g.fill()}g.globalAlpha=1}
function hfxShell(W,o,n,col,glow,big,noFlash,sz){if(o.x0===undefined||o.done)return;const T=Math.max(.1,o.tLand-o.tFire),f=(S.t-o.tFire)/T;if(f<0||f>1)return;
  const a=W(o.x0,o.y0),b=W(o.x,o.y),dx=b.x-a.x,dy=b.y-a.y,D=Math.hypot(dx,dy)||1,H=Math.min(big?90:64,D*.22),nx=-dy/D,ny=dx/D,sd=Math.round(o.tFire*31)%97;
  for(let i=0;i<n;i++){const off=n>1?(i-(n-1)/2)*5+(hash(sd,i)-.5)*4:0,lag=n>1?hash(i,sd)*.035:0,ff=Math.max(0,Math.min(1,f-lag));
    const at=u=>{const h=Math.sin(Math.PI*u)*H;return{gx:a.x+dx*u+nx*off,gy:a.y+dy*u+ny*off,h}},P=at(ff),Q=at(Math.max(0,ff-.05)),R=at(Math.max(0,ff-.16)),k=P.h/Math.max(1,H),r=(big?2.2:1.6)+k*(big?2.6:2);
    // 海の上の影
    g.fillStyle='rgba(40,40,40,'+(.30-.14*k)+')';g.beginPath();g.ellipse(P.gx,P.gy,r*1.1,r*.6,0,0,7);g.fill();
    // 煙の尾
    g.strokeStyle='rgba(90,90,90,.22)';g.lineWidth=r*.9;g.lineCap='round';g.beginPath();g.moveTo(R.gx,R.gy-R.h);g.quadraticCurveTo((R.gx+P.gx)/2,(R.gy-R.h+P.gy-P.h)/2,P.gx,P.gy-P.h);g.stroke();
    // 光る尾と弾
    const gr=g.createLinearGradient(Q.gx,Q.gy-Q.h,P.gx,P.gy-P.h);gr.addColorStop(0,'rgba('+glow+',0)');gr.addColorStop(1,'rgba('+glow+',.95)');g.strokeStyle=gr;g.lineWidth=r*1.1;g.beginPath();g.moveTo(Q.gx,Q.gy-Q.h);g.lineTo(P.gx,P.gy-P.h);g.stroke();
    {let vx=P.gx-Q.gx,vy=(P.gy-P.h)-(Q.gy-Q.h);if(Math.hypot(vx,vy)<.01){vx=dx;vy=dy}hfxShellBody(P.gx,P.gy-P.h,Math.atan2(vy,vx),Math.max(6,r*2.9)*(sz||1),col)}}
  // 発砲の光と煙
  const t=S.t-o.tFire;if(t<1.6&&!noFlash){const u=t/1.6;if(t<.22){g.fillStyle='rgba(255,170,40,'+(1-t/.22)+')';g.beginPath();g.arc(a.x+dx/D*8,a.y+dy/D*8,(big?9:7)*(1+t*3),0,7);g.fill()}
    g.fillStyle='rgba(70,70,70,'+(.4*(1-u))+')';g.beginPath();g.arc(a.x+dx/D*(8+u*10),a.y+dy/D*(8+u*10)-u*6,4+u*9,0,7);g.fill()}
  g.lineCap='butt'}
function hfxShells(W){const big=c=>c==='bb'||c==='cr';
  for(const o of S.shells)hfxShell(W,o,1,'#20314a','200,90,0',false);
  for(const o of S.salvos)hfxShell(W,o,o.cls==='bb'?4:o.cls==='cr'?3:2,'#8a1f14','214,40,20',big(o.cls));
  for(const o of S.alOut||[])hfxShell(W,o,2,'#20314a','200,90,0',big(o.cls));
  for(const o of S.alIn||[])hfxShell(W,o,2,'#8a1f14','214,40,20',big(o.cls))}
// 海図の上の印：進む先の線・落下点・着弾や命中の小さな印（エフェクトは「近くの海」に出す）
function hfxChartFx(W,sc){const sh=S.ship;
  const T=Math.max(HFX.ahead,Math.min(90,26/Math.max(.2,Math.abs(sh.spd)*DATA.sea.k*sc))),P=hfxPath(T,24);g.save();g.setLineDash([5,5]);g.strokeStyle='#1f7a3c';g.lineWidth=2;g.beginPath();P.forEach((p,i)=>{const q=W(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.stroke();g.setLineDash([]);
  for(const s of S.salvos){if(s.done)continue;const fl=s.tLand-S.t,th=hfxThreat(s),p=W(s.x,s.y),r=Math.max(12,evadeHalf(S).L*.5*sc*1.4)+Math.max(0,fl)*1.2,bl=.55+.45*Math.sin(S.t*10);
    g.strokeStyle=th?'rgba(214,40,40,'+bl+')':'#1f7a3c';g.lineWidth=th?3:1.5;g.beginPath();g.arc(p.x,p.y,r,0,7);g.stroke()}
  // 沈めた艦の位置（×の印と艦種。沈みきったあとも残す）
  {const L=(S.graves||[]).concat((S.wrecks||[]).filter(w=>wreckF(w)>=1));g.font='bold 12px '+FONT;g.textAlign='center';
    for(const w of L){const p=W(w.x,w.y),col=w.ally?'#2f5f9e':'#9b2c1f',n=w.ally?'味方の'+(DATA.ally.n[w.cls]||'艦')+' 沈没':(w.boom?'轟沈 ':'撃沈 ')+(w.cv?'空母':(DATA.enemy.ships[w.cls]||{n:'敵艦'}).n);
      g.strokeStyle=col;g.lineWidth=2.5;g.beginPath();g.moveTo(p.x-6,p.y-6);g.lineTo(p.x+6,p.y+6);g.moveTo(p.x+6,p.y-6);g.lineTo(p.x-6,p.y+6);g.stroke();g.lineWidth=1;g.beginPath();g.arc(p.x,p.y,10,0,7);g.stroke();
      const dy=L.some(q=>q!==w&&L.indexOf(q)<L.indexOf(w)&&Math.hypot(W(q.x,q.y).x-p.x,W(q.x,q.y).y-p.y)<40)?-16:25;g.fillStyle=col;g.fillText(n,p.x,p.y+dy)}}
  for(const f of S.fx){const a=S.t-f.t;if(a<0||a>2.5)continue;const p=W(f.x,f.y),u=a/2.5;
    if(f.k==='splash'){g.strokeStyle='rgba(40,80,130,'+(1-u)+')';g.lineWidth=1.5;g.beginPath();g.arc(p.x,p.y,3+u*9,0,7);g.stroke()}
    else if(f.k==='hitE'||f.k==='hitMe'){g.strokeStyle='rgba(200,50,30,'+(1-u)+')';g.lineWidth=2.5;const r=5+u*10;g.beginPath();for(let i=0;i<4;i++){const an=i*Math.PI/4+.4;g.moveTo(p.x-Math.cos(an)*r,p.y-Math.sin(an)*r);g.lineTo(p.x+Math.cos(an)*r,p.y+Math.sin(an)*r)}g.stroke()}}
  hfxShells(W);
  g.restore()}
function hfxChartEnd(){hfxInkOff();if(HMAG.pass){if(HFX.clip){HFX.clip=0;g.restore()}return}const C=HFX.C,sc=MAPR/HV.range;
  // ものさし（1km）と方位の印
  {const x=C.x+22,y=C.y+C.h-22,L=1000*sc;g.strokeStyle='#2a3d55';g.fillStyle='#2a3d55';g.lineWidth=2;g.beginPath();g.moveTo(x,y-5);g.lineTo(x,y);g.lineTo(x+L,y);g.lineTo(x+L,y-5);g.stroke();g.font='bold 12px '+FONT;g.textAlign='left';g.fillText('1km',x+L+6,y+4)}
  {const x=C.x+C.w-44,y=C.y+52,r=24;g.strokeStyle='#2a3d55';g.lineWidth=1.2;g.beginPath();g.arc(x,y,r,0,7);g.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4,l=i%2?5:9;g.beginPath();g.moveTo(x+Math.sin(a)*r,y-Math.cos(a)*r);g.lineTo(x+Math.sin(a)*(r-l),y-Math.cos(a)*(r-l));g.stroke()}
    g.fillStyle='#b23a2a';g.beginPath();g.moveTo(x,y-r+3);g.lineTo(x+6,y);g.lineTo(x-6,y);g.fill();g.fillStyle='#2a3d55';g.beginPath();g.moveTo(x,y+r-3);g.lineTo(x+6,y);g.lineTo(x-6,y);g.fill();g.font='bold 14px '+FONT;g.textAlign='center';g.fillText('北',x,y-r-6)}
  g.font='bold 14px '+FONT;g.textAlign='left';g.fillStyle='#2a3d55';g.fillText('海図（北が上）',C.x+16,C.y+24);
  if(HFX.clip){HFX.clip=0;g.restore()}
  // 紙のわく
  g.strokeStyle='#5b4a2c';g.lineWidth=3;hfxRR(C.x,C.y,C.w,C.h,6);g.stroke();g.strokeStyle='rgba(91,74,44,.6)';g.lineWidth=1;hfxRR(C.x+7,C.y+7,C.w-14,C.h-14,3);g.stroke()}

// ----- 水柱の絵（先生の素材。data/WCOL.js＝水柱が上がって消えるまでの連番、data/WSPL.js＝水しぶき10種。背景をぬいて小さくまとめてある） -----
const WCI={col:null,spl:null};
if(typeof WCOL!=='undefined'){WCI.col=new Image();WCI.col.src=WCOL.src}
if(typeof WSPL!=='undefined'){WCI.spl=new Image();WCI.spl.src=WSPL.src}
const wciOk=im=>!!im&&im.complete&&im.naturalWidth>0;
// 連番の水柱を1本かく。x,y＝根元、H＝絵の高さ（px）、age＝着弾からの秒、al＝濃さ
function wcolDraw(x,y,H,age,al){const im=WCI.col;if(!wciOk(im)||age<0)return false;const C=WCOL,i=Math.floor(age*C.fps);if(i>=C.n)return true;
  const k=Math.min(1,.35+age/.18*.65),h=H*k,w=h*C.w/C.h,fade=i>=C.n-4?(C.n-i)/4:1;g.globalAlpha=(al===undefined?1:al)*fade;
  g.drawImage(im,(i%C.cols)*C.w,Math.floor(i/C.cols)*C.h,C.w,C.h,x-w*.47,y-h*C.base,w,h);g.globalAlpha=1;return true}
// 水しぶきの絵（k＝0〜9）を、上がって消える動きでかく
function wsplDraw(k,x,y,H,age,al){const im=WCI.spl;if(!wciOk(im)||age<0)return false;const C=WSPL,up=Math.min(1,age/.3),fall=age>.8?Math.min(1,(age-.8)/1.8):0;if(fall>=1)return true;
  const h=H*(.25+.75*up)*(1-fall*.35),w=H*C.w/C.h*(.8+.2*up+fall*.25);g.globalAlpha=(al===undefined?1:al)*(1-fall);g.drawImage(im,(k%C.n)*C.w,0,C.w,C.h,x-w/2,y-h*.86,w,h);g.globalAlpha=1;return true}

// ----- 射撃炎と砲煙の絵（先生の素材。data/GSMK.js＝黒い背景の艦載砲の射撃炎の動画（真横）から、炎が黒い煙に変わるまでの連番36こま。左右を返して、砲口が右・炎と煙が左へ出る形にしてある） -----
if(typeof GSMK!=='undefined'){WCI.gun=new Image();WCI.gun.src=GSMK.src}
// x,y＝砲口、rot＝回す角度（ラジアン。0 で煙が左へ）、w＝絵の幅（px）、age＝発砲からの秒、flip＝左右を返す（煙が右へ）
function gsmkDraw(x,y,rot,w,age,flip,al){const im=WCI.gun;if(!wciOk(im)||age<0)return false;const C=GSMK,T=C.n/C.fps,i=Math.min(C.n-1,Math.floor(age*C.fps));if(age>T+.9)return true;
  const k=Math.min(1,.3+age/.12*.7)*(1+Math.max(0,age-T)*.25),ww=w*k,hh=ww*C.h/C.w,fade=age>T-.5?Math.max(0,1-(age-(T-.5))/1.4):1;
  g.save();g.translate(x,y);g.rotate(rot);if(flip)g.scale(-1,1);g.globalAlpha=(al===undefined?1:al)*fade;g.drawImage(im,(i%C.cols)*C.w,Math.floor(i/C.cols)*C.h,C.w,C.h,-ww*C.mx,-hh*C.my,ww,hh);g.restore();g.globalAlpha=1;return true}
// 近くの海：自分の船の主砲の砲煙（撃った所に残り、船は先へ進む）
function hfxGunSmoke(W,sc,mL){if(!wciOk(WCI.gun))return;const sh=S.ship,hl=S.SH.hullLen||13,kk=DATA.sea.k;
  for(const id of S.SH.turrets){const T=S.tur[id];if(!T||T.fT===undefined)continue;const age=S.t-T.fT;if(age<0||age>3.9)continue;
    const h=rad(sh.hdg),off=S.SH.off(id)*mL*.88/hl/sc,back=sh.spd*kk*age,th=rad(sh.hdg+T.brg),bl=mL*.16/sc;
    const p=W(sh.x+Math.sin(h)*(off-back)+Math.sin(th)*bl,sh.y+Math.cos(h)*(off-back)+Math.cos(th)*bl);
    gsmkDraw(p.x,p.y,th+Math.PI/2,mL*(1.0+.25*(T.g?T.g.bar:2)/3),age,false,.95)}}

// ----- 近くの海の海面と白波（先生の素材。data/SEATEX.js＝つなぎ目のない海面の絵と、白波の絵4枚。数と海域の表は DATA.seaLook） -----
// 海面は海に固定してゆっくり流し、白波は別の向き・速さで上に流す。波が高いほど白波が濃く、太い絵になる。見た目だけ
const HSEA={im:{},wv:[],cv:{},pat:{}};
if(typeof SEATEX!=='undefined'){for(const k in SEATEX.sea){HSEA.im[k]=new Image();HSEA.im[k].src=SEATEX.sea[k]}SEATEX.wave.forEach((u,i)=>{HSEA.wv[i]=new Image();HSEA.wv[i].src=u})}
// いまの戦いの海域（DATA.seaLook.area のキー）：嵐 → 夕方 → 物語の場所の名前 → def
function hseaArea(){const L=DATA.seaLook;if(HSEA.force)return HSEA.force;if(seaK()>=L.storm)return'storm';const h=envHour()%24;if(h>=L.dusk[0]&&h<=L.dusk[1])return'dusk';
  const pl=S.chap&&S.chap.pl;if(pl)for(const q of L.place)if(pl.indexOf(q[0])>=0&&L.area[q[1]])return q[1];return L.def}
// 海域の海面の絵（絵がまだない海域は、alt の絵に色を重ねて1度だけ作る）
function hseaTex(k){if(HSEA.cv[k])return HSEA.cv[k];const A=DATA.seaLook.area[k]||DATA.seaLook.area[DATA.seaLook.def];
  if(wciOk(HSEA.im[A.img]))return HSEA.cv[k]=HSEA.im[A.img];const im=HSEA.im[A.alt];if(!wciOk(im))return null;
  const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);
  x.globalCompositeOperation='color';x.globalAlpha=A.a||0;x.fillStyle=A.tint||'#000';x.fillRect(0,0,c.width,c.height);
  if(A.dark){x.globalCompositeOperation='source-over';x.globalAlpha=A.dark;x.fillStyle='#000';x.fillRect(0,0,c.width,c.height)}return HSEA.cv[k]=c}
// 絵をくり返しでぬる。tile＝絵1枚の大きさ（m）、ox・oy＝流れた分（m）、rot＝絵を回す角度（度。くり返しを目立たなくする）
function hseaFill(src,key,tile,ox,oy,rot,al,B){if(al<=.01)return;let p=HSEA.pat[key];if(!p||p.src!==src){p=g.createPattern(src,'repeat');if(!p)return;p.src=src;HSEA.pat[key]=p}
  const T=tile*B.sc,k=T/(src.naturalWidth||src.width),md=v=>((v%T)+T)%T,m=new DOMMatrix().translateSelf(B.cx+md(-(S.ship.x-ox)*B.sc),B.cy+md((S.ship.y-oy)*B.sc)).rotateSelf(rot).scaleSelf(k);
  p.setTransform(m);g.globalAlpha=al;g.fillStyle=p;g.fillRect(B.x,B.y,B.w,B.h);g.globalAlpha=1}
// 窓 B＝{x,y,w,h,cx,cy,sc} に海をかく。かけたら true（絵がまだ読めていないときは false。もとの色と線の波でかく）
function hseaDraw(B){if(typeof SEATEX==='undefined'||!g.createPattern||typeof DOMMatrix==='undefined')return false;const L=DATA.seaLook,ak=hseaArea(),tx=hseaTex(ak);if(!tx)return false;
  const t=S.t,d=rad(L.dir),dx=Math.sin(d)*L.drift*t,dy=Math.cos(d)*L.drift*t;
  hseaFill(tx,'s0',L.tile,dx,dy,0,1,B);hseaFill(tx,'s1',L.tile*1.43,-dx*.7+311,dy*.5+97,90,.38,B);{const A=L.area[ak];if(A&&A.shade){g.fillStyle='rgba(6,30,44,'+A.shade+')';g.fillRect(B.x,B.y,B.w,B.h)}}
  // 白波：波の高さ 0〜1
  const E=DATA.env.sea,kk=Math.max(0,Math.min(1,(seaK()-E[0])/(E[1]-E[0]))),wd=rad(L.waveDir),ws=L.waveDrift*(.5+kk)*t,wx=Math.sin(wd)*ws,wy=Math.cos(wd)*ws;
  for(let i=0;i<L.wave.length;i++){const w=L.wave[i],im=HSEA.wv[w.img];if(!wciOk(im))continue;const f=kk<=w.k[1]?(kk-w.k[0])/(w.k[1]-w.k[0]):(w.k[2]-kk)/(w.k[2]-w.k[1]),al=w.a*Math.max(0,Math.min(1,f));if(al<=.01)continue;
    const br=.86+.14*Math.sin(t*.9+i*2.1);
    hseaFill(im,'w'+i,L.waveTile,wx+i*173,wy+i*89,0,al*br,B);hseaFill(im,'v'+i,L.waveTile*1.37,wx*.55-wy*.3+i*61,wy*.55+wx*.3+i*233,90,al*.45*(1.86-br),B)}
  // 夜は暗く
  const sl=Math.max(0,Math.min(1,.35+sunEl(envHour())*1.2)),nt=L.night*(1-sl);if(nt>.01){g.fillStyle='rgba(4,9,26,'+nt+')';g.fillRect(B.x,B.y,B.w,B.h)}
  // ふちを少し暗く（文字と印を読みやすく）
  const vg=g.createRadialGradient(B.cx,B.cy,B.h*.3,B.cx,B.cy,B.w*.66);vg.addColorStop(0,'rgba(4,20,40,0)');vg.addColorStop(1,'rgba(4,20,40,.38)');g.fillStyle=vg;g.fillRect(B.x,B.y,B.w,B.h);return true}

// ----- 近くの海の窓 -----
function hfxLens(){const sh=S.ship,L=HFX,sc=L.sc,cx=L.cx,cy=L.cy,X=L.x,Y=L.y,Wd=L.w,Hd=L.h,E=evadeHalf(S);const W=(x,y)=>({x:cx+(x-sh.x)*sc,y:cy-(y-sh.y)*sc});
  let danger=false;for(const s of S.salvos)if(!s.done&&hfxThreat(s))danger=true;
  g.save();
  g.fillStyle='rgba(0,0,0,.45)';hfxRR(X+4,Y+5,Wd,Hd,8);g.fill();
  g.save();hfxRR(X,Y,Wd,Hd,8);g.clip();
  let seaOk=false;try{seaOk=hseaDraw({x:X,y:Y,w:Wd,h:Hd,cx,cy,sc})}catch(e){if(!HSEA.err){HSEA.err=1;console.error(e)}}g.globalAlpha=1;
  if(!seaOk){
  const gd=g.createRadialGradient(cx,cy,0,cx,cy,Wd*.6);gd.addColorStop(0,'#1a6f9c');gd.addColorStop(1,'#0c4a70');g.fillStyle=gd;g.fillRect(X,Y,Wd,Hd);
  // 流れる波（海に固定。船が進むと後ろへ流れる）
  const cell=46,i0=Math.floor((sh.x-(cx-X)/sc)/cell)-1,i1=Math.ceil((sh.x+(X+Wd-cx)/sc)/cell)+1,j0=Math.floor((sh.y-(Y+Hd-cy)/sc)/cell)-1,j1=Math.ceil((sh.y+(cy-Y)/sc)/cell)+1;g.lineWidth=1.6;
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const h=hash(i,j);if(h>.6)continue;const p=W((i+hash(j,i))*cell,(j+hash(i+7,j))*cell),a=.16+.2*(.5+.5*Math.sin(S.t*1.3+h*40)),l=5+h*8;g.strokeStyle='rgba(205,235,255,'+a+')';g.beginPath();g.moveTo(p.x-l,p.y);g.quadraticCurveTo(p.x-l/2,p.y-3,p.x,p.y);g.quadraticCurveTo(p.x+l/2,p.y+3,p.x+l,p.y);g.stroke()}
  }
  // 200m ごとの目盛り
  g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=1;g.setLineDash([4,6]);g.font='11px '+FONT;g.fillStyle='rgba(255,255,255,.45)';g.textAlign='left';for(let d=200;d<=1000;d+=200){g.beginPath();g.arc(cx,cy,d*sc,0,7);g.stroke();g.fillText(d+'m',cx+d*sc*.707+3,cy+d*sc*.707+10)}g.setLineDash([]);
  // 航跡（白い泡。速いほど太い）
  for(let i=1;i<L.trail.length;i++){const a=W(L.trail[i-1].x,L.trail[i-1].y),b=W(L.trail[i].x,L.trail[i].y),f=i/L.trail.length;if(Math.hypot(b.x-a.x,b.y-a.y)>60)continue;g.strokeStyle='rgba(240,250,255,'+(f*.55)+')';g.lineWidth=(3+L.trail[i].v*.5)*(1.6-f*.9);g.lineCap='round';g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
  // 進む先（5秒ごとに印）
  {const P=hfxPath(L.ahead,32);g.setLineDash([7,6]);g.strokeStyle=danger?'rgba(255,120,110,.95)':'rgba(140,255,170,.95)';g.lineWidth=2.5;g.beginPath();P.forEach((p,i)=>{const q=W(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.stroke();g.setLineDash([]);
    g.font='bold 11px '+FONT;g.textAlign='center';for(const p of P){if(!p.t||Math.abs(p.t/5-Math.round(p.t/5))>.01)continue;const q=W(p.x,p.y);g.fillStyle='#eafff0';g.beginPath();g.arc(q.x,q.y,3,0,7);g.fill();g.fillText(Math.round(p.t)+'秒',q.x+16,q.y+4)}}
  // 魚雷（海の中の形と泡の航跡。敵は赤い頭と、進む先の赤い点線）
  for(const q of S.torps){if(q.done)continue;const p=W(q.x,q.y),a=rad(q.hdg),an=Math.atan2(-Math.cos(a),Math.sin(a));
    if(!q.own){const f=W(q.x+Math.sin(a)*900,q.y+Math.cos(a)*900);g.strokeStyle='rgba(255,90,80,.45)';g.lineWidth=2;g.setLineDash([3,6]);g.beginPath();g.moveTo(p.x,p.y);g.lineTo(f.x,f.y);g.stroke();g.setLineDash([])}
    hfxTorpWake(W,q,400,3.2,42);
    if(!q.own){const bl=.5+.5*Math.sin(S.t*8);g.strokeStyle='rgba(255,82,82,'+(.45+.45*bl)+')';g.lineWidth=2;g.beginPath();g.ellipse(p.x,p.y,17+bl*3,9+bl*2,an,0,7);g.stroke()}
    hfxTorpBody(p.x,p.y,an,30,'#4a5a62',q.own?'#9fb0b8':'#e0463a',.88)}
  // 落下点（当たる形の実寸）。外の輪が着弾までの時間でちぢむ
  for(const s of S.salvos){if(s.done)continue;const fl=Math.max(0,s.tLand-S.t),th=hfxThreat(s),p=W(s.x,s.y),r=E.L*.5*sc,bl=.5+.5*Math.sin(S.t*12),q=leadPos(S,fl,true);
    g.fillStyle=th?'rgba(255,50,50,'+(.22+.2*bl)+')':'rgba(140,255,170,.12)';hfxCap(p,q.h,E.L*sc,E.w*sc);g.fill();g.strokeStyle=th?'#ff5252':'#8cffaa';g.lineWidth=2.5;g.stroke();
    g.strokeStyle=th?'rgba(255,120,110,.8)':'rgba(140,255,170,.6)';g.lineWidth=1.5;g.beginPath();g.arc(p.x,p.y,r+fl*2.5,0,7);g.stroke();
    g.fillStyle='#fff';g.font='bold 15px '+FONT;g.textAlign='center';g.fillText(fl.toFixed(0),p.x,p.y+5)}
  // 落ちてくる敵弾（着弾の前の数秒。上から落ちてきて、影に重なる）
  for(const s of S.salvos){if(s.done||s.x0===undefined)continue;const fl=s.tLand-S.t;if(fl<0||fl>3.5)continue;const p=W(s.x,s.y),a0=W(s.x0,s.y0),d=Math.hypot(p.x-a0.x,p.y-a0.y)||1,ux=(p.x-a0.x)/d,uy=(p.y-a0.y)/d,n=s.cls==='bb'?4:s.cls==='cr'?3:2,sd=Math.round(s.tFire*31)%97;
    for(let i=0;i<n;i++){const ox=(hash(sd,i)-.5)*E.w*sc*1.2,oy=(hash(i,sd)-.5)*E.w*sc*1.2,back=fl*70,h=fl*fl*26+fl*30,x=p.x+ox-ux*back,y=p.y+oy-uy*back;
      g.fillStyle='rgba(0,15,30,'+(.35*(1-fl/3.5))+')';g.beginPath();g.ellipse(x,y,5,3,0,0,7);g.fill();
      const vx=ux*70,vy=uy*70+52*fl+30,vd=Math.hypot(vx,vy)||1,L=n>=4?17:n>=3?14:12,hx=x,hy=y-h;g.strokeStyle='rgba(255,170,90,.8)';g.lineWidth=2.5;g.lineCap='round';g.beginPath();g.moveTo(hx-vx/vd*(L+12),hy-vy/vd*(L+12));g.lineTo(hx,hy);g.stroke();g.lineCap='butt';hfxShellBody(hx,hy,Math.atan2(vy,vx),L,'#5a2a22')}}
  // 自分の砲弾（撃ってすぐの、窓の中を飛ぶあいだ）
  try{for(const o of S.shells)hfxShell(W,o,1,'#c3ccd4','255,170,60',false,true,2.2)}catch(e){}
  // 自艦（実寸に近い大きさ）
  {const mL=Math.max(30,E.L*sc),B=Math.max(8,mL*.17);g.save();g.translate(cx,cy);g.rotate(rad(sh.hdg));
    const k=Math.min(1,Math.abs(sh.spd)/14);if(k>.08){g.strokeStyle='rgba(255,255,255,'+(.75*k)+')';g.lineWidth=2;const ph=(S.t*1.6)%1;for(let i=0;i<3;i++){const f=(i+ph)/3,y=-mL/2+f*mL*.9,w=B*(.6+f*2.2*k);g.globalAlpha=1-f;g.beginPath();g.moveTo(-w,y+6);g.quadraticCurveTo(0,y-10*k,w,y+6);g.stroke()}g.globalAlpha=1}
    g.fillStyle='#e3e8ec';g.strokeStyle='#26323c';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-mL/2);g.quadraticCurveTo(B/2,-mL/4,B/2,mL/3);g.lineTo(B/3,mL/2);g.lineTo(-B/3,mL/2);g.lineTo(-B/2,mL/3);g.quadraticCurveTo(-B/2,-mL/4,0,-mL/2);g.fill();g.stroke();
    g.fillStyle='#6d7a86';g.fillRect(-B*.28,-mL*.12,B*.56,mL*.24);g.restore()}
  try{hfxGunSmoke(W,sc,Math.max(30,E.L*sc))}catch(e){}
  // エフェクト：水柱・爆発・煙・対空砲火・沈むときの渦（game.js の海図用の絵を、この窓の縮尺でかく）
  try{hfxAaStream(W);hfxPlanes(W);drawFX(W,2.2);mapColumns(W);mapVortex(W,3)}catch(e){}g.globalAlpha=1;g.globalCompositeOperation='source-over';
  for(const o of L.pops){if(o.k!=='hit')continue;const a=S.t-o.t;if(a<.8){g.fillStyle='rgba(255,150,60,'+(.8-a)+')';g.beginPath();g.arc(cx,cy,30+a*40,0,7);g.fill()}}
  g.restore();
  // わくの線と、窓の外の落下点・魚雷の矢印
  g.strokeStyle=danger?'rgba(255,82,82,'+(.6+.4*Math.sin(S.t*10))+')':'#c9a24a';g.lineWidth=danger?5:3;hfxRR(X,Y,Wd,Hd,8);g.stroke();
  const edge=(x,y,col,txt)=>{const dx=(x-sh.x)*sc,dy=-(y-sh.y)*sc,hx=X+Wd-cx,hx0=cx-X,hy=Y+Hd-cy,hy0=cy-Y;if(dx<=hx&&dx>=-hx0&&dy<=hy&&dy>=-hy0)return;
    const k=Math.min(dx>0?hx/dx:dx<0?-hx0/dx:1e9,dy>0?hy/dy:dy<0?-hy0/dy:1e9),ex=cx+dx*k,ey=cy+dy*k,a=Math.atan2(dx,-dy),d=Math.hypot(dx,dy)||1;
    g.save();g.translate(ex-dx/d*4,ey-dy/d*4);g.rotate(a);g.fillStyle=col;g.beginPath();g.moveTo(0,-13);g.lineTo(8,3);g.lineTo(-8,3);g.fill();g.restore();if(txt){g.fillStyle='#fff';g.font='bold 12px '+FONT;g.textAlign='center';g.fillText(txt,ex-dx/d*26,ey-dy/d*26+4)}};
  for(const s of S.salvos)if(!s.done)edge(s.x,s.y,hfxThreat(s)?'#ff5252':'#8cffaa',Math.max(0,s.tLand-S.t).toFixed(0));
  for(const q of S.torps)if(!q.own)edge(q.x,q.y,'#ff8a65','魚雷');
  // 「回避！」の文字
  for(const o of L.pops){if(o.k==='far')continue;const a=S.t-o.t;if(a>2.2)continue;const f=Math.min(1,a/.15),al=a>1.6?(2.2-a)/.6:1;g.globalAlpha=al;g.textAlign='center';g.font='bold '+Math.round(32*(.7+.3*f))+'px '+FONT;g.lineWidth=5;g.strokeStyle='rgba(0,0,0,.7)';
    const t=o.k==='hit'?'被弾！':o.k==='dodge'?'回避！':'至近弾',col=o.k==='hit'?'#ff7043':o.k==='dodge'?'#8cffaa':'#fff3b0';g.strokeText(t,cx,Y+78-a*10);g.fillStyle=col;g.fillText(t,cx,Y+78-a*10);g.globalAlpha=1}
  // 見出しと数
  g.textAlign='left';g.font='bold 14px '+FONT;g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.6)';const cap='近くの海';g.strokeText(cap,X+14,Y+24);g.fillStyle='#f3e6c0';g.fillText(cap,X+14,Y+24);
  g.font='bold 13px '+FONT;g.textAlign='right';const sc2='回避 '+((S.stats&&S.stats.dodge)||0)+'回　被弾 '+(S.hits||0)+'回';g.strokeText(sc2,X+Wd-14,Y+24);g.fillStyle='#fff';g.fillText(sc2,X+Wd-14,Y+24);
  const msg=danger?'このまま進むと当たります。舵を切ってください':S.salvos.some(s=>!s.done)?'落下点からそれています':'';if(msg){g.textAlign='center';g.font='bold 14px '+FONT;g.strokeText(msg,cx,Y+Hd-14);g.fillStyle=danger?'#ff8a80':'#b9f6ca';g.fillText(msg,cx,Y+Hd-14)}
  g.restore()}
// ----- 海図の拡大鏡（先生 2026-12-17「つまみはやめて海図の中に＋と−。＋で虫眼鏡みたいな拡大鏡で広げる。標準は9km」「拡大鏡は機械式に画面の左から引っ張ってきて拡大する」） -----
// 海図はいつも9km（HMAG.base）でかく。HV.range（＋・−でえらぶ 9・6・3km）が9kmより小さいと、腕のついた丸い拡大鏡が画面の左から出てきて、
// 船のまわりを HMAG.base÷HV.range 倍に大きく見せる。レンズの中は、その倍率で海図をもう一度かいた絵（レンズの下の所を拡大する本物の虫眼鏡の形）。見た目だけ
const HMAG={base:9000,steps:[9000,6000,3000],R:150,/* レンズの半径（px） */k:0,/* 出ている度合い 0〜1 */z:1,/* いまの倍率 */slide:1.6,/* 出し入れの速さ（1秒に） */zs:5,/* 倍率の変わる速さ */last:0,cv:null,pass:0};
function hmagZoomTo(d){const Z=HMAG.steps,i=Math.max(0,Z.indexOf(HV.range)),j=Math.max(0,Math.min(Z.length-1,i+d));return Z[j]}
// レンズのまん中（画面）と、レンズの中の海図の中心（自艦の画面の位置）
function hmagGeo(){const C=HFX.C,R=HMAG.R,e=1-Math.pow(1-HMAG.k,3),x0=-R-30,x1=MAP.cx,cx=x0+(x1-x0)*e,cy=MAP.cy,z=HMAG.z;
  return{cx,cy,R,mcx:cx-(cx-MAP.cx)*z,mcy:cy-(cy-MAP.cy)*z,sc:MAPR/HMAG.base*z}}
// 拡大鏡の中の海図を、べつのキャンバスにかく（drawHelm の海図の部分をもう一度。操作盤はかかない）
function hmagRender(dh){const G=hmagGeo(),R=G.R,n=2*R+4;if(!HMAG.cv){HMAG.cv=document.createElement('canvas')}if(HMAG.cv.width!==n){HMAG.cv.width=n;HMAG.cv.height=n}
  const x=HMAG.cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,n,n);x.translate(-(G.cx-R-2),-(G.cy-R-2));
  const g0=g,C0=HFX.C,mx=MAP.cx,my=MAP.cy,rg=HV.range,con=typeof CON!=='undefined'&&CON.on,cb=CBTN.slice(),cr=CBTN.role;
  g=x;HFX.C={x:G.cx-R-2,y:G.cy-R-2,w:n,h:n};MAP.cx=G.mcx;MAP.cy=G.mcy;HV.range=HMAG.base/HMAG.z;if(con)CON.on=false;HMAG.pass=1;
  try{dh()}finally{hfxInkOff();if(HFX.clip){HFX.clip=0;g.restore()}g=g0;HFX.C=C0;MAP.cx=mx;MAP.cy=my;HV.range=rg;if(con)CON.on=true;HMAG.pass=0;CBTN.length=0;cb.forEach(b=>CBTN.push(b));CBTN.role=cr}
  return G}
// 拡大鏡の絵：画面の左のはしの金具から、のびる腕（太い筒と細い棒）・真ちゅうのふち・ガラスの光
function hmagDraw(dh){const now=performance.now(),dt=Math.min(.1,(now-(HMAG.last||now))/1000);HMAG.last=now;
  const want=HV.range<HMAG.base?1:0;HMAG.k=want?Math.min(1,HMAG.k+dt*HMAG.slide):Math.max(0,HMAG.k-dt*HMAG.slide);
  const zt=HMAG.base/Math.max(1000,HV.range);if(want){if(HMAG.k<=dt*HMAG.slide*1.01)HMAG.z=Math.max(HMAG.z,1);HMAG.z+=(zt-HMAG.z)*Math.min(1,dt*HMAG.zs);if(Math.abs(HMAG.z-zt)<.01)HMAG.z=zt}
  if(HMAG.k<=0){HMAG.z=1;return}
  const G=hmagRender(dh),R=G.R,cx=G.cx,cy=G.cy;
  // 腕（画面の左はし→レンズ）
  {const ax=cx-R-6,y=cy;g.save();g.fillStyle='rgba(0,0,0,.4)';g.fillRect(0,y-7+5,Math.max(0,ax),16);
    const tube=Math.max(0,Math.min(ax,90+ (ax-90)*.45));const gr=g.createLinearGradient(0,y-9,0,y+9);gr.addColorStop(0,'#e9cf86');gr.addColorStop(.45,'#b88a35');gr.addColorStop(1,'#5e4316');
    g.fillStyle=gr;g.fillRect(0,y-9,tube,18);g.strokeStyle='#3d2a0c';g.lineWidth=1;g.strokeRect(.5,y-8.5,tube,17);
    const gr2=g.createLinearGradient(0,y-5,0,y+5);gr2.addColorStop(0,'#f6e4ad');gr2.addColorStop(.5,'#c79a45');gr2.addColorStop(1,'#6a4d1c');g.fillStyle=gr2;if(ax>tube){g.fillRect(tube,y-5,ax-tube,10);g.strokeRect(tube,y-4.5,ax-tube,9)}
    g.fillStyle='#4a3510';for(let i=0;i<3;i++){g.beginPath();g.arc(12+i*((tube-24)/2),y,2,0,7);g.fill()}
    // 画面の左はしの金具
    g.fillStyle='#7a5a22';g.fillRect(0,y-22,12,44);g.strokeStyle='#3d2a0c';g.strokeRect(.5,y-21.5,11,43);g.fillStyle='#d9bb6a';[y-15,y+15].forEach(q=>{g.beginPath();g.arc(6,q,2.5,0,7);g.fill()});
    // レンズのふちの継ぎ手
    g.fillStyle='#8c6a28';g.beginPath();g.arc(ax+2,y,9,0,7);g.fill();g.strokeStyle='#3d2a0c';g.stroke();g.fillStyle='#e9cf86';g.beginPath();g.arc(ax+2,y,3,0,7);g.fill();g.restore()}
  // レンズの中
  g.save();g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(cx+5,cy+7,R+9,0,7);g.fill();
  g.beginPath();g.arc(cx,cy,R,0,7);g.clip();g.drawImage(HMAG.cv,cx-R-2,cy-R-2);
  // ガラス：ふちを少しくもらせ、上に光
  {const v=g.createRadialGradient(cx,cy,R*.72,cx,cy,R);v.addColorStop(0,'rgba(40,60,80,0)');v.addColorStop(1,'rgba(40,60,80,.24)');g.fillStyle=v;g.fillRect(cx-R,cy-R,2*R,2*R);
   const h=g.createLinearGradient(cx-R,cy-R,cx+R*.2,cy+R*.2);h.addColorStop(0,'rgba(255,255,255,.16)');h.addColorStop(.35,'rgba(255,255,255,.04)');h.addColorStop(.5,'rgba(255,255,255,0)');g.fillStyle=h;g.beginPath();g.ellipse(cx-R*.25,cy-R*.3,R*.7,R*.45,-.6,0,7);g.fill()}
  g.restore();
  // 真ちゅうのふち（ぎざぎざの目盛り）
  {g.save();const gr=g.createLinearGradient(cx-R,cy-R,cx+R,cy+R);gr.addColorStop(0,'#f3dc97');gr.addColorStop(.5,'#b07f2c');gr.addColorStop(1,'#5a3f12');g.strokeStyle=gr;g.lineWidth=12;g.beginPath();g.arc(cx,cy,R+6,0,7);g.stroke();
    g.strokeStyle='#3d2a0c';g.lineWidth=1.2;g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();g.beginPath();g.arc(cx,cy,R+12,0,7);g.stroke();
    g.strokeStyle='rgba(60,40,10,.55)';g.lineWidth=1;for(let i=0;i<72;i++){const a=i*Math.PI/36;g.beginPath();g.moveTo(cx+Math.cos(a)*(R+2),cy+Math.sin(a)*(R+2));g.lineTo(cx+Math.cos(a)*(R+(i%6?6:10)),cy+Math.sin(a)*(R+(i%6?6:10)));g.stroke()}
    // 倍率の札
    const t=(HV.range/1000)+'km（×'+(HMAG.base/HV.range).toFixed(1).replace('.0','')+'）';g.font='bold 12px '+FONT;const w=g.measureText(t).width+14,lx=cx-w/2,ly=cy+R+4;
    g.fillStyle='#2a1d08';g.fillRect(lx,ly,w,18);g.strokeStyle='#d9bb6a';g.strokeRect(lx+.5,ly+.5,w-1,17);g.fillStyle='#ffd27a';g.textAlign='center';g.fillText(t,cx,ly+13);g.textAlign='left';g.restore()}}
// 海図の中の ＋ と − のボタン（右下）
function hmagButtons(){if(!(typeof CON!=='undefined'&&CON.on&&role==='helm'))return;const C=HFX.C,s=30,x=C.x+C.w-2*s-24,y=C.y+C.h-s-16;
  g.save();g.font='bold 12px '+FONT;g.textAlign='center';g.lineWidth=3;g.strokeStyle='rgba(239,230,207,.9)';const t='広さ '+(HV.range/1000)+'km';g.strokeText(t,x+s+2,y-6);g.fillStyle='#2a3d55';g.fillText(t,x+s+2,y-6);g.restore();
  const p=hmagZoomTo(1),m=hmagZoomTo(-1);
  g.globalAlpha=p===HV.range?.45:1;mkPlate(x+s+4,y,s,s,'＋','zoom:'+p,{fs:20});g.globalAlpha=m===HV.range?.45:1;mkPlate(x,y,s,s,'－','zoom:'+m,{fs:20});g.globalAlpha=1}
{const _dh=drawHelm,base=function(){return _dh.apply(this,arguments)};drawHelm=function(){let r;const rg=HV.range;if(HFX.chart)HV.range=HMAG.base;
  try{r=_dh.apply(this,arguments)}finally{HV.range=rg;if(HFX.chart){hfxInkOff();if(HFX.clip){HFX.clip=0;g.restore()}}}
  try{if(S&&S.ship&&S.salvos&&S.torps&&S.fx){hfxTrack();hfxLens()}}catch(e){if(!HFX.err){HFX.err=1;console.error(e)}}
  if(HFX.chart){try{hmagDraw(base)}catch(e){if(!HMAG.err){HMAG.err=1;console.error(e)}}try{hmagButtons()}catch(e){if(!HMAG.err2){HMAG.err2=1;console.error(e)}}}return r}}

// ----- 対空砲火の曳光弾の流れ（先生の素材。data/AATR.js＝黒い背景を左から右へ流れる曳光弾の帯の連番48こま、12fps でくり返す） -----
// 近くの海で、撃っている砲座から、その砲座がねらう1機へ。砲座の所は細く、敵機の所で広がる形に切って「足し算」でかさねる（黒は消える）。見た目だけ
const AATRC={w0:1.5,/* 砲座の所の幅（px の半分） */w1:6.5,/* 敵機の所の幅 */grow:.35,/* 撃ちはじめに流れがのびる秒 */keep:1.2,/* 最後に撃ってから消えるまでの秒 */al:.9,band:4.5/* 帯の絵をかく高さ（敵機の所の幅の何倍。大きいほど粒があらく見える） */};
if(typeof AATR!=='undefined'){WCI.aa=new Image();WCI.aa.src=AATR.src}
const AAS={st:{}};
function hfxAaStream(W){const im=WCI.aa;if(!wciOk(im)||!S.aaTg)return;const sh=S.ship,C=AATR,c=AATRC,AO=S.aaOn||{};
  // 先生 2026-12-17「近くの海の視界に航空機が入ったら、曳光弾を浴びせて」：窓の中の敵機には、使える（こわれていない・人がいる）対空砲座のすべてから流す。見た目だけ
  const inV=e=>{const p=W(e.x,e.y);return p.x>=HFX.x&&p.x<=HFX.x+HFX.w&&p.y>=HFX.y&&p.y<=HFX.y+HFX.h};
  const V=S.enemies.filter(e=>e.kind==='plane'&&!e.dead&&inV(e)).sort((a,b)=>Math.hypot(a.x-sh.x,a.y-sh.y)-Math.hypot(b.x-sh.x,b.y-sh.y));
  S.SH.aas.forEach((id,gi)=>{const tg=S.aaTg[id],on=AO[id]??-99;let e=null,age=S.t-on;
    let ok=false;try{ok=V.length&&roomOk(S,id)&&aaReady(S,id)>0}catch(_){}
    if(ok){e=V.find(x=>x.id===tg)||V[gi%V.length];age=0}
    else{if(tg==null||age>c.keep||age<0){AAS.st[id]=null;return}e=S.enemies.find(x=>x.id===tg&&!x.dead);if(!e){AAS.st[id]=null;return}}
    if(ok){AAS.vt=AAS.vt||{};AAS.vtg=AAS.vtg||{};if(AAS.vt[id]===undefined||AAS.vt[id]>S.t||AAS.vtg[id]!==e.id)AAS.vt[id]=S.t;AAS.vtg[id]=e.id}
    else{if(AAS.vt)delete AAS.vt[id];if(AAS.st[id]==null||AAS.st[id]>S.t)AAS.st[id]=on}
    const mx=S.SH.off(id)*12,a=W(sh.x+Math.sin(rad(sh.hdg))*mx,sh.y+Math.cos(rad(sh.hdg))*mx),b=W(e.x,e.y),dx=b.x-a.x,dy=b.y-a.y,D=Math.hypot(dx,dy);if(D<8)return;
    const t0=ok?AAS.vt[id]:AAS.st[id],L=D*Math.min(1,(S.t-t0)/c.grow),seed=(+String(id).replace(/\D/g,'')||0)*7+gi*5,i=Math.floor(S.t*C.fps+seed)%C.n,w1=c.w0+(c.w1-c.w0)*L/D,fade=age>c.keep-.5?(c.keep-age)/.5:1;
    g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(dy,dx));g.beginPath();g.moveTo(0,-c.w0);g.lineTo(L,-w1);g.lineTo(L,w1);g.lineTo(0,c.w0);g.closePath();g.clip();
    g.globalCompositeOperation='lighter';g.globalAlpha=c.al*fade;g.drawImage(im,(i%C.cols)*C.w,Math.floor(i/C.cols)*C.h,C.w,C.h,0,-c.w1*c.band/2,D,c.w1*c.band);g.restore()});
  g.globalAlpha=1;g.globalCompositeOperation='source-over'}
// 近くの海の敵機（上から見た小さな形と、海の上の影）。撃墜されて落ちる間はかかない。見た目だけ
function hfxPlanes(W){for(const e of S.enemies){if(e.kind!=='plane'||e.dead)continue;const p=W(e.x,e.y),h=rad(e.hdg||0);
  g.save();g.translate(p.x+10,p.y+14);g.rotate(h);g.fillStyle='rgba(0,12,24,.35)';hfxPlaneShape(1);g.restore();
  g.save();g.translate(p.x,p.y);g.rotate(h);g.fillStyle='#d8d2b8';g.strokeStyle='#2b2a26';g.lineWidth=1;hfxPlaneShape(1);g.stroke();g.fillStyle='#c0392b';g.beginPath();g.arc(-6.5,1,1.6,0,7);g.arc(6.5,1,1.6,0,7);g.fill();g.restore()}}
function hfxPlaneShape(k){g.beginPath();g.moveTo(0,-9*k);g.lineTo(1.4*k,-5*k);g.lineTo(10*k,0);g.lineTo(10*k,2*k);g.lineTo(1.4*k,1.5*k);g.lineTo(1*k,6*k);g.lineTo(4*k,8*k);g.lineTo(4*k,9.5*k);g.lineTo(-4*k,9.5*k);g.lineTo(-4*k,8*k);g.lineTo(-1*k,6*k);g.lineTo(-1.4*k,1.5*k);g.lineTo(-10*k,2*k);g.lineTo(-10*k,0);g.lineTo(-1.4*k,-5*k);g.closePath();g.fill()}
