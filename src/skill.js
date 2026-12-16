// ===== 役ごとの腕前（スキルツリー、先生 2026-12-16） =====
// 機関・整備・戦闘・操艦の4つの役に、3段・5つの技。表と計算は rules_sim.js の DATA.skill・skNode・skK・skGain。
// ポイントは役ごとの経験：1戦ごとに4つの役に入り、自分が担当した役は2倍。名声ポイント（艦・乗員を鍛える）とは別。
// 保存は名声と同じ所（海軍ごと）の f.sk＝{pts:{役:点},tot:{役:点},own:[技のキー]}。
// 協力プレイ：部屋に入るとき mem/<uid>/sk に自分の取った技を書く。部屋を作った人が戦いを作るとき、役ごとにその役を担当した人の技を使う（自動の役は部屋を作った人の技）。
// 画面：メニューの「準備する」の「役の腕前」・造船所の下のボタン・結果の画面の「役の経験」のボタンから開く（#skill。body の直下の inset:0 なので fitbox で縮む）。
// startBattle と showOver を包むので、files.json では navy.js のあと・flag.js の前に読む（旗艦の乗り換えの札が出ている間は経験を数えない）。
const SKUI={role:null};
function skLoad(){const f=fameLoad(),k=f.sk||{},z=()=>({eng:0,mech:0,gun:0,helm:0});f.sk={pts:Object.assign(z(),k.pts||{}),tot:Object.assign(z(),k.tot||{}),own:Array.isArray(k.own)?k.own.filter(q=>skNode(q)):[]};return f}
function skCost(n){return DATA.skill.cost[Math.min(n.t,DATA.skill.cost.length)-1]}
function skCan(f,n){return !f.sk.own.includes(n.k)&&(n.need||[]).every(q=>f.sk.own.includes(q))}
function skBuy(k){const f=skLoad(),n=skNode(k);if(!n||!skCan(f,n))return false;const c=skCost(n);if(f.sk.pts[n.r]<c)return false;f.sk.pts[n.r]-=c;f.sk.own.push(k);fameSave(f);return true}
function skReset(r){const f=skLoad();for(const k of [...f.sk.own]){const n=skNode(k);if(n&&n.r===r){f.sk.pts[r]+=skCost(n);f.sk.own=f.sk.own.filter(q=>q!==k)}}fameSave(f)}
// 効き目の文（倍率 → 「+40%」「−15%」）
function skFxText(n){const N=DATA.skill.fxN;return Object.entries(n.fx).map(([q,v])=>{const d=N[q]||{n:q};
  if(d.add)return d.n+'　'+Math.round((v-1)*100)+'%まで';const p=Math.round((v-1)*100);return d.n+'　'+(p>0?'+':'−')+Math.abs(p)+'%'}).join('・')}
// 協力プレイで送る文（技のキーを「,」でつなぐ）
function skMyStr(){try{return skLoad().sk.own.join(',')}catch(e){return''}}
// 戦いで使う技：ひとりでは自分の技。協力プレイでは役ごとに担当した人の技（自動の役は自分＝部屋を作った人）
function skForBattle(){const mine=skLoad().sk.own;if(typeof NET==='undefined'||!NET.on||!NET.mem||typeof netRolesOf!=='function')return mine;
  const R=netRolesOf(),o=[];for(const r of DATA.skill.roles){const u=R[r],m=u&&NET.mem[u],L=m&&typeof m.sk==='string'?m.sk.split(',').filter(Boolean):mine;for(const k of L){const n=skNode(k);if(n&&n.r===r&&!o.includes(k))o.push(k)}}return o}
(function(){const st=document.createElement('style');st.textContent=`
#skill{position:fixed;inset:0;z-index:30;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 35%,rgba(19,42,64,.94),rgba(4,9,14,.98) 75%);font-family:"BIZ UDPGothic",sans-serif;color:var(--tx,#e8eef5)}
#skill h2{margin:0 0 4px;font-size:28px;letter-spacing:.16em;color:#f4e6c8;text-shadow:0 2px 0 #000}
#skill .sub0{color:var(--sub,#aab7c4);font-size:13px;margin-bottom:12px;max-width:1100px;text-align:center;line-height:1.6}
#skill .cols{display:grid;grid-template-columns:repeat(4,300px);gap:12px;margin-bottom:12px}
#skill .col{border:1px solid #3a5068;border-radius:8px;background:rgba(8,18,28,.75);padding:10px 10px 8px;display:flex;flex-direction:column;gap:6px}
#skill .ch{display:flex;align-items:baseline;justify-content:space-between;border-bottom:3px solid var(--rc);padding-bottom:4px}
#skill .ch b{font-size:20px;letter-spacing:.2em;color:var(--rc)}
#skill .ch span{font-size:13px;color:#ffd27a}
#skill .tier{display:flex;gap:6px;position:relative}
#skill .tl{font-size:11px;color:#8fa8bf;margin:2px 0 -2px}
#skill .nd{flex:1;border:1px solid #3a5068;border-radius:6px;padding:6px 8px;background:linear-gradient(180deg,rgba(20,40,60,.92),rgba(10,22,34,.92));font-size:12px;line-height:1.45;color:#aab7c4;display:flex;flex-direction:column;gap:3px;min-height:118px}
#skill .nd b{font-size:14px;color:#e8eef5;letter-spacing:.04em}
#skill .nd .ef{color:#9fe0b0}
#skill .nd.own{border-color:var(--rc);box-shadow:0 0 0 1px var(--rc) inset;background:linear-gradient(180deg,rgba(32,58,44,.92),rgba(12,28,20,.92))}
#skill .nd.lock{opacity:.55}
#skill .nd .nb{margin-top:auto}
#skill .nd button{font:inherit;font-size:12px;padding:3px 10px;border-radius:4px;border:1px solid #ffd98a;background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;font-weight:700;cursor:pointer}
#skill .nd button:disabled{background:#26384a;border-color:#3a5068;color:#7d90a3;cursor:default}
#skill .nd .ok{color:var(--rc);font-weight:700}
#skill .ar{text-align:center;color:#5d7891;font-size:12px;line-height:1;margin:-2px 0}
#skill .cf{display:flex;justify-content:flex-end}
#skill .cf button{font:inherit;font-size:11px;padding:2px 8px;border-radius:4px;border:1px solid #4a6680;background:#13263a;color:#aab7c4;cursor:pointer}
#skill .bt{display:flex;gap:12px}
#skill .bt button{font:inherit;font-size:15px;padding:9px 24px;border-radius:4px;border:1px solid var(--ln2,#4a6680);background:#13263a;color:var(--tx,#e8eef5);cursor:pointer}
#over .skx{margin:6px 0 0;font-size:14px;color:#cfe3f5}
#over .skx b{color:#9fe0b0}`;document.head.appendChild(st)})();
function showSkill(back){let el=document.getElementById('skill');if(!el){el=document.createElement('div');el.id='skill';document.body.appendChild(el)}
  const RN={eng:'機関',mech:'整備',gun:'戦闘',helm:'操艦'},col=r=>typeof PCCOL!=='undefined'&&PCCOL[r]||'#9fe0b0';
  const draw=()=>{const f=skLoad(),K=f.sk;
    const card=n=>{const own=K.own.includes(n.k),can=skCan(f,n),c=skCost(n),need=(n.need||[]).filter(q=>!K.own.includes(q)).map(q=>skNode(q).n);
      return`<div class="nd${own?' own':can?'':' lock'}"><b>${n.n}</b><div>${n.d}</div><div class="ef">${skFxText(n)}</div><div class="nb">${own?'<span class="ok">✓ 身につけました</span>':
        can?`<button data-sk="${n.k}"${K.pts[n.r]<c?' disabled':''}>身につける（${c}点）</button>`:`<span>先に「${need.join('」「')}」を身につけると開きます</span>`}</div></div>`};
    el.innerHTML=`<h2>役の腕前</h2><div class="sub0">戦いが終わるたびに、4つの役に経験が入ります（勝つと多く、その役の働き＝良い蒸気・消した火とふさいだ穴・命中と撃沈・かわした敵弾 でふえます。<b style="color:#ffd27a">あなたが担当した役は2倍</b>）。<br>経験を使って、その役の水兵に技を身につけさせます。技は下の段ほど強く、上の段の技を身につけると開きます。名声ポイントは使いません。協力プレイでは、その役を担当した人の技が使われます。</div>
      <div class="cols">${DATA.skill.roles.map(r=>{const T=DATA.skill.tree[r],by=t=>T.filter(n=>n.t===t);
        return`<div class="col" style="--rc:${col(r)}"><div class="ch"><b>${RN[r]}</b><span>経験 ${K.pts[r]}点<small style="color:#8fa8bf">（これまで ${K.tot[r]}点）</small></span></div>
          ${[1,2,3].map(t=>`${t>1?'<div class="ar">▼</div>':''}<div class="tl">${t}段め（${DATA.skill.cost[t-1]}点）</div><div class="tier">${by(t).map(card).join('')}</div>`).join('')}
          <div class="cf"><button data-skr="${r}"${K.own.some(k=>skNode(k).r===r)?'':' disabled'}>${RN[r]}の技をもどす（経験を返す）</button></div></div>`}).join('')}</div>
      <div class="bt"><button id="skBack">もどる</button></div>`;
    el.querySelectorAll('[data-sk]').forEach(b=>b.onclick=()=>{if(skBuy(b.dataset.sk))draw()});
    el.querySelectorAll('[data-skr]').forEach(b=>b.onclick=()=>{skReset(b.dataset.skr);draw()});
    document.getElementById('skBack').onclick=()=>{el.style.display='none';if(back)back()}};
  draw();el.style.display='flex'}
// 戦闘を始めるとき、技を船に入れる（練習では入れない）
{const _sb=startBattle;startBattle=function(D,mid){const r=_sb.apply(this,arguments);if(S&&S.ms&&!S.ms.calm)S.skN=skForBattle();return r}}
// 結果の画面：役の経験をもらう（1つの戦いで1回）。ひとりでは人が動かした役（自動でない役）、協力プレイでは自分の役が2倍
{const _so=showOver;showOver=function(){const r=_so.apply(this,arguments);if(!S||!S.over||!S.ms||S.ms.calm)return r;
  if(!S.over.skx){const net=typeof NET!=='undefined'&&NET.on,hum={};for(const q of DATA.skill.roles)hum[q]=net?q===NET.my:!(typeof auto!=='undefined'&&auto[q]);
    const g=skGain(S,hum),f=skLoad();for(const q in g){f.sk.pts[q]+=g[q];f.sk.tot[q]+=g[q]}fameSave(f);S.over.skx={g,hum}}
  const X=S.over.skx,RN={eng:'機関',mech:'整備',gun:'戦闘',helm:'操艦'},at=document.querySelector('#overIn .res .fame')||document.querySelector('#overIn .res .tiles');
  if(at&&!document.querySelector('#overIn .skx')){at.insertAdjacentHTML('afterend',`<div class="skx">役の経験　${DATA.skill.roles.map(q=>`${RN[q]} <b>＋${X.g[q]}</b>${X.hum[q]?'（担当）':''}`).join('　')}　<button class="b" id="ovSkill">役の腕前</button></div>`);
    document.getElementById('ovSkill').onclick=()=>showSkill()}
  return r}}
// メニューの「準備する」に「役の腕前」（escmenu.js が「乗員を鍛える」の次に並べる）
{const _sm=showMenu;showMenu=function(page){const r=_sm.apply(this,arguments);if(page)return r;const mn=document.querySelector('#title .menu');if(!mn||document.getElementById('mSkill'))return r;
  const f=skLoad(),n=DATA.skill.roles.reduce((a,q)=>a+f.sk.pts[q],0);
  mn.insertAdjacentHTML('beforeend',`<button class="mb" id="mSkill"><small>使える経験 ${n}点</small><b>役の腕前</b>機関・整備・戦闘・操艦の役ごとに、戦いでためた経験で水兵に技を身につけさせます。</button>`);
  document.getElementById('mSkill').onclick=()=>showSkill(()=>showMenu());return r}}
