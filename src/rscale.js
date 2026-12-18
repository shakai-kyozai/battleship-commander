// ===== 描画の細かさと、重さを調べる（先生 2026-12-18：学校 Chromebook で、1こまの処理が 30ms でも 10コマ前後で止まる） =====
// キャンバス（cv）は #app の大きさ（CW×CH、窓の高さ768の大きさ）でかき、それを窓に合わせて縮めて見せている。
// 先生の窓（1366×598）では 0.78倍に縮むので、かいた点の4割は画面に出ないのに、毎こまかいて GPU に送っていた。
// 細かさ RSC.k：キャンバスの点の数だけを k倍にし、かくときの座標（論理の座標 CW×CH）はそのまま（setTransform・getTransform を包む）。
//   自動＝画面に出る点と同じ（#app の縮み×devicePixelRatio、1まで）。軽い画質のときは RSC.lite（60%）まで下げる（先生の Chromebook の「重さを調べる」で 100%→60% が 10.8→15.4コマ）。設定の「描画の細かさ」（localStorage bsc_rs：auto・1・0.6）。
// GPU の艦内の図（gpuship.js）の下の層・PixiJS も同じ細かさにする。
// 重さを調べる（コマ数の札の「重さを調べる」）：細かさ・艦内の図・水兵・計算を1つずつ変えて、それぞれ4秒のコマ数と処理の時間を表にする。
const RSC={mode:'auto',k:1,lite:.6,list:[]};// lite＝軽い画質の自動の細かさ（先生の Chromebook の表：100% 10.8コマ・60% 15.4コマ）
{const PW=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width'),PH=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'height'),P=CanvasRenderingContext2D.prototype;
  // c（キャンバス）の width・height を論理の大きさにし、点の数は k倍にする。2D の文脈の変換は論理の座標のまま
  window.rsCanvas=function(c){if(c.__rsW!==undefined)return c;let W=PW.get.call(c),H=PH.get.call(c);c.__rk=1;c.__rsW=W;const x=c.getContext('2d');
    const apply=()=>{const k=c.__rk;PW.set.call(c,Math.max(1,Math.round(W*k)));PH.set.call(c,Math.max(1,Math.round(H*k)));c.style.width=W+'px';c.style.height=H+'px';P.setTransform.call(x,k,0,0,k,0,0)};
    Object.defineProperty(c,'width',{configurable:true,get:()=>W,set:v=>{W=+v;c.__rsW=W;apply()}});
    Object.defineProperty(c,'height',{configurable:true,get:()=>H,set:v=>{H=+v;apply()}});
    c.__rsSet=k=>{if(Math.abs(k-c.__rk)<.005)return;c.__rk=k;apply()};
    x.setTransform=function(a,b,cc,d,e,f){const k=c.__rk;if(a&&typeof a==='object'){const m=a;return P.setTransform.call(this,(m.a??m.m11??1)*k,(m.b??m.m12??0)*k,(m.c??m.m21??0)*k,(m.d??m.m22??1)*k,(m.e??m.m41??0)*k,(m.f??m.m42??0)*k)}
      if(a===undefined)return P.setTransform.call(this,k,0,0,k,0,0);return P.setTransform.call(this,a*k,b*k,cc*k,d*k,e*k,f*k)};
    x.resetTransform=function(){P.setTransform.call(this,c.__rk,0,0,c.__rk,0,0)};
    x.getTransform=function(){const k=c.__rk,m=P.getTransform.call(this);return k===1?m:new DOMMatrix([m.a/k,m.b/k,m.c/k,m.d/k,m.e/k,m.f/k])};
    RSC.list.push(c);if(RSC.k!==1)c.__rsSet(RSC.k);return c}}
function rsWant(){const m=RSC.mode;if(m!=='auto')return Math.max(.4,Math.min(1,+m||1));
  let s=1;try{const t=getComputedStyle($('app')).transform;const q=/matrix\(([^,]+)/.exec(t);if(q)s=+q[1]}catch(e){}
  let k=Math.round(s*(devicePixelRatio||1)*100)/100;if(typeof QL!=='undefined'&&QL.lite)k=Math.min(k,RSC.lite);return Math.max(.4,Math.min(1,k))}
if(typeof qlApply==='function'){const _q=qlApply;qlApply=function(l){const r=_q(l);try{rsUpdate()}catch(e){}return r}}
function rsUpdate(){const k=rsWant();if(Math.abs(k-RSC.k)<.005)return;RSC.k=k;for(const c of RSC.list)c.__rsSet(k);
  if(typeof GPUS!=='undefined'&&GPUS.r){try{GPUS.r.resolution=k;GPUS.r.resize(CW,CH)}catch(e){}}}
function rsSet(m,save){RSC.mode=m;if(save)try{localStorage.setItem('bsc_rs',m)}catch(e){}rsUpdate()}
try{const v=localStorage.getItem('bsc_rs');if(v)RSC.mode=v}catch(e){}
rsCanvas(cv);
addEventListener('resize',()=>setTimeout(rsUpdate,0));addEventListener('load',rsUpdate);setTimeout(rsUpdate,0);
// GPU の艦内の図：下の層を同じ細かさに。CH が変わったら大きさも合わせる
if(typeof gpuBegin==='function'){const _gb=gpuBegin;gpuBegin=function(box,o){if(GPUS.bc&&GPUS.bc.__rsW===undefined){rsCanvas(GPUS.bc);GPUS.bx=GPUS.bc.getContext('2d')}
  if(GPUS.bc&&(GPUS.bc.width!==CW||GPUS.bc.height!==CH)){GPUS.bc.width=CW;GPUS.bc.height=CH}
  if(GPUS.r&&(GPUS.r.resolution!==RSC.k||GPUS.r.screen.width!==CW||GPUS.r.screen.height!==CH)){try{GPUS.r.resolution=RSC.k;GPUS.r.resize(CW,CH);GPUS.pc.style.width=CW+'px';GPUS.pc.style.height=CH+'px'}catch(e){}}
  return _gb(box,o)}}
// 設定の画面に「描画の細かさ」
(function(){if(typeof setPanel!=='function')return;const _sp=setPanel;setPanel=function(show){_sp(show);const P=$('setP');if(!P||$('setRsR'))return;
  const box=P.querySelector('.setc')||P.firstElementChild||P;const d=document.createElement('div');d.id='setRsR';
  d.innerHTML='<div class="setr"><span><b>描画の細かさ</b><small>自動は画面に出る点の数に合わせます（見た目は同じで軽い）</small></span><select id="setRs" style="width:190px;flex:none"><option value="auto">自動（軽い画質は60%）</option><option value="1">細かい（100%）</option><option value="0.6">あらい（60%・いちばん軽い）</option></select></div>';
  const g0=$('setGpuC');const at=g0?g0.closest('.setr'):null;if(at&&at.parentNode)at.parentNode.insertBefore(d,at);else box.appendChild(d);
  const s=$('setRs');s.value=['auto','1','0.6'].includes(RSC.mode)?RSC.mode:'auto';s.onchange=e=>rsSet(e.target.value,true)}})();

// ----- 重さを調べる -----
// 4秒ずつ、1つだけ変えてはかる。艦内の図・水兵をかかないのは、はかる間だけ（DIAG）
const DIAG={on:false,ship:false,crew:false,shd:false,art:false,wf:false};
// 影（shadowBlur）を0にする・部屋と設備の絵をかかない・水と火をかかない（はかる間だけ）
{const P=CanvasRenderingContext2D.prototype,d=Object.getOwnPropertyDescriptor(P,'shadowBlur');if(d&&d.set)Object.defineProperty(P,'shadowBlur',{configurable:true,get(){return d.get.call(this)},set(v){d.set.call(this,DIAG.shd?0:v)}})}
{const _r=roomArt;roomArt=function(){if(DIAG.art)return true;return _r.apply(this,arguments)}}
if(typeof roomFrame==='function'){const _f=roomFrame;roomFrame=function(){if(DIAG.art)return;return _f.apply(this,arguments)}}
for(const nm of ['drawWater','drawFire','drawSmokeOut']){const f0=window[nm];if(typeof f0!=='function')continue;const w=function(){if(DIAG.wf)return;return f0.apply(this,arguments)};window[nm]=w}
{const _d=drawShip;drawShip=function(box,mode){if(DIAG.ship&&box===MECH_BOX)return shipLayout(S.SH.D,box);return _d(box,mode)}}
{const _c=drawCrew;drawCrew=function(o,mode){if(DIAG.crew)return;return _c(o,mode)}}
// rAF の間隔（ほかの処理・GPU の待ちも入る）
const RSF={n:0,t:0,last:0,gn:0,gms:0};{const f0=frame;frame=function(ts){const b=last,a=performance.now();const r=f0(ts);if(last!==b){RSF.gn++;RSF.gms+=performance.now()-a}return r}}
(function rf(ts){if(RSF.last){RSF.t+=ts-RSF.last;RSF.n++}RSF.last=ts;requestAnimationFrame(rf)})(0);
// 1行ごとにページを読みなおしてはかる（先生の Chromebook で、切りかえたあとの行が全部 2〜4コマに落ちた。切りかえの前の状態が残るので、
//   1つの行のあとに別の行をはかると正しくくらべられない）。進み具合は localStorage bsc_diag。設定（bsc_rs・bsc_gpu・bsc_bake）は終わるともとにもどす
const DIAGK=['bsc_rs','bsc_gpu','bsc_bake'];
function rsDiagSteps(){return [['いまの設定',{}],['GPU 切・焼いて貼る 切',{bsc_gpu:'0',bsc_bake:'0'}],['GPU 切・焼いて貼る 入',{bsc_gpu:'0',bsc_bake:'1'}],
  ['GPU 切・焼いて貼る 入・縮めた絵なし',{bsc_gpu:'0',bsc_bake:'1',mip:0}],['いまの設定・縮めた絵なし',{mip:0}],
  ['いまの設定・細かさ 100%',{bsc_rs:'1'}],['いまの設定・細かさ 60%',{bsc_rs:'0.6'}],
  ['いまの設定・影なし',{shd:1}],['いまの設定・部屋と設備の絵なし',{art:1}],['いまの設定・水と火なし',{wf:1}],['いまの設定・水兵なし',{crew:1}],
  ['いまの設定・艦内の図なし',{ship:1}],['艦内の図なし・計算を止める',{ship:1,stop:1}]]}
function rsDiagGet(){try{const v=JSON.parse(localStorage.getItem('bsc_diag')||'null');if(v&&Date.now()-v.t<15*60e3)return v}catch(e){}return null}
function rsDiagPut(v){v.t=Date.now();try{localStorage.setItem('bsc_diag',JSON.stringify(v))}catch(e){}}
function rsDiagGo(v){const st=rsDiagSteps();
  if(v.i>=st.length){for(const k of DIAGK){if(v.keep[k]==null)localStorage.removeItem(k);else localStorage.setItem(k,v.keep[k])}v.done=1}
  else{const c=st[v.i][1];for(const k of DIAGK){const x=k in c?c[k]:v.keep[k];if(x==null)localStorage.removeItem(k);else localStorage.setItem(k,x)}}
  rsDiagPut(v);location.reload()}
function rsDiag(out){if(DIAG.on)return;const keep={};for(const k of DIAGK)keep[k]=localStorage.getItem(k);
  const ua=((/\(([^)]*)\)/.exec(navigator.userAgent)||[])[1]||'').slice(0,40);
  const head=(typeof QL!=='undefined'&&QL.lite?'軽い画質':'きれいな画質')+(typeof GPUS!=='undefined'&&GPUS.want?'・GPU':'')+(typeof GPUS!=='undefined'&&GPUS.b2d?'・焼いて貼る':'')+'・細かさ '+RSC.k+'・窓 '+innerWidth+'×'+innerHeight+'・'+ua;
  out.innerHTML='<b>重さを調べます。1行ごとにページを読みなおします（約3分）。そのまま待ってください</b>';rsDiagPut({i:0,keep,rows:[],head});setTimeout(()=>rsDiagGo(rsDiagGet()),300)}
// 読みなおしたあと：同じ場面で始めて、少し待ってから4秒はかる
async function rsDiagRun(){const v=rsDiagGet();if(!v)return;const wait=ms=>new Promise(r=>setTimeout(r,ms));
  try{if(typeof gpuFps==='function')gpuFps(true)}catch(e){}
  const out=GPUF.diagOut;if(out)out.style.display='';
  const show=x=>{if(out)out.innerHTML=x};
  if(v.done){localStorage.removeItem('bsc_diag');show('<b>重さを調べた結果</b>（'+v.head+'）<br>'+v.rows.join('<br>')+'<br><small>1行ごとにページを読みなおしてはかりました。この表の写真を送ってください。外の所をおすと閉じます</small>');return}
  const st=rsDiagSteps(),[nm,c]=st[v.i];DIAG.on=true;
  show('<b>重さを調べています（'+(v.i+1)+'／'+st.length+'）。そのまま待ってください</b><br>'+v.rows.join('<br>')+'<br>'+nm+'：はかっています…');
  if(c.mip===0)RSC.mip=false;
  try{if(typeof gpuScene==='function')gpuScene()}catch(e){}
  await wait(1500);DIAG.shd=!!c.shd;DIAG.art=!!c.art;DIAG.wf=!!c.wf;DIAG.crew=!!c.crew;DIAG.ship=!!c.ship;if(c.stop&&typeof paused!=='undefined')paused=true;
  await wait(4500);const gn=RSF.gn,gms=RSF.gms,rn=RSF.n,rt=RSF.t,t0=performance.now();await wait(4000);
  const dt=(performance.now()-t0)/1000,n=RSF.gn-gn,pr=n?(RSF.gms-gms)/n:0,raf=(RSF.n-rn)/dt,iv=(RSF.t-rt)/Math.max(1,RSF.n-rn);
  v.rows.push(nm+'：コマ数 '+(n/dt).toFixed(1)+'／秒　1こまの処理 '+pr.toFixed(1)+' ms　画面の書きかえ '+raf.toFixed(0)+'回／秒（間隔 '+iv.toFixed(0)+' ms）');
  v.i++;rsDiagGo(v)}
window.addEventListener('load',()=>{if(rsDiagGet())setTimeout(rsDiagRun,2500)});
// コマ数の札に「重さを調べる」のボタン
{const _f=gpuFps;gpuFps=function(on,save){_f(on,save);if(on&&GPUF.el&&!GPUF.diag){const st='position:fixed;right:8px;z-index:99999;font:13px "BIZ UDPGothic",sans-serif;';
    const out=document.createElement('div');out.style.cssText=st+'right:auto;left:50%;top:50%;transform:translate(-50%,-50%);max-width:92vw;background:rgba(8,16,28,.94);color:#ffe9a8;padding:12px 16px;border-radius:8px;border:1px solid #9fb6cb;line-height:1.7;display:none';
    const b=document.createElement('button');b.textContent='重さを調べる（約3分）';b.style.cssText=st+'bottom:96px;padding:5px 10px;border-radius:6px;border:1px solid #9fb6cb;background:#3a2d12;color:#fff;cursor:pointer';
    b.onclick=()=>{out.style.display='';rsDiag(out)};out.onclick=()=>{if(!DIAG.on)out.style.display='none'};GPUF.el.appendChild(b);GPUF.el.appendChild(out);GPUF.diag=b;GPUF.diagOut=out}}
  if(GPUF.el&&GPUS.fps&&!GPUF.diag)gpuFps(true)}
// 札の文に「細かさ」と「JS の外」を足す
setInterval(()=>{if(!GPUS.fps||!GPUF.box||!window.gpuStat)return;GPUF.box.textContent+='　細かさ '+Math.round(RSC.k*100)+'%'},1000);

// ----- 引きの図では縮めた絵をかく（先生 2026-12-18「引きにした場合は粗めに、近くにした時は詳細に」） -----
// 部屋の背景・設備などの絵（img）を、画面の上で半分より小さくかくときは、前もって半分ずつ縮めた絵（MIP）を使う。
// はかると、全体図では絵の点を平均4〜5倍（設備は最大約100倍）に縮めて毎こまかいていた。縮めた絵は1回だけ作って覚える。
// 毎こま変わるキャンバス（水兵の絵の束・焼いた絵など）は対象にしない。RSC.mip＝false で切。
RSC.mip=true;RSC.mipMin=48;
{const P=CanvasRenderingContext2D.prototype,DI=P.drawImage,MIP=new WeakMap(),IMG=HTMLImageElement;
  // 縮めた絵は ImageBitmap（キャンバスにしない）。キャンバスは GPU のメモリーに居つづけるので、数百枚作ると Chromebook で GPU のメモリーがあふれた（細かさを切りかえると 2コマ）。
  // ImageBitmap はブラウザが作る（非同期）。できるまではもとの絵をかく。
  RSC.mipN=0;
  const lev=(im,L)=>{let a=MIP.get(im);if(!a){a=[];MIP.set(im,a)}const v=a[L];if(v)return v===1?null:v;a[L]=1;
    const W=im.naturalWidth,H=im.naturalHeight,w=Math.max(1,Math.ceil(W/2**L)),h=Math.max(1,Math.ceil(H/2**L));
    if(typeof createImageBitmap==='function')createImageBitmap(im,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'}).then(b=>{a[L]=b;RSC.mipN++}).catch(()=>{});
    return null};
  P.drawImage=function(im,a1,a2,a3,a4,a5,a6,a7,a8){const n=arguments.length;
    if(!RSC.mip||!(im instanceof IMG)||!im.complete)return DI.apply(this,arguments);
    const W=im.naturalWidth,H=im.naturalHeight;if(W<RSC.mipMin&&H<RSC.mipMin)return DI.apply(this,arguments);
    const m=P.getTransform.call(this),k=Math.sqrt(Math.abs(m.a*m.d-m.b*m.c));
    let sw,sh,dw,dh;if(n>=9){sw=a3;sh=a4;dw=a7;dh=a8}else if(n>=5){sw=W;sh=H;dw=a3;dh=a4}else{sw=W;sh=H;dw=W;dh=H}
    const sc=Math.max(Math.abs(dw)*k/Math.max(1,sw),Math.abs(dh)*k/Math.max(1,sh));if(!(sc<.5))return DI.apply(this,arguments);
    const L=Math.min(6,Math.floor(Math.log2(1/sc)));const c=lev(im,L);if(!c)return DI.apply(this,arguments);const f=c.width/W,f2=c.height/H;
    if(n>=9)return DI.call(this,c,a1*f,a2*f2,a3*f,a4*f2,a5,a6,a7,a8);if(n>=5)return DI.call(this,c,a1,a2,a3,a4);return DI.call(this,c,a1,a2,W,H)}}
