// ===== 水兵・士官の動きを、なめらかで生きた感じに（先生 2026-12-17） =====
// 先生「止まって同じ動作をくり返しているだけに見える」「もっと滑らかに」→ 見た目の層だけ（計算は変えない）。
//  ① 仕事の流れ（CREWMO.rooms の部屋だけ。機関室から全部の持ち場の部屋へ広げた）：働く→歩いて別の所へ→別の仕事→ひと息（汗をふく・のび・見回す・話す・しゃがんで点検・水を飲む）。
//     人ごとに時刻をずらした決まった予定（moPlan）なので、通信の協力プレイでも同じ動きになる。忙しいとき（全速・火災・損傷）はひと息をやめて働く。
//  ② 全体図でも関節の体でかく（CREWMO.rooms の部屋、1マス CREWMO.far px 以上。軽い画質 QL.lite のときは今までの焼いた絵）。
//  ③ 動きのつなぎ（CREWMO.blend 秒でまぜる。ふり向くときは一度正面を通る）・人ごとのくせ（速さ・重心のゆれ・息）。近くの図の全員に効く。
//  ④ 歩き方・立っているときの重心のゆれは Mixamo の動き（data/MOCAP.js、tools/mocap_conv.js）。士官（プレイヤー）にも当てる（pcMoDraw）。
//  手で作るひと息の動きは、2頭身の体で遠くからでもわかるよう、大きくはっきりさせる（Mixamo の手の動きは小さくて読みとれなかった）。
// rooms：仕事の流れを入れる部屋の型と、働く仕事の一覧（[] はその人の持ち場の仕事だけ）。still：持ち場をはなれない部屋（歩いて別の所へ行かない）。
//   先生 2026-12-17「2D兵士の動きの改善」→ 機関室のほか、砲塔・艦橋・対空砲座・ポンプ室・発電機室・工作室・魚雷・揚弾機・弾薬庫・燃料タンク・医務室にも広げた
const CREWMO={rooms:{engine:['valve','gauge','oil','stoke'],turret:[],bridge:[],aa:[],pump:['pump','gauge'],gen:['pump','gauge'],shop:['kit'],torp:['torp','kit'],
    hoist:[],mag:[],tank:['gauge','oil'],sickbay:['tend']},
  still:{turret:1,bridge:1,aa:1,hoist:1},far:24,blend:.35,
  work:[6,14],idleK:.55,move:[.18,.32],off:.28,walkSp:1.0,
  idle:{wipe:2.6,stretch:2.8,lookA:3.2,talk:3.6,crouch:3.2,drink:2.6}};
const moH=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const moEase=u=>u<.5?2*u*u:1-2*(1-u)*(1-u);
// ----- Mixamo の動きの表を引く（こまの間はまぜる） -----
function mcSt(name,tt){const C=typeof MOCAP!=='undefined'&&MOCAP[name];if(!C)return null;const n=C.fr.length,p=((tt*C.fps)%n+n)%n,i=Math.floor(p),u=p-i,A=C.fr[i],B=C.fr[(i+1)%n];
  const v=A.map((a,j)=>a+(B[j]-a)*u);return{crouch:v[0],lean:v[1],hN:[v[2],v[3]],hF:[v[4],v[5]],fN:[v[6],v[7]],fF:[v[8],v[9]],headX:v[10]}}
// 歩き・走りの1周で進むマス（足の前後のはば×2 ÷ 1マス＝体の高さ120÷0.4）
const MCSPD={};function mcSpeed(name){if(MCSPD[name]!=null)return MCSPD[name];const C=typeof MOCAP!=='undefined'&&MOCAP[name];if(!C)return MCSPD[name]=1;
  let a=1e9,b=-1e9;for(const f of C.fr){a=Math.min(a,f[6]);b=Math.max(b,f[6])}const dur=C.fr.length/C.fps;return MCSPD[name]=Math.max(.2,2*(b-a)/300/dur)}
// ----- ① 仕事の流れ：人ごとの決まった予定（8つの区切りをくり返す） -----
const MOPLAN=new Map();
function moPlan(m,acts){const key=m.id+'|'+acts.join(',');let P=MOPLAN.get(key);if(P)return P;const segs=[],IL=Object.keys(CREWMO.idle);let off=0,T=0,last=acts[0];
  for(let i=0;i<8;i++){const r=moH(m.id*31+i*7.3),r2=moH(m.id*13+i*3.1);let s;
    if(i%2===0){last=r2<.35?acts[0]:acts[Math.floor(r*acts.length)%acts.length];s={k:'work',dur:CREWMO.work[0]+r2*(CREWMO.work[1]-CREWMO.work[0]),a:last}}
    else if(r<CREWMO.idleK){const a=IL[Math.floor(r2*IL.length)%IL.length];s={k:'idle',dur:CREWMO.idle[a],a,w:last}}
    else{const d=CREWMO.move[0]+r2*(CREWMO.move[1]-CREWMO.move[0]),sg=off>.05?-1:off<-.05?1:(r2<.5?-1:1),to=Math.max(-CREWMO.off,Math.min(CREWMO.off,off+sg*d));
      s={k:'move',dur:Math.max(.9,Math.abs(to-off)*300/120/.55),from:off,to,a:last};off=to}
    s.off=off;s.t0=T;T+=s.dur;segs.push(s)}
  P={segs,T,ph:moH(m.id*1.37)*T};MOPLAN.set(key,P);if(MOPLAN.size>800)MOPLAN.clear();return P}
// 忙しい：全速・この部屋の火災・損傷・浸水
// 忙しい：この部屋の火災・損傷・浸水と、部屋の型ごとの仕事のさかり（機関は全速、砲塔・揚弾機・弾薬庫は撃っている・弾を運んでいる、対空は撃っている、ポンプは浸水、医務室は手当て）
function moBusy(rid){const R=S.rooms[rid];if(!R)return false;if(R.fire>0||R.hp<100||(R.water||0)>5)return true;const t=S.SH.byId[rid]&&S.SH.byId[rid].t;
  try{if(t==='engine')return Math.abs(power(S).th)>.85;
    if(t==='turret'||t==='hoist'||t==='mag'){const T=S.tur&&(S.tur[rid]||S.tur[S.SH.turrets[0]]);return !!(T&&(T.reload>0||S.t-(T.fT||-9)<5||T.stock<DATA.ammo.max))}
    if(t==='aa')return S.aaFire!==undefined&&S.t-S.aaFire<3;
    if(t==='pump'||t==='gen')return S.SH.rooms.some(r=>S.rooms[r.id].water>0);
    if(t==='sickbay')return !!(S.hurt&&S.hurt.some(h=>h.bay===rid))}catch(e){}return false}
function moFlow(m,a,rid){const R=S.SH.byId[rid];if(!R||!CREWMO.rooms[R.t]||!roomOk(S,rid))return null;const acts=CREWMO.rooms[R.t].slice();if(!acts.includes(a))acts.unshift(a);else{acts.splice(acts.indexOf(a),1);acts.unshift(a)}
  const P=moPlan(m,acts),tt=((S.t+P.ph)%P.T+P.T)%P.T;let s=P.segs[0];for(const q of P.segs)if(tt>=q.t0)s=q;const u=Math.min(1,(tt-s.t0)/s.dur);
  if(s.k==='move'&&CREWMO.still[R.t])return{k:'work',a,dx:0};
  if(s.k==='move'){const e=moEase(u);return{k:'move',a:'mo_walk',dx:s.from+(s.to-s.from)*e,dir:s.to>s.from?1:-1,sp:Math.abs(s.to-s.from)/s.dur,u}}
  if(s.k==='idle'&&!moBusy(rid))return{k:'idle',a:'mo_'+s.a,dx:s.off,u,dur:s.dur};
  return{k:'work',a:s.k==='idle'?s.w:s.a,dx:s.off}}
// 遠くの図（焼いた絵）のときの姿勢
const MO_SPRITE={mo_walk:()=>['w1','wm','w2','wn'][Math.floor(S.t*8)%4],mo_wipe:()=>'tel',mo_stretch:()=>'up',mo_lookA:()=>'bino',mo_talk:()=>Math.floor(S.t*2)%2?'tel':'st',mo_crouch:()=>'k1',mo_drink:()=>'tel'};
{const _wa=workAct;workAct=function(m,a,rid,o){const f=moFlow(m,a,rid);if(!f)return _wa(m,a,rid,o);
  if(f.k!=='work'){MOST(m).fl=f;return{a:f.a,pose:MO_SPRITE[f.a]?MO_SPRITE[f.a]():'st',dx:f.dx}}
  const w=_wa(m,f.a,rid,o);if(w){w.dx=(w.dx||0)+f.dx;if(w.a!=='fix')w.a=f.a}return w}}
Object.assign(RG_ACT,{mo_walk:'mo_walk',mo_wipe:'mo_wipe',mo_stretch:'mo_stretch',mo_lookA:'mo_lookA',mo_talk:'mo_talk',mo_crouch:'mo_crouch',mo_drink:'mo_drink',gauge:'gauge',oil:'oil'});
// 人ごとの見た目の状態（つなぎ・今の流れ）。S の中に入れない（通信で送らない）
const MOSTM=new WeakMap();function MOST(m){let s=MOSTM.get(m);if(!s){s={};MOSTM.set(m,s)}return s}
const moU=(m,dur)=>{const f=MOST(m).fl;return f&&f.u!=null?f.u:((S.t/dur)%1)};
const moFace=m=>(m.id%2?1:-1);
// ----- ひと息の動き（大きく・はっきり）。座標は rgDraw と同じ（足もと 0、肩 −50、頭の中心 −79、腕の長さ約20） -----
Object.assign(RGM,{
  mo_walk(t,m){const f=MOST(m).fl||{},st=mcSt('Walking',t*Math.max(.55,Math.min(1.4,(f.sp||.15)/mcSpeed('Walking'))))||{hN:[8,-34],hF:[-6,-34]};st.f=f.dir||1;return st},
  // 汗をふく：腕を高く上げて帽子のふちをぬぐい、手をふって汗を切る
  mo_wipe(t,m){const u=moU(m,2.6),up=rgKey([[0,0],[.18,1],[.7,1],[.82,.3],[1,0]],u),sw=u>.2&&u<.7?Math.sin((u-.2)*28):0;
    return{f:moFace(m),lean:-.06*up,headY:3*up,headX:1.5*up,hN:u<.82?[lerp(8,14+sw*7,up),lerp(-34,-92,up)]:[lerp(26,8,(u-.82)/.18),lerp(-30,-34,(u-.82)/.18)],hF:[-4,-26],tilt:-.05*up}},
  // のび：両手を大きく左右へ広げ、胸をはってうしろへそる（腕が短い体なので、上ではなく横へ広げる）
  mo_stretch(t,m){const u=moU(m,2.8),k=rgKey([[0,0],[.3,1],[.65,1],[1,0]],u),bk=Math.sin(Math.min(1,Math.max(0,(u-.3)/.35))*Math.PI);
    return{f:moFace(m),lean:-.2*k-.1*bk,crouch:-.08*k,headY:-3*k,hN:[lerp(8,27,k),lerp(-34,-62-4*bk,k)],hF:[lerp(-6,-26,k),lerp(-34,-62-4*bk,k)],fN:[7,0],fF:[-7,0]}},
  // 見回す：手を帽子のふちにかざして遠くを見る。途中でふり向く
  mo_lookA(t,m){const u=moU(m,3.2),f0=moFace(m),f=u<.5?f0:-f0,k=rgKey([[0,0],[.15,1],[.85,1],[1,0]],u);
    return{f,lean:-.04*k,headX:Math.sin(u*12.6)*2*k,hN:[lerp(8,20,k),lerp(-34,-72,k)],hF:[-6,-28],tilt:Math.sin(u*6.28)*.04}},
  // 話す：となりの人を向いて、大きな身ぶり・うなずき
  mo_talk(t,m){const u=moU(m,3.6),g1=Math.sin(u*6.28*3+m.id),g2=Math.sin(u*6.28*2+m.id*2),k=rgKey([[0,0],[.1,1],[.9,1],[1,0]],u);
    return{f:moFace(m),lean:.05+.05*g2*k,headY:Math.max(0,g2)*2.5*k,hN:[lerp(8,20+g1*7,k),lerp(-34,-52+g2*10,k)],hF:[lerp(-6,4,k),lerp(-34,-40,k)],shout:g1>.75}},
  // しゃがんで機械の下をのぞき、指さす
  mo_crouch(t,m){const u=moU(m,3.2),k=rgKey([[0,0],[.22,1],[.8,1],[1,0]],u),pt=u>.35&&u<.75;
    return{f:moFace(m),lean:.28*k,crouch:.85*k,headX:2*k,hN:pt?[lerp(8,30,k),lerp(-34,-22,k)]:[lerp(8,18,k),lerp(-34,-18,k)],hF:[lerp(-6,14,k),lerp(-34,-14,k)],fN:[lerp(7,14,k),0],fF:[lerp(-7,-6,k),0]}},
  // 水筒から水を飲む：上を向いて水筒をかたむける
  mo_drink(t,m){const u=moU(m,2.6),k=rgKey([[0,0],[.2,1],[.75,1],[1,0]],u),H=[lerp(10,12,k),lerp(-30,-76,k)];
    return{f:moFace(m),lean:-.16*k,headY:-3*k,hN:H,hF:[-4,-26],prop:G=>{G.save();G.translate(H[0]+2,H[1]-2);G.rotate(-.4-1.4*k);G.fillStyle='#6b6a3c';G.strokeStyle=RGINK;G.lineWidth=1.4;G.beginPath();G.roundRect(-4,-9,8,14,3);G.fill();G.stroke();G.fillStyle='#3b3a22';G.fillRect(-2,-12,4,3);G.restore()}}}});
// ----- ② 全体図でも関節の体（流れのある部屋だけ・軽い画質ではしない） -----
{const _rt=rgTry;rgTry=function(q,o,rid,h,cost,col){const R=S.SH.byId[rid];
  if(R&&CREWMO.rooms[R.t]&&o.cs<RIG.k&&o.cs>=CREWMO.far&&!(typeof QL!=='undefined'&&QL.lite)){const k0=RIG.k;RIG.k=CREWMO.far;try{return _rt(q,o,rid,h,cost,col)}finally{RIG.k=k0}}
  return _rt(q,o,rid,h,cost,col)}}
// ----- ③ つなぎ・人ごとのくせ（RGM のすべての動きを包む） -----
const MO_NUM=['crouch','lean','tilt','headX','headY'],MO_PT={hN:[8,-34],hF:[-6,-34],fN:[7,0],fF:[-7,0]};
function moSnap(st){const o={};for(const k of MO_NUM)o[k]=st[k]||0;for(const k in MO_PT)o[k]=(st[k]||MO_PT[k]).slice();return o}
function moMix(A,B,u){const o=Object.assign({},B);for(const k of MO_NUM)o[k]=A[k]+((B[k]||0)-A[k])*u;for(const k in MO_PT){const b=B[k]||MO_PT[k];o[k]=[A[k][0]+(b[0]-A[k][0])*u,A[k][1]+(b[1]-A[k][1])*u]}return o}
function moBlend(m,key,st,t){const B=MOST(m);if(B.k!==key){B.from=B.last||null;B.t=t;B.k=key;if(B.last&&(st.f===1||st.f===-1)&&(B.lf===1||B.lf===-1)&&st.f!==B.lf)B.turn=t}
  let out=st;const u=(t-B.t)/CREWMO.blend;if(B.from&&u>=0&&u<1)out=moMix(B.from,st,moEase(u));
  if(B.turn!=null&&t-B.turn>=0&&t-B.turn<.14)out=Object.assign({},out,{f:undefined});// ふり向くときは一度正面を通る
  B.last=moSnap(out);B.lf=out.f;return out}
for(const k of Object.keys(RGM)){const f=RGM[k];RGM[k]=function(t,m,ctx){if(!m)return f(t,m,ctx);
  const tm=k.startsWith('mo_')?t:t*(.88+.24*moH(m.id||0))+.5*Math.sin(t*.11+(m.id||0));// 人ごとに少し速い・おそい
  let st=f(tm,m,ctx);if(!st)return st;st=Object.assign({},st);const id=m.id||0;
  st.crouch=(st.crouch||0)+.03*(.5+.5*Math.sin(t*1.6+id));// 息
  st.lean=(st.lean||0)+.025*Math.sin(t*.37+id*2);// 重心のゆれ
  if(!k.startsWith('mo_')&&moH(Math.floor(t/2.7)+id*3)<.16)st.headX=(st.headX||0)+(moH(id+Math.floor(t/2.7))-.5)*5;// ときどき顔を上げる
  return moBlend(m,k,st,t)}}
// ----- ④ 士官（プレイヤー）：物理で動く体を関節の体でかく（game.js の drawOfficerBodies から） -----
// 歩く・走る＝Mixamo（速さに合わせる）、立つ＝Mixamo の立ち姿（重心のゆれ）、作業＝スパナ、とび上がり・つまずき、砲弾・ホースを持つ手
function pcMoDraw(x,y,ang,h,p,r,i,walk,run,tw){if(!p||h<14)return false;const P=p.ph||{},sp=Math.abs(p.vx||0),dir=sp>.02?(p.vx<0?-1:1):(p.dir||MOST(p).fd||1);MOST(p).fd=dir;
  let key,st;
  if(P.trip){key='trip';st={crouch:P.trip.ph==='up'?.9:.3,lean:.6,hN:[22,-12],hF:[16,-10],fN:[6,0],fF:[-12,0]}}
  else if(P.air){key='air';st={crouch:-.05,lean:-.05,hN:[14,-72],hF:[-10,-66],fN:[8,-8],fF:[-6,-4]}}
  else if(walk&&run){key='run';st=mcSt('Running',tw*Math.max(.6,Math.min(1.6,sp/mcSpeed('Running'))))}
  else if(walk){key='walk';st=mcSt('Walking',tw*Math.max(.5,Math.min(1.6,sp/mcSpeed('Walking'))))}
  else if(p.job&&p.job.k!=='spray'){key='work';st=RGM.wrench?RGM.wrench(tw,{id:i,ph:.3}):null}// F の作業をしている間だけスパナ（先生 2026-12-19：止まっているだけでレバーの動きをしない）
  else{key='idle';st=mcSt('Idle',tw+i*2.1)}
  if(!st)return false;st=Object.assign({},st);
  const front=key==='idle'&&!p.carry&&!p.hose&&!p.phose;// 止まっているときは正面を向く（物を持っているときは横向きのまま）
  if(front)st.f=0;else if(st.f===undefined)st.f=dir;
  if(p.carry==='shell'){st.hN=[8,-56];st.hF=[-2,-54]}
  else if(p.hose){const spr=p.mv&&p.mv.spr;st.hN=spr?[24,-46]:[14,-40];st.hF=spr?[10,-42]:[4,-36];if(spr){st.lean=(st.lean||0)+.15;st.crouch=(st.crouch||0)+.2}}
  st=moBlend(p,key,st,tw);
  g.save();g.translate(x,y);g.rotate(ang);rgDraw(0,0,h,CA_OFF,PCCOL[r],i%3,1,st);g.restore();return true}
