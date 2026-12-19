// ===== 乗組員の名簿・適性・勲章（先生 2026-12-18） =====
// ・水兵は海軍ごとの名簿 f.crew＝{n:次の番号, L:[{i,nm,ap,tr,md,mk,b,x,r}]} にのこる（fameLoad・fameSave。名声と同じ所）。
//   mh＝受賞歴 [{k,d,w,s}]（mk と同じ順）。i＝番号・nm＝名前・ap＝適性（操艦・機関・戦闘・整備の★を4けた）・tr＝トレイト（DATA.crewMed.traits）・md＝勲章の数・mk＝授かった勲章の役（h・e・g・m の並び）・
//   b＝戦った回数・x＝その水兵がかせいだ役の経験の合計・r＝持ち場の役
// ・出撃のとき（startBattle を包む）に、持ち場の役ごとに名簿の水兵を配る（勲章・適性の高い人から）。足りない分は新しい水兵（ランダム）を名簿に足す（cmAssign）。
// ・戦いが終わったら（showOver を包む）、戦死した水兵を名簿から消し、生きのこった水兵の戦った回数と経験を足す（cmSettle）。
//   そして「乗組員の整列」の画面 #cmLine：役ごとに、生きのこった水兵が活躍した順（左から）に並ぶ。水兵をおすと勲章を授ける（役ごとに DATA.crewMed.per の数）。
//   マルチプレイでは、自分の役の水兵にだけ授ける（人のいない役は部屋を作った人）。ほかの人の授与は mem/<uid>/md で部屋を作った人に送る。
// ・計算（働きの倍率・戦死をまぬがれる・働きの点・役の経験の頭割り）は rules_sim.js の crewEff・crewSurv・crewMerit・skGain。
// ・勲章の絵は先生のソーシャルトレイルの TrailMedal（lib/trailmedal.js）。役ごとに形と印、何個めかで色（銅・銀・金・白金）。
// ・艦内の図には勲章の印をかかない（先生 2026-12-19）。水兵をおすと情報の札 #cmCard に適性・トレイト・受賞歴（名簿の mh：日付・目標・艦）。マウスの札にも適性・トレイト・勲章の数（crewLines を包む）。
// files.json では flag.js のあと（旗艦の乗り換えの札のあとで整列を出す）。
const CMK={h:'helm',e:'eng',g:'gun',m:'mech'},CMK_R={helm:'h',eng:'e',gun:'g',mech:'m'};
const CM_ART={helm:{shape:'丸',icon:'旗'},eng:{shape:'六角',icon:'炎'},gun:{shape:'星',icon:'稲妻'},mech:{shape:'十字',icon:'鍵'}};
const CM_COL=['銅','銀','金','白金'],CM_RAR=['コモン','レア','エピック','レジェンド'];
const CM_RN={helm:'操艦',eng:'機関',gun:'戦闘',mech:'整備'};
const CMUI={open:false,img:{},q:[],last:[],prev:[],card:null};
// i 番め（0から）の勲章の見た目
function cmArt(r,i){const A=CM_ART[r]||CM_ART.mech,j=Math.min(3,i);return{shape:A.shape,icon:A.icon,color:CM_COL[j],rarity:CM_RAR[j]}}
function cmSvg(r,i,size){return typeof TrailMedal!=='undefined'?TrailMedal.svg(cmArt(r,i),size):''}
// 艦内の図にかく勲章の絵（SVG を1回だけ画像にする）
function cmImg(r,i){const k=r+Math.min(3,i);if(CMUI.img[k])return CMUI.img[k];const im=new Image();CMUI.img[k]=im;
  if(typeof TrailMedal!=='undefined'){const s=TrailMedal.svg(cmArt(r,i),96).replace(/<animate[^>]*\/>/g,'').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)}return im}
// はじめに勲章の絵を作っておく（読めたら整列の画面をかきなおす）
setTimeout(()=>{for(const r of CMR)for(let i=0;i<4;i++){const im=cmImg(r,i);im.addEventListener('load',()=>{if(CMUI.open){clearTimeout(CMUI.rt);CMUI.rt=setTimeout(cmDraw,50)}})}},0);
// ---------- 名簿 ----------
function cmLoad(){const f=fameLoad();if(!f.crew||!Array.isArray(f.crew.L))f.crew={n:1,L:[]};return f}
function cmName(){const N=typeof NAVY_NAMES!=='undefined'&&typeof nlNavy==='function'?NAVY_NAMES[nlNavy()]:null,p=a=>a[Math.floor(Math.random()*a.length)];
  if(N)return p(N.mei)+'・'+p(N.sei);return p(CID.sei)+' '+p(CID.mei)}
const cmOn=()=>!!(S&&S.ms&&!S.ms.calm)&&!(typeof NET!=='undefined'&&NET.on&&!NET.host);
// 出撃のとき：名簿の水兵を持ち場に配る
function cmAssign(S){const f=cmLoad(),R=f.crew,C=DATA.crewMed,used=new Set();let add=0;
  const score=(q,r)=>(q.md||0)*100+crewApt({ap:q.ap},r)*10+Math.min(9,q.b||0);
  for(const m of S.crew){const r=crewRole(crewT(S,m.orig));let best=null,bs=-1;for(const q of R.L){if(used.has(q.i)||q.r!==r)continue;const s=score(q,r);if(s>bs){bs=s;best=q}}
    if(!best){const nw=crewNew(r,Math.random);best={i:R.n++,nm:cmName(),ap:nw.ap,tr:nw.tr,md:0,mk:'',b:0,x:0,r};R.L.push(best);add++}
    used.add(best.i);Object.assign(m,{rn:best.i,nm:best.nm,ap:best.ap,tr:best.tr,md:best.md||0,mk:best.mk||'',mh:best.mh||[],vb:best.b||0,pt:0});delete m._pf}
  // 名簿があふれたら、出撃していない人のうち勲章・経験の少ない人から外す
  if(R.L.length>C.cap){const keep=R.L.filter(q=>used.has(q.i)),rest=R.L.filter(q=>!used.has(q.i)).sort((a,b)=>((b.md||0)*50+(b.b||0))-((a.md||0)*50+(a.b||0)));R.L=keep.concat(rest.slice(0,Math.max(0,C.cap-keep.length)))}
  fameSave(f);S.cmK=Math.random().toString(36).slice(2,8);S.cmNew=add}
// 整列に並べる人（旗艦を乗り換えたときは、はじめの艦の乗員）
function cmLineOf(S){return S.crew.filter(m=>m.rn!=null).map(m=>({id:m.id,rn:m.rn,nm:m.nm,ap:m.ap,tr:m.tr,md:m.md||0,mk:m.mk||'',vb:m.vb||0,pt:m.pt||0,
  r:crewRole(crewT(S,m.orig)),t:m.orig==='dc'?'dc':(S.SH.divs[m.orig]||{}).t||'bridge',col:m.orig==='dc'?DATA.crewCol.dc:(S.SH.divs[m.orig]||{}).col||'#cfd8dc',ok:crewSurvived(S,m)}))}
function cmLine(){return S.rsLine||cmLineOf(S)}
// 戦いのあと：戦死した人を名簿から消し、生きのこった人に戦った回数と経験を足す（1つの戦いで1回）
function cmSettle(){const T=cmSt();if(!S||!S.over||T.done)return;T.done=1;const L=cmLine();if(!L.length)return;const HD=crewHeads(S),g=(S.over.skx&&S.over.skx.g)||{};
  S.over.cmHd=HD;if(!cmOn())return;const f=cmLoad(),R=f.crew,by=new Map(R.L.map(q=>[q.i,q]));
  for(const p of L){const q=by.get(p.rn);if(!q)continue;if(!p.ok){q.gone=1;continue}const z=HD[p.r];q.b=(q.b||0)+1;q.x=(q.x||0)+(z&&z.ok?Math.round((g[p.r]||0)/z.ok*10)/10:0)}
  S.over.cmDead=R.L.filter(q=>q.gone).length;R.L=R.L.filter(q=>!q.gone);fameSave(f)}
// 授けられる数・授けてよい役
function cmPer(){return(S.over&&S.over.win)?DATA.crewMed.per.win:DATA.crewMed.per.lose}
function cmMayAward(r){if(!S||!S.over)return false;if(typeof NET!=='undefined'&&NET.on){if(r===NET.my)return true;return NET.host&&!(NET.roles&&NET.roles[r])}return true}
// 授与・整列の画面の状態は画面ごとに持つ（S.over に書くと、マルチでは部屋を作った人の状態で上書きされる）。戦いの印 S.cmK で分ける
function cmSt(){const k=(S&&S.cmK)||'';if(!CMUI.st||CMUI.st.k!==k||CMUI.st.S!==S&&!k)CMUI.st={k,S,aw:{},net:{},shown:0,done:0};return CMUI.st}
function cmAw(){return cmSt().aw}// rn → 役
// 勲章を授ける・取り消す。名簿の md・mk をすぐに書きかえる（マルチの人は部屋を作った人へ送る）
function cmToggle(p){const A=cmAw(),r=p.r;if(!cmMayAward(r))return;const n=Object.values(A).filter(q=>q===r).length;
  if(A[p.rn]){delete A[p.rn]}else{if(n>=cmPer()||(p.md||0)>=DATA.crewMed.max+1)return;A[p.rn]=r}
  if(typeof NET!=='undefined'&&NET.on&&!NET.host){const ids=Object.keys(A).filter(k=>A[k]===NET.my).join(',');try{NET.db.update(netR('mem/'+NET.uid),{md:S.cmK+'|'+NET.my+'|'+ids})}catch(e){}}
  else cmApply(p.rn,r,!!A[p.rn]);cmDraw()}
function cmApply(rn,r,on){const f=cmLoad(),q=f.crew.L.find(x=>x.i===rn);if(!q)return;const k=CMK_R[r];
  if(on){q.md=(q.md||0)+1;q.mk=(q.mk||'')+k;(q.mh=q.mh||[]).push(cmRec(k))}else if(q.md>0){q.md--;const i=(q.mk||'').lastIndexOf(k);if(i>=0)q.mk=q.mk.slice(0,i)+q.mk.slice(i+1);
    const H=q.mh||[];for(let j=H.length-1;j>=0;j--)if(H[j].k===k){H.splice(j,1);break}}fameSave(f)}
// 受賞歴の1行：日付・目標・艦
function cmRec(k){const d=new Date(),z=n=>String(n).padStart(2,'0');let s='';try{s=S&&S.SH&&S.SH.D&&typeof shipLabel==='function'?shipLabel(S.SH.D):''}catch(e){}
  return{k,d:d.getFullYear()+'/'+z(d.getMonth()+1)+'/'+z(d.getDate()),w:(S&&S.ms&&S.ms.n)||'',s}}
// 部屋を作った人：ほかの人の授与（mem/<uid>/md＝'戦いの印|役|番号,番号'）を名簿に入れる
setInterval(()=>{try{if(typeof NET==='undefined'||!NET.on||!NET.host||!S||!S.over||!S.cmK||!NET.mem)return;const A=cmAw(),got=cmSt().net;
  for(const [u,v] of Object.entries(NET.mem)){if(!v||!v.md||u===NET.uid)continue;const [k,r,ids]=String(v.md).split('|');if(k!==S.cmK||!CM_RN[r]||v.r!==r)continue;
    const want=new Set((ids||'').split(',').filter(Boolean).map(Number).slice(0,cmPer())),had=new Set(got[u]||[]);
    for(const i of had)if(!want.has(i)&&A[i]===r){delete A[i];cmApply(i,r,false)}
    for(const i of want)if(!had.has(i)&&!A[i]){A[i]=r;cmApply(i,r,true)}got[u]=[...want]}if(CMUI.open)cmDraw()}catch(e){}},1000);
// ---------- 整列の画面 ----------
(function(){const st=document.createElement('style');st.textContent=`
#cmLine{position:fixed;inset:0;z-index:45;display:none;flex-direction:column;align-items:center;justify-content:flex-start;background:radial-gradient(ellipse at 50% 30%,rgba(18,36,54,.97),rgba(3,8,13,.99) 75%);color:#e8eef5;font-family:'BIZ UDPGothic',sans-serif;overflow:auto;padding:14px 0}
#cmLine h2{margin:0;font-size:24px;letter-spacing:.14em;color:#f4e6c8}
#cmLine .sub{color:#9fb3c6;font-size:13px;margin:4px 0 8px;text-align:center;max-width:1100px;line-height:1.6}
#cmLine .rw{width:1300px;margin:4px 0;background:rgba(8,18,28,.75);border:1px solid #2b4560;border-radius:8px;padding:6px 10px}
#cmLine .hd{display:flex;gap:14px;align-items:baseline;font-size:13px;color:#bcd0e2}
#cmLine .hd b{font-size:17px}
#cmLine .ln{display:flex;flex-wrap:wrap;gap:1px 2px;padding:3px 0 2px;align-items:flex-end}
#cmLine .sl{position:relative;flex:0 0 49px;text-align:center;cursor:default;border-radius:6px;padding:2px 0}
#cmLine .sl.can{cursor:pointer}#cmLine .sl.can:hover{background:rgba(255,215,120,.12)}
#cmLine .sl.aw{background:rgba(255,205,90,.22);box-shadow:0 0 0 2px #e6b84a inset}
#cmLine .sl canvas{display:block;margin:0 auto}
#cmLine .sl .no{position:absolute;left:2px;top:0;font-size:11px;color:#ffd27a}
#cmLine .sl .nm{font-size:10px;line-height:1.1;color:#dfe8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#cmLine .sl .st{font-size:8px;line-height:1.1;color:#ffd27a;letter-spacing:-1.5px}
#cmLine .sl .md{display:none}
#cmLine .sl .new{position:absolute;left:0;bottom:30px;width:100%}
#cmLine .sl.ko .nm{color:#a9b1b8}#cmLine .sl.ko .st{color:#8d99a5;font-size:9px;letter-spacing:.1em}
#cmLine .sl:not(.ko)+.sl.ko{margin-left:14px}
#cmLine .dead{font-size:12px;color:#8d99a5;margin-top:2px}
#cmLine .info{width:1300px;min-height:52px;font-size:13px;color:#dfe8f0;background:rgba(0,0,0,.35);border-radius:6px;padding:6px 12px;margin:6px 0;line-height:1.6}
#cmLine .ft{display:flex;gap:12px;margin:4px 0 10px}
`;document.head.appendChild(st);const el=document.createElement('div');el.id='cmLine';document.body.appendChild(el)})();
const cmStars=v=>'★'.repeat(v)+'☆'.repeat(5-v);
function cmFig(p,aw){const c=document.createElement('canvas');c.width=98;c.height=112;c.style.width='49px';c.style.height='56px';const x=c.getContext('2d');x.scale(2,2);
  // 戦死した人は灰色の遺影（先生 2026-12-19）：額の中に灰色の姿、上の2つの角に黒いリボン。勲章は色のまま
  if(!p.ok){x.fillStyle='#24282c';x.fillRect(3,1,43,55);x.fillStyle='#8c9298';x.fillRect(5,3,39,51);x.fillStyle='#b9bec3';x.fillRect(7,5,35,47);
    x.save();x.beginPath();x.rect(7,5,35,47);x.clip();x.filter='grayscale(1) brightness(.92) contrast(.9)';
    try{const im=caSprite(caCost(p.t),p.col,p.id%3,p.id%2,'st');x.drawImage(im,4,6,41,49)}catch(e){x.fillStyle='#777';x.fillRect(20,12,9,40)}
    x.restore();x.fillStyle='#0b0c0d';for(const [a,b] of [[3,1],[46,1]]){const d=a<10?1:-1;x.beginPath();x.moveTo(a,b+9);x.lineTo(a,b+15);x.lineTo(a+15*d,b);x.lineTo(a+9*d,b);x.closePath();x.fill()}}
  else try{const im=caSprite(caCost(p.t),p.col,p.id%3,p.id%2,'st');x.drawImage(im,2,2,45,54)}catch(e){x.fillStyle=p.col;x.fillRect(20,10,9,44)}
  // 胸の勲章（授けたものも）。たくさんあるときは右へずらして重ねる
  const L=(p.mk||'').split('').filter(Boolean);if(aw)L.push(CMK_R[aw]);L.forEach((k,i)=>{const im=cmImg(CMK[k],i),w=22,hh=w*40/48,cx=19+i*6,cy=37;if(im.complete&&im.naturalWidth)x.drawImage(im,cx-w/2,cy-hh*22/40,w,hh)});
  return c}
function cmMedalsHTML(mk,aw,size){let s='';const L=(mk||'').split('');if(aw)L.push(CMK_R[aw]);L.forEach((k,i)=>{s+='<span style="display:inline-block;margin:-3px -4px">'+cmSvg(CMK[k],i,size)+'</span>'});return s}
function cmDraw(){const el=document.getElementById('cmLine');if(!el||!S||!S.over)return;const L=cmLine(),A=cmAw(),HD=S.over.cmHd||crewHeads(S),g=(S.over.skx&&S.over.skx.g)||{},per=cmPer();
  const own=!(typeof NET!=='undefined'&&NET.on&&!NET.host);
  let h=`<h2>乗組員の整列</h2><div class="sub">戦いを生きのびた水兵が、役ごとに<b>活躍した順に左から</b>並んでいます。右の灰色の遺影は戦死した水兵です。水兵をおすと勲章を授けます（もう一度おすと取り消し。戦死した水兵にも授けられます）。<br>勲章を持つ水兵は仕事が速くなり、戦死しにくくなります（1つにつき 働き＋${Math.round(DATA.crewMed.eff*100)}%・戦死をまぬがれる ${Math.round(DATA.crewMed.surv*100)}%、${DATA.crewMed.max}つまで）。役の経験は、生きのこった水兵の分だけもらえます。</div>`;
  for(const r of CMR){const P=L.filter(p=>p.r===r),ok=P.filter(p=>p.ok).sort((a,b)=>b.pt-a.pt),dead=P.filter(p=>!p.ok),z=HD[r]||{n:0,ok:0},n=Object.values(A).filter(q=>q===r).length,may=cmMayAward(r);
    h+=`<div class="rw"><div class="hd"><b style="color:${ROLE_C[r]}">${CM_RN[r]}</b><span>${may?`勲章 のこり <b style="color:#ffd27a">${Math.max(0,per-n)}</b>／${per}`:'（ほかの人が授けます）'}</span><span>役の経験 <b style="color:#9fe0b0">＋${g[r]||0}</b>（全員 ${z.n}人で頭割りし、生きのこった ${z.ok}人の分${z.n>z.ok?`。戦死した ${z.n-z.ok}人の分は入りません`:''}）</span></div><div class="ln">`;
    ok.forEach((p,i)=>{h+=`<div class="sl${may?' can':''}${A[p.rn]?' aw':''}" data-rn="${p.rn}"><span class="no">${i+1}</span><span class="fg" data-i="${p.rn}"></span><span class="md">${cmMedalsHTML(p.mk,A[p.rn],22)}</span><div class="nm">${String(p.nm||'').split(/[・ ]/)[0]}</div><div class="st">${cmStars(crewApt(p,r))}</div></div>`});
    if(!ok.length)h+='<div class="dead">生きのこった水兵はいません。</div>';
    dead.sort((a,b)=>b.pt-a.pt).forEach(p=>{h+=`<div class="sl ko${may?' can':''}${A[p.rn]?' aw':''}" data-rn="${p.rn}"><span class="fg" data-i="${p.rn}"></span><div class="nm">${String(p.nm||'').split(/[・ ]/)[0]}</div><div class="st">戦死</div></div>`});
    h+=`</div></div>`}
  h+=`<div class="info" id="cmInfo">水兵にマウスを合わせると、名前・適性・トレイト・勲章が出ます。</div><div class="ft"><button class="b go" id="cmClose">結果の画面へ</button></div>`;
  el.innerHTML=h;const byRn=new Map(L.map(p=>[p.rn,p]));
  el.querySelectorAll('.fg').forEach(s=>{const p=byRn.get(+s.dataset.i);if(p)s.appendChild(cmFig(p,A[p.rn]))});
  el.querySelectorAll('.sl').forEach(s=>{const p=byRn.get(+s.dataset.rn);if(!p)return;s.onclick=()=>cmToggle(p);s.onmouseenter=()=>{const T=crewTrait(p.tr),md=(p.mk||'').length+(A[p.rn]?1:0);
    document.getElementById('cmInfo').innerHTML=`<b style="color:#ffe9a8">${p.nm}</b>${p.ok?'':'<span style="color:#aab4bd">（戦死）</span>'}　戦った回数 ${p.vb+1}回　働き ${Math.round(p.pt)}点　${md?`勲章 ${md}つ（${cmMedalsHTML(p.mk,A[p.rn],26)}）`:'勲章なし'}<br>適性　${CMR.map(q=>`${CM_RN[q]} <span style="color:#ffd27a">${cmStars(crewApt(p,q))}</span>`).join('　')}<br>${T?`トレイト「${T.n}」：${T.d}`:''}`}});
  document.getElementById('cmClose').onclick=cmHide}
function cmShow(){if(!S||!S.over||!cmLine().length)return;CMUI.open=true;cmDraw();document.getElementById('cmLine').style.display='flex'}
function cmHide(){CMUI.open=false;document.getElementById('cmLine').style.display='none'}
// ---------- 出撃と結果の画面 ----------
{const _sb=startBattle;startBattle=function(D,mid){const r=_sb.apply(this,arguments);try{if(cmOn())cmAssign(S)}catch(e){console.warn(e)}return r}}
{const _fm=flagMove;flagMove=function(S0){const N=_fm.apply(this,arguments);if(N&&S0){if(S0.rsLine)N.rsLine=S0.rsLine;else if(S0.crew.some(m=>m.rn!=null)){N.rsLine=cmLineOf(S0);N.cmK=S0.cmK}}return N}}
{const _so=showOver;showOver=function(){const r=_so.apply(this,arguments);try{if(!S||!S.over||!S.ms||S.ms.calm||(typeof FLAGUI!=='undefined'&&FLAGUI.open))return r;if(!cmLine().length)return r;
  cmSettle();const at=document.querySelector('#overIn .skx')||document.querySelector('#overIn .res .tiles');
  if(at&&!document.getElementById('ovLine'))at.insertAdjacentHTML('afterend',`<div style="text-align:center;margin:6px 0"><button class="b" id="ovLine">乗組員の整列・勲章を授ける</button></div>`);
  {const b=document.getElementById('ovLine');if(b)b.onclick=cmShow}
  if(!cmSt().shown){cmSt().shown=1;cmShow()}}catch(e){console.warn(e)}return r}}
// ---------- 水兵の名前・経歴・札 ----------
{const _cp=crewProfile;crewProfile=function(m){if(m._pf)return m._pf;const P=_cp(m);if(m.nm){P.name=m.nm;const T=crewTrait(m.tr);if(T)P.bio=T.d;
    if(!m.dep){const set=[CID.rk.s,CID.rk.e,CID.rk.m].find(a=>a.includes(P.rank));if(set)P.rank=set[Math.min(4,Math.floor((m.vb||0)/3)+(m.md||0))]}}return P}}
{const _cl=crewLines;crewLines=function(m){const L=_cl(m);if(!m||!m.ap)return L;const T=crewTrait(m.tr),md=(m.mk||'').length;
  const add=[['適性　'+CMR.map(q=>CM_RN[q]+' '+cmStars(crewApt(m,q))).join('　'),'#ffd27a',12]];if(T)add.push(['トレイト：'+T.n,'#cfe3f2',12]);
  add.push([(md?'勲章 '+md+'つ（働き＋'+Math.round(DATA.crewMed.eff*Math.min(DATA.crewMed.max,md)*100)+'%・戦死をまぬがれる '+Math.round(crewSurv(m)*100)+'%）':'勲章なし')+'・戦った回数 '+(m.vb||0)+'回'+(md?'　▶ おすと受賞歴':''),md?'#ffe08a':'#9fb3c6',12]);
  L.splice(3,0,...add);return L}}
// ---------- 艦内の図：水兵をおすと情報の札と受賞歴（先生 2026-12-19「勲章は艦内では表示しない」） ----------
// 艦内の図にかいた水兵を毎こま覚えておき（hovCrew を包む。艦内の図は何こまかに1回かくことがあるので2回分）、キャンバスのクリック・タップで当たった水兵の札 #cmCard を出す。
{const _hc=hovCrew;hovCrew=function(m,x,y,h,o){CMUI.q.push({m,x,y,h,o});return _hc.apply(this,arguments)}}
{const _dh=drawHoverCard;drawHoverCard=function(){CMUI.prev=CMUI.last;CMUI.last=CMUI.q;CMUI.q=[];return _dh.apply(this,arguments)}}
function cmHit(x,y){let best=null,bd=1e9;for(const q of (CMUI.last||[]).concat(CMUI.prev||[])){const [mx,my]=rotPt(q.o,x,y,true),dx=mx-q.x,dy=my-(q.y-q.h*.5);
  if(Math.abs(dx)<Math.max(5,q.h*.35)&&Math.abs(dy)<Math.max(8,q.h*.6)){const d=dx*dx+dy*dy;if(d<bd){bd=d;best=q.m}}}return best}
// 受賞歴：名簿の mh＝[{k:役の字,d:日付,w:目標,s:艦}]（mk と同じ順）。記録を始める前の勲章は「記録なし」
function cmHist(m){const mk=(m.mk||'').split('').filter(Boolean),H=m.mh||[],off=Math.max(0,mk.length-H.length);
  return mk.map((k,i)=>Object.assign({k},i>=off?H[i-off]:{}))}
(function(){const st=document.createElement('style');st.textContent=`
#cmCard{position:fixed;z-index:44;display:none;min-width:280px;max-width:440px;background:rgba(10,16,24,.95);border:1.5px solid #c9a24a;border-radius:8px;padding:8px 12px 10px;color:#e8eef4;font-family:'BIZ UDPGothic',sans-serif;font-size:12px;line-height:1.5;box-shadow:0 4px 18px rgba(0,0,0,.5)}
#cmCard .x{position:absolute;right:6px;top:4px;cursor:pointer;color:#9fb3c6;font-size:16px;background:none;border:0}
#cmCard .t{font-size:15px;font-weight:700;color:#ffe9a8;padding-right:20px}
#cmCard .aw{margin-top:6px;border-top:1px solid #2b4560;padding-top:5px}
#cmCard .aw h4{margin:0 0 3px;font-size:13px;color:#ffd27a}
#cmCard .mr{display:flex;align-items:center;gap:8px;margin:2px 0}
#cmCard .mr svg{flex:0 0 auto}
#cmCard .mr small{color:#9fb3c6}
`;document.head.appendChild(st);const el=document.createElement('div');el.id='cmCard';document.body.appendChild(el)})();
function cmCardHTML(m){const L=crewLines(m),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  let h='<button class="x" id="cmCardX">×</button><div class="t">'+esc(L[0][0])+'</div>';
  for(const [s,c] of L.slice(1))h+='<div style="color:'+c+'">'+esc(String(s).replace('　▶ おすと受賞歴',''))+'</div>';
  const H=cmHist(m);h+='<div class="aw"><h4>受賞歴'+(H.length?'（'+H.length+'）':'')+'</h4>';
  if(!H.length)h+='<div style="color:#9fb3c6">まだ勲章はありません。</div>';
  H.forEach((q,i)=>{const r=CMK[q.k]||'mech';h+='<div class="mr">'+cmSvg(r,i,30)+'<div><b>'+CM_RN[r]+'の勲章</b>（'+CM_COL[Math.min(3,i)]+'）<br><small>'+(q.d?esc(q.d+'　'+(q.w||'')+(q.s?'　'+q.s:'')):'記録なし')+'</small></div></div>'});
  return h+'</div>'}
// 札は艦内の図の右上に出す（水兵をおすとカメラがその水兵を追うので、まん中をふさがない）
function cmCardOpen(m){const el=document.getElementById('cmCard');CMUI.card=m.id;el.innerHTML=cmCardHTML(m);el.style.display='block';
  const r=cv.getBoundingClientRect(),B=typeof roleBox==='function'&&roleBox()||{x:0,y:60,w:CW,h:CH},k=r.width/CW,w=el.offsetWidth,hh=el.offsetHeight;
  el.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+(B.x+B.w-10)*k-w))+'px';el.style.top=Math.max(6,Math.min(innerHeight-hh-6,r.top+(B.y+10)*k))+'px';
  document.getElementById('cmCardX').onclick=cmCardClose}
function cmCardClose(){CMUI.card=null;const el=document.getElementById('cmCard');if(el)el.style.display='none'}
// 開いている間は1秒ごとに書きなおす（健康・していることが変わるため）。戦いが終わる・画面が変わると閉じる
setInterval(()=>{if(CMUI.card==null)return;if(scr!=='battle'||!S||S.over){cmCardClose();return}const m=S.crew.find(q=>q.id===CMUI.card);if(!m){cmCardClose();return}
  const el=document.getElementById('cmCard');el.innerHTML=cmCardHTML(m);document.getElementById('cmCardX').onclick=cmCardClose},1000);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&CMUI.card!=null)cmCardClose()},true);
// 水兵をおす（艦内の図・名簿の名前）と今までどおりカメラがその水兵を追い、いっしょに札を出す。もう一度おす・追うのをやめると閉じる
{const _fs=folStart;folStart=function(m,B){const r=_fs.apply(this,arguments);try{if(m)cmCardOpen(m)}catch(e){console.warn(e)}return r}}
{const _ft=folStop;folStop=function(){const r=_ft.apply(this,arguments);cmCardClose();return r}}
// 士官を追うカメラの間（水兵を追えないとき）は、水兵に当たったクリックで札だけを出す
cv.addEventListener('click',e=>{if(scr!=='battle'||!S||S.over||bNoClick||(typeof RM!=='undefined'&&RM.open)||(typeof RMDOWN!=='undefined'&&RMDOWN))return;const [x,y]=bPos(e);
  if(CON.on&&y>CH-CON.bot-20)return;const m=(HOV.hid!=null&&S.crew.find(q=>q.id===HOV.hid))||cmHit(x,y);if(!m)return;
  e.stopImmediatePropagation();if(CMUI.card===m.id)cmCardClose();else cmCardOpen(m)},true);
