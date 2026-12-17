// ===== 設計の画面の背景：製図板の上（先生「設計画面の背景は製図板の上みたいな感じに」2026-12-15） =====
// 木の製図板に方眼の製図用紙をテープでとめた見た目。絵は窓の大きさごとに一度だけオフスクリーンに作り、毎こまは drawImage 1回。
// 海は青い鉛筆の斜線とうすい色、喫水線は青いペンの線（game.js の dDraw から dsgSea を呼ぶ）。
const BOARD={c:null,key:'',M:14};
function bdH(i,s){const x=Math.sin(i*127.1+s*311.7)*43758.5453;return x-Math.floor(x)}
function bdMake(W,H){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),M=BOARD.M;
  // 木の板：茶色の地と、ゆれる木目
  x.fillStyle='#7b522f';x.fillRect(0,0,W,H);
  for(let i=0;i<140;i++){const y0=bdH(i,1)*H,a=.05+bdH(i,2)*.12,dark=bdH(i,3)<.6;x.strokeStyle=dark?`rgba(50,28,12,${a})`:`rgba(190,140,90,${a*.8})`;x.lineWidth=.6+bdH(i,4)*1.8;x.beginPath();
    for(let X=0;X<=W;X+=24){const y=y0+Math.sin(X*.004+i)*6+Math.sin(X*.017+i*2)*2;X?x.lineTo(X,y):x.moveTo(X,y)}x.stroke()}
  // 用紙の影
  x.fillStyle='rgba(0,0,0,.35)';x.fillRect(M+3,M+5,W-2*M,H-2*M);
  // 製図用紙（クリーム色）
  const pg=x.createLinearGradient(0,M,0,H-M);pg.addColorStop(0,'#f5f1e4');pg.addColorStop(1,'#ece5d2');x.fillStyle=pg;x.fillRect(M,M,W-2*M,H-2*M);
  // 方眼（細かい線と、5目ごとの太い線）
  x.save();x.beginPath();x.rect(M,M,W-2*M,H-2*M);x.clip();const s=14;
  for(let X=M,i=0;X<=W-M;X+=s,i++){x.strokeStyle=i%5?'rgba(60,120,150,.13)':'rgba(60,120,150,.3)';x.lineWidth=i%5?.7:1;x.beginPath();x.moveTo(X+.5,M);x.lineTo(X+.5,H-M);x.stroke()}
  for(let Y=M,i=0;Y<=H-M;Y+=s,i++){x.strokeStyle=i%5?'rgba(60,120,150,.13)':'rgba(60,120,150,.3)';x.lineWidth=i%5?.7:1;x.beginPath();x.moveTo(M,Y+.5);x.lineTo(W-M,Y+.5);x.stroke()}
  // 紙のむら・消しゴムのあと
  for(let i=0;i<26;i++){const r=40+bdH(i,7)*140,cx=M+bdH(i,8)*(W-2*M),cy=M+bdH(i,9)*(H-2*M),gr=x.createRadialGradient(cx,cy,0,cx,cy,r);gr.addColorStop(0,`rgba(${bdH(i,10)<.5?'255,255,250':'160,140,100'},${.05+bdH(i,11)*.06})`);gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(cx-r,cy-r,2*r,2*r)}
  // ふちの枠線（図面の外枠）
  x.strokeStyle='rgba(40,60,80,.55)';x.lineWidth=1.5;x.strokeRect(M+8.5,M+8.5,W-2*M-17,H-2*M-17);x.lineWidth=.6;x.strokeRect(M+12.5,M+12.5,W-2*M-25,H-2*M-25);
  x.restore();
  // 四すみのマスキングテープ
  const tape=(cx,cy,ang)=>{x.save();x.translate(cx,cy);x.rotate(ang);x.fillStyle='rgba(232,214,160,.82)';x.fillRect(-34,-10,68,20);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(-34,-10,68,5);
    x.strokeStyle='rgba(150,125,70,.35)';x.lineWidth=1;x.beginPath();for(let i=0;i<=8;i++){x.lineTo(-34+i*8.5,-10+(i%2?2:0))}x.stroke();x.beginPath();for(let i=0;i<=8;i++){x.lineTo(-34+i*8.5,10-(i%2?2:0))}x.stroke();x.restore()};
  tape(M+6,M+6,-.75);tape(W-M-6,M+6,.75);tape(M+6,H-M-6,.75);tape(W-M-6,H-M-6,-.75);
  BOARD.c=c}
// 表題欄（右上。左上は性能の札、右下は拡大のボタン）：図面らしさを出す。字は BIZ UDP明朝
function bdTitle(){const M=BOARD.M,nm=typeof shipNm==='function'?shipNm(DSG):'',w=nm?Math.max(300,Math.min(470,60+(Array.from(nm).length+7)*15)):300,h=58,x=CW-M-24-w,y=M+22;g.save();g.fillStyle='rgba(245,241,228,.92)';g.fillRect(x,y,w,h);g.strokeStyle='rgba(30,50,70,.75)';g.lineWidth=1.2;g.strokeRect(x+.5,y+.5,w,h);
  g.beginPath();g.moveTo(x+.5,y+26.5);g.lineTo(x+w,y+26.5);g.moveTo(x+170.5,y+26.5);g.lineTo(x+170.5,y+h);g.stroke();
  const mf="'BIZ UDPMincho','BIZ UDP明朝',serif",cn=typeof clsName==='function'?clsName(DSG.cls):'';g.fillStyle='rgba(25,40,60,.9)';g.font='bold 15px '+mf;g.fillText(typeof shipNm==='function'&&shipNm(DSG)?'「'+shipNm(DSG)+'」　'+cn:(cn||'')+'　船体断面図',x+10,y+19);
  g.font='12px '+mf;g.fillText('縮尺　1マス＝1区画',x+10,y+46);g.fillText('ユニット '+DSG.units.length+'こ',x+180,y+46);g.restore()}
function dsgBoard(){const k=CW+'x'+CH;if(BOARD.key!==k||!BOARD.c){BOARD.key=k;bdMake(CW,CH)}g.drawImage(BOARD.c,0,0);bdTitle()}
// 海（喫水線より下）：うすい青と、青い鉛筆の斜線。喫水線は青いペン
function dsgSea(wl){const M=BOARD.M,yL=wl.y+wl.tilt*(CW/2)/300,yR=wl.y-wl.tilt*(CW/2)/300;g.save();
  g.beginPath();g.moveTo(M,yL+(yR-yL)*M/CW);g.lineTo(CW-M,yR-(yR-yL)*M/CW);g.lineTo(CW-M,CH-M);g.lineTo(M,CH-M);g.closePath();g.clip();
  g.fillStyle='rgba(70,140,205,.2)';g.fillRect(0,0,CW,CH);
  g.strokeStyle='rgba(40,100,175,.22)';g.lineWidth=1;g.beginPath();const top=Math.min(yL,yR);for(let X=-CH;X<CW;X+=12){g.moveTo(X,CH);g.lineTo(X+(CH-top),top)}g.stroke();g.restore();
  g.save();g.strokeStyle='rgba(25,80,160,.9)';g.lineWidth=2;g.setLineDash([16,5,3,5]);g.beginPath();g.moveTo(M,yL);g.lineTo(CW-M,yR);g.stroke();g.setLineDash([]);
  g.font="bold 13px 'BIZ UDPMincho','BIZ UDP明朝',serif";g.fillStyle='rgba(25,80,160,.95)';g.fillText('▽ 喫水線',M+24,yL-6);g.restore()}
