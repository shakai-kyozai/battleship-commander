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
function pcuiDraw(){PCUI.mgBox=null;if(!(performance.now()-(PCUI.pillT||0)<250))PCUI.pill=null;if(!S||!S.pc||S.over||S.blow)return;const p=S.pc[role],y=46;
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
  // F でできることの札は、士官のそばに出す（pcuiFNear）
  // 閉鎖した区画の中にいる・ロックされた扉を通ろうとした
  {const hh=p.mv&&p.mv.h?Math.sign(p.mv.h):0;if(hh&&S.seal&&sealLock(S,p.c,p.d,p.c+hh,p.d)&&S.SH.nbf(p.c,p.d).some(([C,R])=>C===p.c+hh&&R===p.d))p.lockT=S.t}
  {const here=roomAt(S,p.c,p.d),inS=S.seal&&S.seal[here];if(inS)L.push('この区画は閉鎖中です。水密扉とはしご口はロックされ、中からは解除できません（外にいる士官が「解除」をおすと開きます）');else if(p.lockT!==undefined&&S.t-p.lockT<2.5)L.push('この先の区画は閉鎖中です。水密扉はロックされています');
    if(inS&&PCUI.sealIn!==here&&typeof toast==='function')toast('水密扉ロック','この区画は閉鎖されました。中からは解除できません。外にいる士官にたのみます。','red');PCUI.sealIn=inS?here:null}
  const st=[];{const G=pcuiCarryGoal(p);if(G)L.push(G.say)}if(S.hum&&S.hum[role])st.push('交代 あと'+Math.max(0,DATA.pc.lives-(p.resp||0))+'回');
  if(st.length)L.push(st.join('・'));if(L.length)pcuiPill(L,y)}
// 艦内の図：ホース（消火栓から士官まで）・かかえた砲弾・作業の進み。drawDeckIn（艦内の図をかくたびに呼ばれる）のあとにかく
{const dd0=drawDeckIn;drawDeckIn=function(o){dd0(o);if(!S||!S.pc)return;const k=o.cs,X=c=>o.x+c*k,Y=d=>o.y+d*k;g.save();
  for(const r of ROLES){const p=S.pc[r];if(!p||!p.alive)continue;const px=X(pcFx(p)),py=Y(p.d+.62);
    if(p.hose){const hx=X(p.hose[0]+.5),hy=Y(p.hose[1]+.85),mx=(hx+px)/2,my=Math.max(hy,py)+k*.25;g.strokeStyle='#7a3b22';g.lineWidth=Math.max(2,k*.04);g.lineCap='round';g.beginPath();g.moveTo(hx,hy);g.quadraticCurveTo(mx,my,px,py);g.stroke();
      g.strokeStyle='rgba(255,220,180,.35)';g.lineWidth=Math.max(1,k*.012);g.stroke();
      if(p.job&&p.job.k==='spray'){const dir=p.dir||1,t=performance.now()/1000,K=Math.min(k,90);g.strokeStyle='rgba(200,235,255,.85)';for(let i=0;i<5;i++){const a=-.35+i*.12+Math.sin(t*12+i)*.04;g.lineWidth=Math.max(1.5,K*(.03-.004*i));g.beginPath();g.moveTo(px,py-K*.05);g.quadraticCurveTo(px+Math.cos(a)*K*.7*dir,py+Math.sin(a)*K*.5,px+Math.cos(a)*K*1.2*dir,py+K*.3);g.stroke()}}}
    if(p.job&&p.job.k!=='spray'){const I=DATA.inter[p.job.k],f=p.job.mg?Math.min(1,p.job.mg.g/100):Math.min(1,p.job.t/Math.max(.01,I.t)),bw=k*.5,bx=px-bw/2,by=Y(p.d)+k*.06;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(bx,by,bw,5);g.fillStyle='#7fd06a';g.fillRect(bx,by,bw*f,5)}}
  g.restore()}}

// ===== 閉鎖した区画の赤い警告灯（艦内の図）：天井の回る灯がくりかえし光り、区画が赤くそまる。扉の所に錠の印。見た目だけ =====
function sealLamps(o){if(!S||!S.seal)return;const k=o.cs;if(k<14)return;const t=performance.now()/1000,ph=(t/1.1)%1,on=ph<.5?Math.sin(ph/.5*Math.PI):0,nb=S.SH.nbf;g.save();
  for(const r of S.SH.rooms){if(!S.seal[r.id])continue;const q=roomRect(r,o),lx=q.x+q.w/2,ly=q.y+k*.1,lr=Math.max(2.5,k*.06);
    // 区画が赤くそまる
    g.globalAlpha=1;g.fillStyle='rgba(255,30,20,'+(.05+.13*on).toFixed(3)+')';g.fillRect(q.x,q.y,q.w,q.h);
    // 光のひろがり
    if(on>0){g.globalCompositeOperation='lighter';const R=k*(.9+.5*on),gr=g.createRadialGradient(lx,ly,0,lx,ly,R);gr.addColorStop(0,'rgba(255,70,50,'+(.75*on).toFixed(2)+')');gr.addColorStop(.4,'rgba(255,40,30,'+(.25*on).toFixed(2)+')');gr.addColorStop(1,'rgba(255,0,0,0)');g.fillStyle=gr;g.fillRect(Math.max(q.x,lx-R),q.y,Math.min(q.w,2*R),Math.min(q.h,R+ly-q.y));g.globalCompositeOperation='source-over'}
    // 灯の本体（台と赤いガラス）
    g.fillStyle='#2a2d31';g.fillRect(lx-lr*1.3,q.y+1,lr*2.6,Math.max(2,ly-q.y-lr*.6));g.fillStyle=on>.15?'#ff5a44':'#7a1c16';g.beginPath();g.arc(lx,ly,lr,0,7);g.fill();if(on>.15){g.fillStyle='rgba(255,235,220,'+(.8*on).toFixed(2)+')';g.beginPath();g.arc(lx-lr*.25,ly-lr*.25,lr*.4,0,7);g.fill()}
    g.strokeStyle='#1a1c1f';g.lineWidth=Math.max(1,lr*.25);g.beginPath();g.arc(lx,ly,lr,0,7);g.stroke();
    // 扉の錠の印（となりの区画との境目）と札
    if(k>=40){const done={};for(const [c,d] of r.cells)for(const [X,R] of nb(c,d)){if(R!==d||roomAt(S,X,R)===r.id)continue;const bx=o.x+Math.max(c,X)*k,by=o.y+(d+.55)*k,kk=bx+','+by;if(done[kk])continue;done[kk]=1;const s=Math.min(k*.11,16);
        g.fillStyle='rgba(20,10,10,.8)';g.beginPath();g.arc(bx,by,s*1.5,0,7);g.fill();g.strokeStyle=on>.15?'#ff8a70':'#d9483a';g.lineWidth=Math.max(1.5,s*.25);g.beginPath();g.arc(bx,by-s*.3,s*.45,Math.PI,0);g.stroke();g.fillStyle=on>.15?'#ff8a70':'#d9483a';g.fillRect(bx-s*.7,by-s*.3,s*1.4,s*1.05)}
      const fs=Math.max(10,Math.min(18,k*.07));g.font='bold '+fs+'px '+FONT;g.textAlign='center';const tx='閉鎖中　水密扉ロック',tw=g.measureText(tx).width+fs*1.2,ty=ly+lr+fs*.5;
      if(tw<q.w-8){g.fillStyle='rgba(60,8,6,'+(.7+.25*on).toFixed(2)+')';g.fillRect(lx-tw/2,ty,tw,fs*1.5);g.strokeStyle='#ff6a55';g.lineWidth=1;g.strokeRect(lx-tw/2+.5,ty+.5,tw-1,fs*1.5-1);g.fillStyle='#ffd9d0';g.fillText(tx,lx,ty+fs*1.08)}g.textAlign='left'}}
  g.restore()}

// ===== 持ったものの行き先の案内：砲弾は砲塔へ、ホースは火災の区画へ（火がなければ消火栓へもどす）。黄色の点線・行き先の印・頭の上のキー =====
function pcuiCarryGoal(p){if(!S||S.sink||!p||!p.alive)return null;const SH=S.SH;
  if(p.carry==='shell'){let ids=(SH.turrets||[]).filter(id=>S.tur[id]&&!S.tur[id].gone&&SH.byId[id]);const need=ids.filter(id=>S.tur[id].stock<DATA.ammo.max);
    if(!ids.length)return{cells:[],say:'砲弾をかかえています（渡せる砲塔がありません）'};const full=!need.length;if(!full)ids=need;const cells=[];for(const id of ids)for(const c of SH.byId[id].cells)cells.push(c);
    return{cells,ids,label:'砲塔',at:'F：砲弾を渡す',say:full?'砲弾をかかえています：どの砲塔も弾がいっぱいです。砲塔の弾がへるまで待ちます':'砲弾をかかえています：黄色の点線の先の砲塔へ運び、F で渡します'}}
  if(p.hose){const cells=[],ids=[];for(const r of SH.rooms)if(S.rooms[r.id].fire>0){ids.push(r.id);for(const c of r.cells)cells.push(c)}
    if(cells.length)return{cells,ids,label:'火災',at:'F：放水する',say:'ホースを持っています：黄色の点線の先の火災の区画で、F で放水します（ホースは'+DATA.inter.hose.len+'マスまで）'};
    return{cells:[[p.hose[0],p.hose[1]]],ids:[],label:'消火栓',at:'F：ホースをもどす',say:'ホースを持っています：火災はありません。黄色の点線の先の消火栓へもどします'}}
  return null}
function pcuiCarryGuide(o){if(typeof role==='undefined'||auto[role]||!S.pc)return;const p=S.pc[role],G=pcuiCarryGoal(p);if(!G||!G.cells.length||p.path.length)return;const SH=S.SH,k=o.cs,t=performance.now()/1000,bl=.55+.45*Math.sin(t*6);
  const dm=SH.dmap('cg:'+G.cells.map(c=>c[0]+','+c[1]).join(';'),G.cells);let c=p.c,d=p.d;if(dm[c+','+d]===undefined)return;const path=[[c,d]];let guard=120;
  while(dm[c+','+d]>0&&guard--){const cur=dm[c+','+d],nx=SH.nbf(c,d).find(([C,R])=>dm[C+','+R]===cur-1);if(!nx)break;c=nx[0];d=nx[1];path.push([c,d])}
  const P=(c,d)=>rotPt(o,o.x+c*k,o.y+d*k),end=path[path.length-1],at=path.length===1;g.save();
  // 道すじ（黄色の点線）
  if(!at){g.strokeStyle='rgba(255,214,90,.95)';g.lineWidth=Math.max(3,k*.03);g.lineCap='round';g.setLineDash([k*.1,k*.09]);g.lineDashOffset=-t*k*.5;g.beginPath();path.forEach(([c,d],i)=>{const [x,y]=P(c+.5,d+.93);i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();g.setLineDash([])}
  // 行き先の印
  {const [x,y]=P(end[0]+.5,end[1]+.2),s=Math.max(8,Math.min(26,k*.09)),yy=y+Math.sin(t*5)*s*.3;g.globalAlpha=bl;g.fillStyle='#ffd65a';g.strokeStyle='#3a2a05';g.lineWidth=2;g.beginPath();g.moveTo(x,yy+s);g.lineTo(x-s*.8,yy-s*.2);g.lineTo(x+s*.8,yy-s*.2);g.closePath();g.fill();g.stroke();g.globalAlpha=1;
    const fs=Math.round(Math.max(12,Math.min(20,k*.07)));g.font='bold '+fs+'px '+FONT;g.textAlign='center';const tx=at?G.at:G.label+'へ',tw=g.measureText(tx).width+fs;g.fillStyle='rgba(30,22,4,.85)';g.fillRect(x-tw/2,yy-s*.2-fs*1.7,tw,fs*1.45);g.fillStyle='#ffe9a8';g.fillText(tx,x,yy-s*.2-fs*.65)}
  // 士官の頭の上に、押すキーと矢印
  if(!at){const n=path[1],key=n[1]<p.d?'w':n[1]>p.d?'s':n[0]<p.c?'a':'d',A={a:Math.PI,d:0,w:-Math.PI/2,s:Math.PI/2}[key],[cx,cy]=pcPos(p),[x,y0]=P(cx,cy),y=y0-Math.min(k*.66,170);
    g.translate(x,y);g.globalAlpha=.6+.4*bl;g.fillStyle='#ffd65a';g.strokeStyle='#3a2a05';g.lineWidth=2;g.beginPath();g.arc(0,0,16,0,7);g.fill();g.stroke();g.fillStyle='#3a2a05';g.font='bold 15px '+FONT;g.textAlign='center';g.fillText(key.toUpperCase(),0,5.5);
    g.rotate(A);g.fillStyle='#ffd65a';g.beginPath();g.moveTo(32,0);g.lineTo(20,-9);g.lineTo(20,9);g.closePath();g.fill();g.stroke()}
  g.restore();g.textAlign='left'}

// かかえた砲弾：胸の前に横向きでだく（体の大きさに合わせた小さな弾。両手をそえる）。士官の体のあとにかく（game.js の drawOfficerBodies の次）
function pcuiCarryShell(o){if(!S||!S.pc)return;const k=o.cs,Y=d=>o.y+d*k;for(const r of ROLES){const p=S.pc[r];if(!p||!p.alive||p.carry!=='shell')continue;const q=pcPos(p),px=o.x+q[0]*k,pd=q[1]-1;
if(p.carry==='shell'){const dir=p.dir||((p.vx||0)<0?-1:1),len=k*.15,rr=k*.024,sx=px+dir*k*.035,sy=Y(pd+.81);g.save();g.translate(sx,sy);g.scale(dir,1);g.rotate(-.18);
      g.fillStyle='#b58a2e';g.fillRect(-len/2,-rr,len*.6,2*rr);g.fillStyle='#8a6a22';g.fillRect(-len/2,-rr,len*.06,2*rr);g.fillStyle='#59616b';g.beginPath();g.moveTo(len*.1,-rr);g.lineTo(len*.3,-rr);g.quadraticCurveTo(len*.52,0,len*.3,rr);g.lineTo(len*.1,rr);g.closePath();g.fill();
      g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=Math.max(.8,k*.004);g.strokeRect(-len/2,-rr,len*.6,2*rr);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(-len/2,-rr,len*.6,rr*.5);
      g.fillStyle='#e8b48c';for(const hx of [-len*.22,len*.12]){g.beginPath();g.arc(hx,rr*.6,rr*.85,0,7);g.fill()}g.restore()}}}

// ===== F の札を士官のそばに出し、F で使う相手（装置・人・消火栓・区画）を光る枠でかこむ =====
// drawShip のあと（船の傾きの外）でかくので、位置は rotPt で直す。行き先の案内（pcuiCarryGuide）もここで呼ぶ
function pcuiTarget(o,p,op){const k=o.cs,SH=S.SH,P=(c,d)=>rotPt(o,o.x+c*k,o.y+d*k),box=(c,d,w,h)=>{const [x,y]=P(c,d);return{x:x-w*k/2,y:y-h*k/2,w:w*k,h:h*k}},
    rid=roomAt(S,p.c,p.d),rm=rid&&SH.byId[rid],room=r=>{if(!r)return null;const [x,y]=P(r.c+r.w/2,r.d+r.h/2);return{x:x-r.w*k/2+4,y:y-r.h*k/2+4,w:r.w*k-8,h:r.h*k-8,room:1}};
  switch(op.k){
    case 'treat':{const h=(S.hurt||[]).find(q=>q.id===op.tg);return h?box(h.c+.5,h.d+.86,.56,.3):null}
    case 'treatPc':{const q=S.pc[op.tg];if(!q)return null;const a=pcPos(q);return box(a[0],a[1]-.26,.34,.54)}
    case 'pick':{const D=(S.dead||[]).find(q=>q.id+':'+q.t===op.tg);return D?box(D.c+.5,D.d+.88,.5,.26):null}
    case 'fix':{if(!rm)return null;const a=phyDevX(rm,op.tg);return box(a[0],Math.min(a[1],rm.d+rm.h-.36),.42,.62)}
    case 'shell':{if(!rm)return null;if(rm.h>rm.w)return room(rm);const L=typeof DEVLAY!=='undefined'&&DEVLAY[rm.t],a=L&&L[0]?phyDevX(rm,L[0][0]):[rm.c+rm.w/2,rm.d+rm.h-.4];return box(a[0],rm.d+rm.h-.34,.6,.6)}
    case 'hose':{const a=String(op.tg).split(',').map(Number);return box(a[0]+.17,a[1]+.7,.36,.6)}
    case 'drop':return p.hose?box(p.hose[0]+.17,p.hose[1]+.7,.36,.6):null;
    default:return room(SH.byId[op.tg]||rm)}}
function pcuiFNear(o){PCUI.pill=null;if(!S||!S.pc||S.over||S.blow)return;const p=S.pc[role];if(!p||!p.alive||p.out||p.path.length)return;if(p.job)return;const op=pcOpts(S,role)[0];if(!op)return;
  const k=o.cs,t=performance.now()/1000,bl=.5+.5*Math.sin(t*5),T=pcuiTarget(o,p,op);g.save();
  // 相手を光る枠でかこむ（四すみのかぎと、うすい光）
  if(T){const m=T.room?0:4+2*bl,x=T.x-m,y=T.y-m,w=T.w+2*m,h=T.h+2*m,c=Math.min(22,Math.min(w,h)*.3);
    g.fillStyle='rgba(255,226,120,'+((T.room?.05:.12)+.08*bl).toFixed(3)+')';g.beginPath();g.roundRect(x,y,w,h,8);g.fill();
    g.shadowColor='rgba(255,220,90,.9)';g.shadowBlur=10+8*bl;g.strokeStyle='rgba(255,236,150,'+(.75+.25*bl).toFixed(2)+')';g.lineWidth=T.room?3:3.5;g.lineJoin='round';g.beginPath();
    g.moveTo(x,y+c);g.lineTo(x,y);g.lineTo(x+c,y);g.moveTo(x+w-c,y);g.lineTo(x+w,y);g.lineTo(x+w,y+c);g.moveTo(x+w,y+h-c);g.lineTo(x+w,y+h);g.lineTo(x+w-c,y+h);g.moveTo(x+c,y+h);g.lineTo(x,y+h);g.lineTo(x,y+h-c);g.stroke();
    g.shadowBlur=0;if(!T.room){g.strokeStyle='rgba(255,236,150,.45)';g.lineWidth=1.5;g.setLineDash([5,4]);g.beginPath();g.roundRect(x,y,w,h,6);g.stroke();g.setLineDash([])}}
  // 札：士官の頭のよこ。［F］のキーと、することの名前
  const a=pcPos(p),[px,py]=rotPt(o,o.x+a[0]*k,o.y+a[1]*k),tx=op.n+(TPAD.on?'（タップ）':'');g.font='bold 15px '+FONT;const tw=g.measureText(tx).width,W=tw+52,H=30;
  let x=px+Math.min(k*.2,70),y=py-Math.min(k*.62,230)-H/2;if(x+W>CW-8)x=px-Math.min(k*.2,70)-W;x=Math.max(8,x);y=Math.max(96,Math.min(y,CH-H-8));
  g.fillStyle='rgba(8,16,26,.9)';g.beginPath();g.roundRect(x,y,W,H,8);g.fill();g.strokeStyle='#ffd65a';g.lineWidth=1.5;g.stroke();
  g.fillStyle='#ffd65a';g.beginPath();g.roundRect(x+6,y+5,24,20,4);g.fill();g.fillStyle='#231a04';g.textAlign='center';g.fillText('F',x+18,y+21);g.fillStyle='#f4e6c8';g.textAlign='left';g.fillText(tx,x+38,y+21);
  // 札と相手をつなぐ細い線
  if(T&&!T.room){g.strokeStyle='rgba(255,226,120,.6)';g.lineWidth=1.5;g.beginPath();g.moveTo(x+W/2,y+H);g.lineTo(T.x+T.w/2,T.y);g.stroke()}
  g.restore();g.textAlign='left';PCUI.pill={x,y,w:W,h:H};PCUI.pillT=performance.now()}
{const _d=drawShip;drawShip=function(box,mode){const o=_d(box,mode);try{if(S&&S.pc&&!S.sink&&typeof role!=='undefined'&&!auto[role]&&box===roleBox()&&pcuiWalk()&&!(role==='mech'&&typeof planOn==='function'&&planOn())){pcuiCarryGuide(o);pcuiFNear(o)}}catch(e){console.error('pcuiFNear '+e.message)}return o}}
