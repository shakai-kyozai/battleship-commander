// ===== 宿敵の旗艦の画面：上のまん中のバー（名前・耐久・部位・ねらう所のボタン）と、登場・段階・撃破の札 =====
// 見た目と操作だけ。計算は rules_sim.js の bossInit・foeDmg・bossK・act.bossAim、数と名前は DATA.navy.story.boss
(function(){
const P=()=>DATA.navy.story.boss,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const css=`#bossBar{position:absolute;left:50%;top:46px;transform:translateX(-50%);z-index:14;display:none;align-items:center;gap:10px;padding:5px 12px 6px;background:linear-gradient(#2a0f0c,#190908);border:1.5px solid #c0533a;border-radius:8px;box-shadow:0 3px 14px rgba(0,0,0,.6);font-size:12.5px;color:#f3dcd4;white-space:nowrap}
#bossBar .nm{display:flex;flex-direction:column;line-height:1.25}#bossBar .nm small{color:#e0a08f;font-size:11px}#bossBar .nm b{font-size:15px;color:#fff;letter-spacing:1px}
#bossBar .hp{width:210px;height:14px;background:#0c0605;border:1px solid #7a3a2e;border-radius:3px;position:relative;overflow:hidden}#bossBar .hp i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#ff7a5a,#c8321e);transition:width .3s}
#bossBar .hp u{position:absolute;top:0;bottom:0;width:1.5px;background:#ffd27a;opacity:.8}#bossBar .hp span{position:absolute;inset:0;text-align:center;font-size:10.5px;line-height:13px;color:#fff;text-shadow:0 0 3px #000}
#bossBar .st{font-size:11.5px;color:#ffd27a;min-width:66px;text-align:center}
#bossBar .am{display:flex;gap:4px;align-items:center}#bossBar .am small{color:#e0a08f;font-size:11px;margin-right:2px}
#bossBar button{font:inherit;font-size:12px;padding:3px 8px 4px;border-radius:5px;border:1px solid #7a3a2e;background:#24100d;color:#f3dcd4;cursor:pointer;position:relative}
#bossBar button.on{border-color:#ffd27a;background:#5a2a14;color:#fff}#bossBar button.x{opacity:.45;text-decoration:line-through;cursor:default}
#bossBar button em{display:block;height:3px;margin-top:2px;background:#0c0605;border-radius:2px;overflow:hidden;font-style:normal}#bossBar button em i{display:block;height:100%;background:#ffb37a}
#bossToast{position:absolute;left:50%;top:210px;transform:translateX(-50%);z-index:15;display:none;flex-direction:column;align-items:center;pointer-events:none;text-align:center}
#bossToast .pl{padding:14px 44px 16px;background:linear-gradient(90deg,rgba(25,9,8,0),rgba(25,9,8,.94) 18%,rgba(25,9,8,.94) 82%,rgba(25,9,8,0));border-top:2px solid #c0533a;border-bottom:2px solid #c0533a;min-width:560px}
#bossToast small{display:block;color:#ffb37a;font-size:15px;letter-spacing:6px}#bossToast b{display:block;color:#fff;font-size:40px;letter-spacing:5px;font-family:'BIZ UDPMincho','BIZ UDP明朝',serif;margin:2px 0}#bossToast span{display:block;color:#f3dcd4;font-size:15px}
#bossToast.sm b{font-size:24px}#bossToast.sm .pl{padding:9px 36px 10px;min-width:420px}
@keyframes bossIn{0%{opacity:0;transform:translateX(-50%) scale(1.25)}12%{opacity:1;transform:translateX(-50%) scale(1)}85%{opacity:1}100%{opacity:0}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const app=document.getElementById('app');if(!app)return;
const bar=document.createElement('div');bar.id='bossBar';app.appendChild(bar);
const toast=document.createElement('div');toast.id='bossToast';app.appendChild(toast);
let key='',evT=-1,evS=null,hideT=0;
const PH=['','遠くから斉射','近づいて魚雷','全速で突撃'];
function show(ev){const B=P();let h='',sm=true,dur=3200;
  if(ev.k==='in'){sm=false;dur=4600;h=`<small>${ev.final?'決　戦':'敵の旗艦'}</small><b>${esc(ev.n)}</b><span>${esc(ev.line||'')}</span>`}
  else if(ev.k==='part')h=`<small>部位を破壊</small><b>${esc(B.parts[ev.p].n)}</b><span>${esc(B.parts[ev.p].msg)}</span>`;
  else if(ev.k==='ph2')h=`<small>${esc(ev.n)}</small><b>距離をつめてきます</b><span>魚雷と敵機に注意してください。</span>`;
  else if(ev.k==='ph3')h=`<small>${esc(ev.n)}</small><b>全速で突っこんできます</b><span>あと少しです。撃ちつづけてください。</span>`;
  else if(ev.k==='flee')h=`<small>${esc(ev.n)}</small><b>退きはじめました</b><span>機関をこわしていれば、逃がさずに沈められます。</span>`;
  else if(ev.k==='fled')h=`<small>敵の旗艦を撃退</small><b>${esc(ev.n)}</b><span>旗艦は海域から退きました。</span>`;
  else if(ev.k==='sunk'){sm=false;dur=5000;h=`<small>敵の旗艦を撃沈</small><b>${esc(ev.n)}</b><span>みごとです。</span>`}
  else return;
  toast.className=sm?'sm':'';toast.innerHTML=`<div class="pl">${h}</div>`;toast.style.display='flex';toast.style.animation='none';void toast.offsetWidth;toast.style.animation='bossIn '+dur+'ms ease-out forwards';hideT=performance.now()+dur}
function tick(){requestAnimationFrame(tick);const S0=typeof S!=='undefined'?S:null;
  if(hideT&&performance.now()>hideT){hideT=0;toast.style.display='none'}
  if(!S0||S0.over||!S0.enemies){if(key){key='';bar.style.display='none'}if(!S0||!S0.over)evS=null;return}
  const ev=S0.bossEv;if(ev&&(evS!==S0||ev.t!==evT||ev.k!==show.k)){if(evS===S0||ev.t>=S0.t-1.5)show(ev);evS=S0;evT=ev.t;show.k=ev.k}
  const e=S0.enemies.find(q=>q.boss&&!q.dead);if(!e){if(key){key='';bar.style.display='none'}return}
  const b=e.boss,B=P(),f=Math.max(0,e.hp/b.hp0),aim=S0.bossAim||'hull',k=[Math.round(f*100),b.ph,b.flee?1:0,aim,Object.values(b.parts).map(v=>Math.ceil(v/10)).join('.')].join('|');
  if(k===key)return;key=k;
  bar.innerHTML=`<div class="nm"><small>${b.final?'決戦　敵の旗艦':'敵の旗艦（'+b.st+'回め）'}</small><b>${esc(b.n)}</b></div>
   <div><div class="hp"><i style="width:${f*100}%"></i>${b.final?'':`<u style="left:${B.flee*100}%" title="ここまでへらすと退きます"></u>`}<span>耐久 ${Math.round(f*100)}%</span></div></div>
   <div class="st">${b.flee?'退いています':PH[b.ph]}</div>
   <div class="am"><small>ねらう所</small>${[['hull','船体']].concat(Object.keys(B.parts).map(q=>[q,B.parts[q].n])).map(([q,n])=>{const v=q==='hull'?1:b.parts[q]/B.parts[q].hp;return`<button data-ba="${q}" class="${aim===q?'on':''}${v<=0?' x':''}">${esc(n)}${q==='hull'?'':`<em><i style="width:${v*100}%"></i></em>`}</button>`}).join('')}</div>`;
  bar.style.display='flex';
  bar.querySelectorAll('[data-ba]').forEach(x=>x.onclick=()=>{if(x.classList.contains('x'))return;act.bossAim(S,x.dataset.ba);key=''})}
requestAnimationFrame(tick);
})();
