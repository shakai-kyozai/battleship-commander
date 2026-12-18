// ===== スマホのアプリとしてのふるまい（先生 2026-12-18「スマホアプリとして成立させるために」） =====
// ① Android の「戻る」：アプリを閉じずに、Esc と同じ働き（メニューを開く・札を閉じる）。メニューのはじめの画面で Esc のメニューを開いているときだけ、もう一度の「戻る」で閉じる。
//    スマホ（TRAIL.on）か、ホーム画面から開いたとき（pwaStandalone）だけ。パソコンのブラウザの「戻る」は今までどおり。
// ② アプリを裏に回したら（visibilitychange）、ひとりの戦闘は Esc のメニューを開いて一時停止する（もどると「続ける」の札が出ている）。マルチプレイでは止めない。
// ③ セーブを守る：はじめにさわったときに navigator.storage.persist()（容量が足りないときに消されないように、ブラウザにたのむ）。
//    Esc のメニューの「セーブの書き出し・読みこみ」：bsc_ で始まる localStorage を全部1つのファイル（.json）にして保存する／ファイルから読みこむ。
const MOB={back:false,hov:null,lp:null,lpT:450,lpMove:12,hovMs:4000,skip:['bsc_pwa_glyph','bsc_pid']};

// ---- ① 戻るボタン ----
function mobBackOn(){try{if(window.top!==window)return false}catch(e){return false}
  return (typeof TRAIL!=='undefined'&&TRAIL.on)||(typeof pwaStandalone==='function'&&pwaStandalone())}
function mobEsc(){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true}))}
(function(){if(!mobBackOn()||!history.pushState)return;MOB.back=true;
  const arm=()=>{try{history.pushState({bscBack:1},'')}catch(e){}};
  // はじめの1回は、さわったあとで積む（さわる前の pushState は、戻るで飛ばされるブラウザがあるため）
  let armed=false;const first=()=>{if(armed)return;armed=true;arm()};addEventListener('pointerdown',first,{capture:true,once:true});addEventListener('keydown',first,{capture:true,once:true});
  addEventListener('popstate',()=>{
    // メニューのはじめの画面で、Esc のメニューがもう開いている → 2回めの「戻る」なので、アプリを閉じる（積みなおさない）
    const top=typeof escWhere==='function'&&escWhere()==='title'&&typeof ESCM!=='undefined'&&ESCM.open&&ESCM.page==='main';
    if(top){if(typeof escClose==='function')escClose();history.back();return}
    arm();mobEsc()})})();

// ---- ② 裏に回したら一時停止 ----
function mobPause(){if(typeof scr==='undefined'||scr!=='battle'||typeof S==='undefined'||!S||S.over)return;
  if(typeof escNet==='function'&&escNet())return;if(typeof ESCM!=='undefined'&&ESCM.open)return;if(typeof paused!=='undefined'&&paused)return;
  const sp=document.getElementById('setP');if(sp&&getComputedStyle(sp).display!=='none')return;
  if(typeof escOpen==='function'){escOpen();MOB.bgPaused=true}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)mobPause()});
addEventListener('pagehide',mobPause);

// ---- ③ セーブを守る ----
function mobPersist(){try{if(navigator.storage&&navigator.storage.persist&&!MOB.ps){MOB.ps=1;navigator.storage.persisted().then(p=>p||navigator.storage.persist()).then(p=>{MOB.persisted=!!p}).catch(()=>{})}}catch(e){}}
addEventListener('pointerdown',mobPersist,{capture:true,once:true});addEventListener('keydown',mobPersist,{capture:true,once:true});
function mobKeys(){const K=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('bsc_')&&!MOB.skip.includes(k))K.push(k)}return K.sort()}
function mobDump(){const o={};for(const k of mobKeys())o[k]=localStorage.getItem(k);
  return {app:'battleship-commander',v:1,ver:(typeof BSC_VER!=='undefined'?BSC_VER:''),t:Date.now(),data:o}}
function mobStamp(d){d=d||new Date();const z=n=>String(n).padStart(2,'0');return d.getFullYear()+z(d.getMonth()+1)+z(d.getDate())+'_'+z(d.getHours())+z(d.getMinutes())}
function mobExport(){const s=JSON.stringify(mobDump());const nm='battleship_save_'+mobStamp()+'.json';
  try{const f=new File([s],nm,{type:'application/json'});
    // スマホは「共有」でファイル・ドライブ・メッセージに送れる。使えないときはダウンロード
    if(navigator.canShare&&navigator.canShare({files:[f]})&&typeof TRAIL!=='undefined'&&TRAIL.on){navigator.share({files:[f],title:'バトルシップコマンダーのセーブ'}).catch(()=>{});return true}}catch(e){}
  try{const u=URL.createObjectURL(new Blob([s],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=nm;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return true}catch(e){return false}}
function mobCheck(o){return o&&o.app==='battleship-commander'&&o.data&&typeof o.data==='object'&&Object.keys(o.data).length&&Object.keys(o.data).every(k=>k.startsWith('bsc_')&&typeof o.data[k]==='string')}
function mobImport(o){if(!mobCheck(o))return false;const keep=mobDump().data;
  try{for(const k of mobKeys())localStorage.removeItem(k);for(const k in o.data)localStorage.setItem(k,o.data[k]);return true}
  catch(e){try{for(const k of mobKeys())localStorage.removeItem(k);for(const k in keep)localStorage.setItem(k,keep[k])}catch(_){}return false}}
function mobSize(){let n=0;for(const k of mobKeys())n+=(localStorage.getItem(k)||'').length+k.length;return n}
function mobDataHTML(){const n=mobKeys().length,kb=Math.max(1,Math.round(mobSize()/1024));
  return `<div class="eh">セーブの書き出し・読みこみ</div><div class="es">名声・設計・物語の進み具合・士官の経歴・設定は、この端末のブラウザの中だけに保存されています。ブラウザのデータを消すと、なくなります。<br>ときどきファイルに書き出しておくと、別の端末や、消えたあとでも続きから遊べます。</div>
  <div class="es">いまのセーブ：${n}こ（約${kb}KB）${MOB.persisted?'・消されないように指定ずみ':''}</div>
  <button class="eo" data-m="exp">ファイルに書き出す<small>${typeof TRAIL!=='undefined'&&TRAIL.on?'「共有」から保存先をえらびます':'セーブのファイル（.json）を保存します'}</small></button>
  <button class="eo" data-m="imp">ファイルから読みこむ<small>いまのセーブは、ファイルの中身に置きかわります</small></button>
  <div class="es" id="mobMsg" style="min-height:1.6em;color:#ffd27a"></div>
  <button class="eo" data-a="back">もどる</button>`}
function mobPick(){const ip=document.createElement('input');ip.type='file';ip.accept='.json,application/json';ip.style.display='none';document.body.appendChild(ip);
  ip.onchange=()=>{const f=ip.files&&ip.files[0];ip.remove();if(!f)return;const r=new FileReader();r.onload=()=>{let o=null;try{o=JSON.parse(r.result)}catch(e){}
    const msg=document.getElementById('mobMsg');
    if(!mobCheck(o)){if(msg)msg.textContent='このファイルは、バトルシップコマンダーのセーブではありません。';return}
    const when=new Date(o.t||0),txt=`${when.getMonth()+1}月${when.getDate()}日 ${when.getHours()}時${String(when.getMinutes()).padStart(2,'0')}分のセーブを読みこみます。いまのセーブは消えます。よろしいですか？`;
    const go=()=>{if(mobImport(o)){if(msg)msg.textContent='読みこみました。ゲームを開きなおします…';setTimeout(()=>location.reload(),700)}else if(msg)msg.textContent='読みこめませんでした（いまのセーブはそのままです）。'};
    if(typeof tuAsk==='function'&&typeof TRAIL!=='undefined'&&TRAIL.on)tuAsk(txt,'読みこむ',go);else if(confirm(txt))go()};r.readAsText(f)};ip.click()}
// Esc のメニューに「セーブの書き出し・読みこみ」を足す（戦闘中は出さない：読みこむと開きなおすため）
(function(){if(typeof escDraw!=='function')return;const _d=escDraw;
  escDraw=function(){const E=escEl();if(ESCM.page==='mob'){E.innerHTML=`<div class="eb">${mobDataHTML()}<div class="ek">Esc：もどる</div></div>`;
      E.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>escAct(b.dataset.a));
      E.querySelector('[data-m="exp"]').onclick=()=>{const ok=mobExport(),m=document.getElementById('mobMsg');if(m)m.textContent=ok?'書き出しました。':'書き出せませんでした。'};
      E.querySelector('[data-m="imp"]').onclick=mobPick;return}
    const r=_d.apply(this,arguments);if(ESCM.page!=='main'||escWhere()==='battle')return r;
    const b=document.createElement('button');b.className='eo';b.innerHTML='セーブの書き出し・読みこみ<small>名声・設計・物語の進み具合をファイルにとっておけます</small>';b.onclick=()=>{ESCM.page='mob';escDraw()};
    const set=E.querySelector('[data-a="set"]');if(set)set.after(b);return r}})();

// ---- ④ 長おしで説明の札（マウスをのせたときと同じ札） ----
// 指を 0.45秒動かさずに置くと、その場所にマウスをのせたことにして、はなしてからも4秒札を出す。
(function(){const cv=document.getElementById('cv');if(!cv||typeof HOV==='undefined')return;
  const clr=()=>{if(MOB.lp){clearTimeout(MOB.lp.tm);MOB.lp=null}};
  cv.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'){return}clr();const x0=e.clientX,y0=e.clientY;
    MOB.lp={id:e.pointerId,x0,y0,tm:setTimeout(()=>{if(!MOB.lp)return;const [x,y]=bPos({clientX:x0,clientY:y0});MOB.hov={x,y,until:performance.now()+MOB.hovMs};HOV.x=x;HOV.y=y;HOV.t=performance.now();if(navigator.vibrate)try{navigator.vibrate(15)}catch(_){} },MOB.lpT)}},true);
  cv.addEventListener('pointermove',e=>{if(MOB.lp&&e.pointerId===MOB.lp.id&&Math.hypot(e.clientX-MOB.lp.x0,e.clientY-MOB.lp.y0)>MOB.lpMove)clr()},true);
  for(const ev of ['pointerup','pointercancel'])cv.addEventListener(ev,clr,true);
  // 指をはなしたあとのまねのマウスの動き（mouseleave など）で札が消えないよう、毎こま置きなおす
  (function loop(){const h=MOB.hov;if(h){if(performance.now()<h.until){HOV.x=h.x;HOV.y=h.y;HOV.t=performance.now()}else{MOB.hov=null;HOV.x=-1}}requestAnimationFrame(loop)})();
  // 別の所をおしたら消す
  cv.addEventListener('pointerdown',()=>{MOB.hov=null},false)})();

// ---- ⑤ スマホでは Esc のメニューを読める大きさに（fitbox の 0.47倍ではなく 0.8倍・はみ出したらスクロール） ----
(function(){if(typeof TRAIL==='undefined'||!TRAIL.on)return;if(typeof FITBOX!=='undefined')FITBOX.skip.escm=1;
  const st=document.createElement('style');st.textContent=`body.tui #escm{overflow-y:auto;align-items:safe center;padding:6px 0}body.tui #escm .eb{zoom:.8;margin:auto}body.tui #escm button.eo{min-height:52px}`;document.head.appendChild(st)})();
// 画面の低いスマホ（iPhone SE などの横向き 320px）では、右のレールの「撃て」が下で切れるので、ボタンを少し低くつめる
(function(){if(typeof TRAIL==='undefined'||!TRAIL.on)return;const st=document.createElement('style');
  st.textContent='@media (max-height:340px){#tuL,#tuR{gap:4px}#tuR{grid-auto-rows:minmax(38px,58px)}.tuB{min-height:38px}#tuR .gap{height:6px}}';document.head.appendChild(st)})();
