// ===== 通信の協力プレイ（段階5・先生 2026-12-14）=====
// 部屋を作った人（ホスト）の画面が計算の正（せい）。ほかの人も同じ計算を動かして先読みし、
// 操作（act.*・pcStep・pcGo・useItem）は全員に配る。ホストは2秒ごとに全体の状態（圧縮）を配り、ずれを直す。
// 士官の位置は、それぞれの画面が自分の士官の分を1秒10回配る。
// Firebase の設定（firebaseConfig）がまだないときは、同じブラウザのタブどうしだけでつながる「まね」で動く。
// 先生の Firebase（battleshipcommander、Realtime Database はシンガポール）。ページに書くための値で、秘密の鍵ではない。守りはデータベースのルールで行う
const NETCFG={apiKey:"AIzaSyD5DHnUbgvd4O0dEaxRowhxYeqiuA8VL8A",authDomain:"battleshipcommander-2ddfa.firebaseapp.com",
  databaseURL:"https://battleshipcommander-2ddfa-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"battleshipcommander-2ddfa",
  storageBucket:"battleshipcommander-2ddfa.firebasestorage.app",messagingSenderId:"139137393933",appId:"1:139137393933:web:a73ce4baf936d494d2bc44"};
// ?mock をつけて開くと、試験用の「まね」の通信（同じブラウザのタブどうし）
const NET_MOCK=/[?&]mock\b/.test(location.search);
const NETP={snap:3,pc:.1,fast:.1,fastShip:.2,evKeep:40,lerp:14};// fast＝水兵の変化を配る間隔、fastShip＝自分の船と敵の位置を配る間隔（先生「水兵の遅延なし」）// 状態を配る間隔（秒）・士官の位置を配る間隔・操作の記録を残す秒・ほかの士官をなめらかに動かす強さ
const NET={on:false,live:false,host:false,code:null,uid:null,name:'',my:null,meta:null,mem:{},roles:{},db:null,quiet:0,depth:0,
  snapT:0,pcT:0,evLog:[],evSet:new Set(),hostK:'',pcLast:'',pcIn:{},snapN:0,gotSnap:false,endOK:false,unsub:[],evSeen:0,rx:0,tx:0,mock:false,evKeys:[]};
// 士官の項目のうち、それぞれの画面が自分の分を持つもの（動き・向き・スタミナ）
const NET_MOVE=['c','d','path','stepT','lane','working','x','xd','vx','ph','tripped','st','running','tired'];
const NET_SKIP={SH:1,rng:1,log:1,bub:1};// 状態として配らないもの（船の形は同じ設計から作れる。記録とふきだしは各画面で出る）

// ---- 「まね」のデータベース（BroadcastChannel で同じブラウザのタブどうしをつなぐ。Firebase と同じ形の関数） ----
const MOCKDB={tree:{},ls:[],cs:[],disc:[],
  async init(){this.uid='m'+Math.random().toString(36).slice(2,10);this.bc=new BroadcastChannel('bsc-net-mock');
    this.bc.onmessage=e=>{const m=e.data;if(m.op==='hello'){this.bc.postMessage({op:'tree',to:m.from,tree:this.tree});return}
      if(m.op==='tree'){if(m.to===this.uid&&!this.got){this.got=1;this.tree=m.tree||{};this.fireAll()}return}this.apply(m,false)};
    this.bc.postMessage({op:'hello',from:this.uid});await new Promise(r=>setTimeout(r,250));
    addEventListener('pagehide',()=>{for(const p of this.disc)this.remove(p)});return this.uid},
  sp(p){return p.split('/').filter(Boolean)},
  getv(p){let o=this.tree;for(const k of this.sp(p)){if(o==null||typeof o!=='object')return null;o=o[k]}return o===undefined?null:o},
  kids(p){const v=this.getv(p);return v&&typeof v==='object'?Object.keys(v):[]},
  put(p,v){const ks=this.sp(p);v=v==null?null:JSON.parse(JSON.stringify(v));if(!ks.length){this.tree=v||{};return}let o=this.tree;
    for(const k of ks.slice(0,-1)){if(!o[k]||typeof o[k]!=='object')o[k]={};o=o[k]}if(v==null)delete o[ks[ks.length-1]];else o[ks[ks.length-1]]=v},
  apply(m,bc){const before=this.cs.map(c=>new Set(this.kids(c.p)));
    if(m.op==='set')this.put(m.p,m.v);else if(m.op==='remove')this.put(m.p,null);else if(m.op==='update')for(const k in m.v)this.put(m.p+'/'+k,m.v[k]);
    if(bc)this.bc.postMessage(m);const near=(a,b)=>a===b||a.startsWith(b+'/')||b.startsWith(a+'/');
    this.cs.forEach((c,i)=>{if(!c.live)return;for(const k of this.kids(c.p))if(!before[i].has(k))c.cb(k,this.getv(c.p+'/'+k))});
    for(const l of this.ls)if(l.live&&near(m.p,l.p))l.cb(this.getv(l.p))},
  fireAll(){for(const l of this.ls)if(l.live)l.cb(this.getv(l.p))},
  set(p,v){this.apply({op:'set',p,v},true);return Promise.resolve()},update(p,v){this.apply({op:'update',p,v},true);return Promise.resolve()},
  remove(p){this.apply({op:'remove',p},true);return Promise.resolve()},
  push(p,v){const k=Date.now().toString(36).padStart(9,'0')+(MOCKDB.n=(MOCKDB.n||0)+1).toString(36).padStart(4,'0')+this.uid.slice(1,4);this.set(p+'/'+k,v);return {key:k}},
  get(p){return Promise.resolve(this.getv(p))},
  on(p,cb){const l={p,cb,live:true};this.ls.push(l);setTimeout(()=>l.live&&cb(this.getv(p)),0);return()=>{l.live=false}},
  onChild(p,cb){const c={p,cb,live:true};this.cs.push(c);setTimeout(()=>{if(c.live)for(const k of this.kids(p))cb(k,this.getv(p+'/'+k))},0);return()=>{c.live=false}},
  onDisc(p){this.disc.push(p);return Promise.resolve()}};

// ---- つなぐ ----
async function netConnect(){if(NET.db)return NET.db;
  if(NETCFG&&!NET_MOCK&&typeof FBNET!=='undefined'){
    try{NET.uid=await Promise.race([FBNET.init(NETCFG),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),12000))]);
      await Promise.race([FBNET.get('rooms/0000/meta'),new Promise((_,rej)=>setTimeout(()=>rej(new Error('db timeout')),12000))])}
    catch(e){console.error('net',e);NET.db=null;throw new Error('サーバーにつながりませんでした。インターネットにつながっているか、学校のフィルターで止められていないかを確かめてください。')}
    NET.db=FBNET;NET.mock=false}
  else{NET.uid=await MOCKDB.init();NET.db=MOCKDB;NET.mock=true}
  return NET.db}
const netR=s=>'rooms/'+NET.code+(s?'/'+s:'');
function netName(){let n='';try{n=localStorage.getItem('bsc_name')||''}catch(e){}return n||('乗員'+(10+Math.floor(Math.random()*89)))}

// ---- 操作を配る：act の関数を包む。画面から直接呼ばれたときだけ送る（計算の中や自動の役からの呼び出しは送らない） ----
const NET_FN=['pcStep','pcGo','useItem'];
const NET_NORM={seal:a=>{if(a[1]===undefined)a[1]=!(S.seal&&S.seal[a[0]])},
  // 入/切や「いくつ足す」の操作は、送る前に結果の値を決めておく（ホストの状態でかけなおされても、行ったり来たりしない）
  lock:a=>{if(a[0]===undefined)a[0]=S.lock?false:(lockPick(S)||{id:null}).id},
  salvoAuto:a=>{if(a[0]===undefined)a[0]=!S.salvo},
  nudge:a=>{if(a[1]===undefined){const L=!!(S.lock&&S.lock.k===S.sel);a[1]=L?S.lock.off:(S.dirA!==undefined?S.dirA:n180(S.ship.hdg+dirRel(S)));a[2]=L}},
  nudgeRange:a=>{if(a[1]===undefined){const L=!!(S.lock&&S.lock.k===S.sel);a[1]=L?S.lock.rOff:S.range;a[2]=L}}};// 切りかえの操作は、送る前に入/切を決める
function netWrapFn(name,f){const w=function(S0,...a){if(NET.live&&!NET.quiet&&NET.depth===0&&S0===S&&S){if(NET_NORM[name])NET_NORM[name](a);netSend(name,a)}
    NET.depth++;try{return f.call(this,S0,...a)}finally{NET.depth--}};w._net=1;w._f=f;return w}
for(const k in act)if(typeof act[k]==='function'&&!act[k]._net)act[k]=netWrapFn(k,act[k]);
if(typeof pcStep==='function')pcStep=netWrapFn('pcStep',pcStep);
if(typeof pcGo==='function')pcGo=netWrapFn('pcGo',pcGo);
if(typeof useItem==='function')useItem=netWrapFn('useItem',useItem);
function netSend(k,a){while(a.length&&a[a.length-1]===undefined)a.pop();NET.tx++;
  const v={k,j:JSON.stringify(a),u:NET.uid,r:NET.my||''},ref=NET.db.push(netR('ev'),v);if(ref&&ref.key)netLog(ref.key,v)}
// 操作の記録：ほかの人の画面は、状態を受けとったら、ホストがまだ使っていない操作（番号がそれより新しいもの）をかけなおす
function netLog(k,v){if(NET.evSet.has(k))return false;NET.evSet.add(k);NET.evLog.push({k,v});if(NET.host&&k>NET.hostK)NET.hostK=k;return true}
function netApply(ev,own){if(!S||!ev||(!own&&ev.u===NET.uid))return;let a=[];try{a=JSON.parse(ev.j||'[]')}catch(e){return}
  const f=NET_FN.includes(ev.k)?window[ev.k]:act[ev.k];if(typeof f!=='function')return;NET.quiet++;NET.rx++;
  try{f(S,...a)}catch(e){console.warn('net apply',ev.k,e)}finally{NET.quiet--}}

// ---- 計算の中・自動の役・准士官の呼び出しは「送らない」 ----
{const st0=step;step=function(S0,dt){NET.quiet++;try{if(!NET.live||NET.host)return st0(S0,dt);
    const o=S0.over,r=st0(S0,dt);if(!o&&S0.over&&!NET.endOK)S0.over=null;return r}finally{NET.quiet--}}}
// ほかの人の画面では、勝ち負けはホストの知らせで決める（先読みの計算だけで終わらない）
if(typeof depTick==='function'){const d0=depTick;depTick=function(){NET.quiet++;try{return d0()}finally{NET.quiet--}}}
{const mb0=makeBots;makeBots=function(){const W=mb0();const q=f=>function(S0){NET.quiet++;try{return f(S0)}finally{NET.quiet--}};
  for(const r of ROLES){if(W[r])W[r]=q(W[r]);if(W.raw&&W.raw[r])W.raw[r]=q(W.raw[r])}return W}}

// ---- 状態（スナップショット） ----
async function netZip(s){const cs=new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'));const b=new Uint8Array(await new Response(cs).arrayBuffer());
  let t='';for(let i=0;i<b.length;i+=8192)t+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(t)}
async function netUnzip(z){const bin=atob(z),b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);
  const ds=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'));return await new Response(ds).text()}
function netSnapObj(){const o={};for(const k in S){if(NET_SKIP[k]||typeof S[k]==='function')continue;o[k]=S[k]}o.rngS=S.rng.s;return o}
const netRep=function(k,v){if(k==='g'&&v&&typeof v==='object'&&v.bar!==undefined&&v.rl!==undefined)return undefined;return v};
async function netSendSnap(){if(!S||!NET.live)return;const n=++NET.snapN;const js=JSON.stringify(netSnapObj(),netRep);const z=await netZip(js);
  NET.db.set(netR('snap'),{n,t:S.t,z,k:NET.hostK,over:S.over?1:0});NET.lastSnapB=z.length}
// 置きかえずに中身を合わせる（画面の側の目印や、物ごとの絵のキャッシュを保つため）
function netMerge(dst,src){if(src===null||typeof src!=='object')return src;if(dst===null||typeof dst!=='object'||Array.isArray(dst)!==Array.isArray(src))return src;
  if(Array.isArray(src)){for(let i=0;i<src.length;i++)dst[i]=netMerge(dst[i],src[i]);dst.length=src.length;return dst}
  for(const k in src)dst[k]=netMerge(dst[k],src[k]);
  for(const k in dst)if(!(k in src)&&typeof dst[k]!=='function'&&k[0]!=='_'&&k!=='g')delete dst[k];return dst}
async function netGotSnap(v){if(!v||!v.z||NET.host||!S)return;if(v.n<=NET.snapGot)return;NET.snapGot=v.n;NET.snapHT=v.t;let o;try{o=JSON.parse(await netUnzip(v.z))}catch(e){console.warn('snap',e);return}
  if(!S||NET.host)return;const wasOver=!!S.over;
  for(const k in o){if(k==='rngS'||k==='pc')continue;if(k==='over'&&o.over)NET.endOK=true;S[k]=netMerge(S[k],o[k])}
  if(o.over==null&&S.over&&!wasOver)S.over=null;
  if(S.rng&&o.rngS!=null)S.rng.s=o.rngS;
  const K=v.k||'';NET.evLog=NET.evLog.filter(e=>e.k>K);for(const e of NET.evLog)netApply(e.v,true);
  if(o.pc&&S.pc)for(const r in o.pc){const p=S.pc[r],q=o.pc[r];if(!p)continue;for(const k in q)if(!NET_MOVE.includes(k)&&k!=='phys'&&k!=='want'&&k!=='mv')p[k]=netMerge(p[k],q[k])}
  if(!NET.gotSnap){NET.gotSnap=true;paused=false;netToast('つながりました。'+ROLE_N[NET.my]+'の持ち場につきます。')}
  if(S.over&&!wasOver){NET.endOK=true;showOver()}}

// ---- 士官の位置 ----
function netPcOut(){const p=S&&S.pc&&S.pc[NET.my];if(!p)return;const o={};for(const k of NET_MOVE)if(p[k]!==undefined)o[k]=p[k];
  if(typeof o.x==='number')o.x=Math.round(o.x*1000)/1000;if(typeof o.vx==='number')o.vx=Math.round(o.vx*100)/100;
  const s=JSON.stringify(o);if(s===NET.pcLast)return;NET.pcLast=s;NET.db.set(netR('pc/'+NET.my),{j:s})}
function netPcIn(dt){if(!S||!S.pc)return;for(const r in NET.pcIn){if(r===NET.my)continue;const q=NET.pcIn[r],p=S.pc[r];if(!q||!p)continue;
  const tx=q.x,ox=p.x;for(const k in q)if(k!=='x')p[k]=q[k];
  if(typeof tx==='number'){if(typeof ox!=='number'||q.d!==p.d||Math.abs(tx-ox)>1.5||Math.floor(ox)!==q.c)p.x=tx;else p.x=ox+(tx-ox)*Math.min(1,dt*NETP.lerp)}
  p.mv=null}}

// ---- 毎こま（battleFrame の前後） ----
{const bf0=battleFrame;battleFrame=function(dt){if(NET.live&&S){netPcIn(dt);if(!NET.gotSnap&&!NET.host)paused=true}
  bf0(dt);
  if(NET.live&&S){NET.pcT+=dt;if(NET.pcT>=NETP.pc){NET.pcT=0;netPcOut()}
    if(NET.host){NET.fastT=(NET.fastT||0)+dt;if(NET.fastT>=NETP.fast){NET.fastT=0;netSendFast()}
      NET.snapT+=dt;if(NET.snapT>=NETP.snap||(S.over&&!NET.overSent)){NET.snapT=0;if(S.over){NET.overSent=true;NET.db.update(netR('meta'),{st:'over'})}netSendSnap()}
      NET.pruneT=(NET.pruneT||0)+dt;if(NET.pruneT>10){NET.pruneT=0;netPrune()}}}}}
// ---- 水兵の変化（1秒10回）：行き先・仕事・運んでいる物・生死などが変わった水兵だけを送る。船と敵は1秒5回 ----
const netCrewSig=m=>JSON.stringify([m.alive,m.task,m.carry,m.path.length?m.path[m.path.length-1]:null,m.div,m.dep,m.home,m.out]);
const netStrip=o=>{const r={};for(const k in o)if(k[0]!=='_')r[k]=o[k];return r};
function netSendFast(){if(!S||!S.crew)return;NET.crewSig=NET.crewSig||new Map();const c=[];
  for(const m of S.crew){const g=netCrewSig(m);if(NET.crewSig.get(m.id)!==g){NET.crewSig.set(m.id,g);c.push(netStrip(m))}}
  NET.shipT=(NET.shipT||0)+NETP.fast;const o={t:S.t};if(c.length)o.c=JSON.stringify(c);
  if(NET.shipT>=NETP.fastShip-1e-6){NET.shipT=0;o.s=JSON.stringify(netStrip(S.ship));o.e=JSON.stringify(S.enemies)}
  if(!o.c&&!o.s)return;const ref=NET.db.push(netR('fast'),o);if(ref&&ref.key){NET.fastKeys.push(ref.key);if(NET.fastKeys.length>60){const u={};for(const k of NET.fastKeys.splice(0,30))u[k]=null;NET.db.update(netR('fast'),u)}}}
function netGotFast(v){if(!v||NET.host||!S||!NET.gotSnap||v.t<NET.snapHT)return;
  try{if(v.c){const L=JSON.parse(v.c);if(!NET.crewById||NET.crewById.S!==S){NET.crewById=new Map(S.crew.map(m=>[m.id,m]));NET.crewById.S=S}
      for(const r of L){const m=NET.crewById.get(r.id);if(m)netMerge(m,r)}}
    if(v.s)netMerge(S.ship,JSON.parse(v.s));if(v.e)S.enemies=netMerge(S.enemies,JSON.parse(v.e))}catch(e){console.warn('fast',e)}}
function netPrune(){if(NET.evLog.length>400){NET.evLog=NET.evLog.slice(-200)}const cut=NET.evKeys.length-200;if(cut<=0)return;const old=NET.evKeys.splice(0,cut),u={};for(const k of old)u[k]=null;NET.db.update(netR('ev'),u)}

// ---- 部屋 ----
function netCode(){return String(1000+Math.floor(Math.random()*9000))}
async function netCreate(D,mid){await netConnect();NET.name=netName();
  for(let i=0;i<20;i++){const c=netCode();const m=await NET.db.get('rooms/'+c+'/meta');if(!m){NET.code=c;break}}
  NET.host=true;NET.on=true;NET.my=null;NET.D=JSON.stringify(D);NET.mid=mid;
  await NET.db.set(netR(),{meta:{host:NET.uid,st:'lobby',ts:Date.now(),mid,cls:D.cls,mine:SAIL?0:1,nm:SAIL||typeof shipNm!=='function'?'':shipNm(D)},mem:{[NET.uid]:{n:NET.name,r:'',av:typeof nlMyAvStr==='function'?nlMyAvStr():'',sk:typeof skMyStr==='function'?skMyStr():'',cb:typeof cbMyStr==='function'?cbMyStr():''}}});
  NET.db.onDisc(netR());netListen();netLobby()}
async function netJoin(code){await netConnect();NET.name=netName();code=String(code).replace(/\D/g,'');
  const m=await NET.db.get('rooms/'+code+'/meta');if(!m)return '部屋 '+code+' は見つかりません。番号を確かめてください。';
  if(m.st!=='lobby')return '部屋 '+code+' は、もう出航しています。';
  const mem=await NET.db.get('rooms/'+code+'/mem')||{};if(Object.keys(mem).length>=4)return '部屋 '+code+' は満員です（4人まで）。';
  NET.code=code;NET.host=false;NET.on=true;NET.my=null;await NET.db.set(netR('mem/'+NET.uid),{n:NET.name,r:'',av:typeof nlMyAvStr==='function'?nlMyAvStr():'',sk:typeof skMyStr==='function'?skMyStr():'',cb:typeof cbMyStr==='function'?cbMyStr():''});NET.db.onDisc(netR('mem/'+NET.uid));netListen();netLobby();return null}
function netListen(){netUnlisten();
  NET.unsub.push(NET.db.on(netR('meta'),m=>{const was=NET.meta;NET.meta=m;
    if(!m){if(NET.on&&!NET.host){netLeave(true);netToast('部屋を作った人が抜けたので、部屋はなくなりました。')}return}
    if(!NET.host&&m.st==='play'&&m.D&&m.t0!==NET.t0){NET.t0=m.t0;netStartClient()}
    if(!NET.host&&m.st==='lobby'&&NET.live){NET.live=false;if(scr==='battle')toDesign();netLobby()}
    netLobbyDraw()}));
  NET.unsub.push(NET.db.on(netR('mem'),m=>{NET.mem=m||{};netRolesFix();netSwapKick();netLobbyDraw()}));
  NET.unsub.push(NET.db.on(netR('sw'),v=>{NET.sw=v||{};netSwapKick();netLobbyDraw()}));
  NET.unsub.push(NET.db.on(netR('res/'+NET.uid),netSwapRes));
  if(NET.host)NET.unsub.push(NET.db.on(netR('ans'),v=>{NET.ans=v||{};netSwapKick()}))}
function netUnlisten(){for(const u of NET.unsub)try{u()}catch(e){}NET.unsub=[]}
// 役の持ち主（同じ役を2人がえらんだら、先に部屋にいた人）
function netRolesOf(){const R={};for(const [u,m] of Object.entries(NET.mem||{}))if(m&&m.r&&!R[m.r])R[m.r]=u;return R}
function netRolesFix(){NET.roles=netRolesOf();if(!NET.live||!S)return;for(const r of ROLES)auto[r]=r===NET.my?false:!NET.roles[r];
  for(const r in NET.pcIn)if(!NET.roles[r])delete NET.pcIn[r];if(typeof buildTabs==='function')buildTabs()}
async function netPick(r){if(!NET.on||NET.live||!ROLES.includes(r))return;const R=netRolesOf(),me=(NET.mem[NET.uid]||{}).r;
  if(R[r]&&R[r]!==NET.uid)return netSwapAsk(r);
  if((NET.sw||{})[NET.uid])await NET.db.remove(netR('sw/'+NET.uid));// 空いている役へ移るときは、出していた交換の依頼を取り消す
  await NET.db.update(netR('mem/'+NET.uid),{r,sk:typeof skMyStr==='function'?skMyStr():'',cb:typeof cbMyStr==='function'?cbMyStr():''})}
// ---- 役の交換（先生 2026-12-16）：ほかの人の役をおすと、その人に「交換しませんか」の依頼が出る ----
// 依頼は sw/<たのんだ人>＝{to:相手, r:自分の役, want:相手の役}（1人1つまで。新しく出すと前のは消える）。
// 答えは ans/<相手>/<たのんだ人>＝true（受ける）／false（断る）。役を入れかえるのは部屋を作った人の画面だけ（netSwapRun）で、
// そのときの役が依頼と同じかを確かめてから、2人の役・依頼・答えを1回の書きこみでまとめて直す。結果は res/<人> で知らせる。
const NETSW={t:20};// 依頼の時間（秒）
function netSwapAsk(r){const R=netRolesOf(),me=(NET.mem[NET.uid]||{}).r,to=R[r];if(!to||to===NET.uid)return;
  const cur=(NET.sw||{})[NET.uid];if(cur&&cur.to===to&&cur.want===r)return netSwapCancel();// もう一度おすと取り消し
  if(!me||R[me]!==NET.uid){netToast('先に、空いている役をえらんでください。交換をたのめるのは、自分の役があるときです。');return}
  NET.db.set(netR('sw/'+NET.uid),{to,r:me,want:r,ts:Date.now()});NET.db.onDisc(netR('sw/'+NET.uid));
  NET.swMine={to,want:r,t:performance.now()}}
function netSwapCancel(){NET.swMine=null;return NET.db.remove(netR('sw/'+NET.uid))}
function netSwapAnswer(f,ok){NET.swDone=NET.swDone||{};NET.swDone[f+'>'+((NET.sw||{})[f]||{}).ts]=1;
  NET.db.set(netR('ans/'+NET.uid+'/'+f),!!ok);NET.db.onDisc(netR('ans/'+NET.uid));netLobbyDraw()}
// 依頼が出てからの秒（相手の時計ではなく、この画面で初めて見た時から数える）
function netSwapAge(f,q){NET.swSeen=NET.swSeen||{};const k=f+'>'+q.to+'>'+q.want+'>'+q.ts;if(!NET.swSeen[k])NET.swSeen[k]=performance.now();return (performance.now()-NET.swSeen[k])/1000}
function netSwapKick(){if(NET.swQ)return;NET.swQ=setTimeout(()=>{NET.swQ=0;netSwapRun()},0)}
function netSwapRun(){if(!NET.on||!NET.host||NET.live||!NET.db)return;const sw=NET.sw||{},ans=NET.ans||{},mem=NET.mem||{},R=netRolesOf(),upd={},used=new Set();
  const nm=u=>((mem[u]||{}).n||'');
  for(const [f,q] of Object.entries(sw)){if(!q||!q.to)continue;const a=(ans[q.to]||{})[f];
    if(!mem[f]){upd['sw/'+f]=null;continue}// たのんだ人が部屋を出た
    if(!mem[q.to]||R[q.r]!==f||R[q.want]!==q.to){upd['sw/'+f]=null;upd['res/'+f]={k:'gone',n:nm(q.to)};continue}// どちらかの役が変わった
    if(a===true){if(used.has(f)||used.has(q.to))continue;used.add(f);used.add(q.to);// 1回の書きこみで、1人が2つの交換に入らない（のこりは次の回で確かめる）
      upd['mem/'+f+'/r']=q.want;upd['mem/'+q.to+'/r']=q.r;upd['sw/'+f]=null;
      upd['res/'+f]={k:'ok',n:nm(q.to),r:q.want};upd['res/'+q.to]={k:'ok',n:nm(f),r:q.r};
      if(sw[q.to])upd['sw/'+q.to]=null;// 相手が出していた依頼は、役が変わったので消す
    }else if(a===false){upd['sw/'+f]=null;upd['res/'+f]={k:'no',n:nm(q.to)}}
    else if(netSwapAge(f,q)>NETSW.t+1){upd['sw/'+f]=null;upd['res/'+f]={k:'time',n:nm(q.to)}}}
  for(const [t,x] of Object.entries(ans))for(const f in (x||{})){const q=sw[f];if(!q||q.to!==t||upd['sw/'+f]===null)upd['ans/'+t+'/'+f]=null}
  for(const k in upd)if(upd[k]===null&&k.startsWith('sw/')&&!sw[k.slice(3)])delete upd[k];
  if(Object.keys(upd).length)NET.db.update(netR(),upd)}
function netSwapRes(v){if(!v||!v.k)return;const n=String(v.n||'').replace(/[<>"&]/g,'');
  const msg={ok:`${n} さんと役を交換しました。あなたは「${ROLE_N[v.r]||''}」です。`,no:`${n} さんは交換を断りました。`,
    time:`${n} さんから返事がなかったので、交換の依頼は時間切れになりました。`,gone:`${n} さんかあなたの役が変わったので、交換の依頼は取り消されました。`}[v.k];
  if(v.k!=='ok')NET.swMine=null;if(msg)netToast(msg);NET.db.remove(netR('res/'+NET.uid))}
// 1秒ごと：残りの秒を書きなおす・部屋を作った人は時間切れを確かめる・たのんだ人の画面は部屋を作った人が答えないときに自分で消す
setInterval(()=>{if(!NET.on||NET.live||!NET.lobbyOn)return;const sw=NET.sw||{};if(!Object.keys(sw).length)return;
  netSwapRun();const q=sw[NET.uid];if(q&&netSwapAge(NET.uid,q)>NETSW.t+6){netSwapCancel();netToast('交換の依頼は時間切れになりました。')}netLobbyDraw()},1000);
async function netLeave(quiet){const was=NET.on;NET.live=false;netUnlisten();
  if(was&&NET.db&&NET.code){if(NET.host)await NET.db.remove(netR());else{await NET.db.remove(netR('mem/'+NET.uid));await NET.db.remove(netR('sw/'+NET.uid));await NET.db.remove(netR('ans/'+NET.uid))}}
  Object.assign(NET,{sw:{},ans:{},swMine:null,on:false,host:false,code:null,my:null,meta:null,mem:{},roles:{},gotSnap:false,endOK:false,overSent:false,pcIn:{},snapGot:0,evKeys:[]});
  const pb=$('pause'),rb=$('breset');if(pb)pb.style.display='';if(rb)rb.style.display='';
  if(!quiet||scr==='battle'){$('over').style.display='none';if(scr==='battle')toDesign();showMenu()}else showMenu()}

// ---- 出航 ----
function netGameListen(){NET.evKeys=[];NET.evLog=[];NET.evSet=new Set();NET.hostK='';
  NET.unsub.push(NET.db.onChild(netR('ev'),(k,v)=>{NET.evKeys.push(k);if(netLog(k,v)&&(NET.host||NET.gotSnap))netApply(v)}));
  NET.pcIn={};for(const r of ROLES)if(r!==NET.my)NET.unsub.push(NET.db.on(netR('pc/'+r),v=>{if(!v||!v.j){delete NET.pcIn[r];return}try{NET.pcIn[r]=JSON.parse(v.j)}catch(e){}}));// 役ごとに聞く（変わった役の分だけ受けとる）
  if(!NET.host){NET.unsub.push(NET.db.on(netR('snap'),netGotSnap));NET.unsub.push(NET.db.onChild(netR('fast'),(k,v)=>netGotFast(v)))}}
function netBeginLocal(D,mid){NET.my=(NET.mem[NET.uid]||{}).r;NET.roles=netRolesOf();$('title').style.display='none';
  SAIL=JSON.parse(D);goBattle(mid);role=NET.my;for(const r of ROLES)auto[r]=r===NET.my?false:!NET.roles[r];
  NET.live=true;NET.gotSnap=NET.host;NET.fastKeys=[];NET.crewSig=new Map();NET.snapHT=0;NET.crewById=null;NET.endOK=false;NET.overSent=false;NET.snapT=NETP.snap;NET.snapGot=0;
  const pb=$('pause'),rb=$('breset');if(pb)pb.style.display='none';if(rb)rb.style.display='none';
  if(NET.host&&S)for(const m of S.crew)NET.crewSig.set(m.id,netCrewSig(m));// 出航のときの水兵は状態で配るので、変化だけを送る
  buildTabs();buildPanel();netGameListen()}
async function netStart(){if(!NET.host)return;const R=netRolesOf();if(!R[(NET.mem[NET.uid]||{}).r]){netToast('先に自分の役をえらんでください。');return}
  await NET.db.remove(netR('ev'));await NET.db.remove(netR('pc'));await NET.db.remove(netR('snap'));await NET.db.remove(netR('fast'));
  await NET.db.update(netR(),{sw:null,ans:null,res:null});
  await NET.db.update(netR('meta'),{st:'play',D:NET.D,mid:NET.mid,t0:Date.now()});
  netBeginLocal(NET.D,NET.mid);netSendSnap()}
function netStartClient(){const m=NET.meta;if(!m||!m.D)return;if(!(NET.mem[NET.uid]||{}).r){netToast('役をえらばないまま出航したので、見学はできません。部屋にもどります。');return}
  NET.gotSnap=false;netBeginLocal(m.D,m.mid);paused=true}
async function netBackToLobby(){if(NET.host){await NET.db.update(netR('meta'),{st:'lobby',D:null});}NET.live=false;$('over').style.display='none';
  if(scr==='battle')toDesign();netLobby()}

// ---- 画面：メニュー「マルチプレイ」・ロビー ----
function netToast(s){if(typeof toast==='function'){try{toast(s);return}catch(e){}}let el=$('netToast');if(!el){el=document.createElement('div');el.id='netToast';
  el.style.cssText="position:fixed;left:50%;top:60px;transform:translateX(-50%);background:#10202e;color:#e8eef4;border:1px solid #f2c14e;padding:8px 16px;border-radius:8px;z-index:10000;font-family:'BIZ UDPGothic','BIZ UDPゴシック',sans-serif;font-size:15px";document.body.appendChild(el)}
  el.textContent=s;el.style.display='block';clearTimeout(el._t);el._t=setTimeout(()=>el.style.display='none',3500)}
const NET_HEAD=()=>`<h1>バトルシップコマンダー</h1><div class="en">BATTLESHIP COMMANDER</div>`;
function netMulti(){const t=$('title');let pick=yardPick(SAIL_PICK),err='';
  const ships=yardSailList();   // 持っている艦だけ（src/yard.js）
  const draw=()=>{t.innerHTML=NET_HEAD()+`<div class="sub2" style="max-width:860px">
    <div class="h3">マルチプレイ（2〜4人で1隻を動かす）</div>
    <div style="color:#c9d6e2;font-size:14px;margin-bottom:8px">船内で呼ばれる名前：<input id="netNm" maxlength="8" value="${netName().replace(/[<>"&]/g,'')}" style="font:inherit;width:9em;padding:3px 6px">　<small style="color:#8fa8bf">本名は入れないでください（8文字まで）</small></div>
    <div class="h3">部屋を作る（あなたの画面が計算します）</div>${sailShipsHTML(ships,pick)}
    <div class="opt" style="margin-top:6px"><button class="go" id="netMk"${sailCan(pick)?'':' disabled'}>目標をえらんで部屋を作る</button></div>
    <div class="h3" style="margin-top:14px">部屋に入る</div>
    <div class="opt"><input id="netCd" inputmode="numeric" maxlength="4" placeholder="4けたの番号" style="font:inherit;font-size:22px;width:8.5em;padding:4px 8px;letter-spacing:4px"><button class="go" id="netIn">入る</button></div>
    <div id="netErr" style="color:#ff8a80;min-height:20px;margin-top:6px">${err}</div>
    ${!NETCFG||NET_MOCK?'<div style="color:#8fa8bf;font-size:12px">いまは試験用の「まね」の通信です。同じブラウザで開いたタブどうしだけがつながります。</div>':''}
    <div class="opt" style="margin-top:10px"><button class="back" id="mnBack">もどる</button></div></div>`;
    const nm=()=>{const v=($('netNm').value||'').trim().slice(0,8);if(v)try{localStorage.setItem('bsc_name',v)}catch(e){}};
    sailShipsBind(t);
    t.querySelectorAll('[data-sh]').forEach(b=>b.onclick=()=>{nm();pick=b.dataset.sh;SAIL_PICK=pick;yardPickMark();draw()});
    $('mnBack').onclick=()=>MENU_GRP==='multi'?showMenu():showMenu('sail');   // メニューの「マルチプレイ」から来たときはメニューへ
    $('netMk').onclick=()=>{if(!sailCan(pick))return;nm();const D=pick==='mine'?DSG:yardSail(pick);SAIL=pick==='mine'?null:D;t.style.display='none';
      showMissions(mid=>{lastMission=mid;netCreate(JSON.parse(JSON.stringify(D)),mid).catch(e=>{console.error(e);NET.on=false;showMenu('multi');netToast(e.message||'部屋を作れませんでした。')})})};
    $('netIn').onclick=async()=>{nm();const c=$('netCd').value;if(!/^\d{4}$/.test(c)){err='4けたの番号を入れてください。';draw();return}
      $('netIn').disabled=true;try{const e=await netJoin(c);if(e){err=e;draw()}}catch(e){console.error(e);NET.on=false;err=e.message||'つながりませんでした。';draw()}}};
  draw();t.style.display='flex'}
// ロビーの交換の札：自分あての依頼（受ける・断る）と、自分が出している依頼（取り消す）
function netSwapBox(esc){const sw=NET.sw||{},mem=NET.mem||{},R=netRolesOf(),me=(mem[NET.uid]||{}).r,out=[];const left=(f,q)=>Math.max(0,Math.ceil(NETSW.t-netSwapAge(f,q)));
  const st='background:#1d2f40;border:2px solid #f2c14e;border-radius:8px;padding:8px 12px;margin-top:8px;color:#e8eef4;font-size:15px;display:flex;gap:10px;align-items:center;flex-wrap:wrap';
  for(const [f,q] of Object.entries(sw)){if(!q||q.to!==NET.uid||!mem[f]||R[q.r]!==f||R[q.want]!==NET.uid)continue;if((NET.swDone||{})[f+'>'+q.ts])continue;
    out.push(`<div style="${st}"><b style="color:#f2c14e">交換の依頼</b><span>${esc((mem[f]||{}).n)} さん（<span style="color:${ROLE_C[q.r]}">${ROLE_N[q.r]}</span>）が、役の交換をたのんでいます。受けると、あなたは「<span style="color:${ROLE_C[q.r]}">${ROLE_N[q.r]}</span>」、${esc((mem[f]||{}).n)} さんは「<span style="color:${ROLE_C[q.want]}">${ROLE_N[q.want]}</span>」になります。</span>
      <button class="go" data-swy="${f}" style="font-size:16px;padding:6px 22px;min-width:0">受ける</button><button class="back" data-swn="${f}" style="font-size:15px;padding:6px 16px">断る</button><small style="color:#8fa8bf">あと ${left(f,q)} 秒</small></div>`)}
  const q=sw[NET.uid];if(q&&mem[q.to])out.push(`<div style="${st};border-color:#8fa8bf"><span>${esc((mem[q.to]||{}).n)} さん（<span style="color:${ROLE_C[q.want]}">${ROLE_N[q.want]}</span>）に交換をたのんでいます。返事を待っています。</span>
      <button class="back" id="netSwC">取り消す</button><small style="color:#8fa8bf">あと ${left(NET.uid,q)} 秒</small></div>`);
  return out.join('')}
function netLobby(){const t=$('title');t.style.display='flex';$('over').style.display='none';NET.lobbyOn=true;netLobbyDraw()}
function netLobbyDraw(){const t=$('title');if(!NET.on||NET.live||!t||t.style.display==='none')return;const m=NET.meta||{},R=netRolesOf(),mem=NET.mem||{};
  const _mp=String(m.mid||'').split(':'),ms=DATA.missions&&DATA.missions[_mp[0]],_dk=(DATA.diff||[]).find(d=>d.k===_mp[1]),me=(mem[NET.uid]||{}).r;const esc=s=>String(s||'').replace(/[<>"&]/g,'');
  const myQ=(NET.sw||{})[NET.uid];
  t.innerHTML=NET_HEAD()+`<div class="sub2" style="max-width:900px">
   <div class="h3">部屋の番号</div><div style="font-size:44px;letter-spacing:10px;color:#f2c14e;font-weight:bold" id="netCode">${NET.code}</div>
   <div style="color:#c9d6e2;font-size:14px;margin:4px 0 10px">船：${m.cls?(m.nm&&typeof shipNmClean==='function'&&shipNmClean(m.nm)?'「'+esc(shipNmClean(m.nm))+'」（'+clsName(m.cls)+'）':clsName(m.cls)):'—'}${m.mine?'（設計した船）':''}　目標：${ms?ms.n+(_dk?'［'+_dk.n+'］':'')+'（'+ms.sub+'）':'—'}　${NET.host?'あなたが部屋を作りました。':''}</div>
   <div class="h3">役をえらぶ（だれもいない役はコンピューターが動かします。ほかの人の役をおすと、交換をたのめます）</div>
   <div class="opt">${ROLES.map((r,i)=>{const u=R[r],who=u?esc((mem[u]||{}).n)+(u===NET.uid?'（あなた）':''):'自動',ask=myQ&&myQ.want===r&&myQ.to===u,can=u&&u!==NET.uid&&me&&R[me]===NET.uid;
     const sub=ask?'交換をたのんでいます（おすと取り消し）':can?'おすと交換をたのめます':'';
     return `<button class="op${u===NET.uid?' on':''}" data-nr="${r}"${u&&u!==NET.uid&&!can?' disabled':''} style="min-width:170px${ask?';border-color:#f2c14e;box-shadow:0 0 0 2px #f2c14e inset':''}"><span style="color:${ROLE_C[r]}">${i+1} ${ROLE_N[r]}</span><small>${who}</small>${sub?`<small style="color:#f2c14e">${sub}</small>`:''}</button>`}).join('')}</div>
   ${netSwapBox(esc)}
   <div style="color:#c9d6e2;font-size:14px;margin-top:8px">部屋にいる人（${Object.keys(mem).length}/4）：${Object.entries(mem).map(([u,x])=>esc(x&&x.n)+(u===m.host?'（部屋）':'')).join('、')}</div>
   <div class="opt" style="margin-top:12px"><button class="back" id="netOut">部屋を出る</button>${NET.host?`<button class="go" id="netGo"${me?'':' disabled'}>出航する</button>`:`<span style="color:#8fa8bf;align-self:center">部屋を作った人が「出航する」を押すと始まります。</span>`}</div></div>`;
  t.querySelectorAll('[data-nr]').forEach(b=>b.onclick=()=>netPick(b.dataset.nr));
  t.querySelectorAll('[data-swy]').forEach(b=>b.onclick=()=>netSwapAnswer(b.dataset.swy,true));
  t.querySelectorAll('[data-swn]').forEach(b=>b.onclick=()=>netSwapAnswer(b.dataset.swn,false));
  if($('netSwC'))$('netSwC').onclick=()=>netSwapCancel();
  $('netOut').onclick=()=>netLeave();if($('netGo'))$('netGo').onclick=()=>netStart()}
{const sm0=showMenu;showMenu=function(pg){if(pg==='multi')return netMulti();const r=sm0(pg);
  if(pg==='sail'){const t=$('title');const fix=()=>{const b=$('mnMulti')||[...t.querySelectorAll('button.op')].find(b=>b.textContent.startsWith('マルチプレイ'));
      if(b&&b.disabled){b.disabled=false;b.onclick=()=>netMulti()}};
    fix();if(!t._netObs){t._netObs=new MutationObserver(fix);t._netObs.observe(t,{childList:true})}}return r}}
// 役の札：だれが動かしているか。マルチプレイ中は役の切りかえ・自動の切りかえ・一時停止はできない
{const bt0=buildTabs;buildTabs=function(){bt0();if(!NET.live)return;const mem=NET.mem||{};
  document.querySelectorAll('#tabs [data-r]').forEach(b=>{const r=b.dataset.r,u=NET.roles[r];b.title=u?((mem[u]||{}).n||'')+(u===NET.uid?'（あなた）':''):'自動';b.style.opacity=r===NET.my?'1':'.6'});
  document.querySelectorAll('#tabs input[data-a]').forEach(c=>{c.disabled=true})}}
document.addEventListener('keydown',e=>{if(!NET.live||scr!=='battle')return;const c=e.code||'';if(/^Digit[1-4]$/.test(c)){e.stopImmediatePropagation();e.preventDefault()}},true);
{const tb=$('tabs');if(tb){tb.addEventListener('click',e=>{if(NET.live&&e.target.closest&&e.target.closest('[data-r]')){e.stopImmediatePropagation();e.preventDefault();netToast('マルチプレイでは、役を切りかえられません。')}},true);
  tb.addEventListener('change',e=>{if(NET.live){e.stopImmediatePropagation();buildTabs()}},true)}}
// 結果の画面：マルチプレイでは「部屋にもどる」「部屋を出る」
{const so0=showOver;showOver=function(){so0();if(!NET.on)return;const o=$('overIn');if(!o)return;const row=[...o.querySelectorAll('div')].reverse().find(d=>d.querySelector('button[onclick^="reset"]'));
  if(row)row.innerHTML=`<button class="b go" id="netBack">${NET.host?'部屋にもどる（もう一度出航できます）':'部屋にもどる'}</button> <button class="b" id="netQuit">部屋を出てメニューへ</button>`;
  if($('netBack'))$('netBack').onclick=()=>netBackToLobby();if($('netQuit'))$('netQuit').onclick=()=>netLeave()}}
// 部屋を作った人が抜けたとき：ほかの人の画面は止まる（meta が消える → netLeave）
addEventListener('pagehide',()=>{if(NET.on&&NET.db&&NET.code&&!NET.mock){try{NET.host?NET.db.remove(netR()):NET.db.remove(netR('mem/'+NET.uid))}catch(e){}}});
// マルチ：ほかの人が動かす士官の頭の上に、その人の名前を小さな役の色の札で出す（自分の士官には出さない）
function netNameTags(o){if(!NET.live||!S||!S.pc||!NET.roles)return;const k=o.cs,h=Math.max(10,k*.4),s=h/1.45,fs=Math.round(Math.max(9,Math.min(12,h*.3)));
  g.save();g.font='bold '+fs+'px '+FONT;g.textAlign='center';g.textBaseline='middle';
  for(const r of ROLES){const u=NET.roles[r];if(!u||u===NET.uid)continue;const p=S.pc[r];if(!p||!p.alive)continue;
    const n=String(((NET.mem||{})[u]||{}).n||'').slice(0,8);if(!n)continue;
    let [x,y]=pcXY(o,p);if(swimAt(S,p.c,p.d)&&roomAt(S,p.c,p.d)){const rr=S.SH.byId[roomAt(S,p.c,p.d)];y=Math.max(o.y+rr.d*k+h*.55,o.y+wSurf(S,rr)*k)+h*.5}
    if(p._fx)x+=p._fx*k;const ty=y-h*1.05-s*.55-(p.hp<100?4:0)-fs*.75,w=g.measureText(n).width+fs*.8,hh=fs+4;
    g.globalAlpha=.88;g.fillStyle=PCCOL[r];g.beginPath();g.roundRect(x-w/2,ty-hh/2,w,hh,hh/2);g.fill();
    g.globalAlpha=1;g.lineWidth=1;g.strokeStyle='rgba(0,0,0,.55)';g.stroke();g.fillStyle='#10161c';g.fillText(n,x,ty+.5)}
  g.restore()}
{const dof0=drawOfficers;drawOfficers=function(o){const v=dof0.apply(this,arguments);try{netNameTags(o)}catch(e){}return v}}
