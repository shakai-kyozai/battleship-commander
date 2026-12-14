// ===== 戦闘の画面を1枚で見わたせる形に（先生 2026-12-14 夜「戦闘中に下スクロールで UI を確認するのは不可能」） =====
// 操艦・戦闘の役も、キャンバスを画面の下まで広げ、操作のカードを画面の下に重ねる（半透明のカード）。下の欄のスクロールはなくす。
// 説明（海図の見方など）と乗員の名簿は、ふだんはしまっておき、左下のボタン（？・R キー）で出す。
const HUD2={on:false,help:false,rost:false,dockH:0};
(function(){const st=document.createElement('style');st.textContent=`
body.hud2.hslim #panel>*:not(.hkeep){display:none!important}
.hslim #panel .grp.hkeep .note,.hslim #panel .grp.hkeep h3{display:none}.hslim #panel .grp.hkeep{padding:4px 6px}.hslim #panel .grp.hkeep button{font-size:12px;padding:3px 8px}
.itmw.mini{flex:0 1 auto;gap:2px;pointer-events:none}.itmw.mini .itmh{font-size:12px;padding:3px 10px;font-weight:normal;background:rgba(20,36,28,.78)}.itmw.mini .itk{margin-left:14px;color:#c9d6c4}
.itmw.mini .hint{color:#f2c14e;font-weight:bold;font-size:13px;background:rgba(10,16,12,.7);border-radius:6px;padding:2px 10px}.itmw.mini .hint:empty{display:none}
body.hud2 #main{height:724px}body.hud2 #cv{height:724px}
body.hud2 #bbottom{position:absolute;left:0;right:0;bottom:0;height:auto;background:none;border:none;box-shadow:none;z-index:5;pointer-events:none;align-items:flex-end}
body.hud2 #panel{background:none;overflow:visible;padding:8px 10px;gap:6px 6px;flex-wrap:wrap-reverse;align-content:flex-end;align-items:flex-end;pointer-events:none;min-height:0}
body.hud2 #panel>*{pointer-events:auto}
body.hud2 #panel .grp{background:rgba(7,15,25,.80);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1px solid rgba(160,200,235,.18);border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.45);padding:4px 9px 6px}
body.hud2 #panel h3{margin-bottom:3px}
body.hud2 #panel .autonote{background:rgba(7,15,25,.7);border-radius:12px;padding:2px 10px;flex-basis:auto!important;width:auto!important;font-size:12px}
body.hud2 #panel .hhelp{display:none}body.hud2.hhelp #panel .hhelp{display:block}
body.hud2 #panel .hrost{display:none}body.hud2.hrost #panel .hrost{display:block}
body.hud2 #rcol{pointer-events:auto;height:224px;background:rgba(6,13,21,.86);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1px solid rgba(160,200,235,.18);border-right:none;border-bottom:none;border-radius:10px 0 0 0}
#hudTool{display:none;gap:6px;align-items:center}body.hud2 #hudTool{display:flex;margin-left:8px}
body.hud2 #panel>.autonote{display:none}
#hudTool button{white-space:nowrap;font:inherit;font-size:12px;font-weight:700;padding:5px 10px;border-radius:16px;border:1px solid rgba(160,200,235,.35);background:rgba(7,15,25,.82);color:#dce8f2;cursor:pointer}
#hudTool button.on{background:#f2c14e;border-color:#f2c14e;color:#1a1a1a}
`;document.head.appendChild(st)})();
function hudWant(){return typeof scr!=='undefined'&&scr==='battle'&&!!S&&!CON.on}
// 重ねている層（海・爆発・効果）の大きさもキャンバスに合わせる
function hudLayers(){for(const c of document.querySelectorAll('#main canvas')){if(c===cv)continue;c.style.height=CH+'px'}
  try{if(typeof PXB!=='undefined'&&PXB.ok&&PXB.r)PXB.r.resize(CW,CH,typeof QL!=='undefined'&&QL.lite?QL.seaRes:1)}catch(e){}
  try{if(typeof PXF!=='undefined'&&PXF.ok&&PXF.r)PXF.r.resize(CW,CH)}catch(e){}}
// 名簿・説明の札をつけ、左下にボタンを置く
function hudDeco(){const P=$('panel');if(!P)return;
  for(const gp of P.children){const h=gp.querySelector&&gp.querySelector('h3');if(!h)continue;const t=h.textContent;
    if(/^(海図の見方|使い方|照準の見方|見方)/.test(t))gp.classList.add('hhelp');if(/^乗員の名簿/.test(t))gp.classList.add('hrost');if(/^(あなたの士官|船長の命令)/.test(t))gp.classList.add('hkeep');
    const o=HUD_ORDER.findIndex(re=>re.test(t));gp.style.order=o<0?50:o+1}
  let tb=$('hudTool');if(!tb){tb=document.createElement('div');tb.id='hudTool';tb.innerHTML='<button id="hudHelp" title="説明を出す">？</button><button id="hudRost" title="乗員の名簿（R キー）">名簿</button>';
tb.querySelector('#hudHelp').onclick=()=>hudTog('help');tb.querySelector('#hudRost').onclick=()=>hudTog('rost')}
  const bt=$('btop');if(tb.parentNode!==bt)bt.appendChild(tb);hudCls()}
const HUD_ORDER=[/^射撃/,/^舵/,/^距離/,/^速力/,/^向き/,/^海図の広さ/,/^砲塔/,/^目標の指示/,/^照準器/,/^操艦からの/,/^艦内の警報/,/^対空/,/^整備に/];
function hudCls(){document.body.classList.toggle('hhelp',HUD2.help);document.body.classList.toggle('hrost',HUD2.rost);
  const a=$('hudHelp'),b=$('hudRost');if(a)a.classList.toggle('on',HUD2.help);if(b)b.classList.toggle('on',HUD2.rost)}
function hudTog(k){HUD2[k]=!HUD2[k];hudCls()}
addEventListener('keydown',e=>{if(!HUD2.on||e.repeat)return;const tg=e.target&&e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA')return;if(e.code==='KeyR'&&!e.ctrlKey&&!e.metaKey){hudTog('rost')}});
const _bpHud=buildPanel;buildPanel=function(){const r=_bpHud.apply(this,arguments);try{hudDeco()}catch(e){}return r};
const _csHud=conSync;conSync=function(){_csHud();const on=hudWant();
  if(!CON.on){const want=on?CON.H:500;if(CH!==want){CH=want;cv.height=CH;MECH_BOX.h=CH-38;hudLayers()}}
  else if(HUD2.on&&on===false){/* con が引き受けた */}
  if(on!==HUD2.on){HUD2.on=on;document.body.classList.toggle('hud2',on);if(on)hudDeco()}
  if(on){const bb=$('bbottom'),P=$('panel');const h=P?Math.round(P.getBoundingClientRect().height/((document.getElementById('app').getBoundingClientRect().height/768)||1)):0;
    if(Math.abs(h-HUD2.dockH)>2){HUD2.dockH=h;const tt=$('toasts');if(tt)tt.style.bottom=(h+12)+'px'}
    if(role==='gun'){MINI_BOX.h=96;MINI_BOX.y=300}else{MINI_BOX.h=136;MINI_BOX.y=Math.max(40,CH-Math.max(HUD2.dockH,230)-MINI_BOX.h-6)}IN_BOX.h=Math.max(300,CH-38-HUD2.dockH)}
  else if(!CON.on){MINI_BOX.h=136;MINI_BOX.y=CH-140;IN_BOX.h=CH-38}
  // 艦内の図（持ち場をはなれた・沈没・誘爆）：持ち場でしか使えない操作の札はしまい、船を画面いっぱいに見せる（先生「UIがひどい」2026-12-14）
  const slim=on&&!!S&&(role!=='mech'&&!!shipView[role]||role==='mech'&&!!S.pc&&!auto.mech&&typeof planOn==='function'&&!planOn()||!!S.sink||!!S.blow);
  if(slim!==HUD2.slim){HUD2.slim=slim;document.body.classList.toggle('hslim',slim)}
  if(slim)IN_BOX.h=CH-38;
  // 拡大・縮小のボタンは右下の「あなた」の欄にかからない所へ
  if(typeof ZB!=='undefined'){const r=on?306:0;ZB[0].x=CW-r-150;ZB[1].x=CW-r-108;ZB[2].x=CW-r-66}
  if(HUD2._lh!==CH){HUD2._lh=CH;hudLayers()}};
