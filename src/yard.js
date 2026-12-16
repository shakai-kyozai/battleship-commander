// ===== 造船所：艦を手に入れる・強化する（名声ポイントで払う） =====
// 数値の表は rules_sim.js の DES.yard（最初の艦・値段・強化の段ごとのモジュールスペース）。計算も rules_sim.js（yardPrice・yardPlan・yardFresh）。
// 保存：fameLoad() で取った物の f.ships＝{型のキー:{lv:強化の段}}（持っている艦）と f.dsg＝{型のキー:設計}（艦ごとの設計）。
//       fameSave(f) で書くので、名声ポイントと同じ所（海軍ごと）に入る。別の localStorage のキーは作らない。
// 先生用：URL に ?all を付けると、全部の艦を最大の強化で使える（確かめ用。保存は変えない）。
const YARD_ALL=/[?&]all\b/.test(location.search);
// fameLoad が pts・total・lv しか返さない版のとき、ships・dsg を足す（海軍ごとの保存が入ると、この包みは使われなくなる）
(function(){const _fl=fameLoad;fameLoad=function(){const f=_fl.apply(this,arguments);
  if(f.ships===undefined||f.dsg===undefined){try{const r=JSON.parse(localStorage.getItem('bsc_fame')||'{}');if(f.ships===undefined&&r.ships)f.ships=r.ships;if(f.dsg===undefined&&r.dsg)f.dsg=r.dsg}catch(e){}}return f}})();
function yardGet(){const f=fameLoad();if(!f.ships)f.ships={};if(!f.ships[DES.yard.start])f.ships[DES.yard.start]={lv:0};if(!f.dsg)f.dsg={};return f}
const yardOwn=cls=>YARD_ALL||!!yardGet().ships[cls];
const yardLv=cls=>{if(YARD_ALL)return yardMax();const s=yardGet().ships[cls];return s?Math.max(0,Math.min(yardMax(),s.lv||0)):0};
const yardKinds=()=>Object.keys(DES.tpls);
// navyOff＝いまの海軍では使えない艦（src/navy.js が印をつける）は一覧に出さない
const yardOf=kd=>(DES.tpls[kd]||[]).filter(k=>DES.classes[k]&&!DES.classes[k].navyOff);
const yardList=()=>yardKinds().flatMap(yardOf);
// 手に入れる・強化する（できたら true）
function yardBuy(cls){const f=yardGet(),c=yardPrice(cls);if(f.ships[cls]||c>f.pts)return false;f.pts-=c;f.ships[cls]={lv:0};fameSave(f);return true}
function yardUp(cls){const f=yardGet(),s=f.ships[cls];if(!s)return false;const lv=Math.min(yardMax(),s.lv||0),c=yardUpCost(cls,lv);if(c===null||c>f.pts)return false;
  f.pts-=c;s.lv=lv+1;fameSave(f);
  if(DSG.cls===cls){DSG.lock=yardLock(cls,s.lv);DSG.lv=s.lv;undoS.length=0;if(scr==='design')changed();else{DSG._v=(DSG._v||0)+1;DA=analyze(DSG);dSave()}}return true}
// 艦ごとの設計：ほかの艦に切りかえるとき、いまの設計を f.dsg にしまう。もどったときはそれを出す
function yardStash(force){if(YARD_ALL||!DSG||!DSG.cls)return;const f=yardGet();if(!f.ships[DSG.cls]&&!force)return;const d=JSON.parse(JSON.stringify(DSG));delete d._v;delete d.lock;f.dsg[DSG.cls]=d;fameSave(f)}
const yardHit=D=>{const L=lockSet(D);return !!L&&D.units.some(u=>cellsOf(u).some(([c,r])=>L.has(c+','+r)))};
function yardDesign(cls){const lv=yardLv(cls),C=DES.classes[cls];let s=null;try{s=YARD_ALL?null:yardGet().dsg[cls]}catch(e){}
  if(s&&s.cls===cls&&s.hull&&s.units&&!s.units.some(u=>!DES.units[u.t])&&!(C.long&&s.hull[0].length!==C.hull[0].length)&&(C.hv||0)===(s.hv||0)){
    const D=JSON.parse(JSON.stringify(s));D.walls=D.walls||[];D.hatches=D.hatches||[];D.lock=yardLock(cls,lv);D.lv=lv;if(!yardHit(D))return D}
  return yardFresh(cls,lv)}
// いまの設計を、持っている艦・強化の段に合わせる（開いたとき・メニューにもどったとき・海軍を変えたときに呼ぶ）
// ★海軍ごとの保存（navy.js の fameLoad）ができる前に呼ぶと、古い所（'bsc_fame'）の「持っている艦」で決めてしまい、
//   買った艦・強化した艦の設計を最初の配置に書きかえてしまう（2026-12-16 の不具合）。navy.js を読むまでは何もしない（navy.js が読み終わりに呼ぶ）
function yardSync(){if(typeof navyKey!=='function')return;if(YARD_ALL){if(DSG.lock){delete DSG.lock;DSG._v=(DSG._v||0)+1;DA=analyze(DSG)}return}
  let ch=false;
  if(!yardOwn(DSG.cls)){yardStash(true);DSG=yardDesign(DES.yard.start);ch=true}
  else{const lv=yardLv(DSG.cls),L=yardLock(DSG.cls,lv);if(JSON.stringify(DSG.lock||[])!==JSON.stringify(L)||DSG.lv!==lv){const D0=JSON.parse(JSON.stringify(DSG));DSG.lock=L;DSG.lv=lv;if(yardHit(DSG)){const K=DSG.cls;DSG=D0;yardStash(true);DSG=yardDesign(K)}ch=true}}
  if(ch){undoS.length=0;sel=-1;hold=null;DSG._v=(DSG._v||0)+1;DA=analyze(DSG);dSave();if(scr==='design')changed()}}
// 出撃の画面（シングル・マルチ）の「乗る船」。画面は src/dsave.js の sailShipsHTML（設計した船と、ひな型の船を分けて出す）
function yardSailList(){const N=yardMax(),L=[['mine','設計した船',clsName(DSG.cls)+'・強化 '+yardLv(DSG.cls)+'/'+N+(DA.ready?'':'（まだ出撃できません）'),!DA.ready]];
  for(const k of yardList())if(yardOwn(k))L.push([k,clsName(k),'最初の配置・強化 '+yardLv(k)+'/'+N]);return L}
// えらぶ船のはじめの値：いつも「設計した船」。ひな型の船をえらんだことがあっても、そのあと設計を変えたら「設計した船」にもどす。
// 設計した船がまだ出撃できないときも、だまってひな型の船にはしない（出撃のボタンをおせなくして、理由を出す）
let SAIL_SIG='';
const dsgSig=D=>D?D.cls+'|'+(D.lv||0)+'|'+JSON.stringify([D.units,D.walls||[],D.hatches||[]]):'';
function yardPickMark(){SAIL_SIG=dsgSig(DSG)}
function yardPick(p){if(p&&p!=='mine'&&DES.classes[p]&&yardOwn(p)&&SAIL_SIG===dsgSig(DSG))return p;return 'mine'}
const yardSail=pick=>pick==='mine'?null:yardFresh(pick,yardLv(pick));

// ----- 画面 -----
(function(){const st=document.createElement('style');st.textContent=`
#yard{position:fixed;inset:0;z-index:31;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 35%,rgba(19,42,64,.96),rgba(4,9,14,.99) 75%);color:var(--tx)}
#yard h2{margin:0;font-size:26px;letter-spacing:.16em;color:#f4e6c8;text-shadow:0 2px 0 #000}
#yard .hd{display:flex;align-items:baseline;gap:22px;margin-bottom:8px}
#yard .pt{color:#ffd27a;font-size:18px}
#yard .sub0{color:var(--sub);font-size:13px}
#yard .bd{display:flex;gap:14px;align-items:stretch}
#yard .ls{width:430px;max-height:640px;overflow-y:auto;padding-right:4px}
#yard .kd{font-size:13px;color:#ffd27a;letter-spacing:.1em;margin:6px 0 3px;border-bottom:1px solid var(--ln)}
#yard .rw{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;padding:3px 9px;margin-bottom:2px;border:1px solid var(--ln);border-radius:4px;background:rgba(10,22,34,.85);color:var(--tx);cursor:pointer;font:inherit;font-size:13px;text-align:left}
#yard .rw:hover{border-color:var(--ln2);filter:brightness(1.15)}
#yard .rw.on{border-color:#ffd98a;box-shadow:0 0 0 1px #ffd98a inset;background:rgba(60,44,14,.9)}
#yard .rw .nm{width:112px;font-weight:700}
#yard .rw .tn{width:74px;color:var(--sub);text-align:right}
#yard .rw .stt{flex:1;text-align:right}
#yard .rw.own .stt{color:#9fe0b0}#yard .rw.no .stt{color:#ffd27a}#yard .rw.no .nm{color:#b9c6d2}
#yard .rw.cant .stt{color:#8fa0b0}
#yard .dt{width:800px;padding:12px 16px;border:1px solid var(--ln);border-radius:6px;background:linear-gradient(180deg,rgba(20,40,60,.92),rgba(10,22,34,.92));font-size:13px;line-height:1.55}
#yard .dt h3{margin:0;font-size:21px;letter-spacing:.1em;color:#f4e6c8}
#yard .dt .td{color:var(--sub);min-height:20px}
#yard canvas{display:block;margin:6px 0 2px;background:linear-gradient(180deg,#7fb0d6 0%,#cfe3ef 56%,#3d6f93 56%,#2a5374 100%);border-radius:4px}
#yard .lg{display:flex;gap:14px;font-size:12px;color:var(--sub);margin-bottom:6px;flex-wrap:wrap}
#yard .lg i{display:inline-block;width:12px;height:12px;margin-right:4px;vertical-align:-2px;border:1px solid rgba(0,0,0,.5)}
#yard table{border-collapse:collapse;width:100%;margin:4px 0 10px;font-size:13px}
#yard th,#yard td{border:1px solid var(--ln);padding:3px 8px;text-align:center}
#yard th{background:rgba(8,18,28,.8);color:var(--sub);font-weight:400}
#yard tr.now td{background:rgba(120,90,20,.45);color:#fff3d0;font-weight:700}
#yard tr.yet td{color:#8fa0b0}
#yard .act{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#yard .act button,#yard .bt button{font:inherit;font-size:15px;padding:8px 20px;border-radius:4px;border:1px solid var(--ln2);background:#13263a;color:var(--tx);cursor:pointer}
#yard .act button.gold{border-color:#ffd98a;background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;font-weight:700}
#yard .act button:disabled{background:#26384a;border-color:#3a5068;color:#7d90a3;cursor:default}
#yard .act .why{color:#ffb09a;font-size:13px}
#yard .bt{margin-top:10px;display:flex;gap:12px}
#title .menu{flex-wrap:wrap;justify-content:center;max-width:1340px}
#dyard{white-space:nowrap}`;document.head.appendChild(st);
  const d=document.createElement('div');d.id='yard';document.body.appendChild(d)})();
const YARD_COL=['#f2c14e','#f08a3c','#e0503c'];   // 強化1・2・3で開くマスの色
const YARD_IMG={};
function yardCanvas(cv,cls,lv){const C=DES.classes[cls],x=cv.getContext('2d'),W=cv.width,H=cv.height;x.clearRect(0,0,W,H);
  const HF=typeof HULLFULL!=='undefined'&&HULLFULL[cls];let c0=99,c1=-1,r1=DES.deck;
  C.hull.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]==='#'){c0=Math.min(c0,c);c1=Math.max(c1,c);r1=Math.max(r1,r)}});
  if(HF){c0=Math.min(c0,Math.floor(HF.c0));c1=Math.max(c1,Math.ceil(HF.c0+HF.fw/HF.cell)-1)}
  const rows=r1+1.6,k=Math.min((W-16)/(c1-c0+1),(H-8)/rows),ox=(W-(c1-c0+1)*k)/2-c0*k,oy=H*.56-(DES.deck+1)*k;   // 喫水線は甲板の1段下
  const N=yardMax(),at={};for(let l=0;l<N;l++)for(const q of yardLock(cls,l))at[q]=Math.max(at[q]||0,l+1);
  const cells=()=>{C.hull.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]==='#'){const a=at[c+','+r]||0,X=ox+c*k,Y=oy+r*k;
    x.fillStyle=a?YARD_COL[Math.min(a,YARD_COL.length)-1]:'#e6ecf0';x.globalAlpha=a>lv?.82:a?.5:.62;x.fillRect(X+.5,Y+.5,k-1,k-1);x.globalAlpha=1;
    if(a>lv){x.strokeStyle='rgba(20,20,20,.55)';x.lineWidth=1;x.beginPath();x.moveTo(X+1,Y+k-1);x.lineTo(X+k-1,Y+1);x.stroke()}
    x.strokeStyle='rgba(30,45,60,.55)';x.lineWidth=1;x.strokeRect(X+.5,Y+.5,k-1,k-1)}})};
  if(HF){let im=YARD_IMG[cls];if(!im){im=YARD_IMG[cls]=new Image();im.src=HF.img}const sc=k/HF.cell,put=()=>{x.clearRect(0,0,W,H);x.drawImage(im,ox+HF.c0*k,oy+DES.deck*k-HF.deckPx*sc,HF.fw*sc,HF.fh*sc);cells()};
    if(im.complete&&im.naturalWidth)put();else{cells();im.addEventListener('load',()=>{if(cv.isConnected&&cv.dataset.cls===cls)put()},{once:true})}}
  else cells()}
// 段ごとの表（最初の配置での数）
function yardRows(cls){const N=yardMax(),P=yardPlan(cls),R=[];for(let l=0;l<=N;l++){const D=yardFresh(cls,l),A=analyze(D);R.push({l,open:P.open[l],cells:P.cells,tur:A.cnt.turret||0,eng:A.cnt.engine||0,aa:A.cnt.aa||0,torp:A.cnt.torp||0,crew:A.crew,spd:A.spd,W:A.W})}return R}
let YARD_SEL=null;
function showYard(focus,back){const el=$('yard');if(!el)return;const N=yardMax();
  if(focus&&yardList().includes(focus))YARD_SEL=focus;if(!YARD_SEL||!yardList().includes(YARD_SEL))YARD_SEL=DSG&&yardList().includes(DSG.cls)?DSG.cls:yardList()[0];
  const KN={dd:'駆逐艦',cr:'巡洋艦',bb:'戦艦'};
  const draw=()=>{const f=yardGet(),k=YARD_SEL,C=DES.classes[k],own=yardOwn(k),lv=yardLv(k),price=yardPrice(k),R=yardRows(k),isDD=kindOf(k)==='dd';
    const row=q=>{const o=yardOwn(q),p=yardPrice(q),l=yardLv(q);return`<button class="rw ${o?'own':p<=f.pts?'no':'no cant'}${q===k?' on':''}" data-k="${q}"><span class="nm">${clsName(q)}</span><span class="tn">${yardW(q).toLocaleString()} t</span><span class="stt">${o?(q===DES.yard.start&&!YARD_ALL?'最初の艦・':'')+'強化 '+l+'/'+N:p+'点で手に入る'}</span></button>`};
    const upC=own?yardUpCost(k,lv):null;
    let act='';
    if(!own)act=`<button class="gold" id="ydBuy"${price>f.pts?' disabled':''}>この艦を手に入れる（${price}点）</button>${price>f.pts?`<span class="why">名声ポイントが あと${price-f.pts}点 足りません。</span>`:''}`;
    else act=(upC===null?`<button disabled>最大まで強化しました</button>`:`<button class="gold" id="ydUp"${upC>f.pts?' disabled':''}>強化する（${upC}点）：使えるマス ${R[lv].open} → ${R[lv+1].open}</button>${upC>f.pts?`<span class="why">あと${upC-f.pts}点 足りません。</span>`:''}`)+`<button id="ydDsg">この艦を設計する</button>`;
    el.innerHTML=`<div class="hd"><h2>造船所</h2><span class="pt">名声ポイント ${f.pts}点</span><span class="sub0">${YARD_ALL?'先生用（?all）：全部の艦を最大の強化で使えます。':'名声ポイントで新しい艦を手に入れ、強化してモジュールスペース（ユニットを置けるマス）を広げます。排水量の大きい艦ほど高くなります。'}</span></div>
     <div class="bd"><div class="ls">${yardKinds().map(kd=>`<div class="kd">${KN[kd]||kd}</div>`+yardOf(kd).sort((a,b)=>yardPrice(a)-yardPrice(b)||yardW(a)-yardW(b)).map(row).join('')).join('')}</div>
     <div class="dt"><h3>${clsName(k)}　<small style="font-size:14px;color:var(--sub);letter-spacing:0">排水量 ${yardW(k).toLocaleString()} t（最大まで強化したときの最初の配置）</small></h3><div class="td">${C.td||''}</div>
      <canvas id="ydCv" width="768" height="190" data-cls="${k}"></canvas>
      <div class="lg"><span><i style="background:#e6ecf0"></i>使えるマス</span>${YARD_COL.slice(0,N).map((c,i)=>`<span><i style="background:${c}"></i>強化${i+1}で開くマス${i<lv?'（開いた）':''}</span>`).join('')}<span>ななめの線＝まだ使えないマス</span></div>
      <table><tr><th>強化の段</th><th>使えるマス</th><th>主砲塔</th>${isDD?'<th>魚雷発射管</th>':''}<th>対空砲座</th><th>機関室</th><th>速力</th><th>乗員</th><th>強化の値段</th></tr>
      ${R.map(r=>`<tr class="${own&&r.l===lv?'now':r.l>lv||!own?'yet':''}"><td>${r.l===0?'はじめ':r.l===N?'強化'+r.l+'（最大）':'強化'+r.l}${own&&r.l===lv?'　← いま':''}</td><td>${r.open} / ${r.cells}</td><td>${r.tur}</td>${isDD?`<td>${r.torp}</td>`:''}<td>${r.aa}</td><td>${r.eng}</td><td>${r.spd.toFixed(0)}ノット</td><td>${r.crew}人</td><td>${r.l===0?'−':yardUpCost(k,r.l-1)+'点'}</td></tr>`).join('')}</table>
      <div class="sub0" style="margin-bottom:8px">表の数は「最初の配置」のものです。開いたマスには、設計の画面で好きなユニットを置けます。強化しても、置いてあるユニットはそのまま残ります。</div>
      <div class="act">${act}</div></div></div>
     <div class="bt"><button id="ydFame">乗員を鍛える</button><button id="ydSkill">役の腕前</button><button id="ydBack">もどる</button></div>`;
    const cv=$('ydCv');yardCanvas(cv,k,own?lv:-1);
    el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const sc=el.querySelector('.ls').scrollTop;YARD_SEL=b.dataset.k;draw();el.querySelector('.ls').scrollTop=sc});
    if($('ydBuy'))$('ydBuy').onclick=()=>{if(yardBuy(k))draw()};
    if($('ydUp'))$('ydUp').onclick=()=>{if(yardUp(k))draw()};
    if($('ydDsg'))$('ydDsg').onclick=()=>{el.style.display='none';const t=$('title');if(t)t.style.display='none';if(scr!=='design')toDesign();pickTpl(k)};
    $('ydFame').onclick=()=>{el.style.display='none';showFame(()=>showYard(null,back))};
    $('ydSkill').onclick=()=>{el.style.display='none';showSkill(()=>showYard(null,back))};
    $('ydBack').onclick=()=>{el.style.display='none';if(back)back()}};
  draw();el.style.display='flex'}

// ----- 設計の画面とのつなぎ -----
// 艦の型をえらぶ：持っていない艦は造船所を開く。持っている艦は、しまってあった設計（なければその段の最初の配置）を出す
pickTpl=function(k){if(k===DSG.cls)return;if(!yardOwn(k)){markCls();showYard(k);return}push();yardStash();DSG=yardDesign(k);sel=-1;hold=null;changed();drawMid();const C=DES.classes[k];
  dSay(clsName(k)+'（強化 '+yardLv(k)+'/'+yardMax()+'）にしました。'+(C.td||'')+'（「1つもどす」で元にもどせます）')};
document.querySelectorAll('#dtop [data-cls]').forEach(b=>b.onclick=()=>{const kd=b.dataset.cls;if(kd===kindOf(DSG.cls))return;const L=yardOf(kd);if(!L.length)return;pickTpl(L.find(yardOwn)||L.slice().sort((a,b)=>yardPrice(a)-yardPrice(b))[0])});
$('dreset').onclick=()=>{push();DSG=yardFresh(DSG.cls,yardLv(DSG.cls));sel=-1;hold=null;changed();drawMid();dSay('最初の船にもどしました')};
// 型の一覧：持っていない艦に印。上のバーに「造船所」のボタン（いまの強化の段）
(function(){const m=$('m_hull');if(m&&!YARD_ALL)m.style.display='none';
  const b=document.createElement('button');b.className='tab';b.id='dyard';b.title='名声ポイントで艦を手に入れる・強化する';const t=$('dtpl');if(t&&t.parentNode)t.parentNode.insertBefore(b,t.nextSibling);
  b.onclick=()=>showYard(DSG.cls)})();
const _mcY=markCls;markCls=function(){_mcY();const s=$('dtplSel');if(s)for(const o of s.options){const t=(DES.classes[o.value].tn||o.value)+(yardOwn(o.value)?'':'（まだ持っていない）');if(o.textContent!==t)o.textContent=t}
  document.querySelectorAll('#dtpl [data-tpl]').forEach(b=>{const t=(DES.classes[b.dataset.tpl].tn||b.dataset.tpl)+(yardOwn(b.dataset.tpl)?'':'（未）');if(b.textContent!==t)b.textContent=t});
  const b=$('dyard');if(b){const t='造船所（強化 '+yardLv(DSG.cls)+'/'+yardMax()+'）';if(b.textContent!==t)b.textContent=t}};
// まだ使えないマス：暗くして、ななめの線
const _ddY=dDraw;dDraw=function(){_ddY();const L=DSG.lock;if(!L||!L.length)return;g.save();
  for(const q of L){const [c,r]=q.split(',').map(Number),X=cx(c),Y=cy(r);g.fillStyle='rgba(22,34,48,.78)';g.fillRect(X,Y,CELL,CELL);
    g.save();g.beginPath();g.rect(X,Y,CELL,CELL);g.clip();g.strokeStyle='rgba(242,193,78,.5)';g.lineWidth=2;g.beginPath();for(let d=-CELL;d<CELL;d+=CELL/3){g.moveTo(X+d,Y+CELL);g.lineTo(X+d+CELL,Y)}g.stroke();g.restore();
    g.strokeStyle='rgba(242,193,78,.55)';g.lineWidth=1;g.strokeRect(X+.5,Y+.5,CELL-1,CELL-1)}
  g.restore()};
const _tdY=toDesign;toDesign=function(){yardSync();_tdY()};
// メニューに「造船所」、結果の画面にも
const _smY=showMenu;showMenu=function(page){if(!page)yardSync();_smY(page);if(page)return;const mn=document.querySelector('#title .menu');if(!mn||$('mYard'))return;const f=yardGet(),n=yardList().filter(yardOwn).length;
  mn.insertAdjacentHTML('beforeend',`<button class="mb" id="mYard"><small>持っている艦 ${n}/${yardList().length}</small><b>造船所</b>名声ポイントで新しい艦を手に入れ、強化してユニットを置けるマスを広げます。</button>`);
  if(mn.children.length>4)for(const b of mn.children){b.style.width=mn.children.length>5?'240px':'250px';b.style.minHeight='118px'}
  $('mYard').onclick=()=>showYard(null,()=>showMenu())};
const _soY=showOver;showOver=function(){_soY();const b=$('ovFame');if(b&&!$('ovYard')){b.insertAdjacentHTML('afterend',' <button class="b" id="ovYard">造船所</button>');$('ovYard').onclick=()=>showYard()}};
yardSync();if(scr==='design')changed();
if(!/notitle/.test(location.search)){const t=$('title');if(t&&t.style.display!=='none'&&document.querySelector('#title .menu')&&!$('mYard'))showMenu()}
