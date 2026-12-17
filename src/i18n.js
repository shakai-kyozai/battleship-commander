// ===== 言語の切りかえ（日本語／English） =====
// 画面に出る文字を、出す直前に訳す。コードの中の日本語はそのまま（計算・記録・音の判定は日本語のまま動く）。
//  ・表：data/i18n_en.js の I18N_EN（キー＝日本語の文。数は {0}{1}… に置きかえたもの。値＝英語。{0|単数|複数} も使える）
//  ・訳す所：DOM の文字（MutationObserver）・title などの属性・キャンバスの fillText／strokeText／measureText
//  ・表にない文は、数と名前を入れる形（{0} を含むキー）→ 区切り（：、・など）ごとの訳 → 知っている語の置きかえ の順でさがし、
//    それでもない所は日本語のまま出す。
//    （「の士官が」「人を」のような、文のつなぎの助詞で始まる・終わるキーは、文の途中の置きかえには使わない。ほかの文の中で意味のちがう英語になるため）
//  ・英語の文がもとの日本語より長いときは、キャンバスでは幅をちぢめて、もとの枠に入れる（trFit）。
//  ・言語は localStorage bsc_lang（'ja'・'en'）。URL の ?lang=en・?lang=ja でも切りかえられる。えらぶ所はメニューのはじめの画面（src/lang.js）。
const LANG=(()=>{let l=null;try{const q=new URLSearchParams(location.search).get('lang');if(q==='en'||q==='ja'){l=q;localStorage.setItem('bsc_lang',q)}}catch(e){}
  if(!l){try{l=localStorage.getItem('bsc_lang')}catch(e){}}return l==='en'?'en':'ja'})();
const I18={on:LANG==='en',numK:new Set(typeof I18N_NUM!=='undefined'?I18N_NUM:[]),map:new Map(),pats:[],frag:null,fragMap:new Map(),cache:new Map(),miss:new Map(),font:'"Barlow Semi Condensed"'};
const I18_JP=/[぀-ヿ㐀-鿿！-～　-〿]/,I18_JPW=/[぀-ヿ㐀-鿿]/;
function langSet(l){try{localStorage.setItem('bsc_lang',l)}catch(e){}
  try{const u=new URL(location.href);u.searchParams.delete('lang');location.replace(u.toString())}catch(e){location.reload()}}
function trNorm(s){const a=[];const k=s.replace(/\d+(?:\.\d+)?/g,m=>{a.push(m);return '{'+(a.length-1)+'}'});return [k,a]}
function trFill(t,a){return t.replace(/\{(\d+)\|([^|}]*)\|([^}]*)\}/g,(m,i,s1,p)=>(a[i]==='1'||a[i]===1)?s1:p).replace(/\{(\d+)\}/g,(m,i)=>a[i]!==undefined?a[i]:'')}
function trLoad(){if(!I18.on||typeof I18N_EN==='undefined')return;
  const esc=s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&'),fr=[];
  // 「✓ 」「！ 」などの印を前につけたキーは、印をとった形でも引けるようにする（訳すときは印を外してさがすため）
  const src={};for(const k in I18N_EN){const v=I18N_EN[k];if(typeof v!=='string')continue;src[k]=v;const k2=k.replace(/^[✓✗！!•★▶◀\s]+/,'').replace(/[\s▶◀▸]+$/,'');
    if(k2&&k2!==k&&!(k2 in I18N_EN))src[k2]=v.replace(/^[✓✗!•★▶◀\s]+/,'').replace(/[\s▶◀▸]+$/,'')}
  // 「〇〇の穴をふさぎました。」のように、名前のあとにつなぐ文（の・が・を などで始まる）と、「火災：」のような見出しは、名前を入れる形も作る
  for(const k of Object.keys(src)){if(/\{\d+\}/.test(k))continue;const v=src[k];
    if(k.length>=4&&/^[のがをにではへと]/.test(k)&&!(('{0}'+k) in src))src['{0}'+k]='{0}'+(/^[\s:,.(]/.test(v)?v:' '+v);
    else if(k.length>=3&&/：$/.test(k)&&!((k+'{0}') in src))src[k+'{0}']=v.replace(/[:\s]*$/,': ')+'{0}'}
  for(const k in src){const v=src[k];I18.map.set(k,v);
    if(/\{\d+\}/.test(k)){const lit=k.replace(/\{\d+\}/g,'');if((lit.match(I18_JPW)||[]).length&&lit.trim().length>=2){
      const ord=[],nk=I18.numK.has(k);const rs='^'+esc(k).replace(/\\?\{(\d+)\\?\}(?=(.?))/g,(m,i,nx)=>{ord.push(+i);return nk||/^[基発人隻秒度本回つマス%％門機倍分tm(km)番段\/／]/.test(nx)?'([-+−]?[\\d.]+)':'(.+?)'})+'$';
      try{I18.pats.push({re:new RegExp(rs),ord,v,len:lit.length,lead:!/^\{\d+\}/.test(k),tail:!/\{\d+\}$/.test(k)})}catch(e){}}}
    else if(k.length>=2&&/[\u30a0-\u30ff\u3400-\u9fff]/.test(k)&&!(k.length<5&&/^[\u3040-\u309f\u3000-\u303f\uff01-\uff5e]+$/.test(k))&&!/^[のがをにで]|[がをにはで、]$/.test(k)){fr.push(k);I18.fragMap.set(k,v)}}
  I18.pats.sort((a,b)=>b.len-a.len);fr.sort((a,b)=>b.length-a.length);
  if(fr.length)I18.frag=new RegExp(fr.map(esc).join('|'),'g')}
// 印（「 → ▸ など）をつけたままの文を、表の全体で引く：同じ文のキーか、両はしが文字で決まっている形（印も形にふくむもの）だけ
function trEarly(s){const [k,a]=trNorm(s);const v=I18.map.get(k);if(v!==undefined)return trFill(v,a);
  for(const p of I18.pats){if(!p.lead||!p.tail)continue;const m=p.re.exec(s);if(!m)continue;const args=[];
    for(let i=0;i<p.ord.length;i++){const g=m[i+1];args[p.ord[i]]=/^[-+]?\d+(?:\.\d+)?$/.test(g)||!I18_JP.test(g)?g:trCore(g,1)}return trFill(p.v,args)}
  return null}
// 1つの文（区切りなし）を訳す。なければ null
function trOne(s,depth){const [k,a]=trNorm(s);let v=I18.map.get(k);if(v!==undefined)return trFill(v,a);
  // 終わりの「：」「。」などのちがいは気にしない
  const e=/[：。、:]$/.exec(k);if(e){v=I18.map.get(k.slice(0,-1));if(v!==undefined)return trFill(v,a).replace(/[.:,]?$/,TR_P[e[0]]?TR_P[e[0]].trim():e[0])}
  else{for(const p of ['：','。']){v=I18.map.get(k+p);if(v!==undefined)return trFill(v,a).replace(/[.:]\s*$/,'')}}
  if(depth>2)return null;
  for(const p of I18.pats){const m=p.re.exec(s);if(!m)continue;const args=[];
    for(let i=0;i<p.ord.length;i++){const g=m[i+1];args[p.ord[i]]=/^[-+]?\d+(?:\.\d+)?$/.test(g)||!I18_JP.test(g)?g:trCore(g,depth+1)}
    return trFill(p.v,args)}
  // 「〇〇へ」（行き先の札）：〇〇が訳せれば「→ 〇〇」
  if(/.へ$/.test(k)){let w=trOne(s.slice(0,-1),depth+1);if(w===null){const f=trUnits(trFrag(s.slice(0,-1)));if(!I18_JPW.test(f))w=f}if(w!==null)return '→ '+w}
  return null}
const TR_P={'：':': ','、':', ','。':'. ','（':' (','）':') ','「':'"','」':'"','『':'"','』':'"','　':'  ','〜':'–','！':'! ','？':'? ','％':'%','／':' / ','…':'…','，':', ','．':'. ','＋':'+','−':'−'};
function trTidy(s){return s.replace(/[ ]{3,}/g,'  ').replace(/ +([,.:;!?)\]])/g,'$1').replace(/\( +/g,'(').replace(/([.,:!?])([A-Za-z])/g,'$1 $2').replace(/\s+$/,'').replace(/^\s+/,'')}
function trCore(s,depth){depth=depth||0;let r=trOne(s,depth);if(r!==null)return r;
  // 大きな区切り（：・　・→・、・・）の1種類で分けて、どの部分も表で訳せるとき
  for(const d of ['：','　',' → ',' ← ','、','・',' ','の']){if(s.indexOf(d)<0)continue;const P=s.split(d);if(P.length<2)continue;const O=[];let ok=true;
    for(const q of P){const qq=q.trim();if(!qq){O.push('');continue}if(!I18_JP.test(qq)){O.push(qq);continue}let t=trOne(qq,depth+1);if(t===null){const f=trUnits(trFrag(qq));if(!I18_JPW.test(f))t=f}if(t===null){ok=false;break}O.push(t)}
    if(ok)return trTidy(O.join(d==='・'?' · ':d==='、'?', ':d==='：'||d==='の'?': ':d==='　'?'  ':d))}
  // 区切りで分けて訳す
  const parts=s.split(/([：、。・（）「」『』　\n／，．！？]|\s+)/);if(parts.length>1){let o='',hit=false;
    for(let i=0;i<parts.length;i++){const p=parts[i];if(!p)continue;
      if(i%2===1){if(p==='・')o+=(o.trim()===''||/\n\s*$/.test(o))?'• ':', ';else o+=TR_P[p]!==undefined?TR_P[p]:p;continue}
      if(!I18_JP.test(p)){o+=p;continue}
      const t=trOne(p,depth+1);if(t!==null){o=trJoin(o,t);hit=true}else{const f=trUnits(trFrag(p));if(f!==p)hit=true;o=trJoin(o,f)}}
    if(hit)return trTidy(o)}
  const f=trUnits(trFrag(s));return f!==s?trTidy(f):s}
// 数のあとの単位など（表にない組み合わせの文の、のこった日本語を減らす）
const TR_U=[[/(\d)度/g,'$1°'],[/(\d)秒/g,'$1 s'],[/(\d)回/g,'$1'],[/(\d)人/g,'$1'],[/(\d)発/g,'$1 rds'],[/(\d)隻/g,'$1 ships'],[/(\d)基/g,'$1'],[/(\d)マス/g,'$1 cells'],[/(\d)こ/g,'$1'],[/(\d)分/g,'$1 min'],[/(\d)本/g,'$1'],[/(\d)門/g,'$1 guns'],[/(\d)機/g,'$1 aircraft'],[/(\d)か所/g,'$1 places'],[/(\d)番/g,'No. $1'],[/(\d)倍/g,'×$1'],
  [/左(\d)/g,'port $1'],[/右(\d)/g,'stbd $1'],[/距離(\d)/g,'range $1'],[/約(\d)/g,'approx. $1'],[/第(\d)/g,'No. $1'],[/(\d)段め/g,'tier $1']];
function trUnits(s){for(const [a,b] of TR_U)s=s.replace(a,b);return s}
// 長い文を画面の幅に合わせて切るとき（もとは日本語の文字数で切っていた所）：英語は先に訳してから、文字数を n×2 で切る
function trCut(s,n){if(!I18.on||typeof s!=='string')return s.length>n?s.slice(0,n-1)+'…':s;const t=trT(s);return t.length>n*2?t.slice(0,n*2-1)+'…':t}
// 決まった文字数で行に分ける所：日本語は n 文字ずつ、英語は訳してから約 n×2 文字で語の切れ目で分ける
function trWrap(s,n){if(!I18.on)return s.match(new RegExp('.{1,'+n+'}','g'))||[''];const t=trT(s),L=[];let c='';for(const w of t.split(/\s+/)){if(c&&(c+' '+w).length>n*2){L.push(c);c=w}else c=c?c+' '+w:w}if(c)L.push(c);return L.length?L:['']}
// 訳した語どうしをつなぐとき、英字が続くならあいだに空白
function trJoin(o,t){return /[A-Za-z0-9)%]$/.test(o)&&/^[A-Za-z(]/.test(t)?o+' '+t:o+t}
function trFrag(s){if(!I18.frag)return s;return s.replace(I18.frag,(m,o,all)=>{let v=I18.fragMap.get(m);if(v===undefined)return m;
  const b=all[o-1],a=all[o+m.length];if(b&&/[A-Za-z0-9)%]/.test(b))v=' '+v;if(a&&/[A-Za-z0-9(]/.test(a))v=v+' ';return v})}
function trT(s){if(!I18.on||typeof s!=='string'||!I18_JP.test(s))return s;let r=I18.cache.get(s);if(r!==undefined)return r;
  // 「〜」「→」などで始まる文は、印を外す前に、文の全体で表を引く
  if(/^[\s「『→←・＋+−\-！!✓✗•★▶◀▲▼]|[」』▶◀→←▸\s]$/.test(s)){const w=trEarly(s.trim());if(w!==null){if(I18.cache.size>30000)I18.cache.clear();I18.cache.set(s,w);return w}}
  // 「〜」でかこんだ文（声の報告など）は、中の文を訳して "〜" にする
  {const q=/^「([^「」]*(?:「[^「」]*」[^「」]*)*)」$/.exec(s);if(q){const w=trOne(q[1],0);if(w!==null){r='"'+w+'"';I18.cache.set(s,r);return r}}}
  const m=/^([\s✓✗！!•・★▶◀▲▼→←＋+−\-「『]*)([\s\S]*?)([\s▶◀→←▸」』]*)$/.exec(s);r=m[1].replace(/！/g,'! ').replace(/・/g,'• ').replace(/[「『]/g,'"')+trCore(m[2],0)+m[3].replace(/[」』]/g,'"');
  if(I18_JPW.test(r))I18.miss.set(s,(I18.miss.get(s)||0)+1);
  if(I18.cache.size>30000)I18.cache.clear();I18.cache.set(s,r);return r}
// まだ訳していない文の一覧（確かめ用。コンソールで trMissing()）
function trMissing(){return [...I18.miss.keys()]}
if(I18.on){
  trLoad();
  document.documentElement.lang='en';document.documentElement.classList.add('en');
  {const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@400;500;600;700&display=swap';document.head.appendChild(l);
   const st=document.createElement('style');st.textContent=`html.en body,html.en button,html.en input,html.en select,html.en textarea,html.en #app *,html.en body *{font-family:"Barlow Semi Condensed","BIZ UDPGothic","BIZ UDPゴシック",sans-serif !important}
html.en #title .en{display:none}html.en #title h1{letter-spacing:.06em}
html.en #log.rpt .slip.hot:after{content:"URGENT"}html.en #log.rpt .slip .tx{word-break:normal;overflow-wrap:anywhere}`;document.head.appendChild(st)}
  // ---- キャンバス ----
  for(const C of [window.CanvasRenderingContext2D,window.OffscreenCanvasRenderingContext2D]){if(!C)continue;const P=C.prototype;
    const fd=Object.getOwnPropertyDescriptor(P,'font');
    if(fd&&fd.set)Object.defineProperty(P,'font',{get:fd.get,set(v){if(typeof v==='string'&&v.indexOf('BIZ UDPGothic')>=0&&v.indexOf('Barlow')<0)v=v.replace(/"BIZ UDPGothic"/,I18.font+',"BIZ UDPGothic"');fd.set.call(this,v)},configurable:true});
    const ft=P.fillText,st=P.strokeText,mt=P.measureText,W=new Map();
    // 英語がもとの日本語より広いとき、入れる幅（px）。広くなければ 0
    const fit=(c,ja,en)=>{const key=c.font+'\u0001'+ja;let w=W.get(key);if(w===undefined){const jw=mt.call(c,ja).width,ew=mt.call(c,en).width,fs=+((/(\d+(?:\.\d+)?)px/.exec(c.font)||[0,13])[1]);
      const lim=Math.max(jw*1.12,jw+fs*1.3);w=ew<=lim?0:Math.max(lim,ew*.66);if(W.size>20000)W.clear();W.set(key,w)}return w};
    P.fillText=function(t,x,y,mw){if(typeof t==='string'&&I18_JP.test(t)){const e=trT(t);if(e!==t){const w=fit(this,t,e);if(w)mw=mw===undefined?w:Math.min(mw,w);t=e}}return mw===undefined?ft.call(this,t,x,y):ft.call(this,t,x,y,mw)};
    P.strokeText=function(t,x,y,mw){if(typeof t==='string'&&I18_JP.test(t)){const e=trT(t);if(e!==t){const w=fit(this,t,e);if(w)mw=mw===undefined?w:Math.min(mw,w);t=e}}return mw===undefined?st.call(this,t,x,y):st.call(this,t,x,y,mw)};
    P.measureText=function(t){if(typeof t==='string'&&I18_JP.test(t)){const e=trT(t);if(e!==t){const m=mt.call(this,e),w=fit(this,t,e);if(!w)return m;const k=w/m.width;
      return {width:w,actualBoundingBoxLeft:m.actualBoundingBoxLeft*k,actualBoundingBoxRight:m.actualBoundingBoxRight*k,actualBoundingBoxAscent:m.actualBoundingBoxAscent,actualBoundingBoxDescent:m.actualBoundingBoxDescent,fontBoundingBoxAscent:m.fontBoundingBoxAscent,fontBoundingBoxDescent:m.fontBoundingBoxDescent}}}
      return mt.call(this,t)}}
  // ---- DOM ----
  const skip=n=>{const p=n.nodeType===3?n.parentNode:n;if(!p||p.nodeType!==1)return false;if(p.nodeName==='SCRIPT'||p.nodeName==='STYLE')return true;return !!(p.closest&&p.closest('[data-notr]'))};
  // 訳した文の前後の空白をのこし、キー（<kbd>）とつながるときは空白を入れる（「2を押す」→「Press 2 on …」の 2on のようにくっつかないように）
  const kbdSib=x=>x&&x.nodeType===1&&/^(KBD|B|STRONG|SPAN|I|EM)$/.test(x.nodeName);
  const trSp=(n,ja,en)=>{const a=/^\s*/.exec(ja)[0],z=/\s*$/.exec(ja)[0];let e=en.trim();
    let pre=a?' ':'',suf=z?' ':'';if(!pre&&kbdSib(n.previousSibling)&&/^[A-Za-z0-9("'(]/.test(e))pre=' ';if(!suf&&kbdSib(n.nextSibling)&&/[A-Za-z0-9,.:;)"']$/.test(e))suf=' ';return pre+e+suf};
  const trText=n=>{if(n.__en!==undefined&&n.data===n.__en)return;const ja=n.data;if(!I18_JP.test(ja)){n.__en=undefined;return}if(skip(n))return;let en=trT(ja);if(en!==ja)en=trSp(n,ja,en);
    if(en!==ja){n.__ja=ja;n.__en=en;n.data=en}else n.__en=undefined};
  const ATTR=['title','placeholder','aria-label'];
  const trAttr=(el,a)=>{const v=el.getAttribute(a);if(!v||!I18_JP.test(v))return;const e=trT(v);if(e!==v)el.setAttribute(a,e)};
  const trTree=r=>{if(r.nodeType===3){trText(r);return}if(r.nodeType!==1&&r.nodeType!==11)return;if(r.nodeType===1){if(skip(r))return;for(const a of ATTR)if(r.hasAttribute(a))trAttr(r,a)}
    const w=document.createTreeWalker(r,5);let n;while((n=w.nextNode())){if(n.nodeType===3)trText(n);else{if(n.nodeName==='SCRIPT'||n.nodeName==='STYLE')continue;for(const a of ATTR)if(n.hasAttribute(a))trAttr(n,a)}}};
  const mo=new MutationObserver(L=>{for(const m of L){if(m.type==='characterData')trText(m.target);else if(m.type==='attributes')trAttr(m.target,m.attributeName);else for(const n of m.addedNodes)trTree(n)}});
  const start=()=>{trTree(document.documentElement);mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR});document.title=trT(document.title)};
  if(document.documentElement)start();
  // コードが読む文字は、もとの日本語を返す（「文字がちがえば書きなおす」の書き方が毎こま書きなおさないように）
  const tc=Object.getOwnPropertyDescriptor(Node.prototype,'textContent');
  const ja=(n,br)=>{if(n.nodeType===3)return (n.__en!==undefined&&n.data===n.__en)?n.__ja:n.data;let s='';const w=document.createTreeWalker(n,br?5:4);let x;
    while((x=w.nextNode())){if(x.nodeType===3)s+=(x.__en!==undefined&&x.data===x.__en)?x.__ja:x.data;else if(br&&x.nodeName==='BR')s+='\n'}return s};
  Object.defineProperty(Node.prototype,'textContent',{get(){const t=this.nodeType;if(t===1||t===11||t===3)return ja(this,false);return tc.get.call(this)},set(v){tc.set.call(this,v)},configurable:true});
  const it=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'innerText');
  if(it)Object.defineProperty(HTMLElement.prototype,'innerText',{get(){const v=it.get.call(this);if(!/[A-Za-z]/.test(v))return v;return ja(this,true)},set(v){it.set.call(this,v)},configurable:true});
  for(const k of ['alert','confirm','prompt']){const f=window[k];if(f)window[k]=function(m,...a){return f.call(this,trT(String(m)),...a)}}
}
