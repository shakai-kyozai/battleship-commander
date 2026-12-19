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
  if(p.job&&p.job.mg){const res=act.mgHit(S,role,mgPos(p.job.mg));try{if(res&&window.Snd&&Snd.cue)Snd.cue(res==='done'?'mgDone':res==='miss'?'mgFail':'key')}catch(e){}return true}
  if(!p.job){const L=pcOpts(S,role),o=L.length?L[(PCUI.sel||0)%L.length]:null;if(o)act.interact(S,role,o.k,o.tg);else act.interact(S,role);PCUI.sel=0}return true}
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
  const name=J.k==='fix'?((typeof DEVN!=='undefined'&&DEVN[J.tg])||'装置')+'の応急修理':J.k==='plug'?'穴ふさぎ（'+['木の栓','板と当て物','鋼板の溶接'][Math.min(2,plugSt(S.rooms[J.rid]))]+'）':J.k==='shore'?'隔壁のつっかい棒':'区画の修理';g.textAlign='left';g.font='bold 16px '+FONT;g.fillStyle='#f4e6c8';g.fillText(name,x+16,y+26);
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
  if(p.job){const I=DATA.inter[p.job.k],n={treat:'手当て',treatPc:'手当て',ext:'消火',fix:'応急修理',rep:'修理',magflood:'注水',bal:'弁の操作',med:'受け取り',food:'受け取り',shell:'砲弾を受け取り',give:'砲弾を渡し',lift:'揚弾機に載せ',put:'砲弾を下ろし',hose:'ホースを取り',drop:'ホースをもどし',pick:'遺体を拾い',spray:'放水'}[p.job.k]||'作業';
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
    if(p.phose){const hx=X(p.phose[0]+.5),hy=Y(p.phose[1]+.85),mx=(hx+px)/2,my=Math.max(hy,py)+k*.25;g.lineCap='round';g.beginPath();g.moveTo(hx,hy);g.quadraticCurveTo(mx,my,px,py);g.strokeStyle='rgba(20,28,34,.9)';g.lineWidth=Math.min(16,Math.max(3,k*.06));g.stroke();g.strokeStyle='#8fb6cf';g.lineWidth=Math.min(10,Math.max(2,k*.035));g.stroke()}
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
  // 砲弾は、はしごで別の段へ運べない（先生 2026-12-18）：同じ段の砲塔か、同じ段の揚弾機（そこから上げられる砲塔）へ
  if(p.carry==='shell'&&typeof shellDest==='function'){const DS=shellDest(S,p.c,p.d);if(!DS.length)return{cells:[],say:'砲弾をかかえています：この段には砲塔も揚弾機もありません。はしごでは運べないので、F で下ろします'};
    const room=q=>S.tur[q.to].stock+(S.tur[q.to].hq||0)<DATA.ammo.max;let L=DS.filter(room);const full=!L.length;if(full)L=DS;const ids=[...new Set(L.map(q=>q.id))],cells=[];for(const id of ids)for(const c of SH.byId[id].cells)cells.push(c);
    const lift=L.some(q=>q.via),give=L.some(q=>!q.via);
    return{cells,ids,label:give&&lift?'砲塔・揚弾機':lift?'揚弾機':'砲塔',at:give&&!lift?'F：砲弾を渡す':!give?'F：揚弾機に載せる':'F：渡す・載せる',say:full?'砲弾をかかえています：どの砲塔も弾がいっぱいです。砲塔の弾がへるまで待ちます':'砲弾をかかえています：黄色の点線の先の'+(lift?(give?'砲塔か揚弾機':'揚弾機'):'砲塔')+'へ運び、F で'+(lift?'渡します（揚弾機は砲塔へ上げます。はしごでは運べません）':'渡します')}}
  if(p.carry==='shell'){let ids=(SH.turrets||[]).filter(id=>S.tur[id]&&!S.tur[id].gone&&SH.byId[id]);const need=ids.filter(id=>S.tur[id].stock<DATA.ammo.max);
    if(!ids.length)return{cells:[],say:'砲弾をかかえています（渡せる砲塔がありません）'};const full=!need.length;if(!full)ids=need;const cells=[];for(const id of ids)for(const c of SH.byId[id].cells)cells.push(c);
    return{cells,ids,label:'砲塔',at:'F：砲弾を渡す',say:full?'砲弾をかかえています：どの砲塔も弾がいっぱいです。砲塔の弾がへるまで待ちます':'砲弾をかかえています：黄色の点線の先の砲塔へ運び、F で渡します'}}
  if(p.hose){const cells=[],ids=[];for(const r of SH.rooms)if(S.rooms[r.id].fire>0){ids.push(r.id);for(const c of r.cells)cells.push(c)}
    if(cells.length)return{cells,ids,label:'火災',at:'スペース：放水する',say:'ホースを持っています：黄色の点線の先の火災へ向かい、火の方を向いてスペースで放水します（ホースは'+DATA.inter.hose.len+'マスまで）'};
    return{cells:[[p.hose[0],p.hose[1]]],ids:[],label:'消火栓',at:'F：ホースをもどす',say:'ホースを持っています：火災はありません。黄色の点線の先の消火栓へもどします'}}
  if(p.phose){const L=typeof pumpRooms==='function'?pumpRooms(S,true):[],here=roomAt(S,p.c,p.d),cells=[],ids=[];
    if(L.some(r=>r.id===here))return{cells:[[p.c,p.d]],ids:[here],label:'浸水',at:'水をくんでいます',say:'排水のホースで水をくんでいます。水がなくなったら、ほかの浸水した区画へ運ぶか、ポンプ室のポンプで F でもどします'};
    for(const r of L.sort((a,b)=>pumpUrg(S,b)-pumpUrg(S,a)).slice(0,3)){ids.push(r.id);for(const c of r.cells)cells.push(c)}
    if(cells.length)return{cells,ids,label:'浸水',at:'水をくむ',say:'排水のホースを持っています：黄色の点線の先の浸水した区画に立つと、ポンプが水をくみます（ホースは'+DATA.inter.phose.len+'マスまで）'};
    return{cells:[[p.phose[0],p.phose[1]]],ids:[],label:'ポンプ',at:'F：ホースをもどす',say:'排水のホースを持っています：浸水した区画はありません。黄色の点線の先のポンプへもどします'}}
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
function pcuiCarryShell(o){if(!S||!S.pc)return;try{pcuiSprayDraw(o)}catch(e){}const k=o.cs,Y=d=>o.y+d*k;for(const r of ROLES){const p=S.pc[r];if(!p||!p.alive||p.carry!=='shell')continue;const q=pcPos(p),px=o.x+q[0]*k,pd=q[1]-1;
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
    case 'shell':{if(!rm)return null;if(typeof magRackRect==='function'&&S.magN){const R=magRackRect(rm);return box(R.c+R.w/2,R.d+R.h/2,R.w+.1,R.h+.1)}if(rm.h>rm.w)return room(rm);const L=typeof DEVLAY!=='undefined'&&DEVLAY[rm.t],a=L&&L[0]?phyDevX(rm,L[0][0]):[rm.c+rm.w/2,rm.d+rm.h-.4];return box(a[0],rm.d+rm.h-.34,.6,.6)}
    case 'hose':{const a=String(op.tg).split(',').map(Number);return box(a[0]+.17,a[1]+.7,.36,.6)}
    case 'plug':{if(!rm)return null;const R=S.rooms[rm.id],h=R&&R.hole;if(!h||!R.leak)return room(rm);const [x,y]=holeXY(h);return box(x,y-(h.s==='b'?.12:0),h.s==='b'?.7:.4,h.s==='b'?.4:.7)}
    case 'shore':{if(!rm)return null;const q=bhNeed(S,rm.id)[0];if(!q)return room(rm);const dx=q.a===rm.id?q.X-.25:q.X+.25;return box(dx,(q.d0+q.d1+1)/2,.5,(q.d1-q.d0+1)*.9)}
    case 'drop':return p.hose?box(p.hose[0]+.17,p.hose[1]+.7,.36,.6):null;
    case 'phose':case 'pdrop':{const q=pumpSrc(S,op.tg);return box(q[0]+.71,q[1]+.6,.54,.8)}
    default:return room(SH.byId[op.tg]||rm)}}
// F の相手が絵のある装置（消火栓も）なら {dev,q}（game.js の dvhDraw がかいた絵と同じ組）。絵がない相手は null（今までどおり枠でかこむ）
function pcuiDevOf(p,op){const id=roomAt(S,p.c,p.d),R=id&&S.rooms[id],rm=id&&S.SH.byId[id],hy=(c,d)=>(S.SH.hyd||[]).find(h=>h[0]===c&&h[1]===d);
  switch(op.k){case 'fix':return R&&R.dev?{dev:R.dev,q:op.tg}:null;
    case 'shell':return R&&R.dev&&!S.magN?{dev:R.dev,q:'mag_shell'}:null;
    case 'magflood':{const Q=S.rooms[op.tg];return Q&&Q.dev?{dev:Q.dev,q:'mag_flood'}:null}
    case 'give':{const Q=S.rooms[op.tg];return Q&&Q.dev?{dev:Q.dev,q:'tur_hoist'}:null}
    case 'lift':{const Q=S.rooms[op.tg];return Q&&Q.dev?{dev:Q.dev,q:'hoist_cage'}:null}
    case 'put':return R&&R.dev&&rm?(rm.t==='mag'?(S.magN?null:{dev:R.dev,q:'mag_shell'}):rm.t==='turret'?{dev:R.dev,q:'tur_hoist'}:null):null;
    case 'med':{const Q=S.rooms[op.tg];return Q&&Q.dev?{dev:Q.dev,q:'sb_cab'}:null}
    case 'food':{const Q=S.rooms[op.tg];return Q&&Q.dev?{dev:Q.dev,q:'berth_table'}:null}
    case 'hose':{const a=String(op.tg).split(',').map(Number),h=hy(a[0],a[1]);return h?{dev:h,q:'hyd'}:null}
    case 'drop':{const h=p.hose&&hy(p.hose[0],p.hose[1]);return h?{dev:h,q:'hyd'}:null}}
  return null}
function pcuiFNear(o){PCUI.pill=null;if(!S||!S.pc||S.over||S.blow)return;const p=S.pc[role];if(!p||!p.alive||p.out||p.path.length)return;if(TPAD.btn.noz&&!PCUI.nozP)pcuiQ();PCUI.nozP=!!TPAD.btn.noz;if(p.hose)pcuiHoseChip(o,p);if(p.job)return;const OL=pcOpts(S,role);if(!OL.length){PCUI.sel=0;return}const op=OL[(PCUI.sel||0)%OL.length];
  const k=o.cs,t=performance.now()/1000,bl=.5+.5*Math.sin(t*5);let T=pcuiTarget(o,p,op);g.save();
  // 絵のある装置は、枠ではなく絵の形を光らせる（game.js の dvhDraw がこの次のこまから塗る）。このこまでかかれていなければ枠のまま
  const DV=pcuiDevOf(p,op);if(DV&&typeof DVH!=='undefined'&&DVH.L.some(e=>e.dev===DV.dev&&e.q===DV.q)){DVH.f=DV;DVH.ft=performance.now();const e=DVH.L.find(e=>e.dev===DV.dev&&e.q===DV.q);dvhPaint(e);const q=g.getTransform().inverse().transformPoint(e.M.transformPoint(new DOMPoint(e.x+e.w/2,e.y)));T={x:q.x-4,y:q.y,w:8,h:4,dev:1}}
  // 相手を光る枠でかこむ（四すみのかぎと、うすい光）
  if(T&&!T.dev){const m=T.room?0:4+2*bl,x=T.x-m,y=T.y-m,w=T.w+2*m,h=T.h+2*m,c=Math.min(22,Math.min(w,h)*.3);
    g.fillStyle='rgba(255,226,120,'+((T.room?.05:.12)+.08*bl).toFixed(3)+')';g.beginPath();g.roundRect(x,y,w,h,8);g.fill();
    g.shadowColor='rgba(255,220,90,.9)';g.shadowBlur=10+8*bl;g.strokeStyle='rgba(255,236,150,'+(.75+.25*bl).toFixed(2)+')';g.lineWidth=T.room?3:3.5;g.lineJoin='round';g.beginPath();
    g.moveTo(x,y+c);g.lineTo(x,y);g.lineTo(x+c,y);g.moveTo(x+w-c,y);g.lineTo(x+w,y);g.lineTo(x+w,y+c);g.moveTo(x+w,y+h-c);g.lineTo(x+w,y+h);g.lineTo(x+w-c,y+h);g.moveTo(x+c,y+h);g.lineTo(x,y+h);g.lineTo(x,y+h-c);g.stroke();
    g.shadowBlur=0;if(!T.room){g.strokeStyle='rgba(255,236,150,.45)';g.lineWidth=1.5;g.setLineDash([5,4]);g.beginPath();g.roundRect(x,y,w,h,6);g.stroke();g.setLineDash([])}}
  // 札：士官の頭のよこ。［F］のキーと、することの名前
  const a=pcPos(p),[px,py]=rotPt(o,o.x+a[0]*k,o.y+a[1]*k),tx=op.n+(TPAD.on?'（タップ）':'')+(OL.length>1&&!p.hose?'　Q：ほかの'+(OL.length-1)+'つ':'');g.font='bold 15px '+FONT;const tw=g.measureText(tx).width,W=tw+52,H=30;
  let x=px+Math.min(k*.2,70),y=py-Math.min(k*.62,230)-H/2;if(x+W>CW-8)x=px-Math.min(k*.2,70)-W;x=Math.max(8,x);y=Math.max(96,Math.min(y,CH-H-8));
  g.fillStyle='rgba(8,16,26,.9)';g.beginPath();g.roundRect(x,y,W,H,8);g.fill();g.strokeStyle='#ffd65a';g.lineWidth=1.5;g.stroke();
  g.fillStyle='#ffd65a';g.beginPath();g.roundRect(x+6,y+5,24,20,4);g.fill();g.fillStyle='#231a04';g.textAlign='center';g.fillText('F',x+18,y+21);g.fillStyle='#f4e6c8';g.textAlign='left';g.fillText(tx,x+38,y+21);
  // 札と相手をつなぐ細い線
  if(T&&!T.room){g.strokeStyle='rgba(255,226,120,.6)';g.lineWidth=1.5;g.beginPath();g.moveTo(x+W/2,y+H);g.lineTo(T.x+T.w/2,T.y);g.stroke()}
  g.restore();g.textAlign='left';PCUI.pill={x,y,w:W,h:H};PCUI.pillT=performance.now()}
{const _d=drawShip;drawShip=function(box,mode){const o=_d(box,mode);try{if(S&&S.pc&&!S.sink&&typeof role!=='undefined'&&!auto[role]&&box===roleBox()&&pcuiWalk()&&!(role==='mech'&&typeof planOn==='function'&&planOn())){pcuiCarryGuide(o);pcuiFNear(o)}}catch(e){console.error('pcuiFNear '+e.message)}return o}}

// ===== ホースの放水（スペースをおしている間）と、Q の切りかえ（ホースを持っているとき＝水の出方、持っていないとき＝F の相手） =====
function pcuiQ(){if(!S||!S.pc||auto[role])return;const p=S.pc[role];if(!p||!p.alive)return;if(p.hose){PCUI.fog=!PCUI.fog;try{if(window.Snd&&Snd.cue)Snd.cue('key')}catch(e){}}else{const n=pcOpts(S,role).length;if(n>1)PCUI.sel=((PCUI.sel||0)+1)%n}}
addEventListener('keydown',e=>{if(typeof scr==='undefined'||scr!=='battle'||!S||!S.pc||S.over||auto[role]||!pcuiWalk())return;const p=S.pc[role];if(!p||!p.alive)return;
  if(e.key===' '&&p.hose&&!atStation(S,role)){PCUI.sp=true;e.preventDefault();e.stopImmediatePropagation();return}
  if((e.key==='q'||e.key==='Q')&&!e.repeat&&!atStation(S,role)){pcuiQ();e.preventDefault()}},true);
addEventListener('keyup',e=>{if(e.key===' ')PCUI.sp=false},true);addEventListener('blur',()=>{PCUI.sp=false});
// タッチ：ホースを持っている間だけ「放水」（おしている間）と「水の出方」のボタンを足す
{const _tr=tpadRects;tpadRects=function(){const R=_tr(),p=S&&S.pc&&S.pc[role];if(p&&p.hose){const a=R[R.length-1],s=52;R.push({k:'spr',x:a.x+a.w+14,y:a.y,w:s+18,h:s,t:'放水'},{k:'noz',x:a.x+a.w+14+s+26,y:a.y,w:s+18,h:s,t:PCUI.fog?'霧状':'棒状'})}return R}}
// ホースを持っているときの札（士官の足もとの下）：スペースと Q の説明、いまの水の出方
function pcuiHoseChip(o,p){const k=o.cs,a=pcPos(p),[px,py]=rotPt(o,o.x+a[0]*k,o.y+a[1]*k),fog=!!PCUI.fog;g.save();g.font='bold 13px '+FONT;
  const t1='スペース',t2='放水（おしている間）',t3='Q',t4='水の出方：'+(fog?'霧状（近く・広く、熱と煙も下げる）':'棒状（遠くまで、強く消す）'),w1=g.measureText(t1).width+12,w2=g.measureText(t2).width,w3=22,w4=g.measureText(t4).width,W=w1+w2+w3+w4+44,H=26;
  let x=px+Math.min(k*.2,70),y=py-Math.min(k*.62,230)+22;if(x+W>CW-8)x=Math.max(8,CW-8-W);y=Math.max(132,Math.min(y,CH-H-40));g.fillStyle='rgba(8,16,26,.9)';g.beginPath();g.roundRect(x,y,W,H,7);g.fill();g.strokeStyle=p.spr?'#7fd4ff':'#4f86a8';g.lineWidth=1.5;g.stroke();
  let cx=x+8;const key=(t,w)=>{g.fillStyle='#bfe6ff';g.beginPath();g.roundRect(cx,y+4,w,18,4);g.fill();g.fillStyle='#07202e';g.textAlign='center';g.fillText(t,cx+w/2,y+18);cx+=w+6},txt=(t,w)=>{g.fillStyle='#e6f4ff';g.textAlign='left';g.fillText(t,cx,y+18);cx+=w+12};
  key(t1,w1);txt(t2,w2);key(t3,w3);txt(t4,w4);g.restore();g.textAlign='left'}
// 水の絵：棒状＝弧をえがいて遠くへ飛ぶ太い水、先でしぶき。霧状＝近くに広がる細かい水の扇。向きは p.dir、長さは p.spr.len（壁で止まる）
function pcuiSprayDraw(o){if(!S||!S.pc)return;const k=o.cs,t=performance.now()/1000;for(const r of ROLES){const p=S.pc[r];if(!p||!p.alive||!p.hose)continue;const a=pcPos(p),dir=p.dir||1,hx=o.x+(a[0]+dir*.09)*k,hy=o.y+(a[1]-.2)*k;
    // 筒先（ノズル）と、向きの小さな矢印
    g.save();g.strokeStyle='#c9a24a';g.lineWidth=Math.max(2,k*.022);g.lineCap='round';g.beginPath();g.moveTo(hx-dir*k*.05,hy+k*.01);g.lineTo(hx+dir*k*.03,hy-k*.005);g.stroke();
    if(!p.spr){if(r===role&&!auto[r]){g.globalAlpha=.5+.3*Math.sin(t*5);g.fillStyle='#9fdcff';g.beginPath();g.moveTo(hx+dir*k*.16,hy);g.lineTo(hx+dir*k*.09,hy-k*.035);g.lineTo(hx+dir*k*.09,hy+k*.035);g.closePath();g.fill()}g.restore();continue}
    const L=Math.max(.3,p.spr.len-.09)*k,x0=hx+dir*k*.03,y0=hy,fl=o.y+a[1]*k;
    if(p.spr.fog){for(let i=0;i<46;i++){const u=((t*1.6+i/46+gh(i,3))%1),an=(gh(i,7)-.5)*1.1,d=u*L,x=x0+dir*Math.cos(an)*d,y=y0+Math.sin(an)*d+u*u*k*.1,rr=k*(.01+.035*u);if(y>fl)continue;g.globalAlpha=(1-u)*.5;g.fillStyle='#dff2ff';g.beginPath();g.arc(x,y,rr,0,7);g.fill()}
      g.globalAlpha=.16;g.fillStyle='#cfeaff';g.beginPath();g.moveTo(x0,y0);g.lineTo(x0+dir*L*.86,y0-L*.5);g.quadraticCurveTo(x0+dir*L*1.1,y0,x0+dir*L*.86,Math.min(fl,y0+L*.5));g.closePath();g.fill()}
    else{const ex=x0+dir*L,ey=fl-k*.04,mx=(x0+ex)/2,my=y0-Math.min(k*.16,L*.12);
      for(const [w,c,al] of [[k*.05,'rgba(120,190,235,.55)',1],[k*.028,'rgba(225,245,255,.95)',1]]){g.globalAlpha=al;g.strokeStyle=c;g.lineWidth=Math.max(2,w);g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(mx,my+Math.sin(t*14)*k*.006,ex,ey);g.stroke()}
      g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=Math.max(1,k*.008);g.setLineDash([k*.05,k*.07]);g.lineDashOffset=-t*k*2.4;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(mx,my,ex,ey);g.stroke();g.setLineDash([]);
      for(let i=0;i<12;i++){const u=(t*2.2+gh(i,5))%1,an=-Math.PI*(.15+.7*gh(i,9)),v=k*(.1+.16*gh(i,2));g.globalAlpha=(1-u)*.8;g.fillStyle='#e9f7ff';g.beginPath();g.arc(ex+Math.cos(an)*v*u,ey+Math.sin(an)*v*u+u*u*k*.12,Math.max(1.5,k*.014*(1-u*.5)),0,7);g.fill()}}
    g.restore();g.globalAlpha=1}}
