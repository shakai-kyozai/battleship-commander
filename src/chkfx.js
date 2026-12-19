// 設計のチェック欄：直した問題（赤い ✗・黄色い ！）の行に横線を引き、少しして消す（先生の注文）。
// game.js の drawChk を包む。見た目だけで、analyze の計算は変えない。
// 行は「文の頭（：・（ より前、数をのぞく）」で同じ問題かを見る。
// 「艦橋から行けないユニット：A、B、C」のような一覧の行は、一覧から消えた名前だけを横線の行で出す。
const CHKFX={hold:2300,prev:null,cls:null,gone:[],tm:0,ready:null,readyAt:0};
(function(){const st=document.createElement('style');st.textContent=`
#chk .cg{position:relative;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;animation:cgOut ${CHKFX.hold}ms ease-in var(--d,0ms) forwards}
#chk .cg .cgi{display:inline-block;color:#7fd88f;animation:cgPop .35s ease-out var(--d,0ms) both}
#chk .cg .cgt{position:relative;animation:cgDim ${CHKFX.hold}ms linear var(--d,0ms) forwards}
#chk .cg .cgt::after{content:'';position:absolute;left:-2px;top:52%;height:2px;width:0;background:#7fd88f;box-shadow:0 0 4px #7fd88f;animation:cgLine .5s ease-out calc(var(--d,0ms) + .1s) forwards}
@keyframes cgLine{to{width:calc(100% + 4px)}}
@keyframes cgPop{0%{transform:scale(1.9);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes cgDim{0%,25%{opacity:1}100%{opacity:.55}}
@keyframes cgOut{0%,55%{opacity:1;max-height:3em;background:rgba(127,216,143,.10)}85%{opacity:0;max-height:3em;background:rgba(127,216,143,0)}100%{opacity:0;max-height:0;margin:0;padding:0}}
#chk h3 .ok.cgr{display:inline-block;animation:cgReady 1.2s ease-out}
@keyframes cgReady{0%{transform:scale(1.5);text-shadow:0 0 12px #7fd88f}100%{transform:scale(1);text-shadow:none}}`;document.head.appendChild(st)})();
function chkKey(t){return String(t).split(/[：（(]/)[0].replace(/[0-9０-９]+/g,'#')}
function chkList(t){const m=String(t).match(/：([^（(]*)/);return m?m[1].split('、').map(s=>s.trim()).filter(Boolean):null}
// 直す所（✗ → ！）を上に、できている所（✓）を下にならべる（欄の下が切れても問題が見えるように）
function chkSort(L){const o={ng:0,wa:1,ok:2};return L.map((x,i)=>[x,i]).sort((a,b)=>o[a[0].lv]-o[b[0].lv]||a[1]-b[1]).map(a=>a[0])}
function chkEsc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])}
function chkFxDiff(){const now=performance.now(),cur=chkSort((DA&&DA.checks)||[]),cls=typeof DSG!=='undefined'&&DSG?DSG.cls:null;
  const bad=L=>L.filter(x=>x.lv!=='ok');
  // 船の種類を変えたとき・はじめて見るときは、横線を出さない
  if(CHKFX.prev===null||cls!==CHKFX.cls){CHKFX.prev=cur;CHKFX.cls=cls;CHKFX.gone=[];CHKFX.ready=!!(DA&&DA.ready);return}
  const nowBad=bad(cur),nk={};nowBad.forEach(x=>{(nk[chkKey(x.t)]=nk[chkKey(x.t)]||[]).push(x)});
  CHKFX.prev.forEach((x,i)=>{if(x.lv==='ok')return;const k=chkKey(x.t),same=nk[k];
    if(!same){CHKFX.gone.push({k,lv:x.lv,t:x.t,pos:i,at:now});return}
    if(same.some(y=>y.t===x.t))return;
    // 一覧の行：消えた名前だけ横線で
    const a=chkList(x.t);if(!a)return;const b=new Set(same.flatMap(y=>chkList(y.t)||[]));const rm=a.filter(n=>!b.has(n));
    if(rm.length)CHKFX.gone.push({k:k+'+'+rm.join(),lv:x.lv,t:k+'：'+rm.join('、'),pos:i,at:now})});
  // また出てきた問題の横線は消す
  CHKFX.gone=CHKFX.gone.filter(g=>now-g.at<CHKFX.hold&&!(nk[g.k]&&!g.k.includes('+')));
  const r=!!(DA&&DA.ready);if(r&&!CHKFX.ready)CHKFX.readyAt=now;CHKFX.ready=r;CHKFX.prev=cur}
function chkFxRender(){const c=$('chk');if(!c||!DA)return;const now=performance.now(),I={ok:'✓',ng:'✗',wa:'！'};
  CHKFX.gone=CHKFX.gone.filter(g=>now-g.at<CHKFX.hold);
  // 文字を減らす（先生 2026-12-19）：行は（ ）の前だけ。理由はマウスの札へ
  const rows=chkSort(DA.checks).map(x=>{const t=String(x.t),sh=t.replace(/[（(].*$/,'').replace(/[、，,]$/,'');return `<div class="${x.lv}"${sh!==t?` data-tip="${chkEsc(t)}"`:''}>${I[x.lv]} ${chkEsc(sh)}</div>`});
  // 消えた行は、もとあった所の近くに入れる（後ろから入れて位置がずれないように）
  [...CHKFX.gone].sort((a,b)=>b.pos-a.pos||b.at-a.at).forEach(g=>{const d=-Math.round(now-g.at);
    rows.splice(Math.min(g.pos,rows.length),0,`<div class="${g.lv} cg" style="--d:${d}ms"><span class="cgi">✓</span> <span class="cgt">${chkEsc(String(g.t).replace(/[（(].*$/,''))}</span></div>`)});
  const rd=DA.ready&&now-CHKFX.readyAt<1200;
  c.innerHTML='<h3>チェック'+(DA.ready?'　<span class="ok'+(rd?' cgr':'')+'"'+(rd?` style="animation-delay:${-Math.round(now-CHKFX.readyAt)}ms"`:'')+'>出撃できます</span>':'　<span class="ng">まだ出撃できません</span>')+'</h3>'+rows.join('');
  // 横線の行が消えきったら、もう一度かいて取りのぞく
  clearTimeout(CHKFX.tm);if(CHKFX.gone.length){const end=Math.min(...CHKFX.gone.map(g=>g.at))+CHKFX.hold-now+30;CHKFX.tm=setTimeout(chkFxRender,Math.max(30,end))}}
drawChk=function(){try{chkFxDiff();chkFxRender()}catch(e){console.error(e);CHKFX.prev=null}};
