// ===== 持ち場へ自動でもどる（先生 2026-12-16「船の中で迷子になったプレイヤーのために」） =====
// ・H キー、下の帯の「持ち場へもどる（H）」、役の盤の「持ち場へもどる」で始める
// ・道は rules_sim.js の pcRoute（閉鎖した区画の扉・はしご口は通らない。火災・浸水・煙・蒸気の区画はなるべくよける）。毎こま引きなおす
// ・歩かせ方は、キーを押したときと同じ p.mv（pcMove・物理の体がそのまま歩く・はしごを上り下りする）。Shift をおしている間は走る
// ・WASD・矢印・タッチの ◀▶▲▼ を押すと手動にもどる。着くと止まり、操艦・機関・戦闘は役の画面へもどる（整備は盤の全体図）
// ・道は水色に光る線と、流れる矢印でかく（pchDraw。drawShip を包む）
const PCH={on:false,r:null,R:null,t0:0,cellT:0,cell:'',msgT:-9,why:''};
function pchSay(t){try{if(S&&role)say(S,role,t)}catch(e){}}
function pchStop(why){if(!PCH.on)return;PCH.on=false;PCH.R=null;const p=S&&S.pc&&S.pc[PCH.r];if(p&&p.mv)p.mv={h:0,v:0};if(why)pchSay(why);if(typeof buildPanel==='function'&&typeof itemMode==='function'&&itemMode())ITM.sig=''}
function pchNone(R){return R.none==='self'?'この区画は閉鎖中です。水密扉がロックされているので出られません。外にいる人に閉鎖を解除してもらいます。'
  :R.none==='seal'?'閉鎖した区画があって、持ち場への道がありません。整備の盤で閉鎖を解除するか、ほかの道を自分で歩きます。':'持ち場への道が見つかりません。'}
function pchStart(){if(typeof scr==='undefined'||scr!=='battle'||!S||!S.pc||S.over||auto[role])return;const p=S.pc[role];if(!p||!p.alive||p.out||S.sink)return;
  const R=pcRoute(S,role);if(!R)return;
  if(R.at){if(role!=='mech'&&shipView[role]){shipView[role]=false;PCF.on=true;buildPanel()}pchSay('もう持ち場にいます。');return}
  if(R.none){pchSay(pchNone(R));return}
  if(p.job){p.job=null}
  Object.assign(PCH,{on:true,r:role,R,t0:performance.now(),cellT:performance.now(),cell:p.c+','+p.d});
  // 歩く画面にして、道を見せる
  if(role!=='mech'&&!shipView[role]){shipView[role]=true;buildPanel()}if(typeof PCF!=='undefined')PCF.on=true;if(typeof PCV!=='undefined')PCV.keyT=performance.now();
  const n=S.SH.byId[R.to].n;pchSay('持ち場（'+n+'）へ自動で歩きます。'+(R.risk?'火災や浸水の区画を通ります。':'')+'WASD を押すと手動にもどります。');
  if(typeof itemMode==='function'&&itemMode())ITM.sig=''}
// 毎こま：pcKeys（キー → p.mv）のあとで、自動の道の押し方に置きかえる
{const _pk=pcKeys;pcKeys=function(){_pk();if(!PCH.on)return;
  if(!S||!S.pc||S.over||S.sink||role!==PCH.r||auto[role]){pchStop();return}
  const p=S.pc[role];if(!p||!p.alive||p.out){pchStop();return}
  const m=pcWantMove();if(m&&(m.h||m.v)){pchStop('手動にもどしました。');return}
  if(p.job||p.use)return;
  const now=performance.now(),ck=p.c+','+p.d;if(ck!==PCH.cell||p.path.length){PCH.cell=ck;PCH.cellT=now}
  if(now-PCH.cellT>DATA.pcHome.stuck*1000){pchStop('持ち場へ進めません。自分で歩いてください。');return}
  if(p.path.length)return;  // はしごの上り下りの間は、そのまま
  const R=pcRoute(S,role);PCH.R=R;
  if(!R){pchStop();return}if(R.none){pchStop(pchNone(R));return}
  const mv=pcRouteMv(S,role,R);
  if(!mv&&R.at){pchStop();p.mv={h:0,v:0,run:false,spr:false,fog:m?m.fog:false};pchArrive();return}
  p.mv={h:mv?mv.h:0,v:mv?mv.v:0,run:!!(m&&m.run),spr:false,fog:m?m.fog:false}}}
function pchArrive(){const n=S.SH.byId[roomAt(S,S.pc[role].c,S.pc[role].d)];pchSay('持ち場（'+(n?n.n:'')+'）に着きました。');
  if(role!=='mech'&&role!=='eng'&&shipView[role]&&!(typeof TUT!=='undefined'&&TUT)){shipView[role]=false;PCF.on=true;buildPanel()}}
// H キー：持ち場へ自動でもどる（歩いている間にもう一度押すとやめる）
addEventListener('keydown',e=>{if(typeof scr==='undefined'||scr!=='battle'||e.repeat||!(e.key==='h'||e.key==='H'))return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))return;
  if(!S||!S.pc||auto[role])return;e.preventDefault();if(PCH.on)pchStop('自動で歩くのをやめました。');else pchStart()},true);
// 役の盤の「持ち場へもどる」（pc:home）も、自動で歩く形にする（チュートリアルの gdHome も同じ）
{const _pa=panelAct;panelAct=function(a){if(a==='pc:home'&&S&&S.pc&&!auto[role]){pchStart();return}return _pa.apply(this,arguments)}}
// 下の帯（持ち場を離れているとき）に「持ち場へもどる（H）」のボタン
{const _ip=itemPanelHTML;itemPanelHTML=function(){const h=_ip(),b=PCH.on?'<button class="pchb on" id="pchBtn">■ 自動で歩いています（H・WASD でやめる）</button>':'<button class="pchb" id="pchBtn">▶ 持ち場へもどる（H）</button>';
  return h.replace(/(<div class="itmh[^"]*">)/,'$1'+b)}}
{const _bp=buildPanel;buildPanel=function(){const r=_bp.apply(this,arguments);const b=document.getElementById('pchBtn');if(b)b.onclick=()=>{if(PCH.on)pchStop('自動で歩くのをやめました。');else pchStart()};return r}}
{const _iu=itemUi;itemUi=function(){const want=PCH.on?1:0;if(typeof ITM!=='undefined'&&ITM.pch!==want){ITM.pch=want;ITM.sig=''}return _iu.apply(this,arguments)}}
(function(){const st=document.createElement('style');st.textContent=`
.pchb{font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;font-size:13.5px;font-weight:bold;border-radius:7px;padding:2px 12px;margin:-2px 12px -2px -4px;cursor:pointer;white-space:nowrap;vertical-align:middle;
 background:linear-gradient(180deg,#1f6f8f,#134a60);color:#eafaff;border:2px solid #6fe3ff;box-shadow:0 0 10px rgba(95,224,255,.45)}
.pchb:hover{filter:brightness(1.15)}.pchb.on{background:linear-gradient(180deg,#4a5866,#2b343d);border-color:#9fb6cb;box-shadow:none}`;document.head.appendChild(st)})();
// ----- 道の絵：水色に光る線・流れる矢印・持ち場の印 -----
function pchDraw(o){if(!PCH.on||!PCH.R||!PCH.R.cells||role!==PCH.r)return;const p=S.pc[role];if(!p||!p.alive)return;const R=PCH.R,k=o.cs,t=performance.now()/1000;
  const P=(c,d)=>rotPt(o,o.x+c*k,o.y+d*k),fy=.85,pts=[];const [px,py]=pcPos(p);pts.push(P(px,p.d+fy));
  for(let i=1;i<R.cells.length;i++){const [c0,d0]=R.cells[i-1],[c,d]=R.cells[i];
    if(d!==d0){pts.push(P(pcClimbX(S,c0,d0,d,0),d0+fy));pts.push(P(pcClimbX(S,c0,d0,d,1),d+fy))}else pts.push(P(c+.5,d+fy))}
  g.save();g.lineJoin='round';g.lineCap='round';
  const line=(w,col,blur)=>{g.strokeStyle=col;g.lineWidth=w;g.shadowColor='rgba(95,224,255,.9)';g.shadowBlur=blur;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
  line(Math.max(8,k*.09),'rgba(95,224,255,.28)',18);line(Math.max(3,k*.03),'rgba(180,245,255,.95)',8);g.shadowBlur=0;
  // 流れる矢印（線にそって進む向きへ）
  const seg=[];let L=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);seg.push([a,b,l,L]);L+=l}
  const gap=Math.max(34,k*.45),s=Math.max(7,Math.min(16,k*.07));g.fillStyle='#e8fdff';g.strokeStyle='#0b3a4a';g.lineWidth=2;
  for(let q=(t*gap*1.2)%gap;q<L-s;q+=gap){const S0=seg.find(z=>q>=z[3]&&q<=z[3]+z[2]);if(!S0||S0[2]<1)continue;const f=(q-S0[3])/S0[2],x=S0[0][0]+(S0[1][0]-S0[0][0])*f,y=S0[0][1]+(S0[1][1]-S0[0][1])*f,an=Math.atan2(S0[1][1]-S0[0][1],S0[1][0]-S0[0][0]);
    g.save();g.translate(x,y);g.rotate(an);g.beginPath();g.moveTo(s,0);g.lineTo(-s*.7,-s*.75);g.lineTo(-s*.25,0);g.lineTo(-s*.7,s*.75);g.closePath();g.fill();g.stroke();g.restore()}
  // 持ち場の印
  const e=R.cells[R.cells.length-1],[ex,ey]=P(e[0]+.5,e[1]+.55),bl=.6+.4*Math.sin(t*5),rr=Math.max(14,Math.min(40,k*.18));
  g.globalAlpha=bl;g.strokeStyle='#6fe3ff';g.lineWidth=4;g.shadowColor='rgba(95,224,255,.9)';g.shadowBlur=14;g.beginPath();g.arc(ex,ey,rr*(1+.15*Math.sin(t*5)),0,7);g.stroke();g.shadowBlur=0;g.globalAlpha=1;
  const fs=Math.round(Math.max(12,Math.min(20,k*.07)));g.font='bold '+fs+'px '+FONT;g.textAlign='center';const tx='持ち場：'+S.SH.byId[R.to].n,tw=g.measureText(tx).width+fs;
  g.fillStyle='rgba(6,30,40,.88)';g.fillRect(ex-tw/2,ey-rr-fs*1.9,tw,fs*1.45);g.fillStyle='#c9f6ff';g.fillText(tx,ex,ey-rr-fs*.85);
  // 士官の頭の上の札
  {const [hx,hy0]=P(px,py),hy=hy0-Math.min(k*.78,190),tx2='自動で持ち場へ　WASD で手動',fs2=Math.round(Math.max(12,Math.min(17,k*.06)));g.font='bold '+fs2+'px '+FONT;const w2=g.measureText(tx2).width+fs2*1.2;
    g.fillStyle='rgba(19,74,96,.92)';g.strokeStyle='#6fe3ff';g.lineWidth=2;g.beginPath();g.roundRect?g.roundRect(hx-w2/2,hy-fs2*1.1,w2,fs2*1.7,8):g.rect(hx-w2/2,hy-fs2*1.1,w2,fs2*1.7);g.fill();g.stroke();g.fillStyle='#eafaff';g.fillText(tx2,hx,hy+fs2*.25)}
  g.restore();g.textAlign='left'}
{const _d=drawShip;drawShip=function(box,mode){const o=_d(box,mode);try{if(PCH.on&&S&&S.pc&&!S.sink&&typeof role!=='undefined'&&box===roleBox()&&pcuiWalk()&&!(role==='mech'&&typeof planOn==='function'&&planOn()))pchDraw(o)}catch(e){console.error('pchDraw '+e.message)}return o}}
