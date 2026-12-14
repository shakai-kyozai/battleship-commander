// ===== 海軍をえらぶ（先生 2026-12-14）=====
// 6つの架空の海軍の表は rules_sim.js の DATA.navy（名前・説明・長所と短所）。ここは画面と保存だけ。
// 保存：えらんだ海軍＝localStorage 'bsc_navy'、名声ポイント・鍛えた分・持っている艦＝海軍ごとに 'bsc_fame_<キー>'
// ほかのファイルから使うもの：navyKey()＝いまの海軍のキー、navyOf(k)＝表の1行、navyChosen()＝もうえらんだか、戦闘中は S.nv
(function(){
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
window.navyOf=k=>navyGet(k);
window.navyChosen=()=>{const k=LS.get('bsc_navy');return!!(k&&DATA.navy.list.some(n=>n.k===k))};
window.navyKey=()=>navyChosen()?LS.get('bsc_navy'):DATA.navy.def;
// 海軍ごとのユニット・艦：定義に navy があり、いまの海軍で使えないものに navyOff の印をつける。ユニットは設計の一覧からもかくす
function navyApply(){const k=navyKey();for(const nm of['units','classes','tpls','gunTypes','engTypes']){const T=DES[nm];if(!T||typeof T!=='object')continue;
    for(const q in T){const d=T[q];if(!d||typeof d!=='object'||!d.navy)continue;d.navyOff=!navyAllows(d,k);
      if(nm==='units'){if(d._hide0===undefined)d._hide0=!!d.hide;d.hide=d._hide0||d.navyOff}}}}
// 海軍ができる前の名声ポイント（'bsc_fame'）は、最初にえらんだ海軍へ引きつぐ
function moveOld(k){if(LS.get('bsc_fame_moved'))return;const o=LS.get('bsc_fame');if(o&&!LS.get('bsc_fame_'+k))LS.set('bsc_fame_'+k,o);LS.set('bsc_fame_moved','1')}
window.navySet=k=>{if(!DATA.navy.list.some(n=>n.k===k))return;LS.set('bsc_navy',k);moveOld(k);navyApply();if(typeof yardSync==='function')yardSync()};
// 名声ポイントの読み書き（game.js の fameLoad・fameSave と同じ名前・同じ使い方。保存した項目はすべて返す）
const fameOfNavy=k=>{let f={};try{f=JSON.parse(LS.get('bsc_fame_'+k)||'{}')||{}}catch(e){f={}}f.pts=f.pts||0;f.total=f.total||0;f.lv=f.lv||{};return f};
fameLoad=function(){return fameOfNavy(navyKey())};
fameSave=function(f){LS.set('bsc_fame_'+navyKey(),JSON.stringify(f))};
if(navyChosen())moveOld(navyKey());
navyApply();

// 出撃：ミッションの名前に海軍をつけて計算へわたす（'fleet:hard:wald' の形。newGame が S.nv・S.nvB を入れる）
const _sb=startBattle;startBattle=function(D,mid){const m=String(mid||lastMission||'survive').split(':');m[1]=m[1]||'normal';m[2]=navyKey();_sb(D,m.join(':'))};

// ----- 画面 -----
const css=`#navy{position:fixed;inset:0;z-index:31;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 35%,rgba(19,42,64,.985),rgba(4,9,14,.995) 75%)}
#navy h2{margin:0 0 2px;font-size:28px;letter-spacing:.16em;color:#f4e6c8;text-shadow:0 2px 0 #000}
#navy .sub0{color:var(--sub);font-size:13px;margin-bottom:12px;text-align:center}
#navy .nvw{display:flex;gap:14px;align-items:stretch}
#navy .nvl{display:grid;grid-template-columns:repeat(2,268px);grid-auto-rows:1fr;gap:10px}
#navy .nc{font:inherit;text-align:left;padding:10px 12px;border:1px solid var(--ln);border-radius:6px;background:linear-gradient(180deg,rgba(20,40,60,.92),rgba(10,22,34,.92));color:var(--sub);font-size:12.5px;line-height:1.5;cursor:pointer;display:flex;gap:10px;align-items:flex-start}
#navy .nc.on{border-color:#ffd98a;box-shadow:0 0 0 1px #ffd98a inset;background:linear-gradient(180deg,rgba(44,58,66,.95),rgba(20,30,38,.95))}
#navy .nc b{display:block;font-size:15.5px;color:var(--tx);letter-spacing:.04em;line-height:1.35}
#navy .nc .cur{display:inline-block;margin-top:3px;padding:0 7px;border-radius:9px;background:#e0a93b;color:#1b1206;font-size:11.5px;font-weight:700}
#navy .nc .fp{color:#ffd27a}
#navy .nd .sd{color:var(--sub);font-size:13px}
#navy .nd.sy{font-size:13px;line-height:1.6;width:630px}
#navy .nd.sy p{margin:3px 0 5px}
#navy .nd.sy b{color:#f4e6c8}
#navy .nd.sy .tg{margin-left:8px;color:#ffd27a;font-size:12px}
#mission .mc .nvc{margin:2px 0 3px;padding:2px 6px;border-left:3px solid #e0a93b;background:rgba(224,169,59,.1);color:#ffd27a;font-size:12px;line-height:1.45}
#navy .nc .pr{color:#8fe3a4}
#navy .fl{flex:none;width:46px;height:31px;border:1px solid rgba(255,255,255,.35);border-radius:2px;position:relative;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.6);margin-top:2px}
#navy .fl i{position:absolute;left:0;right:0;top:38%;height:24%}
#navy .fl u{position:absolute;left:50%;top:50%;width:15px;height:15px;margin:-7.5px 0 0 -7.5px;border-radius:50%;border:2px solid;box-sizing:border-box}
#navy .nd{width:640px;box-sizing:border-box;padding:16px 20px;border:1px solid var(--ln2);border-radius:6px;background:linear-gradient(180deg,rgba(16,32,48,.96),rgba(8,18,28,.96));color:var(--tx);font-size:14px;line-height:1.7;display:flex;flex-direction:column}
#navy .nd .hd{display:flex;gap:14px;align-items:center;margin-bottom:6px}
#navy .nd .hd .fl{width:66px;height:44px;margin:0}
#navy .nd .hd .fl u{width:21px;height:21px;margin:-10.5px 0 0 -10.5px}
#navy .nd h3{margin:0;font-size:23px;letter-spacing:.08em;color:#f4e6c8}
#navy .nd .mt{color:#ffd27a;font-size:14px}
#navy .nd p{margin:4px 0}
#navy .nd .st{color:#cfe0ee}
#navy .nd .h4{margin-top:8px;font-size:13px;letter-spacing:.12em;color:var(--sub);border-bottom:1px solid var(--ln);padding-bottom:1px}
#navy .nd .fx{display:grid;grid-template-columns:1fr 1fr;gap:2px 18px;margin-top:5px;font-size:13.5px;line-height:1.5}
#navy .nd .fx div{padding-left:1.3em;text-indent:-1.3em}
#navy .nd .fx .g b{color:#8fe3a4}#navy .nd .fx .r b{color:#ff9d8a}
#navy .nd .fx small{display:block;text-indent:0;color:var(--sub);font-size:12px}
#navy .nd .ft{margin-top:auto;padding-top:12px;display:flex;gap:12px;align-items:center;justify-content:space-between}
#navy .nd .ft span{color:#ffd27a;font-size:14px}
#navy button.go{font:inherit;font-size:16px;padding:9px 26px;border-radius:4px;border:1px solid #ffd98a;background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;font-weight:700;cursor:pointer}
#navy button.go:disabled{background:#26384a;border-color:#3a5068;color:#9fb0c0;cursor:default}
#navy .nd .ft button{white-space:nowrap}
#navy button.bk{font:inherit;font-size:15px;padding:9px 24px;border-radius:4px;border:1px solid var(--ln2);background:#13263a;color:var(--tx);cursor:pointer}
/* メニューのボタンが5つ以上になっても1列におさまるよう、数に合わせて幅をちぢめる */
#title .menu.many{width:1326px;gap:10px}
#title .menu.many .mb{width:auto;flex:1 1 0;min-width:0;padding:14px 13px;font-size:12.5px}
#title .menu.many .mb b{font-size:19px;letter-spacing:.04em}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const el=document.createElement('div');el.id='navy';(($('fame')&&$('fame').parentNode)||document.body).appendChild(el);
// 旗（どの海軍も同じ形で、色だけがちがう。実在の旗には似せない）
const flag=n=>`<span class="fl" style="background:${n.col}"><i style="background:${n.col2}"></i><u style="background:${n.col};border-color:${n.col2}"></u></span>`;
// 陣営：同じ陣営の海軍は味方、ちがう陣営が敵
const sideOf=k=>{const S=DATA.navy.story.sides;for(const s in S)if(S[s].navies.includes(k))return S[s];return null};
const sideLine=k=>{const s=sideOf(k);if(!s)return'';const o=s.navies.filter(q=>q!==k).map(q=>navyGet(q).short);return'陣営：'+esc(s.n)+(o.length?'（味方：'+o.map(esc).join('・')+'）':'')};
// 物語：5つの幕のあらすじと、その海軍の章（ミッションと敵の海軍）
function story(k,back){const n=navyGet(k),ST=DATA.navy.story,L=ST.ch[k]||[];
  el.innerHTML=`<h2>物語</h2><div class="sub0">${Object.values(ST.sides).map(s=>esc(s.n)+'＝'+s.navies.map(q=>esc(navyGet(q).short)).join('・')).join('　対　')}</div>
   <div class="nvw"><div class="nd sy"><div class="h4" style="margin-top:0">あらすじ</div>${ST.acts.map(a=>`<p><b>${esc(a.n)}</b>　${esc(a.txt)}</p>`).join('')}</div>
   <div class="nd sy"><div class="h4" style="margin-top:0">${esc(n.n)}の章</div>${L.map((c,i)=>{const M=DATA.missions[c.ms]||{n:c.ms};return`<p><b>第${i+1}章　${esc(c.t)}</b><span class="tg">目標「${esc(M.n)}」・敵 ${esc(navyGet(c.foe).n)}</span><br>${esc(c.txt)}</p>`}).join('')}
    <div class="ft"><span>章は「航海に出る」の目標をえらぶ画面に出ます。</span><button class="bk" id="nvSB">もどる</button></div></div></div>`;
  $('nvSB').onclick=back}
window.showNavy=function(back){let sel=navyKey();const first=!navyChosen();
  const draw=()=>{const cur=navyChosen()?navyKey():null,n=navyGet(sel),F=navyFx(n),f=fameOfNavy(n.k);
    const fx=L=>L.map(x=>`<div class="${x.good?'g':'r'}">${x.good?'＋':'－'} ${esc(x.n)} <b>${x.txt}</b>${x.why?`<small>${esc(x.why)}</small>`:''}</div>`).join('');
    el.innerHTML=`<h2>海軍をえらぶ</h2><div class="sub0">${first?'はじめに、所属する海軍をえらびます。':''}海軍ごとに長所と短所があり、出撃したときの艦と乗員の力が変わります。名声ポイントと鍛えた分は、海軍ごとに別に貯まります。あとから変えられます。</div>
     <div class="nvw"><div class="nvl">${DATA.navy.list.map(q=>{const g=fameOfNavy(q.k);return`<button class="nc${q.k===sel?' on':''}" data-nv="${q.k}">${flag(q)}<span><b>${esc(q.n)}</b>${esc(q.motto)}<br><span class="pr">${navyFx(q).filter(x=>x.good).map(x=>'＋'+esc(x.n)).join('<br>')}</span><br><span class="fp">名声ポイント ${g.pts}点</span>${q.k===cur?' <span class="cur">所属中</span>':''}</span></button>`}).join('')}</div>
     <div class="nd"><div class="hd">${flag(n)}<div><h3>${esc(n.n)}</h3><div class="mt">「${esc(n.motto)}」</div><div class="sd">${sideLine(n.k)}</div></div></div>
      <p>${esc(n.desc)}</p><p class="st">${esc(n.style)}</p>
      <div class="h4">長所と短所（出撃したときに効きます）</div><div class="fx">${fx(F.filter(x=>x.good))}${fx(F.filter(x=>!x.good))}</div>
      <div class="ft"><span>名声ポイント ${f.pts}点（合計 ${f.total}点）</span><span style="display:flex;gap:10px"><button class="bk" id="nvStory">物語を読む</button>${first?'':'<button class="bk" id="nvBack">もどる</button>'}<button class="go" id="nvGo"${n.k===cur?' disabled':''}>${n.k===cur?'この海軍に所属しています':'この海軍に入る'}</button></span></div></div></div>`;
    el.querySelectorAll('[data-nv]').forEach(b=>b.onclick=()=>{sel=b.dataset.nv;draw()});
    const close=()=>{el.style.display='none';if(back)back()};
    if($('nvBack'))$('nvBack').onclick=close;
    $('nvStory').onclick=()=>story(n.k,draw);
    $('nvGo').onclick=()=>{navySet(sel);close()}};
  draw();el.style.display='flex'};

// メニュー：「海軍をえらぶ」のボタンと、いまの海軍の名前。まだえらんでいないときは、最初にえらぶ画面を出す
const _sm=showMenu;showMenu=function(page){_sm(page);if(page)return;const mn=document.querySelector('#title .menu');if(!mn)return;
  const n=navyGet(navyKey());
  mn.insertAdjacentHTML('beforeend',`<button class="mb" id="mNavy"><small>${navyChosen()?'所属：'+esc(n.n):'まだえらんでいません'}</small><b>海軍をえらぶ</b>6つの海軍から所属をえらびます。海軍ごとに長所と短所があり、名声ポイントも別に貯まります。</button>`);
  $('mNavy').onclick=()=>showNavy(()=>showMenu());
  menuFit();
  if(!navyChosen()&&!/notitle/.test(location.search))showNavy(()=>showMenu())};
// メニューのボタンの数を見て、幅をちぢめる（ほかのファイルがあとからボタンを足しても効くよう、少しあとにも見る）
function menuFit(){const f=()=>{const mn=document.querySelector('#title .menu');if(mn)mn.classList.toggle('many',mn.children.length>4)};f();setTimeout(f,0)}
// 目標をえらぶ画面：物語の章と敵の海軍をカードに出す（画面は作りなおされるので、変わるたびに足す）
function msDeco(){const ms=$('mission');if(!ms)return;const k=navyKey();ms.querySelectorAll('.mc[data-m]').forEach(c=>{if(c.querySelector('.nvc'))return;const id=c.dataset.m,ch=navyChapter(k,id),fk=navyFoe(k,id);if(!fk)return;
    const X=navyFoeFx(navyGet(fk)),h=`<div class="nvc" title="${esc(X.map(x=>x.n+' '+x.txt).join('・'))}${ch?'　'+esc(ch.txt):''}">${ch?'第'+ch.no+'章「'+esc(ch.t)+'」<br>':''}敵：${esc(navyGet(fk).n)}</div>`;
    const a=c.querySelector('.s');if(a)a.insertAdjacentHTML('afterend',h);else c.insertAdjacentHTML('beforeend',h)})}
if($('mission'))new MutationObserver(msDeco).observe($('mission'),{childList:true});
// 結果の画面：どの海軍の名声ポイントか
const _so=showOver;showOver=function(){_so();const b=document.querySelector('#overIn .fame b');if(b&&!b.dataset.nv){b.dataset.nv='1';b.textContent=navyGet(S&&S.nv||navyKey()).short+'の'+b.textContent}};
// このファイルは game.js のあとに読むので、もう出ているメニューを作りなおす
if(!/notitle/.test(location.search)&&$('title')&&$('title').style.display!=='none'&&document.querySelector('#title .menu'))showMenu();
})();
