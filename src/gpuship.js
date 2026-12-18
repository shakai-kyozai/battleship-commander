// 艦内の図を GPU でかく試し（先生 2026-12-18「進めてください」：計算はそのまま、絵のかき方だけを GPU に移す。まず整備の艦内の図＝drawShip(MECH_BOX)）。
//   重さをはかると、整備の図の1こまの大半は「水兵の絵を1人ずつ Canvas 2D に貼る」ことと、部屋・船体の絵を毎こまかきなおすことだった。そこで
//   ①船体・部屋の背景・装置・部屋の枠・仕切りの線は、1枚の絵（GPUS.bake）に焼いておき、毎こま1回貼るだけにする（こわれ方・見る範囲・ズームが変わったときだけ焼きなおす。
//     装置の煙・蒸気・白い点滅・マウスの札は毎こまかく＝game.js の GPUFX が 'bake'／'fx' で分ける）。
//   ②水兵（drawCrew の中で貼る絵＝crewspr.js の絵の束 CSPR.cv・焼いた水兵の絵 caSprite・運ぶ砲弾など）は PixiJS（WebGL）の Sprite にして、まとめて GPU でかく。
//   重ねる順番：海と空（PXB、PixiJS）→ 下の2Dの層 GPUS.bc（軽い画質の海・星・煙突の煙など、船体より前にかく物）→ PixiJS の層 GPUS.pc（船体からかき終わった水兵までの drawImage の絵＝焼いた船・砲塔・扉・水兵…を、かいた順に）→ 今までのキャンバス cv（その間の線・ぬり（gpuSwap から）と、水・火・煙・文字・札、上の UI）。
//   （学校の Chromebook で、大きな焼いた絵を Canvas 2D に毎こま貼ると重かった（12/18）。焼いた絵は GPU に1回送って PixiJS で貼る。）
//   切りかえ：設定の「艦内の図を GPU でかく（試し）」・URL の ?gpu（入）?gpu=0（切）・localStorage bsc_gpu。はじめは切。設定の画面の行は setPanel を包んで足す。
//   コマ数をくらべる：設定の「コマ数を出す」（または URL の ?fps）で、右下にコマ数・1こまの処理の時間（うち計算）と「GPU 入/切」「同じ場面で始める（巡洋艦・整備）」のボタン。
//   使わないとき：WebGL がない・誘爆で船が折れるとき（blowSplit が cv の写しを使う）・整備の図でないとき。3Dモードの船体（sd3Draw）は今までどおり毎こま下の層にかく。
//   files.json では crewspr.js・shellrun.js のあと（caSprite・cspRender を包む）。
const GPUS={want:false,ok:false,ing:false,fail:false,
  maxTex:4096,     // 焼いた絵の大きさの上限（px）。大きく拡大したときは、見ている所のまわりだけを焼く
  margin:.35,      // 見ている範囲のまわりに、この割合だけ広く焼く（少し動いても焼きなおさない）
  zoomTol:.03,     // ズームがこの割合より変わったら（止まってから）焼きなおす。動いている間は今の絵をのばして使う
  rebake:10000,    // これ（ms）ごとに焼きなおす（あとから読みこまれた絵を入れるため）
  canvasUp:500,
  cspMax:14,
  cspUp:80,        // 水兵の絵の束を GPU へ送る間かく（ms）。水兵の絵は1秒に8回しか変わらない（CSPR.fps）ので、毎こまは送らない       // 1こまにかきなおす水兵の絵（crewspr.js）の上限。こまがおそくても、かきなおしで重くならない（そのぶん動きがおくれる）    // 中身が変わるかもしれないキャンバスの絵を GPU へ送りなおす間かく（ms）
  r:null,stage:null,lay:null,pool:[],n:0,bc:null,bx:null,pc:null,front:null,bg:null,used:false,shown:false,
  bake:null,art:{},tex:new WeakMap(),st:new WeakSet(),dep:0,clipD:Infinity,cap:false,frame:0,cspDirty:true,
  stat:{bakes:0,spr:0,fwd:0,bakeMs:0}};
try{const q=location.search.match(/[?&]gpu(=([^&]*))?/);if(q)GPUS.want=q[2]!=='0';else GPUS.want=localStorage.getItem('bsc_gpu')==='1'}catch(e){}
// 焼いて貼る（2D）（先生 2026-12-18「抜本的な高速化」）：PixiJS を使わず、焼いた船体・部屋の絵（画面の点の細かさ）を Canvas 2D で毎こま1枚ずつ貼るだけ。水兵・水・火・文字は今までどおり。
//   GPUS.b2d（localStorage bsc_bake：'1' 入・'0' 切、?bake・?bake=0）。GPU（PixiJS）が入のときはそちらが先。GPUS.m2＝今このこまが2Dの焼きで動いている
GPUS.b2d=false;GPUS.m2=false;try{const q=location.search.match(/[?&]bake(=([^&]*))?/);if(q)GPUS.b2d=q[2]!=='0';else{const v=localStorage.getItem('bsc_bake');GPUS.b2d=v==='1'}}catch(e){}
function bakeSet(on,save){GPUS.b2d=!!on;if(save!==false)try{localStorage.setItem('bsc_bake',on?'1':'0')}catch(e){}GPUS.bake=null}
function gpuSet(on){GPUS.want=!!on;try{localStorage.setItem('bsc_gpu',on?'1':'0')}catch(e){}if(!on)gpuHide();GPUS.bake=null}

async function gpuInit(){if(GPUS.ok||GPUS.ing||GPUS.fail)return;const P=window.PX_LIB;if(!P)return;GPUS.ing=true;
  try{const M=$('main'),mk=()=>{const c=document.createElement('canvas');c.width=CW;c.height=CH;c.style.cssText='position:absolute;left:0;top:0;width:'+CW+'px;height:'+CH+'px;pointer-events:none;z-index:0;visibility:hidden';M.insertBefore(c,cv);return c};
    const bc=mk(),pc=mk();bc.className='gpuL';pc.className='gpuL';
    const r=new P.WebGLRenderer();await r.init({canvas:pc,width:CW,height:CH,backgroundAlpha:0,antialias:false,resolution:1,preference:'webgl'});
    const stage=new P.Container(),lay=new P.Container();stage.addChild(lay);
    GPUS.Mat=new P.Container().localTransform.constructor;GPUS.Rect=P.Texture.WHITE.frame.constructor;GPUS.m=new GPUS.Mat();
    Object.assign(GPUS,{P,r,stage,lay,bc,bx:bc.getContext('2d'),pc,ok:true})}
  catch(e){console.warn('GPU の艦内の図が使えないので、今までどおりかきます',e);GPUS.fail=true}finally{GPUS.ing=false}}
function gpuOn(box){GPUS.m2=false;if(!(GPUS.want||GPUS.b2d)||box!==MECH_BOX||!S||S.blow||scr!=='battle')return false;if(!GPUS.want){GPUS.m2=true;return true}GPUS.m2=false;if(!GPUS.ok){gpuInit();return false}return true}
function gpuShow(on){if(GPUS.shown===on)return;GPUS.shown=on;if(!on)gpuAtlas(false);for(const c of [GPUS.bc,GPUS.pc])if(c)c.style.visibility=on?'':'hidden'}
function gpuHide(){if(!GPUS.ok)return;gpuShow(false);GPUS.bake=null;gpuFree()}
// GPU を切ったら、GPU に送った絵（テクスチャ）を全部はなす（先生の Chromebook で、切ったあと 2コマに落ちた。GPU のメモリーがいっぱいになるため）
function gpuFree(){for(const e of GPUS.all||[]){for(const t of e.sub.values())try{t.destroy(false)}catch(x){}try{e.t.destroy(true)}catch(x){}}GPUS.all=[];GPUS.tex=new WeakMap();for(const sp of GPUS.pool||[])try{sp.texture=GPUS.P.Texture.EMPTY}catch(x){}}

// drawShip のはじめ：g を下の2Dの層にする
function gpuBegin(box,o){gpuCap(false);if(GPUS.m2){if(GPUS.shown)gpuShow(false);GPUS.used=true;GPUS.frame++;GPUS.n=0;GPUS.o=o;GPUS.bg=box===MECH_BOX?{x:0,y:0,w:CW,h:box.y+box.h}:box;GPUS.front=g;return GPUS}   // 焼いて貼る（2D）：g はそのまま
  GPUS.used=true;gpuShow(true);gpuAtlas(true);GPUS.frame++;GPUS.n=0;GPUS.o=o;
  const BG=box===MECH_BOX?{x:0,y:0,w:CW,h:box.y+box.h}:box;GPUS.bg=BG;
  const F=g;F.clearRect(BG.x,BG.y,BG.w,BG.h);GPUS.front=F;
  const B=GPUS.bx;B.setTransform(1,0,0,1,0,0);B.clearRect(0,0,CW,CH);B.globalAlpha=1;B.globalCompositeOperation='source-over';B.shadowBlur=0;B.filter='none';{const M=F.getTransform();B.setTransform(M)}
  if(typeof seaGL==='function'&&!seaGL()){B.fillStyle='#7fb2d6';B.fillRect(BG.x,BG.y,BG.w,BG.h)}   // 軽い画質の空の色（drawMech が cv にぬった色。cv のその所は消したので下の層にぬる）
  g=B;return GPUS}
// 水兵をかき終わったら：PixiJS でかいて、g を今までのキャンバスにもどす（drawShip の save 2つ分の状態を写す）
function gpuFront(){gpuCap(false);if(GPUS.m2)return;const L=GPUS.pool;for(let i=GPUS.n;i<L.length;i++)if(L[i].visible)L[i].visible=false;
  try{GPUS.r.render(GPUS.stage)}catch(e){console.warn(e)}}
// 船体をかく前に：g を今までのキャンバス（cv）にもどし（drawShip の save 2つ分の状態を写す）、そこからの drawImage を PixiJS にうつす
function gpuSwap(){if(g!==GPUS.bx)return;const M=g.getTransform(),B=GPUS.bx;B.restore();B.restore();const F=GPUS.front,BG=GPUS.bg;g=F;
  g.save();g.beginPath();g.rect(BG.x,BG.y,BG.w,BG.h);g.clip();g.save();g.setTransform(M);gpuCap(true)}

// ----- 船体・部屋を1枚に焼く -----
// 焼いた絵は2枚：hv＝船体（砲塔・煙突より下）、cv＝空所・部屋・枠・境目の線（砲塔・煙突より上）。drawShip と同じ重なり
function gpuPaste(c,o){const B=GPUS.bake,k=o.cs;g.drawImage(c,0,0,c.width,c.height,o.x+B.g[0]*k,o.y+B.g[1]*k,(B.g[2]-B.g[0])*k,(B.g[3]-B.g[1])*k)}
function gpuRooms(o){if(GPUS.bake)gpuPaste(GPUS.bake.cv,o)}
function gpuLit(mode,T,id){return mode==='full'||mode==='lamps'||mode===id||(mode==='eng'&&(T==='engine'||T==='tank'||T==='pump'||T==='gen'))||(mode==='gun'&&(T==='turret'||T==='aa'||T==='mag'||T==='torp'))}
function gpuSig(D,mode){const T=typeof RFDMG!=='undefined'?RFDMG.hp:[75,50,25];let s=mode+'|'+(D.cls||'')+'|'+(typeof CORSEL!=='undefined'?CORSEL:'')+'|'+(typeof HD!=='undefined'&&HD.on?1:0)+'|';
  for(const r of S.SH.rooms){const R=S.rooms[r.id];if(!R)continue;const hp=R.hp==null?100:R.hp;s+=(hp<=0?0:hp<T[2]?1:hp<T[1]?2:hp<50?3:hp<T[0]?4:5);if(R.hole)s+='h'+(R.hole.s||'');
    const d=R.dev;if(d)for(const q in d){const v=d[q];s+=v<=0?'w':v<50?'h':'o'}s+=',' }
  return s}
function gpuStatic(D,o,mode,D3){gpuSwap();const k=o.cs,now=performance.now();let B=GPUS.bake;const sig=gpuSig(D,mode),V=VB||{x0:0,y0:0,x1:CW,y1:CH};
  let need=!B||B.SH!==S.SH||B.sig!==sig||now-B.t>GPUS.rebake;
  if(!need){const sc=k/B.cs,zm=Math.abs(sc-1)>GPUS.zoomTol;
    if(zm&&(Math.abs(Math.log(sc))>Math.log(2)||B.lk===k))need=true;   // ズームが止まった（2こま同じ大きさ）か、大きく変わった
    B.lk=k;
    if(!need){const E=gpuExt(D),gx0=Math.max(E[0],(V.x0-o.x)/k),gy0=Math.max(E[1],(V.y0-o.y)/k),gx1=Math.min(E[2],(V.x1-o.x)/k),gy1=Math.min(E[3],(V.y1-o.y)/k);if(gx0<B.g[0]-.01||gy0<B.g[1]-.01||gx1>B.g[2]+.01||gy1>B.g[3]+.01)need=true}}
  if(need)B=gpuBake(D,o,mode,sig,V);
  GPUS.art=B.art;
  if(!D3)gpuPaste(B.hv,o);   // 3Dモードの船体（sd3Draw）のときは、焼いた2Dの船体は使わない
  // 回るスクリューなど、毎こま変わる船体の部品
  GPUFX='fx';try{drawHullEnds(D,o,false,D3)}finally{GPUFX=null}
  return null}
// 船のまわり（マスの単位）：船体の絵・艦首・艦尾・上の部品がはみ出す分も入れる
function gpuExt(D){const rows=D.hull.length,cols=D.hull[0]?D.hull[0].length:30;return[-10,-8,cols+10,rows+4]}
function gpuBake(D,o,mode,sig,V){const t0=performance.now(),k=o.cs;
  // 焼く範囲（船の座標の px）：見ている範囲を広げたもの ∩ 船のまわり（船体の絵・艦首・艦尾がはみ出す分も入れる）
  const mw=(V.x1-V.x0)*GPUS.margin,mh=(V.y1-V.y0)*GPUS.margin;
  const E=gpuExt(D);let x0=Math.max(V.x0-mw,o.x+E[0]*k),y0=Math.max(V.y0-mh,o.y+E[1]*k),x1=Math.min(V.x1+mw,o.x+E[2]*k),y1=Math.min(V.y1+mh,o.y+E[3]*k);
  if(x1<=x0)x1=x0+1;if(y1<=y0)y1=y0+1;
  const bs=Math.min(typeof RSC!=='undefined'?RSC.k:1,GPUS.maxTex/(x1-x0),GPUS.maxTex/(y1-y0))/* 画面の点の細かさ（rscale.js）で焼く */,W=Math.max(1,Math.ceil((x1-x0)*bs)),H=Math.max(1,Math.ceil((y1-y0)*bs));
  let B=GPUS.bake;if(!B||B.SH!==S.SH)B={cv:document.createElement('canvas'),hv:document.createElement('canvas')};
  const ctx=c=>{if(c.width!==W||c.height!==H){c.width=W;c.height=H}const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.setTransform(bs,0,0,bs,-x0*bs,-y0*bs);return x};
  const xh=ctx(B.hv),x=ctx(B.cv);
  const art={},g0=g,VB0=VB,MK=DEVMK.length;g=xh;VB={x0,y0,x1,y1};GPUFX='bake';
  try{drawHullEnds(D,o,false,null);g=x;
    // 空所（ユニットを置いていない船体のマス）
    const SH=S.SH;if(!SH.voids){const oc=occMap(D);SH.voids=[];for(let r=0;r<D.hull.length;r++)for(let c2=0;c2<D.hull[r].length;c2++)if(inHull(D,c2,r)&&oc[c2+','+r]===undefined)SH.voids.push([c2,r])}
    for(const [c2,r] of SH.voids){const q=roomRect({c:c2,d:r,w:1,h:1},o);if(offV(q.x,q.y,q.w,q.h))continue;const gr=g.createLinearGradient(0,q.y,0,q.y+q.h);gr.addColorStop(0,'#1c242c');gr.addColorStop(1,'#0e1318');g.fillStyle=gr;g.fillRect(q.x,q.y,q.w,q.h);
      g.strokeStyle='rgba(120,135,150,.28)';g.lineWidth=Math.max(1,o.cs*.04);g.beginPath();g.moveTo(q.x+q.w*.5,q.y);g.lineTo(q.x+q.w*.5,q.y+q.h);g.moveTo(q.x,q.y+q.h*.5);g.lineTo(q.x+q.w,q.y+q.h*.5);g.stroke();
      g.strokeStyle='rgba(150,165,180,.45)';g.strokeRect(q.x+.5,q.y+.5,q.w-1,q.h-1)}
    // 部屋：床の色・背景の絵・装置・枠（drawShip と同じ）
    for(const r of SH.rooms){const R=S.rooms[r.id],q=roomRect(r,o),T=r.t;if(offV(q.x,q.y,q.w,q.h))continue;const lit=gpuLit(mode,T,r.id),walk=T==='corridor';
      g.fillStyle=walk?(lit?'#33475a':'#1b2733'):lit?'#26384a':'#141d27';g.fillRect(q.x,q.y,q.w,q.h);
      CORC=r.c;RFX=!!r.fx;art[r.id]=roomArt(T,q.x,q.y,q.w,q.h,lit?0:.55,R.hp,D.cls,R.dev);RFX=false;if(!r.part&&T!=='duct'&&T!=='vtower')roomFrame(q.x,q.y,q.w,q.h,o.cs,r.c,!walk,lit?0:.55,R,r)}
    // 部屋の境目の線・装甲
    for(const r of SH.rooms){const q=roomRect(r,o);if(offV(q.x,q.y,q.w,q.h))continue;
      g.strokeStyle='#9fb2c4';g.lineWidth=k>30?2:1;if(r.t==='corridor'){const cr=(c2)=>{const id=SH.cellRoom[c2+','+r.d];return id&&SH.byId[id].t==='corridor'};g.beginPath();g.moveTo(q.x,q.y+.5);g.lineTo(q.x+q.w,q.y+.5);g.moveTo(q.x,q.y+q.h-.5);g.lineTo(q.x+q.w,q.y+q.h-.5);if(!cr(r.c-1)){g.moveTo(q.x+.5,q.y);g.lineTo(q.x+.5,q.y+q.h)}if(!cr(r.c+1)){g.moveTo(q.x+q.w-.5,q.y);g.lineTo(q.x+q.w-.5,q.y+q.h)}g.stroke()}else g.strokeRect(q.x+.5,q.y+.5,q.w-1,q.h-1);if(r.ar)armorFrame(g,q.x,q.y,q.w,q.h,r.ar,k/56,r.af)}}
  catch(e){console.warn('gpuBake',e)}
  finally{g=g0;VB=VB0;GPUFX=null;RFX=false;DEVMK.length=MK}
  Object.assign(B,{SH:S.SH,sig,t:performance.now(),cs:k,lk:k,art,g:[(x0-o.x)/k,(y0-o.y)/k,(x1-o.x)/k,(y1-o.y)/k]});GPUS.bake=B;
  for(const c of [B.cv,B.hv]){GPUS.st.add(c);const e=GPUS.tex.get(c);if(e&&e.w===c.width&&e.h===c.height)e.t.source.update()}   // 焼きなおした絵は GPU へ送りなおす（毎こまは送らない）
  GPUS.stat.bakes++;GPUS.stat.bakeMs=performance.now()-t0;return B}

// ----- 水兵の絵を PixiJS の Sprite にする -----
function gpuCap(on){const P=CanvasRenderingContext2D.prototype;if(on&&GPUS.m2)return;if(!!on===GPUS.cap)return;GPUS.cap=!!on;
  if(on){const B=GPUS.cx=g;GPUS.dep=0;GPUS.clipD=Infinity;
    B.save=function(){GPUS.dep++;P.save.call(this)};
    B.restore=function(){GPUS.dep--;if(GPUS.dep<GPUS.clipD)GPUS.clipD=Infinity;P.restore.call(this)};
    B.clip=function(){if(GPUS.clipD===Infinity)GPUS.clipD=GPUS.dep;return P.clip.apply(this,arguments)};
    B.drawImage=function(){if(!GPUS.cap||!gpuPut(this,arguments)){GPUS.stat.fwd++;return P.drawImage.apply(this,arguments)}}}
  else{const B=GPUS.cx;if(B){delete B.save;delete B.restore;delete B.clip;delete B.drawImage}GPUS.cx=null}}
function gpuBase(im,iw,ih){let e=GPUS.tex.get(im);const now=performance.now();
  if(e&&(e.w!==iw||e.h!==ih)){try{e.t.destroy(true)}catch(x){}for(const t of e.sub.values())try{t.destroy(false)}catch(x){}e=null}
  if(!e){let t;try{t=GPUS.P.Texture.from(im,true)}catch(x){return null}e={t,w:iw,h:ih,sub:new Map(),up:now,f:GPUS.frame,cv:im instanceof HTMLCanvasElement};GPUS.tex.set(im,e);(GPUS.all||(GPUS.all=[])).push(e);return e}
  if(e.cv&&!GPUS.st.has(im)){   // 中身が変わるキャンバス：絵の束は変わったこまだけ、ほかはときどき GPU へ送りなおす
    if(typeof CSPR!=='undefined'&&im===CSPR.cv){if(GPUS.cspDirty&&e.f!==GPUS.frame&&now-e.up>=GPUS.cspUp){e.t.source.update();e.f=GPUS.frame;e.up=now;GPUS.cspDirty=false}}
    else if(now-e.up>GPUS.canvasUp){e.t.source.update();e.up=now}}
  return e}
function gpuTex(e,sx,sy,sw,sh){if(sx===0&&sy===0&&sw===e.w&&sh===e.h)return e.t;const key=sx+'|'+sy+'|'+sw+'|'+sh;let t=e.sub.get(key);
  if(!t){if(e.sub.size>3000){for(const u of e.sub.values())try{u.destroy(false)}catch(x){}e.sub.clear()}
    t=new GPUS.P.Texture({source:e.t.source,frame:new GPUS.Rect(sx,sy,sw,sh)});e.sub.set(key,t)}return t}
function gpuPut(x,a){if(x.globalCompositeOperation!=='source-over'||x.filter!=='none'||x.shadowBlur>0||GPUS.clipD!==Infinity)return false;
  const im=a[0];let iw,ih;if(im instanceof HTMLImageElement){if(!im.complete||!im.naturalWidth)return false;iw=im.naturalWidth;ih=im.naturalHeight}
  else if(im instanceof HTMLCanvasElement){iw=im.width;ih=im.height;if(!iw||!ih)return false}else return false;
  let sx=0,sy=0,sw=iw,sh=ih,dx,dy,dw,dh;const n=a.length;
  if(n===3){dx=a[1];dy=a[2];dw=iw;dh=ih}else if(n===5){dx=a[1];dy=a[2];dw=a[3];dh=a[4]}else if(n===9){sx=a[1];sy=a[2];sw=a[3];sh=a[4];dx=a[5];dy=a[6];dw=a[7];dh=a[8]}else return false;
  if(!(sw>0&&sh>0)||sx<0||sy<0||sx+sw>iw+.01||sy+sh>ih+.01||!isFinite(dx+dy+dw+dh))return false;
  const e=gpuBase(im,iw,ih);if(!e)return false;const t=gpuTex(e,sx,sy,Math.min(sw,iw-sx),Math.min(sh,ih-sy));
  let s=GPUS.pool[GPUS.n];if(!s){s=new GPUS.P.Sprite(t);GPUS.pool.push(s);GPUS.lay.addChild(s)}GPUS.n++;
  if(s.texture!==t)s.texture=t;s.visible=true;s.alpha=x.globalAlpha;
  const M=x.getTransform(),kx=dw/t.frame.width,ky=dh/t.frame.height,m=GPUS.m;m.a=M.a*kx;m.b=M.b*kx;m.c=M.c*ky;m.d=M.d*ky;m.tx=M.a*dx+M.c*dy+M.e;m.ty=M.b*dx+M.d*dy+M.f;s.setFromMatrix(m);
  GPUS.stat.spr++;return true}
// 水兵の絵の束（CSPR.cv）：GPU でかくときは、ふつうのメモリーのキャンバス（willReadFrequently）にする。GPU のキャンバスのままだと、
//   WebGL へ送るたびに GPU から読みもどす（重い）。今までのかき方にもどすときは GPU のキャンバスにもどす。入れかえると、絵はかきなおし
function gpuAtlas(cpu){if(typeof CSPR==='undefined'||!!CSPR.cpu===!!cpu)return;CSPR.cpu=!!cpu;if(!CSPR.cv)return;
  const c=document.createElement('canvas');c.width=CSPR.W;c.height=CSPR.H;CSPR.cv=c;CSPR.x=c.getContext('2d',cpu?{willReadFrequently:true}:undefined);for(const o of CSPR.owner)if(o){o.ok=false}}
{const _ci=cspInit;cspInit=function(cw){const n=!CSPR.cv;_ci(cw);if(n&&CSPR.cpu){CSPR.cpu=false;gpuAtlas(true)}}}
// 焼いた水兵の絵は中身が変わらない（GPU へ送りなおさない）。絵の束は、かきなおしたこまだけ送る
{const _cs=caSprite;caSprite=function(){const c=_cs.apply(this,arguments);if(c)GPUS.st.add(c);return c}}
if(typeof hlSil==='function'){const _hs=hlSil;hlSil=function(){const c=_hs.apply(this,arguments);if(c)GPUS.st.add(c);return c}}
if(typeof cspRender==='function'){const _cr=cspRender;cspRender=function(){GPUS.cspDirty=true;return _cr.apply(this,arguments)}}
// 弾の穴：GPU のときは下の層を切りぬくと海が見える（そのまま使える）
// 整備の図をかかなかったこまは、GPU の層をかくす（メニュー・ほかの役の画面）
{const _fr=frame;frame=function(ts){const b=last;GPUS.used=false;const r=_fr(ts);if(last!==b&&GPUS.shown&&!GPUS.used)gpuShow(false);return r}}

// ----- 設定の画面と、コマ数をくらべる札 -----
// 設定の「艦内の図を GPU でかく（試し）」と「コマ数を出す」（localStorage bsc_fps。URL の ?fps でも。GAS の入口では URL の ? が中のページにとどかないので、設定から入れる）
(function(){if(typeof setPanel!=='function')return;const _sp=setPanel;setPanel=function(show){_sp(show);const P=$('setP');
  if(P&&!$('setGpu')&&$('setX')){const box=P.querySelector('.setb'),x=$('setX').parentNode;if(!box)return;const d=document.createElement('div');d.id='setGpu';d.style.marginTop='12px';
    d.innerHTML='<label class="setr sw"><input type="checkbox" id="setGpuC"><span><b>艦内の図を GPU でかく（試し）</b><small id="setGpuS">整備の艦内の図で、船体・部屋を1枚の絵にまとめ、水兵を GPU（WebGL）でかきます。重い端末で軽くなるかを試すためのものです</small></span></label>'
      +'<label class="setr sw"><input type="checkbox" id="setBakeC"><span><b>船体と部屋を焼いて貼る（軽くする）</b><small>整備の艦内の図で、動かない船体・部屋・設備を1枚の絵にしておき、毎こまはその絵を貼るだけにします。こわれたときだけかきなおします（GPU でかくが入のときはそちらを使います）</small></span></label>'
      +'<label class="setr sw"><input type="checkbox" id="setFpsC"><span><b>コマ数を出す</b><small>右下に1秒のこま数と1こまの処理の時間を出します（くらべるため）</small></span></label>';
    box.insertBefore(d,x.parentNode===box?x:box.lastChild);$('setGpuC').onchange=e=>gpuSet(e.target.checked);$('setFpsC').onchange=e=>gpuFps(e.target.checked,true);$('setBakeC').onchange=e=>{bakeSet(e.target.checked);if(GPUF.lab)GPUF.lab()}}
  const c=$('setGpuC');if(c){c.checked=GPUS.want;const n=$('setGpuS');if(n&&GPUS.fail)n.textContent='この端末では使えません（WebGL がありません）'}const f=$('setFpsC');if(f)f.checked=!!GPUS.fps;const b=$('setBakeC');if(b)b.checked=GPUS.b2d}})();
// 同じ場面（巡洋艦・整備）で始める（コマ数の札のボタン・重さを調べる）
function gpuScene(){const t=$('title');if(t)t.style.display='none';for(const id of ['menu','navy','mission'])if($(id))$(id).style.display='none';SAIL=fresh('cr2');goBattle('survive');setTimeout(()=>{role='mech';buildTabs();buildPanel()},400)}
// コマ数をはかる（数えるのはいつも。札は入れたときだけ）
const GPUF={n:0,ms:0,sm:0,t0:performance.now(),el:null};
{const f0=frame;frame=function(ts){const b=last,a=performance.now();const r=f0(ts);if(last!==b){GPUF.n++;GPUF.ms+=performance.now()-a}return r}}
{const s0=step;step=function(){const a=performance.now();try{return s0.apply(this,arguments)}finally{GPUF.sm+=performance.now()-a}}}
function gpuFps(on,save){GPUS.fps=!!on;if(save)try{localStorage.setItem('bsc_fps',on?'1':'0')}catch(e){}
  if(on&&!GPUF.el){const st='position:fixed;right:8px;z-index:99999;font:13px "BIZ UDPGothic",sans-serif;',E=GPUF.el=document.createElement('div');
    const box=document.createElement('div');box.style.cssText=st+'bottom:6px;background:rgba(0,0,0,.72);color:#ffe38a;padding:3px 8px;border-radius:4px;pointer-events:none';E.appendChild(box);GPUF.box=box;
    const bt=(t,b,f)=>{const e=document.createElement('button');e.textContent=t;e.style.cssText=st+'bottom:'+b+'px;padding:5px 10px;border-radius:6px;border:1px solid #9fb6cb;background:#1d3a52;color:#fff;cursor:pointer';e.onclick=f;E.appendChild(e);return e};
    const go=bt('同じ場面で始める（巡洋艦・整備）',64,()=>{try{gpuScene()}catch(e){go.textContent='始められませんでした：'+e.message}});
    const sw=bt('',32,()=>{gpuSet(!GPUS.want);lab();const c=$('setGpuC');if(c)c.checked=GPUS.want}),bk=bt('',128,()=>{bakeSet(!GPUS.b2d);lab();const c=$('setBakeC');if(c)c.checked=GPUS.b2d}),lab=()=>{sw.textContent='GPU でかく：'+(GPUS.want?'入（押すと切）':'切（押すと入）');bk.textContent='焼いて貼る：'+(GPUS.b2d?'入（押すと切）':'切（押すと入）')};GPUF.lab=lab;
    document.body.appendChild(E)}
  if(GPUF.el){GPUF.el.style.display=on?'':'none';if(GPUF.lab)GPUF.lab()}}
setInterval(()=>{const dt=(performance.now()-GPUF.t0)/1000,n=GPUF.n,fps=n/dt,p=n?GPUF.ms/n:0,q=n?GPUF.sm/n:0,on=GPUS.want&&GPUS.shown,on2=GPUS.m2&&!GPUS.want;
  window.gpuStat={fps:+fps.toFixed(1),proc:+p.toFixed(2),sim:+q.toFixed(2),gpu:on,lite:typeof QL!=='undefined'&&QL.lite,spr:+(GPUS.stat.spr/Math.max(1,n)).toFixed(1),bakes:GPUS.stat.bakes};
  if(GPUS.fps&&GPUF.box)GPUF.box.textContent=(on?'GPU':on2?'焼いて貼る':'今まで')+(window.gpuStat.lite?'・軽い画質':'')+'　コマ数 '+fps.toFixed(0)+'／秒　1こまの処理 '+p.toFixed(1)+' ms（うち計算 '+q.toFixed(1)+'）'+(on2?'　焼きなおし '+GPUS.stat.bakes:'')+(on?'　水兵の絵 '+Math.round(window.gpuStat.spr)+'・焼きなおし '+GPUS.stat.bakes:'');
  GPUF.n=0;GPUF.ms=0;GPUF.sm=0;GPUS.stat.spr=0;GPUS.stat.fwd=0;GPUF.t0=performance.now()},1000);
{let on=/[?&]fps\b/.test(location.search);try{if(localStorage.getItem('bsc_fps')==='1')on=true}catch(e){}if(on)addEventListener('load',()=>gpuFps(true))}
