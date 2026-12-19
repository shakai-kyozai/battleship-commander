// ===== チュートリアル（案内つきの練習）（先生 2026-12-15「何をするのかを画面上でハイライトしながら、順を追って操作をマスターできる形に」） =====
// ・押す所・見る所だけを明るく残して、まわりを少し暗くし、そばに説明の吹き出しを出す。
// ・手順は2種類：see＝読む手順（「次へ」か Enter で進む。戦闘ではそのあいだ時間が止まる）、それ以外＝操作する手順（ok() が真になると進む）。
// ・練習の表は下の GD_LESSONS（上から順に進める）。文を直すときは、ここの n・sub・steps の t（見出し）と h（説明）を書きかえる。
// ・終わった練習は、この端末の localStorage 'bsc_tut' に残る（練習の一覧に ✓ が出る）。
// ・光らせる所（tg）の書き方：'dom:#id'＝HTML の部品、'act:rud:1'＝操作盤のボタン・つまみ（panelAct の名前）、'acts:aa:'＝その名前で始まるもの全部、
//   'btn:閉鎖'＝その文字のボタン、'cv:x,y,w,h'＝キャンバスの中の四角（y が負なら下から）、関数＝キャンバスの四角 {x,y,w,h} を返す。配列にすると全部を光らせる。
const GD={acts:{},btns:[],rep:null,o:null,key:'',okT:0,el:null,svg:null,pos:null};
const gdNow=()=>performance.now();
// ---- 操作盤のボタン・つまみ・報告の札・艦内の図の位置を、かくたびに覚える ----
{const k0=kBtn;kBtn=function(x,y,w,h,label,a){GD.acts[a]={x,y,w,h,t:gdNow()};return k0.apply(this,arguments)}}
{const m0=mkHit;mkHit=function(x,y,w,h,a){GD.acts[a]={x,y,w,h,t:gdNow()};return m0.apply(this,arguments)}}
{const c0=cBtn;cBtn=function(x,y,w,h,label){const n=gdNow();if(GD.btns.length>300)GD.btns=GD.btns.filter(b=>n-b.t<300);GD.btns.push({x,y,w,h,label:String(label),t:n});return c0.apply(this,arguments)}}
{const d0=drawReport;drawReport=function(x,y,w,r){const ok=d0.apply(this,arguments);if(ok)GD.rep={x,y,w,h:150,t:gdNow()};return ok}}
{const o0=drawOfficers;drawOfficers=function(o){const n=gdNow();if(o&&(!GD.o||n-GD.o.t>30||o.cs>=GD.o.cs))GD.o={x:o.x,y:o.y,cs:o.cs,t:n};return o0.apply(this,arguments)}}
// ---- 位置を求める ----
function gdPage(r){const c=document.getElementById('cv'),b=c.getBoundingClientRect(),sx=b.width/c.width,sy=b.height/c.height;return{x:b.left+r.x*sx,y:b.top+r.y*sy,w:r.w*sx,h:r.h*sy}}
function gdRes(t){if(!t)return[];if(typeof t==='function'){try{t=t()}catch(e){return[]}}if(!t)return[];if(Array.isArray(t))return t.flatMap(gdRes);if(typeof t==='object')return[gdPage(t)];
  const n=gdNow(),i=t.indexOf(':'),k=t.slice(0,i),v=t.slice(i+1);
  if(k==='dom'){const e=[...document.querySelectorAll(v)].find(e=>{const r=e.getBoundingClientRect();return r.width>2&&r.height>2});if(!e)return[];gdInView(e);const r=e.getBoundingClientRect();return[{x:r.left,y:r.top,w:r.width,h:r.height}]}
  if(k==='act'){const a=GD.acts[v];return a&&n-a.t<250?[gdPage(a)]:[]}
  if(k==='acts'){const L=[];for(const a in GD.acts)if(a.startsWith(v)&&n-GD.acts[a].t<250)L.push(gdPage(GD.acts[a]));return L}
  if(k==='btn'){const L=GD.btns.filter(b=>b.label===v&&n-b.t<200);if(!L.length)return[];const t1=Math.max(...L.map(b=>b.t));return L.filter(b=>t1-b.t<25).map(gdPage)}
  if(k==='cv'){const [x,y,w,h]=v.split(',').map(Number);return[gdPage({x,y:y<0?CH+y:y,w,h})]}
  return[]}
// 光らせる部品が、スクロールする欄（設計の一覧・まんなかの欄）の外にかくれているときは、見える所まで動かす
function gdInView(e){let p=e.parentElement;while(p&&p!==document.body){const o=getComputedStyle(p).overflowY;if((o==='auto'||o==='scroll')&&p.scrollHeight>p.clientHeight+2){const a=e.getBoundingClientRect(),b=p.getBoundingClientRect();if(a.top<b.top-1||a.bottom>b.bottom+1)try{e.scrollIntoView({block:'nearest'})}catch(_){}return}p=p.parentElement}}
// 艦内の図・全体図の中の区画
function gdRoom(id){const r=S&&S.SH.byId[id];if(!r)return null;const o=planOn()?PLAN.o:(GD.o&&gdNow()-GD.o.t<250?GD.o:null);return o?roomRect(r,o):null}
// 全体図の、区画の下に出る人数のつまみ（plus＝［＋］だけ）
function gdChip(id,plus){if(!S||!planOn()||!PLAN.o)return null;const r=S.SH.byId[id],q=roomRect(r,PLAN.o),R=S.rooms[id],mg=r.t==='mag'&&R.fire>0&&!R.wetMag,x=q.x+q.w/2-56,y=mg?q.y+q.h+3:q.y+q.h-27;return plus?{x:x+86,y:y-2,w:28,h:28}:{x,y,w:112,h:24}}
// その区画の中にある、その文字のボタン
function gdBtnIn(label,id){const q=gdRoom(id);if(!q)return null;const n=gdNow(),b=GD.btns.filter(b=>b.label===label&&n-b.t<200&&b.x+b.w/2>q.x-4&&b.x<q.x+q.w+4&&b.y+b.h/2>q.y-4&&b.y<q.y+q.h+4).pop();return b||null}
// あなたの士官
function gdPc(){if(!S||!S.pc||!GD.o||gdNow()-GD.o.t>250)return null;const p=S.pc[role],o=GD.o;return{x:o.x+pcFx(p)*o.cs-o.cs*.2,y:o.y+p.d*o.cs+o.cs*.4,w:o.cs*.4,h:o.cs*.6}}
// いまの段で、上（dd=-1）・下（dd=1）へ行けるいちばん近いはしごのマス（rules_sim.js の pcStep と同じさがし方）
function gdLadder(dd){if(!S||!S.pc||!GD.o||gdNow()-GD.o.t>250)return null;const p=S.pc[role],nb=S.SH.nbf,o=GD.o,has=(c,d)=>nb(c,d).some(([C,R])=>C===c&&R===d+dd);let best=null;
  if(has(p.c,p.d))best={k:0,c:p.c};else for(const sx of [-1,1]){let c=p.c,k=0;while(k<40){if(!nb(c,p.d).find(([C,R])=>C===c+sx&&R===p.d))break;c+=sx;k++;if(has(c,p.d)){if(!best||k<best.k)best={k,c};break}}}
  return best?{x:o.x+best.c*o.cs,y:o.y+p.d*o.cs,w:o.cs,h:o.cs}:null}
// 設計の画面：その種類のユニット（置いてあるもの全部）・船体全体・一覧のカード
function gdUnits(ts){return DSG.units.filter(u=>ts.includes(u.t)).map(u=>{const d=dims(u);return{x:cx(u.c),y:cy(u.r),w:d.w*CELL,h:d.h*CELL}})}
function gdHull(){let c0=99,c1=-1,r0=99,r1=-1;DSG.hull.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(inHull(DSG,c,r)){c0=Math.min(c0,c);c1=Math.max(c1,c);r0=Math.min(r0,r);r1=Math.max(r1,r)}});return c1<0?null:{x:cx(c0),y:cy(r0),w:(c1-c0+1)*CELL,h:(r1-r0+1)*CELL}}
function gdCard(k){const e=document.querySelector('#pal [data-k="'+k+'"]');if(e)try{e.scrollIntoView({block:'nearest'})}catch(_){}}
// 海図の上の敵艦
function gdEnemy(){const e=S&&S.enemies.find(e=>e.kind==='ship');if(!e)return null;const sc=MAPR/HV.range,px=MAP.cx+(e.x-S.ship.x)*sc,py=MAP.cy-(e.y-S.ship.y)*sc*(HV.c||1);return{x:px-24,y:py-24,w:48,h:48}}
function gdNear(){const e=S.enemies.find(e=>e.kind==='ship');if(!e)return'';const q=relOf(S,e);return'（敵艦はいま '+brgText(Math.round(q.brg/5)*5)+'・'+(Math.round(q.dist/100)*100)+'m）'}
// 操艦の画面：右の大きな「近くの海」・左下の小さな紙の海図（位置は helmfx.js の HFX）
const gdLens=()=>({x:HFX.x-4,y:HFX.y-4,w:HFX.w+8,h:HFX.h+8});
const gdChart=()=>({x:HFX.C.x-3,y:HFX.C.y-3,w:HFX.C.w+6,h:HFX.C.h+6});
// 練習用の敵弾を1発撃たせる（まっすぐ進むと当たる所へ。練習の戦闘では当たっても被害は出ない）
function gdSalvo(){const e=S.enemies.find(e=>e.kind==='ship'),fl=16,lp=leadPos(S,fl,false);S.salvos=S.salvos.filter(s=>!s.gd);
  S.salvos.push({x:lp.x,y:lp.y,ax:lp.x,ay:lp.y,tLand:S.t+fl,x0:e?e.x:S.ship.x+4000,y0:e?e.y:S.ship.y+4000,tFire:S.t,cls:'dd',pre:.5,gd:1});if(e)e.flash=S.t;TUT.sv=1;TUT.th=true}
// 練習用の「撃沈」の印を海図に1つ置く
function gdGrave(){S.graves=S.graves||[];let w=S.graves.find(w=>w.id==='gd');if(!w){w={id:'gd',cls:'dd',x:S.ship.x-2600,y:S.ship.y-1500,t:S.t,ally:false,boom:false};S.graves.push(w)}return w}
function gdGraveRect(){const w=S.graves&&S.graves.find(w=>w.id==='gd');if(!w)return null;const sc=MAPR/HV.range,px=MAP.cx+(w.x-S.ship.x)*sc,py=MAP.cy-(w.y-S.ship.y)*sc*(HV.c||1);return{x:px-46,y:py-20,w:92,h:56}}
const gdConsole=()=>({x:8,y:CH-CON.bot-16,w:CW-316,h:CON.bot+12});

// ===== 練習の表 =====
// tick：その練習のあいだ毎こま行うこと（なくてよい）。
// scr：どの画面で行うか（battle＝練習の戦闘、design＝船の設計、menu＝メニューの画面）。role：その練習で動かす役。min：かかる時間のめやす（分）
const GD_LESSONS=[
{id:'basic',n:'画面の見かた',sub:'役のタブ・海図・操作盤・Esc のメニュー',min:2,scr:'battle',role:'helm',steps:S=>[
  {see:1,t:'ようこそ',h:'4つの役（操艦・機関・戦闘・整備）で、1隻の軍艦を動かします。<br>練習では敵は撃ってきません。'},
  {see:1,t:'役のタブ',h:'上の4つが役です。色のついた役を、いま自分で動かしています。<br>「A」のスイッチを入れた役は、コンピューターが動かします。',tg:'dom:#tabs'},
  {t:'「機関」の画面に切りかえる',h:'キーボードの <kbd>2</kbd> を押すか、上の「機関」のタブをおします。',keys:['2'],tg:'dom:#tabs [data-r="eng"]',any:1,ok:()=>role==='eng'},
  {t:'「操艦」の画面にもどる',h:'役ごとに画面と操作盤が変わります。<kbd>1</kbd> を押すか、「操艦」のタブをおしてもどります。',keys:['1'],tg:'dom:#tabs [data-r="helm"]',any:1,ok:()=>role==='helm'},
  {see:1,t:'艦橋の計器',h:'左から、針路・舵の角度・速力・機関への指示です。',tg:'cv:8,4,502,172'},
  {see:1,t:'近くの海',h:'自分の船のまわりを大きく見せる窓です。点線は、今の舵のまま進む先です。',tg:gdLens},
  {see:1,t:'海図',h:'遠くまでの全体の地図です。まんなかがあなたの船で、北が上です。<br>敵艦・航空機・砲弾はここに出ます。',tg:gdChart},
  {see:1,t:'操作盤',h:'下の段が、役ごとの操作盤です。マウス（タッチ）かキーで動かします。',tg:gdConsole},
  {see:1,t:'艦内の小さな図',h:'船を横から見た図です。火災は赤、浸水は青で出ます。<br><kbd>M</kbd> で艦内の図に出ます。',tg:()=>MINI_BOX},
  {see:1,t:'時間・目標・浸水・火災',h:'時間・目標・浸水・火災の数です。<br>浸水が100%になると、沈没が避けられません。',tg:'dom:#info'},
  {see:1,t:'あなたの士官と、艦内の声',h:'上はあなたの士官、下はほかの役や水兵の声です。<br>迷ったら、ここを読みます。',tg:'dom:#rcol'},
  {t:'Esc でメニューを出す',h:'<kbd>Esc</kbd> を押すか、上の ☰ をおします。',keys:['Esc'],tg:'dom:#bmenu',ok:()=>ESCM.open},
  {see:1,any:1,t:'Esc のメニュー',h:'開いているあいだは、時間が止まります。<br>設定・やり直し・メニューへもどるも、ここです。',tg:'dom:#escm .eb',side:'right'},
  {t:'メニューを閉じる',h:'「続ける」をおすか、もう一度 <kbd>Esc</kbd> を押します。',keys:['Esc'],any:1,tg:'dom:#escm [data-a="close"]',side:'right',ok:()=>!ESCM.open}]},

{id:'officer',n:'士官を動かす',sub:'WASD で歩く・走る・はしご・M で持ち場・F で作業と修理',min:4,scr:'battle',role:'helm',steps:S=>{const BR=S.SH.bridge,p=S.pc.helm,R=S.rooms[BR];return[
  {see:1,t:'あなたは艦内にいる士官です',h:'あなたは、役の「士官」として艦内にいます。<br>持ち場にいるあいだだけ、役の操作ができます。'},
  {t:'M で艦内の図に出る',h:'<kbd>M</kbd> を押すと、役の画面と艦内の図が切りかわります。',keys:['M'],any:1,ok:()=>shipView.helm},
  {see:1,view:'in',t:'黄色い▼の下が、あなたの士官',h:'黄色い▼の下が、あなたの士官です。画面は士官を追いかけます。',tg:gdPc},
  {t:'D で右へ歩く',view:'in',h:'<kbd>D</kbd> を押しつづけて、右へ歩きます。',keys:['D'],tg:gdPc,dim:0,setup:()=>{TUT.x0=pcFx(p)},ok:()=>pcFx(p)>TUT.x0+1.2},
  {t:'A で左へ歩く',view:'in',h:'<kbd>A</kbd> を押しつづけて、左へ歩きます。扉は自分で開けて通ります。',keys:['A'],tg:gdPc,dim:0,setup:()=>{TUT.x0=pcFx(p)},ok:()=>pcFx(p)<TUT.x0-1.2},
  {t:'Shift を押しながら走る',view:'in',h:'<kbd>Shift</kbd>＋<kbd>D</kbd> で走ります。スタミナが減ります。',keys:['Shift','D'],tg:gdPc,dim:0,setup:()=>{TUT.run=0},keep:()=>{if(p.mv&&p.mv.run&&p.mv.h)TUT.run++},ok:()=>TUT.run>20},
  {t:'S ではしごを下りる',view:'in',h:'<kbd>S</kbd> を押しつづけると、光っているはしごまで歩いて下ります。',keys:['S'],tg:()=>[gdPc(),gdLadder(1)],dim:0,setup:()=>{TUT.d0=p.d},ok:()=>p.d>TUT.d0&&!p.path.length},
  {t:'W ではしごを上る',view:'in',h:'<kbd>W</kbd> を押しつづけると、はしごまで歩いて上ります。',keys:['W'],tg:()=>[gdPc(),gdLadder(-1)],dim:0,setup:()=>{TUT.d0=p.d},ok:()=>p.d<TUT.d0&&!p.path.length},
  {see:1,view:'in',t:'歩きかたのまとめ',h:'<kbd>A</kbd><kbd>D</kbd> 歩く　<kbd>W</kbd><kbd>S</kbd> はしご　<kbd>Shift</kbd> 走る<br>区画をおしても、そこまで歩きます。',tg:gdPc},
  {t:'持ち場（艦橋）へもどる',view:'in',home:1,h:'<kbd>H</kbd> を押すと、士官が持ち場まで自分で歩きます。着くまで待ちます。',ok:()=>atStation(S,'helm')&&!p.path.length},
  {t:'F で修理を始める',view:'in',h:'舵輪がこわれました。［F］の札が出たら、<kbd>F</kbd> で応急修理を始めます。',keys:['F'],tg:()=>(typeof PCUI!=='undefined'&&PCUI.pill?{x:PCUI.pill.x-8,y:PCUI.pill.y-8,w:PCUI.pill.w+16,h:PCUI.pill.h+16}:{x:CW/2-270,y:300,w:540,h:120}),setup:()=>{R.dev.br_helm=55;TUT.f=0},keep:()=>{if(!(p.job&&p.job.mg)&&R.dev.br_helm>60)R.dev.br_helm=55},ok:()=>!!(p.job&&p.job.mg)},
  {t:'バーを緑の所で止める',view:'in',h:'白い線が緑の所に来たら、<kbd>F</kbd> で止めます。<br>ゲージが100で直ります。外すと士官がけがをします。',keys:['F'],tg:()=>PCUI.mgBox?{x:PCUI.mgBox.x-8,y:42,w:PCUI.mgBox.w+16,h:PCUI.mgBox.y+PCUI.mgBox.h-34}:{x:CW/2-270,y:42,w:540,h:84},keep:()=>{if(!(p.job&&p.job.mg)&&R.dev.br_helm>60&&R.dev.br_helm<95)R.dev.br_helm=55;if(p.hp<40)p.hp=60},ok:()=>!p.job&&R.dev.br_helm>=95},
  {see:1,view:'in',t:'F でできるほかの作業',h:'<kbd>F</kbd> で、手当て・消火器・砲弾の受け渡しもできます。<kbd>Q</kbd> で相手を切りかえます。<br>ホースを持ったら、<kbd>スペース</kbd> で放水します。',tg:gdPc},
  {t:'M で持ち場につく',view:'in',h:'持ち場では、<kbd>M</kbd> で役の操作の画面にもどります。',keys:['M'],tg:()=>({x:CW/2-230,y:42,w:460,h:84}),ok:()=>!shipView.helm&&atStation(S,'helm')},
  {see:1,t:'士官が倒れたとき',h:'士官が倒れると、交代の士官が来ます（'+DATA.pc.lives+'回まで）。'},
  {see:1,t:'ほかのキー',h:'<kbd>V</kbd> 激励（作業が速くなる）<br><kbd>1</kbd>〜<kbd>4</kbd> 役の切りかえ　<kbd>Esc</kbd> メニュー'}]}},

{id:'helm',n:'操艦',sub:'舵・速力の指示・海図の広さ・目標を伝える',min:3,scr:'battle',role:'helm',steps:S=>{const sh=S.ship;return[
  {see:1,t:'操艦の仕事',h:'舵と速力で敵弾をかわし、ねらう目標を決める役です。<br>右が「近くの海」、左下が海図です。',tg:()=>[gdLens(),gdChart()]},
  {see:1,t:'近くの海',h:'船のまわり約600mです。点線は進む先で、5秒ごとに印があります。',tg:gdLens},
  {see:1,t:'紙の海図',h:'遠くまでの全体の地図です。どちらへ向かうか、どの敵をねらうかを決めます。',tg:gdChart},
  {t:'舵を「右いっぱい」にする',h:'<kbd>→</kbd> を押すか、「右いっぱい」をおします。',keys:['→'],tg:['act:rudd:0.25','act:rud:1'],ok:()=>sh.rudder>=1},
  {t:'舵を「中央」にもどす',h:'<kbd>←</kbd> を押すか、「中央」をおします。',keys:['←'],tg:['act:rud:0','act:rudd:-0.25'],ok:()=>sh.rudder===0},
  {t:'速力の指示を「全速」にする',h:'<kbd>↑</kbd> を押すか、レバーの「全速」をおします。',keys:['↑'],tg:'acts:ord:',ok:()=>sh.order===4},
  {see:1,t:'指示と、じっさいの出力',h:'レバーは機関への指示です。黄色い印が、いまの出力です。',tg:'acts:ord:'},
  {t:'海図を「3km」に拡大する',h:'海図の右下の「＋」を2回おします。',tg:'acts:zoom:',ok:()=>HV.range===3000},
  {t:'拡大鏡をしまう',h:'「－」を2回おします。',tg:'acts:zoom:',setup:()=>tutEnemy(S,50,6500),ok:()=>HV.range===9000},
  {see:1,t:'飛んでくる砲弾と、落下点',h:'落下点の形が赤なら「このまま進むと当たる」、緑なら「それる」です。',tg:()=>[gdLens(),gdChart()]},
  {t:'舵を切って、敵弾をかわす',h:()=>'練習用の敵弾が来ます。<kbd>←</kbd> か <kbd>→</kbd> で舵を切り、落下点を緑にします。'+(TUT.miss?'<br><b>いまのは当たりました。もう1発来ます。早めに舵を切ります。</b>':TUT.sv&&!TUT.th?'<br><b>緑になりました。そのまま着弾を待ちます。</b>':''),keys:['←','→'],tg:['act:rud:1','act:rud:-1',gdLens],
    setup:()=>{TUT.dg=0;TUT.miss=0;gdSalvo()},keep:()=>{const v=S.salvos.find(s=>s.gd);if(v){TUT.th=hfxThreat(v);return}if(!TUT.sv)return;TUT.sv=0;if(TUT.th){TUT.miss=1;gdSalvo()}else TUT.dg=1},ok:()=>TUT.dg===1},
  {see:1,t:'敵は先を読んでくる',h:'敵は、同じ動きを続ける船の先を読んで撃ちます。<br>敵の発砲の光を見たら、舵を切ります。',tg:gdLens,setup:()=>{if(sh.rudder)panelAct('rud:0')}},
  {t:'敵艦をおして、目標を伝える',h:()=>'海図の敵艦をおすと、戦闘の役に目標が伝わります。'+gdNear(),tg:gdEnemy,ok:()=>!!S.des},
  {see:1,t:'沈めた艦の印',h:'沈めた艦の位置には、×の印が残ります。',tg:gdGraveRect,setup:gdGrave},
  {see:1,t:'目標の指示と、艦内の警報',h:'上の窓に伝えた目標、下の窓に火災・浸水の警報が出ます。',tg:()=>({x:18,y:CH-CON.bot-16+20,w:320,h:160})}]}},

{id:'eng',n:'機関',sub:'レバー・修理のコマンド・非常出力・圧力弁・煙幕・燃料タンク・ボイラーの圧力',min:4,scr:'battle',role:'eng',steps:S=>{const SH=S.SH,sh=S.ship,E=SH.engines[0],R=id=>S.rooms[id],N=id=>SH.byId[id].n;return[
  {see:1,t:'機関の仕事',h:'速力を出し、熱と燃料を見はり、機関を直す役です。<br>左の速力通信機の赤い針が、艦橋の指示です。',tg:'cv:8,4,1350,262'},
  {t:'レバーを艦橋の指示（全速）に合わせる',h:'<kbd>↑</kbd> を押すか、文字盤の「全速」をおして、赤い針に合わせます。',keys:['↑'],tg:'act:th:4',setup:()=>{sh.order=4;say(S,'helm','機関、全速。')},ok:()=>sh.th===4},
  {see:1,t:'機関系統図',h:'燃料タンクからスクリューまでのつながりです。こわれた装置はここに出ます。',tg:'cv:8,272,1050,258'},
  {t:'修理の報告に答える（↑→↓←）',h:'修理の報告が来ます。札の矢印と同じ順に、矢印キーを打ちます。',keys:['↑','→','↓','←'],tg:()=>GD.rep&&gdNow()-GD.rep.t<250?GD.rep:{x:918,y:288,w:440,h:150},setup:()=>{R(E).dev.pipe=20},ok:()=>R(E).dev.pipe>=50},
  {t:'非常出力を使う',h:'「非常出力」のスイッチを上げると、'+DATA.boost.time+'秒のあいだ出力が上がります。熱も早く上がります。',tg:'act:boost',ok:()=>sh.boost>0},
  {t:'圧力弁をひらいて熱を下げる',h:'圧力弁の右（▶）を3回おして、30%までひらきます。<br>熱が下がり、出力は少し減ります。',tg:'act:rv:10',ok:()=>(sh.rv||0)>=30},
  {t:'圧力弁をしめて、出力をもどす',h:'左（◀）をおして、弁をしめます。全速なら30%くらいでつり合います。',tg:'act:rv:-10',ok:()=>(sh.rv||0)<=10},
  {t:'煙幕を張る',h:'「煙幕」のスイッチを上げると、'+DATA.screen.time+'秒のあいだ煙幕を張ります。',tg:'act:smoke',ok:()=>sh.smoke>0},
  {t:'もれたタンクを切りかえる',h:()=>'使っている'+(TUT.tk0+1)+'番の燃料タンクがもれています。系統図で、別の番号のタンクをおして切りかえます。',tg:()=>ENGTK.filter((r,i)=>i!==TUT.tk0),setup:()=>{TUT.tk0=sh.tank;sh.tanks[sh.tank].leak=true},ok:()=>sh.tank!==TUT.tk0},
  {t:'タンクのもれを直す',h:'もれの報告が来ます。札の矢印と同じ順に、矢印キーを打って、もれを止めます。',keys:['↑','→','↓','←'],tg:()=>GD.rep&&gdNow()-GD.rep.t<250?GD.rep:{x:918,y:288,w:440,h:150},ok:()=>!sh.tanks.some(t=>t.leak)},
  {see:1,t:'ボイラーの圧力と水位',h:'圧力と水位を両方とも緑の帯に保つと「良い蒸気」になり、出力が最大'+Math.round(DATA.boiler.k*100)+'%上がります。',tg:()=>({x:DUTY.bx,y:DUTY.by,w:DUTY.bw,h:158})},
  {t:'燃料の弁で、圧力を緑の帯に入れる',h:()=>'燃料の弁の ▶ でひらくと圧力が上がり、◀ でしめると下がります。<br>緑の帯（'+DATA.boiler.green[0]+'〜'+DATA.boiler.green[1]+'）に入れます。',
    tg:()=>{const b=boilerOf(S),G=DATA.boiler.green;return b.p<G[0]?'act:bv:f:1':b.p>G[1]?'act:bv:f:-1':['act:bv:f:-1','act:bv:f:1']},keep:()=>{const b=boilerOf(S);if(b.p>96)b.p=96},ok:()=>{const b=boilerOf(S),G=DATA.boiler.green;return b.man&&b.p>=G[0]+3&&b.p<=G[1]-3}},
  {t:'給水の弁で水位を保ち、良い蒸気にする',h:'給水の弁で、水位を緑の印の間に保ちます。<br>「出力」が ＋'+Math.round(DATA.boiler.k*50)+'% 以上になるまで保ちます。',
    tg:()=>{const b=boilerOf(S),B=DATA.boiler;return b.p<B.green[0]?'act:bv:f:1':b.p>B.green[1]?'act:bv:f:-1':b.w<B.water[0]?'act:bv:w:1':b.w>B.water[1]?'act:bv:w:-1':{x:DUTY.bx,y:DUTY.by,w:DUTY.bw,h:158}},setup:()=>{const b=boilerOf(S);b.w=DATA.boiler.water[0]-10;b.q=0},keep:()=>{const b=boilerOf(S);if(b.p>96)b.p=96},ok:()=>boilerOf(S).q>=.5},
  {see:1,t:'水兵にまかせる',h:'「まかせる」をおすと、水兵が弁を調整します（「自動（水兵）」と出ます）。',tg:'act:bauto'},
  {see:1,t:'動力の配分',h:'機関の力を、推進（スクリュー）・砲塔（砲）・ポンプに分けます。',tg:'acts:sh:'},
  {see:1,t:'機関班の人数',h:'人の形は機関班の水兵です。赤い×は負傷・戦死した人です。<br>下の［−1　役のアイコン　＋1］で、ほかの役へ応援を出します。',tg:'acts:sup:'}]}},

{id:'gun',n:'戦闘',sub:'砲塔をえらぶ・目標を追う・撃つ・弾種・対空砲火',min:4,scr:'battle',role:'gun',steps:S=>{const SH=S.SH,T2=SH.turrets[1]||SH.turrets[0];return[
  {see:1,t:'戦闘の仕事',h:'主砲を撃ち、対空砲火の向きを決める役です。上の窓が照準器です。',tg:()=>({x:17,y:31,w:CW-16-360-26-10+18,h:Math.min(300,CH-CON.bot-28-226)+18}),setup:()=>tutEnemy(S,60,5500)},
  {see:1,t:'伝声管',h:'艦橋からの目標の指示が、ここに出ます。',tg:()=>{const H=Math.min(300,CH-CON.bot-28-226);return{x:22,y:40+H+12,w:CW-16-360-26-10+10,h:34}}},
  {t:'2番砲塔をえらぶ',h:'「砲塔」のつまみの「2番」をおします。',tg:'act:sel:'+T2,ok:()=>S.sel===T2},
  {t:'砲を敵艦の方へ回す',h:()=>'<kbd>←</kbd><kbd>→</kbd> で砲を回し、照準器のまんなかに敵艦を入れます。'+gdNear(),keys:['←','→'],tg:()=>{const e=S.enemies.find(e=>e.kind==='ship'),T=S.tur[S.sel];if(!e||!T)return['act:aim:-1','act:aim:1'];const d=n180(relOf(S,e).brg-T.want);return d>0?'act:aim:1':'act:aim:-1'},
    ok:()=>{if(S.lock)return true;const e=S.enemies.find(e=>e.kind==='ship'),T=S.tur[S.sel];return !!e&&!!T&&Math.abs(n180(relOf(S,e).brg-T.want))<4}},
  {t:'「追尾」のスイッチを入れる',h:'「追尾」をおすか <kbd>T</kbd> を押すと、向きと距離が自動で合います。',keys:['T'],tg:'act:lock',ok:()=>!!S.lock},
  {t:'撃つ',h:'「撃て」をおすか、<kbd>スペース</kbd> を押して撃ちます。',keys:['スペース'],tg:'act:fire',setup:()=>{TUT.s0=S.shots||0},ok:()=>(S.shots||0)>TUT.s0},
  {t:'弾種をかえるよう整備にたのむ',h:'「徹甲」（装甲を貫く）か「榴弾」（火災を起こす）をおして、いまとちがう弾をたのみます。',tg:()=>TUT.am0==='AP'?'act:req:HE':TUT.am0==='HE'?'act:req:AP':['act:req:AP','act:req:HE'],setup:()=>{TUT.am0=S.tur[S.sel]&&S.tur[S.sel].ammo},ok:()=>{const T=S.tur[S.sel];return !!T&&(T.req&&T.req!==TUT.am0||T.ammo!==TUT.am0)}},
  {t:'対空砲火の向きを決める',h:'「対空砲火の向き」のつまみで、いまとちがう向きをおします。',tg:'acts:aa:',setup:()=>{TUT.aa0=S.aaSector},ok:()=>S.aaSector!==TUT.aa0},
  {see:1,t:'斉射と連続',h:'<kbd>F</kbd> 斉射（全部の砲塔）　<kbd>G</kbd> 連続（装填のたびに撃つ）　<kbd>Z</kbd> 倍率',tg:['act:salvo','act:salvoOn','acts:scz:']}]}},

{id:'mech',n:'整備',sub:'3つの班の人数・優先の区画・被害の見張り盤・修理のコマンド・区画の閉鎖・弾薬庫に注水',min:4,scr:'battle',role:'mech',
  // 練習では、火がほかの区画へ燃えうつらないようにする（練習に使う居住区と弾薬庫だけが燃える）
  tick:S=>{const low=S.SH.rooms.filter(x=>x.t==='berth'),B1=(low[0]||S.SH.rooms[0]).id,MG=S.SH.mags[0];for(const r of S.SH.rooms)if(r.id!==B1&&!(r.id===MG&&TUT.mg)&&S.rooms[r.id].fire>0)S.rooms[r.id].fire=0},steps:S=>{const SH=S.SH,R=id=>S.rooms[id],N=id=>SH.byId[id].n;
  const low=SH.rooms.filter(x=>x.t==='berth'),B1=(low[0]||SH.rooms[0]).id,B2=(low[1]||low[0]||SH.rooms[1]).id,BR=SH.bridge,MG=SH.mags[0];return[
  {see:1,t:'整備の仕事',h:'応急班（消火・防水・修理の3つの班）を指揮して、船を沈ませない役です。',tg:'cv:150,200,1000,280'},
  {see:1,t:'3つの班',h:'<span style="color:#e0603a">消火班</span>は火災、<span style="color:#3f8fd0">防水班</span>は水もれ、<span style="color:#d9a13a">修理班</span>は装置を受け持ちます。<br>足りない班は赤い字で出ます。',tg:'acts:grp:'},
  {t:'消火班の人数を増やす',h:'<b>'+N(B1)+'</b>で火災です。<br>ほかの班の［−］で人を予備にもどし、消火班の［＋］で2人増やします。',tg:()=>dcgFree(S)>0?'act:grp:fire:1':(S.dc.grp.rep>0?'act:grp:rep:-1':'act:grp:flood:-1'),setup:()=>{dcgOf(S);TUT.gf=S.dc.grp.fire;R(B1).fire=30},keep:()=>{if(R(B1).fire<20)R(B1).fire=26},ok:()=>S.dc.grp.fire>=TUT.gf+2},
  {t:'火が消えるまで待つ',h:'区画の赤い色が消えるまで待ちます。',tg:()=>gdRoom(B1),dim:0,ok:()=>R(B1).fire<=0},
  {see:1,t:'被害のまとめ（報告用）',h:'被害の重い区画の順の一覧です。<br>「全員に報告する」で、ほかの役に声で伝えます。',tg:()=>({x:DUTY.wx,y:DUTY.wy+(DUTY.wh||84)+10,w:DUTY.ww,h:200})},
  {see:1,t:'被害の見張り盤',h:'新しい火災や穴の知らせが出ます（'+DATA.watch.time+'秒で消えます）。<br>消える前におすと「すばやい初動」になります。',tg:()=>({x:DUTY.wx,y:DUTY.wy,w:DUTY.ww,h:96})},
  {t:'知らせをおして、すばやい初動',h:'<b>'+N(B1)+'</b>で、また火災です。<br>見張り盤の知らせか、図の区画をおします。',tg:()=>{const b=gdRes('acts:wgo:');return b.length?'acts:wgo:':gdRoom(B1)},
    setup:()=>{S.dc.orders[B1]=0;delete watchOf(S).pf[B1];R(B1).first=null;R(B1).fire=25},keep:()=>{const W=watchOf(S),f=R(B1).first;if(!(f&&f.until>S.t)&&!W.L.some(a=>a.id===B1)){S.dc.orders[B1]=0;delete W.pf[B1];R(B1).fire=Math.max(R(B1).fire,25)}},ok:()=>{const f=R(B1).first;return !!f&&f.until>S.t}},
  {t:'図の区画をおして、優先を決める',h:'<b>'+N(BR)+'</b>の舵輪がこわれました。<br>図の区画をおして、★優先にします。',tg:()=>gdRoom(BR)||'act:pri:'+BR,setup:()=>{R(BR).dev.br_helm=0},ok:()=>!!(S.dc.pri&&S.dc.pri[BR])||R(BR).dev.br_helm>=50},
  {t:'修理の報告に答える（↑→↓←）',h:'札の矢印と同じ順に、矢印キーを打ちます。',keys:['↑','→','↓','←'],tg:()=>GD.rep&&gdNow()-GD.rep.t<250?GD.rep:gdRoom(BR),ok:()=>R(BR).dev.br_helm>=50},
  {t:'浸水した区画を閉鎖する',h:'<b>'+N(B2)+'</b>に水が入っています。<br>区画の右上の「閉鎖」をおします。',tg:()=>gdBtnIn('閉鎖',B2)||gdRoom(B2),setup:()=>{const r=SH.byId[B2];R(B2).water=100*r.nc*.55;R(B2).leak=true;selRoom=B2},keep:()=>{if(!(S.seal&&S.seal[B2]))selRoom=B2},ok:()=>!!(S.seal&&S.seal[B2])},
  {t:'弾薬庫の火災に注水する',h:'<b>'+N(MG)+'</b>が燃えています。<br>赤い「注水する」をおします（その弾は使えなくなります）。',tg:()=>{const b=gdRes('btn:注水する');return b.length?'btn:注水する':gdRoom(MG)},setup:()=>{TUT.mg=1;R(MG).fire=30},keep:()=>{if(!R(MG).wetMag&&R(MG).fire<15)R(MG).fire=28},ok:()=>!!R(MG).wetMag},
  {see:1,t:'予備・弾運び・担架係',h:'「予備」は、どの班にも入っていない人です。<br>弾運び・担架係は、ふだん准士官が決めます。',tg:['acts:dca:','acts:dcm:','act:dcauto']},
  {see:1,t:'現場で指揮する',h:'士官が作業中の区画で立ち止まると、作業が'+DATA.lead.k+'倍の速さになります。'},
  {see:1,t:'自分で歩いて手伝う',h:'<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> で歩き、火災やこわれた装置の前で <kbd>F</kbd> を押すと、自分で手伝えます。'}]}},

{id:'design',n:'設計の画面の見かた',sub:'船を造る①　ユニットの一覧・性能・チェック',min:2,scr:'design',steps:()=>[
  {see:1,t:'船の設計',h:'船体のマスにユニット（部屋）を置いて、船を設計します。',tg:'cv:150,200,1070,250'},
  {see:1,t:'艦の種類と型',h:'艦の種類と型をえらびます。持っていない型は、造船所で研究します。',tg:['dom:#dtop .tab.sm','dom:#dtpl']},
  {see:1,t:'ユニットの一覧',h:'カードをおしてえらび、マスをおして置きます。<br>マウスを合わせると、説明が出ます。',tg:'dom:#pal'},
  {see:1,t:'性能',h:'重さ・速力・水兵・寝床などです。重いほど遅くなります。',tg:'cv:10,8,402,202'},
  {see:1,t:'チェック',h:'赤い ✗ がなくなると出撃できます。<br>マウスを合わせると、理由が出ます。',tg:'dom:#chk'},
  {see:1,t:'やり直しのボタン',h:'左の矢印（1つもどす）で1手前にもどります。まるい矢印（最初の船にもどす）で、その型のはじめの配置にもどります。ごみ箱は全部外します。',tg:['dom:#undo','dom:#dreset','dom:#clear']},
  {see:1,t:'設計の保存',h:'設計は自動で保存され、✓ が出ます。「艦名」で名前を付けられます。',tg:'dom:#dsv'},
  {see:1,t:'造船所（改装）',h:'造船所で名声ポイントを使って改装すると、艦が強くなります。',tg:'dom:#dyard'},
  {see:1,t:'この船で出撃',h:'チェックがそろったら、この船で出撃できます。',tg:'dom:#go'}]},

// ---- 船を造る②：ユニットの置き方（練習用の巡洋艦で、じっさいに置く・外す・もどす・はしご・隔壁） ----
// sample：練習用の船（DES.classes のキー）。練習のあいだだけこの船にし、終わると自分の設計にもどす
{id:'dplace',n:'ユニットの置き方',sub:'船を造る②　置く・動かす・外す・はしご・隔壁',min:4,scr:'design',sample:'cr',steps:()=>{
  // 練習の場所：最初の船から、対空砲座1つ・はしご1つ・隔壁1つを外しておき、同じ所に置きなおしてもらう
  const A=DSG.units.findIndex(u=>u.t==='aa'),ua=Object.assign({},DSG.units[A]),H=Object.assign({},DSG.hatches[0]),W=Object.assign({},DSG.walls[0]);
  DSG.units.splice(A,1);DSG.hatches.splice(0,1);DSG.walls.splice(0,1);sel=-1;hold=null;changed();
  const at=()=>DSG.units.findIndex(u=>u.t==='aa'&&u.c===ua.c&&u.r===ua.r),cell=()=>({x:cx(ua.c),y:cy(ua.r),w:CELL,h:CELL});
  const hasH=()=>DSG.hatches.some(h=>h.c===H.c&&h.r===H.r),hasW=()=>DSG.walls.some(w=>w.c===W.c&&w.r===W.r),card=k=>'dom:#pal [data-k="'+k+'"]',show=k=>()=>gdCard(k);
  return[
  {see:1,t:'練習用の船で練習します',h:'練習用の巡洋艦で行います。あなたの設計は、終わると元にもどります。',tg:()=>gdHull()},
  {t:'一覧から「対空砲座」をえらぶ',h:'下の一覧の「対空砲座」のカードをおします。',tg:card('aa'),setup:show('aa'),ok:()=>!!hold&&hold.t==='aa'},
  {t:'光っているマスに置く',h:'光っているマスをおして置きます。置けない所は赤くなります。',tg:cell,ok:()=>at()>=0},
  {t:'置くのをやめる',h:'<kbd>Esc</kbd> を押すか、まんなかの「やめる」をおします。',keys:['Esc'],tg:'dom:#mid [data-a="cancel"]',ok:()=>!hold},
  {t:'置いた対空砲座をえらぶ',h:'置いたユニットをおすと、えらべます。',tg:cell,ok:()=>sel>=0&&sel===at()},
  {see:1,t:'えらんだユニットの欄',h:'まんなかの欄で、装甲・形・大きさを決めたり、「動かす」「外す」をおしたりします。',tg:'dom:#mid'},
  {t:'外す',h:'まんなかの「外す」をおすか、<kbd>Delete</kbd> を押して外します。',keys:['Delete'],tg:'dom:#mid [data-a="del"]',ok:()=>at()<0},
  {t:'「1つもどす」で元にもどす',h:'上の左向きの矢印（1つもどす）をおして、もどします。',tg:'dom:#undo',ok:()=>at()>=0},
  {see:1,t:'動かす・回す',h:'置いたユニットは、ドラッグで動かせます。<kbd>R</kbd> で回せます。',tg:cell},
  {t:'「はしご」をえらぶ',h:'上下の段は「はしご」で行き来します。一覧の「はしご」をおします。',tg:card('_hatch'),setup:show('_hatch'),ok:()=>dmode==='hatch'||hasH()},
  {t:'光っている境目に、はしごを置く',h:'光っている境目（よこの線）をおします。',tg:()=>({x:cx(H.c)+3,y:cy(H.r)-13,w:CELL-6,h:26}),ok:hasH},
  {t:'「隔壁」をえらぶ',h:'隔壁は、浸水と火災を止める壁です。一覧の「隔壁」をおします。',tg:card('_wall'),setup:show('_wall'),ok:()=>dmode==='wall'||hasW()},
  {t:'光っている境目に、隔壁を立てる',h:'光っている境目（たての線）をおします。',tg:()=>({x:cx(W.c)-13,y:cy(W.r)+3,w:26,h:CELL-6}),ok:hasW},
  {t:'隔壁をやめる',h:'<kbd>Esc</kbd> を押すか、「隔壁をやめる」をおします。',keys:['Esc'],tg:'dom:#mid [data-a="wallend"]',ok:()=>dmode==='build'},
  {see:1,t:'歩いて行けるか',h:'扉が向かい合う所で行き来できます。上下は、はしごか階段です。<br>艦橋から行けないユニットは赤くなります。',tg:'dom:#chk'},
  {see:1,t:'図の大きさ',h:'右下の ＋・－ で図の大きさを変えます。「全体」で船全体にもどります。',tg:()=>({x:CW-154,y:CH-44,w:150,h:38})}]}},

// ---- 船を造る③：ユニットの働きとつながり（練習用の巡洋艦の上で、ユニットを光らせて説明する） ----
{id:'dunits',n:'ユニットの働きとつながり',sub:'船を造る③　必須のユニット・弾と燃料の道・となり合わせの効果',min:5,scr:'design',sample:'cr',steps:()=>{
  const U=(...ts)=>()=>gdUnits(ts),C=(...ks)=>()=>gdCard(ks[0]),A=DES.adj,pct=v=>Math.round(Math.abs(1-v)*100);
  const both=(...ts)=>()=>{const r=gdUnits(ts);return r.length?r:ts.map(k=>'dom:#pal [data-k="'+k+'"]')};
  return[
  {see:1,t:'ユニットには役目があります',h:'光っているユニットの働きと、つながりを順に見ます。',tg:()=>gdHull()},
  {see:1,t:'艦橋（必須・1つ）',h:'操艦の持ち場です。必ず1つ、上が空いた所に置きます。',tg:both('bridge'),setup:C('bridge')},
  {see:1,t:'機関室と燃料タンク（必須）',h:'機関室が多いほど速く、重くなります。どちらも甲板より下に置きます。',tg:both('engine','tank'),setup:C('engine')},
  {see:1,t:'つながり①　燃料の道',h:'機関室と燃料タンクは、となり合わせ（直結）にします。<br>はなれると燃料管が通り、裂けると力が'+Math.round(A.pipe.pow*100)+'%に落ちます。',tg:both('engine','tank'),setup:C('tank')},
  {see:1,t:'主砲塔',h:'上の段が砲塔、下が給弾室です。上が空いた所に置きます。<br>前後に高い物があると、その向きには撃てません。',tg:both('turret'),setup:C('turret')},
  {see:1,t:'つながり②　弾の道（弾薬庫 → 揚弾機 → 主砲塔）',h:'弾薬庫はいちばん下の段に置き、揚弾機で主砲塔とつなぎます。<br>砲弾は、はしごでは運べません。',tg:both('mag','hoist','turret'),setup:C('mag')},
  {see:1,t:'つながり③　弾薬庫と機関室をとなりにしない',h:'弾薬庫と機関室をとなりにすると、火が広がる確率が'+A.magHot.spread+'倍です。あいだをあけます。',tg:both('mag','engine'),setup:C('mag')},
  {see:1,t:'居住区（寝床）',h:'水兵の寝床です。足りないと出撃できません。',tg:both('berth'),setup:C('berth')},
  {see:1,t:'つながり④　食堂は居住区のとなりに',h:'食堂を居住区のとなりに置くと、乗員の歩く速さが'+pct(A.mess.walk)+'%上がります。',tg:both('mess','berth'),setup:C('mess')},
  {see:1,t:'応急班の詰所（必須）・ポンプ室',h:'詰所は応急班が待つ所です。1つは必ず置きます。前・まんなか・後ろに分けて置きます。<br>ポンプ室は、水をくみ出します。',tg:both('shop','pump'),setup:C('shop')},
  {see:1,t:'つながり⑤　医務室は詰所のとなりに',h:'医務室を詰所のとなりに置くと、担架で運ぶ速さが'+A.sick.carry+'倍です。',tg:both('sickbay','shop','morgue'),setup:C('sickbay')},
  {see:1,t:'発電機室・換気室',h:'発電機室がこわれると停電します。換気室は煙を外へ出します。',tg:both('gen','vent','vtower','duct'),setup:C('gen')},
  {see:1,t:'バラストタンク',h:'水を入れて傾きをもどすタンクです。前と後ろの両方に置きます。',tg:both('ballast'),setup:C('ballast')},
  {see:1,t:'対空砲座・魚雷発射管',h:'対空砲座は航空機を撃ちます。前後左右に散らします。<br>魚雷発射管は駆逐艦だけです。',tg:both('aa'),setup:C('aa')},
  {see:1,t:'指揮所と艦長室',h:'戦闘指揮所・応急指揮所は士官の持ち場です。艦長室があると作業が5%速くなります。',tg:both('cic','dcc','cabin'),setup:C('cic')},
  {see:1,t:'通路・隔壁・装甲',h:'通路は歩く道（0t）、隔壁は浸水と火災を止めます。装甲は厚いほど重くなります。',tg:both('corridor'),setup:C('corridor')},
  {see:1,t:'重さと速力・釣り合い',h:'重いほど遅くなります。重い物は前後にかたよらせず、上に積みすぎないようにします。',tg:'cv:10,8,402,202'},
  {see:1,t:'まとめ',h:'① 必須：艦橋・機関室・燃料タンク・弾薬庫・寝床<br>② 燃料は直結、弾は揚弾機、弾薬庫と機関室ははなす<br>③ 全部のユニットへ、艦橋から歩いて行けるようにする',tg:'dom:#chk'}]}},

{id:'menu',n:'メニューの歩きかた',sub:'物語・自由に出撃・造船所・乗員・キャラメイク',min:2,scr:'menu',steps:()=>{const grp=k=>()=>{MENU_GRP=k;if(typeof menuShowGrp==='function')menuShowGrp()};return[
  {see:1,t:'シングル／マルチ',h:'1人で遊ぶか、2〜4人で1隻を動かすかをえらびます。',tg:['dom:#mGo','dom:#mMulti'],setup:grp(null)},
  {see:1,t:'準備する',h:'船や乗員を整える所です。シングル・マルチのどちらからも入れます。',tg:'dom:#mPrep',setup:grp('go')},
  {see:1,t:'物語を進める',h:'えらんだ海軍の物語を、海図の上で進めます。',tg:'dom:#mNavy',setup:grp('go')},
  {see:1,t:'自由に出撃',h:'船・目標・難しさをえらんで、1回だけ戦います。マルチプレイもここです。',tg:'dom:#mSail',setup:grp('go')},
  {see:1,t:'チュートリアル',h:'練習の一覧です。いつでもやり直せます。',tg:'dom:#mTut',setup:grp('go')},
  {see:1,t:'船を造る',h:'船体にユニットを置いて、自分の船を設計します。',tg:'dom:#mBuild',setup:grp('prep')},
  {see:1,t:'造船所',h:'経験で艦を研究し、名声ポイントで改装します。',tg:'dom:#mYard',setup:grp('prep')},
  {see:1,t:'乗員を鍛える',h:'役ごとの経験で、水兵に技を身につけさせます。',tg:'dom:#mSkill',setup:grp('prep')},
  {see:1,t:'キャラメイク',h:'あなたの士官の顔を決めます。',tg:'dom:#mChar',setup:grp('prep')},
  {see:1,t:'設定とクレジット',h:'右上は設定、右下はクレジット（素材の作者）です。',tg:['dom:#mSet','dom:#mCred'],setup:grp(null)}]}}
];

// ===== 進み具合の保存 =====
function gdDone(){try{return JSON.parse(localStorage.getItem('bsc_tut')||'{}')||{}}catch(e){return{}}}
function gdMark(id){const d=gdDone();d[id]=1;try{localStorage.setItem('bsc_tut',JSON.stringify(d))}catch(e){}}
// 設計の画面から始めたときは、船を造る練習の中から次をえらぶ
function gdNextId(dz){const d=gdDone(),L=GD_LESSONS.find(l=>!d[l.id]&&(!dz||l.scr==='design'));return L?L.id:null}

// ===== 画面の部品（暗くする幕・光る枠・吹き出し） =====
(function(){const st=document.createElement('style');st.textContent=`
#gdSvg{position:fixed;inset:0;width:100vw;height:100vh;z-index:9995;pointer-events:none;display:none}
#gdSvg .dim{fill:#02060c;fill-rule:evenodd;transition:fill-opacity .25s}
#gdSvg .ring{fill:none;stroke:#ffd27a;stroke-width:3;animation:gdRing 1.1s ease-in-out infinite;filter:drop-shadow(0 0 6px rgba(255,210,122,.9))}
#gdSvg .ring.ok{stroke:#7dfc9a;animation:none;filter:drop-shadow(0 0 6px rgba(125,252,154,.9))}
@keyframes gdRing{0%,100%{stroke-opacity:1;stroke-width:3}50%{stroke-opacity:.45;stroke-width:5}}
#gdBub{position:fixed;z-index:9996;display:none;box-sizing:border-box;width:25em;padding:.85em 1em .8em;font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;font-size:14px;line-height:1.65;color:#f4ecd8;
 background:linear-gradient(180deg,#3a2c12,#1d160a);border:2px solid #d9a83a;border-radius:.6em;box-shadow:0 0 0 1px #5a4316,0 .7em 2em rgba(0,0,0,.65)}
#gdBub.big{width:30em;text-align:center}
#gdBub .gh{display:flex;justify-content:space-between;align-items:center;font-size:.82em;color:#d9b76a;letter-spacing:.06em;margin-bottom:.25em}
#gdBub .gbar{flex:1;height:.3em;margin:0 .8em;background:rgba(255,255,255,.12);border-radius:.2em;overflow:hidden}#gdBub .gbar i{display:block;height:100%;background:#e0a93b}
#gdBub .gt{font-size:1.14em;font-weight:bold;color:#ffe2a0;margin-bottom:.2em}
#gdBub .gt .do{display:inline-block;font-size:.72em;padding:.05em .55em;margin-right:.5em;border-radius:.3em;background:#c98d22;color:#1b1206;vertical-align:.12em}
#gdBub .gt .see{background:#3f6b8f;color:#eaf4ff}
#gdBub .gb{font-size:.96em;color:#f4ecd8}
#gdBub kbd{display:inline-block;min-width:1.3em;padding:0 .4em;margin:0 .12em;text-align:center;font:inherit;font-weight:bold;font-size:.92em;color:#1b1206;background:linear-gradient(180deg,#fff6dc,#d9c79a);border:1px solid #6b5a2e;border-bottom-width:3px;border-radius:.3em}
#gdBub .gk{margin-top:.5em;font-size:.85em;color:#d9b76a}
#gdBub .gf{display:flex;align-items:center;gap:.5em;margin-top:.7em}
#gdBub .gf .sp{flex:1;font-size:.82em;color:#bda66f}
#gdBub.big .gf{justify-content:center;flex-wrap:wrap}
#gdBub button{font:inherit;font-size:.92em;padding:.35em .9em;border-radius:.3em;cursor:pointer;border:1px solid #6b5a2e;background:rgba(0,0,0,.35);color:#e9dcb8}
#gdBub button:hover{border-color:#ffd98a}
#gdBub button.go{border-color:#ffd98a;background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;font-weight:bold}
#gdBub button.q{border:none;background:none;color:#a8946a;text-decoration:underline;padding:.35em .3em}
#gdBub .okm{color:#8ff0a4;font-weight:bold}
#gdBub .arw{position:absolute;width:1em;height:1em;background:#2c210d;border:2px solid #d9a83a;transform:rotate(45deg)}
#gdBub .arw.b{border-left:none;border-top:none}#gdBub .arw.t{border-right:none;border-bottom:none;background:#3a2c12}
#gdBub .arw.l{border-right:none;border-top:none}#gdBub .arw.r{border-left:none;border-bottom:none}
#title .gdl{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:1180px}
#title.gdT h1{font-size:44px!important;margin-top:-30px}
#title .gdl .mb{width:auto!important;min-height:92px!important;padding:8px 14px!important;font-size:12px!important;line-height:1.5!important;position:relative}
#title .gdl .mb b{font-size:19px!important;margin:2px 0 3px!important;display:block}
#title .gdl .mb{border-color:#8a6a2a!important;box-shadow:inset 0 0 0 1px rgba(255,214,140,.12)!important}
#title .gdl .mb.next{border-color:#ffd27a!important;box-shadow:0 0 0 1px #ffd27a,0 0 18px rgba(224,169,59,.35)!important}
#title .gdl .mb .ck{position:absolute;right:10px;top:8px;font-size:12px;color:#8ff0a4;font-weight:bold}
#title .gdl .mb .nx{position:absolute;right:10px;top:8px;font-size:12px;color:#1b1206;background:#e0a93b;border-radius:3px;padding:0 6px;font-weight:bold}`;document.head.appendChild(st);
  const NS='http://www.w3.org/2000/svg',sv=document.createElementNS(NS,'svg');sv.id='gdSvg';sv.innerHTML='<path class="dim"/><g class="rings"></g>';document.body.appendChild(sv);GD.svg=sv;
  const b=document.createElement('div');b.id='gdBub';document.body.appendChild(b);GD.el=b;
  for(const ev of ['mousedown','mouseup','click','pointerdown','touchstart'])b.addEventListener(ev,e=>e.stopPropagation())})();
function gdHide(){if(GD.svg.style.display!=='none'){GD.svg.style.display='none';GD.el.style.display='none';GD.key=''}}
function gdScale(){const a=document.getElementById('app');return a?Math.max(.7,Math.min(1.8,a.getBoundingClientRect().width/1366)):1}

// ===== 練習を始める・進める・やめる =====
// 練習用の船にする前の、自分の設計をとっておく（端末にも残し、練習の途中でページを閉じても次に開いたときにもどす）
function gdSampleOn(k){k=tplLive(k);if(!GD.bak){GD.bak=JSON.stringify(DSG);try{localStorage.setItem('bsc_tut_bak',GD.bak)}catch(e){}}DSG=fresh(k);sel=-1;hold=null;if(dmode!=='build')setMode('build');changed()}
function gdSampleOff(){if(!GD.bak)return;const b=GD.bak;GD.bak=null;try{localStorage.removeItem('bsc_tut_bak')}catch(e){}
  try{DSG=JSON.parse(b)}catch(e){return}sel=-1;hold=null;undoS.length=0;if(dmode!=='build')setMode('build');changed();drawMid()}
(function(){let b=null;try{b=localStorage.getItem('bsc_tut_bak')}catch(e){}if(!b)return;try{const d=JSON.parse(b);if(d&&d.hull&&d.units){localStorage.setItem(DKEY,b);DSG=dLoad();changed()}}catch(e){}try{localStorage.removeItem('bsc_tut_bak')}catch(e){}})();
function gdStart(id){const L=GD_LESSONS.find(l=>l.id===id)||GD_LESSONS[0],t=$('title');GD.key='';GD.okT=0;GD.from=t.style.display==='none'&&scr==='design'?'design':'menu';gdPick(false);gdSampleOff();
  if(L.scr==='battle'){if(!GD.bak0)GD.bak0={auto:{...auto},role,range:HV.range};t.style.display='none';SAIL=fresh(tplLive('cr'));MENU_BACK=false;goBattle('practice');const r=L.role;TUT={id:L.id,role:r,i:-1,L,steps:[],key:''};
    for(const k of ROLES){auto[k]=k!==r;shipView[k]=false}if(r==='eng'){const hb=bots.helm;bots.helm=S=>{const o=S.ship.order;hb(S);S.ship.order=o}}
    role=r;HV.range=9000;PCF.on=true;buildTabs();buildPanel();TUT.steps=L.steps(S);say(S,'sys','練習：'+L.n+'。光っている所と、そばの説明のとおりに操作します。')}
  else if(L.scr==='design'){t.style.display='none';if(scr==='battle')toDesign();if(L.sample)gdSampleOn(L.sample);else if(dmode!=='build')setMode('build');TUT={id:L.id,role:null,i:-1,L,steps:L.steps(),key:''}}
  else{if(scr==='battle')toDesign();MENU_GRP=null;showMenu();TUT={id:L.id,role:null,i:-1,L,steps:L.steps(),key:''}}
  gdGo(0)}
function gdGo(i){if(!TUT)return;TUT.i=i;GD.okT=0;GD.key='';const s=TUT.steps[i];
  if(!s){gdMark(TUT.id);if(TUT.L.scr==='battle'&&typeof paused!=='undefined'&&!ESCM.open){paused=false;$('pause').textContent='一時停止'}return}
  if(s.setup)try{s.setup()}catch(e){}
  if(TUT.L.scr==='battle'&&typeof paused!=='undefined'&&!ESCM.open){paused=!!s.see;$('pause').textContent=paused?'再開':'一時停止'}}
function gdQuit(){const was=TUT;gdHide();if(GD.from==='design'&&scr==='design'){TUT=null;gdSampleOff();return was}if(typeof paused!=='undefined'&&paused&&!ESCM.open){paused=false;$('pause').textContent='一時停止'}
  if(scr==='battle')toDesign();MENU_GRP='go';showMenu('tut');return was}
// 役の画面（持ち場）にもどす
function gdHome(){if(!S||!S.pc||!TUT)return;const r=TUT.role;if(role!==r){role=r;buildTabs();buildPanel()}
  if(!atStation(S,r))panelAct('pc:home');else if(r!=='mech'&&shipView[r]){shipView[r]=false;buildPanel()}}
// いまの手順に合わない画面にいるときの案内（null＝合っている）
function gdGuard(s){if(TUT.L.scr!=='battle'||s.any)return null;const r=TUT.role;
  if(role!==r)return{h:'この練習は「'+ROLE_N[r]+'」の役で行います。<kbd>'+(ROLES.indexOf(r)+1)+'</kbd> を押すか、上の「'+ROLE_N[r]+'」のタブをおしてもどります。',tg:'dom:#tabs [data-r="'+r+'"]'};
  if(auto[r])return{h:'「'+ROLE_N[r]+'」が自動になっています。タブの右の「A」のスイッチを切ります。',tg:'dom:#tabs [data-a="'+r+'"]'};
  if(s.view==='in')return shipView[r]||r==='mech'?null:{h:'<kbd>M</kbd> を押して、艦内の図に出ます。',tg:null};
  if(r!=='mech'&&shipView[r]||!atStation(S,r))return{h:atStation(S,r)?'<kbd>M</kbd> を押して、役の操作の画面にもどります。':'士官が持ち場をはなれています。<kbd>H</kbd> か、下の「持ち場へもどす」をおすと、士官が持ち場へ歩いてもどります。',tg:null,home:1};
  return null}
function gdDoneFlash(){return GD.okT&&gdNow()-GD.okT<650}

// ===== 毎こま：手順が終わったかを見て、幕・枠・吹き出しをかく =====
function gdFrame(){requestAnimationFrame(gdFrame);
  if(GD.bak&&!(TUT&&TUT.L&&TUT.L.sample))gdSampleOff();
  if(!TUT||!TUT.L){gdHide();return}const L=TUT.L,t=document.getElementById('title'),tOn=t&&t.style.display!=='none';
  if(L.scr==='battle'&&(scr!=='battle'||!S||tOn)){gdHide();return}
  if(L.scr==='design'&&(scr!=='design'||tOn)){gdHide();return}
  if(L.scr==='menu'&&(!tOn||!document.getElementById('mGo'))){TUT=null;gdHide();return}
  for(const id of ['mission','fame','yard','navy','setP']){const e=document.getElementById(id);if(e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>2){gdHide();return}}
  const N=TUT.steps.length,s=TUT.steps[TUT.i];
  if(!s){gdDraw({fin:1},[]);return}
  if(L.tick&&!paused)try{L.tick(S)}catch(e){}
  if(s.keep&&!paused)try{s.keep()}catch(e){}
  if(GD.okT){if(gdNow()-GD.okT>=650)gdGo(TUT.i+1)}
  else if(!s.see){let ok=false;try{ok=!!s.ok()}catch(e){}if(ok)GD.okT=gdNow()}
  const s2=TUT.steps[TUT.i];if(!s2){gdDraw({fin:1},[]);return}
  const gq=GD.okT?null:gdGuard(s2);gdDraw(s2,gdRes(gq?gq.tg:s2.tg),gq)}
function gdDraw(s,rects,gq){const sv=GD.svg,B=GD.el,vw=innerWidth,vh=innerHeight,L=TUT.L,N=TUT.steps.length,ok=!s.fin&&!!GD.okT;
  sv.style.display='block';B.style.display='block';B.style.fontSize=(14*gdScale()).toFixed(1)+'px';
  // 幕と枠
  const P=6,R=rects.map(r=>({x:Math.max(2,r.x-P),y:Math.max(2,r.y-P),w:Math.min(vw-4,r.w+2*P),h:Math.min(vh-4,r.h+2*P)}));
  let d='M0 0H'+vw+'V'+vh+'H0Z';for(const r of R)d+='M'+r.x.toFixed(1)+' '+r.y.toFixed(1)+'h'+r.w.toFixed(1)+'v'+r.h.toFixed(1)+'h'+(-r.w).toFixed(1)+'Z';
  const dim=sv.querySelector('.dim');dim.setAttribute('d',d);dim.style.fillOpacity=s.fin?.6:ok?.12:gq?.3:s.dim!==undefined?s.dim:s.see?(R.length?.6:.45):.34;
  const G=sv.querySelector('.rings');while(G.children.length>R.length)G.lastChild.remove();while(G.children.length<R.length){const e=document.createElementNS('http://www.w3.org/2000/svg','rect');e.setAttribute('rx',6);G.appendChild(e)}
  R.forEach((r,i)=>{const e=G.children[i];e.setAttribute('class','ring'+(ok?' ok':''));e.setAttribute('x',r.x);e.setAttribute('y',r.y);e.setAttribute('width',r.w);e.setAttribute('height',r.h)});
  // 吹き出しの中身（変わったときだけ書きなおす）
  let h='',key;const kb=t=>String(t).replace(/<kbd>スペース<\/kbd>/g,'<kbd>スペース</kbd>');
  if(s.fin){key='fin';const dz=GD.from==='design',nx=gdNextId(dz),NL=nx&&GD_LESSONS.find(l=>l.id===nx);
    h=`<div class="gt" style="font-size:1.3em">練習「${L.n}」がおわりました</div><div class="gb">${NL?'よくできました。つぎは「'+NL.n+'」に進みましょう。':dz?'船を造る練習は、これで全部おわりました。自分の船を設計してみましょう。':'全部の練習がおわりました。「物語を進める」か「自由に出撃」で、じっさいに戦ってみましょう。'}</div>
      <div class="gf">${NL?`<button class="go" data-g="next">つぎの練習：${NL.n}</button>`:''}<button data-g="again">もう一度</button><button data-g="list">${GD.from==='design'?'設計の画面にもどる':'練習の一覧へ'}</button></div>`}
  else{const body=gq?gq.h:typeof s.h==='function'?s.h():s.h;key=TUT.i+'|'+(gq?'g':'')+(ok?'k':'')+'|'+body;
    h=`<div class="gh"><span>練習：${L.n}</span><span class="gbar"><i style="width:${Math.round((TUT.i+(ok?1:0))/N*100)}%"></i></span><span>${TUT.i+1} / ${N}</span></div>
      <div class="gt"><span class="do${s.see?' see':''}">${s.see?'見る':'やってみる'}</span>${s.t}</div><div class="gb">${kb(body)}</div>
      <div class="gf">${ok?'<span class="sp okm">✓ できました</span>':gq?`<span class="sp">この画面では進められません</span>${gq.home?'<button class="go" data-g="home">持ち場へもどす</button>':''}`:s.see?`<span class="sp">Enter でも進みます</span>${TUT.i>0&&TUT.steps[TUT.i-1].see?'<button data-g="prev">◀ もどる</button>':''}<button class="go" data-g="ok">${TUT.i===N-1?'おわる':'次へ ▶'}</button>`:`<span class="sp">操作すると、次へ進みます</span>${s.home?'<button class="go" data-g="home">持ち場へもどす</button>':''}<button data-g="skip">とばす</button>`}<button class="q" data-g="quit">やめる</button></div>`}
  if(key!==GD.key){GD.key=key;B.className=s.fin?'big':'';B.innerHTML=h+'<i class="arw" style="display:none"></i>';B.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>gdBtn(b.dataset.g))}
  // 吹き出しの場所：光らせた所のそば（下→上→右→左の順に、入る所）。光らせる所がなければ画面のまんなか
  const bw=B.offsetWidth,bh=B.offsetHeight,gap=18,arw=B.querySelector('.arw');let x,y,side='';
  if(!R.length||s.fin){x=(vw-bw)/2;y=s.fin?(vh-bh)/2:Math.max(60,vh*.3-bh/2)}
  else{let a=R[0];{const x0=Math.min(...R.map(r=>r.x)),y0=Math.min(...R.map(r=>r.y)),x1=Math.max(...R.map(r=>r.x+r.w)),y1=Math.max(...R.map(r=>r.y+r.h));if((x1-x0)*(y1-y0)<vw*vh*.45)a={x:x0,y:y0,w:x1-x0,h:y1-y0}}
    const cx=a.x+a.w/2,cy=a.y+a.h/2,fit={b:a.y+a.h+gap+bh<vh-6,t:a.y-gap-bh>6,r:a.x+a.w+gap+bw<vw-6,l:a.x-gap-bw>6};
    const pref=s.side?[s.side[0]]:[];side=[...pref,'b','t','r','l'].find(k=>fit[k])||'';
    if(side==='b'){x=cx-bw/2;y=a.y+a.h+gap}else if(side==='t'){x=cx-bw/2;y=a.y-gap-bh}else if(side==='r'){x=a.x+a.w+gap;y=cy-bh/2}else if(side==='l'){x=a.x-gap-bw;y=cy-bh/2}
    else{x=cx<vw/2?vw-bw-24:24;y=cy<vh/2?vh-bh-24:60}// 入る所がない（大きい四角）：じゃまにならないすみへ
    x=Math.max(8,Math.min(vw-bw-8,x));y=Math.max(8,Math.min(vh-bh-8,y));
    if(arw){if(side){arw.style.display='block';arw.className='arw '+({b:'t',t:'b',r:'l',l:'r'})[side];const em=parseFloat(getComputedStyle(B).fontSize);
        if(side==='b'||side==='t'){arw.style.left=Math.max(12,Math.min(bw-12-em,cx-x-em/2))+'px';arw.style.top=side==='b'?(-em/2-2)+'px':'';arw.style.bottom=side==='t'?(-em/2-2)+'px':'';arw.style.right=''}
        else{arw.style.top=Math.max(12,Math.min(bh-12-em,cy-y-em/2))+'px';arw.style.left=side==='r'?(-em/2-2)+'px':'';arw.style.right=side==='l'?(-em/2-2)+'px':'';arw.style.bottom=''}}
      else arw.style.display='none'}}
  B.style.left=x.toFixed(0)+'px';B.style.top=y.toFixed(0)+'px'}
function gdBtn(a){if(!TUT)return;const L=TUT.L;
  if(a==='ok'||a==='skip')gdGo(TUT.i+1);else if(a==='prev')gdGo(Math.max(0,TUT.i-1));else if(a==='home')gdHome();else if(a==='quit'||a==='list')gdQuit();
  else if(a==='again')gdStart(L.id);else if(a==='next'){const n=gdNextId(GD.from==='design');if(n)gdStart(n);else gdQuit()}}
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.repeat||!TUT||!TUT.L||GD.svg.style.display==='none')return;const s=TUT.steps[TUT.i];if(s&&s.see&&!gdGuard(s)){gdGo(TUT.i+1);e.preventDefault();e.stopImmediatePropagation()}},true);
requestAnimationFrame(gdFrame);

// ===== もとの練習（game.js の tut）とのつなぎ =====
// 右下の手順の欄（#tut）と、操作盤のボタンの点滅（TUTHIL）は使わない。「最初から」のボタン（reset）は startTut を呼ぶので、同じ練習をはじめからにする
tutTick=function(){window.TUTHIL=[];const el=document.getElementById('tut');if(el&&el.style.display!=='none')el.style.display='none'};
startTut=function(r){gdStart(TUT&&TUT.L&&TUT.role===r?TUT.id:r)};
// 練習で変えた設定（役ごとの自動・えらんだ役・海図の広さ）は、練習でない戦闘を始めるときに練習の前の値にもどす（BC02・BC06）
// 機関の練習で包んだ操艦の自動（bots.helm）は startBattle の makeBots で作りなおされる
{const sb0=startBattle;startBattle=function(D,mid){const m=String(mid||lastMission||'').split(':')[0];
  if(m!=='practice'){if(TUT&&TUT.L&&TUT.L.scr==='battle'){TUT=null;gdHide()}const B=GD.bak0;if(B){GD.bak0=null;Object.assign(auto,B.auto);role=B.role;HV.range=B.range}}
  return sb0.apply(this,arguments)}}
{const g0=goalText;goalText=function(){if(TUT&&TUT.L&&S&&S.ms&&S.ms.calm)return TUT.L.n;return g0.apply(this,arguments)}}
// 練習の一覧（メニューの「チュートリアル」）
{const sm0=showMenu;showMenu=function(page){if(page!=='tut')return sm0.apply(this,arguments);const t=$('title');if(!t)return;TUT=null;gdHide();
  const d=gdDone(),nx=gdNextId(),n=GD_LESSONS.filter(l=>d[l.id]).length,ic={battle:'練習の戦闘',design:'設計の画面',menu:'メニューの画面'};
  t.innerHTML=`<h1>バトルシップコマンダー</h1><div class="en">BATTLESHIP COMMANDER</div><div class="sub2"><div class="h3">チュートリアル（${n} / ${GD_LESSONS.length} おわり）</div>
    <div style="color:#c9d6e2;font-size:13px">上から順に進めると、操作をひととおり覚えられます。光っている所と、そばの説明のとおりに操作します。練習では敵は撃ってきません。</div>
    <div class="gdl">${GD_LESSONS.map((l,i)=>`<button class="mb${l.id===nx?' next':''}" data-gl="${l.id}"><small>練習 ${i+1}・${ic[l.scr]}・約${l.min}分</small>${d[l.id]?'<span class="ck">✓ おわり</span>':l.id===nx?'<span class="nx">つぎはこれ</span>':''}<b style="color:${l.role&&l.id===l.role?ROLE_C[l.role]:'#f4e6c8'}">${l.n}</b>${l.sub}</button>`).join('')}</div>
    <button class="back" id="mnBack">もどる</button></div>`;
  t.querySelectorAll('[data-gl]').forEach(b=>b.onclick=()=>gdStart(b.dataset.gl));$('mnBack').onclick=()=>showMenu();t.style.display='flex'}}

// ===== 設計の画面の「チュートリアル」のボタン（先生 2026-12-15「船を造るもチュートリアルを、設計画面で呼び出せるように」） =====
// おすと、船を造る練習（scr が design のもの）の一覧が出る。えらぶと、その場で練習が始まる
(function(){const st=document.createElement('style');st.textContent=`
#dguide{margin-left:6px;border-color:#e0a93b!important;color:#ffe2a0!important;font-size:13px!important;padding-left:8px!important;padding-right:8px!important}
#dtop .tab{white-space:nowrap}#dtplSel{max-width:150px}#dtop #dmenu{margin-left:6px!important}
#gdPick{position:fixed;z-index:9990;display:none;width:330px;padding:10px;font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;background:linear-gradient(180deg,#3a2c12,#1d160a);border:2px solid #d9a83a;border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,.6)}
#gdPick h4{margin:0 0 6px;font-size:14px;color:#ffe2a0;letter-spacing:.06em}
#gdPick button{display:block;width:100%;margin:5px 0 0;padding:8px 10px;text-align:left;font:inherit;font-size:15px;font-weight:bold;color:#f4ecd8;background:rgba(0,0,0,.35);border:1px solid #6b5a2e;border-radius:5px;cursor:pointer}
#gdPick button:hover{border-color:#ffd98a}
#gdPick button small{display:block;font-size:12px;font-weight:normal;color:#cdb98a;margin-top:2px}
#gdPick button .ck{float:right;font-size:12px;color:#8ff0a4}`;document.head.appendChild(st);
  const P=document.createElement('div');P.id='gdPick';document.body.appendChild(P);
  const d=document.getElementById('dtop');if(d&&!document.getElementById('dguide')){const b=document.createElement('button');b.className='tab';b.id='dguide';b.textContent='チュートリアル';b.title='船の造りかたの練習（ユニットの置き方・働き・つながり）';b.onclick=e=>{e.stopPropagation();gdPick(P.style.display==='none'||!P.style.display)};d.appendChild(b)}
  document.addEventListener('mousedown',e=>{if(P.style.display==='block'&&!P.contains(e.target)&&e.target.id!=='dguide')gdPick(false)})})();
function gdPick(on){const P=document.getElementById('gdPick');if(!P)return;if(!on){P.style.display='none';return}const b=document.getElementById('dguide'),r=b.getBoundingClientRect(),dn=gdDone();
  P.innerHTML='<h4>船を造るチュートリアル</h4>'+GD_LESSONS.filter(l=>l.scr==='design').map(l=>`<button data-gl="${l.id}">${dn[l.id]?'<span class="ck">✓ おわり</span>':''}${l.n}<small>${l.sub.replace(/^船を造る.　/,'')}・約${l.min}分${l.sample?'（練習用の船で行い、終わると自分の設計にもどります）':''}</small></button>`).join('');
  P.querySelectorAll('[data-gl]').forEach(x=>x.onclick=()=>gdStart(x.dataset.gl));P.style.display='block';P.style.left=Math.max(8,Math.min(innerWidth-346,r.right-330))+'px';P.style.top=(r.bottom+6)+'px'}
