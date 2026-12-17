// ===== 流れこむ水の絵（先生「上から流れこむ水はもっと容赦なく」2026-12-14） =====
// 重くしないため、起動して最初に水をかくときに一度だけ、小さな絵（スプライト）をたくさん作っておき、
// 毎こまは drawImage と模様（pattern）のぬりだけでかく。粒は覚えておかず、時刻と番号から位置を決める（数がふえても計算が軽い）。
//  ・泡のかたまり 16種：Kenney の Particle Pack（CC0）のしぶきの連番（FX3T.spray）から、こまを選び、回し・裏返し・明るくして作る
//  ・小さな泡の群れ 8種・しずく 6種・つぶ 1種：プログラムでかく
//  ・水の柱の模様：白い筋をたくさん入れた縦の絵（上下につながる）。下へずらして流れを見せる
// 数は WFXK に集めた。軽い画質（QL.lite）では粒を半分にする。
const WFXK={foamN:14,dropN:16,bubN:6,poolN:3,speed:7,colW:[.14,.42],lite:.5,max:520};
const WFX={init:false,foam:[],bub:[],drop:[],dot:null,tile:null,pat:null,patG:null,n:0,fr:-1};
function wfxH(i,s){const x=Math.sin(i*127.1+s*311.7)*43758.5453;return x-Math.floor(x)}
function wfxCv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function wfxInit(){if(WFX.init)return;WFX.init=true;
  // つぶ（やわらかい白い点）
  {const c=wfxCv(16,16),x=c.getContext('2d'),gr=x.createRadialGradient(8,8,0,8,8,8);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.45,'rgba(235,250,255,.85)');gr.addColorStop(1,'rgba(220,245,255,0)');x.fillStyle=gr;x.fillRect(0,0,16,16);WFX.dot=c}
  // しずく（下が丸く、上へ尾を引く）
  for(let v=0;v<6;v++){const c=wfxCv(12,40),x=c.getContext('2d'),r=2.2+v*.55,gr=x.createLinearGradient(0,0,0,40);gr.addColorStop(0,'rgba(225,245,255,0)');gr.addColorStop(.6,'rgba(232,248,255,.55)');gr.addColorStop(1,'rgba(255,255,255,.98)');
    x.fillStyle=gr;x.beginPath();x.moveTo(6,2+v*2);x.quadraticCurveTo(6+r,30,6+r*.9,38-r);x.arc(6,38-r,r*.9,0,Math.PI);x.quadraticCurveTo(6-r,30,6,2+v*2);x.fill();WFX.drop.push(c)}
  // 小さな泡の群れ（水の中で舞う泡）
  for(let v=0;v<8;v++){const c=wfxCv(48,48),x=c.getContext('2d'),n=7+v*2;for(let i=0;i<n;i++){const r=1.2+wfxH(i,v)*4.5*(1-i/n*.5),bx=24+(wfxH(i,v+9)-.5)*34,by=24+(wfxH(i,v+19)-.5)*34;
      x.fillStyle='rgba(215,242,255,.16)';x.beginPath();x.arc(bx,by,r,0,7);x.fill();x.strokeStyle='rgba(238,250,255,.8)';x.lineWidth=.9;x.stroke();x.fillStyle='rgba(255,255,255,.95)';x.fillRect(bx-r*.5,by-r*.55,Math.max(1,r*.4),Math.max(1,r*.32))}WFX.bub.push(c)}
  // 水の柱の模様（64×256、上下がつながる）
  {const c=wfxCv(64,256),x=c.getContext('2d');x.fillStyle='rgba(165,212,232,.42)';x.fillRect(0,0,64,256);
    const st=(cx,cy,w,l,col)=>{x.fillStyle=col;for(const oy of [0,-256,256]){const y=cy+oy;if(y>256||y+l<0)continue;const gr=x.createLinearGradient(0,y,0,y+l);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.25,col);gr.addColorStop(.8,col);gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(cx-w/2,y,w,l)}};
    for(let i=0;i<26;i++)st(wfxH(i,1)*64,wfxH(i,2)*256,3+wfxH(i,3)*7,60+wfxH(i,4)*140,'rgba(80,140,175,.28)');
    for(let i=0;i<46;i++)st(wfxH(i,5)*64,wfxH(i,6)*256,1+wfxH(i,7)*4,30+wfxH(i,8)*120,'rgba(240,251,255,'+(.35+wfxH(i,9)*.55).toFixed(2)+')');
    // ふちは白く泡立つ
    const e=x.createLinearGradient(0,0,64,0);e.addColorStop(0,'rgba(240,250,255,.55)');e.addColorStop(.14,'rgba(240,250,255,0)');e.addColorStop(.86,'rgba(240,250,255,0)');e.addColorStop(1,'rgba(240,250,255,.55)');x.fillStyle=e;x.fillRect(0,0,64,256);WFX.tile=c}
  // 泡のかたまり：Kenney のしぶきの連番（8×8 こま、1こま 64px）から
  const prog=()=>{for(let v=0;v<16;v++){const c=wfxCv(64,64),x=c.getContext('2d'),n=10+v;for(let i=0;i<n;i++){const r=5+wfxH(i,v+40)*12,bx=32+(wfxH(i,v+41)-.5)*30,by=32+(wfxH(i,v+42)-.5)*26,gr=x.createRadialGradient(bx,by,0,bx,by,r);
      gr.addColorStop(0,'rgba(250,253,255,.7)');gr.addColorStop(1,'rgba(225,245,255,0)');x.fillStyle=gr;x.fillRect(bx-r,by-r,2*r,2*r)}WFX.foam.push(c)}};
  if(typeof FX3T!=='undefined'&&FX3T.spray){const im=new Image();im.onload=()=>{const L=[];
      for(let v=0;v<16;v++){const f=Math.min(55,v*3+(v>8?4:0)),c=wfxCv(64,64),x=c.getContext('2d');x.translate(32,32);x.rotate(wfxH(v,50)*Math.PI*2);if(v%2)x.scale(-1,1);x.scale(1.15,1.15);
        x.drawImage(im,(f%8)*64,Math.floor(f/8)*64,64,64,-32,-32,64,64);x.globalAlpha=.6;x.drawImage(im,(f%8)*64,Math.floor(f/8)*64,64,64,-32,-32,64,64);
        x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-atop';x.fillStyle='rgba(236,250,255,.55)';x.fillRect(0,0,64,64);
        // 泡の粒（煙ではなく水の泡に見えるように、ふちの明るい小さな輪を入れる）
        const gr=x.createRadialGradient(32,30,4,32,32,30);gr.addColorStop(0,'rgba(140,200,230,.35)');gr.addColorStop(1,'rgba(140,200,230,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
        x.globalCompositeOperation='source-over';for(let i=0;i<14;i++){const a=wfxH(i,v+60)*7,d=wfxH(i,v+61)*20,bx=32+Math.cos(a)*d,by=32+Math.sin(a)*d*.8,r=1+wfxH(i,v+62)*3.2;
          x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=.8;x.beginPath();x.arc(bx,by,r,0,7);x.stroke();x.fillStyle='rgba(255,255,255,.9)';x.fillRect(bx-r*.5,by-r*.5,1,1)}
        L.push(c)}
      WFX.foam=L};im.onerror=prog;prog();im.src=FX3T.spray}else prog()}
function wfxLite(){return typeof QL!=='undefined'&&QL.lite}
function wfxSpr(){if(WFX.fr!==FR_WFX()){WFX.fr=FR_WFX();WFX.n=0}return WFX.n<WFXK.max}
function FR_WFX(){return Math.floor(performance.now()/16)}
function wfxImg(im,x,y,w,h,a){if(a<=.01||w<1)return;g.globalAlpha=Math.min(1,a);g.drawImage(im,x,y,w,h);WFX.n++}
// 縦に落ちる水の柱。x＝真ん中、y0〜y1、W＝幅、I＝激しさ 0〜1
function wfxColumn(x,y0,y1,W,I,t,ph,k){if(y1-y0<2)return;wfxInit();const T=WFX.tile;if(!T)return;
  if(WFX.patG!==g){WFX.pat=g.createPattern(T,'repeat');WFX.patG=g}const P=WFX.pat,H=y1-y0;
  const edge=(y,s)=>{const u=(y-y0)/H;return x+s*(W/2*(1+u*.35*I)+Math.sin(y*.21+t*15+ph+s)*W*.09+Math.sin(y*.07-t*6+ph)*W*.05)};
  const path=sh=>{g.beginPath();g.moveTo(edge(y0,-1)*sh+x*(1-sh),y0);for(let y=y0;y<=y1;y+=4)g.lineTo(edge(y,-1)*sh+x*(1-sh),y);g.lineTo(edge(y1,-1)*sh+x*(1-sh),y1);for(let y=y1;y>=y0;y-=4)g.lineTo(edge(y,1)*sh+x*(1-sh),y);g.closePath()};
  const sy=Math.max(.5,k/150);g.save();
  for(const [sh,sp,al] of [[1,1,.78+.17*I],[.62,1.45,.65]]){const off=(t*k*WFXK.speed*sp+ph*40)%(256*sy);P.setTransform(new DOMMatrix([W*sh/64*1.2,0,0,sy,x-W*sh*.6,y0+off]));g.fillStyle=P;g.globalAlpha=al;path(sh);g.fill()}
  g.restore();g.globalAlpha=1;WFX.n+=2}
// 着水点：わき上がる泡・はね上がるしずく・水面に広がる泡・水の中へもぐる泡
function wfxImpact(x,y,W,I,t,ph,k,yb,dir){wfxInit();const lite=wfxLite(),m=lite?WFXK.lite:1,F=WFX.foam;if(!F.length)return;
  const nF=Math.round((WFXK.foamN*(.45+.55*I))*m),nD=Math.round(WFXK.dropN*(.35+.65*I)*m),nB=Math.round(WFXK.bubN*m),dx=dir||0;
  // 水の中へもぐる泡（下に水があるときだけ）
  const dep=(yb||y)-y;if(dep>6)for(let i=0;i<nB&&wfxSpr();i++){const u=(t*(.7+.4*wfxH(i,ph))+i/nB)%1,s=W*(1.2+wfxH(i,ph+2)*1.5)*(.6+u*.6),xx=x+(wfxH(i,ph+3)-.5)*W*2.2*(1+u),yy=y+Math.min(dep-s*.3,dep*Math.sin(u*Math.PI*.8)*(.5+I*.5));
    wfxImg(WFX.bub[(i+Math.floor(ph))%8],xx-s/2,yy-s/2,s,s,(1-u)*.85)}
  // 水面に広がる泡の帯
  for(let i=0;i<WFXK.poolN&&wfxSpr();i++){const u=(t*.55+i/WFXK.poolN+ph*.1)%1,w=W*(1.8+u*(2+2.5*I)),h=Math.max(3,k*(.05+.04*I));wfxImg(F[(i*7+3)%F.length],x+dx*W*u-w/2,y-h*.6,w,h,(1-u)*.7)}
  // わき上がる泡のかたまり
  for(let i=0;i<nF&&wfxSpr();i++){const u=(t*(1.2+.6*wfxH(i,ph+5))+i/nF)%1,hx=wfxH(i,ph+6)-.5,s=W*(.55+u*1.1)*(.6+wfxH(i,ph+7)*.7)*(.7+.4*I),
      xx=x+hx*W*(1.1+u*2.2)+dx*u*W,yy=y-Math.sin(u*Math.PI)*k*(.1+.38*I)*(.4+wfxH(i,ph+8)*.6);wfxImg(F[(i*5+Math.floor(ph*3))%F.length],xx-s/2,yy-s*.6,s,s,(1-u)*.85)}
  // はね上がるしずく（放物線）
  const D=WFX.drop;for(let i=0;i<nD&&wfxSpr();i++){const u=(t*(1.6+.8*wfxH(i,ph+9))+i/nD)%1,a=-Math.PI/2+(wfxH(i,ph+10)-.5)*2.4+dx*.5,v=k*(.9+2.1*I)*(.4+wfxH(i,ph+11)*.6),
      xx=x+Math.cos(a)*v*u*.55,yy=y+Math.sin(a)*v*u*.55+k*1.6*u*u;if(yy>y+2)continue;const s=Math.max(2,k*.05*(.6+wfxH(i,ph+12)));
    if(i%3)wfxImg(WFX.dot,xx-s,yy-s,2*s,2*s,(1-u)*.95);else wfxImg(D[i%6],xx-s*.6,yy-s*2.4,s*1.2,s*3.4,(1-u)*.9)}
  g.globalAlpha=1}
// 落ちる柱のまわりをいっしょに落ちるしずく・口の泡
function wfxFallSpray(x,y0,y1,W,I,t,ph,k){const lite=wfxLite(),n=Math.round((5+7*I)*(lite?WFXK.lite:1)),D=WFX.drop;
  for(let i=0;i<n&&wfxSpr();i++){const u=(t*(1.4+wfxH(i,ph+20))+i/n)%1,sd=wfxH(i,ph+21)<.5?-1:1,xx=x+sd*(W*.45+u*W*(.3+.5*wfxH(i,ph+22))),yy=y0+(y1-y0)*u,s=Math.max(2,k*.045);
    wfxImg(D[i%6],xx-s*.6,yy-s*3,s*1.2,s*4,.8*(1-u*.4))}
  const F=WFX.foam;if(F.length)for(let i=0;i<3&&wfxSpr();i++){const u=(t*2+i/3+ph)%1,s=W*(1.1+u*.7);wfxImg(F[(i*3+5)%F.length],x-s/2+(wfxH(i,ph)-.5)*W*.5,y0-s*.35,s,s*.7,.8*(1-u))}
  g.globalAlpha=1}
// 1本の落ちる水（口 x,y0 → 水面 y1、その下の床 yb）。rect＝はみ出さないように切る部屋
function wfxFall(x,y0,y1,yb,I,k,t,ph,rect){wfxInit();const W=k*(WFXK.colW[0]+(WFXK.colW[1]-WFXK.colW[0])*I);if(rect&&typeof offV==='function'&&offV(rect.x,rect.y,rect.w,rect.h))return;
  g.save();if(rect){g.beginPath();g.rect(rect.x,rect.y-k*.02,rect.w,rect.h+k*.04);g.clip()}
  if(!flvFall(x,y0,y1,W,I,ph))wfxColumn(x,y0,y1,W,I,t,ph,k);wfxFallSpray(x,y0,y1,W,I,t,ph,k);wfxImpact(x,y1,W,I,t,ph,k,yb,0);g.restore();g.globalAlpha=1}
// 横へ噴き出す水（舷側の穴・扉からあふれる水）：放物線の太い流れ
function wfxArc(x0,y0,L,drop,W,I,t,ph,k,yb,rect){wfxInit();const T=WFX.tile;if(!T)return;if(WFX.patG!==g){WFX.pat=g.createPattern(T,'repeat');WFX.patG=g}
  g.save();if(rect){g.beginPath();g.rect(rect.x,rect.y,rect.w,rect.h+k*.04);g.clip()}
  const pt=u=>[x0+L*u,y0+drop*u*u],sy=Math.max(.5,k/150),off=(t*k*WFXK.speed+ph*40)%(256*sy);
  g.lineCap='round';g.strokeStyle=WFX.pat;WFX.pat.setTransform(new DOMMatrix([W/64*1.4,0,0,sy,x0,y0+off]));
  for(const [lw,al] of [[1,.85],[.55,.7]]){g.globalAlpha=al;g.lineWidth=W*lw;g.beginPath();g.moveTo(x0,y0);for(let i=1;i<=10;i++){const [px,py]=pt(i/10);g.lineTo(px+Math.sin(i+t*13+ph)*W*.06,py)}g.stroke()}
  // 流れに沿うしぶき
  const n=Math.round((6+8*I)*(wfxLite()?WFXK.lite:1)),F=WFX.foam;if(F.length)for(let i=0;i<n&&wfxSpr();i++){const u=(t*1.8+i/n+ph)%1,[px,py]=pt(u),s=W*(.7+u*1.2);wfxImg(F[(i*3+1)%F.length],px-s/2+(wfxH(i,ph)-.5)*W,py-s/2+(wfxH(i,ph+1)-.5)*W,s,s,.75*(1-u*.5))}
  const [ex,ey]=pt(1);wfxImpact(ex,ey,W,I,t,ph,k,yb,Math.sign(L));g.restore();g.globalAlpha=1}

// 甲板・船体の口から流れこむ海水（game.js の drawDeckIn を置きかえる）
function drawDeckIn(o){if(!S||!S.dIn||!S.dIn.length)return;const k=o.cs,t=performance.now()/1000,X=c=>o.x+c*k,Y=d=>o.y+d*k;if(k<10)return;
  for(const q of S.dIn){const r=S.SH.byId[q.room];if(!r)continue;const top=Y(q.y),fl=Y(r.d+r.h),bot=Y(Math.min(r.d+r.h,wSurf(S,r))),x0=X(q.x),I=Math.min(1,(q.rate||3)/10),ph=(q.x*7.3+q.y)%6,rect=roomRect(r,o);
    if(q.k==='side'){const dir=-q.side,L=dir*Math.min(k*1.3,k*(.45+I*.8));wfxArc(x0,top,L,Math.max(k*.1,bot-top),k*(.1+.22*I),I,t,ph,k,fl,rect);continue}
    if(bot<=top+1)continue;wfxFall(x0,top,bot,fl,I,k,t,ph,rect)}
  g.globalAlpha=1}
// 艦内の流れ（game.js の drawWater の中から呼ぶ）。かいたら true
function wfxFlow(f,o,t){const k=o.cs,I=Math.min(1,f.rate/30),ph=(f.c*3.7+f.d*1.3)%6;
  if(f.k==='v'){const x=o.x+(f.c+.5)*k,y0=o.y+f.d*k,dst=roomAt(S,f.c,f.d);if(!dst)return false;const R=S.SH.byId[dst],fl=o.y+(R.d+R.h)*k,y1=Math.min(fl,o.y+wSurf(S,R)*k);wfxFall(x,y0,y1,fl,I,k,t,ph,roomRect(R,o));return true}
  if(f.k==='h'){const x=o.x+f.c*k,src=roomAt(S,f.c+(f.dir>0?-1:0),f.d),dst=roomAt(S,f.c+(f.dir>0?0:-1),f.d);if(!src||!dst)return false;const RS=S.SH.byId[src],RD=S.SH.byId[dst];
    const ys=Math.max(o.y+f.d*k,o.y+wSurf(S,RS)*k),yb=o.y+(f.d+1)*k,yd=Math.max(ys,Math.min(yb,o.y+wSurf(S,RD)*k)),depth=yb-ys;if(depth<2)return false;
    wfxSheet(x,ys,yd,yb,f.dir*k*(.2+.45*I),I,t,ph,k,roomRect(RD,o));return true}
  if(f.k==='jet'){const x=o.x+(f.c+(f.dir>0?.08:.92))*k,y=o.y+(f.d+.9)*k,Ij=Math.min(1,f.rate/5),R=roomAt(S,f.c,f.d);
    wfxArc(x,y,f.dir*k*(.5+.6*Ij),k*.12,k*(.06+.1*Ij),Ij,t,ph,k,y+k*.1,R?roomRect(S.SH.byId[R],o):null);return true}
  return false}
// 扉からあふれ出る水の幕：扉の水面から床まで、模様でぬった幕が向こうの部屋へ落ちる
function wfxSheet(x,ys,yd,yb,L,I,t,ph,k,rect){wfxInit();const T=WFX.tile;if(!T)return;if(WFX.patG!==g){WFX.pat=g.createPattern(T,'repeat');WFX.patG=g}
  g.save();if(rect){g.beginPath();g.rect(rect.x,rect.y,rect.w,rect.h+k*.04);g.clip()}const sy=Math.max(.5,k/150),off=(t*k*WFXK.speed+ph*40)%(256*sy),wob=y=>Math.sin(y*.2+t*14+ph)*k*.02;
  const shape=()=>{g.beginPath();g.moveTo(x,ys);g.quadraticCurveTo(x+L*.7,ys,x+L,yd);for(let y=yd;y<=yb;y+=4)g.lineTo(x+L+wob(y),y);g.lineTo(x,yb);g.closePath()};
  WFX.pat.setTransform(new DOMMatrix([Math.abs(L)/64*1.3,0,0,sy,x,ys+off]));g.fillStyle=WFX.pat;g.globalAlpha=.7;shape();g.fill();WFX.n++;
  g.globalAlpha=.9;g.strokeStyle='rgba(240,251,255,.95)';g.lineWidth=Math.max(1.5,k*.025);g.beginPath();g.moveTo(x,ys);g.quadraticCurveTo(x+L*.7,ys,x+L,yd);g.stroke();
  const W=Math.min(yb-ys,k*(.1+.25*I));wfxImpact(x+L,yd,W,I,t,ph,k,yb,Math.sign(L));g.restore();g.globalAlpha=1}

// ===== 先生の動画「艦内に流れこむ海水」（data/FLOODV.js、tools/flood_vid.py）と、水面の泡・白波 =====
// fall ＝天井の口から落ちる水の柱としぶき（128×78・60こま・12fps）。はしご口・甲板の穴から落ちる水（wfxFall）に使う。読めないときは前の模様の柱。
// churn＝泡立つ水面（144×58）。水が落ちる所・ふき出す所・水の中の穴の上の水面に、明るさを足してかさねる。
// 水面の白波は、操艦の「近くの海」と同じ先生の白波の絵（SEATEX.wave、helmfx.js の HSEA.wv）を横から見た形につぶして、水面の下の細い帯にかさねる。
// 見た目だけ。水は今までどおりすき通ったまま（水の中をぬりつぶさない）。数は WSURF。
const WSURF={band:[.06,.13],tile:1.1,sq:.4,drift:[.12,.55],bandA:[.35,.75],capN:[.5,2.6],capS:[.1,.2],capA:[.3,.7],
  fallW:1.9,fallSurf:.8,fallA:.92,churnW:[.7,1.5],churnA:[.25,.5],inI:30,riseK:.12,holeBub:7};
const FLV={};
if(typeof FLOODV!=='undefined')for(const key in FLOODV){const im=new Image();im.src=FLOODV[key].src;FLV[key]=im}
function flvOk(key){const im=FLV[key];return !!im&&im.complete&&im.naturalWidth>0}
function flvCell(key,seed){const C=FLOODV[key],t=S&&S.t!==undefined?S.t:performance.now()/1000,i=((Math.floor(t*C.fps+seed*7.31)%C.n)+C.n)%C.n;return[(i%C.cols)*C.w,Math.floor(i/C.cols)*C.h,C.w,C.h]}
// 落ちる水の柱：口 x,y0 → 水面 y1。絵の水面は絵の高さの fallSurf の所
function flvFall(x,y0,y1,W,I,seed){if(!flvOk('fall')||y1-y0<3)return false;const c=flvCell('fall',seed),w=W*WSURF.fallW*(1+.25*I),h=(y1-y0)/WSURF.fallSurf;
  g.globalAlpha=WSURF.fallA*(.7+.3*I);g.drawImage(FLV.fall,c[0],c[1],c[2],c[3],x-w/2,y0,w,h);g.globalAlpha=1;WFX.n++;return true}
// 泡立つ水面：x,y＝水面のまん中、w＝幅
function flvChurn(x,y,w,a,seed){if(!flvOk('churn')||w<4)return false;const c=flvCell('churn',seed),h=w*c[3]/c[2]*.5;
  const op=g.globalCompositeOperation;g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,a);g.drawImage(FLV.churn,c[0],c[1],c[2],c[3],x-w/2,y-h*.15,w,h);g.globalCompositeOperation=op;g.globalAlpha=1;WFX.n++;return true}
// 部屋ごとの「波立ち」：流れこむ水・ふき出す水・水の中の穴・水かさの上がり下がり（1こまに1回まとめて数える）
const WSA={t:-1,in:{},rise:{}};
function wsScan(){if(WSA.t===S.t)return;const dt=WSA.t<0?0:S.t-WSA.t;WSA.t=S.t;const IN={};const add=(id,x,I,kind)=>{if(!id)return;(IN[id]=IN[id]||[]).push({x,I,kind})};
  for(const f of S.wflow||[]){const I=Math.min(1,f.rate/WSURF.inI);
    if(f.k==='v')add(roomAt(S,f.c,f.d),f.c+.5,I,'v');
    else if(f.k==='h')add(roomAt(S,f.c+(f.dir>0?0:-1),f.d),f.c+f.dir*(.2+.45*I),I*.6,'h');
    else if(f.k==='jet'){const Ij=Math.min(1,f.rate/5);add(roomAt(S,f.c,f.d),f.c+(f.dir>0?.08:.92)+f.dir*(.5+.6*Ij),Ij,'jet')}}
  for(const q of S.dIn||[]){const I=Math.min(1,(q.rate||3)/10);add(q.room,q.k==='side'?q.x-q.side*Math.min(1.3,.45+I*.8):q.x,I,q.k)}
  WSA.in=IN;
  // 水かさの速さ（マス/秒）。なめらかにする
  for(const r of S.SH.rooms){const R=S.rooms[r.id],P=WSA.rise[r.id]||(WSA.rise[r.id]={w:R.water,v:0});if(dt>0&&dt<1){const v=(R.water-P.w)/(100*r.w)/dt;P.v+=(v-P.v)*Math.min(1,dt*3)}P.w=R.water}}
function wsAgit(r,R){if(!S)return 0;wsScan();let a=0;for(const p of WSA.in[r.id]||[])a+=p.I*(p.kind==='h'?.6:1);
  if(R.leak&&R.hole&&wSurf(S,r)<R.hole.d+.9)a+=.5*Math.min(1.5,R.leakK||1);
  const P=WSA.rise[r.id];if(P)a+=Math.min(1,Math.abs(P.v)/WSURF.riseK)*.7;return Math.max(0,Math.min(1,a))}
// 水面の泡・白波。q＝部屋の四角、top＝水面、yAt(x)＝ゆれる水面の y、ag＝波立ち
function wsSurf(r,R,q,top,yAt,ag,o,t){const k=o.cs;if(k<12||(typeof offV==='function'&&offV(q.x,q.y,q.w,q.h)))return;wfxInit();const lite=wfxLite(),M=lite?WFXK.lite:1,K=WSURF,L=(a,b)=>a+(b-a)*ag;
  g.save();g.beginPath();g.rect(q.x,q.y,q.w,q.h);g.clip();
  // 1) 水面のすぐ下の白波の帯（先生の白波の絵をくり返しでぬる）
  const wvI=typeof HSEA!=='undefined'?HSEA.wv[ag>.5?0:1]:null;
  if(wvI&&wvI.complete&&wvI.naturalWidth>0&&typeof DOMMatrix!=='undefined'){let P=WSA.pat;if(!P||WSA.patI!==wvI||WSA.patG!==g){P=WSA.pat=g.createPattern(wvI,'repeat');WSA.patI=wvI;WSA.patG=g}
    if(P){const bh=k*L(K.band[0],K.band[1]),sc=k*K.tile/wvI.naturalWidth,dx=(t*k*L(K.drift[0],K.drift[1])+r.c*k*2.3)%(k*K.tile);
      P.setTransform(new DOMMatrix([sc,0,0,sc*K.sq,q.x+dx,top-bh*.3+r.d*7]));
      const band=(h0,h1)=>{g.beginPath();for(let i=0;i<=16;i++){const x=q.x+q.w*i/16,y=yAt(x)+h0;i?g.lineTo(x,y):g.moveTo(x,y)}for(let i=16;i>=0;i--){const x=q.x+q.w*i/16;g.lineTo(x,yAt(x)+h1)}g.closePath()};
      g.fillStyle=P;const A=L(K.bandA[0],K.bandA[1]);g.globalAlpha=A;band(-1,bh);g.fill();g.globalAlpha=A*.7;band(-1,bh*.45);g.fill();g.globalAlpha=1;WFX.n+=2}}
  // 2) 波の頭の白い泡（水面にそって流れる）
  const F=WFX.foam;if(F.length){const n=Math.round(q.w/k*L(K.capN[0],K.capN[1])*M);
    for(let i=0;i<n&&wfxSpr();i++){const u=((wfxH(i,r.c)+t*(.03+.12*ag)*(i%2?1:-1))%1+1)%1,x=q.x+u*q.w,s=k*L(K.capS[0],K.capS[1])*(.7+wfxH(i,r.c+3)*.6),fl=.5+.5*Math.sin(t*(1.3+wfxH(i,r.c+5))+i*2.1);
      wfxImg(F[(i*5+r.c)%F.length],x-s/2,yAt(x)-s*.45,s,s*.6,L(K.capA[0],K.capA[1])*fl)}}
  // 3) 水が落ちる所・ふき出す所の泡立つ水面（先生の動画）
  for(const p of WSA.in[r.id]||[]){const px=o.x+p.x*k;if(px<q.x-k||px>q.x+q.w+k)continue;const w=k*L(K.churnW[0],K.churnW[1])*(.6+.6*p.I),a=L(K.churnA[0],K.churnA[1])*(.5+.5*p.I);
    if(!flvChurn(px,yAt(px),w,a,p.x)&&F.length)for(let i=0;i<4&&wfxSpr();i++){const u=(t*.6+i/4)%1,s=w*(.4+u*.6);wfxImg(F[(i*3+2)%F.length],px-s/2+(i%2?1:-1)*u*w*.3,yAt(px)-s*.3,s,s*.5,(1-u)*.7)}}
  // 4) 水の中の穴：わき上がる泡の列と、真上の水面の泡立ち
  if(R.leak&&R.hole&&wSurf(S,r)<R.hole.d+.9){const hxy=holeXY(R.hole),hx=o.x+hxy[0]*k,hy=o.y+Math.min(hxy[1],R.hole.d+.92)*k,sy=yAt(hx),dep=hy-sy,lk=Math.min(1.5,R.leakK||1);
    if(dep>4){const n=Math.round(K.holeBub*(.6+.4*lk)*M);for(let i=0;i<n&&wfxSpr();i++){const u=(t*(.5+.3*wfxH(i,r.c+11))+i/n)%1,s=k*(.08+.12*u)*(.7+wfxH(i,r.c+12)*.6),xx=hx+Math.sin(u*9+i*2+t*3)*k*.12*u+(wfxH(i,r.c+13)-.5)*k*.2;
        wfxImg(WFX.bub[(i+r.c)%8],xx-s/2,hy-dep*u-s/2,s,s,.85*Math.min(1,(1-u)*3))}
      if(!flvChurn(hx,sy,k*(.6+.4*lk),.3+.15*lk,R.hole.c)&&F.length)wfxImg(F[(r.c*3)%F.length],hx-k*.4,sy-k*.12,k*.8,k*.25,.6)}}
  g.restore();g.globalAlpha=1}
