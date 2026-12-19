// ===== 艦長（先生 2026-12-19） =====
// ・艦長はガチャ（名声ポイント）か、戦いの成果（勝ち・宿敵の旗艦の撃沈・評価 S）で手に入る。レアリティ（N・R・SR・SSR）と技はランダム。表と計算は rules_sim.js の DATA.captain・capRoll・capK・capLead・capBoard・capHurt・capStep。
// ・保存は海軍ごとの f.capt＝{n:次の番号, L:[{i,nm,r,sk,ld,sn,fc,b,w,at}], on:{艦の型:艦長の番号}}（名声と同じ所。fameLoad・fameSave）。
// ・艦長室（cabin）のある艦にだけ配属できる。出撃のとき（startBattle を包む）に配属した艦長が艦橋に立つ（S.capt）。生きているあいだ、乗組員全体の働き（crewEff）と技（nvK）が上がる。
// ・艦長の体力は士官と同じ。戦死するか、船が沈む（轟沈・旗艦の乗り換えをふくむ）と、その艦長は名簿から消える（ロスト）。
// ・艦内の図では、いつも金色の光・輪郭・頭の上の札でかく。衣装は士官の絵に長い上着・肩章・飾緒・レアリティの色の綬・制帽の金の飾りを重ねた特別な絵（capSprite）。船が沈むときは敬礼する。
// ・画面：メニューの「準備する」の「艦長」カード → #capt（艦長を募る・名簿・配属）。結果の画面の「得たもの」に艦長の行と、手に入れた艦長の札。
// files.json では gains.js のあと（結果の画面の「得たもの」に行を足すため）、escmenu.js の前。
const CPUI={sel:null,img:{},q:[],last:null};
const capOn=()=>!(typeof NET!=='undefined'&&NET.on&&!NET.host);
// ---------- 名簿 ----------
function capLoad(){const f=fameLoad();if(!f.capt||!Array.isArray(f.capt.L))f.capt={n:1,L:[],on:{}};if(!f.capt.on)f.capt.on={};return f}
function capName(){const N=typeof NAVY_NAMES!=='undefined'&&typeof nlNavy==='function'?NAVY_NAMES[nlNavy()]:null,p=a=>a[Math.floor(Math.random()*a.length)];
  if(N)return p(N.mei)+'・'+p(N.sei);return typeof CID!=='undefined'?p(CID.sei)+' '+p(CID.mei):'艦長'}
function capNew(f,at,rar){const C=f.capt,c=Object.assign({i:C.n++,nm:capName(),b:0,w:0,at},capRoll(Math.random,rar));C.L.push(c);return c}
const capShipOf=(f,i)=>Object.keys(f.capt.on).find(k=>f.capt.on[k]===i)||null;
// 艦の設計に艦長室があるか（いまの設計 → 艦ごとの設計 → ひな型）
function capCabin(cls){let D=null;try{if(typeof DSG!=='undefined'&&DSG&&DSG.cls===cls)D=DSG;else if(typeof yardDesign==='function')D=yardDesign(cls);else D=fresh(cls)}catch(e){}return !!(D&&D.units&&D.units.some(u=>u.t==='cabin'))}
function capShips(){try{return typeof yardList==='function'?yardList().filter(k=>yardOwn(k)):Object.keys(DES.classes).filter(k=>tplOn(k))}catch(e){return[]}}
const capCN=cls=>{const C=DES.classes[cls];return C?(C.tn||C.n||cls):cls};
// 技の文：「消火の速さ ＋14%」
function capSkTxt(k,v){const F=(DATA.skill&&DATA.skill.fxN&&DATA.skill.fxN[k])||(DATA.navy.fx[k])||{n:k},q=capSkill(k);return{n:q?q.n:k,d:F.n,v:(v>0?'＋':'−')+Math.round(Math.abs(v)*100)+'%'}}
// ---------- 絵：士官の絵に艦長の衣装を重ねる ----------
if(typeof CA_POSE!=='undefined'&&!CA_POSE.sa)CA_POSE.sa=[0,0,-2.45,0];// 敬礼
// 下の士官の絵（キャラメイクの頭が読めるとかきなおされることがあるので、毎回 caSprite から取る）
const capBase=(cap,pose)=>caSprite(CA_OFF,'#d8b04a',cap.sn%3,cap.fc%2,pose);
// 艦長の衣装だけの絵（重ねる）
function capSprite(cap,pose){const k=cap.r+'|'+cap.sn+'|'+cap.fc+'|'+pose+'|'+(typeof nlNavy==='function'?nlNavy():'');if(CPUI.img[k])return CPUI.img[k];
  const R=capRar(cap.r),base=capBase(cap,pose),c=document.createElement('canvas');c.width=base.width;c.height=base.height;const x=c.getContext('2d');x.scale(c.width/100,c.height/120);
  const P=CA_POSE[pose]||CA_POSE.st,gold='#e9c35a',dk='#8a6a1c';
  // 長い上着のすそ（ひざ上まで）。前が開いて金のふち
  x.fillStyle='#0f1626';x.beginPath();x.moveTo(29,92);x.lineTo(71,92);x.lineTo(75,109);x.lineTo(53,108);x.lineTo(50,99);x.lineTo(47,108);x.lineTo(25,109);x.closePath();x.fill();
  x.strokeStyle=gold;x.lineWidth=1.3;x.beginPath();x.moveTo(25,109);x.lineTo(47,108);x.lineTo(50,99);x.lineTo(53,108);x.lineTo(75,109);x.stroke();
  // 帯（ベルト）と金の留め金
  x.fillStyle='#14100a';x.fillRect(29,89,42,4);x.fillStyle=gold;x.fillRect(47,88.5,6,5);
  // レアリティの色の綬（左の肩から右の腰へ）
  x.strokeStyle=R.col;x.lineWidth=4;x.globalAlpha=.9;x.beginPath();x.moveTo(35,62);x.lineTo(66,92);x.stroke();x.globalAlpha=1;
  x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=1;x.beginPath();x.moveTo(36,61);x.lineTo(67,91);x.stroke();
  // 飾緒（右の肩から胸へ金のひも）
  x.strokeStyle=gold;x.lineWidth=1.6;x.beginPath();x.moveTo(67,63);x.quadraticCurveTo(60,76,52,70);x.moveTo(67,64);x.quadraticCurveTo(62,82,54,76);x.stroke();
  // 胸の略綬
  for(let j=0;j<3;j++){x.fillStyle=['#c0392b','#2e86de','#f1c40f'][j];x.fillRect(37+j*4,71,4,3)}
  // 肩章（金の板と房）：腕を回しても肩に残る
  const ep=(sx,a)=>{x.save();x.translate(sx,64);x.rotate(a*.15);x.fillStyle=gold;x.beginPath();x.ellipse(0,0,8.5,3.6,0,0,7);x.fill();x.strokeStyle=dk;x.lineWidth=.8;x.stroke();
    x.strokeStyle=gold;x.lineWidth=1.2;for(let j=-3;j<=3;j++){x.beginPath();x.moveTo(j*2.3,2.5);x.lineTo(j*2.4,7.5);x.stroke()}x.restore()};
  ep(31,-P[3]);ep(69,P[2]);
  // 制帽のつばの金の飾り（月桂の葉）と大きな帽章
  x.strokeStyle=gold;x.lineWidth=1.5;x.beginPath();for(let j=0;j<6;j++){const px=31+j*7.6;x.moveTo(px,33.5);x.lineTo(px+3.8,31);x.lineTo(px+7.6,33.5)}x.stroke();
  x.fillStyle=gold;x.beginPath();for(let j=0;j<10;j++){const a=j*Math.PI/5-Math.PI/2,rr=j%2?2.6:6;x.lineTo(50+Math.cos(a)*rr,21+Math.sin(a)*rr)}x.closePath();x.fill();x.strokeStyle=dk;x.lineWidth=.8;x.stroke();
  return CPUI.img[k]=c}
// 金色の輪郭（体の形を金でぬった絵をずらして重ねる）
function capSil(im,ov){const c0=im['__cs'];if(c0&&c0.ov===ov)return c0;const c=document.createElement('canvas');c.ov=ov;c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);x.drawImage(ov,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#ffd24a';x.fillRect(0,0,c.width,c.height);im['__cs']=c;return c}
// x：足もとの中央、y：床、h：高さ。glow＝光のつよさ
function capDrawAt(gx,cap,x,y,h,pose,tt,dead){const ov=capSprite(cap,pose),im=capBase(cap,pose),w=h*100/120,R=capRar(cap.r),a=.6+.25*Math.sin(tt*3);
  gx.save();
  if(!dead){// 足もとの光の柱と輪
    gx.globalCompositeOperation='lighter';const by=y-h*.5,gr=gx.createRadialGradient(x,by,h*.05,x,by,h*.85);gr.addColorStop(0,'rgba(255,205,90,'+(a*.38)+')');gr.addColorStop(1,'rgba(255,205,90,0)');gx.fillStyle=gr;gx.fillRect(x-h*.85,by-h*.85,h*1.7,h*1.7);
    const pl=gx.createLinearGradient(0,y-h*1.3,0,y);pl.addColorStop(0,'rgba(255,220,120,0)');pl.addColorStop(1,'rgba(255,220,120,'+(a*.28)+')');gx.fillStyle=pl;gx.fillRect(x-w*.42,y-h*1.3,w*.84,h*1.3);gx.globalCompositeOperation='source-over';
    gx.strokeStyle=R.col;gx.globalAlpha=Math.min(1,a+.2);gx.lineWidth=Math.max(1.2,h*.045);gx.beginPath();gx.ellipse(x,y,h*.4,h*.09,0,0,7);gx.stroke();gx.globalAlpha=1;
    // 金の輪郭
    const s=capSil(im,ov),o=Math.max(1,h*.028);gx.globalAlpha=.9;for(const [dx,dy] of [[o,0],[-o,0],[0,o],[0,-o],[o*.7,o*.7],[-o*.7,o*.7],[o*.7,-o*.7],[-o*.7,-o*.7]])gx.drawImage(s,x-w/2+dx,y-h*117/120+dy,w,h);gx.globalAlpha=1}
  gx.drawImage(im,x-w/2,y-h*117/120,w,h);gx.drawImage(ov,x-w/2,y-h*117/120,w,h);gx.restore()}
// 頭の上の札：レアリティの色の帽子のアイコンと★
function capTag(gx,cap,x,y,h,tt){const R=capRar(cap.r),n=DATA.captain.rar.indexOf(R)+1,s=Math.max(9,h*.32),ty=y-h*1.12-s*.55+Math.sin(tt*2.4)*h*.03;
  gx.save();gx.fillStyle='rgba(10,14,22,.82)';gx.strokeStyle=R.col;gx.lineWidth=Math.max(1,s*.08);gx.beginPath();gx.roundRect(x-s*.62,ty-s*.62,s*1.24,s*1.24,s*.25);gx.fill();gx.stroke();
  if(typeof cvIc==='function')cvIc(gx,'g_capt',x-s*.45,ty-s*.45,s*.9,R.col);
  gx.fillStyle='#ffd24a';gx.font='bold '+Math.max(7,s*.42)+'px '+(typeof FONT!=='undefined'?FONT:'sans-serif');gx.textAlign='center';gx.textBaseline='top';gx.fillText('★'.repeat(n),x,ty+s*.66);gx.restore()}
// ---------- 戦闘：出撃のときに艦長を乗せる ----------
function capPick(D){const f=capLoad(),i=f.capt.on[D&&D.cls];if(i==null)return null;const c=f.capt.L.find(q=>q.i===i);if(!c)return null;if(!(D.units||[]).some(u=>u.t==='cabin'))return null;return c}
{const _sb=startBattle;startBattle=function(D,mid){const r=_sb.apply(this,arguments);try{CPUI.last=null;if(capOn()&&S&&S.ms&&!S.ms.calm){const c=capPick(D);if(c&&capBoard(S,c)){S.capK=Math.random().toString(36).slice(2,8);
  say(S,'sys','艦長の'+c.nm+'（'+c.r+'）が艦橋に立ちました。乗組員全体の働き ＋'+Math.round(c.ld*100)+'%')}}}catch(e){console.warn(e)}return r}}
// 旗艦の乗り換え：沈んだ艦の艦長は艦と運命を共にする（新しい艦には乗らない）
{const _fm=flagMove;flagMove=function(S0){const N=_fm.apply(this,arguments);try{if(N&&S0&&S0.capt){N.capLost=Object.assign({},S0.capt,{alive:false,why:'沈没'});N.capK=S0.capK;delete N.capt}else if(N&&S0&&S0.capLost){N.capLost=S0.capLost;N.capK=S0.capK}}catch(e){}return N}}
// 戦いのあと：艦長のロストと、戦いの成果で手に入る艦長（1つの戦いで1回）
function capSettle(){if(!S||!S.over||!S.ms||S.ms.calm)return null;const key=(S.capK||'')+'|'+Math.round(S.t*10);if(CPUI.last&&CPUI.last.key===key)return CPUI.last;
  const o=S.over,res={key,cap:null,lost:false,why:'',drop:null};CPUI.last=res;const f=capLoad();
  const C=S.capt||S.capLost;if(C&&capOn()){res.cap=C;const q=f.capt.L.find(x=>x.i===C.i);
    const lost=!!S.capLost||!C.alive||!!o.sunk||!!o.blow;res.lost=lost;res.why=S.capLost?'沈没':!C.alive?(C.why||'戦死'):o.blow?'轟沈':o.sunk?'沈没':'';
    if(q){if(lost){f.capt.L=f.capt.L.filter(x=>x!==q);for(const k in f.capt.on)if(f.capt.on[k]===q.i)delete f.capt.on[k]}else{q.b=(q.b||0)+1;if(o.win)q.w=(q.w||0)+1}}}
  // 手に入る：勲章の授与と同じく、自分の名簿へ（協力プレイでも各自）
  const D=DATA.captain.drop,g=(o.g&&o.g.k)||(o.g&&o.g.g)||o.g||'';let p=0;if(o.win){p+=D.win;if(S.bossRes==='sunk')p+=D.boss;if(String(g).indexOf('S')===0)p+=D.sGrade}
  if(p>0&&f.capt.L.length<DATA.captain.cap&&Math.random()<p)res.drop=capNew(f,'drop');
  fameSave(f);return res}
// 結果の画面：「得たもの」に艦長の行、手に入れた艦長の札
{const _so=showOver;showOver=function(){const r=_so.apply(this,arguments);try{if(typeof FLAGUI!=='undefined'&&FLAGUI.open)return r;const R=capSettle();if(!R)return r;capOverRow(R);if(R.drop&&!R.shown){R.shown=1;setTimeout(()=>capReveal(R.drop,'戦いの成果'),400)}}catch(e){console.warn(e)}return r}}
function capOverRow(R){if(!R.cap&&!R.drop)return;const at=document.getElementById('gnBt')||document.querySelector('#overIn .res');if(!at||document.getElementById('cpOv'))return;
  const c=R.cap,el=document.createElement('div');el.id='cpOv';
  el.innerHTML=(c?`<div class="cpOvR${R.lost?' lost':''}" data-tip="${R.lost?'艦長は'+(R.why==='戦死'||R.why==='火災'||R.why==='被弾'||R.why==='魚雷'||R.why==='装甲の破片'||R.why==='徹甲弾'||R.why==='浸水'||R.why==='誘爆'?'戦死しました（'+R.why+'）':'艦と運命を共にしました')+'。名簿からいなくなります。':'艦長は無事です。'}">${uiIc('g_capt','uic',capRar(c.r).col)}<b>${c.nm}</b><i style="color:${capRar(c.r).col}">${c.r}</i><span>${R.lost?'✝ ロスト':'無事'}</span></div>`:'')+
    (R.drop?`<div class="cpOvR new" data-tip="戦いの成果で、新しい艦長が加わりました。メニューの「艦長」で配属できます。">${uiIc('g_capt','uic',capRar(R.drop.r).col)}<b>${R.drop.nm}</b><i style="color:${capRar(R.drop.r).col}">${R.drop.r}</i><span>＋ 着任</span></div>`:'');
  if(at.id==='gnBt')at.before(el);else at.appendChild(el)}
// ---------- 艦内の図：艦長をかく ----------
function capXY(o,C){return[o.x+(C.c+.74)*o.cs,o.y+(C.d+1)*o.cs-3]}
{const _d=drawOfficerBodies;drawOfficerBodies=function(o){_d.apply(this,arguments);try{capDraw(o)}catch(e){}}}
function capDraw(o){const C=S&&S.capt;CPUI.q.length=0;if(!C)return;const k=o.cs,h=Math.max(10,k*.4),tt=performance.now()/1000;let [x,y]=capXY(o,C);
  if(!C.alive){// 倒れた艦長（光なし）
    if(h<14)return;g.save();g.translate(x,y-h*.08);g.rotate(-Math.PI/2);capDrawAt(g,C,0,h*.32,h,'st',tt,true);g.restore();return}
  if(h<14){const a=.6+.3*Math.sin(tt*4),s=Math.max(3,k*.12);g.save();g.fillStyle='rgba(255,214,90,'+a+')';g.strokeStyle='#3a2a06';g.lineWidth=1;g.beginPath();g.moveTo(x,y-s*2.6);g.lineTo(x+s,y-s*1.6);g.lineTo(x,y-s*.6);g.lineTo(x-s,y-s*1.6);g.closePath();g.fill();g.stroke();g.restore();CPUI.q.push({x,y,h:Math.max(h,s*3),o});return}
  // 姿勢：沈むときは敬礼、被弾した直後はひるむ、ふだんはときどき前を指す
  const sink=!!(S.sink||S.blow),hurt=S.t-C.hurtT<.5,ph=(tt*.25+C.i*.37)%1;
  const pose=sink?'sa':hurt?'k2':ph<.12?'k1':'st';
  if(hurt){g.save();g.fillStyle='rgba(255,60,60,.4)';g.beginPath();g.arc(x,y-h*.52,h*.45,0,7);g.fill();g.restore()}
  capDrawAt(g,C,x,y,h,pose,tt,false);capTag(g,C,x,y,h,tt);
  if(C.hp<100){const s=h/1.45;g.fillStyle='#200';g.fillRect(x-s*.35,y-h*1.05+2,s*.7,3);g.fillStyle=C.hp<35?'#ff5252':'#ffd24a';g.fillRect(x-s*.35,y-h*1.05+2,s*.7*C.hp/100,3)}
  CPUI.q.push({x,y,h,o})}
// マウスを合わせると札
function capLines(C){const R=capRar(C.r),L=[['艦長　'+C.nm,'#ffe9a8',15],[R.n+'（'+C.r+'）・体力 '+Math.round(C.hp)+(C.alive?'':'・戦死'),R.col,12],['乗組員全体の働き ＋'+Math.round(C.ld*100)+'%','#9fe0b0',12]];
  for(const [k,v] of C.sk||[]){const T=capSkTxt(k,v);L.push(['「'+T.n+'」'+T.d+' '+T.v,'#cfe3f2',12])}
  L.push([C.alive?'艦橋で指揮しています。戦死するか船が沈むと、艦長はいなくなります。':'艦長の効き目はなくなりました。','#b9c6d0',11]);return L}
{const _h=drawHoverCard;drawHoverCard=function(){const L=CPUI.q.slice();if(!S||!S.capt||!L.length||HOV.x<0||performance.now()-HOV.t>6000)return _h.apply(this,arguments);
  let hit=null;for(const q of L){const [mx,my]=rotPt(q.o,HOV.x,HOV.y,true),dx=mx-q.x,dy=my-(q.y-q.h*.5);if(Math.abs(dx)<q.h*.4&&Math.abs(dy)<q.h*.7)hit=q}
  if(!hit)return _h.apply(this,arguments);HOV.crew=[];HOV.boxes=[];const r=_h.apply(this,arguments);try{hoverPanel(capLines(S.capt))}catch(e){}return r}}
// ---------- 画面 #capt：艦長を募る・名簿・配属 ----------
(function(){const st=document.createElement('style');st.textContent=`
#capt{position:fixed;inset:0;z-index:44;display:none;flex-direction:column;align-items:center;background:radial-gradient(ellipse at 50% 25%,rgba(30,40,58,.97),rgba(4,8,14,.99) 75%);color:#e8eef5;font-family:'BIZ UDPGothic',sans-serif;overflow:auto;padding:16px 0}
#capt h2{margin:0 0 8px;font-size:26px;letter-spacing:.14em;color:#f4e6c8;display:flex;align-items:center;gap:10px}
#capt h2 .uic{width:30px;height:30px;color:#f3c86a}
#capt .q{font:inherit;font-size:13px;width:28px;height:28px;border-radius:50%;border:1px solid #6c86a0;background:#13202e;color:#cfe3f2;cursor:help;padding:3px}
#capt .q .uic{width:18px;height:18px}
#capt .top{display:flex;gap:14px;align-items:center;margin-bottom:10px}
#capt .pts{display:flex;align-items:center;gap:6px;font-size:18px;color:#ffd27a}#capt .pts .uic{width:24px;height:24px}
#capt .ga{font:inherit;font-size:17px;font-weight:700;padding:10px 22px;border-radius:8px;border:1px solid #ffd98a;background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;cursor:pointer;display:flex;align-items:center;gap:8px}
#capt .ga:disabled{filter:grayscale(1) brightness(.6);cursor:default}#capt .ga .uic{width:24px;height:24px}
#capt .cnt{font-size:14px;color:#9fb3c6}
#capt .grid{display:grid;grid-template-columns:repeat(4,300px);gap:10px;justify-content:center}
#capt .cc{position:relative;background:linear-gradient(180deg,rgba(18,28,42,.95),rgba(8,14,22,.95));border:2px solid var(--c);border-radius:10px;padding:8px 10px 8px 92px;min-height:132px;box-shadow:0 0 14px -4px var(--c)}
#capt .cc canvas{position:absolute;left:6px;top:8px}
#capt .cc .nm{font-size:16px;font-weight:700;color:#ffe9a8}
#capt .cc .rr{font-size:13px;font-weight:700;color:var(--c)}
#capt .cc .ld{font-size:13px;color:#9fe0b0;margin:2px 0}
#capt .cc .sk{font-size:12px;color:#cfe3f2;line-height:1.5}
#capt .cc .sk b{color:#9fe0b0;font-weight:400}
#capt .cc .bt{display:flex;gap:6px;align-items:center;margin-top:6px}
#capt .cc select{font:inherit;font-size:12px;max-width:150px;background:#0d1824;color:#e8eef5;border:1px solid #3b5670;border-radius:4px;padding:2px}
#capt .cc .rt{font:inherit;font-size:11px;padding:2px 8px;border-radius:4px;border:1px solid #6b4a4a;background:#2a1414;color:#f0b0b0;cursor:pointer}
#capt .cc .rt.sure{background:#a03030;color:#fff}
#capt .cc .on{position:absolute;right:8px;top:6px;font-size:11px;color:#ffd27a}
#capt .none{color:#9fb3c6;font-size:15px;margin:30px}
#capt .ships{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:1240px;margin:12px 0}
#capt .sh{font-size:12px;padding:4px 10px;border-radius:14px;border:1px solid #3b5670;background:#0d1824;color:#cfe3f2;display:flex;align-items:center;gap:5px}
#capt .sh.no{opacity:.5}#capt .sh .uic{width:15px;height:15px}
#capt .ft{margin-top:12px}
#cpRev{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.72)}
#cpRev .bx{position:relative;width:420px;padding:20px 24px 18px;border-radius:14px;border:3px solid var(--c);background:radial-gradient(ellipse at 50% 30%,rgba(40,50,70,.98),rgba(8,12,20,.98));color:#e8eef5;font-family:'BIZ UDPGothic',sans-serif;text-align:center;box-shadow:0 0 40px var(--c);animation:cpIn .6s ease-out}
#cpRev .bx h3{margin:0;font-size:15px;color:#9fb3c6;letter-spacing:.2em}
#cpRev .bx .rr{font-size:34px;font-weight:900;color:var(--c);letter-spacing:.1em;text-shadow:0 0 14px var(--c)}
#cpRev .bx .nm{font-size:22px;font-weight:700;color:#ffe9a8;margin:2px 0 6px}
#cpRev .bx .sk{font-size:14px;line-height:1.7;text-align:left;display:inline-block}
#cpRev .bx .sk b{color:#9fe0b0;font-weight:400}
#cpRev .bx button{margin-top:12px;font:inherit;font-size:15px;padding:6px 24px;border-radius:6px;border:1px solid #6c86a0;background:#13202e;color:#e8eef5;cursor:pointer}
@keyframes cpIn{0%{transform:scale(.4) rotate(-6deg);opacity:0}70%{transform:scale(1.06)}100%{transform:scale(1);opacity:1}}
#cpOv{margin:6px 0}
#cpOv .cpOvR{display:flex;align-items:center;gap:8px;font-size:14px;padding:4px 8px;border-radius:6px;background:rgba(255,210,90,.08);margin:3px 0}
#cpOv .cpOvR .uic{width:22px;height:22px}#cpOv .cpOvR i{font-style:normal;font-weight:700}#cpOv .cpOvR span{margin-left:auto;color:#9fe0b0}
#cpOv .cpOvR.lost span{color:#ff9a8a}#cpOv .cpOvR.new span{color:#ffd27a}
`;document.head.appendChild(st)})();
function capPortrait(cap,W,H){const c=document.createElement('canvas');c.width=W*2;c.height=H*2;c.style.width=W+'px';c.style.height=H+'px';const x=c.getContext('2d');x.scale(2,2);
  try{capDrawAt(x,cap,W/2,H-6,H*.9,'st',1.2,false)}catch(e){}return c}
function capSkHTML(c){return(c.sk||[]).map(([k,v])=>{const T=capSkTxt(k,v);return`<div data-tip="${T.d} ${T.v}">「${T.n}」<b>${T.v}</b> <small style="color:#8fa8bf">${T.d}</small></div>`}).join('')}
function showCapt(back){let el=document.getElementById('capt');if(!el){el=document.createElement('div');el.id='capt';document.body.appendChild(el)}CPUI.back=back;
  const draw=()=>{const f=capLoad(),L=f.capt.L,A=DATA.captain,ships=capShips(),can=f.pts>=A.gacha.cost&&L.length<A.cap;
    const shipOpt=c=>{const cur=capShipOf(f,c.i);return`<select data-as="${c.i}"><option value="">配属なし</option>${ships.map(k=>{const ok=capCabin(k);return`<option value="${k}"${k===cur?' selected':''}${ok?'':' disabled'}>${capCN(k)}${ok?'':' ✕'}</option>`}).join('')}</select>`};
    el.innerHTML=`<h2>${uiIc('g_capt')}艦長 <button class="q" data-tip="艦長は、艦長室のある艦に配属できます。\n戦いでは艦橋に立ち、生きているあいだ乗組員全体の働きと、技の項目が上がります。\nレアリティが高いほど効き目が大きく、技も多くなります。\n艦長の体力は士官と同じです。戦死するか、乗った船が沈むと、その艦長はいなくなります。\n名声ポイントで募るか、戦いで勝つと（宿敵の旗艦の撃沈・評価 S で出やすい）手に入ります。">${uiIc('g_help')}</button></h2>
      <div class="top"><span class="pts" data-tip="名声ポイント">${uiIc('g_fame')}${f.pts}</span><button class="ga" id="cpGa"${can?'':' disabled'} data-tip="名声ポイント ${A.gacha.cost} で、艦長を1人募ります。\n出る割合：${A.rar.map(r=>r.id+' '+Math.round(r.w/A.rar.reduce((a,q)=>a+q.w,0)*100)+'%').join('・')}">${uiIc('g_gacha')}艦長を募る ${uiIc('g_fame')}${A.gacha.cost}</button><span class="cnt">${L.length}／${A.cap}人</span></div>
      <div class="ships">${ships.map(k=>{const ok=capCabin(k),i=f.capt.on[k],c=L.find(q=>q.i===i);return`<span class="sh${ok?'':' no'}" data-tip="${ok?'艦長室があります':'艦長室がないので、艦長を配属できません（船を造る画面で艦長室を置きます）'}">${uiIc(ok?'g_capt':'u_lock')}${capCN(k)}${c?'：<b style="color:'+capRar(c.r).col+'">'+c.nm+'</b>':''}</span>`}).join('')}</div>
      ${L.length?`<div class="grid">${L.slice().sort((a,b)=>A.rar.findIndex(r=>r.id===b.r)-A.rar.findIndex(r=>r.id===a.r)||a.i-b.i).map(c=>`<div class="cc" style="--c:${capRar(c.r).col}" data-i="${c.i}"><span class="fg"></span>
        <div class="nm">${c.nm}</div><div class="rr">${capRar(c.r).n}（${c.r}）</div>
        <div class="ld" data-tip="乗組員全体の働き">${uiIc('g_rx')} ＋${Math.round(c.ld*100)}%</div><div class="sk">${capSkHTML(c)}</div>
        <div class="bt">${shipOpt(c)}<button class="rt" data-rt="${c.i}" data-tip="この艦長を退役させます（名簿からいなくなります）。もう一度おすと決まります。">退役</button></div>
        ${c.b?`<span class="on" data-tip="戦った回数・勝った回数">${c.b}戦 ${c.w||0}勝</span>`:''}</div>`).join('')}</div>`:`<div class="none">まだ艦長がいません。名声ポイントで募るか、戦いに勝って手に入れます。</div>`}
      <div class="ft"><button class="b" id="cpBack">もどる</button></div>`;
    el.querySelectorAll('.cc').forEach(d=>{const c=L.find(q=>q.i===+d.dataset.i);if(c)d.querySelector('.fg').appendChild(capPortrait(c,80,112))});
    el.querySelectorAll('select[data-as]').forEach(s=>s.onchange=()=>{const f2=capLoad(),i=+s.dataset.as,O=f2.capt.on;for(const k in O)if(O[k]===i)delete O[k];if(s.value&&capCabin(s.value))O[s.value]=i;fameSave(f2);draw()});
    el.querySelectorAll('[data-rt]').forEach(b=>b.onclick=()=>{if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='退役する';return}const f2=capLoad(),i=+b.dataset.rt;f2.capt.L=f2.capt.L.filter(q=>q.i!==i);for(const k in f2.capt.on)if(f2.capt.on[k]===i)delete f2.capt.on[k];fameSave(f2);draw()});
    document.getElementById('cpGa').onclick=()=>{const f2=capLoad();if(f2.pts<A.gacha.cost||f2.capt.L.length>=A.cap)return;f2.pts-=A.gacha.cost;const c=capNew(f2,'gacha');fameSave(f2);draw();capReveal(c,'艦長を募る')};
    document.getElementById('cpBack').onclick=()=>{el.style.display='none';if(CPUI.back)CPUI.back()}};
  CPUI.draw=draw;draw();el.style.display='flex'}
// 手に入れた艦長の札
function capReveal(c,head){let el=document.getElementById('cpRev');if(!el){el=document.createElement('div');el.id='cpRev';document.body.appendChild(el)}const R=capRar(c.r);
  el.innerHTML=`<div class="bx" style="--c:${R.col}"><h3>${head}</h3><div class="fg"></div><div class="rr">${'★'.repeat(DATA.captain.rar.indexOf(R)+1)} ${c.r}</div><div class="nm">${c.nm}</div>
    <div class="sk"><div>${uiIc('g_rx')} 乗組員全体の働き <b>＋${Math.round(c.ld*100)}%</b></div>${capSkHTML(c)}</div><br><button id="cpRevOk">着任</button></div>`;
  el.querySelector('.fg').appendChild(capPortrait(c,120,160));el.style.display='flex';document.getElementById('cpRevOk').onclick=()=>{el.style.display='none'}}
// ---------- メニュー：「準備する」に「艦長」のカード ----------
{const _sm=showMenu;showMenu=function(page){const r=_sm.apply(this,arguments);if(page)return r;try{const mn=document.querySelector('#title .menu');if(!mn||document.getElementById('mCapt'))return r;
  const f=capLoad(),n=f.capt.L.length,free=f.capt.L.some(c=>!capShipOf(f,c.i))&&capShips().some(k=>capCabin(k)&&f.capt.on[k]==null);
  mn.insertAdjacentHTML('beforeend',mbIc('mCapt','g_capt','艦長',uiIc('g_capt')+' '+n,'艦長を募り、艦長室のある艦に配属します。艦長は乗組員全体を強くします。',free||f.pts>=DATA.captain.gacha.cost&&n<DATA.captain.cap));
  document.getElementById('mCapt').onclick=()=>showCapt(()=>showMenu())}catch(e){console.warn(e)}return r}}
