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
const ICEN={'名':'F','艦':'S','自':'X','役':'R','司':'A'};
const ico=(t,c)=>`<span class="gnI" style="--c:${c}">${typeof I18!=='undefined'&&I18.on&&ICEN[t]||t}</span>`;
const svgI=(k,t,c)=>{const s=typeof skIcon==='function'?skIcon(k,'gnSv'):'';return`<span class="gnI" style="--c:${c}">${s||t}</span>`};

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

// ---------- ① 結果の画面 ----------
function gnCard(c,iconH,name,use,val,now,extra){return`<div class="gnC" style="--c:${c}">${iconH}<div class="gnM"><b>${name}</b><small>${use}</small>${extra||''}</div><div class="gnV"><em data-to="${val}">＋${num(val)}</em><small>${now}</small></div></div>`}
function gnOverHTML(){const o=S.over,F=o.fame,X=o.xp,K=o.skx,A=o.admG,N=gnNow(),L=[];
  if(F){const parts=(F.parts||[]).concat(o.fameB||[]),v=(F.pts||0)+(o.fameB||[]).reduce((a,p)=>a+p[1],0);
    L.push(gnCard(GC.fame,ico('名',GC.fame),(typeof navyOf==='function'&&S.nv&&navyOf(S.nv)?esc(navyOf(S.nv).short||navyOf(S.nv).n)+'の':'')+'名声ポイント','使い道：艦の改装・乗員全員の基礎訓練',v,'いま '+num(N.f.pts)+'点',
      parts.length?`<span class="gnP">${parts.map(p=>esc(p[0])+' '+p[1]+'点').join('・')}</span>`:''))}
  if(X){if(X.own){const nx=gnNext(X.cls);
      L.push(gnCard(GC.sx,ico('艦',GC.sx),'艦の経験　'+esc(clsName(X.cls)),'使い道：研究ツリーで、矢印の先の艦を研究',X.n,'いま '+num((N.f.xp||{})[X.cls]),
        nx.length?nx.map(q=>`<span class="gnR1"><span>${esc(q.n)}の研究</span>${bar(q.have,q.cost,q.ok?'#7fe09a':GC.sx)}<span class="gnR2">${q.ok?'<b class="gnOk">研究できます</b>':'あと '+num(q.cost-q.have)}</span></span>`).join(''):'<span class="gnP">この艦の先に、まだ研究していない艦はありません。</span>'))}
    L.push(gnCard(GC.fx,ico('自',GC.fx),'自由経験',X.own?'得た経験の'+Math.round(DES.yard.free*100)+'%。どの艦の研究にも使えます':'持っていない艦で戦ったので、経験の'+Math.round(DES.yard.notOwn*100)+'%が入りました',X.fr,'いま '+num(N.f.fxp)))}
  if(K){const g=K.g||{};
    L.push(`<div class="gnC gnRole" style="--c:${GC.rx}">${ico('役',GC.rx)}<div class="gnM"><b>役の経験</b><small>使い道：乗員を鍛える（役ごとの技）。あなたが担当した役は2倍</small>
      <div class="gnRs">${roles().map(r=>`<span class="gnRo${K.hum&&K.hum[r]?' me':''}" style="--rc:${rcol(r)}"><u>${RN[r]}</u><em data-to="${g[r]||0}">＋${g[r]||0}</em><small>${K.hum&&K.hum[r]?'担当':'自動'}</small><small>いま ${num(N.rp[r])}</small>${N.rOk[r]?'<b class="gnOk">技を覚えられます</b>':''}</span>`).join('')}</div></div></div>`)}
  if(A&&A.g){const R=DATA.admiral.ranks,a=N.a,nx=R[a.i+1];
    L.push(gnCard(GC.adm,svgI('adm','司',GC.adm),'司令官の経験'+(A.i1>A.i0?`<span class="gnUp">${esc(R[A.i1].n)}に昇進！</span>`:''),'物語の戦いでたまり、階級が上がると味方の艦が強くなります',A.g,'いま '+esc(a.r.n),
      nx?`<span class="gnR1"><span>${esc(nx.n)}まで</span>${bar(a.xp-a.r.xp,nx.xp-a.r.xp,GC.adm)}<span class="gnR2">あと ${num(a.next)}</span></span>`:'<span class="gnP">いちばん上の階級です。</span>'))}
  return L.join('')}
function gnCount(root){const E=[...root.querySelectorAll('[data-to]')],t0=performance.now(),D=900;
  const tick=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);for(const el of E){const v=+el.dataset.to;el.textContent='＋'+num(v*e)}if(k<1&&root.isConnected)requestAnimationFrame(tick)};
  if(E.some(el=>+el.dataset.to>0)){for(const el of E)el.textContent='＋0';requestAnimationFrame(tick)}}
function gnOver(){const o=S&&S.over,box=$('overIn'),res=box&&box.querySelector('.res');if(!o||!res||!S.ms||S.ms.calm)return;
  if(!o.fame&&!o.xp&&!o.skx)return;
  const old=$('gnR');if(old)old.remove();
  // 左の列：もとの中身（下のボタンの行のほか）。右の列：得たもの
  const row=[...res.children].reverse().find(d=>d.querySelector&&d.querySelector('button[onclick^="reset"]'));
  let Lc=res.querySelector('.gnL');if(!Lc){Lc=document.createElement('div');Lc.className='gnL';for(const c of [...res.children]){if(c===row||c.tagName==='H2')continue;Lc.appendChild(c)}
    const h=res.querySelector('h2');if(h&&h.nextSibling)res.insertBefore(Lc,h.nextSibling);else res.prepend(Lc)}
  const R=document.createElement('div');R.id='gnR';R.className='gnR';
  R.innerHTML=`<div class="gnH"><b>この戦いで得たもの</b><button class="gnQ" id="gnQ" title="経験と名声の見方">？ 見方</button></div>${gnOverHTML()}<div class="gnBt" id="gnBt"></div><div class="gnHint" id="gnHint"></div>`;
  Lc.after(R);
  // 前の文の行をかくし、ボタンだけ移す
  const bt=R.querySelector('#gnBt');for(const id of['ovFame','ovSkill','ovYard','ovLine']){const b=$(id);if(b&&!R.contains(b))bt.appendChild(b)}
  for(const el of Lc.querySelectorAll('.fame,.skx'))if(el.id!=='ovCh')el.style.display='none';
  for(const d of Lc.querySelectorAll('div'))if(!d.children.length&&!d.textContent.trim()&&d.style.textAlign==='center')d.style.display='none';
  // できること
  const N=gnNow(),H=[];if(N.res.length)H.push('研究できる艦があります（'+N.res.map(k=>esc(clsName(k))).join('・')+'）');
  if(roles().some(r=>N.rOk[r]))H.push('技を覚えられる役があります（'+roles().filter(r=>N.rOk[r]).map(r=>RN[r]).join('・')+'）');
  if(N.modOk)H.push('名声ポイントで改装できる艦があります');else if(N.baseOk)H.push('名声ポイントで基礎訓練ができます');
  R.querySelector('#gnHint').innerHTML=H.map(h=>'<span>▶ '+h+'</span>').join('');
  {const y=$('ovYard');if(y)y.classList.toggle('gnGlow',!!(N.res.length||N.modOk))}{const s=$('ovFame')||$('ovSkill');if(s)s.classList.toggle('gnGlow',roles().some(r=>N.rOk[r])||N.baseOk)}
  box.classList.add('gnw');$('gnQ').onclick=()=>gnHelp();gnCount(R)}
{const _so=showOver;showOver=function(){const r=_so.apply(this,arguments);try{gnOver()}catch(e){console.warn(e)}return r}}

// ---------- ② メニューの帯 ----------
function gnBarHTML(){const N=gnNow(),rs=roles().reduce((a,r)=>a+N.rp[r],0),it=(c,ic,n,v,tag,t)=>`<span class="gnIt" style="--c:${c}" title="${esc(t)}">${ic}<span><small>${n}</small><b>${v}</b></span>${tag?'<i class="gnTag">'+tag+'</i>':''}</span>`;
  return`${N.nvN?'<span class="gnNv">'+esc(N.nvN)+'</span>':''}${it(GC.fame,ico('名',GC.fame),'名声ポイント',num(N.f.pts),N.modOk?'改装できます':N.baseOk?'訓練できます':'','目標を達成するとたまります。艦の改装と、乗員全員の基礎訓練に使います。')}
   ${N.cls?it(GC.sx,ico('艦',GC.sx),'艦の経験（'+esc(clsName(N.cls))+'）',num(N.sx),N.res.length?'研究できます':'','その艦で戦うとたまります。研究ツリーで、矢印の先の艦の研究に使います。'):''}
   ${it(GC.fx,ico('自',GC.fx),'自由経験',num(N.f.fxp),'','戦うたびに少しずつたまります。どの艦の研究にも使えます。')}
   ${it(GC.rx,ico('役',GC.rx),'役の経験',num(rs),roles().some(r=>N.rOk[r])?'技を覚えられます':'','機関・整備・戦闘・操艦の役ごとにたまります。乗員を鍛える画面で、役ごとの技に使います。')}
   ${N.a?it(GC.adm,svgI('adm','司',GC.adm),'司令官',esc(N.a.r.n),'','物語の戦いでたまる経験で階級が上がり、味方の艦が強くなります。'):''}<span class="gnMore">？ 見方</span>`}
function gnBar(){const t=$('title');if(!t||t.style.display==='none')return;let b=$('gnBar');if(!b){b=document.createElement('button');b.id='gnBar';b.type='button';b.title='経験と名声の見方';b.onclick=()=>gnHelp();t.appendChild(b)}
  try{b.innerHTML=gnBarHTML()}catch(e){console.warn(e)}}
window.gnBar=gnBar;
{const _sm=showMenu;showMenu=function(page){const r=_sm.apply(this,arguments);try{gnBar()}catch(e){console.warn(e)}return r}}

// ---------- ③ 見方の札 ----------
function gnHelp(){let el=$('gnHelp');if(!el){el=document.createElement('div');el.id='gnHelp';document.body.appendChild(el)}
  const N=gnNow(),Y=DES.yard||{},G=DATA.admiral&&DATA.admiral.gain,inB=typeof scr!=='undefined'&&scr==='battle'&&$('over')&&$('over').style.display!=='none';
  const ships=(typeof treeOf==='function'?treeOf(N.nv).nodes.map(q=>q[0]).filter(k=>yardOwn(k)):[]).map(k=>esc(clsName(k))+' '+num((N.f.xp||{})[k])).join('・');
  const row=(c,ic,n,now,get,use,btn)=>`<div class="ghR" style="--c:${c}">${ic}<div class="ghN"><b>${n}</b><span>${now}</span></div><div class="ghT"><p><u>たまる</u>${get}</p><p><u>使う</u>${use}</p></div><div class="ghBt">${btn||''}</div></div>`;
  el.innerHTML=`<div class="ghW"><h2>経験と名声の見方</h2><div class="ghS">${N.nvN?esc(N.nvN)+'の分です。':''}名声ポイントと経験は、海軍ごとに別にたまります。</div>
    ${row(GC.fame,ico('名',GC.fame),'名声ポイント','いま '+num(N.f.pts)+'点（これまで '+num(N.f.total)+'点）','目標を達成するとたまります。評価が高いほど多く、敵艦を沈めたり、敵機を落としたりするとふえます。物語では、敵の旗艦を退かせる・連戦を最後まで戦うと、さらにもらえます。','造船所で艦を改装する（機関・装甲・射撃指揮装置・排水量の増加）。乗員を鍛える画面で、乗員全員の基礎訓練をする。物語の寄港地で乗員を補充する。',
      '<button data-gh="yard">造船所</button><button data-gh="skill">乗員を鍛える</button>')}
    ${row(GC.sx,ico('艦',GC.sx),'艦の経験',ships||'—','その艦で戦うと、その艦にたまります（戦いで得た名声が多いほど多い）。旗艦を乗り換えても、はじめに乗った艦にたまります。','研究ツリーで、その艦の矢印の先の艦を研究する（足りない分は自由経験から使います）。',
      '<button data-gh="yard">研究ツリー</button>')}
    ${row(GC.fx,ico('自',GC.fx),'自由経験','いま '+num(N.f.fxp),'戦うたびに、得た経験の'+Math.round((Y.free||0)*100)+'%が入ります。協力プレイでほかの人の艦に乗ったときは、経験の'+Math.round((Y.notOwn||0)*100)+'%が入ります。','どの艦の研究にも使えます。艦の経験に足して使います。',
      '<button data-gh="yard">研究ツリー</button>')}
    ${row(GC.rx,ico('役',GC.rx),'役の経験',roles().map(r=>RN[r]+' '+num(N.rp[r])).join('・'),'戦いが終わるたびに、4つの役（機関・整備・戦闘・操艦）に入ります。勝つと多く、その役の働きでふえます。あなたが担当した役は2倍です。生きのこった乗員の分だけ入ります。','乗員を鍛える画面で、その役の水兵に技を身につけさせる（役ごとのスキルツリー）。',
      '<button data-gh="skill">乗員を鍛える</button>')}
    ${N.a?row(GC.adm,svgI('adm','司',GC.adm),'司令官の経験','いま '+esc(N.a.r.n)+'・経験 '+num(N.a.xp)+(N.a.next?'（次の階級まで あと '+num(N.a.next)+'）':''),'物語の戦いでたまります'+(G?'（勝ち ＋'+G.win+'・負け ＋'+G.lose+'・宿敵の旗艦の撃退 ＋'+G.fled+'・撃沈 ＋'+G.sunk+'）':'')+'。','使わずにたまり、階級が上がると味方の艦が強くなります。上の階級では味方の艦が1隻ふえます。','<button data-gh="skill">階級を見る</button>'):''}
    <div class="ghF"><button id="ghClose">閉じる</button></div></div>`;
  el.querySelectorAll('[data-gh]').forEach(b=>{if(inB)b.style.display='none';b.onclick=()=>{el.style.display='none';const m=b.dataset.gh,back=()=>showMenu();
    if(m==='yard'&&typeof showYard==='function')showYard(null,back);else if(m==='skill'&&typeof showSkill==='function')showSkill(back)}});
  $('ghClose').onclick=()=>{el.style.display='none'};el.onclick=e=>{if(e.target===el)el.style.display='none'};el.style.display='flex'}
window.gnHelp=gnHelp;

// ---------- 見た目 ----------
{const st=document.createElement('style');st.textContent=`
#overIn.gnw{max-width:1280px}
#overIn.gnw .res{display:grid;grid-template-columns:minmax(500px,560px) 540px;column-gap:22px;align-items:start}
#overIn.gnw .res>h2,#overIn.gnw .res>div:last-child{grid-column:1/-1}
#overIn.gnw .res>div:last-child{margin-top:10px}
#overIn.gnw .gnL .tiles{margin-bottom:6px}
.gnR{display:flex;flex-direction:column;gap:7px;line-height:1.45}
.gnH{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #3a5168;padding-bottom:4px;margin-bottom:2px}
.gnH b{font-size:17px;letter-spacing:.12em;color:#f4e6c8}
.gnQ,.gnMore{white-space:nowrap;font:inherit;font-size:12px;color:#cfe3f5;background:rgba(255,255,255,.06);border:1px solid #47637e;border-radius:12px;padding:1px 10px;cursor:pointer}
.gnC{display:flex;align-items:center;gap:10px;padding:7px 10px;border:1px solid color-mix(in srgb,var(--c) 45%,transparent);border-left:4px solid var(--c);border-radius:6px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 14%,transparent),rgba(0,0,0,.25))}
.gnI{flex:none;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px;color:#0b1520;background:var(--c);box-shadow:0 0 10px color-mix(in srgb,var(--c) 50%,transparent)}
.gnI .gnSv{width:22px;height:22px;fill:#0b1520}
.gnM{flex:1;min-width:0;display:flex;flex-direction:column}
.gnM>b{font-size:15px;color:var(--c)}
.gnM>small{font-size:12px;color:#9fb6cc}
.gnP{font-size:11.5px;color:#8fa8bf}
.gnV{flex:none;text-align:right;display:flex;flex-direction:column;min-width:92px}
.gnV em{font-style:normal;font-size:26px;font-weight:700;color:var(--c);line-height:1.1;font-variant-numeric:tabular-nums}
.gnV small{font-size:12px;color:#cfe3f5}
.gnR1{display:flex;align-items:center;gap:6px;font-size:12px;color:#cfe3f5;margin-top:2px}
.gnR1>span:first-child{white-space:nowrap}
.gnR2{white-space:nowrap;min-width:84px;text-align:right}
.gnB{flex:1;height:8px;min-width:60px;background:#050c13;border:1px solid #2b4157;border-radius:4px;overflow:hidden}
.gnB i{display:block;height:100%}
.gnOk{color:#7fe09a;font-weight:700}
.gnUp{margin-left:8px;font-size:12px;color:#0b1520;background:#d0b3ff;border-radius:3px;padding:0 6px}
.gnRs{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:4px}
.gnRo{display:flex;flex-direction:column;align-items:center;padding:3px 2px;border:1px solid #2f465c;border-radius:5px;background:rgba(0,0,0,.28);font-size:11px;color:#9fb6cc;line-height:1.3}
.gnRo.me{border-color:var(--rc);box-shadow:inset 0 0 8px color-mix(in srgb,var(--rc) 35%,transparent)}
.gnRo u{text-decoration:none;font-size:13px;font-weight:700;color:var(--rc)}
.gnRo em{font-style:normal;font-size:20px;font-weight:700;color:#e8f4ff;font-variant-numeric:tabular-nums}
.gnRo.me small:first-of-type{color:#ffd27a}
.gnRo .gnOk{font-size:10.5px}
.gnBt{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:2px}
.gnBt button{margin:0}
.gnHint{display:flex;flex-direction:column;font-size:12px;color:#9fe0b0}
.gnGlow{box-shadow:0 0 0 2px #7fe09a,0 0 12px rgba(127,224,154,.6)!important}
#gnBar{position:absolute;top:10px;left:120px;z-index:3;display:flex;align-items:center;gap:6px;font:inherit;padding:4px 8px;border:1px solid rgba(201,162,74,.55);border-radius:24px;background:rgba(6,14,22,.78);cursor:pointer;color:#e8eef5;max-width:1000px;white-space:nowrap}
#gnBar:hover{border-color:#ffd27a}
.gnNv{white-space:nowrap;font-size:12px;color:#f4e6c8;padding:0 6px;border-right:1px solid #3a5168}
.gnIt{position:relative;display:flex;align-items:center;gap:5px;padding:0 8px 0 2px;text-align:left;border-right:1px solid rgba(58,81,104,.6)}
.gnIt .gnI{width:24px;height:24px;font-size:12px}
.gnIt .gnI .gnSv{width:16px;height:16px}
.gnIt small{display:block;font-size:10px;color:#9fb6cc;line-height:1.1;white-space:nowrap}
.gnIt b{display:block;font-size:15px;color:var(--c);line-height:1.15;white-space:nowrap}
@media (max-width:1100px){#gnBar .gnIt small,#gnBar .gnTag,#gnBar .gnNv{display:none}}
.gnTag{align-self:center;font-style:normal;font-size:10px;line-height:1;padding:3px 5px;border-radius:8px;background:#7fe09a;color:#0b1520;font-weight:700;white-space:nowrap}
#gnHelp{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.72)}
.ghW{width:1060px;max-width:96vw;background:linear-gradient(180deg,#12253a,#0b1726);border:1px solid var(--acc,#c9a24a);border-radius:8px;padding:18px 24px;color:#e8eef5;box-shadow:0 10px 40px rgba(0,0,0,.6)}
.ghW h2{margin:0;text-align:center;letter-spacing:.14em;color:#f4e6c8}
.ghS{text-align:center;color:#9fb6cc;font-size:13px;margin:2px 0 10px}
.ghR{display:grid;grid-template-columns:40px 210px 1fr 150px;gap:12px;align-items:center;padding:9px 10px;margin:6px 0;border-left:4px solid var(--c);border-radius:6px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 12%,transparent),rgba(0,0,0,.2))}
.ghN b{display:block;font-size:17px;color:var(--c)}
.ghN span{font-size:12.5px;color:#cfe3f5}
.ghT p{margin:1px 0;font-size:13px;line-height:1.55;color:#dbe6f0}
.ghT u{text-decoration:none;display:inline-block;font-size:11px;font-weight:700;color:#0b1520;background:var(--c);border-radius:3px;padding:0 5px;margin-right:6px}
.ghBt{display:flex;flex-direction:column;gap:5px}
.ghBt button,.ghF button{font:inherit;font-size:13px;padding:5px 10px;border-radius:4px;border:1px solid #47637e;background:#1a3047;color:#e8eef5;cursor:pointer}
.ghF{text-align:center;margin-top:10px}
`;document.head.appendChild(st)}
})();
// 読みこんだときにもう出ているメニュー（yard.js・navy.js が先に showMenu を呼ぶ）にも帯を出す
try{window.gnBar&&gnBar()}catch(e){}document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{try{window.gnBar&&gnBar()}catch(e){}},0));
