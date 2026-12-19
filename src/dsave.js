// ===== 設計の保存の知らせと、「どの設計で出撃するか」の表示 =====
// ・設計の画面の上のまん中に「保存する」のボタンと、保存できているかの札（#dsv）。
//   設計は変えるたびに自動で保存している（game.js の dSave → localStorage 'bsc_design_v3'）。ここは、それが目で分かるようにするだけ。
//   「保存する」をおすと、もう一度保存し、艦ごとのしまい場所（造船所の f.dsg）にも入れて、画面のまん中に知らせを出す。
//   保存した時刻は localStorage 'bsc_design_t'。保存できない所（localStorage が使えない画面）では、赤い札でそう知らせる。
// ・出撃の画面の「乗る船」（シングル・マルチ）：sailShipsHTML が「あなたが設計した船」（小さな図つき）と「ひな型の船」を分けて出し、
//   下に「出撃する船：〜」を1行で出す。設計した船がまだ出撃できないときは、だまってひな型の船にせず、出撃のボタンをおせなくする（sailCan）。
// ・目標をえらぶ画面の上の1行は sailNowHTML。
// ・艦名（2026-12-17 先生「自分で設計した船には名前を付けられるようにする」）：設計の画面の上の札（#dsv）に「艦名」の欄。
//   DSG.name に入れる（設計といっしょに bsc_design_v3・造船所の f.dsg・Esc の枠に保存される。艦ごとに別の名前）。ひな型の船には名前はない。
//   「おまかせ」（#dsvRnd）：海軍の手本の国・艦種の実在の艦名（DATA.shipNames）からランダム（先生 2026-12-17）。
//   長さは SHIPNM.max 字まで（マルチではほかの人にも見えるため）。記号 < > & " ' ` \ と改行は入れない（shipNmClean）。
//   表示：乗る船・目標の1行・製図板の表題欄・戦闘の上のバー（#shipNmTag）・結果・マルチの部屋（meta.nm）・Esc の枠。名前の入ったラベルは shipLabel・shipQ。
const DSV={t:0,ok:true,sig:''};
// ----- 艦名 -----
// 英語のときは艦名が長くなるので20字まで
const SHIPNM={max:(typeof I18!=='undefined'&&I18.on)?20:12};
// 英語のとき：日本語の艦名（DATA.shipNames）を英語の艦名（DATA.shipNamesEn）に訳す。文の途中の置きかえには使わない（「最上」→「最上甲板」などをこわさないため）
if(typeof I18!=='undefined'&&I18.on&&DATA.shipNamesEn){const J=DATA.shipNames||{},E=DATA.shipNamesEn;for(const n in J)for(const c in J[n])(J[n][c]||[]).forEach((v,i)=>{const e=E[n]&&E[n][c]&&E[n][c][i];const kk=trNorm(v)[0];if(e&&!I18.map.has(kk))I18.map.set(kk,e)})}
function shipNmClean(v){const t=String(v==null?'':v).replace(/[\u0000-\u001f\u007f-\u009f<>&"'`\\]/g,'').replace(/\s+/g,' ').trim();return Array.from(t).slice(0,SHIPNM.max).join('').trim()}
const shipNm=D=>D&&D.name?shipNmClean(D.name):'';
// 「名前」（駆逐艦 A型）／ 駆逐艦 A型
function shipLabel(D){const c=clsName(D.cls),n=shipNm(D);if(n&&typeof I18!=='undefined'&&I18.on)return '"'+trT(n)+'" ('+trT(c)+')';return n?'「'+n+'」（'+c+'）':c}
// かぎかっこつき：「名前」（駆逐艦 A型）／「駆逐艦 A型」
function shipQ(D){const c=clsName(D.cls),n=shipNm(D);if(typeof I18!=='undefined'&&I18.on)return n?'"'+trT(n)+'" ('+trT(c)+')':'"'+trT(c)+'"';return n?'「'+n+'」（'+c+'）':'「'+c+'」'}
// おまかせ：いまの海軍の手本の国（motif）・いまの艦種の実在の艦名（rules_sim.js の DATA.shipNames）から1つ。いまの名前とはちがうもの
function shipNmRandom(){const T=(typeof I18!=='undefined'&&I18.on&&DATA.shipNamesEn)?DATA.shipNamesEn:(DATA.shipNames||{});let mo='jp';try{const nv=navyOf(navyKey());if(nv&&nv.motif)mo=nv.motif}catch(e){}
  const k=kindOf(DSG.cls),L=((T[mo]||T.jp||{})[k]||[]).filter(n=>Array.from(n).length<=SHIPNM.max&&n!==DSG.name);if(!L.length)return '';
  return L[Math.floor(Math.random()*L.length)]}
// 名前を決める（入力の欄から）。もどす操作（undoS）の中の同じ艦の設計にも同じ名前を入れ、「1つもどす」で名前が消えないようにする
function shipNmSet(v,fin){const n=shipNmClean(v);if((DSG.name||'')===n&&!fin)return;if(n)DSG.name=n;else delete DSG.name;
  for(let i=0;i<undoS.length;i++){try{const o=JSON.parse(undoS[i]);if(o.cls===DSG.cls){if(n)o.name=n;else delete o.name;undoS[i]=JSON.stringify(o)}}catch(e){}}
  dSave();if(fin&&typeof yardStash==='function')yardStash();if(DSV.ok&&!dsvTut()){DSV.t=Date.now();try{localStorage.setItem('bsc_design_t',String(DSV.t))}catch(e){}}
  dsvChip();if(typeof drawMid==='function'&&scr==='design')try{drawMid()}catch(e){}}
(function(){const st=document.createElement('style');st.textContent=`
#dsv{position:absolute;left:50%;top:52px;transform:translateX(-50%);z-index:6;display:none;align-items:center;gap:8px;padding:4px 10px 4px 5px;border:1px solid #2c4560;border-radius:18px;background:rgba(12,24,36,.9);box-shadow:0 2px 6px rgba(0,0,0,.45);font-size:13px;color:#cfe0ee;white-space:nowrap}
#dsv button{font:inherit;font-size:14px;font-weight:700;padding:4px 14px;border-radius:14px;border:1px solid #7fd49a;background:linear-gradient(180deg,#3f9a5c,#2a6e40);color:#fff;cursor:pointer}
#dsv button:hover{filter:brightness(1.15)}
#dsv button#dsvRnd{font-size:13px;padding:4px 10px;border-color:#e0a93b;background:linear-gradient(180deg,#8a6a2a,#5e461a)}
#dsv .ok{color:#9fe0b0}#dsv .ng{color:#ff9d8c;font-weight:700}#dsv .tu{color:#ffd27a}
#dsvToast{position:absolute;left:50%;top:150px;transform:translateX(-50%);z-index:7;display:none;padding:12px 26px;border:2px solid #7fd49a;border-radius:8px;background:rgba(14,40,26,.96);color:#eafff0;font-size:18px;font-weight:700;text-align:center;line-height:1.6;box-shadow:0 6px 22px rgba(0,0,0,.6);pointer-events:none}
#dsvToast small{display:block;font-size:13px;font-weight:400;color:#cfe8d6}
#dsvToast.ng{border-color:#ff8a80;background:rgba(52,18,14,.96);color:#ffe9e5}#dsvToast.ng small{color:#ffd0c8}
#title .shs{display:flex;gap:16px;align-items:flex-start;justify-content:center;max-width:1100px}
#title .shc{display:flex;flex-direction:column;align-items:stretch;gap:6px}
#title .shc .cap{font-size:13px;color:#ffd27a;letter-spacing:.06em;border-bottom:1px solid var(--ln);padding-bottom:2px}
#title .shc .cap small{color:var(--sub);letter-spacing:0}
#title .shc.st{max-width:560px}
#title .shc.st .opt{justify-content:flex-start;gap:6px}
#title .shc.st .op{min-width:150px;padding:6px 10px;font-size:13px}
#title .op.shb{width:330px;padding:8px 10px}
#title .op.shb canvas{display:block;width:308px;height:92px;margin-bottom:4px;border-radius:3px;background:linear-gradient(180deg,#7fb0d6 0%,#cfe3ef 56%,#3d6f93 56%,#2a5374 100%)}
#title .op.shb b{font-size:16px;color:#f4e6c8}
#title .op small.ng{color:#ff9d8c}
#title .shc button.back{font-size:13px;padding:6px 12px}
#title .shnow{font-size:15px;padding:6px 16px;border-radius:5px;border:1px solid #7fd49a;background:rgba(14,40,26,.85);color:#dff7e6}
#title .shnow.warn{border-color:#e0a93b;background:rgba(60,44,14,.85);color:#ffe9b8}
#title .shnow.ng{border-color:#ff8a80;background:rgba(52,18,14,.85);color:#ffd9d2}
#title button.go[disabled]{opacity:.4;filter:grayscale(.7);cursor:not-allowed}
#dsv .nm{display:flex;align-items:center;gap:5px;font-size:13px;color:#ffd27a;font-weight:700}
#dsv .nm input{font:inherit;font-weight:700;font-size:14px;width:13.2em;padding:3px 8px;border-radius:12px;border:1px solid #4a6680;background:#0b1622;color:#f4e6c8;outline:none}
#dsv .nm input:focus{border-color:#ffd27a;box-shadow:0 0 0 2px rgba(255,210,122,.25)}
#dsv .nm input::placeholder{color:#6f8aa3;font-weight:400}
#dsvNmNote{position:absolute;left:50%;top:92px;transform:translateX(-50%);z-index:7;display:none;width:560px;padding:8px 14px;border:1px solid #e0a93b;border-radius:8px;background:rgba(40,30,10,.95);color:#ffe9b8;font-size:13px;line-height:1.6;box-shadow:0 4px 14px rgba(0,0,0,.5)}
#dsvNmNote b{color:#fff}
#shipNmTag{display:none;align-items:center;margin-left:8px;padding:3px 12px;border-radius:14px;border:1px solid rgba(255,210,122,.5);background:rgba(7,15,25,.82);color:#ffd27a;font-size:13px;font-weight:700;white-space:nowrap;max-width:260px;overflow:hidden;text-overflow:ellipsis}
#title .op.shb b.nm{color:#ffd27a}
body.tui #shipNmTag{max-width:150px;font-size:12px;padding:2px 8px}
#mission .sub0 b.mn{color:#9fe0b0}#mission .sub0 b.tp{color:#ffd27a}`;document.head.appendChild(st)})();
const dsvTime=t=>{if(!t)return '';const d=new Date(t);return (d.getMonth()+1)+'月'+d.getDate()+'日 '+d.getHours()+'時'+String(d.getMinutes()).padStart(2,'0')+'分'};
const dsvTut=()=>typeof GD!=='undefined'&&!!GD.bak;   // 練習用の船を出している間（自分の設計は guide.js がとってある）
// 保存：もとの dSave のあとで、本当に書けたかを読みなおして確かめる。中身が変わったときだけ時刻を進める
(function(){try{DSV.t=+localStorage.getItem('bsc_design_t')||0}catch(e){}
  const _ds=dSave;dSave=function(){_ds.apply(this,arguments);let ok=false;try{ok=localStorage.getItem(DKEY)===JSON.stringify(DSG)}catch(e){}DSV.ok=ok;
    if(ok&&!dsvTut()){const sig=dsgSig(DSG);if(sig!==DSV.sig){DSV.sig=sig;DSV.t=Date.now();try{localStorage.setItem('bsc_design_t',String(DSV.t))}catch(e){}}}
    dsvChip()}})();
function dsvChip(){const el=document.getElementById('dsv');if(!el)return;const s=document.getElementById('dsvSt');if(!s)return;
  // 文字を減らす（先生 2026-12-19）：画面には ✓ と保存のアイコンだけ。説明はマウスの札へ
  const h=dsvTut()?'<span class="tu" data-tip="あなたの設計はとってあります">練習用の船</span>':!DSV.ok?'<span class="ng" data-tip="この画面では保存できません\nページを閉じると設計が消えます">！ '+uiIc('u_save')+'</span>':'<span class="ok" data-tip="自動で保存しています'+(DSV.t?'\n'+dsvTime(DSV.t):'')+'">✓ '+uiIc('u_save')+'</span>';
  if(s._h!==h){s.innerHTML=h;s._h=h}const b=document.getElementById('dsvBtn');if(b)b.style.display=dsvTut()?'none':'';
  const ip=document.getElementById('dsvNm');if(ip){const n=shipNm(DSG);if(document.activeElement!==ip&&ip.value!==n)ip.value=n;ip.disabled=dsvTut()}}
function dsvToast(html,ng){const t=document.getElementById('dsvToast');if(!t)return;t.innerHTML=html;t.className=ng?'ng':'';t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>{t.style.display='none'},ng?5000:2800)}
function dsvSaveNow(){if(dsvTut())return;DSV.sig='';dSave();
  if(!DSV.ok){dsvToast('保存できませんでした<small>この画面では保存が使えません。ページを閉じると設計が消えます。<br>このまま「この船で出撃」をおせば、いまの設計で出撃できます。</small>',true);return}
  if(typeof yardStash==='function')yardStash();
  dsvToast('✓ 設計を保存しました<small>'+shipLabel(DSG)+'・ユニット'+DSG.units.length+'こ'+(DA.ready?'。出撃の画面で「あなたが設計した船」をえらぶと、この船で出ます。':'。まだ出撃できません。右下の「チェック」の赤い✗を直してください。')+'</small>')}
function dsvShow(on){const el=document.getElementById('dsv');if(el)el.style.display=on?'flex':'none';if(!on){const t=document.getElementById('dsvToast');if(t)t.style.display='none'}else dsvChip()}
(function(){const app=document.getElementById('app');if(!app)return;
  app.insertAdjacentHTML('beforeend','<div id="dsv"><label class="nm" title="自分で設計した船に名前を付けられます">艦名<input id="dsvNm" maxlength="'+SHIPNM.max+'" placeholder="名前を付ける（'+SHIPNM.max+'字まで）" autocomplete="off" spellcheck="false"></label><button id="dsvRnd" title="海軍の手本の国の実在の艦の名前から、ランダムで1つ付けます（おすたびに変わります）">おまかせ</button><button id="dsvBtn" title="いまの設計を保存します（変えるたびに自動でも保存しています）">保存する</button><span id="dsvSt"></span></div><div id="dsvNmNote"></div><div id="dsvToast"></div>');
  document.getElementById('dsvBtn').onclick=dsvSaveNow;
  const ip=document.getElementById('dsvNm'),nt=document.getElementById('dsvNmNote');
  nt.innerHTML='<b>艦名は'+SHIPNM.max+'字までです。</b>協力プレイでは、いっしょに遊ぶ人の画面にも出ます。<br>人の名前（自分・友だち・先生など）は使わないでください。<br>困ったときは「おまかせ」をおすと、海軍の手本の国の実在の艦の名前が付きます。<br>名前を消すと、艦の種類の名前（例：駆逐艦 A型）で出ます。Enter で決まります。';
  document.getElementById('dsvRnd').onclick=()=>{const n=shipNmRandom();if(!n)return;ip.value=n;shipNmSet(n,true);dsvToast('艦名「'+n+'」を付けました<small>気に入らなければ、もう一度「おまかせ」をおすか、欄に書きかえてください。</small>')};
  let tm=0;ip.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(()=>shipNmSet(ip.value),400)});
  ip.addEventListener('focus',()=>{nt.style.display='block';const t=document.getElementById('dsvToast');if(t)t.style.display='none'});
  ip.addEventListener('blur',()=>{clearTimeout(tm);nt.style.display='none';shipNmSet(ip.value,true);ip.value=shipNm(DSG)});
  ip.addEventListener('keydown',e=>{e.stopPropagation();if(e.isComposing||e.keyCode===229)return;if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();ip.blur()}});
  // 設計の画面のキー（Delete でユニットを外す など）は、名前を打っている間は使わない
  const _dk=designKey;designKey=function(e){const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))return;return _dk.apply(this,arguments)};
  // 「最初の船にもどす」でも名前は残す
  const rs=document.getElementById('dreset');if(rs&&rs.onclick){const _rs=rs.onclick;rs.onclick=function(){const n=DSG.name;const r=_rs.apply(this,arguments);if(n&&!DSG.name){DSG.name=n;dSave();dsvChip();try{drawMid()}catch(e){}}return r}}
  const _td=toDesign;toDesign=function(){const r=_td.apply(this,arguments);dsvShow(true);return r};
  const _gb=goBattle;goBattle=function(){dsvShow(false);const r=_gb.apply(this,arguments);shipNmTag();return r};
  DSV.sig=dsgSig(DSG);dSave();dsvShow(scr==='design')})();

// 戦闘の上のバーの艦名の札（名前を付けた船のときだけ）
function shipNmTag(){const bt=document.getElementById('btop');if(!bt)return;let el=document.getElementById('shipNmTag');
  if(!el){el=document.createElement('span');el.id='shipNmTag';bt.insertBefore(el,bt.firstChild)}
  const D=typeof S!=='undefined'&&S&&S.SH&&S.SH.D,n=D?shipNm(D):'';el.textContent=n?'艦名「'+n+'」':'';el.title=D?shipLabel(D):'';el.style.display=n?'inline-flex':'none'}
(function(){const _bt=buildTabs;buildTabs=function(){const r=_bt.apply(this,arguments);try{shipNmTag()}catch(e){}return r}})();   // 出撃・旗艦の乗り換え（flag.js）のどちらも buildTabs を通る

// ----- 出撃の画面：乗る船 -----
// 設計の小さな図（船体の絵の上に、置いたユニットを色のマスでかく）
const DSV_IMG={};
function dsgThumb(cv,D){const C=DES.classes[D.cls];if(!C)return;const x=cv.getContext('2d'),W=cv.width,H=cv.height,hull=D.hull||C.hull;
  const HF=typeof HULLFULL!=='undefined'&&HULLFULL[D.cls];let c0=99,c1=-1,r1=DES.deck;
  hull.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]==='#'){c0=Math.min(c0,c);c1=Math.max(c1,c);r1=Math.max(r1,r)}});
  if(HF){c0=Math.min(c0,Math.floor(HF.c0));c1=Math.max(c1,Math.ceil(HF.c0+HF.fw/HF.cell)-1)}
  const rows=r1+1.6,k=Math.min((W-12)/(c1-c0+1),(H-6)/rows),ox=(W-(c1-c0+1)*k)/2-c0*k,oy=H*.56-(DES.deck+1)*k;
  const units=()=>{const L=typeof lockSet==='function'?lockSet(D):null;
    hull.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]==='#'){x.fillStyle=L&&L.has(c+','+r)?'rgba(22,34,48,.7)':'rgba(230,236,240,.5)';x.fillRect(ox+c*k,oy+r*k,k,k)}});
    for(const u of D.units){const T=DES.units[u.t];if(!T||T.half||u.t==='part')continue;const d=dims(u),X=ox+u.c*k,Y=oy+u.r*k;
      x.fillStyle=T.col||'#8fa0b0';x.fillRect(X+.5,Y+.5,d.w*k-1,d.h*k-1);x.strokeStyle='rgba(10,16,24,.85)';x.lineWidth=1;x.strokeRect(X+.5,Y+.5,d.w*k-1,d.h*k-1)}};
  const put=im=>{x.clearRect(0,0,W,H);if(im){const sc=k/HF.cell;x.drawImage(im,ox+HF.c0*k,oy+DES.deck*k-HF.deckPx*sc,HF.fw*sc,HF.fh*sc)}units()};
  if(HF){let im=DSV_IMG[D.cls];if(!im){im=DSV_IMG[D.cls]=new Image();im.src=HF.img}
    if(im.complete&&im.naturalWidth)put(im);else{put(null);im.addEventListener('load',()=>{if(cv.isConnected)put(im)},{once:true})}}
  else put(null)}
// このえらび方で出撃できるか（設計した船は、チェックがそろっているときだけ）
const sailCan=pick=>pick!=='mine'||!!DA.ready;
function sailShipsHTML(ships,pick){const N=yardMax(),st=ships.filter(s=>s[0]!=='mine'),ok=!!DA.ready;
  // 先生 2026-12-19「文字を減らす」：えらんだ船は金の枠でわかるので、✓ の行は出さない。出撃できない・ひな型のときだけ短く
  const now=pick==='mine'?(ok?'':`<div class="shnow ng" data-tip="設計の画面の「チェック」に赤い✗があります。直すか、ひな型の船をえらんでください。">✗ まだ出撃できません</div>`)
    :`<div class="shnow warn" data-tip="ひな型の船は最初の配置のまま出撃します。あなたが設計した船ではありません。">！ ひな型の「${clsName(pick)}」</div>`;
  return `<div class="h3">乗る船</div><div class="shs">
    <div class="shc"><div class="cap">あなたが設計した船</div>
      <button class="op shb${pick==='mine'?' on':''}" data-sh="mine"><canvas width="616" height="184" data-th="mine"></canvas>${shipNm(DSG)?`<b class="nm">「${shipNm(DSG)}」</b>`:''}<b>${clsName(DSG.cls)}</b>
        <small class="shic" data-tip="ユニットの数・強化の段${DSV.ok&&DSV.t?'\n保存 '+dsvTime(DSV.t):''}">${uiIc('m_build')} ${DSG.units.length}　${uiIc('g_res')} ${yardLv(DSG.cls)}/${N}</small>${ok?'':'<small class="ng">✗</small>'}</button>
      <button class="back" id="mnEdit" data-tip="設計の画面で直す">${uiIc('u_edit')} 直す</button></div>
    ${st.length?`<div class="shc st"><div class="cap" data-tip="最初の配置のまま出撃します。あなたの設計は使いません。">ひな型の船</div>
      <div class="opt">${st.map(([k,n,s])=>`<button class="op${pick===k?' on':''}" data-sh="${k}">${n}<small>${s}</small></button>`).join('')}</div></div>`:''}
    </div>${now}`}
function sailShipsBind(t){const cv=t.querySelector('canvas[data-th="mine"]');if(cv)dsgThumb(cv,DSG);
  const e=t.querySelector('#mnEdit');if(e)e.onclick=()=>{t.style.display='none';toDesign()}}
// 目標をえらぶ画面の上の1行
function sailNowHTML(){return SAIL?`<b class="tp">${uiIc('u_ship')} ひな型の「${clsName(SAIL.cls)}」</b>`:`<b class="mn">${uiIc('u_ship')} ${shipQ(DSG)}</b>`}
