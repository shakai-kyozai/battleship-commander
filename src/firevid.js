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
