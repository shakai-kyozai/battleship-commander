// ===== 経験・名声をわかりやすく見せる（先生 2026-12-19「経験・名声などはわかりやすく表示されるように」） =====
// 見た目だけ。ためる・使う計算は今までどおり（名声＝game.js の fameOf・showOver、艦の経験と自由経験＝yard.js、役の経験＝skill.js、司令官の経験＝navy.js）。
// ①結果の画面の右に「この戦いで得たもの」（#gnR）：名声ポイント・艦の経験（次の艦の研究まで）・自由経験・役の経験（4つ）・司令官の経験（物語の戦い）を
//   カードにして、＋いくつ・いまいくつ・何に使うかを並べる。数は0から数え上がる。前の文の行（.fame・#ovXp・.skx・勲章のボタンの行）はかくし、
//   ボタン（#ovFame・#ovYard・#ovSkill・#ovLine）はカードの下に移す（ほかのファイルが付けたおしたときの動きはそのまま）。物語の札 #ovCh は左の列に残す。
// ②メニューの上のまん中に「いまの持ち物」の帯（#gnBar）：名声・自由経験・艦の経験・役の経験・司令官の階級。使えるものがあれば「研究できます」などの印。
// ③帯（または結果の画面の「見方」）をおすと「経験と名声の見方」の札（#gnHelp）：どうやってたまるか・何に使うか・いまいくつかと、その画面へのボタン。
// navy.js が S.over.admG（司令官の経験）・S.over.fameB（旗艦・連戦の名声）を書く。showOver を包むので crewmedal.js・snd2.js のあと（escmenu.js の前）に読む。
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num=v=>Math.round(v||0).toLocaleString();
const RN={eng:'機関',mech:'整備',gun:'戦闘',helm:'操艦'};
const roles=()=>(DATA.skill&&DATA.skill.roles)||['eng','mech','gun','helm'];
const rcol=r=>typeof PCCOL!=='undefined'&&PCCOL[r]||'#9fe0b0';
const GC={fame:'#ffd27a',sx:'#8cc8ff',fx:'#7fe0cf',rx:'#9fe0b0',adm:'#d0b3ff'};
// アイコン（data/SKICON.js＝game-icons.net。g_fame 名声・g_sx 艦の経験（★＋艦）・g_fx 自由経験（★）・g_rx 役の経験（★＋人）・adm 司令官・r_<役>・g_res 研究・g_train 鍛える・g_medal 勲章・g_help 見方）
const IC=(k,c,cls)=>`<span class="gnI${cls?' '+cls:''}" style="--c:${c}">${typeof skIcon==='function'?skIcon(k,'gnSv'):''}</span>`;
const svg=k=>typeof skIcon==='function'?skIcon(k,'gnSv'):'';
// いまの持ち物（海軍ごと）と、使えるものがあるか
function gnNow(){const f=typeof yardGet==='function'?yardGet():fameLoad(),nv=typeof yardNv==='function'?yardNv():(typeof navyKey==='function'?navyKey():'');
  const T=typeof treeOf==='function'?treeOf(nv):{nodes:[],edges:[]};
  const own=k=>typeof yardOwn==='function'?yardOwn(k):!!(f.ships&&f.ships[k]);
  let cls=typeof DSG!=='undefined'&&DSG&&DSG.cls;if(!cls||!own(cls)){cls=T.nodes.map(q=>q[0]).filter(own).sort((a,b)=>((f.xp||{})[b]||0)-((f.xp||{})[a]||0))[0]||cls}
  const res=T.nodes.map(q=>q[0]).filter(k=>!own(k)&&typeof yardResInfo==='function'&&yardResInfo(k).ok);
  const sk=typeof skLoad==='function'?skLoad():null,rp={},rOk={};
  for(const r of roles()){rp[r]=sk?sk.sk.pts[r]||0:0;rOk[r]=!!(sk&&DATA.skill.tree[r].some(n=>skCan(sk,n)&&rp[r]>=skCost(n,skLv(sk,n.k)+1)))}
  let modOk=false;if(typeof modCost==='function'&&DES.yard&&DES.yard.mod)for(const k of T.nodes.map(q=>q[0]).filter(own)){const m=(f.ships[k]&&f.ships[k].mod)||{};
    for(const it of DES.yard.mod.items){if(!it.max||it.k==='disp')continue;const c=modCost(k,it.k,m[it.k]||0,nv);if(c!==null&&c<=f.pts){modOk=true;break}}if(modOk)break}
  const baseOk=(DATA.fame.ups||[]).some(u=>{const c=upCost(u,(f.lv||{})[u.k]||0);return c!==null&&c<=f.pts});
  const a=typeof admRank==='function'?admRank():null;
  return{f,nv,cls,sx:cls?((f.xp||{})[cls]||0):0,res,rp,rOk,modOk,baseOk,a,nvN:typeof navyOf==='function'&&navyOf(nv)?navyOf(nv).short||navyOf(nv).n:''}}
window.gnNow=gnNow;

// 次の艦の研究：その艦の矢印の先で、まだ持っていない艦（経験＝その艦の経験＋自由経験）
function gnNext(cls){if(typeof treeOf!=='function'||!cls)return[];const nv=yardNv();
  return treeOf(nv).edges.filter(e=>e[0]===cls&&!yardOwn(e[1])).map(e=>{const R=yardResInfo(e[1]);return{k:e[1],n:clsName(e[1]),cost:R.cost,have:R.have,ok:R.ok}})}
const bar=(v,m,c)=>`<span class="gnB"><i style="width:${Math.max(0,Math.min(100,m?v/m*100:100)).toFixed(1)}%;background:${c}"></i></span>`;

// ---------- ① 結果の画面（文字は少なく。くわしい説明はマウスを合わせた札と「？」の見方） ----------
const TIP={fame:'名声ポイント：目標の達成・撃沈・撃墜でたまる。艦の改装と基礎訓練に使う',sx:'艦の経験：その艦で戦うとたまる。矢印の先の艦の研究に使う',fx:'自由経験：どの艦の研究にも使える',rx:'役の経験：役ごとの技に使う。あなたが担当した役は2倍',adm:'司令官の経験：物語の戦いでたまる。階級が上がると味方の艦が強くなる'};
function gnRow(c,ic,name,val,now,sub,tip){return`<div class="gnC" style="--c:${c}" title="${esc(tip||'')}">${ic}<div class="gnM"><b>${name}</b>${sub||''}</div><div class="gnV"><em data-to="${val}">＋${num(val)}</em><small>${now}</small></div></div>`}
function gnOverHTML(){const o=S.over,F=o.fame,X=o.xp,K=o.skx,A=o.admG,N=gnNow(),L=[];
  if(F){const parts=(F.parts||[]).concat(o.fameB||[]),v=(F.pts||0)+(o.fameB||[]).reduce((a,p)=>a+p[1],0);
    L.push(gnRow(GC.fame,IC('g_fame',GC.fame),'名声',v,num(N.f.pts),'',TIP.fame))}
  if(X){if(X.own){const q=gnNext(X.cls)[0];
      L.push(gnRow(GC.sx,IC('g_sx',GC.sx),'艦の経験',X.n,num((N.f.xp||{})[X.cls]),
        q?`<span class="gnR1">${svg('g_res')}<span class="gnSn">${esc(q.n)}</span>${bar(q.have,q.cost,q.ok?'#7fe09a':GC.sx)}<span class="gnR2">${q.ok?'<b class="gnOk">✓</b>':num(q.have)+'/'+num(q.cost)}</span></span>`:'',TIP.sx))}
    L.push(gnRow(GC.fx,IC('g_fx',GC.fx),'自由経験',X.fr,num(N.f.fxp),'',TIP.fx))}
  if(K){const g=K.g||{};
    L.push(`<div class="gnC" style="--c:${GC.rx}" title="${esc(TIP.rx)}">${IC('g_rx',GC.rx)}<div class="gnRs">${roles().map(r=>`<span class="gnRo${K.hum&&K.hum[r]?' me':''}" style="--rc:${rcol(r)}" title="${RN[r]}${K.hum&&K.hum[r]?'（担当）':''}　いま ${num(N.rp[r])}">${N.rOk[r]?'<i class="gnDot">!</i>':''}<span class="gnRi">${svg('r_'+r)}</span><em data-to="${g[r]||0}">＋${g[r]||0}</em><small>${num(N.rp[r])}</small></span>`).join('')}</div></div>`)}
  if(A&&A.g){const R=DATA.admiral.ranks,a=N.a,nx=R[a.i+1];
    L.push(gnRow(GC.adm,IC('adm',GC.adm),esc(a.r.n)+(A.i1>A.i0?'<span class="gnUp">昇進！</span>':''),A.g,'',
      nx?`<span class="gnR1"><span class="gnSn">${esc(nx.n)}</span>${bar(a.xp-a.r.xp,nx.xp-a.r.xp,GC.adm)}</span>`:'',TIP.adm))}
  return L.join('')}
function gnCount(root){const E=[...root.querySelectorAll('[data-to]')],t0=performance.now(),D=900;
  const tick=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);for(const el of E){const v=+el.dataset.to;el.textContent='＋'+num(v*e)}if(k<1&&root.isConnected)requestAnimationFrame(tick)};
  if(E.some(el=>+el.dataset.to>0)){for(const el of E)el.textContent='＋0';requestAnimationFrame(tick)}}
// 結果の画面のボタンをアイコンと短い名前に（おしたときの動きはもとのまま）。できることがあれば「!」
const OVB={ovFame:['g_train','鍛える'],ovSkill:['g_train','鍛える'],ovYard:['g_res','研究'],ovLine:['g_medal','勲章']};
function gnBtn(b,on){const d=OVB[b.id];if(!d)return;if(!b.dataset.gn){b.dataset.gn=1;b.title=b.textContent}b.innerHTML=`${svg(d[0])}<span>${d[1]}</span>${on?'<i class="gnDot">!</i>':''}`;b.classList.add('gnBtn');b.classList.toggle('gnGlow',!!on)}
function gnOver(){const o=S&&S.over,box=$('overIn'),res=box&&box.querySelector('.res');if(!o||!res||!S.ms||S.ms.calm)return;
  if(!o.fame&&!o.xp&&!o.skx)return;
  const old=$('gnR');if(old)old.remove();
  const row=[...res.children].reverse().find(d=>d.querySelector&&d.querySelector('button[onclick^="reset"]'));
  let Lc=res.querySelector('.gnL');if(!Lc){Lc=document.createElement('div');Lc.className='gnL';for(const c of [...res.children]){if(c===row||c.tagName==='H2')continue;Lc.appendChild(c)}
    const h=res.querySelector('h2');if(h&&h.nextSibling)res.insertBefore(Lc,h.nextSibling);else res.prepend(Lc)}
  const R=document.createElement('div');R.id='gnR';R.className='gnR';
  R.innerHTML=`<div class="gnH"><b>得たもの</b><button class="gnQ" id="gnQ" title="経験と名声">${svg('g_help')}</button></div>${gnOverHTML()}<div class="gnBt" id="gnBt"></div>`;
  Lc.after(R);
  const N=gnNow(),bt=R.querySelector('#gnBt'),skOk=roles().some(r=>N.rOk[r])||N.baseOk;
  for(const id of['ovFame','ovSkill','ovYard','ovLine']){const b=$(id);if(!b||R.contains(b))continue;bt.appendChild(b);gnBtn(b,id==='ovYard'?(N.res.length||N.modOk):id==='ovLine'?false:skOk)}
  for(const el of Lc.querySelectorAll('.fame,.skx'))if(el.id!=='ovCh')el.style.display='none';
  for(const d of Lc.querySelectorAll('div'))if(!d.children.length&&!d.textContent.trim()&&d.style.textAlign==='center')d.style.display='none';
  box.classList.add('gnw');$('gnQ').onclick=()=>gnHelp();gnCount(R)}
{const _so=showOver;showOver=function(){const r=_so.apply(this,arguments);try{gnOver()}catch(e){console.warn(e)}return r}}

// ---------- ② メニューの帯：アイコンと数だけ。使えるものがあれば「!」 ----------
function gnBarHTML(){const N=gnNow(),rs=roles().reduce((a,r)=>a+N.rp[r],0),it=(c,k,v,dot,t)=>`<span class="gnIt" style="--c:${c}" title="${esc(t)}">${IC(k,c)}<b>${v}</b>${dot?'<i class="gnDot">!</i>':''}</span>`;
  return`${it(GC.fame,'g_fame',num(N.f.pts),N.modOk||N.baseOk,TIP.fame)}
   ${N.cls?it(GC.sx,'g_sx',num(N.sx),N.res.length,TIP.sx):''}
   ${it(GC.fx,'g_fx',num(N.f.fxp),false,TIP.fx)}
   ${it(GC.rx,'g_rx',num(rs),roles().some(r=>N.rOk[r]),TIP.rx)}
   ${N.a?it(GC.adm,'adm',esc(N.a.r.n),false,TIP.adm):''}<span class="gnMore">${svg('g_help')}</span>`}
function gnBar(){const t=$('title');if(!t||t.style.display==='none')return;let b=$('gnBar');if(!b){b=document.createElement('button');b.id='gnBar';b.type='button';b.title='経験と名声';b.onclick=()=>gnHelp();t.appendChild(b)}
  try{b.innerHTML=gnBarHTML()}catch(e){console.warn(e)}}
window.gnBar=gnBar;
{const _sm=showMenu;showMenu=function(page){const r=_sm.apply(this,arguments);try{gnBar()}catch(e){console.warn(e)}return r}}

// ---------- ③ 見方の札：1行に1つ。アイコン・いまの数・たまる・使う・その画面へ ----------
function gnHelp(){let el=$('gnHelp');if(!el){el=document.createElement('div');el.id='gnHelp';document.body.appendChild(el)}
  const N=gnNow(),Y=DES.yard||{},inB=typeof scr!=='undefined'&&scr==='battle'&&$('over')&&$('over').style.display!=='none';
  const go=(m,k,t)=>inB?'':`<button data-gh="${m}" title="${t}">${svg(k)}<span>${t}</span></button>`;
  const row=(c,k,n,now,get,use,btn)=>`<div class="ghR" style="--c:${c}">${IC(k,c)}<div class="ghN"><b>${n}</b><em>${now}</em></div><div class="ghT"><span><u>＋</u>${get}</span><span><u>→</u>${use}</span></div><div class="ghBt">${btn||''}</div></div>`;
  el.innerHTML=`<div class="ghW"><h2>経験と名声</h2>
    ${row(GC.fame,'g_fame','名声',num(N.f.pts),'目標の達成・撃沈・撃墜','艦の改装・基礎訓練',go('yard','g_mod','改装')+go('skill','g_train','訓練'))}
    ${row(GC.sx,'g_sx','艦の経験',N.cls?num(N.sx):'—','その艦で戦う','矢印の先の艦の研究',go('yard','g_res','研究'))}
    ${row(GC.fx,'g_fx','自由経験',num(N.f.fxp),'毎回 '+Math.round((Y.free||0)*100)+'%','どの艦の研究にも',go('yard','g_res','研究'))}
    ${row(GC.rx,'g_rx','役の経験',`<span class="ghRs">${roles().map(r=>`<span style="color:${rcol(r)}">${svg('r_'+r)}${num(N.rp[r])}</span>`).join('')}</span>`,'役ごと（担当は×2）','役の技',go('skill','g_train','鍛える'))}
    ${N.a?row(GC.adm,'adm','司令官',esc(N.a.r.n),'物語の戦い','味方の艦が強くなる',go('skill','adm','階級')):''}
    <div class="ghF"><button id="ghClose">閉じる</button></div></div>`;
  el.querySelectorAll('[data-gh]').forEach(b=>b.onclick=()=>{el.style.display='none';const m=b.dataset.gh,back=()=>showMenu();
    if(m==='yard'&&typeof showYard==='function')showYard(null,back);else if(m==='skill'&&typeof showSkill==='function')showSkill(back)});
  $('ghClose').onclick=()=>{el.style.display='none'};el.onclick=e=>{if(e.target===el)el.style.display='none'};el.style.display='flex'}
window.gnHelp=gnHelp;

// ---------- 見た目 ----------
{const st=document.createElement('style');st.textContent=`
#overIn.gnw{max-width:1240px}
#overIn.gnw .res{display:grid;grid-template-columns:minmax(500px,560px) 440px;column-gap:22px;align-items:start}
#overIn.gnw .res>h2,#overIn.gnw .res>div:last-child{grid-column:1/-1}
#overIn.gnw .res>div:last-child{margin-top:10px}
#overIn.gnw .gnL .tiles{margin-bottom:6px}
.gnR{display:flex;flex-direction:column;gap:7px;line-height:1.35}
.gnH{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #3a5168;padding-bottom:4px}
.gnH b{font-size:17px;letter-spacing:.14em;color:#f4e6c8}
.gnQ,.gnMore{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border-radius:50%;border:1px solid #47637e;background:rgba(255,255,255,.06);cursor:pointer}
.gnQ .gnSv,.gnMore .gnSv{width:18px;height:18px;fill:#cfe3f5}
.gnC{display:flex;align-items:center;gap:10px;padding:7px 10px;border:1px solid color-mix(in srgb,var(--c) 45%,transparent);border-left:4px solid var(--c);border-radius:6px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 14%,transparent),rgba(0,0,0,.25))}
.gnI{flex:none;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--c);box-shadow:0 0 10px color-mix(in srgb,var(--c) 50%,transparent)}
.gnSv{width:24px;height:24px;fill:currentColor;flex:none}
.gnI .gnSv{fill:#0b1520}
.gnM{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.gnM>b{font-size:16px;color:var(--c)}
.gnV{flex:none;text-align:right;display:flex;flex-direction:column;min-width:80px}
.gnV em{font-style:normal;font-size:28px;font-weight:700;color:var(--c);line-height:1.05;font-variant-numeric:tabular-nums}
.gnV small{font-size:13px;color:#cfe3f5}
.gnR1{display:flex;align-items:center;gap:6px;font-size:12px;color:#cfe3f5}
.gnR1 .gnSv{width:16px;height:16px;fill:#cfe3f5}
.gnSn{white-space:nowrap;max-width:130px;overflow:hidden;text-overflow:ellipsis}
.gnR2{white-space:nowrap;min-width:60px;text-align:right}
.gnB{flex:1;height:9px;min-width:50px;background:#050c13;border:1px solid #2b4157;border-radius:5px;overflow:hidden}
.gnB i{display:block;height:100%}
.gnOk{color:#7fe09a;font-weight:700;font-size:15px}
.gnUp{margin-left:8px;font-size:12px;color:#0b1520;background:#d0b3ff;border-radius:3px;padding:0 6px}
.gnRs{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.gnRo{position:relative;display:flex;flex-direction:column;align-items:center;padding:4px 2px;border:1px solid #2f465c;border-radius:6px;background:rgba(0,0,0,.28);line-height:1.15}
.gnRo.me{border:2px solid var(--rc);box-shadow:inset 0 0 10px color-mix(in srgb,var(--rc) 40%,transparent)}
.gnRi .gnSv{width:22px;height:22px;fill:var(--rc)}
.gnRo em{font-style:normal;font-size:20px;font-weight:700;color:#e8f4ff;font-variant-numeric:tabular-nums}
.gnRo small{font-size:11px;color:#9fb6cc}
.gnDot{position:absolute;top:-6px;right:-6px;width:17px;height:17px;border-radius:50%;background:#7fe09a;color:#0b1520;font-style:normal;font-weight:700;font-size:12px;line-height:17px;text-align:center;box-shadow:0 0 6px rgba(127,224,154,.8)}
.gnBt{display:flex;gap:8px;justify-content:center;margin-top:2px}
.gnBt .gnBtn{position:relative;display:inline-flex;align-items:center;gap:6px;margin:0;padding:6px 14px}
.gnBtn .gnSv{width:20px;height:20px;fill:currentColor}
.gnGlow{box-shadow:0 0 0 2px #7fe09a,0 0 12px rgba(127,224,154,.6)!important}
#gnBar{position:absolute;top:10px;left:120px;z-index:3;display:flex;align-items:center;gap:4px;font:inherit;padding:4px 6px;border:1px solid rgba(201,162,74,.55);border-radius:26px;background:rgba(6,14,22,.78);cursor:pointer;color:#e8eef5;white-space:nowrap}
#gnBar:hover{border-color:#ffd27a}
.gnIt{position:relative;display:flex;align-items:center;gap:6px;padding:0 10px 0 2px}
.gnIt .gnI{width:28px;height:28px}
.gnIt .gnI .gnSv{width:18px;height:18px}
.gnIt b{font-size:16px;color:var(--c);font-variant-numeric:tabular-nums}
.gnIt .gnDot{top:-5px;left:20px;right:auto;width:14px;height:14px;line-height:14px;font-size:10px}
#gnHelp{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.72)}
.ghW{width:820px;max-width:96vw;background:linear-gradient(180deg,#12253a,#0b1726);border:1px solid var(--acc,#c9a24a);border-radius:8px;padding:16px 22px;color:#e8eef5;box-shadow:0 10px 40px rgba(0,0,0,.6)}
.ghW h2{margin:0 0 8px;text-align:center;letter-spacing:.14em;color:#f4e6c8}
.ghR{display:grid;grid-template-columns:44px 170px 1fr auto;gap:12px;align-items:center;padding:8px 10px;margin:6px 0;border-left:4px solid var(--c);border-radius:6px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 12%,transparent),rgba(0,0,0,.2))}
.ghN b{display:block;font-size:17px;color:var(--c)}
.ghN em{font-style:normal;font-size:15px;color:#e8f4ff}
.ghRs{display:flex;gap:8px;font-size:13px}.ghRs .gnSv{width:15px;height:15px;fill:currentColor;vertical-align:-2px;margin-right:2px}
.ghT{display:flex;flex-direction:column;gap:3px;font-size:14px;color:#dbe6f0}
.ghT u{text-decoration:none;display:inline-block;width:20px;text-align:center;font-weight:700;color:#0b1520;background:var(--c);border-radius:3px;margin-right:8px}
.ghBt{display:flex;gap:6px}
.ghBt button,.ghF button{display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:13px;padding:5px 10px;border-radius:4px;border:1px solid #47637e;background:#1a3047;color:#e8eef5;cursor:pointer}
.ghBt .gnSv{width:18px;height:18px;fill:currentColor}
.ghF{text-align:center;margin-top:8px}
`;document.head.appendChild(st)}
})();
// 読みこんだときにもう出ているメニュー（yard.js・navy.js が先に showMenu を呼ぶ）にも帯を出す
try{window.gnBar&&gnBar()}catch(e){}document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{try{window.gnBar&&gnBar()}catch(e){}},0));
