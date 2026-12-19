// ===== 役ごとの腕前（スキルツリー、先生 2026-12-16） =====
// 機関・整備・戦闘・操艦の4つの役に、3段・5つの技。表と計算は rules_sim.js の DATA.skill・skNode・skK・skGain。
// ポイントは役ごとの経験：1戦ごとに4つの役に入り、自分が担当した役は2倍。名声ポイント（艦・乗員を鍛える）とは別。
// 保存は名声と同じ所（海軍ごと）の f.sk＝{pts:{役:点},tot:{役:点},own:[技のキー]}。
// 協力プレイ：部屋に入るとき mem/<uid>/sk に自分の取った技を書く。部屋を作った人が戦いを作るとき、役ごとにその役を担当した人の技を使う（自動の役は部屋を作った人の技）。
// 画面：メニューの「準備する」の「役の腕前」・造船所の下のボタン・結果の画面の「役の経験」のボタンから開く（#skill。body の直下の inset:0 なので fitbox で縮む）。
// startBattle と showOver を包むので、files.json では navy.js のあと・flag.js の前に読む（旗艦の乗り換えの札が出ている間は経験を数えない）。
const SKUI={role:null};
// f.sk.lv＝{技のキー:Lv}。前の形（own＝取った技のキーの配列）は Lv1 として読む
function skLoad(){const f=fameLoad(),k=f.sk||{},z=()=>({eng:0,mech:0,gun:0,helm:0}),lv={};
  if(Array.isArray(k.own))for(const q of k.own)if(skNode(q))lv[q]=1;
  if(k.lv)for(const q in k.lv)if(skNode(q)&&k.lv[q]>0)lv[q]=Math.min(DATA.skill.max,k.lv[q]|0);
  f.sk={pts:Object.assign(z(),k.pts||{}),tot:Object.assign(z(),k.tot||{}),lv};return f}
const skLv=(f,k)=>f.sk.lv[k]||0;
// Lv L に上げる値段（L＝1〜max）
function skCost(n,L){const C=DATA.skill.cost,K=DATA.skill.lvK;return Math.round(C[Math.min(n.t,C.length)-1]*K[Math.min((L||1),K.length)-1])}
function skOpen(f,n){return(n.need||[]).every(q=>skLv(f,q)>=DATA.skill.needLv)}
function skCan(f,n){return skLv(f,n.k)<DATA.skill.max&&skOpen(f,n)}
function skBuy(k){const f=skLoad(),n=skNode(k);if(!n||!skCan(f,n))return false;const L=skLv(f,k)+1,c=skCost(n,L);if(f.sk.pts[n.r]<c)return false;f.sk.pts[n.r]-=c;f.sk.lv[k]=L;fameSave(f);return true}
function skReset(r){const f=skLoad();for(const k of Object.keys(f.sk.lv)){const n=skNode(k);if(n&&n.r===r){for(let L=1;L<=f.sk.lv[k];L++)f.sk.pts[r]+=skCost(n,L);delete f.sk.lv[k]}}fameSave(f)}
// 効き目の文（倍率 → 「+40%」「−15%」）。L＝その Lv の効き目（なければ max）
function skFxText(n,L){const N=DATA.skill.fxN;return Object.entries(n.fx).map(([q,v0])=>{const d=N[q]||{n:q},v=L===undefined?v0:skLvFx(v0,L);
  if(d.add)return d.n+'　'+Math.round((v-1)*100)+'%まで';const p=Math.round((v-1)*100);return d.n+'　'+(p>0?'+':'−')+Math.abs(p)+'%'}).join('・')}
// 戦いで使う形（'キー:Lv' の配列）
const skList=f=>Object.entries(f.sk.lv).filter(([q,L])=>L>0).map(([q,L])=>q+':'+L);
// 協力プレイで送る文（'キー:Lv' を「,」でつなぐ。前の版の人の文＝キーだけ は Lv1 として使う）
function skMyStr(){try{return skList(skLoad()).join(',')}catch(e){return''}}
// 戦いで使う技：ひとりでは自分の技。協力プレイでは役ごとに担当した人の技（自動の役は自分＝部屋を作った人）
function skForBattle(){const mine=skList(skLoad());if(typeof NET==='undefined'||!NET.on||!NET.mem||typeof netRolesOf!=='function')return mine;
  const R=netRolesOf(),o=[];for(const r of DATA.skill.roles){const u=R[r],m=u&&NET.mem[u],L=m&&typeof m.sk==='string'?m.sk.split(',').filter(Boolean).map(q=>q.includes(':')?q:q+':1'):mine;for(const k of L){const n=skNode(k.split(':')[0]);if(n&&n.r===r&&!o.includes(k))o.push(k)}}return o}
(function(){const st=document.createElement('style');st.textContent=`
#skill{position:fixed;inset:0;z-index:30;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 35%,rgba(19,42,64,.94),rgba(4,9,14,.98) 75%);font-family:"BIZ UDPGothic",sans-serif;color:var(--tx,#e8eef5)}
#skill h2{margin:0 0 4px;font-size:28px;letter-spacing:.16em;color:#f4e6c8;text-shadow:0 2px 0 #000}
#skill .sub0{color:var(--sub,#aab7c4);font-size:13px;margin-bottom:8px;max-width:1396px;text-align:center;line-height:1.6}
#skill .cols{display:grid;grid-template-columns:repeat(4,340px);gap:12px;margin-bottom:12px}
#skill .col{border:1px solid #3a5068;border-radius:8px;background:rgba(8,18,28,.75);padding:10px 10px 8px;display:flex;flex-direction:column;gap:6px}
#skill .ch{display:flex;align-items:baseline;justify-content:space-between;border-bottom:3px solid var(--rc);padding-bottom:4px}
#skill .ch b{font-size:20px;letter-spacing:.2em;color:var(--rc)}
#skill .ch span{font-size:13px;color:#ffd27a}
#skill .tier{display:flex;gap:6px;position:relative}
#skill .tl{font-size:11px;color:#8fa8bf;margin:2px 0 -2px}
#skill .nd{flex:1;border:1px solid #3a5068;border-radius:6px;padding:6px 8px;background:linear-gradient(180deg,rgba(20,40,60,.92),rgba(10,22,34,.92));font-size:12px;line-height:1.45;color:#aab7c4;display:flex;flex-direction:column;gap:3px;min-width:0}
#skill .nd b{font-size:14px;color:#e8eef5;letter-spacing:.04em}
#skill .nd .ef{color:#9fe0b0}#skill .nd .ef.ic{font-size:17px;font-weight:bold;margin:2px 0 4px}#skill .nd .nb .uic{width:16px;height:16px;opacity:.8}
#skill .skq{font:inherit;background:none;border:1px solid #4a6680;border-radius:50%;width:30px;height:30px;color:#c9d6e2;vertical-align:middle;display:inline-flex;align-items:center;justify-content:center;margin-left:8px}#skill .skq .uic{width:20px;height:20px}
#skill .ch .uic,#skill .bh .uic,#skill .bu button .uic{width:16px;height:16px}#skill .cf button .uic{width:16px;height:16px}
#skill .nd.own{border-color:var(--rc);box-shadow:0 0 0 1px var(--rc) inset;background:linear-gradient(180deg,rgba(32,58,44,.92),rgba(12,28,20,.92))}
#skill .nd.lock{opacity:.55}
#skill .nd .nb{margin-top:auto}
#skill .nd button{font:inherit;font-size:12px;padding:3px 10px;border-radius:4px;border:1px solid #ffd98a;background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;font-weight:700;cursor:pointer}
#skill .nd button:disabled{background:#26384a;border-color:#3a5068;color:#7d90a3;cursor:default}
#skill .nd .lv{font-style:normal;color:var(--rc);font-size:11px;letter-spacing:1px}
#skill .nd .nx{color:#8fb8d8}
#skill .nd.full{box-shadow:0 0 0 1px var(--rc) inset,0 0 10px rgba(255,210,122,.15)}
#skill .nd .ok{color:var(--rc);font-weight:700}
#skill .ar{text-align:center;color:#5d7891;font-size:12px;line-height:1;margin:-2px 0}
#skill .cf{display:flex;justify-content:flex-end}
#skill .cf button{font:inherit;font-size:11px;padding:2px 8px;border-radius:4px;border:1px solid #4a6680;background:#13263a;color:#aab7c4;cursor:pointer}
#skill .bt{display:flex;gap:12px}
#skill .bt button{font:inherit;font-size:15px;padding:9px 24px;border-radius:4px;border:1px solid var(--ln2,#4a6680);background:#13263a;color:var(--tx,#e8eef5);cursor:pointer}
#over .skx{margin:6px 0 0;font-size:14px;color:#cfe3f5}
#skill svg.ic{width:30px;height:30px;flex:none;fill:currentColor;color:#f4e6c8;background:radial-gradient(circle,#2c4a66,#13263a);border:1px solid #4a6680;border-radius:6px;padding:3px;box-sizing:border-box}
#skill svg.ich{width:22px;height:22px;fill:currentColor;vertical-align:-4px;margin-right:6px}
#skill .nh{display:grid;grid-template-columns:30px 1fr;grid-template-rows:auto auto;column-gap:6px;align-items:center}
#skill .nh svg.ic{grid-row:1/3}
#skill .nh b{white-space:nowrap;font-size:13.5px!important;letter-spacing:0!important}
#skill .nd.own svg.ic{color:#1b1206;background:radial-gradient(circle,#fff0c0,var(--rc));border-color:var(--rc)}
#skill .nd.lock svg.ic{color:#7d90a3}
#skill .ch b svg.ich{color:var(--rc)}
#skill .base{width:1396px;box-sizing:border-box;border:1px solid #3a5068;border-radius:8px;background:rgba(8,18,28,.75);padding:6px 12px 8px;margin-bottom:6px}
#skill .base .bh{display:flex;align-items:baseline;gap:14px;margin-bottom:5px}
#skill .base .bh b{font-size:16px;color:#f4e6c8;letter-spacing:.1em}
#skill .base .bh span{font-size:12.5px;color:#aab7c4;flex:1}
#skill .base .bh em{font-style:normal;color:#ffd27a;font-weight:700;font-size:15px}
#skill .base .bh button{font:inherit;font-size:11px;padding:2px 8px;border-radius:4px;border:1px solid #4a6680;background:#13263a;color:#aab7c4;cursor:pointer}
#skill .base .bh button:disabled{opacity:.5;cursor:default}
#skill .bl{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
#skill .bu{display:flex;gap:6px;border:1px solid #3a5068;border-radius:6px;padding:5px 6px;background:linear-gradient(180deg,rgba(20,40,60,.92),rgba(10,22,34,.92))}
#skill .bu.own{border-color:#c98d22}
#skill .bu.own svg.ic{color:#1b1206;background:radial-gradient(circle,#fff0c0,#e0a93b);border-color:#e0a93b}
#skill .bt2{display:flex;flex-direction:column;gap:1px;min-width:0;font-size:11px;color:#9fe0b0;line-height:1.3}
#skill .bt2 b{font-size:12.5px;color:#e8eef5;white-space:nowrap}
#skill .bt2 i{font-style:normal;color:#e0a93b;letter-spacing:1px;font-size:10px}
#skill .bt2 button{font:inherit;font-size:11px;padding:1px 6px;margin-top:2px;border-radius:4px;border:1px solid #ffd98a;background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;font-weight:700;cursor:pointer;align-self:flex-start}
#skill .bt2 button:disabled{background:#26384a;border-color:#3a5068;color:#7d90a3;cursor:default}
#skill .adm{width:1396px;box-sizing:border-box;border:1px solid #6a5630;border-radius:8px;background:rgba(30,24,12,.7);padding:8px 14px 8px;margin:4px 0 8px}
#skill .adm .ah{display:flex;gap:18px;align-items:baseline}
#skill .adm .ah b{font-size:17px;color:#f4d58a;letter-spacing:.12em}
#skill .adm .ah span{font-size:14px;color:#e8eef5}
#skill .adm .ah em{font-style:normal;font-weight:700;color:#ffd27a;font-size:16px}
#skill .adm .abar{position:relative;height:8px;border-radius:4px;background:#2a3442;margin:8px 70px 34px 40px}
#skill .adm .abar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:linear-gradient(90deg,#c98d22,#f3c35c)}
#skill .adm .abar s{position:absolute;top:-4px;width:2px;height:16px;background:#5d7891;text-decoration:none;transform:translateX(-1px)}
#skill .adm .abar s.on{background:#f3c35c}
#skill .adm .abar s u{position:absolute;top:17px;left:50%;transform:translateX(-50%);text-decoration:none;font-size:12px;color:#cfd8e2;white-space:nowrap}
#skill .adm .abar s.on u{color:#ffd27a;font-weight:700}
#skill .adm .abar s small{position:absolute;top:31px;left:50%;transform:translateX(-50%);font-size:10px;color:#8fa8bf;white-space:nowrap}
#skill .adm .an{font-size:12px;color:#aab7c4;line-height:1.55}
#over .skx b{color:#9fe0b0}`;document.head.appendChild(st)})();
// アイコン（data/SKICON.js＝game-icons.net の絵、CC BY 3.0。作るのは tools/skill_icons.py）。k＝技のキー・'u_'＋基礎訓練のキー・'adm'・'r_'＋役
// 効き目の数だけ（例「主砲の装填の速さ　+3%」→「+3%」）。数がない文はそのまま
function skNum(n,L){const t=skFxText(n,L),m=t.match(/[+＋−\-]\s*\d+(?:\.\d+)?%|\d+(?:\.\d+)?%まで|×\s*\d+(?:\.\d+)?/g);return m?m.map(x=>x.replace(/\s/g,'')).join(' '):t}
function skIcon(k,cls){const I=typeof SKICON!=='undefined'&&SKICON.i[k];return I?`<svg class="${cls||'ic'}" viewBox="0 0 ${SKICON.vb} ${SKICON.vb}" aria-hidden="true">${I}</svg>`:''}
// 乗員全員の基礎訓練（前の「乗員を鍛える」。名声ポイントで買う DATA.fame.ups。計算は今までどおり upF）
function skBaseHTML(f){const U=DATA.fame.ups;
  return`<div class="base"><div class="bh">${skIcon('all','ich')}<b>乗員全員の基礎訓練</b><span data-tip="名声ポイント\n目標を達成すると貯まります。造船所の艦の改装にも使います。">${uiIc('g_fame')} <em>${f.pts}</em></span><button id="fmReset"${Object.keys(f.lv||{}).length?'':' disabled'} data-tip="鍛えた分をもどす">${uiIc('u_redo')}</button></div>
    <div class="bl">${U.map(u=>{const L=f.lv[u.k]||0,c=upCost(u,L);return`<div class="bu${L?' own':''}" data-tip="${u.n}\n${u.d}${L?'\n'+upEff(u,L):''}">${skIcon('u_'+u.k)}<div class="bt2"><b>${u.n}</b><i>${'■'.repeat(L)}${'□'.repeat(u.max-L)}</i>
      <button data-up="${u.k}"${c===null||c>f.pts?' disabled':''}>${c===null?'MAX':uiIc('g_fame')+' '+c}</button></div></div>`}).join('')}</div></div>`}
// 上の帯：司令官（あなた）の階級と経験（DATA.admiral。物語の戦いで勝ち・負け・旗艦の撃退と撃沈でたまる）
function skAdmHTML(f){if(typeof admRank!=='function'||!DATA.admiral)return'';const a=admRank(),R=DATA.admiral.ranks,G=DATA.admiral.gain,top=R[R.length-1].xp,w=Math.min(100,a.xp/top*100);
  const fx=r=>r.ally>1?'味方の艦 ＋'+Math.round((r.ally-1)*100)+'%'+(r.extra?'・味方に'+DATA.ally.n[r.extra]+'1隻':''):'—';
  return`<div class="adm"><div class="ah" data-tip="司令官の経験は、物語の戦いでたまります（勝ち ＋${G.win}・負け ＋${G.lose}・宿敵の旗艦の撃退 ＋${G.fled}・撃沈 ＋${G.sunk}）。階級が上がると、味方の艦が強くなり、上の階級では味方の艦が1隻ふえます。">${skIcon('adm','ich')}<b>司令官の経験</b><span>いまの階級 <em>${a.r.n}</em>　経験 ${a.xp}${a.next?'　次の階級まで あと'+a.next:'　（いちばん上の階級です）'}</span></div>
    <div class="abar"><i style="width:${w}%"></i>${R.map(r=>`<s style="left:${r.xp/top*100}%" class="${r.xp<=a.xp?'on':''}"><u>${r.n}</u><small>${fx(r)}</small></s>`).join('')}</div>
</div>`}
function showSkill(back){let el=document.getElementById('skill');if(!el){el=document.createElement('div');el.id='skill';document.body.appendChild(el)}
  const RN={eng:'機関',mech:'整備',gun:'戦闘',helm:'操艦'},col=r=>typeof PCCOL!=='undefined'&&PCCOL[r]||'#9fe0b0';
  const draw=()=>{const f=skLoad(),K=f.sk;
    const M=DATA.skill.max,card=n=>{const L=skLv(f,n.k),open=skOpen(f,n),full=L>=M,c=full?0:skCost(n,L+1),need=(n.need||[]).filter(q=>skLv(f,q)<DATA.skill.needLv).map(q=>skNode(q).n);
      // 先生 2026-12-19「文字を減らす」：カードはアイコン・名前・Lv・効き目の数・▲点数だけ。説明と開く条件は札（data-tip）へ
      const tip=n.n+'\n'+n.d+(L?'\nいま Lv'+L+'：'+skFxText(n,L):'')+(full?'':'\n→ Lv'+(L+1)+'：'+skFxText(n,L+1))+(!open&&!full?'\n先に「'+need.join('」「')+'」を Lv'+DATA.skill.needLv+' にすると開きます':'');
      return`<div class="nd${L?' own':open?'':' lock'}${full?' full':''}" data-tip="${tip}"><div class="nh">${skIcon(n.k)}<b>${n.n}</b><i class="lv">${'◆'.repeat(L)}${'◇'.repeat(M-L)}</i></div>
        <div class="ef ic">${skNum(n,full?L:L+1)}</div><div class="nb">${full?'<span class="ok">✓ MAX</span>':
        open?`<button data-sk="${n.k}"${K.pts[n.r]<c?' disabled':''}>▲ ${c}</button>`:uiIc('u_lock')}</div></div>`};
    el.innerHTML=`<h2>乗員を鍛える <button class="skq" data-tip="役ごとの腕前\n戦いが終わるたびに、4つの役に経験が入ります。あなたが担当した役は2倍です。\n経験を使って、その役の水兵に技を身につけさせます。技は Lv${DATA.skill.max} まできたえられ、Lv が上がるほど値段も上がります。下の段の技は、上の段の技を Lv${DATA.skill.needLv} にすると開きます（名声ポイントは使いません）。協力プレイでは、その役を担当した人の技が使われます。">${uiIc('g_help')}</button></h2>${skAdmHTML(f)}${typeof cbBandHTML==='function'?cbBandHTML():''}${skBaseHTML(f)}
      <div class="cols">${DATA.skill.roles.map(r=>{const T=DATA.skill.tree[r],by=t=>T.filter(n=>n.t===t);
        return`<div class="col" style="--rc:${col(r)}"><div class="ch"><b>${skIcon('r_'+r,'ich')}${RN[r]}</b><span data-tip="${RN[r]}\n経験 ${K.pts[r]}点（これまで ${K.tot[r]}点）">${uiIc('g_rx')} ${K.pts[r]}</span></div>
          ${[1,2,3].map(t=>`${t>1?'<div class="ar">▼</div>':''}<div class="tier">${by(t).map(card).join('')}</div>`).join('')}
          <div class="cf"><button data-skr="${r}"${Object.keys(K.lv).some(k=>skNode(k).r===r)?'':' disabled'} data-tip="${RN[r]}の技をもどす（経験を返す）">${uiIc('u_redo')}</button></div></div>`}).join('')}</div>
      <div class="bt"><button id="skBack">もどる</button></div>`;
    el.querySelectorAll('[data-sk]').forEach(b=>b.onclick=()=>{if(skBuy(b.dataset.sk))draw()});
    el.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{const f=fameLoad(),u=DATA.fame.ups.find(u=>u.k===b.dataset.up),L=f.lv[u.k]||0,c=upCost(u,L);if(c===null||c>f.pts)return;f.pts-=c;f.lv[u.k]=L+1;fameSave(f);draw()});
    {const b=document.getElementById('fmReset');if(b)b.onclick=()=>{const f=fameLoad();for(const u of DATA.fame.ups){const L=f.lv[u.k]||0;for(let i=0;i<L;i++)f.pts+=u.cost[Math.min(i,u.cost.length-1)]}f.lv={};fameSave(f);draw()}}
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
  if(at&&!document.querySelector('#overIn .skx')){at.insertAdjacentHTML('afterend',`<div class="skx">役の経験　${DATA.skill.roles.map(q=>`${RN[q]} <b>＋${X.g[q]}</b>${X.hum[q]?'（担当）':''}`).join('　')}${document.getElementById('ovFame')?'':'　<button class="b" id="ovSkill">乗員を鍛える</button>'}</div>`);
    {const b=document.getElementById('ovSkill');if(b)b.onclick=()=>showSkill()}}
  return r}}
// メニューの「準備する」に「役の腕前」（escmenu.js が「乗員を鍛える」の次に並べる）
{const _sm=showMenu;showMenu=function(page){const r=_sm.apply(this,arguments);if(page)return r;const mn=document.querySelector('#title .menu');if(!mn||document.getElementById('mSkill'))return r;
  const f=skLoad(),n=DATA.skill.roles.reduce((a,q)=>a+f.sk.pts[q],0);
  const old=document.getElementById('mFame');if(old)old.remove();
  const G=typeof gnNow==='function'?gnNow():null;
  mn.insertAdjacentHTML('beforeend',mbIc('mSkill','g_train','乗員を鍛える',uiIc('g_rx')+' '+n,'戦いでためた役の経験で、機関・整備・戦闘・操艦の水兵に技を身につけさせます。司令官の階級もここで見られます。',G&&(G.baseOk||DATA.skill.roles.some(r=>G.rOk[r]))));
  document.getElementById('mSkill').onclick=()=>showSkill(()=>showMenu());return r}}

// 「乗員を鍛える」のボタン（物語の海図・造船所・結果の画面）は、すべてこの画面を開く。
showFame=function(back){showSkill(back)};
