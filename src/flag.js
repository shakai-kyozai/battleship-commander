// 旗艦の乗り換え：自分の艦が沈んだとき、生きのこった味方の艦に司令官が移って戦いを続ける（ひとりで遊ぶときだけ）。
// 見た目と操作だけ。計算は rules_sim.js の flagCan・flagMove、数は DATA.flagMove。移る艦は、その艦種で自分が持っている艦の設計（なければひな型）。
const FLAGUI={open:false};
function flagDesign(cls){ // 艦種（dd・cr・bb）→ 自分が設計した艦（出撃できる形のもの）。なければひな型
  try{const f=fameLoad(),own=Object.keys(DES.classes).filter(k=>DES.classes[k].kind===cls&&yardOwn(k));
    for(const k of [...own].reverse()){const d=f.dsg&&f.dsg[k];if(d){try{const D=JSON.parse(JSON.stringify(d));if(analyze(D).ready){if(typeof modOf==='function')D.mod=modOf(k);return{D,mine:true,k}}}catch(e){}}}
    if(own.length){const D=yardFresh(own[0],yardLv(own[0]));if(typeof modOf==='function')D.mod=modOf(own[0]);return{D,mine:false,k:own[0]}}}catch(e){}
  return{D:fresh(tplLive(cls)),mine:false,k:tplLive(cls)}}
function flagShow(){FLAGUI.open=true;let el=document.getElementById('flagBox');if(!el){el=document.createElement('div');el.id='flagBox';el.style.cssText='position:absolute;inset:0;z-index:60;background:rgba(4,10,18,.78);display:flex;align-items:center;justify-content:center;font-family:"BIZ UDPGothic",sans-serif';document.getElementById('app').appendChild(el)}
  const L=S.allies.map((a,i)=>({a,i})).filter(o=>!o.a.dead);
  el.innerHTML='<div style="width:640px;background:#0f1c2b;border:2px solid #c9a24a;border-radius:8px;padding:22px 26px;color:#e8eef5"><div style="font-size:24px;font-weight:700;color:#ffd97a">旗艦が沈みました</div><div style="font-size:15px;line-height:1.7;margin:8px 0 14px">司令官は海から助け上げられました。味方の艦に移って、戦いを続けることができます（1つの戦いで'+DATA.flagMove.max+'回まで）。移った戦いは、もらえる名声が'+Math.round(DATA.flagMove.fame*100)+'%になります。</div>'+
    L.map(o=>{const d=flagDesign(o.a.cls),hp=Math.round(o.a.hp/o.a.hp0*100);return'<button class="b" data-fm="'+o.i+'" style="display:block;width:100%;text-align:left;font-size:16px;padding:10px 14px;margin:6px 0">'+DATA.ally.n[o.a.cls]+'に移る　<span style="color:'+(hp<40?'#ff9a8a':'#bfe0ff')+'">耐久 '+hp+'%</span>　<span style="font-size:13px;color:#aab7c4">'+(d.mine?'あなたが設計した艦':'ひな型の艦')+'</span></button>'}).join('')+
    (S.sink&&!S.sink.fin&&typeof sinkWatchGo==='function'?'<button class="b" id="flagWatch" style="display:block;width:100%;font-size:15px;padding:8px 14px;margin-top:12px;opacity:.85">船の最期を見届ける</button>':'')+'<button class="b" id="flagEnd" style="display:block;width:100%;font-size:15px;padding:8px 14px;margin-top:12px;opacity:.85">移らずに、ここで戦いを終える</button></div>';
  el.style.display='flex';
  el.querySelectorAll('[data-fm]').forEach(b=>b.onclick=()=>flagGo(+b.dataset.fm));{const w=document.getElementById('flagWatch');if(w)w.onclick=()=>sinkWatchGo()}document.getElementById('flagEnd').onclick=()=>{flagHide();S.over.noFlag=true;showOver()}}
function flagHide(){FLAGUI.open=false;const el=document.getElementById('flagBox');if(el)el.style.display='none'}
function flagGo(i){const a=S.allies[i];if(!a||a.dead)return;const d=flagDesign(a.cls),hum=S.hum,N=flagMove(S,JSON.parse(JSON.stringify(d.D)),i,Math.floor(Math.random()*1e9),lastMission);if(!N)return;
  flagHide();S=N;if(hum)S.hum=hum;lastDesign=JSON.parse(JSON.stringify(d.D));bots=makeBots();BVIEW.clear();bFocus(ENG_BOX,S.SH.rooms.filter(r=>r.t==="engine"||r.t==="tank"||r.t==="pump").map(r=>r.id));
  selRoom=null;/* 整備：はじめはどの区画もえらばない（先生 2026-12-19） */document.getElementById('over').style.display='none';paused=false;FXS.P=[];HV.trail=[];RM.open=false;buildTabs();buildPanel()}
{const so=showOver;showOver=function(){if(S&&S.over&&!S.over.noFlag&&!FLAGUI.open&&!(typeof NET!=='undefined'&&NET.on)&&flagCan(S)){flagShow();return}if(FLAGUI.open)return;so.apply(this,arguments)}}
