// 浸水への対処の絵（先生 2026-12-17）。計算は rules_sim.js の plugSt・patchAdd・plugBlow（穴を3段でふさぐ）と bhList・bhStep・bhNeed・shoreAdd（隔壁のつっかい棒）、数は DATA.plug・DATA.bh
// ・穴：①木の栓（茶色の円すい）②板と当て物（板・くさび・支え）③鋼板の溶接（灰色の板と溶接のあと）。穴の上に「穴ふさぎ ①②③」の札と進み具合
// ・隔壁：水圧の計（境目の縦の帯。緑→黄→赤）、たわみのひび、つっかい棒（乾いた側の斜めの木）、破れた所（ぎざぎざの口）
// drawShip を包み、船の傾きの外でかくので位置は rotPt で直す。見た目だけ
const FL2={minK:14};
function fl2Draw(o){const k=o.cs;if(!k||k<FL2.minK)return;const SH=S.SH,P=(c,d)=>rotPt(o,o.x+c*k,o.y+d*k),t=S.t;g.save();g.lineCap='round';
  const ln=(a,b,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()};
  const poly=(pts,fill,st,w)=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(st){g.strokeStyle=st;g.lineWidth=w||1;g.stroke()}};
  const fs=Math.round(Math.max(10,Math.min(15,k*.075)));
  const pill=(x,y,tx,bg,fg)=>{g.font='bold '+fs+'px '+FONT;const w=g.measureText(tx).width+fs*.9;g.fillStyle=bg;g.beginPath();g.roundRect?g.roundRect(x-w/2,y-fs*.85,w,fs*1.5,5):g.rect(x-w/2,y-fs*.85,w,fs*1.5);g.fill();g.fillStyle=fg;g.textAlign='center';g.fillText(tx,x,y+fs*.35)};
  // 穴ふさぎ
  for(const r of SH.rooms){const R=S.rooms[r.id];
    if(R.weld&&!(R.leak&&R.hole&&R.hole.c===R.weld.c&&R.hole.d===R.weld.d)){const u=Math.min(k,110),[hx,hy]=P(R.weld.c+.5,R.weld.d+.78),hot=Math.max(0,1-(t-R.weld.t)/8);g.save();g.translate(hx,hy);g.rotate(shipRot(o).a||0);
      g.fillStyle='#6f7b84';g.fillRect(-u*.26,-u*.2,u*.52,u*.4);g.strokeStyle=hot>0?'rgba(255,'+Math.round(120+100*(1-hot))+',40,'+(.4+.6*hot)+')':'#4a545b';g.lineWidth=Math.max(1.5,u*.022);g.strokeRect(-u*.26,-u*.2,u*.52,u*.4);
      g.fillStyle='#3a4248';for(const [x,y] of [[-.19,-.13],[.19,-.13],[.19,.13],[-.19,.13]]){g.beginPath();g.arc(x*u,y*u,Math.max(1.2,u*.014),0,7);g.fill()}g.restore()}
    if(!R.leak||!R.hole)continue;const st=plugSt(R),h=R.hole,c=h.c+.5,d=h.d+.78,w=(R.patch||0)/DATA.crew.patch;
    if(st>=1){const u=Math.min(k,110),[hx,hy]=P(c,d),fl=Math.max(0,Math.min(u*.3,(r.d+r.h-d)*k));g.save();g.translate(hx,hy);g.rotate(shipRot(o).a||0);// u＝絵の大きさの単位（近づいても大きくなりすぎない）
      for(let i=0;i<3;i++){const x=(i-1)*u*.13,y=(i%2?.06:-.04)*u,rr=u*.055;g.fillStyle='#8d5a2b';g.beginPath();g.arc(x,y,rr,0,7);g.fill();g.fillStyle='#c48a4f';g.beginPath();g.arc(x,y,rr*.55,0,7);g.fill()}
      if(st>=2){g.fillStyle='#a4703c';g.strokeStyle='#5b3a1a';g.lineWidth=Math.max(1,u*.012);g.fillRect(-u*.32,-u*.16,u*.64,u*.24);g.strokeRect(-u*.32,-u*.16,u*.64,u*.24);g.fillStyle='rgba(70,40,15,.55)';g.fillRect(-u*.3,-u*.05,u*.6,Math.max(1,u*.01));
        g.strokeStyle='#7a4f25';g.lineWidth=Math.max(2,u*.035);g.beginPath();g.moveTo(u*.18,-u*.1);g.lineTo(u*.42,fl);g.moveTo(-u*.18,-u*.1);g.lineTo(-u*.42,fl);g.stroke()}
      g.restore()}
    if(w>0||st>0){const u=Math.min(k,110),[x0,y1]=P(c,d),y0=y1-u*.45;pill(x0,y0,'穴 '+(st?'①②'.slice(0,st)+' '+DATA.plug.n[st]:'作業中'),'rgba(20,28,36,.85)',st===2?'#ffe082':'#cfe8ff');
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
  g.restore();g.textAlign='left'}
{const _d=drawShip;drawShip=function(box,mode){const o=_d(box,mode);try{if(o&&S&&S.SH&&!S.sink&&typeof plugSt==='function')fl2Draw(o)}catch(e){console.error('fl2Draw '+e.message)}return o}}
