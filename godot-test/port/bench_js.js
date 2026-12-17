/* rules_sim.js から取り出した計算（中は変えていない）。くらべるための試し */
(function(){
const WTC=new WeakMap();
function airStep(S,dt){const SH=S.SH,A=DATA.air,T=DATA.temp,SL=S.seal||{};S.wo=S.wo||{};const vk=ventK(S);S.ventK=vk;
  for(const r of SH.rooms){const R=S.rooms[r.id];
    // 燃える：酸素を使い、CO2・CO をつくり、部屋が熱くなる
    if(R.fire>0){const used=Math.min(R.o2,A.burn*(R.fire/100)*dt/r.nc*Math.min(1,R.o2/A.lowO2*1.2));R.o2-=used;R.co2=Math.min(30,R.co2+used*A.co2K);R.co=Math.min(40000,R.co+used*(R.o2<A.lowO2?A.coLow:A.coK));
      R.temp+=T.heat*(R.fire/100)*dt/Math.sqrt(r.nc);
      if(R.o2<A.fireMin){R.fire=Math.max(0,R.fire-10*dt*(1+(A.fireMin-R.o2)/3));if(R.fire<=0){R.smother=true;say(S,'mech',r.n+'の酸素がなくなり、火が消えました。まだ熱く、くすぶっています。')}}}
    // 燃料がもれている部屋：熱いと燃料の蒸気がたまる
    const fuelSrc=fuelLeak(S,r);
    if(fuelSrc&&(R.fire>0||R.smother||R.temp>90))R.fuelV=Math.min(100,(R.fuelV||0)+A.fuelV*dt);else if(R.fuelV)R.fuelV=Math.max(0,R.fuelV-.5*dt);
    // 冷める（換気・水で早く）
    const ck=T.cool+(SL[r.id]?0:vk/A.vent*T.ventCool*.5)+(R.water>0?T.water*Math.min(1,R.flood/30):0);R.temp-=(R.temp-T.air)*Math.min(1,ck*dt);
    // くすぶり：熱いうちに空気が入ると再び燃える。燃料の蒸気がたまっていればバックドラフト
    if(R.smother){if(R.temp<100&&!((R.fuelV||0)>=A.bd.fuel))R.smother=false;else if(R.o2>=A.relight){if((R.fuelV||0)>=A.bd.fuel)backdraft(S,r.id);else{R.fire=Math.max(R.fire,30);R.smother=false;say(S,'mech','空気が入り、'+r.n+'の火が再び燃え上がりました。')}}}}
  // 開いた口を通って混ざる（防水扉は人が通る間だけ）。はしご口では CO2 が下へ
  for(const o of openOps(S)){if(o.k==='h'&&o.wall&&!o.hole&&!(S.wo[o.c+','+o.d]>S.t))continue;const RA=S.rooms[o.a],RB=S.rooms[o.b],A1=SH.byId[o.a],B1=SH.byId[o.b];
    const k=Math.min(.45,(o.hole?A.hole:o.k==='h'?A.door:A.hatch)*dt*Math.min(A1.nc,B1.nc)),fa=Math.min(.45,k/A1.nc),fb=Math.min(.45,k/B1.nc);
    for(const q of ['o2','co2','co']){const d=RA[q]-RB[q];RA[q]-=d*fa;RB[q]+=d*fb}
    if(o.k==='v'){const d2=RA.co2*.15*fa;RA.co2-=d2;RB.co2+=d2*A1.nc/B1.nc}
    const d3=(RA.temp-RB.temp)*Math.min(fa,fb)*.6;RA.temp-=d3;RB.temp+=d3}
  // 外気と入れかわる：上が開いた部屋・外への穴・こわれた部屋、換気。壁ごしに熱が伝わる
  const ex=exitsOf(S),out=(c,d)=>!roomAt(S,c,d)&&!inHull(SH.D,c,d);
  for(const r of SH.rooms){const R=S.rooms[r.id];let n=0;for(const [C,D] of ex)if(D===r.d&&C>=r.c&&C<r.c+r.w)n++;
    if(S.holes)for(const H of holesOf(S,r.id)){if(H.k==='w'?(out(H.X-1,H.d)||out(H.X,H.d)):out(Math.floor(H.x),H.e-1))n++}
    if(R.hp<=0)n++;
    let x=Math.min(3,n)*A.out/Math.sqrt(r.nc)+(SL[r.id]?0:vk)+(S.vl&&S.vl.rooms[r.id]?DATA.duct.air:0);x=Math.min(1,x*dt);if(R.water>=100*r.nc*.98)x=0;
    R.o2+=(A.o2-R.o2)*x;R.co2+=(.04-R.co2)*x;R.co-=R.co*x;
    for(const q of r.nb){const Q=S.rooms[q],d=(R.temp-Q.temp)*T.cond*dt;R.temp-=d;Q.temp+=d}}}
function waterFlow(S,dt){const SH=S.SH,W=DATA.water,flows=[];S.wo=S.wo||{};
  // 血：水につかった遺体から血が水にまざる（R.bl＝水の中の血の量。水といっしょに流れる。見た目だけで、勝ち負けには関係しない）
  if(S.dead)for(const D of S.dead){if(D.cause!=='shell'&&D.cause!=='blast'&&D.cause!=='shot')continue;const R=S.rooms[D.rid];if(!R||!(R.water>1)||(D.out&&!D.stay&&S.t-D.t<4.2))continue;if(cellWet(S,D.c,D.d)>.1)R.bl=(R.bl||0)+W.blood*dt}
  const mvB=(F,T,x)=>{if(F.water<=0)return;const q=Math.min(1,x/F.water);if(F.bl){const b=F.bl*q;F.bl-=b;T.bl=(T.bl||0)+b}if(F.oil){const b=F.oil*q;F.oil-=b;T.oil=(T.oil||0)+b}};// 血と重油も水といっしょに流れる
  const ops=openOps(S);
  for(const o of ops){const A=SH.byId[o.a],B=SH.byId[o.b],RA=S.rooms[o.a],RB=S.rooms[o.b];if(!RA.water&&!RB.water)continue;let x=0;
    if(o.k==='h'){if(o.wall&&!(S.wo[o.c+','+o.d]>S.t))continue;// 防水扉が閉まっている
      const y1=o.d+1,hA=Math.max(0,y1-wAt(S,A,o.c)),hB=Math.max(0,y1-wAt(S,B,o.c));// 扉の所の水面（傾くと、沈んだ側へ流れる）if(Math.abs(hA-hB)<.003)continue;
      const eq=(hA-hB)*100/(1/A.w+1/B.w);x=Math.sign(eq)*Math.min(Math.abs(eq)*.5,W.door*(o.hole?.5:1)*(o.g!==undefined?o.g*DATA.flood.gap:1)*Math.sqrt(Math.abs(hA-hB))*dt);}
    else{// 上 A → 下 B
      const free=100*B.nc-RB.water,depA=Math.max(0,Math.min(A.h,A.d+A.h-wAt(S,A,o.c+.5)));// はしご口の所の深さ（傾くと、高い側の口からは落ちない）
      if(RA.water>0&&free>0&&depA>.005)x=Math.min(RA.water,free,(o.hole?W.hole:W.hatch)*(o.g!==undefined?o.g*DATA.flood.gap*2:1)*Math.min(1,Math.sqrt(Math.max(.06,depA)))*dt);// トリチェリの式：落ちる速さは深さの平方根
      else if(free<=0&&RB.water>100*B.nc)x=-(RB.water-100*B.nc)}
    if(!x)continue;
    if(x>0){x=Math.min(x,RA.water);mvB(RA,RB,x);RA.water-=x;RB.water+=x}else{x=Math.max(x,-RB.water);mvB(RB,RA,-x);RB.water+=x;RA.water-=x}
    const rate=x/dt;if(Math.abs(rate)>W.show){const F=x>0?RA:RB;flows.push({k:o.k,c:o.c,d:o.d,dir:Math.sign(x),rate:Math.abs(rate),hole:!!o.hole,red:F.water>0?Math.min(1,(F.bl||0)/F.water/.18):0})}
    // 強い流れ：口の手前にいる人が流される
    if(Math.abs(rate)>W.sweep){const src=o.k==='h'?(x>0?[o.c-1,o.d]:[o.c,o.d]):[o.c,o.d-1],dst=o.k==='h'?(x>0?[o.c,o.d]:[o.c-1,o.d]):[o.c,o.d],p=Math.min(1,(Math.abs(rate)/W.sweep-1)*.8+.4)*dt*1.5;
      for(const m of S.crew){if(!m.alive||m.c!==src[0]||m.d!==src[1]||S.rng()>=p)continue;m.c=dst[0];m.d=dst[1];m.path=[];m.stepT=0;m.swept=S.t;m.swDir=o.k==='h'?Math.sign(x):0;S.swept=(S.swept||0)+1;if(S.rng()<W.sweepKill)killCrew(S,m,'drown')}
      if(S.pc)for(const q of ROLES){const P=S.pc[q];if(P.alive&&P.c===src[0]&&P.d===src[1]&&S.rng()<p){P.c=dst[0];P.d=dst[1];P.path=[];P.stepT=0;P.swept=S.t;pcHurt(S,P,W.sweepHurt,'水に流された')}}}}
  // 魚雷の大きな穴：ふき出す水が、穴のマスにいる人を押し流す
  for(const r of SH.rooms){const R=S.rooms[r.id];if(!R.leak||!R.hole||DATA.flood.leak*(R.leakK||1)<W.jet||wSurf(S,r)<=DES.deck+1.02)continue;const h=R.hole,p=W.jetP*(R.leakK||1)*dt;
    flows.push({k:'jet',c:h.c,d:h.d,dir:h.c-r.c<r.w/2?1:-1,rate:DATA.flood.leak*R.leakK});
    for(const m of S.crew){if(!m.alive||m.c!==h.c||m.d!==h.d||S.rng()>=p*(m.task&&m.task.room===r.id?.25:1))continue;const dir=h.c-r.c<r.w/2?1:-1,nc=h.c+dir,ok=roomAt(S,nc,h.d)===r.id||SH.open.some(o=>o.k==='h'&&o.d===h.d&&o.c===Math.max(h.c,nc)&&!o.wall);
      if(ok){m.c=nc}m.path=[];m.stepT=0;m.swept=S.t;m.swDir=dir;S.swept=(S.swept||0)+1;if(S.rng()<W.sweepKill)killCrew(S,m,'drown')}}
  // 部屋からあふれた水は、上のはしご口から上の部屋へ
  for(const r of SH.rooms){const R=S.rooms[r.id],cap=100*r.nc;if(R.water<=cap)continue;const up=SH.open.find(o=>o.k==='v'&&o.b===r.id);if(up){mvB(R,S.rooms[up.a],R.water-cap);S.rooms[up.a].water+=R.water-cap}R.water=cap}
  for(const r of SH.rooms){const R=S.rooms[r.id];if(!R.bl&&!R.oil)continue;if(R.water<.5){R.bl=0;R.oil=0}else{R.bl=Math.min(R.bl||0,R.water*W.bloodMax);R.oil=Math.min(R.oil||0,R.water*W.bloodMax)}}
  S.wflow=flows}
function openOps(S){const SL=S.seal||{},ops=S.SH.open.filter(o=>!SL[o.a]&&!SL[o.b]);if(S.SH.edges){const dm=id=>Math.max(0,Math.min(1,1-S.rooms[id].hp/100));for(const e of S.SH.edges){const g=Math.min(dm(e.a),dm(e.b));if(g>DATA.flood.gapMin)ops.push({a:e.a,b:e.b,k:e.k,c:e.c,d:e.d,hole:true,g})}}if(S.holes)for(const H of S.holes){if(H.k==='w'){const a=roomAt(S,H.X-1,H.d),b=roomAt(S,H.X,H.d);if(a&&b&&a!==b&&!SL[a]&&!SL[b])ops.push({a,b,k:'h',c:H.X,d:H.d,hole:true});continue}const c=Math.floor(H.x),a=roomAt(S,c,H.e-1),b=roomAt(S,c,H.e);if(a&&b&&a!==b&&!SL[a]&&!SL[b])ops.push({a,b,k:'v',c,d:H.e,hole:true})}if(S.bh)for(const q of bhList(S)){const B=S.bh[q.key];if(B&&B.br)for(let d=q.d0;d<=q.d1;d++)ops.push({a:q.a,b:q.b,k:'h',c:q.X,d,hole:true,bh:1})}return ops}
function wTilt(S,r){const R=S.rooms[r.id],s=Math.sin(trimRad(S));if(Math.abs(s)<1e-4)return{s:0,H:-wSurf(S,r)};
  const C=WTC.get(R);if(C&&C.w===R.water&&C.s===s&&C.d===r.d)return C;const x0=r.c,x1=r.c+r.w,lo=Math.min(s*x0,s*x1),hi=Math.max(s*x0,s*x1),top=r.d,bot=r.d+r.h,V=R.water/100;let H;
  if(V>=r.w*r.h-1e-6)H=lo-top;else if(V<=1e-6)H=hi-bot;else{const vol=H=>{let v=0;const n=Math.max(6,r.w*6),dx=r.w/n;for(let i=0;i<n;i++){const y=s*(x0+(i+.5)*dx)-H;v+=Math.max(0,Math.min(r.h,bot-y))*dx}return v};
    let a=hi-bot,b=lo-top;for(let i=0;i<22;i++){const m=(a+b)/2;if(vol(m)<V)a=m;else b=m}H=(a+b)/2}
  const T={w:R.water,s,H,d:r.d};WTC.set(R,T);return T}
const wAt=(S,r,x)=>{const T=wTilt(S,r);return T.s*x-T.H};
const wSurf=(S,r)=>r.d+r.h-S.rooms[r.id].water/(100*r.w);
const trimRad=S=>(S.trim||0)*Math.PI/180;
function exitsOf(S){const SH=S.SH;if(SH.exits)return SH.exits;const D=SH.D,solid=(c,r)=>inHull(D,c,r)||!!roomAt(S,c,r);SH.exits=[];for(const r of SH.rooms)for(const [c,d] of r.cells)if(!solid(c,d-1))SH.exits.push([c,d]);return SH.exits}
function holesOf(S,id){if(!S.holes)return[];return S.holes.filter(H=>H.k==='w'?(roomAt(S,H.X-1,H.d)===id||roomAt(S,H.X,H.d)===id):(roomAt(S,Math.floor(H.x),H.e-1)===id||roomAt(S,Math.floor(H.x),H.e)===id))}
const roomAt=(S,c,d)=>S.SH.cellRoom[c+','+d]||null;
function inHull(D,c,r){return r>=0&&r<D.hull.length&&c>=0&&c<D.hull[r].length&&D.hull[r][c]==='#'}
function cellWet(S,c,d){const id=roomAt(S,c,d);if(!id)return 0;const r=S.SH.byId[id];return Math.max(0,Math.min(1,d+1-wAt(S,r,c+.5)))}
const say=()=>{},backdraft=()=>{},killCrew=()=>{},pcHurt=()=>{},bhList=()=>[],ROLES=[];
const fuelLeak=(S,r)=>!!S.fuelL[r.id];const ventK=S=>S.vk;
let DATA,DES;
function load(B){DATA=B.DATA;DES=B.DES;const SH=B.SH;SH.byId={};for(const r of SH.rooms)SH.byId[r.id]=r;
  const S={SH,rooms:JSON.parse(JSON.stringify(B.rooms)),trim:B.trim,seal:B.seal,wo:{},t:B.t,holes:B.holes,vl:B.vl,crew:[],pc:null,fuelL:B.fuelL,vk:B.vk};return S}
function run(B,n){const S=load(B),dt=1/60,a=performance.now();for(let i=0;i<n;i++){airStep(S,dt);waterFlow(S,dt);S.t+=dt}const ms=performance.now()-a;
  return {ms,per:ms/n,rooms:S.rooms}}
const G=typeof window!=='undefined'?window:globalThis;G.jsBench=run;})();
