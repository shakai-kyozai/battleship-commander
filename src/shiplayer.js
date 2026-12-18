// 艦内の図を別の層にして、何こまかに1回だけかく（先生 2026-12-18「抜本的な高速化」）。
// Chromebook の「重さを調べる」（1行ごとに読みなおし）：艦内の図をかかないと 30コマ、かくと 15〜18コマ。部屋の絵・水と火・水兵・影・細かさを
//   1つずつ外しても大きくは変わらない＝1つの重い物ではなく、艦内の図ぜんぶの量。そこで、艦内の図（整備の全体図 drawShip(MECH_BOX)）は
//   cv の下の別のキャンバス SHL.c にかき、SHL.n こまに1回だけかきなおす。ほかのこまは cv のその所を消すだけ（下の層が見える）。
//   cv の上の文字・ボタン・盤は今までどおり毎こま。計算は毎こま。かきなおさないこまは、艦内の図の動き（水兵・火・水）が止まって見える。
// 設定「艦内の図をかく回数」（localStorage bsc_shl：'1' 毎こま・'2'・'3'。はじめは毎こま）。GPU でかく・焼いて貼るが入のときは使わない。
const SHL={n:1,c:null,x:null,cnt:0,ret:null,shown:false,last:0};
// はじめの値：Chromebook は3こまに1回（先生の学校 Chromebook、きれいな画質：毎こま 3.8・2こまに1回 11.8・3こまに1回 20.3コマ。3こまに1回でも艦内の図のかきなおしは1秒に約7回で、2こまに1回（約6回）と同じかそれ以上）。ほかは毎こま
try{const v=localStorage.getItem('bsc_shl');if(v)SHL.n=Math.max(1,Math.min(4,+v||1));else if(typeof QL_CROS!=='undefined'&&QL_CROS)SHL.n=3}catch(e){}
function shlSet(n,save){SHL.n=Math.max(1,Math.min(4,+n||1));SHL.ret=null;if(save!==false)try{localStorage.setItem('bsc_shl',String(SHL.n))}catch(e){}}
function shlShow(on){if(SHL.shown===on)return;SHL.shown=on;if(SHL.c)SHL.c.style.visibility=on?'':'hidden';if(!on)SHL.ret=null}
function shlMake(){if(SHL.c)return;const M=$('main'),c=document.createElement('canvas');c.width=CW;c.height=CH;
  c.style.cssText='position:absolute;left:0;top:0;width:'+CW+'px;height:'+CH+'px;pointer-events:none;z-index:0;visibility:hidden';M.insertBefore(c,cv);
  if(typeof rsCanvas==='function')rsCanvas(c);SHL.c=c;SHL.x=c.getContext('2d')}
{const _d=drawShip;drawShip=function(box,mode){
  const use=SHL.n>1&&box===MECH_BOX&&scr==='battle'&&S&&!S.blow&&!(typeof GPUS!=='undefined'&&(GPUS.want||GPUS.b2d))&&!(typeof DIAG!=='undefined'&&DIAG.ship);
  if(!use){shlShow(false);return _d(box,mode)}
  shlMake();const F=g,BG={x:0,y:0,w:CW,h:box.y+box.h};
  F.save();F.setTransform(1,0,0,1,0,0);F.clearRect(BG.x,BG.y,BG.w,BG.h);F.restore();   // cv のその所は消す（下の層の艦内の図が見える）
  SHL.cnt++;if(SHL.shown&&SHL.ret&&SHL.cnt%SHL.n!==0)return SHL.ret;
  const L=SHL.x;if(SHL.c.width!==CW||SHL.c.height!==CH){SHL.c.width=CW;SHL.c.height=CH;SHL.c.style.width=CW+'px';SHL.c.style.height=CH+'px'}
  L.setTransform(1,0,0,1,0,0);L.clearRect(0,0,CW,CH);L.globalAlpha=1;L.globalCompositeOperation='source-over';L.shadowBlur=0;L.filter='none';
  if(typeof seaGL!=='function'||!seaGL()){L.fillStyle='#7fb2d6';L.fillRect(BG.x,BG.y,BG.w,BG.h)}   // 空の色（drawMech が cv にぬった色）
  {const M=F.getTransform();L.setTransform(M)}
  g=L;let r;try{r=_d(box,mode)}finally{g=F}
  SHL.ret=r;shlShow(true);return r}}
// 戦闘の外・ほかの役の画面では層を隠す
{const _fr=frame;frame=function(ts){const b=SHL.cnt;const r=_fr(ts);if(SHL.shown&&SHL.cnt===b&&last!==SHL.last)shlShow(false);SHL.last=last;return r}}
// 設定の画面：「艦内の図をかく回数」
(function(){if(typeof setPanel!=='function')return;const _sp=setPanel;setPanel=function(show){_sp(show);const P=$('setP');
  if(P&&!$('setShl')){const box=P.querySelector('.setb'),at=$('setGpu');if(!box||!at)return;const d=document.createElement('label');d.id='setShl';d.className='setr';d.style.marginTop='12px';
    d.innerHTML='<span><b>艦内の図をかく回数</b><small>整備の艦内の図を何こまに1回かくか。へらすと軽くなりますが、水兵や火の動きがかくかくします（GPU でかく・焼いて貼るが入のときは毎こま）</small></span><select id="setShlS"><option value="1">毎こま</option><option value="2">2こまに1回</option><option value="3">3こまに1回</option></select>';
    box.insertBefore(d,at);$('setShlS').onchange=e=>shlSet(e.target.value)}
  const s=$('setShlS');if(s)s.value=String(SHL.n)}})();
