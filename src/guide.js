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
  if(k==='dom'){const e=[...document.querySelectorAll(v)].find(e=>{const r=e.getBoundingClientRect();return r.width>2&&r.height>2});if(!e)return[];const r=e.getBoundingClientRect();return[{x:r.left,y:r.top,w:r.width,h:r.height}]}
  if(k==='act'){const a=GD.acts[v];return a&&n-a.t<250?[gdPage(a)]:[]}
  if(k==='acts'){const L=[];for(const a in GD.acts)if(a.startsWith(v)&&n-GD.acts[a].t<250)L.push(gdPage(GD.acts[a]));return L}
  if(k==='btn'){const L=GD.btns.filter(b=>b.label===v&&n-b.t<200);if(!L.length)return[];const t1=Math.max(...L.map(b=>b.t));return L.filter(b=>t1-b.t<25).map(gdPage)}
  if(k==='cv'){const [x,y,w,h]=v.split(',').map(Number);return[gdPage({x,y:y<0?CH+y:y,w,h})]}
  return[]}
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
// 海図の上の敵艦
function gdEnemy(){const e=S&&S.enemies.find(e=>e.kind==='ship');if(!e)return null;const sc=MAPR/HV.range,px=MAP.cx+(e.x-S.ship.x)*sc,py=MAP.cy-(e.y-S.ship.y)*sc*(HV.c||1);return{x:px-24,y:py-24,w:48,h:48}}
function gdNear(){const e=S.enemies.find(e=>e.kind==='ship');if(!e)return'';const q=relOf(S,e);return'（敵艦はいま '+brgText(Math.round(q.brg/5)*5)+'・'+(Math.round(q.dist/100)*100)+'m）'}
const gdConsole=()=>({x:8,y:CH-CON.bot-16,w:CW-316,h:CON.bot+12});

// ===== 練習の表 =====
// tick：その練習のあいだ毎こま行うこと（なくてよい）。
// scr：どの画面で行うか（battle＝練習の戦闘、design＝船の設計、menu＝メニューの画面）。role：その練習で動かす役。min：かかる時間のめやす（分）
const GD_LESSONS=[
{id:'basic',n:'画面の見かた',sub:'役のタブ・海図・操作盤・Esc のメニュー',min:2,scr:'battle',role:'helm',steps:S=>[
  {see:1,t:'ようこそ',h:'このゲームでは、操艦・機関・戦闘・整備の4つの役で、1隻の軍艦を動かします。<br>練習では敵は撃ってきません。光っている所と、この説明を見ながら、ゆっくり進めてください。'},
  {see:1,t:'役のタブ',h:'上にならんでいるのが4つの役です。色がついている役が、いま自分で動かしている役です。<br>「自動」のスイッチが入っている役は、コンピューターが動かします。ひとりで遊ぶときは、役を切りかえながら船を動かします。',tg:'dom:#tabs'},
  {t:'「機関」の画面に切りかえる',h:'キーボードの <kbd>2</kbd> を押すか、上の「機関」のタブをおします。',keys:['2'],tg:'dom:#tabs [data-r="eng"]',any:1,ok:()=>role==='eng'},
  {t:'「操艦」の画面にもどる',h:'役ごとに画面と操作盤が変わります。<kbd>1</kbd> を押すか、「操艦」のタブをおしてもどります。',keys:['1'],tg:'dom:#tabs [data-r="helm"]',any:1,ok:()=>role==='helm'},
  {see:1,t:'艦橋の計器',h:'左から、針路（船の向き）、舵の角度、速力、機関への指示です。操艦の役は、ここを見ながら船を動かします。',tg:'cv:8,4,502,172'},
  {see:1,t:'海図',h:'まんなかの白い船があなたの船で、北が上です。点線の輪は距離の目盛りです。<br>敵艦・敵の航空機・敵弾が落ちる所（赤い円）は、この海図に出ます。外が見えるのは操艦の役だけです。',tg:'cv:446,14,474,474'},
  {see:1,t:'操作盤',h:'下の段が操作盤です。役ごとにちがう盤が出ます。<br>舵輪・レバー・つまみ・ボタンは、マウス（タッチ）でおすか、キーで動かします。',tg:gdConsole},
  {see:1,t:'艦内の小さな図',h:'船を横から見た図です。火災の区画は赤、浸水の区画は青で出ます。<br>くわしく見るときは <kbd>M</kbd> で艦内の図に出ます（次の練習「士官を動かす」で行います）。',tg:()=>MINI_BOX},
  {see:1,t:'時間・目標・浸水・火災',h:'右上には、たった時間、いまの目標、浸水の割合、火災の数が出ます。<br>浸水が100%になると、沈没が避けられません。',tg:'dom:#info'},
  {see:1,t:'あなたの士官と、艦内の声',h:'右下の上の段は、あなたの士官の様子です。下の段には、ほかの役や水兵の声（報告・指示）が、新しい順に出ます。<br>何をすればよいか迷ったら、ここを読みます。',tg:'dom:#rcol'},
  {t:'Esc でメニューを出す',h:'<kbd>Esc</kbd> を押すか、上の「メニュー（Esc）」をおします。',keys:['Esc'],tg:'dom:#bmenu',ok:()=>ESCM.open},
  {see:1,any:1,t:'Esc のメニュー',h:'開いているあいだは、時間が止まります。<br>「設定」では、効果音・3Dモード・画質・流血の表現を変えられます。「最初からやり直す」「メニューへもどる」もここです。',tg:'dom:#escm .eb',side:'right'},
  {t:'メニューを閉じる',h:'「続ける」をおすか、もう一度 <kbd>Esc</kbd> を押します。',keys:['Esc'],any:1,tg:'dom:#escm [data-a="close"]',side:'right',ok:()=>!ESCM.open}]},

{id:'officer',n:'士官を動かす',sub:'WASD で歩く・走る・はしご・M で持ち場・F で作業',min:4,scr:'battle',role:'helm',steps:S=>{const BR=S.SH.bridge,p=S.pc.helm,R=S.rooms[BR];return[
  {see:1,t:'あなたは艦内にいる士官です',h:'あなたは、役ごとの「士官」として艦内にいます。<br>持ち場（操艦なら艦橋）にいるあいだだけ、その役の操作ができます。持ち場をはなれると、艦内を歩いて、消火・手当て・修理を自分の手で手伝えます。'},
  {t:'M で艦内の図に出る',h:'<kbd>M</kbd> を押すと、役の画面と艦内の図が切りかわります。',keys:['M'],any:1,ok:()=>shipView.helm},
  {see:1,view:'in',t:'黄色い▼の下が、あなたの士官',h:'艦内を横から見た図です。黄色い▼の印の下にいるのが、あなたの士官です。画面は士官を追いかけます。',tg:gdPc},
  {t:'D で右へ歩く',view:'in',h:'キーボードの <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> で士官を動かします。<br>まず <kbd>D</kbd> を押しつづけて、右（艦尾の方）へ歩いてみてください。',keys:['D'],tg:gdPc,dim:0,setup:()=>{TUT.x0=pcFx(p)},ok:()=>pcFx(p)>TUT.x0+1.2},
  {t:'A で左へ歩く',view:'in',h:'<kbd>A</kbd> を押しつづけると、左（艦首の方）へ歩きます。扉は、近づくと自分で開けて通ります。',keys:['A'],tg:gdPc,dim:0,setup:()=>{TUT.x0=pcFx(p)},ok:()=>pcFx(p)<TUT.x0-1.2},
  {t:'Shift を押しながら走る',view:'in',h:'<kbd>Shift</kbd> を押しながら <kbd>A</kbd> か <kbd>D</kbd> を押すと、走ります。火災や浸水の所へ急ぐときに使います。走るとスタミナが減り、止まるともどります。',keys:['Shift','D'],tg:gdPc,dim:0,setup:()=>{TUT.run=0},keep:()=>{if(p.mv&&p.mv.run&&p.mv.h)TUT.run++},ok:()=>TUT.run>20},
  {t:'S ではしごを下りる',view:'in',h:'<kbd>S</kbd> を押しつづけると、いちばん近いはしご（タラップ）まで歩いて、下の甲板へ下ります。光っている所が、いちばん近いはしごです。',keys:['S'],tg:()=>[gdPc(),gdLadder(1)],dim:0,setup:()=>{TUT.d0=p.d},ok:()=>p.d>TUT.d0&&!p.path.length},
  {t:'W ではしごを上る',view:'in',h:'<kbd>W</kbd> を押しつづけると、いちばん近いはしごまで歩いて、上の甲板へ上ります。',keys:['W'],tg:()=>[gdPc(),gdLadder(-1)],dim:0,setup:()=>{TUT.d0=p.d},ok:()=>p.d<TUT.d0&&!p.path.length},
  {see:1,view:'in',t:'歩きかたのまとめ',h:'<kbd>A</kbd><kbd>D</kbd> 左右に歩く　<kbd>W</kbd><kbd>S</kbd> はしごを上る・下りる　<kbd>Shift</kbd> 走る<br>持ち場をはなれているあいだは、矢印キー（<kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd>）でも同じように歩けます。行きたい区画をおして、そこまで歩かせることもできます。<br>火災の区画に長くいると、士官もけがをします。',tg:gdPc},
  {t:'持ち場（艦橋）へもどる',view:'in',home:1,h:'下の「持ち場へもどす」をおすと、士官が持ち場（艦橋）まで自分で歩きます。着くまで待ちます。<br>自分で歩いてもどっても、艦橋の区画をおして歩かせてもかまいません。',ok:()=>atStation(S,'helm')&&!p.path.length},
  {t:'F で作業する',view:'in',h:'艦橋の舵輪がこわれました。こわれた装置や火災の近くで止まると、画面の上に「F：〜」と出ます。<br><kbd>F</kbd> を押し、終わるまで動かずに待ちます（動くとやめます）。<br>F では、手当て・消火器・応急修理・ホースでの放水・砲弾の受け渡しなどができます。',keys:['F'],tg:()=>({x:CW/2-230,y:42,w:460,h:84}),setup:()=>{R.dev.br_helm=55;TUT.f=0},keep:()=>{if(p.job&&p.job.k==='fix')TUT.f=1;if(!TUT.f&&R.dev.br_helm>60)R.dev.br_helm=55},ok:()=>TUT.f&&!p.job},
  {t:'M で持ち場につく',view:'in',h:'持ち場にいるときは、画面の上に「M：持ち場につく」と出ます。<kbd>M</kbd> を押すと、役の操作の画面にもどります。',keys:['M'],tg:()=>({x:CW/2-230,y:42,w:460,h:84}),ok:()=>!shipView.helm&&atStation(S,'helm')},
  {see:1,t:'士官が倒れたとき',h:'士官が倒れると、交代の士官が来ます。交代は'+DATA.pc.lives+'回までです。<br>使いきった役は、ほかの役の士官がその持ち場まで歩いて <kbd>M</kbd> を押すと、兼任できます。'},
  {see:1,t:'ほかのキー',h:'<kbd>V</kbd>：水兵が働いている部屋で激励します（作業が速くなります）。<br><kbd>1</kbd>〜<kbd>4</kbd>：役の切りかえ。<kbd>Esc</kbd>：メニュー。<br>持ち場をはなれているあいだは、その役の操作はできません。'}]}},

{id:'helm',n:'操艦',sub:'舵・速力の指示・海図の広さ・目標を伝える',min:3,scr:'battle',role:'helm',steps:S=>{const sh=S.ship;return[
  {see:1,t:'操艦の仕事',h:'操艦は、舵と速力で敵弾と魚雷をかわし、ねらう目標を決める役です。外（海図）が見えるのは操艦だけなので、ほかの役に指示を出します。',tg:'cv:446,14,474,474'},
  {t:'舵を「右いっぱい」にする',h:'<kbd>→</kbd> を何回か押すか、舵輪の右がわ・「右いっぱい」をおします。船が右へ回りはじめます。',keys:['→'],tg:['act:rudd:0.25','act:rud:1'],ok:()=>sh.rudder>=1},
  {t:'舵を「中央」にもどす',h:'<kbd>←</kbd> か「中央」で舵をもどします。舵を切ったままだと、船は回りつづけます。',keys:['←'],tg:['act:rud:0','act:rudd:-0.25'],ok:()=>sh.rudder===0},
  {t:'速力の指示を「全速」にする',h:'<kbd>↑</kbd> を押すか、レバーの「全速」をおします。',keys:['↑'],tg:'acts:ord:',ok:()=>sh.order===4},
  {see:1,t:'指示と、じっさいの出力',h:'レバーは機関への「指示」です。機関の役がレバーを合わせると、船が速くなります。<br>黄色い印が、機関がいま出している出力です。',tg:'acts:ord:'},
  {t:'海図の広さを「3km」にする',h:'つまみの「3km」をおします。近くが大きく見えます。赤い円（敵弾が落ちる所）からはなれるように舵を切るときに使います。',tg:'acts:zoom:',ok:()=>HV.range===3000},
  {t:'海図の広さを「9km」にもどす',h:'つまみの「9km」をおします。遠くの敵艦が見えます。',tg:'acts:zoom:',setup:()=>tutEnemy(S,50,6500),ok:()=>HV.range===9000},
  {t:'敵艦をおして、目標を伝える',h:()=>'海図に敵艦が出ました。敵艦の印をおすと、戦闘の役に「目標、駆逐艦、右〇度、距離〇〇」と声で伝わります。'+gdNear(),tg:gdEnemy,ok:()=>!!S.des},
  {see:1,t:'目標の指示と、艦内の警報',h:'伝えた目標は左の窓に出ます。下の窓には、火災・浸水などの警報が出ます。<br>沈没が避けられなくなったら、船長として総員退艦を命じるのも操艦の役です。',tg:()=>({x:18,y:CH-CON.bot-16+20,w:320,h:160})}]}},

{id:'eng',n:'機関',sub:'レバー・修理のコマンド・非常出力・蒸気・煙幕・燃料タンク',min:4,scr:'battle',role:'eng',steps:S=>{const SH=S.SH,sh=S.ship,E=SH.engines[0],R=id=>S.rooms[id],N=id=>SH.byId[id].n;return[
  {see:1,t:'機関の仕事',h:'機関は、艦橋の指示どおりに速力を出し、ボイラーの熱と燃料を見はり、機関の装置を直す役です。<br>上の段は計器です。いちばん左の速力通信機の赤い針が、艦橋からの指示です。',tg:'cv:8,4,1350,262'},
  {t:'レバーを艦橋の指示（全速）に合わせる',h:'艦橋から「全速」の指示が来ました（黄色い点線のボタン）。<kbd>↑</kbd> を押すか、「全速」をおして、レバーを合わせます。',keys:['↑'],tg:'act:th:4',setup:()=>{sh.order=4;say(S,'helm','機関、全速。')},ok:()=>sh.th===4},
  {see:1,t:'機関系統図',h:'燃料タンク → ボイラー → タービン → 推進軸、発電機 → 配電盤 のつながりです。<br>こわれた装置はここに出ます。発電機がこわれると停電し、ポンプ・揚弾機・対空砲が弱くなります。',tg:'cv:8,272,1050,258'},
  {t:'修理の報告に答える（↑→↓←）',h:N(E)+'の水兵から「蒸気管が裂けています」と報告が来ます（光っている所に札が出ます）。<br>札に出ている矢印と同じ順に、矢印キーを打ちます（札の矢印をおしても打てます）。まちがえると最初からです。',keys:['↑','→','↓','←'],tg:()=>GD.rep&&gdNow()-GD.rep.t<250?GD.rep:{x:918,y:288,w:440,h:150},setup:()=>{R(E).dev.pipe=20},ok:()=>R(E).dev.pipe>=50},
  {t:'非常出力を使う',h:'「非常出力」をおすと、'+DATA.boost.time+'秒のあいだ出力が上がります。そのかわり、ボイラーの熱が早く上がります。',tg:'act:boost',ok:()=>sh.boost>0},
  {t:'蒸気を逃がして熱を下げる',h:'熱が高いままだと、装置が傷みます。「蒸気を逃がす」で熱を下げます（5秒のあいだ出力が半分になります）。',tg:'act:vent',ok:()=>sh.vent>0},
  {t:'煙幕を張る',h:'煙幕の中を通る弾は、敵の弾も味方の弾もばらつきます。燃料を'+DATA.screen.fuel+'使います。',tg:'act:smoke',ok:()=>sh.smoke>0},
  {t:'もれたタンクを切りかえる',h:()=>'使っている'+(TUT.tk0+1)+'番の燃料タンクがもれています。系統図で、別の番号のタンクをおして切りかえます。',tg:()=>ENGTK.filter((r,i)=>i!==TUT.tk0),setup:()=>{TUT.tk0=sh.tank;sh.tanks[sh.tank].leak=true},ok:()=>sh.tank!==TUT.tk0},
  {t:'タンクのもれを直す',h:'もれの報告が来ます。札の矢印と同じ順に、矢印キーを打って、もれを止めます。',keys:['↑','→','↓','←'],tg:()=>GD.rep&&gdNow()-GD.rep.t<250?GD.rep:{x:918,y:288,w:440,h:150},ok:()=>!sh.tanks.some(t=>t.leak)},
  {see:1,t:'動力の配分',h:'機関の力を、推進・砲塔・ポンプに分けます。浸水が多いときはポンプへ、撃ち合いのときは砲塔へ回します。残りが推進（速力）になります。',tg:'acts:sh:'}]}},

{id:'gun',n:'戦闘',sub:'砲塔をえらぶ・目標を追う・撃つ・弾種・対空砲火',min:4,scr:'battle',role:'gun',steps:S=>{const SH=S.SH,T2=SH.turrets[1]||SH.turrets[0];return[
  {see:1,t:'戦闘の仕事',h:'戦闘は、主砲の向きと距離を合わせて撃ち、対空砲火の向きを決める役です。<br>上の窓は照準器です。えらんだ砲塔が向いている方向の海が見えます。',tg:()=>({x:17,y:31,w:CW-16-360-26-10+18,h:Math.min(300,CH-CON.bot-28-226)+18}),setup:()=>tutEnemy(S,60,5500)},
  {see:1,t:'伝声管',h:'艦橋（操艦）からの目標の指示がここに出ます。「右60度、距離5500」のように、敵艦の方向と距離がわかります。',tg:()=>{const H=Math.min(300,CH-CON.bot-28-226);return{x:22,y:40+H+12,w:CW-16-360-26-10+10,h:34}}},
  {t:'2番砲塔をえらぶ',h:'「砲塔」のつまみの「2番」をおします。えらんだ砲塔だけが、あなたの操作で動きます。',tg:'act:sel:'+T2,ok:()=>S.sel===T2},
  {t:'砲を敵艦の方へ回す',h:()=>'旋回のハンドルの左右をおすか、<kbd>←</kbd><kbd>→</kbd> で砲を回し、照準器のまんなかに敵艦を入れます。<kbd>Shift</kbd> を押しながらだと速く回ります。'+gdNear(),keys:['←','→'],tg:()=>{const e=S.enemies.find(e=>e.kind==='ship'),T=S.tur[S.sel];if(!e||!T)return['act:aim:-1','act:aim:1'];const d=n180(relOf(S,e).brg-T.want);return d>0?'act:aim:1':'act:aim:-1'},
    ok:()=>{if(S.lock)return true;const e=S.enemies.find(e=>e.kind==='ship'),T=S.tur[S.sel];return !!e&&!!T&&Math.abs(n180(relOf(S,e).brg-T.want))<4}},
  {t:'「追尾」のスイッチを入れる',h:'照準器に敵艦が入ったら、「追尾」のスイッチをおすか <kbd>T</kbd> を押します。追尾中は、向きと距離が自動で合っていきます。',keys:['T'],tg:'act:lock',ok:()=>!!S.lock},
  {t:'撃つ',h:'砲の向きがそろったら、赤い「撃て」のボタンをおすか <kbd>スペース</kbd> を押します。<br>下の「装填」の図で、次の弾がこめられる様子が見えます。',keys:['スペース'],tg:'act:fire',setup:()=>{TUT.s0=S.shots||0},ok:()=>(S.shots||0)>TUT.s0},
  {t:'弾種をかえるよう整備にたのむ',h:'徹甲弾は装甲を貫き、榴弾は火災を起こします。「徹甲」か「榴弾」をおして、いまとちがう弾をたのみます。整備の弾運びが入れかえます。',tg:()=>TUT.am0==='AP'?'act:req:HE':TUT.am0==='HE'?'act:req:AP':['act:req:AP','act:req:HE'],setup:()=>{TUT.am0=S.tur[S.sel]&&S.tur[S.sel].ammo},ok:()=>{const T=S.tur[S.sel];return !!T&&(T.req&&T.req!==TUT.am0||T.ammo!==TUT.am0)}},
  {t:'対空砲火の向きを決める',h:'航空機が来る方向に対空砲火を集中すると、撃ち落としやすくなります。「対空砲火の向き」のつまみで、いまとちがう向きをおします。',tg:'acts:aa:',setup:()=>{TUT.aa0=S.aaSector},ok:()=>S.aaSector!==TUT.aa0},
  {see:1,t:'斉射と連続',h:'「斉射」（<kbd>F</kbd>）は、撃てる砲塔を全部いっしょに撃ちます。「連続」（<kbd>G</kbd>）を入れると、装填が終わるたびに撃ちます。<br>照準器の倍率は <kbd>Z</kbd> で変えられます。',tg:['act:salvo','act:salvoOn','acts:scz:']}]}},

{id:'mech',n:'整備',sub:'応急班を送る・修理のコマンド・区画の閉鎖・弾薬庫に注水',min:4,scr:'battle',role:'mech',
  // 練習では、火がほかの区画へ燃えうつらないようにする（練習に使う居住区と弾薬庫だけが燃える）
  tick:S=>{const low=S.SH.rooms.filter(x=>x.t==='berth'),B1=(low[0]||S.SH.rooms[0]).id,MG=S.SH.mags[0];for(const r of S.SH.rooms)if(r.id!==B1&&!(r.id===MG&&TUT.mg)&&S.rooms[r.id].fire>0)S.rooms[r.id].fire=0},steps:S=>{const SH=S.SH,R=id=>S.rooms[id],N=id=>SH.byId[id].n;
  const low=SH.rooms.filter(x=>x.t==='berth'),B1=(low[0]||SH.rooms[0]).id,B2=(low[1]||low[0]||SH.rooms[1]).id,BR=SH.bridge,MG=SH.mags[0];return[
  {see:1,t:'整備の仕事',h:'整備は、応急班を火災・浸水・こわれた装置へ送り、船を沈ませない役です。<br>まんなかは船の全体図です。火災・穴・浸水・煙・故障の印が、区画ごとに出ます。',tg:'cv:150,200,1000,280'},
  {t:'火災の区画に応急班を送る',h:N(B1)+'で火災です。区画の下の［＋］を何回かおして、そこへ行く応急班の人数を決めます（5人ほど）。',tg:()=>gdChip(B1,1),setup:()=>{R(B1).fire=30},keep:()=>{if(R(B1).fire<12&&!(S.dc.orders[B1]>0))R(B1).fire=24},ok:()=>(S.dc.orders[B1]||0)>=3||R(B1).fire<=0},
  {t:'火が消えるまで待つ',h:'応急班が歩いて行き、火を消します。区画の赤い色が消えるまで待ちます。<br>待機の人がいないと、行く人は来ません。左下で、待機と作業中の人数がわかります。',tg:()=>gdRoom(B1),dim:0,ok:()=>R(B1).fire<=0},
  {t:'こわれた装置に応急班を送る',h:N(BR)+'の舵輪がこわれました。'+N(BR)+'の下の［＋］をおして、応急班を送ります。',tg:()=>gdChip(BR,1),setup:()=>{R(BR).dev.br_helm=0},ok:()=>(S.dc.orders[BR]||0)>0||R(BR).dev.br_helm>=50},
  {t:'修理の報告に答える（↑→↓←）',h:'応急班が着くと、修理している水兵から報告が来ます。札の矢印と同じ順に、矢印キーを打ちます（札の矢印をおしても打てます）。',keys:['↑','→','↓','←'],tg:()=>GD.rep&&gdNow()-GD.rep.t<250?GD.rep:gdRoom(BR),ok:()=>R(BR).dev.br_helm>=50},
  {t:'浸水した区画を閉鎖する',h:N(B2)+'に水が入っています。光っている、区画の右上の小さな「閉鎖」をおすと、扉とはしご口が閉まり、水・煙がほかへ広がりません（中では作業できません）。',tg:()=>gdBtnIn('閉鎖',B2)||gdRoom(B2),setup:()=>{const r=SH.byId[B2];R(B2).water=100*r.nc*.55;R(B2).leak=true;selRoom=B2},keep:()=>{if(!(S.seal&&S.seal[B2]))selRoom=B2},ok:()=>!!(S.seal&&S.seal[B2])},
  {t:'弾薬庫の火災に注水する',h:N(MG)+'が燃えています。火が大きくなると誘爆して、船が沈みます（練習では起きません）。赤い「注水する」をおします。その弾薬庫の弾は使えなくなります。',tg:()=>{const b=gdRes('btn:注水する');return b.length?'btn:注水する':gdRoom(MG)},setup:()=>{TUT.mg=1;R(MG).fire=30},keep:()=>{if(!R(MG).wetMag&&R(MG).fire<15)R(MG).fire=28},ok:()=>!!R(MG).wetMag},
  {see:1,t:'弾運びと担架係',h:'応急班の一部は、砲塔へ弾を運ぶ「弾運び」と、負傷者を医務室へ運ぶ「担架係」になります。ここで人数を変えます。<br>火災や浸水が多いときは、減らして応急にまわします。',tg:['acts:dca:','acts:dcm:']},
  {see:1,t:'自分で歩いて手伝う',h:'<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> で士官を歩かせると、まわりの図に変わります。火災の区画で <kbd>F</kbd> を押すと、自分で消火器やホースを使えます。'}]}},

{id:'design',n:'船を造る',sub:'設計の画面の見かた（ユニット・性能・チェック）',min:2,scr:'design',steps:()=>[
  {see:1,t:'船の設計',h:'ここでは、船体の中に部屋（ユニット）を置いて、自分の船を設計します。<br>斜めの線のマスが、ユニットを置ける所です。',tg:'cv:150,200,1070,250'},
  {see:1,t:'艦の種類と型',h:'駆逐艦・巡洋艦・戦艦と、その型をえらびます。<br>「まだ持っていない」型は、造船所で名声ポイントを使って手に入れます。',tg:['dom:#dtop .tab.sm','dom:#dtpl']},
  {see:1,t:'ユニットの一覧',h:'置けるユニットの一覧です。カードをおしてえらび、船体のマスをおして置きます。<br>右下の数字は、いま置いてある数です。置いたユニットはドラッグで動かせます。右クリックで外せます。',tg:'dom:#pal'},
  {see:1,t:'性能',h:'排水量（重さ）・速力・水兵の数・寝床・装甲などです。<br>重くなるほど遅くなり、積める重さをこえると出撃できません。',tg:'cv:10,8,402,202'},
  {see:1,t:'チェック',h:'出撃に必要な条件です。艦橋・機関室・燃料タンク・弾薬庫があるか、水兵の寝床が足りるか、などを見ます。<br>赤い ✗ がなくなると出撃できます。',tg:'dom:#chk'},
  {see:1,t:'やり直しのボタン',h:'「1つもどす」で1手前にもどります。「最初の船にもどす」で、その型のはじめの配置にもどります。<br>設計は自動で保存されます。<kbd>Esc</kbd> のメニューからは、3つの枠に別の設計をとっておけます。',tg:['dom:#undo','dom:#dreset','dom:#clear']},
  {see:1,t:'造船所（強化）',h:'艦を強化すると、ユニットを置けるマスが広がります。強化は造船所で行います。',tg:'dom:#dyard'},
  {see:1,t:'この船で出撃',h:'チェックがそろったら、「この船で出撃」で目標をえらんで戦えます。<br>メニューの「自由に出撃」「物語を進める」でも、設計した船に乗れます。',tg:'dom:#go'}]},

{id:'menu',n:'メニューの歩きかた',sub:'物語・自由に出撃・造船所・乗員・キャラメイク',min:2,scr:'menu',steps:()=>{const grp=k=>()=>{MENU_GRP=k;if(typeof menuShowGrp==='function')menuShowGrp()};return[
  {see:1,t:'出撃する／準備する',h:'メニューは2つに分かれています。「出撃する」は船に乗って戦う所、「準備する」は出撃の前に船や乗員を整える所です。',tg:['dom:#mGo','dom:#mPrep'],setup:grp(null)},
  {see:1,t:'物語を進める',h:'えらんだ海軍の物語を、海図の上で進めます。戦いに勝つと戦況が有利に、負けると不利になります。<br>寄港地では、修理や補給ができます。進み具合は自動で保存されます。',tg:'dom:#mNavy',setup:grp('go')},
  {see:1,t:'自由に出撃',h:'物語とは別に、船と目標（生還・護衛・突破・撃滅・艦隊決戦など）と難しさをえらんで、1回だけ戦います。<br>マルチプレイ（4人で1隻）の部屋も、ここから作ります。',tg:'dom:#mSail',setup:grp('go')},
  {see:1,t:'チュートリアル',h:'いま見ている練習の一覧です。忘れたときは、いつでもやり直せます。',tg:'dom:#mTut',setup:grp('go')},
  {see:1,t:'船を造る',h:'船体にユニットを置いて、自分の船を設計します（練習「船を造る」）。',tg:'dom:#mBuild',setup:grp('prep')},
  {see:1,t:'造船所',h:'戦いで貯めた名声ポイントで、新しい艦を手に入れたり、艦を強化してマスを広げたりします。',tg:'dom:#mYard',setup:grp('prep')},
  {see:1,t:'乗員を鍛える',h:'名声ポイントで、乗員の力（消火・修理・装填など）を上げます。',tg:'dom:#mFame',setup:grp('prep')},
  {see:1,t:'キャラメイク',h:'あなたの士官の顔と髪型を決めます。衣装は、所属する海軍のものになります。',tg:'dom:#mChar',setup:grp('prep')},
  {see:1,t:'設定とクレジット',h:'右上の「設定」で、効果音・3Dモード・画質・流血の表現を変えられます。<br>右下の「クレジット」には、使わせていただいた素材の作者とライセンスをまとめています。',tg:['dom:#mSet','dom:#mCred'],setup:grp(null)}]}}
];

// ===== 進み具合の保存 =====
function gdDone(){try{return JSON.parse(localStorage.getItem('bsc_tut')||'{}')||{}}catch(e){return{}}}
function gdMark(id){const d=gdDone();d[id]=1;try{localStorage.setItem('bsc_tut',JSON.stringify(d))}catch(e){}}
function gdNextId(){const d=gdDone(),L=GD_LESSONS.find(l=>!d[l.id]);return L?L.id:null}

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
#title .gdl{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;width:1120px}
#title .gdl .mb{width:auto!important;min-height:104px!important;padding:10px 14px!important;font-size:12px!important;line-height:1.5!important;position:relative}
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
function gdStart(id){const L=GD_LESSONS.find(l=>l.id===id)||GD_LESSONS[0],t=$('title');GD.key='';GD.okT=0;
  if(L.scr==='battle'){t.style.display='none';SAIL=fresh('cr');MENU_BACK=false;goBattle('practice');const r=L.role;TUT={id:L.id,role:r,i:-1,L,steps:[],key:''};
    for(const k of ROLES){auto[k]=k!==r;shipView[k]=false}if(r==='eng'){const hb=bots.helm;bots.helm=S=>{const o=S.ship.order;hb(S);S.ship.order=o}}
    role=r;HV.range=6000;PCF.on=true;buildTabs();buildPanel();TUT.steps=L.steps(S);say(S,'sys','練習：'+L.n+'。光っている所と、そばの説明のとおりに操作します。')}
  else if(L.scr==='design'){t.style.display='none';if(scr==='battle')toDesign();TUT={id:L.id,role:null,i:-1,L,steps:L.steps(),key:''}}
  else{if(scr==='battle')toDesign();MENU_GRP=null;showMenu();TUT={id:L.id,role:null,i:-1,L,steps:L.steps(),key:''}}
  gdGo(0)}
function gdGo(i){if(!TUT)return;TUT.i=i;GD.okT=0;GD.key='';const s=TUT.steps[i];
  if(!s){gdMark(TUT.id);if(TUT.L.scr==='battle'&&typeof paused!=='undefined'&&!ESCM.open){paused=false;$('pause').textContent='一時停止'}return}
  if(s.setup)try{s.setup()}catch(e){}
  if(TUT.L.scr==='battle'&&typeof paused!=='undefined'&&!ESCM.open){paused=!!s.see;$('pause').textContent=paused?'再開':'一時停止'}}
function gdQuit(){const was=TUT;gdHide();if(typeof paused!=='undefined'&&paused&&!ESCM.open){paused=false;$('pause').textContent='一時停止'}
  if(scr==='battle')toDesign();MENU_GRP='go';showMenu('tut');return was}
// 役の画面（持ち場）にもどす
function gdHome(){if(!S||!S.pc||!TUT)return;const r=TUT.role;if(role!==r){role=r;buildTabs();buildPanel()}
  if(!atStation(S,r))panelAct('pc:home');else if(r!=='mech'&&shipView[r]){shipView[r]=false;buildPanel()}}
// いまの手順に合わない画面にいるときの案内（null＝合っている）
function gdGuard(s){if(TUT.L.scr!=='battle'||s.any)return null;const r=TUT.role;
  if(role!==r)return{h:'この練習は「'+ROLE_N[r]+'」の役で行います。<kbd>'+(ROLES.indexOf(r)+1)+'</kbd> を押すか、上の「'+ROLE_N[r]+'」のタブをおしてもどります。',tg:'dom:#tabs [data-r="'+r+'"]'};
  if(auto[r])return{h:'「'+ROLE_N[r]+'」が自動になっています。タブの右の「自動」のスイッチを切ります。',tg:'dom:#tabs [data-a="'+r+'"]'};
  if(s.view==='in')return shipView[r]||r==='mech'?null:{h:'<kbd>M</kbd> を押して、艦内の図に出ます。',tg:null};
  if(r!=='mech'&&shipView[r]||!atStation(S,r))return{h:atStation(S,r)?'<kbd>M</kbd> を押して、役の操作の画面にもどります。':'士官が持ち場をはなれています。下の「持ち場へもどす」をおすと、士官が持ち場へ歩いてもどります。',tg:null,home:1};
  return null}
function gdDoneFlash(){return GD.okT&&gdNow()-GD.okT<650}

// ===== 毎こま：手順が終わったかを見て、幕・枠・吹き出しをかく =====
function gdFrame(){requestAnimationFrame(gdFrame);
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
  if(s.fin){key='fin';const nx=gdNextId(),NL=nx&&GD_LESSONS.find(l=>l.id===nx);
    h=`<div class="gt" style="font-size:1.3em">練習「${L.n}」がおわりました</div><div class="gb">${NL?'よくできました。つぎは「'+NL.n+'」に進みましょう。':'全部の練習がおわりました。「物語を進める」か「自由に出撃」で、じっさいに戦ってみましょう。'}</div>
      <div class="gf">${NL?`<button class="go" data-g="next">つぎの練習：${NL.n}</button>`:''}<button data-g="again">もう一度</button><button data-g="list">練習の一覧へ</button></div>`}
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
  else if(a==='again')gdStart(L.id);else if(a==='next'){const n=gdNextId();if(n)gdStart(n);else gdQuit()}}
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.repeat||!TUT||!TUT.L||GD.svg.style.display==='none')return;const s=TUT.steps[TUT.i];if(s&&s.see&&!gdGuard(s)){gdGo(TUT.i+1);e.preventDefault();e.stopImmediatePropagation()}},true);
requestAnimationFrame(gdFrame);

// ===== もとの練習（game.js の tut）とのつなぎ =====
// 右下の手順の欄（#tut）と、操作盤のボタンの点滅（TUTHIL）は使わない。「最初から」のボタン（reset）は startTut を呼ぶので、同じ練習をはじめからにする
tutTick=function(){window.TUTHIL=[];const el=document.getElementById('tut');if(el&&el.style.display!=='none')el.style.display='none'};
startTut=function(r){gdStart(TUT&&TUT.L&&TUT.role===r?TUT.id:r)};
{const g0=goalText;goalText=function(){if(TUT&&TUT.L&&S&&S.ms&&S.ms.calm)return TUT.L.n;return g0.apply(this,arguments)}}
// 練習の一覧（メニューの「チュートリアル」）
{const sm0=showMenu;showMenu=function(page){if(page!=='tut')return sm0.apply(this,arguments);const t=$('title');if(!t)return;TUT=null;gdHide();
  const d=gdDone(),nx=gdNextId(),n=GD_LESSONS.filter(l=>d[l.id]).length,ic={battle:'練習の戦闘',design:'設計の画面',menu:'メニューの画面'};
  t.innerHTML=`<h1>バトルシップコマンダー</h1><div class="en">BATTLESHIP COMMANDER</div><div class="sub2"><div class="h3">チュートリアル（${n} / ${GD_LESSONS.length} おわり）</div>
    <div style="color:#c9d6e2;font-size:13px">上から順に進めると、操作をひととおり覚えられます。光っている所と、そばの説明のとおりに操作します。練習では敵は撃ってきません。</div>
    <div class="gdl">${GD_LESSONS.map((l,i)=>`<button class="mb${l.id===nx?' next':''}" data-gl="${l.id}"><small>練習 ${i+1}・${ic[l.scr]}・約${l.min}分</small>${d[l.id]?'<span class="ck">✓ おわり</span>':l.id===nx?'<span class="nx">つぎはこれ</span>':''}<b style="color:${l.role&&l.id===l.role?ROLE_C[l.role]:'#f4e6c8'}">${l.n}</b>${l.sub}</button>`).join('')}</div>
    <button class="back" id="mnBack">もどる</button></div>`;
  t.querySelectorAll('[data-gl]').forEach(b=>b.onclick=()=>gdStart(b.dataset.gl));$('mnBack').onclick=()=>showMenu();t.style.display='flex'}}
