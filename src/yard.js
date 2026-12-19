// ===== 造船所：研究のツリー（先生 2026-12-18。経験で艦を研究する・名声ポイントで艦を改装する） =====
// 数値の表は rules_sim.js の DES.yard（tree＝海軍ごとのツリー・xp＝段ごとの研究の経験・mod＝改装・space＝排水量の増加で使えるマス）。計算も rules_sim.js（treeXp・modCost・modK・xpOf・yardPlan・yardFresh）。
// 保存：fameLoad() で取った物の f.ships＝{型のキー:{lv:排水量の増加の段, mod:{eng,arm,fcs,sp}}}（持っている艦）・f.dsg＝{型のキー:設計}（艦ごとの設計）・
//       f.xp＝{型のキー:その艦の経験}・f.fxp＝自由経験。今までに名声で買った艦は、そのまま持っている（先生の決定）。
//       fameSave(f) で書くので、名声ポイントと同じ所（海軍ごと）に入る。別の localStorage のキーは作らない。
// 先生用：URL に ?all を付けると、全部の艦を最大の強化で使える（確かめ用。保存は変えない）。
const YARD_ALL=/[?&]all\b/.test(location.search);
// fameLoad が pts・total・lv しか返さない版のとき、ships・dsg を足す（海軍ごとの保存が入ると、この包みは使われなくなる）
(function(){const _fl=fameLoad;fameLoad=function(){const f=_fl.apply(this,arguments);
  if(f.ships===undefined||f.dsg===undefined){try{const r=JSON.parse(localStorage.getItem('bsc_fame')||'{}');if(f.ships===undefined&&r.ships)f.ships=r.ships;if(f.dsg===undefined&&r.dsg)f.dsg=r.dsg}catch(e){}}return f}})();
const yardNv=()=>typeof navyKey==='function'?navyKey():DATA.navy.def;
const yardStart=()=>(treeOf(yardNv())||{}).start||DES.yard.start;
function yardGet(){const f=fameLoad();if(!f.ships)f.ships={};const st=yardStart();if(!f.ships[st])f.ships[st]={lv:0};if(!f.dsg)f.dsg={};if(!f.xp)f.xp={};f.fxp=f.fxp||0;return f}
// 外した艦（DES.tpls にない艦）は持っていても使えない（tplOn）
const yardOwn=cls=>tplOn(cls)&&!(DES.classes[cls]&&DES.classes[cls].navyOff)&&(YARD_ALL||!!yardGet().ships[cls]);
const yardLv=cls=>{if(YARD_ALL)return yardMax();const s=yardGet().ships[cls];return s?Math.max(0,Math.min(yardMax(),s.lv||0)):0};
const yardKinds=()=>Object.keys(DES.tpls);
// navyOff＝いまの海軍では使えない艦（src/navy.js が印をつける）は一覧に出さない
const yardOf=kd=>(DES.tpls[kd]||[]).filter(k=>DES.classes[k]&&!DES.classes[k].navyOff);
const yardList=()=>yardKinds().flatMap(yardOf);
// 手に入れる・強化する（できたら true）
// 研究：ツリーで矢印の元の艦を持っていれば、その艦の経験（足りない分は自由経験）で研究する。いちばん経験の多い元の艦から使う
function yardResInfo(cls){const nv=yardNv(),f=yardGet(),from=treeFrom(cls,nv),own=from.filter(q=>f.ships[q]),cost=treeXp(cls,nv);
  const best=own.slice().sort((a,b)=>(f.xp[b]||0)-(f.xp[a]||0))[0]||null,have=best?(f.xp[best]||0)+f.fxp:0;
  return{cost,from,own,best,bx:best?f.xp[best]||0:0,fx:f.fxp,have,ok:!f.ships[cls]&&!!best&&have>=cost&&treeHas(cls,nv)}}
function yardBuy(cls){const R=yardResInfo(cls);if(!R.ok)return false;const f=yardGet();const a=Math.min(R.cost,R.bx);f.xp[R.best]=R.bx-a;f.fxp=Math.max(0,f.fxp-(R.cost-a));f.ships[cls]={lv:0};fameSave(f);return true}
// 艦の改装の段（?all のときは全部いちばん上）
function modOf(cls){if(YARD_ALL){const o={};for(const it of DES.yard.mod.items)if(it.max)o[it.k]=it.max;o.sp=1;return o}const s=yardGet().ships[cls];return Object.assign({},s&&s.mod||{})}
function modSet(cls){if(DSG&&DSG.cls===cls){DSG.mod=modOf(cls);dSave()}}
// 改装（機関・装甲・射撃指揮装置・海軍の特別な改装）。排水量の増加は yardUp
function yardMod(cls,k){if(k==='disp')return yardUp(cls);const f=yardGet(),s=f.ships[cls];if(!s)return false;s.mod=s.mod||{};const L=s.mod[k]||0,c=modCost(cls,k,L,yardNv());if(c===null||c>f.pts)return false;
  f.pts-=c;s.mod[k]=L+1;fameSave(f);modSet(cls);return true}
function yardUp(cls){const f=yardGet(),s=f.ships[cls];if(!s)return false;const lv=Math.min(yardMax(),s.lv||0),c=modCost(cls,'disp',lv,yardNv());if(c===null||c>f.pts)return false;
  f.pts-=c;s.lv=lv+1;fameSave(f);
  if(DSG.cls===cls){DSG.lock=yardLock(cls,s.lv);DSG.lv=s.lv;undoS.length=0;if(scr==='design')changed();else{DSG._v=(DSG._v||0)+1;DA=analyze(DSG);dSave()}}return true}
// 艦ごとの設計：ほかの艦に切りかえるとき、いまの設計を f.dsg にしまう。もどったときはそれを出す
function yardStash(force){if(YARD_ALL||!DSG||!DSG.cls)return;const f=yardGet();if(!f.ships[DSG.cls]&&!force)return;const d=JSON.parse(JSON.stringify(DSG));delete d._v;delete d.lock;f.dsg[DSG.cls]=d;fameSave(f)}
const yardHit=D=>{const L=lockSet(D);return !!L&&D.units.some(u=>cellsOf(u).some(([c,r])=>L.has(c+','+r)))};
function yardDesign(cls){const lv=yardLv(cls),C=DES.classes[cls];let s=null;try{s=YARD_ALL?null:yardGet().dsg[cls]}catch(e){}
  if(s&&s.cls===cls&&s.hull&&s.units&&!s.units.some(u=>!DES.units[u.t])&&!(C.long&&s.hull[0].length!==C.hull[0].length)&&(C.hv||0)===(s.hv||0)){
    const D=JSON.parse(JSON.stringify(s));D.walls=D.walls||[];D.hatches=D.hatches||[];hullTrim(D);D.lock=yardLock(cls,lv);D.lv=lv;D.mod=modOf(cls);if(!yardHit(D))return D}
  const D=yardFresh(cls,lv);D.mod=modOf(cls);return D}
// いまの設計を、持っている艦・強化の段に合わせる（開いたとき・メニューにもどったとき・海軍を変えたときに呼ぶ）
// ★海軍ごとの保存（navy.js の fameLoad）ができる前に呼ぶと、古い所（'bsc_fame'）の「持っている艦」で決めてしまい、
//   買った艦・強化した艦の設計を最初の配置に書きかえてしまう（2026-12-16 の不具合）。navy.js を読むまでは何もしない（navy.js が読み終わりに呼ぶ）
function yardSync(){if(typeof navyKey!=='function')return;if(YARD_ALL){if(DSG.lock){delete DSG.lock;DSG._v=(DSG._v||0)+1;DA=analyze(DSG)}return}
  let ch=false;
  if(!yardOwn(DSG.cls)){yardStash(true);DSG=yardDesign(yardStart());ch=true}
  else{const lv=yardLv(DSG.cls),L=yardLock(DSG.cls,lv);if(JSON.stringify(DSG.lock||[])!==JSON.stringify(L)||DSG.lv!==lv){const D0=JSON.parse(JSON.stringify(DSG));DSG.lock=L;DSG.lv=lv;if(yardHit(DSG)){const K=DSG.cls;DSG=D0;yardStash(true);DSG=yardDesign(K)}ch=true}}
  if(JSON.stringify(DSG.mod||{})!==JSON.stringify(modOf(DSG.cls))){DSG.mod=modOf(DSG.cls);if(!ch)dSave()}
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
const yardSail=pick=>{if(pick==='mine')return null;const D=yardFresh(pick,yardLv(pick));D.mod=modOf(pick);return D};

// ----- 画面 -----
(function(){const st=document.createElement('style');st.textContent=`
#yard{position:fixed;inset:0;z-index:31;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 35%,rgba(19,42,64,.96),rgba(4,9,14,.99) 75%);color:var(--tx)}
#yard h2{margin:0;font-size:26px;letter-spacing:.16em;color:#f4e6c8;text-shadow:0 2px 0 #000}
#yard .hd{display:flex;align-items:center;gap:22px;margin-bottom:8px}#yard .hd .uic{width:22px;height:22px}#yard .yq{font:inherit;background:none;border:1px solid #4a6680;border-radius:50%;width:32px;height:32px;color:#c9d6e2;cursor:help;display:flex;align-items:center;justify-content:center}
#yard .prm .pn .uic{width:20px;height:20px;color:#9fc3e6}#yard .md .uic{width:18px;height:18px}#yard .tn small .uic{width:13px;height:13px;position:static}#yard .tn small{display:flex;align-items:center;gap:3px}#yard .rs .uic,#yard .act .uic{width:18px;height:18px}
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
#yard .dt0{width:800px;padding:12px 16px;border:1px solid var(--ln);border-radius:6px;background:linear-gradient(180deg,rgba(20,40,60,.92),rgba(10,22,34,.92));font-size:13px;line-height:1.55}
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
#yard .nvn{font-size:15px;padding:2px 10px;border:1px solid;border-radius:3px;color:#f4e6c8}
#yard .xp{color:#9fd8ff;font-size:18px}
#yard .tw{position:relative;margin:8px 0 4px}
#yard .tw svg{position:absolute;left:0;top:0;pointer-events:none}
#yard .lane{position:absolute;left:0;right:0;border-radius:4px}
#yard .lane span{position:absolute;left:6px;font-size:13px!important;top:50%;transform:translateY(-50%);font-size:14px;color:var(--sub);letter-spacing:.1em}
#yard .lane.l0{background:rgba(70,120,160,.14)}#yard .lane.l1{background:rgba(160,140,90,.13)}#yard .lane.l2{background:rgba(160,80,80,.13)}
#yard .tn{position:absolute;width:148px;height:94px;box-sizing:border-box;padding:4px 7px;border:2px solid #3a5068;border-radius:5px;background:#101d2b;color:var(--tx);cursor:pointer;font:inherit;text-align:left;display:flex;flex-direction:column;justify-content:center}
#yard .tn b{font-size:15px}#yard .tn small{font-size:11.5px;color:var(--sub);margin-top:2px}
#yard .tn .ts{display:block;width:134px;height:33px;object-fit:contain;margin:1px 0 0;pointer-events:none;filter:brightness(1.35) contrast(1.1)}#yard .tn.lock .ts,#yard .tn.need .ts{filter:grayscale(.7) brightness(.75)}
#yard .prm{display:grid;grid-template-columns:repeat(6,1fr);gap:4px 8px;margin:4px 0 2px}#yard .prm div{font-size:11.5px;color:var(--sub)}#yard .prm b{display:block;font-size:13px;color:var(--tx)}#yard .prm i{display:block;height:5px;background:#24384d;border-radius:3px;margin-top:2px}#yard .prm u{display:block;height:100%;background:#ffd27a;border-radius:3px}
#yard .tn .tr{position:absolute;right:6px;top:3px;font-size:12px;color:#8fa0b0}
#yard .tn.own{border-color:#6fcf8a;background:#12301f}#yard .tn.own small{color:#bfe8c8}
#yard .tn.can{border-color:#ffd27a;background:#33280f}#yard .tn.can small{color:#ffd27a}
#yard .tn.need small{color:#d9c08a}#yard .tn.lock{opacity:.62}
#yard .tn.on{box-shadow:0 0 0 3px #fff3c4;z-index:2}
#yard .tn:hover{filter:brightness(1.18)}
#yard .ex{font-size:13px;color:var(--sub);margin:2px 0 4px}
#yard .chip{font:inherit;font-size:13px;margin-left:6px;padding:2px 10px;border-radius:4px;border:1px solid #6fcf8a;background:#12301f;color:var(--tx);cursor:pointer}#yard .chip.on{box-shadow:0 0 0 2px #fff3c4}
#yard .dt{display:flex;gap:16px;width:1240px;box-sizing:border-box}
#yard .dl{width:580px;flex:none}#yard .dr{flex:1;min-width:0}
#yard .dt h3 small{font-size:14px;color:var(--sub);letter-spacing:0}
#yard .sts{font-size:13px;color:#cfe0ee}
#yard table.md{margin:0 0 6px}#yard table.md td{text-align:left;vertical-align:middle;padding:3px 7px}
#yard table.md .dd{font-size:11.5px;color:var(--sub)}#yard table.md .pp{color:#ffd27a;letter-spacing:2px;white-space:nowrap}#yard table.md .ef{font-size:12px}
#yard .gd{font-size:11px;margin-left:6px;padding:0 5px;border-radius:3px;background:#6b4c10;color:#ffe2a0}
#yard .mb2{font:inherit;font-size:13px;padding:4px 10px;border-radius:4px;border:1px solid #ffd98a;background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;font-weight:700;cursor:pointer;white-space:nowrap}
#yard .mb2:disabled{background:#26384a;border-color:#3a5068;color:#7d90a3;cursor:default;font-weight:400}
#yard .mx{font-size:12px;color:#9fe0b0}
#yard .rs{font-size:14px;margin:8px 0}
#yard .why{color:#ffb09a;font-size:13px;margin:6px 0}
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
// 艦の数（最初の配置・最大の排水量）
const _YST={};
function yardStat(cls){if(_YST[cls])return _YST[cls];const D=fresh(cls),A=analyze(D),c={},g={};D.units.forEach(u=>{c[u.t]=(c[u.t]||0)+1;if(u.t==='turret'){const y=utype(u,cls);g[y.id]=(g[y.id]||0)+1}});
  const gun=Object.keys(g).length>2?['主砲'+(c.turret||0)+'基（'+Object.keys(g).length+'種類）']:Object.entries(g).map(([i,n])=>DES.gunTypes[i].n+' ×'+n);
  return _YST[cls]={t:yardW(cls),spd:A.spd,crew:A.crew,gun,tur:c.turret||0,aa:c.aa||0,torp:c.torp||0,eng:c.engine||0}}
// 艦の性能の目盛り（先生 2026-12-19「簡単な解説とパラメーター」）：今のひな型の中でいちばん大きい値を満点にした棒
function yardParams(k){const st=yardStat(k),L=Object.values(DES.tpls).flat().filter(q=>DES.classes[q]),mx=f=>Math.max(1,...L.map(q=>f(yardStat(q))));
  const P=[['u_weight','大きさ',st.t.toLocaleString()+' t',st.t/mx(s=>s.t)],['u_speed','速力',Math.round(st.spd)+' ノット',st.spd/mx(s=>s.spd)],['r_gun','主砲',st.tur+' 基',st.tur/mx(s=>s.tur)],['g_aa','対空',st.aa+' 基',st.aa/mx(s=>s.aa)],['g_torp','魚雷',st.torp?st.torp+' 基':'なし',st.torp/mx(s=>s.torp)],['u_crew','乗員',st.crew+' 人',st.crew/mx(s=>s.crew)]];
  return`<div class="prm">${P.map(([ic,n,v,r])=>`<div data-tip="${n}"><span class="pn">${uiIc(ic)}</span><b>${v}</b><i><u style="width:${Math.round(Math.max(0,Math.min(1,r))*100)}%"></u></i></div>`).join('')}</div>`}
// 改装の項目のアイコン（先生 2026-12-19「文字を減らす」）
const MDIC={eng:'e_chief',arm:'md_armor',fcs:'g_rng',disp:'md_disp',sp:'md_sp'};
// 研究ツリーの札の艦の絵（先生 2026-12-19）：照準器の敵艦の絵（3D 模型を真横から写した SHIPART の4番め）を使う
const yardSide=q=>{const A=typeof SHIPART!=='undefined'&&SHIPART[q];return A&&A[4]?`<img class="ts" alt="" src="${A[4]}">`:''};
const ROMAN=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ'];
let YARD_SEL=null;
function showYard(focus,back){const el=$('yard');if(!el)return;const N=yardMax();
  const nv=yardNv(),T=treeOf(nv),inTree=T.nodes.map(n=>n[0]);
  const extra=()=>yardList().filter(q=>!inTree.includes(q)&&yardOwn(q));
  const all=()=>inTree.concat(extra());
  if(focus&&all().includes(focus))YARD_SEL=focus;if(!YARD_SEL||!all().includes(YARD_SEL))YARD_SEL=DSG&&all().includes(DSG.cls)?DSG.cls:T.start;
  const CW=168,RH=106,NW=148,NH=94,LX=96;
  const draw=()=>{const f=yardGet(),k=YARD_SEL,C=DES.classes[k],own=yardOwn(k),lv=yardLv(k),st=yardStat(k),nm=navyOf(nv);
    const cols=Math.max(...T.nodes.map(n=>n[1]))+1,TW=LX+cols*CW,TH=3*RH;
    const pos={};for(const [q,c,r] of T.nodes)pos[q]={x:LX+c*CW,y:r*RH+(RH-NH)/2};
    // 矢印
    let svg='';for(const [a,b] of T.edges){const A=pos[a],B=pos[b];if(!A||!B)continue;const on=yardOwn(a);const col=on?'#ffd27a':'#5b6f84';let d;
      if(Math.abs(A.y-B.y)<1)d=`M${A.x+NW} ${A.y+NH/2}H${B.x-2}`;else if(B.x>A.x+NW){const xm=B.x-12;d=`M${A.x+NW} ${A.y+NH/2}H${xm}V${B.y+NH/2}H${B.x-2}`}else d=`M${A.x+NW/2} ${A.y+NH}V${B.y-2}`;
      svg+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="2" marker-end="url(#ydAr${on?1:0})"/>`}
    const node=q=>{const P=pos[q],o=yardOwn(q),R=o?null:yardResInfo(q),t=tierOf(q),cls=o?'own':R.ok?'can':R.best?'need':'lock';
      const L2=o?uiIc('g_sx')+' '+(f.xp[q]||0).toLocaleString()+'　'+uiIc('g_mod')+' '+(yardLv(q)+Object.values(modOf(q)).reduce((a,v)=>a+v,0)):uiIc(R.best?'g_res':'u_lock')+' '+R.cost.toLocaleString();
      return`<button class="tn ${cls}${q===k?' on':''}" data-k="${q}" style="left:${P.x}px;top:${P.y}px"><span class="tr">${ROMAN[t]}</span><b>${DES.classes[q].tn||clsName(q)}</b>${yardSide(q)}<small>${L2}</small></button>`};
    // 詳しい所：研究 or 改装
    let act='';
    if(!own){const R=yardResInfo(k);
      if(!treeHas(k,nv))act=`<div class="why">${uiIc('u_lock')} ${nm.short||nm.n}のツリーにはありません</div>`;
      else if(!R.best)act=`<div class="why" data-tip="矢印の元の艦で戦って経験をためると、この艦を研究できます。">${uiIc('u_lock')} 先に ${R.from.map(clsName).join(' か ')}</div>`;
      else act=`<div class="rs" data-tip="研究に要る経験 ${R.cost.toLocaleString()}\n${clsName(R.best)}の経験＋自由経験">${uiIc('g_res')} <b>${R.cost.toLocaleString()}</b>　＝　${uiIc('g_sx')} ${R.bx.toLocaleString()}　＋　${uiIc('g_fx')} ${R.fx.toLocaleString()}</div>
        <div class="act"><button class="gold" id="ydBuy"${R.ok?'':' disabled'}>${uiIc('g_res')} 研究する</button>${R.ok?'':`<span class="why" data-tip="${clsName(R.best)}で戦うとたまります。">あと ${(R.cost-R.have).toLocaleString()}</span>`}</div>`}
    else{const M=DES.yard.mod,m=modOf(k),P=yardPlan(k),good=M.good[nv]||[];
      const row=(key,name,d,L,mx,eff)=>{const c=YARD_ALL?null:key==='disp'?modCost(k,'disp',lv,nv):modCost(k,key,L,nv);
        return`<tr><td data-tip="${name}\n${d}"><b>${uiIc(MDIC[key]||'g_mod')} ${name.replace(/（.*）$/,'')}</b>${good.includes(key)?'<span class="gd">得意</span>':''}</td><td class="pp">${'■'.repeat(L)}${'□'.repeat(Math.max(0,mx-L))}</td><td class="ef">${eff}</td>
          <td>${L>=mx?'<span class="mx">MAX</span>':c===null?'':`<button class="mb2" data-md="${key}"${c>f.pts?' disabled':''} data-tip="改装する（名声ポイント ${c}点）">${uiIc('g_fame')} ${c}</button>`}</td></tr>`};
      let rows='';for(const it of M.items){if(it.k==='disp'){rows+=row('disp',it.n,it.d,lv,N,'▦ '+P.open[lv]+'/'+P.cells+(lv<N?' → '+P.open[lv+1]:''));continue}
        const L=m[it.k]||0,fx=Object.entries(it.fx).map(([q,v])=>{const n=(DATA.skill.fxN[q]||{}).n||{armor:'装甲の厚さ',hullDmg:'被弾の被害',turn:'舵の効き',disp:'弾のちらばり'}[q]||q;const pc=Math.round((v-1)*100);return n+' '+(pc>0?'＋':'−')+Math.abs(pc)+'%'}).join('・');
        rows+=row(it.k,it.n,it.d,L,it.max,fx)}
      const sp=M.sp[nv];if(sp){const ok=tierOf(k)>=M.spTier;rows+=ok?row('sp',sp.n,'海軍の特別な改装（'+(nm.short||'')+'）',m.sp||0,1,sp.d):`<tr><td data-tip="海軍の特別な改装（段${ROMAN[M.spTier]}より上の艦だけ）"><b>${uiIc('md_sp')} ${sp.n}</b></td><td></td><td class="ef">${uiIc('u_lock')} ${ROMAN[M.spTier]}〜</td><td></td></tr>`}
      act=`<table class="md">${rows}</table><div class="act"><button id="ydDsg" data-tip="この艦を設計する">${uiIc('m_build')} 設計する</button></div>`}
    const ex=extra();
    el.innerHTML=`<div class="hd"><h2>造船所</h2><span class="nvn" style="border-color:${nm.col2||'#888'}">${nm.n}</span><span class="pt" data-tip="名声ポイント\n名声ポイントでは、持っている艦を改装します。">${uiIc('g_fame')} ${f.pts}</span><span class="xp" data-tip="自由経験：どの艦の研究にも使える">${uiIc('g_fx')} ${f.fxp.toLocaleString()}</span><button class="yq" data-tip="艦で戦うと、その艦に経験がたまります。経験を使って、矢印の先の艦を研究します（自由経験は、どの艦の研究にも使えます）。名声ポイントでは、持っている艦を改装します。">${uiIc('g_help')}</button></div>
     ${YARD_ALL?'<div class="sub0">先生用（?all）：全部の艦を最大の強化と改装で使えます。</div>':''}
     <div class="tw" style="width:${TW}px;height:${TH}px">${['駆逐艦','巡洋艦','戦艦'].map((n,i)=>`<div class="lane l${i}" style="top:${i*RH}px;height:${RH-4}px"><span>${n}</span></div>`).join('')}
      <svg width="${TW}" height="${TH}"><defs>${[0,1].map(i=>`<marker id="ydAr${i}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="${i?'#ffd27a':'#5b6f84'}"/></marker>`).join('')}</defs>${svg}</svg>${inTree.map(node).join('')}</div>
     ${ex.length?`<div class="ex">ツリーの外の艦（前に手に入れた艦）：${ex.map(q=>`<button class="chip${q===k?' on':''}" data-k="${q}">${clsName(q)}</button>`).join('')}</div>`:''}
     <div class="dt"><div class="dl"><h3>${ROMAN[tierOf(k)]}　${clsName(k)}　<small>${st.t.toLocaleString()} t</small></h3><div class="td">${C.td||''}</div>
      <canvas id="ydCv" width="560" height="132" data-cls="${k}"></canvas>
      ${yardParams(k)}<div class="sts">${[...st.gun,'機関'+st.eng].map(t=>'<span>'+t+'</span>').join('・')}</div>
</div>
      <div class="dr">${act}</div></div>
     <div class="bt"><button id="ydFame" data-tip="乗員を鍛える">${uiIc('g_train')} 鍛える</button><button id="ydBack">もどる</button></div>`;
    yardCanvas($('ydCv'),k,own?lv:-1);
    el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{YARD_SEL=b.dataset.k;draw()});
    if($('ydBuy'))$('ydBuy').onclick=()=>{if(yardBuy(k))draw()};
    el.querySelectorAll('[data-md]').forEach(b=>b.onclick=()=>{if(yardMod(k,b.dataset.md))draw()});
    if($('ydDsg'))$('ydDsg').onclick=()=>{el.style.display='none';const t=$('title');if(t)t.style.display='none';if(scr!=='design')toDesign();pickTpl(k)};
    $('ydFame').onclick=()=>{el.style.display='none';showFame(()=>showYard(null,back))};
    $('ydBack').onclick=()=>{el.style.display='none';if(back)back()}};
  draw();el.style.display='flex'}

// ----- 設計の画面とのつなぎ -----
// 艦の型をえらぶ：持っていない艦は造船所を開く。持っている艦は、しまってあった設計（なければその段の最初の配置）を出す
pickTpl=function(k){if(k===DSG.cls)return;if(!yardOwn(k)){markCls();showYard(k);return}push();yardStash();DSG=yardDesign(k);sel=-1;hold=null;changed();drawMid();const C=DES.classes[k];
  dSay(clsName(k)+'（強化 '+yardLv(k)+'/'+yardMax()+'）にしました。'+(C.td||'')+'（「1つもどす」で元にもどせます）')};
document.querySelectorAll('#dtop [data-cls]').forEach(b=>b.onclick=()=>{const kd=b.dataset.cls;if(kd===kindOf(DSG.cls))return;const L=yardOf(kd);if(!L.length)return;pickTpl(L.find(yardOwn)||L.slice().sort((a,b)=>tierOf(a)-tierOf(b)||yardW(a)-yardW(b))[0])});
$('dreset').onclick=()=>{push();DSG=yardFresh(DSG.cls,yardLv(DSG.cls));sel=-1;hold=null;changed();drawMid();dSay('最初の船にもどしました')};
// 型の一覧：持っていない艦に印。上のバーに「造船所」のボタン（いまの強化の段）
(function(){const m=$('m_hull');if(m&&!YARD_ALL)m.style.display='none';
  const b=document.createElement('button');b.className='tab';b.id='dyard';b.title='経験で艦を研究する・名声ポイントで改装する';const t=$('dtpl');if(t&&t.parentNode)t.parentNode.insertBefore(b,t.nextSibling);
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
const _smY=showMenu;showMenu=function(page){if(!page)yardSync();_smY(page);if(page)return;const mn=document.querySelector('#title .menu');if(!mn||$('mYard'))return;const f=yardGet(),n=treeOf(yardNv()).nodes.filter(q=>yardOwn(q[0])).length;
  const G=typeof gnNow==='function'?gnNow():null;
  mn.insertAdjacentHTML('beforeend',mbIc('mYard','m_yard','造船所',uiIc('g_sx')+' '+n+'/'+treeOf(yardNv()).nodes.length,'経験で新しい艦を研究し、名声ポイントで機関・装甲・排水量などを改装します。',G&&(G.res.length||G.modOk)));
  $('mYard').onclick=()=>showYard(null,()=>showMenu())};
// 出撃：設計に改装をのせる（協力プレイでは部屋を作った人の設計といっしょに配られる）。経験は出撃した艦（旗艦を乗り換えても、はじめの艦）にたまる
let XPCLS=null;
const _sbY=startBattle;startBattle=function(D,mid){if(D&&D.cls){if(D.mod===undefined)D.mod=modOf(D.cls);XPCLS=D.cls}return _sbY.apply(this,arguments)};
// 結果の画面：経験をためて、得た経験を出す。持っていない艦（協力プレイでほかの人の艦）のときは、経験×notOwn を自由経験に
const _soY=showOver;showOver=function(){_soY();
  if(S&&S.over&&S.ms&&!S.ms.calm&&!S.over.xp){const Y=DES.yard,n=xpOf(S),cls=XPCLS||S.SH.D.cls,f=yardGet(),own=!!f.ships[cls];let fr;
    if(own){f.xp[cls]=(f.xp[cls]||0)+n;fr=Math.round(n*Y.free)}else fr=Math.round(n*Y.notOwn);f.fxp+=fr;fameSave(f);S.over.xp={n,cls,own,fr}}
  const X=S&&S.over&&S.over.xp,fm=document.querySelector('#overIn .fame');
  if(X&&fm&&!$('ovXp')){const nx=X.own?treeOf(yardNv()).edges.filter(e=>e[0]===X.cls&&!yardOwn(e[1])).map(e=>{const R=yardResInfo(e[1]);return clsName(e[1])+(R.ok?'（研究できます）':'（あと '+(R.cost-R.have).toLocaleString()+'）')}):[];
    fm.insertAdjacentHTML('afterend',`<div class="fame" id="ovXp"><b>経験 ＋${X.n.toLocaleString()}</b>（${X.own?clsName(X.cls)+'に。自由経験 ＋'+X.fr:'持っていない艦なので、自由経験 ＋'+X.fr}）${nx.length?'　次の艦：'+nx.join('・'):''}</div>`)}
  const b=$('ovFame');if(b&&!$('ovYard')){b.insertAdjacentHTML('afterend',' <button class="b" id="ovYard">研究ツリー</button>');$('ovYard').onclick=()=>showYard()}};
yardSync();if(scr==='design')changed();
if(!/notitle/.test(location.search)){const t=$('title');if(t&&t.style.display!=='none'&&document.querySelector('#title .menu')&&!$('mYard'))showMenu()}
