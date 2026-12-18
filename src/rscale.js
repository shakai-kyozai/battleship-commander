// ===== 描画の細かさと、重さを調べる（先生 2026-12-18：学校 Chromebook で、1こまの処理が 30ms でも 10コマ前後で止まる） =====
// キャンバス（cv）は #app の大きさ（CW×CH、窓の高さ768の大きさ）でかき、それを窓に合わせて縮めて見せている。
// 先生の窓（1366×598）では 0.78倍に縮むので、かいた点の4割は画面に出ないのに、毎こまかいて GPU に送っていた。
// 細かさ RSC.k：キャンバスの点の数だけを k倍にし、かくときの座標（論理の座標 CW×CH）はそのまま（setTransform・getTransform を包む）。
//   自動＝画面に出る点と同じ（#app の縮み×devicePixelRatio、1まで）。設定の「描画の細かさ」（localStorage bsc_rs：auto・1・0.6）。
// GPU の艦内の図（gpuship.js）の下の層・PixiJS も同じ細かさにする。
// 重さを調べる（コマ数の札の「重さを調べる」）：細かさ・艦内の図・水兵・計算を1つずつ変えて、それぞれ4秒のコマ数と処理の時間を表にする。
const RSC={mode:'auto',k:1,list:[]};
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
  return Math.max(.4,Math.min(1,Math.round(s*(devicePixelRatio||1)*100)/100))}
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
  d.innerHTML='<div class="setr"><span><b>描画の細かさ</b><small>自動は画面に出る点の数に合わせます（見た目は同じで軽い）</small></span><select id="setRs" style="width:190px;flex:none"><option value="auto">自動</option><option value="1">細かい（100%）</option><option value="0.6">あらい（60%・いちばん軽い）</option></select></div>';
  const g0=$('setGpuC');const at=g0?g0.closest('.setr'):null;if(at&&at.parentNode)at.parentNode.insertBefore(d,at);else box.appendChild(d);
  const s=$('setRs');s.value=['auto','1','0.6'].includes(RSC.mode)?RSC.mode:'auto';s.onchange=e=>rsSet(e.target.value,true)}})();

// ----- 重さを調べる -----
// 4秒ずつ、1つだけ変えてはかる。艦内の図・水兵をかかないのは、はかる間だけ（DIAG）
const DIAG={on:false,ship:false,crew:false};
{const _d=drawShip;drawShip=function(box,mode){if(DIAG.ship&&box===MECH_BOX)return shipLayout(S.SH.D,box);return _d(box,mode)}}
{const _c=drawCrew;drawCrew=function(o,mode){if(DIAG.crew)return;return _c(o,mode)}}
// rAF の間隔（ほかの処理・GPU の待ちも入る）
const RSF={n:0,t:0,last:0,gn:0,gms:0};{const f0=frame;frame=function(ts){const b=last,a=performance.now();const r=f0(ts);if(last!==b){RSF.gn++;RSF.gms+=performance.now()-a}return r}}
(function rf(ts){if(RSF.last){RSF.t+=ts-RSF.last;RSF.n++}RSF.last=ts;requestAnimationFrame(rf)})(0);
async function rsDiag(out){if(DIAG.on)return;DIAG.on=true;const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const keep={mode:RSC.mode,paused:typeof paused!=='undefined'?paused:false,gpu:typeof GPUS!=='undefined'?GPUS.want:false};
  const steps=[['いまの設定',()=>{}],['細かさ 自動（画面に合わせる）',()=>rsSet('auto')],['細かさ 100%',()=>rsSet('1')],['細かさ 60%',()=>rsSet('0.6')],
    ['細かさ 60%・GPU '+(keep.gpu?'切':'入'),()=>{rsSet('0.6');if(typeof gpuSet==='function')gpuSet(!keep.gpu)}],
    ['細かさ 60%・水兵をかかない',()=>{rsSet('0.6');if(typeof gpuSet==='function')gpuSet(keep.gpu);DIAG.crew=true}],
    ['細かさ 60%・艦内の図をかかない',()=>{DIAG.crew=false;DIAG.ship=true}],
    ['細かさ 60%・艦内の図なし・計算を止める',()=>{if(typeof paused!=='undefined')paused=true}]];
  const rows=[];const show=()=>{out.innerHTML='<b>重さを調べています（そのまま待ってください）</b><br>'+rows.map(r=>r).join('<br>')};
  const ua=((/\(([^)]*)\)/.exec(navigator.userAgent)||[])[1]||'').slice(0,40);
  try{for(const [nm,f] of steps){f();await wait(1500);const gn=RSF.gn,gms=RSF.gms,rn=RSF.n,rt=RSF.t,t0=performance.now();rows.push(nm+'：はかっています…');show();await wait(4000);
      const dt=(performance.now()-t0)/1000,n=RSF.gn-gn,pr=n?(RSF.gms-gms)/n:0;rows.pop();
      const raf=(RSF.n-rn)/dt,iv=(RSF.t-rt)/Math.max(1,RSF.n-rn);
      rows.push(nm+'：コマ数 '+(n/dt).toFixed(1)+'／秒　1こまの処理 '+pr.toFixed(1)+' ms　画面の書きかえ '+raf.toFixed(0)+'回／秒（間隔 '+iv.toFixed(0)+' ms）');show()}}
  finally{DIAG.ship=DIAG.crew=false;if(typeof paused!=='undefined')paused=keep.paused;rsSet(keep.mode);if(typeof gpuSet==='function')gpuSet(keep.gpu);if(GPUF.lab)GPUF.lab();DIAG.on=false}
  out.innerHTML='<b>重さを調べた結果</b>（細かさ '+RSC.k+'・窓 '+innerWidth+'×'+innerHeight+'・'+ua+'）<br>'+rows.join('<br>')+'<br><small>この表の写真を送ってください。外の所をおすと閉じます</small>'}
// コマ数の札に「重さを調べる」のボタン
{const _f=gpuFps;gpuFps=function(on,save){_f(on,save);if(on&&GPUF.el&&!GPUF.diag){const st='position:fixed;right:8px;z-index:99999;font:13px "BIZ UDPGothic",sans-serif;';
    const out=document.createElement('div');out.style.cssText=st+'right:auto;left:50%;top:50%;transform:translate(-50%,-50%);max-width:92vw;background:rgba(8,16,28,.94);color:#ffe9a8;padding:12px 16px;border-radius:8px;border:1px solid #9fb6cb;line-height:1.7;display:none';
    const b=document.createElement('button');b.textContent='重さを調べる（約45秒）';b.style.cssText=st+'bottom:96px;padding:5px 10px;border-radius:6px;border:1px solid #9fb6cb;background:#3a2d12;color:#fff;cursor:pointer';
    b.onclick=()=>{out.style.display='';rsDiag(out)};out.onclick=()=>{if(!DIAG.on)out.style.display='none'};GPUF.el.appendChild(b);GPUF.el.appendChild(out);GPUF.diag=b}}
  if(GPUF.el&&GPUS.fps&&!GPUF.diag)gpuFps(true)}
// 札の文に「細かさ」と「JS の外」を足す
setInterval(()=>{if(!GPUS.fps||!GPUF.box||!window.gpuStat)return;GPUF.box.textContent+='　細かさ '+Math.round(RSC.k*100)+'%'},1000);
