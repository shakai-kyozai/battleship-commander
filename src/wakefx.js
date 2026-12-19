// 船が進んでいる様子（成さんの提案 BC20、2026-12-19。参考の図 表現案1〜3）。艦内の横の図（整備の全体図・機関・士官の図）だけ。見た目だけで、計算は変えない
// ①水の流れ（案2）：海の中に横の流線を3つの深さでかき、船の進みと逆の向き（艦首が左なので右へ）に流す。近いほど速く・長く・濃い（視差）。
//   海面にも小さな泡が流れていく。sideColumns（海をかいた直後・船体より前）を包むので、船体の下にかくれる
// ②航跡とスクリューの渦（案1）：艦尾の喫水線から右へのびる白い泡の帯（遠いほど広く・うすく）と、スクリューのまわりの泡と渦。drawBowWave（bowfx.js）を包む。
//   後進では艦首の側に小さく
// ③機関の振動（案3）：機関室の天井の上に、出力に合わせた細かいぎざぎざの線（短く点滅）
// ④船体の縦ゆれ（案3）：今の波のゆれ seaRoll に、速さに合わせたゆっくりのピッチングと、全速で艦尾が少し沈む分を足す（shipRot を包む。クリックの位置も同じ回転で合わせられる）
// 煙のなびき（案3の①）は game.js の smokePlume が速さで後ろへ流しているので、そのまま
// 数は WAKEFX：flow＝流線の層（d＝喫水線からの深さ（マス）の範囲、n＝本数、sp＝流れる速さ（マス/秒、全速のとき）、len＝長さ（マス）、a＝濃さ、w＝太さ（マス））、
//   （d は船底（いちばん下の段の下のふち）からの深さ。負は船底より上＝喫水線との間、喫水線より上には出さない）
//   foam＝海面の泡の数、wake＝航跡の長さ（マス、全速）・幅・泡の数、prop＝スクリューの泡の数、vib＝振動の線、pitch＝縦ゆれ（ラジアン）、sag＝全速で艦尾が沈む角度
const WAKEFX={on:true,full:28,
  flow:[{d:[-2.2,.9],n:16,sp:9,len:[2.2,4.2],a:.5,w:.08},{d:[.6,2.0],n:14,sp:5,len:[1.2,2.4],a:.34,w:.05},{d:[1.6,3.6],n:18,sp:2.4,len:[.5,1.1],a:.22,w:.035}],
  foam:22,wake:{len:13,w:.8,n:60,a:.85},prop:{n:22,a:.9},vib:{a:.55},pitch:.0035,sag:.004,lite:.5};
// 決まった乱数（0〜1）
function wkH(i,j){const h=Math.sin(i*127.1+j*311.7)*43758.5453;return h-Math.floor(h)}
// やわらかい白い泡の小さな絵（1回だけ作る）
let WKB=null;
function wkBlob(){if(WKB)return WKB;const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.45,'rgba(240,248,255,.7)');gr.addColorStop(1,'rgba(230,242,255,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);return WKB=c}
// 速さの割合（-1〜1）。沈む・誘爆では0
function wkF(){if(!S||!S.ship||S.sink||S.blow)return 0;const v=S.ship.spd||0;return Math.max(-1,Math.min(1,v/WAKEFX.full))}
function wkSide(){return DRAWBOX===MECH_BOX||DRAWBOX===ENG_BOX||DRAWBOX===IN_BOX}
// 流れた距離（マス）：速さが変わっても線がとばないよう、進んだ分をためる
const WKP={lt:null,x:0};
function wkAdvance(){const t=S.t,f=wkF();if(WKP.lt===null||t<WKP.lt||t-WKP.lt>1)WKP.lt=t;WKP.x+=(t-WKP.lt)*f;WKP.lt=t;return WKP.x}

// ---- ①水の流れ ----
function wkFlow(o,box){const f=wkF();if(!WAKEFX.on||Math.abs(f)<.04)return;const k=o.cs,y0=seaY(o),t=S.t,X=wkAdvance(),af=Math.min(1,Math.abs(f)*1.6),lite=typeof qLite==='function'&&qLite();
  const xa=box.x,W=box.w,yb=box.y+box.h;if(y0>yb)return;const hs=S.SH&&hullSpan(S.SH.D),yK=hs?o.y+(hs.bot+1)*k:y0+k*2;
  g.save();g.lineCap='round';g.strokeStyle='rgb(200,230,250)';
  WAKEFX.flow.forEach((L,li)=>{const n=Math.round(L.n*(lite?WAKEFX.lite:1)*Math.max(1,W/(k*40)));g.lineWidth=Math.max(1,k*L.w);
    for(let i=0;i<n;i++){const u=wkH(i,li+1),dep=L.d[0]+(L.d[1]-L.d[0])*wkH(i,li+7),y=yK+dep*k+Math.sin(t*.7+i)*k*.05;if(y>yb||y<y0+k*.12)continue;
      const len=k*(L.len[0]+(L.len[1]-L.len[0])*wkH(i,li+13))*(.55+.45*af),span=W+len*2,x=xa-len+(((u*span+X*L.sp*k)%span)+span)%span;
      // 進む向きの逆（f>0 なら右）が線の頭：頭の半分を濃く、しっぽの半分はうすく（グラデーションは作らない＝軽い）
      const al=L.a*af*(.6+.4*wkH(i,li+19)),hx=f>0?x:x-len,tx=f>0?x-len:x,mx=(hx+tx)/2;
      g.globalAlpha=al*.45;g.beginPath();g.moveTo(tx,y);g.lineTo(mx,y);g.stroke();g.globalAlpha=al;g.beginPath();g.moveTo(mx,y);g.lineTo(hx,y);g.stroke()}});
  // 海面を流れる小さな泡
  const B=wkBlob(),nf=Math.round(WAKEFX.foam*(lite?WAKEFX.lite:1)*Math.max(1,W/(k*40)));
  for(let i=0;i<nf;i++){const span=W+k*2,x=xa-k+(((wkH(i,41)*span+X*7*k)%span)+span)%span,y=(typeof bwSeaY==='function'?bwSeaY(o,x):y0)+k*(.02+wkH(i,43)*.08),r=k*(.07+wkH(i,47)*.1);
    g.globalAlpha=.55*af*(.5+.5*Math.sin(t*1.3+i));g.drawImage(B,x-r*2,y-r*.6,r*4,r*1.2)}
  g.restore()}
if(typeof sideColumns==='function'){const _wkCols=sideColumns;sideColumns=function(o){if(wkSide())try{wkFlow(o,DRAWBOX===MECH_BOX?{x:0,y:DRAWBOX.y,w:CW,h:DRAWBOX.h}:DRAWBOX)}catch(e){}return _wkCols.apply(this,arguments)}}

// ---- ②航跡とスクリューの渦・③機関の振動（船の絵の中＝傾きの回転の中でかく） ----
function wkStern(o){const f=wkF();if(!WAKEFX.on||Math.abs(f)<.05||!S.SH)return;const D=S.SH.D,cls=D.cls||'cr',HF=typeof HULLFULL!=='undefined'&&HULLFULL[cls],A=HF&&hullAlpha(cls),sp=hullSpan(D);if(!HF||!A||A.fail||!sp)return;
  const k=o.cs,sc=k/HF.cell,x0=o.x+HF.c0*k,yTop=o.y+DES.deck*k-HF.deckPx*sc,ip=A.w/HF.fw,t=S.t,fwd=f>0,F=Math.abs(f),lite=typeof qLite==='function'&&qLite();
  // 外の海面を船の絵の座標に（bowfx.js と同じ）
  const M=g.getTransform(),ra=Math.atan2(M.b,M.a),RT=Math.abs(ra)>1e-5?shipRot(o):null,ca=Math.cos(-ra),sa=Math.sin(-ra);
  const shipY=(x,y)=>RT?RT.py+(x-RT.px)*sa+(y-RT.py)*ca:y,wyAt=x=>shipY(x,bwSeaY(o,x));
  // 航跡が始まる所：前進なら艦尾（右はし）、後進なら艦首（左はし）の喫水線
  const wy=wyAt(o.x+(fwd?sp.R+1:sp.L)*k),er=bwEnd(A,(wy-yTop)/sc*ip-2,!fwd);if(er<0)return;
  // スクリューの所（PROPART の絵、なければ艦尾の船底）
  const PA=typeof PROPART!=='undefined'&&PROPART[cls];let px,py,pr;if(PA){px=x0+(PA.x+PA.w/2)*sc;py=yTop+(PA.y+PA.h/2)*sc;pr=Math.max(PA.w,PA.h)*sc*.5}else{px=o.x+(sp.R+.6)*k;py=o.y+(sp.bot+.6)*k;pr=k*.45}
  // 前進の航跡は、スクリューの真上の海面から始める（艦尾がはり出していても、舷側の喫水線にそって泡が見える。整備の全体図では艦尾が画面の右はしにかかるため）
  const ex=fwd?Math.min(x0+er/ip*sc,px):x0+er/ip*sc,dir=fwd?1:-1,K=fwd?1:.4,B=wkBlob();
  const n=Math.round(WAKEFX.wake.n*(lite?WAKEFX.lite:1)),L=k*WAKEFX.wake.len*(.25+.75*F)*K,X=WKP.x;
  g.save();
  // 航跡：艦尾から外へ。古い泡ほど遠く・広く・うすい。泡は海に置いてきたように、進んだ分だけ後ろへ流れる
  for(let i=0;i<n;i++){const u=(((wkH(i,3)+X*.9*k/Math.max(1,L))%1)+1)%1,d=u*L,x=ex+dir*(d+k*.1),wid=k*WAKEFX.wake.w*(.4+u*2.2)*(.6+.4*F),y=wyAt(x)+(wkH(i,5)-.35)*k*.16*(1+u),r=wid*(.6+.6*wkH(i,9));
    g.globalAlpha=WAKEFX.wake.a*F*K*Math.pow(1-u,1.3)*(.6+.4*Math.sin(t*2+i*1.7));g.drawImage(B,x-r,y-r*.32,2*r,r*.64)}
  // 航跡の中の白い線（うねりの帯）
  g.globalAlpha=.45*F*K;g.strokeStyle='rgba(245,251,255,.9)';g.lineWidth=Math.max(1,k*.035);g.lineCap='round';
  for(let j=0;j<2;j++){g.beginPath();for(let s=0;s<=16;s++){const u=s/16,x=ex+dir*u*L,y=wyAt(x)+(j?1:-1)*k*.05*(1+u*2)+Math.sin(u*9-t*3*F+j)*k*.03;s?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
  // スクリューのまわりの泡と渦（前進のときだけ。スクリューの絵の所、なければ艦尾の船底）
  if(fwd){
    const np=Math.round(WAKEFX.prop.n*(lite?WAKEFX.lite:1));
    for(let i=0;i<np;i++){const u=((wkH(i,61)+t*(.6+1.1*F))%1),an=wkH(i,67)*6.28+t*(3+5*F),rr=pr*(.4+.7*u),x=px+Math.cos(an)*rr*.5+u*k*1.6*F,y=py+Math.sin(an)*rr*.8-u*k*.35,r=k*(.07+.15*u)*(.7+.6*wkH(i,71));
      if(y<wyAt(x))continue;g.globalAlpha=WAKEFX.prop.a*F*(1-u);g.drawImage(B,x-r,y-r,2*r,2*r)}
    // 渦の弧
    g.globalAlpha=.35*F;g.strokeStyle='rgba(225,242,255,.9)';g.lineWidth=Math.max(1,k*.03);
    for(let j=0;j<3;j++){const a0=t*(4+4*F)+j*2.1,rr=pr*(.7+.25*j)+k*.1;g.beginPath();g.ellipse(px+k*.25*j*F,py,rr*.55,rr*.9,0,a0,a0+1.6);g.stroke()}}
  g.restore()}
// 機関室の振動：出力が上がるほど、天井の上に細かいぎざぎざの線（ちらつく）
function wkVib(o){if(!WAKEFX.on||!S.SH||S.sink||S.blow)return;const k=o.cs;if(k<12)return;const pw=Math.min(1,Math.abs((DATA.orders[S.ship.order]||{v:0}).v||0));if(pw<.25)return;const t=S.t;
  g.save();g.strokeStyle='rgba(255,214,110,.9)';g.lineWidth=Math.max(1,k*.028);g.lineJoin='round';
  for(const r of S.SH.rooms){if(r.t!=='engine')continue;const R=S.rooms[r.id];if(!R||R.hp<=0)continue;const q=roomRect(r,o);if(typeof offV==='function'&&offV(q.x,q.y,q.w,q.h))continue;
    const n=Math.max(1,Math.round(r.w/2));for(let i=0;i<n;i++){const ph=Math.floor(t*10+i*3+r.c)%5;if(ph>=3)continue;
      const cx=q.x+q.w*(i+.5)/n,cy=q.y-k*.1,w=k*.36,amp=k*.06*(.5+pw);g.globalAlpha=WAKEFX.vib.a*pw*(ph===0?1:.6);
      for(const s of [-1,1]){g.beginPath();for(let j=0;j<=5;j++){const x=cx+s*(k*.12+j*w/5),y=cy+(j%2?-amp:amp)*(1-j/7);j?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}}}
  g.restore()}
if(typeof drawBowWave==='function'){const _wkBow=drawBowWave;drawBowWave=function(o){if(S&&S.SH&&!S.blow&&wkSide()){try{wkStern(o)}catch(e){}}const r=_wkBow.apply(this,arguments);if(S&&S.SH&&!S.blow&&wkSide()){try{wkVib(o)}catch(e){}}return r}}

// ---- ④船体の縦ゆれ（速さに合わせて） ----
if(typeof shipRot==='function'){const _wkRot=shipRot;shipRot=function(o){const R=_wkRot(o);if(!WAKEFX.on||!S||S.sink||S.blow)return R;const f=wkF(),F=Math.abs(f);if(F<.05)return R;
  const t=S.t,add=(Math.sin(t*.72+.4)*.65+Math.sin(t*1.31)*.35)*WAKEFX.pitch*F+WAKEFX.sag*F*Math.sign(f);
  if(R.a)return{px:R.px,py:R.py,a:R.a+add};const [a,b]=shipSpan(S);return{px:o.x+(a+b)/2*o.cs,py:o.y+(DES.deck+1)*o.cs,a:add}}}
