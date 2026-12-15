// ===== 士官の操作の画面側（先生 2026-12-15） =====
// ・持ち場に着いたら「M：持ち場につく」、近くで使えるものがあれば「F：〜」を画面の上に出す
// ・交代を使いきった役（S.pc[r].out）の持ち場にほかの士官が行くと「M：〜の持ち場を兼任する」。押すとその役の操作の画面になり、もう一度 M でもとの役へ
// ・自分の役の士官が交代を使いきったら、船全体を自由に見る（ドラッグで動かす・ホイールで拡大）
// ・F：手当て・受け取り・ホース・放水・修理など（計算は rules_sim.js の pcOpts・act.interact）
// ・修理のミニゲーム（先生 2026-12-15）：装置の応急修理・区画の修理は、行き来するバーを緑の所で止めて修理ゲージをためる。外すと士官がけがをする
//   計算は rules_sim.js の act.mgHit・mgPos、数は DATA.inter.mg。F キーのほか、画面の「止める」のボタンや上の「F：〜」の札をおしてもよい（タッチ）
// ・S.hum＝人が動かしている役（交代の回数を数える役）。ひとりでは自動でない役、マルチでは部屋で役をえらんだ人
const PCUI={cover:null,outSeen:false,mgBox:null,pill:null};
// F を押した（キー・タッチの両方）：ミニゲーム中ならバーを止める。そうでなければ近くのものを使う
function pcuiF(){if(!S||!S.pc||!pcuiWalk()||auto[role])return false;const p=S.pc[role];if(!p||!p.alive||p.out)return false;
  if(p.job&&p.job.mg){const res=act.mgHit(S,role,mgPos(p.job.mg));try{if(res&&window.Snd&&Snd.cue)Snd.cue(res==='done'?'keyDone':'key')}catch(e){}return true}
  if(!p.job||p.job.k==='spray')act.interact(S,role);return true}
const pcuiIn=(B,x,y)=>B&&x>=B.x&&x<=B.x+B.w&&y>=B.y&&y<=B.y+B.h;
cv.addEventListener('pointerdown',e=>{if(typeof scr==='undefined'||scr!=='battle'||!S||!S.pc||S.over)return;const [x,y]=bPos(e),p=S.pc[role];
  const mg=p&&p.job&&p.job.mg&&pcuiIn(PCUI.mgBox,x,y),pill=!mg&&pcuiIn(PCUI.pill,x,y)&&p&&p.alive&&!p.job&&pcOpts(S,role).length;if(!mg&&!pill)return;
  e.stopImmediatePropagation();e.preventDefault();if(typeof bNoClick!=='undefined')bNoClick=true;pcuiF()},true);
cv.addEventListener('click',e=>{if(typeof scr==='undefined'||scr!=='battle'||!S||!S.pc)return;const [x,y]=bPos(e),p=S.pc[role];if(p&&p.job&&p.job.mg&&pcuiIn(PCUI.mgBox,x,y)){e.stopImmediatePropagation();if(typeof bNoClick!=='undefined')bNoClick=false}},true);
function pcuiNet(){return typeof NET!=='undefined'&&NET.live}
function pcuiHum(){if(!S||!S.pc)return;const h={};for(const r of ROLES)h[r]=pcuiNet()?!!(NET.roles&&NET.roles[r]):!auto[r];S.hum=h}
function pcuiWalk(){return !!(S&&S.pc&&(role==='mech'||shipView[role]))}
// いまの士官が立っている所が、交代を使いきった役の持ち場なら、その役
function pcuiCoverTarget(){if(!S||!S.pc)return null;const p=S.pc[role];if(!p||!p.alive||p.out||p.path.length)return null;const rm=pcRoom(S,role);
  for(const r of ROLES)if(r!==role&&S.pc[r].out&&stationRooms(S.SH,r).includes(rm))return r;return null}
function pcuiCoverEnd(){const c=PCUI.cover;if(!c)return;PCUI.cover=null;role=c.q;shipView[role]=true;buildTabs();buildPanel()}
document.addEventListener('keydown',e=>{if(typeof scr==='undefined'||scr!=='battle'||!S||!S.pc||S.over||e.repeat)return;
  const t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
  const k=(e.key||'').toLowerCase(),stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if(/^[1-4]$/.test(k)&&PCUI.cover){PCUI.cover=null}
  if(k==='m'){
    if(PCUI.cover&&role===PCUI.cover.r){pcuiCoverEnd();return stop()}
    if(pcuiWalk()){const r=pcuiCoverTarget();if(r){PCUI.cover={r,q:role};auto[r]=false;role=r;if(r!=='mech')shipView[r]=false;buildTabs();buildPanel();say(S,r,ROLE_N[r]+'の持ち場を兼任します（M でもとの役へもどります）。');return stop()}}
    if(S.pc[role]&&S.pc[role].out&&!PCUI.cover)return stop()}
  if(k==='f'&&pcuiWalk()&&!auto[role]){if(pcuiF())return stop()}},true);
// 毎こま：人の役・兼任の終わり・使いきった人の見る形
{const bf0=battleFrame;battleFrame=function(dt){pcuiHum();const c=PCUI.cover;
  if(c&&(!S||!S.pc||!S.pc[c.q].alive||!S.pc[c.r].out))pcuiCoverEnd();
  if(S&&S.pc&&!PCUI.cover){const p=S.pc[role];if(p&&p.out){if(role!=='mech'&&!shipView[role]){shipView[role]=true;buildPanel()}if(!PCUI.outSeen){PCUI.outSeen=true;if(typeof PCF!=='undefined')PCF.on=false}}else PCUI.outSeen=false}
  const r=bf0.apply(this,arguments);try{pcuiDraw()}catch(err){}return r}}
// 上の案内（画面の上のまんなか）
function pcuiPill(lines,y,col){g.save();g.font='bold 15px '+FONT;let w=0;for(const L of lines)w=Math.max(w,g.measureText(L).width);const h=lines.length*22+12,x=CW/2-w/2-16;
  g.fillStyle='rgba(8,16,26,.82)';g.beginPath();g.roundRect(x,y,w+32,h,8);g.fill();g.strokeStyle=col||'#e0a93b';g.lineWidth=1.5;g.stroke();g.fillStyle='#f4e6c8';g.textAlign='center';
  lines.forEach((L,i)=>{g.fillStyle=i===0?'#f4e6c8':'#cfe0ee';g.fillText(L,CW/2,y+25+i*22)});g.restore();return{x,y,w:w+32,h}}
// 修理のミニゲームの札：上＝修理ゲージ、下＝行き来するバーと緑の所（まんなかの黄色が「ぴったり」）、右＝「止める」のボタン
function pcuiMg(p,y){const J=p.job,M=J.mg,I=DATA.inter.mg,W=520,H=150,x=CW/2-W/2,t=S.t-M.resT,fl=t>=0&&t<.6?M.res:'';PCUI.mgBox={x,y,w:W,h:H};g.save();
  const sh=fl==='miss'?Math.sin(t*60)*6*(1-t/.6):0;g.translate(sh,0);
  g.fillStyle='rgba(8,16,26,.9)';g.beginPath();g.roundRect(x,y,W,H,10);g.fill();g.strokeStyle=fl==='miss'?'#e05a48':fl?'#7fd06a':'#e0a93b';g.lineWidth=fl?3:1.5;g.stroke();
  const name=J.k==='fix'?((typeof DEVN!=='undefined'&&DEVN[J.tg])||'装置')+'の応急修理':'区画の修理';g.textAlign='left';g.font='bold 16px '+FONT;g.fillStyle='#f4e6c8';g.fillText(name,x+16,y+26);
  g.font='13px '+FONT;g.fillStyle='#cfe0ee';g.textAlign='right';g.fillText('歩くと、修理をやめます',x+W-16,y+26);g.textAlign='left';
  // 修理ゲージ
  const gx=x+16,gw=W-32,gy=y+38;g.fillStyle='#16242f';g.fillRect(gx,gy,gw,16);g.fillStyle='#4aa3d8';g.fillRect(gx,gy,gw*Math.min(1,M.g/100),16);g.strokeStyle='#5d7386';g.lineWidth=1;g.strokeRect(gx+.5,gy+.5,gw-1,15);
  g.font='bold 12px '+FONT;g.fillStyle='#fff';g.fillText('修理ゲージ '+Math.round(Math.min(100,M.g))+' / 100',gx+6,gy+12.5);
  // バー
  const bw=W-32-116,bx=x+16,by=y+70,bh=34;g.fillStyle='#0d1820';g.fillRect(bx,by,bw,bh);
  g.fillStyle='#3f9a4a';g.fillRect(bx+(M.z-M.w/2)*bw,by,M.w*bw,bh);g.fillStyle='#f2c14e';g.fillRect(bx+(M.z-M.w*I.sweet/2)*bw,by,M.w*I.sweet*bw,bh);
  g.strokeStyle='#5d7386';g.strokeRect(bx+.5,by+.5,bw-1,bh-1);
  const pos=fl&&t<.25?M.resP:mgPos(M),mx=bx+pos*bw;g.fillStyle='#fff';g.fillRect(mx-3,by-6,6,bh+12);g.strokeStyle='#10202e';g.lineWidth=1.5;g.strokeRect(mx-3,by-6,6,bh+12);
  // 「止める」のボタン
  const qx=bx+bw+12,qw=104,pu=.8+.2*Math.sin(performance.now()/180);g.globalAlpha=pu;g.fillStyle='#f2c14e';g.beginPath();g.roundRect(qx,by-8,qw,bh+16,10);g.fill();g.globalAlpha=1;g.strokeStyle='#1a1a1a';g.lineWidth=2;g.stroke();
  g.fillStyle='#10202e';g.textAlign='center';g.font='bold 18px '+FONT;g.fillText('止める',qx+qw/2,by+15);g.font='bold 13px '+FONT;g.fillText(TPAD.on?'タップ／F':'F キー',qx+qw/2,by+34);
  // 結果と説明
  g.font='bold 15px '+FONT;g.textAlign='left';const ty=y+H-12;
  if(fl==='miss'){g.fillStyle='#ff8a78';g.fillText('失敗！ 士官がけがをしました（体力 −'+I.hurt+'）',bx,ty)}
  else if(fl==='best'){g.fillStyle='#f2c14e';g.fillText('ぴったり！ ゲージ +'+I.best,bx,ty)}
  else if(fl==='ok'){g.fillStyle='#9be08a';g.fillText('よし！ ゲージ +'+I.ok,bx,ty)}
  else{g.font='13px '+FONT;g.fillStyle='#cfe0ee';g.fillText('白い線が緑の所に来たときに止めます。黄色は多くたまり、外すとけがをします。',bx,ty)}
  g.restore()}
function pcuiDraw(){PCUI.mgBox=null;PCUI.pill=null;if(!S||!S.pc||S.over||S.blow)return;const p=S.pc[role],y=46;
  if(PCUI.cover&&role===PCUI.cover.r){pcuiPill(['兼任中：'+ROLE_N[role]+'（M でもとの役へもどります）'],y,'#6fc3ff');return}
  if(!p)return;
  if(p.out){pcuiPill(['あなたの士官は交代を3回使いきりました',pcuiNet()?'船全体を自由に見られます（ドラッグで動かす・ホイールで拡大）。ほかの人があなたの役を兼任できます。':'船全体を自由に見られます。1〜4 でほかの役に切りかえ、その士官で持ち場へ行くと兼任できます。'],y,'#e05a48');return}
  if(!p.alive){if(S.hum&&S.hum[role]&&!S.sink){const left=DATA.pc.lives-(p.resp||0);pcuiPill([left>0?'交代の士官が来ます（交代はあと'+left+'回）':'交代できる士官はもういません'],y,'#e05a48')}return}
  if(!pcuiWalk()||auto[role]||S.sink)return;const L=[];
  const ct=pcuiCoverTarget();if(ct)L.push('M：'+ROLE_N[ct]+'の持ち場を兼任する');
  else if(role!=='mech'&&atStation(S,role))L.push('M：持ち場につく（'+ROLE_N[role]+'の操作の画面へ）');
  if(p.job&&p.job.mg){if(L.length)pcuiPill(L,y);pcuiMg(p,y+(L.length?44:0));return}
  if(p.job){const I=DATA.inter[p.job.k],n={treat:'手当て',treatPc:'手当て',ext:'消火',fix:'応急修理',rep:'修理',magflood:'注水',bal:'弁の操作',med:'受け取り',food:'受け取り',shell:'砲弾を受け取り',give:'砲弾を渡し',hose:'ホースを取り',drop:'ホースをもどし',pick:'遺体を拾い',spray:'放水'}[p.job.k]||'作業';
    L.push(p.job.k==='spray'?'放水中（動くと止めます）':n+'中… '+Math.min(99,Math.round(p.job.t/Math.max(.01,I.t)*100))+'%')}
  else{const o=pcOpts(S,role)[0];if(o){L.push('F：'+o.n+(TPAD.on?'（ここをタップ）':''));var fPill=1}}
  const st=[];if(p.carry==='shell')st.push('砲弾をかかえています');if(p.hose)st.push('ホースを持っています');if(S.hum&&S.hum[role])st.push('交代 あと'+Math.max(0,DATA.pc.lives-(p.resp||0))+'回');
  if(st.length)L.push(st.join('・'));if(L.length){const b=pcuiPill(L,y);if(typeof fPill!=='undefined'&&fPill)PCUI.pill=b}}
// 艦内の図：ホース（消火栓から士官まで）・かかえた砲弾・作業の進み。drawDeckIn（艦内の図をかくたびに呼ばれる）のあとにかく
{const dd0=drawDeckIn;drawDeckIn=function(o){dd0(o);if(!S||!S.pc)return;const k=o.cs,X=c=>o.x+c*k,Y=d=>o.y+d*k;g.save();
  for(const r of ROLES){const p=S.pc[r];if(!p||!p.alive)continue;const px=X(pcFx(p)),py=Y(p.d+.62);
    if(p.hose){const hx=X(p.hose[0]+.5),hy=Y(p.hose[1]+.85),mx=(hx+px)/2,my=Math.max(hy,py)+k*.25;g.strokeStyle='#7a3b22';g.lineWidth=Math.max(2,k*.04);g.lineCap='round';g.beginPath();g.moveTo(hx,hy);g.quadraticCurveTo(mx,my,px,py);g.stroke();
      g.strokeStyle='rgba(255,220,180,.35)';g.lineWidth=Math.max(1,k*.012);g.stroke();
      if(p.job&&p.job.k==='spray'){const dir=p.dir||1,t=performance.now()/1000,K=Math.min(k,90);g.strokeStyle='rgba(200,235,255,.85)';for(let i=0;i<5;i++){const a=-.35+i*.12+Math.sin(t*12+i)*.04;g.lineWidth=Math.max(1.5,K*(.03-.004*i));g.beginPath();g.moveTo(px,py-K*.05);g.quadraticCurveTo(px+Math.cos(a)*K*.7*dir,py+Math.sin(a)*K*.5,px+Math.cos(a)*K*1.2*dir,py+K*.3);g.stroke()}}}
    if(p.carry==='shell'){const w=k*.1,h=k*.3;g.fillStyle='#b58a2e';g.fillRect(px-w/2,py-h*.6,w,h);g.fillStyle='#8a6a22';g.beginPath();g.moveTo(px-w/2,py-h*.6);g.lineTo(px,py-h*.85);g.lineTo(px+w/2,py-h*.6);g.fill()}
    if(p.job&&p.job.k!=='spray'){const I=DATA.inter[p.job.k],f=p.job.mg?Math.min(1,p.job.mg.g/100):Math.min(1,p.job.t/Math.max(.01,I.t)),bw=k*.5,bx=px-bw/2,by=Y(p.d)+k*.06;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(bx,by,bw,5);g.fillStyle='#7fd06a';g.fillRect(bx,by,bw*f,5)}}
  g.restore()}}
