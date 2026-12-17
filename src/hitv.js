// ===== 艦内の直撃のさく裂（先生の素材「艦内の区画で砲弾がさく裂する」動画2本＋「火の玉と破片」の動画1本。data/HITV.js＝連番×3、tools/hit_vid.py） =====
// 床の上でさく裂 → 破片が横へ飛び → 火の玉が黒い煙になって部屋をうめる。絵の下のはしが床（HITV.fy）。
// 被弾ごとに3本のどれかを使い、左右もときどき返す。艦内の図の被弾（game.js の pxBoom＝PixiJS の層 'hit'、
// PixiJS がないとき・軽い画質は pxFallback）でかく。照準器の命中は今までどおり BOOMV（boomv.js）。見た目だけ。
const HVCFG={on:false,/* 艦内の着弾に動画を使うか（先生 2026-12-17：絵が荒いので、いったん切って前の描画の爆発にもどした。もどすときは true にして、files.json の hitv.js の前に data/HITV.js を足す） */speed:1.3,/* 動画を何倍の速さで流すか（8秒→約6秒） */sp:[1,1,.8],/* 動画ごとにさらに掛ける（3本目は4秒と短いのでゆっくり） */w:3.6,/* 絵の幅＝マスの大きさ×これ×大きさ（誘爆・爆弾で大きい） */fade:.3,/* 終わりの何割で消えていくか */lift:.0/* 床から何マス上げるか */};
const HVX={im:[],tex:false};
if(typeof HITV!=='undefined')HVX.im=HITV.v.map(v=>{const im=new Image();im.src=v.src;return im});
function hvOk(i){const im=HVX.im[i];return !!im&&im.complete&&im.naturalWidth>0}
// 動画の時刻 t（秒）→ こまの番号（終わったら null）と濃さ
function hvAt(t,v){const T=v.ts||HITV.ts,n=v.n,end=T[n-1]+(T[n-1]-T[n-2]);if(t<0||t>=end)return null;
  let i=0;while(i+1<n&&T[i+1]<=t)i++;const f=t/end,al=f>1-HVCFG.fade?(1-f)/HVCFG.fade:1;return {i,al}}
const hvPick=seed=>{const s=Math.abs(Math.floor(seed||0));return {v:s%HITV.v.length,fl:(Math.floor(s/2)%2)?-1:1}};
// 2D：x＝中心、yb＝床の高さ、w＝絵の幅（px）、a＝さく裂からの秒
function hvDraw(x,yb,w,a,seed){if(!HVCFG.on||typeof HITV==='undefined')return false;const P=hvPick(seed);if(!hvOk(P.v))return false;const F=hvAt(a*HVCFG.speed*(HVCFG.sp[P.v]||1),HITV.v[P.v]);if(!F)return true;
  const C=HITV,h=w*C.h/C.w;g.save();g.globalCompositeOperation='source-over';g.globalAlpha=F.al;g.translate(x,yb);g.scale(P.fl,1);
  g.drawImage(HVX.im[P.v],(F.i%C.cols)*C.w,Math.floor(F.i/C.cols)*C.h,C.w,C.h,-w/2,-h*C.fy,w,h);g.restore();return true}
// PixiJS：こまごとの絵と、煙と光の間の層 'hit' を一度だけ作る
function hvPxReady(){if(HVX.tex)return true;if(typeof HITV==='undefined'||!HVX.im.length||!HVX.im.every((_,i)=>hvOk(i))||typeof PXF==='undefined'||!PXF.ok)return false;
  try{const C=HITV,P=PX_LIB;HITV.v.forEach((v,k)=>{for(let i=0;i<v.n;i++){const c=document.createElement('canvas');c.width=C.w;c.height=C.h;c.getContext('2d').drawImage(HVX.im[k],(i%C.cols)*C.w,Math.floor(i/C.cols)*C.h,C.w,C.h,0,0,C.w,C.h);PXF.T['hv'+k+'_'+i]=P.Texture.from(c)}});
    const L=new P.Container();PXF.clip.addChildAt(L,PXF.clip.getChildIndex(PXF.L.glow));PXF.L.hit=L;HVX.tex=true;return true}catch(e){console.warn('さく裂の絵',e);HVX.im=[];return false}}
// pxBoom から呼ぶ：1つの被弾（年齢 a 秒）のこま。かいたら true（そのときは前の火の玉の動画をかかない）
function hvPx(b,X,fl,k,big,a){if(!HVCFG.on||!hvPxReady())return false;const P=hvPick(b.seed*7+3),F=hvAt(a*HVCFG.speed*(HVCFG.sp[P.v]||1),HITV.v[P.v]);if(!F)return a>0;
  const s=pxSpr('hit','hv'+P.v+'_'+F.i),w=k*HVCFG.w*big,C=HITV;s.anchor.set(.5,C.fy);s.position.set(X,fl-k*HVCFG.lift);s.scale.set(P.fl*w/C.w,w/C.w);s.alpha=F.al;return true}
