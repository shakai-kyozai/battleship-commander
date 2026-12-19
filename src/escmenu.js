// ===== Esc のメニュー（先生「ESC でメニュー（設定・メニューに戻る・セーブなど）を、どの画面でも」2026-12-15） =====
// ・どの画面でも Esc で出し、もう一度 Esc か「続ける」で閉じる。
// ・ひとりの戦闘では、開いているあいだ一時停止する（閉じると元にもどす）。マルチプレイでは止めない（ほかの人の船が止まるため）。
// ・設計の画面：設計を3つの枠に保存・読みこみ（いまの設計は今までどおり自動で保存される）。
// ・先に消したい物（設計でつかんでいるユニット・隔壁の印、戦闘の円形メニュー、設定の画面）があるときは、Esc はそちらを先に閉じる。
const ESCM={open:false,paused:false,page:'main'};
const ESC_SLOTS=3;
(function(){const st=document.createElement('style');st.textContent=`
#escm{position:fixed;inset:0;z-index:9990;display:none;align-items:center;justify-content:center;background:rgba(3,8,14,.6);font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;color:#e8eef4}
#escm .eb{width:380px;padding:18px 20px 16px;background:linear-gradient(180deg,#16283a,#0d1824);border:2px solid #c9a13f;border-radius:10px;box-shadow:0 0 0 1px #5a4316,0 18px 50px rgba(0,0,0,.6)}
#escm .eh{font-size:20px;font-weight:bold;color:#f4e6c8;letter-spacing:.2em;margin-bottom:4px}
#escm .es{font-size:12px;color:#9fb3c6;margin-bottom:12px;line-height:1.6}
#escm button.eo{display:block;width:100%;margin:6px 0;padding:10px 12px;font:inherit;font-size:16px;text-align:left;color:#f2e8d2;background:linear-gradient(180deg,#24384c,#182836);border:1px solid #4a6680;border-radius:6px;cursor:pointer}
#escm button.eo:hover{border-color:#e0a93b;background:linear-gradient(180deg,#2d4660,#1d3142)}
#escm button.eo small{display:block;font-size:12px;color:#9fb3c6;margin-top:2px}
#escm button.eo.red{border-color:#8a3a30}#escm button.eo.red:hover{border-color:#e05a48}
#escm .slot{display:flex;align-items:center;gap:6px;margin:6px 0;padding:8px 10px;background:#0f1c29;border:1px solid #33506a;border-radius:6px;font-size:14px}
#escm .slot .sn{flex:1;line-height:1.4}#escm .slot .sn small{color:#9fb3c6}
#escm .slot button{font:inherit;font-size:13px;padding:5px 9px;color:#f2e8d2;background:#24384c;border:1px solid #4a6680;border-radius:5px;cursor:pointer}
#escm .slot button:disabled{opacity:.4;cursor:default}
#escm .ek{font-size:12px;color:#7f93a6;margin-top:10px;text-align:right}`;document.head.appendChild(st)})();
function escEl(){let E=document.getElementById('escm');if(!E){E=document.createElement('div');E.id='escm';document.body.appendChild(E);E.addEventListener('mousedown',e=>{if(e.target===E)escClose()})}return E}
function escWhere(){const t=document.getElementById('title');if(t&&t.style.display!=='none'&&getComputedStyle(t).display!=='none')return 'title';return scr}
function escNet(){return typeof NET!=='undefined'&&NET.on}
function escSlotKey(i){return 'bsc_slot'+i}
function escSlot(i){try{const s=JSON.parse(localStorage.getItem(escSlotKey(i))||'null');return s&&s.d&&s.d.hull?s:null}catch(e){return null}}
function escClsName(c){if(typeof clsName==='function')try{return clsName(c)}catch(e){}const C=typeof DES!=='undefined'&&DES.classes[c];return C?(C.name||C.n||c):c}
function escDraw(){const E=escEl(),w=escWhere(),net=escNet();let h='';
  if(ESCM.page==='save'){h=`<div class="eh">設計の保存</div><div class="es">いまの設計は、何もしなくても自動で保存されています。<br>別の設計をとっておきたいときは、枠に保存してください（この端末に保存されます）。</div>`;
    for(let i=1;i<=ESC_SLOTS;i++){const s=escSlot(i),dt=s?new Date(s.t):null;
      h+=`<div class="slot"><div class="sn"><b>枠${i}</b> ${s?(typeof shipNm==='function'&&shipNm(s.d)?'「'+shipNm(s.d)+'」 ':'')+escClsName(s.d.cls)+'<br><small>'+(dt.getMonth()+1)+'月'+dt.getDate()+'日 '+dt.getHours()+'時'+String(dt.getMinutes()).padStart(2,'0')+'分・ユニット'+s.d.units.length+'こ</small>':'<small>空き</small>'}</div>
        <button data-sv="${i}">保存</button><button data-ld="${i}" ${s?'':'disabled'}>読みこむ</button></div>`}
    h+=`<button class="eo" data-a="back">もどる</button>`}
  else{const where={title:'メニューの画面',design:'船の設計',battle:net?'戦闘（マルチプレイ）':'戦闘'}[w]||'';
    h=`<div class="eh">メニュー</div><div class="es">${where}${w==='battle'?(net?'・マルチプレイ中は時間が止まりません':'・メニューを開いているあいだは一時停止しています'):''}</div>`;
    h+=`<button class="eo" data-a="close">続ける<small>Esc でも閉じます</small></button>`;
    h+=`<button class="eo" data-a="set">設定<small>流血・欠損の表現・画質など</small></button>`;
    if(w==='design')h+=`<button class="eo" data-a="save">設計の保存・読みこみ<small>3つの枠に設計をとっておけます</small></button>`;
    if(w==='battle'&&!net)h+=`<button class="eo" data-a="retry">最初からやり直す<small>同じ船・同じ目標で、はじめから戦います</small></button>`;
    if(w==='battle')h+=`<div class="es" style="margin:8px 0 0">名声・物語の進み具合・船の設計は自動で保存されています。戦闘の途中の状態は保存されません。</div>`;
    if(w==='design')h+=`<button class="eo" data-a="menu">メニューへもどる</button>`;
    else if(w==='battle')h+=`<button class="eo red" data-a="menu">${net?'部屋を出てメニューへもどる':'戦闘をやめてメニューへもどる'}<small>${net?'ほかの人の船は、あなたの役を自動で動かして続けます':'この戦闘の結果は残りません'}</small></button>`;
    else h+=`<button class="eo" data-a="menu">メニューのはじめの画面へ</button>`}
  E.innerHTML=`<div class="eb">${h}<div class="ek">Esc：閉じる</div></div>`;
  E.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>escAct(b.dataset.a));
  E.querySelectorAll('[data-sv]').forEach(b=>b.onclick=()=>{try{localStorage.setItem(escSlotKey(b.dataset.sv),JSON.stringify({t:Date.now(),d:DSG}));if(typeof dSay==='function')dSay('枠'+b.dataset.sv+'に保存しました')}catch(e){if(typeof dSay==='function')dSay('保存できませんでした')}escDraw()});
  E.querySelectorAll('[data-ld]').forEach(b=>b.onclick=()=>escLoad(+b.dataset.ld))}
function escLoad(i){const s=escSlot(i);if(!s)return;const keep=localStorage.getItem(DKEY);
  try{localStorage.setItem(DKEY,JSON.stringify(s.d));const d=dLoad();if(typeof push==='function')push();DSG=d;sel=-1;hold=null;changed();drawMid();if(typeof dSay==='function')dSay('枠'+i+'の設計を読みこみました')}
  catch(e){if(keep!==null)try{localStorage.setItem(DKEY,keep)}catch(_){}}escClose()}
function escAct(a){const w=escWhere();
  if(a==='close')return escClose();
  if(a==='save'){ESCM.page='save';return escDraw()}
  if(a==='back'){ESCM.page='main';return escDraw()}
  if(a==='set'){escClose(true);if(typeof setPanel==='function')setPanel(true);return}
  if(a==='retry'){escClose();const b=document.getElementById('breset');if(b)b.click();return}
  if(a==='menu'){escClose();if(escNet()&&typeof netLeave==='function'){netLeave();return}if(w==='title'){MENU_GRP=null;showMenu()}else toMenu()}}
function escOpen(){ESCM.open=true;ESCM.page='main';ESCM.paused=false;
  if(escWhere()==='battle'&&!escNet()&&typeof paused!=='undefined'&&!paused){paused=true;ESCM.paused=true;const b=document.getElementById('pause');if(b)b.textContent='再開'}
  escDraw();escEl().style.display='flex'}
// keepPause：設定の画面へ移るときは、設定を閉じるまで止めたままにする
function escClose(keepPause){ESCM.open=false;escEl().style.display='none';
  if(ESCM.paused&&!keepPause){ESCM.paused=false;if(typeof paused!=='undefined'&&scr==='battle'){paused=false;const b=document.getElementById('pause');if(b)b.textContent='一時停止'}}}
// 設定の画面を閉じたら、Esc のメニューで止めていた分を元にもどす
(function(){const sp=typeof setPanel==='function'?setPanel:null;if(!sp)return;setPanel=function(show){const r=sp.apply(this,arguments);
  if(!show&&ESCM.paused&&!ESCM.open){ESCM.paused=false;if(scr==='battle'){paused=false;const b=document.getElementById('pause');if(b)b.textContent='一時停止'}}return r}})();
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.repeat)return;
  const stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if(ESCM.open){if(ESCM.page!=='main'){ESCM.page='main';escDraw()}else escClose();return stop()}
  const sp=document.getElementById('setP');if(sp&&getComputedStyle(sp).display!=='none'){setPanel(false);return stop()}
  if(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){document.activeElement.blur();return stop()}
  const w=escWhere();
  if(w==='design'&&((typeof dmode!=='undefined'&&(dmode==='wall'||dmode==='hatch'))||(typeof hold!=='undefined'&&hold)||(typeof sel!=='undefined'&&sel>=0)))return;// 設計：つかんでいる物を先に外す
  if(w==='battle'&&typeof RM!=='undefined'&&RM.open)return;// 戦闘：円形メニューを先に閉じる
  escOpen();stop()},true);
// 設計の画面の「メニューへ」のボタン
(function(){const d=document.getElementById('dtop');if(!d||document.getElementById('dmenu'))return;const b=document.createElement('button');b.className='tab';b.id='dmenu';b.textContent='メニューへ';b.title='メニューへもどる（Esc でメニューが出ます）';
  b.style.marginLeft='10px';b.onclick=()=>{if(escNet()&&typeof netLeave==='function')netLeave();else toMenu()};d.appendChild(b)})();

// ===== メニュー画面の整理（先生「物語を進めると航海に出るが被っています」2026-12-15） =====
// 2026-12-15 先生「出撃する・準備するのボタンを用意して、押したらそこから分岐」→ はじめは2つの大きなボタンだけ。押すとその中のカードと「もどる」。
// 7つのカードを「出撃する」（物語・自由に出撃・チュートリアル）と「準備する」（船を造る・造船所・乗員を鍛える・キャラメイク）の2段に分ける。
// 「航海に出る」は、物語とは別に船と目標を自分でえらんで1回だけ戦う所なので「自由に出撃」に名前を変える。
// ほかのファイル（navy.js・yard.js・navy_look.js）がカードを足したあとに並べかえるので、このファイルは files.json のいちばん最後に読む。
(function(){const st=document.createElement('style');st.textContent=`
#title .mgrp{display:flex;align-items:stretch;gap:12px;margin:2px 0 10px}
#title .mgh{writing-mode:vertical-rl;letter-spacing:.35em;font-size:14px;font-weight:bold;color:#e0a93b;border-right:2px solid #8a6a2a;padding:4px 6px 4px 0;display:flex;align-items:center;justify-content:center}
#title .mgrp .menu{margin:0!important;width:auto!important;gap:12px!important}
#title .mgrp .menu .mb{flex:none!important}
#title .mgrp.m1 .mb{width:330px!important;min-height:112px!important;padding:13px 16px!important;font-size:13px!important}
#title .mgrp.m1 .mb b{font-size:22px!important}
#title .mgrp.m1 #mNavy{border-color:#e0b85a;box-shadow:0 0 0 1px #e0b85a,0 0 18px rgba(224,169,59,.25)}
#title .mgrp.m2 .mb{width:246px!important;min-height:92px!important;padding:10px 14px!important;font-size:12px!important;line-height:1.5!important}
#title .mgrp.m2 .mb b{font-size:18px!important;margin-bottom:3px!important}
#title .mgrp.m0 .mb.big{width:420px!important;min-height:150px!important;padding:18px 22px!important;font-size:14px!important}
#title .mgrp.m0 .mb.big b{font-size:30px!important;letter-spacing:.3em!important;margin:4px 0 8px!important}
#title .mgrp.m0 .mb.big:first-child,#title .mgrp.m0 #mMulti{border-color:#e0b85a;box-shadow:0 0 0 1px #e0b85a,0 0 18px rgba(224,169,59,.25)}
#title .mgrp{flex-wrap:wrap;justify-content:center}
#title .mgrp .mback{align-self:center;font:inherit;font-size:15px;padding:10px 16px;color:#f2e8d2;background:#182836;border:1px solid #4a6680;border-radius:6px;cursor:pointer}
#title .mgrp .mback:hover{border-color:#e0a93b}
#title .mb.ic{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;position:relative}
#title .mgrp.m1 .mb.ic{width:230px!important;min-height:150px!important}
#title .mgrp.m2 .mb.ic{width:200px!important;min-height:140px!important}
#title .mb.ic b{margin:0!important}
#title .mb.ic .mbi{width:56px;height:56px;fill:#f3c86a;color:#f3c86a}
#title .mgrp.m0 .mb.ic.big{flex-direction:row;gap:22px;min-height:130px!important}
#title .mgrp.m0 .mb.ic.big .mbi{width:68px;height:68px}
#title .mb.ic .mbn{font-size:13px;color:#9fc3e6;display:flex;align-items:center;gap:4px}
#title .mb.ic .mbn .uic{width:16px;height:16px}
#title .mb.ic .mbdot{position:absolute;top:8px;right:10px;width:22px;height:22px;border-radius:50%;background:#3fbf6a;color:#06140a;font-style:normal;font-weight:bold;font-size:15px;line-height:22px}
#title .rc{width:auto!important;min-width:170px;padding:10px 18px!important;display:flex;justify-content:center}
#title .rc b{display:flex!important;align-items:center;gap:10px;font-size:19px!important;margin:0!important}
#title .rc .rci{width:30px;height:30px}`;document.head.appendChild(st)})();
let MENU_GRP=null;// いま開いている分かれ道（null＝はじめの2つのボタン、'go'＝シングルプレイ、'multi'＝マルチプレイ、'prep'＝準備する）。中の画面からもどると同じ分かれ道へ
let MENU_PREV=null;// 「準備する」を開いた元の分かれ道（'go'・'multi'）。準備するの「もどる」でそこへ（弟さんの案 2026-12-19：準備するはシングル・マルチの両方から入る）
function menuTidy(){const mn=document.querySelector('#title .menu');if(!mn||mn.closest('.mgrp')||!$('mSail'))return;
  const g1=['mNavy','mSail','mTut'],g2=['mBuild','mYard','mFame','mSkill','mChar'];
  const mk=(cls,h,ids,key)=>{const G=document.createElement('div');G.className='mgrp '+cls;G.dataset.g=key;G.innerHTML='';const M=document.createElement('div');M.className='menu';
    for(const id of ids){const b=$(id);if(b){M.appendChild(b);b.addEventListener('click',()=>{MENU_GRP=key},true)}}G.appendChild(M);
    const bk=document.createElement('button');bk.className='mback';bk.textContent='◀ もどる';bk.onclick=()=>{MENU_GRP=key==='prep'?MENU_PREV:null;menuShowGrp()};G.appendChild(bk);return G};
  // マルチプレイの分かれ道のカード（物語を協力で・自由に出撃で部屋を作る・番号で部屋に入る）
  const cs=typeof campGet==='function'&&typeof navyChosen==='function'&&navyChosen()?campGet('coop'):null,nk=typeof navyKey==='function'?navyKey():'',nall=cs&&DATA.navy&&DATA.navy.story&&(DATA.navy.story.ch[nk]||[]).length;
  const tmp=document.createElement('div');tmp.innerHTML=mbIc('mNavyM','m_story','物語を進める',cs&&nall?Math.min(cs.step-1,nall)+'/'+nall:'','協力プレイで物語を進めます。\n進み具合は、部屋を作る人の画面に保存されます。')
    +mbIc('mSailM','m_free','自由に出撃','','船と目標をえらんで部屋を作り、2〜4人で1隻を動かします。')
    +mbIc('mJoin','u_multi','部屋に入る','','友だちが作った部屋に、4けたの番号で入ります。')
    +mbIc('mPrepM','m_prep','準備する','','船を造る・造船所・乗員を鍛える・キャラメイク');
  [...tmp.children].forEach(b=>mn.appendChild(b));
  const tp=document.createElement('div');tp.innerHTML=mbIc('mPrep','m_prep','準備する','','船を造る・造船所・乗員を鍛える・キャラメイク');mn.appendChild(tp.firstChild);
  const A=mk('m1','シングルプレイ',[...g1,'mPrep'],'go'),C=mk('m1','マルチプレイ',['mNavyM','mSailM','mJoin','mPrepM'],'multi'),B=mk('m2','準備する',g2,'prep');
  for(const b of [...mn.children])B.querySelector('.menu').appendChild(b);// 知らないカードは「準備する」の後ろへ
  const T=document.createElement('div');T.className='mgrp m0';T.dataset.g='';
  T.innerHTML=`<div class="menu">${mbIc('mGo','u_solo','シングルプレイ','','1人で4つの役を切りかえて戦います。\n物語・自由に出撃・チュートリアル').replace('mb ic','mb ic big')}
    ${mbIc('mMulti','u_multi','マルチプレイ','','2〜4人で1隻を動かします。\n物語・自由に出撃・部屋に入る').replace('mb ic','mb ic big')}</div>`;
  mn.replaceWith(T);T.after(A);A.after(C);C.after(B);
  const prep=from=>()=>{MENU_PREV=from;MENU_GRP='prep';menuShowGrp()};
  $('mGo').onclick=()=>{MENU_GRP='go';menuShowGrp()};$('mMulti').onclick=()=>{MENU_GRP='multi';menuShowGrp()};
  $('mPrep').onclick=prep('go');$('mPrepM').onclick=prep('multi');
  $('mNavyM').onclick=()=>{if(typeof navyChosen==='function'&&!navyChosen()){showNavy(()=>showMenu());return}if(typeof storySlot==='function')storySlot('coop');showStory(()=>showMenu())};
  $('mSailM').onclick=()=>showMenu('multi');
  $('mJoin').onclick=()=>{showMenu('multi');const c=$('netCd');if(c){c.scrollIntoView({block:'center'});c.focus()}};
  menuShowGrp()}
function menuShowGrp(){for(const G of document.querySelectorAll('#title .mgrp'))G.style.display=(G.dataset.g||null)===MENU_GRP?'flex':'none'}
{const _smT=showMenu;showMenu=function(page){const r=_smT.apply(this,arguments);if(!page)menuTidy();return r}}
if($('title')&&$('title').style.display!=='none')menuTidy();

// ===== 上のバーの 3D・音・設定を、Esc のメニューの「設定」の中へ（先生 2026-12-15） =====
// 上のバーには「メニュー（Esc）」のボタンだけを残す。もとのボタン（#b3d・#bsnd・#bset・#todesign）は、ほかのコードが文字を書きかえるので、消さずに隠す。
(function(){const st=document.createElement('style');st.textContent=`#b3d,#bsnd,#bset,#todesign{display:none!important}
.setr.sw{align-items:center}.setr.sw b{min-width:92px;display:inline-block}`;document.head.appendChild(st);
  const pb=document.getElementById('breset');if(pb&&!document.getElementById('bmenu')){const b=document.createElement('button');b.className='tab';b.id='bmenu';b.textContent='メニュー（Esc）';b.title='設定・3D・音・メニューへもどる';b.onclick=()=>escOpen();pb.after(b)}})();
(function(){if(typeof setPanel!=='function')return;const _sp=setPanel;setPanel=function(show){const r=_sp.apply(this,arguments);const P=document.getElementById('setP');
  if(P&&!document.getElementById('setSnd')){const box=P.querySelector('.setb'),head=box.querySelector('.seth'),d=document.createElement('div');d.style.cssText='display:flex;flex-direction:column;gap:6px;margin-bottom:10px';
    d.innerHTML=`<label class="setr sw"><input type="checkbox" id="setSnd"><span><b>効果音</b><small>砲声・爆発・機関の音など</small></span></label>
      <label class="setr sw"><input type="checkbox" id="set3d"><span><b>3Dモード</b><small id="set3dS">照準器の敵艦を3Dでかきます。重い端末では切ってください</small></span></label>`;
    head.after(d);document.getElementById('setSnd').onchange=e=>{if(typeof Snd!=='undefined')Snd.set(e.target.checked)};
    document.getElementById('set3d').onchange=e=>{if(typeof s3dSet==='function')s3dSet(e.target.checked);setTimeout(()=>setPanel(true),0)}}
  if(show&&P){const s=document.getElementById('setSnd'),t=document.getElementById('set3d');if(s&&typeof Snd!=='undefined')s.checked=!!Snd.on;
    if(t&&typeof S3D!=='undefined'){t.checked=!!S3D.on&&!S3D.fail;const n=document.getElementById('set3dS');if(n&&S3D.fail)n.textContent='この端末では使えません（WebGL がありません）'}}
  return r}})();

// ===== メニューのはじめの画面：流血の表現のオン・オフのボタン（先生 2026-12-16。クレジットの左。設定の「流血・欠損の表現」と同じ設定＝goreSet） =====
(function(){const st=document.createElement('style');st.textContent=`#title #mGore{position:absolute;right:128px;bottom:12px;font:inherit;font-size:13px;padding:6px 14px;border-radius:4px;border:1px solid #4a6680;background:rgba(10,22,34,.85);color:#c9d6e2;cursor:pointer}
#title #mGore:hover{border-color:#e0a93b;color:#f4e6c8}#title #mGore b{color:#f0c060;margin-left:4px}#title #mGore.off b{color:#8fa0b0}`;document.head.appendChild(st)})();
function goreBtn(){const b=document.getElementById('mGore');if(!b)return;b.innerHTML=uiIc('u_gore','uic',GORE_ON?'#e04848':'#8fa0b0')+'<b>'+(GORE_ON?'オン':'オフ')+'</b>';b.classList.toggle('off',!GORE_ON);b.dataset.tip=GORE_ON?'流血の表現：オン\n血・遺体の損傷をかきます。おすとオフにします。':'流血の表現：オフ\n血・遺体の損傷をかきません。おすとオンにします。'}
function goreBtnAdd(page){const t=document.getElementById('title'),old=document.getElementById('mGore');if(page){if(old)old.remove();return}if(!t||old||!document.getElementById('mGo'))return;
  const b=document.createElement('button');b.id='mGore';b.onclick=()=>goreSet(!GORE_ON);t.appendChild(b);goreBtn()}
{const _smG=showMenu;showMenu=function(page){const r=_smG.apply(this,arguments);goreBtnAdd(page);return r}}
if(document.getElementById('title')&&document.getElementById('title').style.display!=='none')goreBtnAdd();
