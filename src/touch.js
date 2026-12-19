// ===== スマホの横持ち（BC17・BC18、成様の要望） =====
// スマホ（タッチの画面で、短い辺が TRAIL.max 以下）では、#app の左右に「レール」を置き、大きなボタンで遊べるようにする。
// ・左のレール #tuL：役の切りかえ（1〜4）・一時停止／再開・メニュー（Esc）
// ・右のレール #tuR：全画面・自動の入/切と、いまの役の主な操作（操艦＝舵と速力、機関＝出力と圧力弁、戦闘＝旋回・距離・追尾・ズーム・撃て、整備＝図の拡大）。
//   持ち場の外を歩いているときは F（操作）・持ち場へもどる・持ち場につく（M）・激励。「撃て」は右下で、上の「最初から」から遠い。
// ・おしている間くり返すボタン（舵・旋回・距離）は、指をはなす・ほかへずらして離す・電話や通知で中断される（pointercancel）と止まる。
// ・全画面にする／やめる、画面の回転、ほかのアプリへ切りかえ、などのときは、おしていた入力（歩く・放水・くり返し・ドラッグ）を全部はなす（tuRelease）。
// ・「最初から」は、タッチのときは確かめの札を出してからやり直す（発射のつもりのおしまちがいを防ぐ）。
// ・#app の中の小さなボタンは、指が少し外れても近いボタン（TUI.near CSS px 以内）をおしたことにする（DOM と、キャンバスの CBTN）。
// レールの幅・スマホの見分け方は game.js のはじめの TRAIL（CW と fit() が使う）。
const TUI={near:22,rep0:380,rep:110,sig:'',hold:new Map(),last:'mouse',fsPref:'bsc_fs'};
function tuFsEl(){return document.fullscreenElement||document.webkitFullscreenElement||null}
function tuFsCan(){return !!(document.fullscreenEnabled||document.webkitFullscreenEnabled)}
function tuStandalone(){return !tuFsEl()&&typeof pwaStandalone==='function'&&pwaStandalone()}
// 全画面にする／やめる（iPhone の Safari はページの全画面がないので、ホーム画面に入れる案内を出す）
function tuFs(on){if(on===undefined)on=!tuFsEl();
  if(!on){try{localStorage.setItem(TUI.fsPref,'0')}catch(e){}const x=document.exitFullscreen||document.webkitExitFullscreen;if(tuFsEl()&&x)Promise.resolve(x.call(document)).catch(()=>{});tuRelease('fs');return}
  if(!tuFsCan()){if(typeof pwaOpen==='function')pwaOpen();return}
  try{localStorage.setItem(TUI.fsPref,'1')}catch(e){}tuRelease('fs');
  const el=document.documentElement,rq=el.requestFullscreen||el.webkitRequestFullscreen;
  try{Promise.resolve(rq.call(el,{navigationUI:'hide'})).then(()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{})}catch(e){}}
function tuFsLabel(){return tuFsEl()?'全画面<small>やめる</small>':'全画面'}

// ---- おしていた入力を全部はなす ----
function tuRelease(why){
  for(const [id,h] of TUI.hold)tuHoldEnd(id);TUI.hold.clear();
  try{if(typeof TPAD!=='undefined'){for(const k in TPAD.btn)delete TPAD.btn[k];TPAD.ptr.clear()}}catch(e){}
  try{if(typeof PCK!=='undefined')for(const k in PCK)delete PCK[k]}catch(e){}
  try{if(typeof PCUI!=='undefined')PCUI.sp=false}catch(e){}
  try{if(typeof PCK2!=='undefined')PCK2.jump=0}catch(e){}
  try{if(typeof BPTR!=='undefined')BPTR.clear();bPan=null;bPinch=null}catch(e){}
  try{if(typeof S!=='undefined'&&S&&S.pc&&typeof role!=='undefined'&&S.pc[role])S.pc[role].mv=null}catch(e){}
  document.querySelectorAll('.tuB.dn').forEach(b=>b.classList.remove('dn'))}
// 全画面をやめたとき（ボタン・戻るの操作のどちらでも）は、読みなおしても全画面にもどさない
for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{tuRelease('fs');if(!tuFsEl()){try{localStorage.setItem(TUI.fsPref,'0')}catch(e){}}TUI.sig='';setTimeout(()=>{if(typeof fit==='function')fit()},60)});
addEventListener('orientationchange',()=>tuRelease('rot'));
addEventListener('blur',()=>tuRelease('blur'));addEventListener('pagehide',()=>tuRelease('hide'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)tuRelease('hidden')});
{let W0=innerWidth,H0=innerHeight;addEventListener('resize',()=>{if(Math.abs(innerWidth-W0)>40||Math.abs(innerHeight-H0)>40)tuRelease('resize');W0=innerWidth;H0=innerHeight})}
addEventListener('pointerdown',e=>{TUI.last=e.pointerType||'mouse'},true);

// ---- 全画面を続ける：全画面のまま読みなおしたときは、次にさわったときに全画面にもどす（自分でやめたときはもどさない） ----
addEventListener('pointerup',e=>{if(!TRAIL.on||tuFsEl()||!tuFsCan()||e.pointerType==='mouse')return;let p='0';try{p=localStorage.getItem(TUI.fsPref)}catch(_){}if(p!=='1')return;
  if(e.target&&e.target.closest&&e.target.closest('[data-tu="fs"],#mFs,#tuAsk'))return;tuFs(true)},true);

// ---- 指が少し外れても、近いボタンをおす ----
function tuScale(){const a=document.getElementById('app'),r=a&&a.getBoundingClientRect();return r&&r.width?r.width/CW:1}
// キャンバスのボタン（CBTN など {x,y,w,h}）から、(x,y) にいちばん近いものを、TUI.near CSS px 以内でえらぶ
function tuNear(L,x,y){if(!TRAIL.on||TUI.last!=='touch'||!L||!L.length)return null;const R=TUI.near/tuScale();let best=null,bd=R;
  for(const b of L){const dx=Math.max(b.x-x,0,x-(b.x+b.w)),dy=Math.max(b.y-y,0,y-(b.y+b.h)),d=Math.hypot(dx,dy);if(d<=bd){bd=d;best=b}}return best}
document.addEventListener('click',e=>{if(!TRAIL.on||TUI.last!=='touch'||!e.isTrusted)return;const t=e.target;if(!t||!t.closest)return;const app=document.getElementById('app');if(!app||!app.contains(t)||t.closest('canvas,button,label,input,select,a,[data-act],.tab'))return;
  let best=null,bd=TUI.near;for(const b of app.querySelectorAll('button,label.auto')){if(!b.offsetParent||b.disabled)continue;const r=b.getBoundingClientRect();if(!r.width)continue;
    const dx=Math.max(r.left-e.clientX,0,e.clientX-r.right),dy=Math.max(r.top-e.clientY,0,e.clientY-r.bottom),d=Math.hypot(dx,dy);if(d<=bd){bd=d;best=b}}
  if(best){e.preventDefault();e.stopImmediatePropagation();best.click()}},true);

// ---- 「最初から」は確かめてから（タッチのとき） ----
function tuAsk(text,okT,fn){let b=document.getElementById('tuAsk');if(!b){b=document.createElement('div');b.id='tuAsk';document.body.appendChild(b)}
  b.innerHTML='<div class="in"><p></p><button class="ok"></button><button class="no">もどる</button></div>';b.querySelector('p').textContent=text;b.querySelector('.ok').textContent=okT;
  b.style.display='flex';const close=()=>{b.style.display='none'};b.querySelector('.ok').onclick=()=>{close();fn()};b.querySelector('.no').onclick=close;b.onclick=e=>{if(e.target===b)close()}}
(function(){const br=document.getElementById('breset');if(!br)return;const f0=br.onclick;
  br.onclick=function(e){if(TRAIL.on&&e&&e.isTrusted){tuAsk('最初からやり直しますか？ いまの戦闘の進み具合は消えます。','最初からやり直す',()=>f0.call(br,e));return}return f0.call(br,e)}})();

// ---- 歩くボタン（キャンバスの ◀▶▲▼・走る・激励・放水）を、指で押せる大きさにする ----
{const _tr=tpadRects;tpadRects=function(){const R=_tr();if(!TRAIL.on)return R;const k=tuScale(),s=Math.max(52,Math.round(52/k)),gp=Math.round(10/k),x=14,yb=CH-96,by=yb-s,ty=by-s-gp;
  const P={u:[x+s+gp,ty,s,s],l:[x,by,s,s],d:[x+s+gp,by,s,s],r:[x+2*(s+gp),by,s,s]};let cx=x+3*(s+gp)+gp*2;const col2=[];
  for(const b of R){if(P[b.k]){[b.x,b.y,b.w,b.h]=P[b.k];continue}col2.push(b)}
  // 走る・激励・放水・水の出方は、十字の右に2段で
  col2.forEach((b,i)=>{b.w=Math.round(s*1.25);b.h=s;b.x=cx+Math.floor(i/2)*(b.w+gp);b.y=i%2?by:ty});return R}}

// ---- レール ----
(function(){if(!TRAIL.on)return;document.body.classList.add('tui');
  const st=document.createElement('style');st.textContent=`
body.tui{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:none;background:#0a141e}
#tuL,#tuR{position:fixed;top:0;bottom:0;z-index:15;display:flex;flex-direction:column;gap:6px;padding:6px 4px calc(6px + env(safe-area-inset-bottom));box-sizing:border-box;background:#0d1822;font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;touch-action:none}
#tuL{left:0;width:${TRAIL.l}px;border-right:1px solid #2b3f52;padding-left:calc(4px + env(safe-area-inset-left))}
#tuR{right:0;width:${TRAIL.r}px;border-left:1px solid #2b3f52;padding-right:calc(4px + env(safe-area-inset-right));display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(44px,58px);align-content:start}
#tuR .sp{grid-column:1/3;flex:1}#tuR .w2{grid-column:1/3}
.tuB{flex:1 1 0;min-height:44px;max-height:64px;border-radius:9px;border:2px solid #3d5870;background:#17293a;color:#e8eef4;font:inherit;font-weight:700;font-size:14px;line-height:1.15;padding:2px;display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.tuB small{font-size:10px;font-weight:400;color:#9fb2c2}.tuB .big{font-size:24px;line-height:1.05}
.tuB.on{background:#f2c14e;color:#1a1a1a;border-color:#f2c14e}.tuB.on small{color:#3a2f12}
.tuB.dn{background:#f2c14e;color:#10202e;border-color:#fff3c4;transform:scale(.96)}
.tuB.fire{background:#8a1f14;border-color:#e8402a;font-size:18px}.tuB.fire.dn{background:#e8402a;color:#fff}
.tuB.au{background:#123826;border-color:#3f9a6a}.tuB.off{opacity:.38}
.tuB .ad{font-size:9px;font-weight:700;color:#7dfc9a}.tuB .uic{width:20px;height:20px}.tuB.on .ad{color:#1b5a30}
#tuR .gap{grid-column:1/3;height:14px}
#tuAsk{position:fixed;inset:0;z-index:99990;display:none;align-items:center;justify-content:center;background:rgba(3,8,14,.72);font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;color:#e8eef4}
#tuAsk .in{background:#132131;border:2px solid #e8402a;border-radius:10px;padding:16px 20px;max-width:86vw;text-align:center;font-size:16px}
#tuAsk button{font:inherit;font-weight:700;min-height:48px;min-width:140px;margin:8px 10px 0;border-radius:8px;border:2px solid #44607c;background:#1d3247;color:#e8eef4}
#tuAsk button.ok{background:#8a1f14;border-color:#e8402a}
#tuSup{position:fixed;inset:0;z-index:99980;display:none;align-items:center;justify-content:center;background:rgba(3,8,14,.55);font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;color:#e8eef4}
#tuSup .in{background:#132131;border:2px solid #4dd0e1;border-radius:10px;padding:12px 16px;text-align:center;font-size:16px}
#tuSup .hd{font-weight:700;color:#f2c14e;margin-bottom:6px}
#tuSup .row{display:flex;align-items:center;gap:10px;margin:6px 0}
#tuSup .nm{min-width:170px;font-weight:700;color:#ffe9a8;background:#1d3247;border-color:#44607c;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center}#tuSup .nm b{color:#4dd0e1}#tuSup .nm small{font-size:12px;color:#c9d6d0;font-weight:400}
#tuSup .in{max-height:94vh;overflow-y:auto;position:relative;padding-top:8px}#tuSup .bk{border-color:#44607c;background:#1d3247;color:#e8eef4;min-width:120px;margin:0 8px 0 0;min-height:44px}#tuSup .hd{display:flex;align-items:center;justify-content:center;margin-right:56px}#tuSup .row button{min-height:44px}#tuSup .row{margin:4px 0}
#tuSup .x{position:absolute;right:6px;top:6px;min-width:48px;min-height:44px;border-color:#44607c;background:#1d3247;color:#e8eef4}
#tuSup button{font:inherit;font-weight:700;min-height:48px;min-width:72px;border-radius:8px;border:2px solid #8a6a2a;background:#3a2e14;color:#ffe9a8}
#tuSup button:disabled{opacity:.35}
#tuSup .nt{font-size:12px;color:#9fb2aa;margin:4px 0}
#title #mFs{position:absolute;left:12px;bottom:56px;font:inherit;font-size:15px;font-weight:700;min-height:48px;padding:6px 16px;border-radius:6px;border:2px solid #f2c14e;background:rgba(10,22,34,.9);color:#f4e6c8}`;
  document.head.appendChild(st);
  const L=document.createElement('div');L.id='tuL';const R=document.createElement('div');R.id='tuR';document.body.append(L,R);
  for(const el of [L,R]){el.addEventListener('pointerdown',tuDown);el.addEventListener('contextmenu',e=>e.preventDefault())}
  addEventListener('pointerup',tuUp,true);addEventListener('pointercancel',tuUp,true);
  document.addEventListener('contextmenu',e=>{if(e.target&&e.target.closest&&e.target.closest('#app'))e.preventDefault()});
  setInterval(tuSync,150);tuSync()})();

// ボタンの表：k＝名前、t＝文字、a＝おしたとき、rep＝おしている間くり返す（a(n) の n は何回め）、hold＝おしている間だけ入（up でもどす）
function tuKey(key,code){const o={key,code,bubbles:true,cancelable:true};document.dispatchEvent(new KeyboardEvent('keydown',o));document.dispatchEvent(new KeyboardEvent('keyup',o))}
function tuOk(){return typeof scr!=='undefined'&&scr==='battle'&&typeof S!=='undefined'&&S&&!S.over}
function tuWalk(){return tuOk()&&S.pc&&S.pc[role]&&S.pc[role].alive&&!auto[role]&&(S.sink||!atStation(S,role))}
function tuLeft(){if(!tuOk())return[];const net=typeof NET!=='undefined'&&NET.live,pb=document.getElementById('pause');
  const L=ROLES.map((r,i)=>({k:'r'+r,t:uiIc('r_'+r)+ROLE_N[r]+(auto[r]?'<span class="ad">A</span>':''),cls:r===role?'on':'',a:()=>{const b=document.querySelector('#tabs [data-r="'+r+'"]');if(b)b.click();else{role=r;buildTabs();buildPanel()}}}));
  L.push({k:'pause',t:(typeof paused!=='undefined'&&paused)?uiIc('u_play')+'<small>再開</small>':uiIc('u_pause')+'<small>一時停止</small>',off:net||!pb||pb.style.display==='none',a:()=>pb&&pb.click()});
  L.push({k:'menu',t:uiIc('u_menu')+'<small>メニュー</small>',a:()=>{if(typeof escOpen==='function')escOpen()}});return L}
function tuRight(){const R=[{k:'fs',t:tuFsLabel(),a:()=>tuFs()}];if(!tuOk())return R;
  const au=auto[role],cb=document.querySelector('#tabs input[data-a="'+role+'"]');
  R.push({k:'auto',t:'A<small>'+(au?'自動 入':'自動 切')+'</small>',cls:au?'au':'',off:!cb||cb.disabled,a:()=>{if(cb&&!cb.disabled)cb.click()}});
  if(au){R.push({k:'note',t:'<small>自動で動いています</small>',cls:'w2',off:1});return R}
  const P=a=>()=>panelAct(a),sh=S.ship,mx=DATA.orders.length-1;
  if(tuWalk()){
    R.push({k:'f',t:'F<small>操作</small>',a:()=>tuKey('f','KeyF')},{k:'h',t:'持ち場<small>へもどる</small>',a:()=>tuKey('h','KeyH')});
    R.push({k:'m',t:'M<small>持ち場</small>',a:()=>tuKey('m','KeyM')},{k:'v',t:uiIc('u_cheer')+'<small>激励 V</small>',a:()=>tuKey('v','KeyV')});
    return R}
  if(role!=='mech'&&shipView[role])R.push({k:'view',t:'持ち場<small>の画面へ</small>',cls:'w2',a:()=>tuKey('m','KeyM')});
  if(role==='helm'){
    R.push({k:'rl',t:'◀<small>舵 左</small>',rep:1,a:P('rudd:-0.25')},{k:'rr',t:'▶<small>舵 右</small>',rep:1,a:P('rudd:0.25')},
      {k:'r0',t:'舵<small>中央</small>',cls:'w2',a:P('rud:0')},
      {k:'ou',t:'▲<small>速力</small>',a:()=>panelAct('ord:'+Math.min(mx,sh.order+1))},{k:'od',t:'▼<small>速力</small>',a:()=>panelAct('ord:'+Math.max(0,sh.order-1))},
      {k:'zm',t:'海図<small>'+(HV.range/1000)+'km</small>',cls:'w2',a:()=>{const Z=[3000,6000,9000];panelAct('zoom:'+Z[(Z.indexOf(HV.range)+1)%Z.length])}})}
  if(role==='eng'){
    R.push({k:'tu',t:'▲<small>出力</small>',a:()=>panelAct('th:'+Math.min(mx,sh.th+1))},{k:'td',t:'▼<small>出力</small>',a:()=>panelAct('th:'+Math.max(0,sh.th-1))},
      {k:'vm',t:'弁 −<small>圧力弁</small>',rep:1,a:P('rv:-10')},{k:'vp',t:'弁 ＋<small>圧力弁</small>',rep:1,a:P('rv:10')},
      {k:'bo',t:'非常<small>出力</small>',a:P('boost')},{k:'sm',t:'煙幕',a:P('smoke')})}
  if(role==='gun'){
    R.push({k:'al',t:'◀<small>旋回</small>',rep:1,a:n=>panelAct('aim:'+(n>10?-3:-1))},{k:'ar',t:'▶<small>旋回</small>',rep:1,a:n=>panelAct('aim:'+(n>10?3:1))},
      {k:'ru',t:'▲<small>距離</small>',rep:1,a:n=>panelAct('rng:'+(n>10?500:100))},{k:'rd',t:'▼<small>距離</small>',rep:1,a:n=>panelAct('rng:'+(n>10?-500:-100))},
      {k:'lk',t:'追尾<small>T</small>',a:P('lock')},{k:'sz',t:'×'+(typeof SCZ!=='undefined'?SCZ:1)+'<small>ズーム</small>',a:()=>{if(typeof SCZS!=='undefined')scopeZoom(SCZS[(SCZS.indexOf(SCZ)+1)%SCZS.length])}},
      {k:'sv',t:'斉射<small>F</small>',cls:'w2',a:P('salvo')},
      {k:'sp',sp:1},{k:'fire',t:'撃て',cls:'w2 fire',a:P('fire')})}
  if(role==='mech'){
    R.push({k:'zi',t:'＋<small>拡大</small>',rep:1,a:P('mvz:in')},{k:'zo',t:'－<small>縮小</small>',rep:1,a:P('mvz:out')},{k:'za',t:'全体',cls:'w2',a:P('mvz:all')},
      {k:'h',t:'持ち場<small>へもどる</small>',cls:'w2',a:()=>tuKey('h','KeyH')})}
  if(typeof supTo==='function'&&supTo(role).length){const b={k:'sup',t:'応援<small>ほかの役へ</small>',cls:'w2',a:()=>tuSup(true)},i=R.findIndex(r=>r.sp);if(i<0)R.push(b);else{/* 戦闘は「撃て」が下に残るよう、斉射と1段に並べる */const sv=R.find(r=>r.k==='sv');if(sv){sv.cls='';b.cls='';b.t='応援<small>ほかへ</small>'}R.splice(i,0,b)}}
  return R}
// 応援の札（スマホ）：盤の［−1 役 ＋1］と同じ操作を、大きなボタンで。開いている間も戦闘は進む
function tuSup(open,to){let b=document.getElementById('tuSup');if(!b){b=document.createElement('div');b.id='tuSup';document.body.appendChild(b);
    b.addEventListener('click',e=>{const v=e.target.closest&&e.target.closest('[data-v]'),t=e.target.closest&&e.target.closest('[data-s]');if(v){b._to=v.dataset.v||null;tuSup()}else if(t&&!t.disabled){panelAct(t.dataset.s);tuSup()}else if(e.target.closest('.x')||(e.target===b&&performance.now()-(b._t||0)>500))b.style.display='none'})}
  if(open){b.style.display='flex';b._t=performance.now();b._to=to||null}if(b.style.display!=='flex')return;if(!tuOk()||auto[role]){b.style.display='none';return}
  const X=DATA.xfer;let h='<div class="in">';
  if(b._to&&typeof supCardRows==='function'){/* 持ち場の札（役の名前をおしたとき） */h+='<div class="hd"><button class="bk" data-v="">◀ 役の一覧へ</button>'+supCardHead(role,b._to)+'</div>'+supCardRows(role,b._to)}
  else{const can=!!supPick(S,role);h+='<div class="hd">'+X.rn[role]+'の班から、ほかの役へ応援を出す</div>';
    for(const to of supTo(role)){const n=supOut0(S,role,to).length,dst=!!supDst(S,to);
      h+='<div class="row"><button data-s="sup:'+role+':'+to+':-1"'+(n?'':' disabled')+'>−1</button><button class="nm" data-v="'+to+'">'+X.rn[to]+'へ応援 <b>'+n+'人</b> ▸</button><button data-s="sup:'+role+':'+to+':1"'+(can&&dst?'':' disabled')+'>＋1</button></div>'}
    if(supDivs(S,X.role[role]).length>1)h+='<button class="bk" data-v="'+role+'">'+X.rn[role]+'の中で回す ▸</button>'}
  b.innerHTML=h.replace('<div class="in">','<div class="in"><button class="x">✕</button>')+'<div class="nt">役の名前をおすと、持ち場ごとに出せます。負傷・戦死した人は引き上げられません。</div></div>'}
setInterval(()=>{if(TRAIL.on)tuSup()},700);
// 文字が同じなら作りなおさない（おしている間にボタンが消えないように）
function tuBig(t){return String(t).replace(/^([◀▶▲▼＋－Ⅱ☰])(<small>)/,'<span class="big">$1</span>$2')}
function tuSync(){const Lb=tuLeft(),Rb=tuRight(),sig=JSON.stringify([Lb,Rb].map(a=>a.map(b=>[b.k,b.t,b.cls,!!b.off])));TUI.btn={};for(const b of Lb.concat(Rb))TUI.btn[b.k]=b;
  if(sig===TUI.sig)return;TUI.sig=sig;const held=[...TUI.hold.values()].map(h=>h.k);
  const H=a=>a.map(b=>b.sp?'<div class="sp"></div>':'<button class="tuB '+(b.cls||'')+(b.off?' off':'')+(held.includes(b.k)?' dn':'')+'" data-tu="'+b.k+'">'+tuBig(b.t)+'</button>').join('');
  document.getElementById('tuL').innerHTML=H(Lb);document.getElementById('tuR').innerHTML=H(Rb)}
function tuDown(e){const el=e.target.closest&&e.target.closest('[data-tu]');if(!el)return;e.preventDefault();const b=TUI.btn[el.dataset.tu];if(!b||b.off)return;
  try{el.setPointerCapture(e.pointerId)}catch(_){}el.classList.add('dn');try{if(window.Snd&&Snd.cue)Snd.cue('key')}catch(_){}
  const h={k:b.k,el,n:0,tm:null};TUI.hold.set(e.pointerId,h);
  try{b.a(0)}catch(err){console.error(err)}TUI.sig='';
  if(b.rep){const go=()=>{h.n++;const bb=TUI.btn[b.k];if(!bb||bb.off||!document.body.contains(h.el)&&!TUI.hold.has(e.pointerId))return tuHoldEnd(e.pointerId);try{bb.a(h.n)}catch(err){}h.tm=setTimeout(go,TUI.rep)};h.tm=setTimeout(go,TUI.rep0)}}
function tuHoldEnd(id){const h=TUI.hold.get(id);if(!h)return;clearTimeout(h.tm);h.tm=null;if(h.el)h.el.classList.remove('dn');TUI.hold.delete(id)}
function tuUp(e){if(TUI.hold.has(e.pointerId))tuHoldEnd(e.pointerId)}

// ---- メニューのはじめの画面と Esc のメニューに「全画面」 ----
function tuFsBtns(){const show=(TRAIL.on||(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches))&&!tuStandalone();
  const t=document.getElementById('title');let b=document.getElementById('mFs');
  if(!show||!t||t.style.display==='none'||!document.getElementById('mGo')){if(b&&(!show||!document.getElementById('mGo')))b.remove();}
  else{if(!b){b=document.createElement('button');b.id='mFs';b.onclick=()=>{tuFs();setTimeout(tuFsBtns,300)};t.appendChild(b)}const tx=tuFsEl()?'全画面をやめる':'⛶ 全画面にする';if(b.textContent!==tx)b.textContent=tx}
  const E=document.getElementById('escm');if(show&&E&&E.style.display!=='none'&&!E.querySelector('[data-a="tufs"]')){const ek=E.querySelector('.ek');if(ek){const x=document.createElement('button');x.className='eo';x.dataset.a='tufs';
    x.innerHTML=(tuFsEl()?'全画面をやめる':'全画面にする')+'<small>'+(tuFsEl()?'ブラウザのバーを出した、もとの画面にもどします':tuFsCan()?'ブラウザのバーをかくして、画面いっぱいに出します':'iPhone では「ホーム画面に入れる」から開くと全画面になります')+'</small>';x.onclick=()=>{tuFs();if(typeof escClose==='function')escClose()};ek.before(x)}}}
setInterval(tuFsBtns,300);
for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{const x=document.querySelector('#escm [data-a="tufs"]');if(x)x.remove();tuFsBtns()});
// ===== スマホ：右下の「士官の箱」と「艦内電話」を開け閉めする（BC18、先生 2026-12-17 のカード「開閉式にする」） =====
// はじめは閉じて、見出しの帯（艦内電話 ▲開く）だけを出す。帯をタップすると開く／閉じる。閉じている間も、至急の知らせ（赤い「至急」の紙）は
// TUI.hotS 秒だけ帯の上に出す（緊急の警報は常に見える）。PC・Chromebook（TRAIL.on でない）は何も変えない。開け閉めは localStorage bsc_tu_rpt
TUI.hotS=10;TUI.rc=true;try{TUI.rc=localStorage.getItem('bsc_tu_rpt')!=='open'}catch(e){}
function tuRptSet(c){TUI.rc=c;try{localStorage.setItem('bsc_tu_rpt',c?'close':'open')}catch(e){}tuRptSync()}
function tuRptSync(){if(!TRAIL.on)return;document.body.classList.toggle('tuRc',TUI.rc);const hd=document.querySelector('#log .rpt-hd');if(!hd)return;
  let t=hd.querySelector('.tuT');if(!t){t=document.createElement('em');t.className='tuT';hd.appendChild(t);
    hd.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();tuRptSet(!TUI.rc)})}
  const txt=TUI.rc?'▲ 開く':'▼ 閉じる';if(t.textContent!==txt)t.textContent=txt}
(function(){if(!TRAIL.on)return;const st=document.createElement('style');st.textContent=`
body.tui #log .rpt-hd{cursor:pointer;min-height:32px;align-items:center;white-space:nowrap}body.tui #log .rpt-hd .tuT{font-style:normal;font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;font-weight:700;font-size:13px;color:#1a1a1a;background:#f2c14e;border-radius:6px;padding:4px 10px;margin-left:6px}
body.tui.tuRc.con #bbottom{height:auto!important;max-height:none}body.tui.tuRc #pcbox{display:none!important}
body.tui.tuRc #log{height:auto!important}body.tui.tuRc #log .rpt-ls{flex:none;padding-bottom:3px}body.tui.tuRc #log .rpt-ls .slip{display:none}body.tui.tuRc #log .rpt-ls .slip.tuHot{display:block}
body.tui #log .rpt-hd span,body.tui #log .rpt-hd i{display:none}body.tui #log .rpt-hd .tuT{margin-left:auto;white-space:nowrap}`;document.head.appendChild(st);
  // 至急の紙が来たら、閉じている間も TUI.hotS 秒だけ出す
  const mark=n=>{if(n.nodeType!==1||!n.classList||!n.classList.contains('slip')||!n.classList.contains('hot'))return;n.classList.add('tuHot');setTimeout(()=>n.classList.remove('tuHot'),TUI.hotS*1000)};
  new MutationObserver(L=>{for(const r of L)for(const n of r.addedNodes)mark(n)}).observe(document.getElementById('log'),{childList:true,subtree:true});
  setInterval(tuRptSync,500);tuRptSync()})();
