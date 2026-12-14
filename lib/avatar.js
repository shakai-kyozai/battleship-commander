/* ===================================================================
   avatar.js　登山者の姿（キャラメイク）— ソーシャルトレイルから切り出した部品
   - ソーシャルトレイルと同じ見た目・同じデータの形で、姿の絵（SVG）、動かすための部品（リグ）、
     キャラメイクの画面を、ほかのゲームでも使えるようにしたもの。
   - 読みこむと、window.TrailAvatar が使えるようになる（使い方は「avatar.js 使い方.docx」）。
   - 中身の絵の部分は、ソーシャルトレイルの index.html とまったく同じ。ソーシャルトレイルで
     装備や髪型を足したときは、index.html の「var WEAR =」から「function climberSVG」までを
     この中の同じ部分と入れかえれば、そろう。
   =================================================================== */
(function (global) {
'use strict';
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

/* ---------- ここから：ソーシャルトレイルの index.html と同じ部分 ---------- */
var WEAR = ['#d2412f', '#e3812f', '#e2b934', '#3b8a57', '#2f6f99', '#2b3e66', '#6a4592', '#727a82', '#d0567f', '#5aa7d6', '#8a6a3a', '#2a2d31'];
var WEAR_N = ['赤', '橙', '黄', '緑', '青', '紺', '紫', '灰', 'ピンク', '水色', '茶', '黒'];
var PACK = ['#2a2f33', '#7a5230', '#4a6b3a', '#9e3a2e'], PACK_N = ['黒', '茶', '深緑', 'えんじ'];
var SKIN = ['#f6d2b3', '#e5b48a', '#c48b5f', '#fbe5d3', '#8f5b3c'], SKIN_ORDER = [3, 0, 1, 2, 4];
var HAT_N = ['キャップ', 'ニット帽', 'ヘルメット', 'かぶらない'], SEX_N = ['えらばない', '男子', '女子'];
// 髪型・髪の色・小物・ズボンの色（だれでもどれでもえらべる。性別は、民族衣装などの形と、はじめの髪型にだけ使う）
var HSTY_N = ['みじかい', 'ふつう', '肩まで', 'ボブ', 'ポニーテール', 'おだんご', '長い髪', 'ぱっつん', 'ぼうず', 'センター分け'];
var HSTY_WIDE = [0, 0, 1, 1, 0, 0, 1, 1, 0, 0];
var HSTY_BK = ['short', 'short', 'shoulder', 'bob', 'pony', 'bun', 'long', 'bob', 'buzz', 'short'];
var HAIRC = ['#231c19', '#3a2a20', '#5e3d26', '#7c5534'], HAIRC_N = ['黒', 'こげ茶', '茶', '明るい茶'];
var PANTS = ['#3b4650', '#202428', '#4b5a3a', '#7a6a52', '#33507a', '#6e2f30'], PANTS_N = ['灰紺', '黒', 'オリーブ', 'ベージュ', 'デニム', 'えんじ'];
var BANG_N = ['左に流す', '3つに分ける', '右に流す'], BANG_DEF = [2, 0, 1, 0, 2, 1, 0, 1, 1, 1];   // 髪型ごとの、はじめの前髪の流れ
function bangOf(o) { var b = o && o.bang; return b != null && b >= 0 && b < 3 ? Number(b) : BANG_DEF[hairOf(o)]; }
// 前髪の下のふち（右のこめかみ 66,29 から 左のこめかみ 34,29 まで）。左に流す形を左右反転して、右に流す形を作る
function bangEdge(kind) {
  var L = [[63, 33, 57, 33], [57, 28, 55, 22], [52, 30, 45, 32], [45, 28, 43, 23], [40, 30, 35, 32], [34, 31, 34, 29]];
  var M = [[64, 32, 60, 32], [58, 26, 55.5, 21.5], [53, 30, 50, 31], [47, 30, 44.5, 21.5], [42, 26, 40, 32], [36, 32, 34, 29]];
  var P = [[62, 31, 58, 30], [53, 27, 50, 20], [47, 27, 42, 30], [38, 31, 34, 29]];
  var seg = kind === 1 ? M : kind === 3 ? P : L;
  if (kind === 2) { var pts = [[66, 29]].concat(L.map(function (q) { return [q[2], q[3]]; })), out = [];
    for (var i = L.length - 1; i >= 0; i--) out.push([100 - L[i][0], L[i][1], 100 - pts[i][0], pts[i][1]]); seg = out; }
  return seg.map(function (q) { return ' Q' + q.join(' '); }).join('');
}
var GLS_N = ['なし', '丸めがね', '四角めがね'], FRK_N = ['なし', 'そばかす'], LASH_N = ['なし', 'まつげ'];
function hairOf(o) { var h = o && o.hair; if (h != null && h >= 0 && h < HSTY_N.length) return Number(h); var x = o && o.sex || 0; return x === 2 ? 2 : x === 1 ? 0 : 1; }
function lashOf(o) { return o && o.lash != null ? Number(o.lash) : (o && o.sex === 2 ? 1 : 0); }
function hairStyle(n, sk, bang) {
  var H = function (d, ex) { return '<path d="' + d + '" fill="' + HAIR + '"' + (ex || '') + '/>'; };
  var side = function (a) { return H(a); };
  // 頭の上の髪：頭の輪郭より少し大きくふくらませ、おでこに前髪をおろす（地肌が見えないように）
  // 横の髪も頭の上の髪とひと続きで描く（こめかみに地肌のすき間が出ないように）
  // 前髪は3つの房に分け、房のあいだからおでこが少し見えるようにする
  var bang3 = bangEdge(bang == null ? 1 : bang);
  var topN = H('M24 48 Q22 9 50 8 Q78 9 76 48 L71 47 Q70 36 66 29' + bang3 + ' Q30 36 29 47z'), topW = H('M21 52 Q19 7 50 6 Q81 7 79 52 L72 50 Q71 38 66 29' + bang3 + ' Q29 38 28 50z');
  // こめかみの髪：頭の上の髪と、もみあげ・横の髪を切れ目なくつなぐ（帽子をかぶらないとき）
  var brN = '', brW = '';
  // 耳（髪が短い髪型だけ。頭の横から少し出す）
  var ears = sk ? '<ellipse cx="26.6" cy="43" rx="3.2" ry="4.6" fill="' + sk + '"/><ellipse cx="73.4" cy="43" rx="3.2" ry="4.6" fill="' + sk + '"/><path d="M26 41 q-1.4 2 0 4 M74 41 q1.4 2 0 4" stroke="rgba(0,0,0,.18)" stroke-width="1" fill="none"/>' : '';
  var sideS = side('M26 31 Q26 40 29 45 L33 32z M74 31 Q74 40 71 45 L67 32z'), backSh = H('M23 40 Q22 12 50 11 Q78 12 77 40 Q79 58 68 64 L32 64 Q21 58 23 40z');
  return [
    { front: side('M27 31 Q27 40 30 45 L33 32z M73 31 Q73 40 70 45 L67 32z'), top: H('M25 44 Q24 9 50 8 Q76 9 75 44 L71 43 Q70 34 66 29' + bang3 + ' Q30 34 29 43z'), back: ears },
    { top: H('M26 42 Q25 11 50 11 Q75 11 74 42 L71 41 Q70 33 66 29' + bang3 + ' Q30 34 29 41z'), back: ears },
    { back: backSh, front: side('M26 30 Q27 44 31 51 L35 31z M74 30 Q73 44 69 51 L65 31z'), top: topW },
    { back: H('M23 38 Q21 11 50 10 Q79 11 77 38 L78 56 Q50 60 22 56z'), front: side('M25 32 Q24 48 30 56 L33 33z M75 32 Q76 48 70 56 L67 33z'), top: H('M22 50 Q21 9 50 8 Q79 9 78 50 L71 50 Q70 34 66 29' + bang3 + ' Q30 38 29 50z') },
    { back: ears + H('M64 20 Q86 22 84 46 Q82 60 75 66 Q78 44 68 30z') + '<circle cx="66" cy="23" r="3" fill="#2a2f33"/>', front: sideS, top: topN },
    { back: ears + '<circle cx="50" cy="9" r="8" fill="' + HAIR + '"/>', front: sideS, top: topN },
    { under: H('M24 48 L20 90 Q50 96 80 90 L76 48z'), back: backSh, front: side('M25 30 Q24 50 30 62 L35 31z M75 30 Q76 50 70 62 L65 31z'), top: topW },
    { back: H('M23 38 Q21 11 50 10 Q79 11 77 38 L77 54 L23 54z'), front: side('M24 29 L24 54 L30 54 L30 29z M76 29 L76 54 L70 54 L70 29z'), top: H('M25 31 Q25 12 50 12 Q75 12 75 31z') },
    { back: ears, top: H('M27.5 33 Q27 15 50 15 Q73 15 72.5 33 Q50 24 27.5 33z', ' opacity=".6"') },
    { front: side('M26 31 Q26 42 30 48 L34 32z M74 31 Q74 42 70 48 L66 32z'), top: H('M24 48 Q22 8 50 7 Q78 8 76 48 L71 47 Q70 34 66 29' + bangEdge(3) + ' Q30 34 29 47z'), back: ears }
  ][n] || {};
}
// 背面の髪（山登りゲームのうしろ姿）
function hairBackView(kind, sk) {
  var H = function (d, ex) { return '<path d="' + d + '" fill="' + HAIR + '"' + (ex || '') + '/>'; }, C = '<circle cx="50" cy="38" r="23" fill="' + HAIR + '"/>';
  var ears = '<ellipse cx="26.6" cy="43" rx="3.2" ry="4.6" fill="' + sk + '"/><ellipse cx="73.4" cy="43" rx="3.2" ry="4.6" fill="' + sk + '"/>';
  if (kind === 'short' || kind === 'buzz' || kind === 'pony' || kind === 'bun') return ears + hairBackView2(kind, sk, H, C);
  return hairBackView2(kind, sk, H, C);
}
function hairBackView2(kind, sk, H, C) {
  if (kind === 'buzz') return '<circle cx="50" cy="38" r="23" fill="' + sk + '"/>' + H('M27 38 Q27 15 50 15 Q73 15 73 38 Q73 48 66 52 Q50 56 34 52 Q27 48 27 38z', ' opacity=".6"');
  if (kind === 'short') return '<circle cx="50" cy="38" r="23" fill="' + sk + '"/>' + H('M27 38 Q27 14 50 14 Q73 14 73 38 Q73 50 65 55 Q57 52 50 56 Q43 52 35 55 Q27 50 27 38z');
  if (kind === 'bob') return C + H('M27 46 Q50 60 73 46 L76 56 Q50 62 24 56z');
  if (kind === 'long') return C + H('M30 50 Q50 66 70 50 L72 60 Q50 70 28 60z') + H('M27 50 L23 88 Q50 94 77 88 L73 50z');
  if (kind === 'pony') return '<circle cx="50" cy="38" r="23" fill="' + sk + '"/>' + H('M27 38 Q27 14 50 14 Q73 14 73 38 Q72 50 62 54 Q50 52 38 54 Q28 50 27 38z') + H('M46 30 Q41 56 50 78 Q59 56 54 30z') + '<circle cx="50" cy="31" r="3.2" fill="#2a2f33"/>';
  if (kind === 'bun') return '<circle cx="50" cy="38" r="23" fill="' + sk + '"/>' + H('M27 38 Q27 14 50 14 Q73 14 73 38 Q72 50 62 54 Q50 52 38 54 Q28 50 27 38z') + '<circle cx="50" cy="14" r="8.5" fill="' + HAIR + '"/><path d="M43 14 h14" stroke="rgba(0,0,0,.25)" stroke-width="1"/>';
  return C + H('M30 50 Q50 66 70 50 L72 60 Q50 70 28 60z');   // shoulder
}
// めがね・そばかす（顔の上に重ねる）
function faceExtra(o) {
  var s = '';
  if (o.frk === 1) [[35, 45], [37.6, 47.2], [33.4, 47.8], [65, 45], [62.4, 47.2], [66.6, 47.8]].forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r=".85" fill="#a8694a" opacity=".85"/>'; });
  var st = ' stroke="' + INK + '" stroke-width="1.5" fill="rgba(255,255,255,.12)"';
  if (o.gls === 1) s += '<circle cx="42" cy="40" r="6.8"' + st + '/><circle cx="58" cy="40" r="6.8"' + st + '/><path d="M48.8 40 h2.4 M35.2 39 l-7 -2 M64.8 39 l7 -2" stroke="' + INK + '" stroke-width="1.5" fill="none"/>';
  if (o.gls === 2) s += '<rect x="35" y="34.5" width="13.6" height="11" rx="2"' + st + '/><rect x="51.4" y="34.5" width="13.6" height="11" rx="2"' + st + '/><path d="M48.6 39 h2.8 M35 38 l-7 -2 M65 38 l7 -2" stroke="' + INK + '" stroke-width="1.5" fill="none"/>';
  return s;
}
var FACE_N = ['にっこり', 'きりっ', 'びっくり', 'ねむそう', 'ウインク', 'にやり', 'おこり', 'なきそう', '大わらい', 'てれ', 'クール'];
var HAIR = '#3a2a20';
var INK = '#1c252c';
// 装備の絵：うしろ（back）は体より先に、ほかは体のあとに描く
var GEAR = {
  bandana: function () { return '<path d="M36 61 h28 l-6 9 l-8 -3 l-8 3z" fill="#c8332a"/><circle cx="50" cy="62" r="2" fill="#fff"/>'; },
  badge1: function () { return badge('#b8733a'); }, badge2: function () { return badge('#b9c0c6'); }, badge3: function () { return badge('#e2b934'); },
  sunglass: function () { return '<rect x="34" y="36" width="13" height="8" rx="3" fill="' + INK + '"/><rect x="53" y="36" width="13" height="8" rx="3" fill="' + INK + '"/><path d="M47 39 h6" stroke="' + INK + '" stroke-width="2"/>'; },
  goggle: function () { return '<path d="M27 38 h46" stroke="#333" stroke-width="5"/><rect x="33" y="32" width="34" height="13" rx="6" fill="#f08a2c" stroke="#333" stroke-width="2"/><path d="M38 35 l8 0" stroke="#fff" stroke-width="2" opacity=".7"/>'; },
  lamp: function (o) { var e = edges(o), w = (e.R - e.L) / 2 - 3; return '<path d="M' + (50 - w) + ' 27 Q50 20 ' + (50 + w) + ' 27" stroke="#333" stroke-width="4" fill="none"/><circle cx="50" cy="23" r="5" fill="#ffe066" stroke="#333" stroke-width="1.5"/><path d="M50 17 v-6 M43 18 l-4 -5 M57 18 l4 -5" stroke="#ffe066" stroke-width="2"/>'; },
  helmet2: function (o) { var e = edges(o); return climbHelmet(e.L - 4, e.R + 4, '#e3612f', true); },
  stick: function () { return '<path d="M80 74 L84 116" stroke="#555" stroke-width="3"/><rect x="77" y="70" width="6" height="8" rx="2" fill="#333"/><circle cx="84" cy="112" r="3" fill="none" stroke="#555" stroke-width="1.5"/>'; },
  ice: function () { return pick('#8a9aa6'); }, goldice: function () { return pick('#e2b934'); },
  down: function () { return '<path d="M30 70 Q50 74 70 70 M30 80 Q50 84 70 80 M30 90 Q50 94 70 90" stroke="rgba(255,255,255,.55)" stroke-width="2.5" fill="none"/>'; },
  crampon: function () { return '<path d="M33 116 l2 4 l2 -4 l2 4 l2 -4 l2 4 l2 -4 M55 116 l2 4 l2 -4 l2 4 l2 -4 l2 4 l2 -4" stroke="#555" stroke-width="1.5" fill="none"/>'; },
  rope: function () { return '<circle cx="27" cy="66" r="9" fill="none" stroke="#e3812f" stroke-width="4"/><circle cx="27" cy="66" r="4" fill="none" stroke="#e3812f" stroke-width="3"/>'; },
  flag: function () { return '<path d="M70 96 L76 2" stroke="#5a3b25" stroke-width="2.5"/><path d="M76 3 l20 7 l-21 7z" fill="#d2412f"/>'; },
  oxygen: function () { return '<rect x="25" y="34" width="12" height="40" rx="5" fill="#9aa5ad" stroke="' + INK + '" stroke-width="1.2"/><rect x="63" y="34" width="12" height="40" rx="5" fill="#9aa5ad" stroke="' + INK + '" stroke-width="1.2"/><rect x="27" y="30" width="8" height="6" rx="2" fill="#e3612f"/><rect x="65" y="30" width="8" height="6" rx="2" fill="#e3612f"/>'; }
};
// 登山用ヘルメット：殻・通気口・ふちの帯・反射テープ。L・R はふちの左右の位置
// かぶり物のふちを合わせる「頭の外側の線」：女子は髪の外側、ほかは顔の外側
function edges(o) { return HSTY_WIDE[hairOf(o)] ? { L: 23, R: 77 } : { L: 27, R: 73 }; }
function climbHelmet(L, R, shell, lamp) {
  var c = (L + R) / 2, y = 36;
  return '<path d="M' + L + ' ' + y + ' Q' + L + ' 6 ' + c + ' 6 Q' + R + ' 6 ' + R + ' ' + y + 'z" fill="' + shell + '" stroke="' + INK + '" stroke-width="1.4"/>' +
    '<path d="M' + (L + 1) + ' ' + (y - 4) + ' Q' + c + ' ' + (y - 9) + ' ' + (R - 1) + ' ' + (y - 4) + ' L' + R + ' ' + y + ' L' + L + ' ' + y + 'z" fill="rgba(0,0,0,.28)"/>' +
    '<rect x="' + (c - 3) + '" y="10" width="6" height="11" rx="3" fill="rgba(0,0,0,.45)"/><rect x="' + (c - 14) + '" y="14" width="5" height="9" rx="2.5" fill="rgba(0,0,0,.4)" transform="rotate(-20 ' + (c - 11.5) + ' 18.5)"/><rect x="' + (c + 9) + '" y="14" width="5" height="9" rx="2.5" fill="rgba(0,0,0,.4)" transform="rotate(20 ' + (c + 11.5) + ' 18.5)"/>' +
    '<path d="M' + (L + 4) + ' ' + (y - 2) + ' h4 M' + (R - 8) + ' ' + (y - 2) + ' h4" stroke="#ffd34a" stroke-width="2.5"/>' +
    (lamp ? '<path d="M' + (c - 13) + ' 25 h26" stroke="#333" stroke-width="3.5"/><rect x="' + (c - 6) + '" y="20" width="12" height="9" rx="3" fill="#ffe066" stroke="' + INK + '"/><path d="M' + c + ' 18 v-6 M' + (c - 7) + ' 20 l-4 -5 M' + (c + 7) + ' 20 l4 -5" stroke="#ffe066" stroke-width="2"/>' : '');
}
function badge(c) { return '<circle cx="40" cy="76" r="5" fill="' + c + '" stroke="' + INK + '" stroke-width="1"/><path d="M36.5 78 l2.5 -4 l1.5 2 l1.5 -3 l2.5 5z" fill="' + INK + '"/>'; }
function pick(c) { return '<path d="M78 64 L84 114" stroke="' + c + '" stroke-width="3.5"/><path d="M70 66 Q78 60 88 63" stroke="' + c + '" stroke-width="4" fill="none"/><path d="M84 114 l1 4" stroke="' + INK + '" stroke-width="2"/>'; }
/* ===== 登山用品店の品の絵（服・オーラ・相棒など） =====
   キーは「ストア」シートのアイテムIDと同じ（IDは変えない）。かぶり物の左右の位置は、必ず edges(o) から計算する。
   動き（光る・回る・ゆれる）は、端末で「動きを減らす」設定にしていれば止める。 */
var MOTION = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
function anim(s) { return MOTION ? s : ''; }
function spinA(cx, cy, dur) { return anim('<animateTransform attributeName="transform" type="rotate" from="0 ' + cx + ' ' + cy + '" to="360 ' + cx + ' ' + cy + '" dur="' + dur + 's" repeatCount="indefinite"/>'); }
function pulseA(lo, dur, begin) { return anim('<animate attributeName="opacity" values="1;' + lo + ';1" dur="' + dur + 's" begin="' + (begin || 0) + 's" repeatCount="indefinite"/>'); }
function bobA(dx, dy, dur) { return anim('<animateTransform attributeName="transform" type="translate" values="0 0;' + dx + ' ' + dy + ';0 0" dur="' + dur + 's" repeatCount="indefinite"/>'); }
var JACKET_D = 'M30 62 Q50 56 70 62 L72 99 Q50 103 28 99z', LEGS_D = 'M37 97 h11 v14 h-11z M52 97 h11 v14 h-11z', CLIP_N = 0;
var HOOD_BODY = 'M27 62 Q50 55 73 62 L75 101 Q50 106 25 101z', SUIT_BODY = 'M26 62 Q50 54 74 62 L76 101 Q50 106 24 101z';
function uidSvg() { return 'stc' + (++CLIP_N); }
// 柄を、上着やズボンの形で切り抜く（画面に絵がいくつあってもぶつからないよう、毎回ちがうIDにする）
function clipTo(d, inner) { var id = uidSvg(); return '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + id + ')">' + inner + '</g>'; }
function gradFill(stops, x2, y2) {
  var id = uidSvg();
  return { def: '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '" y2="' + y2 + '">' + stops.map(function (c, i) { return '<stop offset="' + (i / (stops.length - 1)) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient></defs>', url: 'url(#' + id + ')' };
}
function shade(hex, k) {
  var n = parseInt(String(hex).slice(1), 16), f = function (c) { return Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); };
  return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1);
}
// 胸などに入れる小さな山のマーク（このアプリのオリジナル）
function logo(x, y, col, s) { s = s || 1; return '<path d="M' + (x - 5 * s) + ' ' + (y + 3 * s) + ' L' + (x - 1.5 * s) + ' ' + (y - 3 * s) + ' L' + x + ' ' + (y - .5 * s) + ' L' + (x + 2 * s) + ' ' + (y - 4 * s) + ' L' + (x + 5 * s) + ' ' + (y + 3 * s) + 'z" fill="' + col + '"/>'; }
function spark(x, y, r, c) { return '<path d="M' + x + ' ' + (y - r) + ' Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + ' Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'z" fill="' + c + '"/>'; }
function glowLine(d, col, w) { return '<path d="' + d + '" stroke="' + col + '" stroke-width="' + (w * 3.4) + '" opacity=".28" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" stroke="' + col + '" stroke-width="' + w + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; }
function cuff(c) { return '<rect x="20.5" y="87" width="9" height="3" rx="1.5" fill="' + c + '"/><rect x="70.5" y="87" width="9" height="3" rx="1.5" fill="' + c + '"/>'; }
function sole(c) { return '<rect x="33" y="115" width="17" height="2" rx="1" fill="' + c + '"/><rect x="50" y="115" width="17" height="2" rx="1" fill="' + c + '"/>'; }
function hoodDown(c) { return '<path d="M26 60 Q24 46 34 43 L66 43 Q76 46 74 60 Q50 72 26 60z" fill="' + c + '"/>'; }
function strings(c) { return '<path d="M46 60 L45 71 M54 60 L55 71" stroke="' + c + '" stroke-width="1.3"/><circle cx="45" cy="72" r="1" fill="' + c + '"/><circle cx="55" cy="72" r="1" fill="' + c + '"/>'; }
// デジタル迷彩：3ピクセル角の四角を、決まった並びで散らす
function pixels(x0, x1, y0, y1, cols) {
  var s = '';
  for (var x = x0; x < x1; x += 4) for (var y = y0; y < y1; y += 4) { var h = (x * 53 + y * 29 + ((x * y) >> 3)) % 5; if (h < cols.length) s += '<rect x="' + x + '" y="' + y + '" width="' + (h ? 4.2 : 8.2) + '" height="4.2" fill="' + cols[h] + '"/>'; }
  return s;
}
function arcD(cx, cy, r, a0, a1) { var p = function (a) { a = a * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1); }; return 'M' + p(a0) + ' A' + r + ' ' + r + ' 0 0 1 ' + p(a1); }
function pickD(c, glow) { return (glow ? '<path d="M78 64 L84 114 M70 66 Q78 60 88 63" stroke="' + glow + '" stroke-width="10" opacity=".3" fill="none" stroke-linecap="round"/>' : '') + pick(c); }

/* --- 服：上着の形・そで・ズボン・くつをまとめて変える。c.wr は「姿を変える」でえらんだ上着の色 ---
   base 上着の色／sleeve 手もと／pants ズボン／boots くつ／body 上着の形／legsD ズボンの形／jacket() 上着の柄／legs() ズボンの柄／shoes() くつ底など
   over() 上着の上に重ねるもの／hood() 顔のうしろ（フード・えり）／front() 顔の前（立てたえり）／hat() 帽子のかわり／noZip まん中の線をかかない */
var OUTFIT_WEAR = { of_hoodie: 1, of_parka: 1 };   // えらんだ上着の色を使う服
var OUTFIT = {
  of_hoodie: function (c) {
    var b = c.wr, d = shade(b, -.3);
    return { base: b, sleeve: b, pants: '#262a30', boots: '#f4f4f2', body: HOOD_BODY, noZip: true,
      jacket: function () { return '<path d="M36 85 Q50 82 64 85 L62 96 Q50 98 38 96z" fill="' + d + '"/><rect x="22" y="97" width="56" height="9" fill="' + d + '"/>' + logo(50, 73, '#fff', 1.1); },
      shoes: function () { return sole('#2a2f35') + '<path d="M38 112.5 h7 M55 112.5 h7" stroke="#29a8ff" stroke-width="1.3"/>'; },
      over: function () { return strings('#fff') + cuff(d); }, hood: function () { return hoodDown(d); } };
  },
  of_parka: function (c) {
    var b = c.wr;
    return { base: '#20262c', sleeve: b, pants: '#3a4148', boots: '#4a3424', body: 'M28 62 Q50 55 72 62 L74 101 Q50 105 26 101z', noZip: true,
      jacket: function () { return '<path d="M20 50 H80 V76 L20 84z" fill="' + b + '"/><path d="M20 84 L80 76" stroke="#f2c230" stroke-width="1.8"/><path d="M50 58 V103" stroke="#f2c230" stroke-width="1.5"/><path d="M56 69 L67 67" stroke="#20262c" stroke-width="1.6"/>' + logo(38, 72, '#fff'); },
      shoes: function () { return sole('#1c1f23'); }, over: function () { return cuff('#20262c'); }, hood: function () { return hoodDown('#20262c'); } };
  },
  of_ucamo: function () {
    return { base: '#8a939c', sleeve: '#2b3036', pants: '#2b3036', boots: '#1c1f23', body: HOOD_BODY, noZip: true,
      jacket: function () { return pixels(22, 78, 52, 106, ['#2b3036', '#c9ced3']) + '<rect x="22" y="97" width="56" height="9" fill="#2b3036"/>'; },
      legs: function () { return pixels(36, 65, 96, 112, ['#6b737b']); },
      shoes: function () { return sole('#e9ecee'); }, over: function () { return strings('#e9ecee') + cuff('#1c1f23'); }, hood: function () { return hoodDown('#2b3036'); } };
  },
  of_tech: function () {
    var N = '#b6ff3b';
    return { base: '#16191d', sleeve: '#16191d', pants: '#1b1f24', boots: '#0f1113', body: 'M29 61 Q50 55 71 61 L74 101 L60 105 Q48 101 26 100z', noZip: true,
      jacket: function () { return '<path d="M30 60 L70 98" stroke="#2c3238" stroke-width="5.5"/><rect x="47" y="76.5" width="7" height="6" rx="1.2" fill="' + N + '" transform="rotate(45 50.5 79.5)"/><path d="M28 91 H42 M60 66 H71" stroke="' + N + '" stroke-width="1.4"/><rect x="31" y="66" width="10" height="2" fill="#9aa5ad"/><rect x="56" y="85" width="12" height="9" rx="1" fill="none" stroke="#2f353c" stroke-width="1.2"/>'; },
      legs: function () { return '<rect x="36" y="101" width="28" height="2.2" fill="#2f353c"/><rect x="52" y="105" width="12" height="1.4" fill="' + N + '"/>'; },
      shoes: function () { return sole(N); }, over: function () { return '<path d="M21 88 h8 M71 88 h8" stroke="' + N + '" stroke-width="1.2"/>'; },
      front: function () { return '<path d="M32 57 Q50 64 68 57 L69 64 Q50 71 31 64z" fill="#16191d"/><path d="M32 57 Q50 64 68 57" stroke="' + N + '" stroke-width="1" fill="none"/>'; } };
  },
  of_glow: function () {
    var C = '#4ff0ff', P = '#ff4fd8';
    return { base: '#121831', sleeve: '#121831', pants: '#0e1326', boots: '#0e1326', noZip: true,
      jacket: function () { return '<g>' + glowLine('M30 71 Q50 66 70 71', C, 1.3) + glowLine('M39 61 L37 100 M61 61 L63 100', C, 1.3) + glowLine('M46 81 L50 76 L54 81 L50 86z', P, 1.2) + pulseA(.5, 2.4) + '</g>'; },
      legs: function () { return '<g>' + glowLine('M39 97 V112 M61 97 V112', C, 1.2) + pulseA(.5, 2.4) + '</g>'; },
      shoes: function () { return '<path d="M34 116 h15 M51 116 h15" stroke="' + C + '" stroke-width="1.3"/>'; },
      over: function () { return '<g>' + glowLine('M21 88.5 h8 M71 88.5 h8', C, 1.1) + pulseA(.5, 2.4) + '</g>'; } };
  },
  of_coat: function () {
    var G = '#d4a72c';
    return { base: '#26201c', sleeve: '#26201c', pants: '#1c1c1c', boots: '#1a1310', body: 'M30 61 Q50 55 70 61 L76 106 Q50 110 24 106z', noZip: true,
      jacket: function () {
        var s = '<path d="M41 58 L50 77 L59 58 L55 58 L50 69 L45 58z" fill="#3d332c"/>';
        [[44, 80], [56, 80], [44, 87], [56, 87]].forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.4" fill="' + G + '"/>'; });
        return s + '<rect x="20" y="92" width="60" height="3.6" fill="#15110e"/><rect x="47.5" y="91.4" width="5" height="4.8" rx=".6" fill="none" stroke="' + G + '" stroke-width="1.2"/><path d="M50 97 L47 110 L53 110z" fill="#8b1e2d"/><path d="M50 97 V110" stroke="#15110e" stroke-width="1"/>';
      },
      over: function () { return cuff('#3d332c'); }, hood: function () { return '<path d="M33 61 L22 41 L38 53z M67 61 L78 41 L62 53z" fill="#3d332c"/>'; } };
  },
  of_expe: function () {
    return { base: '#d62828', sleeve: '#d62828', pants: '#d62828', boots: '#1b1b1b', body: SUIT_BODY, legsD: 'M35 96 h14 v15 h-14z M51 96 h14 v15 h-14z', noZip: true,
      jacket: function () { return '<path d="M18 50 H37 L33 108 H18z M82 50 H63 L67 108 H82z" fill="#1b1b1b"/>' + [70, 80, 90].map(function (y) { return '<path d="M24 ' + y + ' Q50 ' + (y + 4) + ' 76 ' + y + '" stroke="rgba(0,0,0,.3)" stroke-width="1.6" fill="none"/>'; }).join('') + '<path d="M50 60 V103" stroke="#1b1b1b" stroke-width="1.8"/>' + logo(43, 70, '#fff'); },
      legs: function () { return '<rect x="34" y="101" width="32" height="5" fill="#1b1b1b"/>'; },
      over: function () { return cuff('#1b1b1b'); }, hood: function () { return '<circle cx="50" cy="38" r="29.5" fill="#1b1b1b"/><circle cx="50" cy="38" r="27" fill="#d62828"/>'; } };
  },
  of_gold: function () {
    var G = '#e2b934';
    return { base: '#141414', sleeve: '#141414', pants: '#141414', boots: '#d4a72c', body: SUIT_BODY, noZip: true,
      jacket: function () {
        return '<path d="M18 52 H82 V63 Q50 57 18 63z" fill="' + G + '"/><path d="M24 72 L50 84 L76 72 L76 78 L50 90 L24 78z" fill="' + G + '"/>' +
          '<g>' + glowLine('M50 90 V104', '#ffe27a', 1.2) + pulseA(.4, 2) + '</g><g>' + spark(36, 68, 2.8, '#fff6c8') + pulseA(0, 1.6) + '</g><g>' + spark(64, 95, 2.3, '#fff6c8') + pulseA(0, 1.6, .8) + '</g>';
      },
      legs: function () { return '<rect x="41" y="97" width="3" height="14" fill="' + G + '"/><rect x="56" y="97" width="3" height="14" fill="' + G + '"/>'; },
      over: function () { return cuff(G); } };
  }
};

/* --- かぶり物・顔・首・手・背中・オーラ・相棒 --- */
var HIDE_HAT = { helmet2: 1, carbon: 1, bucket: 1 };   // かぶると、えらんだ帽子をかくす品
var GEAR2 = {
  bucket: function (o) { var e = edges(o), L = e.L, R = e.R; return '<path d="M' + (L + 1) + ' 31 Q' + (L + 2) + ' 9 50 9 Q' + (R - 2) + ' 9 ' + (R - 1) + ' 31z" fill="#23272c"/><path d="M' + (L - 1) + ' 30 Q50 26 ' + (R + 1) + ' 30 L' + (R + 6) + ' 38 Q50 32 ' + (L - 6) + ' 38z" fill="#2e3338"/><path d="M' + (L + 2) + ' 26 Q50 22 ' + (R - 2) + ' 26" stroke="#4a5058" stroke-width=".8" stroke-dasharray="1.5 1.5" fill="none"/>' + logo(50, 18, '#e9ecee', .9); },
  phones: function (o) { var e = edges(o), L = e.L, R = e.R; return '<path d="M' + (L - 1) + ' 36 Q' + (L - 1) + ' 7 50 7 Q' + (R + 1) + ' 7 ' + (R + 1) + ' 36" stroke="#1c1f23" stroke-width="3.6" fill="none"/><rect x="' + (L - 6) + '" y="31" width="9" height="16" rx="4.5" fill="#1c1f23"/><rect x="' + (R - 3) + '" y="31" width="9" height="16" rx="4.5" fill="#1c1f23"/><rect x="' + (L - 4) + '" y="34" width="5" height="10" rx="2.5" fill="#29d3ff"/><rect x="' + (R - 1) + '" y="34" width="5" height="10" rx="2.5" fill="#29d3ff"/>'; },
  carbon: function (o) { var e = edges(o); return climbHelmet(e.L - 4, e.R + 4, '#1d2024', true) + '<path d="M' + (e.L - 2) + ' 33.5 H' + (e.R + 2) + '" stroke="#b6ff3b" stroke-width="1.6"/>'; },
  sport: function () { var gr = gradFill(['#ff5fa2', '#7b5cff', '#29d3ff'], 1, 0); return gr.def + '<path d="M27 37 L31 36 M73 37 L69 36" stroke="#111" stroke-width="2"/><path d="M30 35 Q50 30 70 35 L68 44 Q59 47 53 42 Q50 40.5 47 42 Q41 47 32 44z" fill="' + gr.url + '" stroke="#111" stroke-width="1.2"/><path d="M34 37 L41 35.6" stroke="#fff" stroke-width="1.2" opacity=".75"/>'; },
  goggle: function (o) { var e = edges(o), gr = gradFill(['#ffcf4a', '#ff5f6d', '#7b4dff'], 0, 1); return gr.def + '<path d="M' + (e.L - 2) + ' 38 H' + (e.R + 2) + '" stroke="#222" stroke-width="5"/><rect x="30" y="30" width="40" height="16" rx="7.5" fill="#222"/><rect x="32.5" y="32.5" width="35" height="11" rx="5.5" fill="' + gr.url + '"/><path d="M36 35 L44 35" stroke="#fff" stroke-width="1.4" opacity=".7"/>'; },
  gaiter: function () { return '<path d="M29 46 Q50 52 71 46 L72 61 Q50 68 28 61z" fill="#1d2126"/><path d="M30 51 Q50 57 70 51 M30 55 Q50 61 70 55" stroke="#2c3238" stroke-width="1" fill="none"/>' + logo(61, 57, '#b6ff3b', .6); },
  stick: function () { return '<path d="M80 72 L85 116" stroke="#2a2f35" stroke-width="2.6"/><rect x="77.5" y="68" width="5" height="9" rx="2" fill="#1c1f23"/><path d="M78 74 h4" stroke="#ff5f2e" stroke-width="1.5"/><circle cx="84.7" cy="112" r="3" fill="none" stroke="#2a2f35" stroke-width="1.4"/>'; },
  neonice: function () { return '<g>' + pickD('#4ff0ff', '#4ff0ff') + pulseA(.55, 1.8) + '</g>'; },
  goldice: function () { return pickD('#e2b934', '#ffe27a') + '<g>' + spark(88, 62, 3.4, '#fff6c8') + pulseA(0, 1.5) + '</g>'; },
  flag: function () { return '<path d="M70 98 L77 0" stroke="#5a3b25" stroke-width="2.5"/><path d="M77 2 Q87 -1 97 5 Q88 9 76 15z" fill="#d2412f"/>' + logo(85, 7.5, '#fff', .7); },
  cape: function () { return '<path d="M30 57 Q12 84 3 116 Q15 110 26 116 Q38 108 50 116 Q62 108 74 116 Q85 110 97 116 Q88 84 70 57z" fill="#8b1e2d" stroke="#d4a72c" stroke-width="1.4"/><path d="M24 74 Q14 95 10 112 M76 74 Q86 95 90 112" stroke="#5e1420" stroke-width="1.3" fill="none"/><path d="M30 57 Q50 52 70 57 L68 63 Q50 58 32 63z" fill="#d4a72c"/>'; },
  glider: function () {
    var D = 'M3 26 Q50 -10 97 26 Q50 2 3 26z', st = '', cs = ['#ff5f2e', '#ffffff', '#2f6f99'];
    for (var x = 0, i = 0; x < 100; x += 8, i++) st += '<rect x="' + x + '" y="0" width="8.2" height="30" fill="' + cs[i % 3] + '"/>';
    return '<path d="M12 22 L31 62 M30 14 L34 61 M70 14 L66 61 M88 22 L69 62" stroke="#555" stroke-width=".6" opacity=".75"/>' + clipTo(D, st) + '<path d="' + D + '" fill="none" stroke="#333" stroke-width=".8"/>';
  },
  // オーラ（いちばんうしろに描く）
  au_wind: function () {
    var s = '';
    for (var k = 0; k < 3; k++) s += '<path d="' + arcD(50, 66, 42, k * 120, k * 120 + 75) + '" stroke="#5cc8ff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".85"/><path d="' + arcD(50, 66, 34, k * 120 + 60, k * 120 + 110) + '" stroke="#a8e4ff" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
    return '<ellipse cx="50" cy="66" rx="40" ry="48" fill="#c8eeff" opacity=".35"/><g>' + s + spinA(50, 66, 6) + '</g>';
  },
  au_snow: function () {
    var s = '<ellipse cx="50" cy="66" rx="42" ry="50" fill="#d6efff" opacity=".55"/>';
    [[10, 22], [88, 28], [15, 68], [90, 72], [8, 100], [93, 102], [28, 6], [72, 10]].forEach(function (p, i) {
      s += '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><g>' + '<path d="M-3.5 0 H3.5 M0 -3.5 V3.5 M-2.5 -2.5 L2.5 2.5 M-2.5 2.5 L2.5 -2.5" stroke="#4aa8ec" stroke-width="1.3" stroke-linecap="round"/><circle r="1" fill="#fff"/>' +
        anim('<animateTransform attributeName="transform" type="translate" values="0 -5;0 7" dur="3s" begin="' + (i * .37).toFixed(2) + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" dur="3s" begin="' + (i * .37).toFixed(2) + 's" repeatCount="indefinite"/>') + '</g></g>';
    });
    return s;
  },
  au_fire: function () {
    var o1 = 'M50 2 Q60 22 68 16 Q76 36 86 30 Q92 70 82 117 H18 Q8 70 14 30 Q24 36 32 16 Q40 22 50 2z', o2 = 'M50 7 Q62 24 70 20 Q80 38 89 35 Q90 72 82 117 H18 Q10 72 11 35 Q20 38 30 20 Q38 24 50 7z';
    var i1 = 'M50 22 Q57 36 63 32 Q70 50 74 48 Q78 80 72 117 H28 Q22 80 26 48 Q30 50 37 32 Q43 36 50 22z', i2 = 'M50 27 Q58 38 64 36 Q72 52 77 52 Q78 82 72 117 H28 Q22 82 23 52 Q28 52 36 36 Q42 38 50 27z';
    var mv = function (a, b, d) { return anim('<animate attributeName="d" values="' + a + ';' + b + ';' + a + '" dur="' + d + 's" repeatCount="indefinite"/>'); };
    return '<path d="' + o1 + '" fill="#ff6a1a" opacity=".9">' + mv(o1, o2, .9) + '</path><path d="' + i1 + '" fill="#ffc93c">' + mv(i1, i2, .7) + '</path>';
  },
  au_bolt: function () {
    var Y = '#ffe14d', blink = function (b) { return anim('<animate attributeName="opacity" values="1;1;.15;1;.35;1" dur="1.8s" begin="' + b + 's" repeatCount="indefinite"/>'); };
    var bolt = function (d, b) { return '<g><path d="' + d + '" fill="' + Y + '" opacity=".35" stroke="' + Y + '" stroke-width="4" stroke-linejoin="round"/><path d="' + d + '" fill="' + Y + '" stroke="#fff8b0" stroke-width="1"/>' + blink(b) + '</g>'; };
    return '<ellipse cx="50" cy="66" rx="44" ry="52" fill="#7b4dff" opacity=".2"/>' +
      bolt('M16 6 L6 34 L14 34 L8 60 L24 28 L16 28 L22 6z', 0) + bolt('M84 6 L94 34 L86 34 L92 60 L76 28 L84 28 L78 6z', .6) +
      bolt('M12 70 L5 88 L10 88 L6 104 L16 84 L11 84 L16 70z', 1.1) + bolt('M88 70 L95 88 L90 88 L94 104 L84 84 L89 84 L84 70z', .3);
  },
  au_sun: function () {
    var s = '';
    for (var k = 0; k < 16; k++) { var a = k * 22.5, p = function (b) { b = b * Math.PI / 180; return (50 + 90 * Math.cos(b)).toFixed(1) + ' ' + (40 + 90 * Math.sin(b)).toFixed(1); }; s += '<path d="M50 40 L' + p(a - 6) + ' L' + p(a + 6) + 'z" fill="' + (k % 2 ? '#ffb02e' : '#ffd54a') + '" opacity=".75"/>'; }
    return '<g>' + s + spinA(50, 40, 24) + '</g><circle cx="50" cy="40" r="34" fill="#ffe680" opacity=".5"/><circle cx="50" cy="40" r="27" fill="#fff3b0" opacity=".75"/>';
  },
  // 相棒（いちばん前に描く。左下の足もと、イヌワシは左上の空）
  pet_raicho: function () {
    return '<ellipse cx="12" cy="117" rx="8" ry="1.6" fill="rgba(0,0,0,.14)"/><g>' + bobA(0, -1.5, 1.6) +
      '<path d="M4 106 L1.5 104 L2.5 109z" fill="#222"/><ellipse cx="12" cy="109" rx="8" ry="6.5" fill="#fbfbf8" stroke="#aab4bb" stroke-width=".8"/><path d="M7 108 Q12 112 17 108" stroke="#c9d1d6" stroke-width="1" fill="none"/>' +
      '<circle cx="18" cy="102" r="4.6" fill="#fbfbf8" stroke="#aab4bb" stroke-width=".8"/><path d="M16.6 99.3 q2 -2.4 4.2 0" stroke="#e23b3b" stroke-width="1.7" fill="none" stroke-linecap="round"/><circle cx="19.6" cy="101.7" r=".9" fill="#222"/><path d="M22.4 102.2 l2.2 .7 l-2.2 .9z" fill="#333"/>' +
      '<path d="M10 115 v2 M14 115 v2" stroke="#d9dee2" stroke-width="1.6"/></g>';
  },
  pet_okojo: function () {
    return '<ellipse cx="13" cy="117" rx="7" ry="1.5" fill="rgba(0,0,0,.14)"/><g>' + bobA(0, -1.2, 1.4) +
      '<path d="M8 114 Q2 112 3 105" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M3 105 Q2.6 102.5 4 100.5" stroke="#222" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M9 117 Q6 105 11 98 Q16 95 18 101 Q20 109 17 117z" fill="#fff" stroke="#aab4bb" stroke-width=".8"/>' +
      '<circle cx="11.8" cy="90.8" r="1.6" fill="#fff" stroke="#aab4bb" stroke-width=".6"/><circle cx="18.2" cy="90.8" r="1.6" fill="#fff" stroke="#aab4bb" stroke-width=".6"/><circle cx="15" cy="94.5" r="4.6" fill="#fff" stroke="#aab4bb" stroke-width=".8"/>' +
      '<circle cx="13.3" cy="94" r=".9" fill="#222"/><circle cx="16.7" cy="94" r=".9" fill="#222"/><circle cx="15" cy="96" r=".7" fill="#e88a9a"/></g>';
  },
  pet_fox: function () {
    var O = '#e8702a';
    return '<ellipse cx="13" cy="117" rx="9" ry="1.6" fill="rgba(0,0,0,.14)"/><g>' + bobA(0, -1, 2) +
      '<path d="M8 116 Q-1 113 2 103 Q4 98 8 100 Q5 106 10 112z" fill="' + O + '"/><path d="M2 103 Q4 98 8 100 Q5 101 4 104.5z" fill="#fff"/>' +
      '<path d="M8 117 Q6 104 12 99 Q18 98 20 106 L20 117z" fill="' + O + '"/><path d="M14 102 Q19 104 18 113 Q15 108 14 102z" fill="#fff"/>' +
      '<path d="M12 92 L12.5 84.5 L16 89.5 L19.5 89.5 L23 84.5 L23.5 92 Q24 98.5 18 99 Q12 98.5 12 92z" fill="' + O + '"/><path d="M14.5 95 Q18 99.5 21.5 95 Q18 97 14.5 95z" fill="#fff"/>' +
      '<circle cx="15.5" cy="93" r=".9" fill="#222"/><circle cx="20.3" cy="93" r=".9" fill="#222"/><circle cx="18" cy="96.4" r=".9" fill="#222"/></g>';
  },
  pet_eagle: function () {
    var B = '#4a3222';
    return '<g>' + bobA(1, -2.5, 2.6) +
      '<path d="M16 14 Q8 3 0 7 Q6 9 3 12.5 Q9 11.5 7.5 15.5 Q12 13.5 16 17z M16 14 Q24 3 32 7 Q26 9 29 12.5 Q23 11.5 24.5 15.5 Q20 13.5 16 17z" fill="' + B + '"/>' +
      '<path d="M14 20 L16 25.5 L18 20z" fill="' + B + '"/><ellipse cx="16" cy="16.5" rx="3.2" ry="5" fill="' + B + '"/><circle cx="16" cy="10.5" r="2.7" fill="#c9932e"/><path d="M16 12 l-1.2 2.2 l2.4 0z" fill="#f2c230"/>' +
      '<g>' + spark(30, 3, 2, '#ffe27a') + pulseA(0, 1.7) + '</g></g>';
  }
};
['pet_raicho', 'pet_okojo', 'pet_fox'].forEach(function (k) { var f = GEAR2[k]; GEAR2[k] = function (o) { return '<g transform="translate(0 118) scale(1.45) translate(0 -118)">' + f(o) + '</g>'; }; });
(function () { var f = GEAR2.pet_eagle; GEAR2.pet_eagle = function (o) { return '<g transform="scale(1.4)">' + f(o) + '</g>'; }; })();
Object.keys(GEAR2).forEach(function (k) { GEAR[k] = GEAR2[k]; });
// 小さな花（キャンプの飾りと、服の胸の刺しゅう）
function flower(x, y, r) { var s = '<g transform="rotate(' + (r || 0) + ' ' + x + ' ' + y + ')">'; for (var i = 0; i < 5; i++) { var a = i * 72 * Math.PI / 180; s += '<circle cx="' + (x + 2.2 * Math.cos(a)).toFixed(2) + '" cy="' + (y + 2.2 * Math.sin(a)).toFixed(2) + '" r="1.6" fill="#fff" stroke="#c9a2c9" stroke-width=".4"/>'; } return s + '<circle cx="' + x + '" cy="' + y + '" r="1.2" fill="#f2c230"/></g>'; }
/* ===== 3年間で目指す品の絵（版16） ===== */
// --- 強化：登山靴（足）。左右の靴を同じ形で描く（x0 は左の靴の左はし） ---
function bootPair(one) { return one(33) + one(50); }
function sole2(x0, c) { return '<path d="M' + x0 + ' 115.5 h17 v1.6 q0 1 -1 1 h-15 q-1 0 -1 -1z" fill="' + c + '"/>'; }
function cramp(x0) { var d = 'M' + (x0 + 1) + ' 117.5'; for (var i = 0; i < 5; i++) d += ' l1.5 2.6 l1.5 -2.6'; return '<path d="' + d + '" stroke="#9aa4ac" stroke-width="1.1" fill="none"/>'; }
var GEAR3 = {
  bt1: function () { return bootPair(function (x) { return '<path d="M' + (x + 1) + ' 111 h10 q4 0 6 3 v2 h-17 v-3 q0 -2 1 -2z" fill="#5b6b7a"/>' + sole2(x, '#2a2f35') + '<path d="M' + (x + 4) + ' 112.5 h5" stroke="#e9ecef" stroke-width=".9"/><path d="M' + (x + 12) + ' 113 h3" stroke="#ff7a1a" stroke-width="1.2"/>'; }); },
  bt2: function () { return bootPair(function (x) { return '<path d="M' + (x + 2) + ' 104 h10 v6 h1 q4 0 4 4 v2 h-17 v-6 q0 -2 2 -2z" fill="#7a4a24"/><path d="M' + (x + 2) + ' 106 h10" stroke="#4e2e14" stroke-width="1.2"/>' + sole2(x, '#2a1a0f') + '<path d="M' + (x + 5) + ' 107.5 h4 M' + (x + 5) + ' 110 h4" stroke="#e8d5b0" stroke-width=".8"/>'; }); },
  bt3: function () { return bootPair(function (x) { return '<path d="M' + (x + 1) + ' 101 h12 v8 h1 q3 0 3 4 v3 h-17 v-12 q0 -3 1 -3z" fill="#e3612f"/><path d="M' + (x + 1) + ' 101 h12 v3 h-12z" fill="#1d2024"/><path d="M' + x + ' 112 h17" stroke="#1d2024" stroke-width="1.4"/>' + sole2(x, '#1d2024') + cramp(x); }); },
  bt4: function () { return bootPair(function (x) { return '<path d="M' + (x - 1) + ' 98 h15 v9 h1 q3 0 3 5 v4 h-19 v-15 q0 -3 0 -3z" fill="#f2c230"/><path d="M' + (x - 1) + ' 98 h15 v4 h-15z M' + (x - 1) + ' 107 h15 v2 h-15z" fill="#1b1b1b"/><path d="M' + (x + 6) + ' 102 v14" stroke="#1b1b1b" stroke-width="1"/>' + sole2(x - 1, '#1b1b1b') + cramp(x - 1); }); },
  bt5: function () {
    var w = function (x, dir) { var c = x + (dir < 0 ? 0 : 14); return '<path d="M' + c + ' 104 q' + (dir * 7) + ' -5 ' + (dir * 9) + ' -1 q' + (dir * -3) + ' 0 ' + (dir * -4) + ' 2 q' + (dir * 3) + ' 0 ' + (dir * 3) + ' 2 q' + (dir * -4) + ' 0 ' + (dir * -8) + ' 1z" fill="#fff6d6" stroke="#b8860b" stroke-width=".6"/>'; };
    return bootPair(function (x) { return '<path d="M' + (x + 1) + ' 102 h12 v8 h1 q3 0 3 4 v2 h-17 v-11 q0 -3 1 -3z" fill="#e2b934" stroke="#8a6410" stroke-width=".8"/><path d="M' + (x + 1) + ' 102 h12 v2.5 h-12z" fill="#fff1b8"/>' + sole2(x, '#8a6410') + w(x, x < 40 ? -1 : 1); }) + '<g>' + spark(30, 104, 2.6, '#fff6c8') + pulseA(0, 1.6) + '</g><g>' + spark(70, 108, 2, '#fff6c8') + pulseA(0, 1.6, .8) + '</g>';
  },
  // --- 強化：ピッケル（手） ---
  ice2: function () { return '<path d="M78 64 L84 114" stroke="#6b4a2b" stroke-width="3.5"/><path d="M80.2 82 L81.8 94" stroke="#2f6f99" stroke-width="4.3"/><path d="M70 66 Q78 60 88 63" stroke="#5c6873" stroke-width="4.8" fill="none" stroke-linecap="round"/><path d="M72 64.6 L84 62.2" stroke="#9fd3f0" stroke-width=".9"/><path d="M84 114 l1 4" stroke="#1c252c" stroke-width="2"/>'; },
  ice3: function () { return '<path d="M78 64 L84 114" stroke="#3a3f45" stroke-width="3.6"/><path d="M80.2 82 L81.8 94" stroke="#c0392b" stroke-width="4.3"/><path d="M70 66 Q78 60 88 63" stroke="#56616a" stroke-width="6.4" fill="none" stroke-linecap="round"/><path d="M70 66 Q78 60 88 63" stroke="#eef2f5" stroke-width="4.2" fill="none" stroke-linecap="round"/><path d="M84 114 l1 4" stroke="#1c252c" stroke-width="2"/><g>' + spark(88, 60, 2.6, '#fff') + pulseA(0, 1.8) + '</g>'; },
  ice4: function () { return '<path d="M78 64 L84 114" stroke="#1d2a5a" stroke-width="3.6"/><g><path d="M68 67 Q78 59 90 62" stroke="#7fdcff" stroke-width="10" opacity=".28" fill="none" stroke-linecap="round"/>' + pulseA(.4, 2) + '</g><path d="M68 67 L74 61 L84 59 L91 62 L84 63.5 L76 64.5z" fill="#b8ecff" stroke="#3f9ed0" stroke-width=".9"/><path d="M74 61 L77 64 M84 59 L83 63.5" stroke="#fff" stroke-width=".8"/><path d="M84 114 l1 4" stroke="#7fdcff" stroke-width="2"/>'; },
  ice5: function () { return '<g><path d="M67 67 Q78 58 91 62 M78 64 L84 114" stroke="#ffe27a" stroke-width="10" opacity=".3" fill="none" stroke-linecap="round"/>' + pulseA(.4, 2) + '</g><path d="M78 64 L84 114" stroke="#20295a" stroke-width="3.8"/><path d="M80.4 84 L81.6 92" stroke="#e2b934" stroke-width="4.4"/><path d="M68 67 Q78 59 90 62" stroke="#20295a" stroke-width="5.6" fill="none" stroke-linecap="round"/><path d="M70 66 Q78 61 88 63" stroke="#e2b934" stroke-width="1.4" fill="none"/>' +
    '<g>' + spark(74, 63, 1.4, '#fff') + pulseA(0, 1.3) + '</g><g>' + spark(83, 61, 1.2, '#fff') + pulseA(0, 1.3, .6) + '</g>' + spark(79, 56, 3.4, '#ffe27a') + '<path d="M84 114 l1 4" stroke="#e2b934" stroke-width="2"/>'; },
  // --- 3年目：酸素マスク（顔） ---
  y3_mask: function (o) { var e = edges(o); return '<path d="M38 46 L' + (e.L - 1) + ' 41 M62 46 L' + (e.R + 1) + ' 41" stroke="#2a2f35" stroke-width="2.2"/><path d="M38 44 Q50 40 62 44 L60 56 Q50 61 40 56z" fill="#3a4148" stroke="#1d2024" stroke-width="1"/><path d="M42 46 Q50 43 58 46" stroke="#6b7680" stroke-width="1" fill="none"/><circle cx="50" cy="52" r="3.2" fill="#e3612f"/><circle cx="50" cy="52" r="1.3" fill="#1d2024"/><path d="M52 56 Q56 64 64 68" stroke="#6b7680" stroke-width="2.4" fill="none"/>'; },
  // --- 実績の品：救助隊のスカーフ（首）・名ガイドの帽子（頭） ---
  ac_scarf: function () { return '<path d="M30 55 Q50 65 70 55 L67 62 Q50 71 33 62z" fill="#ff7a1a"/><path d="M44 63 L50 77 L56 63z" fill="#ff7a1a"/><path d="M31.5 58.5 Q50 68 68.5 58.5" stroke="#e9ecef" stroke-width="1.6" fill="none"/><path d="M46.5 67 h7" stroke="#e9ecef" stroke-width="1.4"/>' + logo(50, 71, '#fff', .45); },
  ac_guidehat: function (o) { var e = edges(o), L = e.L, R = e.R; return '<path d="M' + (L + 3) + ' 30 Q' + (L + 5) + ' 9 50 9 Q' + (R - 5) + ' 9 ' + (R - 3) + ' 30z" fill="#6b4a2b"/><path d="M' + (L + 3) + ' 25 H' + (R - 3) + ' V29.5 H' + (L + 3) + 'z" fill="#d4a72c"/><path d="M' + (L - 8) + ' 33 Q50 25 ' + (R + 8) + ' 33 Q50 38 ' + (L - 8) + ' 33z" fill="#5a3b20"/><circle cx="50" cy="18" r="4.2" fill="#e2b934" stroke="#7d5a0c" stroke-width=".8"/>' + logo(50, 18.6, '#7d5a0c', .55); },
  // --- オーラ：オーロラ（2年目）・ジェット気流（3年目） ---
  au_aurora: function () {
    var band = function (d, c, w, o) { return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '" opacity="' + o + '" fill="none" stroke-linecap="round"/>'; };
    return '<g>' + band('M2 30 Q26 8 50 26 Q74 44 98 20', '#3ef0a0', 12, .45) + band('M2 52 Q28 34 50 48 Q74 62 98 42', '#a96bff', 10, .38) + band('M4 74 Q30 58 52 70 Q76 82 96 66', '#3ef0a0', 8, .35) +
      anim('<animateTransform attributeName="transform" type="translate" values="0 0;5 -2;0 0;-5 2;0 0" dur="7s" repeatCount="indefinite"/>') + '</g><g>' + band('M6 40 Q30 22 52 38 Q76 54 94 32', '#c6ffe8', 3, .5) + pulseA(.2, 3) + '</g>';
  },
  au_jet: function () {
    var s = '';
    [[12, 4, 0], [28, 3, .5], [46, 4.5, 1.1], [64, 3, .3], [82, 4, .8], [100, 3, 1.4]].forEach(function (p) {
      s += '<g><path d="M-30 ' + p[0] + ' H40 M-10 ' + (p[0] + 5) + ' H25" stroke="#dff3ff" stroke-width="' + p[1] + '" stroke-linecap="round" opacity=".75"/><path d="M-30 ' + p[0] + ' H40" stroke="#7fc8ff" stroke-width="1.2" stroke-linecap="round"/>' +
        anim('<animateTransform attributeName="transform" type="translate" values="-20 0;110 0" dur="1.6s" begin="' + p[2] + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" dur="1.6s" begin="' + p[2] + 's" repeatCount="indefinite"/>') + '</g>';
    });
    return '<ellipse cx="50" cy="66" rx="44" ry="52" fill="#cfe9ff" opacity=".35"/>' + s;
  }
};
HIDE_HAT.ac_guidehat = 1;
Object.keys(GEAR3).forEach(function (k) { GEAR[k] = GEAR3[k]; });
// --- 2年目・3年目の服 ---
OUTFIT.y2_alps = function () {
  return { base: '#c0392b', sleeve: '#c0392b', pants: '#4a5a3a', boots: '#5a3b25', noZip: true,
    jacket: function () { return '<path d="M41 59 L50 70 L59 59z" fill="#2f5d3a"/>' + [76, 84, 92].map(function (y) { return '<circle cx="50" cy="' + y + '" r="1.3" fill="#f4e6c8"/>'; }).join('') +
      '<rect x="34" y="73" width="10" height="7" fill="none" stroke="#8e2a1f" stroke-width="1.1"/><rect x="56" y="73" width="10" height="7" fill="none" stroke="#8e2a1f" stroke-width="1.1"/>' + flower(38, 67, 0); },
    legs: function () { return '<rect x="36" y="104" width="28" height="8" fill="#f4f4f2"/><path d="M36 106 h28 M36 109 h28" stroke="#c0392b" stroke-width="1.2"/>'; },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return '<path d="M' + (L + 4) + ' 31 Q' + (L + 6) + ' 11 50 12 Q' + (R - 6) + ' 11 ' + (R - 4) + ' 31z" fill="#2f5d3a"/><path d="M' + (L + 4) + ' 26 H' + (R - 4) + ' V30 H' + (L + 4) + 'z" fill="#5e3a17"/>' +
        '<path d="M' + (L - 4) + ' 33 Q50 27 ' + (R + 4) + ' 33 L' + (R + 1) + ' 36 Q50 31 ' + (L - 1) + ' 36z" fill="#2a4f33"/><path d="M' + (R - 6) + ' 27 Q' + (R + 2) + ' 14 ' + (R + 6) + ' 5" stroke="#f4f4f2" stroke-width="2.2" fill="none"/><path d="M' + (R - 6) + ' 27 Q' + (R + 1) + ' 16 ' + (R + 3) + ' 9" stroke="#8a8a8a" stroke-width="1" fill="none"/>'; } };
};
OUTFIT.y2_poncho = function () {
  var P = 'M21 61 Q50 53 79 61 L87 101 Q50 109 13 101z';
  return { base: '#3a2f5a', sleeve: '#c0392b', pants: '#3a3f45', boots: '#5a3b25', noZip: true,
    over: function () {
      var st = '', cs = ['#c0392b', '#e3812f', '#f2c230', '#2e8b7a', '#6a3fa0', '#c0392b', '#2f6f99', '#e3812f'];
      for (var i = 0; i < cs.length; i++) st += '<rect x="8" y="' + (53 + i * 7) + '" width="84" height="7" fill="' + cs[i] + '"/>';
      var zz = function (y) { var d = 'M10 ' + y; for (var x = 13; x <= 90; x += 3) d += ' L' + x + ' ' + (y + ((x / 3) % 2 ? 2.4 : 0)); return '<path d="' + d + '" stroke="#fff" stroke-width="1" fill="none"/>'; };
      var fr = ''; for (var x = 15; x <= 85; x += 3) fr += '<path d="M' + x + ' ' + (101 + 6 * (1 - Math.pow((x - 50) / 37, 2))) + ' v3.5" stroke="#f2c230" stroke-width="1.3"/>';
      return clipTo(P, st + zz(66) + zz(87)) + fr + '<path d="M44 57 Q50 64 56 57" fill="#3a2f5a"/>';
    },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, D = 'M' + (L - 1) + ' 33 Q' + (L - 1) + ' 8 50 8 Q' + (R + 1) + ' 8 ' + (R + 1) + ' 33z';
      return '<path d="M' + (L - 1) + ' 29 L' + (L - 2) + ' 46 L' + (L + 5) + ' 41 L' + (L + 5) + ' 29z M' + (R + 1) + ' 29 L' + (R + 2) + ' 46 L' + (R - 5) + ' 41 L' + (R - 5) + ' 29z" fill="#c0392b"/><path d="M' + (L - 2) + ' 46 v6 M' + (R + 2) + ' 46 v6" stroke="#f2c230" stroke-width="1.6"/>' +
        clipTo(D, '<rect x="0" y="0" width="100" height="40" fill="#c0392b"/><rect x="0" y="16" width="100" height="4" fill="#f4f4f2"/><rect x="0" y="24" width="100" height="4" fill="#f2c230"/>') + '<circle cx="50" cy="6" r="4" fill="#f2c230"/>'; } };
};
OUTFIT.y3_suit = function () {
  return { base: '#f2c230', sleeve: '#f2c230', pants: '#f2c230', boots: '#1b1b1b', body: SUIT_BODY, legsD: 'M35 96 h14 v15 h-14z M51 96 h14 v15 h-14z', noZip: true,
    jacket: function () { return '<path d="M18 50 H36 L32 108 H18z M82 50 H64 L68 108 H82z" fill="#1b1b1b"/>' + [70, 80, 90].map(function (y) { return '<path d="M24 ' + y + ' Q50 ' + (y + 4) + ' 76 ' + y + '" stroke="rgba(0,0,0,.25)" stroke-width="1.6" fill="none"/>'; }).join('') +
      '<path d="M35 62 L44 98 M65 62 L56 98 M35 91 H65" stroke="#d62828" stroke-width="2.6" fill="none"/><rect x="54" y="68" width="9" height="7" rx="1.2" fill="#1d2024"/><rect x="55.5" y="69.5" width="6" height="3" fill="#7fffd4"/>'; },
    legs: function () { return '<rect x="34" y="101" width="32" height="5" fill="#1b1b1b"/>'; },
    over: function () { return cuff('#1b1b1b'); },
    hood: function () { var s = '<circle cx="50" cy="38" r="30.5" fill="#1b1b1b"/>'; for (var i = 0; i < 22; i++) { var a = i / 22 * Math.PI * 2; s += '<circle cx="' + (50 + 26.5 * Math.cos(a)).toFixed(1) + '" cy="' + (38 + 26.5 * Math.sin(a)).toFixed(1) + '" r="3" fill="#e9e2d0"/>'; } return s + '<circle cx="50" cy="38" r="25.5" fill="#e9e2d0"/>'; } };
};
// --- 相棒：育ち（0＝子ども・1＝おとな・2＝成熟）で姿が変わる ---
function petStage(o) { var p = o && o.ps; if (p && typeof p === 'object') p = p[(o.eq || {}).pet]; p = Number(p); return p === 0 || p === 1 || p === 2 ? p : 1; }
function scaleAt(inner, k, x, y) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ') translate(' + (-x) + ' ' + (-y) + ')">' + inner + '</g>'; }
var PET_DEF = {
  pet_raicho: { own: true, draw: function (st) {
    if (st === 0) return '<ellipse cx="12" cy="117" rx="6" ry="1.3" fill="rgba(0,0,0,.14)"/><g>' + bobA(0, -1.2, 1.2) + '<circle cx="11" cy="111" r="5.5" fill="#d9b47a" stroke="#9c7a45" stroke-width=".7"/><circle cx="9" cy="110" r="1" fill="#9c7a45"/><circle cx="13" cy="113" r="1" fill="#9c7a45"/><circle cx="16" cy="106" r="3.6" fill="#e3c38a" stroke="#9c7a45" stroke-width=".7"/><circle cx="17.3" cy="105.6" r=".8" fill="#222"/><path d="M19.4 106 l1.6 .6 l-1.6 .7z" fill="#333"/><path d="M10 116 v1.6 M13 116 v1.6" stroke="#9c7a45" stroke-width="1"/></g>';
    var body = st === 1 ? '#8a6a4a' : '#fbfbf8', line = st === 1 ? '#5e4630' : '#aab4bb', spots = st === 1 ? '<circle cx="9" cy="106" r="1.2" fill="#5e4630"/><circle cx="13" cy="105" r="1" fill="#5e4630"/><circle cx="16" cy="108" r="1" fill="#5e4630"/><path d="M6 110 Q12 115 18 110 L17 114 Q12 117 7 114z" fill="#fbfbf8"/>' : '<path d="M7 108 Q12 112 17 108" stroke="#c9d1d6" stroke-width="1" fill="none"/>';
    return '<ellipse cx="12" cy="117" rx="8" ry="1.6" fill="rgba(0,0,0,.14)"/><g>' + bobA(0, -1.5, 1.6) + '<path d="M4 106 L1.5 104 L2.5 109z" fill="#222"/><ellipse cx="12" cy="109" rx="8" ry="6.5" fill="' + body + '" stroke="' + line + '" stroke-width=".8"/>' + spots +
      '<circle cx="18" cy="102" r="4.6" fill="' + body + '" stroke="' + line + '" stroke-width=".8"/><path d="M16.6 99.3 q2 -2.4 4.2 0" stroke="#e23b3b" stroke-width="1.7" fill="none" stroke-linecap="round"/><circle cx="19.6" cy="101.7" r=".9" fill="#222"/><path d="M22.4 102.2 l2.2 .7 l-2.2 .9z" fill="#333"/><path d="M10 115 v2 M14 115 v2" stroke="#d9dee2" stroke-width="1.6"/></g>';
  } },
  pet_okojo: { own: true, draw: function (st) {
    var back = ['#a08a70', '#8a5a35', '#fff'][st], belly = ['#d9cbb6', '#f3e6c8', '#fff'][st], line = st === 2 ? '#aab4bb' : '#6b4a2b';
    var inner = '<path d="M8 114 Q2 112 3 105" stroke="' + back + '" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M3 105 Q2.6 102.5 4 100.5" stroke="#222" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M9 117 Q6 105 11 98 Q16 95 18 101 Q20 109 17 117z" fill="' + back + '" stroke="' + line + '" stroke-width=".8"/><path d="M12 101 Q16 100 16.5 106 Q16 112 14 116 Q12 110 12 101z" fill="' + belly + '"/>' +
      '<circle cx="11.8" cy="90.8" r="1.6" fill="' + back + '" stroke="' + line + '" stroke-width=".6"/><circle cx="18.2" cy="90.8" r="1.6" fill="' + back + '" stroke="' + line + '" stroke-width=".6"/><circle cx="15" cy="94.5" r="4.6" fill="' + back + '" stroke="' + line + '" stroke-width=".8"/><path d="M12.5 96 Q15 99 17.5 96 Q15 97.5 12.5 96z" fill="' + belly + '"/>' +
      '<circle cx="13.3" cy="94" r=".9" fill="#222"/><circle cx="16.7" cy="94" r=".9" fill="#222"/><circle cx="15" cy="96" r=".7" fill="#e88a9a"/>';
    inner = '<ellipse cx="13" cy="117" rx="7" ry="1.5" fill="rgba(0,0,0,.14)"/><g>' + bobA(0, -1.2, 1.4) + inner + '</g>';
    return st === 0 ? scaleAt(inner, .72, 12, 117) : inner;
  } },
  pet_fox: { draw: function () { var O = '#e8702a';
    return '<ellipse cx="13" cy="117" rx="9" ry="1.6" fill="rgba(0,0,0,.14)"/><g>' + bobA(0, -1, 2) + '<path d="M8 116 Q-1 113 2 103 Q4 98 8 100 Q5 106 10 112z" fill="' + O + '"/><path d="M2 103 Q4 98 8 100 Q5 101 4 104.5z" fill="#fff"/>' +
      '<path d="M8 117 Q6 104 12 99 Q18 98 20 106 L20 117z" fill="' + O + '"/><path d="M14 102 Q19 104 18 113 Q15 108 14 102z" fill="#fff"/>' +
      '<path d="M12 92 L12.5 84.5 L16 89.5 L19.5 89.5 L23 84.5 L23.5 92 Q24 98.5 18 99 Q12 98.5 12 92z" fill="' + O + '"/><path d="M14.5 95 Q18 99.5 21.5 95 Q18 97 14.5 95z" fill="#fff"/>' +
      '<circle cx="15.5" cy="93" r=".9" fill="#222"/><circle cx="20.3" cy="93" r=".9" fill="#222"/><circle cx="18" cy="96.4" r=".9" fill="#222"/></g>'; } },
  pet_eagle: { fly: true, draw: function () { var B = '#4a3222';
    return '<g>' + bobA(1, -2.5, 2.6) + '<path d="M16 14 Q8 3 0 7 Q6 9 3 12.5 Q9 11.5 7.5 15.5 Q12 13.5 16 17z M16 14 Q24 3 32 7 Q26 9 29 12.5 Q23 11.5 24.5 15.5 Q20 13.5 16 17z" fill="' + B + '"/>' +
      '<path d="M14 20 L16 25.5 L18 20z" fill="' + B + '"/><ellipse cx="16" cy="16.5" rx="3.2" ry="5" fill="' + B + '"/><circle cx="16" cy="10.5" r="2.7" fill="#c9932e"/><path d="M16 12 l-1.2 2.2 l2.4 0z" fill="#f2c230"/>' +
      '<g>' + spark(30, 3, 2, '#ffe27a') + pulseA(0, 1.7) + '</g></g>'; } },
  y2_condor: { fly: true, draw: function () { var B = '#1c1c1c';
    var w = 'M16 14 Q6 5 -3 9 Q4 10 1 13 Q8 12.5 6 16.5 Q11 14.5 16 18z';
    return '<g>' + bobA(-1, -2, 3) + '<path d="' + w + '" fill="' + B + '"/><path d="' + w + '" fill="' + B + '" transform="translate(32 0) scale(-1 1)"/><path d="M3 11.5 Q8 10.5 12 13 M29 11.5 Q24 10.5 20 13" stroke="#f4f4f2" stroke-width="1.6" fill="none"/>' +
      '<path d="M14 20 L16 25 L18 20z" fill="' + B + '"/><ellipse cx="16" cy="16.5" rx="3.2" ry="5" fill="' + B + '"/><ellipse cx="16" cy="12.6" rx="3" ry="1.6" fill="#f4f4f2"/><circle cx="16" cy="9.6" r="2.3" fill="#d98f7a"/><path d="M16 11 l-1 2 l2 0z" fill="#e9e2d0"/></g>'; } },
  y3_yak: { draw: function () { var B = '#3b2a20';
    var fr = ''; for (var x = 2; x <= 19; x += 2) fr += '<path d="M' + x + ' 112 l1 4.5 l1 -4.5" fill="' + B + '"/>';
    return '<ellipse cx="11" cy="117" rx="10" ry="1.6" fill="rgba(0,0,0,.16)"/><g>' + bobA(0, -.8, 2.4) + '<path d="M3 116 v-3 M17 116 v-3" stroke="' + B + '" stroke-width="2.4"/><ellipse cx="10" cy="107" rx="9.5" ry="6.5" fill="' + B + '"/>' + fr +
      '<path d="M2 104 Q-1 103 0 108" stroke="' + B + '" stroke-width="2.4" fill="none"/><circle cx="19" cy="103.5" r="4.4" fill="#2a1d16"/><path d="M17.5 101.8 Q19 99.5 21 101.6 L20.5 104.5 Q19 105.5 17.8 104z" fill="#e9e2d0"/>' +
      '<path d="M16 100.5 Q13 98 13.5 95.5 M22 100.5 Q25 98 24.5 95.5" stroke="#e9e2d0" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="18" cy="103" r=".7" fill="#000"/><circle cx="20.6" cy="103" r=".7" fill="#000"/></g>'; } },
  ac_owl: { draw: function () { var B = '#8a6a4a';
    return '<ellipse cx="12" cy="117" rx="7" ry="1.5" fill="rgba(0,0,0,.14)"/><g>' + bobA(0, -1, 2.2) + '<ellipse cx="12" cy="106" rx="7.5" ry="10" fill="' + B + '" stroke="#5e4630" stroke-width=".8"/>' +
      '<path d="M8 104 v2 M11 103 v2 M14 104 v2 M9.5 108 v2 M12.5 108 v2 M15.5 108 v2 M11 112 v2" stroke="#5e4630" stroke-width=".9"/><path d="M5 96.5 L7.5 99.5 L9 96z M19 96.5 L16.5 99.5 L15 96z" fill="#5e4630"/>' +
      '<circle cx="9" cy="100" r="3" fill="#f2a93b" stroke="#5e4630" stroke-width=".6"/><circle cx="15" cy="100" r="3" fill="#f2a93b" stroke="#5e4630" stroke-width=".6"/><circle cx="9" cy="100" r="1.3" fill="#111"/><circle cx="15" cy="100" r="1.3" fill="#111"/><path d="M12 101 l-1.1 1.6 h2.2z" fill="#3a2a1a"/>' +
      '<path d="M9 116 h2 M13 116 h2" stroke="#d9a520" stroke-width="1.3"/></g>'; } }
};
Object.keys(PET_DEF).forEach(function (id) {
  var d = PET_DEF[id];
  GEAR[id] = function (o) {
    var st = petStage(o), x = d.fly ? 16 : 12, y = d.fly ? 14 : 117, inner = d.draw(st);
    if (!d.own && st === 0) inner = scaleAt(inner, .7, x, y);   // 子ども：小さく
    if (!d.own && st === 2) inner = '<g><ellipse cx="' + x + '" cy="' + (d.fly ? 15 : 107) + '" rx="' + (d.fly ? 18 : 12) + '" ry="' + (d.fly ? 11 : 12) + '" fill="#ffe27a" opacity=".35"/>' + pulseA(.4, 2.4) + '</g>' + inner + '<g>' + spark(d.fly ? 31 : 22, d.fly ? 4 : 96, 2.2, '#ffe27a') + pulseA(0, 1.6) + '</g>';   // 成熟：金の光
    return d.fly ? '<g transform="scale(1.4)">' + inner + '</g>' : '<g transform="translate(0 118) scale(1.45) translate(0 -118)">' + inner + '</g>';
  };
});
var PET_STAGE_NAME = { pet_raicho: ['ひな', '夏の羽', '冬の白い羽'], pet_okojo: ['子ども', '夏の毛', '冬の白い毛'] };
function petStageName(id, st) { return (PET_STAGE_NAME[id] || ['子ども', 'おとな', '風格のある姿'])[st] || ''; }

/* ===== 女子の髪形（民族衣装・歴史の衣装を着たとき）。衣装ごとに、時代や地域に合った髪形で描く =====
   back：頭のうしろ（体の上・頭の下）に描く。front：顔の上（帽子の下）に描く。ここで頭の上の髪も描くので、衣装の帽子は topHair を描かない */
var FH_NOW = false;
var FHAIR = (function () {
  var H = function (d, c) { return '<path d="' + d + '" fill="' + (c || HAIR) + '"/>'; };
  var capC = function (c) { return H('M24 40 Q21 11 50 10 Q79 11 76 40 Q75 29 63 26 Q55 25 50 29 Q45 25 37 26 Q25 29 24 40z', c) + '<path d="M50 11 V28" stroke="rgba(0,0,0,.25)" stroke-width="1"/>'; };
  var capS = function (c) { return H('M24 40 Q21 11 50 10 Q79 11 76 40 Q75 30 66 28 Q56 31 44 28 Q34 26 28 31 Q25 34 24 40z', c) + '<path d="M40 17 Q52 22 66 27" stroke="rgba(0,0,0,.2)" stroke-width="1" fill="none"/>'; };
  var locks = function (y, c) { return H('M24 32 Q23 ' + (y - 6) + ' 28 ' + y + ' L31 34z M76 32 Q77 ' + (y - 6) + ' 72 ' + y + ' L69 34z', c); };
  var braid = function (x, y0, y1, tie) { var s = ''; for (var y = y0; y < y1; y += 4.6) s += '<ellipse cx="' + x + '" cy="' + y + '" rx="3.2" ry="3" fill="' + HAIR + '" stroke="#24190f" stroke-width=".6"/>'; return s + '<rect x="' + (x - 2.6) + '" y="' + y1 + '" width="5.2" height="2.6" rx="1" fill="' + tie + '"/><path d="M' + (x - 2) + ' ' + (y1 + 2.6) + ' l-1 4 M' + x + ' ' + (y1 + 2.6) + ' v4 M' + (x + 2) + ' ' + (y1 + 2.6) + ' l1 4" stroke="' + HAIR + '" stroke-width="1.2"/>'; };
  return {
    hidden: function () { return { back: '', front: '' }; },
    // フードやヘルメットの中：おでこにかかる前髪と、ほおの横の髪だけを描く
    hood: function () { return { back: '', front: H('M28 36 Q27 17 50 16 Q73 17 72 36 Q70 28 62 27 Q54 30 46 27 Q36 25 30 31z') + locks(44) }; },
    short: function () { return { back: '', front: capS() + locks(46) }; },
    tuck: function () { return { back: '', front: capS() + locks(42) }; },
    bun: function () { return { back: '', front: '<ellipse cx="50" cy="9" rx="10" ry="5.6" fill="' + HAIR + '"/><rect x="43" y="7" width="14" height="2.6" rx="1" fill="#c0201e"/><path d="M38 6 L62 12" stroke="#d4a72c" stroke-width="1"/>' + capC() + '<ellipse cx="25" cy="36" rx="4.2" ry="7.5" fill="' + HAIR + '"/><ellipse cx="75" cy="36" rx="4.2" ry="7.5" fill="' + HAIR + '"/>' }; },
    jomon: function () { var t = ''; for (var x = 43; x <= 57; x += 2.8) t += '<path d="M' + x + ' 12 v3.4" stroke="#8e1a17" stroke-width="1"/>'; return { back: '', front: '<ellipse cx="50" cy="9" rx="8.5" ry="6" fill="' + HAIR + '"/><rect x="41" y="9" width="18" height="4" rx="1.5" fill="#b3262e"/>' + t + capC() + locks(44) }; },
    updo: function () { return { back: '<circle cx="50" cy="12" r="8.5" fill="' + HAIR + '"/>', front: capS() + '<ellipse cx="25.5" cy="30" rx="3.6" ry="6" fill="' + HAIR + '"/><ellipse cx="74.5" cy="30" rx="3.6" ry="6" fill="' + HAIR + '"/>' }; },
    chignon: function () { return { back: '', front: capC() + H('M24 32 Q22 42 27 47 L30 36z M76 32 Q78 42 73 47 L70 36z') }; },
    pompadour: function () { return { back: H('M25 40 L21 74 L31 74 L31 52z M75 40 L79 74 L69 74 L69 52z'), front: H('M23 38 Q18 4 50 3 Q82 4 77 38 Q74 22 50 19 Q26 22 23 38z') + '<path d="M30 12 Q50 6 70 12" stroke="rgba(0,0,0,.25)" stroke-width="1" fill="none"/>' + locks(46) }; },
    bob: function () { return { back: H('M23 38 Q21 11 50 10 Q79 11 77 38 L78 54 Q72 58 66 54 L34 54 Q28 58 22 54z'), front: H('M27 32 Q30 15 50 14 Q70 15 73 32 Q62 22 44 26 Q34 28 27 32z') + H('M25 34 Q24 48 30 54 L31 36z M75 34 Q76 48 70 54 L69 36z') }; },
    okappa: function () { return { back: H('M23 38 Q21 11 50 10 Q79 11 77 38 L77 53 L23 53z'), front: H('M27 31 Q26 14 50 13 Q74 14 73 31z') + H('M24 33 L24 53 L30 53 L30 34z M76 33 L76 53 L70 53 L70 34z') }; },
    wave: function () { var c = ''; for (var x = 27; x <= 73; x += 5.75) c += '<circle cx="' + x + '" cy="' + (17 + Math.pow((x - 50) / 23, 2) * 8) + '" r="4.4" fill="' + HAIR + '"/>'; return { back: H('M23 38 Q21 11 50 10 Q79 11 77 38 Q80 46 76 50 Q72 54 68 50 L32 50 Q28 54 24 50 Q20 46 23 38z'), front: capS() + c + locks(46) }; },
    twobraid: function () { return { back: '', front: capC() + braid(25, 40, 86, '#c0201e') + braid(75, 40, 86, '#c0201e') }; },
    crown: function () { var s = ''; for (var i = 0; i <= 10; i++) { var a = Math.PI * (1 - i / 10), x = 50 + 25 * Math.cos(a), y = 30 - 16 * Math.sin(a); s += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="3.6" ry="2.8" transform="rotate(' + (90 - i * 18) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="#5a3e28" stroke="#24190f" stroke-width=".6"/>'; } return { back: '', front: capC() + s }; },
    manybraids: function () { var s = ''; [-1, 1].forEach(function (sd) { for (var k = 0; k < 4; k++) { var x0 = 50 + sd * (22 + k * 1.6), x1 = 50 + sd * (24 + k * 2.4); s += '<path d="M' + x0 + ' 36 Q' + (x0 + sd * 3) + ' 60 ' + x1 + ' ' + (82 - k * 3) + '" stroke="' + HAIR + '" stroke-width="2.2" fill="none" stroke-dasharray="3 .8"/>'; } s += '<circle cx="' + (50 + sd * 25) + '" cy="58" r="1.8" fill="#2fb3a8"/><circle cx="' + (50 + sd * 27) + '" cy="68" r="1.8" fill="#d6584f"/>'; }); return { back: s, front: capC() + locks(44) }; },
    shuruba: function () { var s = ''; for (var x = 32; x <= 68; x += 6) s += '<path d="M' + x + ' 24 Q' + (50 + (x - 50) * 1.3) + ' 14 ' + (50 + (x - 50) * .6) + ' 10" stroke="#24190f" stroke-width=".8" fill="none"/>'; return { back: '<ellipse cx="28" cy="57" rx="5.5" ry="6.5" fill="' + HAIR + '"/><ellipse cx="72" cy="57" rx="5.5" ry="6.5" fill="' + HAIR + '"/>', front: capC() + s }; },
    ponytail: function () { return { back: H('M58 12 Q82 4 84 28 Q84 46 76 58 Q78 36 66 20z'), front: capS() + '<rect x="58" y="10" width="6" height="4" rx="1.5" fill="#c0201e" transform="rotate(-20 61 12)"/>' + locks(44) }; },
    heian: function () { var K = '#141010'; return { back: H('M24 30 Q20 50 20 70 L18 104 L27 104 L29 60z M76 30 Q80 50 80 70 L82 104 L73 104 L71 60z', K), front: H('M23 38 Q22 12 50 12 Q78 12 77 38 Q76 30 66 27 Q56 25 50 28 Q44 25 34 27 Q24 30 23 38z', K) + '<path d="M50 13 V28" stroke="#3a3030" stroke-width=".8"/>' + H('M25 32 Q24 48 28 60 L31 36z M75 32 Q76 48 72 60 L69 36z', K) }; }
  };
})();
// 衣装ごとの女子の髪形（ここにない衣装は、ふだんの髪形のまま）
// 男子：フードやヘルメットで帽子を描かない衣装は、前髪を描いてから、その上にかぶり物をのせる
var MFRINGE_OF = { hist_antarctic: 1, hist_space: 1 };
function maleFringe() { return '<path d="M28 35 Q27 17 50 16 Q73 17 72 35 Q68 26 58 26 Q50 29 42 26 Q32 26 28 35z" fill="' + HAIR + '"/>'; }
var FHAIR_OF = {
  eth_maasai: 'short', eth_hmong: 'tuck', eth_habesha: 'shuruba', eth_basotho: 'short', eth_ndebele: 'short', eth_dirndl: 'crown', eth_goral: 'twobraid', eth_castile: 'chignon', eth_basque: 'tuck',
  eth_chokha: 'twobraid', eth_bhutan: 'short', eth_chuba: 'manybraids', eth_kyrgyz: 'twobraid', eth_altai: 'twobraid', y2_poncho: 'twobraid', y2_alps: 'twobraid', y3_suit: 'tuck', of_expe: 'tuck',
  hist_jomon: 'jomon', hist_egypt: 'hidden', hist_heian: 'heian', hist_roman: 'tuck', hist_mongol: 'tuck', hist_kamakura: 'tuck', hist_takeda: 'tuck', hist_shinsengumi: 'ponytail', hist_meiji: 'pompadour',
  hist_ww1de: 'tuck', hist_ww1uk: 'tuck', hist_ww1fr: 'tuck', hist_gurkha: 'tuck', hist_hikyaku: 'ponytail', hist_rail: 'tuck', hist_post: 'tuck', hist_engineer: 'tuck', hist_silk: 'bun',
  hist_suffrage: 'updo', hist_saltmarch: 'chignon', hist_vote1946: 'wave', hist_1912: 'updo', hist_1964: 'bob', hist_antarctic: 'hood', hist_aviator: 'tuck', hist_space: 'hood', hist_mobo: 'bob', hist_showa: 'okappa',
  ww2_jp: 'tuck', ww2_de: 'tuck', ww2_uk: 'tuck', ww2_us: 'tuck', ww2_su: 'tuck', ww2_cn: 'tuck'
};

/* ===== 民族衣装と歴史の衣装（登山用品店の「民族衣装」「歴史の衣装」の棚）。c.sex が 2（女子）のときは、女子の形に変わる衣装がある ===== */
var ROBE_K = 'M29 61 Q50 55 71 61 L75 105 Q50 109 25 105z', ROBE_A = 'M29 61 Q50 55 71 61 L78 111 Q50 115 22 111z',
  DRESS = 'M31 61 Q50 55 69 61 L70 83 L78 111 Q50 115 22 111 L30 83z', CAPE = 'M21 61 Q50 52 79 61 L82 104 Q50 110 18 104z';
function rc(x, y, w, h, c, ex) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"' + (ex || '') + '/>'; }
function ph(d, c, ex) { return '<path d="' + d + '" fill="' + c + '"' + (ex || '') + '/>'; }
function ln(d, c, w, ex) { return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + (w || 1) + '" fill="none"' + (ex || '') + '/>'; }
// かぶり物のない衣装の、頭の上の髪
function topHair(o, c) { if (FH_NOW && o && o.sex === 2) return ''; var e = edges(o), L = e.L, R = e.R; return ph('M' + L + ' 37 Q' + (L - 1) + ' 13 50 13 Q' + (R + 1) + ' 13 ' + R + ' 37 Q' + (R - 4) + ' 25 50 23 Q' + (L + 4) + ' 25 ' + L + ' 37z', c || HAIR); }
// くり返しの小さなもよう（帯の中に、ジグザグ・ひし形・点）
function zigRow(x0, x1, y, h, c, w) { var d = 'M' + x0 + ' ' + (y + h); for (var x = x0; x < x1; x += h) d += ' L' + (x + h / 2) + ' ' + y + ' L' + (x + h) + ' ' + (y + h); return ln(d, c, w || 1); }
function diaRow(x0, x1, y, s, c) { var r = ''; for (var x = x0; x < x1; x += s * 2.2) r += ph('M' + x + ' ' + y + ' l' + s + ' ' + (-s) + ' l' + s + ' ' + s + ' l' + (-s) + ' ' + s + 'z', c); return r; }
function dotRow(x0, x1, y, s, r, c) { var o = ''; for (var x = x0; x <= x1; x += s) o += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'; return o; }
function flowerB(x, y, r, c1, c2) { var s = ''; for (var i = 0; i < 5; i++) { var a = i * 1.2566; s += '<circle cx="' + (x + r * Math.cos(a)).toFixed(2) + '" cy="' + (y + r * Math.sin(a)).toFixed(2) + '" r="' + (r * .8) + '" fill="' + c1 + '"/>'; } return s + '<circle cx="' + x + '" cy="' + y + '" r="' + (r * .6) + '" fill="' + c2 + '"/>'; }
function fem(c) { return c && c.sex === 2; }

/* --- 1年目：アフリカ・アジアの高地 --- */
OUTFIT.eth_maasai = function (c) {
  return { base: '#c8102e', sleeve: c.sk, pants: c.sk, boots: '#6b4421', body: ROBE_K, noZip: true,
    jacket: function () { var s = ''; for (var x = 30; x < 76; x += 7) s += rc(x, 55, 1.6, 60, '#1d2a5a', ' opacity=".55"'); for (var y = 64; y < 110; y += 7) s += rc(20, y, 60, 1.6, '#1d2a5a', ' opacity=".55"');
      return s + ph('M29 61 L60 108 L75 105 L71 61z', '#a80c26', ' opacity=".5"') + ln('M30 62 L62 108', '#7a0a1c', 1.6) + ph('M66 60 Q72 58 74 66 L70 70z', '#c8102e'); },
    shoes: function () { return ln('M36 113 h11 M53 113 h11', '#3a2a20', 1.4); },
    over: function () { var s = '', cs = ['#d62828', '#f4f4f2', '#2f6f99', '#f2c230', '#3b8a57', '#e3812f']; cs.forEach(function (k, i) { s += '<ellipse cx="50" cy="61" rx="' + (19 - i * 1.7) + '" ry="' + (9 - i * .8) + '" fill="none" stroke="' + k + '" stroke-width="1.7"/>'; });
      return s + dotRow(33, 67, 70, 4.2, .9, '#fff') + '<circle cx="25" cy="80" r="3" fill="none" stroke="#f2c230" stroke-width="1.4"/><circle cx="75" cy="80" r="3" fill="none" stroke="#2f6f99" stroke-width="1.4"/>'; },
    hat: function (o) { return topHair(o) + ln('M' + (edges(o).L + 1) + ' 29 Q50 23 ' + (edges(o).R - 1) + ' 29', '#d62828', 2.2) + dotRow(36, 64, 26.2, 4, .8, '#f4f4f2'); } };
};
OUTFIT.eth_hmong = function (c) {
  var f = fem(c), ind = '#1f2a4a';
  return { base: ind, sleeve: ind, pants: ind, boots: '#1b1b1b', body: f ? ROBE_K : JACKET_D, noZip: true,
    jacket: function () {
      var s = ph('M38 59 L50 80 L62 59', 'none', ' stroke="#d62828" stroke-width="4"') + ln('M38 59 L50 80 L62 59', '#f2c230', 1.2) + ln('M35 59 L50 84 L65 59', '#3fae6a', 1.2);
      if (!f) return s + rc(20, 88, 60, 6, '#d6336c') + zigRow(22, 78, 89.5, 3, '#f2c230', .9) + rc(20, 96, 60, 8, '#2a3866') + zigRow(22, 78, 97, 3, '#fff', .8);
      var p = ''; for (var x = 22; x < 80; x += 3) p += ln('M' + x + ' 84 L' + (x - 1) + ' 108', '#0f1830', .7);
      return s + rc(20, 82, 60, 26, '#2a3866') + p + rc(20, 82, 60, 4, '#d6336c') + rc(20, 92, 60, 5, '#f2c230') + zigRow(22, 78, 92.5, 4, '#d62828', 1) + rc(20, 99, 60, 4, '#3fae6a') + diaRow(22, 78, 101, 1.6, '#fff') + rc(40, 82, 20, 26, '#d6336c', ' opacity=".85"') + diaRow(42, 58, 90, 2, '#f2c230') + diaRow(42, 58, 100, 2, '#2f6f99');
    },
    legs: function () { return f ? ln('M37 106 h11 M37 109 h11 M52 106 h11 M52 109 h11', '#f4f4f2', .8) : ''; },
    over: function () { var g = gradFill(['#ffffff', '#b9c0c6', '#eef1f3'], 0, 1); return g.def + ph('M33 60 Q50 72 67 60 Q67 66 50 70 Q33 66 33 60z', g.url, ' stroke="#8a939a" stroke-width=".6"') + '<circle cx="25" cy="82" r="5" fill="none" stroke="#d6336c" stroke-width="2"/><circle cx="75" cy="82" r="5" fill="none" stroke="#d6336c" stroke-width="2"/>'; },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      if (!f) return ph('M' + (L + 1) + ' 31 Q' + L + ' 11 50 11 Q' + R + ' 11 ' + (R - 1) + ' 31z', '#111') + rc(L + 1, 28, R - L - 2, 3, '#d62828') + '<circle cx="50" cy="10" r="3.2" fill="#d62828"/>';
      var s = ph('M' + (L - 1) + ' 34 L' + (L + 1) + ' 8 Q50 2 ' + (R - 1) + ' 8 L' + (R + 1) + ' 34z', '#141414');
      for (var y = 12; y < 32; y += 5) s += dotRow(L + 3 + (y % 2), R - 3, y, 3.4, 1.4, '#dfe3e6');
      s += rc(L - 1, 30, R - L + 2, 4, '#d62828') + zigRow(L, R, 30.5, 3, '#f2c230', .8);
      [L - 2, R + 2].forEach(function (x) { s += ln('M' + x + ' 33 V48', '#b9c0c6', .8) + '<circle cx="' + x + '" cy="40" r="1.8" fill="#dfe3e6" stroke="#8a939a" stroke-width=".4"/><circle cx="' + x + '" cy="47" r="2" fill="#dfe3e6" stroke="#8a939a" stroke-width=".4"/>'; });
      return s + '<circle cx="' + (L + 1) + '" cy="9" r="3.6" fill="#ff4f8b"/><circle cx="' + (R - 1) + '" cy="9" r="3.6" fill="#ff4f8b"/><circle cx="50" cy="4" r="3" fill="#f2c230"/>'; } };
};
OUTFIT.eth_habesha = function (c) {
  var f = fem(c), W = '#f8f6f0', tib = function (x, y, w, h) { return rc(x, y, w, h, '#2e8b57') + rc(x, y + 1, w, h - 2, '#f2c230') + diaRow(x + 1.5, x + w, y + h / 2, h / 2 - 1.2, '#d62828'); };
  return { base: W, sleeve: W, pants: f ? W : '#f1eee6', boots: '#6b4421', body: f ? ROBE_A : ROBE_K, noZip: true,
    jacket: function () { return f ? tib(45, 60, 10, 52) + tib(20, 104, 60, 6) + ln('M45 60 V112 M55 60 V112', '#c9a227', .6) : ph('M42 59 L50 72 L58 59', '#e6e1d4') + tib(46, 66, 8, 20); },
    over: function () {
      if (f) return ph('M22 58 Q30 56 36 60 L30 100 Q24 98 20 94z', '#fffdf8', ' opacity=".92"') + ph('M78 58 Q70 56 64 60 L70 100 Q76 98 80 94z', '#fffdf8', ' opacity=".92"') + ln('M20 94 Q24 98 30 100 M80 94 Q76 98 70 100', '#d4a72c', 1.8) + ln('M21 92 Q25 96 30 97.5 M79 92 Q75 96 70 97.5', '#2e8b57', 1);
      return ph('M20 60 Q50 50 80 60 L80 78 Q66 70 50 88 L50 88 Q34 70 20 78z', '#fffdf8') + ln('M20 78 Q34 70 50 88 Q66 70 80 78', '#2e8b57', 1.4) + ln('M21 75 Q35 67 50 85 Q65 67 79 75', '#d62828', 1);
    },
    hat: function (o) { return topHair(o); } };
};
OUTFIT.eth_basotho = function (c) {
  var B = '#1e3d8f';
  return { base: B, sleeve: B, pants: '#3a3f45', boots: '#1b1b1b', body: CAPE, noZip: true,
    jacket: function () { var s = '';
      [[34, 74], [58, 74], [46, 86], [22, 86], [70, 86]].forEach(function (p) { s += ph('M' + p[0] + ' ' + (p[1] + 6) + ' l4 -10 l4 10z', '#f2c230') + ph('M' + (p[0] + 2) + ' ' + (p[1] + 6) + ' h4 v3 h-4z', '#d62828') + '<circle cx="' + (p[0] + 4) + '" cy="' + (p[1] - 5) + '" r="1.6" fill="#f2c230"/>'; });
      for (var y = 66; y < 102; y += 24) s += ln('M18 ' + y + ' H82', '#f2c230', .7, ' opacity=".7"');
      return s + rc(16, 96, 70, 3, '#d62828') + rc(16, 100, 70, 1.4, '#f2c230') + ln('M20 63 V104 M80 63 V104', '#d62828', .8) + ln('M50 57 L64 104', '#14295e', 1.4); },
    over: function () { return '<circle cx="64" cy="64" r="2.4" fill="#d4a72c" stroke="#7d5a0c" stroke-width=".6"/>'; },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, s = ph('M' + (L - 5) + ' 35 Q50 29 ' + (R + 5) + ' 35 L' + (R - 4) + ' 26 L54 5 Q50 2 46 5 L' + (L + 4) + ' 26z', '#d9b56a', ' stroke="#8a6a2c" stroke-width=".8"');
      for (var y = 10; y < 33; y += 4) { var k = (y - 5) / 30, hw = 4 + k * (R - L) / 2; s += ln('M' + (50 - hw) + ' ' + y + ' Q50 ' + (y - 1.5) + ' ' + (50 + hw) + ' ' + y, '#a8843f', .7); }
      return s + ln('M44 26 Q50 23 56 26', '#5a3b25', 2) + '<path d="M50 4 q-5 -3 -3 -6 q3 -2 3 2 q0 -4 3 -2 q2 3 -3 6z" fill="#d9b56a" stroke="#8a6a2c" stroke-width=".7"/>'; } };
};
OUTFIT.eth_ndebele = function (c) {
  var f = fem(c), K = '#141414';
  return { base: '#f7f3ea', sleeve: '#2f6fb3', pants: f ? c.sk : '#3a3f45', boots: f ? '#6b4421' : '#1b1b1b', body: CAPE, noZip: true,
    jacket: function () {
      var blk = function (x, y, w, h, col) { return rc(x, y, w, h, col, ' stroke="' + K + '" stroke-width="1.6"'); };
      return blk(18, 62, 22, 14, '#d62828') + blk(40, 62, 20, 14, '#f2c230') + blk(60, 62, 22, 14, '#2f6fb3') + blk(18, 76, 16, 14, '#3b8a57') + blk(34, 76, 32, 14, '#f7f3ea') + blk(66, 76, 16, 14, '#d62828') + blk(18, 90, 64, 16, '#f2c230') +
        ph('M36 89 L44 79 L50 86 L56 79 L64 89z', '#2f6fb3', ' stroke="' + K + '" stroke-width="1.4"') + ph('M22 104 l6 -10 l6 10 l6 -10 l6 10 l6 -10 l6 10 l6 -10 l6 10 l6 -10 l4 7', 'none', ' stroke="' + K + '" stroke-width="1.6"') + ph('M24 64 l3 5 l3 -5 M66 64 l3 5 l3 -5', 'none', ' stroke="' + K + '" stroke-width="1.2"');
    },
    legs: function () { return f ? rc(36, 104, 30, 2.4, '#f2c230') + rc(36, 107, 30, 2.4, '#d62828') : ''; },
    over: function () { var s = '', cs = ['#f2c230', '#d62828', '#3b8a57', '#2f6fb3', '#f7f3ea', '#d62828']; cs.forEach(function (k, i) { s += '<ellipse cx="50" cy="' + (58 + i * 1.6) + '" rx="' + (12 + i * .6) + '" ry="4.2" fill="none" stroke="' + k + '" stroke-width="1.8"/>'; }); return s; },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + rc(L, 26, R - L, 6, '#f7f3ea', ' stroke="' + K + '" stroke-width="1"') + diaRow(L + 2, R - 2, 29, 2.2, '#2f6fb3') + dotRow(L + 3, R - 3, 29, 4.4, .9, '#d62828'); } };
};

/* --- 2年目：ヨーロッパ・コーカサス --- */
OUTFIT.eth_dirndl = function (c) {
  var f = fem(c);
  if (f) return { base: '#2e5d3a', sleeve: '#ffffff', pants: c.sk, boots: '#1b1b1b', body: DRESS, noZip: true,
    jacket: function () { var fl = ''; [[28, 96], [40, 104], [62, 98], [72, 106], [33, 108], [68, 90]].forEach(function (p) { fl += flowerB(p[0], p[1], 1.2, '#f7d7e0', '#f2c230'); });
      return rc(20, 56, 60, 10, '#ffffff') + ph('M36 60 Q50 70 64 60', '#ffffff') + rc(20, 84, 60, 32, '#b3262e') + fl + ph('M34 84 H66 L68 108 Q50 111 32 108z', '#8fb8de') + ln('M34 84 H66', '#2f5d8a', 1.6) + dotRow(38, 62, 106, 4, .9, '#fff') +
        ln('M44 68 L56 72 M44 72 L56 76 M44 76 L56 80 M56 68 L44 72 M56 72 L44 76 M56 76 L44 80', '#dfe3e6', .9) + dotRow(44, 44, 68, 4, 1, '#c0c6cc') + dotRow(56, 56, 68, 4, 1, '#c0c6cc'); },
    over: function () { return '<ellipse cx="29" cy="65" rx="6" ry="5" fill="#fff" stroke="#e1e4e7" stroke-width=".6"/><ellipse cx="71" cy="65" rx="6" ry="5" fill="#fff" stroke="#e1e4e7" stroke-width=".6"/>' + ph('M34 85 q-6 -4 -4 2 q2 4 4 -2 q4 4 4 -2 q-2 -4 -4 2z', '#2f5d8a') + ln('M34 85 l-3 8 M34 85 l1 8', '#2f5d8a', 1.2); },
    hat: function (o) { return topHair(o) + flowerB(edges(o).R - 6, 22, 1.6, '#fff', '#f2c230') + flowerB(edges(o).R - 11, 19, 1.3, '#f7a7b8', '#f2c230'); } };
  return { base: '#f4f4f2', sleeve: '#f4f4f2', pants: '#7a4a24', boots: '#3a2a20', noZip: true,
    jacket: function () { var ck = ''; for (var x = 30; x < 72; x += 4) ck += rc(x, 55, 1.2, 40, '#c9d6e6'); for (var y = 60; y < 90; y += 4) ck += rc(20, y, 60, 1.2, '#c9d6e6');
      return ck + rc(20, 86, 60, 20, '#7a4a24') + ln('M20 87 H80', '#4e2e14', 1.4) + ph('M36 59 L40 59 L42 86 L38 86z M60 59 L64 59 L62 86 L58 86z', '#7a4a24') + rc(37, 70, 26, 7, '#7a4a24', ' rx="1.5"') + ln('M37 70 h26 v7 h-26z', '#4e2e14', .8) + flowerB(50, 73.5, 1.5, '#f4f4f2', '#f2c230') + ln('M40 73.5 h4 M56 73.5 h4', '#3b8a57', 1) + '<circle cx="41" cy="88" r="1.2" fill="#d4c79a"/><circle cx="59" cy="88" r="1.2" fill="#d4c79a"/>'; },
    legs: function () { return rc(30, 103, 40, 10, '#d9d6cf') + ln('M37 105 h11 M52 105 h11 M37 108 h11 M52 108 h11', '#b4b0a6', .8); },
    over: function () { return ln('M48 61 L50 64 L52 61', '#3b8a57', 1.6); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L + 6) + ' 30 Q' + (L + 7) + ' 13 50 13 Q' + (R - 7) + ' 13 ' + (R - 6) + ' 30z', '#5f6b5a') + ln('M' + (L + 6) + ' 27 H' + (R - 6), '#d62828', 1.4) + ln('M' + (L + 6) + ' 28.6 H' + (R - 6), '#f4f4f2', 1) +
        ph('M' + (L - 3) + ' 33 Q50 27 ' + (R + 3) + ' 33 L' + (R + 1) + ' 35.5 Q50 30 ' + (L - 1) + ' 35.5z', '#4e5848') + ph('M' + (L + 5) + ' 28 L' + (L + 1) + ' 10 Q' + (L + 4) + ' 6 ' + (L + 7) + ' 10 Q' + (L + 9) + ' 6 ' + (L + 11) + ' 11 L' + (L + 8) + ' 28z', '#3a3328') + ph('M' + (L + 1) + ' 10 Q' + (L + 4) + ' 6 ' + (L + 7) + ' 10 Q' + (L + 9) + ' 6 ' + (L + 11) + ' 11 L' + (L + 10) + ' 13 L' + (L + 2) + ' 13z', '#d9d2c0'); } };
};
OUTFIT.eth_goral = function (c) {
  var f = fem(c);
  if (f) return { base: '#141414', sleeve: '#ffffff', pants: c.sk, boots: '#1b1b1b', body: DRESS, noZip: true,
    jacket: function () { var fl = ''; [[26, 92], [38, 100], [52, 92], [64, 102], [74, 92], [32, 108], [58, 108], [46, 104]].forEach(function (p, i) { fl += flowerB(p[0], p[1], 2.4, i % 2 ? '#d62828' : '#ff7aa2', '#f2c230') + ph('M' + (p[0] + 3) + ' ' + (p[1] + 1) + ' q3 -1 4 2 q-3 1 -4 -2z', '#3b8a57'); });
      return rc(20, 56, 60, 10, '#ffffff') + ph('M37 60 Q50 69 63 60', '#ffffff') + rc(20, 84, 60, 32, '#f3ead6') + fl + dotRow(36, 64, 72, 5, 1.2, '#f2c230') + dotRow(38, 62, 78, 6, 1.2, '#3b8a57') + flowerB(50, 76, 1.8, '#d62828', '#f2c230') + ln('M20 84 H80', '#f2c230', 1.2); },
    over: function () { return dotRow(38, 62, 61.5, 2.4, 1.2, '#d62828') + dotRow(40, 60, 64.5, 2.4, 1.2, '#d62828'); },
    hat: function (o) { return topHair(o); } };
  return { base: '#e9e0cf', sleeve: '#e9e0cf', pants: '#f1ece1', boots: '#3a2a20', noZip: true,
    jacket: function () { return ln('M38 60 L36 100 M62 60 L64 100', '#8a2a1f', 2.4) + ln('M38 60 L36 100 M62 60 L64 100', '#2a3866', .8, ' stroke-dasharray="2 2"') + rc(40, 59, 20, 30, '#f8f6f0') + '<circle cx="50" cy="64" r="2.4" fill="#d4a72c" stroke="#7d5a0c" stroke-width=".6"/>' +
      rc(20, 86, 60, 9, '#6b4421') + ln('M20 87 H80 M20 94 H80', '#3a2a20', .8) + [40, 50, 60].map(function (x) { return '<circle cx="' + x + '" cy="90.5" r="2.4" fill="#d4a72c" stroke="#7d5a0c" stroke-width=".6"/>'; }).join('') + ph('M26 70 q4 -4 6 0 q-3 2 -6 0z M74 70 q-4 -4 -6 0 q3 2 6 0z', '#8a2a1f'); },
    legs: function () { var h = function (x) { return ph('M' + x + ' 99 q-4 -4 0 -6 q4 2 0 6 q-4 -2 0 -6', 'none', ' stroke="#2a3866" stroke-width="1.1"') + ph('M' + x + ' 101 q-3 -2 -1 -4 M' + x + ' 101 q3 -2 1 -4', 'none', ' stroke="#d62828" stroke-width=".9"'); }; return h(43) + h(57) + ln('M42.5 97 V111 M57.5 97 V111', '#2a3866', .6); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L + 6) + ' 30 Q' + (L + 6) + ' 18 50 18 Q' + (R - 6) + ' 18 ' + (R - 6) + ' 30z', '#141414') + ph('M' + (L - 3) + ' 33 Q50 28 ' + (R + 3) + ' 33 L' + (R + 1) + ' 35.5 Q50 31 ' + (L - 1) + ' 35.5z', '#141414') + dotRow(L + 8, R - 8, 27.5, 3.2, 1.1, '#f6efdc') + ph('M' + (R - 8) + ' 26 q6 -8 8 -16 q-1 9 -6 16z', '#2a3866'); } };
};
OUTFIT.eth_castile = function (c) {
  var f = fem(c);
  if (f) return { base: '#ffffff', sleeve: '#ffffff', pants: c.sk, boots: '#1b1b1b', body: DRESS, noZip: true,
    jacket: function () { var fl = ''; [[42, 94], [50, 100], [58, 94], [46, 104], [54, 106]].forEach(function (p, i) { fl += flowerB(p[0], p[1], 1.5, ['#d62828', '#f2c230', '#3fae6a', '#ff7aa2', '#2f6fb3'][i], '#fff'); });
      return rc(20, 84, 60, 32, '#a8231f') + rc(20, 104, 60, 3, '#141414') + rc(20, 109, 60, 2, '#141414') + ph('M36 84 H64 L66 110 Q50 112 34 110z', '#1a1a1a') + fl + ln('M36 84 H64', '#d4a72c', 1); },
    over: function () { var fr = ''; for (var x = 33; x <= 67; x += 2.4) fr += ln('M' + x + ' ' + (86 - Math.abs(x - 50) * .9) + ' v3', '#5a3b25', .8);
      return ph('M24 60 Q50 54 76 60 L74 66 L50 88 L26 66z', '#2f5d3a') + ph('M30 64 L50 84 L70 64', 'none', ' stroke="#d4a72c" stroke-width="1"') + fr + ph('M40 58 Q50 64 60 58 L56 63 Q50 67 44 63z', '#fff'); },
    hat: function (o) { return topHair(o); } };
  return { base: '#f8f6f0', sleeve: '#f8f6f0', pants: '#4e3424', boots: '#1b1b1b', noZip: true,
    jacket: function () { return ph('M28 58 L44 58 L44 92 L28 92z M72 58 L56 58 L56 92 L72 92z', '#1a1a1a') + dotRow(42, 42, 66, 6, 1, '#d4c79a') + dotRow(58, 58, 66, 6, 1, '#d4c79a') + [66, 74, 82].map(function (y) { return '<circle cx="42" cy="' + y + '" r="1" fill="#d4c79a"/><circle cx="58" cy="' + y + '" r="1" fill="#d4c79a"/>'; }).join('') + rc(20, 88, 60, 7, '#c0392b') + ln('M20 91.5 H80', '#8e2a1f', .6); },
    legs: function () { return rc(30, 104, 40, 8, '#f8f6f0') + dotRow(46, 46, 101, 3, .9, '#d4c79a') + dotRow(54, 54, 101, 3, .9, '#d4c79a'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L + 7) + ' 31 L' + (L + 8) + ' 17 Q50 15 ' + (R - 8) + ' 17 L' + (R - 7) + ' 31z', '#141414') + rc(L + 7, 27, R - L - 14, 3, '#3a3f45') + ph('M' + (L - 9) + ' 33 Q50 29 ' + (R + 9) + ' 33 L' + (R + 8) + ' 35 Q50 31.5 ' + (L - 8) + ' 35z', '#141414'); } };
};
OUTFIT.eth_basque = function (c) {
  var f = fem(c);
  if (f) return { base: '#141414', sleeve: '#ffffff', pants: c.sk, boots: '#1b1b1b', body: DRESS, noZip: true,
    jacket: function () { return rc(20, 56, 60, 10, '#ffffff') + rc(20, 84, 60, 32, '#c0201e') + rc(20, 100, 60, 3, '#141414') + rc(20, 106, 60, 3, '#141414'); },
    over: function () { var fr = ''; for (var x = 30; x <= 70; x += 2.2) fr += ln('M' + x + ' ' + (80 - Math.abs(x - 50) * .75) + ' v3', '#141414', .7);
      return ph('M24 60 Q50 54 76 60 L72 66 L50 81 L28 66z', '#1a1a1a') + ln('M28 64 L50 79 L72 64', '#c0201e', 1.4) + fr; },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + ph('M' + (L - 1) + ' 33 Q' + (L - 1) + ' 11 50 11 Q' + (R + 1) + ' 11 ' + (R + 1) + ' 33 Q50 25 ' + (L - 1) + ' 33z', '#fbfbf8', ' stroke="#d9dcdf" stroke-width=".6"') + ph('M' + (R - 1) + ' 30 l7 4 l-2 5 l-6 -3z', '#fbfbf8', ' stroke="#d9dcdf" stroke-width=".6"') + ln('M' + (L + 4) + ' 30 Q50 22 ' + (R - 4) + ' 30', '#c0201e', .8, ' stroke-dasharray="2 2"'); } };
  return { base: '#fbfbf8', sleeve: '#fbfbf8', pants: '#fbfbf8', boots: '#fbfbf8', noZip: true,
    jacket: function () { return rc(20, 86, 60, 9, '#c0201e') + ln('M20 88.5 H80 M20 92.5 H80', '#8e1a17', .6) + ph('M42 59 L50 67 L58 59', '#c0201e') + ln('M48 60 V72', '#d9dcdf', .8); },
    over: function () { return ph('M70 89 l4 10 l-3 1 l-3 -10z M72 89 l6 8 l-2 2 l-5 -9z', '#c0201e'); },
    shoes: function () { return ln('M36 112 l4 3 l4 -3 l4 3 M53 112 l4 3 l4 -3 l4 3', '#c0201e', 1); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + ph('M' + (L - 4) + ' 30 Q' + (L - 2) + ' 14 52 14 Q' + (R + 6) + ' 15 ' + (R + 5) + ' 28 Q50 34 ' + (L - 4) + ' 30z', '#c0201e') + ln('M' + (L - 2) + ' 30 Q50 35 ' + (R + 3) + ' 28', '#8e1a17', 1.4) + ln('M52 14 l1 -3', '#8e1a17', 1.4); } };
};
OUTFIT.eth_chokha = function () {
  var CH = '#3d4a5c';
  return { base: '#1a1a1a', sleeve: '#1a1a1a', pants: '#141414', boots: '#141414', body: 'M14 59 L86 59 L83 108 Q50 112 17 108z', noZip: true,
    jacket: function () { var s = ''; for (var i = 0; i < 26; i++) s += ln('M' + (16 + i * 2.7) + ' 62 l' + ((i % 3) - 1) + ' 46', '#2c2c2c', .7);
      s += ph('M36 59 L64 59 L66 110 L34 110z', CH) + ph('M44 59 L50 70 L56 59z', '#7a1f1f') + ln('M50 70 V110', '#2a3442', 1);
      [38.6, 55.4].forEach(function (x0) { for (var k = 0; k < 6; k++) s += rc(x0 + k * 1.05, 63, 1.1, 12, '#20262f') + '<circle cx="' + (x0 + k * 1.05 + .55) + '" cy="63" r=".75" fill="#d9dde1"/>'; });
      return s + rc(34, 86, 32, 2.6, '#141414') + [42, 50, 58].map(function (x) { return rc(x - 1.6, 85.4, 3.2, 3.8, '#c9ced3'); }).join('') + ln('M14 59 L86 59', '#3a3a3a', 1.6); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, s = ph('M' + (L - 1) + ' 35 L' + (L - 3) + ' 6 Q50 2 ' + (R + 3) + ' 6 L' + (R + 1) + ' 35z', '#ece6da');
      for (var y = 8; y < 34; y += 4) for (var x = L; x < R; x += 4) s += '<circle cx="' + (x + (y % 8 ? 2 : 0)) + '" cy="' + y + '" r="1.9" fill="none" stroke="#c8bfae" stroke-width=".8"/>';
      return s; } };
};

/* --- 3年目：ヒマラヤ・中央アジア --- */
OUTFIT.eth_bhutan = function (c) {
  var f = fem(c);
  if (f) return { base: '#1f6f8b', sleeve: '#f4b6c8', pants: c.sk, boots: '#1b1b1b', body: ROBE_A, noZip: true,
    jacket: function () { var s = rc(20, 84, 60, 32, '#b3262e');
      [[86, '#f2c230'], [92, '#2e8b57'], [98, '#f2c230'], [104, '#2a3866']].forEach(function (b, i) { s += rc(20, b[0], 60, 4, b[1]) + (i % 2 ? zigRow(20, 80, b[0] + .5, 3, '#fff', .8) : diaRow(21, 80, b[0] + 2, 1.5, '#d62828')); });
      return s + ph('M42 59 L50 72 L58 59', '#f4b6c8') + ln('M42 59 L50 72 L58 59', '#ffffff', 1.2) + ln('M30 61 L50 86', '#145268', 1) + rc(20, 82, 60, 3, '#f2c230'); },
    over: function () { return '<circle cx="36" cy="63" r="2.2" fill="#dfe3e6" stroke="#8a939a" stroke-width=".6"/><circle cx="64" cy="63" r="2.2" fill="#dfe3e6" stroke="#8a939a" stroke-width=".6"/>' + ln('M36 65 Q50 72 64 65', '#b9c0c6', .7); },
    hat: function (o) { return topHair(o); } };
  return { base: '#8b1e2d', sleeve: '#fbfbf8', pants: '#262626', boots: '#141414', body: ROBE_K, noZip: true,
    jacket: function () { var s = ''; for (var x = 28; x < 78; x += 6) s += rc(x, 55, 1.4, 55, '#f2c230', ' opacity=".55"') + rc(x + 3, 55, .8, 55, '#1d2a5a', ' opacity=".6"'); for (var y = 62; y < 108; y += 6) s += rc(20, y, 60, 1.2, '#1d2a5a', ' opacity=".5"');
      return s + ph('M40 59 L50 76 L60 59 L56 59 L50 70 L44 59z', '#fbfbf8') + ln('M30 61 L56 90', '#5e1420', 1.4) + rc(20, 88, 60, 4, '#2e8b57') + zigRow(20, 80, 88.5, 3, '#f2c230', .8); },
    legs: function () { return ln('M38 106 l9 4 M38 110 l9 -4 M53 106 l9 4 M53 110 l9 -4', '#555', .7); },
    hat: function (o) { return topHair(o); } };
};
OUTFIT.eth_chuba = function (c) {
  var f = fem(c), FUR = '#f1ead8';
  if (f) return { base: '#3b2f2f', sleeve: '#f4d6df', pants: c.sk, boots: '#6b2a1f', body: ROBE_A, noZip: true,
    jacket: function () { var s = ph('M42 59 L50 70 L58 59', '#f4d6df'), cs = ['#d62828', '#3b8a57', '#f2c230', '#2f6fb3', '#ffffff', '#e3812f', '#6a3fa0'];
      for (var i = 0; i < 13; i++) s += rc(33, 86 + i * 2, 34, 2, cs[i % cs.length]);
      return s + rc(31, 84, 4, 4, '#c9ced3') + rc(65, 84, 4, 4, '#c9ced3') + ln('M33 86 V112 M67 86 V112', '#1d1d1d', .6) + rc(20, 82, 60, 3, '#d62828'); },
    hat: function (o) { var e = edges(o); return topHair(o) + '<circle cx="' + (e.L + 6) + '" cy="22" r="2" fill="#2fb3a8"/><circle cx="' + (e.L + 10) + '" cy="19" r="1.8" fill="#d6584f"/><circle cx="' + (e.R - 6) + '" cy="22" r="2" fill="#2fb3a8"/>'; } };
  return { base: '#6b3a2a', sleeve: '#6b3a2a', pants: '#2a2a2a', boots: '#6b2a1f', body: ROBE_K, noZip: true,
    jacket: function () { return ph('M58 58 L74 60 L74 84 L62 78z', '#b3262e') + ph('M30 60 L38 58 L66 104 L58 106z', FUR) + rc(20, 100, 60, 8, FUR) + ln('M20 100 H80', '#d9cfb5', .8) + rc(20, 86, 60, 5, '#d62828') + rc(20, 89, 60, 1.4, '#f2c230'); },
    over: function () { return '<circle cx="75" cy="84" r="6.5" fill="#b3262e"/>' + ph('M66 90 Q74 92 78 104 L73 106 Q70 96 64 94z', '#6b3a2a') + ph('M73 106 L78 104 L80 108 L75 110z', FUR); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L + 4) + ' 28 Q' + (L + 5) + ' 6 50 5 Q' + (R - 5) + ' 6 ' + (R - 4) + ' 28z', '#d4a72c') + ln('M50 5 V28 M' + (L + 10) + ' 10 L' + (L + 14) + ' 28 M' + (R - 10) + ' 10 L' + (R - 14) + ' 28', '#a8801a', .8) + '<circle cx="50" cy="5" r="2.6" fill="#d62828"/>' +
        ph('M' + (L - 3) + ' 35 Q' + (L - 5) + ' 24 ' + (L + 2) + ' 23 Q50 19 ' + (R - 2) + ' 23 Q' + (R + 5) + ' 24 ' + (R + 3) + ' 35 Q50 30 ' + (L - 3) + ' 35z', FUR, ' stroke="#cfc3a4" stroke-width=".8"') + ln('M' + L + ' 30 Q50 25 ' + R + ' 30', '#d9cfb5', 2, ' stroke-dasharray="1.5 2"'); } };
};
OUTFIT.eth_kyrgyz = function (c) {
  var f = fem(c), G = '#d4a72c';
  var trim = function (x0) { return ln('M44 59 L' + x0 + ' 105', G, 2) + ln('M56 59 L' + (100 - x0) + ' 105', G, 2) + zigRow(20, 80, 101, 3, G, .9); };
  if (f) return { base: '#b3262e', sleeve: '#b3262e', pants: c.sk, boots: '#1b1b1b', body: ROBE_A, noZip: true,
    jacket: function () { return ph('M26 60 L44 59 L44 92 L26 92z M74 60 L56 59 L56 92 L74 92z', '#1f4a3a') + ln('M44 59 V92 M56 59 V92 M26 92 H44 M56 92 H74', G, 1.6) + dotRow(30, 40, 72, 5, 1, G) + dotRow(60, 70, 72, 5, 1, G) + rc(20, 106, 60, 3, G); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L + 4) + ' 28 Q' + (L + 8) + ' 6 50 3 Q' + (R - 8) + ' 6 ' + (R - 4) + ' 28z', '#b3262e') + ln('M50 3 V28', G, 1) + ph('M50 3 q-6 -6 -3 -12 q3 4 3 12 q0 -8 4 -12 q2 6 -4 12z', '#eceae4', ' stroke="#8a8a8a" stroke-width=".5"') +
        ph('M' + (L - 2) + ' 35 Q' + (L - 3) + ' 24 ' + (L + 3) + ' 24 Q50 20 ' + (R - 3) + ' 24 Q' + (R + 3) + ' 24 ' + (R + 2) + ' 35 Q50 30 ' + (L - 2) + ' 35z', '#6b4421') + ln('M' + L + ' 30 Q50 25 ' + R + ' 30', '#8a5a2b', 2, ' stroke-dasharray="1.5 2"'); } };
  return { base: '#22305a', sleeve: '#22305a', pants: '#2a2a2a', boots: '#141414', body: ROBE_K, noZip: true,
    jacket: function () { return ph('M44 59 L50 66 L56 59', '#f8f6f0') + trim(40) + rc(20, 88, 60, 3, '#6b4421') + rc(48, 87.4, 4, 4.2, '#c9ced3'); },
    over: function () { return ln('M20 80 Q25 82 30 80 M70 80 Q75 82 80 80', G, 1.6); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L + 2) + ' 32 Q' + (L + 5) + ' 10 50 0 Q' + (R - 5) + ' 10 ' + (R - 2) + ' 32z', '#f6f3ea', ' stroke="#cfc8b6" stroke-width=".6"') + ln('M50 1 V24 M' + (L + 11) + ' 12 Q' + (L + 9) + ' 22 ' + (L + 7) + ' 27 M' + (R - 11) + ' 12 Q' + (R - 9) + ' 22 ' + (R - 7) + ' 27', '#1a1a1a', 1.1) + ph('M46 14 q4 -4 8 0 q-4 4 -8 0z', 'none', ' stroke="#1a1a1a" stroke-width=".9"') +
        ph('M' + (L - 1) + ' 35 L' + L + ' 27 Q' + (L + 10) + ' 25 47 27 L48 33 L52 33 L53 27 Q' + (R - 10) + ' 25 ' + R + ' 27 L' + (R + 1) + ' 35 Q50 32 ' + (L - 1) + ' 35z', '#141414') + '<circle cx="50" cy="0.5" r="2" fill="#d62828"/>'; } };
};
OUTFIT.eth_altai = function () {
  var FUR = '#e6d8b8', cs = ['#d62828', '#3b8a57', '#f2c230', '#2f6fb3'];
  return { base: '#3c5a7a', sleeve: FUR, pants: '#2a2a2a', boots: '#6b4421', body: ROBE_K, noZip: true,
    jacket: function () { var s = ph('M32 58 L44 59 L70 104 L60 106z', FUR); cs.forEach(function (k, i) { s += ln('M' + (45 + i * 1.6) + ' 60 L' + (71 + i * 1.6) + ' 104', k, 1.4); s += rc(20, 96 + i * 2, 60, 1.6, k); }); return s + rc(20, 86, 60, 5, '#d62828') + ln('M20 88.5 H80', '#f2c230', .8); },
    over: function () { return ph('M34 60 Q50 66 66 60 Q66 64 50 68 Q34 64 34 60z', FUR); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L + 4) + ' 28 L50 1 L' + (R - 4) + ' 28z', '#2f6fb3') + ph('M50 1 L' + (R - 4) + ' 28 L50 28z', '#d62828') + ln('M50 1 V28', '#f2c230', 1.2) + ph('M50 1 q-2 6 -6 10 l2 1 q3 -4 4 -11z M50 1 q2 6 6 10 l-2 1 q-3 -4 -4 -11z', '#d62828') +
        ph('M' + (L - 3) + ' 35 Q' + (L - 5) + ' 24 ' + (L + 2) + ' 23 Q50 19 ' + (R - 2) + ' 23 Q' + (R + 5) + ' 24 ' + (R + 3) + ' 35 Q50 30 ' + (L - 3) + ' 35z', '#5a3a22') + ln('M' + L + ' 30 Q50 25 ' + R + ' 30', '#7a5232', 2, ' stroke-dasharray="1.5 2"'); } };
};

/* --- 歴史の衣装 --- */
OUTFIT.hist_jomon = function (c) {
  return { base: '#cdb38a', sleeve: c.sk, pants: c.sk, boots: '#8a6a3c', body: ROBE_K, noZip: true,
    jacket: function () { var s = ''; for (var x = 22; x < 80; x += 3) s += ln('M' + x + ' 56 V110', '#b0956a', .6); for (var y = 62; y < 108; y += 6) s += ln('M20 ' + y + ' H80', '#a2865b', .9, ' stroke-dasharray="1 2"');
      return s + zigRow(20, 80, 98, 4, '#7a3b1f', 1.2) + ln('M22 88 Q50 92 78 88', '#5a3b25', 1.6); },
    over: function () { return '<circle cx="25" cy="80" r="4.2" fill="none" stroke="#f6efdc" stroke-width="1.8"/><circle cx="75" cy="80" r="4.2" fill="none" stroke="#f6efdc" stroke-width="1.8"/>' + ln('M38 60 Q50 72 62 60', '#5a3b25', .8) + '<ellipse cx="50" cy="71" rx="3.2" ry="4" fill="#3fae7a" stroke="#1f6e48" stroke-width=".7"/><circle cx="50" cy="68.8" r=".8" fill="#1f6e48"/>'; },
    hat: function (o) { return topHair(o) + (o.sex === 2 ? '' : '<circle cx="50" cy="10" r="5" fill="' + HAIR + '"/>') + ln('M' + (edges(o).L + 1) + ' 30 Q50 24 ' + (edges(o).R - 1) + ' 30', '#b3262e', 1.6); } };
};
OUTFIT.hist_egypt = function (c) {
  var f = fem(c), collar = function () { var s = '', cs = ['#d4a72c', '#2f6fb3', '#d4a72c', '#2fb3a8', '#d4a72c', '#c0392b']; cs.forEach(function (k, i) { s += '<path d="M' + (31 - i * 1.4) + ' 60 Q50 ' + (70 + i * 2.2) + ' ' + (69 + i * 1.4) + ' 60" stroke="' + k + '" stroke-width="2" fill="none"/>'; }); return s + dotRow(32, 68, 74, 3, .8, '#d4a72c'); };
  return { base: f ? '#fbfaf5' : c.sk, sleeve: c.sk, pants: c.sk, boots: '#d4b483', body: f ? ROBE_A : JACKET_D, noZip: true,
    jacket: function () { if (f) return ln('M40 60 V112 M60 60 V112', '#e9e4d6', .8) + rc(20, 84, 60, 2.6, '#d4a72c'); var p = ''; for (var x = 30; x < 72; x += 3) p += ln('M' + x + ' 90 L' + (x + 2) + ' 104', '#e2ddcf', .7); return rc(20, 86, 60, 20, '#fbfaf5') + p + rc(20, 85, 60, 3, '#d4a72c') + ph('M46 88 h8 l-2 14 h-4z', '#d4a72c'); },
    over: function () { return collar() + rc(19, 74, 12, 2.6, '#d4a72c', ' rx="1"') + rc(69, 74, 12, 2.6, '#d4a72c', ' rx="1"'); },
    hood: function (o) { if (!f) return ''; return ph('M22 40 Q20 10 50 10 Q80 10 78 40 L79 64 L21 64z', '#141414'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      if (f) return ph('M' + (L + 1) + ' 33 Q' + L + ' 13 50 12 Q' + R + ' 13 ' + (R - 1) + ' 33z', '#141414') + rc(L, 25, R - L, 3, '#d4a72c') + dotRow(L + 4, R - 4, 26.5, 5, .9, '#2f6fb3') + ph('M48 25 l2 -5 l2 5z', '#d4a72c');
      var st = ''; for (var y = 14; y < 64; y += 4) st += rc(0, y, 100, 2, '#2f6fb3');
      return clipTo('M' + (L - 1) + ' 34 Q' + (L - 2) + ' 10 50 10 Q' + (R + 2) + ' 10 ' + (R + 1) + ' 34 L' + (R + 5) + ' 62 L' + (R - 6) + ' 62 L' + (R - 5) + ' 34 L' + (L + 5) + ' 34 L' + (L + 6) + ' 62 L' + (L - 5) + ' 62z', rc(0, 8, 100, 60, '#d4a72c') + st) +
        rc(L, 30, R - L, 3.2, '#d4a72c', ' stroke="#8a6410" stroke-width=".5"') + ph('M50 30 q-2 -4 0 -7 q2 2 1 4 q-1 1 -1 3z', '#d4a72c', ' stroke="#8a6410" stroke-width=".5"'); } };
};
OUTFIT.hist_heian = function (c) {
  var f = fem(c);
  if (f) {
    var L5 = ['#5a8a3a', '#f8f4ea', '#f2a7b8', '#d9607c', '#b03a5b', '#7a1f3d'];
    return { base: '#6a2c70', sleeve: '#7a1f3d', pants: '#d62828', boots: '#d62828', body: 'M27 60 Q50 54 73 60 L80 112 Q50 116 20 112z', noZip: true,
      jacket: function () { var s = '', p = ''; L5.forEach(function (k, i) { s += ph('M' + (36 + i * 1.6) + ' 59 L50 ' + (86 - i * 2.4) + ' L' + (64 - i * 1.6) + ' 59', 'none', ' stroke="' + k + '" stroke-width="2"'); }); for (var x = 24; x < 78; x += 7) for (var y = 64; y < 110; y += 8) p += '<circle cx="' + (x + (y % 16 ? 3 : 0)) + '" cy="' + y + '" r="1.5" fill="none" stroke="#c9a227" stroke-width=".6"/>'; return p + s; },
      over: function () { var s = ''; [[14, 30], [70, 86]].forEach(function (r) { L5.forEach(function (k, i) { s += ph('M' + r[0] + ' ' + (64 + i * 1.2) + ' L' + r[1] + ' ' + (64 + i * 1.2) + ' L' + (r[1] + (r[0] < 50 ? 0 : 1)) + ' ' + (104 - i * 1.5) + ' L' + (r[0] - (r[0] < 50 ? 1 : 0)) + ' ' + (104 - i * 1.5) + 'z', k); }); s += ph('M' + r[0] + ' 64 L' + r[1] + ' 64 L' + r[1] + ' 96 L' + r[0] + ' 96z', '#6a2c70'); }); return s; },
      hat: function () { return ''; } };
  }
  return { base: '#3f6fb0', sleeve: '#3f6fb0', pants: '#6a3a8a', boots: '#141414', body: 'M27 60 Q50 54 73 60 L76 102 Q50 106 24 102z', noZip: true,
    legsD: 'M33 96 h16 l1 15 h-18z M51 96 h16 l1 15 h-18z',
    jacket: function () { return '<circle cx="50" cy="56" r="9.5" fill="none" stroke="#2c5590" stroke-width="3"/><circle cx="50" cy="56" r="9.5" fill="none" stroke="#f8f6f0" stroke-width=".8"/>' + ln('M50 66 V102', '#2c5590', 1) + dotRow(28, 72, 82, 8, 2, '#5d8fd0'); },
    legs: function () { return ln('M36 108 h12 M52 108 h12', '#4a2466', 1.4); },
    over: function () { return [[14, 30, 1], [70, 86, -1]].map(function (r) { return ph('M' + r[0] + ' 64 L' + r[1] + ' 64 L' + r[1] + ' 100 L' + r[0] + ' 100z', '#3f6fb0') + ln('M' + r[0] + ' 100 H' + r[1], '#f8f6f0', 1.6) + ln('M' + r[0] + ' 97 H' + r[1], '#d62828', 1, ' stroke-dasharray="1 2"'); }).join(''); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + ph('M' + (L + 6) + ' 30 Q' + (L + 4) + ' 10 44 1 Q54 -3 62 3 Q' + (R - 4) + ' 12 ' + (R - 6) + ' 30z', '#141414') + ln('M44 2 Q52 10 54 26', '#3a3a3a', 1) + ln('M' + (L + 6) + ' 29 H' + (R - 6), '#3a3a3a', 1); } };
};
OUTFIT.hist_roman = function (c) {
  var g = function () { return gradFill(['#f1f4f6', '#9aa4ac', '#dfe3e6'], 0, 1); };
  return { base: '#a8231f', sleeve: '#a8231f', pants: c.sk, boots: '#6b4421', noZip: true,
    jacket: function () { var gg = g(), s = gg.def; for (var y = 64; y < 90; y += 4.4) s += rc(20, y, 60, 4, gg.url, ' stroke="#6b7680" stroke-width=".5"'); return s + ln('M50 64 V90', '#6b7680', .8) + rc(20, 89, 60, 3, '#6b4421') + [36, 44, 52, 60].map(function (x) { return rc(x, 92, 3, 11, '#6b4421') + '<circle cx="' + (x + 1.5) + '" cy="101" r="1" fill="#d4a72c"/>'; }).join(''); },
    shoes: function () { return ln('M36 108 h11 M53 108 h11 M38 104 v8 M45 104 v8 M55 104 v8 M62 104 v8', '#6b4421', 1); },
    over: function () { var gg = g(); return gg.def + ph('M21 62 Q30 56 40 60 L38 70 Q28 68 21 72z', gg.url, ' stroke="#6b7680" stroke-width=".6"') + ph('M79 62 Q70 56 60 60 L62 70 Q72 68 79 72z', gg.url, ' stroke="#6b7680" stroke-width=".6"'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, gg = g();
      return gg.def + ph('M45 13 Q44 -2 50 -3 Q56 -2 55 13z', '#c0201e') + ln('M47 0 V12 M50 -2 V12 M53 0 V12', '#8e1a17', .6) + ph('M' + (L - 1) + ' 34 Q' + (L - 1) + ' 11 50 11 Q' + (R + 1) + ' 11 ' + (R + 1) + ' 34z', gg.url, ' stroke="#6b7680" stroke-width=".7"') +
        ph('M' + (L - 1) + ' 30 Q50 26 ' + (R + 1) + ' 30 L' + (R + 1) + ' 34 Q50 30 ' + (L - 1) + ' 34z', '#c9a227') + ph('M' + (L - 2) + ' 31 L' + (L + 6) + ' 32 L' + (L + 5) + ' 50 Q' + (L + 1) + ' 52 ' + (L - 1) + ' 46z M' + (R + 2) + ' 31 L' + (R - 6) + ' 32 L' + (R - 5) + ' 50 Q' + (R - 1) + ' 52 ' + (R + 1) + ' 46z', '#c9a227', ' stroke="#8a6410" stroke-width=".6"'); } };
};
OUTFIT.hist_mongol = function () {
  return { base: '#2a4f8a', sleeve: '#2a4f8a', pants: '#3a3f45', boots: '#6b4421', body: ROBE_K, noZip: true,
    jacket: function () { var s = ''; for (var y = 62; y < 86; y += 4) for (var x = 26; x < 76; x += 3.4) s += rc(x + (y % 8 ? 1.7 : 0), y, 3, 3.6, '#8a5a2b', ' stroke="#4e2e14" stroke-width=".4"');
      return ln('M50 59 Q60 64 64 72', '#d4a72c', 2) + s + rc(20, 86, 60, 5, '#e3812f') + ln('M20 104 H80', '#d4a72c', 1.6); },
    shoes: function () { return ph('M33 113 q-4 -1 -4 -4 l4 2z M67 113 q4 -1 4 -4 l-4 2z', '#6b4421'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, gg = gradFill(['#c3cbd1', '#6b7680'], 1, 1);
      return gg.def + ph('M' + (L - 2) + ' 30 L' + (L - 4) + ' 48 L' + (L + 4) + ' 46 L' + (L + 5) + ' 30z M' + (R + 2) + ' 30 L' + (R + 4) + ' 48 L' + (R - 4) + ' 46 L' + (R - 5) + ' 30z', '#6b4421') + ln('M' + (L - 3) + ' 36 l7 -1 M' + (L - 3.5) + ' 41 l7.5 -1 M' + (R + 3) + ' 36 l-7 -1 M' + (R + 3.5) + ' 41 l-7.5 -1', '#4e2e14', .6) +
        ph('M' + (L - 1) + ' 31 Q' + L + ' 14 50 4 Q' + R + ' 14 ' + (R + 1) + ' 31z', gg.url, ' stroke="#4a545d" stroke-width=".7"') + ph('M' + (L - 2) + ' 30 Q50 26 ' + (R + 2) + ' 30 L' + (R + 2) + ' 35 Q50 31 ' + (L - 2) + ' 35z', '#7a5232') + ln('M50 4 V-2', '#4a545d', 1.6) + ph('M50 -2 q-6 2 -8 10 q4 -5 8 -6 q4 1 8 6 q-2 -8 -8 -10z', '#c0201e'); } };
};
OUTFIT.hist_kamakura = function () {
  var NV = '#1f2f5a', lace = function (x, y, w, h, n) { var s = rc(x, y, w, h, NV); for (var k = 0; k < n; k++) s += ln('M' + x + ' ' + (y + (k + 1) * h / (n + 1)) + ' h' + w, '#f2f2ee', .5) + ln('M' + x + ' ' + (y + (k + .5) * h / (n + 1)) + ' h' + w, '#c0201e', .35); for (var xx = x + 2; xx < x + w; xx += 3) s += ln('M' + xx + ' ' + y + ' v' + h, '#2c4280', .6); return s; };
  return { base: NV, sleeve: NV, pants: '#f1ece1', boots: '#141414', noZip: true,
    jacket: function () { return lace(20, 56, 60, 34, 6) + rc(38, 62, 24, 16, '#e6dcc0', ' stroke="#5a3b25" stroke-width=".8"') + diaRow(40, 60, 67, 1.6, '#2a3866') + diaRow(41, 60, 73, 1.6, '#c0201e') + rc(20, 89, 60, 3, '#c0201e'); },
    legs: function () { return rc(30, 100, 40, 12, '#141414') + ln('M41 101 v10 M58 101 v10', '#d4a72c', .9); },
    over: function () { return lace(12, 62, 16, 28, 5) + lace(72, 62, 16, 28, 5) + [26, 38, 50, 62].map(function (x) { return lace(x, 90, 11, 14, 3); }).join('') + rc(12, 62, 16, 2, '#c0201e') + rc(72, 62, 16, 2, '#c0201e'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, s = '';
      for (var k = 0; k < 4; k++) s += ph('M' + (L - 4 - k * 2.2) + ' ' + (28 + k * 4.4) + ' L' + (L + 4) + ' ' + (28 + k * 4.4) + ' L' + (L + 3) + ' ' + (32.4 + k * 4.4) + ' L' + (L - 5 - k * 2.2) + ' ' + (32.4 + k * 4.4) + 'z M' + (R + 4 + k * 2.2) + ' ' + (28 + k * 4.4) + ' L' + (R - 4) + ' ' + (28 + k * 4.4) + ' L' + (R - 3) + ' ' + (32.4 + k * 4.4) + ' L' + (R + 5 + k * 2.2) + ' ' + (32.4 + k * 4.4) + 'z', NV, ' stroke="#f2f2ee" stroke-width=".5"');
      s += ph('M' + (L - 1) + ' 32 Q' + (L - 1) + ' 9 50 9 Q' + (R + 1) + ' 9 ' + (R + 1) + ' 32z', '#24282c');
      for (var x = L + 3; x < R; x += 4) s += ln('M' + x + ' ' + (12 + Math.abs(x - 50) * .25) + ' V31', '#3a4046', .7) + '<circle cx="' + x + '" cy="22" r=".7" fill="#8a939a"/>';
      s += ph('M' + (L - 6) + ' 26 L' + (L + 3) + ' 30 L' + (L + 2) + ' 37 L' + (L - 7) + ' 33z M' + (R + 6) + ' 26 L' + (R - 3) + ' 30 L' + (R - 2) + ' 37 L' + (R + 7) + ' 33z', NV, ' stroke="#d4a72c" stroke-width=".8"');
      s += ph('M' + (L + 2) + ' 30 Q50 27 ' + (R - 2) + ' 30 L' + (R - 3) + ' 34 Q50 31 ' + (L + 3) + ' 34z', '#141414');
      return s + ph('M47 29 Q37 22 35 -2 Q41 18 49 26z M53 29 Q63 22 65 -2 Q59 18 51 26z', '#e2b934', ' stroke="#8a6410" stroke-width=".7"') + '<circle cx="50" cy="28" r="2.6" fill="#e2b934" stroke="#8a6410" stroke-width=".6"/>'; } };
};
OUTFIT.hist_takeda = function () {
  var RD = '#c0201e', gg = function () { return gradFill(['#e8423a', '#c0201e', '#8e1612'], 0, 1); }, hishi = function (x, y, s, col) { var d = ''; [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(function (p) { var cx = x + p[0] * s * 1.05, cy = y + p[1] * s * 1.05; d += 'M' + cx + ' ' + (cy - s) + ' L' + (cx + s) + ' ' + cy + ' L' + cx + ' ' + (cy + s) + ' L' + (cx - s) + ' ' + cy + 'z '; }); return ph(d, col); };
  return { base: RD, sleeve: RD, pants: '#3a1414', boots: '#141414', noZip: true,
    jacket: function () { var g = gg(), s = g.def + rc(20, 56, 60, 34, g.url); for (var y = 64; y < 90; y += 5) s += ln('M20 ' + y + ' H80', '#7a100d', .9); return s + hishi(50, 74, 3.4, '#e2b934') + rc(20, 89, 60, 3, '#e2b934'); },
    legs: function () { return rc(30, 100, 40, 12, '#141414') + ln('M41 101 v10 M58 101 v10', RD, 1); },
    over: function () { var g = gg(), s = g.def; [[13, 62], [71, 62]].forEach(function (p) { s += rc(p[0], p[1], 16, 24, g.url, ' stroke="#7a100d" stroke-width=".7"'); for (var y = p[1] + 5; y < p[1] + 24; y += 5) s += ln('M' + p[0] + ' ' + y + ' h16', '#7a100d', .7); });
      [26, 38, 50, 62].forEach(function (x) { s += rc(x, 90, 11, 14, g.url, ' stroke="#7a100d" stroke-width=".7"') + ln('M' + x + ' 95 h11 M' + x + ' 100 h11', '#7a100d', .7); }); return s; },
    hood: function () { var s = ph('M82 -2 L80 66', 'none', ' stroke="#5a3b25" stroke-width="1.6"') + ph('M82 0 L98 0 L98 30 L83 30z', RD, ' stroke="#7a100d" stroke-width=".6"') + hishi(90.5, 15, 2.6, '#e2b934');
      var hl = function (k) { return 'M' + (30 - k) + ' 20 Q' + (16 - k * 1.2) + ' 40 ' + (20 - k * .8) + ' ' + (62 + k) + ' M' + (70 + k) + ' 20 Q' + (84 + k * 1.2) + ' 40 ' + (80 + k * .8) + ' ' + (62 + k); };
      for (var i = 0; i < 9; i++) s += ln(hl(i), '#b8ae98', 3.2); for (i = 0; i < 9; i++) s += ln(hl(i), '#fbf8ef', 2);
      return s; },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, g = gg(), s = g.def;
      for (var k = 0; k < 3; k++) s += ph('M' + (L - 4 - k * 2.4) + ' ' + (28 + k * 5) + ' L' + (L + 4) + ' ' + (28 + k * 5) + ' L' + (L + 3) + ' ' + (33 + k * 5) + ' L' + (L - 5 - k * 2.4) + ' ' + (33 + k * 5) + 'z M' + (R + 4 + k * 2.4) + ' ' + (28 + k * 5) + ' L' + (R - 4) + ' ' + (28 + k * 5) + ' L' + (R - 3) + ' ' + (33 + k * 5) + ' L' + (R + 5 + k * 2.4) + ' ' + (33 + k * 5) + 'z', g.url, ' stroke="#7a100d" stroke-width=".6"');
      s += ph('M' + (L - 1) + ' 32 Q' + (L - 1) + ' 9 50 9 Q' + (R + 1) + ' 9 ' + (R + 1) + ' 32z', g.url, ' stroke="#7a100d" stroke-width=".7"') + ph('M' + (L + 2) + ' 30 Q50 27 ' + (R - 2) + ' 30 L' + (R - 3) + ' 34 Q50 31 ' + (L + 3) + ' 34z', '#141414');
      return s + ph('M47 29 Q35 20 32 -2 Q40 17 49 26z M53 29 Q65 20 68 -2 Q60 17 51 26z', '#e2b934', ' stroke="#8a6410" stroke-width=".7"') + hishi(50, 26, 1.6, '#e2b934') + '<g>' + spark(36, 4, 2, '#fff6c8') + pulseA(0, 2.2) + '</g>'; } };
};
OUTFIT.hist_shinsengumi = function () {
  var AS = '#5fb6d6', dan = function (x0, x1, y) { var d = 'M' + x0 + ' ' + (y + 6); for (var x = x0; x < x1; x += 6) d += ' L' + x + ' ' + y + ' L' + (x + 3) + ' ' + (y + 6) + ' L' + (x + 6) + ' ' + y; return ph(d + ' L' + x1 + ' ' + (y + 6) + ' V' + (y + 10) + ' H' + x0 + 'z', '#fff'); };
  return { base: AS, sleeve: AS, pants: '#4a4f57', boots: '#f8f6f0', noZip: true, legsD: 'M32 96 h17 l1 15 h-19z M51 96 h17 l1 15 h-19z',
    jacket: function () { return ph('M42 58 L50 94 L58 58z', '#1a1a1a') + ln('M44 58 L50 86 L56 58', '#f8f6f0', 1) + dan(20, 80, 92) + ln('M42 72 L46 72 M54 72 L58 72', '#f8f6f0', 1.2); },
    legs: function () { var s = ''; for (var x = 33; x < 70; x += 3) s += ln('M' + x + ' 96 V111', '#3a3f45', .7); return s; },
    over: function () { return [[13, 29], [71, 87]].map(function (r) { return rc(r[0], 64, 16, 32, AS) + dan(r[0], r[1], 88); }).join(''); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + rc(L - .5, 27, R - L + 1, 6, '#fbfbf8') + rc(42, 26.5, 16, 7, '#9aa4ac', ' stroke="#5f6a72" stroke-width=".6"') + '<circle cx="44" cy="30" r=".7" fill="#5f6a72"/><circle cx="56" cy="30" r=".7" fill="#5f6a72"/>' + ph('M' + (R - 2) + ' 29 l8 -2 l-1 4z M' + (R - 2) + ' 31 l7 4 l-3 2z', '#fbfbf8'); } };
};
OUTFIT.hist_meiji = function (c) {
  var f = fem(c);
  if (f) return { base: '#7a3a8a', sleeve: '#7a3a8a', pants: '#3a2a20', boots: '#3a2a20', body: 'M29 61 Q50 55 71 61 L78 111 Q50 115 22 111z', noZip: true,
    jacket: function () { var s = ''; for (var y = 56; y < 82; y += 7) for (var x = 22; x < 80; x += 8) s += ph('M' + x + ' ' + y + ' l2 3 l2 -3 v4 l-2 3 l-2 -3z', '#fbfbf8', ' opacity=".85"');
      return s + ph('M42 58 L50 70 L58 58', '#fbfbf8') + rc(20, 80, 60, 36, '#7a1f2b') + ln('M38 82 L36 112 M50 82 V113 M62 82 L64 112', '#5a121c', .8) + rc(20, 80, 60, 2, '#5a121c'); },
    over: function () { return [[13, 29], [71, 87]].map(function (r) { var s = rc(r[0], 64, 16, 24, '#7a3a8a'); for (var y = 66; y < 86; y += 7) for (var x = r[0] + 2; x < r[1] - 2; x += 7) s += ph('M' + x + ' ' + y + ' l2 3 l2 -3 v4 l-2 3 l-2 -3z', '#fbfbf8', ' opacity=".85"'); return s; }).join(''); },
    hat: function (o) { var e = edges(o); return topHair(o) + ph('M' + (e.R - 9) + ' 16 q-10 -10 -12 -2 q2 6 12 2 q8 -10 13 -4 q1 7 -13 4z', '#c0201e') + '<circle cx="' + (e.R - 9) + '" cy="16" r="2.2" fill="#8e1a17"/>'; } };
  return { base: '#1a1a1a', sleeve: '#1a1a1a', pants: '#5a5f66', boots: '#141414', body: ROBE_K, noZip: true,
    jacket: function () { return rc(40, 58, 20, 34, '#5a5f66') + ph('M44 58 L50 66 L56 58z', '#fbfbf8') + ph('M40 58 L44 58 L46 78 L40 72z M60 58 L56 58 L54 78 L60 72z', '#2a2a2a') + dotRow(50, 50, 72, 5, .9, '#c9ced3') + '<circle cx="50" cy="82" r=".9" fill="#c9ced3"/>' + ln('M60 76 Q64 80 62 86', '#d4a72c', .7); },
    legs: function () { return ln('M40 97 V111 M44 97 V111 M55 97 V111 M59 97 V111', '#3a3f45', .6); },
    over: function () { return ph('M45 59 L50 62 L55 59 L55 64 L50 62 L45 64z', '#141414'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + ph('M' + (L + 5) + ' 31 L' + (L + 4) + ' -1 Q50 -3 ' + (R - 4) + ' -1 L' + (R - 5) + ' 31z', '#141414') + rc(L + 5, 25, R - L - 10, 4, '#3a3a3a') + ph('M' + (L - 4) + ' 31 Q50 27 ' + (R + 4) + ' 31 L' + (R + 2) + ' 34.5 Q50 30 ' + (L - 2) + ' 34.5z', '#141414') + ln('M' + (L + 8) + ' 2 V24', '#3a3a3a', 1.4); } };
};
OUTFIT.hist_ww1de = function () {
  var FG = '#6f7560', g = function () { return gradFill(['#7f8870', '#5d6650', '#4a5240'], 1, 1); };
  return { base: FG, sleeve: FG, pants: '#686a60', boots: '#1b1b1b', noZip: true,
    jacket: function () { return ph('M42 58 L50 64 L58 58 L58 62 L50 67 L42 62z', '#4d5243') + ln('M50 64 V100', '#5a604c', 1) + rc(31, 68, 11, 9, 'none', ' stroke="#5a604c" stroke-width=".8"') + rc(58, 68, 11, 9, 'none', ' stroke="#5a604c" stroke-width=".8"') + rc(20, 87, 60, 4, '#2a2420') + rc(47, 86.5, 6, 5, '#8a8f80', ' rx="1"') + ln('M36 60 L64 90', '#6b5a3a', 1.6); },
    legs: function () { var s = ''; for (var y = 100; y < 111; y += 2.2) s += ln('M37 ' + y + ' l11 1.4 M52 ' + y + ' l11 1.4', '#4f5244', .9); return rc(36, 99, 28, 12, '#5f6355') + s; },
    over: function () { var s = rc(66, 82, 8, 15, '#7a7f74', ' rx="2" stroke="#4a4f45" stroke-width=".6"'); for (var y = 84; y < 96; y += 2) s += ln('M66 ' + y + ' h8', '#5a5f55', .6); return s + ph('M22 88 Q20 98 28 100 L34 92z', '#8a7a5a'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, gg = g();
      return gg.def + ph('M' + (L - 2) + ' 30 Q' + (L - 2) + ' 6 50 6 Q' + (R + 2) + ' 6 ' + (R + 2) + ' 30 L' + (R + 7) + ' 44 L' + (R - 1) + ' 42 L' + (R - 2) + ' 33 Q50 30 ' + (L + 2) + ' 33 L' + (L + 1) + ' 42 L' + (L - 7) + ' 44z', gg.url, ' stroke="#3a4030" stroke-width=".8"') +
        ph('M' + (L + 1) + ' 31 Q50 27 ' + (R - 1) + ' 31 L' + (R - 3) + ' 35 Q50 31 ' + (L + 3) + ' 35z', '#4a5240') + '<circle cx="' + (L + 3) + '" cy="22" r="2.2" fill="#5d6650" stroke="#3a4030" stroke-width=".6"/><circle cx="' + (R - 3) + '" cy="22" r="2.2" fill="#5d6650" stroke="#3a4030" stroke-width=".6"/>'; } };
};
OUTFIT.hist_gurkha = function () {
  var JG = '#4b5a3a';
  return { base: JG, sleeve: JG, pants: JG, boots: '#1b1b1b', noZip: true,
    jacket: function () { return ph('M42 58 L50 66 L58 58', '#3c4a2e') + ln('M50 62 V100', '#3c4a2e', 1) + rc(31, 68, 11, 10, '#56663f', ' stroke="#3c4a2e" stroke-width=".7"') + rc(58, 68, 11, 10, '#56663f', ' stroke="#3c4a2e" stroke-width=".7"') + rc(20, 86, 60, 5, '#a89a6e') + rc(47, 86, 6, 5, '#8a7a4a'); },
    legs: function () { return rc(36, 104, 28, 7, '#a89a6e') + ln('M37 106 h11 M52 106 h11 M37 109 h11 M52 109 h11', '#8a7a4a', .6); },
    over: function () { return ph('M64 88 Q74 92 80 104 Q78 108 74 104 Q70 96 62 92z', '#1d1a18') + ph('M78 101 Q81 104 79 108 L75 105z', '#c9a227') + ph('M60 86 L66 86 L66 92 L60 92z', '#5a3b25'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L + 6) + ' 30 Q' + (L + 6) + ' 12 50 11 Q' + (R - 6) + ' 12 ' + (R - 6) + ' 30z', '#8a7a55') + ph('M50 12 L50 22', 'none', ' stroke="#6a5a3a" stroke-width="1.2"') + rc(L + 6, 25, R - L - 12, 4, '#2a2420') +
        ph('M' + (L - 10) + ' 28 Q50 26 ' + (R + 10) + ' 33 L' + (R + 9) + ' 37 Q50 31 ' + (L - 9) + ' 32z', '#8a7a55', ' stroke="#6a5a3a" stroke-width=".6"') ; } };
};
// アンデスのポンチョ：女子は、すそに色の帯がある広がったスカート（ポジェラ）
(function () { var base = OUTFIT.y2_poncho; OUTFIT.y2_poncho = function (c) { var o = base(c); if (fem(c)) { o.pants = c.sk; o.legs = function () { return ph('M30 96 H70 L76 108 Q50 112 24 108z', '#c0392b') + rc(20, 102, 60, 2.4, '#f2c230') + rc(20, 105.4, 60, 2.4, '#2e8b7a'); }; o.legsD = 'M28 96 H72 L78 109 Q50 113 22 109z'; } return o; }; })();
// --- The War to End All Wars（第一次世界大戦）：1917年のイギリス軍・フランス軍 ---
OUTFIT.hist_ww1uk = function () {
  var KH = '#8a7d55', WB = '#c2b488';
  return { base: KH, sleeve: KH, pants: '#7f734d', boots: '#6b4421', noZip: true,
    jacket: function () { var pk = function (x, y) { return rc(x, y, 11, 9, '#93865c', ' stroke="#6b6040" stroke-width=".7"') + ph('M' + x + ' ' + y + ' h11 l-2 3 h-7z', '#7d7150') + '<circle cx="' + (x + 5.5) + '" cy="' + (y + 2) + '" r=".9" fill="#d4a72c"/>'; };
      return ph('M42 58 L50 63 L58 58 L58 61 L50 66 L42 61z', '#6b6040') + dotRow(50, 50, 70, 6, 1, '#d4a72c') + '<circle cx="50" cy="76" r="1" fill="#d4a72c"/><circle cx="50" cy="82" r="1" fill="#d4a72c"/>' + pk(31, 66) + pk(58, 66) +
        ln('M36 58 L40 87 M64 58 L60 87', WB, 2.4) + rc(20, 86, 60, 5, WB) + rc(47, 85.5, 6, 6, '#b5a777', ' stroke="#8a7d55" stroke-width=".6"') + rc(30, 84, 9, 8, WB, ' stroke="#9a8c60" stroke-width=".6"') + rc(61, 84, 9, 8, WB, ' stroke="#9a8c60" stroke-width=".6"'); },
    legs: function () { var s = ''; for (var y = 101; y < 111; y += 2.2) s += ln('M37 ' + y + ' l11 1.4 M52 ' + y + ' l11 1.4', '#6b6040', .9); return rc(36, 100, 28, 11, '#857a52') + s; },
    over: function () { return ph('M22 88 Q20 98 28 100 L34 92z', '#a8996a'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, gg = gradFill(['#7d7c52', '#5f5e3c'], 0, 1);
      return gg.def + ph('M' + (L + 3) + ' 29 Q' + (L + 4) + ' 12 50 12 Q' + (R - 4) + ' 12 ' + (R - 3) + ' 29z', gg.url, ' stroke="#45442a" stroke-width=".8"') + '<circle cx="50" cy="12.6" r="1.4" fill="#45442a"/>' +
        ph('M' + (L - 10) + ' 30 Q50 25 ' + (R + 10) + ' 30 L' + (R + 9) + ' 33 Q50 29.5 ' + (L - 9) + ' 33z', '#5f5e3c', ' stroke="#45442a" stroke-width=".8"'); } };
};
OUTFIT.hist_ww1fr = function () {
  var HB = '#7f97b4';
  return { base: HB, sleeve: HB, pants: '#7489a6', boots: '#6b4421', body: ROBE_K, noZip: true,
    jacket: function () { return ph('M42 58 L50 63 L58 58 L58 61 L50 66 L42 61z', '#5f7594') + ph('M50 63 L64 66 L62 104 L50 106z', '#7690ae') + ln('M50 63 V106', '#5f7594', .9) +
        dotRow(44, 44, 70, 7, 1.1, '#c9a227') + '<circle cx="44" cy="77" r="1.1" fill="#c9a227"/><circle cx="56" cy="70" r="1.1" fill="#c9a227"/><circle cx="56" cy="77" r="1.1" fill="#c9a227"/>' +
        rc(20, 84, 60, 4, '#6b4421') + rc(29, 82, 9, 8, '#6b4421', ' stroke="#4e2e14" stroke-width=".6"') + rc(62, 82, 9, 8, '#6b4421', ' stroke="#4e2e14" stroke-width=".6"') + rc(47, 83.5, 6, 5, '#8a7a5a') + ln('M25 101 Q50 96 75 101', '#5f7594', .9); },
    legs: function () { var s = ''; for (var y = 104; y < 111; y += 2.2) s += ln('M37 ' + y + ' l11 1.4 M52 ' + y + ' l11 1.4', '#5f7594', .9); return s; },
    over: function () { return ph('M70 90 Q78 94 77 104 L71 104 Q71 96 66 94z', '#8a7a5a'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, gg = gradFill(['#8aa1bd', '#5f7594'], 0, 1);
      return gg.def + ph('M' + (L - 1) + ' 31 Q' + (L - 1) + ' 9 50 9 Q' + (R + 1) + ' 9 ' + (R + 1) + ' 31z', gg.url, ' stroke="#4a5d78" stroke-width=".8"') +
        ph('M46 10 Q46 2 50 1 Q54 2 54 10z', '#6f86a3', ' stroke="#4a5d78" stroke-width=".8"') + ln('M' + (L - 1) + ' 26 Q50 22 ' + (R + 1) + ' 26', '#4a5d78', 1.2) +
        ph('M' + (L - 4) + ' 30 Q50 25 ' + (R + 4) + ' 30 L' + (R + 2) + ' 35 Q50 30.5 ' + (L - 2) + ' 35z', '#6f86a3', ' stroke="#4a5d78" stroke-width=".8"') +
        '<circle cx="50" cy="19" r="2.6" fill="#b8a46a" stroke="#7d6a32" stroke-width=".5"/>' + ph('M48.6 16.8 q1.4 -4 1.4 -5 q.6 2 1.4 5z', '#b8a46a', ' stroke="#7d6a32" stroke-width=".4"'); } };
};

/* ===== キャンプ（自分のベースキャンプ）。景色 → 山 → 地面 → テント → 明かり・旗・たき火 → 完登の記念 → 自分と相棒 → 訪ねてきた人 → 飾り の順に描く ===== */
var CAMP_PARTS = { c_tent: 1, c_fire: 1, c_light: 1, c_flag: 1, c_deco: 1, c_view: 1 };
function isNightView(v) { return v === 'v_stars' || v === 'v_aurora'; }
function campStars(n, seed, h) { var s = ''; for (var i = 0; i < n; i++) { var x = (i * 97 + seed * 31) % 400, y = (i * 53 + seed * 17) % h, r = (i % 5 === 0) ? 1.3 : .7; s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" opacity="' + (i % 3 ? .75 : 1) + '"/>'; } return s; }
function campSky(v) {
  var G = function (cs) { var g = gradFill(cs, 0, 1); return g.def + '<rect width="400" height="220" fill="' + g.url + '"/>'; };
  if (v === 'v_sunset') return G(['#4b2f7a', '#c2457a', '#f09a3a', '#f8d27a']) + '<circle cx="300" cy="140" r="24" fill="#fbe7a0"/>';
  if (v === 'v_stars') return G(['#0b1330', '#1d2a5a', '#33447a']) + campStars(60, 3, 130) + '<circle cx="330" cy="38" r="12" fill="#fff6d0"/><circle cx="336" cy="34" r="11" fill="#14204a"/>';
  if (v === 'v_aurora') { var b = function (d, c, w, o) { return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '" opacity="' + o + '" fill="none" stroke-linecap="round"/>'; };
    return G(['#06121f', '#0f2a3a', '#1d3d4f']) + campStars(50, 7, 140) + '<g>' + b('M-10 70 Q80 10 170 55 Q260 100 410 30', '#3ef0a0', 30, .35) + b('M-10 95 Q90 40 190 80 Q290 120 410 60', '#a96bff', 22, .28) + b('M20 60 Q100 20 180 50 Q270 85 400 40', '#c6ffe8', 5, .45) +
      anim('<animateTransform attributeName="transform" type="translate" values="0 0;14 -4;0 0;-14 4;0 0" dur="9s" repeatCount="indefinite"/>') + '</g>'; }
  if (v === 'v_cloud') return G(['#6fa3d8', '#f3c9a0', '#fbe2c8']) + '<circle cx="200" cy="112" r="20" fill="#fff1c8"/>';
  if (v === 'v_himal') return G(['#163a86', '#4f86c6', '#c4def2']);
  if (v === 'ac_sky') { var r = ''; for (var k = 0; k < 18; k++) { var a = k * 20, p = function (d) { d = d * Math.PI / 180; return (200 + 300 * Math.cos(d)).toFixed(0) + ' ' + (60 + 300 * Math.sin(d)).toFixed(0); }; r += '<path d="M200 60 L' + p(a - 4) + ' L' + p(a + 4) + 'z" fill="#fff6c8" opacity=".35"/>'; }
    return G(['#f2c95a', '#fbe3a0', '#fff6e0']) + '<g>' + r + spinA(200, 60, 60) + '</g><circle cx="200" cy="60" r="26" fill="#fffbe8"/>'; }
  return G(['#8fc3e8', '#d9ecf7', '#f2f8fb']) + '<circle cx="330" cy="40" r="14" fill="#fff8d6" opacity=".9"/>';
}
function campMountains(v) {
  var night = isNightView(v), far = night ? '#2c3b5a' : '#a9bccb', near = night ? '#22304a' : '#8ea3b4', cap = night ? '#c8d3e6' : '#fff';
  if (v === 'v_himal') return '<path d="M0 160 L60 118 L100 135 L170 60 L215 22 L240 40 L262 30 L330 95 L370 82 L400 100 L400 175 L0 175z" fill="#7d8fa8"/><path d="M215 22 L232 46 L224 44 L216 54 L208 44 L199 46z M262 30 L278 46 L270 45 L264 52 L256 44 L248 46z" fill="#fff"/><path d="M215 22 L232 48 L214 175 L170 60z" fill="#000" opacity=".12"/><path d="M60 118 L72 128 L58 126z M330 95 L342 104 L328 102z" fill="#fff"/>';
  if (v === 'ac_sky') return '<path d="M0 150 Q40 132 80 146 Q120 126 170 142 Q220 124 270 142 Q320 128 360 144 Q385 136 400 140 L400 175 L0 175z" fill="#fff" opacity=".9"/><path d="M0 162 Q60 150 120 160 Q200 146 280 160 Q340 150 400 158 L400 175 L0 175z" fill="#fff6dc"/>';
  var s = '<path d="M0 150 L50 98 L90 125 L140 72 L190 120 L240 88 L300 130 L350 80 L400 118 L400 172 L0 172z" fill="' + far + '"/>' +
    '<path d="M140 72 L154 86 L146 85 L140 92 L132 84 L126 84z M350 80 L362 92 L355 91 L350 97 L343 90 L338 91z M50 98 L60 108 L53 107 L50 111 L45 106z" fill="' + cap + '"/>' +
    '<path d="M0 168 L70 132 L120 150 L190 118 L250 146 L320 124 L400 150 L400 176 L0 176z" fill="' + near + '"/>';
  if (v === 'v_cloud') s += '<path d="M0 158 Q30 146 60 156 Q95 142 130 156 Q170 144 210 157 Q250 145 290 157 Q330 146 365 156 Q385 150 400 154 L400 176 L0 176z" fill="#fff"/><path d="M0 166 Q50 158 100 165 Q170 156 240 166 Q320 158 400 165 L400 176 L0 176z" fill="#f6eee6"/>';
  return s;
}
function campGround(v) {
  var c = { v_stars: ['#3f5a44', '#33493a'], v_aurora: ['#3a5246', '#2e4238'], v_himal: ['#e3eaef', '#cfd9e0'], ac_sky: ['#f3e2a8', '#e6cf86'], v_sunset: ['#6f8a52', '#5c7444'] }[v] || ['#7fa36a', '#6b8f58'];
  return '<path d="M0 172 Q100 164 200 170 Q300 176 400 168 L400 220 L0 220z" fill="' + c[0] + '"/><path d="M0 196 Q120 186 240 194 Q330 200 400 192 L400 220 L0 220z" fill="' + c[1] + '"/>';
}
function campFlame(cx, by, w, h, c1, c2) {
  var o1 = 'M' + (cx - w) + ' ' + by + ' Q' + (cx - w) + ' ' + (by - h * .55) + ' ' + cx + ' ' + (by - h) + ' Q' + (cx + w) + ' ' + (by - h * .55) + ' ' + (cx + w) + ' ' + by + 'z';
  var o2 = 'M' + (cx - w) + ' ' + by + ' Q' + (cx - w * 1.1) + ' ' + (by - h * .5) + ' ' + (cx + w * .2) + ' ' + (by - h * 1.08) + ' Q' + (cx + w * .9) + ' ' + (by - h * .6) + ' ' + (cx + w) + ' ' + by + 'z';
  var i1 = 'M' + (cx - w * .5) + ' ' + by + ' Q' + (cx - w * .5) + ' ' + (by - h * .4) + ' ' + cx + ' ' + (by - h * .62) + ' Q' + (cx + w * .5) + ' ' + (by - h * .4) + ' ' + (cx + w * .5) + ' ' + by + 'z';
  var i2 = 'M' + (cx - w * .5) + ' ' + by + ' Q' + (cx - w * .6) + ' ' + (by - h * .35) + ' ' + (cx - w * .1) + ' ' + (by - h * .7) + ' Q' + (cx + w * .5) + ' ' + (by - h * .45) + ' ' + (cx + w * .5) + ' ' + by + 'z';
  var mv = function (a, b, d) { return anim('<animate attributeName="d" values="' + a + ';' + b + ';' + a + '" dur="' + d + 's" repeatCount="indefinite"/>'); };
  return '<path d="' + o1 + '" fill="' + c1 + '">' + mv(o1, o2, .8) + '</path><path d="' + i1 + '" fill="' + c2 + '">' + mv(i1, i2, .6) + '</path>';
}
function glowC(x, y, r, c, o) { return '<g><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" opacity="' + o + '"/>' + pulseA(.6, 2) + '</g>'; }
var CAMP_ART = {
  _tarp: function () { return '<path d="M48 182 L90 140 L132 182" fill="none" stroke="#6b7680" stroke-width="2"/><path d="M50 182 L90 142 L130 182z" fill="#9aa5ad" opacity=".55"/><path d="M90 140 V182" stroke="#5a3b25" stroke-width="2"/>'; },
  c_tent1: function () { return '<path d="M42 182 L88 126 L134 182z" fill="#e3812f"/><path d="M88 126 L134 182 L118 182z" fill="#b8601e"/><path d="M88 140 L74 182 H102z" fill="#7a3e12"/><path d="M88 126 V122" stroke="#5a3b25" stroke-width="2"/><path d="M42 182 L34 186 M134 182 L142 186" stroke="#6b7680" stroke-width="1"/>'; },
  c_tent2: function () { return '<path d="M30 182 Q30 118 88 116 Q146 118 146 182z" fill="#3b8a57"/><path d="M30 182 Q60 120 146 182 M146 182 Q116 120 30 182" stroke="#2a6a43" stroke-width="1.6" fill="none"/><path d="M72 182 Q72 146 88 146 Q104 146 104 182z" fill="#1e4a30"/><path d="M30 182 Q30 118 88 116" stroke="#e9f5ec" stroke-width="1" fill="none" opacity=".5"/>'; },
  c_tent3: function () { return '<path d="M88 107 L6 184 M88 107 L172 184" stroke="#e9ecef" stroke-width=".9"/><path d="M18 184 Q18 108 88 105 Q158 108 158 184z" fill="#f2c230"/><path d="M18 184 Q50 108 158 184 M158 184 Q126 108 18 184 M88 105 V184" stroke="#c99a12" stroke-width="1.6" fill="none"/>' +
    '<path d="M64 184 Q64 140 88 138 Q112 140 112 184z" fill="#6b4f10"/><path d="M112 184 Q130 160 150 184z" fill="#e0b020"/>' + logo(88, 124, '#fff', 1.4); },
  c_tent4: function () { var logs = ''; for (var y = 128; y < 182; y += 7) logs += '<path d="M32 ' + y + ' H142" stroke="#6b4421" stroke-width="1.2"/>';
    return '<rect x="30" y="122" width="114" height="62" fill="#8a5a2b"/>' + logs + '<path d="M18 128 L87 84 L156 128z" fill="#5e3a17"/><path d="M18 128 L87 84 L156 128" stroke="#fff" stroke-width="3" fill="none"/>' +
      '<rect x="118" y="90" width="10" height="22" fill="#6b6b6b"/><g>' + [0, 1, 2].map(function (i) { return '<circle cx="123" cy="86" r="' + (4 + i) + '" fill="#e6e6e6" opacity=".7">' + anim('<animate attributeName="cy" values="86;56" dur="3s" begin="' + i + 's" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0" dur="3s" begin="' + i + 's" repeatCount="indefinite"/>') + '</circle>'; }).join('') + '</g>' +
      '<rect x="44" y="140" width="24" height="20" fill="#ffd76a" stroke="#4e2e14" stroke-width="2"/><path d="M56 140 V160 M44 150 H68" stroke="#4e2e14" stroke-width="1.6"/><rect x="100" y="146" width="24" height="38" fill="#4e2e14"/><circle cx="120" cy="166" r="1.4" fill="#d4a72c"/>'; },
  c_tent5: function (n) {
    var dome = function (x, w, h, c, d) { return '<path d="M' + x + ' 184 Q' + x + ' ' + (184 - h) + ' ' + (x + w / 2) + ' ' + (184 - h) + ' Q' + (x + w) + ' ' + (184 - h) + ' ' + (x + w) + ' 184z" fill="' + c + '"/><path d="M' + x + ' 184 Q' + (x + w * .3) + ' ' + (184 - h) + ' ' + (x + w) + ' 184 M' + (x + w) + ' 184 Q' + (x + w * .7) + ' ' + (184 - h) + ' ' + x + ' 184" stroke="' + d + '" stroke-width="1.2" fill="none"/>'; };
    var flags = '', cs = ['#2f6fb3', '#f4f4f2', '#d62828', '#3b8a57', '#f2c230'];
    for (var i = 0; i < 14; i++) { var t = i / 13, x = 16 + t * 160, y = 70 + 40 * t * t - 8 * t; flags += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' h8 v9 h-8z" fill="' + cs[i % 5] + '" stroke="rgba(0,0,0,.2)" stroke-width=".4">' + anim('<animate attributeName="d" values="M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' h8 v9 h-8z;M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' h8 l1 9 h-8z;M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' h8 v9 h-8z" dur="' + (1.4 + (i % 3) * .3) + 's" repeatCount="indefinite"/>') + '</path>'; }
    return '<path d="M16 186 V64 M176 186 V108" stroke="#5a3b25" stroke-width="2"/><path d="M16 66 Q90 110 176 110" stroke="#3a2a20" stroke-width=".8" fill="none"/>' + flags +
      dome(4, 52, 34, '#e3612f', '#a8461f') + dome(130, 42, 28, '#2f6fb3', '#1d4a80') +
      '<path d="M44 184 V136 Q88 112 132 136 V184z" fill="#f2c230"/><path d="M44 136 Q88 112 132 136" stroke="#c99a12" stroke-width="2" fill="none"/><path d="M66 184 V126 M88 184 V121 M110 184 V126" stroke="#c99a12" stroke-width="1.4"/><path d="M78 184 V152 Q88 144 98 152 V184z" fill="#6b4f10"/>' +
      (n ? '<rect x="52" y="146" width="10" height="8" fill="#ffd76a"/><rect x="114" y="146" width="10" height="8" fill="#ffd76a"/>' + glowC(88, 160, 30, '#ffd76a', .2) : '<rect x="52" y="146" width="10" height="8" fill="#8fc3e8" opacity=".7"/><rect x="114" y="146" width="10" height="8" fill="#8fc3e8" opacity=".7"/>') +
      dome(150, 30, 20, '#3b8a57', '#2a6a43') + logo(88, 132, '#fff', 1.4);
  },
  c_fire1: function (n) { return (n ? glowC(205, 176, 34, '#ffb347', .3) : '') + '<path d="M190 186 L220 178 M190 178 L220 186" stroke="#6b4421" stroke-width="4" stroke-linecap="round"/>' + campFlame(205, 182, 9, 24, '#ff7a1a', '#ffd34a'); },
  c_fire2: function (n) { var st = ''; for (var i = 0; i < 9; i++) { var a = i / 9 * Math.PI * 2; st += '<ellipse cx="' + (205 + 16 * Math.cos(a)).toFixed(1) + '" cy="' + (184 + 5 * Math.sin(a)).toFixed(1) + '" rx="5" ry="3.4" fill="#8d969c" stroke="#5f6a72" stroke-width=".8"/>'; }
    return (n ? glowC(205, 172, 38, '#ffb347', .3) : '') + '<path d="M186 186 L205 138 L224 186" stroke="#3a2a20" stroke-width="2" fill="none"/>' + campFlame(205, 184, 10, 26, '#ff7a1a', '#ffd34a') + st +
      '<path d="M205 138 V150" stroke="#3a2a20" stroke-width="1.2"/><path d="M196 150 h18 v6 q0 7 -9 7 q-9 0 -9 -7z" fill="#2a2f35"/>'; },
  c_fire3: function (n) { var logs = '<path d="M188 188 L205 148 L222 188 M194 188 L205 158 L216 188" stroke="#6b4421" stroke-width="4" fill="none" stroke-linecap="round"/>';
    var sp = ''; for (var i = 0; i < 5; i++) sp += '<circle cx="' + (198 + i * 4) + '" cy="150" r="1.2" fill="#ffd34a">' + anim('<animate attributeName="cy" values="160;110" dur="' + (1.4 + i * .2) + 's" begin="' + (i * .3) + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="' + (1.4 + i * .2) + 's" begin="' + (i * .3) + 's" repeatCount="indefinite"/>') + '</circle>';
    return (n ? glowC(205, 166, 48, '#ffb347', .32) : glowC(205, 166, 30, '#ffb347', .18)) + campFlame(205, 188, 18, 50, '#ff6a1a', '#ffd34a') + logs + sp; },
  c_fire4: function (n) { return glowC(205, 160, n ? 46 : 34, '#9fe3ff', .3) + '<path d="M196 188 L200 176 M214 188 L210 176 M205 188 V176" stroke="#2a2f35" stroke-width="2"/><path d="M188 160 h34 q0 18 -17 18 q-17 0 -17 -18z" fill="#3a4148" stroke="#1d2024" stroke-width="1.2"/>' + campFlame(205, 162, 13, 36, '#7fdcff', '#f0fdff'); },
  c_lamp: function (n) { return (n ? glowC(168, 150, 22, '#ffd76a', .35) : glowC(168, 150, 12, '#ffd76a', .25)) + '<path d="M162 186 V140 H170" stroke="#5a3b25" stroke-width="2.4" fill="none"/><path d="M170 140 v4" stroke="#333" stroke-width="1"/><rect x="164" y="144" width="12" height="14" rx="2" fill="#ffd76a" stroke="#2a2f35" stroke-width="1.4"/><path d="M163 144 h14 M165 158 h10" stroke="#2a2f35" stroke-width="1.6"/>'; },
  c_string: function (n) { var pts = [], s = '<path d="M150 186 V118" stroke="#5a3b25" stroke-width="2"/><path d="M118 122 Q160 152 230 120 Q280 102 300 118" stroke="#2a2f35" stroke-width="1" fill="none"/><path d="M300 118 V140" stroke="#5a3b25" stroke-width="2"/>', cs = ['#ff5f6d', '#ffd34a', '#3ef0a0', '#29a8ff', '#ff8fd8'];
    for (var t = .05; t < 1; t += .09) { var x = (1 - t) * (1 - t) * 118 + 2 * (1 - t) * t * 160 + t * t * 230, y = (1 - t) * (1 - t) * 122 + 2 * (1 - t) * t * 152 + t * t * 120; pts.push([x, y]); }
    for (var u = .2; u < 1; u += .25) { var x2 = (1 - u) * (1 - u) * 230 + 2 * (1 - u) * u * 280 + u * u * 300, y2 = (1 - u) * (1 - u) * 120 + 2 * (1 - u) * u * 102 + u * u * 118; pts.push([x2, y2]); }
    pts.forEach(function (p, i) { s += '<g><circle cx="' + p[0].toFixed(1) + '" cy="' + (p[1] + 3).toFixed(1) + '" r="' + (n ? 4.5 : 3) + '" fill="' + cs[i % 5] + '" opacity=".35"/><circle cx="' + p[0].toFixed(1) + '" cy="' + (p[1] + 3).toFixed(1) + '" r="1.8" fill="' + cs[i % 5] + '"/>' + pulseA(.3, 1.6, (i % 4) * .4) + '</g>'; });
    return s; },
  ac_lantern: function (n) { return glowC(168, 128, n ? 34 : 24, '#ffe27a', .35) + '<path d="M168 186 V122" stroke="#8a6410" stroke-width="3.4"/><path d="M160 122 H176" stroke="#8a6410" stroke-width="2.4"/><path d="M160 122 L162 112 H174 L176 122z" fill="#e2b934" stroke="#7d5a0c" stroke-width="1"/><rect x="161" y="124" width="14" height="18" rx="2" fill="#fff3b0" stroke="#7d5a0c" stroke-width="1.6"/><path d="M168 124 v18 M161 133 h14" stroke="#d4a72c" stroke-width="1"/><path d="M166 112 L168 106 L170 112z" fill="#e2b934"/>'; },
  c_flag1: function () { return '<path d="M380 188 V108" stroke="#5a3b25" stroke-width="2.4"/><path d="M382 110 L352 120 L382 130z" fill="#d2412f"/>' + logo(372, 120, '#fff', .7); },
  ac_flag10: function () { var pk = ''; for (var i = 0; i < 10; i++) { var x = 340 + (i % 5) * 7.6, y = i < 5 ? 100 : 110; pk += '<path d="M' + x + ' ' + (y + 6) + ' L' + (x + 3.6) + ' ' + y + ' L' + (x + 7.2) + ' ' + (y + 6) + 'z" fill="#e2b934"/>'; }
    return '<path d="M382 190 V86" stroke="#5a3b25" stroke-width="2.6"/><circle cx="382" cy="85" r="2.6" fill="#e2b934"/><path d="M380 90 H334 Q330 104 334 120 H380z" fill="#1d2a5a" stroke="#e2b934" stroke-width="1.4"/>' + pk; },
  c_flag3: function () { return '<path d="M382 190 V82" stroke="#3a3f45" stroke-width="2.6"/><path d="M380 86 H330 Q326 98 330 112 H380z" fill="#ff7a1a"/><text x="355" y="104" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="BIZ UDPGothic, sans-serif">8000</text><path d="M336 92 l5 -5 l5 5z" fill="#fff"/>'; },
  c_chair: function () { return '<path d="M20 206 L34 188 M34 206 L20 188" stroke="#2f6f99" stroke-width="2"/><path d="M18 188 H38 L36 176 H20z" fill="#2f6f99"/><path d="M18 188 H38" stroke="#1d4a6b" stroke-width="2"/><rect x="44" y="196" width="8" height="9" rx="1.5" fill="#e3812f"/><path d="M52 198 q3 0 3 3 q0 2 -3 2" stroke="#e3812f" stroke-width="1.2" fill="none"/><g><path d="M46 192 q2 -4 0 -8 M50 192 q2 -4 0 -8" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/>' + pulseA(.2, 2) + '</g>'; },
  c_bell: function () { return '<path d="M30 208 V176 H58" stroke="#6b4421" stroke-width="3" fill="none"/><path d="M50 176 v4" stroke="#333" stroke-width="1"/><path d="M42 196 Q42 182 50 180 Q58 182 58 196z" fill="#e2b934" stroke="#7d5a0c" stroke-width="1.2"/><circle cx="50" cy="198" r="2.4" fill="#7d5a0c"/>' + flower(20, 206, 0) + flower(40, 210, 30) + flower(62, 207, 15); },
  c_scope: function () { return '<path d="M38 208 L46 190 L54 208 M46 190 V208" stroke="#2a2f35" stroke-width="1.8" fill="none"/><path d="M34 196 L64 170" stroke="#1d2a5a" stroke-width="7" stroke-linecap="round"/><path d="M60 173 L66 168" stroke="#e2b934" stroke-width="7"/><circle cx="46" cy="190" r="2.6" fill="#2a2f35"/>'; },
  c_map: function () { return '<path d="M14 208 V194 M62 208 V194" stroke="#5a3b25" stroke-width="2.4"/><rect x="8" y="186" width="60" height="8" fill="#8a5a2b"/><path d="M14 186 L20 176 H58 L64 186z" fill="#f4e6c8" stroke="#b89a6a" stroke-width=".8"/><path d="M24 181 Q32 177 40 182 T56 180" stroke="#c0392b" stroke-width="1" stroke-dasharray="2 1.5" fill="none"/><circle cx="54" cy="179" r="2.6" fill="none" stroke="#2a2f35" stroke-width=".9"/>'; },
  ac_books: function () { var bk = '', cs = ['#c0392b', '#2f6f99', '#3b8a57', '#e2b934', '#6a3fa0', '#8a5a2b'];
    for (var r = 0; r < 3; r++) for (var i = 0; i < 6; i++) bk += '<rect x="' + (14 + i * 7) + '" y="' + (171 + r * 12) + '" width="6" height="10" fill="' + cs[(i + r * 2) % 6] + '"/>';
    return '<rect x="10" y="166" width="50" height="42" fill="#5e3a17"/><path d="M10 181 H60 M10 193 H60" stroke="#3a2a20" stroke-width="2"/>' + bk + '<path d="M10 166 H60" stroke="#e2b934" stroke-width="2"/>'; }
};
// 完登の記念：単元を完登するたびに、小さな山の模型が棚にふえる
function campMemorial(units) {
  if (!units || !units.length) return '';
  var n = units.length, show = units.slice(-10), s = '<rect x="298" y="202" width="100" height="6" fill="#6b4421"/><path d="M302 208 v8 M394 208 v8" stroke="#6b4421" stroke-width="3"/>';
  show.forEach(function (u, i) { var x = 302 + i * 9.4; s += '<g><title>' + esc(u) + '</title><path d="M' + x + ' 202 L' + (x + 4.5) + ' 192 L' + (x + 9) + ' 202z" fill="#8ea3b4" stroke="#5f6a72" stroke-width=".6"/><path d="M' + (x + 4.5) + ' 192 L' + (x + 6.2) + ' 195.6 L' + (x + 2.8) + ' 195.6z" fill="#fff"/></g>'; });
  return s + '<text x="348" y="216" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff" stroke="#3a2a20" stroke-width="2.4" paint-order="stroke" font-family="BIZ UDPGothic, sans-serif">完登 ' + n + '</text>';
}
var CAMP_SLOTS_POS = [[150, 130, .5, 0], [282, 126, .46, 0], [330, 134, .44, 1]];
// 訪ねてきた人の吹き出し（名前とあいさつ）。3人目は少し上にずらして、となりの吹き出しと重ならないようにする
function campBubble(p, vi) {
  var t = vi.name + (vi.stamp ? '「' + vi.stamp + '」' : ''), w = Math.min(150, t.length * 8.4 + 14), cx = Math.max(w / 2 + 2, Math.min(398 - w / 2, p[0] + 50 * p[2])), y = p[1] - 14 - (p[3] ? 22 : 0);
  return '<path d="M' + (p[0] + 50 * p[2]) + ' ' + (p[1] + 4) + ' L' + (p[0] + 50 * p[2] - 3) + ' ' + (y + 14) + ' L' + (p[0] + 50 * p[2] + 3) + ' ' + (y + 14) + 'z" fill="#fff" stroke="#2a2f35" stroke-width=".8"/>' +
    '<rect x="' + (cx - w / 2) + '" y="' + y + '" width="' + w + '" height="16" rx="8" fill="#fff" stroke="#2a2f35" stroke-width=".8"/><text x="' + cx + '" y="' + (y + 11.5) + '" text-anchor="middle" font-size="8.5" fill="#1c252c" font-family="BIZ UDPGothic, sans-serif"><tspan font-weight="700">' + esc(vi.name) + '</tspan>' + (vi.stamp ? esc('「' + vi.stamp + '」') : '') + '</text>';
}
// d：{ camp, riki, units, visitors }。opt.mini：店の見本（訪ねた人と記念の棚を出さない）。opt.w：横の大きさ
function campSVG(d, opt) {
  opt = opt || {}; var eq = d.camp || {}, v = eq.c_view || '', night = isNightView(v);
  var s = '<svg viewBox="0 0 400 220" class="campsvg" role="img" aria-label="キャンプ"' + (opt.w ? ' width="' + opt.w + '" height="' + Math.round(opt.w * .55) + '"' : '') + '>';
  s += campSky(v) + campMountains(v) + campGround(v);
  s += (CAMP_ART[eq.c_tent] || CAMP_ART._tarp)(night);
  if (CAMP_ART[eq.c_light]) s += CAMP_ART[eq.c_light](night);
  if (CAMP_ART[eq.c_flag]) s += CAMP_ART[eq.c_flag](night);
  if (CAMP_ART[eq.c_fire]) s += CAMP_ART[eq.c_fire](night);
  if (!opt.mini) s += campMemorial(d.units);
  s += '<g transform="translate(232 116) scale(.55)">' + climberInner(d.riki) + '</g>';
  if (!opt.mini) (d.visitors || []).slice(0, 3).forEach(function (vi, i) {
    var p = CAMP_SLOTS_POS[i], fresh = vi.fresh && MOTION;
    var body = '<g transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ')">' + climberInner(vi.riki) + '</g>';
    var bub = '<g' + (fresh ? ' opacity="0"' : '') + '>' + campBubble(p, vi) + (fresh ? '<animate attributeName="opacity" from="0" to="1" begin="' + (2.4 + i * .5) + 's" dur=".4s" fill="freeze"/>' : '') + '</g>';
    s += fresh ? '<g>' + body + bub + '<animateTransform attributeName="transform" type="translate" from="' + (-p[0] - 80) + ' 0" to="0 0" dur="' + (2.2 + i * .5) + 's" fill="freeze"/></g>' : body + bub;
  });
  if (CAMP_ART[eq.c_deco]) s += CAMP_ART[eq.c_deco](night);
  return s + '</svg>';
}
// 自分のキャンプ（生徒）
function renderCamp() {
  var d = S.camp;
  if (!d) { $('pane').innerHTML = '<p class="muted">キャンプに向かっている…</p>'; call('campState').then(function (x) { S.camp = x; if (S.tab === 'camp') renderCamp(); }).catch(function (e) { $('pane').innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; }); return; }
  var dot = $('tbC') && $('tbC').querySelector('.dot'); if (dot) dot.remove();
  d.riki = S.init.rikishi ? JSON.parse(JSON.stringify(S.init.rikishi)) : d.riki; d.camp = {}; Object.keys(CAMP_PARTS).forEach(function (k) { var v = ((S.init.rikishi || {}).eq || {})[k]; if (v) d.camp[k] = v; });
  var freshN = d.visitors.filter(function (v) { return v.fresh; }).length;
  var h = '<div class="campwrap"><section class="card"><h2 style="margin:0 0 6px;font-size:18px">' + esc(S.init.me.name) + ' のキャンプ</h2>' +
    (freshN ? '<p class="campnew">' + freshN + '人が、あなたのキャンプに立ち寄った。</p>' : '') + '<div class="campview">' + campSVG(d) + '</div>' +
    (d.pet ? '<p class="campinfo">相棒の' + esc(d.pet.name) + '：<b>' + esc(petStageName(S.init.rikishi && S.init.rikishi.eq && S.init.rikishi.eq.pet, d.pet.stage)) + '</b>' + (d.pet.next > 0 ? '　あと登山記録 ' + d.pet.next + '回で育つ' : '　いちばん育った姿') + '</p>' : '') +
    '<p class="campinfo">完登した単元：' + (d.units.length ? d.units.length + 'つ（右下の棚に山の模型がならぶ）' : 'まだない。単元のすべての回で登山記録を書くと、棚に山の模型がふえる。') + '</p>' +
    '<p class="muted" style="font-size:13px">テント・たき火・明かり・旗・飾り・景色は、登山用品店の「キャンプ」の棚で買える。テントとたき火は、強化すると大きくなる。</p></section>' +
    '<section class="card"><h3 class="sth" style="margin-top:0">最近立ち寄った人</h3>' +
    (d.visitors.length ? '<ul class="vislist">' + d.visitors.map(function (v) { return '<li>' + climberSVG(v.riki, 30) + '<span><b>' + esc(v.name) + '</b>' + (v.stamp ? '「' + esc(v.stamp) + '」' : '') + '<br><span class="muted">' + esc(v.at.slice(5).replace('-', '/')) + '</span></span></li>'; }).join('') + '</ul>' : '<p class="muted">まだだれも来ていない。仲間のキャンプを訪ねてみる。</p>') +
    '<h3 class="sth">クラスの仲間のキャンプ</h3><div class="mates">' + d.classmates.map(function (m) { return '<button class="mate" data-mate="' + esc(m.uid) + '">' + climberSVG(m.riki, 40) + '<span>' + esc(m.name) + '</span></button>'; }).join('') + '</div></section></div>';
  $('pane').innerHTML = h;
  d.visitors.forEach(function (v) { v.fresh = false; });   // 歩いてくる演出は1回だけ
  $('pane').querySelectorAll('[data-mate]').forEach(function (b) { b.onclick = function () { openCampVisit(b.dataset.mate); }; });
}
// 仲間のキャンプを訪ねる
function openCampVisit(uid) {
  var m = openModal('<div class="card campcard" role="dialog" aria-modal="true" aria-label="仲間のキャンプ"><p class="muted">キャンプに向かっている…</p></div>'), box = m.querySelector('.campcard');
  call('campVisit', uid).then(function (d) {
    var draw = function (msg) {
      box.innerHTML = '<button class="pc-x" data-close aria-label="閉じる">×</button><h2 style="margin:0 0 6px;font-size:18px">' + esc(d.name) + ' のキャンプ</h2><div class="campview">' + campSVG(d) + '</div>' +
        (d.units.length ? '<p class="campinfo">完登した単元：' + d.units.length + 'つ</p>' : '') +
        (S.init.role === 'student' ? (d.canStamp ? '<p style="margin:8px 0 4px;font-weight:700">あいさつを残す（1日1回）</p><div class="stamps">' + d.stamps.map(function (t, i) { return '<button class="btn sub mini" data-st="' + i + '">' + esc(t) + '</button>'; }).join('') + '</div>' : '<p class="muted">' + esc(msg || '今日のあいさつは残した。') + '</p>') : '<p class="muted">先生は、見るだけで訪問の記録は残らない。</p>');
      box.querySelectorAll('[data-st]').forEach(function (b) { b.onclick = function () { box.querySelectorAll('[data-st]').forEach(function (x) { x.disabled = true; });
        call('campStamp', uid, Number(b.dataset.st)).then(function (r) { d.canStamp = false; sfx('flag'); draw('「' + r.stamp + '」と残した。'); }).catch(function (e) { toast(errText(e)); box.querySelectorAll('[data-st]').forEach(function (x) { x.disabled = false; }); }); }; });
    };
    draw();
  }).catch(function (e) { box.innerHTML = '<button class="pc-x" data-close aria-label="閉じる">×</button><p class="err">' + esc(errText(e)) + '</p>'; });
}
// 自分のキャンプを訪ねた人の知らせ（読みこみのときに届く）
function visitNotice(list) {
  (list || []).forEach(function (v, i) { setTimeout(function () {
    var d = document.createElement('div'); d.className = 'visban'; d.setAttribute('role', 'status');
    d.innerHTML = '<span>' + climberSVG(v.riki, 40) + '</span><span><b>' + esc(v.name) + '</b> さんが、あなたのキャンプに立ち寄った' + (v.stamp ? '<br>「' + esc(v.stamp) + '」' : '') + '</span>';
    document.body.appendChild(d); setTimeout(function () { d.classList.add('out'); }, 4200); setTimeout(function () { d.remove(); }, 5000);
  }, i * 1400); });
  if (list && list.length) { S.camp = null; var t = $('tbC'); if (t && S.tab !== 'camp' && !t.querySelector('.dot')) t.insertAdjacentHTML('beforeend', '<span class="dot"></span>'); }
}
/* ===== 近現代のセット（文明開化・産業革命・権利を求めて・世界へ・探検と科学・時代のくらし・The Second World War） ===== */
function gold(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 1) + '" fill="#d4a72c"/>'; }
function pocket(x, y, w, h, c, d) { return rc(x, y, w, h, c, ' stroke="' + d + '" stroke-width=".7"') + ph('M' + x + ' ' + y + ' h' + w + ' l-1.5 3 h-' + (w - 3) + 'z', d, ' opacity=".55"'); }
function puttee(c, d, y0) { var s = rc(36, y0, 28, 111 - y0, c); for (var y = y0 + 1; y < 111; y += 2.2) s += ln('M37 ' + y + ' l11 1.4 M52 ' + y + ' l11 1.4', d, .9); return s; }
function visorCap(o, c, d, band) { var e = edges(o), L = e.L, R = e.R;
  return ph('M' + (L + 1) + ' 30 Q' + L + ' 13 50 12 Q' + R + ' 13 ' + (R - 1) + ' 30z', c, ' stroke="' + d + '" stroke-width=".7"') + (band ? rc(L + 1, 26, R - L - 2, 4, band) : '') + ph('M' + (L + 4) + ' 30 Q50 27 ' + (R - 4) + ' 30 Q' + (R - 8) + ' 36 50 35.5 Q' + (L + 8) + ' 36 ' + (L + 4) + ' 30z', d); }

/* --- 文明開化 --- */
OUTFIT.hist_rail = function () {
  var NV = '#1f2a44';
  return { base: NV, sleeve: NV, pants: NV, boots: '#141414', noZip: true,
    jacket: function () { return ph('M44 58 L50 62 L56 58 L56 63 L44 63z', '#2c3a5c') + [66, 73, 80, 87].map(function (y) { return gold(45, y) + gold(55, y); }).join('') + ln('M20 92 H80', '#d4a72c', 1) + ln('M21 80 H29 M71 80 H79', '#d4a72c', 1.4); },
    legs: function () { return ln('M38 97 V111 M62 97 V111', '#d4a72c', 1); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L + 3) + ' 31 L' + (L + 5) + ' 12 Q50 9 ' + (R - 5) + ' 12 L' + (R - 3) + ' 31z', NV) + rc(L + 3, 26, R - L - 6, 4, '#d4a72c') + gold(50, 20, 2) + ph('M' + (L + 4) + ' 30 Q50 28 ' + (R - 4) + ' 30 Q' + (R - 8) + ' 36 50 35.5 Q' + (L + 8) + ' 36 ' + (L + 4) + ' 30z', '#141414'); } };
};
OUTFIT.hist_post = function () {
  return { base: '#1d1d22', sleeve: '#1d1d22', pants: '#1f2a44', boots: '#c9b27a', noZip: true,
    jacket: function () { return ln('M40 58 L46 100 M60 58 L54 100', '#f4f4f2', 2.4) + rc(20, 86, 60, 4, '#c0201e') + ph('M30 66 h10 v10 h-10z', 'none', ' stroke="#f4f4f2" stroke-width=".8"') + '<text x="35" y="74" text-anchor="middle" font-size="7" fill="#f4f4f2" font-family="serif">郵</text>'; },
    legs: function () { return rc(36, 102, 28, 9, '#f4f4f2') + ln('M37 104 h11 M52 104 h11 M37 107 h11 M52 107 h11', '#c9ced3', .7); },
    shoes: function () { return ln('M36 113 l6 -3 l6 3 M53 113 l6 -3 l6 3', '#8a6a3c', 1); },
    over: function () { return ln('M66 64 L78 92', '#5a3b25', 1.4) + rc(70, 88, 14, 14, '#141414', ' rx="1.5" stroke="#d4a72c" stroke-width=".8"') + '<text x="77" y="94.5" text-anchor="middle" font-size="5" fill="#d4a72c" font-family="serif">郵</text><text x="77" y="100" text-anchor="middle" font-size="5" fill="#d4a72c" font-family="serif">便</text>'; },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, g = gradFill(['#3a3a3a', '#111'], 0, 1); return topHair(o) + g.def + ph('M' + (L - 7) + ' 34 Q' + (L - 4) + ' 16 50 14 Q' + (R + 4) + ' 16 ' + (R + 7) + ' 34 Q50 29 ' + (L - 7) + ' 34z', g.url) + ln('M' + (L - 6) + ' 33 Q50 28 ' + (R + 6) + ' 33', '#c0201e', 1.2); } };
};
/* --- 産業革命 --- */
OUTFIT.hist_engineer = function () {
  var DN = '#2f4f7a';
  return { base: '#8a8f96', sleeve: '#8a8f96', pants: DN, boots: '#2a2420', noZip: true,
    jacket: function () { return ph('M34 74 H66 L68 104 H32z', DN) + ln('M38 58 L38 76 M62 58 L62 76', DN, 3) + gold(38, 75, 1.4) + gold(62, 75, 1.4) + rc(44, 78, 12, 8, '#284468', ' stroke="#1d3554" stroke-width=".6"') + '<ellipse cx="58" cy="94" rx="4" ry="2.4" fill="#2a2420" opacity=".35"/><ellipse cx="40" cy="70" rx="3" ry="1.8" fill="#2a2420" opacity=".3"/>'; },
    over: function () { return ph('M40 59 L50 68 L60 59 L56 58 L50 63 L44 58z', '#c0201e'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, st = ''; for (var x = L; x < R; x += 3) st += ln('M' + x + ' 12 V30', '#fbfbf8', 1);
      return clipTo('M' + (L + 1) + ' 30 Q' + L + ' 12 50 11 Q' + R + ' 12 ' + (R - 1) + ' 30z', rc(0, 0, 100, 40, '#3a5a8a') + st) + ph('M' + (L + 4) + ' 30 Q50 27 ' + (R - 4) + ' 30 Q' + (R - 8) + ' 36 50 35.5 Q' + (L + 8) + ' 36 ' + (L + 4) + ' 30z', '#1d3554') +
        rc(L + 2, 20, R - L - 4, 3, '#2a2420') + '<circle cx="42" cy="21.5" r="4.2" fill="#c9a227" stroke="#5a4a1a" stroke-width="1"/><circle cx="58" cy="21.5" r="4.2" fill="#c9a227" stroke="#5a4a1a" stroke-width="1"/><circle cx="42" cy="21.5" r="2.6" fill="#9fd3f0"/><circle cx="58" cy="21.5" r="2.6" fill="#9fd3f0"/>'; } };
};
OUTFIT.hist_silk = function () {
  var K = '#3a4f7a';
  return { base: K, sleeve: K, pants: '#f4f4f2', boots: '#8a6a3c', body: ROBE_A, noZip: true,
    jacket: function () { var s = ''; for (var x = 24; x < 80; x += 5) s += rc(x, 55, 1.4, 60, '#6b84b3'); return s + ph('M42 58 L50 72 L58 58', '#f4f4f2') + ln('M44 58 L50 70 L56 58', K, 1.2) + ph('M32 80 H68 L70 108 H30z', '#fbfbf8') + ln('M32 80 H68', '#d9dcdf', 1.2) + ln('M24 62 L36 84 M76 62 L64 84', '#c0201e', 2); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + ph('M' + (L - 1) + ' 31 Q' + (L - 1) + ' 11 50 11 Q' + (R + 1) + ' 11 ' + (R + 1) + ' 31 Q50 24 ' + (L - 1) + ' 31z', '#fbfbf8', ' stroke="#c9ced3" stroke-width=".6"') + ln('M' + (L + 3) + ' 20 Q50 15 ' + (R - 3) + ' 20', '#2f6fb3', .8, ' stroke-dasharray="2 2"') + ph('M' + (R - 2) + ' 24 l7 -4 l1 4 l-6 3z', '#fbfbf8', ' stroke="#c9ced3" stroke-width=".6"'); } };
};
/* --- 権利を求めて --- */
var SASH3 = function (x0, y0, x1, y1) { return ln('M' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y1, '#6a3fa0', 7) + ln('M' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y1, '#fbfbf8', 4.2) + ln('M' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y1, '#2e8b57', 1.6); };
OUTFIT.hist_suffrage = function (c) {
  var f = fem(c);
  if (f) return { base: '#fbfbf8', sleeve: '#fbfbf8', pants: c.sk, boots: '#2a2420', body: DRESS, noZip: true,
    jacket: function () { return ln('M44 60 V84 M56 60 V84', '#e1e4e7', .8) + ph('M42 58 Q50 64 58 58 L57 62 Q50 67 43 62z', '#e9ecef') + rc(20, 82, 60, 2, '#e1e4e7') + SASH3(64, 58, 36, 98); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + ph('M' + (L + 5) + ' 30 Q' + (L + 6) + ' 15 50 15 Q' + (R - 6) + ' 15 ' + (R - 5) + ' 30z', '#2a2a2a') + rc(L + 5, 25, R - L - 10, 4, '#6a3fa0') + flowerB(R - 9, 24, 1.8, '#fbfbf8', '#2e8b57') + ph('M' + (L - 9) + ' 32 Q50 26 ' + (R + 9) + ' 32 L' + (R + 7) + ' 35 Q50 30 ' + (L - 7) + ' 35z', '#2a2a2a'); } };
  return { base: '#3a3f45', sleeve: '#3a3f45', pants: '#3a3f45', boots: '#141414', noZip: true,
    jacket: function () { return ph('M42 58 L50 74 L58 58z', '#fbfbf8') + ph('M47.5 60 h5 l-1 10 h-3z', '#6a3fa0') + ln('M42 58 L46 74 M58 58 L54 74', '#2a2f35', 1.4) + SASH3(64, 60, 38, 96); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return ph('M' + (L + 5) + ' 31 Q' + (L + 5) + ' 10 50 10 Q' + (R - 5) + ' 10 ' + (R - 5) + ' 31z', '#1a1a1a') + rc(L + 5, 26, R - L - 10, 3, '#6a3fa0') + ph('M' + (L - 3) + ' 33 Q50 28 ' + (R + 3) + ' 33 L' + (R + 1) + ' 35.5 Q50 31 ' + (L - 1) + ' 35.5z', '#1a1a1a'); } };
};
OUTFIT.hist_saltmarch = function (c) {
  var KH = '#f3efe2';
  return { base: KH, sleeve: KH, pants: KH, boots: '#8a6a3c', body: ROBE_K, noZip: true,
    jacket: function () { var s = ''; for (var x = 24; x < 80; x += 3) s += ln('M' + x + ' 56 V110', '#e4dfcf', .6); return s + ln('M50 60 V78', '#d9d3c0', 1) + gold(50, 66, .8).replace('#d4a72c', '#d9d3c0') + ln('M26 104 Q50 108 74 104', '#d9d3c0', 1); },
    shoes: function () { return ln('M36 112 h11 M53 112 h11 M41 110 v3 M58 110 v3', '#6b4421', 1.2); },
    over: function () { return ln('M80 56 L84 116', '#b8915a', 2.4) + ln('M80.5 62 h2 M81.5 74 h2 M82.4 86 h2 M83.2 98 h2', '#8a6a3c', 1); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + ph('M' + (L + 2) + ' 30 Q' + (L + 4) + ' 18 50 16 Q' + (R - 4) + ' 18 ' + (R - 2) + ' 30 Q50 27 ' + (L + 2) + ' 30z', '#fbfaf5', ' stroke="#d9d3c0" stroke-width=".8"') + ln('M50 16 V29', '#d9d3c0', .8); } };
};
OUTFIT.hist_vote1946 = function (c) {
  var f = fem(c);
  if (f) return { base: '#8a8f96', sleeve: '#8a8f96', pants: c.sk, boots: '#3a2a20', body: 'M30 61 Q50 55 70 61 L71 84 L74 106 Q50 109 26 106 L29 84z', noZip: true,
    jacket: function () { return ph('M42 58 L50 70 L58 58z', '#fbfbf8') + ph('M42 58 L47 62 L42 66z M58 58 L53 62 L58 66z', '#fbfbf8') + ln('M50 70 V84', '#6b7076', 1) + dotRow(50, 50, 74, 5, .9, '#fbfbf8') + rc(20, 84, 60, 30, '#2a3866') + ln('M38 86 L36 106 M50 86 V107 M62 86 L64 106', '#1d2a50', .7); },
    hat: function () { return ''; } };
  return { base: '#6b5a45', sleeve: '#6b5a45', pants: '#5a4a38', boots: '#2a2420', noZip: true,
    jacket: function () { return ph('M42 58 L50 74 L58 58z', '#fbfbf8') + ph('M48 60 h4 l-.6 12 h-2.8z', '#2a3866') + ln('M42 58 L46 76 M58 58 L54 76', '#4e4032', 1.4) + gold(49, 82, .9) + gold(49, 89, .9); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return ph('M' + (L + 5) + ' 31 Q' + (L + 4) + ' 14 46 13 Q50 17 54 13 Q' + (R - 4) + ' 14 ' + (R - 5) + ' 31z', '#4a4038') + rc(L + 5, 26, R - L - 10, 4, '#1a1a1a') + ph('M' + (L - 5) + ' 33 Q50 27 ' + (R + 5) + ' 31 L' + (R + 3) + ' 34.5 Q50 30.5 ' + (L - 3) + ' 35.5z', '#4a4038'); } };
};
/* --- 世界へ --- */
OUTFIT.hist_1912 = function (c) {
  return { base: '#fbfbf8', sleeve: c.sk, pants: c.sk, boots: '#fbfbf8', noZip: true,
    jacket: function () { return '<circle cx="50" cy="74" r="5.5" fill="#d62828"/>' + rc(20, 92, 60, 12, '#fbfbf8') + ln('M20 92 H80', '#e1e4e7', 1); },
    legs: function () { return rc(30, 96, 40, 6, '#fbfbf8'); },
    shoes: function () { return ln('M41.5 110.5 v6 M58.5 110.5 v6', '#c9ced3', 1); },
    hat: function (o) { var e = edges(o); return topHair(o) + rc(e.L, 27, e.R - e.L, 4.4, '#fbfbf8', ' rx="1"'); } };
};
OUTFIT.hist_1964 = function (c) {
  var f = fem(c), RD = '#d0202e';
  return { base: RD, sleeve: RD, pants: '#fbfbf8', boots: '#fbfbf8', body: f ? 'M30 61 Q50 55 70 61 L71 84 L74 106 Q50 109 26 106 L29 84z' : JACKET_D, noZip: true,
    jacket: function () { return ph('M43 58 L50 72 L57 58z', '#fbfbf8') + (f ? '' : ph('M48 60 h4 l-.6 10 h-2.8z', '#1d2a5a')) + ph('M43 58 L47 78 L40 70z M57 58 L53 78 L60 70z', '#b01a26') + rc(31, 67, 9, 8, '#d4a72c', ' rx="1"') + '<circle cx="35.5" cy="71" r="2" fill="#fbfbf8"/>' + gold(50, 84, 1.1) + gold(50, 91, 1.1) + (f ? rc(20, 86, 60, 30, '#fbfbf8') : ''); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + ph('M' + (L + 5) + ' 31 Q' + (L + 4) + ' 14 46 13 Q50 16 54 13 Q' + (R - 4) + ' 14 ' + (R - 5) + ' 31z', '#fbfbf8', ' stroke="#d9dcdf" stroke-width=".6"') + rc(L + 5, 26, R - L - 10, 3, RD) + ph('M' + (L - 5) + ' 33 Q50 27.5 ' + (R + 5) + ' 33 L' + (R + 3) + ' 35.5 Q50 31 ' + (L - 3) + ' 35.5z', '#fbfbf8', ' stroke="#d9dcdf" stroke-width=".6"'); } };
};
/* --- 探検と科学 --- */
OUTFIT.hist_antarctic = function () {
  var FR = '#b48a5a';
  return { base: FR, sleeve: '#6b4421', pants: FR, boots: '#d9c29a', body: ROBE_K, noZip: true,
    jacket: function () { var s = ''; for (var y = 62; y < 106; y += 5) s += ln('M22 ' + y + ' q4 2 8 0 q4 2 8 0 q4 2 8 0 q4 2 8 0 q4 2 8 0 q4 2 8 0 q4 2 8 0', '#9c7448', .8); return s + rc(20, 100, 60, 6, '#e6d8b8') + ln('M50 62 V100', '#8a6a3c', 1); },
    legs: function () { return rc(36, 104, 28, 7, '#d9c29a'); },
    hood: function () { var s = '<circle cx="50" cy="38" r="31" fill="' + FR + '"/>'; for (var i = 0; i < 26; i++) { var a = i / 26 * Math.PI * 2; s += '<circle cx="' + (50 + 26.5 * Math.cos(a)).toFixed(1) + '" cy="' + (38 + 26.5 * Math.sin(a)).toFixed(1) + '" r="3.4" fill="#efe6d2"/>'; } return s; },
    hat: function () { return ''; } };
};
OUTFIT.hist_aviator = function () {
  var LE = '#6b3f22';
  return { base: LE, sleeve: LE, pants: '#a89a6e', boots: '#4e2e14', noZip: true,
    jacket: function () { return ph('M36 58 L50 70 L64 58 L66 66 L50 76 L34 66z', '#efe6d2') + ln('M50 70 V100', '#4e2e14', 1.2) + rc(20, 92, 60, 6, '#4e2e14') + ph('M33 78 h9 v8 h-9z M58 78 h9 v8 h-9z', 'none', ' stroke="#4e2e14" stroke-width=".8"'); },
    legs: function () { return rc(36, 103, 28, 8, '#4e2e14') + ph('M37 97 q-3 3 0 6 M63 97 q3 3 0 6', '#a89a6e'); },
    over: function () { return ph('M44 62 Q50 66 56 62 L58 66 Q64 70 70 74 L66 78 Q60 72 54 70 Q50 70 46 70z', '#fbfbf8', ' stroke="#e1e4e7" stroke-width=".6"'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L - 1) + ' 46 Q' + (L - 2) + ' 10 50 10 Q' + (R + 2) + ' 10 ' + (R + 1) + ' 46 L' + (R - 4) + ' 46 L' + (R - 4) + ' 31 Q50 28 ' + (L + 4) + ' 31 L' + (L + 4) + ' 46z', LE) + ln('M50 11 V28', '#4e2e14', .8) + ln('M' + (L + 1) + ' 46 Q50 70 ' + (R - 1) + ' 46', '#4e2e14', 1) +
        rc(L, 22, R - L, 3, '#2a2420') + '<circle cx="41" cy="22" r="5" fill="#8a6a3c" stroke="#2a2420" stroke-width="1"/><circle cx="59" cy="22" r="5" fill="#8a6a3c" stroke="#2a2420" stroke-width="1"/><circle cx="41" cy="22" r="3.3" fill="#9fd3f0"/><circle cx="59" cy="22" r="3.3" fill="#9fd3f0"/><path d="M39 20.6 l2 -1.2 M57 20.6 l2 -1.2" stroke="#fff" stroke-width=".9"/>'; } };
};
OUTFIT.hist_space = function () {
  return { base: '#f2f2ee', sleeve: '#f2f2ee', pants: '#f2f2ee', boots: '#f2f2ee', body: SUIT_BODY, legsD: 'M35 96 h14 v15 h-14z M51 96 h14 v15 h-14z', noZip: true,
    jacket: function () { return rc(38, 70, 24, 14, '#c9ced3', ' rx="1.5" stroke="#8a939a" stroke-width=".7"') + '<circle cx="43" cy="75" r="1.4" fill="#c0201e"/><circle cx="48" cy="75" r="1.4" fill="#2f6fb3"/>' + rc(52, 73, 7, 3, '#3a3f45') + rc(42, 79, 16, 2, '#8a939a') + ln('M30 70 Q36 80 38 74 M70 70 Q64 80 62 74', '#2f6fb3', 2) + ln('M24 92 H76', '#c9ced3', 2) + ph('M44 60 Q50 64 56 60', 'none', ' stroke="#9aa4ac" stroke-width="3"'); },
    shoes: function () { return rc(33, 113, 17, 4, '#3a3f45', ' rx="1.5"') + rc(50, 113, 17, 4, '#3a3f45', ' rx="1.5"'); },
    over: function () { return cuff('#3a3f45'); },
    hood: function () { return '<circle cx="50" cy="37" r="29" fill="#f2f2ee" stroke="#c9ced3" stroke-width="1.4"/>' + rc(30, 60, 40, 5, '#8a939a', ' rx="2"'); },
    front: function () { var g = gradFill(['rgba(160,210,240,.32)', 'rgba(160,210,240,.12)'], 1, 1); return g.def + '<circle cx="50" cy="37" r="26" fill="' + g.url + '" stroke="#9aa4ac" stroke-width="1"/><path d="M34 22 Q40 15 50 14" stroke="#fff" stroke-width="2.4" fill="none" opacity=".8" stroke-linecap="round"/>' + ph('M26 30 Q28 9 50 8 Q72 9 74 30 Q62 18 50 18 Q38 18 26 30z', '#d4a72c', ' opacity=".85"'); },
    hat: function () { return ''; } };
};
/* --- 時代のくらし --- */
OUTFIT.hist_mobo = function (c) {
  var f = fem(c);
  if (f) return { base: '#2e8b7a', sleeve: c.sk, pants: '#e8c9a8', boots: '#1b1b1b', body: 'M31 61 Q50 55 69 61 L70 90 L74 104 Q50 107 26 104 L30 90z', noZip: true,
    jacket: function () { return rc(20, 88, 60, 3, '#1d5e52') + dotRow(36, 64, 89.5, 3, .7, '#f2c230') + zigRow(24, 76, 98, 4, '#1d5e52', 1) + ph('M44 58 L50 64 L56 58', '#1d5e52'); },
    over: function () { return dotRow(40, 60, 63, 2.6, 1, '#fbfbf8') + dotRow(44, 56, 70, 2.6, 1, '#fbfbf8'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return ph('M' + (L - 1) + ' 34 Q' + (L - 2) + ' 10 50 10 Q' + (R + 2) + ' 10 ' + (R + 1) + ' 34 Q' + (R - 1) + ' 30 ' + (R - 3) + ' 27 Q50 24 ' + (L + 3) + ' 27 Q' + (L + 1) + ' 30 ' + (L - 1) + ' 34z', '#b3262e') + rc(L, 24, R - L, 3.4, '#1a1a1a') + flowerB(L + 6, 25.5, 1.8, '#fbfbf8', '#f2c230'); } };
  return { base: '#1f2a44', sleeve: '#1f2a44', pants: '#d9d2c0', boots: '#6b4421', noZip: true,
    legsD: 'M34 97 h15 l1 14 h-17z M51 97 h15 l1 14 h-17z',
    jacket: function () { return ph('M42 58 L50 76 L58 58z', '#fbfbf8') + ph('M45 61 l5 2 l5 -2 v4 l-5 -2 l-5 2z', '#c0201e') + ph('M42 58 L46 80 L38 70z M58 58 L54 80 L62 70z', '#2c3a5c') + gold(50, 84, 1) + gold(50, 91, 1); },
    front: function () { return '<circle cx="42" cy="39" r="6" fill="none" stroke="#1a1a1a" stroke-width="1.3"/><circle cx="58" cy="39" r="6" fill="none" stroke="#1a1a1a" stroke-width="1.3"/>' + ln('M48 39 h4', '#1a1a1a', 1.2); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return rc(L + 5, 17, R - L - 10, 13, '#e2c77a') + rc(L + 5, 23, R - L - 10, 4, '#1a1a1a') + ln('M' + (L + 5) + ' 17 H' + (R - 5), '#c9ad5e', 1) + ph('M' + (L - 4) + ' 31 Q50 28 ' + (R + 4) + ' 31 L' + (R + 3) + ' 34 Q50 31 ' + (L - 3) + ' 34z', '#e2c77a', ' stroke="#c9ad5e" stroke-width=".6"'); } };
};
OUTFIT.hist_showa = function (c) {
  var f = fem(c), NV = '#1f2a44', straps = function (col) { return ln('M33 58 L36 90 M67 58 L64 90', col, 3.2) + rc(33, 72, 6, 2, col) + rc(61, 72, 6, 2, col); };
  if (f) return { base: '#fbfbf8', sleeve: '#fbfbf8', pants: c.sk, boots: '#1b1b1b', body: 'M31 61 Q50 55 69 61 L70 86 L74 104 Q50 107 26 104 L30 86z', noZip: true,
    jacket: function () { return ph('M36 64 H64 L66 104 H34z', NV) + ph('M42 58 Q46 62 50 60 Q54 62 58 58 L56 64 H44z', '#fbfbf8') + ln('M36 64 L34 104 M64 64 L66 104', '#14203a', .8) + straps('#c0201e'); },
    legs: function () { return rc(36, 104, 28, 7, '#fbfbf8'); },
    hat: function () { return ''; } };
  return { base: '#fbfbf8', sleeve: '#fbfbf8', pants: c.sk, boots: '#fbfbf8', noZip: true,
    jacket: function () { return ph('M42 58 L46 62 L42 66z M58 58 L54 62 L58 66z', '#e9ecef') + dotRow(50, 50, 66, 6, .9, '#c9ced3') + '<circle cx="50" cy="78" r=".9" fill="#c9ced3"/>' + rc(20, 90, 60, 14, NV) + straps('#1a1a1a'); },
    legs: function () { return rc(30, 96, 40, 6, NV) + rc(36, 104, 28, 7, '#c9ced3'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return visorCap(o, '#1a1a1a', '#0d0d0d') + rc(L + 1, 26, R - L - 2, 2, '#fbfbf8') + '<circle cx="50" cy="20" r="2.4" fill="#d4a72c"/>'; } };
};
/* --- The Second World War（記章は描かない） --- */
OUTFIT.ww2_jp = function () {
  var KH = '#7d7445';
  return { base: KH, sleeve: KH, pants: KH, boots: '#6b4421', noZip: true,
    jacket: function () { return ph('M42 58 L50 64 L58 58 L58 62 L50 67 L42 62z', '#6a6238') + [68, 75, 82].map(function (y) { return '<circle cx="50" cy="' + y + '" r="1" fill="#a89a5a"/>'; }).join('') + pocket(31, 66, 11, 9, '#857c4c', '#5e5632') + pocket(58, 66, 11, 9, '#857c4c', '#5e5632') + rc(20, 87, 60, 4, '#6b4421') + rc(30, 85, 8, 7, '#6b4421') + rc(62, 85, 8, 7, '#6b4421'); },
    legs: function () { return puttee('#8a8050', '#6a6238', 100); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R;
      return ph('M' + (L - 1) + ' 30 L' + (L - 3) + ' 50 L' + (L + 4) + ' 50 L' + (L + 4) + ' 30z M' + (R + 1) + ' 30 L' + (R + 3) + ' 50 L' + (R - 4) + ' 50 L' + (R - 4) + ' 30z', '#8a8050') + ln('M' + (L - 1) + ' 36 l4 0 M' + (L - 2) + ' 42 l5 0 M' + (R + 1) + ' 36 l-4 0 M' + (R + 2) + ' 42 l-5 0', '#6a6238', .6) +
        ph('M' + (L + 1) + ' 30 Q' + L + ' 13 50 12 Q' + R + ' 13 ' + (R - 1) + ' 30z', KH, ' stroke="#5e5632" stroke-width=".7"') + rc(L + 1, 26, R - L - 2, 4, '#6a6238') + ph('M' + (L + 6) + ' 30 Q50 28 ' + (R - 6) + ' 30 Q' + (R - 10) + ' 35 50 34.5 Q' + (L + 10) + ' 35 ' + (L + 6) + ' 30z', '#5a4a2a'); } };
};
OUTFIT.ww2_de = function () {
  var FG = '#5f6550';
  return { base: FG, sleeve: FG, pants: '#5a5d52', boots: '#141414', noZip: true,
    jacket: function () { return ph('M42 58 L50 64 L58 58 L58 62 L50 67 L42 62z', '#3a4a3a') + [69, 75, 81].map(function (y) { return '<circle cx="50" cy="' + y + '" r="1" fill="#9aa08a"/>'; }).join('') + pocket(31, 66, 11, 9, '#666c56', '#454a3a') + pocket(58, 66, 11, 9, '#666c56', '#454a3a') + ln('M38 58 L40 87 M62 58 L60 87', '#1f1f1f', 1.8) + rc(20, 87, 60, 4, '#1f1f1f') + rc(47, 86.5, 6, 5, '#8a8f80', ' rx="1"'); },
    legs: function () { return rc(35, 101, 30, 10, '#141414') + ln('M37 102 h11 M52 102 h11', '#3a3a3a', .6); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, gg = gradFill(['#727a62', '#4f5644'], 1, 1);
      return gg.def + ph('M' + (L - 1) + ' 30 Q' + (L - 1) + ' 7 50 7 Q' + (R + 1) + ' 7 ' + (R + 1) + ' 30 L' + (R + 4) + ' 40 L' + (R - 2) + ' 39 L' + (R - 2) + ' 33 Q50 30 ' + (L + 2) + ' 33 L' + (L + 2) + ' 39 L' + (L - 4) + ' 40z', gg.url, ' stroke="#353b2e" stroke-width=".8"') + ph('M' + (L + 1) + ' 31 Q50 27 ' + (R - 1) + ' 31 L' + (R - 3) + ' 35 Q50 31 ' + (L + 3) + ' 35z', '#454c3a'); } };
};
OUTFIT.ww2_uk = function () {
  var KH = '#7a6e45', WB = '#9a9b6e';
  return { base: KH, sleeve: KH, pants: KH, boots: '#2a2420', noZip: true,
    jacket: function () { return ph('M42 58 L50 63 L58 58 L58 62 L50 66 L42 62z', '#665c38') + pocket(31, 66, 11, 9, '#84784e', '#5e5532') + pocket(58, 66, 11, 9, '#84784e', '#5e5532') + ln('M37 66 v9 M63 66 v9', '#5e5532', .6) + ln('M36 58 L40 87 M64 58 L60 87', WB, 2.6) + rc(20, 86, 60, 6, WB) + rc(28, 80, 10, 10, WB, ' stroke="#7a7b52" stroke-width=".6"') + rc(62, 80, 10, 10, WB, ' stroke="#7a7b52" stroke-width=".6"'); },
    legs: function () { return rc(36, 104, 28, 7, WB) + ln('M37 106 h11 M52 106 h11 M37 109 h11 M52 109 h11', '#7a7b52', .6); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, net = '';
      for (var x = L - 6; x < R + 8; x += 4) net += ln('M' + x + ' 30 L' + (x + 8) + ' 12 M' + x + ' 12 L' + (x + 8) + ' 30', '#4a4a30', .5);
      return ph('M' + (L + 3) + ' 29 Q' + (L + 4) + ' 12 50 12 Q' + (R - 4) + ' 12 ' + (R - 3) + ' 29z', '#646344') + clipTo('M' + (L + 3) + ' 29 Q' + (L + 4) + ' 12 50 12 Q' + (R - 4) + ' 12 ' + (R - 3) + ' 29z', net) + ph('M' + (L + 8) + ' 16 l3 -3 l2 3 M' + (R - 12) + ' 15 l3 -4 l3 4', 'none', ' stroke="#8a8a52" stroke-width="1.6"') +
        ph('M' + (L - 10) + ' 30 Q50 25 ' + (R + 10) + ' 30 L' + (R + 9) + ' 33 Q50 29.5 ' + (L - 9) + ' 33z', '#58573a', ' stroke="#3e3d28" stroke-width=".8"'); } };
};
OUTFIT.ww2_us = function () {
  var JK = '#b8a982', OD = '#6b6646';
  return { base: JK, sleeve: JK, pants: OD, boots: '#5a3b25', noZip: true,
    jacket: function () { return ph('M42 58 L50 64 L58 58 L60 63 L50 68 L40 63z', '#a8996e') + ln('M50 64 V96', '#9a8b60', 1.2) + ph('M32 66 l9 -1 l1 4 l-9 1z M68 66 l-9 -1 l-1 4 l9 1z', '#a8996e') + rc(20, 87, 60, 5, '#9a9466') + [30, 38, 62, 70].map(function (x) { return rc(x - 3, 86, 6, 7, '#9a9466', ' stroke="#7a7448" stroke-width=".5"'); }).join(''); },
    legs: function () { return rc(36, 103, 28, 8, '#c2b48c') + dotRow(46, 46, 105, 3, .7, '#6b6646') + dotRow(61, 61, 105, 3, .7, '#6b6646'); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, gg = gradFill(['#7a7650', '#55522f'], 1, 1);
      return gg.def + ln('M' + (L + 1) + ' 32 L' + (L + 3) + ' 52 M' + (R - 1) + ' 32 L' + (R - 3) + ' 52', '#5a5230', 1.6) + ph('M' + (L - 3) + ' 33 Q' + (L - 3) + ' 8 50 8 Q' + (R + 3) + ' 8 ' + (R + 3) + ' 33 Q50 29 ' + (L - 3) + ' 33z', gg.url, ' stroke="#3e3c22" stroke-width=".8"') + ln('M' + (L - 3) + ' 33 Q50 29 ' + (R + 3) + ' 33', '#3e3c22', 1.6); } };
};
OUTFIT.ww2_su = function () {
  var G = '#8a8a5a';
  return { base: G, sleeve: G, pants: '#7a7a4e', boots: '#141414', noZip: true,
    jacket: function () { return ph('M44 58 L50 61 L56 58 L56 61 L50 64 L44 61z', '#76764a') + ln('M50 61 V76', '#6a6a40', 1) + [65, 70, 75].map(function (y) { return '<circle cx="50" cy="' + y + '" r=".9" fill="#5a5a38"/>'; }).join('') + pocket(32, 66, 10, 8, '#919162', '#6a6a40') + pocket(58, 66, 10, 8, '#919162', '#6a6a40') + rc(20, 87, 60, 4, '#6b4421') + rc(47, 86.5, 6, 5, '#b8a46a', ' rx="1"'); },
    legs: function () { return rc(35, 102, 30, 9, '#141414'); },
    over: function () { return ph('M24 64 Q36 58 72 96 Q74 100 70 102 Q34 72 22 70 Q20 66 24 64z', '#7a756a', ' stroke="#5a564c" stroke-width=".8"') + ln('M30 64 Q34 66 32 70 M44 72 Q48 74 46 78 M58 84 Q62 86 60 90', '#5a564c', .8); },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R, gg = gradFill(['#6e7e48', '#4a5830'], 1, 1);
      return gg.def + ph('M' + (L - 2) + ' 32 Q' + (L - 2) + ' 7 50 7 Q' + (R + 2) + ' 7 ' + (R + 2) + ' 32 L' + (R + 4) + ' 38 L' + (R - 1) + ' 37 Q50 31 ' + (L + 1) + ' 37 L' + (L - 4) + ' 38z', gg.url, ' stroke="#33401f" stroke-width=".8"') + ln('M' + (L - 1) + ' 31 Q50 26.5 ' + (R + 1) + ' 31', '#3a4824', 1.2) + ph('M' + L + ' 33 Q50 29 ' + R + ' 33 L' + (R - 2) + ' 35.5 Q50 31.5 ' + (L + 2) + ' 35.5z', '#55643a'); } };
};
OUTFIT.ww2_cn = function () {
  var GB = '#6e7b85';
  return { base: GB, sleeve: GB, pants: GB, boots: '#c9b27a', noZip: true,
    jacket: function () { return ph('M44 58 L50 61 L56 58 L56 62 L44 62z', '#5d6973') + [66, 72, 78, 84].map(function (y) { return '<circle cx="50" cy="' + y + '" r=".9" fill="#4a555e"/>'; }).join('') + pocket(31, 66, 11, 9, '#75828c', '#55616a') + pocket(58, 66, 11, 9, '#75828c', '#55616a') + rc(20, 88, 60, 4, '#6b4421'); },
    legs: function () { return puttee('#7d8a94', '#55616a', 101); },
    shoes: function () { return ln('M36 113 l6 -3 l6 3 M53 113 l6 -3 l6 3', '#8a6a3c', 1.1); },
    hat: function (o) { return visorCap(o, GB, '#4a555e', '#5d6973'); } };
};

/* --- 手に持つ品・オーラ --- */
GEAR.h_torch = function () { var g = gradFill(['#f4f6f7', '#c9ced3', '#f4f6f7'], 1, 0);
  return g.def + ph('M77 98 L80 64 L86 64 L83 98z', g.url, ' stroke="#8a939a" stroke-width=".8"') + rc(78, 62, 10, 4, '#d4a72c', ' rx="1"') + campFlame(83, 63, 6, 18, '#ff7a1a', '#ffd34a') + '<g>' + spark(90, 46, 1.8, '#ffd34a') + pulseA(0, 1.4) + '</g>'; };
function gearPath(cx, cy, r, n) { var d = ''; for (var i = 0; i < n * 2; i++) { var a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r : r * 1.22, a2 = (i + 1) / (n * 2) * Math.PI * 2; d += (i ? ' L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1) + ' L' + (cx + rr * Math.cos(a2)).toFixed(1) + ' ' + (cy + rr * Math.sin(a2)).toFixed(1); } return d + 'z'; }
GEAR.au_gears = function () {
  var gr = function (cx, cy, r, n, c, dur) { return '<g>' + ph(gearPath(cx, cy, r, n), c, ' opacity=".75"') + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * .35) + '" fill="#f4f6f7"/>' + spinA(cx, cy, dur) + '</g>'; };
  return gr(16, 50, 12, 9, '#b8862b', 8) + gr(84, 58, 14, 10, '#8a939a', 10) + gr(22, 82, 9, 7, '#8a939a', 6) + gr(82, 30, 8, 7, '#b8862b', 5);
};
/* --- キャンプの品（近現代のセット） --- */
CAMP_ART.c_gaslamp = function (n) { return glowC(168, 124, n ? 30 : 18, '#ffd76a', .3) + '<path d="M168 188 V132" stroke="#2a2f35" stroke-width="3"/><path d="M162 188 h12 l-2 -6 h-8z" fill="#2a2f35"/><path d="M162 132 L160 118 H176 L174 132z" fill="#fff3b0" stroke="#2a2f35" stroke-width="1.6"/><path d="M158 118 L168 110 L178 118z" fill="#2a2f35"/><path d="M168 110 v-4" stroke="#2a2f35" stroke-width="1.4"/><path d="M168 132 V118 M163 125 h10" stroke="#2a2f35" stroke-width=".8"/>' + campFlame(168, 130, 2.4, 7, '#ffb347', '#fff6c8') ; };
CAMP_ART.c_station = function () { return '<path d="M14 210 V184 M64 210 V184" stroke="#5a3b25" stroke-width="2.4"/><rect x="6" y="170" width="66" height="22" fill="#fbfbf8" stroke="#2a2f35" stroke-width="1.4"/><text x="39" y="183" text-anchor="middle" font-size="10" font-weight="700" fill="#1c252c" font-family="BIZ UDPGothic, sans-serif">しんばし</text><text x="39" y="190" text-anchor="middle" font-size="5" fill="#1c252c" font-family="sans-serif">SHINBASHI</text><path d="M10 196 h22 M50 196 h18" stroke="#2a2f35" stroke-width=".8"/><text x="62" y="203" text-anchor="end" font-size="5.5" fill="#1c252c" font-family="BIZ UDPGothic, sans-serif">よこはま →</text>'; };
CAMP_ART.c_engine = function () { var g = gradFill(['#4a545d', '#2a2f35'], 0, 1);
  return g.def + '<rect x="8" y="196" width="62" height="10" fill="#5a3b25"/><rect x="12" y="180" width="30" height="14" rx="7" fill="' + g.url + '"/><rect x="34" y="168" width="5" height="14" fill="#2a2f35"/><rect x="14" y="186" width="26" height="2" fill="#b8862b"/>' +
    '<g>' + ph(gearPath(56, 184, 9, 8), '#8a939a') + '<circle cx="56" cy="184" r="3" fill="#2a2f35"/><path d="M56 175 V193 M47 184 H65" stroke="#2a2f35" stroke-width="1.4"/>' + spinA(56, 184, 3) + '</g><path d="M42 186 L56 184" stroke="#b8862b" stroke-width="2"/>' +
    [0, 1, 2].map(function (i) { return '<circle cx="36" cy="164" r="' + (3 + i) + '" fill="#e6e6e6" opacity=".7">' + anim('<animate attributeName="cy" values="164;140" dur="2.4s" begin="' + (i * .8) + 's" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0" dur="2.4s" begin="' + (i * .8) + 's" repeatCount="indefinite"/>') + '</circle>'; }).join(''); };
CAMP_ART.c_charkha = function () { var sp = ''; for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; sp += '<path d="M28 184 L' + (28 + 15 * Math.cos(a)).toFixed(1) + ' ' + (184 + 15 * Math.sin(a)).toFixed(1) + '" stroke="#8a6a3c" stroke-width="1.2"/>'; }
  return '<rect x="8" y="202" width="62" height="5" fill="#8a6a3c"/><path d="M28 202 V186 M60 202 V190" stroke="#6b4421" stroke-width="2.4"/><g><circle cx="28" cy="184" r="15" fill="none" stroke="#8a6a3c" stroke-width="2"/>' + sp + spinA(28, 184, 6) + '</g><path d="M28 169 L60 188 M28 199 L60 190" stroke="#efe6d2" stroke-width=".7"/><path d="M54 188 h12" stroke="#5a3b25" stroke-width="1.6"/><ellipse cx="62" cy="188" rx="3" ry="2" fill="#f6efdc"/>'; };
CAMP_ART.c_ballot = function () { return '<rect x="12" y="204" width="54" height="4" fill="#6b4421"/><rect x="18" y="176" width="40" height="28" fill="#b8864a" stroke="#6b4421" stroke-width="1.4"/><rect x="16" y="172" width="44" height="6" fill="#a0723a" stroke="#6b4421" stroke-width="1.2"/><rect x="30" y="174" width="16" height="2" fill="#2a2420"/><rect x="26" y="184" width="24" height="12" fill="#fbfbf8"/><text x="38" y="193.5" text-anchor="middle" font-size="8" font-weight="700" fill="#1c252c" font-family="BIZ UDPGothic, sans-serif">投票</text><path d="M34 166 h10 v8 h-10z" fill="#fbfbf8" stroke="#c9ced3" stroke-width=".6"/>'; };
CAMP_ART.c_shinkansen = function () { return '<rect x="4" y="204" width="72" height="4" fill="#6b6b6b"/><path d="M4 202 H76" stroke="#3a3f45" stroke-width="1.4"/><path d="M8 200 V186 Q8 182 12 182 H56 Q66 182 72 194 Q74 200 68 200z" fill="#fbfbf8" stroke="#8a939a" stroke-width="1"/><path d="M8 194 H73" stroke="#1d4fa0" stroke-width="3.4"/><path d="M58 183 Q66 184 69 190 H58z" fill="#2a3866"/>' + [14, 24, 34, 44].map(function (x) { return '<rect x="' + x + '" y="185" width="7" height="5" rx="1" fill="#2a3866"/>'; }).join('') + '<circle cx="70" cy="196" r="1.4" fill="#ffd76a"/>'; };
CAMP_ART.c_globe = function () { return '<path d="M22 208 h32 M38 208 V198" stroke="#6b4421" stroke-width="2.4"/><path d="M38 160 A22 22 0 0 1 38 204" stroke="#b8862b" stroke-width="2" fill="none"/><g><circle cx="38" cy="182" r="17" fill="#4a90c8"/><path d="M28 172 q6 -3 9 2 q-2 6 -8 5z M40 178 q8 -4 10 4 q-3 10 -9 8 q-3 -6 -1 -12z M26 188 q5 0 6 5 q-4 2 -6 -5z" fill="#6fb36a"/>' + '</g><path d="M21 182 H55" stroke="#fff" stroke-width=".5" opacity=".6"/>'; };
CAMP_ART.c_radio = function () { return '<rect x="10" y="204" width="56" height="4" fill="#6b4421"/><path d="M18 204 V182 Q18 164 38 164 Q58 164 58 182 V204z" fill="#8a5a2b" stroke="#4e2e14" stroke-width="1.4"/><path d="M24 196 V182 Q24 170 38 170 Q52 170 52 182 V196z" fill="#d9c29a"/><path d="M30 196 V176 M38 196 V172 M46 196 V176" stroke="#8a5a2b" stroke-width="1.6"/><circle cx="30" cy="200" r="1.6" fill="#d4a72c"/><circle cx="46" cy="200" r="1.6" fill="#d4a72c"/>' +
  '<g>' + ph('M62 168 v-8 l6 -2 v8', 'none', ' stroke="#2a2f35" stroke-width="1"') + '<circle cx="61" cy="168" r="1.6" fill="#2a2f35"/><circle cx="67" cy="166" r="1.6" fill="#2a2f35"/>' + anim('<animateTransform attributeName="transform" type="translate" values="0 0;2 -6;4 -12" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0" dur="2.4s" repeatCount="indefinite"/>') + '</g>'; };
CAMP_ART.c_tv = function () { return '<path d="M20 208 L24 198 M56 208 L52 198" stroke="#2a2420" stroke-width="2"/><rect x="12" y="166" width="52" height="34" rx="3" fill="#6b4421" stroke="#3a2a20" stroke-width="1.2"/><rect x="16" y="170" width="34" height="26" rx="4" fill="#3a3f45"/><rect x="18" y="172" width="30" height="22" rx="3" fill="#c9ced3"><animate attributeName="fill" values="#c9ced3;#e9ecef;#b9c0c6;#c9ced3" dur="1.2s" repeatCount="indefinite"/></rect><path d="M22 186 q6 -10 12 0 q6 -8 10 0" stroke="#6b7680" stroke-width="1.4" fill="none"/><circle cx="57" cy="176" r="2.4" fill="#d4a72c"/><circle cx="57" cy="184" r="2.4" fill="#d4a72c"/><path d="M30 166 L24 156 M44 166 L50 156" stroke="#2a2f35" stroke-width="1"/>'; };
CAMP_ART.c_gramo = function () { return '<rect x="10" y="194" width="44" height="14" fill="#6b4421" stroke="#3a2a20" stroke-width="1"/><ellipse cx="30" cy="194" rx="16" ry="3" fill="#1a1a1a"/><path d="M44 194 V182 Q46 176 50 172" stroke="#b8862b" stroke-width="2.2" fill="none"/><path d="M48 174 Q52 160 70 152 Q72 166 66 176 Q58 178 50 172z" fill="#d4a72c" stroke="#8a6410" stroke-width="1"/><path d="M52 170 Q58 162 68 156" stroke="#fff6c8" stroke-width="1" fill="none"/>' +
  '<g>' + ph('M72 150 v-8 l6 -2 v8', 'none', ' stroke="#2a2f35" stroke-width="1"') + '<circle cx="71" cy="150" r="1.6" fill="#2a2f35"/><circle cx="77" cy="148" r="1.6" fill="#2a2f35"/>' + anim('<animateTransform attributeName="transform" type="translate" values="0 0;3 -6;6 -12" dur="2.6s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0" dur="2.6s" repeatCount="indefinite"/>') + '</g>'; };
/* --- 江戸の飛脚：短い法被に、状箱をつけた棒をかつぐ --- */
OUTFIT.hist_hikyaku = function (c) {
  var NV = '#23315a';
  return { base: NV, sleeve: c.sk, pants: c.sk, boots: '#c9b27a', body: 'M30 61 Q50 55 70 61 L71 92 Q50 95 29 92z', noZip: true,
    legsD: LEGS_D,
    jacket: function () { return ph('M42 58 L50 80 L58 58', c.sk) + ln('M42 58 L48 92 M58 58 L52 92', '#fbfbf8', 2) + '<circle cx="35" cy="78" r="4" fill="none" stroke="#fbfbf8" stroke-width="1.2"/><path d="M33 78 h4 M35 76 v4" stroke="#fbfbf8" stroke-width=".9"/>' + zigRow(30, 70, 88, 3, '#fbfbf8', .8); },
    legs: function () { return ph('M36 96 H64 L60 103 H40z', '#fbfbf8') + ln('M38 106 l10 3 M52 106 l10 3', '#c9b27a', .9); },
    shoes: function () { return ln('M36 113 l6 -3 l6 3 M53 113 l6 -3 l6 3', '#8a6a3c', 1.1); },
    over: function () { return ln('M30 76 L90 40', '#8a6a3c', 2.6) + rc(80, 30, 16, 12, '#141414', ' rx="1.5" transform="rotate(-30 88 36)"') + ln('M84 34 L94 40', '#c0201e', 1.6, ' transform="rotate(-30 88 36)"') + '<text x="88" y="39" text-anchor="middle" font-size="5" fill="#d4a72c" font-family="serif" transform="rotate(-30 88 36)">御用</text>'; },
    hat: function (o) { var e = edges(o), L = e.L, R = e.R; return topHair(o) + (o.sex === 2 ? '' : '<circle cx="50" cy="11" r="3.4" fill="' + HAIR + '"/>') + rc(L, 26, R - L, 4.4, NV) + ln('M' + L + ' 28.2 H' + R, '#fbfbf8', 1.2, ' stroke-dasharray="3 2"') + ph('M' + (R - 2) + ' 26 l6 -4 l1 5z', NV); } };
};
/* ===== 衣装に合わせた道具（手）とオーラ ===== */
GEAR.h_fan = function () { var s = '', cs = ['#f8f4ea', '#f2a7b8', '#d9607c', '#f8f4ea', '#a8d08d', '#f8f4ea', '#f2c230'];
  for (var i = 0; i < 13; i++) { var a = (-150 + i * 9) * Math.PI / 180; s += '<path d="M80 86 L' + (80 + 22 * Math.cos(a)).toFixed(1) + ' ' + (86 + 22 * Math.sin(a)).toFixed(1) + ' L' + (80 + 22 * Math.cos(a + .16)).toFixed(1) + ' ' + (86 + 22 * Math.sin(a + .16)).toFixed(1) + 'z" fill="' + cs[i % cs.length] + '" stroke="#c9a227" stroke-width=".4"/>'; }
  return s + '<circle cx="80" cy="86" r="1.6" fill="#c9a227"/><path d="M62 72 Q58 92 64 104 M64 70 Q62 90 70 102" stroke="#d62828" stroke-width="1.2" fill="none"/><path d="M60 74 Q56 94 60 106" stroke="#2e8b57" stroke-width="1.2" fill="none"/>'; };
GEAR.h_alphorn = function () { return '<path d="M80 80 Q84 96 94 108" stroke="#8a5a2b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M91 104 Q93 110 90 116 L100 116 Q100 108 96 104z" fill="#a06a35" stroke="#5a3b25" stroke-width=".8"/><path d="M82 88 l2 -1 M86 97 l2 -1.4 M90 104 l2 -1.6" stroke="#3a2a20" stroke-width="1.4"/><path d="M78 76 h4" stroke="#3a2a20" stroke-width="2"/>'; };
GEAR.h_saihai = function () { var s = ''; var tl = function (i) { return 'M88 58 q' + (-6 + i * 1.6) + ' 8 ' + (-8 + i * 2) + ' 18'; }; for (var i = 0; i < 9; i++) s += '<path d="' + tl(i) + '" stroke="#9aa4ac" stroke-width="3.2" fill="none" stroke-linecap="round"/>'; for (i = 0; i < 9; i++) s += '<path d="' + tl(i) + '" stroke="#fbfbf8" stroke-width="2" fill="none" stroke-linecap="round"/>';
  return '<path d="M78 90 L88 56" stroke="#3a2a20" stroke-width="2.4"/><path d="M78 90 L80 84" stroke="#c0201e" stroke-width="3"/>' + s + '<circle cx="88" cy="57" r="1.8" fill="#d4a72c"/>'; };
GEAR.h_bugle = function () { var g = gradFill(['#f2d16b', '#c99a12'], 1, 1); return g.def + '<path d="M78 82 H90 Q96 82 96 76 Q96 70 90 70 H82 Q76 70 76 76 Q76 80 80 80 H88" stroke="#c99a12" stroke-width="2.6" fill="none"/><path d="M88 82 L98 78 L98 90 z" fill="' + g.url + '" stroke="#8a6410" stroke-width=".7"/><path d="M76 76 h-4" stroke="#8a6410" stroke-width="2"/><path d="M84 84 q-2 8 -6 10" stroke="#c0201e" stroke-width="1.4" fill="none"/>'; };
GEAR.h_lamp = function () { return '<g>' + '<circle cx="84" cy="96" r="11" fill="#ffd76a" opacity=".22"/>' + pulseA(.4, 1.8) + '</g><path d="M78 84 Q84 78 90 84" stroke="#2a2f35" stroke-width="1.4" fill="none"/><rect x="78" y="86" width="12" height="16" rx="2" fill="#2a2f35"/><circle cx="81.5" cy="94" r="2.6" fill="#d62828"/><circle cx="86.5" cy="94" r="2.6" fill="#3fae6a"/><path d="M77 102 h14 M80 84 h8" stroke="#1a1d21" stroke-width="2"/><path d="M84 80 v-3" stroke="#2a2f35" stroke-width="1.6"/>'; };
GEAR.h_oilcan = function () { return '<path d="M78 100 L80 88 H90 L92 100z" fill="#7a7f84" stroke="#3a3f45" stroke-width=".8"/><path d="M85 88 L86 82 L97 70" stroke="#5a5f64" stroke-width="2" fill="none"/><path d="M80 92 h10" stroke="#c0201e" stroke-width="2"/><circle cx="97.5" cy="69.5" r="1" fill="#2a2420"/><g><ellipse cx="98" cy="73" rx=".9" ry="1.4" fill="#2a2420">' + anim('<animate attributeName="cy" values="71;80" dur="1.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="1.4s" repeatCount="indefinite"/>') + '</ellipse></g>'; };
GEAR.h_parasol = function () { var s = '<path d="M78 92 L86 34" stroke="#5a3b25" stroke-width="1.6"/><path d="M74 36 Q88 16 102 36 Q98 33 95 36 Q91 32 88 36 Q85 32 81 36 Q77 33 74 36z" fill="#f4c2d2" stroke="#c97a95" stroke-width=".8"/>';
  for (var x = 75; x <= 101; x += 3.25) s += '<circle cx="' + x + '" cy="36.4" r="1.3" fill="#fff" stroke="#e1b3c4" stroke-width=".4"/>';
  return s + '<path d="M88 22 L81 36 M88 22 L88 36 M88 22 L95 36" stroke="#c97a95" stroke-width=".7"/><circle cx="88" cy="21" r="1.2" fill="#5a3b25"/><path d="M78 92 q-3 2 -2 5" stroke="#5a3b25" stroke-width="1.6" fill="none"/>'; };
GEAR.h_placard = function () { return '<path d="M80 110 L82 52" stroke="#8a6a3c" stroke-width="2.4"/><rect x="69" y="30" width="30" height="24" fill="#fbfbf8" stroke="#6a3fa0" stroke-width="2" transform="rotate(4 84 42)"/><g transform="rotate(4 84 42)"><rect x="69" y="51" width="30" height="3" fill="#2e8b57"/><text x="84" y="37.5" text-anchor="middle" font-size="6" font-weight="700" fill="#6a3fa0" font-family="sans-serif">VOTES</text><text x="84" y="43.5" text-anchor="middle" font-size="5" font-weight="700" fill="#1c252c" font-family="sans-serif">FOR</text><text x="84" y="49.5" text-anchor="middle" font-size="6" font-weight="700" fill="#2e8b57" font-family="sans-serif">WOMEN</text></g>'; };
GEAR.h_rocket = function () { return '<path d="M82 92 L82 66 Q85 56 88 66 L88 92z" fill="#fbfbf8" stroke="#8a939a" stroke-width=".8"/><path d="M82 72 h6 M82 80 h6" stroke="#1a1a1a" stroke-width="1.6"/><path d="M82 86 L78 94 L82 92z M88 86 L92 94 L88 92z" fill="#c0201e"/><path d="M83 92 h4 l-1 2 h-2z" fill="#3a3f45"/><g>' + campFlame(85, 101, 2.4, -6, '#ff7a1a', '#ffd34a') + '</g>'; };
GEAR.h_komuz = function () { return '<path d="M80 86 Q74 96 80 104 Q86 108 92 102 Q96 94 88 86z" fill="#b8742f" stroke="#6b4421" stroke-width=".8"/><path d="M84 88 L94 58" stroke="#8a5a2b" stroke-width="2.6"/><path d="M93 60 l3 -4" stroke="#6b4421" stroke-width="2.6"/><path d="M83 102 L94 59 M85 102 L95 59 M87 102 L96 59" stroke="#efe6d2" stroke-width=".4"/><circle cx="85" cy="96" r="2" fill="#6b4421"/>'; };
// 銃弾を超えて：光る弾（曳光弾）が、左から右へくり返し通りぬける
GEAR.au_tracer = function () {
  var s = '<ellipse cx="50" cy="66" rx="44" ry="50" fill="#ffb347" opacity=".08"/>', ys = [26, 44, 58, 76, 92, 104], durs = [1.1, .8, 1.3, .9, 1.2, 1];
  ys.forEach(function (y, i) { var g = gradFill(['rgba(255,140,30,0)', 'rgba(255,140,30,.85)', '#fff6c8'], 1, 0), x0 = (i * 37) % 100 - 20;
    s += g.def + '<g><rect x="-30" y="' + (y - 1.1) + '" width="26" height="2.2" rx="1.1" fill="' + g.url + '"' + (MOTION ? '' : ' transform="translate(' + (x0 + 30) + ' 0)"') + '/><circle cx="-4" cy="' + y + '" r="1.6" fill="#fff6c8"' + (MOTION ? '' : ' transform="translate(' + (x0 + 30) + ' 0)"') + '/>' +
      anim('<animateTransform attributeName="transform" type="translate" values="0 0;140 0" dur="' + durs[i] + 's" begin="' + (i * .23).toFixed(2) + 's" repeatCount="indefinite"/>') + '</g>'; });
  return s + '<path d="M4 36 H20 M80 52 H96 M6 86 H18 M84 98 H98" stroke="#ffb347" stroke-width=".6" opacity=".5"/>';
};
GEAR.au_sakura = function () { var s = '';
  for (var i = 0; i < 10; i++) { var x = (i * 23) % 100, y = (i * 37) % 110, d = (5 + (i % 4)) + 's', petal = '<path d="M0 -3 Q2.6 -1 0 3 Q-2.6 -1 0 -3z" fill="' + (i % 3 ? '#f7c3d2' : '#f29ab4') + '"/>';
    s += '<g transform="translate(' + x + ' ' + y + ')"><g>' + petal + anim('<animateTransform attributeName="transform" type="translate" values="0 -20;-14 40;-24 120" dur="' + d + '" begin="-' + i * .6 + 's" repeatCount="indefinite"/>') + '</g></g>'; }
  return '<g opacity=".95">' + s + '</g>';
};
GEAR.au_orbit = function () {
  var ring = 'M6 72 A44 14 0 1 0 94 60 A44 14 0 1 0 6 72z';
  return '<ellipse cx="50" cy="66" rx="44" ry="50" fill="#1d2a5a" opacity=".12"/><path d="' + ring + '" stroke="#9fd3f0" stroke-width="1" fill="none" stroke-dasharray="2 2" opacity=".8"/>' +
    '<g>' + spark(14, 24, 2, '#fff6c8') + pulseA(0, 2) + '</g><g>' + spark(88, 34, 1.6, '#fff6c8') + pulseA(0, 2.4, .8) + '</g>' +
    '<g' + (MOTION ? '' : ' transform="translate(94 60)"') + '><rect x="-2" y="-1.6" width="4" height="3.2" fill="#d4a72c"/><rect x="-7" y="-1" width="4.2" height="2" fill="#2f6fb3"/><rect x="2.8" y="-1" width="4.2" height="2" fill="#2f6fb3"/>' + (MOTION ? '<animateMotion dur="6s" repeatCount="indefinite" path="' + ring + '"/>' : '') + '</g>';
};
GEAR.au_notes = function () { var s = '', cs = ['#6a3fa0', '#c0201e', '#2f6fb3', '#2e8b57', '#d4a72c'];
  for (var i = 0; i < 6; i++) { var x = i % 2 ? 84 + (i % 3) * 4 : 8 + (i % 3) * 4, c = cs[i % 5], note = '<path d="M0 0 v-7 l5 -1.6 v7" stroke="' + c + '" stroke-width="1.1" fill="none"/><ellipse cx="-1.2" cy="0" rx="1.8" ry="1.3" fill="' + c + '"/><ellipse cx="3.8" cy="-1.6" rx="1.8" ry="1.3" fill="' + c + '"/>';
    s += '<g transform="translate(' + x + ' 100)"><g>' + note + anim('<animateTransform attributeName="transform" type="translate" values="0 0;' + (i % 2 ? -4 : 4) + ' -40;0 -80" dur="' + (4 + i % 3) + 's" begin="-' + i * .9 + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" dur="' + (4 + i % 3) + 's" begin="-' + i * .9 + 's" repeatCount="indefinite"/>') + '</g></g>'; }
  return s;
};




/* ===== 勲章（実績で手に入る）。形・色・印は「実績」シートで決める ===== */
var ACH_ART = {};   // 実績ID → { shape, color, icon, rarity }（起動のときにサーバーから受けとる）
var RC = { 'コモン': 'C', 'レア': 'R', 'エピック': 'E', 'レジェンド': 'L' };
var METAL = { '銅': ['#a8612c', '#e8a66c', '#6e3b17'], '銀': ['#9aa4ac', '#f1f4f6', '#56616a'], '金': ['#c8961e', '#ffe58a', '#7d5a0c'], '白金': ['#86c6da', '#f4fcff', '#3f7f95'], '黒金': ['#262626', '#4a4a4a', '#e2b934'] };
var RIBBON = { 'コモン': ['#5f6b75', '#b7c0c7'], 'レア': ['#2163b0', '#8fc1f0'], 'エピック': ['#6a31c0', '#c7a6f5'], 'レジェンド': ['#b3261e', '#f5d76e'] };
function ptsD(list) { return 'M' + list.map(function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join(' L') + 'z'; }
function polarP(r, a) { a = (a - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; }
function shapeD(shape, r) {
  var p = [], i;
  if (shape === '星') { for (i = 0; i < 10; i++) p.push(polarP(i % 2 ? r * .52 : r * 1.12, i * 36)); return ptsD(p); }
  if (shape === '六角') { for (i = 0; i < 6; i++) p.push(polarP(r * 1.02, i * 60)); return ptsD(p); }
  if (shape === '十字') { for (i = 0; i < 4; i++) p.push(polarP(r * .3, i * 90 - 45), polarP(r * 1.08, i * 90 - 18), polarP(r * 1.08, i * 90 + 18)); return ptsD(p); }
  if (shape === '盾') return 'M0 ' + (-r) + ' L' + (r * .92) + ' ' + (-r * .62) + ' L' + (r * .82) + ' ' + (r * .25) + ' Q' + (r * .55) + ' ' + (r * .8) + ' 0 ' + (r * 1.08) + ' Q' + (-r * .55) + ' ' + (r * .8) + ' ' + (-r * .82) + ' ' + (r * .25) + ' L' + (-r * .92) + ' ' + (-r * .62) + 'z';
  return 'M0 ' + (-r) + ' A' + r + ' ' + r + ' 0 1 1 0 ' + r + ' A' + r + ' ' + r + ' 0 1 1 0 ' + (-r) + 'z';   // 丸（翼も中は丸）
}
// 勲章の印：-10〜10 の四角の中に描く
function medalIcon(icon, c, bg) {
  var F = function (d) { return '<path d="' + d + '" fill="' + c + '"/>'; }, S = function (d, w) { return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + (w || 2.2) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; };
  var star = function (r) { var p = []; for (var i = 0; i < 10; i++) p.push(polarP(i % 2 ? r * .45 : r, i * 36)); return ptsD(p); };
  switch (icon) {
    case '山': return F('M-10 6 L-3 -5 L1 1 L4 -7 L10 6z');
    case '羽': return F('M-7 8 Q-4 -4 8 -9 Q4 3 -7 8z') + '<path d="M-7 8 L2 -2" stroke="' + bg + '" stroke-width="1.2"/>';
    case '星': return F(star(9));
    case '炎': return F('M0 -9 Q8 -1 6 5 Q4 9.5 0 9.5 Q-4 9.5 -6 5 Q-7 0 -2 -4 Q-1 -1 1 0 Q2 -5 0 -9z');
    case '雪': return S('M0 -9 V9 M-7.8 -4.5 L7.8 4.5 M-7.8 4.5 L7.8 -4.5');
    case '旗': return S('M-6 9 V-9', 2) + F('M-5 -9 L8 -5 L-5 -1z');
    case '目': return F('M-10 0 Q0 -9 10 0 Q0 9 -10 0z') + '<circle r="3.6" fill="' + bg + '"/><circle r="1.6" fill="' + c + '"/>';
    case '鍵': return '<circle cx="-3.5" cy="-3.5" r="4.2" fill="none" stroke="' + c + '" stroke-width="2.6"/>' + S('M-0.5 -0.5 L8 8 M5 5 L7.5 2.5 M8 8 L10 6', 2.4);
    case '灯': return F('M-2.5 -9 H2.5 V-7 H-2.5z M-5 -6 H5 L6 6 H-6z M-3 7 H3 V9 H-3z') + '<path d="M-2.5 -3 H2.5 L3 3 H-3z" fill="' + bg + '"/>';
    case '道': return '<ellipse cx="-3.5" cy="3" rx="2.8" ry="4.6" fill="' + c + '" transform="rotate(-12 -3.5 3)"/><ellipse cx="3.5" cy="-3.5" rx="2.8" ry="4.6" fill="' + c + '" transform="rotate(12 3.5 -3.5)"/>';
    case '本': return F('M-10 -6 Q-5 -8.5 0 -5.5 Q5 -8.5 10 -6 V7 Q5 5 0 7.5 Q-5 5 -10 7z') + '<path d="M0 -5.5 V7.5" stroke="' + bg + '" stroke-width="1.3"/>';
    case '稲妻': return F('M2.5 -10 L-6.5 1.5 L-1 1.5 L-3 10 L6.5 -2 L1 -2z');
    case '日': return '<circle r="4.6" fill="' + c + '"/>' + S('M0 -9.5 V-7 M0 7 V9.5 M-9.5 0 H-7 M7 0 H9.5 M-6.7 -6.7 L-5 -5 M6.7 -6.7 L5 -5 M-6.7 6.7 L-5 5 M6.7 6.7 L5 5', 2);
    case '宝': return F('M-8.5 -2 L-4.5 -7.5 H4.5 L8.5 -2 L0 9.5z') + '<path d="M-8.5 -2 H8.5 M-3 -7.5 L-2 -2 L0 9.5 L2 -2 L3 -7.5" stroke="' + bg + '" stroke-width="1" fill="none"/>';
    case '冠': return F('M-9.5 6.5 L-9.5 -5 L-4.5 0 L0 -8.5 L4.5 0 L9.5 -5 L9.5 6.5z') + '<circle cy="-8.5" r="1.6" fill="' + c + '"/><path d="M-9.5 4 H9.5" stroke="' + bg + '" stroke-width="1.2"/>';
  }
  return F(star(8));
}
function medalInner(id, r) {
  var a = ACH_ART[id] || {}, rb = RIBBON[a.rarity] || RIBBON['コモン'], m = METAL[a.color], def = '';
  if (!m) { var gr = gradFill(['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#9b5de5'], 1, 1); def = gr.def; m = [gr.url, '#ffffff', '#3a3a3a']; }
  var d = shapeD(a.shape, r), s = def;
  if (a.rarity === 'レジェンド') s += '<g><circle r="' + (r * 1.55) + '" fill="#ffe27a" opacity=".35"/>' + pulseA(.4, 2.2) + '</g>';
  s += '<path d="M' + (-r * .62) + ' ' + (-r * 2) + ' H' + (r * .62) + ' L' + (r * .3) + ' ' + (-r * .6) + ' H' + (-r * .3) + 'z" fill="' + rb[0] + '"/><path d="M' + (-r * .15) + ' ' + (-r * 2) + ' H' + (r * .15) + ' L' + (r * .07) + ' ' + (-r * .6) + ' H' + (-r * .07) + 'z" fill="' + rb[1] + '"/>';
  if (a.shape === '翼') {
    var w = 'M' + (-r * .55) + ' ' + (-r * .1) + ' Q' + (-r * 1.4) + ' ' + (-r * 1.25) + ' ' + (-r * 2.15) + ' ' + (-r * .75) + ' Q' + (-r * 1.7) + ' ' + (-r * .45) + ' ' + (-r * 1.95) + ' ' + (-r * .05) + ' Q' + (-r * 1.5) + ' ' + (r * .05) + ' ' + (-r * 1.65) + ' ' + (r * .45) + ' Q' + (-r * 1.1) + ' ' + (r * .55) + ' ' + (-r * .55) + ' ' + (r * .45) + 'z';
    s += '<path d="' + w + '" fill="' + m[1] + '" stroke="' + m[2] + '" stroke-width="' + (r * .07) + '"/><path d="' + w + '" fill="' + m[1] + '" stroke="' + m[2] + '" stroke-width="' + (r * .07) + '" transform="scale(-1 1)"/>';
  }
  s += '<path d="' + d + '" fill="' + m[2] + '"/><path d="' + d + '" fill="' + m[0] + '" transform="scale(.84)"/>' +
    '<ellipse cx="' + (-r * .3) + '" cy="' + (-r * .4) + '" rx="' + (r * .34) + '" ry="' + (r * .17) + '" fill="#fff" opacity=".35" transform="rotate(-30 ' + (-r * .3) + ' ' + (-r * .4) + ')"/>' +
    '<g transform="scale(' + (r * .05).toFixed(3) + ')">' + medalIcon(a.icon, a.color === '黒金' ? '#e2b934' : m[2], m[0]) + '</g>';
  return s;
}
function medalSVG(id, size) { return '<svg viewBox="-24 -22 48 40" width="' + size + '" height="' + Math.round(size * 40 / 48) + '" aria-hidden="true">' + medalInner(id, 10) + '</svg>'; }
function climberLayers(o) {
  o = o && 'wear' in o ? o : { wear: 4, pack: 0, hat: 0, skin: 0, face: 0 };
  HAIR = HAIRC[o.hc == null ? 1 : o.hc] || HAIRC[1];   // 髪の色（この姿を描くあいだ使う）
  var eq = o.eq || {}, wr = WEAR[o.wear] || WEAR[4], pk = PACK[o.pack] || PACK[0], sk = SKIN[o.skin] || SKIN[0];
  var fit = OUTFIT[eq.body] ? OUTFIT[eq.body]({ wr: wr, sex: o.sex || 0, sk: sk }) : null, jc = fit ? fit.base : wr;   // 登山用品店の服を着ていれば、上着はその服の形・色・柄になる（帽子は、えらんだ上着の色のまま）
  var bodyD = fit && fit.body || JACKET_D, legsD = fit && fit.legsD || LEGS_D;
  var g = function (slot) { var f = GEAR[eq[slot]]; return f ? f(o) : ''; };
  var E = function (x, y, r, d) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff"/><circle cx="' + (x + (d || 0)) + '" cy="' + (y + 1) + '" r="' + (r * .44) + '" fill="' + INK + '"/>'; };
  var L = function (d, w) { return '<path d="' + d + '" stroke="' + INK + '" stroke-width="' + (w || 2.2) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; };
  var face = [
    E(42, 39, 5, 1) + E(58, 39, 5, -1) + L('M44 50 q6 5 12 0'),                                                     // にっこり
    E(42, 40, 4.5, 1) + E(58, 40, 4.5, -1) + L('M36 33 l10 3 M64 33 l-10 3', 2.6) + L('M45 51 h10', 2.4),           // きりっ
    E(42, 38, 6, 0) + E(58, 38, 6, 0) + '<ellipse cx="50" cy="51" rx="3.2" ry="4" fill="' + INK + '"/>',            // びっくり
    L('M37 40 q5 3 10 0 M53 40 q5 3 10 0') + L('M47 51 q3 -2 6 0') + '<text x="66" y="28" font-size="9" fill="' + INK + '" font-weight="700">z</text>', // ねむそう
    E(42, 39, 5, 1) + L('M53 40 q5 -5 10 0') + L('M43 49 q7 7 14 0'),                                                // ウインク
    E(42, 39, 4.8, 1) + E(58, 39, 4.8, 1) + L('M44 51 q8 2 12 -3'),                                                  // にやり
    E(42, 41, 4.5, 1) + E(58, 41, 4.5, -1) + L('M36 32 l11 5 M64 32 l-11 5', 2.8) + L('M44 53 q6 -5 12 0'),         // おこり
    E(42, 39, 5, 0) + E(58, 39, 5, 0) + '<path d="M38 45 q-2 5 0 7 q2 -2 0 -7z" fill="#6ab0e0"/>' + L('M44 52 q2 -2 4 0 q2 2 4 0 q2 -2 4 0'), // なきそう
    L('M37 40 q5 -6 10 0 M53 40 q5 -6 10 0') + '<path d="M42 47 h16 q0 9 -8 9 q-8 0 -8 -9z" fill="' + INK + '"/><path d="M45 52 q5 3 10 0 q-1 3 -5 3 q-4 0 -5 -3z" fill="#e66a6a"/>', // 大わらい
    '<circle cx="42" cy="40" r="2" fill="' + INK + '"/><circle cx="58" cy="40" r="2" fill="' + INK + '"/>' + L('M45 50 q2 2 4 0 q2 -2 4 0') + L('M32 45 l3 -2 M35 46 l3 -2 M62 45 l3 -2 M65 46 l3 -2', 1.4), // てれ
    '<circle cx="42" cy="40" r="5" fill="#fff"/><circle cx="58" cy="40" r="5" fill="#fff"/><circle cx="43" cy="41.5" r="2.2" fill="' + INK + '"/><circle cx="59" cy="41.5" r="2.2" fill="' + INK + '"/>' + L('M36.5 38 h11 M52.5 38 h11', 2.6) + L('M46 51 h8', 2)  // クール
  ][o.face] || '';
  // 髪型（だれでもどれでもえらべる）。まつげは「まつげ」でえらぶ。性別は、民族衣装などの形と、はじめの髪型にだけ使う
  var sex = o.sex || 0, hs = hairStyle(hairOf(o), sk, bangOf(o)), hairBack = hs.back || '', hairFront = hs.front || '', hairUnder = hs.under || ''; FH_NOW = false;
  var lash = lashOf(o) && !(o.face === 3 || o.face === 8 || o.face === 9) ? L('M36 35 l-2 -2 M64 35 l2 -2', 1.6) : '';
  if (sex === 2) {
    // 民族衣装・歴史の衣装では、衣装に合わせた髪形で描く（女子の形のとき）
    var fhs = fit && FHAIR[FHAIR_OF[eq.body]];
    if (fhs) { var fh = fhs(o); FH_NOW = true; hairBack = fh.back || ''; hairFront = fh.front || ''; hairUnder = ''; }
  }
  if (sex !== 2 && fit && MFRINGE_OF[eq.body]) hairFront = maleFringe() + hairFront;   // 髪を描いてから、その上にかぶり物をのせる
  // 帽子をかぶらないときは、頭の上の髪も描く
  if (!FH_NOW && !(fit && fit.hat) && (o.hat === 3 || HIDE_HAT[eq.head])) hairFront += hs.top || '';
  hairFront += lash;
  // かぶり物：髪（女子）や顔の外側の線にふちを合わせる。帽子は左のふちを線にそろえ、ヘルメットとニット帽は数ピクセル外に出す
  var ed = edges(o), xl = ed.L, xr = ed.R;
  var hat = HIDE_HAT[eq.head] ? '' : fit && fit.hat ? fit.hat(o) : [
    '<path d="M' + xl + ' 35 Q' + xl + ' 10 50 10 Q' + (xr + 1) + ' 10 ' + (xr + 2) + ' 35z" fill="' + wr + '"/><path d="M' + (xr - 22) + ' 32 Q' + xr + ' 30 ' + (xr + 10) + ' 35 Q' + (xr - 4) + ' 38 ' + (xr - 22) + ' 35z" fill="' + wr + '" stroke="rgba(0,0,0,.25)" stroke-width="1"/><path d="M' + xl + ' 35 h' + (xr - xl + 2) + '" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/><circle cx="50" cy="10" r="2.5" fill="rgba(0,0,0,.25)"/>',
    '<path d="M' + (xl - 1) + ' 35 Q' + (xl - 1) + ' 7 50 7 Q' + (xr + 1) + ' 7 ' + (xr + 1) + ' 35z" fill="' + pk + '"/><rect x="' + (xl - 3) + '" y="28" width="' + (xr - xl + 6) + '" height="10" rx="4" fill="' + wr + '"/><circle cx="50" cy="5" r="6" fill="' + wr + '"/>',
    climbHelmet(xl - 3, xr + 3, wr, false)][o.hat] || '';
  var sleeve = fit ? fit.sleeve || fit.base : wr;
  return { o: o, eq: eq, fit: fit, wr: wr, pk: pk, sk: sk, jc: jc, bodyD: bodyD, legsD: legsD, sleeve: sleeve, ed: ed, g: g,
    aura: g('aura'), shadow: '<ellipse cx="50" cy="117" rx="30" ry="3.5" fill="rgba(0,0,0,.14)"/>', back: g('back'),
    pack: '<rect x="22" y="58" width="56" height="34" rx="8" fill="' + pk + '"/>',
    hairUnder: hairUnder,
    legs: '<path d="' + legsD + '" fill="' + (fit && fit.pants || PANTS[o.pants || 0] || PANTS[0]) + '"/>' + (fit && fit.legs ? clipTo(legsD, fit.legs()) : ''),
    boots: '<rect x="33" y="110" width="17" height="7" rx="3" fill="' + (fit && fit.boots || '#5a3b25') + '"/><rect x="50" y="110" width="17" height="7" rx="3" fill="' + (fit && fit.boots || '#5a3b25') + '"/>' + (fit && fit.shoes ? fit.shoes() : ''),
    body: '<path d="' + bodyD + '" fill="' + jc + '"/>' + (fit && fit.jacket ? clipTo(bodyD, fit.jacket()) : ''),
    zip: fit && fit.noZip ? '' : '<path d="M50 61 v38" stroke="rgba(0,0,0,.22)" stroke-width="1.5"/>',
    gbody: g('body'),
    armR: '<circle cx="25" cy="84" r="6.5" fill="' + sleeve + '"/>', armL: '<circle cx="75" cy="84" r="6.5" fill="' + sleeve + '"/>',
    over: fit && fit.over ? fit.over(o) : '',
    hairBack: hairBack, hood: fit && fit.hood ? fit.hood(o) : '',
    head: '<circle cx="50" cy="38" r="23" fill="' + sk + '"/><circle cx="37" cy="47" r="3.5" fill="#f19c8b" opacity="' + (o.face === 9 ? '.9' : '.55') + '"/><circle cx="63" cy="47" r="3.5" fill="#f19c8b" opacity="' + (o.face === 9 ? '.9' : '.55') + '"/>',
    hairFront: hairFront, hat: hat, face: face + (g('face') ? (o.frk === 1 ? faceExtra({ frk: 1 }) : '') : faceExtra(o)), front: fit && fit.front ? fit.front(o) : '',
    gface: g('face'), ghead: g('head'), gneck: g('neck'), gchest: g('chest'),
    medal: o.medal && ACH_ART[o.medal] ? '<g transform="translate(41 79) scale(.4)">' + medalInner(o.medal, 11) + '</g>' : '',
    ghand: g('hand'), gfeet: g('feet'), gpet: g('pet') };
}
function climberInner(o) {
  var y = climberLayers(o);
  return y.aura + y.shadow + y.back + y.pack + y.hairUnder + y.legs + y.boots + y.body + y.zip + y.gbody + y.armR + y.armL + y.over +
    y.hairBack + y.hood + y.head + y.hairFront + y.hat + y.face + y.front + y.gface + y.ghead + y.gneck + y.gchest + y.medal + y.ghand + y.gfeet + y.gpet;
}
/* ===== 山登りゲームの部品つきの姿（avatarRig） =====
   正面（front）と背面（back）を、頭・胴・左右の腕・左右の脚に分けて返す。どの部品も 100×120 の座標で、全部重ねるとそのままの姿になる。
   armL・legL は本人の左（正面では画面の右、背面では画面の左）。重ねる順は legL→legR→body→armL→armR→head。
   背面は、正面の絵を左右反転して作り、顔・胸の品・顔の前のえりは描かない。頭（髪・帽子）とザックは、背面用に描く。 */
var RIG_PIVOT = { head: [50, 58], armL: [69, 69], armR: [31, 69], legL: [57.5, 98], legR: [42.5, 98] };
var RIG_PIVOT_BACK = { head: [50, 58], armL: [31, 69], armR: [69, 69], legL: [42.5, 98], legR: [57.5, 98] };
function rigM(x) { return x ? '<g transform="matrix(-1 0 0 1 100 0)">' + x + '</g>' : ''; }
function rigClip(d, inner, evenodd) { if (!inner) return ''; var id = uidSvg(); return '<clipPath id="' + id + '"><path d="' + d + '"' + (evenodd ? ' clip-rule="evenodd"' : '') + '/></clipPath><g clip-path="url(#' + id + ')">' + inner + '</g>'; }
var RIG_HALF = { L: 'M-200 -100 H50 V250 H-200z', R: 'M50 -100 H300 V250 H50z' };
function rigCircle(cx, cy, r) { return 'M' + (cx - r) + ' ' + cy + ' a' + r + ' ' + r + ' 0 1 0 ' + (2 * r) + ' 0 a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0z'; }
// 腕の範囲（肩から手まで）。上着の上に重ねる品（ポンチョ・そで口など）は、この範囲の分だけ腕の部品に入れ、残りは胴に入れる
function rigArmZone(cx, sx) { return 'M' + sx + ' 69 L' + cx + ' 84'; }
function rigMask(inner, show, hide) {
  if (!inner) return ''; var id = uidSvg();
  var z = function (d, c) { return '<path d="' + d + '" stroke="' + c + '" stroke-width="17" stroke-linecap="round" fill="none"/>'; };
  return '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-200" y="-100" width="500" height="350"><rect x="-200" y="-100" width="500" height="350" fill="' + (show ? 'black' : 'white') + '"/>' +
    (show || []).map(function (d) { return z(d, 'white'); }).join('') + (hide || []).map(function (d) { return z(d, 'black'); }).join('') + '</mask><g mask="url(#' + id + ')">' + inner + '</g>';
}
var RIG_ZL = rigArmZone(25, 31), RIG_ZR = rigArmZone(75, 69);
// 腕：肩から手までのそで（回しても胴とのすきまが出ないよう、肩の側を胴に少し重ねる）
function rigArm(cx, sx, sleeve) { return '<path d="M' + sx + ' 69 L' + cx + ' 84" stroke="' + sleeve + '" stroke-width="8" stroke-linecap="round"/><circle cx="' + cx + '" cy="84" r="6.5" fill="' + sleeve + '"/>'; }
// 背面のザック：色ごとに形を描き分ける（0 黒＝テクニカル、1 茶＝帆布とかわ、2 深緑＝ロールトップ、3 えんじ＝遠征用）
function packBack(n, pk) {
  var dk = shade(pk, -.35), lt = shade(pk, .22), st = '#1c252c', bk = '#c9a227';
  var straps = '<path d="M36 61 Q33 56 29 60 M64 61 Q67 56 71 60" stroke="' + dk + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
  if (n === 1) return straps + '<rect x="30" y="61" width="40" height="36" rx="9" fill="' + pk + '"/><rect x="26" y="74" width="7" height="18" rx="3" fill="' + dk + '"/><rect x="67" y="74" width="7" height="18" rx="3" fill="' + dk + '"/>' +
    '<path d="M31 64 Q50 56 69 64 L69 78 Q50 84 31 78z" fill="' + dk + '"/><rect x="39" y="70" width="4" height="22" fill="#4a2f1c"/><rect x="57" y="70" width="4" height="22" fill="#4a2f1c"/><rect x="38" y="82" width="6" height="4" fill="none" stroke="' + bk + '" stroke-width="1.2"/><rect x="56" y="82" width="6" height="4" fill="none" stroke="' + bk + '" stroke-width="1.2"/>';
  if (n === 2) return straps + '<rect x="31" y="62" width="38" height="35" rx="7" fill="' + pk + '"/><rect x="32" y="55" width="36" height="9" rx="3" fill="' + dk + '"/><path d="M33 58 h34 M33 61 h34" stroke="' + lt + '" stroke-width="1"/>' +
    '<rect x="37" y="72" width="26" height="20" rx="4" fill="' + lt + '" opacity=".55"/><path d="M37 76 h26 M37 80 h26 M37 84 h26 M37 88 h26 M41 72 v20 M46 72 v20 M51 72 v20 M56 72 v20 M61 72 v20" stroke="' + dk + '" stroke-width=".6" opacity=".7"/>' +
    '<rect x="66" y="74" width="7" height="14" rx="3" fill="#6fa8c9"/><rect x="66.5" y="72" width="6" height="3" rx="1" fill="#2b3e66"/>';
  if (n === 3) return straps + '<rect x="30" y="54" width="40" height="44" rx="8" fill="' + pk + '"/><rect x="31" y="51" width="38" height="11" rx="5" fill="' + dk + '"/>' +
    '<path d="M50 64 V92" stroke="' + dk + '" stroke-width="3"/><path d="M47.5 68 h5 M47.5 73 h5 M47.5 78 h5 M47.5 83 h5 M47.5 88 h5" stroke="' + lt + '" stroke-width="1.2"/>' +
    '<path d="M31 70 h38 M31 82 h38" stroke="' + st + '" stroke-width="1.6"/><rect x="28" y="95" width="44" height="8" rx="4" fill="#d9c9a0"/><path d="M34 95 v8 M66 95 v8" stroke="#8a7650" stroke-width="1.4"/>';
  return straps + '<rect x="31" y="61" width="38" height="36" rx="8" fill="' + pk + '"/><rect x="32" y="58" width="36" height="10" rx="5" fill="' + dk + '"/>' +
    '<path d="M36 75 Q50 72 64 75 L63 92 Q50 95 37 92z" fill="' + lt + '" opacity=".35"/><path d="M38 76 Q50 73 62 76" stroke="' + st + '" stroke-width="1" fill="none"/>' +
    '<path d="M31 72 l5 2 M69 72 l-5 2 M31 84 l5 2 M69 84 l-5 2" stroke="' + st + '" stroke-width="1.4"/><path d="M45 97 q0 4 2 4 M55 97 q0 4 -2 4" stroke="' + st + '" stroke-width="1.4" fill="none"/>';
}
// 背面の頭：顔は見えず、後ろ髪・えり足・帽子のうしろ側を描く
function rigBackHead(y) {
  var o = y.o, eq = y.eq, fit = y.fit, sex = o.sex || 0, xl = y.ed.L, xr = y.ed.R, s = '';
  HAIR = HAIRC[o.hc == null ? 1 : o.hc] || HAIRC[1];
  var bk = HSTY_BK[hairOf(o)], nape = bk === 'short' || bk === 'buzz' || bk === 'pony' || bk === 'bun';
  if (FH_NOW) s += rigM(y.hairBack) + '<circle cx="50" cy="38" r="23" fill="' + HAIR + '"/><path d="M30 50 Q50 66 70 50 L72 60 Q50 70 28 60z" fill="' + HAIR + '"/>';
  else s += (bk === 'shoulder' || bk === 'bob' || bk === 'long' ? rigM(y.hairBack) : '') + hairBackView(bk, y.sk);
  if (!HIDE_HAT[eq.head]) {
    if (fit && fit.hat) s += rigM(fit.hat(o));
    else if (o.hat === 0) s += '<path d="M' + xl + ' 35 Q' + xl + ' 10 50 10 Q' + xr + ' 10 ' + xr + ' 35z" fill="' + y.wr + '"/><path d="M44 35 Q50 27 56 35z" fill="' + (nape && !FH_NOW ? y.sk : HAIR) + '"/><path d="M44 33 h12" stroke="rgba(0,0,0,.35)" stroke-width="1.6"/><path d="M' + xl + ' 35 h' + (xr - xl) + '" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/><circle cx="50" cy="10" r="2.5" fill="rgba(0,0,0,.25)"/>';
    else s += rigM(y.hat);
  }
  // 顔につける品は、うしろからはバンドだけが見える
  if (eq.face === 'goggle' || eq.face === 'y3_mask') s += '<path d="M' + (xl - 1) + ' 40 Q50 47 ' + (xr + 1) + ' 40" stroke="' + (eq.face === 'goggle' ? '#20262c' : '#6b7480') + '" stroke-width="' + (eq.face === 'goggle' ? 3.2 : 1.8) + '" fill="none"/>';
  return s + rigM(y.ghead) + rigM(y.gneck);
}
// 上着の上に重ねる品（over）を、腕だけにつくもの（そで口など）と、胴にかかるもの（ポンチョ・ひもなど）に分ける
var RIG_BOX = { R: [14, 60, 38, 93], L: [62, 60, 86, 93] };   // 正面の画面の左（本人の右）・右の腕のあたり
function rigSplitOver(over) {
  var out = { body: over, L: '', R: '' };
  if (!over || !document.body) return out;
  try {
    var sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sv.setAttribute('viewBox', '0 0 100 120'); sv.setAttribute('width', '100'); sv.setAttribute('height', '120');
    sv.style.cssText = 'position:fixed;left:-500px;top:0;visibility:hidden';
    sv.innerHTML = over; document.body.appendChild(sv);
    var r0 = sv.getBoundingClientRect(), body = '', L = '', R = '';
    Array.prototype.forEach.call(sv.children, function (el) {
      var html = el.outerHTML, b = el.getBoundingClientRect(), x1 = b.left - r0.left, y1 = b.top - r0.top, x2 = x1 + b.width, y2 = y1 + b.height;
      var inBox = function (k) { var q = RIG_BOX[k]; return b.width > 0 && x1 >= q[0] && x2 <= q[2] && y1 >= q[1] && y2 <= q[3]; };
      if (/^(defs|clipPath|mask|linearGradient|radialGradient)$/i.test(el.tagName)) body += html;
      else if (inBox('R')) R += html; else if (inBox('L')) L += html; else body += html;
    });
    sv.remove();
    return { body: body, L: L, R: R };
  } catch (e) { return out; }
}
function climberRig(o) {
  var y = climberLayers(o), sl = y.sleeve, ov = rigSplitOver(y.over);
  var legsAll = y.legs + y.boots + y.gfeet;
  var front = {
    legL: rigClip(RIG_HALF.R, legsAll), legR: rigClip(RIG_HALF.L, legsAll),
    body: y.aura + y.shadow + y.back + y.pack + y.hairUnder + y.body + y.zip + y.gbody + ov.body + y.gchest + y.medal + y.gpet,
    armL: rigArm(75, 69, sl) + rigMask(ov.body, [RIG_ZR]) + ov.L + rigClip(RIG_HALF.R, y.ghand),
    armR: rigArm(25, 31, sl) + rigMask(ov.body, [RIG_ZL]) + ov.R + rigClip(RIG_HALF.L, y.ghand),
    head: y.hairBack + y.hood + y.head + y.hairFront + y.hat + y.face + y.front + y.gface + y.ghead + y.gneck
  };
  var mLegs = rigM(legsAll), mHand = rigM(y.ghand);
  var back = {
    legL: rigClip(RIG_HALF.L, mLegs), legR: rigClip(RIG_HALF.R, mLegs),
    body: rigM(y.aura) + y.shadow + rigM(y.body + y.gbody) + rigM(ov.body) + rigM(y.hood) + packBack(o && o.pack || 0, y.pk) + rigM(y.back) + rigM(y.gpet),
    armL: rigArm(25, 31, sl) + rigMask(rigM(ov.body), [RIG_ZL]) + rigM(ov.L) + rigClip(RIG_HALF.L, mHand),
    armR: rigArm(75, 69, sl) + rigMask(rigM(ov.body), [RIG_ZR]) + rigM(ov.R) + rigClip(RIG_HALF.R, mHand),
    head: rigBackHead(y)
  };
  var wrap = function (p) { var o2 = {}; ['head', 'body', 'armL', 'armR', 'legL', 'legR'].forEach(function (k) { o2[k] = '<g>' + p[k] + '</g>'; }); return o2; };
  return { v: 1, front: wrap(front), back: wrap(back), pivot: RIG_PIVOT, pivotBack: RIG_PIVOT_BACK, order: ['legL', 'legR', 'body', 'armL', 'armR', 'head'] };
}
function climberSVG(o, size) { return '<svg viewBox="0 0 100 120" width="' + size + '" height="' + (size * 1.2) + '" role="img" aria-label="登山者">' + climberInner(o) + '</svg>'; }
/* ---------- ここまで：ソーシャルトレイルの index.html と同じ部分 ---------- */

// 姿のデータの項目と、えらべる数（ソーシャルトレイルのサーバーと同じきまり）
var KEYS = { wear: WEAR.length, pack: PACK.length, hat: HAT_N.length, skin: SKIN.length, face: FACE_N.length, sex: SEX_N.length };
var OPT = { hair: HSTY_N.length, hc: HAIRC.length, gls: GLS_N.length, frk: FRK_N.length, lash: LASH_N.length, pants: PANTS.length, bang: BANG_N.length };
var SLOTS = ['head', 'face', 'neck', 'body', 'chest', 'hand', 'back', 'feet', 'pet', 'aura'];

// どんなデータが来ても、描ける形に直す（範囲の外の値は0にする。装備は、絵のある品だけ残す）
function normalize(o) {
  o = o || {}; var a = {};
  Object.keys(KEYS).forEach(function (k) { var n = Math.floor(Number(o[k])); a[k] = isFinite(n) && n >= 0 && n < KEYS[k] ? n : 0; });
  Object.keys(OPT).forEach(function (k) { if (o[k] == null || o[k] === '') return; var n = Math.floor(Number(o[k])); if (isFinite(n) && n >= 0 && n < OPT[k]) a[k] = n; });
  if (o.eq && typeof o.eq === 'object') { a.eq = {}; SLOTS.forEach(function (s) { var id = o.eq[s]; if (id && GEAR[id] || id && OUTFIT[id]) a.eq[s] = String(id); }); }
  if (o.ps != null) a.ps = o.ps;
  return a;
}
// 部品（リグ）を1枚のSVGにする。side：'front' か 'back'。pose：{ head: 角度, armL:…, legR:… }（度）
function rigSVG(o, size, side, pose) {
  var r = climberRig(normalize(o)), P = r[side || 'front'], pv = side === 'back' ? r.pivotBack : r.pivot; pose = pose || {};
  var g = r.order.map(function (k) { var a = Number(pose[k]) || 0, c = pv[k]; return a && c ? '<g transform="rotate(' + a + ' ' + c[0] + ' ' + c[1] + ')">' + P[k] + '</g>' : P[k]; }).join('');
  return '<svg viewBox="0 0 100 120" width="' + size + '" height="' + (size * 1.2) + '" role="img" aria-label="登山者">' + g + '</svg>';
}

/* ---------- キャラメイクの画面（ソーシャルトレイルの「姿を変える」と同じ） ---------- */
var CSS = '.tav-modal{position:fixed;inset:0;background:rgba(20,26,30,.55);display:flex;align-items:center;justify-content:center;z-index:9999;font-family:"BIZ UDPGothic",sans-serif;color:#1c252c}' +
  '.tav-card{background:#fff;border-radius:12px;padding:16px;max-width:880px;width:calc(100% - 24px);max-height:calc(100% - 24px);overflow:auto;box-shadow:0 8px 30px rgba(0,0,0,.3)}' +
  '.tav-card h2{margin:0 0 4px;font-size:20px}.tav-muted{color:#5f6b75}.tav-pick{display:grid;grid-template-columns:220px 1fr;gap:14px;align-items:start}' +
  '@media (max-width:640px){.tav-pick{grid-template-columns:1fr}}' +
  '.tav-opt{margin:0 0 8px}.tav-lb{font-weight:700;font-size:13px;margin:0 0 3px}.tav-ch{display:flex;flex-wrap:wrap;gap:4px}' +
  '.tav-ch button{font:inherit;font-size:13px;border:1.5px solid #c5ccd2;background:#fff;border-radius:8px;padding:4px 8px;cursor:pointer;display:inline-flex;align-items:center;gap:4px}' +
  '.tav-ch button[aria-pressed="true"]{border-color:#1c252c;background:#eef3f7;font-weight:700;box-shadow:inset 0 0 0 1px #1c252c}' +
  '.tav-ch.faces button{flex-direction:column;padding:3px 4px;font-size:11px;min-width:52px}.tav-sw{display:inline-block;width:14px;height:14px;border-radius:50%;border:1px solid rgba(0,0,0,.25)}' +
  '.tav-btn{font:inherit;font-weight:700;border-radius:8px;padding:8px 16px;cursor:pointer;border:2px solid #1c252c;background:#fff}.tav-btn.ok{background:#c0392b;border-color:#c0392b;color:#fff}' +
  '.tav-ch button:focus-visible,.tav-btn:focus-visible{outline:3px solid #2f6f99;outline-offset:2px}';
function injectCss() { if (document.getElementById('tav-css')) return; var s = document.createElement('style'); s.id = 'tav-css'; s.textContent = CSS; document.head.appendChild(s); }
// opt：{ title, lead, okText, cancel(false で「やめる」を出さない), onSave(姿), onCancel(), items: false で「性別（民族衣装などの形）」を出さない }
function openEditor(cur, opt) {
  opt = opt || {}; injectCss();
  var o = normalize(cur && 'wear' in cur ? cur : { wear: Math.floor(Math.random() * 8) });
  o.hair = hairOf(o); o.lash = lashOf(o); if (o.hc == null) o.hc = 1; if (o.gls == null) o.gls = 0; if (o.frk == null) o.frk = 0; if (o.pants == null) o.pants = 0;
  var m = document.createElement('div'); m.className = 'tav-modal'; document.body.appendChild(m);
  function row(lb, key, names, swatch, order) {
    return '<div class="tav-opt"><div class="tav-lb">' + lb + '</div><div class="tav-ch">' + (order || names.map(function (n, i) { return i; })).map(function (i) {
      return '<button type="button" data-k="' + key + '" data-v="' + i + '" aria-pressed="' + (o[key] === i) + '">' + (swatch ? '<span class="tav-sw" style="background:' + swatch[i] + '"></span> ' : '') + esc(names[i]) + '</button>'; }).join('') + '</div></div>';
  }
  function pics(lb, key, names, vb, mod, pressed) {
    return '<div class="tav-opt"><div class="tav-lb">' + lb + '</div><div class="tav-ch faces">' + names.map(function (n, i) {
      var f = JSON.parse(JSON.stringify(o)); mod(f, i); f.eq = {};
      return '<button type="button" data-k="' + key + '" data-v="' + i + '" aria-pressed="' + pressed(i) + '" title="' + esc(n) + '"><svg viewBox="' + vb + '" width="38" height="38" aria-hidden="true">' + climberInner(f) + '</svg><span>' + esc(n) + '</span></button>'; }).join('') + '</div></div>';
  }
  function draw() {
    var b = (o.eq || {}).body;
    m.innerHTML = '<div class="tav-card" role="dialog" aria-modal="true" aria-label="' + esc(opt.title || '姿を変える') + '"><h2>' + esc(opt.title || '姿を変える') + '</h2>' +
      '<p class="tav-muted" style="margin:0 0 10px">' + esc(opt.lead || '自分の登山者の姿をえらびます。あとで変えられます。') + '</p>' +
      '<div class="tav-pick"><div style="text-align:center">' + climberSVG(o, 200) + '</div><div>' +
      pics('顔', 'face', FACE_N, '24 12 52 52', function (f, i) { f.face = i; }, function (i) { return o.face === i; }) +
      pics('髪型', 'hair', HSTY_N, '16 2 68 68', function (f, i) { f.hair = i; f.hat = 3; delete f.bang; }, function (i) { return o.hair === i; }) +
      ([7, 8, 9].indexOf(o.hair) >= 0 ? '' : pics('前髪', 'bang', BANG_N, '16 2 68 68', function (f, i) { f.bang = i; f.hat = 3; }, function (i) { return bangOf(o) === i; })) +
      row('髪の色', 'hc', HAIRC_N, HAIRC) + row('はだの色', 'skin', SKIN_ORDER.reduce(function (a, v, k) { a[v] = String(k + 1); return a; }, []), SKIN, SKIN_ORDER) +
      row('めがね', 'gls', GLS_N) + row('まつげ', 'lash', LASH_N) + row('そばかす', 'frk', FRK_N) + row('上着の色', 'wear', WEAR_N, WEAR) +
      (OUTFIT[b] && !OUTFIT_WEAR[b] ? '<p class="tav-muted" style="font-size:12px;margin:-4px 0 6px">いまは登山用品店の服を着ています。上着の色は、帽子の色に出ます。</p>' : '') +
      row('ズボンの色', 'pants', PANTS_N, PANTS) + row('ザックの色', 'pack', PACK_N, PACK) + row('帽子', 'hat', HAT_N) + (opt.items === false ? '' : row('性別（民族衣装などの形）', 'sex', SEX_N)) +
      '</div></div><p style="text-align:right;margin:12px 0 0">' + (opt.cancel === false ? '' : '<button class="tav-btn" data-tav="no">やめる</button> ') + '<button class="tav-btn ok" data-tav="ok">' + esc(opt.okText || 'この姿にする') + '</button></p></div>';
    m.querySelectorAll('.tav-ch button').forEach(function (bt) { bt.onclick = function () { o[bt.dataset.k] = Number(bt.dataset.v); if (bt.dataset.k === 'hair') delete o.bang; draw(); var f = m.querySelector('[data-k="' + bt.dataset.k + '"][data-v="' + bt.dataset.v + '"]'); if (f) f.focus(); }; });
    var no = m.querySelector('[data-tav="no"]'); if (no) no.onclick = function () { m.remove(); if (opt.onCancel) opt.onCancel(); };
    m.querySelector('[data-tav="ok"]').onclick = function () { var out = normalize(o); m.remove(); if (opt.onSave) opt.onSave(out); };
  }
  draw();
  return { close: function () { m.remove(); } };
}

global.TrailAvatar = {
  version: '2026-12-14',
  svg: function (o, size) { return climberSVG(normalize(o), size || 100); },   // 前からの姿（<svg>の文字列）
  inner: function (o) { return climberInner(normalize(o)); },                   // <svg>の中身だけ（viewBox 0 0 100 120）
  rig: function (o) { return climberRig(normalize(o)); },                       // 動かすための部品（前と後ろ）
  rigSVG: rigSVG,                                                                // 部品を角度つきで1枚の<svg>に
  normalize: normalize,
  openEditor: openEditor,
  names: { face: FACE_N, hair: HSTY_N, bang: BANG_N, hc: HAIRC_N, skin: SKIN_ORDER, wear: WEAR_N, pants: PANTS_N, pack: PACK_N, hat: HAT_N, gls: GLS_N, lash: LASH_N, frk: FRK_N, sex: SEX_N },
  colors: { wear: WEAR, pants: PANTS, pack: PACK, skin: SKIN, hc: HAIRC },
  items: function () { var o = {}; Object.keys(GEAR).forEach(function (k) { o[k] = 1; }); Object.keys(OUTFIT).forEach(function (k) { o[k] = 1; }); return Object.keys(o).sort(); },
  pivot: { front: RIG_PIVOT, back: RIG_PIVOT_BACK }
};
})(window);
