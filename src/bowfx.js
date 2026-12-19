// 艦首の白波と、艦内の図の喫水線（先生 2026-12-18）。見た目だけ
// ・艦首の白波は連番の絵 data/BOWV.js（tools/bow_gen.py で作る）：艦首の前にもり上がる波と、手前の舷側（左舷＝見ている側）をかけ上がる泡、
//   そのうしろに舷側にそって流れる泡の帯。速いほど高く・長く、こまも速く進む。後進は艦尾に小さく（左右を返す）。
// ・艦内の図にも、海面の高さに うすい喫水線と波の線・その下のうすい水の色をかさねる（船の外の海と同じ高さ。沈むときは drawSinkFront がかくのでかかない）
// ・絵が読めないときは game.js のもとの drawBowWave（三角の波）にもどる
// 数は BOWFX（on＝白波の絵を使う・line＝喫水線をかく・lineA＝線の濃さ・tintA＝水の色の濃さ・tint＝水の色の深さ（マス））
// pcOff＝士官を動かしている（士官を追う拡大の図）間は、艦内に重なる喫水線と白波をかかない（先生 2026-12-19）
const BOWFX={pcOff:true,on:true,slice:14,line:true,lineA:.42,tintA:.09,tint:.6,bowA:1,sideA:.85,ph:0,lt:null};
const BWI={};
function bwOk(k){if(typeof BOWV==='undefined'||!BOWV[k])return false;let im=BWI[k];if(!im){im=BWI[k]=new Image();im.src=BOWV[k].src}return im.complete&&im.naturalWidth>0}
// 外の海の波の高さ（画面の x での海面の y）。game.js の sideSea（軽い画質）・pxbSide（PixiJS の海）と同じ式なので、白波が海面にのる
function bwSeaY(o,x){const k=o.cs,y0=seaY(o),t=S.t;
  if(typeof seaGL==='function'&&seaGL()&&typeof PXB!=='undefined'){const SK=seaK(),ph=PXB.ph||0;return y0+(Math.sin(x*.018+t*1.6/Math.sqrt(SK)-ph*k*.018)*k*.07+Math.sin(x*.047-t*2.3)*k*.035+Math.sin(x*.11+t*3.3)*k*.012)*SK}
  return y0+Math.sin(x*.018+t*1.6)*k*.06+Math.sin(x*.047-t*2.3)*k*.03}
// 絵 k のこまを、絵の ax・ay を (x,y) に合わせ、横 sx・たて sy 倍でかく（flip＝左右を返す）。縦の帯に分け、帯ごとに dy(画面の x) だけ上下にずらす（海面の波にのせる）
function bwDraw(k,ph,x,y,sx,sy,flip,a,dy){const B=BOWV[k],im=BWI[k],n=B.n,i=((Math.floor(ph*B.fps)%n)+n)%n,cx=(i%B.cols)*B.w,cy=Math.floor(i/B.cols)*B.h,N=dy?Math.max(1,Math.round(B.w*sx/BOWFX.slice)):1,sw=B.w/N;
  g.save();g.globalAlpha=Math.max(0,Math.min(1,a));
  for(let j=0;j<N;j++){const xa=Math.round(x+(flip?-1:1)*(j*sw-B.ax)*sx),xb=Math.round(x+(flip?-1:1)*((j+1)*sw-B.ax)*sx),L=Math.min(xa,xb),W=Math.abs(xb-xa);if(!W)continue;const oy=dy?dy(L+W/2):0;
    g.save();g.translate(flip?L+W:L,y+oy);if(flip)g.scale(-1,1);g.drawImage(im,cx+j*sw,cy,sw,B.h,0,-B.ay*sy,W,B.h*sy);g.restore()}
  g.restore()}
// 船体の絵で、喫水線の近くの行のうち、いちばん外へ出ている所（艦首は左はしの最小、艦尾は右はしの最大）
function bwEnd(A,ry,fwd){let best=-1;for(let d=-3;d<=3;d++){const E=hullRowEnds(A,ry+d);if(E.L<0)continue;const v=fwd?E.L:E.R;if(best<0||(fwd?v<best:v>best))best=v}return best}
const _bowOld=typeof drawBowWave==='function'?drawBowWave:null;
function bwPcOff(){return BOWFX.pcOff&&typeof pcLocked==='function'&&pcLocked()&&(typeof DRAWBOX==='undefined'||typeof roleBox!=='function'||DRAWBOX===roleBox())}
drawBowWave=function(o){if(!S||!S.SH||S.blow||bwPcOff())return;
  const v=S.ship.spd||0,D=S.SH.D,cls=D.cls||'cr',HF=typeof HULLFULL!=='undefined'&&HULLFULL[cls],A=HF&&hullAlpha(cls),sp=hullSpan(D);
  if(!HF||!A||A.fail||!sp){if(_bowOld)_bowOld(o);return}
  const k=o.cs,sc=k/HF.cell,x0=o.x+HF.c0*k,yTop=o.y+DES.deck*k-HF.deckPx*sc,ip=A.w/HF.fw,t=S.t;
  // 外の海面（画面の水平な海に波をのせた線）を、船の絵の座標（傾きの回転の中）に直す
  const M=g.getTransform(),ra=Math.atan2(M.b,M.a),RT=Math.abs(ra)>1e-5?shipRot(o):null,ca=Math.cos(-ra),sa=Math.sin(-ra);
  const shipY=(x,y)=>RT?RT.py+(x-RT.px)*sa+(y-RT.py)*ca:y,wyAt=c=>{const x=o.x+c*k;return shipY(x,bwSeaY(o,x))};
  // こまの進み：速いほど速く（速さが変わってもこまがとばないよう、進んだ分をためる）
  const f=Math.min(1,Math.abs(v)/30);if(BOWFX.lt===null||t<BOWFX.lt)BOWFX.lt=t;BOWFX.ph+=(t-BOWFX.lt)*(.55+.75*f);BOWFX.lt=t;
  // ---- 艦内の図の喫水線（うすく） ----
  if(BOWFX.line&&!S.sink){const yc=wyAt((sp.L+sp.R+1)/2),ry=Math.round((yc-yTop)/sc*ip),E=hullRowEnds(A,ry);
    if(E.L>=0){const xa=x0+E.L/ip*sc+k*.08,xb=x0+E.R/ip*sc-k*.08,st=Math.max(4,k*.12),dir=v>=0?1:-1,w1=t*(1.1+.09*Math.abs(v))*dir,w2=t*(1.7+.05*Math.abs(v))*dir;
      const yAt=x=>wyAt((x-o.x)/k)+k*(.02*Math.sin((x-o.x)/k*2.2-w1)+.012*Math.sin((x-o.x)/k*5.1-w2+1.3));
      const pts=[];for(let x=xa;x<xb+st;x+=st)pts.push([Math.min(x,xb),yAt(Math.min(x,xb))]);
      g.save();
      // 線の下のうすい水の色
      const dp=k*BOWFX.tint,gr=g.createLinearGradient(0,yc-k*.2,0,yc+dp);gr.addColorStop(0,'rgba(110,185,230,'+BOWFX.tintA+')');gr.addColorStop(1,'rgba(110,185,230,0)');g.fillStyle=gr;
      g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts)g.lineTo(p[0],p[1]);g.lineTo(xb,pts[pts.length-1][1]+dp);g.lineTo(xa,pts[0][1]+dp);g.closePath();g.fill();
      // 波の線：太いうすい線＋細い線、波頭の白い点
      g.lineJoin='round';g.lineCap='round';
      for(const [lw,al] of [[Math.max(2,k*.09),BOWFX.lineA*.35],[Math.max(1,k*.028),BOWFX.lineA]]){g.strokeStyle='rgba(225,242,255,'+al.toFixed(3)+')';g.lineWidth=lw;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}
      g.fillStyle='rgba(240,250,255,'+(BOWFX.lineA*.9).toFixed(3)+')';
      for(let x=xa+k*.3;x<xb;x+=k*.9){const c=(x-o.x)/k,ph=c*2.2-w1,cr=Math.cos(ph);if(cr<.6)continue;const y=yAt(x);g.beginPath();g.ellipse(x+Math.sin(ph)*k*.05,y-k*.01,k*.09*(cr-.5),Math.max(.8,k*.018),0,0,7);g.fill()}
      // 喫水線の札（近くで見るときだけ）
      if(k>=40){g.font='bold '+Math.round(Math.min(13,k*.16))+'px '+FONT;g.textAlign='right';g.fillStyle='rgba(220,240,255,'+(BOWFX.lineA*.9).toFixed(3)+')';g.fillText('喫水線',xb-k*.15,yAt(xb-k*.15)-k*.07);g.textAlign='left'}
      g.restore()}}
  // ---- 艦首の白波 ----
  if(S.sink||Math.abs(v)<1.5)return;
  if(!BOWFX.on||!bwOk('bow')||!bwOk('side')){if(_bowOld)_bowOld(o);return}
  const fwd=v>0,wy=wyAt(fwd?sp.L:sp.R+1),bxr=bwEnd(A,(wy-yTop)/sc*ip-2,fwd);if(bxr<0)return;
  const bx=x0+bxr/ip*sc,F=fwd?f:f*.45,a=Math.min(1,.35+F*1.6),dy=x=>wyAt((x-o.x)/k)-wy;
  const B=BOWV.bow,Sd=BOWV.side,ub=k/B.u,us=k/Sd.u;
  // 舷側の泡の帯（艦首の波の下になるよう先に）：艦首から後ろへ。速いほど長い
  const lx=ub*(.75+.4*F)*(B.w-B.ax)*.55,ssx=us*(.55+.9*F),ssy=us*(.45+.75*F);
  bwDraw('side',BOWFX.ph*1.1,bx+(fwd?lx:-lx),wy,ssx,ssy,!fwd,a*BOWFX.sideA,dy);
  // 艦首の波（前にもり上がる波と、舷側をかけ上がる泡）
  bwDraw('bow',BOWFX.ph,bx,wy,ub*(.75+.4*F),ub*(.4+.75*F),!fwd,a*BOWFX.bowA,dy)};
