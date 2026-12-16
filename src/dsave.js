// ===== 設計の保存の知らせと、「どの設計で出撃するか」の表示 =====
// ・設計の画面の上のまん中に「保存する」のボタンと、保存できているかの札（#dsv）。
//   設計は変えるたびに自動で保存している（game.js の dSave → localStorage 'bsc_design_v3'）。ここは、それが目で分かるようにするだけ。
//   「保存する」をおすと、もう一度保存し、艦ごとのしまい場所（造船所の f.dsg）にも入れて、画面のまん中に知らせを出す。
//   保存した時刻は localStorage 'bsc_design_t'。保存できない所（localStorage が使えない画面）では、赤い札でそう知らせる。
// ・出撃の画面の「乗る船」（シングル・マルチ）：sailShipsHTML が「あなたが設計した船」（小さな図つき）と「ひな型の船」を分けて出し、
//   下に「出撃する船：〜」を1行で出す。設計した船がまだ出撃できないときは、だまってひな型の船にせず、出撃のボタンをおせなくする（sailCan）。
// ・目標をえらぶ画面の上の1行は sailNowHTML。
const DSV={t:0,ok:true,sig:''};
(function(){const st=document.createElement('style');st.textContent=`
#dsv{position:absolute;left:50%;top:52px;transform:translateX(-50%);z-index:6;display:none;align-items:center;gap:8px;padding:4px 10px 4px 5px;border:1px solid #2c4560;border-radius:18px;background:rgba(12,24,36,.9);box-shadow:0 2px 6px rgba(0,0,0,.45);font-size:13px;color:#cfe0ee;white-space:nowrap}
#dsv button{font:inherit;font-size:14px;font-weight:700;padding:4px 14px;border-radius:14px;border:1px solid #7fd49a;background:linear-gradient(180deg,#3f9a5c,#2a6e40);color:#fff;cursor:pointer}
#dsv button:hover{filter:brightness(1.15)}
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
#mission .sub0 b.mn{color:#9fe0b0}#mission .sub0 b.tp{color:#ffd27a}`;document.head.appendChild(st)})();
const dsvTime=t=>{if(!t)return '';const d=new Date(t);return (d.getMonth()+1)+'月'+d.getDate()+'日 '+d.getHours()+'時'+String(d.getMinutes()).padStart(2,'0')+'分'};
const dsvTut=()=>typeof GD!=='undefined'&&!!GD.bak;   // 練習用の船を出している間（自分の設計は guide.js がとってある）
// 保存：もとの dSave のあとで、本当に書けたかを読みなおして確かめる。中身が変わったときだけ時刻を進める
(function(){try{DSV.t=+localStorage.getItem('bsc_design_t')||0}catch(e){}
  const _ds=dSave;dSave=function(){_ds.apply(this,arguments);let ok=false;try{ok=localStorage.getItem(DKEY)===JSON.stringify(DSG)}catch(e){}DSV.ok=ok;
    if(ok&&!dsvTut()){const sig=dsgSig(DSG);if(sig!==DSV.sig){DSV.sig=sig;DSV.t=Date.now();try{localStorage.setItem('bsc_design_t',String(DSV.t))}catch(e){}}}
    dsvChip()}})();
function dsvChip(){const el=document.getElementById('dsv');if(!el)return;const s=document.getElementById('dsvSt');if(!s)return;
  const h=dsvTut()?'<span class="tu">練習用の船です（あなたの設計はとってあります）</span>':!DSV.ok?'<span class="ng">！ この画面では保存できません（ページを閉じると設計が消えます）</span>':'<span class="ok">✓ 自動で保存しています'+(DSV.t?'（'+dsvTime(DSV.t)+'）':'')+'</span>';
  if(s._h!==h){s.innerHTML=h;s._h=h}const b=document.getElementById('dsvBtn');if(b)b.style.display=dsvTut()?'none':''}
function dsvToast(html,ng){const t=document.getElementById('dsvToast');if(!t)return;t.innerHTML=html;t.className=ng?'ng':'';t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>{t.style.display='none'},ng?5000:2800)}
function dsvSaveNow(){if(dsvTut())return;DSV.sig='';dSave();
  if(!DSV.ok){dsvToast('保存できませんでした<small>この画面では保存が使えません。ページを閉じると設計が消えます。<br>このまま「この船で出撃」をおせば、いまの設計で出撃できます。</small>',true);return}
  if(typeof yardStash==='function')yardStash();
  dsvToast('✓ 設計を保存しました<small>'+clsName(DSG.cls)+'・ユニット'+DSG.units.length+'こ'+(DA.ready?'。出撃の画面で「あなたが設計した船」をえらぶと、この船で出ます。':'。まだ出撃できません。右下の「チェック」の赤い✗を直してください。')+'</small>')}
function dsvShow(on){const el=document.getElementById('dsv');if(el)el.style.display=on?'flex':'none';if(!on){const t=document.getElementById('dsvToast');if(t)t.style.display='none'}else dsvChip()}
(function(){const app=document.getElementById('app');if(!app)return;
  app.insertAdjacentHTML('beforeend','<div id="dsv"><button id="dsvBtn" title="いまの設計を保存します（変えるたびに自動でも保存しています）">保存する</button><span id="dsvSt"></span></div><div id="dsvToast"></div>');
  document.getElementById('dsvBtn').onclick=dsvSaveNow;
  const _td=toDesign;toDesign=function(){const r=_td.apply(this,arguments);dsvShow(true);return r};
  const _gb=goBattle;goBattle=function(){dsvShow(false);return _gb.apply(this,arguments)};
  DSV.sig=dsgSig(DSG);dSave();dsvShow(scr==='design')})();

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
  const now=pick==='mine'?(ok?`<div class="shnow">✓ 出撃する船：あなたが設計した「${clsName(DSG.cls)}」（ユニット${DSG.units.length}こ）</div>`
      :`<div class="shnow ng">✗ あなたが設計した船は、まだ出撃できません。「設計の画面で直す」をおすか、ひな型の船をえらんでください。</div>`)
    :`<div class="shnow warn">！ 出撃する船：ひな型の「${clsName(pick)}」（最初の配置）。あなたが設計した船ではありません。</div>`;
  return `<div class="h3">乗る船</div><div class="shs">
    <div class="shc"><div class="cap">あなたが設計した船</div>
      <button class="op shb${pick==='mine'?' on':''}" data-sh="mine"><canvas width="616" height="184" data-th="mine"></canvas><b>${clsName(DSG.cls)}</b>
        <small>ユニット${DSG.units.length}こ・強化 ${yardLv(DSG.cls)}/${N}${DSV.ok&&DSV.t?'・保存 '+dsvTime(DSV.t):''}</small>${ok?'':'<small class="ng">まだ出撃できません（設計の画面の「チェック」に赤い✗があります）</small>'}</button>
      <button class="back" id="mnEdit">設計の画面で直す</button></div>
    ${st.length?`<div class="shc st"><div class="cap">ひな型の船　<small>最初の配置のまま出撃します。あなたの設計は使いません。</small></div>
      <div class="opt">${st.map(([k,n,s])=>`<button class="op${pick===k?' on':''}" data-sh="${k}">${n}<small>${s}</small></button>`).join('')}</div></div>`:''}
    </div>${now}`}
function sailShipsBind(t){const cv=t.querySelector('canvas[data-th="mine"]');if(cv)dsgThumb(cv,DSG);
  const e=t.querySelector('#mnEdit');if(e)e.onclick=()=>{t.style.display='none';toDesign()}}
// 目標をえらぶ画面の上の1行
function sailNowHTML(){return SAIL?`<b class="tp">ひな型の「${clsName(SAIL.cls)}」（最初の配置）</b>で出撃します。`:`<b class="mn">あなたが設計した「${clsName(DSG.cls)}」（ユニット${DSG.units.length}こ）</b>で出撃します。`}
