// ===== 機械の操作部品（先生 2026-12-14「メカをいじっている感じに」） =====
// ハンドル（方向キーで回る）・木の舵輪・段を切りかえるつまみ・上下のレバー・押しボタン・切りかえスイッチ。
// どれもキャンバスにかき、おす所を CBTN に入れる（panelAct と同じ動き）。動きはなめらかに追いかける（MK.cur）。
const MK={cur:{},press:{},last:performance.now(),dt:0,click:{}};
function mkTick(){const n=performance.now();MK.dt=Math.min(.1,(n-MK.last)/1000);MK.last=n}
function mkEase(key,target,k){let c=MK.cur[key];if(c===undefined)c=target;c+=(target-c)*Math.min(1,MK.dt*(k||9));if(Math.abs(target-c)<1e-4)c=target;MK.cur[key]=c;return c}
function mkHit(x,y,w,h,a){CBTN.push({x,y,w,h,fn:()=>{MK.press[a]=performance.now();panelAct(a)}})}
function mkSnd(k){try{if(typeof Snd!=='undefined'&&Snd.cue)Snd.cue('key',.35)}catch(e){}}
// 段が変わったら「カチッ」（音と少しのはね返り）
function mkStep(key,idx){const o=MK.click[key];if(o!==undefined&&o!==idx)mkSnd();MK.click[key]=idx}
const WOOD={hi:'#d9a066',md:'#a8683a',dk:'#5a3418',ln:'rgba(60,30,10,.35)'};
// 木の舵輪：8本のスポーク（外に取っ手）、真ちゅうの中心。ang＝回す角度（ラジアン）
function mkShipWheel(x,y,r,ang,actL,actR,lab){const a=mkEase('sw'+lab,ang,7);g.save();g.translate(x,y);
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(5,7,r*1.02,0,7);g.fill();g.rotate(a);
  for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4);const sg=g.createLinearGradient(-r*.06,0,r*.06,0);sg.addColorStop(0,WOOD.dk);sg.addColorStop(.5,WOOD.hi);sg.addColorStop(1,WOOD.md);
    g.fillStyle=sg;g.fillRect(-r*.05,-r*1.28,r*.1,r*1.1);// スポーク
    const hg=g.createLinearGradient(-r*.09,0,r*.09,0);hg.addColorStop(0,WOOD.dk);hg.addColorStop(.45,WOOD.hi);hg.addColorStop(1,WOOD.dk);g.fillStyle=hg;g.beginPath();g.ellipse(0,-r*1.2,r*.085,r*.17,0,0,7);g.fill();g.beginPath();g.arc(0,-r*1.37,r*.07,0,7);g.fill();g.restore()}
  // 輪（木）
  g.lineWidth=r*.17;g.strokeStyle=WOOD.md;g.beginPath();g.arc(0,0,r*.86,0,7);g.stroke();g.lineWidth=r*.05;g.strokeStyle=WOOD.hi;g.beginPath();g.arc(0,0,r*.9,-2.6,-.6);g.stroke();
  g.lineWidth=1;g.strokeStyle=WOOD.ln;for(let i=0;i<24;i++){const t=i/24*Math.PI*2;g.beginPath();g.arc(0,0,r*(.8+.1*((i*7)%3)/3),t,t+.18);g.stroke()}
  g.lineWidth=r*.04;g.strokeStyle=BRASS.md;g.beginPath();g.arc(0,0,r*.76,0,7);g.stroke();g.beginPath();g.arc(0,0,r*.96,0,7);g.stroke();
  // 中心（真ちゅう）
  const cg=g.createRadialGradient(-r*.06,-r*.06,0,0,0,r*.24);cg.addColorStop(0,BRASS.hi);cg.addColorStop(.6,BRASS.md);cg.addColorStop(1,BRASS.dk);g.fillStyle=cg;g.beginPath();g.arc(0,0,r*.24,0,7);g.fill();
  // 中央の印（まっすぐ＝上）
  g.fillStyle='#f4e6c8';g.beginPath();g.moveTo(0,-r*1.5);g.lineTo(-r*.06,-r*1.42);g.lineTo(r*.06,-r*1.42);g.fill();g.restore();
  if(actL){mkHit(x-r*1.4,y-r*1.4,r*1.4,r*2.8,actL);mkHit(x,y-r*1.4,r*1.4,r*2.8,actR)}}
// 鉄のハンドル（照準の旋回・距離）：丸い輪と3本の腕、回す取っ手
function mkHandWheel(x,y,r,ang,key,actL,actR){const a=mkEase('hw'+key,ang,10);g.save();g.translate(x,y);
  g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(4,6,r,0,7);g.fill();
  // 台座の目盛り（回っていないほう）
  g.strokeStyle='rgba(240,225,180,.5)';g.lineWidth=1;for(let i=0;i<36;i++){const t=i/36*Math.PI*2;g.beginPath();g.moveTo(Math.cos(t)*r*1.08,Math.sin(t)*r*1.08);g.lineTo(Math.cos(t)*r*(i%3?1.13:1.18),Math.sin(t)*r*(i%3?1.13:1.18));g.stroke()}
  g.rotate(a);
  for(let i=0;i<3;i++){g.save();g.rotate(i*Math.PI*2/3);const sg=g.createLinearGradient(-r*.07,0,r*.07,0);sg.addColorStop(0,'#2a2f2e');sg.addColorStop(.5,'#7d8a86');sg.addColorStop(1,'#323a38');g.fillStyle=sg;g.fillRect(-r*.06,-r*.9,r*.12,r*.9);g.restore()}
  const rg=g.createLinearGradient(-r,-r,r,r);rg.addColorStop(0,'#9aa7a2');rg.addColorStop(.5,'#3c4543');rg.addColorStop(1,'#6d7a76');g.lineWidth=r*.16;g.strokeStyle=rg;g.beginPath();g.arc(0,0,r*.88,0,7);g.stroke();
  g.lineWidth=1.5;g.strokeStyle='rgba(255,255,255,.25)';g.beginPath();g.arc(0,0,r*.95,-2.5,-1);g.stroke();
  const cg=g.createRadialGradient(-r*.05,-r*.05,0,0,0,r*.22);cg.addColorStop(0,BRASS.hi);cg.addColorStop(1,BRASS.dk);g.fillStyle=cg;g.beginPath();g.arc(0,0,r*.2,0,7);g.fill();
  // 取っ手（真ちゅう）
  const hx=0,hy=-r*.88;g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(hx+3,hy+4,r*.15,0,7);g.fill();const kg=g.createRadialGradient(hx-r*.04,hy-r*.05,0,hx,hy,r*.16);kg.addColorStop(0,'#fff3c4');kg.addColorStop(1,BRASS.dk);g.fillStyle=kg;g.beginPath();g.arc(hx,hy,r*.14,0,7);g.fill();
  g.restore();if(actL){mkHit(x-r*1.2,y-r*1.2,r*1.2,r*2.4,actL);mkHit(x,y-r*1.2,r*1.2,r*2.4,actR)}}
// 段を切りかえるつまみ：labels を上の弧にならべ、白い印の向きで今の段を示す。ラベルをおすとその段へ、つまみをおすと次の段へ
function mkKnob(x,y,r,key,labels,idx,acts,o){o=o||{};const N=labels.length,span=o.span||(N<=3?100:N<=4?130:150),A=i=>N<2?0:(-span/2+i*span/(N-1))*Math.PI/180;mkStep(key,idx);
  const a=mkEase('kn'+key,A(Math.max(0,idx)),16);
  // 目盛りの板
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(x+3,y+4,r*1.05,0,7);g.fill();
  g.font='bold '+(o.fs||12)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<N;i++){const t=A(i)-Math.PI/2,lx=x+Math.cos(t)*(r+(o.lr||20)),ly=y+Math.sin(t)*(r+(o.lr||20));
    g.strokeStyle=i===idx?'#ffe9a8':'rgba(240,225,180,.55)';g.lineWidth=i===idx?2.5:1.5;g.beginPath();g.moveTo(x+Math.cos(t)*(r+2),y+Math.sin(t)*(r+2));g.lineTo(x+Math.cos(t)*(r+7),y+Math.sin(t)*(r+7));g.stroke();
    g.fillStyle=i===idx?'#ffe9a8':'#c9d6d0';g.fillText(labels[i],lx,ly);const tw=g.measureText(labels[i]).width+8;if(acts&&acts[i])mkHit(lx-tw/2,ly-10,tw,20,acts[i])}
  g.textBaseline='alphabetic';
  // つまみ（黒いベークライト、ふちに刻み）
  const kg=g.createRadialGradient(x-r*.3,y-r*.35,r*.1,x,y,r);kg.addColorStop(0,'#5a5650');kg.addColorStop(.7,'#1c1a17');kg.addColorStop(1,'#0c0b0a');g.fillStyle=kg;g.beginPath();g.arc(x,y,r,0,7);g.fill();
  g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1;for(let i=0;i<20;i++){const t=i/20*Math.PI*2+a;g.beginPath();g.moveTo(x+Math.cos(t)*r*.82,y+Math.sin(t)*r*.82);g.lineTo(x+Math.cos(t)*r*.98,y+Math.sin(t)*r*.98);g.stroke()}
  g.fillStyle=BRASS.md;g.beginPath();g.arc(x,y,r*.34,0,7);g.fill();g.fillStyle=BRASS.hi;g.beginPath();g.arc(x-r*.06,y-r*.06,r*.18,0,7);g.fill();
  const pt=a-Math.PI/2;g.strokeStyle='#f4eee0';g.lineWidth=Math.max(2.5,r*.13);g.lineCap='round';g.beginPath();g.moveTo(x+Math.cos(pt)*r*.42,y+Math.sin(pt)*r*.42);g.lineTo(x+Math.cos(pt)*r*.9,y+Math.sin(pt)*r*.9);g.stroke();g.lineCap='butt';
  if(o.title){g.textAlign='center';g.font='bold 12px '+FONT;g.fillStyle='#f2c14e';g.fillText(o.title,x,y+r+16)}
  if(acts&&acts.length){const nx=(Math.max(0,idx)+1)%N;if(acts[nx])mkHit(x-r,y-r,r*2,r*2,acts[nx])}g.textAlign='left'}
// 上下のレバー：labels は上から順。idx＝いまの段（レバー）、mark＝もう1つの印（黄の三角）
function mkLever(x,y,h,key,labels,idx,acts,mark,o){o=o||{};const N=labels.length,Y=i=>y+16+(h-32)*i/(N-1);mkStep(key,idx);const ly=mkEase('lv'+key,Y(idx),12);
  // みぞの板
  const pw=o.w||36;g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x-pw/2+4,y+5,pw,h);const pg=g.createLinearGradient(x-pw/2,0,x+pw/2,0);pg.addColorStop(0,BRASS.dk);pg.addColorStop(.5,BRASS.lt);pg.addColorStop(1,BRASS.dk);g.fillStyle=pg;g.fillRect(x-pw/2,y,pw,h);
  g.fillStyle='#14110c';g.fillRect(x-4,y+10,8,h-20);
  g.font='bold '+(o.fs||13)+'px '+FONT;g.textBaseline='middle';
  for(let i=0;i<N;i++){const yy=Y(i);g.fillStyle='#14110c';g.fillRect(x-9,yy-2,18,4);g.textAlign='left';g.fillStyle=i===idx?'#ffe9a8':o.cols&&o.cols[i]||'#c9d6d0';g.fillText(labels[i],x+pw/2+8,yy);if(acts&&acts[i])mkHit(x-pw/2-6,yy-12,pw+12+g.measureText(labels[i]).width+12,24,acts[i])}
  if(mark!==undefined&&mark!==null&&mark!==idx){const my=Y(mark);g.fillStyle='#ffd23a';g.beginPath();g.moveTo(x-pw/2-4,my);g.lineTo(x-pw/2-14,my-7);g.lineTo(x-pw/2-14,my+7);g.fill()}
  g.textBaseline='alphabetic';
  // 取っ手：横に出た棒と黒い握り
  g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x-pw/2-26+3,ly-5+4,pw+12,10);const bg=g.createLinearGradient(0,ly-5,0,ly+5);bg.addColorStop(0,'#d8dcd8');bg.addColorStop(1,'#545c5a');g.fillStyle=bg;g.fillRect(x-pw/2-26,ly-5,pw+12,10);
  const kg=g.createRadialGradient(x-pw/2-30,ly-4,1,x-pw/2-26,ly,14);kg.addColorStop(0,'#6a625a');kg.addColorStop(1,'#0e0c0a');g.fillStyle=kg;g.beginPath();g.ellipse(x-pw/2-28,ly,16,11,0,0,7);g.fill();
  if(o.title){g.textAlign='center';g.font='bold 12px '+FONT;g.fillStyle='#f2c14e';g.fillText(o.title,x,y-8)}g.textAlign='left'}
// 押しボタン（きのこ形）。col＝色、おしたあと少しへこむ
function mkButton(x,y,r,label,a,col,o){o=o||{};const p=MK.press[a]&&performance.now()-MK.press[a]<160,d=p?r*.12:0,c=col||'#c23a2a';
  g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(x+4,y+6,r*1.18,0,7);g.fill();
  const rg=g.createRadialGradient(x-r*.3,y-r*.3,1,x,y,r*1.2);rg.addColorStop(0,BRASS.hi);rg.addColorStop(.6,BRASS.md);rg.addColorStop(1,BRASS.dk);g.fillStyle=rg;g.beginPath();g.arc(x,y,r*1.18,0,7);g.fill();
  g.fillStyle='#14110c';g.beginPath();g.arc(x,y,r*1.02,0,7);g.fill();
  const bg=g.createRadialGradient(x-r*.35,y-r*.4+d,r*.05,x,y+d,r);bg.addColorStop(0,'rgba(255,255,255,.85)');bg.addColorStop(.18,c);bg.addColorStop(1,'rgba(0,0,0,.7)');g.fillStyle=c;g.beginPath();g.arc(x,y+d,r*.92,0,7);g.fill();g.fillStyle=bg;g.globalAlpha=.75;g.fill();g.globalAlpha=1;
  if(o.lit){g.strokeStyle='rgba(255,230,140,'+(.5+.4*Math.sin(performance.now()/150))+')';g.lineWidth=3;g.beginPath();g.arc(x,y,r*1.2,0,7);g.stroke()}
  g.font='bold '+(o.fs||13)+'px '+FONT;g.textAlign='center';g.fillStyle='#f4e6c8';g.fillText(label,x,y+r*1.18+16);if(o.sub){g.font='11px '+FONT;g.fillStyle='#9fb2aa';g.fillText(o.sub,x,y+r*1.18+30)}g.textAlign='left';
  mkHit(x-r*1.2,y-r*1.2,r*2.4,r*2.4,a)}
// 切りかえスイッチ（上＝入）
function mkSwitch(x,y,label,on,a,o){o=o||{};const t=mkEase('sw_'+a,on?1:0,14),W=26,H=40;mkStep('s'+a,on?1:0);
  g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x-W/2+3,y-H/2+4,W,H);const pg=g.createLinearGradient(0,y-H/2,0,y+H/2);pg.addColorStop(0,BRASS.lt);pg.addColorStop(1,BRASS.dk);g.fillStyle=pg;g.fillRect(x-W/2,y-H/2,W,H);
  g.fillStyle='#14110c';g.beginPath();g.arc(x,y,7,0,7);g.fill();const ex=x,ey=y+(t*2-1)*-15;g.strokeStyle='#cfd5d2';g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();g.lineCap='butt';
  g.fillStyle='#e8ece9';g.beginPath();g.arc(ex,ey,5,0,7);g.fill();
  g.fillStyle=on?'#7dfc9a':'#3a4a40';g.beginPath();g.arc(x+W/2+10,y-H/2+6,5,0,7);g.fill();if(on){g.fillStyle='rgba(125,252,154,.3)';g.beginPath();g.arc(x+W/2+10,y-H/2+6,9,0,7);g.fill()}
  g.font='bold '+(o.fs||12)+'px '+FONT;g.textAlign='center';g.fillStyle=on?'#ffe9a8':'#c9d6d0';g.fillText(label,x,y+H/2+15);g.textAlign='left';mkHit(x-W/2-4,y-H/2-4,W+30,H+8,a)}
// 小さな真ちゅうの板ボタン（応急班など、文字が要るもの）
function mkPlate(x,y,w,h,label,a,o){o=o||{};const p=MK.press[a]&&performance.now()-MK.press[a]<160;const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,p?BRASS.md:BRASS.lt);gr.addColorStop(1,p?BRASS.dk:BRASS.md);
  g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x+2,y+3,w,h);g.fillStyle=gr;g.fillRect(x,y+(p?1:0),w,h);g.strokeStyle='rgba(50,32,8,.8)';g.lineWidth=1;g.strokeRect(x+.5,y+.5+(p?1:0),w-1,h-1);
  g.font='bold '+(o.fs||12)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(255,240,190,.5)';g.fillText(label,x+w/2,y+h/2+1+(p?1:0));g.fillStyle='#2a1d08';g.fillText(label,x+w/2,y+h/2+(p?1:0));g.textBaseline='alphabetic';g.textAlign='left';mkHit(x,y,w,h,a)}
// 値の窓（黒い窓に琥珀色の数字）
function mkRead(x,y,w,t,col){g.fillStyle='#0b0f0d';g.fillRect(x,y,w,22);g.strokeStyle=BRASS.md;g.lineWidth=1.5;g.strokeRect(x,y,w,22);g.font='bold 14px '+FONT;g.textAlign='center';g.fillStyle=col||'#ffd27a';g.fillText(t,x+w/2,y+16);g.textAlign='left'}
// キーでの操作でもボタンがへこむように
{for(const k of ['fire','salvo']){const f0=act[k];if(typeof f0==='function')act[k]=function(){MK.press[k]=performance.now();return f0.apply(this,arguments)}}}

// ===== 砲術の操作盤（機械の部品で作りなおし） =====
gunConsole=function(){mkTick();const SH=S.SH,y0=CH-CON.bot-16,X=8,W=CW-300-16;brPlate(X,y0,W,CON.bot+12,'砲術の操作盤');const T=S.tur[S.sel],L=S.lock&&S.lock.k===S.sel?S.lock:null;
  // 射撃：赤い押しボタン（スペース）、斉射のボタン（F）、連続斉射のスイッチ（G）
  const n=SH.turrets.filter(k=>canFire(S,k)).length;
  mkButton(X+74,y0+78,30,'撃て','fire','#c8321f',{fs:15,sub:'スペース',lit:canFire(S,S.sel)});
  mkButton(X+160,y0+72,20,'斉射','salvo','#d9861a',{fs:13,sub:'F  '+n+'/'+SH.turrets.length+'門',lit:n>0});
  mkSwitch(X+160,y0+138,'連続 G',!!S.salvo,'salvoOn');
  kText(X+20,y0+178,trCut(domT('r_load'),16),'#9fb2aa',11);
  // 旋回のハンドル（← →）と距離のハンドル（↑ ↓）
  const db=dirRel(S);brTag(X+222,y0+28,'旋回 ← →',12);mkHandWheel(X+262,y0+102,50,db*Math.PI/180*8,'brg','aim:-1','aim:1');mkRead(X+212,y0+160,100,domT('v_brg').slice(0,10));
  brTag(X+352,y0+28,'距離 ↑ ↓',12);mkHandWheel(X+392,y0+102,50,S.range/500*Math.PI/2,'rng','rng:-100','rng:100');mkRead(X+342,y0+160,100,domT('v_rng').slice(0,12));
  // ズームのつまみ（Z）・追尾のスイッチ（T）
  mkKnob(X+505,y0+86,22,'scz',SCZS.map(z=>'×'+z),SCZS.indexOf(SCZ),SCZS.map(z=>'scz:'+z),{title:'照準器 Z'});
  mkSwitch(X+505,y0+140,L?'追尾中 T':'追尾 T',!!L,'lock');
  // 砲塔のつまみ・弾の注文
  const tk=SH.turrets;mkKnob(X+625,y0+86,22,'tur',tk.map(k=>SH.byId[k].n.replace('砲塔','')),tk.indexOf(S.sel),tk.map(k=>'sel:'+k),{title:'砲塔',fs:11});
  kText(X+570,y0+150,domT('r_tur').replace(/^.*弾種：/,'弾 ').slice(0,12),'#c9d6d0',11);
  mkPlate(X+566,y0+158,40,24,'徹甲','req:AP');mkPlate(X+610,y0+158,40,24,'榴弾','req:HE');mkPlate(X+654,y0+158,44,24,'弾運び','sayammo',{fs:11});
  // 対空砲火のつまみ・応急班・魚雷
  const x2=X+720;if(X+W-x2<230)return;const si=SECT.findIndex(s=>s.v===S.aaSector);
  mkKnob(x2+70,y0+86,22,'aa',SECT.map(s=>s.n),si<0?0:si,SECT.map(s=>'aa:'+s.v),{title:'対空砲火の向き',fs:11,span:160,lr:22});
  if(typeof crewPic==='function'){const px=x2+146,pw=Math.min(520,X+W-px-10),gw=Math.floor((pw-8)/2),wide=pw>=360,o={rh:26,gap:3,cols:wide?3:1},sh=supH('gun',o),hh=152-sh-4;crewPic(px,y0+28,gw,hh,'砲員',['turret']);crewPic(px+gw+8,y0+28,gw,hh,'対空',['aa']);if(typeof supPicHit==='function'){supPicHit(px,y0+28,gw,hh,'gun');supPicHit(px+gw+8,y0+28,gw,hh,'gun')}supRows(px,y0+28+hh+4,pw,'gun',o)}
  else{kHead(x2+150,y0+44,'応急班へ');mkPlate(x2+150,y0+52,70,24,'砲員5人','lend:sel',{fs:11});mkPlate(x2+150,y0+80,70,24,'対空5人','lend:aa',{fs:11});mkPlate(x2+150,y0+108,70,24,'もどす','recall:gun',{fs:11})}
  if(SH.torps.length){/* 魚雷：応援の行と重ならないよう、対空のつまみの下の左にまとめる */mkPlate(x2+2,y0+134,68,24,'魚雷：照準','torp:aim',{fs:10});mkPlate(x2+74,y0+134,68,24,'魚雷：方位盤','torp:lead',{fs:10});kText(x2+2,y0+176,trCut(domT('r_torp'),12),'#9fb2aa',10)}};

// ===== 操艦の操作盤（先生の書きこみ：色は艦橋の計器にそろえる・木の舵輪・速力は上下のレバー・海図の広さはつまみ） =====
function helmConsole(){mkTick();const sh=S.ship,y0=CH-CON.bot-16,X=8,W=CW-300-16;brPlate(X,y0,W,CON.bot+12,'艦橋の操作盤');
  // 目標の指示（海図の敵をおすと、声で戦闘に伝える）
  brTag(X+18,y0+30,'目標の指示（海図の敵をおす）',12);const HL=helmLay();brWindow(X+18,y0+56,HL.lw,30);g.font='bold 14px '+FONT;g.fillStyle=S.des?'#ffd27a':'#7f8f88';g.textAlign='left';g.fillText(domT('r_des').slice(0,HL.nar?19:22),X+28,y0+76);
  brTag(X+18,y0+100,'艦内の警報',12);brWindow(X+18,y0+126,HL.lw,46);const al=domT('r_alarm')||domT('v_alarm')||'';g.font='13px '+FONT;g.fillStyle=al&&!/ありません/.test(al)?'#ff8a7a':'#9fb2aa';
  trWrap(al||'警報はありません。',HL.nar?20:22).slice(0,2).forEach((t,i)=>g.fillText(t,X+28,y0+146+i*18));
  // 木の舵輪（← →）。左いっぱい＝反時計回りに1回転半
  const cx=HL.cx;mkShipWheel(cx,y0+96,58,sh.rudder*Math.PI*1.5,'rudd:-0.25','rudd:0.25','helm');
  const rd=Math.round(sh.rudder*35);mkRead(cx-60,y0+168,120,rd===0?'舵 中央':'舵 '+(rd<0?'左':'右')+Math.abs(rd)+'度');
  g.font='bold 13px '+FONT;g.fillStyle='#f2c14e';g.textAlign='center';g.fillText('← 左',cx-112,y0+100);g.fillText('右 →',cx+112,y0+100);g.textAlign='left';
  mkPlate(cx-150,y0+150,60,22,'左いっぱい','rud:-1',{fs:10});mkPlate(cx+90,y0+150,60,22,'右いっぱい','rud:1',{fs:10});mkPlate(cx+90,y0+122,60,22,'中央','rud:0',{fs:11});
  // 速力のレバー（↑ ↓）：上が全速。黄の三角＝機関がいま出している速力
  const O=DATA.orders,N=O.length,lab=O.map(o=>o.n).reverse(),idx=N-1-sh.order,th=N-1-sh.th;
  mkLever(HL.lv,y0+22,160,'ord',lab,idx,O.map((o,i)=>'ord:'+(N-1-i)),th,{title:'速力 ↑ ↓',cols:lab.map(n=>/後進/.test(n)?'#ff9a8a':'#c9d6d0')});
  g.font='11px '+FONT;g.fillStyle='#9fb2aa';g.fillText(HL.nar?'黄＝機関の出力':'黄の印＝機関の出力',HL.lv+(HL.nar?30:48),y0+186);
  // 海図の広さのつまみ
  const R=[3000,6000,9000];mkKnob(HL.kn,y0+92,26,'zoom',['3km','6km','9km'],R.indexOf(HV.range),R.map(r=>'zoom:'+r),{title:'海図の広さ'});
  // 艦内の小さな図（枠の内側）と、艦橋の班
  {const B=MINI_BOX;g.fillStyle='#7fb2d6';g.fillRect(B.x,B.y,B.w,B.h);g.save();g.beginPath();g.rect(B.x,B.y,B.w,B.h);g.clip();drawShip(B,'lamps');g.restore();g.strokeStyle=BRASS.md;g.lineWidth=2;g.strokeRect(B.x,B.y,B.w,B.h);
   if(typeof crewPic==='function'){const o={rh:26,gap:3},sh=supH('helm',o),ph=152-sh-4;crewPic(X+W-HL.pw-8,y0+28,HL.pw,ph,HL.nar?'艦橋':'艦橋の班',['bridge']);supRows(X+W-HL.pw-8,y0+28+ph+4,HL.pw,'helm',o)}}}
// 操艦も操作盤の画面にする（持ち場にいるとき）
{const cw0=conWant;conWant=function(){return cw0()||(typeof scr!=='undefined'&&scr==='battle'&&!!S&&!S.over&&!S.sink&&!S.blow&&role==='helm'&&!shipView.helm)}}
{const _dh=drawHelm;drawHelm=function(){const r=_dh.apply(this,arguments);if(CON.on&&role==='helm'){CBTN.length=0;CBTN.role='helm';helmConsole()}return r}}
// 操艦の艦内の小さな図は、操作盤の枠の内側（右）に置く（先生 2026-12-16）。その右に艦橋の班のピクトグラム
{const _cs=conSync;conSync=function(){_cs();if(CON.on&&role==='helm'){const L=helmLay();MINI_BOX.w=L.mw;MINI_BOX.h=148;MINI_BOX.x=L.mx;MINI_BOX.y=CH-CON.bot-16+32}else{MINI_BOX.w=335;MINI_BOX.x=CW-340}}}
// 盤の並び：幅がせまい窓（1366）では、舵輪・レバー・つまみを左へつめて、右に艦内の図と班の場所を作る
function helmLay(){const X=8,W=CW-300-16,nar=W<1250,cx=X+(nar?440:470),lv=cx+(nar?198:230),kn=cx+(nar?338:400),pw=nar?118:150,left=kn+(nar?52:62),mw=Math.max(90,Math.min(360,X+W-pw-16-left));return{X,W,nar,cx,lv,kn,pw,mw,mx:X+W-pw-16-mw,lw:nar?272:300}}
