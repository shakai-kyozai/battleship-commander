// 浸水への対処の絵（先生 2026-12-17）。計算は rules_sim.js の plugSt・patchAdd・plugBlow（穴を3段でふさぐ）と bhList・bhStep・bhNeed・shoreAdd（隔壁のつっかい棒）、数は DATA.plug・DATA.bh
// ・穴：①木の栓（茶色の円すい）②板と当て物（板・くさび・支え）③鋼板の溶接（灰色の板と溶接のあと）。穴の上に「穴ふさぎ ①②③」の札と進み具合
// ・隔壁：水圧の計（境目の縦の帯。緑→黄→赤）、たわみのひび、つっかい棒（乾いた側の斜めの木）、破れた所（ぎざぎざの口）
// ・浸水口（先生 2026-12-17「どこに穴が開いたのか、どこから浸水しているのかが分かりづらい」）：船体の穴の口（暗い裂け目・流れこむ水の筋）と、
//   脈打つ輪（fl2Beacon）。穴は船底の床のふち・舷側のふち（rules_sim.js の holeAt・holeXY）にかき、栓・板・溶接の板もそこだけ（奥の壁の階段・装置の上にはかかない）。
//   「浸水口 毎分約○トン」・穴ふさぎの段の札は、マウスを合わせるか自分の士官が近いときだけ（fl2Show、先生の決定）。外板のすき間からの浸水は区画の下に点線と札。扉を流れる水には向きの矢印（fl2Flows）。
//   士官を追うカメラで浸水口が画面の外にあるときは、画面のふちに矢印と区画の名前（fl2Edge）
// drawShip を包み、船の傾きの外でかくので位置は rotPt で直す。見た目だけ
// ton＝流れの量 1（100で1マス）を何トンとして見せるか（1マス＝cellM の立方 × 海水 1.025）、edge＝画面のふちの矢印の数
const FL2={minK:6,edge:3,near:2.5,ton:()=>Math.pow(DATA.flood.cellM,3)*1.025/100};
// 浸水口の一覧：{r,R,c,d,q（流れ／秒）,kind}
function fl2Leaks(){const L=[];for(const r of S.SH.rooms){const R=S.rooms[r.id];
  if(R.leak&&R.hole){const [c,d]=holeXY(R.hole);L.push({r,R,c,d,s:R.hole.s||'b',q:R.leakQ||0,kind:'hole'})}
  else if((R.seep||0)>.3&&r.sea.length){const cs=r.sea.slice().sort((a,b)=>b[1]-a[1]),cc=cs[0];L.push({r,R,c:cc[0]+.5,d:cc[1]+.85,q:R.seep,kind:'seep'})}}
  return L.sort((a,b)=>b.q-a.q)}
// 外板にそった向きの座標をはじめる（g.save 済み。終わったら g.restore）：船底は x＝船の長さの向き、舷側は 90度まわす。どちらも内側が −y
function fl2Frame(o,x,y,s){g.save();g.translate(x,y);g.rotate((shipRot(o).a||0)+(s==='l'?Math.PI/2:s==='r'?-Math.PI/2:0))}
// 札を出すか：マウスを合わせている（px 以内）か、自分の士官が近い（near マス以内・同じ段か1つちがい）とき（先生 2026-12-17「札はいらない。カーソルを合わせるか近づくと出す」）
function fl2Show(x,y,c,d,px){if(typeof HOV!=='undefined'&&HOV.x>=0&&Math.hypot(HOV.x-x,HOV.y-y)<=px)return true;const p=S.pc&&typeof role!=='undefined'&&S.pc[role];
  return !!(p&&p.alive&&!p.out&&Math.abs(p.c+.5-c)<=FL2.near&&Math.abs(p.d+.5-d)<=1.2)}
function fl2Beacon(o,P,k,fs,pill){const t=performance.now()/1000,u=Math.max(16,Math.min(k,110));
  for(const L of fl2Leaks()){const [x,y]=P(L.c,L.d),q=L.q,ph=(t*1.3+L.c*.17)%1;
    if(L.kind==='hole'){// 裂け目：外板（船底の床のふち・舷側のふち）の上の暗い口。fl2Frame で外板にそった向きにする（内側＝−y）
      fl2Frame(o,x,y,L.s);const rw=u*.2,rh=u*.07;g.fillStyle='#04080c';g.strokeStyle='#b7c2c9';g.lineWidth=Math.max(1.5,u*.018);g.beginPath();for(let i=0;i<14;i++){const a=i/14*6.283,m=(i%2?.6:1)*(1+.15*Math.sin(i*2.7+L.c));g.lineTo(Math.cos(a)*rw*m,Math.sin(a)*rh*m)}g.closePath();g.fill();g.stroke();
      if(q>0){g.fillStyle='rgba(70,150,210,.6)';g.beginPath();g.ellipse(0,0,rw*.45,rh*.45,0,0,7);g.fill();// 口の向こうの海
        g.strokeStyle='rgba(190,235,255,.9)';g.lineCap='round';const n=6,Lq=u*(.25+.25*Math.min(1,q/3));for(let i=0;i<n;i++){const a=-Math.PI/2+(i-(n-1)/2)*.32,f=(t*2.2+i/n)%1,r0=rh+f*u*.02,r1=r0+Lq*f;g.globalAlpha=1-f;g.lineWidth=Math.max(1.5,u*.02);g.beginPath();g.moveTo(Math.cos(a)*r0+(i-(n-1)/2)*rw*.2,Math.sin(a)*r0);g.lineTo(Math.cos(a)*r1+(i-(n-1)/2)*rw*.2,Math.sin(a)*r1);g.stroke()}g.globalAlpha=1}
      g.restore()}
    else{// 外板のすき間：区画の下の点線（しみ出す水）
      const [x0,y0]=P(L.r.c+.1,L.d),[x1,y1]=P(L.r.c+L.r.w-.1,L.d);g.strokeStyle='rgba(120,200,255,.85)';g.lineWidth=Math.max(2,u*.025);g.setLineDash([u*.05,u*.06]);g.lineDashOffset=-t*u*.2;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.setLineDash([]);g.lineDashOffset=0}
    // 脈打つ輪
    if(q>0){g.strokeStyle=Math.floor(t*2)%2?'rgba(255,82,82,'+(1-ph)+')':'rgba(79,195,247,'+(1-ph)+')';g.lineWidth=Math.max(3,u*.035);g.beginPath();g.arc(x,y,Math.max(14,u*.22)+Math.max(18,u*.35)*ph,0,7);g.stroke();g.strokeStyle='rgba(255,82,82,.9)';g.lineWidth=Math.max(2,u*.02);g.beginPath();g.arc(x,y,Math.max(10,u*.2),0,7);g.stroke()}
    if(!fl2Show(x,y,L.c,L.d,Math.max(30,u*.5)))continue;const tn=Math.max(1,Math.round(q*60*FL2.ton()));const sm=false;pill(x,y-u*(L.kind==='hole'?(sm?.9:.78):.3),L.kind==='hole'?(q>0?(sm?'浸水口':'浸水口 毎分約'+tn+'トン'):(sm?'穴':'穴（水面より上）')):(sm?'すき間':'外板のすき間から浸水'),q>0?'rgba(10,50,80,.92)':'rgba(30,36,42,.85)',q>0?'#bfeaff':'#cfd8dc')}}
// 扉を流れる水の向きの矢印
function fl2Flows(o,P,k){if(!S.wflow)return;const t=performance.now()/1000,u=Math.max(12,Math.min(k,90));g.fillStyle='rgba(200,240,255,.95)';g.strokeStyle='rgba(10,60,90,.9)';g.lineWidth=1.5;
  for(const f of S.wflow){if(f.k!=='h'||f.rate<.4)continue;const [x,y]=P(f.c,f.d+.62),dir=f.dir,a=shipRot(o).a||0;for(let i=0;i<2;i++){const s=u*.09,off=((t*1.2+i*.5)%1-.5)*u*.5*dir;g.save();g.translate(x+off*Math.cos(a),y+off*Math.sin(a));g.rotate(a);g.scale(dir,1);g.beginPath();g.moveTo(s,0);g.lineTo(-s*.6,-s*.8);g.lineTo(-s*.15,0);g.lineTo(-s*.6,s*.8);g.closePath();g.fill();g.stroke();g.restore()}}}
// 画面の外の浸水口：ふちに矢印と区画の名前
function fl2Edge(o,P,box){const L=fl2Leaks().filter(L=>L.q>0).slice(0,FL2.edge);if(!L.length)return;const m=40,mb=96,mt=70,cx=box.x+box.w/2,cy=box.y+box.h/2,t=performance.now()/1000;let n=0;
  for(const q of L){const [x,y]=P(q.c,q.d);if(x>=box.x+m&&x<=box.x+box.w-m&&y>=box.y+mt&&y<=box.y+box.h-mb)continue;const dx=x-cx,dy=y-cy,sc=Math.min((box.w/2-m)/Math.max(1,Math.abs(dx)),(dy>0?box.h/2-mb:box.h/2-mt)/Math.max(1,Math.abs(dy))),ex=cx+dx*sc,ey=cy+dy*sc,a=Math.atan2(dy,dx);
    g.save();g.translate(ex,ey);g.rotate(a);const s=18+3*Math.sin(t*6);g.fillStyle='#4fc3f7';g.strokeStyle='#08304a';g.lineWidth=3;g.beginPath();g.moveTo(s,0);g.lineTo(-s*.7,-s*.75);g.lineTo(-s*.3,0);g.lineTo(-s*.7,s*.75);g.closePath();g.stroke();g.fill();g.restore();
    const tx='浸水口：'+q.r.n;g.font='bold 14px '+FONT;const w=g.measureText(tx).width+14,lx=Math.max(box.x+w/2+4,Math.min(box.x+box.w-w/2-4,ex-Math.cos(a)*(w/2+26))),ly=Math.max(box.y+mt,Math.min(box.y+box.h-mb,ey-Math.sin(a)*30))+(n++)*26;
    g.fillStyle='rgba(8,48,74,.92)';g.fillRect(lx-w/2,ly-11,w,22);g.fillStyle='#d9f4ff';g.textAlign='center';g.fillText(tx,lx,ly+5)}g.textAlign='left'}
function fl2Draw(o,box){const k=o.cs;if(!k||k<FL2.minK)return;const SH=S.SH,P=(c,d)=>rotPt(o,o.x+c*k,o.y+d*k),t=S.t;g.save();g.lineCap='round';
  const ln=(a,b,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()};
  const poly=(pts,fill,st,w)=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(st){g.strokeStyle=st;g.lineWidth=w||1;g.stroke()}};
  const fs=Math.round(Math.max(10,Math.min(15,k*.075)));
  const pill=(x,y,tx,bg,fg)=>{g.font='bold '+fs+'px '+FONT;const w=g.measureText(tx).width+fs*.9;g.fillStyle=bg;g.beginPath();g.roundRect?g.roundRect(x-w/2,y-fs*.85,w,fs*1.5,5):g.rect(x-w/2,y-fs*.85,w,fs*1.5);g.fill();g.fillStyle=fg;g.textAlign='center';g.fillText(tx,x,y+fs*.35)};
  fl2Flows(o,P,k);fl2Beacon(o,P,k,fs,pill);fl2Drain(o,P,k,fs,pill,ln);
  // 穴ふさぎ
  for(const r of SH.rooms){const R=S.rooms[r.id];
    if(R.weld&&!(R.leak&&R.hole&&R.hole.c===R.weld.c&&R.hole.d===R.weld.d)){const u=Math.min(k,110),[wc,wd]=holeXY(R.weld),[hx,hy]=P(wc,wd),hot=Math.max(0,1-(t-R.weld.t)/8);fl2Frame(o,hx,hy,R.weld.s);
      g.fillStyle='#6f7b84';g.fillRect(-u*.27,-u*.07,u*.54,u*.07);g.strokeStyle=hot>0?'rgba(255,'+Math.round(120+100*(1-hot))+',40,'+(.4+.6*hot)+')':'#4a545b';g.lineWidth=Math.max(1.5,u*.022);g.strokeRect(-u*.27,-u*.07,u*.54,u*.07);
      g.fillStyle='#3a4248';for(const x of [-.21,-.07,.07,.21]){g.beginPath();g.arc(x*u,-u*.035,Math.max(1.2,u*.012),0,7);g.fill()}g.restore()}
    if(!R.leak||!R.hole)continue;const st=plugSt(R),h=R.hole,[c,d]=holeXY(h),w=(R.patch||0)/DATA.crew.patch;
    // ①木の栓：口にさしこんだ円すい（内側へ頭が出る）②板と当て物：外板にそわせた板とくさび。どちらも外板のふちだけにかき、奥の壁（階段・装置の上）にはかかない
    if(st>=1){const u=Math.min(k,110),[hx,hy]=P(c,d);fl2Frame(o,hx,hy,h.s);
      for(let i=0;i<3;i++){const x=(i-1)*u*.12;g.fillStyle='#8d5a2b';g.beginPath();g.moveTo(x-u*.045,-u*.005);g.lineTo(x+u*.045,-u*.005);g.lineTo(x+u*.02,u*.05);g.lineTo(x-u*.02,u*.05);g.closePath();g.fill();g.fillStyle='#c48a4f';g.beginPath();g.ellipse(x,-u*.005,u*.045,u*.018,0,0,7);g.fill()}
      if(st>=2){g.fillStyle='#a4703c';g.strokeStyle='#5b3a1a';g.lineWidth=Math.max(1,u*.012);g.fillRect(-u*.3,-u*.09,u*.6,u*.07);g.strokeRect(-u*.3,-u*.09,u*.6,u*.07);
        g.fillStyle='#7a4f25';for(const x of [-.24,.24]){g.beginPath();g.moveTo(x*u-u*.05,-u*.09);g.lineTo(x*u+u*.05,-u*.09);g.lineTo(x*u,-u*.16);g.closePath();g.fill()}}
      g.restore()}
    if((w>0||st>0)&&fl2Show(...P(c,d),c,d,Math.max(30,Math.min(k,110)*.5))){const u=Math.min(k,110),[x0,y1]=P(c,d),y0=y1-u*.45;pill(x0,y0,'穴 '+(st?'①②'.slice(0,st)+' '+DATA.plug.n[st]:'作業中'),'rgba(20,28,36,.85)',st===2?'#ffe082':'#cfe8ff');
      const bw=Math.min(k*.6,96),bx=x0-bw/2,by=y0+fs*.8;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(bx,by,bw,Math.max(3,k*.03));g.fillStyle=st===2?'#ffca28':'#4fc3f7';g.fillRect(bx,by,bw*Math.min(1,w),Math.max(3,k*.03));g.fillStyle='#fff';for(const a of DATA.plug.at)g.fillRect(bx+bw*a-1,by-1,2,Math.max(3,k*.03)+2)}}
  // 隔壁
  if(S.bh)for(const q of bhList(S)){const B=S.bh[q.key];if(!B)continue;if(!(B.f>.45||B.sd||B.br||B.s>0))continue;const X=q.X,top=q.d0,bot=q.d1+1;
    if(B.br){const pts=[];for(let i=0;i<=8;i++){const y=top+.1+(bot-top-.15)*i/8;pts.push(P(X+(i%2?.12:-.1),y))}for(let i=8;i>=0;i--){const y=top+.1+(bot-top-.15)*i/8;pts.push(P(X+(i%2?-.04:.16)*-1,y))}poly(pts,'rgba(10,14,18,.75)','#3a2a20',Math.max(1,k*.015));
      const [lx,ly]=P(X,(top+bot)/2-.15);pill(lx,ly,'隔壁が破れた','rgba(120,20,20,.9)','#ffe0e0');continue}
    const f=Math.min(1.4,B.f||0),col=f>=1?(Math.floor(t*4)%2?'#ff3d3d':'#ff8a65'):f>=DATA.bh.warn?'#ffca28':'#66bb6a';
    // 水圧の計：境目にそった帯（下から、たえる深さに対する割合まで）
    const gx=X+(B.dry===q.b?1:-1)*.1,a=P(gx,bot-.05),b=P(gx,bot-.05-(bot-top-.1)*Math.min(1,f));ln(P(gx,bot-.05),P(gx,top+.05),Math.max(4,k*.06),'rgba(0,0,0,.55)');ln(a,b,Math.max(3,k*.04),col);{const m=P(gx,bot-.05-(bot-top-.1)/1.4);g.fillStyle='#fff';g.beginPath();g.arc(m[0],m[1],Math.max(2,k*.025),0,7);g.fill()}
    // ひび（ゆがみ s に合わせて増える）
    if(B.s>0){const n=1+Math.floor(B.s/20);g.strokeStyle='rgba(255,80,60,'+(.5+.5*B.s/100)+')';g.lineWidth=Math.max(1,k*.012);for(let i=0;i<n;i++){const y0=top+.2+((i*.37)%1)*(bot-top-.4);g.beginPath();let q0=P(X,y0);g.moveTo(q0[0],q0[1]);for(let j=1;j<=3;j++){const qq=P(X+(j%2?.07:-.06)*(i%2?1:-1),y0+j*.07);g.lineTo(qq[0],qq[1])}g.stroke()}}
    // つっかい棒（乾いた側に斜めの木2本と床の当て木）
    const side=B.dry===q.b?1:-1;if(B.sd||B.sh>0){const fr=B.sd?1:Math.min(1,B.sh/DATA.bh.work),Lw=Math.max(2,k*.05);
      for(const yy of [top+(bot-top)*.3,top+(bot-top)*.68]){const s0=P(X+side*.04,yy),s1=P(X+side*(.04+.7*fr),Math.min(bot-.04,yy+.75*fr));ln(s0,s1,Lw,'#8a5a2b');ln(s0,s1,Lw*.35,'#c08a52')}
      if(B.sd)ln(P(X+side*.02,top+.12),P(X+side*.02,bot-.04),Math.max(2,k*.04),'#7a4f25')}
    if(f>=DATA.bh.warn||B.s>0){const [lx,ly]=P(X+side*.05,(top+bot)/2-.15);pill(lx,ly,(B.sd?'つっかい棒 ':'')+'水圧 '+Math.round(f*100)+'%',f>=1?'rgba(140,20,20,.9)':'rgba(20,28,36,.85)',f>=1?'#ffe0e0':'#ffe082')}}
  // 飛ぶ隔壁の板・水密扉（bhDebStep）：回りながら飛び、うしろに水しぶき
  if(S.bhDeb)for(const b of S.bhDeb){const age=S.t-b.t0,D=DATA.bh.deb;if(age<0)continue;const fade=Math.max(0,Math.min(1,(D.life+1.5-age)/1)),u=Math.min(k,110),hgt=Math.min(b.d1-b.d0+1,1)*.78,my=b.d1+1-hgt/2-.04,[x,y]=P(b.x,my),spin=b.stop?(b.dir*Math.PI/2*.92):b.dir*age*9;
    g.globalAlpha=fade;// しぶき
    if(!b.stop){const [sx,sy]=P(b.x-b.dir*.35,my);g.fillStyle='rgba(220,245,255,.8)';for(let i=0;i<10;i++){const f=(i*.37+age*3)%1;g.beginPath();g.arc(sx-b.dir*f*u*.5,sy+(Math.sin(i*2.1)*.5)*u*.3*f,Math.max(1.5,u*.03*(1-f)),0,7);g.fill()}}
    // 水密扉は先生の3D（HATCHFLY＝縦の軸で回る連番）を、回りながら飛ばす。止まったら壁に立てかけた横向きのこま
    const HI=b.door&&fl2Hatch();if(HI){const H=HATCHFLY,fr=b.stop?(b.dir>0?6:18):Math.floor(age*22*(b.dir>0?1:-1)%H.n+H.n)%H.n,D=hgt*k/H.h;
      g.save();g.translate(x,y);g.rotate((shipRot(o).a||0)+(b.stop?b.dir*.12:spin*.35));g.drawImage(HI,(fr%H.cols)*H.px,Math.floor(fr/H.cols)*H.px,H.px,H.px,-D/2,-D/2,D,D);g.restore();g.globalAlpha=1;continue}
    g.save();g.translate(x,y);g.rotate((shipRot(o).a||0)+spin);const w=u*.08,h=hgt*k;g.fillStyle=b.door?'#5d6b74':'#76828a';g.strokeStyle='#2b3338';g.lineWidth=Math.max(1,u*.012);g.fillRect(-w/2,-h/2,w,h);g.strokeRect(-w/2,-h/2,w,h);
    if(b.door){g.fillStyle='#c9a227';g.beginPath();g.arc(0,0,Math.max(2,w*.45),0,7);g.fill()}g.restore();g.globalAlpha=1}
  if(box&&typeof roleBox==='function'&&box===roleBox()&&typeof pcLocked==='function'&&pcLocked())fl2Edge(o,P,box);
  g.restore();g.textAlign='left'}
// 排水（先生 12/17）：ポンプ室から最上甲板の排水口へ上がる管（くみ上げている間は青い流れ）、排水口から船の外へ落ちる水、
// 水をすい上げている区画の床のすいこみ口。排水口が海面より下なら赤い×。くむ水がないときは管ごとかかない。札はマウスを合わせるか士官が近いときだけ
function fl2Drain(o,P,k,fs,pill,ln){if(!S.pumpOut)return;const SH=S.SH,u=Math.min(k,110),t=S.t;
  for(const r of SH.rooms){const R=S.rooms[r.id];if(!(R.pumpQ>.05)||k<14||r.t==='pump')continue;const [x,y]=P(r.c+r.w/2,r.d+r.h-.05),rr=u*.07;
    g.fillStyle='#1d262d';g.beginPath();g.ellipse(x,y,rr*1.4,rr*.45,0,0,7);g.fill();
    g.strokeStyle='rgba(170,225,255,.85)';g.lineWidth=Math.max(1,u*.012);for(let i=0;i<3;i++){const a=t*4+i*2.1,s=rr*(1.1+.5*((t*1.5+i/3)%1));g.beginPath();g.ellipse(x,y-rr*.3,s*1.4,s*.45,0,a,a+1.6);g.stroke()}}
  for(const id in S.pumpOut){const Q=S.pumpOut[id],r=SH.byId[id];if(!r||Q.x===undefined)continue;
    const on=Q.q>.02,need=typeof pumpRooms==='function'&&pumpRooms(S).length>0;
    // くむ水がないときは管も札もかかない（先生 2026-12-19「ポンプ室から排水ポンプが出っぱなし」）。くんでいる・ホース待ち・排水口が海面の下のときだけ
    if(!on&&!need)continue;
    const dk=Q.y+DATA.drain.out,X0=Q.x0===undefined?Q.x:Q.x0,pts=[P(X0,r.d+.3),P(X0,dk+.12),P(Q.x,dk+.12),P(Q.x,Q.y)];
    // 管：ポンプ室から上へ、甲板の下を横へ、甲板の上の口まで
    const pl=(w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke()};
    g.lineJoin='round';pl(Math.max(3,u*.05),'#2a333a');pl(Math.max(1.5,u*.028),on?'#4f6f86':'#5c656c');
    if(on){g.save();g.setLineDash([u*.06,u*.08]);g.lineDashOffset=-t*u*.9;pl(Math.max(1.2,u*.02),'rgba(140,215,255,.95)');g.restore()}
    // 甲板の上の口（曲がった管の先）
    const [ox,oy]=P(Q.x,Q.y),dir=Q.x>=X0?1:-1;g.fillStyle='#2a333a';g.beginPath();g.arc(ox,oy,u*.04,0,7);g.fill();g.fillStyle='#11171b';g.beginPath();g.arc(ox+dir*u*.02,oy,u*.022,0,7);g.fill();
    if(Q.sub){g.strokeStyle='#ff4a3a';g.lineWidth=Math.max(2,u*.025);const e=u*.06;g.beginPath();g.moveTo(ox-e,oy-e);g.lineTo(ox+e,oy+e);g.moveTo(ox+e,oy-e);g.lineTo(ox-e,oy+e);g.stroke()}
    else if(on){const I=Math.min(1,.35+Q.q/6),L=u*(.55+.35*I),hgt=u*.22;// 口から弧をえがいてふき出し、船の外へ（手前へ）落ちていく水
      g.save();g.lineCap='round';for(let j=0;j<3;j++){g.strokeStyle=j?'rgba(225,245,255,'+(.55-j*.15)+')':'rgba(120,190,230,.75)';g.lineWidth=Math.max(1.5,u*(.05-j*.013))*(.7+.5*I);g.beginPath();
        for(let i=0;i<=12;i++){const f=i/12,x=ox+dir*f*L,y=oy-hgt*4*f*(1-f)+f*f*u*.25+Math.sin(t*9+f*6+j)*u*.008;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
      g.fillStyle='rgba(215,240,255,.85)';for(let i=0;i<10;i++){const f=(t*1.3+i/10)%1,x=ox+dir*(.55+f*.6)*L,y=oy+f*f*u*.6+Math.sin(i*3.1)*u*.05;g.globalAlpha=(1-f)*.85;g.beginPath();g.arc(x,y,Math.max(1,u*.018*(1-f*.5)),0,7);g.fill()}g.restore()}
    if(fl2Show(ox,oy,Q.x,Q.y,u*.6)||fl2Show(pts[0][0],pts[0][1],X0,r.d+.5,u*.5)){const tx=Q.sub?'排水口が海面の下：水を捨てられません':on?'排水中 毎分約'+Math.max(1,Math.round(Q.q*60*FL2.ton()))+'トン':'排水ポンプ：排水係がホースを運ぶのを待っています';
      pill(ox,oy-u*.2,tx,Q.sub?'rgba(140,20,20,.9)':'rgba(20,40,60,.88)',Q.sub?'#ffe0e0':'#bfe8ff')}}}
function fl2Hatch(){if(typeof HATCHFLY==='undefined')return null;if(!fl2Hatch.im){fl2Hatch.im=new Image();fl2Hatch.im.src=HATCHFLY.src}return fl2Hatch.im.complete&&fl2Hatch.im.naturalWidth?fl2Hatch.im:null}
{const _d=drawShip;drawShip=function(box,mode){const o=_d(box,mode);try{if(o&&S&&S.SH&&!S.sink&&typeof plugSt==='function')fl2Draw(o,box)}catch(e){console.error('fl2Draw '+e.message)}return o}}
