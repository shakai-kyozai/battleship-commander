// ---- 戦闘の記録（勝率などをスプレッドシートへ送る。ゲームバランスの見直し用）----
// 送るのは1戦につき1行。だれの記録かは「この端末で作ったでたらめな番号」だけで見分ける（名前・メールアドレスは送らない）。
// マルチプレイでは、部屋を作った人の画面だけが送る（同じ戦闘が2行にならないように）。
// 送り先：GAS のウェブアプリから開いたときは google.script.run（gas/Code.gs の recBattle）。それ以外は DATA.rec.url があれば、そこへ送る。
// 表は rules_sim.js の DATA.rec（on＝送るか、url＝GAS のウェブアプリの URL、practice＝練習・演習も送るか）。
const REC={sent:new WeakSet(),last:null,log:[]};
function recCfg(){return (typeof DATA!=='undefined'&&DATA.rec)||{on:false}}
// この端末の番号（最初の1回だけ作って保存する。人の名前とはつながらない）
function recPid(){let p='';try{p=localStorage.getItem('bsc_pid')||''}catch(e){}
  if(!/^[0-9a-f]{12}$/.test(p)){p='';for(let i=0;i<12;i++)p+=Math.floor(Math.random()*16).toString(16);try{localStorage.setItem('bsc_pid',p)}catch(e){}}return p}
// 1戦の記録を作る（項目を足すときは、gas/Code.gs の REC_COLS にも同じ名前を足す）
function recBuild(S){const o=S.over||{},M=S.ms||{},net=typeof NET!=='undefined'&&NET.on,G=o.g||(typeof gradeOf==='function'?gradeOf(S):{score:0,mark:''});
  const humans=net?Object.keys(netRolesOf()):[typeof role!=='undefined'?role:''],crew=(S.crew||[]).length;
  const D=(S.SH&&S.SH.D)||{},CH=(S.chap&&typeof S.chap==='object'&&S.chap)||{},n=v=>Math.round(+v||0);
  return {v:1,pid:recPid(),mode:net?'multi':'solo',players:net?Object.keys(NET.mem||{}).length:1,roles:humans.filter(Boolean).sort().join(' '),
    mission:M.id||'',diff:(S.dk&&S.dk.k)||'normal',navy:S.nv||'',foe:CH.foe||S.fnv||'',chap:CH.no!=null?String(CH.no)+(CH.ev?' '+CH.ev:''):(typeof S.chap==='number'||typeof S.chap==='string'?String(S.chap):''),tide:S.tide==null?'':n(S.tide),
    cls:D.cls||'',win:o.win?1:0,end:o.win?'win':o.blow?'blow':o.sunk?'sunk':'fail',sec:n(S.t),score:n(G.score),mark:G.mark||'',
    crew,lost:n(S.lost),dead:(S.dead||[]).filter(d=>!d.role).length,kills:n(S.shipKills),allyKills:n(S.allyKills),planes:n(S.kills)-n(S.shipKills)-n(S.allyKills),
    shots:n(S.shots),hitsTaken:n(S.hits),dodge:n(S.stats&&S.stats.dodge),torpTaken:n(S.torpTaken),flood:typeof floodTotal==='function'?Math.round(floodTotal(S)*100)/100:0,
    crewK:S.crewK==null?'':Math.round(S.crewK*100),dmgK:S.dmg0==null?'':Math.round(S.dmg0*100)}}
function recSend(R){const C=recCfg();REC.last=R;REC.log.push(R);if(!C.on)return 'off';
  try{if(typeof google!=='undefined'&&google.script&&google.script.run){google.script.run.withFailureHandler(()=>{}).recBattle(R);return 'gas'}
    if(C.url){fetch(C.url,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(R),keepalive:true}).catch(()=>{});return 'url'}}catch(e){}
  return 'none'}
function recOver(){try{if(typeof S==='undefined'||!S||!S.over||!S.ms||REC.sent.has(S))return;const C=recCfg(),net=typeof NET!=='undefined'&&NET.on;
    if(S.ms.calm&&!C.practice)return;                       // 練習（敵が出ない海）は送らない
    if(net&&!NET.host)return;                                // マルチプレイは部屋を作った人だけ
    if(typeof NET_MOCK!=='undefined'&&NET_MOCK&&!C.mock)return;// 試験用の「まね」の通信は送らない
    REC.sent.add(S);REC.way=recSend(recBuild(S))}catch(e){}}
// 結果の画面が出たあと（ほかの部品が結果に書きたす分を待ってから）記録する
{const so=showOver;showOver=function(){so.apply(this,arguments);setTimeout(recOver,0)}}
