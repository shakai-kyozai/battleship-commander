// 画面の高さに合わせる：メニュー・結果・造船所などの、画面いっぱいに重ねる画面（body の直下の position:fixed）を、
// ブラウザの窓が低いとき（Chromebook でタブ・ブックマークバー・シェルフがあるとき）に縮めて、上下が切れないようにする。
// ゲームの本体（#app）は game.js の fit() が同じ考えで縮める。ここは #app の外の画面だけを見る。
// 1）窓の高さ÷768（横は 1366）を基本の倍率にする（1 より大きくはしない）。2）それでも中身がはみ出すときは、入るまで縮める。
// 3）FITBOX.min より小さくはしない（文字が読めなくなるため）。そのときは上下にスクロールできるようにする。
const FITBOX={min:.6,pad:6,ms:200,skip:{app:1,hitflash:1,gdSvg:1},st:new WeakMap()};
function fitboxBase(){return Math.min(1,innerHeight/768,innerWidth/1366)}
function fitboxList(){const out=[];for(const el of document.body.children){if(FITBOX.skip[el.id]||el.tagName==='CANVAS'||el.tagName==='svg'||el.tagName==='SCRIPT'||el.tagName==='STYLE'||!el.firstElementChild)continue;
  const cs=getComputedStyle(el);if(cs.display==='none'||cs.position!=='fixed'||cs.pointerEvents==='none')continue;
  if(parseFloat(cs.left)!==0||parseFloat(cs.top)!==0||parseFloat(cs.right)!==0||parseFloat(cs.bottom)!==0)continue;/* inset:0 の画面だけ（吹き出し・知らせの札は別） */
  out.push(el)}return out}
function fitboxSpan(el){let t=1e9,b=-1e9;for(const c of el.children){const cs=getComputedStyle(c);if(cs.display==='none'||cs.position==='fixed')continue;const r=c.getBoundingClientRect();if(!r.width&&!r.height)continue;t=Math.min(t,r.top);b=Math.max(b,r.bottom)}return b>t?{t,b}:null}
function fitboxOne(el){const H=innerHeight,pad=FITBOX.pad;let z=fitboxBase();el.style.zoom=z<1?z:'';el.classList.remove('fitScroll');
  for(let i=0;i<5;i++){const s=fitboxSpan(el);if(!s||(s.t>=-.5&&s.b<=H+.5))break;const need=s.b-Math.min(0,s.t)+(s.t<pad?pad:0)+pad;
    const nz=Math.max(FITBOX.min,z*Math.min(.99,H/need));if(nz>=z-.002){break}z=nz;el.style.zoom=z}
  const s=fitboxSpan(el);if(s&&(s.t<-.5||s.b>H+.5))el.classList.add('fitScroll');return z}
function fitboxSig(el){return innerWidth+'x'+innerHeight+':'+el.getElementsByTagName('*').length+':'+el.textContent.length}
function fitboxTick(force){for(const el of fitboxList()){const sig=fitboxSig(el);if(!force&&FITBOX.st.get(el)===sig)continue;fitboxOne(el);FITBOX.st.set(el,fitboxSig(el))}}
(function(){const st=document.createElement('style');st.textContent='.fitScroll{overflow-y:auto!important;justify-content:safe center!important;align-items:safe center!important}';document.head.appendChild(st);
  addEventListener('resize',()=>fitboxTick(true));setInterval(fitboxTick,FITBOX.ms);fitboxTick(true)})();
// 設計の画面の上の列（#dtop）：艦の型の名前が長い海軍（〜級（未）など）や、横幅のせまい窓では右へはみ出して「メニュー」が切れていた（先生 2026-12-19）。
// はみ出す分だけ #dtop を CSS の zoom で縮める（TOPFIT.min より小さくはしない）。題の「船の設計」は縮めて折り返さない
const TOPFIT={min:.62,sig:''};
function topFit(){const t=document.getElementById('top'),d=document.getElementById('dtop');if(!t||!d||d.style.display==='none'||!t.offsetWidth)return;
  const sig=t.clientWidth+':'+d.textContent+':'+d.querySelectorAll('button,select').length;if(sig===TOPFIT.sig)return;
  d.style.zoom='';let z=1;for(let i=0;i<4;i++){const over=t.scrollWidth-t.clientWidth;if(over<=0)break;z=Math.max(TOPFIT.min,z*(1-(over+4)/t.scrollWidth));d.style.zoom=z;if(z<=TOPFIT.min)break}
  TOPFIT.sig=t.clientWidth+':'+d.textContent+':'+d.querySelectorAll('button,select').length}
(function(){const st=document.createElement('style');st.textContent='#dtop{flex:1 1 auto;min-width:0}#dtop>b{flex:0 0 auto;white-space:nowrap}#dtop>*{flex-shrink:0}';document.head.appendChild(st);
  addEventListener('resize',()=>{TOPFIT.sig='';topFit()});setInterval(topFit,300)})();
