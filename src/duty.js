// ===== 役ごとの小さなゲーム（先生 2026-12-15「操艦の弾よけのように、機関と整備にも、うまくやると船に良いことが起きるものを」） =====
// 機関＝ボイラーの圧力（計器盤の右上）：燃料の弁・給水の弁のハンドルを回し、圧力の針と水位を緑の帯に保つと、出力が上がる。
// 整備＝被害の見張り盤（全体図の左）：新しい火災・穴の知らせが出ている間に応急班を送ると、その区画の被害の広がりをおさえる。
// ここは見た目と操作だけ。計算は rules_sim.js の boilerStep・watchStep、数は DATA.boiler・DATA.watch。
const DUTY={bx:896,by:14,wx:10,wy:172,ww:252,ok:0,miss:0,flash:0,missT:0};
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
function dutyBoiler(){if(typeof mkTick==='function')mkTick();const B=DATA.boiler,b=boilerOf(S),sh=S.ship,X=DUTY.bx,Y=DUTY.by,W=454,H=158;
  g.fillStyle='rgba(6,10,9,.38)';rrect(X,Y,W,H,8);g.fill();g.strokeStyle='rgba(214,180,100,.5)';g.lineWidth=1;rrect(X+.5,Y+.5,W-1,H-1,8);g.stroke();
  // 圧力計（緑の帯＝良い蒸気、赤＝危険）
  {const y0=BRASS.yel;BRASS.yel='#3fae5a';brGauge(X+68,Y+78,60,{key:'bp'+B.green+B.red,a0:-130,a1:130,min:0,max:100,major:20,minor:5,yel:[B.green],red:[[B.red,100]],title:'圧力'},b.p,{read:String(Math.round(b.p)),warn:b.p>B.red,rc:b.p>B.red?'#ff8a7a':boilerIn(S)?'#9fe0b0':'#ffe9a8'});BRASS.yel=y0}
  // 水位計（たてのガラス管）
  {const x=X+146,y=Y+30,w=20,h=106,f=Math.max(0,Math.min(1,b.w/100)),ok=b.w>=B.water[0]&&b.w<=B.water[1];kText(x-2,Y+20,'水位',ok?'#9fe0b0':'#ffd27a',12,true);
    const gr=g.createLinearGradient(x-4,0,x+w+4,0);gr.addColorStop(0,BRASS.dk);gr.addColorStop(.5,BRASS.hi);gr.addColorStop(1,BRASS.dk);g.fillStyle=gr;g.fillRect(x-4,y-5,w+8,h+10);
    g.fillStyle='#0d1114';g.fillRect(x,y,w,h);const wy=y+h*(1-f)+Math.sin(performance.now()/260)*1.2;g.fillStyle=ok?'#3fa9de':'#d9a13a';g.fillRect(x,wy,w,y+h-wy);g.fillStyle='rgba(255,255,255,.45)';g.fillRect(x,wy,w,2);
    g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x+3,y,4,h);
    // 緑の帯の印
    const y1=y+h*(1-B.water[1]/100),y2=y+h*(1-B.water[0]/100);g.fillStyle='#3fae5a';g.fillRect(x+w+6,y1,5,y2-y1);g.strokeStyle='rgba(240,225,180,.6)';g.lineWidth=1;for(let i=0;i<=10;i++){const yy=y+h*i/10+.5;g.beginPath();g.moveTo(x-9,yy);g.lineTo(x-(i%5?5:2),yy);g.stroke()}}
  // 2つの弁のハンドル（左半分＝しめる、右半分＝ひらく）
  [['f','燃料の弁',b.fv,X+232],['w','給水の弁',b.wv,X+332]].forEach(([k,n,v,x])=>{const y=Y+72,r=29;kText(x-26,Y+20,n,'#f2c14e',12,true);
    mkHandWheel(x,y,r,v*.63,'bv'+k,'bv:'+k+':-1','bv:'+k+':1');
    g.font='bold 15px '+FONT;g.textAlign='center';g.fillStyle='rgba(255,243,196,.9)';g.fillText('◀',x-r-10,y+6);g.fillText('▶',x+r+10,y+6);g.textAlign='left';
    mkRead(x-24,Y+112,48,v+' / 10',b.man?'#ffd27a':'#9fb2aa');
    for(const d of [-1,1])if(dutyHi('bv:'+k+':'+d)){g.strokeStyle='#ffd27a';g.lineWidth=3;g.strokeRect(d<0?x-r*1.2-2:x,y-r*1.2-2,r*1.2+2,r*2.4+4)}});
  // 出力のボーナス
  {const x=X+384,pc=Math.round((boilerK(S)-1)*100);kText(x,Y+20,'出力',pc>0?'#9fe0b0':'#c9d6d0',12,true);mkRead(x,Y+28,62,(pc>0?'＋':'±')+pc+'%',pc>0?'#9fe0b0':'#c9d6d0');
    kBar(x,Y+56,62,8,b.q,'#3fae5a');kText(x,Y+78,'良い蒸気',"#9fb2aa",10);
    if(b.man)kBtn(x-4,Y+94,70,34,'まかせる','bauto',{fs:12});else{kText(x,Y+106,'水兵が',"#9fb2aa",11);kText(x,Y+120,'調整中',"#9fb2aa",11)}}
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
  if(!n){kText(X+14,Y+44,'新しい被害はありません。','#9fe0b0',12,true);kText(X+14,Y+60,'知らせをおすと応急班を送ります。',"#9fb2aa",11)}
  W.L.forEach((a,i)=>{const y=Y+30+i*rh,left=Math.max(0,1-(S.t-a.t0)/Z.time),col=left>.5?'#3fae5a':left>.25?'#e0a13a':'#e0503c',bl=Math.floor(now/300)%2;
    g.fillStyle=bl?'rgba(70,30,24,.9)':'rgba(40,24,22,.9)';rrect(X+8,y,Wd-16,rh-4,5);g.fill();g.strokeStyle=col;g.lineWidth=2;rrect(X+8,y,Wd-16,rh-4,5);g.stroke();
    if(a.k==='fire')plFlame(X+24,y+15,18);else plDrop(X+24,y+15,16);
    const t=dutyWatchN(a);kText(X+40,y+15,t.length>11?t.slice(0,10)+'…':t,'#fff',13,true);kText(X+Wd-70,y+15,watchSend(S,a)+'人送る','#ffd27a',12,true);
    g.fillStyle='#0b0f0d';g.fillRect(X+40,y+21,Wd-58,6);g.fillStyle=col;g.fillRect(X+40,y+21,(Wd-58)*left,6);
    mkHit(X+8,y,Wd-16,rh-4,'wgo:'+a.id);if(dutyHi('wgo:'+a.id)){g.strokeStyle='#ffd27a';g.lineWidth=4;rrect(X+5,y-3,Wd-10,rh+2,7);g.stroke()}});
  const fy=Y+H-9,fo=now-DUTY.flash<1500,fm=now-DUTY.missT<1500;kText(X+14,fy,'すばやい初動 '+W.ok+'回',fo?'#7dfc9a':'#c9d6d0',12,fo);kText(X+150,fy,'おくれ '+W.miss+'回',fm?'#ff8a7a':'#9fb2aa',12,fm)}
{const _dm=drawMech;drawMech=function(){_dm();if(CON.on&&role==='mech'&&S&&!S.over&&planOn())dutyWatch()}}
{const _de=drawEng;drawEng=function(){_de();if(role==='eng'&&S&&!S.over&&CON.on){CBTN.role='eng';dutyBoiler()}}}
