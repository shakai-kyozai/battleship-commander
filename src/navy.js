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
// 海軍を変える前に、いまの設計を元の海軍の所にしまう（変えた先でその艦を持っていない・マスが足りないときに yardSync が最初の配置にしても、元の海軍にもどれば設計が出る）。
// 変えた先でもその艦を持っていて置けるなら、いまの設計をそのまま使う
window.navySet=k=>{if(!DATA.navy.list.some(n=>n.k===k))return;if(navyKey()!==k&&typeof yardStash==='function')yardStash();
  LS.set('bsc_navy',k);moveOld(k);navyApply();if(typeof yardSync==='function')yardSync()};
// 名声ポイントの読み書き（game.js の fameLoad・fameSave と同じ名前・同じ使い方。保存した項目はすべて返す）
const fameOfNavy=k=>{let f={};try{f=JSON.parse(LS.get('bsc_fame_'+k)||'{}')||{}}catch(e){f={}}f.pts=f.pts||0;f.total=f.total||0;f.lv=f.lv||{};return f};
fameLoad=function(){return fameOfNavy(navyKey())};
fameSave=function(f){LS.set('bsc_fame_'+navyKey(),JSON.stringify(f))};
if(navyChosen())moveOld(navyKey());
navyApply();

// 出撃：ミッションの名前に海軍をつけて計算へわたす（'fleet:hard:wald' の形。newGame が S.nv・S.nvB を入れる）
// 物語の章から出撃するとき（NVCH＝{no,slot,ev}）は、目標をえらぶ画面をとばし、出撃の名前に 海軍・敵の海軍・章・戦況・1人か協力か・乗員%・損傷%・続きの戦闘 をつける
// （'fleet:hard:wald:albe:5:2:solo:85:20:' の形。協力プレイでは部屋を作った人の名前がそのまま全員に配られるので、全員が同じ海軍・同じ章で計算する）
let NVCH=null;
const _sb=startBattle;startBattle=function(D,mid){const m=String(mid||lastMission||'survive').split(':');m[1]=m[1]||'normal';if(!m[2]||!DATA.navy.list.some(n=>n.k===m[2])){m.length=2;m[2]=navyKey()}_sb(D,m.join(':'))};
// 章（no）か、続きの戦闘（ev）の中身。続きの戦闘の敵は、直前の章と同じ海軍
const chOf=(no,ev)=>{const k=navyKey(),c=navyChapter(k,no)||navyChapter(k,1),E=ev&&DATA.navy.story.ev[ev];return E?Object.assign({no:c.no,ev,foe:c.foe,xy:c.xy},E):c};
const chMid=(c,slot)=>{const k=navyKey(),C=campGet(slot),now=c.ev||c.no===C.step;return[c.ms,DIFF,k,c.foe,c.no,campTide(C),slot,now?C.crew:100,now?C.dmg:0,c.ev||'',now&&C.sea?C.wear:'',now&&!c.ev&&opOf(c.no)?(C.sea&&C.sup&&c.no>opOf(c.no).first?C.sup:'new'):'',now&&!c.ev?bossStage(C,c):0,admRank().i,typeof cbMyStr==='function'?cbMyStr():''].join(':')};
// 士官の経歴（career.js）のゲーム全体に効く要素。まだ読んでいないときは効き目なし
const cbG=()=>(typeof cbMineFx==='function'?cbMineFx():cbFx('')).g;
const _smi=showMissions;showMissions=function(cb){if(NVCH){const c=chOf(NVCH.no,NVCH.ev),s=NVCH.slot;NVCH=null;if(c){cb(chMid(c,s));return}}_smi(cb)};
// 物語の進み具合（海軍ごと。名声ポイントと同じ所に保存）：f.camp.solo／f.camp.coop＝
//  {step:次の章の番号, res:['W','L',…]（章ごとの勝ち負け）, mk:[評価], crew:乗員%, dmg:損傷%, sea:戦いのあと海の上にいる, last:直前の章の勝ち負け, ev:これから起こる続きの戦闘}
const campGet=slot=>{const f=fameLoad(),c=f.camp&&f.camp[slot]||{};return{step:c.step||1,res:c.res||[],mk:c.mk||[],crew:c.crew==null?100:c.crew,dmg:c.dmg||0,sea:!!c.sea,last:c.last||'',ev:c.ev||'',wear:c.wear||'',hands:c.hands||0,ship:c.ship||'',nr:c.nr||0,sup:c.sup||'',bm:c.bm||{},bs:c.bs||{}}};
const campPut=(slot,c,pay)=>{const f=fameLoad();f.camp=f.camp||{};f.camp[slot]=c;if(pay)f.pts=Math.max(0,(f.pts||0)-pay);fameSave(f)};
const campWins=c=>c.res.filter(r=>r==='W').length;
// 部：n 回の戦いごとに、勝った数で判定する。戦況は判定の td を足したもの、無料の補充率は直前の部の判定で変わる
const PN=()=>DATA.navy.story.part.n,partOf=no=>Math.ceil(no/PN());
// 連戦（作戦）：部の最後の OP().n 回の戦い。opOf(章の番号)＝{i 連戦の何戦め, n, first, last}（連戦でない章は null）
const OP=()=>DATA.navy.story.op||{n:0,fame:[]};
const opOf=no=>{const n=PN(),o=OP().n||0,i=(no-1)%n+1-(n-o);return o&&i>=1?{i,n:o,first:no-i+1,last:no-i+o}:null};
const supText=s=>{const a=String(s||'').split('~');if(!a[1])return'';const f=a[1].split('.').map(Number),F=DATA.fuel,full=f.length===1?F.other:F.first+(f.length-1)*F.other;return'弾 '+a[0]+'%・燃料 '+Math.min(100,Math.round(100*f.reduce((x,y)=>x+y,0)/full))+'%'};
const slopeText=p=>{const s=(DATA.navy.story.slope||[])[p-1];if(!s)return'';const pc=v=>'＋'+Math.round((v-1)*100)+'%',L=[];if(s.en>1)L.push('数 '+pc(s.en));if(s.hp>1)L.push('耐久 '+pc(s.hp));if(s.disp<1)L.push('命中 '+pc(1/s.disp));if(s.plane>1)L.push('敵機 '+pc(s.plane));return L.length?'第'+p+'部の敵：'+L.join('・'):''};
// 宿敵の旗艦：部の最後の戦いに、その戦いの敵の海軍の旗艦があらわれる。C.bm＝海軍ごとの会った回数、C.bs＝沈めた海軍。bossStage＝こんど会うのが何回めか（0＝あらわれない）
const BOSS=()=>DATA.navy.story.boss;
const bossStage=(C,c)=>BOSS()&&BOSS().list[c.foe]&&c.no%PN()===0&&!C.bs[c.foe]?Math.min(3,(C.bm[c.foe]||0)+1):0;
// 司令官の階級（海軍ごとの名声と同じ所に f.adm＝経験）。admRank()＝{i 階級の番号,r 階級,xp,next 次の階級まで}
const admRank=()=>{const R=DATA.admiral.ranks,xp=fameLoad().adm||0;let i=0;for(let q=0;q<R.length;q++)if(xp>=R[q].xp)i=q;return{i,r:R[i],xp,next:R[i+1]?R[i+1].xp-xp:0}};
const admText=()=>{const a=admRank();return'司令官：'+a.r.n+(a.r.ally>1?'（味方の艦の強さ ＋'+Math.round((a.r.ally-1)*100)+'%'+(a.r.extra?'・味方に'+DATA.ally.n[a.r.extra]+'1隻':'')+'）':'')+(a.next?'　次の階級まで 経験'+a.next:'')};
window.admRank=admRank;window.admText=admText;   // 乗員を鍛える（skill.js）の画面でも使う
const campParts=c=>{const n=PN(),o=[];for(let p=0;(p+1)*n<=c.res.length;p++){const w=c.res.slice(p*n,p*n+n).filter(r=>r==='W').length;o.push(Object.assign({w},DATA.navy.story.part.judge.find(j=>w>=j.min)))}return o};
const campTide=c=>{const T=DATA.navy.story.tide;return Math.max(-T.max,Math.min(T.max,campParts(c).reduce((a,v)=>a+v.td,0)))};
const campFree=c=>{const P=campParts(c);return Math.max(30,Math.min(100,PT().free+(P.length?P[P.length-1].free:0)+cbG().crewFree))};
const tideN=td=>DATA.navy.story.tide.n[td+DATA.navy.story.tide.max];
const tideFx=td=>{const T=DATA.navy.story.tide;return td?'味方の艦の強さ '+(td>0?'＋':'−')+Math.abs(Math.round(T.ally*td*100))+'%・敵艦の数 '+(td>0?'−':'＋')+Math.abs(Math.round(T.en*td*100))+'%':'味方も敵も、もとの強さです'};
const campEnd=(k,c)=>{const E=DATA.navy.story.end,w=campWins(c),i=w>=E.win?0:w>=E.draw?1:2;return{i,n:E.n[i],txt:(E.txt[k]||[])[i]||''}};
const netGuest=()=>typeof NET!=='undefined'&&NET.on&&!NET.host;
// 寄港：修理し、乗員は free% までは新しい水兵が配属される（それより上は名声ポイントで補充する）
const PT=()=>DATA.navy.story.port;
const arrive=C=>{C.sea=false;C.ev='';C.dmg=0;C.wear='';C.hands=0;C.sup='';C.crew=Math.max(C.crew,campFree(C))};
const shipState=C=>'乗員 '+C.crew+'%・損傷 '+C.dmg+'%';
// 戦闘のあとの艦のようす：死んだ水兵の分だけ乗員がへる。こわれた部屋・浸水・火災はそのままのこり（wear）、艦内の確認の画面で、かぎられた手数（hands）で修理をえらぶ
const wearPct=(s,nr)=>{const L=wearParse(s);return Math.min(80,Math.round(100*L.reduce((a,w)=>a+Math.max(1-w.hp/100,Math.min(1,w.water/100),w.fire?.3:0,w.leak?.3:0),0)/(nr||40)))};
function battleWear(C,win){const P=PT(),tot=S.crew.length||1,alive=S.crew.filter(m=>m.alive).length;C.crew=Math.max(P.crewMin,Math.round(C.crew*alive/tot));
  C.wear=shipWear(S);C.nr=S.SH.rooms.length;C.dmg=wearPct(C.wear,C.nr);C.ship=JSON.stringify(typeof lastDesign!=='undefined'&&lastDesign||S.SH.D||{});
  C.hands=C.wear?Math.max(2,Math.round((win?P.hands[0]:P.hands[1])*((S.nvB||{}).dcWork||1)*(.5+.5*C.crew/100))+cbG().hands):0}

// ----- 画面 -----
const css=`#navy{position:fixed;inset:0;z-index:31;display:none;flex-direction:column;align-items:center;justify-content:safe center;overflow-y:auto;background:radial-gradient(ellipse at 50% 35%,rgba(19,42,64,.985),rgba(4,9,14,.995) 75%)}
#navy h2{margin:0 0 2px;font-size:28px;letter-spacing:.16em;color:#f4e6c8;text-shadow:0 2px 0 #000}
#navy .sub0{color:var(--sub);font-size:13px;margin-bottom:12px;text-align:center}
#navy .nvw{display:flex;gap:14px;align-items:stretch}
#navy .scr{max-height:min(540px,calc(100vh - 190px));overflow-y:auto;overscroll-behavior:contain}
#navy .nvl{display:grid;grid-template-columns:repeat(2,268px);grid-auto-rows:1fr;gap:10px}
#navy .nc{font:inherit;text-align:left;padding:10px 12px;border:1px solid var(--ln);border-radius:6px;background:linear-gradient(180deg,rgba(20,40,60,.92),rgba(10,22,34,.92));color:var(--sub);font-size:12.5px;line-height:1.5;cursor:pointer;display:flex;gap:10px;align-items:flex-start}
#navy .nc.on{border-color:#ffd98a;box-shadow:0 0 0 1px #ffd98a inset;background:linear-gradient(180deg,rgba(44,58,66,.95),rgba(20,30,38,.95))}
#navy .nc b{display:block;font-size:15.5px;color:var(--tx);letter-spacing:.04em;line-height:1.35}
#navy .nc .cur{display:inline-block;margin-top:3px;padding:0 7px;border-radius:9px;background:#e0a93b;color:#1b1206;font-size:11.5px;font-weight:700}
#navy .nc .fp{color:#ffd27a}
#navy .nd .sd{color:var(--sub);font-size:13px}
#navy .sl button{font:inherit;font-size:12.5px;padding:2px 12px;border:1px solid var(--ln2);background:#13263a;color:var(--tx);cursor:pointer}
#navy .sl button:disabled{opacity:.4;cursor:default}
#navy .fxr{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid var(--ln2);cursor:pointer}#navy .fxr.on{background:#1d3348}#navy .fxr button:disabled{opacity:.4}
#navy .sl button.on{background:#e0a93b;color:#1b1206;font-weight:700;border-color:#e0a93b}
#navy .tdb{display:flex;gap:14px;align-items:center;margin-bottom:6px;color:var(--sub);font-size:12.5px;width:720px}
#navy .tdb b{color:#f4e6c8;font-size:15px}#navy .tdb .fp{margin-left:auto;color:#ffd27a}
#navy .tg0{display:inline-flex;gap:3px}#navy .tg0 i{width:18px;height:9px;border-radius:2px;background:#243a4e}
#navy .tg0 i.on{background:#f4e6c8}#navy .tg0 i.on.m{background:#ff8a7a}#navy .tg0 i.on.p{background:#6fd08a}
#navy button.bk.sm{font-size:12.5px;padding:6px 10px}
#navy .chl{display:flex;flex-direction:column;gap:8px;width:470px}
#navy .cc{font:inherit;text-align:left;flex:1;padding:8px 12px;border:1px solid var(--ln);border-radius:6px;background:linear-gradient(180deg,rgba(20,40,60,.92),rgba(10,22,34,.92));color:var(--sub);font-size:12.5px;line-height:1.5;cursor:pointer;display:flex;gap:12px;align-items:center}
#navy .cc.on{border-color:#ffd98a;box-shadow:0 0 0 1px #ffd98a inset}
#navy .cc b{display:block;font-size:16px;color:var(--tx)}
#navy .cc i{flex:none;width:46px;height:46px;border-radius:6px;border:1.5px solid #e0a93b;color:#ffd27a;font-style:normal;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;background:rgba(224,169,59,.12)}
#navy .cc.lock{opacity:.55}#navy .cc.lock i{border-color:#4a5f75;color:#8fa3b8;background:none;font-size:13px}
#navy .dif{display:flex;gap:6px;margin-top:8px}
#navy .dif button{font:inherit;font-size:13px;padding:4px 12px;border-radius:4px;border:1px solid var(--ln2);background:#13263a;color:var(--tx);cursor:pointer}
#navy .dif button.on{background:var(--dc);color:#0b1620;font-weight:700;border-color:var(--dc)}
#navy .nd.sy{font-size:13px;line-height:1.6;width:630px}
#navy .nd.sy p{margin:3px 0 5px}
#navy .nd.sy b{color:#f4e6c8}
#navy .nd.sy .tg{margin-left:8px;color:#ffd27a;font-size:12px}
#navy .syi{display:flex;align-items:center;gap:6px;flex-wrap:wrap}#navy .syi .uic{width:20px;height:20px}#navy .tdb .uic{width:16px;height:16px}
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
function story(k,back){const n=navyGet(k),ST=DATA.navy.story,L=ST.ch[k]||[],PL=ST.part.list[k]||[],N=ST.part.n;
  // 15の戦いは1画面に入らないので、右の欄の中でスクロールする（もどるボタンは欄の外に出し、いつも見えるようにする）
  el.innerHTML=`<h2>物語</h2><div class="sub0">${Object.values(ST.sides).map(s=>esc(s.n)+'＝'+s.navies.map(q=>esc(navyGet(q).short)).join('・')).join('　対　')}</div>
   <div class="nvw" style="align-items:flex-start"><div class="nd sy scr"><div class="h4" style="margin-top:0">あらすじ</div>${ST.acts.map(a=>`<p><b>${esc(a.n)}</b>　${esc(a.txt)}</p>`).join('')}</div>
   <div class="nd sy scr"><div class="h4" style="margin-top:0">${esc(n.n)}の物語（3つの部・${L.length}の戦い）</div>${PL.map((pt,pi)=>`<div class="h4">第${pi+1}部　${esc(pt.n)}</div><p>${esc(pt.txt)}</p>`+L.slice(pi*N,pi*N+N).map((c,i)=>{const M=DATA.missions[c.ms]||{n:c.ms};return`<p><b>${i+1}　${esc(c.t)}</b><span class="tg">${esc(c.pl)}・目標「${esc(M.n)}」・敵 ${esc(navyGet(c.foe).short)}</span><br>${esc(c.txt)}</p>`}).join('')).join('')}</div></div>
   <div class="ft" style="width:min(1100px,92vw);margin-top:10px;display:flex;justify-content:space-between;align-items:center;gap:12px"><span style="color:var(--sub);font-size:12.5px">右の欄は、マウスのホイールか指でスクロールできます。メニューの「物語を進める」の海図から出撃します。</span><button class="bk" id="nvSB">もどる</button></div>`;
  $('nvSB').onclick=back}
// 海図（架空の世界。国の名前は海軍の短い名前）
// 海図：背景は先生の絵（data/MAPART.js、720×400 にのばす）。name＝海軍の名前の位置、sea＝海の名前。港と戦いのしるしの位置は DATA.navy.story（絵の海の上に置く）
const MAP={name:[['vest',38,262],['albe',182,186],['lute',268,262],['wald',388,236],['volg',500,214],['hino',606,120]],
  sea:[['大洋',118,222],['北の海',330,56],['氷の海',470,40],['東の海',642,160],['南の海',440,352]]};
const portsOf=k=>{const S0=DATA.navy.story.sides[sideOf(k)];return(S0?S0.navies:[k]).map(w=>({w,xy:PT().xy[w]}))};
const portNear=(k,xy)=>portsOf(k).reduce((a,b)=>Math.hypot(b.xy[0]-xy[0],b.xy[1]-xy[1])<Math.hypot(a.xy[0]-xy[0],a.xy[1]-xy[1])?b:a);
function shipAt(k,L,C){const last=L[Math.min(C.step,L.length+1)-2],home=PT().xy[k];if(!last)return{xy:home,port:home};const pt=portNear(k,last.xy).xy;return{xy:C.sea?[last.xy[0]+20,last.xy[1]-16]:pt,port:pt}}
function mapSvg(k,L,C,sel,LL){const P=[];LL=LL||L;
  P.push(typeof MAPART!=='undefined'?`<image href="${MAPART.chart}" x="0" y="0" width="720" height="400" preserveAspectRatio="none"/>`:`<rect width="720" height="400" fill="#e9e0c8"/>`);
  for(const [s,x,y] of MAP.sea)P.push(`<text x="${x}" y="${y}" fill="#5b7f99" font-size="14" letter-spacing="5" font-family="BIZ UDPMincho,serif" opacity=".85">${s}</text>`);
  for(const [w,x,y] of MAP.name){const sd=sideOf(w)===sideOf(k);P.push(`<text x="${x}" y="${y}" fill="${w===k?'#7a4a00':sd?'#2f5f3c':'#8a2f25'}" font-size="${w===k?15:13}" font-weight="700" paint-order="stroke" stroke="#f3ead2" stroke-width="3.5">${esc(navyGet(w).short)}</text>`)}
  // 章をつなぐ線と、章のしるし
  P.push(`<polyline points="${LL.map(c=>c.xy.join(',')).join(' ')}" fill="none" stroke="#8a5a1c" stroke-opacity=".7" stroke-width="2" stroke-dasharray="5 5"/>`);
  {const OL=LL.filter(c=>opOf(c.no));if(OL.length>1){P.push(`<polyline points="${OL.map(c=>c.xy.join(',')).join(' ')}" fill="none" stroke="#b8432a" stroke-opacity=".8" stroke-width="3.5" stroke-linejoin="round"/>`);const [x,y]=OL[0].xy;P.push(`<text x="${x}" y="${y-19}" text-anchor="middle" fill="#a3341d" font-size="11.5" font-weight="700" paint-order="stroke" stroke="#f3ead2" stroke-width="3">連戦</text>`)}}
  LL.forEach(c=>{const no=c.no,i=no-1,r=C.res[i],cur=no===C.step,[x,y]=c.xy,col=r==='W'?'#2f7a43':r==='L'?'#b0392b':cur?'#b06a00':'#5d5246';
    P.push(`<g data-ch="${no}" style="cursor:${r||cur?'pointer':'default'}">${cur?`<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#c27400" stroke-width="2.5"><animate attributeName="r" values="15;23;15" dur="1.6s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;.15;1" dur="1.6s" repeatCount="indefinite"/></circle>`:''}
      <circle cx="${x}" cy="${y}" r="13" fill="${no===sel?'#ffe7a8':'#f6efdc'}" stroke="${col}" stroke-width="${no===sel?3.5:2}"/><text x="${x}" y="${y+5}" text-anchor="middle" fill="${col}" font-size="14" font-weight="700">${r==='W'?'勝':r==='L'?'敗':(no-1)%PN()+1}</text>
      <text x="${x}" y="${y+28}" text-anchor="middle" fill="${col}" font-size="11.5" font-weight="700" paint-order="stroke" stroke="#f3ead2" stroke-width="3.5">${esc(c.pl)}</text>${!r&&bossStage(C,c)?`<g transform="translate(${x+15},${y-15})"><polygon points="0,-9 8,-3 6,7 -6,7 -8,-3" fill="#5a1512" stroke="#ff8a7a" stroke-width="1.5"/><text y="4" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">旗</text></g>`:''}</g>`)});
  for(const q of Object.keys(PT().xy)){const [x,y]=PT().xy[q],own=sideOf(q)===sideOf(k);P.push(`<g opacity="${own?1:.45}"><rect x="${x-7}" y="${y-7}" width="14" height="14" rx="2" fill="${own?'#dbe8f2':'#f0dcd6'}" stroke="${own?'#1f4f7a':'#8a3a30'}" stroke-width="1.5"/><text x="${x}" y="${y+4}" text-anchor="middle" fill="${own?'#1f4f7a':'#8a3a30'}" font-size="10" font-weight="700">${LANG==='en'?'P':'港'}</text></g>`)}
  {const A=shipAt(k,L,C),[x,y]=A.xy;if(C.sea)P.push(`<line x1="${x}" y1="${y}" x2="${A.port[0]}" y2="${A.port[1]}" stroke="${C.ev?'#b0392b':'#1f4f7a'}" stroke-width="1.8" stroke-dasharray="3 4"/>`);
    if(C.ev){const mx=(x+A.port[0])/2,my=(y+A.port[1])/2;P.push(`<g><circle cx="${mx}" cy="${my}" r="11" fill="#5a1512" stroke="#ff6a5a" stroke-width="2"><animate attributeName="r" values="10;14;10" dur="1s" repeatCount="indefinite"/></circle><text x="${mx}" y="${my+5}" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">！</text></g>`)}
    P.push(`<g transform="translate(${x},${y})"><polygon points="0,-10 6,7 0,4 -6,7" fill="#1f4f7a" stroke="#f3ead2" stroke-width="1.5"/><text x="${x>600?-10:10}" y="-6" text-anchor="${x>600?'end':'start'}" fill="#1f4f7a" font-size="11" font-weight="700" paint-order="stroke" stroke="#f3ead2" stroke-width="3.5">あなたの艦</text></g>`)}
  return`<svg viewBox="0 0 720 400" width="720" height="400" style="display:block;border:1px solid var(--ln2);border-radius:6px;font-family:inherit">${P.join('')}</svg>`}
// 物語を進める：海図から章へ出撃する。勝っても負けても次の章へ進み、戦況が変わる。前の章はもう一度戦える（名声ポイントをかせぐ）
// 戦いのあとは海の上にいて、寄港する（修理・補充。途中で追撃や待ちぶせにあうことがある）か、このまま次の戦いへ進むかをえらぶ
let SLOT='solo';
window.storySlot=v=>{SLOT=v==='coop'?'coop':'solo'};window.campGet=campGet;   // メニューの「マルチプレイ」の物語は協力の進み具合で開く（escmenu.js の menuTidy）
window.showStory=function(back){const k=navyKey(),n=navyGet(k),ST=DATA.navy.story,P0=PT(),L=(ST.ch[k]||[]).map((c,i)=>Object.assign({no:i+1},c));let sel=0,sure=false,note='',vp=0,quit=false;
  const AN=DATA.ally.n,alN=a=>{const q=a.split('@');return(q[1]?navyGet(q[1]).short+'の':'')+AN[q[0]]};
  const draw=()=>{if(netHost())SLOT='coop';const C=campGet(SLOT),over=C.step>L.length,td=campTide(C),f=fameLoad(),top=Math.min(C.step,L.length);if(!sel||sel>top||C.ev){sel=C.ev?Math.max(1,C.step-1):top;vp=0}if(!vp)vp=partOf(sel);const curP=partOf(top),LL=L.slice((vp-1)*PN(),vp*PN()),PL=(ST.part.list[k]||[])[vp-1]||{n:'',txt:''},PJ=campParts(C),pr=C.res.slice((vp-1)*PN(),vp*PN()),pw=pr.filter(x=>x==='W').length;
    const c=C.ev?chOf(sel,C.ev):L[sel-1],M=DATA.missions[c.ms]||{n:c.ms,sub:''},F=navyGet(c.foe),act=ST.acts[((C.ev?L[sel-1]:c).act||1)-1],DK=DATA.diff.find(x=>x.k===DIFF)||DATA.diff[1],r=C.ev?'':C.res[sel-1],cur=!!C.ev||(sel===C.step&&!over);
    const tm=c.time||M.time,oth=[...new Set((c.al||[]).map(a=>a.split('@')[1]).filter(Boolean))],end=over?campEnd(k,C):null,bSt=!r&&!C.ev?bossStage(C,c):0,bN=c.no%PN()===0&&BOSS().list[c.foe]?BOSS().list[c.foe].n:'',atSea=C.sea&&!C.ev&&!over,O=!over&&!C.ev&&opOf(C.step),inOp=!!(O&&C.sea&&C.step>O.first),oSel=opOf(sel);
    const free=campFree(C),cc=Math.max(1,Math.round(P0.cost*cbG().crewCost)),need=Math.ceil((100-C.crew)/cc),pay=Math.min(need,f.pts||0),pRisk=C.last==='L'?P0.pLost:(C.dmg>=P0.hurtDmg||C.crew<=P0.hurtCrew)?P0.pHurt:0;
    el.innerHTML=`<h2>物語を進める</h2><div class="sub0">${esc(n.n)}　${sideLine(k)}　<span class="sl"><button data-sl="solo" class="${SLOT==='solo'?'on':''}">1人で進める</button><button data-sl="coop" class="${SLOT==='coop'?'on':''}" data-tip="協力プレイの進み具合は、部屋を作る人の画面に保存されます。">協力プレイで進める</button></span></div>
     <div class="nvw"><div><div class="tdb"><b>戦況：${tideN(td)}</b><span class="tg0" data-tip="${esc(tideFx(td))}">${[-3,-2,-1,0,1,2,3].map(v=>`<i class="${v===td?'on':''}${v<0?' m':v>0?' p':''}"></i>`).join('')}</span><span class="fp" data-tip="名声ポイント">${uiIc('g_fame')} ${f.pts||0}</span></div><div class="tdb"><span class="sl">${[1,2,3].map(q=>`<button data-vp="${q}" class="${q===vp?'on':''}"${q>curP?' disabled':''}>第${q}部</button>`).join('')}</span><b style="font-size:13.5px">${esc(PL.n)}</b><span>${pr.length}/${PN()}戦　${pw}勝${pr.length-pw}敗${PJ[vp-1]?'　判定：'+PJ[vp-1].n:''}</span><span class="fp" style="color:var(--sub)" data-tip="寄港地での無料の補充 ${free}%まで">${uiIc('u_crew')} ${free}%</span><span class="fp" style="color:#bfe0ff" data-tip="${esc(admText())}">${uiIc('adm')} ${esc(typeof admRank==='function'?admRank().r.n:'')}</span></div>${mapSvg(k,L,C,C.ev?0:sel,LL)}
      <div class="tdb" style="margin:6px 0 0;flex-wrap:wrap;row-gap:4px"><b style="font-size:13px">${C.ev?'追われています':inOp?'連戦の途中（'+(O.i-1)+'/'+O.n+' 終了）':C.sea&&!over?'海の上':'寄港中'}</b><span style="color:${C.crew<100||C.dmg||inOp?'#ffd27a':'var(--sub)'}">${shipState(C)}${inOp&&supText(C.sup)?'・'+supText(C.sup):''}</span>
       ${C.sea&&!over&&C.wear&&C.hands>0?`<button class="bk sm" id="syFix" style="border-color:#ffd27a;color:#ffd27a">艦内を確認する（修理の手数 ${C.hands}）</button>`:''}${inOp?`<button class="bk sm" id="syQuit" style="border-color:#ff8a7a;color:#ff8a7a">${quit?'本当に引き返す（のこりの'+(O.last-C.step+1)+'戦は敗北になります）':'引き返す（作戦をやめて寄港する）'}</button><span>連戦の途中なので、寄港できません。</span>`:atSea?`<button class="bk sm" id="syPort">寄港する（修理・補充）</button><span>${pRisk?'途中で敵にあうおそれ：'+(pRisk>=.6?'大きい':'ある'):'安全に寄港できます'}</span>`:''}
       ${!C.sea&&C.crew<100?`<button class="bk sm" id="syCrew"${pay?'':' disabled'}>乗員を補充する（名声 ${pay||need}点で ＋${Math.min(100-C.crew,(pay||need)*cc)}%）</button>`:''}
       ${note?`<span style="flex-basis:100%"><b style="color:#ffd27a;font-size:12.5px">${esc(note)}</b></span>`:''}</div></div>
     <div class="nd sy" style="width:520px">${end?`<div class="h4" style="margin-top:0">結末「${end.n}」（${campWins(C)}勝${C.res.length-campWins(C)}敗　部の判定：${PJ.map(x=>x.n).join('・')}）</div><p style="font-size:14px;color:#fff">${esc(end.txt)}</p>`:`<div class="h4" style="margin-top:0">第${vp}部　${esc(PL.n)}</div><p>${esc(PL.txt)}</p>`}
      <div class="h4"${C.ev?' style="color:#ff8a7a"':''}>${C.ev?'続きの戦闘　':'第'+partOf(sel)+'部 '+((sel-1)%PN()+1)+'　'}${esc(c.t)}（${esc(c.pl)}）${r?'　'+(r==='W'?'勝利':'敗北')+(C.mk[sel-1]?'・評価 '+C.mk[sel-1]:''):''}</div><p style="font-size:14px;color:#fff">${esc(r?(r==='W'?c.win:c.lose):c.txt)}</p>${oSel&&!r&&!C.ev?`<p style="color:#ffb37a" data-tip="${oSel.i===1?'この戦いから'+oSel.n+'戦は、寄港せずに続けて戦います。損傷・乗員・弾薬庫の弾・燃料を持ちこします。艦が沈むと、作戦は失敗です。'+(cur&&C.sea?'出撃の前に寄港して、艦をととのえておくと安心です。':''):'寄港できません。前の戦いの損傷・乗員・弾・燃料のままで戦います。'}"><b>連戦 ${oSel.i}/${oSel.n}</b>　${uiIc('u_port')} ✗</p>`:''}${bSt?`<p style="color:#ff8a7a" data-tip="${c.no>=L.length?'この戦いは決戦です。旗艦は退きません。沈めるまで戦います。':bSt>1?'前に戦った旗艦が、ふたたびあらわれます（'+bSt+'回め。前より強くなっています）。':'この戦いに、敵の旗艦があらわれます。耐久をへらすと退かせることができます。'}戦闘の役は、主砲・測距儀・機関のどこをねらうかをえらべます。"><b>敵の旗艦「${esc(bN)}」</b>${bSt>1?'　'+bSt+'回め':''}${c.no>=L.length?'　決戦':''}</p>`:bN&&!r&&!C.ev&&C.bs[c.foe]?`<p style="color:#8fd0a0">敵の旗艦「${esc(bN)}」は、もう沈めました。この戦いにはあらわれません。</p>`:''}
      <p class="syi" data-tip="${esc(M.n)}：${esc(M.sub||'')}">${uiIc('ms_'+c.ms)} <b>${esc(M.n)}</b>${c.need?'　'+uiIc('ms_destroy')+' ×'+c.need:''}${tm?'　'+uiIc('u_time')+' '+Math.floor(tm*DK.time/60)+':'+String(Math.round(tm*DK.time)%60).padStart(2,'0'):''}</p>
      <p class="syi" data-tip="敵：${esc(F.n)}\n${navyFoeFx(F).map(x=>esc(x.n)+' '+x.txt).join('\n')}${slopeText(partOf(sel))?'\n'+slopeText(partOf(sel)):''}" style="color:#ff9a8a">${uiFlag(F)} ${esc(F.short||F.n)}</p>
      <p class="syi" data-tip="${(c.al||[]).length?'味方：'+(c.al||[]).map(alN).map(esc).join('・'):'味方なし（1隻で戦います）'}${oth.map(o=>'\n'+esc(navyGet(o).short)+'の艦：'+navyAllyFx(navyGet(o)).map(x=>esc(x.n)+' '+x.txt).join('・')).join('')}">${(c.al||[]).length?uiIc('u_ally')+' '+(c.al||[]).map(alN).map(esc).join('・'):uiIc('u_solo')}</p>
      <div class="dif">${DATA.diff.map(x=>`<button data-d="${x.k}" class="${x.k===DIFF?'on':''}" style="--dc:${x.col}">${x.n}</button>`).join('')}</div>
      <div class="ft"><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="bk sm" id="syFame" data-tip="乗員を鍛える">${uiIc('g_train')} 鍛える</button><button class="bk sm" id="syNavy" data-tip="海軍を変える">${uiFlag(n)} 海軍</button><button class="bk sm" id="syRe" data-tip="最初からやりなおす">${sure?'本当に最初から（進み具合が消えます）':uiIc('u_redo')+' 最初から'}</button><button class="bk sm" id="syBack">もどる</button></span>
       <button class="go" id="syGo">${cur?(netHost()?'全員で出撃する':SLOT==='coop'?'部屋を作って出撃':C.sea&&C.ship?(C.ev?'この艦で出撃する':inOp?'連戦を続ける（この艦で出撃）':'寄港せずに、この艦で出撃'):'出撃する'):'もう一度戦う'}</button></div>
      <div style="color:var(--sub);font-size:12px;text-align:right;margin-top:3px">${cur?(inOp?'連戦の途中です。損傷・乗員・弾・燃料は、前の戦いのままです。':atSea&&(C.crew<100||C.dmg)?'寄港しないと、乗員と損傷はそのままで、同じ艦で戦います。':''):'もう一度戦っても、戦況と艦のようすは変わりません。名声ポイントはもらえます。'}</div></div></div>`;
    if(netHost()){el.querySelectorAll('[data-sl],#syNavy,#syFame').forEach(b=>{b.disabled=true;b.style.opacity=.4});$('syBack').textContent='部屋の画面へもどる';if(!cur)$('syGo').textContent='全員でもう一度戦う';campShare()}
    el.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{const no=+b.dataset.ch;if(!C.ev&&no<=top){sel=no;vp=partOf(no);sure=false;note='';draw()}});
    el.querySelectorAll('[data-vp]').forEach(b=>b.onclick=()=>{vp=+b.dataset.vp;sel=Math.min(top,vp*PN());if(partOf(sel)!==vp)sel=(vp-1)*PN()+1;sure=false;note='';const v=vp;draw();vp=v});
    if($('syFix'))$('syFix').onclick=()=>showRepair(SLOT,()=>showStory(back));
    el.querySelectorAll('[data-sl]').forEach(b=>b.onclick=()=>{SLOT=b.dataset.sl;sel=0;vp=0;sure=false;note='';draw()});
    el.querySelectorAll('.dif button').forEach(b=>b.onclick=()=>{DIFF=b.dataset.d;LS.set('bsc_diff',DIFF);draw()});
    const close=()=>{el.style.display='none';campUnshare()};
    $('syBack').onclick=()=>{close();if(back)back()};
    $('syNavy').onclick=()=>showNavy(()=>showStory(back));
    $('syFame').onclick=()=>{close();showFame(()=>showStory(back))};
    $('syRe').onclick=()=>{if(!sure){sure=true;draw();return}campPut(SLOT,{step:1,res:[],mk:[]});sure=false;sel=0;vp=0;note='';draw()};
    // 寄港する：負けたあとは追撃、勝っても艦が傷ついていれば待ちぶせにあうことがある。何もなければ寄港して修理し、乗員が free% まで配属される
    if($('syPort'))$('syPort').onclick=()=>{const ev=Math.random()<pRisk?(C.last==='L'?'pursuit':'ambush'):'';if(ev){C.ev=ev;note='寄港地へ向かう途中で、敵に見つかりました。「'+ST.ev[ev].t+'」に出撃します。'}else{arrive(C);note='寄港しました。艦を修理し、'+(C.crew<100?'新しい水兵が配属されて乗員は'+C.crew+'%になりました。':'乗員もそろっています。')}campPut(SLOT,C);sel=0;vp=0;draw()};
    // 引き返す：連戦をやめて寄港する。のこりの戦いは敗北になる（艦と乗員は助かる）
    if($('syQuit'))$('syQuit').onclick=()=>{if(!quit){quit=true;draw();return}quit=false;for(let q=C.step;q<=O.last;q++){C.res[q-1]='L';C.mk[q-1]='−'}C.step=O.last+1;C.last='L';arrive(C);campPut(SLOT,C);note='作戦をやめて寄港しました。のこりの戦いは敗北になります。艦を修理し、乗員は'+C.crew+'%になりました。';sel=0;vp=0;draw()};
    if($('syCrew'))$('syCrew').onclick=()=>{if(!pay)return;C.crew=Math.min(100,C.crew+pay*cc);campPut(SLOT,C,pay);note='名声ポイント'+pay+'点で、乗員を'+C.crew+'%まで補充しました。';draw()};
    $('syGo').onclick=()=>{close();
      // 協力プレイの部屋にいるとき：部屋にもどらずに、えらんだ戦いへ全員で出航する（艦と役はそのまま）
      if(netHost()&&NET.D){NET.mid=chMid(c,'coop');Promise.resolve(NET.db.update(netR('meta'),{mid:NET.mid})).then(()=>netStart()).catch(e=>{console.error(e);if(typeof netLobby==='function')netLobby()});return}
      if(cur&&SLOT==='solo'&&C.sea&&C.ship){let D=null;try{D=JSON.parse(C.ship)}catch(e){}if(D&&D.units){SAIL=D;MENU_BACK=true;$('title').style.display='none';goBattle(chMid(c,SLOT));return}}
      NVCH={no:sel,slot:SLOT,ev:C.ev||''};if(typeof MENU_BACK!=='undefined')MENU_BACK=true;showMenu(SLOT==='coop'?'multi':'sail')}};
  draw();el.style.display='flex'};
// ----- 協力プレイの物語：部屋を作った人の海図（と艦内の確認）を、部屋の全員の画面に出す -----
// 部屋を作った人が画面をかくたびに、その中身を rooms/<番号>/camp に書く。ほかの人はそれを同じ場所に出す（ボタンは押せない）。
// 部屋を作った人が海図で次の戦いをえらんで「全員で出撃する」をおすと、部屋にもどらずに、同じ艦・同じ役のまま全員が出航する
const netOn=()=>typeof NET!=='undefined'&&NET.on,netHost=()=>netOn()&&NET.host;
function campShare(){if(!netHost()||!NET.db)return;try{NET.db.set(netR('camp'),{h:el.innerHTML,t:Date.now()})}catch(e){console.warn('camp',e)}}
function campUnshare(){if(!netHost()||!NET.db)return;try{NET.db.remove(netR('camp'))}catch(e){}}
function campShow(v){if(!netOn()||NET.host)return;if(!v||!v.h||NET.live){if(el._remote){el._remote=false;el.style.display='none'}return}
  el.innerHTML=v.h;el._remote=true;el.querySelectorAll('button').forEach(b=>{b.disabled=true;b.style.cursor='default'});el.querySelectorAll('[data-ch],[data-rm],[data-rw]').forEach(g=>g.style.cursor='default');
  const h=el.querySelector('.sub0');if(h)h.insertAdjacentHTML('afterend','<div style="color:#ffd27a;font-size:13.5px;margin:-6px 0 8px">部屋を作った人が、次の戦いをえらんでいます。決まると、全員がそのまま出航します。</div>');el.style.display='flex'}
if(typeof netListen==='function'){const _nl=netListen;netListen=function(){_nl();if(typeof NET!=='undefined'&&NET.db&&!NET.host)NET.unsub.push(NET.db.on(netR('camp'),campShow))};
  const _nb=netBeginLocal;netBeginLocal=function(D,mid){el._remote=false;el.style.display='none';return _nb(D,mid)};
  const _nv=netLeave;netLeave=function(q){if(el._remote){el._remote=false;el.style.display='none'}return _nv(q)}}
// 艦内の確認：戦いのあと、こわれた部屋・浸水・火災を見て、かぎられた手数で修理と応急処置をえらぶ。えらんだあとの状態で、次の戦い（追撃戦など）が始まる
window.showRepair=function(slot,back){const C=campGet(slot),P0=PT();let D=null;try{D=JSON.parse(C.ship)}catch(e){}
  if(!D||!D.units||!C.wear){if(back)back();return}
  const SH=buildShip(D),W0=C.wear,H0=C.hands;let L=wearParse(W0),hands=H0,pick=null;const by=()=>Object.fromEntries(L.map(w=>[w.id,w]));
  const cs=SH.rooms.flatMap(r=>r.cells),c0=Math.min(...cs.map(q=>q[0])),c1=Math.max(...cs.map(q=>q[0])),d0=Math.min(...cs.map(q=>q[1])),d1=Math.max(...cs.map(q=>q[1])),Z=Math.max(14,Math.min(40,Math.floor(760/(c1-c0+1)))),sea=typeof DES!=='undefined'&&DES.deck!=null?DES.deck:d0;
  const stat=w=>[w.fire>=1?'火災':'',w.leak?'外板に穴':'',w.water>=2?'浸水 '+Math.min(100,w.water)+'%':'',w.hp<100?'耐久 '+w.hp+'%':'',!(w.hp<100)&&w.dev.some(v=>v<99)?'装置の損傷':''].filter(Boolean).join('・');
  const jobs=w=>[w.fire>=1&&{k:'fire',n:'消火',c:1},w.leak&&{k:'patch',n:'穴ふさぎ',c:2},w.water>=2&&{k:'drain',n:'排水',c:1,off:w.leak?'先に穴をふさぎます':''},(w.hp<100||w.dev.some(v=>v<99))&&{k:'fix',n:'修理',c:1,off:w.fire>=1?'先に火を消します':''}].filter(Boolean);
  const act=(w,k)=>{if(k==='fire')w.fire=0;else if(k==='patch')w.leak=0;else if(k==='drain')w.water=0;else{w.hp=Math.min(100,w.hp+P0.fixHp);w.dev=w.dev.map(v=>Math.min(100,v+P0.fixHp))}};
  const draw=()=>{const B=by(),rows=SH.rooms.filter(r=>B[r.id]),G=[];
    for(const r of SH.rooms){const w=B[r.id],on=pick===r.id,col=!w?'#22384a':w.fire>=1?'#7a2a1c':w.hp<35?'#5a3030':w.hp<100||w.dev.some(v=>v<99)?'#5a4a2a':'#22384a';
      for(const q of r.cells){const x=(q[0]-c0)*Z,y=(q[1]-d0)*Z;G.push(`<rect data-rm="${r.id}" x="${x+1}" y="${y+1}" width="${Z-2}" height="${Z-2}" fill="${col}" stroke="${on?'#ffd27a':w?'#c9a35a':'#3a5670'}" stroke-width="${on?2.5:1}" style="cursor:pointer"/>`);
        if(w&&w.water>=2){const h=Math.max(3,(Z-2)*Math.min(1,w.water/100));G.push(`<rect x="${x+1}" y="${y+Z-1-h}" width="${Z-2}" height="${h}" fill="#3f8fd0" opacity=".7" pointer-events="none"/>`)}}
      const [cx,cy]=[(r.c-c0+r.w/2)*Z,(r.d-d0+r.h/2)*Z];if(w)G.push(`<text x="${cx}" y="${cy+4}" text-anchor="middle" font-size="${Math.min(13,Z*.42)}" fill="#fff" pointer-events="none" paint-order="stroke" stroke="#0c1a24" stroke-width="2.5">${w.fire>=1?'火':w.leak?'穴':w.water>=2?'水':'損'}</text>`)}
    el.innerHTML=`<h2>艦内の確認</h2><div class="sub0">戦いのあとの艦のようすです。部屋をえらび、修理と応急処置を決めます。手数にはかぎりがあります。「これで決める」をおすと、えらびなおせません。寄港すれば、のこりはすべて直ります。</div>
     <div class="nvw"><div><div class="tdb" style="width:${(c1-c0+1)*Z}px"><b>のこりの手数：${hands}</b><span>はじめの手数 ${H0}（勝ったあとは多く、負けたあとは少ない。応急の得意な海軍と乗員の多い艦は多い）</span></div>
       <svg width="${(c1-c0+1)*Z}" height="${(d1-d0+1)*Z}" style="display:block;background:#0c2233;border:1px solid var(--ln2);border-radius:6px;font-family:inherit">${G.join('')}</svg>
       <div class="tdb" style="margin-top:6px;width:${(c1-c0+1)*Z}px;flex-wrap:wrap;row-gap:2px"><span><i style="display:inline-block;width:11px;height:11px;background:#7a2a1c;vertical-align:-1px"></i> 火災　<i style="display:inline-block;width:11px;height:11px;background:#5a3030;vertical-align:-1px"></i> 大きな損傷　<i style="display:inline-block;width:11px;height:11px;background:#5a4a2a;vertical-align:-1px"></i> 損傷　<i style="display:inline-block;width:11px;height:11px;background:#3f8fd0;vertical-align:-1px"></i> 浸水</span>
        <span style="flex-basis:100%">火をのこすと、次の戦いまでに耐久が${P0.leftFire}%へります。穴をのこすと、水が${P0.leftLeak}%ふえます。</span></div></div>
      <div class="nd sy" style="width:430px"><div class="h4" style="margin-top:0">こわれた所（${rows.length}）</div>
       <div style="max-height:400px;overflow:auto">${rows.length?rows.map(r=>{const w=B[r.id];return`<div class="fxr${pick===r.id?' on':''}" data-rw="${r.id}"><div><b>${esc(r.n)}</b>　<span style="color:var(--sub);font-size:12px">${stat(w)}</span></div><div>${jobs(w).map(j=>`<button class="bk sm" data-jr="${r.id}" data-jk="${j.k}"${j.off||hands<j.c?' disabled':''} title="${j.off||''}">${j.n}（${j.c}）</button>`).join(' ')}</div></div>`}).join(''):'<p>こわれた所は、すべて直りました。</p>'}</div>
       <div class="ft"><span style="display:flex;gap:8px"><button class="bk sm" id="fxRe">えらびなおす</button></span><button class="go" id="fxOk">これで決める</button></div></div></div>`;
    el.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{pick=b.dataset.rm;draw();const q=el.querySelector('[data-rw="'+pick+'"]');if(q)q.scrollIntoView({block:'nearest'})});
    el.querySelectorAll('[data-rw]').forEach(b=>b.onclick=e=>{if(e.target.tagName==='BUTTON')return;pick=b.dataset.rw;draw()});
    el.querySelectorAll('[data-jr]').forEach(b=>b.onclick=()=>{const w=by()[b.dataset.jr],j=jobs(w).find(x=>x.k===b.dataset.jk);if(!j||j.off||hands<j.c)return;hands-=j.c;act(w,j.k);pick=w.id;L=wearParse(wearStr(L));draw()});
    campShare();
    $('fxRe').onclick=()=>{L=wearParse(W0);hands=H0;draw()};
    // 決める：のこした火と穴は、次の戦いまでに被害が進む。決めたあとは、えらびなおせない
    $('fxOk').onclick=()=>{const C2=campGet(slot);for(const w of L){if(w.fire>=1){w.hp=Math.max(0,w.hp-P0.leftFire);w.dev=w.dev.map(v=>Math.max(0,v-P0.leftFire))}if(w.leak)w.water=Math.min(100,w.water+P0.leftLeak)}
      C2.wear=wearStr(L);C2.hands=0;C2.dmg=wearPct(C2.wear,C2.nr);campPut(slot,C2);el.style.display='none';if(back)back()}};
  draw();el.style.display='flex'};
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
const _sm=showMenu;showMenu=function(page){if(!page)NVCH=null;   // メニューのはじめの画面にもどったら、えらんでいた章は忘れる（あとの「自由に出撃」が章の戦いにならないように）
  _sm(page);if(page){if((page==='sail'||page==='multi')&&NVCH)sailLabel();return}const mn=document.querySelector('#title .menu');if(!mn)return;
  const n=navyGet(navyKey());
  const dn=Math.min(campGet('solo').step-1,(DATA.navy.story.ch[n.k]||[]).length),all=(DATA.navy.story.ch[n.k]||[]).length;NVCH=null;
  mn.insertAdjacentHTML('beforeend',mbIc('mNavy','m_story','物語を進める',navyChosen()?esc(n.short||n.n)+' '+dn+'/'+all:'',(navyChosen()?'所属：'+n.n+'\n':'はじめに海軍をえらびます。\n')+'海図から出撃して物語を進めます。勝つと戦況が有利に、負けると不利になります。'));
  $('mNavy').onclick=()=>{SLOT='solo';navyChosen()?showStory(()=>showMenu()):showNavy(()=>showMenu())};
  menuFit();
  if(!navyChosen()&&!/notitle/.test(location.search))showNavy(()=>showMenu())};
// 章から来た「乗る船」の画面：ボタンの名前を「出撃する」にし、どの章かを出す（画面は作りなおされるので、変わるたびに直す）
function sailLabel(){const T=$('title'),f=()=>{if(!NVCH)return;const b=$('mnGo');if(b&&b.textContent!=='出撃する')b.textContent='出撃する';const mk=$('netMk');if(mk&&mk.textContent!=='部屋を作る')mk.textContent='部屋を作る';const h=T.querySelector('.sub2');
    if(h&&!h.querySelector('.nvtag')){const c=chOf(NVCH.no,NVCH.ev);h.insertAdjacentHTML('afterbegin',`<div class="nvtag">物語　${c.ev?'続きの戦闘':'第'+partOf(c.no)+'部 '+((c.no-1)%PN()+1)}「${esc(c.t)}」に出撃します。乗る船をえらんでください。</div>`)}};
  f();if(!T._nvObs){T._nvObs=new MutationObserver(f);T._nvObs.observe(T,{childList:true})}}
// メニューのボタンの数を見て、幅をちぢめる（ほかのファイルがあとからボタンを足しても効くよう、少しあとにも見る）
function menuFit(){const f=()=>{const mn=document.querySelector('#title .menu');if(mn)mn.classList.toggle('many',mn.children.length>4)};f();setTimeout(f,0)}
// 目標をえらぶ画面（自由な出撃）：敵の海軍をカードに出す（画面は作りなおされるので、変わるたびに足す）
function msDeco(){const ms=$('mission');if(!ms)return;const k=navyKey();ms.querySelectorAll('.mc[data-m]').forEach(c=>{if(c.querySelector('.nvc'))return;const fk=navyFoe(k,c.dataset.m);if(!fk)return;
    const F=navyGet(fk),X=navyFoeFx(F),h=`<div class="nvc" data-tip="敵：${esc(F.n)}\n${esc(X.map(x=>x.n+' '+x.txt).join('\n'))}">${uiFlag(F)} ${esc(F.short||F.n)}</div>`;
    const a=c.querySelector('.mrow')||c.querySelector('.s');if(a)a.insertAdjacentHTML('afterend',h);else c.insertAdjacentHTML('beforeend',h)})}
if($('mission'))new MutationObserver(msDeco).observe($('mission'),{childList:true});
// 結果の画面：どの海軍の名声ポイントか
const _so=showOver;showOver=function(){_so();const b=document.querySelector('#overIn .fame b');if(b&&!b.dataset.nv){b.dataset.nv='1';b.textContent=navyGet(S&&S.nv||navyKey()).short+'の'+b.textContent}
  // 物語の章：勝ち負けを記録して次の章へ進め、戦況と、そのあとの物語を出す（協力プレイでは部屋を作った人の画面が記録する。前の章をもう一度戦ったときは記録しない）
  // 戦いのあとは海の上にいる（乗員と損傷はそのまま）。艦が沈んだときは、助かった乗員が寄港地で新しい艦を受け取る。続きの戦闘（追撃・待ちぶせ・敵中突破）は戦況を変えない
  if(S&&S.chap&&S.over){const c=S.chap,k=S.nv,L=DATA.navy.story.ch[k]||[],slot=String(lastMission||'').split(':')[6]==='coop'?'coop':'solo',win=!!S.over.win,sunk=!!(S.over.sunk||S.over.blow||S.sink);
    if(!S.over.chSaved){S.over.chSaved=1;S.over.chRec=false;if(!netGuest()&&k===navyKey()){const C=campGet(slot),E=c.ev;
      if(E?C.ev===E:C.step===c.no){if(!E){C.res[c.no-1]=win?'W':'L';C.mk[c.no-1]=(S.over.g||gradeOf(S)).mark;C.step=c.no+1;C.last=win?'W':'L';C.sea=true}
        const O=!E&&opOf(c.no);if(sunk){C.crew=PT().sunk;C.dmg=0;arrive(C);S.over.chNote='艦は沈みました。助かった乗員は味方に救助され、寄港地で新しい艦を受け取ります。';if(O&&c.no<O.last){for(let q=c.no+1;q<=O.last;q++){C.res[q-1]='L';C.mk[q-1]='−'}C.step=O.last+1;C.last='L';S.over.chNote+='連戦の途中で艦を失ったので、作戦は失敗です。のこりの'+(O.last-c.no)+'戦は敗北になります。'}}
        else{battleWear(C,win);if(E){if(win||!c.next)arrive(C);else{C.ev=c.next;S.over.chNote='続いて「'+DATA.navy.story.ev[c.next].t+'」が起こります。'}}
          if(O)C.sup=c.no<O.last?(shipSupply(S)||'new'):'';
          if(!E&&C.step>L.length)arrive(C)}
        if(!E&&S.bossSt&&S.fnv){C.bm[S.fnv]=(C.bm[S.fnv]||0)+1;if(S.bossRes==='sunk')C.bs[S.fnv]=1}
        campPut(slot,C);
        if(!E&&S.bossSt&&S.bossRes){const b=BOSS().fame[S.bossRes]||0,n=(BOSS().list[S.fnv]||{}).n||'';if(b){const f=fameLoad();f.pts=(f.pts||0)+b;f.total=(f.total||0)+b;fameSave(f);(S.over.fameB=S.over.fameB||[]).push([S.bossRes==='sunk'?'敵の旗艦の撃沈':'敵の旗艦の撃退',b])}S.over.chNote=(S.over.chNote||'')+'敵の旗艦「'+n+'」を'+(S.bossRes==='sunk'?'撃沈しました':'退かせました')+'。'+(b?'名声ポイント ＋'+b+'点。':'')}
        {const G=DATA.admiral.gain,a0=admRank(),g0=(E?0:win?G.win:G.lose)+(!E&&S.bossSt&&S.bossRes?G[S.bossRes]||0:0),g=Math.round(g0*cbG().adm);if(g){const f=fameLoad();f.adm=(f.adm||0)+g;fameSave(f);const a1=admRank();S.over.admG={g,i0:a0.i,i1:a1.i};S.over.chNote=(S.over.chNote||'')+'司令官の経験 ＋'+g+'。'+(a1.i>a0.i?a1.r.n+'に昇進しました。':'')}}
        if(O&&c.no===O.last){const w=C.res.slice(O.first-1,O.last).filter(r=>r==='W').length,b=(OP().fame||[])[w]||0;if(b){const f=fameLoad();f.pts=(f.pts||0)+b;f.total=(f.total||0)+b;fameSave(f);(S.over.fameB=S.over.fameB||[]).push(['連戦を最後まで',b])}S.over.chNote=(S.over.chNote||'')+'連戦を最後まで戦いました（'+O.n+'戦中'+w+'勝）。'+(b?'名声ポイント ＋'+b+'点。':'')}
        else if(O&&!sunk)S.over.chNote=(S.over.chNote||'')+'連戦の途中です（'+O.i+'/'+O.n+'）。寄港できません。のこり：'+supText(C.sup)+'。';S.over.chRec=true;const td=campTide(C),en=!E&&C.step>L.length?campEnd(k,C):null,pe=!E&&(C.step-1)%PN()===0?campParts(C)[partOf(C.step-1)-1]:null;S.over.chInfo={td:tideN(td),fx:tideFx(td),ship:shipState(C),sea:C.sea,fix:C.sea&&C.hands>0&&!!C.wear,part:pe&&{no:partOf(C.step-1),n:pe.n,w:pe.w,free:campFree(C)},end:en&&{n:en.n,txt:en.txt}}}}}
    const bx=document.querySelector('#overIn .fame')||document.querySelector('#overIn .res');
    // 記録した中身は S.over.chInfo に入れる（協力プレイでは、部屋を作った人の画面の結果がそのまま全員にとどく）
    if(bx&&(!document.getElementById('ovCh')||document.getElementById('ovCh')._i!==!!S.over.chInfo)){const I=S.over.chInfo,net=typeof NET!=='undefined'&&NET.on,old=document.getElementById('ovCh');if(old)old.remove();
      bx.insertAdjacentHTML('afterend',`<div class="fame" id="ovCh" style="line-height:1.6"><b>物語　${c.ev?'続きの戦闘':'第'+partOf(c.no)+'部 '+((c.no-1)%PN()+1)}「${esc(c.t)}」${win?'　勝利':'　敗北'}</b><br>${esc(win?c.win:c.lose)}
       ${I?(I.part?`<br><b>第${I.part.no}部の判定：${I.part.n}</b>（${I.part.w}勝${PN()-I.part.w}敗）　戦況：<b>${I.td}</b>（${I.fx}）・寄港地での無料の補充 ${I.part.free}%まで`:c.ev?'':`<br>第${partOf(c.no)}部　${(c.no-1)%PN()+1}つめの戦い（${PN()}つ終わると、勝った数で部の判定が出ます）`)+`<br>艦のようす：${I.ship}　${I.sea?'いまは海の上です。'+(I.fix?'艦内を確認して、修理と応急処置をえらびます。':'海図で、寄港するか、このまま進むかを決めます。'):'寄港地にいます。'}${S.over.chNote?'<br>'+esc(S.over.chNote):''}`:netGuest()?'<br>進み具合は、部屋を作った人の画面に保存されます。':'<br>前に戦った章なので、戦況も艦のようすも変わりません。'}
       ${I&&I.end?`<br><b>結末「${I.end.n}」</b>　${esc(I.end.txt)}`:''} ${net?(netHost()?`<button class="b go" id="ovNet">${I&&I.fix?'艦内を確認して、海図へ（全員に出します）':'海図へ（全員に出します）'}</button>`:'<br><b style="color:#ffd27a">部屋を作った人が海図を開くと、全員の画面に海図が出ます。そのままお待ちください。</b>'):`<button class="b" id="ovStory">${I&&I.fix?'艦内を確認する（修理・応急処置）':'海図へもどる'}</button>`}</div>`);document.getElementById('ovCh')._i=!!I;
      if($('ovNet'))$('ovNet').onclick=async()=>{const I=S.over.chInfo,bk=()=>{if(typeof netLobby==='function')netLobby()};await netBackToLobby();SLOT='coop';if(I&&I.fix)showRepair('coop',()=>showStory(bk));else showStory(bk)};
      if($('ovStory'))$('ovStory').onclick=()=>{const o=$('over');if(o)o.style.display='none';if(typeof toDesign==='function')toDesign();showMenu();const I=S.over.chInfo;if(I&&I.fix)showRepair(slot,()=>showStory(()=>showMenu()));else showStory(()=>showMenu())}}}};
// 海軍ごとの保存ができたので、いまの設計を持っている艦・強化の段に合わせる（yard.js は navy.js より先に読むので、ここで呼ぶ）
if(typeof yardSync==='function'){yardSync();if(scr==='design')changed()}
// このファイルは game.js のあとに読むので、もう出ているメニューを作りなおす
if(!/notitle/.test(location.search)&&$('title')&&$('title').style.display!=='none'&&document.querySelector('#title .menu'))showMenu();
})();
