// 機関室の蒸気機関（先生 2026-12-19「機関室のタービンをこの steam エンジンに入れ替えて、アニメーションをつけて動かす」）。
// 模型は "Steam Engine Lowpoly" by Kaan Kırcalı（CC BY 4.0、credits.js）。絵は data/STEAMENG.js（node tools/steam_engine.js <GLB> <t3.js>）。
// 計算の名前は今までどおり turbine（装置の hp・修理・被弾）。game.js の drawDevs が turbine の所で seFrame を呼ぶ。見た目だけ。
// はずみ車の回る速さ＝機関の出力（power(S).th：後進は逆に回る・停止で止まる）。損傷はすすの絵で少しおそく、大破は止まった絵。設計の画面では止まっている。
// SEK：部屋（1マス＝128、2×2 の部屋で 256）の中の置き場所。x＝まん中、y＝床、w＝はば。rev＝全速で1秒に何回転。
const SEK={x:146,y:250,w:124,rev:1.1,hitK:.6};
const SE={fr:null,ph:0,ph2:0,v:0,lastT:-1};
function seInit(){if(SE.fr||typeof STEAMENG==='undefined')return;const D=STEAMENG;SE.fr={ok:[],hit:[],wreck:[]};
  for(const k of ['ok','hit','wreck']){const im=new Image();im.onload=()=>{const n=k==='wreck'?1:D.n;for(let i=0;i<n;i++){const c=document.createElement('canvas');c.width=D.fw;c.height=D.fh;
      c.getContext('2d').drawImage(im,(i%D.cols)*D.fw,Math.floor(i/D.cols)*D.fh,D.fw,D.fh,0,0,D.fw,D.fh);c.naturalWidth=D.fw;c.naturalHeight=D.fh;c.complete=true;SE.fr[k][i]=c}};im.src=D[k]}}
// 回る向きと速さ（1秒に何回転）。こまごとに1回だけ数える
function seStep(){const now=performance.now();if(now===SE.lastT)return;const dt=SE.lastT<0?0:Math.min(.1,(now-SE.lastT)/1000);SE.lastT=now;
  let v=0;try{if(typeof S!=='undefined'&&S&&S.ship&&S.SH&&!(typeof paused!=='undefined'&&paused)&&!S.over)v=power(S).th*SEK.rev}catch(e){v=0}
  SE.v+=(v-SE.v)*Math.min(1,dt*1.5);const w=(a,b)=>((a+b)%1+1)%1;SE.ph=w(SE.ph,SE.v*dt);SE.ph2=w(SE.ph2,SE.v*SEK.hitK*dt)}// 速さはゆっくり変わる（はずみ車の重さ）
function seFrame(dev,hp){seInit();if(!SE.fr)return null;const D=STEAMENG,st=hpSt(hp),L=SE.fr[st];if(!L||!L.length)return null;
  let i=0;if(st!=='wreck'&&dev){seStep();i=Math.floor((st==='hit'?SE.ph2:SE.ph)*D.n)%D.n}
  const im=L[i]||L[0];if(!im)return null;const h=SEK.w*D.fh/D.fw;return {im,m:{w:SEK.w,h,ax:SEK.w/2}}}
