// ===== 士官の経歴（先生 2026-12-17） =====
// あなた（司令官の士官）の 出身・前の職業・軍での経歴 を1つずつえらぶ。表と計算は rules_sim.js の DATA.career・cbParse・cbFx。
// 効き目：戦いのあとの役の経験の倍率（skGain を包む）・はじめの役の経験（海軍ごとに1回、cbGrant）・
//   ゲーム全体＝名声ポイント（fameOf を包む）・寄港地の無料の補充と名声での補充・修理の手数・司令官の経験（navy.js の cbG）・物語の戦いの応援の味方艦（出撃の名前の15番め → newGame）
// 保存は localStorage 'bsc_career'＝{o,p,c,nm}（nm＝士官の名前。空ならその海軍らしい名前を自動で）。協力プレイでは mem/<uid>/cb に 'o.p.c' を送る（net.js）
// 艦内の図で士官にマウスを合わせると、名前・経歴・体力などの札を出す（drawOfficerBodies・drawHoverCard を包む）
// 画面：#career（キャラメイクの「経歴をえらぶ」・乗員を鍛えるの上の帯から開く）。skill.js の後に読む
const CBK='bsc_career',CBUI={sel:null};
function cbLoad(){let v=null;try{v=JSON.parse(localStorage.getItem(CBK)||'null')}catch(e){}v=v&&typeof v==='object'?v:{};const C=DATA.career,ok=(q,k)=>C[q].some(x=>x.k===k);
  return{o:ok('o',v.o)?v.o:'',p:ok('p',v.p)?v.p:'',c:ok('c',v.c)?v.c:'',nm:cbName(v.nm)}}
function cbSave(v){try{localStorage.setItem(CBK,JSON.stringify({o:v.o,p:v.p,c:v.c,nm:cbName(v.nm)}))}catch(e){}}
const cbName=s=>String(s||'').replace(/[<>&"'`\\\r\n\t:.,]/g,'').trim().slice(0,12);
// 3つともえらんであるときだけ 'o.p.c'（それ以外は ''＝効き目なし）
function cbMyStr(){const v=cbLoad();return v.o&&v.p&&v.c?v.o+'.'+v.p+'.'+v.c:''}
function cbMineFx(){return cbFx(cbMyStr())}
// はじめの役の経験：いまの海軍で、まだもらっていなければもらう（f.cbG＝もらった経歴の文）。もらった点を返す
function cbGrant(){const code=cbMyStr();if(!code||typeof skLoad!=='function')return null;const f=skLoad();if(f.cbG)return null;const P=cbFx(code).pts;
  for(const r in P){f.sk.pts[r]+=P[r];f.sk.tot[r]+=P[r]}f.cbG=code;fameSave(f);return P}
const CB_RN={eng:'機関',mech:'整備',gun:'戦闘',helm:'操艦'};
// 効き目の文（1つの項目 it、またはまとめた fx）
function cbFxLines(fx){const L=[],G=DATA.career.gN,xp=Object.entries(fx.xp||{}).filter(([r,v])=>Math.abs(v-1)>.001),pt=Object.entries(fx.pts||{}).filter(([r,v])=>v>0);
  if(xp.length)L.push('役の経験　'+xp.map(([r,v])=>CB_RN[r]+' ×'+(Math.round(v*100)/100)).join('・'));
  if(pt.length)L.push('はじめの経験　'+pt.map(([r,v])=>CB_RN[r]+' ＋'+v).join('・'));
  const g=fx.g||{};for(const q in g){const v=g[q];if(q==='ally'){const a=Array.isArray(v)?v:[v];if(a.length)L.push(G.ally+'　'+a.map(s=>DATA.ally.n[s]||s).join('・')+' 1隻');continue}
    if(q==='crewFree'||q==='hands'||q==='sup'){if(v)L.push(G[q]+'　＋'+v+(q==='crewFree'?'%':q==='sup'?'回':''));continue}if(Math.abs(v-1)>.001)L.push(G[q]+'　×'+(Math.round(v*100)/100))}
  return L}
const cbItemFx=it=>cbFxLines({xp:it.xp||{},pts:it.pts||{},g:it.g||{}});
// 自動の名前（えらんだ海軍らしい名前。いつも同じ）
function cbAutoName(seed){const N=typeof NAVY_NAMES!=='undefined'&&typeof nlNavy==='function'&&NAVY_NAMES[nlNavy()],h=k=>{const x=Math.sin((seed+1)*91.7+k*13.13)*43758.5453;return x-Math.floor(x)};
  if(!N){if(typeof CID==='undefined')return'士官';return CID.sei[Math.floor(h(2)*CID.sei.length)]+' '+CID.mei[Math.floor(h(1)*CID.mei.length)]}   // アキツ（hino）は game.js の名前の表
  return N.mei[Math.floor(h(1)*N.mei.length)]+'・'+N.sei[Math.floor(h(2)*N.sei.length)]}
function cbMyName(){return cbLoad().nm||cbAutoName(7)}

// ----- 画面 -----
(function(){const st=document.createElement('style');st.textContent=`
#career{position:fixed;inset:0;z-index:32;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 35%,rgba(19,42,64,.96),rgba(4,9,14,.99) 75%);font-family:"BIZ UDPGothic",sans-serif;color:var(--tx,#e8eef5)}
#career h2{margin:0 0 2px;font-size:26px;letter-spacing:.16em;color:#f4e6c8;text-shadow:0 2px 0 #000}
#career .sub0{color:var(--sub,#aab7c4);font-size:13px;margin-bottom:8px;max-width:1180px;text-align:center;line-height:1.6}
#career .nmr{display:flex;gap:10px;align-items:center;margin-bottom:8px;font-size:14px}
#career .nmr input{font:inherit;font-size:15px;padding:4px 8px;width:210px;border-radius:4px;border:1px solid #4a6680;background:#0d1b29;color:#e8eef5}
#career .nmr small{color:#8fa8bf}
#career .cols{display:grid;grid-template-columns:repeat(3,392px);gap:12px}
#career .col{border:1px solid #3a5068;border-radius:8px;background:rgba(8,18,28,.75);padding:8px;display:flex;flex-direction:column;gap:5px}
#career .col>b{font-size:17px;color:#f4d58a;letter-spacing:.12em;border-bottom:2px solid #6a5630;padding-bottom:3px}
#career .it{all:unset;box-sizing:border-box;cursor:pointer;border:1px solid #3a5068;border-radius:6px;padding:5px 8px;background:linear-gradient(180deg,rgba(20,40,60,.92),rgba(10,22,34,.92));font-size:12px;line-height:1.45;color:#aab7c4;display:block}
#career .it b{font-size:14px;color:#e8eef5}
#career .it .ef{color:#9fe0b0;display:block;font-size:13px}#career .uic{width:16px;height:16px}#career .cbq{font:inherit;background:none;border:1px solid #4a6680;border-radius:50%;width:30px;height:30px;color:#c9d6e2;vertical-align:middle;display:inline-flex;align-items:center;justify-content:center;margin-left:8px}#career .cbq .uic{width:20px;height:20px}
#career .it[aria-pressed="true"]{border-color:#f3c35c;box-shadow:0 0 0 1px #f3c35c inset;background:linear-gradient(180deg,rgba(58,46,20,.95),rgba(28,22,10,.95))}
#career .it:hover{border-color:#8fb8d8}
#career .sum{width:1200px;box-sizing:border-box;margin-top:10px;border:1px solid #6a5630;border-radius:8px;background:rgba(30,24,12,.7);padding:7px 14px;font-size:13px;line-height:1.6;color:#e8eef5}
#career .sum b{color:#f4d58a}
#career .sum .gr{color:#ffd27a}
#career .bt{display:flex;gap:12px;margin-top:10px}
#career .bt button{font:inherit;font-size:15px;padding:8px 22px;border-radius:5px;border:1px solid #4a6680;background:#13263a;color:#e8eef5;cursor:pointer}
#career .bt button.ok{border-color:#8a6a2a;background:linear-gradient(180deg,#6b4f17,#3d2c0b);color:#ffe9b8;font-weight:700}
#career .bt button:disabled{opacity:.5;cursor:default}
#skill .cbb{width:1396px;box-sizing:border-box;border:1px solid #4a6680;border-radius:8px;background:rgba(12,24,38,.75);padding:6px 14px;margin:0 0 6px;display:flex;gap:14px;align-items:center;font-size:13px;color:#cfd8e2}
#skill .cbb b{color:#f4d58a;font-size:15px;letter-spacing:.1em;white-space:nowrap}
#skill .cbb span{flex:1;line-height:1.5}
#skill .cbb em{font-style:normal;color:#9fe0b0}
#skill .cbb button{font:inherit;font-size:12px;padding:3px 10px;border-radius:4px;border:1px solid #ffd98a;background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;font-weight:700;cursor:pointer;white-space:nowrap}`;document.head.appendChild(st)})();
// 効き目の文の「役の経験」「機関」などをアイコンに（先生 2026-12-19「文字を減らす」）
function cbFxIc(t){const RC={機関:'eng',整備:'mech',戦闘:'gun',操艦:'helm'},col=r=>typeof PCCOL!=='undefined'&&PCCOL[r]||'#9fe0b0';
  return String(t).replace(/役の経験\s*/g,uiIc('g_rx')+' ').replace(/はじめの経験\s*/g,'はじめ ').replace(/(機関|整備|戦闘|操艦)/g,(m,r)=>uiIc('r_'+RC[r],'uic',col(RC[r])))}
function showCareer(back){let el=document.getElementById('career');if(!el){el=document.createElement('div');el.id='career';document.body.appendChild(el)}
  const C=DATA.career,cur=cbLoad(),v=Object.assign({},cur),lock=!!cbMyStr(),esc=s=>String(s).replace(/[&<>"]/g,''),f0=typeof skLoad==='function'?skLoad():{};
  const draw=()=>{const code=v.o&&v.p&&v.c?v.o+'.'+v.p+'.'+v.c:'',fx=cbFx(code),L=cbFxLines({xp:fx.xp,g:fx.g}),P=Object.entries(fx.pts).filter(([r,n])=>n>0);
    el.innerHTML=`<h2>士官の経歴 <button class="cbq" data-tip="あなたの士官が海軍に入るまでの歩みをえらびます。経歴によって、戦いのあとに4つの役（機関・整備・戦闘・操艦）に入る経験の量が変わります。\n経歴は一度えらぶと変えられません。はじめにもらえる経験は、海軍ごとに最初の1回だけです。ほかの効き目は、えらぶとすぐ変わります。">${uiIc('g_help')}</button></h2>
      <div class="nmr" data-tip="12字まで。空にすると、えらんだ海軍らしい名前になります。">士官の名前 <input id="cbNm" maxlength="12"${lock?' disabled':''} value="${esc(v.nm)}" placeholder="${esc(cbAutoName(7))}"></div>
      <div class="cols">${['o','p','c'].map(q=>`<div class="col"><b>${C.n[q]}</b>${C[q].map(it=>`<button type="button" class="it" data-q="${q}" data-k="${it.k}" aria-pressed="${v[q]===it.k}"${lock?' disabled':''}><b>${esc(it.n)}</b><br>${esc(it.d)}<span class="ef">${cbItemFx(it).map(cbFxIc).join('<br>')}</span></button>`).join('')}</div>`).join('')}</div>
      <div class="sum"${code?` data-tip="${f0.cbG?'はじめにもらう経験は、この海軍ではもうもらいました。':'はじめにもらう経験は「この経歴にする」でもらえます。'}"`:''}>${code?`${L.length?L.map(cbFxIc).join('　／　'):'—'}<br><span class="gr">はじめ ${P.length?P.map(([r,n])=>cbFxIc(CB_RN[r]+' ＋'+n)).join('　'):'なし'}${f0.cbG?' ✓':''}</span>`:'出身・前の職業・軍での経歴 ×3'}</div>
      <div class="bt">${lock?'<span class="lk" data-tip="経歴は一度えらぶと変えられません。">'+uiIc('u_lock')+'</span><button id="cbNo">もどる</button>':'<button id="cbNo">やめる</button><button class="ok" id="cbOk"'+(code?'':' disabled')+' data-tip="経歴は、あとから変えられません。">この経歴にする</button>'}</div>`;
    if(!lock)el.querySelectorAll('.it').forEach(b=>b.onclick=()=>{v.nm=document.getElementById('cbNm').value;v[b.dataset.q]=b.dataset.k;draw()});
    const close=()=>{el.style.display='none';if(back)back()};
    document.getElementById('cbNo').onclick=close;
    if(!lock)document.getElementById('cbOk').onclick=()=>{v.nm=document.getElementById('cbNm').value;cbSave(v);cbGrant();close()}};
  draw();el.style.display='flex'}
// 乗員を鍛える（skill.js）の上の帯
function cbBandHTML(){const v=cbLoad(),it=cbParse(cbMyStr());if(!it.every(Boolean))return`<div class="cbb" data-tip="経歴をえらぶと、役ごとに入る経験がふえ、はじめの経験ももらえます。"><b>士官の経歴</b><span>—</span><button id="cbOpen">経歴をえらぶ</button></div>`;
  const fx=cbMineFx(),L=cbFxLines({xp:fx.xp,g:fx.g});
  return`<div class="cbb" data-tip="${L.join('\n')}"><b>士官の経歴</b><span>${it.map(x=>x.n).join('・')}（${cbMyName()}）</span><button id="cbOpen">経歴を見る</button></div>`}
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('#cbOpen');if(!b)return;const sk=document.getElementById('skill');if(sk)sk.style.display='none';showCareer(()=>showSkill(typeof SKUI!=='undefined'&&SKUI.back||(()=>showMenu())))});
{const _ss=showSkill;showSkill=function(back){SKUI.back=back;cbGrant();return _ss.apply(this,arguments)}}

// ----- 効き目 -----
// 役の経験：自分の経歴の倍率（協力プレイでも、自分のもらう分は自分の経歴）
{const _g=skGain;skGain=function(S,hum){const o=_g.apply(this,arguments),X=cbMineFx().xp;for(const r in o)o[r]=Math.round(o[r]*(X[r]||1));return o}}
// 名声ポイント
{const _f=fameOf;fameOf=function(S){const F=_f.apply(this,arguments);const k=cbMineFx().g.fame;if(F&&F.pts>0&&k!==1){const d=Math.round(F.pts*(k-1));if(d){F.parts.push(['士官の経歴 ×'+(Math.round(k*100)/100),d]);F.pts+=d}}return F}}
// 結果の画面：役の経験の行に経歴の倍率を足す
{const _so=showOver;showOver=function(){const r=_so.apply(this,arguments);try{const x=document.querySelector('#overIn .skx');if(x&&!x.querySelector('.cbx')&&cbMyStr()){const X=cbMineFx().xp,t=Object.entries(X).filter(([q,v])=>v!==1).map(([q,v])=>CB_RN[q]+'×'+(Math.round(v*100)/100));
  if(t.length)x.insertAdjacentHTML('beforeend',`<span class="cbx" style="color:#8fa8bf;font-size:12px">　（経歴：${t.join('・')}）</span>`)}}catch(e){}return r}}
// メニューを開くとき、はじめの経験をもらう（海軍を変えたあとなど）
{const _sm=showMenu;showMenu=function(page){const r=_sm.apply(this,arguments);if(!page)cbGrant();return r}}

// ----- 艦内の図：士官にマウスを合わせると札を出す -----
const CBH={L:[]};
const CB_POST={helm:'航海長',eng:'機関長',gun:'砲術長',mech:'応急長'};
{const _d=drawOfficerBodies;drawOfficerBodies=function(o){_d.apply(this,arguments);if(!S||!S.pc)return;const h=Math.max(10,o.cs*.4);
  for(const r of ROLES){const p=S.pc[r];if(!p||!p.alive)continue;const q=pcXY(o,p);CBH.L.push({r,x:q[0],y:q[1],h,o})}}}
// その役の士官はだれか：{me:自分, u:人の uid, nm:名前, code:経歴}
function cbWho(r){const net=typeof NET!=='undefined'&&NET.live;
  if(net){const u=NET.roles&&NET.roles[r];if(u===NET.uid)return{me:true,nm:cbMyName(),code:cbMyStr()};const m=u&&NET.mem&&NET.mem[u];if(m)return{u,nm:cbName(m.n)||'士官',code:String(m.cb||'').slice(0,40)};return null}
  return r===role?{me:true,nm:cbMyName(),code:cbMyStr()}:null}
// 自動の士官：いつも同じ名前と経歴（効き目はない。読みものとして）
function cbAutoOff(r){const i=ROLES.indexOf(r)+1,h0=S&&S.env?Math.floor(S.env.h0*997):0,C=DATA.career,h=k=>{const x=Math.sin((i*31+h0+1)*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)};
  return{nm:cbAutoName(i*53+h0),code:['o','p','c'].map((q,j)=>C[q][Math.floor(h(j+3)*C[q].length)].k).join('.')}}
function cbOffLines(r){const p=S.pc[r],w=cbWho(r),A=w||cbAutoOff(r),it=cbParse(A.code),C=DATA.career,rk=w&&w.me&&typeof admRank==='function'?admRank().r.n:'',
  L=[[(w&&w.me?'司令官'+(rk?'（'+rk+'）':''):CB_POST[r])+'　'+A.nm,'#ffe9a8',15],
    [(w?(w.me?'あなた':'協力プレイの仲間')+'・':'自動の士官・')+ROLE_N[r]+'の持ち場（'+CB_POST[r]+'）','#cfd8e2',12]];
  if(it.every(Boolean)){for(let j=0;j<3;j++)L.push([C.n[['o','p','c'][j]]+'：'+it[j].n,'#b9c6d0',12]);
    if(w){const fx=cbFx(A.code);for(const s of cbFxLines({xp:fx.xp,g:w.me?fx.g:{}}))L.push(['　'+s,'#9fe0b0',11])}}
  else L.push([w&&w.me?'経歴：まだえらんでいません（乗員を鍛える・キャラメイクの画面でえらべます）':'経歴：—','#b9c6d0',12]);
  const BM=DATA.pc.breath.max,air=p.air==null?BM:p.air,hp=Math.round(Math.max(0,p.hp));
  L.push(['体力 '+hp+(air<BM-.5?'・酸素 '+Math.round(air):'')+(S.hum&&S.hum[r]?'・交代 のこり'+Math.max(0,DATA.pc.lives-(p.resp||0))+'回':''),hp<35||air<35?'#ff9a8a':'#9fe0b0',13,hp]);
  const at=typeof atStation==='function'&&atStation(S,r);L.push(['いま：'+(p.carry?'砲弾を運んでいる':p.hose?'ホースを持っている':p.working?'作業している':p.path&&p.path.length||Math.abs(p.vx||0)>.05?'移動している':at?'持ち場で指揮している':'持ち場をはなれている'),'#e8eef4',13]);
  return L}
{const _h=drawHoverCard;drawHoverCard=function(){const L=CBH.L;CBH.L=[];let best=null;
  if(HOV.x>=0&&S&&S.pc&&performance.now()-HOV.t<=6000){let bd=1e9;for(const q of L){const [mx,my]=rotPt(q.o,HOV.x,HOV.y,true),dx=mx-q.x,dy=my-(q.y-q.h*.5);if(Math.abs(dx)<q.h*.35&&Math.abs(dy)<q.h*.6){const d=dx*dx+dy*dy;if(d<bd){bd=d;best=q}}}}
  if(!best)return _h.apply(this,arguments);
  HOV.crew=[];HOV.boxes=[];const r=_h.apply(this,arguments);try{hoverPanel(cbOffLines(best.r))}catch(e){console.error(e)}return r}}
