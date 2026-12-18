// ===== 先生の効果音（Firefly で作った SE-1〜50。data/SND2.js、作り方は tools/snd_pack.py）を場面ごとに鳴らす =====
// 音の名前と大きさは SNDCFG.cue（game.js）に足す。くり返す音（浸水・火災・機関室など）は SND2CFG.loops。
// 計算（rules_sim.js）には手を入れず、ゲームの記録（S.log・S.fx・S.salvos など）の変化を毎こま見て鳴らす。
Object.assign(SNDCFG.cue,{
  torpLaunch:{file:'se1',vol:.8},            // SE-1 自分の艦の魚雷の発射
  torpHit:{file:'se2',vol:1},                // SE-2 自分の艦に魚雷が命中
  incoming:{file:['se3','se3_2','se3_3','se3_4'],vol:.5,rate:[.9,1.1]},  // SE-3 敵弾が飛んでくる（先生「何パターンか」：4つの音から選び、高さと速さも少し変える）
  nearMiss:{file:['se4_1','se4_2','se4_3'],vol:.6},   // SE-4 至近弾の水柱
  reload:{file:'se5',vol:.45},               // SE-5 主砲の装填（戦闘の役のとき）
  seal:{file:'se7',vol:.7},                  // SE-7 水密扉を閉めてロック
  bell:{file:'se9',vol:.3},                  // SE-9 火災・浸水の警報ベル
  fireOut:{file:'se13',vol:.8},              // SE-13 火が消える
  valve:{file:'se14',vol:.6},                // SE-14 ボイラーの安全弁がふく
  hoist:{file:'se16',vol:.3},                // SE-16 揚弾機（砲塔に弾がとどいた）
  shellPut:{file:'se17',vol:.6},             // SE-17 砲弾を床に置く・持ち上げる
  boostOn:{file:'se18',vol:.6},              // SE-18 非常出力
  smokeOn:{file:'se19',vol:.5},              // SE-19 煙幕
  blackout:{file:'se20',vol:.7},             // SE-20 停電
  floodIn:{file:'se21',vol:.5},              // SE-21 弾薬庫・バラストタンクに注水
  creak:{file:['se22_1','se22_2','se22_3'],vol:.4},   // SE-22 船体がきしむ
  sinkBig:{file:'se23',vol:.8},              // SE-23 沈没
  jump:{file:'se24',vol:.4},                 // SE-24 水兵が海に飛びこむ
  cvLaunch:{file:'se25',vol:.5},             // SE-25 空母から艦載機が飛びたつ
  dive:{file:'se26',vol:.45},                // SE-26 急降下爆撃
  planeDown:{file:'se27',vol:.5},            // SE-27 敵機の撃墜
  flak:{file:'se28',vol:.28},                // SE-28 対空砲弾の炸裂（遠く）
  ladder:{file:'se30',vol:.45},              // SE-30 はしご
  mgDone:{file:'se31',vol:1},                // SE-31 修理のミニゲーム：すんだ
  mgFail:{file:'se32',vol:.7},               // SE-32 修理のミニゲーム：失敗でけが
  wipe:{file:'se33',vol:1},                  // SE-33 顔の血をぬぐう
  telegraph:{file:'se34',vol:1},             // SE-34 速力通信機
  zoom:{file:'se35',vol:1},                  // SE-35 照準器のズーム
  horn:{file:'se38',vol:.45},                // SE-38 出撃の汽笛
  pipe:{file:'se40',vol:.3},                 // SE-40 号令の前の笛（艦隊への命令）
  groan:{file:['se41_1','se41_2','se41_3'],vol:1,rate:[.9,1.1]},   // SE-41 負傷者のうめき（先生 2026-12-17「聞こえないので大きめに」。大きさは SND2CFG.groan で変える）
  click:{file:'se42',vol:.8},                // SE-42 ボタン
  ok:{file:'se43',vol:.45},                  // SE-43 決定（出撃・購入など）
  back:{file:'se44',vol:1},                  // SE-44 もどる
  place:{file:'se45',vol:.55},               // SE-45 設計：ユニットを置く
  remove:{file:'se46',vol:.6},               // SE-46 設計：ユニットを外す
  yard:{file:'se47',vol:.6},                 // SE-47 造船所：手に入れる・強化
  chart:{file:'se48',vol:.7},                // SE-48 物語の海図をひらく
  type:{file:'se49',vol:.7},                 // SE-49 結果の報告（タイプライター）
  fame:{file:'se50',vol:1},                  // SE-50 名声ポイント（勝ったとき）
  barrage:{file:['se51','se51_1','se51_3'],vol:.45}  // SE-51 まわりの味方艦・敵艦の連続砲撃（先生 2026-12-16）
});
const SND2CFG={
  alarm:{file:'se8',n:4,gap:.12,vol:.35},   // SE-8 戦闘配置の警報：1秒の音を n 回くり返す（先生の決定）
  loops:{flood:{file:'se6',vol:.35},       // SE-6 浸水（浸水が増えている間。速さで大きさが変わる）
    fire:{file:'se10',vol:.3},             // SE-10 火災（燃えている区画の数で大きさが変わる）
    hose:{file:'se11',vol:.45},fog:{file:'se12',vol:.45},  // SE-11・12 自分の士官のホースの放水（棒状・霧状）
    eng:{file:'se15',vol:.2},              // SE-15 機関室（機関の役）
    sea:{file:'se36',vol:.18},             // SE-36 海の音（操艦の役）
    inside:{file:'se37',vol:.13},          // SE-37 艦内の音（戦闘・整備の役）
    walk:{file:'se29',vol:.45},            // SE-29 自分の士官の足音
    port:{file:'se39',vol:.28}},           // SE-39 寄港地（物語の海図で港にいるとき）
  incomingR:700,   // 落ちる所が自分の艦からこの距離（m）より近い敵弾だけ、飛んでくる音を鳴らす
  incomingT:2.4,   // 着弾の何秒前に鳴らすか（SE-3 の長さに合わせる）
  diveR:900,       // 敵機がこの距離に入ったら急降下の音
  creak:{sink:7,heavy:18}, // 船体のきしみ：沈みはじめてから何秒ごと・浸水が半分をこえたら何秒ごと
  // SE-41 負傷者のうめき（先生 2026-12-17「聞こえないので大きめに」）。first＝けがをした直後（被弾の爆発の音にうもれないよう delay 秒おくらせる）、
  // again＝負傷者がいる間 every 秒（の 0.7〜1.3 倍）ごとにくり返す大きさ（倒れて待つ人がいると wait 倍、医務室だけなら bay 倍、人数1人ごとに per 増え、max まで）
  groan:{first:.9,delay:1,gap:3,again:.6,every:9,wait:1,bay:.6,per:.1,max:1},
  barrage:{win:3,every:6,near:3000}  // SE-51：この秒の間に撃った味方艦・敵艦がいれば、every 秒ごとに鳴らす。near（m）より遠いと小さく
};
const SN2={S:null,L:{},keys:new Set(),dive:new Set(),pt:0};
function sn2Seen(k){if(SN2.keys.has(k))return true;SN2.keys.add(k);if(SN2.keys.size>800)SN2.keys.clear();return false}
function sn2Loop(k,f){const C=SND2CFG.loops[k],tv=C.vol*Math.max(0,Math.min(1,f||0));let h=SN2.L[k];
  if(tv<=.003){if(h&&!h.dead)h.stop(.6);SN2.L[k]=null;return}
  if(!h||h.dead){SN2.L[k]=Snd.loop(C.file,tv,.6);return}h.set(tv,.4)}
function sn2Reset(){SN2.S=S;SN2.keys=new Set();SN2.dive=new Set();SN2.sink=!!S.sink;SN2.hurt=(S.hurt||[]).length;SN2.grT=-99;SN2.swim=(S.swim||[]).length;
  SN2.fire={};for(const r of S.SH.rooms)SN2.fire[r.id]=(S.rooms[r.id]&&S.rooms[r.id].fire>0);SN2.tur={};for(const id of S.SH.turrets){const T=S.tur[id];if(T)SN2.tur[id]={r:T.reload,s:T.stock}}
  SN2.ord=S.ship.order;SN2.th=S.ship.th;SN2.ft=typeof floodTotal==='function'?floodTotal(S):0;SN2.fr=0;SN2.crT=S.t;SN2.brT=-99;SN2.pp=null;SN2.carry=null;SN2.lad=0;
  for(const l of S.log||[])sn2Seen('l'+l.t+l.text);for(const f of S.fx||[])sn2Seen('f'+f.t+f.k+f.x);for(const s of S.salvos||[])sn2Seen('s'+s.tFire+s.x0);
  if(S.t<1&&!S.over){Snd.cue('horn');setTimeout(()=>{if(Snd.on&&SN2.S===S&&!S.over){const A=SND2CFG.alarm;Snd.seq(A.file,A.n,A.gap,A.vol*SNDCFG.volume/.6)}},1500)}}
const SN2LOG=[[/本、発射/,'torpLaunch'],[/^魚雷が命中/,'torpHit'],[/安全弁がふきました/,'valve'],[/^非常出力！/,'boostOn'],[/^煙幕を張ります/,'smokeOn'],[/発電機が止まり/,'blackout'],
  [/を閉鎖しました/,'seal'],[/の閉鎖をときました/,'seal',.5],[/に注水し/,'floodIn'],[/敵の空母から、航空機/,'cvLaunch'],[/撃墜/,'planeDown',1,.8],[/に広がりました/,'bell',1,5],[/^全艦、/,'pipe'],[/火が消えました/,'fireOut',1,2]];
function sn2Battle(W,dt){const sh=S.ship,SH=S.SH,dist=(x,y)=>Math.hypot(x-sh.x,y-sh.y);
  // ゲームの記録の文から（発射・命中・停電・閉鎖など）
  for(const l of S.log||[]){if(sn2Seen('l'+l.t+l.text))continue;for(const [re,k,m,ev] of SN2LOG)if(re.test(l.text)){if(ev)Snd.cueEvery(k,ev,m);else Snd.cue(k,m);break}}
  // 至近弾の水柱
  for(const f of S.fx||[]){if(sn2Seen('f'+f.t+f.k+f.x))continue;if(f.k==='splash'&&f.near&&f.x!==undefined)Snd.cueEvery('nearMiss',.25,Math.max(.35,1-dist(f.x,f.y)/600))}
  // 敵弾が飛んでくる（落ちる少し前に）
  for(const s of S.salvos||[]){if(s.done)continue;const tl=s.tLand-S.t;if(tl>SND2CFG.incomingT||tl<.3||dist(s.x,s.y)>SND2CFG.incomingR)continue;if(!sn2Seen('s'+s.tFire+s.x0))Snd.cueEvery('incoming',.7)}
  // 敵機：近づくと急降下・対空砲弾の炸裂
  let pl=0;for(const e of S.enemies){if(e.kind!=='plane'||e.dead)continue;pl++;if(!e.tgC&&dist(e.x,e.y)<SND2CFG.diveR&&!SN2.dive.has(e.id)){SN2.dive.add(e.id);Snd.cueEvery('dive',2.5)}}
  if(pl&&S.aaFire!==undefined&&S.t-S.aaFire<.5)Snd.cueEvery('flak',3.5);
  // まわりの味方艦・敵艦の連続砲撃（撃っている艦の数と、いちばん近い艦の距離で大きさを変える）
  {const B=SND2CFG.barrage;let nb=0,dn=1e9;for(const e of [...(S.allies||[]),...S.enemies]){if(e.dead||(e.kind&&e.kind!=='ship')||e.flash===undefined||S.t-e.flash>B.win)continue;nb++;dn=Math.min(dn,dist(e.x,e.y))}
    if(nb&&S.t-SN2.brT>B.every*(.8+Math.random()*.4)){SN2.brT=S.t;Snd.cue('barrage',Math.min(1,.45+.15*nb)*Math.max(.35,Math.min(1,B.near/dn)))}}
  // 負傷者・海に飛びこむ水兵・沈没・船体のきしみ
  {const G=SND2CFG.groan,H=(S.over||(S.sink&&S.sink.under!==undefined))?[]:(S.hurt||[]),nh=H.length;/* 先生 2026-12-17：沈んだあとは負傷者の声を出さない */
    if(nh>SN2.hurt&&S.t-SN2.grT>G.gap){SN2.grT=S.t;const s0=S;setTimeout(()=>{if(SN2.S===s0&&!s0.over)Snd.cue('groan',G.first)},G.delay*1000)}
    else if(nh&&S.t-SN2.grT>G.every*(.7+Math.random()*.6)){SN2.grT=S.t;const w=H.some(h=>h.bay==null)?G.wait:G.bay;Snd.cue('groan',Math.min(G.max,G.again*w*(1+G.per*(nh-1))))}
    SN2.hurt=nh}
  const ns=(S.swim||[]).length;if(ns>SN2.swim)Snd.cueEvery('jump',.4);SN2.swim=ns;
  if(S.sink&&!SN2.sink){SN2.sink=true;Snd.cue('sinkBig');SN2.crT=S.t}
  const NR=(DATA.sinkX&&DATA.sinkX.noReturn)||1,ft=typeof floodTotal==='function'?floodTotal(S):0,heavy=ft/NR>.5,cg=S.sink?SND2CFG.creak.sink:heavy?SND2CFG.creak.heavy:0;
  if(cg&&S.t-SN2.crT>cg*(.7+Math.random()*.6)){SN2.crT=S.t;Snd.cue('creak')}
  // 浸水の音：浸水が増える速さ（沈没が避けられない量の 1%／秒で いちばん大きい）
  const rt=Math.max(0,(ft-SN2.ft)/Math.max(dt,.001))/(NR*.01);SN2.ft=ft;SN2.fr+=(Math.min(1,rt)-SN2.fr)*Math.min(1,dt*2);W.flood=SN2.fr>.05?.3+.7*SN2.fr:0;
  // 火災：燃えている区画の数・火が消えた
  let nf=0;for(const r of SH.rooms){const R=S.rooms[r.id],f=!!(R&&R.fire>0);if(f)nf++;else if(SN2.fire[r.id]&&R&&R.hp>0)Snd.cueEvery('fireOut',2);SN2.fire[r.id]=f}
  W.fire=nf?Math.min(1,.4+nf*.2):0;
  // 砲塔：装填がすんだ・揚弾機で弾がとどいた（戦闘の役のとき）
  for(const id of SH.turrets){const T=S.tur[id],P=SN2.tur[id];if(!T||!P)continue;if(role==='gun'&&!T.gone){if(P.r>0&&T.reload<=0)Snd.cueEvery('reload',.6);if(T.stock>P.s)Snd.cueEvery('hoist',3)}P.r=T.reload;P.s=T.stock}
  // 速力通信機（操艦の命令・機関の速力）
  if(sh.order!==SN2.ord||sh.th!==SN2.th){if(role==='helm'||role==='eng')Snd.cueEvery('telegraph',.5);SN2.ord=sh.order;SN2.th=sh.th}
  // 照準器のズーム
  if(typeof SCZ!=='undefined'){if(SN2.z!==undefined&&SCZ!==SN2.z)Snd.cueEvery('zoom',.15);SN2.z=SCZ}
  // 自分の士官：足音・はしご・砲弾を置く・ホースの放水
  const p=S.pc&&S.pc[role];
  if(p&&p.alive&&!p.out&&!S.sink&&typeof pcPos==='function'){const q=pcPos(p),o=SN2.pp;SN2.pp=q;
    if(o){const dx=Math.abs(q[0]-o[0]),dy=Math.abs(q[1]-o[1]);if(dy>.002){SN2.lad=S.t;Snd.cueEvery('ladder',2.6)}else if(dx>.002&&S.t-SN2.lad>.3)W.walk=1}
    const c=!!p.carry;if(SN2.carry!==null&&c!==SN2.carry)Snd.cueEvery('shellPut',.3,c?.5:1);SN2.carry=c;
    if(p.hose&&p.mv&&p.mv.spr)W[p.mv.fog?'fog':'hose']=1}
  else SN2.pp=null;
  // まわりの音：役の持ち場
  if(role==='helm')W.sea=1;else if(role==='eng')W.eng=1;else W.inside=1}
// 物語の海図：港にいる（「寄港する」のボタンがない）間は港の音
function sn2Port(){const n=performance.now();if(n-SN2.pt<500)return SN2.port;SN2.pt=n;SN2.port=false;
  for(const h of document.querySelectorAll('h2'))if(h.textContent==='物語を進める'&&h.offsetParent){SN2.port=!document.getElementById('syPort');break}return SN2.port}
function sn2Frame(){if(!window.Snd||!Snd.on||!Snd.ready){SN2.L={};return}
  const n=performance.now(),dt=Math.min(.2,(n-(SN2.tn||n))/1000);SN2.tn=n;const W={};
  if(scr==='battle'&&S&&S.SH){if(SN2.S!==S)sn2Reset();else if(!paused&&!S.over)sn2Battle(W,dt)}
  if(!(scr==='battle'&&S&&!S.over)&&sn2Port())W.port=1;
  for(const k in SND2CFG.loops)sn2Loop(k,W[k])}
if(typeof sndFrame==='function'){const o=sndFrame;sndFrame=function(){o();try{sn2Frame()}catch(e){console.error(e)}}}
// ----- 画面の操作の音 -----
// ボタン：出撃・購入などは「決定」、もどる・閉じるは「もどる」、ほかは小さなスイッチの音
addEventListener('click',e=>{if(!window.Snd||!Snd.on)return;const b=e.target.closest&&e.target.closest('button');if(!b||b.disabled)return;const t=b.textContent||'';
  Snd.cueEvery(/出撃|始める|はじめる|手に入れる|強化する|決定/.test(t)?'ok':/もどる|閉じる|やめる|キャンセル/.test(t)?'back':'click',.06)},true);
// 設計：ユニットを置く・外す（数が1〜2こ変わったとき）
if(typeof changed==='function'){const o=changed;changed=function(){const r=o.apply(this,arguments);try{const n=DSG&&DSG.units?DSG.units.length:0;if(scr==='design'&&window.Snd&&SN2.du!=null&&n!==SN2.du&&Math.abs(n-SN2.du)<=2)Snd.cueEvery(n>SN2.du?'place':'remove',.08);SN2.du=n}catch(e){}return r}}
// 造船所：艦を手に入れた・強化した
for(const nm of['yardBuy','yardUp','yardMod'])if(typeof window[nm]==='function'){const o=window[nm];window[nm]=function(){const r=o.apply(this,arguments);if(r&&window.Snd)Snd.cue('yard');return r}}
// 物語の海図をひらく
if(typeof window.showStory==='function'){const o=window.showStory;window.showStory=function(){if(window.Snd)Snd.cue('chart');return o.apply(this,arguments)}}
// 顔の血をぬぐう
if(typeof pcWipe==='function'){const o=pcWipe;pcWipe=function(){const r=o.apply(this,arguments);if(window.Snd)Snd.cueEvery('wipe',.5);return r}}
// 結果の画面：報告のタイプライター、勝ったら名声ポイントの音
if(typeof showOver==='function'){const o=showOver;showOver=function(){const r=o.apply(this,arguments);try{if(window.Snd&&S&&S.over){Snd.cue('type');if(S.over.win)setTimeout(()=>Snd.cue('fame'),1300)}}catch(e){}return r}}
