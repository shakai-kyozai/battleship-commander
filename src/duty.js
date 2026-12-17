// ===== 役ごとの小さなゲーム（先生 2026-12-15「操艦の弾よけのように、機関と整備にも、うまくやると船に良いことが起きるものを」） =====
// 機関＝ボイラーの圧力（計器盤の右上）：燃料の弁・給水の弁のハンドルを回し、圧力の針と水位を緑の帯に保つと、出力が上がる。
// 整備＝被害の見張り盤（全体図の左）：新しい火災・穴の知らせが出ている間に応急班を送ると、その区画の被害の広がりをおさえる。
// ここは見た目と操作だけ。計算は rules_sim.js の boilerStep・watchStep、数は DATA.boiler・DATA.watch。
const DUTY={bw:376,bx:886,by:14,wx:10,wy:172,ww:252,ok:0,miss:0,flash:0,missT:0};
// 操作：bv:f:±1（燃料の弁）・bv:w:±1（給水の弁）・bauto（水兵にまかせる）・wgo:区画（知らせの区画へ応急班を送る）
{const _pa=panelAct;panelAct=function(a){if(typeof a==='string'&&(a.startsWith('bv:')||a==='bauto'||a.startsWith('wgo:'))){if(!S||S.over||auto[role])return;
    if(S.pc&&!atStation(S,role)){if(typeof pcWarn==='function')pcWarn();return}const q=a.split(':');
    if(q[0]==='bv'){const b=boilerOf(S);act.bvalve(S,q[1],(q[1]==='f'?b.fv:b.wv)+ +q[2])}else if(q[0]==='bauto')act.bauto(S);else act.watchGo(S,a.slice(4));return}
  return _pa.apply(this,arguments)}}
function dutyHi(a){return (window.TUTHIL||[]).includes(a)&&Math.floor(performance.now()/500)%2}
// ----- 機関：ボイラーの圧力 -----
function dutyBoilerMsg(b){const B=DATA.boiler;
  if(!S.SH.engines.some(id=>roomOk(S,id)))return['#ff8a7a','機関室が止まっていて、蒸気を作れません。'];
  if(!b.man)return['#c9d6d0','水兵にまかせています。弁を回すと、自分で調整します。'];
  if(b.p>B.red)return[Math.floor(performance.now()/250)%2?'#ff8a7a':'#ffd27a','危険！ 圧力が高すぎます。燃料の弁をしめてください（◀）。'];
  if(b.p>B.green[1])return['#ffd27a','圧力が高い：燃料の弁をしめます（◀）。'];
  if(b.p<B.green[0])return['#ffd27a','圧力が低い：燃料の弁をひらきます（▶）。'];
  if(b.w<B.water[0])return['#ffd27a','水位が低い：給水の弁をひらきます（▶）。'];
  if(b.w>B.water[1])return['#ffd27a','水位が高い：給水の弁をしめます（◀）。'];
  return['#9fe0b0','良い蒸気です。このまま保つと、出力が上がります。']}
function dutyBoiler(){if(typeof mkTick==='function')mkTick();const B=DATA.boiler,b=boilerOf(S),sh=S.ship,X=DUTY.bx,Y=DUTY.by,W=DUTY.bw,H=158;
  g.fillStyle='rgba(6,10,9,.38)';rrect(X,Y,W,H,8);g.fill();g.strokeStyle='rgba(214,180,100,.5)';g.lineWidth=1;rrect(X+.5,Y+.5,W-1,H-1,8);g.stroke();
  // 圧力計（緑の帯＝良い蒸気、赤＝危険）
  {const y0=BRASS.yel;BRASS.yel='#3fae5a';brGauge(X+62,Y+78,54,{key:'bp'+B.green+B.red,a0:-130,a1:130,min:0,max:100,major:20,minor:5,yel:[B.green],red:[[B.red,100]],title:'圧力'},b.p,{read:String(Math.round(b.p)),warn:b.p>B.red,rc:b.p>B.red?'#ff8a7a':boilerIn(S)?'#9fe0b0':'#ffe9a8'});BRASS.yel=y0}
  // 水位計（たてのガラス管）
  {const x=X+124,y=Y+30,w=20,h=106,f=Math.max(0,Math.min(1,b.w/100)),ok=b.w>=B.water[0]&&b.w<=B.water[1];kText(x-2,Y+20,'水位',ok?'#9fe0b0':'#ffd27a',12,true);
    const gr=g.createLinearGradient(x-4,0,x+w+4,0);gr.addColorStop(0,BRASS.dk);gr.addColorStop(.5,BRASS.hi);gr.addColorStop(1,BRASS.dk);g.fillStyle=gr;g.fillRect(x-4,y-5,w+8,h+10);
    g.fillStyle='#0d1114';g.fillRect(x,y,w,h);const wy=y+h*(1-f)+Math.sin(performance.now()/260)*1.2;g.fillStyle=ok?'#3fa9de':'#d9a13a';g.fillRect(x,wy,w,y+h-wy);g.fillStyle='rgba(255,255,255,.45)';g.fillRect(x,wy,w,2);
    g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x+3,y,4,h);
    // 緑の帯の印
    const y1=y+h*(1-B.water[1]/100),y2=y+h*(1-B.water[0]/100);g.fillStyle='#3fae5a';g.fillRect(x+w+6,y1,5,y2-y1);g.strokeStyle='rgba(240,225,180,.6)';g.lineWidth=1;for(let i=0;i<=10;i++){const yy=y+h*i/10+.5;g.beginPath();g.moveTo(x-9,yy);g.lineTo(x-(i%5?5:2),yy);g.stroke()}}
  // 2つの弁のハンドル（左半分＝しめる、右半分＝ひらく）
  [['f','燃料の弁',b.fv,X+198],['w','給水の弁',b.wv,X+272]].forEach(([k,n,v,x])=>{const y=Y+72,r=24;kText(x-26,Y+20,n,'#f2c14e',12,true);
    mkHandWheel(x,y,r,v*.63,'bv'+k,'bv:'+k+':-1','bv:'+k+':1');
    g.font='bold 15px '+FONT;g.textAlign='center';g.fillStyle='rgba(255,243,196,.9)';g.fillText('◀',x-r-8,y+6);g.fillText('▶',x+r+8,y+6);g.textAlign='left';
    mkRead(x-24,Y+112,48,v+' / 10',b.man?'#ffd27a':'#9fb2aa');
    for(const d of [-1,1])if(dutyHi('bv:'+k+':'+d)){g.strokeStyle='#ffd27a';g.lineWidth=3;g.strokeRect(d<0?x-r*1.2-2:x,y-r*1.2-2,r*1.2+2,r*2.4+4)}});
  // 出力のボーナス
  {const x=X+312,pc=Math.round((boilerK(S)-1)*100);kText(x,Y+20,'出力',pc>0?'#9fe0b0':'#c9d6d0',12,true);mkRead(x,Y+28,56,(pc>0?'＋':'±')+pc+'%',pc>0?'#9fe0b0':'#c9d6d0');
    kBar(x,Y+56,56,8,b.q,'#3fae5a');kText(x,Y+78,'良い蒸気',"#9fb2aa",10);
    if(b.man)kBtn(x-2,Y+94,60,34,'まかせる','bauto',{fs:11});else{kText(x,Y+106,'水兵が',"#9fb2aa",11);kText(x,Y+120,'調整中',"#9fb2aa",11)}}
  engSwitches(X+W+8,Y,Math.max(80,CW-16-(X+W+8)),H);
  const m=dutyBoilerMsg(b);g.font='bold 12px '+FONT;g.textAlign='left';g.fillStyle=m[0];g.fillText(m[1],X+10,Y+H-6)}
// ----- 整備：被害の見張り盤 -----
function dutyWatchN(a){const r=S.SH.byId[a.id];return (a.k==='fire'?'火災':'穴')+'　'+r.n}
function dutyWatch(){const Z=DATA.watch,W=watchOf(S),o=PLAN.o,now=performance.now();if(!o)return;
  // 成功・おくれの数が変わったら、少しの間だけ光らせる
  if(W.ok>DUTY.ok)DUTY.flash=now;if(W.miss>DUTY.miss)DUTY.missT=now;DUTY.ok=W.ok;DUTY.miss=W.miss;
  // 全体図の区画の上：知らせの輪（残りの時間でちぢむ）と、初動に成功した区画の緑のわく
  for(const r of S.SH.rooms){const f=S.rooms[r.id].first;if(!f||f.until<=S.t)continue;const q=roomRect(r,o),left=(f.until-S.t)/Z.dur;
    g.strokeStyle='rgba(47,158,84,.9)';g.lineWidth=3;g.setLineDash([8,4]);g.lineDashOffset=-S.t*12;g.strokeRect(q.x+3,q.y+3,q.w-6,q.h-6);g.setLineDash([]);
    g.fillStyle='rgba(47,158,84,.9)';g.fillRect(q.x+6,q.y+6,(q.w-12)*left,4);
    if(S.t-f.t<3){g.font='bold 14px '+FONT;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#fff';const t='初動 成功！ 広がり −'+Math.round(Z.cut*f.k*100)+'%';g.strokeText(t,q.x+q.w/2,q.y-6-(S.t-f.t)*5);g.fillStyle='#1f7a3d';g.fillText(t,q.x+q.w/2,q.y-6-(S.t-f.t)*5);g.textAlign='left'}}
  for(const a of W.L){const r=S.SH.byId[a.id],q=roomRect(r,o),left=Math.max(0,1-(S.t-a.t0)/Z.time),cx=q.x+q.w/2,cy=q.y+17,R=15,col=left>.5?'#2f9e54':left>.25?'#d9912a':'#d8402e',bl=Math.floor(now/300)%2;
    g.fillStyle=bl?'rgba(255,255,255,.95)':'rgba(255,240,200,.95)';g.beginPath();g.arc(cx,cy,R,0,7);g.fill();g.strokeStyle='rgba(60,40,20,.35)';g.lineWidth=5;g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();
    g.strokeStyle=col;g.lineWidth=5;g.beginPath();g.arc(cx,cy,R,-Math.PI/2,-Math.PI/2+Math.PI*2*left);g.stroke();
    if(a.k==='fire')plFlame(cx,cy,18);else plDrop(cx,cy,16);mkHit(cx-23,cy-17,46,40,'wgo:'+a.id)}
  // 見張り盤の窓
  const X=DUTY.wx,Y=DUTY.wy,Wd=DUTY.ww,n=W.L.length,rh=36,H=30+Math.max(1,n)*rh+24;
  brPlate(X,Y,Wd,H,'被害の見張り盤');
  if(!n){kText(X+14,Y+44,'新しい被害はありません。','#9fe0b0',12,true);kText(X+14,Y+60,typeof grpOn==='function'&&grpOn()?'知らせをおすと、その区画を優先します。':'知らせをおすと応急班を送ります。',"#9fb2aa",11)}
  W.L.forEach((a,i)=>{const y=Y+30+i*rh,left=Math.max(0,1-(S.t-a.t0)/Z.time),col=left>.5?'#3fae5a':left>.25?'#e0a13a':'#e0503c',bl=Math.floor(now/300)%2;
    g.fillStyle=bl?'rgba(70,30,24,.9)':'rgba(40,24,22,.9)';rrect(X+8,y,Wd-16,rh-4,5);g.fill();g.strokeStyle=col;g.lineWidth=2;rrect(X+8,y,Wd-16,rh-4,5);g.stroke();
    if(a.k==='fire')plFlame(X+24,y+15,18);else plDrop(X+24,y+15,16);
    const t=dutyWatchN(a);kText(X+40,y+15,trCut(t,11),'#fff',13,true);kText(X+Wd-70,y+15,typeof grpOn==='function'&&grpOn()?'★優先に':watchSend(S,a)+'人送る','#ffd27a',12,true);
    g.fillStyle='#0b0f0d';g.fillRect(X+40,y+21,Wd-58,6);g.fillStyle=col;g.fillRect(X+40,y+21,(Wd-58)*left,6);
    mkHit(X+8,y,Wd-16,rh-4,'wgo:'+a.id);if(dutyHi('wgo:'+a.id)){g.strokeStyle='#ffd27a';g.lineWidth=4;rrect(X+5,y-3,Wd-10,rh+2,7);g.stroke()}});
  DUTY.wh=H;
  const fy=Y+H-9,fo=now-DUTY.flash<1500,fm=now-DUTY.missT<1500;kText(X+14,fy,'すばやい初動 '+W.ok+'回',fo?'#7dfc9a':'#c9d6d0',12,fo);kText(X+150,fy,'おくれ '+W.miss+'回',fm?'#ff8a7a':'#9fb2aa',12,fm)}
// 左の窓（見張り盤・まとめ）が艦首の区画にかぶるときは、盤の間だけ、船を少し右へ寄せる
function mvBox(){if(MV.x0===undefined){MV.x0=MECH_BOX.x;MV.w0=MECH_BOX.w}const on=CON.on&&role==='mech'&&S&&!S.over;
  if(!on){MECH_BOX.x=MV.x0;MECH_BOX.w=MV.w0;return}
  if(MV.bS!==S.SH||MV.bH!==MECH_BOX.h){MECH_BOX.x=MV.x0;MECH_BOX.w=MV.w0;const o=shipLayout(S.SH.D,MECH_BOX);let L=1e9;for(const r of S.SH.rooms)L=Math.min(L,o.x+r.c*o.cs);MV.sh=Math.max(0,Math.min(110,Math.round(DUTY.wx+DUTY.ww+10-L)));MV.bS=S.SH;MV.bH=MECH_BOX.h}
  MECH_BOX.x=MV.x0+2*MV.sh;MECH_BOX.w=MV.w0-2*MV.sh}
{const _dm=drawMech;drawMech=function(){mvBox();_dm();if(CON.on&&role==='mech'&&S&&!S.over&&planOn()){dutyWatch();if(PLAN.o){mvStat();mvSummary(DUTY.wy+(DUTY.wh||84)+10)}}}}
{const _de=drawEng;drawEng=function(){_de();if(role==='eng'&&S&&!S.over&&CON.on){CBTN.role='eng';dutyBoiler();rvWheel();telHits(150,152,100)}}}
// 出力のレバーは、上の速力通信機の文字盤をおして動かす（操作名 th:0〜4。先生の決定：下の盤のレバーは外した）
function telHits(x,y,r){const N=DATA.orders.length,fr=r-Math.max(6,r*.12);for(let i=0;i<N;i++){const am=(-80+i*160/(N-1)-90)*Math.PI/180,hx=x+Math.cos(am)*fr*.66,hy=y+Math.sin(am)*fr*.66,a='th:'+i;mkHit(hx-23,hy-23,46,46,a)}}
// ===== 整備の盤：実際の艦内の様子を遠くから見る（先生 2026-12-15「地図上の記号だと情報が少なく、ほかの役に報告できることに限りがある」） =====
// 応急指揮所の盤の前では、紙の図面のかわりに、船全体の艦内（火・水・煙・水兵・倒れた人がそのまま見える）をかく。
// その上に、区画ごとの札（損傷％・浸水％・負傷・戦死の人数）と、左に「被害のまとめ」（ほかの役に伝える文）を出す。
// MV.real=false にすると、もとの紙の図面にもどる（まとめの窓の「図面にする」）。この端末の localStorage 'bsc_mv' に残る。
const MV={real:true,st:{},stT:-9,rep:[],sayT:-99};
try{if(localStorage.getItem('bsc_mv')==='plan')MV.real=false}catch(e){}
// 区画ごとの人の被害（1秒に2回だけ数えなおす）：hurt＝まだ運ばれていない負傷者、dead＝倒れたままの戦死者、crew＝そこにいる水兵
function mvStat(){if(Math.abs(S.t-MV.stT)<.5&&MV.stS===S)return MV.st;MV.stT=S.t;MV.stS=S;const st={},get=id=>st[id]||(st[id]={hurt:0,dead:0});
  for(const h of S.hurt||[]){if(h.bay)continue;const id=roomAt(S,h.c,h.d);if(id)get(id).hurt++}
  for(const d of S.dead||[]){if(d.role||d.gone)continue;const id=d.rid||roomAt(S,d.c,d.d),r=id&&S.SH.byId[id];if(r&&r.t!=='morgue')get(id).dead++}
  // 被害のまとめ（重い順）
  const L=[];for(const r of S.SH.rooms){if(r.t==='corridor'||r.part)continue;const R=S.rooms[r.id],q=st[r.id]||{hurt:0,dead:0},P=[];let sc=0;
    if(R.fire>0){P.push('火災'+(R.fire>=60?'（大）':''));sc+=40+R.fire*(r.t==='mag'?2:1)}
    if(R.leak){P.push('穴');sc+=30}if((R.flood||0)>5){P.push('浸水'+Math.round(R.flood)+'%');sc+=R.flood*.8}
    if(R.hp<100){if(R.hp<=0)P.push('大破');else if(R.hp<70)P.push('損傷'+Math.round(100-R.hp)+'%');sc+=(100-R.hp)*.5}
    const bad=R.dev?Object.keys(R.dev).filter(k=>R.dev[k]<50):[];if(bad.length){P.push(bad.map(k=>DEVN[k]||k).slice(0,2).join('・')+'が故障');sc+=25}
    if(q.hurt){P.push('負傷'+q.hurt+'人');sc+=q.hurt*6}if(q.dead){P.push('戦死'+q.dead+'人');sc+=q.dead*2}
    if(S.seal&&S.seal[r.id])P.push('閉鎖中');
    if(P.length&&sc>0)L.push({id:r.id,n:r.n,t:P.join('・'),sc:sc*(['engine','mag','bridge','turret','pump'].includes(r.t)?1.5:1)})}
  MV.rep=L.sort((a,b)=>b.sc-a.sc);return MV.st=st}
// 全員に伝える文（声で伝える）
function mvReportText(){mvStat();const ft=Math.round(floodTotal(S)/DATA.sinkX.noReturn*100),fires=S.SH.rooms.filter(r=>S.rooms[r.id].fire>0&&!r.part),dead=(S.dead||[]).filter(d=>!d.role).length,hurt=(S.hurt||[]).length;
  let t='被害報告。浸水'+ft+'%。';t+=fires.length?'火災'+fires.length+'か所（'+fires.slice(0,2).map(r=>r.n).join('・')+(fires.length>2?'ほか':'')+'）。':'火災なし。';
  t+='戦死'+dead+'人・負傷'+hurt+'人。';const w=MV.rep[0];if(w)t+='いちばん重いのは'+w.n+'（'+w.t+'）。';else t+='大きな損傷はありません。';return t}
{const _pa=panelAct;panelAct=function(a){if(a==='mvsay'){if(!S||S.over||auto[role])return;if(S.t-MV.sayT<8){say(S,'mech','さっき報告したばかりです。');return}MV.sayT=S.t;act.voice(S,'mech',mvReportText());return}
  if(a==='mvtog'){MV.real=!MV.real;try{localStorage.setItem('bsc_mv',MV.real?'real':'plan')}catch(e){}return}return _pa.apply(this,arguments)}}
function mvTag(x,y,t,bg,fs){g.font='bold '+fs+'px '+FONT;const w=g.measureText(t).width+6;g.fillStyle=bg;rrect(x,y,w,fs+5,3);g.fill();g.fillStyle='#fff';g.textAlign='left';g.fillText(t,x+3,y+fs+1);return w+2}
// 区画の札：損傷・浸水・負傷・戦死（艦内の絵の上、区画の左上から並べる）
function mvMarks(o){const st=mvStat(),k=o.cs,fs=k>=44?12:k>=30?10:9;
  for(const r of S.SH.rooms){if(r.t==='corridor'||r.part)continue;const R=S.rooms[r.id],q=roomRect(r,o),s=st[r.id];if(q.x>CW||q.x+q.w<0)continue;
    const T=[];if(R.hp<=0)T.push(['大破','rgba(170,30,24,.95)']);else if(R.hp<95)T.push([k>=44?'損傷'+Math.round(100-R.hp)+'%':Math.round(100-R.hp)+'%',R.hp<40?'rgba(190,50,36,.92)':'rgba(150,104,28,.92)']);
    if((R.flood||0)>5)T.push([(k>=44?'浸水':'水')+Math.round(R.flood)+'%','rgba(30,96,160,.92)']);
    if(s&&s.hurt)T.push(['負傷'+s.hurt,'rgba(200,90,20,.95)']);if(s&&s.dead)T.push(['戦死'+s.dead,'rgba(40,40,46,.92)']);
    if(!T.length)continue;let x=q.x+3,y=q.y+(k>=44?16:3);for(const [t,bg] of T){g.font='bold '+fs+'px '+FONT;const w=g.measureText(t).width+8;if(x+w>q.x+q.w+2&&x>q.x+3){x=q.x+3;y+=fs+7}if(y+fs+5>q.y+q.h)break;x+=mvTag(x,y,t,bg,fs)}}}
// 被害のまとめの窓（見張り盤の下）
function mvSummary(y0){const X=DUTY.wx,Wd=DUTY.ww,L=MV.rep,n=Math.max(0,Math.min(5,L.length,Math.floor((CH-CON.bot-6-y0-142)/30))),div=id=>S.crew.filter(m=>m.alive&&m.div===id).length;
  const dead=(S.dead||[]).filter(d=>!d.role).length,hurt=(S.hurt||[]).length,bay=(S.hurt||[]).filter(h=>h.bay).length,all=S.crew.filter(m=>m.alive).length;
  const H=30+34+Math.max(1,n)*30+46+32;brPlate(X,y0,Wd,H,'被害のまとめ（報告用）');let y=y0+44;
  kText(X+14,y,'水兵 '+all+'人','#e8eef4',12,true);kText(X+92,y,'戦死 '+dead,dead?'#ff8a7a':'#c9d6d0',12,true);kText(X+152,y,'負傷 '+hurt,hurt?'#ffd27a':'#c9d6d0',12,true);
  kText(X+14,y+16,'負傷のうち、医務室 '+bay+'人・まだ現場 '+(hurt-bay)+'人',"#9fb2aa",11);y+=24;
  if(!n)kText(X+14,y+18,'大きな被害はありません。','#9fe0b0',12,true);
  for(let i=0;i<n;i++){const a=L[i],yy=y+i*30,sel=a.id===selRoom;g.fillStyle=sel?'rgba(242,193,78,.22)':'rgba(0,0,0,.25)';rrect(X+8,yy,Wd-16,27,4);g.fill();
    kText(X+14,yy+12,(i+1)+'. '+a.n,'#ffe9a8',12,true);const t=trCut(a.t,19);kText(X+14,yy+24,t,'#e8eef4',11);CBTN.push({x:X+8,y:yy,w:Wd-16,h:27,fn:()=>{selRoom=a.id}})}
  y+=Math.max(1,n)*30+4;kBtn(X+10,y,Wd-104,30,'全員に報告する','mvsay',{fs:12});kText(X+12,y+46,'歩いて区画に行き、立ち止まると',"#9fe0b0",11);kText(X+12,y+60,'その区画の作業が'+DATA.lead.k+'倍になります。',"#9fe0b0",11);kBtn(X+Wd-88,y,78,30,MV.real?'図面にする':'艦内を見る','mvtog',{fs:11})}
{const _dp=drawPlan;drawPlan=function(box){if(!MV.real)return _dp(box);const o=drawShip(box,'full');PLAN.o=o;if(o&&S&&!S.over&&!S.sink&&!S.blow)mvMarks(o);return o}}
// ===== 現場で指揮（先生 2026-12-15 のカード）：整備の士官が応急班の働く区画で立ち止まると、作業が DATA.lead.k 倍（計算は rules_sim.js の leadRoom） =====
// 盤をはなれている間は、全体の様子が見えず、見張り盤の初動も准士官まかせ（効き目は半分）になる。どちらにいるかが整備の判断。
function leadDraw(){if(!S||!S.pc||S.over||S.sink||S.blow||role!=='mech'||CON.on||auto.mech)return;const p=S.pc.mech;if(!p||!p.alive)return;const id=roomAt(S,p.c,p.d),n=id?dcWorkers(S,id):0;
  if(S.lead)pcuiPill(['現場で指揮中：'+S.SH.byId[S.lead].n+'の作業が'+DATA.lead.k+'倍'],CH-150,'#7dfc9a');
  else if(n>0&&!atStation(S,'mech'))pcuiPill(['立ち止まると、この区画の応急班を指揮します（作業が'+DATA.lead.k+'倍）'],CH-150,'#ffd27a')}
{const _dm=drawMech;drawMech=function(){_dm();leadDraw()}}
// ===== 応急指揮所の操作盤の作りなおし（先生 2026-12-15「操作盤の UI がよくない」） =====
// 左＝応急班の配分の帯（待機・区画で作業・弾運び・担架・失った人）、まん中＝弾運びと担架係の人数、右＝命令している区画の一覧（その場で人数を変えられる）、右はし＝声と空気の図。
// 操作の名前（dca・dcm・dco・say・airv）は前と同じ。もとの mechConsole（game.js）を置きかえる。
function mcSeg(x,y,w,h,parts,tot){g.fillStyle='#0b0f0d';g.fillRect(x,y,w,h);let px=x;for(const [n,col] of parts){const ww=tot?w*n/tot:0;if(ww>0){g.fillStyle=col;g.fillRect(px,y,ww,h);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(px,y,ww,h*.35);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(px+ww-1,y,1,h)}px+=ww}g.strokeStyle=BRASS.md;g.lineWidth=2;g.strokeRect(x,y,w,h)}
function mcJob(r){const R=S.rooms[r.id],j=S.dc.jobs&&S.dc.jobs[r.id],N={fire:'消火',patch:'穴ふさぎ',switch:'弾種の交換',torp:'魚雷の装填',tank:'タンクのもれ',fline:'燃料管',repair:'修理'};
  if(j&&N[j])return N[j];if(j&&j.startsWith('r_'))return (DEVN[j.slice(2)]||'装置')+'の修理';
  return R.fire>0?'消火':R.leak||(typeof holesOf==='function'&&holesOf(S,r.id).length)?'穴ふさぎ':r.t==='turret'&&S.tur[r.id]&&S.tur[r.id].req?'弾種の交換':R.hp<100?'修理':'待機'}
mechConsole=function(){const y0=CH-CON.bot+4,X=8,W=CW-300-16;brPlate(X,y0,W,CON.bot-8,'応急指揮所の操作盤');
  const dc=S.crew.filter(m=>m.alive&&m.div==='dc'),idle=dc.filter(m=>!m.task).length,am=dc.filter(m=>m.task&&m.task.ammo).length,md=dc.filter(m=>m.task&&m.task.med).length,wk=dc.length-idle-am-md;
  const tot0=S.crew.filter(m=>(m.orig||m.div)==='dc').length,gone=Math.max(0,tot0-S.crew.filter(m=>m.alive&&(m.orig||m.div)==='dc').length),tot=dc.length+gone;
  // --- 応急班の配分 ---
  let x=X+18,y=y0+38;kHead(x,y,'応急班の配分');kText(x+104,y,dc.length+'人',"#e8eef4",15,true);
  const C={idle:'#3fae5a',wk:'#3f8fd0',am:'#d9a13a',md:'#d8d8d0',gone:'#6a2a24'};mcSeg(x,y+10,310,26,[[idle,C.idle],[wk,C.wk],[am,C.am],[md,C.md],[gone,C.gone]],tot);
  [['待機',idle,C.idle],['作業',wk,C.wk],['弾運び',am,C.am],['担架',md,C.md]].forEach(([n,v,col],i)=>{const xx=x+i*78;g.fillStyle=col;g.fillRect(xx,y+46,10,10);kText(xx+14,y+56,n,"#c9d6d0",11);kText(xx+14,y+76,v+'人',i===0&&!idle?'#ff8a7a':'#e8eef4',17,true)});
  const need=Object.keys(S.dc.orders).reduce((a,id)=>a+Math.max(0,(S.dc.orders[id]||0)-dcWorkers(S,id)),0);
  if(!idle&&need>0){const c=Math.floor(performance.now()/400)%2?'#ff8a7a':'#ffd27a';kText(x,y+98,'待機がいません。あと'+need+'人が足りません。',c,12,true);kText(x,y+114,'弾運び・担架を減らすか、応援をたのみます。',c,11,true)}
  else{kText(x,y+98,'区画の［−］［＋］で人数を決めます。',"#9fb2aa",11);kText(x,y+114,'待機の人から順に向かいます。',"#9fb2aa",11)}
  kText(x+170,y,'負傷 '+S.hurt.length+'人　戦死 '+(S.dead||[]).filter(d=>!d.role).length+'人',"#c9d6d0",11);
  // --- 弾運び・担架係 ---
  x=X+356;[['弾運び','dca',S.dc.ammo,C.am],['担架係','dcm',S.dc.med,C.md]].forEach(([n,a,v,col],i)=>{const yy=y+i*58;g.fillStyle=col;g.fillRect(x,yy-10,10,10);kHead(x+14,yy,n);
    kBtn(x,yy+8,50,36,'−2',a+':-2',{fs:17});mkRead(x+58,yy+15,62,v+'人');kBtn(x+128,yy+8,50,36,'＋2',a+':2',{fs:17})});
  magSupBtn(x,y+104,178,24);
  // --- 命令している区画 ---
  x=X+556;kHead(x,y,'命令している区画');kText(x+134,y,'着いた人／命令した人',"#9fb2aa",11);
  const L=S.SH.rooms.filter(r=>(S.dc.orders[r.id]||0)>0).map(r=>({r,n:S.dc.orders[r.id],w:dcWorkers(S,r.id),R:S.rooms[r.id]})).sort((a,b)=>(b.R.fire>0)-(a.R.fire>0)||(b.R.leak?1:0)-(a.R.leak?1:0)||b.n-a.n);
  if(!L.length){kText(x,y+30,'まだ、どこにも命令していません。',"#c9d6d0",12);kText(x,y+48,'左の見張り盤の知らせか、図の区画の［＋］で送ります。',"#9fb2aa",11)}
  L.slice(0,4).forEach((q,i)=>{const yy=y+8+i*31,sel=q.r.id===selRoom,RW=312;g.fillStyle=sel?'rgba(242,193,78,.22)':'rgba(0,0,0,.28)';rrect(x,yy,RW,28,4);g.fill();
    if(q.R.fire>0)plFlame(x+12,yy+14,16);else if(q.R.leak)plDrop(x+12,yy+14,14);
    const nm=trCut(q.r.n,7);kText(x+24,yy+18,nm,'#ffe9a8',13,true);kText(x+124,yy+18,mcJob(q.r),"#c9d6d0",11);
    kText(x+200,yy+19,q.w+'／'+q.n,q.w<q.n?'#ffd27a':'#9fe0b0',13,true);CBTN.push({x,y:yy,w:RW-72,h:28,fn:()=>{selRoom=q.r.id}});
    cBtn(x+RW-68,yy+1,32,26,'−',()=>{selRoom=q.r.id;panelAct('dco:-1')},{fs:16});cBtn(x+RW-34,yy+1,32,26,'＋',()=>{selRoom=q.r.id;panelAct('dco:1')},{fs:16})});
  if(L.length>4)kText(x,y+8+4*31+12,'ほか '+(L.length-4)+'区画',"#9fb2aa",11);
  // --- 声・空気の図 ---
  x=X+886;kHead(x,y,'声・空気');kBtn(x,y+10,150,32,'応援をたのみます','say:mech:人が足りません。応急班に応援をください。',{fs:12});kBtn(x,y+48,150,32,'ポンプに動力を','say:mech:機関、ポンプに動力を回してください。',{fs:12});
  kBtn(x,y+86,150,32,'空気の図 '+(typeof AIRV!=='undefined'&&AIRV.on?'切':'入'),'airv',{fs:12,on:typeof AIRV!=='undefined'&&AIRV.on})};

// ===== 応急班の3つの班（先生 2026-12-15「消火・浸水対応・修理の3グループに人数を割りふる。優先は図をおして決める」） =====
// 人が整備のとき（dcgOn）：区画ごとの［−］［＋］と丸いメニューをやめ、班の人数（操作盤）と、優先の区画（図の区画をおす）だけにする。
// 計算は rules_sim.js の dcGroupStep・dcgNeed、数は DATA.dcg。操作：grp:班:±1・pri:区画・dcauto（弾運びと担架係を准士官にまかせる）。
const GRP={C:{fire:'#e0603a',flood:'#3f8fd0',rep:'#d9a13a'},D:{fire:'#5a2416',flood:'#173a5a',rep:'#59400f'},N:{fire:'消火',flood:'防水',rep:'修理'},W:{fire:'火災',flood:'浸水・穴',rep:'故障・損傷'},seen:{},go:{}};
const grpOn=()=>!!S&&typeof dcgOn==='function'&&dcgOn(S)&&!!S.dc.grp;
{const _pa=panelAct;panelAct=function(a){if(typeof a==='string'&&grpOn()&&/^(grp:|pri:|dcauto$|dca:|dcm:|dcp:)/.test(a)){if(!S||S.over||auto[role])return;
    if(S.pc&&!atStation(S,role)){if(typeof pcWarn==='function')pcWarn();return}const q=a.split(':');
    if(q[0]==='grp'){if(+q[2]>0&&dcgFree(S)<=0)GRP.noFree=performance.now();act.dcGroup(S,q[1],+q[2]);return}
    if(q[0]==='pri'){const id=a.slice(4),W=S.watch;if(W&&W.L.some(x=>String(x.id)===id&&!x.ack))act.watchGo(S,id);else act.dcPri(S,id);return}
    if(q[0]==='dcauto'){act.dcManual(S,!S.dc.manAM);return}
    act.dcManual(S,true);if(q[0]==='dcp'){act.dcPump(S,(S.dc.pump||0)+ +q[1]);return}}
  return _pa.apply(this,arguments)}}
// 丸いメニューは、バラストタンクだけに残す。ほかの区画は、盤の前ではえらぶだけ、歩いているときはそこへ歩く
{const _ro=rmOpen;rmOpen=function(id,x,y){if(grpOn()&&S.SH.byId[id]&&S.SH.byId[id].t!=='ballast'){selRoom=id;if(S.pc&&!atStation(S,'mech')&&!auto.mech)pcGo(S,'mech',id);return}return _ro(id,x,y)}}
function grpTot(k){let n=0,want=0,rooms=0;const A=S.dc.asg||{};for(const id in A)if(A[id].g===k){n+=A[id].n;want+=A[id].want;rooms++}return{n,want,rooms}}
// 図の上：班が向かう区画に、班の色のわく・札（着いた人／送った人）・優先の★。区画をおすと優先の入・切
function grpMarks(){const o=PLAN.o;if(!o||S.sink||S.blow)return;const A=S.dc.asg||{},now=performance.now(),st=S.SH.byId[(stationRooms(S.SH,'mech')||[])[0]];
  for(const id in GRP.seen)if(!A[id]||!A[id].n)delete GRP.seen[id];
  for(const r of S.SH.rooms){const a=A[r.id];if(!a)continue;const q=roomRect(r,o),col=GRP.C[a.g],w=dcWorkers(S,r.id);
    if(a.n&&!GRP.seen[r.id]){GRP.seen[r.id]=1;GRP.go[r.id]={t:now,g:a.g,n:a.n}}
    g.strokeStyle=col;g.lineWidth=3;g.strokeRect(q.x+1.5,q.y+1.5,q.w-3,q.h-3);
    if(a.p){g.strokeStyle='#ffd23a';g.lineWidth=3;g.setLineDash([10,5]);g.lineDashOffset=-now/60;g.strokeRect(q.x-3,q.y-3,q.w+6,q.h+6);g.setLineDash([]);
      g.font='bold 13px '+FONT;g.textAlign='center';const t='★優先',tw=g.measureText(t).width+12;g.fillStyle='#ffd23a';rrect(q.x+q.w/2-tw/2,q.y-11,tw,18,4);g.fill();g.fillStyle='#3a2a00';g.fillText(t,q.x+q.w/2,q.y+3);g.textAlign='left'}
    // 札
    const t=a.n?GRP.N[a.g]+' '+w+'／'+a.n+'人':GRP.N[a.g]+' 待ち',short=a.n<a.want;g.font='bold 12px '+FONT;const tw=Math.max(a.n?74:56,g.measureText(t).width+14),tx=q.x+q.w/2-tw/2,ty=(r.t==='mag'&&S.rooms[r.id].fire>0&&!S.rooms[r.id].wetMag)?q.y+q.h+3:q.y+q.h-23;
    if(ty>=MECH_BOX.y&&ty<=MECH_BOX.y+MECH_BOX.h-20){g.fillStyle=a.n?col:(Math.floor(now/400)%2?'#8a2a20':'#5a2a24');rrect(tx,ty,tw,20,5);g.fill();g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1;rrect(tx,ty,tw,20,5);g.stroke();
      g.textAlign='center';g.fillStyle='#fff';g.fillText(t,q.x+q.w/2,ty+14);g.textAlign='left';if(short&&a.n){g.fillStyle='#ffd27a';g.beginPath();g.arc(tx+tw-2,ty+2,4,0,7);g.fill()}}
    mkHit(q.x,q.y,q.w,q.h,'pri:'+r.id);if(dutyHi('pri:'+r.id)){g.strokeStyle='#ffd27a';g.lineWidth=4;g.strokeRect(q.x-5,q.y-5,q.w+10,q.h+10)}}
  // 出動したとき：応急指揮所から区画へ流れる線と「出動！」
  for(const id in GRP.go){const G=GRP.go[id],dt=(now-G.t)/1000,r=S.SH.byId[id];if(dt>2.6||!r){delete GRP.go[id];continue}const q=roomRect(r,o),col=GRP.C[G.g],al=Math.min(1,(2.6-dt)/.6);g.save();g.globalAlpha=al;
    if(st){const s=roomRect(st,o),x0=s.x+s.w/2,y0=s.y+s.h/2,x1=q.x+q.w/2,y1=q.y+q.h/2;g.strokeStyle=col;g.lineWidth=4;g.setLineDash([12,8]);g.lineDashOffset=-now/25;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.setLineDash([])}
    g.font='bold 15px '+FONT;g.textAlign='center';const t=GRP.N[G.g]+'班 '+G.n+'人 出動！';g.lineWidth=4;g.strokeStyle='#fff';g.strokeText(t,q.x+q.w/2,q.y-16-dt*6);g.fillStyle=GRP.D[G.g];g.fillText(t,q.x+q.w/2,q.y-16-dt*6);g.restore();g.textAlign='left'}}
{const _pc=planChips;planChips=function(){if(!grpOn())return _pc();grpMarks()}}
// 操作盤：3つの班の人数・予備と弾運びと担架係・出動している区画（おすと優先）・声
{const _mc=mechConsole;mechConsole=function(){if(!grpOn())return _mc();const y0=CH-CON.bot+4,X=8,W=CW-300-16;brPlate(X,y0,W,CON.bot-8,'応急指揮所の操作盤');
  const G=S.dc.grp,A=S.dc.asg||{},free=Math.max(0,dcgFree(S)),now=performance.now(),bl=Math.floor(now/400)%2;let x=X+14,y=y0+26;
  ['fire','flood','rep'].forEach((k,i)=>{const cx=x+i*158,cw=150,T=grpTot(k),col=GRP.C[k];g.fillStyle='rgba(0,0,0,.32)';rrect(cx,y,cw,136,6);g.fill();g.fillStyle=col;rrect(cx,y,cw,24,6);g.fill();g.fillRect(cx,y+12,cw,12);
    g.font='bold 15px '+FONT;g.fillStyle='#fff';g.textAlign='left';g.fillText(GRP.N[k]+'班',cx+10,y+18);g.font='bold 11px '+FONT;g.textAlign='right';g.fillText(T.rooms?GRP.W[k]+' '+T.rooms+'か所':'仕事なし',cx+cw-8,y+17);g.textAlign='left';
    kBtn(cx+6,y+32,40,40,'−','grp:'+k+':-1',{fs:22});g.fillStyle='#0b0f0d';g.fillRect(cx+50,y+32,50,40);g.strokeStyle=BRASS.md;g.lineWidth=1.5;g.strokeRect(cx+50,y+32,50,40);g.font='bold 22px '+FONT;g.textAlign='center';g.fillStyle='#ffd27a';g.fillText(G[k],cx+75,y+60);g.textAlign='left';kText(cx+84,y+68,'人','#c9d6d0',10);
    kBtn(cx+104,y+32,40,40,'＋','grp:'+k+':1',{fs:22});
    kText(cx+10,y+92,'出動 '+T.n+'人',T.n?'#e8eef4':'#9fb2aa',13,true);kText(cx+82,y+92,'必要 '+T.want,'#c9d6d0',11);
    g.fillStyle='#0b0f0d';g.fillRect(cx+10,y+99,cw-20,7);if(T.want){g.fillStyle=col;g.fillRect(cx+10,y+99,(cw-20)*Math.min(1,T.n/T.want),7)}
    if(T.want>T.n)kText(cx+10,y+124,'あと'+(T.want-T.n)+'人 足りません',bl?'#ff8a7a':'#ffd27a',11,true);else if(T.rooms)kText(cx+10,y+124,'足りています','#9fe0b0',11,true);else kText(cx+10,y+124,'手があけば、ほかを手伝う','#9fb2aa',10)});
  // --- 予備・弾運び・担架係 ---
  x=X+14+3*158+6;y=y0+38;kHead(x,y,'予備');mkRead(x+44,y-16,58,free+'人',free?'#9fe0b0':'#c9d6d0');if(now-(GRP.noFree||-1e9)<2500){kText(x+106,y-7,'予備がいません',bl?'#ff8a7a':'#ffd27a',10,true);kText(x+106,y+5,'ほかの班を −',bl?'#ff8a7a':'#ffd27a',10,true)}else if(free){kText(x+106,y-7,'＋で班に',bl?'#9fe0b0':'#ffd27a',10,true);kText(x+106,y+5,'入れます',bl?'#9fe0b0':'#ffd27a',10,true)}else{kText(x+106,y-7,'−で予備に',"#9fb2aa",10);kText(x+106,y+5,'もどります',"#9fb2aa",10)}
  [['弾運び','dca',S.dc.ammo,2],['担架係','dcm',S.dc.med,2],['排水係','dcp',S.dc.pump||0,1]].forEach(([n,a,v,st],i)=>{const yy=y+12+i*25;kText(x,yy+16,n,a==='dcp'?'#8fd0ff':'#f2c14e',12,true);kBtn(x+46,yy,32,23,'−',a+':-'+st,{fs:15});mkRead(x+82,yy+1,40,v+'人');kBtn(x+126,yy,32,23,'＋',a+':'+st,{fs:15})});
  kBtn(x,y+87,158,20,S.dc.manAM?'准士官にまかせる':'准士官が人数を決めています','dcauto',{fs:10,on:!S.dc.manAM});magSupBtn(x,y+109,158,20);
  // --- 出動している区画 ---
  x=X+14+3*158+178;kHead(x,y,'出動している区画');const RW=Math.min(250,X+W-x-200);kText(x+RW-72,y,'おすと★優先',"#9fb2aa",11);
  const L=S.SH.rooms.filter(r=>A[r.id]).map(r=>({r,a:A[r.id],w:dcWorkers(S,r.id)})).sort((p,q)=>(q.a.k||0)-(p.a.k||0)||q.a.u-p.a.u);
  if(!L.length){kText(x,y+30,'いまは、どこにも被害がありません。',"#c9d6d0",12);kText(x,y+48,'被害が出ると、班が自分で向かいます。',"#9fb2aa",11)}
  L.slice(0,3).forEach((q,i)=>{const yy=y+8+i*30,col=GRP.C[q.a.g];g.fillStyle=q.a.p?'rgba(242,193,78,.25)':'rgba(0,0,0,.3)';rrect(x,yy,RW,27,4);g.fill();g.fillStyle=col;g.fillRect(x,yy,5,27);
    g.font='bold 16px '+FONT;g.fillStyle=q.a.p?'#ffd23a':'#5d6b66';g.fillText(q.a.p?'★':'☆',x+10,yy+20);
    const nm=trCut(q.r.n,RW<230?5:7);kText(x+30,yy+18,nm,'#ffe9a8',13,true);kText(x+RW-(RW<230?92:112),yy+18,GRP.N[q.a.g],col,12,true);
    kText(x+RW-(RW<230?62:74),yy+19,q.a.n?q.w+'／'+q.a.n+'人':'待ち',!q.a.n?'#ff8a7a':q.a.n<q.a.want?'#ffd27a':'#9fe0b0',RW<230?12:13,true);mkHit(x,yy,RW,27,'pri:'+q.r.id)});
  if(L.length>3)kText(x,y+8+3*30+8,'ほか '+(L.length-3)+'区画',"#9fb2aa",10);
  // --- 図のズーム・空気の図（出動している区画の下） ---
  mvZoomRow(x,y0+140,Math.min(120,RW-76),24);
  kBtn(x+RW-70,y0+140,70,24,'空気の図 '+(typeof AIRV!=='undefined'&&AIRV.on?'切':'入'),'airv',{fs:10,on:typeof AIRV!=='undefined'&&AIRV.on});
  // --- 応急班のピクトグラムと、ほかの役への応援（−1 役 ＋1） ---
  {const cw=X+W-(x+RW+12)-6,cx=X+W-cw-6,o={rh:26,gap:3},sh=supH('mech',o),ph=Math.max(46,168-26-6-sh-4);crewPic(cx,y0+24,cw,ph,'応急班',['dc']);supRows(cx,y0+24+ph+4,cw,'mech',o)}}}
// 艦内の図のズーム（先生 2026-12-16「整備担当の下のUIにズームの＋とーボタン」）。マウスのホイール・図の右下の［＋］［－］［全体］と同じ bZoom（倍率 1〜5）。
// 士官が歩いて追うカメラの間（pcLocked）は、カメラが倍率を決めるのでおせない（うすく表示）。
function mvZoomOk(){return !(typeof pcLocked==='function'&&pcLocked())}
function mvZoomRow(x,y,w,h){const ok=mvZoomOk(),v=BVIEW.get(MECH_BOX),z=v?v.z:1,bw=Math.floor((w-8)/3);
  g.save();g.globalAlpha=ok?1:.4;
  kBtn(x,y,bw,h,'－','mvz:out',{fs:20});kBtn(x+bw+4,y,bw,h,'＋','mvz:in',{fs:20});kBtn(x+2*(bw+4),y,w-2*(bw+4),h,'全体','mvz:all',{fs:12,on:ok&&z>1.001});
  g.restore()}
{const _pa=panelAct;panelAct=function(a){if(typeof a==='string'&&a.startsWith('mvz:')){if(!S||S.over||!mvZoomOk())return;const B=MECH_BOX,k=a.slice(4);
    if(k==='all'){BVIEW.set(B,{z:1,px:0,py:0});if(typeof folStop==='function')folStop()}else bZoom(B,k==='in'?1.4:1/1.4,B.x+B.w/2,B.y+B.h/2);return}return _pa.apply(this,arguments)}}

// ===== 圧力調整弁（先生 2026-12-16「蒸気を逃がすと出力半分、ではなく、熱のメーターの横の小さなハンドルで開度を調整。青い図の蒸気管に弁と、もれる蒸気。開度で音も変える」） =====
// 計算は rules_sim.js（S.ship.rv＝開度 0〜100%、act.relief、数は DATA.heat.rv）。操作は rv:±10。
{const _pa=panelAct;panelAct=function(a){if(typeof a==='string'&&a.startsWith('rv:')&&S&&!S.over&&!auto[role]&&S.pc&&!atStation(S,role)){if(typeof pcWarn==='function')pcWarn();return}return _pa.apply(this,arguments)}}
// 計器盤：熱のメーターと速力計の間の小さなハンドル
function rvWheel(){const sh=S.ship,rv=sh.rv||0,x=480,y=206,r=23;g.font='bold 11px '+FONT;g.textAlign='center';g.fillStyle='#f2c14e';g.fillText('圧力弁',x,y-r-9);
  mkHandWheel(x,y,r,rv/100*4.7,'rv','rv:-10','rv:10');g.font='bold 12px '+FONT;g.fillStyle='rgba(255,243,196,.9)';g.fillText('◀',x-r-9,y+5);g.fillText('▶',x+r+9,y+5);g.textAlign='left';
  mkRead(x-26,y+r+8,52,rv+'%',rv?'#9fd3ff':'#9fb2aa');
  if(dutyHi('rv:10')||dutyHi('rv:-10')){g.strokeStyle='#ffd27a';g.lineWidth=3;g.beginPath();g.arc(x,y,r+6,0,7);g.stroke()}}
// 青い系統図：蒸気管の上の弁（開度の目盛り 0〜100%）と、ふき出す蒸気
function rvPlan(px,cy,rh,ok){const sh=S.ship,rv=sh.vent>0?100:(sh.rv||0),f=rv/100,t=performance.now()/1000,col=f>0?'#ffffff':'#bfe6ff',big=rh>=56;
  // 弁（蒸気管から下へ出る枝と、ちょうネクタイの形の弁）
  g.strokeStyle='#e8f4ff';g.lineWidth=3;g.beginPath();g.moveTo(px,cy);g.lineTo(px,cy+7);g.stroke();
  g.fillStyle=f>0?'#9fd3ff':'#173f63';g.strokeStyle=col;g.lineWidth=1.5;g.beginPath();g.moveTo(px-7,cy+7);g.lineTo(px+7,cy+17);g.lineTo(px+7,cy+7);g.lineTo(px-7,cy+17);g.closePath();g.fill();g.stroke();
  // ふき出す蒸気：開度で数・大きさ・速さが変わる
  if(f>0&&ok!==false){const n=Math.round(3+f*11);for(let i=0;i<n;i++){const ph=(t*(.7+f*1.3)+i/n)%1,sp=18+f*46,xx=px+8+ph*sp,yy=cy+12-ph*ph*(6+f*10)+Math.sin(i*7.3+t*3)*2*ph;g.globalAlpha=(1-ph)*(.55+.4*f);g.fillStyle='#ffffff';g.beginPath();g.arc(xx,yy,2+ph*(3+f*7),0,7);g.fill()}g.globalAlpha=1}
  // 開度の目盛り
  g.font='bold 10px '+FONT;g.textAlign='center';g.fillStyle=f>0?'#ffffff':'#9fc6e4';
  if(big){const bw=56,bx=px-bw/2,by=cy+21;g.fillText('圧力弁 '+rv+'%',px,by+8);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(bx,by+11,bw,5);g.fillStyle=f>.6?'#ffcf5a':'#9fd3ff';g.fillRect(bx,by+11,bw*f,5);g.strokeStyle='#bfe6ff';g.lineWidth=1;g.strokeRect(bx+.5,by+11.5,bw-1,4);
    for(let i=0;i<=4;i++){g.beginPath();g.moveTo(bx+bw*i/4+.5,by+16);g.lineTo(bx+bw*i/4+.5,by+19);g.stroke()}}
  else g.fillText('弁 '+rv+'%',px-22,cy+17);
  g.textAlign='left'}
// 蒸気の音：白い雑音を帯域フィルターに通す。開度が小さいと細く高い「シュー」、大きいと太く大きい「ゴー」
const RVS={ctx:null,g:null,f:null,f2:null};
function rvSndInit(){if(RVS.ctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{const c=new AC(),n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    const s=c.createBufferSource();s.buffer=b;s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=6000;f.Q.value=3;const f2=c.createBiquadFilter();f2.type='highpass';f2.frequency.value=900;const gn=c.createGain();gn.gain.value=0;
    s.connect(f);f.connect(f2);f2.connect(gn);gn.connect(c.destination);s.start();Object.assign(RVS,{ctx:c,g:gn,f,f2})}catch(e){}}
addEventListener('pointerdown',rvSndInit,true);addEventListener('keydown',rvSndInit,true);
function rvSndFrame(){if(!RVS.ctx)return;let f=0;if(typeof scr!=='undefined'&&scr==='battle'&&S&&!S.over&&!paused&&role==='eng'&&window.Snd&&Snd.on&&S.SH.engines.some(id=>roomOk(S,id)))f=(S.ship.vent>0?100:(S.ship.rv||0))/100;
  const c=RVS.ctx,t=c.currentTime;if(f>0&&c.state==='suspended')c.resume();
  RVS.g.gain.setTargetAtTime(f>0?(.03+.2*f*f+.05*f)*(typeof SNDCFG!=='undefined'?SNDCFG.volume/.6:1):0,t,.08);RVS.f.frequency.setTargetAtTime(6500-4800*f,t,.1);RVS.f.Q.setTargetAtTime(4-3.4*f,t,.1);RVS.f2.frequency.setTargetAtTime(1800-1500*f,t,.1)}
(function rvLoop(){try{rvSndFrame()}catch(e){}requestAnimationFrame(rvLoop)})();

// ===== 機関の盤の直し（先生 2026-12-16）：非常出力・煙幕は弁と分けて右の大きなスイッチ、下の盤は大きな出力のレバー・動力の配分・班のピクトグラムだけ =====
// 大きなトグルスイッチ2つ（残りの幅いっぱい）。上げると決まった時間だけ動き、時間が来ると自分で下がる
function engSwitches(X,Y,W,H){const sh=S.ship;g.fillStyle='rgba(6,10,9,.38)';rrect(X,Y,W,H,8);g.fill();g.strokeStyle='rgba(214,180,100,.5)';g.lineWidth=1;rrect(X+.5,Y+.5,W-1,H-1,8);g.stroke();
  const cw=W/2,nar=cw<60;[['boost',nar?['非常','出力']:['非常出力'],sh.boost,sh.boostCool,DATA.boost.time],['smoke',['煙幕'],sh.smoke,sh.smokeCool,DATA.screen.time]].forEach(([a,lab,on,cool,tm],i)=>{
    const cx=X+cw*(i+.5),fs=nar?11:Math.min(17,Math.max(12,cw/7)),top=Y+10+(nar?28:fs+8),bot=Y+H-26,pw=Math.min(cw-12,Math.max(26,cw*.42)),ph=bot-top-4,py=top+2,t=mkEase('bsw_'+a,on>0?1:0,14);mkStep('bs'+a,on>0?1:0);
    g.font='bold '+fs+'px '+FONT;g.textAlign='center';g.fillStyle=on>0?'#ffe9a8':'#f2c14e';lab.forEach((s2,k)=>g.fillText(s2,cx,Y+10+fs+k*(fs+2)));
    // 台の板・みぞ・レバー
    g.fillStyle='rgba(0,0,0,.4)';g.fillRect(cx-pw/2+3,py+4,pw,ph);const pg=g.createLinearGradient(0,py,0,py+ph);pg.addColorStop(0,BRASS.lt);pg.addColorStop(1,BRASS.dk);g.fillStyle=pg;g.fillRect(cx-pw/2,py,pw,ph);
    g.fillStyle='#14110c';const sw=Math.max(8,pw*.2);rrect(cx-sw/2,py+ph*.16,sw,ph*.68,sw/2);g.fill();
    g.font='bold '+Math.max(8,Math.min(11,pw*.2))+'px '+FONT;g.fillStyle='#3a2a00';if(pw>=40){g.fillText('入',cx-pw*.32,py+ph*.24);g.fillText('切',cx-pw*.32,py+ph*.86)}
    const ky=py+ph*.5+(1-2*t)*ph*.3,kr=Math.max(7,Math.min(20,pw*.3));g.strokeStyle='#cfd5d2';g.lineWidth=Math.max(5,kr*.7);g.lineCap='round';g.beginPath();g.moveTo(cx,py+ph*.5);g.lineTo(cx,ky);g.stroke();g.lineCap='butt';
    const kg=g.createRadialGradient(cx-kr*.3,ky-kr*.3,1,cx,ky,kr);kg.addColorStop(0,'#ffffff');kg.addColorStop(1,'#8a918e');g.fillStyle=kg;g.beginPath();g.arc(cx,ky,kr,0,7);g.fill();
    // ランプと残りの秒
    const lx=cx+pw/2-(nar?4:-10),ly=py+(nar?-6:8),lr=nar?4:6;g.fillStyle=on>0?'#7dfc9a':cool>0?'#b0503c':'#3a4a40';g.beginPath();g.arc(lx,ly,lr,0,7);g.fill();if(on>0){g.fillStyle='rgba(125,252,154,.3)';g.beginPath();g.arc(lx,ly,lr*1.8,0,7);g.fill()}
    g.font='bold '+(nar?10:13)+'px '+FONT;g.fillStyle=on>0?'#7dfc9a':cool>0?'#ffb0a0':'#9fb2aa';g.fillText(on>0?(nar?'':'あと')+Math.ceil(on)+'秒':cool>0?'準備'+(nar?'':' ')+Math.ceil(cool)+(nar?'':'秒'):nar?'使える':'使えます（'+tm+'秒）',cx,Y+H-9);g.textAlign='left';
    mkHit(X+cw*i+2,Y+2,cw-4,H-4,a);if(dutyHi(a)){g.strokeStyle='#ffd27a';g.lineWidth=3;g.strokeRect(X+cw*i+3,Y+3,cw-6,H-6)}})}
// 出力のレバー：扇形の盤（速力通信機の受け手のような形）の上を、大きなレバーが動く。区切りをおすとその出力へ。黄の点線＝操艦の指示
function engLever(cx,cy,R){const sh=S.ship,O=DATA.orders,N=O.length,a0=-Math.PI*.89,a1=-Math.PI*.11,da=(a1-a0)/N,A=i=>a0+da*(i+.5),now=performance.now(),mis=sh.order!==sh.th;
  g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.moveTo(cx+4,cy+6);g.arc(cx+4,cy+6,R+31,a0-.03,a1+.03);g.closePath();g.fill();
  const rim=g.createLinearGradient(cx-R,cy-R,cx+R,cy);rim.addColorStop(0,BRASS.hi);rim.addColorStop(.5,BRASS.md);rim.addColorStop(1,BRASS.dk);g.fillStyle=rim;g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R+30,a0-.035,a1+.035);g.closePath();g.fill();g.fillStyle='#1b2321';g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R+26,a0-.02,a1+.02);g.closePath();g.fill();
  for(let i=0;i<N;i++){const s0=a0+da*i,s1=s0+da,on=i===sh.th,back=O[i].v<0;g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R,s0+.006,s1-.006);g.closePath();
    g.fillStyle=on?(back?'#e9a394':'#fff3c4'):back?'#b98478':'#d9d0b4';g.fill();g.strokeStyle='#2a2318';g.lineWidth=1.5;g.stroke();
    if(on){g.save();g.clip();g.fillStyle='rgba(63,174,90,.38)';g.fillRect(cx-R,cy-R,R*2,R);g.restore()}
    if(mis&&i===sh.order){g.strokeStyle=Math.floor(now/350)%2?'#ffd23a':'#b8860b';g.lineWidth=4;g.setLineDash([9,6]);g.beginPath();g.arc(cx,cy,R-4,s0+.03,s1-.03);g.stroke();g.beginPath();g.arc(cx,cy,R*.52,s0+.05,s1-.05);g.stroke();g.setLineDash([])}
    const a=A(i),lx=cx+Math.cos(a)*(R+13),ly=cy+Math.sin(a)*(R+13);g.save();g.translate(lx,ly);g.rotate(a+Math.PI/2);g.font='bold 17px '+FONT;g.textAlign='center';g.fillStyle=on?'#ffe36a':back?'#ff9a8a':'#e8e0c4';g.fillText(O[i].n,0,6);g.restore();
    const hx=cx+Math.cos(a)*R*.86,hy=cy+Math.sin(a)*R*.86,hw=R*.5;mkHit(hx-hw/2,hy-hw/2,hw,hw,'th:'+i);
    if(dutyHi('th:'+i)){g.strokeStyle='#ffd27a';g.lineWidth=4;g.beginPath();g.arc(cx,cy,R+3,s0,s1);g.stroke()}}
  // 中の黒い扇と目盛り
  g.fillStyle='#14110c';g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R*.5,a0,a1);g.closePath();g.fill();g.strokeStyle='rgba(240,225,180,.55)';g.lineWidth=1;for(let i=0;i<=N*4;i++){const a=a0+(a1-a0)*i/(N*4);g.beginPath();g.moveTo(cx+Math.cos(a)*R*.5,cy+Math.sin(a)*R*.5);g.lineTo(cx+Math.cos(a)*R*(i%4?.46:.42),cy+Math.sin(a)*R*(i%4?.46:.42));g.stroke()}
  // レバー（鋼の棒と、木の握り）
  mkStep('ength',sh.th);const la=mkEase('englv',A(sh.th),9),ex=cx+Math.cos(la)*(R-4),ey=cy+Math.sin(la)*(R-4);
  g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=R*.1;g.lineCap='round';g.beginPath();g.moveTo(cx+4,cy+5);g.lineTo(ex+4,ey+5);g.stroke();
  const lg=g.createLinearGradient(cx,cy-R,cx+R*.2,cy);lg.addColorStop(0,'#e3e7e4');lg.addColorStop(1,'#6a7370');g.strokeStyle=lg;g.lineWidth=R*.085;g.beginPath();g.moveTo(cx,cy);g.lineTo(ex,ey);g.stroke();g.lineCap='butt';
  g.save();g.translate(ex,ey);g.rotate(la+Math.PI/2);const hg=g.createLinearGradient(-R*.09,0,R*.09,0);hg.addColorStop(0,'#3a2412');hg.addColorStop(.45,'#a8703c');hg.addColorStop(1,'#2a1a0c');g.fillStyle=hg;rrect(-R*.085,-R*.02,R*.17,R*.3,R*.07);g.fill();g.fillStyle=BRASS.md;g.fillRect(-R*.09,R*.27,R*.18,R*.04);g.restore();
  const cg=g.createRadialGradient(cx-4,cy-5,1,cx,cy,R*.13);cg.addColorStop(0,BRASS.hi);cg.addColorStop(1,BRASS.dk);g.fillStyle=cg;g.beginPath();g.arc(cx,cy,R*.12,Math.PI,0);g.closePath();g.fill()}
// 班の水兵のピクトグラム：白＝持ち場にいる、応急班の色＝応援に出した、灰色＝負傷、暗い色に赤い×＝戦死。下の［−］［＋］で応援に出す・もどす
const CPC={ok:'#f4f4ee',hurt:'#8b908d',dead:'#3b4146',x:'#ff2a2a'};
// 戦死の印：赤い×（名簿の札と同じ）
function cpX(x,y,w,h){g.save();g.strokeStyle=CPC.x;g.lineCap='round';g.lineWidth=Math.max(1.6,Math.min(w,h)*.16);g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y+h);g.moveTo(x+w,y);g.lineTo(x,y+h);g.stroke();g.restore()}
// 班の人：持ち場にいる ok・ほかへ回した lent（行き先の色）・ほかから来た help（もとの色）・負傷 hurt・戦死 dead
// ピクトグラムの色（先生 2026-12-17「はじめから自分の役割の色。別の班に移動した際には、着いたらその班の色。×は戦死だけでなく死傷に」）
// 色＝いまいる持ち場の班の色。ただし行き先へ歩いている間（着くまで）は、もとの班の色のまま点滅する（st 'go'）。負傷・戦死はどちらも赤い×（負傷は灰色の体、戦死は暗い体）
function cpArrived(S,m){if(m.div==='dc')return !(m.path&&m.path.length);const V=S.SH.divs[m.div];return !V||atRoom(S,m,V.home)}
function cpList(types){const SH=S.SH,hs=new Set((S.hurt||[]).map(h=>h.id)),L=[],n={ok:0,lent:0,hurt:0,dead:0,help:0,go:0},tc=d=>d==='dc'?DATA.crewCol.dc:(SH.divs[d]||{}).col||'#cccccc';
  for(const m of S.crew){if(m.promoted)continue;const o=m.orig||m.div,mine=types.includes(crewT(S,o)),here=types.includes(crewT(S,m.div));
    if(mine){const st=m.alive?(here?'ok':'lent'):hs.has(m.id)?'hurt':'dead';n[st]++;const go=m.alive&&m.div!==o&&!cpArrived(S,m);if(go)n.go++;L.push({st,go,col:m.alive?(go?tc(o):tc(m.div)):CPC[st]})}
    else if(m.alive&&here){n.help++;const go=!cpArrived(S,m);if(go)n.go++;L.push({st:'help',go,col:go?tc(o):tc(m.div)})}}
  const od={ok:0,lent:1,help:1,hurt:2,dead:3};L.sort((a,b)=>od[a.st]-od[b.st]);return{L,n}}
// 回す行き先（DATA.xfer.to のうち、この船にある持ち場。同じ種類は持ち場が2つ以上のとき「ほかの砲塔」）
const XF={};
function xfDests(t){const X=DATA.xfer,has=d=>d==='dc'||Object.keys(S.SH.divs).some(k=>k!=='dc'&&S.SH.divs[k].t===d&&roomOk(S,k)),cnt=d=>Object.keys(S.SH.divs).filter(k=>k!=='dc'&&S.SH.divs[k].t===d&&roomOk(S,k)).length;
  return X.to.filter(d=>d===t?(d!=='dc'&&X.same[d]&&cnt(d)>1):has(d))}
function xfDest(t){const L=xfDests(t);if(!L.includes(XF[t]))XF[t]=L[0];return XF[t]}
function xfName(t,d){const X=DATA.xfer;return d===t?X.same[d]:X.n[d]}
function cpIcon(x,y,s,col){g.fillStyle=col;g.beginPath();g.arc(x+s/2,y+s*.3,s*.24,0,7);g.fill();g.beginPath();g.arc(x+s/2,y+s*.9,s*.32,Math.PI,0);g.lineTo(x+s*.76,y+s*1.62);g.lineTo(x+s*.24,y+s*1.62);g.closePath();g.fill()}
function crewPic(x,y,w,h,title,types,lendKey){const P=cpList(types),n=P.L.length,N=P.n,lend=!!lendKey,small=w<150,tight=h<100;
  g.fillStyle='rgba(0,0,0,.3)';rrect(x,y,w,h,6);g.fill();g.font='bold 13px '+FONT;g.textAlign='left';g.fillStyle='#f2c14e';g.fillText(title,x+7,y+16);g.fillStyle='#e8eef4';g.textAlign='right';g.fillText((N.ok+(N.help||0))+'人',x+w-7,y+16);g.textAlign='left';
  // 内わけ（小さな四角と人数）
  if(!tight){let lx=x+7;const ly=y+30;for(const [c,v,t] of [[CPC.hurt,N.hurt,'負傷'],[CPC.dead,N.dead,'戦死'],['#4dd0e1',N.lent,'ほかへ'],['#b39ddb',N.help,'応援'],['#ffd27a',N.go,'移動中']]){if((t==='ほかへ'||t==='応援'||t==='移動中')&&!v)continue;g.fillStyle=c;g.fillRect(lx,ly-8,8,8);if(c===CPC.dead||c===CPC.hurt)cpX(lx,ly-8,8,8);g.font='bold 10px '+FONT;g.fillStyle=v?'#e8eef4':'#7f8f88';const s2=(small?'':t+' ')+v;g.fillText(s2,lx+11,ly);lx+=15+g.measureText(s2).width+(small?4:8)}}
  const stack=lend&&w-2*(small?26:34)-16<56,gy=y+(tight?22:36),gh=h-(tight?22:36)-(lend?(stack?62:34):6),gw=w-12;let s=18;for(;s>4;s-=.5){if(Math.floor(gw/s)*Math.floor(gh/(s*1.75))>=n)break}const cols=Math.max(1,Math.floor(gw/s));
  const blink=.45+.4*Math.abs(Math.sin(performance.now()/260));
  P.L.forEach((p,i)=>{const ix=x+6+(i%cols)*s+s*.08,iy=gy+Math.floor(i/cols)*s*1.75,is=s*.84;if(p.go){g.save();g.globalAlpha=blink}cpIcon(ix,iy,is,p.col);if(p.go)g.restore();if(p.st==='dead'||p.st==='hurt')cpX(ix+is*.08,iy+is*.15,is*.84,is*1.3)});
  if(lend){const yy=y+h-31,bw=stack?Math.floor((w-14)/2):small?26:34,d=xfDest(lendKey);if(!d)return;const mw=w-2*bw-16,nm=xfName(lendKey,d);
    kBtn(x+5,yy,bw,26,'−','crew:'+lendKey+':-1',{fs:16});kBtn(x+w-bw-5,yy,bw,26,'＋','crew:'+lendKey+':1',{fs:16});
    if(stack)kBtn(x+5,yy-28,w-10,24,nm+' ▸','xd:'+lendKey,{fs:nm.length>4?10:11});
    else kBtn(x+bw+8,yy,mw,26,(small?'':mw>150?'行き先：':'')+nm+(small?'':'へ')+' ▸','xd:'+lendKey,{fs:small||nm.length>4?11:12})}}
// 役ごとの応援（先生 2026-12-17「整備なら（−1 戦闘 ＋1）（−1 機関 ＋1）（−1 操艦 ＋1）をピクトグラムの下に。いつでも動かせ、負傷・戦死していなければ引き上げられる」）
// 1行＝1つの役。左の［−1］＝その役へ出している人を1人もどす、右の［＋1］＝1人を応援に出す（その役のいちばん人の足りない持ち場へ）。まん中＝役の名前と、いま出している人数。
// 出せる人がいない・もどせる人がいないときはボタンをうすくする。操作名 sup:自分の役:相手の役:±1（act.supOut・act.supBack）
const SUPR=['mech','gun','eng','helm'];
function supTo(fr){return S?SUPR.filter(to=>to!==fr&&supDivs(S,DATA.xfer.role[to]).length):[]}
// o.rh＝行の高さ、o.gap＝行の間、o.cols＝横に並べる数（広い盤では横に並べる）。かいた高さを返す
function supRows(x,y,w,fr,o){o=o||{};const rh=o.rh||28,gap=o.gap==null?3:o.gap,L=supTo(fr),cols=Math.max(1,Math.min(L.length,o.cols||1)),cw=(w-(cols-1)*6)/cols,X=DATA.xfer,can=!!supPick(S,fr);
  L.forEach((to,i)=>{const xx=x+(i%cols)*(cw+6),yy=y+Math.floor(i/cols)*(rh+gap),bw=Math.max(30,Math.min(52,Math.floor(cw*.27))),n=supOut0(S,fr,to).length,dst=!!supDst(S,to);
    // 台（トグルスイッチの板）：出している人がいると水色のふち
    g.fillStyle='rgba(0,0,0,.38)';rrect(xx,yy,cw,rh,rh/2);g.fill();g.strokeStyle=n?'#4dd0e1':'rgba(201,214,208,.25)';g.lineWidth=n?2:1;rrect(xx,yy,cw,rh,rh/2);g.stroke();
    const fs=rh<26?12:14;kBtn(xx+1,yy+1,bw,rh-2,'−1','sup:'+fr+':'+to+':-1',{fs});kBtn(xx+cw-bw-1,yy+1,bw,rh-2,'＋1','sup:'+fr+':'+to+':1',{fs});
    if(!n){g.fillStyle='rgba(20,24,24,.62)';rrect(xx+1,yy+1,bw,rh-2,5);g.fill()}if(!can||!dst){g.fillStyle='rgba(20,24,24,.62)';rrect(xx+cw-bw-1,yy+1,bw,rh-2,5);g.fill()}
    mkHit(xx+bw+2,yy,cw-2*bw-4,rh,'supc:'+fr+':'+to);if(SUPC.fr===fr&&SUPC.to===to&&supCardOn()){g.strokeStyle='#ffd27a';g.lineWidth=2;rrect(xx+bw+3,yy+2,cw-2*bw-6,rh-4,5);g.stroke()}
    const mx=xx+cw/2,mid=yy+rh/2+5,mw=cw-2*bw,nm=X.rn[to]+(mw>=130?'へ応援':'')+' ▸';g.textAlign='center';g.font='bold '+(mw<70?12:13)+'px '+FONT;
    if(mw>=80){g.fillStyle='#ffe9a8';g.fillText(nm,mx-(mw>=130?16:12),mid);g.fillStyle=n?'#4dd0e1':'#7f8f88';g.fillText(n+'人',mx+(mw>=130?40:22),mid)}
    else{g.fillStyle=n?'#4dd0e1':'#ffe9a8';g.fillText(nm+(n?' '+n:''),mx,mid)}
    g.textAlign='left'});
  return Math.ceil(L.length/cols)*(rh+gap)-gap}
function supH(fr,o){o=o||{};const rh=o.rh||28,gap=o.gap==null?3:o.gap,k=Math.ceil(supTo(fr).length/Math.max(1,o.cols||1));return k?k*(rh+gap)-gap:0}
// 応援の札（先生 2026-12-17「それでいきましょう」）：行の役の名前をおすと、その役の持ち場（砲塔・対空砲座・機関室など）が札で開き、持ち場ごとに −1・＋1。
// 自分の役の中で回すときは、班のピクトグラムをおす（持ち場が2つ以上の役だけ）。札は戦闘を止めない。0.5秒ごとに書きなおす
const SUPC={fr:null,to:null};
function supCardOn(){const b=document.getElementById('supCard');return !!b&&b.style.display==='block'}
// 持ち場ごとの行（スマホの札も使う）。data-s＝panelAct の名前
function supCardRows(fr,to){const X=DATA.xfer,SH=S.SH,F=X.role[fr],T=X.role[to],same=fr===to,ds=supDivs(S,T),here=d=>S.crew.filter(m=>m.alive&&m.div===d&&!m.dep&&!m.promoted).length;
  let h='';for(const d of ds){const nm=d==='dc'?'応急班':SH.divs[d].n,need=d==='dc'?0:SH.divs[d].need,mine=S.crew.filter(m=>m.alive&&!m.dep&&!m.promoted&&m.div===d&&m.orig!==d&&F.includes(crewT(S,m.orig))).length,can=!!supPick(S,fr,d);
    h+='<div class="row"><button data-s="supa:'+fr+':'+d+':-1"'+(mine?'':' disabled')+'>−1</button><span class="nm">'+nm+'<small>'+here(d)+(need?'／'+need:'')+'人'+(mine?'　'+(same?'回した人':'応援')+' <b>'+mine+'人</b>':'')+'</small></span><button data-s="supa:'+fr+':'+d+':1"'+(can?'':' disabled')+'>＋1</button></div>'}
  return h}
function supCardHead(fr,to){const X=DATA.xfer;return fr===to?X.rn[fr]+'の班を、'+X.rn[fr]+'のほかの持ち場へ回す':X.rn[fr]+'の班から、'+X.rn[to]+'の持ち場へ応援を出す'}
function supCard(fr,to){let b=document.getElementById('supCard');
  if(!b){b=document.createElement('div');b.id='supCard';document.body.appendChild(b);
    const st=document.createElement('style');st.textContent=`#supCard{position:fixed;z-index:9000;display:none;background:#132131;border:2px solid #4dd0e1;border-radius:10px;padding:8px 12px;font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;color:#e8eef4;box-shadow:0 6px 24px rgba(0,0,0,.6);max-height:70vh;overflow-y:auto}
#supCard .hd{font-weight:700;color:#f2c14e;font-size:15px;margin:2px 30px 6px 0}#supCard .row{display:flex;align-items:center;gap:8px;margin:4px 0}
#supCard .nm{flex:1;min-width:150px;font-weight:700;color:#ffe9a8;font-size:14px;display:flex;flex-direction:column;align-items:center}#supCard .nm small{font-size:12px;color:#c9d6d0;font-weight:400}#supCard .nm b{color:#4dd0e1}
#supCard button{font:inherit;font-weight:700;font-size:16px;min-height:34px;min-width:58px;border-radius:8px;border:2px solid #8a6a2a;background:#3a2e14;color:#ffe9a8;cursor:pointer}#supCard button:disabled{opacity:.35;cursor:default}
#supCard .x{position:absolute;right:6px;top:4px;min-width:32px;min-height:30px;border-color:#44607c;background:#1d3247;color:#e8eef4;font-size:14px}#supCard .nt{font-size:11px;color:#9fb2aa;margin-top:4px}`;document.head.appendChild(st);
    b.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-s]');if(t&&!t.disabled){panelAct(t.dataset.s);supCard()}else if(e.target.closest('.x'))supCardClose()})}
  if(fr){if(SUPC.fr===fr&&SUPC.to===to&&supCardOn())return supCardClose();SUPC.fr=fr;SUPC.to=to;b.style.display='block'}
  if(!supCardOn())return;if(!S||S.over||scr!=='battle'||auto[role]||role!==SUPC.fr||!CON.on)return supCardClose();
  b.innerHTML='<button class="x">✕</button><div class="hd">'+supCardHead(SUPC.fr,SUPC.to)+'</div>'+supCardRows(SUPC.fr,SUPC.to)+'<div class="nt">＋1＝1人を出す　−1＝1人を引き上げる（負傷・戦死した人は引き上げられません）</div>';
  // 下の操作盤のすぐ上・まん中に置く
  const a=document.getElementById('app').getBoundingClientRect(),k=a.width/CW,w=b.offsetWidth,hgt=b.offsetHeight;b.style.left=Math.max(4,Math.min(innerWidth-w-4,a.left+(CW-300)/2*k-w/2))+'px';b.style.top=Math.max(4,a.top+(CH-CON.bot-22)*k-hgt)+'px'}
function supCardClose(){const b=document.getElementById('supCard');if(b)b.style.display='none';SUPC.fr=SUPC.to=null}
setInterval(()=>{if(supCardOn())supCard()},500);
// 班のピクトグラムをおすと、自分の役の中で回す札（持ち場が2つ以上のとき）
function supPicHit(x,y,w,h,fr){if(!S||supDivs(S,DATA.xfer.role[fr]).length<2)return;mkHit(x,y,w,h,'supc:'+fr+':'+fr);if(w<150){g.font='bold 12px '+FONT;g.fillStyle='#9fb2aa';g.textAlign='right';g.fillText('⇄',x+w-5,y+h-4);g.textAlign='left';return}g.font='bold 11px '+FONT;g.fillStyle='#9fb2aa';g.textAlign='right';g.fillText('おすと回せます',x+w-7,y+h-5);g.textAlign='left'}
{const _pa=panelAct;panelAct=function(a){if(typeof a==='string'&&a.startsWith('supc:')){if(!S)return;const q=a.split(':');if(typeof TRAIL!=='undefined'&&TRAIL.on&&typeof tuSup==='function'){tuSup(true,q[2]);return}supCard(q[1],q[2]);return}
  if(typeof a==='string'&&a.startsWith('supa:')){if(!S||S.over||auto[role])return;if(S.pc&&!atStation(S,role)){if(typeof pcWarn==='function')pcWarn();return}
    const q=a.split(':');if(+q[3]>0)act.supAt(S,q[1],q[2],role);else act.supBackAt(S,q[1],q[2],role);return}
  return _pa.apply(this,arguments)}}
{const _pa=panelAct;panelAct=function(a){if(typeof a==='string'&&a.startsWith('sup:')){if(!S||S.over||auto[role])return;if(S.pc&&!atStation(S,role)){if(typeof pcWarn==='function')pcWarn();return}
    const q=a.split(':');if(+q[3]>0)act.supOut(S,q[1],q[2],role);else act.supBack(S,q[1],q[2],role);return}
  return _pa.apply(this,arguments)}}
{const _pa=panelAct;panelAct=function(a){if(typeof a==='string'&&a.startsWith('xd:')){if(!S)return;const t=a.slice(3),L=xfDests(t);XF[t]=L[(L.indexOf(xfDest(t))+1)%L.length];return}
  if(typeof a==='string'&&a.startsWith('crew:')){if(!S||S.over||auto[role])return;if(S.pc&&!atStation(S,role)){if(typeof pcWarn==='function')pcWarn();return}
    const q=a.split(':');if(+q[2]>0){const d=xfDest(q[1]);if(d)act.xfer(S,q[1],d,role)}else act.xback(S,q[1],role);return}
  return _pa.apply(this,arguments)}}
// 機関の操作盤（下の段）：大きな出力のレバー・動力の配分・機関班
function engConsole2(){const sh=S.ship,y0=CH-CON.bot-16,X=8,W=CW-300-16;brPlate(X,y0,W,CON.bot+12,'機関の操作盤');
  ENGTK.forEach((r,i)=>{CBTN.push({x:r.x,y:r.y,w:r.w,h:r.h,fn:()=>panelAct('tank:'+i)});if((window.TUTHIL||[]).includes('tank:'+i)&&Math.floor(performance.now()/500)%2){g.strokeStyle='#ffd27a';g.lineWidth=3;g.strokeRect(r.x-2,r.y-2,r.w+4,r.h+4)}});
  
  // 動力の配分
  let x=X+28,y=y0+40;kHead(x,y,'動力の配分');const S2=sh.shares;kText(x,y+28,'推進',"#c9d6d0",13);kText(x+90,y+28,Math.round(S2.prop*100)+'%（残り）','#e8eef4',14,true);
  [['砲塔','gun'],['ポンプ','pump']].forEach(([n,k],i)=>{const yy=y+48+i*44;kText(x,yy+22,n,'#c9d6d0',13);kBtn(x+56,yy,40,32,'−','sh:'+k+':-1',{fs:18});kText(x+108,yy+22,Math.round(S2[k]*100)+'%','#e8eef4',15,true);kBtn(x+156,yy,40,32,'＋','sh:'+k+':1',{fs:18})});
  // 機関班
  x=X+262;{const w=Math.min(720,X+W-x-10),o={rh:30,gap:3,cols:w>=420?3:1},sh=supH('eng',o);crewPic(x,y0+28,w,152-sh-4,'機関班',['engine']);supPicHit(x,y0+28,w,152-sh-4,'eng');supRows(x,y0+28+152-sh,w,'eng',o)}}
// ===== 医務室の札（先生 2026-12-17「医務室をクリックすると医務室で治療中の兵士の一覧が見られるように」） =====
// 整備の図の医務室をおすと開く（その医務室に応急班の仕事＝★優先の対象があるときは、今までどおり★優先）。手当て中の人（名前・持ち場・傷の重さ・手当ての進み）と、
// まだ運ばれていない負傷者の数を出す。0.5秒ごとに書きなおす。戦闘は止めない。見た目だけ（計算は rules_sim.js の hurtStep・DATA.med）
const BAYC={id:null,hit:[]};
function bayCardOn(){const b=document.getElementById('bayCard');return !!b&&b.style.display==='block'}
function bayRows(id){const M=DATA.med,L=(S.hurt||[]).filter(h=>h.bay===id),doc=S.crew.filter(m=>m.alive&&m.div===id).length;
  const dn=d=>{const V=S.SH.divs[d];return d==='dc'?'応急班':V?V.n:'艦橋'};
  let h='<div class="sub">医官・衛生兵 '+doc+'人'+(doc?'':'（いないので手当てが止まっています）')+'　手当て中 '+L.length+'人</div>';
  if(!L.length)h+='<div class="nt">いま、この医務室で手当てを受けている水兵はいません。</div>';
  for(const q of L){const m=hurtM(S,q),P=m&&typeof crewProfile==='function'?crewProfile(m):{name:'水兵'},need=q.sev==='L'?M.healL:M.healH,f=Math.min(1,q.heal/need),col=q.col||'#cfd8dc';
    h+='<div class="row"><span class="pn" style="border-color:'+col+'">'+P.name+'</span><span class="dv">'+(m?dn(m.orig||m.div):'')+'</span><span class="sv '+(q.sev==='L'?'l':'h')+'">'+(q.sev==='L'?'軽い傷':'重い傷')+'</span>'+
      (q.stay?'<span class="st">手当てずみ・安静（もどれません）</span>':'<span class="bar"><i style="width:'+Math.round(f*100)+'%"></i></span><span class="pc">'+Math.round(f*100)+'%</span>')+'</div>'}
  const wait=(S.hurt||[]).filter(q=>!q.bay&&q.by===null).length,carry=(S.hurt||[]).filter(q=>!q.bay&&q.by!==null).length;
  if(wait||carry)h+='<div class="nt">ほかに、倒れたまま運ばれるのを待つ人 '+wait+'人・担架で運ばれている人 '+carry+'人</div>';
  return h}
function bayCard(id){let b=document.getElementById('bayCard');
  if(!b){b=document.createElement('div');b.id='bayCard';document.body.appendChild(b);
    const st=document.createElement('style');st.textContent=`#bayCard{position:fixed;z-index:9000;display:none;background:#132131;border:2px solid #e57373;border-radius:10px;padding:8px 12px;font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;color:#e8eef4;box-shadow:0 6px 24px rgba(0,0,0,.6);max-height:60vh;overflow-y:auto;min-width:380px}
#bayCard .hd{font-weight:700;color:#f2c14e;font-size:15px;margin:2px 34px 4px 0}#bayCard .sub{font-size:12px;color:#c9d6d0;margin-bottom:4px}#bayCard .row{display:flex;align-items:center;gap:8px;margin:3px 0;font-size:13px}
#bayCard .pn{min-width:84px;font-weight:700;color:#ffe9a8;border-left:5px solid;padding-left:5px}#bayCard .dv{min-width:76px;color:#c9d6d0;font-size:12px}#bayCard .sv{min-width:52px;font-weight:700}#bayCard .sv.l{color:#ffd27a}#bayCard .sv.h{color:#ff8a7a}
#bayCard .bar{flex:1;min-width:70px;height:8px;background:#0b0f0d;border-radius:4px;overflow:hidden}#bayCard .bar i{display:block;height:100%;background:#81c784}#bayCard .pc{min-width:34px;text-align:right;color:#9fe0b0;font-size:12px}#bayCard .st{color:#9fb2aa;font-size:12px}
#bayCard .x{position:absolute;right:6px;top:4px;min-width:32px;min-height:30px;border:2px solid #44607c;border-radius:8px;background:#1d3247;color:#e8eef4;font:inherit;font-size:14px;cursor:pointer}#bayCard .nt{font-size:11px;color:#9fb2aa;margin-top:4px}`;document.head.appendChild(st);
    b.addEventListener('click',e=>{if(e.target.closest('.x'))bayCardClose()})}
  if(id){if(BAYC.id===id&&bayCardOn())return bayCardClose();BAYC.id=id;b.style.display='block'}
  if(!bayCardOn())return;const r=S&&S.SH.byId[BAYC.id];if(!S||!r||S.over||scr!=='battle')return bayCardClose();
  b.innerHTML='<button class="x">✕</button><div class="hd">'+r.n+'で手当てを受けている水兵</div>'+bayRows(BAYC.id);
  const a=document.getElementById('app').getBoundingClientRect(),k=a.width/CW,w=b.offsetWidth,hgt=b.offsetHeight;b.style.left=Math.max(4,Math.min(innerWidth-w-4,a.left+(CW-300)/2*k-w/2))+'px';b.style.top=Math.max(4,a.top+(CH-CON.bot-22)*k-hgt)+'px'}
function bayCardClose(){const b=document.getElementById('bayCard');if(b)b.style.display='none';BAYC.id=null}
setInterval(()=>{if(bayCardOn())bayCard()},500);
{const _pa=panelAct;panelAct=function(a){if(typeof a==='string'&&a.startsWith('bay:')){if(!S)return;bayCard(a.slice(4));return}return _pa.apply(this,arguments)}}
// 整備の図：医務室の上に「おすと一覧」の印と押せる所（★優先の仕事がある医務室は、★優先が先）
{const _dp=drawPlan;drawPlan=function(box){const o=_dp(box);BAYC.hit=[];try{if(o&&S&&!S.over&&!S.sink&&!S.blow){const A=(S.dc&&S.dc.asg)||{};
  for(const r of S.SH.rooms){if(r.t!=='sickbay')continue;const q=roomRect(r,o),n=(S.hurt||[]).filter(h=>h.bay===r.id).length;if(q.x>CW||q.x+q.w<0)continue;
    const t='✚ '+n+'人',fs=o.cs>=30?12:10;g.font='bold '+fs+'px '+FONT;const tw=g.measureText(t).width+10,tx=q.x+q.w-tw-3,ty=q.y+3;g.fillStyle=BAYC.id===r.id&&bayCardOn()?'rgba(229,115,115,.95)':'rgba(120,30,30,.85)';rrect(tx,ty,tw,fs+6,4);g.fill();g.fillStyle='#fff';g.textAlign='left';g.fillText(t,tx+5,ty+fs+1);
    if(!(grpOn()&&A[r.id]))BAYC.hit.push([q.x,q.y,q.w,q.h,'bay:'+r.id])}}}catch(e){}return o}}
// 押せる所は、整備の画面の押す所を作りなおす mechExtras のあとに足す
{const _me=mechExtras;mechExtras=function(){_me.apply(this,arguments);for(const h of BAYC.hit)mkHit(...h);BAYC.hit=[]}}

// ===== 弾薬の補給艇をたのむボタン（整備の操作盤。計算は rules_sim.js の act.magSup・magSupStep、数は DATA.magAmmo.sup）=====
// ボタンの文字で今のようすを出す：のこり回数・向かっている（あと何秒）・横づけを待っている（微速に）・積みこみ中
function magSupBtn(x,y,w,h){if(!S||!S.magN||!S.SH.mags.length)return;const U=S.sup||{n:0,st:0},C=DATA.magAmmo.sup,tot=magSum(S),cap=S.SH.mags.length*S.magCap;let t,o={fs:11};
  if(U.st===1)t='補給艇が来るまで あと'+Math.max(0,Math.ceil(U.t-S.t))+'秒';
  else if(U.st===2){const slow=S.ship.spd<=DATA.ship.maxSpeed*C.spdK;t=slow?'積みこみ中 あと'+U.amt+'発':'微速に！補給艇が待っています';if(!slow)o.red=Math.floor(performance.now()/400)%2===0;else o.on=true}
  else if(S.mag!=null)t='連戦：補給できません';else if(U.n<=0)t='補給艇：もうたのめません';else t='補給艇をたのむ（のこり'+U.n+'回）';
  kBtn(x,y,w,h,t,'magsup',o)}
