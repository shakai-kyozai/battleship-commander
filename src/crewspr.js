// 2Dの水兵：全体図（1マス 40〜88px）でも、働く水兵を関節で動く体（rgDraw・RGM の手作りの動き）でかく（先生 2026-12-17「2D兵士の動きの改善にリソースを集中」「軽い画質でもなめらかに」）。
//   関節の体を毎こまかくと重い（Chromebook の軽い画質では使っていなかった）。そこで人ごとに小さな絵（1枚の大きなキャンバスのこま）にかいておき、
//   CSPR.fps 回／秒だけかきなおして（人ごとにずらす）、ほかのこまはその絵を貼る。動きは今までの2こまの切りかえより細かく、重さは少し。
//   かきなおしは drawCrew のはじめにまとめて行う（貼っている途中で同じキャンバスにかくと、そのたびに描画の待ちが起きて重い）。そのため新しい姿勢は1こまおくれて出る。
//   使うのは軽い画質（QL.lite）の、仕事の流れの部屋（CREWMO.rooms＝高画質で関節の体になる部屋）だけ。高画質は今までどおり毎こま直接かく。
//   近くの図（1マス RIG.k px 以上）は今までどおり毎こま直接かく。重くなりすぎたら（CSPR.slow ms のこまが続く）この戦いの間は使わない。光らせている人・おびえている人・回っている人・切れた体は今までの絵。
//   rgTry（game.js、crewmo.js が包んだもの）を包むので、files.json で crewmo.js のあと。
const CSPR={on:true,
  far:40,          // 1マスがこれ以上のときに使う（drawCrew の big と同じ。これより小さいと水兵は色の棒）
  fps:8,           // かきなおす回数／秒（10 だと Chromebook の軽い画質で重い。8 で今までより約1割の重さ）
  size:2.3,        // こまの大きさ＝水兵の高さ h のこの倍（道具・のばした手の分をあける）
  foot:.8,         // 足もとの高さ（こまの上から）
  max:96,          // こまの大きさの上限（px）
  W:640,H:640,     // 絵をためるキャンバスの大きさ（足りないときは cspGrow が広げる）
  slow:60,         // 1こまがこれ（ms）より長い（1秒に約16こまより少ない）のが 4 秒続いたら、この戦いの間はやめる
  n:0,ms:0,cw:0,owner:[],cv:null,x:null,off:false,rr:0};
const CSPS=new WeakMap();
function cspSt(m){let s=CSPS.get(m);if(!s){s={cell:null,fi:-1,seen:0,ok:false,due:false,args:null};CSPS.set(m,s)}return s}
function cspInit(cw){if(!CSPR.cv){CSPR.cv=document.createElement('canvas');CSPR.cv.width=CSPR.W;CSPR.cv.height=CSPR.H;CSPR.x=CSPR.cv.getContext('2d')}
  if(CSPR.cw!==cw){CSPR.cw=cw;const n=Math.floor(CSPR.W/cw)*Math.floor(CSPR.H/cw);for(const o of CSPR.owner)if(o){o.cell=null;o.ok=false}CSPR.owner=new Array(n).fill(null)}}
function cspGrow(){CSPR.W*=2;CSPR.H*=2;CSPR.cv.width=CSPR.W;CSPR.cv.height=CSPR.H;const cw=CSPR.cw;CSPR.cw=0;cspInit(cw)}
// 空いたこま。なければ、この図でまだかいていない人のうち、いちばん前にかいた人のこまをうばう（それでもなければキャンバスを広げる）
function cspCell(st){if(st.cell!=null&&CSPR.owner[st.cell]===st)return st.cell;const O=CSPR.owner;let best=-1,bs=1e9;
  for(let i=0;i<O.length;i++){const o=O[i];if(!o){best=i;break}if(o.seen<CSPR.n&&o.seen<bs){bs=o.seen;best=i}}
  if(best<0&&CSPR.W<2048){cspGrow();return cspCell(st)}if(best<0)return -1;
  const o=O[best];if(o){o.cell=null;o.ok=false}O[best]=st;st.cell=best;st.ok=false;return best}
function cspXY(st){const cw=CSPR.cw,per=Math.floor(CSPR.W/cw);return [(st.cell%per)*cw,Math.floor(st.cell/per)*cw]}
// 1人をこまにかく（_rt＝包む前の rgTry）
function cspRender(st,_rt){const [q,o,rid,h,cost,col,s]=st.args,cw=CSPR.cw,[cx,cy]=cspXY(st),fy=cw*CSPR.foot,A=CSPR.x,g0=g,k0=RIG.k,t0=performance.now();
  A.save();A.setTransform(1,0,0,1,0,0);A.clearRect(cx,cy,cw,cw);A.beginPath();A.rect(cx,cy,cw,cw);A.clip();A.setTransform(s,0,0,s,cx+cw/2-q.x*s,cy+fy-q.y*s);
  g=A;RIG.k=Math.min(k0,CSPR.far);let ok=false;try{ok=!!_rt(q,o,rid,h,cost,col)}catch(e){ok=false}finally{g=g0;RIG.k=k0;A.restore()}
  st.ok=ok;st.due=false;CSPR.ms+=performance.now()-t0;return ok}
let CSPRT=null;
{const _rt=rgTry;CSPRT=_rt;rgTry=function(q,o,rid,h,cost,col){
  if(!CSPR.on||CSPR.off||!S||!o||typeof QL==='undefined'||!(QL.lite||(typeof GPUS!=='undefined'&&GPUS.cap))||o.cs>=RIG.k||o.cs<CSPR.far||!q.w||q.w.rot||q.chunk)return _rt(q,o,rid,h,cost,col);
  {const R=S.SH&&S.SH.byId[rid];if(!R||typeof CREWMO==='undefined'||!CREWMO.rooms[R.t])return _rt(q,o,rid,h,cost,col)}
  const m=q.m;if(!m||(m.scare&&m.scare.until>S.t)||(typeof hlOn==='function'&&hlOn(m.id)))return _rt(q,o,rid,h,cost,col);
  const B=g.getTransform(),s=Math.hypot(B.a,B.b)||1,cw=Math.min(CSPR.max,Math.max(16,Math.ceil(h*s*CSPR.size)));
  cspInit(cw);const st=cspSt(m);st.seen=CSPR.n;if(cspCell(st)<0)return false;st.args=[q,o,rid,h,cost,col,s];
  const fi=Math.floor(S.t*CSPR.fps+((m.id*.618)%1));
  if(!st.ok){st.fi=fi;cspRender(st,_rt);return false}   // はじめての人：こまにかいて、このこまは今までの絵（次から貼る）
  if(st.fi!==fi){st.fi=fi;st.due=true}                   // かきなおしは次の drawCrew のはじめに
  const [cx,cy]=cspXY(st),fy=cw*CSPR.foot;g.drawImage(CSPR.cv,cx,cy,cw,cw,q.x-cw/2/s,q.y-fy/s,cw/s,cw/s);return true}}
{const _dc=drawCrew;drawCrew=function(o,mode){CSPR.n++;
  // かきなおす人数の上限（GPU の試しのとき＝GPUS.cspMax）：こまがおそい端末で、かきなおしが1こまに集まって、さらにおそくなるのをふせぐ。順番に回す（CSPR.rr）
  const mx=typeof GPUS!=='undefined'&&GPUS.cap?GPUS.cspMax:0;
  if(CSPR.on&&CSPRT){const O=CSPR.owner,N=O.length;let n=0;for(let j=0;j<N;j++){const i=(CSPR.rr+j)%N,st=O[i];if(st&&st.due&&st.args&&st.cell!=null){if(mx&&n>=mx){CSPR.rr=i;break}cspRender(st,CSPRT);n++}}if(!mx||n<mx)CSPR.rr=0}
  return _dc.apply(this,arguments)}}
// 重さの見張り：使っている間に、こまの間隔が CSPR.slow ms をこえるのが続いたらやめる（新しい戦いでもどす）
(function(){let l=0,bad=0,S0=null;const f=t=>{const d=l?t-l:0;l=t;if(typeof S!=='undefined'&&S!==S0){S0=S;CSPR.off=false;bad=0}
  if(CSPR.on&&!CSPR.off&&CSPR.n&&d>0&&d<500&&typeof QL!=='undefined'&&QL.lite&&!document.hidden){if(d>CSPR.slow)bad+=d;else bad=Math.max(0,bad-d*.5);if(bad>4000){CSPR.off=true;console.info('crewspr: 重いのでこの戦いの間はやめます')}}
  requestAnimationFrame(f)};requestAnimationFrame(f)})();
