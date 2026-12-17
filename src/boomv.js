// ===== 砲弾の直撃の爆発（先生の素材。data/BOOMV.js＝爆発して金属片が飛び散り、火の玉が黒い煙になって収まるまでの連番36こま） =====
// 黒い背景は明るさでぬいてある（暗い煙も少し残る）。こまの時刻は BOOMV.ts（はじめの1秒は細かく、あとは粗く）。
// かく所：艦内の図の被弾（game.js の pxBoom＝PixiJS の層 'vid'、PixiJS がないときは pxFallback）と、照準器で敵艦に命中した所（scopeSplash）。
// 見た目だけで、計算は変えていない。数は BVCFG。
const BVCFG={inShip:false,/* 艦内の図の着弾にもこの動画を使うか（先生 2026-12-17：絵が荒いので切った。照準器の命中は使う） */speed:1.4,/* 動画を何倍の速さで流すか */ship:3.4,/* 艦内の図：絵の幅＝マスの大きさ×これ×大きさ（誘爆・爆弾で大きい） */scope:96,/* 照準器：絵の幅（遠さで縮む前） */fade:.25/* 終わりの何割で消えていくか */};
const BV={im:null,tex:null};
if(typeof BOOMV!=='undefined'){BV.im=new Image();BV.im.src=BOOMV.src}
function bvOk(){const im=BV.im;return !!im&&im.complete&&im.naturalWidth>0}
// 動画の時刻 t（秒）→ こまの番号（終わったら -1）と濃さ
function bvAt(t){const C=BOOMV,T=C.ts,end=T[T.length-1]+(T[T.length-1]-T[T.length-2]);if(t<0||t>=end)return null;
  let i=0;while(i+1<C.n&&T[i+1]<=t)i++;const f=t/end,al=f>1-BVCFG.fade?(1-f)/BVCFG.fade:1;return {i,al}}
// 2D：x,y＝爆発の中心、w＝絵の幅（px）、a＝爆発からの秒、flip＝左右を返す
function bvDraw(x,y,w,a,al,flip){if(!bvOk())return false;const F=bvAt(a*BVCFG.speed);if(!F)return true;const C=BOOMV,h=w*C.h/C.w;
  g.save();g.globalCompositeOperation='source-over';g.globalAlpha=(al===undefined?1:al)*F.al;g.translate(x,y);if(flip)g.scale(-1,1);
  g.drawImage(BV.im,(F.i%C.cols)*C.w,Math.floor(F.i/C.cols)*C.h,C.w,C.h,-w/2,-h/2,w,h);g.restore();return true}
// PixiJS：こまごとの絵と、煙と光の間の層 'vid' を一度だけ作る
function bvPxReady(){if(BV.tex)return true;if(!bvOk()||typeof PXF==='undefined'||!PXF.ok)return false;
  try{const C=BOOMV,P=PX_LIB;BV.tex=[];for(let i=0;i<C.n;i++){const c=document.createElement('canvas');c.width=C.w;c.height=C.h;c.getContext('2d').drawImage(BV.im,(i%C.cols)*C.w,Math.floor(i/C.cols)*C.h,C.w,C.h,0,0,C.w,C.h);PXF.T['bv'+i]=P.Texture.from(c)}
    const L=new P.Container();PXF.clip.addChildAt(L,PXF.clip.getChildIndex(PXF.L.glow));PXF.L.vid=L;return true}catch(e){console.warn('爆発の絵',e);BV.tex=null;BV.im=null;return false}}
// pxBoom から呼ぶ：1つの被弾（年齢 a 秒）の動画のこま。かいたら true（そのときは前の火の玉をかかない）
function bvPx(b,X,Y,k,big,a,id){if(!BVCFG.inShip||!bvPxReady())return false;const F=bvAt(a*BVCFG.speed);if(!F)return a>0;
  const s=pxSpr('vid','bv'+F.i),w=k*BVCFG.ship*big,fl=pxh(id,777)<.5?-1:1;s.position.set(X,Y-k*.15);s.scale.set(fl*w/BOOMV.w,w/BOOMV.w);s.rotation=(pxh(id,778)-.5)*.5;s.alpha=F.al;return true}
