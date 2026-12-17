// ===== 味方の艦への命令（操艦の画面。操艦の役＝艦隊の司令が出す）=====
// 海図の下の「艦隊」の札：隊列にもどれ・ここへ移動（おしてから海図をおす）・目標を集中攻撃（指示した目標の敵艦）・前へ出て守れ
// 見た目と操作だけ。計算は rules_sim.js の act.allyOrder・allyGoal（S.fleetOrd）、名前と数は DATA.fleetOrd
const FLEET={pick:false};
(function(){
const css=`#fleetBar{position:absolute;left:596px;top:534px;z-index:13;display:none;align-items:center;gap:5px;padding:4px 8px 5px;background:rgba(14,30,46,.93);border:1.5px solid #5aa0e6;border-radius:7px;font-size:12px;color:#d6e8f8;white-space:nowrap;box-shadow:0 2px 10px rgba(0,0,0,.45)}
#fleetBar b{font-size:12px;color:#bfe0ff;margin-right:2px}
#fleetBar button{font:inherit;padding:3px 8px 4px;border-radius:5px;border:1px solid #3f6f9f;background:#12283c;color:#d6e8f8;cursor:pointer}
#fleetBar button.on{border-color:#ffd27a;background:#27496b;color:#fff}#fleetBar button:disabled{opacity:.4;cursor:default}
#fleetBar .hint{color:#ffd27a;margin-left:3px}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const app=document.getElementById('app');if(!app)return;
const bar=document.createElement('div');bar.id='fleetBar';app.appendChild(bar);
let key='';
const usable=()=>typeof S!=='undefined'&&S&&!S.over&&!S.sink&&S.allies&&S.allies.some(a=>!a.dead)&&S.ms&&!S.ms.retreat&&!S.ms.stranded&&!S.ms.calm&&typeof role!=='undefined'&&role==='helm';
function tick(){requestAnimationFrame(tick);
  if(!usable()){if(key){key='';bar.style.display='none';FLEET.pick=false}return}
  const O=S.fleetOrd,cur=O?O.k:'follow',des=S.des&&S.des.kind!=='plane'&&S.enemies.some(e=>e.id===S.des.id&&e.kind==='ship'&&!e.dead),k=[cur,FLEET.pick?1:0,des?1:0,O&&O.id||''].join('|');
  if(k===key)return;key=k;const N=DATA.fleetOrd.n;
  bar.innerHTML=`<b>艦隊</b>${['follow','move','focus','screen'].map(q=>`<button data-fo="${q}" class="${(q==='move'&&FLEET.pick)||(!FLEET.pick&&cur===q)?'on':''}"${q==='focus'&&!des?' disabled title="先に、海図の敵艦をおして目標を指示します"':''}>${N[q]}</button>`).join('')}${FLEET.pick?'<span class="hint">海図をおして、行き先を決めます</span>':''}`;
  bar.style.display='flex';
  bar.querySelectorAll('[data-fo]').forEach(b=>b.onclick=()=>{const q=b.dataset.fo;key='';
    if(q==='move'){FLEET.pick=!FLEET.pick;return}FLEET.pick=false;
    if(q==='focus')act.allyOrder(S,'focus',S.des.id);else act.allyOrder(S,q)})}
requestAnimationFrame(tick);
// 「ここへ移動」をおしたあとの海図のクリック（game.js のキャンバスのクリックから呼ぶ。x・y は #app の中の位置）
window.fleetPick=function(x,y){if(!FLEET.pick||!usable())return false;if(typeof HFX!=='undefined'&&HFX.chart){const q=hfxToSea(x,y);if(!q)return false;FLEET.pick=false;key='';act.allyOrder(S,'move',Math.round(q.x),Math.round(q.y));return true}const sc=MAPR/HV.range;if(Math.hypot(x-MAP.cx,y-MAP.cy)>MAPR*1.9)return false;
  FLEET.pick=false;key='';act.allyOrder(S,'move',Math.round(S.ship.x+(x-MAP.cx)/sc),Math.round(S.ship.y-(y-MAP.cy)/(sc*(HV.c||1))));return true};
// 海図の印：移動の行き先（旗）と、集中攻撃の目標（二重の輪）。mapAllies から呼ぶ
window.fleetMarks=function(W2S){const O=S.fleetOrd;if(!O||!S.allies||!S.allies.some(a=>!a.dead))return;const paper=typeof HFX!=='undefined'&&HFX.chart,col=paper?'#1f4f8a':'#8fd0ff';g.save();g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1.5;
  let p=null;if(O.k==='move')p=W2S(O.x,O.y);else if(O.k==='focus'){const e=S.enemies.find(q=>q.id===O.id&&!q.dead);if(e)p=W2S(e.x,e.y)}
  if(p){g.setLineDash([4,4]);for(const a of S.allies){if(a.dead)continue;const q=W2S(a.x,a.y);g.beginPath();g.moveTo(q.x,q.y);g.lineTo(p.x,p.y);g.stroke()}g.setLineDash([]);
    if(O.k==='move'){g.beginPath();g.moveTo(p.x,p.y+8);g.lineTo(p.x,p.y-12);g.stroke();g.beginPath();g.moveTo(p.x,p.y-12);g.lineTo(p.x+11,p.y-8);g.lineTo(p.x,p.y-4);g.closePath();g.fill();g.font='11px '+FONT;g.textAlign='center';g.fillText('集合',p.x,p.y+20)}
    else{g.beginPath();g.arc(p.x,p.y,18,0,7);g.stroke();g.beginPath();g.arc(p.x,p.y,23,0,7);g.stroke();g.font='11px '+FONT;g.textAlign='center';g.fillText('集中攻撃',p.x,p.y+36)}}
  g.restore();g.textAlign='left'};
})();
