// ===== 海軍ごとの見た目（士官・水兵の衣装）と水兵の名前、キャラメイク =====
// 海軍のキー（wald・albe・vest・volg・hino・lute）と説明・長所短所は navy.js と DATA.navy が持つ。
// このファイルは、キーで引く「見た目」と「名前」の表と、それをかくコード、メニューのキャラメイクの画面だけを持つ。
// 衣装の決まり：帯の色＝班の色（水兵）・役の色（士官）。帽子の形・服の色・えり・記章が海軍ごとにちがう。
// どれも架空の海軍。実在の国の旗・紋章はかかない。
// 先生が書きかえる表：NAVY_LOOK（色と形）と NAVY_NAMES（名前・出身・経歴）。

// ---------- 見た目の表 ----------
// sailor 水兵（top 上着・leg ズボン・collar セーラーえり・stripe えりの白線の数・under しまのシャツの色・shirt えりのないシャツ）
//   cap＝帽子（t: flat 平たい水兵帽 / dixie 白い丸帽、crown 色、top 白い上おおい、tails 後ろのリボン、pom 上の玉の色、pipe 白いふち）
// cover 機関・ポンプのつなぎ　helmet 鉄かぶと（t 形・col 色）
// officer 士官（st: db 2列ボタン / sb 1列ボタン / stand つめえり、rows ボタンの段、boards 肩章の色、cap 制帽：crown 色・high 高い前・badge 記章）
// people はだの色と髪の色の組（水兵の番号で3つを順に使う）
const NAVY_LOOK={
  wald:{sailor:{top:'#1f2a44',leg:'#1c2740',collar:'#2b3f6b',stripe:3,cap:{t:'flat',crown:'#1c2540',tails:1}},
    cover:{top:'#5a646e',leg:'#4d5761'},helmet:{t:'stahl',col:'#5b646b'},
    officer:{top:'#1a2136',leg:'#1a2136',st:'db',rows:4,cap:{crown:'#f4f4f0',high:1,badge:'wreath'}},
    people:[['#f6d2b3','#b08a4a'],['#fbe5d3','#5e3d26'],['#e5b48a','#3a2a20']]},
  albe:{sailor:{top:'#1c2740',leg:'#1a2338',collar:'#35558a',stripe:3,cap:{t:'flat',crown:'#1a2238',top:'#f4f4f0'}},
    cover:{top:'#33415a',leg:'#2c3950'},helmet:{t:'brodie',col:'#6a7279'},
    officer:{top:'#191f33',leg:'#191f33',st:'db',rows:3,cap:{crown:'#f4f4f0',badge:'crown'}},
    people:[['#fbe5d3','#7c5534'],['#f6d2b3','#9a4a2a'],['#e5b48a','#231c19']]},
  vest:{sailor:{top:'#7fa3c7',leg:'#3a4f73',shirt:1,cap:{t:'dixie'}},
    cover:{top:'#4a628a',leg:'#42587c'},helmet:{t:'m1',col:'#59667a'},
    officer:{top:'#b39b6b',leg:'#a89062',st:'sb',shirt:'#dccfa6',boards:'#16181d',cap:{crown:'#b8a273',badge:'disc'}},
    people:[['#f6d2b3','#7c5534'],['#8f5b3c','#231c19'],['#e5b48a','#3a2a20']]},
  volg:{sailor:{top:'#1b2236',leg:'#191f30',collar:'#2f4f86',stripe:3,under:'#2d4a80',cap:{t:'flat',crown:'#15192a',tails:1,pipe:1}},
    cover:{top:'#4a5560',leg:'#414b55'},helmet:{t:'ssh',col:'#4e5a4c'},
    officer:{top:'#181d2e',leg:'#181d2e',st:'db',rows:3,boards:'#c9a646',cap:{crown:'#f4f4f0',badge:'star'}},
    people:[['#fbe5d3','#b08a4a'],['#f6d2b3','#5e3d26'],['#e5b48a','#231c19']]},
  hino:{sailor:{top:'#263a5e',leg:'#22304a',collar:'#263a5e',stripe:1,cap:{t:'flat',crown:'#1b2338'}},
    cover:{top:'#a9a797',leg:'#9b9989'},helmet:{t:'t90',col:'#555d62'},
    officer:{top:'#1b2338',leg:'#1b2338',st:'stand',cap:{crown:'#1b2338',badge:'anchor'}},
    people:[['#f6d2b3','#231c19'],['#e5b48a','#231c19'],['#c48b5f','#3a2a20']]},
  lute:{sailor:{top:'#22305a',leg:'#1f2a4c',collar:'#8fb4dc',stripe:3,under:'#22305a',cap:{t:'flat',crown:'#1c2748',top:'#f4f4f0',pom:'#c8322c'}},
    cover:{top:'#3f5f8f',leg:'#385583'},helmet:{t:'adrian',col:'#56627a'},
    officer:{top:'#1a2238',leg:'#1a2238',st:'db',rows:3,cap:{crown:'#1a2238',badge:'anchor2',gold:1}},
    people:[['#f6d2b3','#3a2a20'],['#e5b48a','#231c19'],['#fbe5d3','#7c5534']]}
};
// ---------- 名前の表 ----------
// 名前は、よくある姓と名をその場で組み合わせて作る（実在の人ではありません）。有名な提督と同じ姓は入れない。
// hino は game.js の CID（もとの表）をそのまま使うので、ここには書かない。
// 出身は、造語の地名にしない（先生 2026-12-14：カタカナの造語は使わない）。「北の港町」のような言い方にする。
const NL_BIO=['漁村の生まれで、泳ぎが得意です。','工場で旋盤工をしていました。','農家の三男で、力持ちです。','鍛冶屋の息子で、手先が器用です。','商業学校を出て志願しました。','前の艦で火災を経験しています。','父も船乗りでした。','郵便配達をしていました。','大工の見習いでした。','炭鉱で働いていました。','パン屋の店員でした。','造船所で鋲（びょう）を打っていました。'];
const NAVY_NAMES={
  wald:{sei:['ミュラー','シュミット','シュナイダー','フィッシャー','ヴェーバー','マイヤー','ヴァーグナー','ベッカー','シュルツ','ホフマン','コッホ','バウアー','リヒター','クライン','ヴォルフ','シュレーダー','ノイマン','シュヴァルツ','ツィンマーマン','ブラウン','クリューガー','ハルトマン','ランゲ','ヴェルナー','クラウゼ','レーマン','ケーラー','ヘルマン','ケーニヒ','フックス'],
    mei:['ハンス','カール','フリッツ','ヴィルヘルム','オットー','パウル','エルンスト','ハインリヒ','ヴァルター','クルト','ゲオルク','ルートヴィヒ','ヨハン','フランツ','マックス','エーリヒ','ギュンター','ヘルムート','ルドルフ','アルフレート','ゲルハルト','ホルスト','ヨーゼフ','ブルーノ','エミール','グスタフ','ディーター','ウーヴェ','ペーター','ハイン'],
    from:['北の港町','鉱山の町','森の村','川ぞいの工業都市','山あいの村','首都','湖のほとりの町','海辺の漁村','平野の農村','国境の町'],
    bio:NL_BIO.concat(['ビール工場で樽（たる）を運んでいました。','製鉄所で働いていました。'])},
  albe:{sei:['スミス','ジョーンズ','テイラー','ブラウン','ウィリアムズ','ウィルソン','ジョンソン','デイヴィス','ロビンソン','ライト','トンプソン','エヴァンズ','ウォーカー','ホワイト','ロバーツ','グリーン','ホール','ウッド','ジャクソン','クラーク','ハリス','クーパー','ウォード','モリス','ターナー','ベイカー','パーカー','ベネット','カーター','ヒューズ'],
    mei:['ジョン','ウィリアム','ジョージ','トーマス','ジェームズ','アーサー','フレデリック','アルバート','チャールズ','ヘンリー','アーネスト','ハロルド','ウォルター','エドワード','アルフレッド','ハーバート','シドニー','レナード','スタンリー','レジナルド','フランク','パーシー','セシル','ノーマン','ロナルド','ダグラス','エリック','ケネス','デニス','バジル'],
    from:['南の港町','炭鉱の谷','島の漁村','紡績の町','首都の下町','北の高地の村','造船の町','丘の牧場の村','川ぞいの市場町','西の岬の村'],
    bio:NL_BIO.concat(['港で石炭の荷あげをしていました。','紡績工場で機械の番をしていました。'])},
  vest:{sei:['ジョンソン','ミラー','アンダーソン','ムーア','マーティン','トンプソン','ガルシア','マルティネス','ロビンソン','ルイス','リー','ウォーカー','ヤング','アレン','ヘルナンデス','スコット','ベイカー','アダムズ','キャンベル','ミッチェル','コリンズ','スチュワート','サンチェス','マーフィー','クック','ロジャース','モーガン','ピーターソン','コワルスキー','オブライエン'],
    mei:['ジェームズ','ロバート','ジョン','ウィリアム','リチャード','チャールズ','ジョセフ','ドナルド','ジャック','ハロルド','ポール','レイモンド','ユージーン','ウォルター','ヘンリー','アール','ラルフ','ハワード','フランク','クラレンス','ルイス','エディ','ビリー','トミー','ハリー','フレッド','スタンリー','アンソニー','メルヴィン','ウェイン'],
    from:['東海岸の港町','大平原の農場','西海岸の港町','製鉄の町','南部の綿花の町','五大湖のほとりの町','山あいの鉱山町','砂漠の町','大河ぞいの町','北の森の町'],
    bio:NL_BIO.concat(['牧場で牛を追っていました。','自動車工場で組み立てをしていました。'])},
  volg:{sei:['イワノフ','スミルノフ','ポポフ','ソコロフ','レベデフ','コズロフ','ノヴィコフ','モロゾフ','ペトロフ','ヴォルコフ','ソロヴィヨフ','ヴァシリエフ','ザイツェフ','パヴロフ','セミョーノフ','ゴルベフ','ヴィノグラードフ','ボグダノフ','ヴォロビヨフ','フョードロフ','ミハイロフ','ベリャーエフ','タラソフ','ベロフ','コマロフ','オルロフ','キセリョフ','アンドレーエフ','シェフチェンコ','ボンダレンコ'],
    mei:['イワン','ニコライ','アレクセイ','セルゲイ','ミハイル','ワシーリー','ピョートル','アレクサンドル','ドミトリー','パーヴェル','グリゴリー','フョードル','アンドレイ','ウラジーミル','ヴィクトル','ボリス','コンスタンチン','ステパン','セミョーン','エゴール','アナトーリー','レオニード','ユーリー','ゲンナジー','ヤーコフ','チモフェイ','マトヴェイ','ザハール','ニキータ','アルカージー'],
    from:['大河のほとりの村','針葉樹林の町','草原の村','北の港町','鉱山の町','首都','黒土の農村','山あいの村','湖のほとりの町','東の果ての港町'],
    bio:NL_BIO.concat(['集団農場でトラクターを動かしていました。','川の船の水夫でした。'])},
  lute:{sei:['マルタン','ベルナール','デュボワ','トマ','ロベール','リシャール','プティ','デュラン','ルロワ','モロー','シモン','ローラン','ルフェーヴル','ミシェル','ダヴィド','ベルトラン','ルー','ヴァンサン','フルニエ','モレル','ジラール','メルシエ','デュポン','ランベール','ボネ','ルグラン','ガルニエ','フォール','ルソー','ゲラン'],
    mei:['ジャン','ピエール','ルイ','アンドレ','マルセル','ルネ','アンリ','ジョルジュ','ポール','ロジェ','シャルル','モーリス','レイモン','リュシアン','エミール','ジョゼフ','フェルナン','アルベール','ガストン','レオン','イヴ','ジャック','クロード','エティエンヌ','フランソワ','ギー','アルマン','マチュー','ジュール','オーギュスト'],
    from:['南の海辺の町','ぶどう畑の村','首都','北の炭鉱の町','西の港町','山あいの村','川ぞいの古い町','麦畑の農村','岬の漁村','東の国境の町'],
    bio:NL_BIO.concat(['ぶどう畑で働いていました。','港の食堂で料理をしていました。'])}
};

// ---------- いまの海軍 ----------
const NLK={force:null,pv:null,looks:{}};
function nlNavy(){let k=NLK.force;try{if(!k&&typeof S!=='undefined'&&S&&S.nv)k=S.nv;if(!k&&typeof navyKey==='function')k=navyKey();if(!k)k=localStorage.getItem('bsc_navy')}catch(e){}
  return NAVY_LOOK[k]?k:(typeof DATA!=='undefined'&&DATA.navy&&NAVY_LOOK[DATA.navy.def]?DATA.navy.def:'hino')}

// ---------- 自分の姿（キャラメイク。avatar.js＝ソーシャルトレイルと同じ顔・髪型） ----------
// 保存：localStorage 'bsc_avatar'（顔 face・髪型 hair・前髪 bang・髪の色 hc・はだ skin・めがね gls・まつげ lash・そばかす frk・足した髪の色 hx）
const NL_HX=[null,['金','#c9a45c'],['赤茶','#9a4a2a'],['灰','#8d9096']];   // avatar.js の4色に足した髪の色（hx 1〜3）
const NLA={mine:undefined,imgs:{},ver:0,onload:null};
const NL_HAIR=1;   // 髪型は1種類（avatar.js の「ふつう」。先生 2026-12-14「ヘアスタイルは一種類でよい。髪色だけ」）
const NL_KEYS=['face','hair','bang','hc','skin','gls','lash','frk','hx'];
const NL_MORE={mf:7,jaw:4,brd:4,scar:2};   // こちらで足した項目（軍人らしい表情・輪郭・ひげ・傷）と、えらべる数
function nlClean(o){if(!o||typeof o!=='object'||typeof TrailAvatar==='undefined')return null;const n=TrailAvatar.normalize(Object.assign({},o,{hat:3,wear:5,eq:null})),a={};
  for(const k of NL_KEYS)if(k!=='hx'&&n[k]!=null)a[k]=n[k];a.hair=NL_HAIR;delete a.bang;const hx=Math.floor(Number(o.hx));if(hx>=1&&hx<NL_HX.length)a.hx=hx;
  for(const k in NL_MORE){const v=Math.floor(Number(o[k]));if(v>=1&&v<NL_MORE[k])a[k]=v}return a}
function nlParse(s){try{return nlClean(typeof s==='string'?JSON.parse(s):s)}catch(e){return null}}
function nlMine(){if(NLA.mine===undefined){let s=null;try{s=localStorage.getItem('bsc_avatar')}catch(e){}NLA.mine=s?nlParse(s):null}return NLA.mine}
function nlMyAvStr(){const a=nlMine();return a?JSON.stringify(a):''}
function nlSaveMine(a){NLA.mine=a?nlClean(a):null;try{if(NLA.mine)localStorage.setItem('bsc_avatar',JSON.stringify(NLA.mine));else localStorage.removeItem('bsc_avatar')}catch(e){}NLA.ver++}
const nlAvT=a=>Object.assign({},a,{hat:3,wear:5,pants:1,pack:0,hc:a.hx?3:(a.hc==null?1:a.hc)});
const nlHairCol=a=>a.hx?NL_HX[a.hx][1]:TrailAvatar.colors.hc[a.hc==null?1:a.hc];
const nlFixCol=(s,a)=>a.hx?s.split(TrailAvatar.colors.hc[3]).join(NL_HX[a.hx][1]):s;
// 顔のない頭（髪・耳・ほお・そばかすだけ）：avatar.js の頭の絵を3つの表情で作り、同じ所だけを残す（表情の部分が落ちる）。めがねは外しておき、こちらでかく
function nlNoFace(a){const h=f=>TrailAvatar.rig(Object.assign(nlAvT(a),{face:f,gls:0,lash:0})).front.head,A=h(0),B=h(6),C=h(8);let i=0,j=0;
  while(i<A.length&&A[i]===B[i]&&A[i]===C[i])i++;i=A.lastIndexOf('<',i);while(j<A.length-i&&A[A.length-1-j]===B[B.length-1-j]&&A[A.length-1-j]===C[C.length-1-j])j++;
  const k=A.indexOf('<',A.length-j);return A.slice(0,i)+(k<0?'</g>':A.slice(k))}
// 頭の絵（前 F・後ろ B・顔なし N）を 4倍の大きさのキャンバスに作っておく。できるまでは null（そのあいだは、もとの顔でかく）
function nlHeadImg(a,v){const key=JSON.stringify(a)+v;let e=NLA.imgs[key];if(e)return e.c;e=NLA.imgs[key]={c:null};
  try{const R=TrailAvatar.rig(nlAvT(a)),svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" width="400" height="480">'+nlFixCol(v==='B'?R.back.head:v==='N'?nlNoFace(a):R.front.head,a)+'</svg>',im=new Image();
    im.onload=()=>{const c=document.createElement('canvas');c.width=400;c.height=480;c.getContext('2d').drawImage(im,0,0,400,480);e.c=c;NLA.ver++;if(NLA.onload)NLA.onload()};
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}catch(err){}
  return null}
// この士官（衣装 cost・役の色 col）の姿のデータ。自分の役の士官＝自分の姿。通信のときは、その役の人が送ってきた姿
function nlWho(cost,col){if(typeof CA_OFF==='undefined'||cost!==CA_OFF||typeof TrailAvatar==='undefined')return null;if(NLK.pv)return NLK.pv.av;
  try{const r=ROLES.find(r=>PCCOL[r]===col);if(!r)return null;
    if(typeof NET!=='undefined'&&NET.live){const u=NET.roles&&NET.roles[r];if(!u)return null;if(u===NET.uid)return nlMine();const m=NET.mem&&NET.mem[u];if(!m||!m.av)return null;return m._av&&m._avs===m.av?m._av:(m._avs=m.av,m._av=nlParse(String(m.av).slice(0,300)))}
    return r===role?nlMine():null}catch(e){return null}}
// 焼いた絵を使い回すときの名前に足す文字（海軍と、姿のデータ）
function nlTag(cost,col){const a=nlWho(cost,col);return '|'+nlNavy()+(a?'|'+JSON.stringify(a)+NLA.ver:'')}

// ---------- かく（座標は game.js の rgDraw と同じ：胴は足もとが原点、頭は頭の中心が原点。v＝F 前・B 後ろ・S 横（右向き）） ----------
const nlPoly=(g,a)=>{g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath()};
const nlLine=(g,a)=>{g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.stroke()};
const NL_GOLD='#d9b45a',NL_WHITE='#eef0f2';
function nlTorso(g,L,cost,col,v,bake){const b=cost.body;g.lineCap='round';g.lineJoin='round';
  if(b==='jumper'){const J=L.sailor;
    if(bake){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-21,-26,42,3)}
    if(J.shirt){// えりのあるシャツ（作業服）。班の色は胸のポケット
      if(v==='F'){g.fillStyle='#f2f2ee';nlPoly(g,[-6,-59,6,-59,0,-52]);g.fill();g.fillStyle=caDark(J.top,1.18);nlPoly(g,[-12,-57,-6,-60,0,-51,-4,-47]);g.fill();nlPoly(g,[12,-57,6,-60,0,-51,4,-47]);g.fill();
        g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=1.3;nlLine(g,[0,-50,0,-22]);g.fillStyle='#e8eef4';for(const y of [-44,-36,-29]){g.beginPath();g.arc(0,y,1.2,0,7);g.fill()}
        g.fillStyle=col;g.fillRect(6,-48,10,7);g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=.8;g.strokeRect(6,-48,10,7)}
      else if(v==='S'){g.fillStyle=caDark(J.top,1.18);nlPoly(g,[4,-59,12,-56,9,-49]);g.fill();g.fillStyle=col;g.fillRect(4,-47,7,6)}
      else{g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=1.2;nlLine(g,[-14,-50,14,-50])}}
    else if(v==='F'){
      if(J.under){g.save();nlPoly(g,[-11,-59,11,-59,0,-43]);g.clip();g.fillStyle='#f2f2ee';g.fillRect(-12,-60,24,18);g.fillStyle=J.under;for(let y=-57;y<-43;y+=4)g.fillRect(-12,y,24,1.9);g.restore()}
      g.fillStyle=J.collar;nlPoly(g,[-18,-57,-8,-60,0,-45,-2,-39]);g.fill();nlPoly(g,[18,-57,8,-60,0,-45,2,-39]);g.fill();
      g.strokeStyle=NL_WHITE;g.lineWidth=J.stripe>1?1.5:1.1;nlLine(g,[-15.5,-56,-2.5,-42]);nlLine(g,[15.5,-56,2.5,-42]);
      if(J.stripe>=3){g.lineWidth=.8;nlLine(g,[-12.5,-57,-1.5,-45.5]);nlLine(g,[12.5,-57,1.5,-45.5])}
      g.fillStyle=col;nlPoly(g,[-5.5,-45,5.5,-45,0,-30]);g.fill();g.fillStyle=caDark(col,.75);g.beginPath();g.arc(0,-44,3,0,7);g.fill()}
    else if(v==='B'){g.fillStyle=J.collar;g.fillRect(-15,-60,30,18);g.strokeStyle=NL_WHITE;g.lineWidth=J.stripe>1?1.6:1.1;g.strokeRect(-13,-58,26,14);if(J.stripe>=3){g.lineWidth=.8;g.strokeRect(-10.5,-55.5,21,9)}}
    else{g.fillStyle=J.collar;nlPoly(g,[-12,-59,-2,-59,-12,-42]);g.fill();g.strokeStyle=NL_WHITE;g.lineWidth=1;nlLine(g,[-10.5,-44.5,-3.5,-58]);
      g.fillStyle=col;nlPoly(g,[8,-54,14,-53,11,-40]);g.fill()}}
  else if(b==='cover'){
    if(bake){g.fillStyle='#2b3440';g.fillRect(-21,-31,42,4)}
    g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1.5;
    if(v==='F'){nlLine(g,[0,-58,0,-19]);g.fillStyle=col;g.fillRect(6,-50,9,7);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(-15,-50,9,7)}
    else if(v==='S'){nlLine(g,[10,-56,12,-20]);g.fillStyle=col;g.fillRect(3,-50,7,6)}
    else{g.fillStyle=col;g.fillRect(-5,-56,10,4)}}
  else{const O=L.officer;
    if(O.boards){g.fillStyle=O.boards;if(v==='S'){g.fillRect(-5,-60,10,3.4)}else{g.fillRect(-21,-59,9,3.6);g.fillRect(12,-59,9,3.6);g.fillStyle=O.boards===NL_GOLD||O.boards==='#c9a646'?'#8a2a22':NL_GOLD;g.fillRect(-21,-57.6,9,.9);g.fillRect(12,-57.6,9,.9)}}
    if(O.st==='stand'){// つめえり：金のふちのえり・前の合わせの線
      if(v==='F'){g.fillStyle='#0e121d';g.fillRect(-9,-60,18,5);g.fillStyle=NL_GOLD;g.fillRect(-9,-55.6,18,.9);g.fillRect(-7,-59,2.4,2.4);g.fillRect(4.6,-59,2.4,2.4);
        g.strokeStyle='#0a0d15';g.lineWidth=3;nlLine(g,[0,-55,0,-20]);g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=.8;nlLine(g,[-2,-55,-2,-20]);nlLine(g,[2,-55,2,-20])}
      else if(v==='S'){g.fillStyle='#0e121d';g.fillRect(4,-60,8,4.5);g.fillStyle=NL_GOLD;g.fillRect(4,-56,8,.9);g.strokeStyle='#0a0d15';g.lineWidth=2;nlLine(g,[12,-54,13,-21])}
      else{g.fillStyle='#0e121d';g.fillRect(-9,-60,18,4)}}
    else if(v==='F'){g.fillStyle=O.shirt||'#f4f4f0';nlPoly(g,[-8,-59,8,-59,0,-49]);g.fill();g.strokeStyle='#111';g.lineWidth=2.4;nlLine(g,[0,-56,0,-46]);
      g.strokeStyle=O.st==='sb'?'rgba(0,0,0,.22)':'rgba(255,255,255,.12)';g.lineWidth=1.2;nlLine(g,[-8,-58,0,-38,8,-58]);g.fillStyle=NL_GOLD;
      if(O.st==='sb'){for(const y of [-40,-33,-26]){g.beginPath();g.arc(0,y,1.8,0,7);g.fill()}g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=1.1;nlLine(g,[-16,-46,-7,-46]);nlLine(g,[7,-46,16,-46])}
      else{const n=O.rows||3;for(let i=0;i<n;i++){const y=-42+i*16/(n-1);for(const x of [-6,6]){g.beginPath();g.arc(x,y,1.8,0,7);g.fill()}}}}
    else if(v==='S'){g.fillStyle=O.shirt||'#f4f4f0';nlPoly(g,[5,-59,12,-57,9,-51]);g.fill();g.fillStyle=NL_GOLD;for(const y of [-42,-34,-26]){g.beginPath();g.arc(10.5,y,1.7,0,7);g.fill()}}}}
// 鉄かぶとの形（頭の中心が原点）
const NL_HELM={
  stahl:{F:'M-27 -6Q-28 -35 0 -35Q28 -35 27 -6L32 7L25 5L24 -5L-24 -5L-25 5L-32 7Z',S:'M-27 -4Q-28 -35 0 -35Q28 -35 28 -8L34 -2L25 -4L-12 -4L-14 7L-31 9Z',sy:-18},
  brodie:{F:'M-21 -10Q-22 -33 0 -33Q22 -33 21 -10Z',brim:[0,-9,34,4.6],sy:-20},
  m1:{F:'M-28 -3Q-29 -36 0 -36Q29 -36 28 -3Z',brim:[0,-3,29.5,3.2],sy:-17},
  ssh:{F:'M-27 -7Q-27 -36 0 -36Q27 -36 27 -7L31 0L-31 0Z',sy:-18},
  t90:{F:'M-26 -5Q-27 -35 0 -34Q27 -35 26 -5Z',brim:[0,-5,30,3.6],sy:-13},
  adrian:{F:'M-25 -7Q-26 -33 0 -33Q26 -33 25 -7Z',brim:[0,-6,31,4.2],sy:-13}};
function nlStar(g,x,y,r){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;g[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fill()}
function nlAnchor(g,x,y,s){g.lineWidth=1.3*s;g.beginPath();g.moveTo(x,y-4*s);g.lineTo(x,y+4*s);g.moveTo(x-2.4*s,y-2.2*s);g.lineTo(x+2.4*s,y-2.2*s);g.stroke();g.beginPath();g.arc(x,y+.6*s,3.6*s,.12*Math.PI,.88*Math.PI);g.stroke()}
function nlHat(g,L,cost,col,v){g.lineCap='round';g.lineJoin='round';
  if(cost.hat==='helmet'){const H=L.helmet,T=NL_HELM[H.t]||NL_HELM.m1,p=caP(v==='S'&&T.S?T.S:T.F),dk=caDark(H.col,.62);
    g.strokeStyle=caDark(H.col,.5);g.lineWidth=1.6;if(v==='F'){g.beginPath();g.moveTo(-25,-1);g.quadraticCurveTo(-22,14,-14,18);g.moveTo(25,-1);g.quadraticCurveTo(22,14,14,18);g.stroke()}else if(v==='S')nlLine(g,[5,-3,9,17]);
    g.fillStyle=H.col;g.fill(p);g.save();g.clip(p);g.fillStyle=col;g.fillRect(-40,T.sy,80,4.6);g.fillStyle='rgba(255,255,255,.2)';g.beginPath();g.ellipse(v==='S'?6:-10,-27,8,3.2,-.35,0,7);g.fill();g.restore();
    if(T.brim){g.fillStyle=dk;g.beginPath();g.ellipse(T.brim[0],T.brim[1],T.brim[2],T.brim[3],0,0,7);g.fill()}
    if(H.t==='m1'&&v==='S'){g.fillStyle=dk;nlPoly(g,[20,-5,33,-1,24,-1.5]);g.fill()}
    if(H.t==='ssh'||H.t==='stahl'){g.strokeStyle=dk;g.lineWidth=1.4;if(H.t==='ssh')nlLine(g,[-30,-.6,30,-.6])}
    if(H.t==='adrian'){g.fillStyle=dk;if(v==='S'){g.strokeStyle=dk;g.lineWidth=3.6;g.beginPath();g.moveTo(-18,-27);g.quadraticCurveTo(0,-40,17,-29);g.stroke()}else{g.beginPath();g.roundRect(-2.6,-37.5,5.2,9,2);g.fill()}
      if(v==='F'){g.fillStyle=NL_GOLD;g.beginPath();g.arc(0,-21,2.4,0,7);g.fill()}}
    if(H.t==='t90'&&v==='F'){g.strokeStyle=NL_GOLD;nlAnchor(g,0,-24,.8)}
    return}
  if(cost.hat==='officer'){const K=L.officer.cap,dark=K.crown[1]<'8';
    g.fillStyle=K.crown;g.beginPath();g.moveTo(-31,-17);g.quadraticCurveTo(0,K.high?-41:-34,31,-17);g.lineTo(25,-8);g.lineTo(-25,-8);g.closePath();g.fill();
    g.strokeStyle=dark?'rgba(255,255,255,.16)':'rgba(0,0,0,.16)';g.lineWidth=.9;g.stroke();
    g.fillStyle=col;g.fillRect(-25,-11,50,7);if(K.gold){g.fillStyle=NL_GOLD;g.fillRect(-25,-11.4,50,1.2);g.fillRect(-25,-5.2,50,1.2)}
    g.fillStyle='#14171c';if(v==='S'){nlPoly(g,[12,-5,31,-2,26,-7]);g.fill()}else if(v==='F'){g.beginPath();g.moveTo(-23,-5);g.quadraticCurveTo(0,.5,23,-5);g.lineTo(21,-7);g.lineTo(-21,-7);g.closePath();g.fill()}
    if(v!=='B'){const bx=v==='S'?20:0,by=K.high?-21:-19,s=v==='S'?.7:1;g.fillStyle=NL_GOLD;g.strokeStyle=NL_GOLD;
      if(K.badge==='star'){g.beginPath();g.arc(bx,by,4.3*s,0,7);g.fill();g.fillStyle='#c62f2a';nlStar(g,bx,by,3.6*s)}
      else if(K.badge==='anchor'){g.fillStyle=dark?'#11151f':'#f4f4f0';g.beginPath();g.arc(bx,by,4.6*s,0,7);g.fill();g.lineWidth=1;g.stroke();nlAnchor(g,bx,by,.72*s)}
      else if(K.badge==='anchor2'){nlAnchor(g,bx,by,.95*s)}
      else if(K.badge==='disc'){g.beginPath();g.arc(bx,by,3.8*s,0,7);g.fill();g.fillStyle='#dfe5ea';g.beginPath();g.arc(bx,by,1.7*s,0,7);g.fill()}
      else if(K.badge==='crown'){g.beginPath();g.arc(bx,by+1,3.4*s,0,7);g.fill();g.fillStyle='#b3262a';g.beginPath();g.arc(bx,by-4*s,1.8*s,0,7);g.fill()}
      else{g.beginPath();g.arc(bx,by+1,3.2*s,0,7);g.fill();g.lineWidth=1.2*s;g.beginPath();g.arc(bx,by+1,5.6*s,.1*Math.PI,.9*Math.PI);g.stroke();g.beginPath();g.arc(bx,by-6.5*s,1.5*s,0,7);g.fill()}}
    return}
  // 水兵の帽子（機関のつなぎ・准士官も同じ帽子）
  const K=L.sailor.cap;
  if(K.t==='dixie'){g.fillStyle='#ecece6';g.beginPath();g.moveTo(-23,-9);g.quadraticCurveTo(-23,-31,0,-31);g.quadraticCurveTo(23,-31,23,-9);g.closePath();g.fill();
    g.fillStyle='#fafaf6';g.strokeStyle='#bfc5ca';g.lineWidth=1;g.beginPath();g.roundRect(-25.5,-16,51,9.5,3.2);g.fill();g.stroke();g.fillStyle=col;g.fillRect(-24.5,-8.6,49,2.2);return}
  if(K.tails){g.strokeStyle='#0e121d';g.lineWidth=2.6;if(v==='B'){nlLine(g,[-1,-7,-4,15]);nlLine(g,[1,-7,5,13])}else if(v==='S'){nlLine(g,[-24,-8,-29,12]);nlLine(g,[-24,-8,-32,8])}else nlLine(g,[-25,-8,-29,5])}
  g.fillStyle=K.top||K.crown;g.beginPath();g.moveTo(-29,-19);g.quadraticCurveTo(0,-31,29,-19);g.lineTo(25,-11);g.lineTo(-25,-11);g.closePath();g.fill();
  g.strokeStyle=K.top?'rgba(0,0,0,.2)':'rgba(255,255,255,.14)';g.lineWidth=.9;g.stroke();
  if(K.pipe){g.strokeStyle=NL_WHITE;g.lineWidth=1.2;g.beginPath();g.moveTo(-29,-19);g.quadraticCurveTo(0,-31,29,-19);g.stroke()}
  g.fillStyle=col;g.beginPath();g.roundRect(-25.5,-13.5,51,7.5,2.5);g.fill();g.fillStyle=caDark(col,.68);g.fillRect(-25,-7.6,50,1.6);
  g.fillStyle='rgba(255,255,255,.2)';g.beginPath();g.ellipse(-10,-22.5,7,2.3,-.15,0,7);g.fill();
  if(K.pom){g.fillStyle=K.pom;g.beginPath();g.arc(0,-27.5,4.2,0,7);g.fill()}}
// 自分の姿の横向き（右向き）。game.js がかいた横顔（はだ・目・まゆ・口）の上に、髪・めがね・まつげ・そばかすを足す。帽子はこのあとにかく
function nlSideHead(g,a){const hc=nlHairCol(a),ink='#1c252c';g.lineCap='round';g.lineJoin='round';
  g.fillStyle=hc;g.beginPath();g.moveTo(17,-13);g.lineTo(16,-6);g.quadraticCurveTo(9,-9,4,-5);g.lineTo(2,7);g.quadraticCurveTo(-4,4,-8,15);g.quadraticCurveTo(-20,17,-24,2);g.lineTo(-24,-13);g.closePath();g.fill();
  g.fillStyle=TrailAvatar.colors.skin[a.skin||0];g.beginPath();g.ellipse(-3,3,3.4,4.8,0,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=1;g.beginPath();g.arc(-3,3,2.2,-.9,.9);g.stroke();
  if(a.frk){g.fillStyle='rgba(150,84,52,.7)';for(const [x,y] of [[6,8],[9,10.5],[11,7.5]]){g.beginPath();g.arc(x,y,.9,0,7);g.fill()}}
  if(a.lash){g.strokeStyle=ink;g.lineWidth=1.3;nlLine(g,[10,-4.5,7.5,-7]);nlLine(g,[12,-5.2,11,-8])}
  if(a.gls){g.strokeStyle=ink;g.lineWidth=1.5;g.fillStyle='rgba(255,255,255,.14)';g.beginPath();if(a.gls===2)g.roundRect(6.5,-7,12.5,11.5,2);else g.arc(12.6,-.6,6.6,0,7);g.fill();g.stroke();nlLine(g,[6.2,-2,-3,-2.6])}}
// ---------- 顔の型（輪郭・目・まゆ・口・ひげ・傷）。頭の中心が原点、前向き ----------
// 自分の姿：軍人らしい表情 mf（1〜6）・輪郭 jaw（0 まるい・1 角ばったあご・2 面長・3 がっしり）・ひげ brd・傷 scar
// 水兵：班の色・はだの番号・表情の番号から、同じ人はいつも同じ顔になるように型を決める（nlSailorSpec）
const NL_INK='#1c252c';
const NL_MF=[null,{n:'りりしい',eye:0,brow:2,mouth:1},{n:'にらむ',eye:2,brow:5,mouth:3},{n:'不敵な笑み',eye:0,brow:4,mouth:4},{n:'歯を食いしばる',eye:0,brow:2,mouth:5},{n:'号令',eye:0,brow:2,mouth:6},{n:'古参',eye:3,brow:1,mouth:1}];
const NL_JAW_N=['まるい','角ばったあご','面長','がっしり'],NL_BRD_N=['なし','口ひげ','無精ひげ','あごひげ'];
function nlJaw(g,j,sk){if(!j)return;g.fillStyle=sk;g.beginPath();if(j===1)g.roundRect(-21,-6,42,30.5,[4,4,10,10]);else if(j===2)g.ellipse(0,5.5,20.5,24.5,0,0,7);else g.roundRect(-24.5,-3,49,27.5,[6,6,13,13]);g.fill()}
function nlFace(g,F,sk){g.lineCap='round';g.lineJoin='round';
  for(const s of [-1,1]){const ex=8*s;g.fillStyle='#fff';g.beginPath();
    if(F.eye===1)g.arc(ex,2.4,3.7,0,7);else if(F.eye===2)g.ellipse(ex,2.6,4.9,3,0,0,7);else g.arc(ex,2,4.6,0,7);g.fill();
    g.fillStyle=NL_INK;g.beginPath();g.arc(ex-s,F.eye===2?2.9:3,F.eye===1?1.8:2.05,0,7);g.fill();
    if(F.eye===2){g.strokeStyle=NL_INK;g.lineWidth=1.7;nlLine(g,[ex-5.2,.4,ex+5.2,.4])}
    if(F.eye===3){g.fillStyle=sk;g.fillRect(ex-5.4,-3.4,10.8,4.3);g.strokeStyle=NL_INK;g.lineWidth=1.6;nlLine(g,[ex-5,.9,ex+5,.9]);g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1;g.beginPath();g.arc(ex,3.6,5.4,.25*Math.PI,.75*Math.PI);g.stroke()}
    g.strokeStyle=NL_INK;const b=F.brow;g.lineWidth=b===0?2.2:b===3?2.2:3.1;g.save();g.translate(0,1.8);g.beginPath();   // まゆは帽子のつばにかくれないよう、目のすぐ上に
    
    if(b===0){g.moveTo(13*s,-4);g.lineTo(4*s,-5)}else if(b===1){g.moveTo(13.5*s,-5.2);g.lineTo(3.5*s,-5.2)}
    else if(b===2){g.moveTo(14*s,-7);g.lineTo(3.4*s,-3.2)}else if(b===3){g.moveTo(13.5*s,-4.4);g.quadraticCurveTo(8.5*s,-8.4,3.6*s,-5)}
    else if(b===4){if(s<0){g.moveTo(-13.5,-5.4);g.lineTo(-3.6,-3.8)}else{g.moveTo(3.6,-7);g.quadraticCurveTo(9,-10.6,14,-8)}}
    else{g.moveTo(14*s,-5.2);g.lineTo(3.2*s,-1.6)}g.stroke();g.restore()}
  g.strokeStyle=NL_INK;g.lineWidth=2.4;const m=F.mouth;g.beginPath();
  if(m===0){g.moveTo(-6,12);g.quadraticCurveTo(0,16,6,12);g.stroke()}
  else if(m===1){g.moveTo(-5,12.6);g.lineTo(5,12.6);g.stroke()}
  else if(m===2){g.fillStyle='#fff';g.moveTo(-6.5,11);g.quadraticCurveTo(0,20,6.5,11);g.closePath();g.fill();g.lineWidth=1.8;g.stroke()}
  else if(m===3){g.moveTo(-5.5,14);g.quadraticCurveTo(0,10.6,5.5,14);g.stroke()}
  else if(m===4){g.moveTo(-5,13);g.lineTo(1.5,13.2);g.quadraticCurveTo(5,13,6.6,10.4);g.stroke()}
  else if(m===5){g.fillStyle='#fff';g.roundRect(-6.2,9.8,12.4,5.6,1.8);g.fill();g.lineWidth=1.6;g.stroke();g.lineWidth=1;nlLine(g,[-2.1,10,-2.1,15.2]);nlLine(g,[2.1,10,2.1,15.2]);nlLine(g,[-6,12.6,6,12.6])}
  else{g.fillStyle='#5a1c1c';g.ellipse(0,13.6,4.8,5.2,0,0,7);g.fill();g.lineWidth=1.6;g.stroke();g.fillStyle='#fff';g.fillRect(-3,9.6,6,1.9);g.fillStyle='#c9655a';g.beginPath();g.ellipse(0,16.6,2.8,1.6,0,0,7);g.fill()}}
// ひげ（1 口ひげ・2 無精ひげ・3 あごひげ）と、ほおの傷・ほくろ・そばかす
function nlExtra(g,X,hair,jaw){g.lineCap='round';
  if(X.brd===2){g.save();g.globalAlpha=.24;g.strokeStyle=hair;g.lineWidth=9;g.beginPath();g.arc(0,jaw===2?5:2,jaw===2?19:17.5,.13*Math.PI,.87*Math.PI);g.stroke();g.fillStyle=hair;g.beginPath();g.ellipse(0,9.4,7.5,2.6,0,0,7);g.fill();g.restore()}
  if(X.brd===1||X.brd===3){g.fillStyle=hair;g.beginPath();g.moveTo(-7.6,9.6);g.quadraticCurveTo(-3.4,5.6,0,7.8);g.quadraticCurveTo(3.4,5.6,7.6,9.6);g.quadraticCurveTo(3.4,10.4,0,9.4);g.quadraticCurveTo(-3.4,10.4,-7.6,9.6);g.fill()}
  if(X.brd===3){const b=jaw===2?29:jaw?24:22.6;g.fillStyle=hair;g.beginPath();g.moveTo(-7.5,16);g.quadraticCurveTo(0,14,7.5,16);g.quadraticCurveTo(7,b,0,b+.8);g.quadraticCurveTo(-7,b,-7.5,16);g.fill()}
  if(X.scar){g.strokeStyle='#b05f50';g.lineWidth=1.5;nlLine(g,[11,-1,15.5,9.5]);g.lineWidth=1.1;nlLine(g,[10.6,2.6,14.6,1.4]);nlLine(g,[12,6.4,16,5.2])}
  if(X.mole){g.fillStyle='#5a3a2c';g.beginPath();g.arc(-9.5,10.5,1.15,0,7);g.fill()}
  if(X.frk){g.fillStyle='rgba(150,84,52,.7)';for(const [x,y] of [[-15,6],[-12.4,8.2],[-16.6,8.8],[15,6],[12.4,8.2],[16.6,8.8]]){g.beginPath();g.arc(x,y,.9,0,7);g.fill()}}}
// 水兵の顔の型：班の色 col・はだの番号 si・表情の番号 fc（0 にこやか・1 まじめ）から決める
const NL_SP={};
function nlSailorSpec(col,si,fc){const key=col+'|'+si+'|'+fc;let p=NL_SP[key];if(p)return p;let h=0;for(let i=0;i<key.length;i++)h=(h*31+key.charCodeAt(i))>>>0;
  const r=k=>{const x=Math.sin((h%9973)*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)},pk=(a,k)=>a[Math.floor(r(k)*a.length)];
  const ex=pk([0,0,0,1,2,3,4,5],5);
  return NL_SP[key]=p={jaw:pk([0,0,1,2,3],1),eye:pk([0,0,1,2],2),brow:fc?pk([1,2,5,0],3):pk([0,3,1,0],3),mouth:fc?pk([1,1,3,4],4):pk([0,0,2,4],4),
    brd:ex===1?2:ex===2?1:0,scar:ex===3?1:0,mole:ex===4?1:0,frk:ex===5?1:0,tuft:pk([0,0,1,2],6)}}
// 苦しそうな顔（負傷者）。p＝1 こらえる（目を細める・ハの字のまゆ・歯を食いしばる）・2 うめく（目をかたくつぶる・口を大きくあける）・3 ぐったり（目を閉じる・口が少しあく・青ざめる）
// 小さな絵でも伝わるように、白目をなくす・口を大きく暗くする・顔色を変える・あせのしずく、の4つで表す
function nlMix(a,b,t){const p=c=>{const n=parseInt(c.slice(1),16);return[n>>16,(n>>8)&255,n&255]};if(!/^#[0-9a-f]{6}$/i.test(a))return a;const A=p(a),B=p(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')'}
function nlDrop(g,x,y,r){g.fillStyle='#c9ecff';g.strokeStyle='rgba(40,90,130,.7)';g.lineWidth=.8;g.beginPath();g.moveTo(x,y-r*2.1);g.quadraticCurveTo(x+r*1.5,y+r*.2,x,y+r);g.quadraticCurveTo(x-r*1.5,y+r*.2,x,y-r*2.1);g.fill();g.stroke()}
function nlPain(g,P,sk,p){g.lineCap='round';g.lineJoin='round';
  for(const s of [-1,1]){const ex=8*s;g.strokeStyle=NL_INK;
    if(p===1){g.fillStyle='#fff';g.beginPath();g.ellipse(ex,3.1,4.8,2.3,0,0,7);g.fill();g.fillStyle=NL_INK;g.beginPath();g.arc(ex-s*.6,3.3,1.8,0,7);g.fill();g.lineWidth=1.9;nlLine(g,[ex-5.2,1,ex+5.2,1]);
      g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.beginPath();g.arc(ex,2.4,5.6,.25*Math.PI,.75*Math.PI);g.stroke()}
    else if(p===2){g.lineWidth=2.5;g.beginPath();g.moveTo(ex+4.6*s,-1.2);g.lineTo(ex-4*s,2.6);g.lineTo(ex+4.6*s,6);g.stroke()}
    else{g.lineWidth=2.1;g.beginPath();g.arc(ex,.6,4.6,.12*Math.PI,.88*Math.PI);g.stroke();g.strokeStyle='rgba(60,40,70,.3)';g.lineWidth=1.6;g.beginPath();g.arc(ex,3.4,5.2,.2*Math.PI,.8*Math.PI);g.stroke()}
    // まゆ：内側が上がるハの字（苦しい顔）
    g.strokeStyle=NL_INK;g.lineWidth=p===3?2.3:2.9;g.beginPath();g.moveTo(13.6*s,p===3?-2.6:-1.6);g.lineTo(3.4*s,p===2?-6.6:p===1?-5.6:-4.8);g.stroke();
    if(p!==3){g.lineWidth=1.2;nlLine(g,[1.4*s,-4.6,1.9*s,-1.4])}}
  g.strokeStyle=NL_INK;g.beginPath();
  if(p===1){g.fillStyle='#fff';g.roundRect(-6.6,9.8,13.2,5.8,1.8);g.fill();g.lineWidth=1.6;g.stroke();g.lineWidth=1;nlLine(g,[-2.2,10,-2.2,15.4]);nlLine(g,[2.2,10,2.2,15.4]);nlLine(g,[-6.4,12.7,6.4,12.7]);g.lineWidth=1.6;nlLine(g,[-6.8,13.4,-8.6,15.6]);nlLine(g,[6.8,13.4,8.6,15.6])}
  else if(p===2){g.fillStyle='#4a1414';g.ellipse(0,14,5.8,6,0,0,7);g.fill();g.lineWidth=1.6;g.stroke();g.fillStyle='#fff';g.fillRect(-3.6,9.4,7.2,2);g.fillStyle='#c9655a';g.beginPath();g.ellipse(0,17.6,3.2,1.7,0,0,7);g.fill()}
  else{g.fillStyle='#4a1414';g.ellipse(.6,13.6,3.3,2.5,0,0,7);g.fill();g.lineWidth=1.3;g.stroke()}
  if(p===3){nlDrop(g,-17.5,6,1.7);nlDrop(g,18,10,1.4)}else nlDrop(g,18,4.5,p===2?2:1.7)}
function nlSailorHead(g,P,sk,hair,pain){if(pain===3){sk=nlMix(sk,'#b9c6cf',.38);g.fillStyle=sk;g.beginPath();g.arc(0,0,23,0,7);g.fill()}
  nlJaw(g,P.jaw,sk);g.fillStyle=pain?'#e8705e':'#f19c8b';g.globalAlpha=pain===3?0:pain?.62:.5;for(const cx of [-13,13]){g.beginPath();g.arc(cx,9,3.5,0,7);g.fill()}g.globalAlpha=1;
  if(P.tuft!==1){g.fillStyle=hair;for(const s of [-1,1]){g.beginPath();g.moveTo(23*s,-7);if(P.tuft===2){g.quadraticCurveTo(24*s,5,20.5*s,13);g.lineTo(17.5*s,3)}else g.quadraticCurveTo(23*s,2,20*s,7);g.lineTo(17*s,-6);g.closePath();g.fill()}}
  if(pain)nlPain(g,P,sk,pain);else nlFace(g,P,sk);nlExtra(g,P,hair,P.jaw);return true}
// 横向き（右向き）：game.js がかいた横顔の上に、あごの形・ひげを足し、口とほおをかきなおす。帽子はこのあとにかく
function nlSideFace(g,P,sk,hair){g.lineCap='round';
  if(P.jaw){g.fillStyle=sk;g.beginPath();if(P.jaw===2)g.ellipse(2,7,19.5,23,0,0,7);else{const w=P.jaw===3?1.5:0;g.moveTo(21+w,5);g.quadraticCurveTo(23+w,22,12,24.5);g.lineTo(-6,23.5);g.quadraticCurveTo(-13-w,18,-11-w,8);g.closePath()}g.fill();
    // 輪郭をぬると game.js の横顔（耳・目・まゆ・鼻）がかくれるので、ここでかきなおす
    g.fillStyle=caDark(sk,.86);g.beginPath();g.ellipse(-4,2,4,5.5,0,0,7);g.fill();g.fillStyle=caDark(sk,.92);g.beginPath();g.ellipse(P.jaw===2?21:22,4,3,3.4,0,0,7);g.fill();
    g.fillStyle='#fff';g.beginPath();g.ellipse(12,-1,3.6,4.4,0,0,7);g.fill();g.fillStyle=NL_INK;g.beginPath();g.ellipse(13.4,0,1.9,2.8,0,0,7);g.fill();
    g.strokeStyle=NL_INK;g.lineWidth=2.2;nlLine(g,P.brow==='up'?[8,-7,16,-9]:[8,-8,16,-7]);
    g.fillStyle='#f19c8b';g.globalAlpha=.45;g.beginPath();g.arc(8,9,3.5,0,7);g.fill();g.globalAlpha=1;g.strokeStyle=NL_INK;g.lineWidth=2;nlLine(g,[12,13,17,12.5])}
  if(P.brd===2){g.save();g.globalAlpha=.24;g.fillStyle=hair;g.beginPath();g.ellipse(9,16,11.5,7,-.15,0,7);g.fill();g.restore()}
  if(P.brd===1||P.brd===3){g.fillStyle=hair;g.beginPath();g.ellipse(15.5,9.6,4.6,1.7,.1,0,7);g.fill()}
  if(P.brd===3){g.fillStyle=hair;g.beginPath();g.ellipse(P.jaw===2?8.5:12.5,P.jaw===2?24.5:20,6,4.6,-.2,0,7);g.fill()}
  if(P.mole){g.fillStyle='#5a3a2c';g.beginPath();g.arc(5,13,1.1,0,7);g.fill()}}
// 自分の姿の頭（前 F・後ろ B）。帽子の帯より上の髪はかかない（clip）。絵がまだできていなければ false
function nlAvHead(g,a,v,clip){if(v==='S')return false;const im=nlHeadImg(a,v==='B'?'B':a.mf?'N':'F');if(!im)return false;const sk=TrailAvatar.colors.skin[a.skin||0];
  nlJaw(g,a.jaw||0,sk);g.save();if(clip){g.beginPath();g.rect(-60,-12,120,110);g.clip()}g.drawImage(im,-50,-38,100,120);g.restore();
  if(v==='F'){if(a.mf&&NL_MF[a.mf]){nlFace(g,NL_MF[a.mf],sk);if(a.lash){g.strokeStyle=NL_INK;g.lineWidth=1.3;for(const s of [-1,1]){nlLine(g,[12.4*s,-.6,14.6*s,-2.4]);nlLine(g,[11*s,-1.8,12.6*s,-4])}}
      if(a.gls){g.strokeStyle=NL_INK;g.lineWidth=1.5;g.fillStyle='rgba(255,255,255,.12)';for(const s of [-1,1]){g.beginPath();if(a.gls===2)g.roundRect(8*s-6.6,-3.6,13.2,11.6,2);else g.arc(8*s,2,6.8,0,7);g.fill();g.stroke()}nlLine(g,[-1.2,2,1.2,2]);nlLine(g,[-14.8,1,-22,-1]);nlLine(g,[14.8,1,22,-1])}}
    nlExtra(g,{brd:a.brd,scar:a.scar},nlHairCol(a),a.jaw||0)}
  return true}
// game.js の caBake・rgDraw が呼ぶ：この衣装（cost）と色（col）の、いまの海軍での見た目
function nlLook(cost,col){const k=nlNavy(),a=nlWho(cost,col),key=k+cost.body+cost.hat+col+(a?JSON.stringify(a):'');let o=NLK.looks[key];if(o)return o;
  const L=NAVY_LOOK[k],B=cost.body==='jumper'?L.sailor:cost.body==='cover'?L.cover:L.officer;
  o={C:{top:B.top,leg:B.leg},sk:i=>a?TrailAvatar.colors.skin[a.skin||0]:L.people[i%3][0],hr:i=>a?nlHairCol(a):L.people[i%3][1],
    torso:(g,v,bake)=>nlTorso(g,L,cost,col,v,bake),hat:(g,v,si,fc)=>{if(v==='S'){if(a){nlSideFace(g,{jaw:a.jaw||0,brd:a.brd||0},TrailAvatar.colors.skin[a.skin||0],nlHairCol(a));nlSideHead(g,a)}else nlSideFace(g,nlSailorSpec(col,si||0,fc&1),L.people[(si||0)%3][0],L.people[(si||0)%3][1])}nlHat(g,L,cost,col,v)},
    // 自分の姿の頭。帽子の帯より上の髪はかかない（帽子からはみ出さない）。横向きは game.js の横顔に nlSideHead で髪・めがねを足す
    head:a?(g,v)=>nlAvHead(g,a,v,true):(g,v,si,fc)=>v==='F'?nlSailorHead(g,nlSailorSpec(col,si||0,fc&1),L.people[(si||0)%3][0],L.people[(si||0)%3][1],fc>>1):false};
  return NLK.looks[key]=o}

// ---------- 水兵の名前・出身・経歴を、海軍に合わせる ----------
{const _cp=crewProfile;crewProfile=function(m){if(m._pf)return m._pf;const P=_cp(m),N=NAVY_NAMES[nlNavy()];if(!N)return P;
  const pick=(a,i)=>a[Math.floor(cidH(m.id,i)*a.length)];P.name=pick(N.mei,4)+'・'+pick(N.sei,3);P.from=pick(N.from,5);P.bio=pick(N.bio,7);return P}}

// ---------- キャラメイクの画面（メニューから開く） ----------
(function(){const st=document.createElement('style');st.textContent=`
#nlEdit{position:fixed;inset:0;z-index:31;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 35%,rgba(19,42,64,.96),rgba(4,9,14,.99) 75%);color:var(--tx)}
#nlEdit h2{margin:0 0 2px;font-size:26px;letter-spacing:.16em;color:#f4e6c8;text-shadow:0 2px 0 #000}
#nlEdit .sub0{color:var(--sub);font-size:13px;margin-bottom:8px;max-width:900px;text-align:center}
#nlEdit .wrap{display:grid;grid-template-columns:398px 800px;gap:16px;align-items:start}
#nlEdit .pv{border:1px solid var(--ln);border-radius:6px;background:linear-gradient(180deg,rgba(20,40,60,.92),rgba(10,22,34,.92));padding:8px;text-align:center;font-size:12px;color:var(--sub);line-height:1.5}
#nlEdit .pv b{color:#ffd27a;font-size:14px}
#nlEdit .ops{display:flex;flex-direction:column;gap:5px}
#nlEdit .lb{font-weight:700;font-size:12px;color:#e0a93b;margin-bottom:2px}
#nlEdit .ch{display:flex;flex-wrap:wrap;gap:4px}
#nlEdit .ch button{font:inherit;font-size:12px;border:1.5px solid #5f7186;background:#e9eef2;color:#1c252c;border-radius:7px;padding:3px 8px;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
#nlEdit .ch.pic button{flex-direction:column;padding:2px 3px;font-size:10.5px;min-width:60px;gap:0}
#nlEdit .ch button[aria-pressed="true"]{border-color:#ffd27a;background:#fff;font-weight:700;box-shadow:0 0 0 2px #ffd27a}
#nlEdit .sw{display:inline-block;width:14px;height:14px;border-radius:50%;border:1px solid rgba(0,0,0,.3)}
#nlEdit .row2{display:flex;gap:18px;flex-wrap:wrap}
#nlEdit .bt{display:flex;gap:10px;margin-top:10px}
#nlEdit .bt button{font:inherit;font-size:15px;padding:8px 18px;border-radius:5px;border:1px solid var(--ln);background:rgba(10,22,34,.9);color:var(--tx);cursor:pointer}
#nlEdit .bt button.ok{border-color:#8a6a2a;background:linear-gradient(180deg,#6b4f17,#3d2c0b);color:#ffe9b8;font-weight:700}`;document.head.appendChild(st)})();
function nlEditor(back){if(typeof TrailAvatar==='undefined'){if(back)back();return}
  let el=$('nlEdit');if(!el){el=document.createElement('div');el.id='nlEdit';($('fame')||document.body).parentNode.appendChild(el)}
  const T=TrailAvatar,mine=nlMine();let av=Object.assign({face:1,hc:1,skin:0,gls:0,lash:0,frk:0},mine||{},{hair:NL_HAIR});delete av.bang;
  const nk=nlNavy(),nv=typeof navyOf==='function'?navyOf(nk):null,nn=nv&&nv.n?nv.n:'';
  const esc=s=>String(s).replace(/[&<>"]/g,'');
  const pics=(lb,key,names,vb,mod,on)=>`<div><div class="lb">${lb}</div><div class="ch pic">${names.map((n,i)=>{const f=Object.assign({},av);mod(f,i);
    return `<button type="button" data-k="${key}" data-v="${i}" aria-pressed="${on(i)}"><svg viewBox="${vb}" width="38" height="38" aria-hidden="true">${nlFixCol(T.inner(nlAvT(f)),f)}</svg><span>${esc(n)}</span></button>`}).join('')}</div></div>`;
  const row=(lb,key,items,cur)=>`<div><div class="lb">${lb}</div><div class="ch">${items.map(([v,n,sw])=>`<button type="button" data-k="${key}" data-v="${v}" aria-pressed="${cur===v}">${sw?`<span class="sw" style="background:${sw}"></span>`:''}${esc(n)}</button>`).join('')}</div></div>`;
  const close=()=>{NLA.onload=null;NLK.pv=null;NLK.force=null;el.style.display='none';if(back)back()};
  // 見本：えらんでいる海軍の士官の制服を着た自分（前・横・後ろ）と、その海軍の水兵
  const preview=()=>{const c=$('nlPv');if(!c)return;const x=c.getContext('2d'),sv=CA.sc,g0=g;x.clearRect(0,0,c.width,c.height);x.fillStyle='#8fa3b5';x.beginPath();x.roundRect(0,0,c.width,c.height,6);x.fill();x.fillStyle='rgba(255,255,255,.16)';x.fillRect(0,404,c.width,2);NLK.pv={av:nlClean(av)};NLK.force=nk;
    try{CA.sc=2.6;x.drawImage(caBake(CA_OFF,PCCOL.helm,0,1,'st'),50,4);CA.sc=1;
      g=x;rgDraw(70,400,104,CA_OFF,PCCOL.helm,0,1,{f:1});rgDraw(290,400,104,CA_OFF,PCCOL.helm,0,1,{f:'B'});
      NLK.pv=null;const cc=DATA.crewCol||{},cols=[cc.bridge||'#90caf9',cc.turret||'#ef9a9a',cc.engine||'#a5d6a7',cc.dc||'#4dd0e1'];
      [[CA_DIV.bridge,0],[CA_DIV.turret,1],[CA_DIV.engine,2],[CA_WO,3]].forEach(([co,i],j)=>{const col=typeof cols[i]==='string'?cols[i]:'#90caf9';CA.sc=1;x.drawImage(caBake(co,col,j%3,j%2,'st'),8+j*92,412,80,96)})}
    catch(e){console.error(e)}finally{CA.sc=sv;g=g0;NLK.pv=null}};
  // 軍人らしい表情の小さな見本（いまの髪・はだ・輪郭・ひげで）
  const thumbs=()=>{el.querySelectorAll('canvas.mfc').forEach(c=>{const x=c.getContext('2d'),a=nlClean(Object.assign({},av,{mf:Number(c.dataset.mf)}));x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,76,76);x.setTransform(1.36,0,0,1.36,38,34);
    x.fillStyle=T.colors.skin[a.skin||0];x.beginPath();x.arc(0,0,23,0,7);x.fill();nlAvHead(x,a,'F',false)})};
  const draw=()=>{const hcCur=av.hx?'x'+av.hx:'c'+(av.hc==null?1:av.hc);
    el.innerHTML=`<h2>キャラメイク</h2><div class="sub0">あなたの士官の表情・顔の輪郭・髪の色・はだの色をえらびます。あなたが動かす役の士官が、この姿になります。制服と帽子は、えらんだ海軍のものです。</div>
     <div class="wrap"><div class="pv"><canvas id="nlPv" width="380" height="530" style="width:380px;height:530px"></canvas><div><b>${nn?esc(nn)+'の士官':'士官の制服'}</b><br>上：あなた（前・横・後ろ）　下：この海軍の水兵・砲員・機関班・准士官</div></div>
     <div class="ops">${pics('顔（やわらかい表情）','face',T.names.face,'24 12 52 52',(f,i)=>{f.face=i;delete f.mf},i=>!av.mf&&av.face===i)}
      <div><div class="lb">顔（軍人らしい表情）</div><div class="ch pic">${NL_MF.slice(1).map((F,i)=>`<button type="button" data-k="mf" data-v="${i+1}" aria-pressed="${av.mf===i+1}"><canvas class="mfc" data-mf="${i+1}" width="76" height="76" style="width:38px;height:38px"></canvas><span>${F.n}</span></button>`).join('')}</div></div>
      <div class="row2">${row('顔の輪郭','jaw',NL_JAW_N.map((n,i)=>[i,n]),av.jaw||0)}${row('ひげ','brd',NL_BRD_N.map((n,i)=>[i,n]),av.brd||0)}${row('ほおの傷','scar',[[0,'なし'],[1,'あり']],av.scar||0)}</div>
      ${row('めがね','gls',[[0,'なし'],[1,'丸めがね'],[2,'四角めがね']],av.gls||0)}
      ${row('髪の色','hcx',T.names.hc.map((n,i)=>['c'+i,n,T.colors.hc[i]]).concat(NL_HX.slice(1).map((h,i)=>['x'+(i+1),h[0],h[1]])),hcCur)}
      <div class="row2">${row('はだの色','skin',T.names.skin.map((v,i)=>[v,String(i+1),T.colors.skin[v]]),av.skin||0)}
      ${row('まつげ','lash',[[0,'なし'],[1,'まつげ']],av.lash||0)}${row('そばかす','frk',[[0,'なし'],[1,'そばかす']],av.frk||0)}</div>
     </div></div>
     <div class="bt"><button id="nlNo">やめる</button>${mine?'<button id="nlDel">姿を消して、もとの士官にもどす</button>':''}${typeof showCareer==='function'?'<button id="nlCb">この姿にして、経歴をえらぶ</button>':''}<button class="ok" id="nlOk">この姿にする</button></div>`;
    el.querySelectorAll('.ch button').forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=b.dataset.v;
      if(k==='hcx'){if(v[0]==='x'){av.hx=Number(v.slice(1))}else{delete av.hx;av.hc=Number(v.slice(1))}}else{av[k]=Number(v);if(k==='face')delete av.mf}draw()});
    $('nlNo').onclick=close;if($('nlCb'))$('nlCb').onclick=()=>{nlSaveMine(av);NLA.onload=null;NLK.pv=null;NLK.force=null;el.style.display='none';showCareer(()=>nlEditor(back))};$('nlOk').onclick=()=>{nlSaveMine(av);close()};const d=$('nlDel');if(d)d.onclick=()=>{nlSaveMine(null);close()};
    preview();thumbs()};
  NLA.onload=()=>{preview();thumbs()};draw();el.style.display='flex'}
// メニューに「キャラメイク」を足す（顔の絵つき）
{const _sm=showMenu;showMenu=function(page){_sm(page);if(page)return;const mn=document.querySelector('#title .menu');if(!mn||$('mChar')||typeof TrailAvatar==='undefined')return;const a=nlMine();
  mn.insertAdjacentHTML('beforeend',`<button class="mb" id="mChar"><small>あなたの士官${a?'（作成ずみ）':''}</small><b>キャラメイク</b>${a?`<svg viewBox="20 8 60 60" width="46" height="46" style="float:right;margin:-34px 0 0 6px" aria-hidden="true">${nlFixCol(TrailAvatar.inner(nlAvT(a)),a)}</svg>`:''}士官の表情・顔の輪郭・髪の色をえらびます。制服は、えらんだ海軍のものになります。</button>`);
  $('mChar').onclick=()=>nlEditor(()=>showMenu())};
  if(!/notitle/.test(location.search)&&$('title')&&$('title').style.display!=='none'&&document.querySelector('#title .menu'))showMenu()}
