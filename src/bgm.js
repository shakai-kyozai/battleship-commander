// ===== 音楽（先生が Flow Music で作った BGM-1〜11。data/bgm/bgmNN.mp3、作り方は tools/bgm_pack.py） =====
// 1曲ずつ別のファイルで、鳴らす曲だけを読む（<audio>。ページを重くしない）。場面が変わると 1.5秒で曲をかさねて切りかえる。
// 場面のえらび方は bgmScene、曲と大きさは BGMCFG。設定の画面（Esc → 設定）に「音楽」の入/切と音量（localStorage bsc_bgm・bsc_bgm_v）。
// ほかのファイルの設定の画面（escmenu.js の setPanel）を包むので、files.json の最後に読む。
const BGMCFG={dir:'data/bgm/',
  track:{title:['bgm01'],      // BGM-1 メインテーマ（メニューのはじめの画面）
    battle:['bgm02'],          // BGM-2 戦闘（ふつう）
    boss:['bgm03'],            // BGM-3 宿敵の旗艦が出ている戦闘
    chart:['bgm04'],           // BGM-4 物語の海図（海の上にいるとき）
    menu:['bgm05'],            // BGM-5 メニューの中の画面・設計・造船所
    port:['bgm06a','bgm06b'],  // BGM-6 寄港地（物語の海図で港にいるとき。2曲から えらぶ）
    hard:['bgm07'],            // BGM-7 劣勢（沈みはじめた・浸水が沈没の手前の半分をこえた）
    op:['bgm08'],              // BGM-8 連戦（補給なしの3連戦）
    win:['bgm09'],             // BGM-9 結果：勝利（1回だけ）
    lose:['bgm10'],            // BGM-10 結果：敗北・沈没（1回だけ）
    tut:['bgm11']},            // BGM-11 練習（チュートリアル）
  once:{win:1,lose:1},         // くり返さない曲
  gain:{battle:.8,boss:.85,hard:.8,op:.8},   // 戦闘の曲は効果音が聞こえるように少し小さく
  vol:.4,                      // はじめの音量（0〜1）
  fade:1.5,                    // 曲を切りかえるときの秒
  hardAt:.5};                  // 劣勢の曲にする浸水（沈没が避けられない量の何割）
const BGM={on:true,v:BGMCFG.vol,cur:null,a:null,old:[],scene:null,hard:null,started:false};
try{BGM.on=localStorage.getItem('bsc_bgm')!=='0';const v=parseFloat(localStorage.getItem('bsc_bgm_v'));if(v>=0&&v<=1)BGM.v=v}catch(e){}
function bgmVis(el){return !!(el&&el.getClientRects().length&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden')}
function bgmScene(){
  const ov=document.getElementById('over');if(S&&S.over&&bgmVis(ov))return S.over.win?'win':'lose';
  const nv=document.getElementById('navy');   // 海軍・物語の画面（navy.js）
  if(bgmVis(nv)){const h=nv.querySelector('h2');if(h&&h.textContent==='物語を進める')return document.getElementById('syPort')?'chart':'port';return'title'}
  const ti=document.getElementById('title');
  if(bgmVis(ti))return bgmVis(document.getElementById('mCred'))?'title':'menu';
  const ms=document.getElementById('mission');if(bgmVis(ms))return BGM.scene||'menu';
  if(scr==='battle'&&S&&S.SH){if(S.over)return BGM.scene;if(typeof TUT!=='undefined'&&TUT)return'tut';
    if(BGM.hard!==S){const NR=(DATA.sinkX&&DATA.sinkX.noReturn)||1;if(S.sink||(typeof floodTotal==='function'&&floodTotal(S)/NR>BGMCFG.hardAt))BGM.hard=S}
    if(BGM.hard===S)return'hard';if(S.enemies.some(e=>e.boss&&!e.dead))return'boss';if(S.mag!=null)return'op';return'battle'}
  if(scr==='design')return'menu';return BGM.scene||'title'}
function bgmGain(k){return BGM.v*(BGMCFG.gain[k]||1)}
function bgmPlay(k){const L=BGMCFG.track[k];if(BGM.a){BGM.old.push(BGM.a);BGM.a=null}BGM.cur=k;if(!L||!L.length)return;
  const a=new Audio(BGMCFG.dir+L[Math.floor(Math.random()*L.length)]+'.mp3');a.loop=!BGMCFG.once[k];a.volume=0;a._k=k;a._t=performance.now();a.preload='auto';
  a.play().catch(()=>{BGM.started=false});BGM.a=a}
function bgmTick(){const now=performance.now(),F=BGMCFG.fade*1000;
  if(BGM.on&&BGM.started){const k=bgmScene();if(k&&k!==BGM.scene){BGM.scene=k;bgmPlay(k)}}
  const a=BGM.a;if(a){const target=BGM.on?bgmGain(a._k):0,f=Math.min(1,(now-a._t)/F);a.volume=Math.max(0,Math.min(1,target*f));if(!BGM.on&&!a.paused)a.pause()}
  BGM.old=BGM.old.filter(o=>{const v=o.volume-BGMCFG.vol*250/F;if(v<=0){o.pause();o.src='';return false}o.volume=Math.max(0,v);return true})}
setInterval(bgmTick,250);
// ブラウザは、画面をさわるまで音を出せないので、最初のクリック・キーで始める
function bgmStart(){if(BGM.started||!BGM.on)return;BGM.started=true;if(BGM.a)BGM.a.play().catch(()=>{});bgmTick()}
addEventListener('pointerdown',bgmStart,true);addEventListener('keydown',bgmStart,true);
function bgmSet(on){BGM.on=!!on;try{localStorage.setItem('bsc_bgm',BGM.on?'1':'0')}catch(e){}if(BGM.on){BGM.scene=null;BGM.started=false;bgmStart()}else{if(BGM.a)BGM.a.pause()}}
function bgmVol(v){BGM.v=Math.max(0,Math.min(1,v));try{localStorage.setItem('bsc_bgm_v',String(BGM.v))}catch(e){}}
// 設定の画面：効果音の下に「音楽」の入/切と音量
(function(){if(typeof setPanel!=='function')return;const _sp=setPanel;setPanel=function(show){const r=_sp.apply(this,arguments);const s=document.getElementById('setSnd');
  if(s&&!document.getElementById('setBgm')){const lb=s.closest('label'),d=document.createElement('label');d.className='setr sw';
    d.innerHTML='<input type="checkbox" id="setBgm"><span><b>音楽</b><small>場面ごとの曲。音量 <input type="range" id="setBgmV" min="0" max="100" step="5" style="width:120px;vertical-align:middle"></small></span>';
    lb.after(d);document.getElementById('setBgm').onchange=e=>bgmSet(e.target.checked);document.getElementById('setBgmV').oninput=e=>bgmVol(e.target.value/100)}
  const c=document.getElementById('setBgm'),v=document.getElementById('setBgmV');if(c)c.checked=BGM.on;if(v)v.value=Math.round(BGM.v*100);return r}})();
