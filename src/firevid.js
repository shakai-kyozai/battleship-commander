// ===== 火災の炎の絵（先生の炎のループ動画から切り出した連番。data/FIREV.js） =====
// 絵は 144×96 のこまを 8列にならべたもの（黒い背景はぬいてある）。根元が下のふち、炎が上へのびる。12fps で約4秒のつなぎ目のないループ。
// 作りなおすときは python3 tools/fire_vid.py <動画>。読めないときは game.js の前の炎（GPU の炎・しずくの形）にもどる。
// 使う所：艦内の部屋の火災（drawFire）・燃える水兵（gore の fire）・照準器の燃える敵艦（scopeShip）。見た目だけで、計算は変えていない。
const FIRV={im:null,ok:false};
if(typeof FIREV!=='undefined'){FIRV.im=new Image();FIRV.im.onload=()=>{FIRV.ok=true};FIRV.im.src=FIREV.src}
function firevOk(){return FIRV.ok&&FIRV.im.naturalWidth>0}
// x＝根元のまん中、y＝根元（床）、w・h＝絵の幅と高さ（px）、seed＝こまのずれ（炎ごとにちがう動き）、flip＝左右を返す、al＝濃さ
function firevDraw(x,y,w,h,seed,flip,al){if(!firevOk()||w<1||h<1)return false;const C=FIREV,t=(typeof S!=='undefined'&&S&&S.t!==undefined)?S.t:performance.now()/1000;
  const i=((Math.floor(t*C.fps+seed*7.31)%C.n)+C.n)%C.n,sx=(i%C.cols)*C.w,sy=Math.floor(i/C.cols)*C.h;
  const a0=g.globalAlpha;g.globalAlpha=a0*(al===undefined?1:al);
  if(flip){g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(FIRV.im,sx,sy,C.w,C.h,-w/2,-h,w,h);g.restore()}
  else g.drawImage(FIRV.im,sx,sy,C.w,C.h,x-w/2,y-h,w,h);
  g.globalAlpha=a0;return true}
// ===== 黒煙の上がる炎（先生の動画から切り出した連番。data/FIRESMK.js） =====
// 絵は 128×104 のこまを 6列（36こま・12fps・3秒のループ）。下のまん中が炎の根元、上へ黒い煙の柱。作りなおしは python3 tools/smoke_vid.py <動画>。
// 使う所：照準器の大破して燃える敵艦（scopeShip）と、艦内の図で外へ煙が出ている燃える区画（drawSmokeOut）。見た目だけ。
const FSMV={im:null,ok:false};
if(typeof FIRESMK!=='undefined'){FSMV.im=new Image();FSMV.im.onload=()=>{FSMV.ok=true};FSMV.im.src=FIRESMK.src}
function firesmkOk(){return FSMV.ok&&FSMV.im.naturalWidth>0}
// x＝炎の根元のまん中、y＝根元、w＝絵の幅（px。高さは絵の形のまま）、seed＝こまのずれ、flip＝左右を返す、al＝濃さ
// op（艦内の図の燃える区画だけ）：rot＝回す角度（船の傾きを打ち消す）、soft＝根元をぼかす（平らな下のふちを見せない）
function firesmkDraw(x,y,w,seed,flip,al,op){if(!firesmkOk()||w<2)return false;const C=FIRESMK,h=w*C.h/C.w,t=(typeof S!=='undefined'&&S&&S.t!==undefined)?S.t:performance.now()/1000;
  const i=((Math.floor(t*C.fps+seed*5.17)%C.n)+C.n)%C.n,sx=(i%C.cols)*C.w,sy=Math.floor(i/C.cols)*C.h;
  if(op)return fvSoftDraw('smk',FSMV.im,sx,sy,C.w,C.h,x,y,w,h,flip,al,op);
  const a0=g.globalAlpha;g.globalAlpha=a0*(al===undefined?1:al);
  if(flip){g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(FSMV.im,sx,sy,C.w,C.h,-w/2,-h*.98,w,h);g.restore()}
  else g.drawImage(FSMV.im,sx,sy,C.w,C.h,x-w/2,y-h*.98,w,h);
  g.globalAlpha=a0;return true}
// こまを小さなキャンバスに写し、下のふち（FVSOFT.b）を下へ行くほどうすく・下の左右（FVSOFT.s）もうすくしてから、根元のまわりに回してかく
// （動画の炎は下のふちが平らに切れているので、そのままでは屋根の上に板がのったように見えた）。キャンバスは絵の種類ごとに1枚
const FVSOFT={b:.24,s:.3,c:{}};
function fvSoftDraw(key,im,sx,sy,cw,ch,x,y,w,h,flip,al,op){let c=FVSOFT.c[key];if(!c){c=FVSOFT.c[key]=document.createElement('canvas');c.width=cw;c.height=ch}
  const q=c.getContext('2d');q.globalCompositeOperation='copy';q.drawImage(im,sx,sy,cw,ch,0,0,cw,ch);q.globalCompositeOperation='destination-out';
  const y0=ch*(1-FVSOFT.b),gb=q.createLinearGradient(0,y0,0,ch);gb.addColorStop(0,'rgba(0,0,0,0)');gb.addColorStop(1,'rgba(0,0,0,1)');q.fillStyle=gb;q.fillRect(0,y0,cw,ch-y0);
  const y1=ch*.62,sw=cw*FVSOFT.s;for(const L of[0,1]){const gs=q.createLinearGradient(L?cw:0,0,L?cw-sw:sw,0);gs.addColorStop(0,'rgba(0,0,0,.9)');gs.addColorStop(1,'rgba(0,0,0,0)');
    q.fillStyle=gs;const n=6,hh=(ch-y1)/n;for(let j=0;j<n;j++){q.globalAlpha=(j+1)/n;q.fillRect(L?cw-sw:0,y1+j*hh,sw,hh+.5)}q.globalAlpha=1}
  q.globalCompositeOperation='source-over';
  g.save();g.translate(x,y);if(op.rot)g.rotate(op.rot);if(flip)g.scale(-1,1);g.globalAlpha*=(al===undefined?1:al);
  g.drawImage(c,0,0,cw,ch,-w/2,-h*(1-FVSOFT.b*.55),w,h);g.restore();return true}
// ===== 撃墜された敵機の炎の尾（先生の「エンジンが火を噴く」動画から。data/PLFIRE.js） =====
// 絵は 160×82 のこまを 8列（47こま・12fps）。左はしが火の出口、右へ炎と黒い煙がのびる。撃墜から1回流し、そのあとは最後の loop こまをくり返す。
// 作りなおしは python3 tools/plane_fire.py <動画>。使う所：艦内の図の火を噴いて落ちる敵機（game.js drawAir）。見た目だけ。
const PLFV={im:null,ok:false};
if(typeof PLFIRE!=='undefined'){PLFV.im=new Image();PLFV.im.onload=()=>{PLFV.ok=true};PLFV.im.src=PLFIRE.src}
function plfireOk(){return PLFV.ok&&PLFV.im.naturalWidth>0}
// x,y＝機体（火の出口）、len＝尾の長さ（px）、ang＝尾がのびる向き（ラジアン。機体の進む向きの反対）、age＝撃墜からの秒、al＝濃さ
function plfireDraw(x,y,len,ang,age,al){if(!plfireOk()||len<2)return false;const C=PLFIRE,h=len*C.h/C.w;let i=Math.floor(Math.max(0,age)*C.fps);
  if(i>=C.n){const L=C.loop||12;i=C.n-L+((i-C.n)%L)}
  const sx=(i%C.cols)*C.w,sy=Math.floor(i/C.cols)*C.h;g.save();g.translate(x,y);g.rotate(ang);g.globalAlpha*=(al===undefined?1:al);
  g.drawImage(PLFV.im,sx,sy,C.w,C.h,-len*.06,-h/2,len,h);g.restore();return true}
// ===== 大きな炎と黒煙の柱（先生の縦の動画から。data/FIREBIG.js） =====
// 絵は 90×160 のこまを 8列（72こま・12fps・6秒のループ）。下のまん中が炎の根元。ふちは「うすい所から先に消える」処理で四角く見えないようにしてある。
// 作りなおしは python3 tools/fire_big.py <動画>。使う所：照準器のいちばん傷ついた敵艦（hf<.15）・艦内の図のとても強く燃える区画（fire≥75）。見た目だけ。
const FBGV={im:null,ok:false};
if(typeof FIREBIG!=='undefined'){FBGV.im=new Image();FBGV.im.onload=()=>{FBGV.ok=true};FBGV.im.src=FIREBIG.src}
function firebigOk(){return FBGV.ok&&FBGV.im.naturalWidth>0}
function firebigDraw(x,y,w,seed,flip,al,op){if(!firebigOk()||w<2)return false;const C=FIREBIG,h=w*C.h/C.w,t=(typeof S!=='undefined'&&S&&S.t!==undefined)?S.t:performance.now()/1000;
  const i=((Math.floor(t*C.fps+seed*9.13)%C.n)+C.n)%C.n,sx=(i%C.cols)*C.w,sy=Math.floor(i/C.cols)*C.h;
  if(op)return fvSoftDraw('big',FBGV.im,sx,sy,C.w,C.h,x,y,w,h,flip,al,op);
  const a0=g.globalAlpha;g.globalAlpha=a0*(al===undefined?1:al);
  if(flip){g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(FBGV.im,sx,sy,C.w,C.h,-w/2,-h*.985,w,h);g.restore()}
  else g.drawImage(FBGV.im,sx,sy,C.w,C.h,x-w/2,y-h*.985,w,h);
  g.globalAlpha=a0;return true}
// ===== 遠くで燃える船の炎と煙（先生の動画2本から船を外して切り出したもの。data/FIREFAR.js） =====
// a＝まっすぐ立ちのぼる炎と煙の柱（96×104）、b＝風で横へ流れる炎と煙（150×88。煙が右へ流れる形）。どちらも72こま・12fps のループ、下のふちが甲板。
// 作りなおしは python3 tools/fire_far.py a=動画1 b=動画2。使う所：照準器の大破した敵艦（scopeShip。2枚を重ねてかく）。見た目だけ。
const FFAR={};
if(typeof FIREFAR!=='undefined')for(const k in FIREFAR){const im=new Image();FFAR[k]={im,ok:false};im.onload=()=>{FFAR[k].ok=true};im.src=FIREFAR[k].src}
function firefarOk(k){const F=FFAR[k];return !!(F&&F.ok&&F.im.naturalWidth>0)}
// k＝'a'か'b'、x＝甲板の上のまん中、y＝甲板、w＝絵の幅（px）、flip＝左右を返す、al＝濃さ
function firefarDraw(k,x,y,w,seed,flip,al){if(!firefarOk(k)||w<2)return false;const C=FIREFAR[k],h=w*C.h/C.w,t=(typeof S!=='undefined'&&S&&S.t!==undefined)?S.t:performance.now()/1000;
  const i=((Math.floor(t*C.fps+seed*6.7)%C.n)+C.n)%C.n,sx=(i%C.cols)*C.w,sy=Math.floor(i/C.cols)*C.h,im=FFAR[k].im;
  g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.globalAlpha*=(al===undefined?1:al);g.drawImage(im,sx,sy,C.w,C.h,-w/2,-h*.97,w,h);g.restore();return true}
// 先生の轟沈の動画2本の連番（data/SINKBOOM.js）。a＝水面の火の玉→きのこ雲→黒い煙と白い輪、e＝動画2の奥の爆発（光と火のすそ。lighter で重ねる）、w＝動画2の手前の水面の波動（白い泡の輪）
// 1回だけ流す。x＝爆発の根もと（水平線）のまん中、y＝水平線、w＝絵の幅（px）、age＝爆発からの秒。終わったら false
const SBV={};
if(typeof SINKBOOM!=='undefined')for(const k in SINKBOOM){const im=new Image();SBV[k]={im,ok:false};im.onload=()=>{SBV[k].ok=true};im.src=SINKBOOM[k].src}
function sinkboomOk(k){const F=SBV[k];return !!(F&&F.ok&&F.im.naturalWidth>0)}
function sinkboomDraw(k,x,y,w,age,al,add){if(!sinkboomOk(k)||w<2||age<0)return false;const C=SINKBOOM[k],h=w*C.h/C.w,i=Math.floor(age*C.fps);if(i>=C.n)return false;
  const sx=(i%C.cols)*C.w,sy=Math.floor(i/C.cols)*C.h,fo=Math.min(1,(C.n-age*C.fps)/(C.n*.25));
  g.save();if(add)g.globalCompositeOperation='lighter';g.globalAlpha*=(al===undefined?1:al)*fo;g.drawImage(SBV[k].im,sx,sy,C.w,C.h,x-w/2,y-h*C.hy,w,h);g.restore();return true}
