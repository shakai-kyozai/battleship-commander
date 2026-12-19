// 画面の文字を減らしてアイコンで伝える（先生 2026-12-19「文字で説明しなくてもやることがわかる程度に UI の文字を減らしたい」）
// ①uiIc(キー,クラス)：data/SKICON.js のアイコン（game-icons.net CC BY 3.0。足すときは tools/skill_icons.py の MAP）を <svg> で返す。
// ②data-tip の札：説明の文は画面から消さずに、マウスを合わせたとき（スマホは 0.45秒の長おし）に出る札へ移す。
//   要素に data-tip="説明" を付けるだけでよい。札の文は DOM に入るので、英語のときは i18n.js がそのまま訳す。
function uiIc(k,cls,col){const I=typeof SKICON!=='undefined'&&SKICON.i[k];return I?`<svg class="${cls||'uic'}" viewBox="0 0 ${SKICON.vb} ${SKICON.vb}" aria-hidden="true"${col?` style="color:${col}"`:''}>${I}</svg>`:''}
const UITIP={hold:450,show:2600};
// 札の1行を訳す（英語のとき）。「：」で終わる行は分けない（前は同じ文をくり返し呼んで止まらなかった）。表にない行は「：」「　」で分けて訳してみる
function uiTr(l){if(typeof trT!=='function'||(typeof I18!=='undefined'&&!I18.on))return l;let r=trT(l);const JP=/[ぁ-んァ-ヶ一-龥]/;if(!JP.test(r))return r;
  for(const sep of ['：','　']){const i=l.indexOf(sep);if(i>0&&i<l.length-1){const a=uiTr(l.slice(0,sep==='　'?i:i+1)),b=uiTr(l.slice(i+1));if(!JP.test(a+b))return a+(sep==='　'?' ':'')+b}}return r}
(function(){const st=document.createElement('style');st.textContent=`
.uic{width:1.15em;height:1.15em;fill:currentColor;vertical-align:-.2em;flex:none}
#uiTip{position:fixed;z-index:9999;max-width:320px;padding:7px 10px;border-radius:6px;background:rgba(8,16,26,.97);border:1px solid #6a8aa8;color:#e8eef4;font-size:13px;line-height:1.5;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.5);display:none;white-space:pre-line}
[data-tip]{cursor:help}
#mission .mc.ic b{display:flex;align-items:center;gap:10px;letter-spacing:.12em}#mission .mc.ic .msi{width:40px;height:40px;fill:#f3c86a;flex:none}
#mission .mc.ic .s{color:#e8eef4;font-size:15px;font-weight:bold;margin:4px 0 6px}
#mission .mc.ic .mrow{display:flex;align-items:center;gap:12px;color:#9fc3e6;font-size:14px;margin-bottom:6px}#mission .mc.ic .mrow .al{margin-left:auto;color:#7fd1ff;font-size:14px}
#mission .mc.ic .nvc{display:flex;align-items:center;gap:6px}
#mission .sub0 .uic,#title .shic .uic{width:18px;height:18px}
#title .op.ic{display:flex;align-items:center;gap:10px;font-size:16px}#title .op.ic .uic{width:26px;height:26px}
#title #mnEdit .uic{width:18px;height:18px}button[data-tip],[data-tip] button,.mb[data-tip]{cursor:pointer}
#pal .card[data-tip]{cursor:pointer}#pal .cd.cdi{display:flex;flex-wrap:wrap;align-items:center;gap:2px 7px;font-size:12px;color:#c9d8e6;padding-right:16px;margin-top:4px}
#pal .cd.cdi span{display:inline-flex;align-items:center;gap:2px;white-space:nowrap}#pal .cd.cdi .pmini{flex:none}#pal .cd.cdi .on1{color:#f2c14e;font-size:11px}
#dtop .tab.ic{display:inline-flex;align-items:center;justify-content:center;min-width:34px;padding-left:6px;padding-right:6px}#dtop .tab.ic .uic{width:18px;height:18px}
#mid .note.dq{display:flex;align-items:center;gap:6px}#mid h3.dq{display:flex;align-items:center;gap:6px}#mid h3.dq .yq,#mid .yq{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;border:1px solid #6a8aa8;color:#9fc3e6;font-size:12px}
#mid .plg{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;margin:4px 0 6px;font-size:12px;color:#9fb3c6}#mid .plg span{display:flex;align-items:center;gap:5px}
#mid #go .uic{width:18px;height:18px}#dsvSt .uic{width:15px;height:15px}`;document.head.appendChild(st)})();
(function(){let tip=null,cur=null,hold=0,eat=false,hide=0;
  const box=()=>{if(!tip){tip=document.createElement('div');tip.id='uiTip';document.body.appendChild(tip)}return tip};
  const show=el=>{const t0=el.getAttribute('data-tip');if(!t0)return;const t=t0.split('\n').map(uiTr).join('\n');const b=box();b.textContent=t;b.style.display='block';const r=el.getBoundingClientRect(),w=b.offsetWidth,h=b.offsetHeight;
    let x=r.left+r.width/2-w/2,y=r.bottom+8;if(y+h>innerHeight-4)y=r.top-h-8;x=Math.max(4,Math.min(innerWidth-w-4,x));b.style.left=x+'px';b.style.top=Math.max(4,y)+'px';cur=el};
  const off=()=>{if(tip)tip.style.display='none';cur=null};
  document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const el=e.target.closest&&e.target.closest('[data-tip]');if(el&&el!==cur)show(el);else if(!el&&cur)off()},true);
  document.addEventListener('pointerdown',e=>{off();if(e.pointerType!=='touch')return;const el=e.target.closest&&e.target.closest('[data-tip]');if(!el)return;clearTimeout(hold);
    hold=setTimeout(()=>{show(el);eat=true;clearTimeout(hide);hide=setTimeout(off,UITIP.show)},UITIP.hold)},true);
  for(const ev of ['pointerup','pointercancel','pointermove'])document.addEventListener(ev,e=>{if(ev==='pointermove'&&e.pointerType==='touch'&&Math.abs(e.movementX||0)+Math.abs(e.movementY||0)<6)return;clearTimeout(hold)},true);
  // 長おしで札を出したときは、指をはなしたときのクリックを1回だけ止める（ボタンが押されないように）
  document.addEventListener('click',e=>{if(eat){eat=false;e.preventDefault();e.stopPropagation()}},true);
  document.addEventListener('keydown',off,true)})();
// 海軍の旗（タイトルの艦尾の旗 tbFlag と同じ形：地の色 col・横の帯と丸 col2）
function uiFlag(n,h){if(!n)return'';h=h||14;return`<svg class="uiflag" viewBox="0 0 96 64" style="height:${h}px;width:${h*1.5}px;vertical-align:-.15em;border:1px solid rgba(255,255,255,.35);flex:none" aria-hidden="true"><rect width="96" height="64" fill="${n.col}"/><rect y="24.3" width="96" height="15.4" fill="${n.col2}"/><circle cx="48" cy="32" r="13" fill="${n.col}" stroke="${n.col2}" stroke-width="5"/></svg>`}

// 設計の画面の上のボタン（1つもどす・最初の船にもどす・全部外す）をアイコンに（先生 2026-12-19）。名前は札と aria-label へ
(function(){for(const[id,ic,t]of[['undo','u_back','1つもどす'],['dreset','u_redo','最初の船にもどす'],['clear','u_trash','全部外す']]){const b=document.getElementById(id);if(!b)continue;b.innerHTML=uiIc(ic);b.classList.add('ic');b.setAttribute('data-tip',t);b.setAttribute('aria-label',t)}})();
// キャンバスにアイコンをかく（SKICON の path を Path2D にして1回だけ作る）。x,y＝左上、s＝大きさ px
const CVIC={};
function cvIc(gx,k,x,y,s,col){let P=CVIC[k];if(P===undefined){const I=typeof SKICON!=='undefined'&&SKICON.i[k];P=I?[...I.matchAll(/ d="([^"]+)"/g)].map(m=>new Path2D(m[1])):null;CVIC[k]=P}
  if(!P)return;gx.save();gx.translate(x,y);gx.scale(s/SKICON.vb,s/SKICON.vb);gx.fillStyle=col||'#e8eef4';P.forEach(p=>gx.fill(p));gx.restore()}
// 戦闘の上の帯（先生 2026-12-19）：一時停止・最初から・メニューをアイコンに。自動のスイッチは「A」だけ。名前は札へ
(function(){const st=document.createElement('style');st.textContent=`
#btop .tab.ic{display:inline-flex;align-items:center;justify-content:center;min-width:38px;padding:5px 8px}#btop .tab.ic .uic{width:18px;height:18px}
label.auto .aA{font-weight:bold;font-size:11px;color:#9fb2aa;min-width:8px}label.auto input:checked+.aA{color:#7fd88f}`;document.head.appendChild(st);
  const ic=(id,k,t)=>{const b=document.getElementById(id);if(!b)return;b.classList.add('ic');b.innerHTML=uiIc(k);b.setAttribute('data-tip',t);b.setAttribute('aria-label',t)};
  // 一時停止のボタンは、ほかのコードが textContent に「一時停止」「再開」を書くので、そのたびにアイコンへ置きかえる
  const pz=()=>{const b=document.getElementById('pause');if(!b)return;const run=typeof paused!=='undefined'&&paused;const k=run?'u_play':'u_pause';if(b.dataset.ic===k&&b.querySelector('svg'))return;b.dataset.ic=k;ic('pause',k,run?'再開':'一時停止')};
  const go=()=>{ic('breset','u_redo','最初から');ic('bmenu','u_menu','メニュー（Esc）');pz();const b=document.getElementById('pause');if(b)new MutationObserver(()=>{if(!b.querySelector('svg'))b.dataset.ic='';pz()}).observe(b,{childList:true,characterData:true,subtree:true})};
  if(document.readyState==='loading')addEventListener('DOMContentLoaded',go);else go()})();
