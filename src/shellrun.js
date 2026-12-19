// ===== 主砲の大きさで変わる砲弾の運び方の絵（先生 2026-12-17） =====
// 計算は rules_sim.js の DATA.ammoSize・ammoSz・ammoWalk（弾運びの2人1組 T.pair・T.fol、ラックに入った時刻 T.inT）。ここは見た目だけ。
// ・駆逐艦：弾運びが1人で砲弾（固定弾）を胸にかかえて、ゆっくり歩く
// ・巡洋艦・戦艦：砲弾を専用の台車に載せ、2人で運ぶ（前の人が引き、後ろの人が押す）。はしごの所は肩にかつぐ
// ・砲塔：着いた砲弾は、ラックの横の小さなクレーンで吊り上げて弾薬ラックにしまう。ラックと弾薬庫のラックは砲弾の絵（先生の3D：SH-1 徹甲弾・SH-2 榴弾・SH-4 固定弾）を横にして詰める
// ・撃つたびに、砲塔の砲員（駆逐艦1人・巡洋艦2人・戦艦3人＝DATA.ammoSize の crew）がラックから装填装置のリングまで砲弾を運び、リングが1こま回る
// 絵は game.js の drawShell・drawCart・turRack・rackDraw をここで置きかえ、drawCrew の中の fig から srCarry・srFol・srGap・srSlow・SRPOS・SRHIDE を呼ぶ
const SRK={ring:{n:8,rx:.27,ry:.055,h:.2,spin:.55},lift:1.1,davit:.12,load:{min:1.6,max:3.2,k:.85},rack:{dd:.72,cr:.88,bb:1}};
let SRPOS={},SRHIDE=new Set(),SRQ=[];const SRT={S:null,tur:{}};
function srSz(){return typeof ammoSz==='function'&&typeof S!=='undefined'&&S&&S.SH?ammoSz(S):DATA.ammoSize.cr}
function srCls(){return typeof S!=='undefined'&&S&&S.SH?kindOf(S.SH.D.cls):'cr'}
function srKindT(T){return srCls()==='dd'?'fix':T&&T.ammo==='HE'?'he':'ap'}
function srKindM(m){const to=m&&m.task&&m.task.to;return srKindT(to&&S.tur&&S.tur[to])}
function srTur(id){if(SRT.S!==S){SRT.S=S;SRT.tur={}}return SRT.tur[id]||(SRT.tur[id]={fT:undefined,shots:0,t0:-99,ld:[],inT:undefined,lt:-99})}
// 砲弾の絵（長さ L ピクセル）。絵が読めないときは前の線の絵
const _srShell0=drawShell;
function srShell(x,y,L,a,kind){if(typeof shDraw==='function'&&shDraw(x,y,L,a||0,kind))return;_srShell0(x,y,L/.46,a,kind)}
// 水兵の背 h に合わせた砲弾（艦の主砲の大きさ）
window.drawShell=function(x,y,h,a,kind){srShell(x,y,h*srSz().len,a,kind||(srCls()==='dd'?'fix':'ap'))};
// 砲弾の台車：低い荷台・弾を受ける台（2つ）・車輪4つ（見えるのは2つ）・押す柄。L＝砲弾の長さ、dir＝進む向き（柄は後ろ）
function srCart(x,y,h,L,dir,mv,kind,shell){const w=Math.max(h*.5,L*1.08),t=typeof S!=='undefined'&&S?S.t*(mv?9:0):0,py=y-h*.24,th=Math.max(2,h*.05),r=h*.07;
  // 車輪と脚
  g.strokeStyle='#26302a';g.lineWidth=Math.max(1,h*.035);g.beginPath();for(const f of [-.36,.36]){g.moveTo(x+w*f,py+th);g.lineTo(x+w*f,y-r)}g.stroke();
  for(const wx of [x-w*.36,x+w*.36]){g.fillStyle='#16191c';g.beginPath();g.arc(wx,y-r,r,0,7);g.fill();g.strokeStyle='#7d858c';g.lineWidth=1;g.beginPath();g.moveTo(wx,y-r);g.lineTo(wx+Math.cos(t)*r*.8,y-r+Math.sin(t)*r*.8);g.stroke()}
  // 荷台・押す柄（後ろ）・弾を受ける台
  g.fillStyle='#2f3a33';g.fillRect(x-w/2,py,w,th);g.fillStyle='#55665a';g.fillRect(x-w/2,py,w,th*.4);
  g.strokeStyle='#26302a';g.lineWidth=Math.max(1,h*.03);g.beginPath();const bx=x-dir*w/2;g.moveTo(bx,py+th*.5);g.lineTo(bx-dir*h*.08,py-h*.17);g.lineTo(bx-dir*h*.13,py-h*.17);g.stroke();
  g.fillStyle='#1d2420';for(const f of [-.3,.3]){const cx=x+w*f;g.beginPath();g.moveTo(cx-h*.05,py);g.lineTo(cx+h*.05,py);g.lineTo(cx+h*.03,py-h*.05);g.lineTo(cx-h*.03,py-h*.05);g.closePath();g.fill()}
  if(shell!==false){const sh=L*(SHIMG[kind]?SHIMG[kind].h/SHIMG[kind].w:.17);srShell(x,py-h*.03-sh*.4,L,dir<0?Math.PI:0,kind)}}
// 前の台車（揚弾機の横の運びなど）も同じ台車にする
window.drawCart=function(x,y,h,shell,mv){const L=h*srSz().len,dir=mv&&mv.dir<0?-1:1;srCart(x,y,h,L,dir,mv,srCls()==='dd'?'fix':'ap',shell?undefined:false)};
// 台車の2人1組：後ろを押す人（T.fol）。相手（T.fol の人）が砲弾を積んでいるとき
function srFol(m){const T=m.task;if(!T||!T.ammo||T.fol==null)return false;const L=S.crew.find(q=>q.id===T.fol);return !!(L&&L.carry===1)}
// 運ぶ間の歩く足の速さ（こまの数／秒）。ゆっくり歩く艦ほど少ない
function srSlow(){return 6*srSz().walk}
// 歩く列で、台車を引く人と押す人の間（台車の長さぶん）
function srGap(sp,m){const k=sp/.24;return Math.max(sp,(srSz().len*1.08+.32)*k*.4)}
// 弾運びが砲弾を持っているときの絵。true を返すと fig はそれ以上かかない
function srCarry(x,y,h,m,mv){const A=srSz(),kind=srKindM(m),L=h*A.len;
  if(mv&&mv.lad){SRQ.push({lad:1,x,y,h,L,kind});return true}               // はしご：肩にかつぐ
  if(A.n<2){const dir=mv?(mv.dir||1):1;srShell(x+dir*h*.14,y-h*.43,L,dir<0?Math.PI:0,kind);return true}   // 駆逐艦：胸にかかえる
  const dir=mv?(mv.dir||1):1;
  if(m.task&&m.task.pair!=null&&mv){SRQ.push({x,y,h,dir,mv,kind,L,p:m.task.pair});return true}
  srCart(x+dir*(L*.54+h*.2),y,h,L,dir,mv,kind);return true}                             // 1人で押す・止まっているとき
// 台車を2人の間にかく（drawCrew のあと）
function srCarts(){for(const q of SRQ){if(q.lad){srShell(q.x+q.h*.16,q.y-q.h*.6,q.L*.8,-1.3,q.kind);continue}const P=SRPOS[q.p];let cx=q.x-q.dir*(q.L*.54+q.h*.2);
    if(P&&!P.lad&&Math.abs(P.y-q.y)<q.h*.6&&Math.abs(P.x-q.x)<q.h*4)cx=(q.x+P.x)/2;srCart(cx,q.y,q.h,q.L,q.dir,q.mv,q.kind)}SRQ.length=0}
const _srDrawCrew=drawCrew;
window.drawCrew=function(o,mode){SRPOS={};SRQ.length=0;try{_srDrawCrew(o,mode);srCarts();srLoaders(o)}finally{SRHIDE.clear();SRLD.length=0}};
// ラックの1発分：受け台（2つの V の台）と、横にした砲弾。kind＝絵の種類、on＝弾がある
function srCell(cx,cy,cw,ch,on,kind){const L=cw*.86*(SRK.rack[srCls()]||.9),yb=cy+ch*.34;
  g.fillStyle='#0c1116';for(const f of [-.3,.3]){const x=cx+L*f;g.beginPath();g.moveTo(x-ch*.18,yb);g.lineTo(x+ch*.18,yb);g.lineTo(x+ch*.08,yb-ch*.16);g.lineTo(x-ch*.08,yb-ch*.16);g.closePath();g.fill()}
  if(!on)return;const s=SHIMG[kind],th=s?L*s.h/s.w:L*.17;srShell(cx,Math.min(cy,yb-ch*.12-th*.4),L,0,kind)}
// 弾薬庫の大きな弾薬ラック（game.js の rackDraw を置きかえる）：砲弾を横にして詰める（1段に何発かならべる）。数・札は前と同じ
window.rackDraw=function(x,y,W,H,cols0,rows0,cap,n,ammo,label,lc){const fr=Math.max(1.5,Math.min(W,H)*.03);g.fillStyle='rgba(10,14,18,.55)';g.fillRect(x+fr,y+fr,W,H);
  const gr=g.createLinearGradient(x,0,x+W,0);gr.addColorStop(0,'#3d4a56');gr.addColorStop(.5,'#56636f');gr.addColorStop(1,'#33404b');g.fillStyle=gr;g.fillRect(x,y,W,H);g.fillStyle='#2b3743';g.fillRect(x+fr*1.6,y+fr*1.6,W-fr*3.2,H-fr*3.2);
  let cols=Math.max(1,Math.round(Math.sqrt(cap*W/H/3.2))),rows=Math.ceil(cap/cols);while(cols>1&&(cols-1)*rows>=cap)cols--;
  const cw=(W-fr*3.2)/cols,ch=(H-fr*3.2)/rows,dd=srCls()==='dd';
  if(cw>4&&ch>3)for(let i=0;i<cap;i++){const cc=i%cols,rr=rows-1-Math.floor(i/cols);srCell(x+fr*1.6+cw*(cc+.5),y+fr*1.6+ch*(rr+.5),cw,ch,i<n,dd?'fix':(rr%2?'he':'ap'))}
  g.fillStyle='#6b7884';for(let j=1;j<rows;j++)g.fillRect(x+fr,y+fr*1.6+ch*j-fr*.4,W-fr*2,fr*.8);
  g.fillStyle='#8996a2';for(const [px,py] of [[x+fr*.8,y+fr*.8],[x+W-fr*.8,y+fr*.8],[x+fr*.8,y+H-fr*.8],[x+W-fr*.8,y+H-fr*.8]]){g.beginPath();g.arc(px,py,fr*.45,0,7);g.fill()}
  if(label&&H>=40){const fs=Math.round(Math.max(9,Math.min(15,H*.12)));g.font='bold '+fs+'px '+FONT;g.textAlign='left';const tw=g.measureText(label).width+fs*.8;return{fs,tw,draw:(tx,ty)=>{g.fillStyle='rgba(8,12,16,.78)';g.beginPath();g.roundRect(tx,ty-fs*.95,tw,fs*1.3,fs*.3);g.fill();g.fillStyle=lc;g.fillText(label,tx+fs*.4,ty)}}}return null};
// 撃ったあとの装填の流れ（0〜1）。d＝かかる秒
function srLoadDur(T){const rl=T&&T.g&&T.g.rl||5,L=SRK.load;return Math.max(L.min,Math.min(L.max,rl*L.k))}
const SRLD=[];
// 砲塔の部屋（game.js の turRack を置きかえる）：上の段の床の左に弾薬ラック（1列×6段、砲弾を横に）・ラックの横のクレーン・まん中の装填装置のリング
window.turRack=function(q,k,r,lit){if(!S||!S.tur)return;const T=S.tur[r.id];if(!T||T.gone)return;const rh=q.h/2;if(rh<10)return;
  const V=srTur(r.id);
  // 撃った・ラックに入ったのを覚える（絵だけ。S には入れない）
  if(T.fT!==undefined&&T.fT!==V.fT){const first=V.fT===undefined;V.fT=T.fT;if(!first||S.t-T.fT<.3){V.shots++;V.t0=T.fT}}
  if(T.inT!==undefined&&T.inT!==V.inT){const first=V.inT===undefined;V.inT=T.inT;if(!first||S.t-T.inT<.3)V.lt=T.inT}
  const fl=(typeof ROOMFLOOR!=='undefined'&&ROOMFLOOR.turret_low)||.93,W=TRACK.w*rh,H=TRACK.h*rh,x=q.x+TRACK.x*rh,by=q.y+fl*rh,y=by-H,ok=typeof roomOk!=='function'||roomOk(S,r.id),mx=DATA.ammo.max,st=Math.max(0,Math.min(mx,T.stock|0)),cols=1,rows=mx,kind=srKindT(T);
  const fr0=Math.max(1.5,rh*.025);if(W-fr0*3.2<4||H-fr0*3.2<4)return;
  const ld=S.t-V.t0,dur=srLoadDur(T),lp=ld/dur,loading=ok&&lp>=0&&lp<1,lift=ok&&S.t-V.lt>=0&&S.t-V.lt<SRK.lift?(S.t-V.lt)/SRK.lift:-1;
  // ラックに見える数：撃った弾は砲員が取り出すまで残す。吊り上げ中の弾はまだ入っていない
  let vis=st;const op=srIsOpen(r.id)?srOpP(T,V):-1;if(op>=0?(!srOpTaken(V,op)&&vis<mx):(loading&&lp<.36&&vis<mx))vis++;const liftI=lift>=0&&st>0?st-1:-1;
  g.save();if(!lit)g.globalAlpha=.55;
  const fr=Math.max(1.5,rh*.025);g.fillStyle='rgba(10,14,18,.55)';g.fillRect(x+fr,y+fr,W,H);
  let gr=g.createLinearGradient(x,0,x+W,0);gr.addColorStop(0,'#3d4a56');gr.addColorStop(.5,'#56636f');gr.addColorStop(1,'#33404b');g.fillStyle=gr;g.fillRect(x,y,W,H);
  g.fillStyle='#2b3743';g.fillRect(x+fr*1.6,y+fr*1.6,W-fr*3.2,H-fr*3.2);
  const cw=(W-fr*3.2)/cols,ch=(H-fr*3.2)/rows,cell=i=>[x+fr*1.6+cw*((i%cols)+.5),y+fr*1.6+ch*(rows-1-Math.floor(i/cols)+.5)];
  for(let i=0;i<mx;i++){const [cx,cy]=cell(i);srCell(cx,cy,cw,ch,ok&&i<vis&&i!==liftI,kind)}
  g.fillStyle='#6b7884';for(let j=1;j<rows;j++)g.fillRect(x+fr,y+fr*1.6+ch*j-fr*.4,W-fr*2,fr*.8);
  g.fillStyle='#8996a2';for(const [px,py] of [[x+fr*.8,y+fr*.8],[x+W-fr*.8,y+fr*.8],[x+fr*.8,y+H-fr*.8],[x+W-fr*.8,y+H-fr*.8]]){g.beginPath();g.arc(px,py,fr*.45,0,7);g.fill()}
  // ラックの横のクレーン（柱と腕）。着いた砲弾を床から吊り上げ、ラックの段へ入れる
  const L=cw*.86*(SRK.rack[srCls()]||.9),px=x+W+SRK.davit*rh,ay=y-rh*.05;
  if(rh>=24){g.strokeStyle='#3b4650';g.lineWidth=Math.max(1.5,rh*.025);g.beginPath();g.moveTo(px,by);g.lineTo(px,ay);g.lineTo(x+W*.2,ay);g.stroke();g.strokeStyle='#5b6873';g.lineWidth=Math.max(1,rh*.012);g.beginPath();g.moveTo(px,ay+rh*.08);g.lineTo(px-rh*.08,ay);g.stroke()}
  if(liftI>=0&&rh>=24){const [cx,cy]=cell(liftI),e=t=>t<0?0:t>1?1:t*t*(3-2*t);const up=e(lift/.55),side=e((lift-.55)/.35);
    const sx=px-L*.15+(cx-(px-L*.15))*side,sy=by-rh*.05+(cy-(by-rh*.05))*up;
    g.strokeStyle='#c4ccd3';g.lineWidth=Math.max(1.5,rh*.016);g.setLineDash([rh*.02,rh*.008]);g.beginPath();g.moveTo(sx,ay);g.lineTo(sx,sy-rh*.04);g.stroke();g.setLineDash([]);g.strokeStyle='#e0b040';g.lineWidth=Math.max(1,rh*.012);g.beginPath();g.moveTo(sx-L*.25,sy);g.lineTo(sx,sy-rh*.045);g.lineTo(sx+L*.25,sy);g.stroke();
    g.fillStyle='#2a3138';g.fillRect(sx-rh*.03,ay-rh*.012,rh*.06,rh*.03);srShell(sx,sy,L,0,kind)}
  const open=srIsOpen(r.id);
  // 単装砲：甲板へ上がるはしご（部屋の床から甲板の上まで）
  if(open&&rh>=10)srOpenLad(q.x+gpLad(S.SH.byId[r.id])*k,q.y,k,lit);
  if(open&&ok&&rh>=24&&k>=40)srOpenQ(q,k,r,T,V,st,mx,cell,by,lit,kind);
  if(!open){
  // 装填装置のリング（揚弾機のまわりの回る台）：砲弾が立てて並び、撃つたびに1こま回る。前の1こまは、砲員が新しい弾を置くまであく
  if(ok&&rh>=24){const R=SRK.ring,cx=q.x+q.w*.5,cy=by-rh*.02,rx=R.rx*rh,ry=R.ry*rh,sh=R.h*rh,step=Math.PI*2/R.n,sp=Math.min(1,Math.max(0,(S.t-V.t0)/R.spin)),ang=(V.shots-1+(V.shots?sp*sp*(3-2*sp):1))*step;
    const empty=loading&&lp<.9;
    const P=[];for(let i=0;i<R.n;i++){const a=i*step+ang,front=((i*step+ang)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);P.push({i,a,z:Math.cos(a),x:cx+Math.sin(a)*rx,y:cy+Math.cos(a)*ry,front:Math.abs(front)<step*.5||Math.abs(front-Math.PI*2)<step*.5})}
    const drawS=p=>{if(p.front&&empty)return;if(p.i>=R.n-1&&V.shots===0&&false)return;g.globalAlpha=(lit?1:.55)*(.55+.45*(p.z+1)/2);srShell(p.x,p.y-sh/2,sh,-Math.PI/2,kind);g.globalAlpha=lit?1:.55};
    P.filter(p=>p.z<0).forEach(drawS);
    g.fillStyle='#3a444d';g.beginPath();g.ellipse(cx,cy,rx*1.12,ry*1.4,0,0,7);g.fill();g.strokeStyle='#6f7b86';g.lineWidth=Math.max(1,rh*.012);g.beginPath();g.ellipse(cx,cy,rx*1.12,ry*1.4,0,0,7);g.stroke();
    g.strokeStyle='#222a31';for(const p of P){g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.sin(p.a+step/2)*rx*1.1,cy+Math.cos(p.a+step/2)*ry*1.35);g.stroke()}
    P.filter(p=>p.z>=0).forEach(drawS)}
  // 撃ったあと：砲員がラックから砲弾を取り出し、リングへ運ぶ（drawCrew のあとにかく。その間、その人は持ち場の絵からはずす）
  if(loading&&k>=40){const n=srSz().crew,ids=V.ld.length&&V.ldT===V.t0?V.ld:(V.ld=srPick(r.id,n),V.ldT=V.t0,V.ld);if(ids.length){for(const id of ids)SRHIDE.add(id);
    const [rx0,ry0]=cell(Math.min(mx-1,st));SRLD.push({ids,lp,rack:rx0,rackY:ry0,ring:q.x+q.w*.5-SRK.ring.rx*rh*.2,by,h:k*.4,L:k*.4*srSz().len,kind,lit})}}
  }
  // 数の札（近くで見るとき）
  if(rh>=34){const fs=Math.round(Math.max(9,Math.min(15,rh*.11)));g.font='bold '+fs+'px '+FONT;g.textAlign='left';const tx0=px+fs*.35,ty=y+fs*1.05;
    const t=!ok?'使えません':st<=0?'弾なし':st+' / '+mx+'発';g.fillStyle='rgba(8,12,16,.78)';const tw=g.measureText(t).width+fs*.8;const tx=tx0+fs*.4;g.beginPath();g.roundRect(tx0,ty-fs*.95,tw,fs*1.3,fs*.3);g.fill();
    g.fillStyle=!ok?'#ff8a7a':st<=0?'#ff8a7a':st<=DATA.ammo.low?'#ffd27a':'#dfe8f0';g.fillText(t,tx,ty);g.textAlign='left'}
  g.restore()};
// 装填に行く砲員：その砲塔の部屋にいる、その役の生きている人（歩いていない人）から n 人
function srPick(rid,n){const r=S.SH.byId[rid];return S.crew.filter(m=>m.alive&&!m.path.length&&m.div!=='dc'&&!m.carry&&!(typeof posted==='function'&&posted(S,m))&&roomAt(S,m.c,m.d)===rid&&!(m.scare&&m.scare.until>S.t)).sort((a,b)=>a.id-b.id).slice(0,n).map(m=>m.id)}
// 砲員が砲弾を運ぶ絵：ring → rack（取りに行く 0〜.3）→ 取り出す（.3〜.42）→ rack → ring（.42〜.88）→ リングに置く（.88〜1）
function srLoaders(o){for(const Q of SRLD){const ms=Q.ids.map(id=>S.crew.find(m=>m.id===id)).filter(m=>m&&m.alive);if(!ms.length)continue;
  const n=ms.length,h=Q.h,p=Q.lp,e=t=>t<0?0:t>1?1:t*t*(3-2*t),gap=Math.max(h*.44,Q.L*.6);
  let cx,dir,carry=false,sy=Q.by-h*.43,pose;
  if(p<.3){const f=e(p/.3);cx=Q.ring+(Q.rack-Q.ring)*f;dir=Q.rack<Q.ring?-1:1}
  else if(p<.42){const f=(p-.3)/.12;cx=Q.rack;dir=Q.ring>Q.rack?1:-1;carry=true;sy=Q.rackY+(Q.by-h*.43-Q.rackY)*e(f)}
  else if(p<.88){const f=e((p-.42)/.46);cx=Q.rack+(Q.ring-Q.rack)*f;dir=Q.ring>Q.rack?1:-1;carry=true}
  else{cx=Q.ring;dir=Q.ring>Q.rack?1:-1;carry=p<.95;sy=Q.by-h*.43+(p-.88)/.07*h*.15}
  const walk=(p<.3||(p>=.42&&p<.88)),tw=S.t*(carry?4:7);g.save();if(!Q.lit)g.globalAlpha=.55;
  ms.forEach((m,i)=>{const V=S.SH.divs[m.div],col=V?V.col:DATA.crewCol.dc,t=V?V.t:'bridge',xi=cx+(i-(n-1)/2)*gap*(carry?1:.7)+(carry?0:dir*-i*h*.05);
    pose=carry?(walk?(Math.floor(tw+i)%2?'p1':'p2'):'p1'):walk?['w1','wm','w2','wn'][Math.floor(tw+i)%4]:'st';
    caDraw(xi,Q.by-3,h,caCost(t),col,m.id%3,m.id%2,pose)});
  if(carry)srShell(cx+dir*h*.1,sy,Q.L,dir<0?Math.PI:0,Q.kind);g.restore()}}

// ===== むき出しの単装砲（先生 2026-12-19「船外まで砲弾を運んで1発ずつ装填」「弾薬ラックから外部までの持ち上げ動作」）=====
// 盾のない単装砲（isGunPost で、unitCovered でない）は、撃つたびに砲塔の部屋の砲員が1人、ラックから砲弾を取り出し、
// はしごで甲板へ持ち上げ、砲の尾栓まで運んで込める。進みは計算の装填（T.reload）に合わせる（運び手が着くまで次は撃てない）。
// 込めたあとは、はしごで部屋へもどる。絵だけ（S には入れない）。甲板の上なので drawAAPosts のあと（砲の手前）にかく
const SROP={take:.2,back:1.5,brk:.08,stand:.26,
  // 装填の流れ（0〜1 の区切りと動き）。in＝部屋から始める、deck＝前の弾を込めて甲板にいるところから始める
  in:[[.12,'rack'],[.2,'take'],[.34,'lad'],[.58,'up'],[.76,'brk'],[.9,'load']],
  deck:[[.08,'dlad'],[.2,'down'],[.28,'rack'],[.36,'take'],[.46,'lad'],[.64,'up'],[.8,'brk'],[.92,'load']]};
const SROPQ=[];
function srIsOpen(id){return typeof isGunPost==='function'&&isGunPost(S.SH,id)&&!(typeof unitCovered==='function'&&unitCovered(S.SH.D,id))}
// 装填の進み 0〜1（撃っていないときは -1）
function srOpP(T,V){if(!V.shots||!T.g||S.t-V.t0>60)return -1;const rl=T.g.rl||3;return Math.max(0,Math.min(1,1-Math.max(0,T.reload||0)/rl))}
// ラックから取り出したか（それまでは撃った弾の分をラックに残してかく）
function srOpTaken(V,p){const L=V.opDeck?SROP.deck:SROP.in;return p>=L.find(a=>a[1]==='take')[0]-.04}
function srOpenQ(q,k,r,T,V,st,mx,cell,by,lit,kind){const p=srOpP(T,V);if(p<0)return;
  // 撃ったとき：前の弾を込めた運び手がまだ甲板にいれば、そこから下りて次の弾を取りに行く
  if(V.opS!==V.shots){const deck=V.op!=null&&V.dnS===V.opS&&S.t-V.dn<SROP.back;const prev=V.op;V.opS=V.shots;V.opDeck=!!deck;
    const m0=deck&&S.crew.find(q=>q.id===prev&&q.alive&&!q.path.length);V.op=m0?prev:srPick(r.id,1)[0];if(V.op===undefined)V.op=null;if(!m0)V.opDeck=false}
  if(p>=1){if(V.dnS!==V.opS){V.dnS=V.opS;V.dn=S.t}}
  const bk=p>=1?(S.t-V.dn)/SROP.back:-1;if(bk>=1)return;
  if(V.op==null)return;const m=S.crew.find(q=>q.id===V.op);if(!m||!m.alive||m.path.length)return;
  SRHIDE.add(m.id);
  const R=S.SH.byId[r.id],sd=Math.cos(rad(T.brg))<0?-1:1,[rx0,ry0]=cell(Math.min(mx-1,st));
  SROPQ.push({m,p,bk,seg:V.opDeck?SROP.deck:SROP.in,rack:rx0,rackY:ry0,lad:q.x+gpLad(R)*k,mid:q.x+q.w*.5,brk:q.x+(R.w/2+sd*SROP.brk)*k,stand:q.x+(R.w/2+sd*SROP.stand)*k,sd,by:by-3,deck:q.y-1,h:k*.4,L:k*.4*srSz().len,kind,lit})}
function srOpenDraw(){for(const Q of SROPQ){const {m,p,bk,h}=Q,e=t=>t<0?0:t>1?1:t*t*(3-2*t);
  let x,y=Q.by,dir=1,pose='st',sh=null;const wk=()=>['w1','wm','w2','wn'][Math.floor(S.t*7+m.id)%4],cw=()=>Math.floor(S.t*4+m.id)%2?'p1':'p2',cl=()=>Math.floor(S.t*5)%2?'k1':'k2';
  const mv=(a,b,u)=>{x=a+(b-a)*u;dir=b<a?-1:1};
  if(bk>=0){// 込めたあと次を撃たないとき：甲板を歩いてはしごへ → はしごを下りて部屋へもどる
    if(bk<.35){mv(Q.stand,Q.lad,e(bk/.35));y=Q.deck;pose=wk()}else{x=Q.lad;y=Q.deck+(Q.by-Q.deck)*e((bk-.35)/.65);pose=cl()}}
  else{let a=0,step='load',u=1;for(const [b,s] of Q.seg){if(p<b){step=s;u=e((p-a)/(b-a));break}a=b}
    const from={rack:Q.seg===SROP.in?Q.mid:Q.lad};
    switch(step){
      case 'dlad':mv(Q.stand,Q.lad,u);y=Q.deck;pose=wk();break;                                            // 甲板をはしごへ
      case 'down':x=Q.lad;y=Q.deck+(Q.by-Q.deck)*u;pose=cl();break;                                          // はしごを下りる
      case 'rack':mv(from.rack,Q.rack,u);pose=wk();break;                                                     // ラックへ
      case 'take':x=Q.rack;dir=Q.lad>Q.rack?1:-1;pose='p1';sh={x:x+dir*h*.1,y:Q.rackY+(Q.by-h*.43-Q.rackY)*u,a:0};break; // ラックから取り出して持ち上げる
      case 'lad':mv(Q.rack,Q.lad,u);pose=cw();sh={x:x+dir*h*.1,y:Q.by-h*.43,a:0};break;                    // はしごへ
      case 'up':x=Q.lad;y=Q.by+(Q.deck-Q.by)*u;pose=cl();sh={x:x+h*.16,y:y-h*.6,a:-1.3};break;               // 肩にかついで甲板へ上がる
      case 'brk':mv(Q.lad,Q.stand,u);y=Q.deck;pose=cw();sh={x:x+dir*h*.1,y:y-h*.43,a:0};break;              // 砲の尾栓へ
      default:x=Q.stand;y=Q.deck;dir=-Q.sd;pose=u<1?'p1':'st';                                               // 尾栓に込める
        if(u<1){const x0=x+dir*h*.1;sh={x:x0+(Q.brk-x0)*u,y:y-h*.43-h*.08*u,a:0,fade:u}}}}
  const V=S.SH.divs[m.div],col=V?V.col:DATA.crewCol.dc,t=V?V.t:'turret',dim=!Q.lit&&y>Q.deck+1;
  g.save();if(dim)g.globalAlpha=.55;
  if(dir<0&&pose!=='k1'&&pose!=='k2'){g.translate(x,0);g.scale(-1,1);g.translate(-x,0)}
  CADIRT=m.dirt||null;caDraw(x,y,h,caCost(t),col,m.id%3,m.id%2,pose);CADIRT=null;g.restore();
  if(sh){g.save();if(dim)g.globalAlpha=.55;if(sh.fade>.7)g.globalAlpha*=1-(sh.fade-.7)/.3;srShell(sh.x,sh.y,sh.a?Q.L*.8:Q.L,sh.a||(dir<0?Math.PI:0),Q.kind);g.restore()}}}
window.drawAAPosts=(function(f){return function(o){try{f(o)}finally{try{srOpenDraw()}finally{SROPQ.length=0}}}})(window.drawAAPosts);

// 単装砲の部屋のはしご：はしご口の絵（drawLadderArt）を甲板の線から床まで。絵がないときは2本の柱と横木
function srOpenLad(x,y,k,lit){g.save();if(!lit)g.globalAlpha=.6;
  if(!(typeof drawLadderArt==='function'&&drawLadderArt(x,y,k,true))){const top=y-.3*k,bot=y+.97*k,w=.16*k;g.strokeStyle='#8c969f';g.lineWidth=Math.max(1.5,k*.018);
    g.beginPath();g.moveTo(x-w/2,top);g.lineTo(x-w/2,bot);g.moveTo(x+w/2,top);g.lineTo(x+w/2,bot);for(let yy=bot-.1*k;yy>top;yy-=.11*k){g.moveTo(x-w/2,yy);g.lineTo(x+w/2,yy)}g.stroke()}
  g.restore()}
