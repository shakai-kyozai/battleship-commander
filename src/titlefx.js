// ===== タイトル画面の仕上げ（先生 2026-12-19：案 1・3・4・5） =====
// 1）背景：夕方の海を、えらんだ海軍の旗艦（戦艦の3Dの模型 S3DM.bb。艦尾に海軍の旗）が横切る。
//    模型は three.js で「艦の形の小さな絵」に焼き（tbShip）、毎こまはその絵を2Dで動かすだけ（見る角度が少し変わったら焼きなおす）。
//    空・海は2Dで1回だけかいた絵（tbSky）に、海のきらめき・航跡・艦首の波・水面に映る艦を重ねる。#title の下の #tbg（body の直下）。
// 3）題字：真鍮の板に刻んだ文字（CSS）。出るとき、板が押しつけられ、旗艦の主砲が撃ち、少しして水平線に水柱が上がる（tbIntro。音は音が使えるときだけ）。
// 4）入口を分ける：前に戦ったことがあれば、役の説明のかわりに「続きから」の札（前回の日時・艦・物語の章・名声ポイント）。はじめての人には「チュートリアルから始める」の帯。
//    前回の記録は goBattle を包んで localStorage bsc_last に海軍ごとに残す（練習は残さない）。
// 5）背景を動かすか：設定（Esc → 設定）の「タイトル画面の背景」＝自動・動かす・止める（localStorage bsc_tbg）。自動は Chromebook と画質「軽い」で止めた絵。
//    ほかの画面がタイトルの上に重なっている間・タイトルが出ていない間はかかない。
// 模型は S3DM.bb と S3DK.wlm.bb（喫水線）を読むだけなので、模型を入れかえてもそのまま使える。
const TBG={mode:'auto',
  hz:.858,wl:.93,len:.4,   // 水平線・旗艦の喫水線の高さ（画面の高さに対する割合）、旗艦の長さ（画面の幅に対する割合）
  pass:90,fps:30,           // 画面を横切る秒、1秒のこま数
  yaw:.2,                   // 艦をこちらへ少し向ける角度（ラジアン）
  sunX:.24,sunY:.05,        // 夕日の位置（横は幅、縦は水平線からの高さ＝画面の高さに対する割合）
  dpr:1.5,                  // 絵の細かさの上限（画面の点の細かさ）
  again:45,                 // メニューのはじめにもどったとき、前の演出からこの秒より後なら、もう一度撃つ
  on:false,run:false,st:null,t0:0,lastF:0,intro:-1e9,introAt:-1e9,splash:[],flash:[],smoke:[]};
try{const v=localStorage.getItem('bsc_tbg');if(v==='on'||v==='off'||v==='auto')TBG.mode=v}catch(e){}
// 動かすか（自動：Chromebook・画質「軽い」は止めた絵）
function tbMove(){if(TBG.mode==='on')return true;if(TBG.mode==='off')return false;return !(typeof QL_CROS!=='undefined'&&QL_CROS)&&!(typeof QL!=='undefined'&&(QL.mode==='lite'||QL.lite))}
function tbSet(m){TBG.mode=m;try{localStorage.setItem('bsc_tbg',m)}catch(e){}tbUI();TBG.sky=null;tbKick()}

// ----- 見た目の CSS（題字の真鍮の板・続きからの札・はじめての人の帯） -----
(function(){const st=document.createElement('style');st.textContent=`
#tbg{position:fixed;inset:0;z-index:19;pointer-events:none;display:none;background:#0b1626}
#tbg canvas{position:absolute;left:0;top:0;width:100%;height:100%}
#title.tbgOn{background:linear-gradient(180deg,rgba(4,9,14,.55) 0%,rgba(4,9,14,.28) 45%,rgba(4,9,14,.08) 72%,rgba(4,9,14,0) 82%)}
#title.tbgOn.tbgSub{background:linear-gradient(180deg,rgba(4,9,14,.78),rgba(4,9,14,.6) 70%,rgba(4,9,14,.45))}
#title h1{position:relative;padding:4px 44px 2px;margin:0 0 2px;color:#f4d68e;
  text-shadow:0 -1px 0 rgba(255,248,220,.55),0 1px 0 #8a5f1c,0 2px 0 #5c3d10,0 3px 0 #3a260a,0 6px 12px rgba(0,0,0,.65),0 0 26px rgba(240,190,90,.25)}
#title h1::before{content:'';position:absolute;z-index:-1;left:0;right:0;top:-12px;bottom:-40px;border-radius:7px;
  background:radial-gradient(circle at 15px 15px,#f3d68e 0 2px,#6b4a18 3.5px,transparent 4.5px),radial-gradient(circle at calc(100% - 15px) 15px,#f3d68e 0 2px,#6b4a18 3.5px,transparent 4.5px),
   radial-gradient(circle at 15px calc(100% - 15px),#f3d68e 0 2px,#6b4a18 3.5px,transparent 4.5px),radial-gradient(circle at calc(100% - 15px) calc(100% - 15px),#f3d68e 0 2px,#6b4a18 3.5px,transparent 4.5px),
   repeating-linear-gradient(90deg,rgba(255,230,170,.035) 0 1px,rgba(0,0,0,.035) 1px 3px),
   linear-gradient(180deg,#5a4120 0%,#3a2912 45%,#2a1d0b 55%,#46331a 100%);
  box-shadow:inset 0 0 0 1px #e0bb6a,inset 0 0 0 5px #33240f,inset 0 0 0 6px rgba(224,187,106,.55),inset 0 10px 18px rgba(255,220,150,.08),0 8px 24px rgba(0,0,0,.55)}
#title .en{position:relative}
html.en #title h1::before{bottom:-10px}html.en #title h1{margin-bottom:16px}
#title.tbgPre h1,#title.tbgPre .en{opacity:0}
@keyframes tbStamp{0%{opacity:0;transform:scale(1.32) translateY(-6px)}60%{opacity:1;transform:scale(.975)}80%{transform:scale(1.008)}100%{opacity:1;transform:none}}
@keyframes tbFade{0%{opacity:0;letter-spacing:1.1em}100%{opacity:1}}
@keyframes tbShake{0%,100%{transform:none}20%{transform:translate(-3px,1px)}40%{transform:translate(3px,-1px)}60%{transform:translate(-2px,1px)}80%{transform:translate(1px,0)}}
#title.tbgStamp h1{animation:tbStamp .45s cubic-bezier(.2,.8,.3,1) both}
#title.tbgStamp .en{animation:tbFade .7s .35s both}
#title.tbgStamp>.roles,#title.tbgStamp>.mgrp,#title.tbgStamp>#tCont,#title.tbgStamp>#tNew{animation:tbShake .32s .4s}
#tCont{display:flex;align-items:center;gap:22px;width:860px;max-width:92vw;margin:4px 0 22px;padding:14px 24px;font:inherit;text-align:left;cursor:pointer;color:#f2e8d2;
  background:linear-gradient(90deg,rgba(58,40,14,.94),rgba(18,26,36,.92) 46%);border:1px solid #e0b85a;border-radius:8px;box-shadow:0 0 0 1px rgba(224,184,90,.35),0 0 22px rgba(224,169,59,.22)}
#tCont:hover{filter:brightness(1.12)}
#tCont .tc1{flex:none;display:flex;flex-direction:column;align-items:flex-start;min-width:170px}
#tCont .tc1 small{font-size:12px;color:#e0b85a;letter-spacing:.1em;margin-bottom:6px}
#tCont .tc1 b{font-size:30px;letter-spacing:.24em;color:#fff3d2}
#tCont .tc2{flex:1;display:flex;flex-direction:column;gap:3px;font-size:14px;line-height:1.5;color:#c9d6e2;border-left:1px solid rgba(224,184,90,.4);padding-left:20px}
#tCont .tc2 .tcs{font-size:16px;color:#f4e6c8}
#tCont .tc2 .tcf{color:#f0c060}
#tCont .tcg{flex:none;font-size:22px;color:#1b1206;background:linear-gradient(180deg,#f3c35c,#c98d22);border-radius:50%;width:46px;height:46px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 14px rgba(240,180,60,.4)}
#tNew{display:flex;align-items:center;gap:14px;margin:-12px 0 18px}#tCont .uic{width:18px;height:18px}
#tNew button{font:inherit;font-size:15px;font-weight:700;letter-spacing:.06em;padding:8px 18px;border-radius:4px;border:1px solid #ffd98a;background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;cursor:pointer}
#tNew button:hover{filter:brightness(1.1)}
.setr .tbB{display:flex;gap:6px;margin-top:6px}`;document.head.appendChild(st)})();

// ----- 前回の記録（4） -----
function tbLastAll(){try{return JSON.parse(localStorage.getItem('bsc_last')||'{}')||{}}catch(e){return{}}}
function tbLast(){const k=typeof navyKey==='function'?navyKey():'';return tbLastAll()[k]||null}
{const _gb=goBattle;goBattle=function(mid){try{const m=String(mid||''),p=m.split(':');
    if(p[0]&&p[0]!=='practice'&&!(typeof TUT!=='undefined'&&TUT)&&typeof navyKey==='function'){const D=SAIL||DSG,A=tbLastAll(),story=p[6]==='solo'||p[6]==='coop';
      A[navyKey()]={t:Date.now(),ship:D&&typeof shipLabel==='function'?shipLabel(D):'',cls:D&&D.cls||'',pick:typeof SAIL_PICK!=='undefined'?SAIL_PICK:null,story,slot:story?p[6]:'',ch:story?+p[4]||0:0,ms:p[0]};
      localStorage.setItem('bsc_last',JSON.stringify(A))}}catch(e){}
  return _gb.apply(this,arguments)}}
const tbEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tbCamp=()=>{const f=fameLoad(),c=f.camp&&f.camp.solo||{};return{step:c.step||1}};// 物語の進み（navy.js の campGet と同じ所）
function tbStory(){const k=navyKey(),L=(DATA.navy.story.ch[k]||[]),C=tbCamp(),done=Math.min(C.step-1,L.length),c=L[C.step-1];return{k,L,C,done,all:L.length,next:c?{no:C.step,t:c.t}:null}}
function tbContHTML(L){const n=navyOf(navyKey()),f=fameLoad(),S=tbStory();let when='';
  if(L&&L.t){const d=new Date(L.t);when=`${d.getMonth()+1}月${d.getDate()}日 ${d.getHours()}時${d.getMinutes()}分`}
  // 先生 2026-12-19「文字を減らす」：アイコン＋行き先1行＋数。前回の日時・艦は札（data-tip）へ
  const st=!L||L.story,go=st?(S.next?`第${S.next.no}章「${tbEsc(S.next.t)}」`:'物語をすべて終えました'):tbEsc((DATA.missions[L.ms]||{}).n||L.ms||'');
  return`<span class="tc1"><b>続きから</b></span><span class="tc2"><span class="tcs">${uiIc(st?'m_story':'m_free')} ${go}</span><span class="tcf">${L&&L.ship?uiIc('u_ship')+' '+tbEsc(L.ship)+'　':''}${uiIc('g_fame')} ${f.pts||0}　${uiIc('m_story')} ${S.done}/${S.all}</span></span><span class="tcg">▶</span>`}
function tbContTip(L){const n=navyOf(navyKey());let w='';if(L&&L.t){const d=new Date(L.t);w=`${d.getMonth()+1}月${d.getDate()}日 ${d.getHours()}時${d.getMinutes()}分`}
  return[n.n,w&&'前回：'+w,L&&L.ship?(L.story?`${L.ship}で 物語の第${L.ch}章`:`${L.ship}で 自由に出撃`):'','名声ポイント（合計 '+(fameLoad().total||0)+'点）'].filter(Boolean).join('\n')}
function tbHasPlayed(){const L=tbLast();if(L)return true;try{const f=fameLoad();if((f.total||0)>0)return true;return tbCamp().step>1}catch(e){return false}}
function tbMenu(){const T=$('title');if(!T)return;for(const id of ['tCont','tNew']){const o=$(id);if(o)o.remove()}
  const m0=T.querySelector('.mgrp.m0');if(!m0)return;const roles=T.querySelector('.roles');
  if(tbHasPlayed()&&typeof navyChosen==='function'&&navyChosen()){const L=tbLast(),b=document.createElement('button');b.id='tCont';b.innerHTML=tbContHTML(L);b.dataset.tip=tbContTip(L);m0.before(b);
    b.onclick=()=>{MENU_GRP=null;if(L&&!L.story){if(L.pick)SAIL_PICK=L.pick;showMenu('sail')}else showStory(()=>showMenu())}}
  else{const d=document.createElement('div');d.id='tNew';d.innerHTML='<button data-tip="はじめて遊ぶ人は、ここから始めてください。画面の見かた・4つの役・船の設計を順に練習します。">'+uiIc('m_tut')+' チュートリアルから始める</button>';
    (roles||m0).after(d);d.querySelector('button').onclick=()=>{const b=$('mTut');MENU_GRP='go';if(b)b.click();else showMenu('tut')}}
  tbGrp()}
// 出撃する・準備するの分かれ道を開いている間は、続きからの札をかくし、役の説明を出す
function tbGrp(){const c=$('tCont'),n=$('tNew'),r=document.querySelector('#title .roles'),top=typeof MENU_GRP==='undefined'||MENU_GRP===null;
  if(c)c.style.display=top?'flex':'none';if(n)n.style.display=top?'flex':'none';if(r)r.style.display=c&&top?'none':''}
if(typeof menuShowGrp==='function'){const _ms=menuShowGrp;menuShowGrp=function(){const r=_ms.apply(this,arguments);tbGrp();return r}}

// ----- 背景の絵（1・5） -----
function tbEl(){let w=$('tbg');if(w)return w;w=document.createElement('div');w.id='tbg';const c=document.createElement('canvas');w.appendChild(c);
  const T=$('title');document.body.insertBefore(w,T||document.body.firstChild);TBG.c=c;TBG.g=c.getContext('2d');return w}
function tbSize(){const c=TBG.c,k=Math.min(TBG.dpr,window.devicePixelRatio||1),W=innerWidth,H=innerHeight,w=Math.round(W*k),h=Math.round(H*k);
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;TBG.sky=null;TBG.spr=null}TBG.k=k;TBG.W=W;TBG.H=H}
// 決まった乱数（毎回同じ雲・きらめき）
function tbRnd(s){return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}}
// 空と遠くの海を1枚の絵に
function tbSkyBake(){const W=TBG.W,H=TBG.H,k=TBG.k,c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d');g.scale(k,k);
  const hz=H*TBG.hz,sx=W*TBG.sunX,sy=hz-H*TBG.sunY;
  let gr=g.createLinearGradient(0,0,0,hz);gr.addColorStop(0,'#08111f');gr.addColorStop(.35,'#172a47');gr.addColorStop(.62,'#4a4566');gr.addColorStop(.8,'#a25e5a');gr.addColorStop(.93,'#e59058');gr.addColorStop(1,'#ffc77e');g.fillStyle=gr;g.fillRect(0,0,W,hz+1);
  // 夕日の光
  gr=g.createRadialGradient(sx,sy,0,sx,sy,W*.45);gr.addColorStop(0,'rgba(255,214,150,.75)');gr.addColorStop(.12,'rgba(255,170,90,.35)');gr.addColorStop(.45,'rgba(220,110,70,.1)');gr.addColorStop(1,'rgba(200,90,60,0)');g.fillStyle=gr;g.fillRect(0,0,W,hz);
  const R=tbRnd(7);
  // 星（空の上のほう）
  for(let i=0;i<90;i++){const x=R()*W,y=R()*hz*.42,a=.15+R()*.45*(1-y/(hz*.42));g.fillStyle=`rgba(230,236,255,${a.toFixed(3)})`;g.fillRect(x,y,R()<.15?1.6:1,R()<.15?1.6:1)}
  // 雲（夕日で下が照らされた細い雲）
  for(let i=0;i<16;i++){const y=hz*(.32+R()*.55),x=R()*W*1.2-W*.1,w=W*(.12+R()*.3),h=H*(.006+R()*.014),near=1-Math.abs(x+w/2-sx)/W;
    g.save();g.translate(x,y);g.scale(1,h/w*2);gr=g.createRadialGradient(w/2,0,0,w/2,0,w/2);const a=.18+R()*.25;
    gr.addColorStop(0,`rgba(${Math.round(120+100*near)},${Math.round(70+50*near)},${Math.round(80+20*near)},${a})`);gr.addColorStop(1,'rgba(60,40,60,0)');g.fillStyle=gr;g.fillRect(0,-w/2,w,w);g.restore()}
  // 夕日
  g.save();g.beginPath();g.rect(0,0,W,hz);g.clip();gr=g.createRadialGradient(sx,sy,0,sx,sy,H*.03);gr.addColorStop(0,'#fff8e2');gr.addColorStop(.7,'#ffd590');gr.addColorStop(1,'rgba(255,190,110,0)');g.fillStyle=gr;g.beginPath();g.arc(sx,sy,H*.03,0,7);g.fill();g.restore();
  // 遠くの陸（水平線の右に低い島かげ）
  g.fillStyle='rgba(58,40,58,.75)';g.beginPath();g.moveTo(W*.7,hz);for(let x=W*.7;x<=W*1.01;x+=W*.01)g.lineTo(x,hz-H*(.004+.012*Math.sin((x-W*.7)/W*9)**2+.006*Math.sin(x*.05)));g.lineTo(W*1.01,hz);g.fill();
  // 海
  gr=g.createLinearGradient(0,hz,0,H);gr.addColorStop(0,'#7c5a5e');gr.addColorStop(.06,'#3f3b52');gr.addColorStop(.35,'#1d2a3e');gr.addColorStop(1,'#0a121d');g.fillStyle=gr;g.fillRect(0,hz,W,H-hz);
  // 夕日の照り返しの帯
  gr=g.createLinearGradient(sx-W*.09,0,sx+W*.09,0);gr.addColorStop(0,'rgba(255,170,90,0)');gr.addColorStop(.5,'rgba(255,180,100,.28)');gr.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=gr;g.fillRect(sx-W*.09,hz,W*.18,H-hz);
  // 水平線の光の線
  g.fillStyle='rgba(255,214,160,.55)';g.fillRect(0,hz-.5,W,1.2);
  TBG.sky=c}
// 海のきらめき（決まった場所で明るさだけ変わる）
function tbGlints(g,t){const W=TBG.W,H=TBG.H,hz=H*TBG.hz,sx=W*TBG.sunX;if(!TBG.gl){const R=tbRnd(11),L=[];for(let i=0;i<220;i++){const d=R(),y=hz+(H-hz)*Math.pow(d,1.6)+1;L.push([R()*W,y,d,R()*6.28,.6+R()*1.4])}TBG.gl=L}
  for(const [x0,y,d,ph,sp] of TBG.gl){const x=(x0+t*(4+d*10))%W,near=Math.max(0,1-Math.abs(x-sx)/(W*.12)),a=(.08+.5*near)*(.5+.5*Math.sin(t*sp+ph));if(a<.03)continue;
    const w=2+d*26*(.6+near);g.fillStyle=near>.2?`rgba(255,${Math.round(190+40*near)},${Math.round(130+60*near)},${a.toFixed(3)})`:`rgba(170,190,220,${(a*.6).toFixed(3)})`;g.fillRect(x-w/2,y,w,1+d*1.5)}}

// ----- 旗艦の模型（three.js） -----
function tbGL(){if(TBG.R||TBG.fail)return TBG.R;try{const T=window.T3;if(!T||!T.GLTFLoader||typeof S3DM==='undefined'||!S3DM.bb)throw 'no model';
    const cv=document.createElement('canvas'),R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true});R.setClearColor(0,0);R.outputColorSpace=T.SRGBColorSpace;R.localClippingEnabled=true;R.setPixelRatio(1);
    const sc=new T.Scene();sc.add(new T.HemisphereLight(0x8d97b8,0x241812,1.15));
    const sun=new T.DirectionalLight(0xffb878,2.6);sun.position.set(-5000,1300,-8000);sc.add(sun);sc.add(sun.target);
    const fill=new T.DirectionalLight(0xffd2a8,.55);fill.position.set(3000,1500,9000);sc.add(fill);sc.add(fill.target);
    const cam=new T.PerspectiveCamera(20,1,10,60000);const clip=new T.Plane(new T.Vector3(0,1,0),0);
    Object.assign(TBG,{R,sc,cam,cv3:cv,clip});
    const ld=new T.GLTFLoader();if(T.MeshoptDecoder)ld.setMeshoptDecoder(T.MeshoptDecoder);const b=Uint8Array.from(atob(S3DM[TBG.cls||'bb']),c=>c.charCodeAt(0)).buffer;
    ld.parse(b,'',gl=>{const g0=gl.scene;g0.traverse(o=>{if(o.isMesh){const m=o.material.clone();if(m.metalness!==undefined){m.metalness=0;m.roughness=.75}m.side=T.DoubleSide;m.clippingPlanes=[clip];o.material=m}});
      g0.updateMatrixWorld(true);const b0=new T.Box3().setFromObject(g0),wl=(typeof S3DK!=='undefined'&&S3DK.wlm&&S3DK.wlm.bb!==undefined)?S3DK.wlm.bb:-2;
      g0.position.set(-(b0.min.x+b0.max.x)/2,-wl,-(b0.min.z+b0.max.z)/2);const grp=new T.Group();grp.add(g0);
      const Lm=(typeof SCOPE!=='undefined'&&SCOPE.len&&SCOPE.len.bb)||245;grp.userData.s=Lm/(b0.max.z-b0.min.z);grp.scale.setScalar(grp.userData.s);
      grp.userData.top=(b0.max.y-wl)*grp.userData.s;grp.userData.L=Lm;grp.userData.B=(b0.max.x-b0.min.x)*grp.userData.s;grp.userData.zs=(b0.min.z+b0.max.z)/2;
      sc.add(grp);TBG.ship=grp;tbFlag();TBG.spr=null;tbKick()},e=>{console.warn('タイトルの旗艦の模型を読めません',e);TBG.fail=true});
  }catch(e){TBG.fail=true}return TBG.R}
// 艦尾の旗（えらんだ海軍の旗：地の色・帯・まん中の丸）
function tbFlag(){const T=window.T3,sh=TBG.ship;if(!T||!sh)return;if(TBG.fl){TBG.fl.parent.remove(TBG.fl);TBG.fl=null}
  const n=typeof navyOf==='function'?navyOf(navyKey()):null;if(!n)return;TBG.flK=n.k;const c=document.createElement('canvas');c.width=96;c.height=64;const g=c.getContext('2d');
  g.fillStyle=n.col;g.fillRect(0,0,96,64);g.fillStyle=n.col2;g.fillRect(0,64*.38,96,64*.24);g.fillStyle=n.col;g.strokeStyle=n.col2;g.lineWidth=5;g.beginPath();g.arc(48,32,13,0,7);g.fill();g.stroke();
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const s=1/sh.userData.s,L=sh.userData.L,top=sh.userData.top;
  const geo=new T.PlaneGeometry(1,1,6,1),pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i)+.5;pos.setZ(i,Math.sin(x*3.2)*.08*x)}geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({map:tx,side:T.DoubleSide,emissive:0x332211}));const fw=L*.05,fh=fw*.66;m.scale.set(fw*s,fh*s,1);
  // 艦尾（模型の +z のはし）の竿の先。旗は艦首の反対へなびく
  const pole=new T.Mesh(new T.CylinderGeometry(.18*s,.18*s,top*.42*s,6),new T.MeshLambertMaterial({color:0x2a2a2a}));const zS=L*.5*.96*s;pole.position.set(0,(top*.12+top*.21)*s,zS);
  m.position.set(0,(top*.12+top*.42-fh*.5)*s,zS+fw*.5*s);m.rotation.y=Math.PI/2;
  const grp=new T.Group();grp.add(pole);grp.add(m);sh.add(grp);TBG.fl=grp}
// カメラ：水平線が画面の hz の所、焦点距離 f（画面の点）。艦の中心の画面の横の位置 cx から世界の位置を決める
function tbCam(){const W=TBG.W,H=TBG.H,f=H*1.15,hzY=H*TBG.hz,L=(TBG.ship&&TBG.ship.userData.L)||245,d=f*L/(TBG.len*W),e=(H*TBG.wl-hzY)*d/f;return{W,H,f,hzY,d,e}}
function tbProj(C,x,y,z){const D=-z;return[C.W/2+C.f*x/D,C.hzY-C.f*(y-C.e)/D]}
// 艦の小さな絵を焼く（艦の中心の画面の横位置 cx のときの見え方）
function tbShip(cx){const T=window.T3,R=TBG.R,sh=TBG.ship;if(!R||!sh)return null;const C=tbCam(),x=(cx-C.W/2)*C.d/C.f;
  sh.position.set(x,0,-C.d);sh.rotation.set(0,-Math.PI/2-TBG.yaw,0);sh.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(sh);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const X of [b.min.x,b.max.x])for(const Y of [0,b.max.y])for(const Z of [b.min.z,b.max.z]){const p=tbProj(C,X,Y,Z);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
  const k=TBG.k,pad=6;x0=Math.floor(x0-pad);y0=Math.floor(y0-pad);x1=Math.ceil(x1+pad);y1=Math.ceil(y1+2);const w=Math.max(4,x1-x0),h=Math.max(4,y1-y0);
  const cam=TBG.cam,Hv=2*C.hzY;cam.aspect=C.W/Hv;cam.fov=2*Math.atan(Hv/2/C.f)*180/Math.PI;cam.position.set(0,C.e,0);cam.rotation.set(0,0,0);cam.setViewOffset(C.W*k,Hv*k,x0*k,y0*k,w*k,h*k);cam.updateProjectionMatrix();
  R.setSize(Math.round(w*k),Math.round(h*k),false);R.render(TBG.sc,cam);
  const o=document.createElement('canvas');o.width=Math.round(w*k);o.height=Math.round(h*k);o.getContext('2d').drawImage(TBG.cv3,0,0);
  // 艦首・艦尾・砲の位置（画面）
  const L=sh.userData.L,fw=[-Math.sin(sh.rotation.y),-Math.cos(sh.rotation.y)];const at=(u,yy)=>tbProj(C,x+fw[0]*u*L/2,yy,-C.d+fw[1]*u*L/2);// u＝1 艦首・−1 艦尾
  const top=sh.userData.top;
  return{cv:o,cx,x0,y0,w,h,wl:C.hzY+C.f*C.e/C.d,bow:at(1,0),stern:at(-1,0),guns:[at(.56,top*.2),at(.36,top*.26),at(-.5,top*.22)],stack:at(.05,top*.55),top}}

// ----- 1こま -----
function tbShipX(t){const W=TBG.W,Lp=TBG.len*W*1.15,span=W+Lp*1.2;return -Lp*.6+((t/TBG.pass+.42)%1)*span}
function tbFrame(t){const g=TBG.g,W=TBG.W,H=TBG.H,k=TBG.k;if(!TBG.sky)tbSkyBake();g.setTransform(k,0,0,k,0,0);g.drawImage(TBG.sky,0,0,W,H);
  tbGlints(g,t);const fl=TBG.flash.length&&t-TBG.flash[0].t<.5?Math.max(0,1-(t-TBG.flash[0].t)/.5):0;
  if(TBG.ship){const cx=tbShipX(t);let S=TBG.spr;if(!S||Math.abs(S.cx-cx)>W*.03||TBG.flK!==navyKey()){if(TBG.flK!==navyKey())tbFlag();S=TBG.spr=tbShip(cx)}
    if(S){const dx=cx-S.cx,bob=Math.sin(t*.7)*.6,wl=S.wl;
      // 水面に映る艦
      g.save();g.globalAlpha=.2;g.translate(S.x0+dx,wl+bob);g.scale(1,-.55);g.drawImage(S.cv,0,0,S.cv.width,(wl-S.y0)*k,0,-(wl-S.y0),S.w,wl-S.y0);g.restore();g.globalAlpha=1;
      // 航跡（艦尾から後ろへ、広がりながらうすくなる）
      const st=[S.stern[0]+dx,S.stern[1]+bob],bw=[S.bow[0]+dx,S.bow[1]+bob],Lp=Math.abs(bw[0]-st[0]),sg=Math.sign(st[0]-bw[0])||-1;
      for(let i=0;i<18;i++){const u=i/17,x=st[0]+sg*u*Lp*.75,y=st[1]+1.5+u*2.5,w=Lp*(.035+.05*u),a=.22*(1-u)*(0.8+.2*Math.sin(t*2.6+i*1.7));g.fillStyle=`rgba(225,222,215,${a.toFixed(3)})`;g.beginPath();g.ellipse(x,y,w,1+u*2.4,0,0,7);g.fill()}
      // 艦
      g.drawImage(S.cv,S.x0+dx,S.y0+bob,S.w,S.h);
      if(fl){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=fl*.35;g.drawImage(S.cv,S.x0+dx,S.y0+bob,S.w,S.h);g.restore()}
      // 艦首の波
      for(let i=0;i<4;i++){const a=.42-.09*i,w=Lp*(.012+.01*i);g.fillStyle=`rgba(240,238,230,${a.toFixed(3)})`;g.beginPath();g.ellipse(bw[0]-sg*w*.2,bw[1]+.8,w,1.2+i*.45+Math.sin(t*5+i)*.3,0,0,7);g.fill()}
      // 煙突の煙（うすく後ろへ流れる）
      for(let i=0;i<12;i++){const u=((t*.12+i/12)%1),x=S.stack[0]+dx+sg*u*Lp*.6,y=S.stack[1]+bob-u*H*.04,r=Lp*(.014+u*.06),gr=g.createRadialGradient(x,y,0,x,y,r);
        gr.addColorStop(0,`rgba(46,40,48,${(.2*(1-u)*Math.min(1,u*8)).toFixed(3)})`);gr.addColorStop(1,'rgba(46,40,48,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
      tbIntroDraw(g,t,S,dx,bob)}}
  else tbIntroDraw(g,t,null,0,0)}
// 撃つ・水柱（3）
function tbSalvo(t){TBG.introAt=t;const S=TBG.spr;TBG.flash=[{t}];TBG.smoke=[];TBG.splash=[];const W=TBG.W,H=TBG.H,hz=H*TBG.hz;
  if(S)for(const p of S.guns)TBG.smoke.push({t,x:p[0]-S.cx,y:p[1]});
  const R=tbRnd(Math.floor(t*1000)%9999+3);for(let i=0;i<3;i++)TBG.splash.push({t:t+2.6+i*.18+R()*.1,x:W*(.85+i*.04+R()*.02),y:hz+H*(.003+R()*.005),h:H*(.06+R()*.03)});
  try{if(typeof Snd!=='undefined'&&Snd.ready){Snd.cue('gunBB',.9);setTimeout(()=>{if(TBG.on)Snd.distant(['boom3','boom4'][Math.floor(Math.random()*2)],.35,520,.8,0)},2700)}}catch(e){}}
function tbIntroDraw(g,t,S,dx,bob){const W=TBG.W,H=TBG.H;
  // 砲口の光と煙
  for(const s of TBG.smoke){const a=t-s.t;if(a<0||a>7)continue;const x=s.x+(S?S.cx+dx:0),y=s.y+bob;
    if(a<.35){const r=H*.07*(1-a/.35)+H*.012;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,250,220,.95)');gr.addColorStop(.3,'rgba(255,190,90,.7)');gr.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
    for(let i=0;i<4;i++){const u=Math.min(1,a/7),r=H*(.014+.034*Math.sqrt(a/7))*(1+i*.25),xx=x-a*W*.004*(1+i*.3)+i*r*.4,yy=y-a*H*.004-i*r*.3,gr=g.createRadialGradient(xx,yy,0,xx,yy,r);
      gr.addColorStop(0,`rgba(${88+i*10},${80+i*8},${82+i*8},${(.5*(1-u)).toFixed(3)})`);gr.addColorStop(1,'rgba(80,74,78,0)');g.fillStyle=gr;g.beginPath();g.arc(xx,yy,r,0,7);g.fill()}}
  // 水平線の水柱（先生の水しぶきの絵があれば使う）
  const im=typeof WCI!=='undefined'&&WCI.spl&&WCI.spl.complete&&WCI.spl.naturalWidth?WCI.spl:null;
  for(const s of TBG.splash){const a=t-s.t;if(a<0||a>3.4)continue;const up=Math.min(1,a/.35),fall=a>.9?Math.min(1,(a-.9)/2.5):0,h=s.h*(.3+.7*up)*(1-fall*.3);
    if(im&&typeof WSPL!=='undefined'){const C=WSPL,w=h*C.w/C.h;g.globalAlpha=(1-fall)*.95;g.drawImage(im,(Math.floor(s.x)%C.n)*C.w,0,C.w,C.h,s.x-w/2,s.y-h*.86,w,h);g.globalAlpha=1}
    else{const gr=g.createLinearGradient(0,s.y-h,0,s.y);gr.addColorStop(0,'rgba(235,230,225,0)');gr.addColorStop(.3,`rgba(235,230,225,${.8*(1-fall)})`);gr.addColorStop(1,`rgba(255,220,190,${.9*(1-fall)})`);g.fillStyle=gr;g.beginPath();g.ellipse(s.x,s.y-h/2,h*.12*(1+fall),h/2,0,0,7);g.fill()}}}

// ----- 動かす・止める -----
function tbVisible(){const T=$('title');return !!(T&&T.style.display!=='none'&&getComputedStyle(T).display!=='none')}
// ほかの画面（海軍・造船所など）がタイトルの上に重なっていないか（ときどき見る）
function tbCovered(){const T=$('title');try{const el=document.elementFromPoint(innerWidth*.5,innerHeight-4);return !!(el&&T&&!T.contains(el)&&el.id!=='tbg'&&!el.closest('#tbg'))}catch(e){return false}}
function tbKick(){const w=tbEl(),T=$('title'),vis=tbVisible();TBG.on=vis;w.style.display=vis?'block':'none';if(T)T.classList.toggle('tbgOn',vis);if(!vis){TBG.run=false;return}
  tbSize();if(!TBG.R&&!TBG.fail)tbGL();
  if(tbMove()){if(!TBG.run){TBG.run=true;TBG.lastF=0;requestAnimationFrame(tbLoop)}}
  else{TBG.run=false;tbFrame(0);TBG.still=true}}
function tbLoop(ms){if(!TBG.run)return;if(!tbVisible()){tbKick();return}
  const t=ms/1000;if(t-TBG.lastF>=1/TBG.fps-.002){if(!TBG.cov||t-TBG.covT>1){TBG.covT=t;TBG.cov=1;TBG.covered=tbCovered()}if(!TBG.covered&&document.visibilityState==='visible'){TBG.lastF=t;tbSize();tbFrame(t)}}
  requestAnimationFrame(tbLoop)}
// 題字を押しつける・撃つ（メニューのはじめの画面に来たとき。前の演出から TBG.again 秒より後）
function tbIntro(){const T=$('title');if(!T||!T.querySelector('#mGo'))return;const now=performance.now()/1000;if(now-TBG.intro<TBG.again)return;TBG.intro=now;
  T.classList.remove('tbgStamp');T.classList.add('tbgPre');void T.offsetWidth;
  setTimeout(()=>{T.classList.remove('tbgPre');T.classList.add('tbgStamp');if(tbMove())tbSalvo(performance.now()/1000);setTimeout(()=>T.classList.remove('tbgStamp'),1400)},TBG.spr||!tbMove()||TBG.fail?150:700)}
{const _smB=showMenu;showMenu=function(page){const r=_smB.apply(this,arguments);const T=$('title');if(T){T.classList.toggle('tbgSub',!!page);if(!page){tbMenu();tbIntro()}}tbKick();return r}}
(function(){const T=$('title');if(!T)return;new MutationObserver(()=>{const v=tbVisible();if(v!==TBG.on)tbKick()}).observe(T,{attributes:true,attributeFilter:['style']});
  addEventListener('resize',()=>{if(TBG.on){TBG.sky=null;TBG.spr=null;tbKick()}});
  if(tbVisible()){if(T.querySelector('#mGo')){tbMenu();tbIntro()}else T.classList.add('tbgSub')}tbKick()})();

// ----- 設定（Esc → 設定）の「タイトル画面の背景」（5） -----
function tbUI(){const s=$('setTbS');if(!s)return;for(const m of ['auto','on','off']){const b=$('setTb_'+m);if(b)b.classList.toggle('on',TBG.mode===m)}
  s.textContent=TBG.mode==='auto'?'自動（いまは'+(tbMove()?'動かす':'止めた絵')+'）':TBG.mode==='on'?'動かす':'止めた絵'}
(function(){if(typeof setPanel!=='function')return;const _sp=setPanel;setPanel=function(show){const r=_sp.apply(this,arguments);const P=$('setP');
  if(P&&!$('setTb')){const box=P.querySelector('.setb'),x=$('setX')&&$('setX').parentNode;const d=document.createElement('div');d.id='setTb';d.style.marginTop='12px';
    d.innerHTML='<div class="setr" style="display:block;cursor:default"><b>タイトル画面の背景</b>　<small id="setTbS"></small><div class="tbB"><button class="tab" id="setTb_auto">自動</button><button class="tab" id="setTb_on">動かす</button><button class="tab" id="setTb_off">止めた絵</button></div></div>'
      +'<div class="setn">夕方の海を旗艦が横切る背景です。「止めた絵」にすると、動きを止めて軽くします。「自動」では、学校の Chromebook と画質「軽い」のときに止めた絵になります。</div>';
    if(x&&x.parentNode===box)box.insertBefore(d,x);else box.appendChild(d);for(const m of ['auto','on','off'])$('setTb_'+m).onclick=()=>tbSet(m)}
  if(show)tbUI();return r}})();
