// ===== クレジット（先生 2026-12-15「スタートメニューの下のクレジットは、別にクレジットの項目を作ってそこに収める」） =====
// 使わせていただいた素材の表。足すときは CREDITS の行を足す（n＝何に使ったか、title＝作品の名前、by＝作者、lic＝ライセンス、url＝配布元）。
// メニューのはじめの画面の右下の「クレジット」をおすと、この表が出る。
const CREDITS={
 models:[
  {n:'三連装の機関砲の模型',title:'Type 96 25 mm AA gun',by:'trolosqlfod',lic:'CC BY 4.0',url:'https://skfb.ly/otWtY'},
  {n:'台座式の機関砲の模型',title:'Flak-88 Anti Aircraft Gun',by:'Muhamad Mirza Arrafi',lic:'CC BY 4.0',url:'https://skfb.ly/ptoYq'},
  {n:'配電盤の模型',title:'Control System',by:'patspet',lic:'CC BY 4.0',url:'https://skfb.ly/oyZPy'},
  {n:'バケツの模型',title:'Galvanised Steel Bucket',by:'DJMiddi',lic:'CC BY 4.0',url:'https://skfb.ly/o8uSz'},
  {n:'工具箱の模型',title:'Old Tool Box',by:'Марк',lic:'CC BY 4.0',url:'https://skfb.ly/6SPID'},
  {n:'艦長室の机の模型',title:'Old soviet table with control panel',by:'Mikhail Kosaykin',lic:'CC BY 4.0',url:'https://skfb.ly/6X6qK'},
  {n:'艦長室のいすの模型',title:'Chair',by:'Spark',lic:'CC BY 4.0',url:'https://skfb.ly/6UKOu'},
  {n:'電話の模型',title:'Vintage Phone',by:'d2609779322',lic:'CC BY 4.0',url:'https://skfb.ly/oFFJr'},
  {n:'燃料管の模型',title:'Poppy Playtime 4 Gas Pipe',by:'FuzerGamesTV',lic:'CC BY 4.0',url:'https://skfb.ly/puCWS'},
  {n:'タラップの踊り場の模様',title:'Seamless PBR Texture Metal 01',by:'-Arthur-',lic:'CC BY 4.0',url:'https://skfb.ly/o7CoP'},
  {n:'機関室の蒸気機関の模型',title:'Steam Engine Lowpoly',by:'Kaan Kırcalı',lic:'CC BY 4.0',url:'https://skfb.ly/6RuTQ'},
  {n:'効果の絵',title:'Kenney Particle Pack',by:'Kenney',lic:'CC0',url:''},
  {n:'水兵・士官の歩き方と立ち姿の動き',title:'Mixamo',by:'Adobe',lic:'Mixamo の利用条件（商用可・使用料なし）',url:'https://www.mixamo.com/'},
  {n:'3Dの水兵の動き（試し）',title:'Mixamo',by:'Adobe',lic:'Mixamo の利用条件（商用可・使用料なし）',url:'https://www.mixamo.com/'},
  {n:'乗員を鍛える画面のアイコン',title:'Game-icons.net',by:'Lorc・Delapouite ほか',lic:'CC BY 3.0',url:'https://game-icons.net/'}],
 libs:[
  {title:'PixiJS・pixi-filters',lic:'MIT License'},
  {title:'three.js',lic:'MIT License'},
  {title:'matter-js',lic:'MIT License'},
  {title:'Firebase JavaScript SDK',lic:'Apache License 2.0'}]};
(function(){const st=document.createElement('style');st.textContent=`
#title #mCred{position:absolute;right:16px;bottom:12px;font:inherit;font-size:13px;padding:6px 16px;border-radius:4px;border:1px solid #4a6680;background:rgba(10,22,34,.85);color:#c9d6e2;cursor:pointer}
#title #mCred:hover{border-color:#e0a93b;color:#f4e6c8}
#title .crd{width:1040px;max-height:462px;overflow:auto;background:rgba(8,16,26,.82);border:1px solid #33506a;border-radius:8px;padding:10px 18px;text-align:left}
#title .crd table{width:100%;border-collapse:collapse;font-size:13px;color:#dfe8f0}
#title .crd th{text-align:left;font-size:12px;color:#e0a93b;font-weight:bold;padding:4px 8px;border-bottom:1px solid #5a4316}
#title .crd td{padding:3px 8px;border-bottom:1px solid rgba(74,102,128,.35);line-height:1.5}
#title .crd td.u{color:#8fb8d8;font-size:12px}
#title .crd h4{margin:12px 0 4px;font-size:14px;color:#ffd27a;letter-spacing:.08em}#title .crd h4:first-child{margin-top:2px}
#title .crd p{margin:4px 0;font-size:13px;color:#c9d6e2;line-height:1.7}`;document.head.appendChild(st)})();
{const sm0=showMenu;showMenu=function(page){const t=$('title');
  if(page==='credit'&&t){TUT=null;const e=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    t.innerHTML=`<h1>バトルシップコマンダー</h1><div class="en">BATTLESHIP COMMANDER</div><div class="sub2"><div class="h3">クレジット</div>
      <div class="crd"><h4>使わせていただいた素材</h4><table><tr><th>使った所</th><th>作品の名前</th><th>作者</th><th>ライセンス</th><th>配布元</th></tr>
      ${CREDITS.models.map(c=>`<tr><td>${e(c.n)}</td><td>${e(c.title)}</td><td>${e(c.by)}</td><td>${e(c.lic)}</td><td class="u">${e(c.url)}</td></tr>`).join('')}</table>
      <p>CC BY 4.0 の模型は、このゲームに合わせて形・色を変え、軽くして使っています。</p>
      <h4>使っているプログラムの部品</h4><p>${CREDITS.libs.map(c=>e(c.title)+'（'+e(c.lic)+'）').join('　／　')}</p></div>
      <button class="back" id="mnBack">もどる</button></div>`;
    $('mnBack').onclick=()=>showMenu();t.style.display='flex';return}
  const r=sm0.apply(this,arguments);
  if(!page&&t&&!$('mCred')){const b=document.createElement('button');b.id='mCred';b.textContent='クレジット';b.title='使わせていただいた素材の作者とライセンス';b.onclick=()=>showMenu('credit');t.appendChild(b)}
  return r}}
if($('title')&&$('title').style.display!=='none'&&!$('mCred')&&$('mTut')){const b=document.createElement('button');b.id='mCred';b.textContent='クレジット';b.onclick=()=>showMenu('credit');$('title').appendChild(b)}
