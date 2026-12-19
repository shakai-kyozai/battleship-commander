// ===== PWA（スマホ・タブレットのホーム画面から開く・電波がなくても遊べる） =====
// service worker は sw.js（リポジトリのいちばん上）。ここは、そのページ側：
// ・sw.js を登録し、開くたびに新しい版があるかを聞く（新しい版を保存し終えたら、下の札で知らせる）。
// ・メニューのはじめの画面の右下に「ホーム画面に入れる」のボタン（#mPwa）。おすと、入れ方の画面（#pwaBox）を出す。
//   Android の Chrome などは「入れる」ボタン（beforeinstallprompt）、iPhone・iPad は［共有］→［ホーム画面に追加］の案内。
// ・タッチの画面を縦に持っているときは「横向きにしてください」の札（#pwaRot）を出す。
// アーティファクト・GAS の入口・ファイル1つの形では service worker を使えない（PWA の URL を案内するだけ）。
const PWA={url:'https://shakai-kyozai.github.io/battleship-commander/',   // ホーム画面に入れられる場所（GitHub Pages）。変えたらここを直す
  ok:false,ready:false,ver:null,bgm:0,ask:null,msg:''};
function pwaCan(){try{return 'serviceWorker' in navigator&&window.isSecureContext&&new URL(document.baseURI).origin===location.origin&&location.protocol!=='file:'&&window.top===window}catch(e){return false}}
function pwaStandalone(){return matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
function pwaIOS(){return /iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
function pwaBgmList(){const L=[];if(typeof BGMCFG!=='undefined')for(const k in BGMCFG.track)for(const n of BGMCFG.track[k])L.push(BGMCFG.dir+n+'.mp3');return [...new Set(L)]}
function pwaPost(m){const c=navigator.serviceWorker&&navigator.serviceWorker.controller;if(c)c.postMessage(m);else if(navigator.serviceWorker)navigator.serviceWorker.ready.then(r=>r.active&&r.active.postMessage(m))}

(function(){
  const st=document.createElement('style');st.textContent=`
#title #mPwa{position:absolute;left:12px;bottom:12px;font:inherit;font-size:13px;padding:6px 14px;border-radius:4px;border:1px solid #4a6680;background:rgba(10,22,34,.85);color:#c9d6e2;cursor:pointer}
#title #mPwa:hover{border-color:#e0a93b;color:#f4e6c8}
#pwaBox{position:fixed;inset:0;z-index:9995;display:none;align-items:center;justify-content:center;background:rgba(3,8,14,.7);font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;color:#e8eef4}
#pwaBox .in{width:640px;max-width:94vw;background:#132131;border:2px solid #44607c;border-radius:10px;padding:18px 22px;line-height:1.65;font-size:15px}
#pwaBox h2{margin:0 0 8px;font-size:20px;color:#f2c14e}#pwaBox ol{margin:6px 0 10px;padding-left:1.4em}#pwaBox .st{font-size:13px;color:#a9bccd;margin:8px 0}
#pwaBox button{font:inherit;font-weight:700;padding:8px 16px;margin:4px 6px 0 0;border-radius:6px;border:2px solid #44607c;background:#1d3247;color:#e8eef4;cursor:pointer}
#pwaBox button.go{background:#f2c14e;color:#1a1a1a;border-color:#f2c14e}#pwaBox code{user-select:all;-webkit-user-select:all;background:#0a1520;padding:2px 6px;border-radius:4px;font-size:14px;word-break:break-all}
#pwaRot{position:fixed;inset:0;z-index:99999;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#0d1620;color:#e8eef4;font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;font-size:18px;text-align:center;padding:20px}
#pwaRot .ph{width:70px;height:116px;border:5px solid #f2c14e;border-radius:12px;animation:pwaR 2s ease-in-out infinite}
@keyframes pwaR{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}
#pwaNote{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9996;display:none;background:#132131;border:2px solid #f2c14e;border-radius:8px;padding:8px 14px;font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;color:#e8eef4;font-size:14px;align-items:center;gap:10px}
#pwaNote button{font:inherit;font-weight:700;padding:4px 10px;border-radius:5px;border:2px solid #f2c14e;background:#f2c14e;color:#1a1a1a;cursor:pointer}#pwaNote button.x{background:none;color:#e8eef4;border-color:#44607c}`;
  document.head.appendChild(st);
  const rot=document.createElement('div');rot.id='pwaRot';rot.innerHTML='<div class="ph"></div><div><b>横向きにしてください</b><br><small>このゲームは横長の画面で遊びます。</small></div>';document.body.appendChild(rot);
  if(typeof FITBOX!=='undefined')FITBOX.skip.pwaRot=1;
  // 縦向きで開いたときは、画面の幅（game.js の CW）が横向きに合わないので、横にしたときに1回だけ開きなおす（まだ何も遊んでいない）
  const port=()=>matchMedia('(pointer:coarse)').matches&&innerHeight>innerWidth*1.05;let wasPort=port();
  const rotChk=()=>{const pt=port();rot.style.display=pt?'flex':'none';if(wasPort&&!pt){wasPort=false;location.reload()}};
  addEventListener('resize',rotChk);addEventListener('orientationchange',rotChk);rotChk();
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();PWA.ask=e;pwaDraw()});
  addEventListener('appinstalled',()=>{PWA.ask=null;PWA.msg='ホーム画面に入れました。';pwaDraw()});
  if(pwaStandalone()){try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}
  if(!pwaCan())return;
  PWA.ok=true;
  navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};
    if(d.t==='ready'){PWA.ready=true;PWA.ver=d.v}
    if(d.t==='saving')PWA.msg='電波がなくても遊べるように、ファイルを保存しています（約35MB）…';
    if(d.t==='ready'&&PWA.msg.startsWith('電波'))PWA.msg='保存しました。電波がなくても遊べます。';
    if(d.t==='fail')PWA.msg='保存できませんでした。電波のよい所で開きなおしてください。';
    if(d.t==='offline')PWA.msg='いまは電波がありません。保存した版で遊べます。';
    if(d.t==='saving'&&PWA.ver)pwaNote('新しい版（'+d.v+'）を読みこんでいます…　終わると自動で新しい版になります。',false);
    if(d.t==='updated'){PWA.ready=true;PWA.ver=d.v;PWA.upd=d.v;pwaAutoReload()}
    if(d.t==='bgmProg'){PWA.bgm=d.done;PWA.msg='音楽を保存しています… '+d.done+'/'+d.all;if(d.done>=d.all)PWA.msg='音楽も保存しました（'+d.all+'曲）。'}
    if(d.t==='status'){PWA.ready=d.ok;PWA.ver=d.v;PWA.bgm=d.bgm}
    if(d.t==='ready'||d.t==='updated'||d.t==='status')pwaFonts();
    pwaDraw()});
  addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').then(()=>{pwaPost({t:'check'});pwaPost({t:'status'})}).catch(()=>{PWA.ok=false})});
  // ホーム画面のアプリは閉じずに裏へ回すことが多いので、前へもどったときと10分ごとにも新しい版を見る（先生 2026-12-17「依頼した更新が入っていない」）
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pwaPost({t:'check'})});
  setInterval(()=>pwaPost({t:'check'}),10*60*1000);
})();

// ページが読んだ字（Google Fonts）を service worker に保存させる（電波がなくても同じ字で出すため）
function pwaFonts(){try{const L=[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>l.href).concat(performance.getEntriesByType('resource').map(r=>r.name)).filter(u=>/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u));
  if(L.length)pwaPost({t:'fonts',list:[...new Set(L)]})}catch(e){}
  pwaGlyphs()}
// 日本語の字は、字の範囲ごとに小さなファイルに分かれていて、画面に出た字の分しか読まない。
// 版ごとに1回、ゲームの文（src のファイル）に出てくる字を全部読ませて、service worker に保存させる（約3〜5MB）。電波がなくても、はじめて出る字が別の字の形にならない。
async function pwaGlyphs(){if(PWA.glyph||!PWA.ready||!document.fonts||!navigator.serviceWorker.controller)return;PWA.glyph=1;
  try{if(localStorage.getItem('bsc_pwa_glyph')===PWA.ver)return}catch(e){}
  try{const fl=await (await fetch('files.json')).json(),set=new Set();
    for(const f of ['index.html',...fl.filter(f=>f.startsWith('src/'))]){const t=await (await fetch(f)).text();for(const ch of t)if(ch.charCodeAt(0)>=0x2000)set.add(ch)}
    const txt=[...set].join('');
    for(const fam of ['BIZ UDPGothic','BIZ UDPMincho'])for(const w of [400,700])await document.fonts.load(w+' 16px "'+fam+'"',txt).catch(()=>{});
    try{localStorage.setItem('bsc_pwa_glyph',PWA.ver||'')}catch(e){}}catch(e){PWA.glyph=0}}
// 新しい版を保存し終えたら、メニュー（タイトル）の画面なら すぐ読みなおす。戦いや設計の途中なら札で知らせ、メニューにもどったときに読みなおす
function pwaIdle(){const t=document.getElementById('title');return !!(t&&getComputedStyle(t).display!=='none')||typeof scr==='undefined'}
function pwaAutoReload(){if(!PWA.upd)return;if(pwaIdle()){pwaNote('新しい版（'+PWA.upd+'）にしています…',false);setTimeout(()=>location.reload(),600);return}
  pwaNote('新しい版（'+PWA.upd+'）を保存しました。いまの戦い・設計のあと、メニューにもどると新しい版になります。',true);
  if(!PWA.wait)PWA.wait=setInterval(()=>{if(pwaIdle()){clearInterval(PWA.wait);location.reload()}},2000)}
function pwaNote(text,reload){let n=document.getElementById('pwaNote');if(!n){n=document.createElement('div');n.id='pwaNote';document.body.appendChild(n)}
  n.innerHTML='<span></span>'+(reload?'<button>開きなおす</button>':'')+'<button class="x">とじる</button>';n.firstChild.textContent=text;n.style.display='flex';
  if(reload)n.querySelector('button').onclick=()=>location.reload();n.querySelector('.x').onclick=()=>{n.style.display='none'}}

function pwaOpen(){let b=document.getElementById('pwaBox');if(!b){b=document.createElement('div');b.id='pwaBox';b.onclick=e=>{if(e.target===b)pwaClose()};document.body.appendChild(b)}
  b.style.display='flex';if(PWA.ok)pwaPost({t:'status'});pwaDraw()}
function pwaClose(){const b=document.getElementById('pwaBox');if(b)b.style.display='none'}
function pwaDraw(){const b=document.getElementById('pwaBox');if(!b||b.style.display==='none')return;
  const nb=pwaBgmList().length;let h='<div class="in"><h2>ホーム画面に入れる（スマホ・タブレット）</h2>';
  if(!PWA.ok){
    h+='<p>この開き方（アーティファクト・学校の入口・ファイル1つ）では、ホーム画面に入れられません。スマホ・タブレットのブラウザで、次の URL を開いてから、このボタンをもう一度おしてください。</p><p><code>'+PWA.url+'</code></p>';
  }else if(pwaStandalone()){
    h+='<p>いまはホーム画面から開いています。</p>';
  }else if(PWA.ask){
    h+='<p>下の「ホーム画面に入れる」をおすと、アプリのように全画面・横向きで開けます。</p><button class="go" id="pwaGo">ホーム画面に入れる</button>';
  }else if(pwaIOS()){
    h+='<p>iPhone・iPad では、Safari で次のように入れます。</p><ol><li>画面の下（iPad は上）の［共有］ボタン（四角から上向きの矢印）をおします。</li><li>［ホーム画面に追加］をおします。</li><li>右上の［追加］をおします。</li></ol>';
  }else{
    h+='<p>ブラウザのメニュー（︙ や …）をひらき、［ホーム画面に追加］または［アプリをインストール］をおします。</p>';
  }
  if(PWA.ok){
    h+='<div class="st">電波がなくても遊ぶ：<b>'+(PWA.ready?'できます':'まだです（はじめて開いたあと、少し待つと保存されます）')+'</b>'+(PWA.ver?'（版 '+PWA.ver+'）':'')+'<br>音楽：'+PWA.bgm+'/'+nb+' 曲を保存ずみ（鳴らした曲は自動で保存します）</div>';
    if(PWA.bgm<nb)h+='<button id="pwaBgm">音楽もまとめて保存する（約18MB）</button>';
    h+='<button id="pwaChk">新しい版があるか見る</button>';
  }
  if(document.fullscreenEnabled&&!pwaStandalone()&&matchMedia('(pointer:coarse)').matches)h+='<button id="pwaFs">'+(document.fullscreenElement?'全画面をやめる':'全画面にする')+'</button>';
  if(PWA.msg)h+='<div class="st" id="pwaMsg"></div>';
  h+='<div style="text-align:right;margin-top:10px"><button id="pwaX">とじる</button></div></div>';
  b.innerHTML=h;const $p=id=>document.getElementById(id);
  if($p('pwaMsg'))$p('pwaMsg').textContent=PWA.msg;
  if($p('pwaGo'))$p('pwaGo').onclick=()=>{const a=PWA.ask;PWA.ask=null;a.prompt();a.userChoice.then(r=>{if(r.outcome!=='accepted')PWA.ask=a;pwaDraw()}).catch(()=>{})};
  if($p('pwaBgm'))$p('pwaBgm').onclick=()=>{PWA.msg='音楽を保存しています…';pwaPost({t:'bgm',list:pwaBgmList()});pwaDraw()};
  if($p('pwaChk'))$p('pwaChk').onclick=()=>{PWA.msg='しらべています…';pwaPost({t:'check',manual:1});pwaDraw()};
  if($p('pwaFs'))$p('pwaFs').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:'hide'})).then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}setTimeout(pwaDraw,300)}).catch(()=>{})};
  $p('pwaX').onclick=pwaClose}

// メニューのはじめの画面に「ホーム画面に入れる」のボタン（ホーム画面から開いているときは出さない）
function pwaBtnAdd(page){const t=document.getElementById('title'),old=document.getElementById('mPwa');if(page||pwaStandalone()){if(old)old.remove();return}
  if(!t||old||!document.getElementById('mGo'))return;const b=document.createElement('button');b.id='mPwa';b.innerHTML=uiIc('u_phone')+'＋';b.dataset.tip='ホーム画面に入れる\nスマホ・タブレットのホーム画面から、アプリのように開けるようにします。';b.onclick=pwaOpen;t.appendChild(b)}
{const _smP=showMenu;showMenu=function(page){const r=_smP.apply(this,arguments);pwaBtnAdd(page);return r}}
if(document.getElementById('title')&&document.getElementById('title').style.display!=='none')pwaBtnAdd();
