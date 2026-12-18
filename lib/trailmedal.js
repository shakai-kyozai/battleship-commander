/* ソーシャルトレイルの勲章の描画（medal.js）
   ソーシャルトレイルの index.html から、勲章を描く部分だけを取り出したもの。ほかのファイルに頼らず、これ1つで動く。
   形・色・印・レア度で勲章を描き、SVGの文字列を返す。生徒の名前やメールアドレスは使わない。

   使い方：
     <script src="medal.js"></script>
     TrailMedal.setArt({ a_first: { shape: '星', color: '金', icon: '山', rarity: 'レア' } });   // 実績ID → 見た目（ソーシャルトレイルの achArt と同じ形）
     el.innerHTML = TrailMedal.svg('a_first', 112);                                            // 実績IDで描く
     el.innerHTML = TrailMedal.svg({ shape: '盾', color: '白金', icon: '冠', rarity: 'レジェンド' }, 112);   // 見た目を直接わたして描く
     '<g transform="translate(50 60)">' + TrailMedal.inner('a_first', 10) + '</g>'               // ほかのSVGの中に入れる（中心が0,0、r=10で幅およそ48）

   形：丸・星・盾・十字・六角・翼　色：銅・銀・金・白金・黒金・虹（知らない色は虹）
   印：山・羽・星・炎・雪・旗・目・鍵・灯・道・本・稲妻・日・宝・冠（知らない印は星）
   レア度：コモン・レア・エピック・レジェンド（リボンの色が変わる。レジェンドは光る）
*/
(function (global) {
'use strict';
var MOTION = !(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);   // 動きを減らす設定の端末では光らせない
function anim(s) { return MOTION ? s : ''; }
function pulseA(lo, dur, begin) { return anim('<animate attributeName="opacity" values="1;' + lo + ';1" dur="' + dur + 's" begin="' + (begin || 0) + 's" repeatCount="indefinite"/>'); }
var UID = 0;
function uidSvg() { return 'tmedal' + (++UID); }   // 画面に勲章がいくつあっても、グラデーションのIDがぶつからないようにする
function gradFill(stops, x2, y2) {
  var id = uidSvg();
  return { def: '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '" y2="' + y2 + '">' + stops.map(function (c, i) { return '<stop offset="' + (i / (stops.length - 1)) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient></defs>', url: 'url(#' + id + ')' };
}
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
// 実績IDでも、見た目の組（{shape,color,icon,rarity}）でも描けるようにする
var TMP = '__tmedal_obj__';
function withArt(x, f) {
  if (x && typeof x === 'object') { var keep = ACH_ART[TMP]; ACH_ART[TMP] = x; try { return f(TMP); } finally { if (keep) ACH_ART[TMP] = keep; else delete ACH_ART[TMP]; } }
  return f(String(x == null ? '' : x));
}
global.TrailMedal = {
  version: '2026-12-18',
  setArt: function (map) { ACH_ART = {}; Object.keys(map || {}).forEach(function (k) { ACH_ART[k] = map[k]; }); },   // 実績ID → 見た目
  addArt: function (id, art) { ACH_ART[id] = art; },
  svg: function (x, size) { return withArt(x, function (id) { return medalSVG(id, size || 112); }); },   // <svg>の文字列（viewBox -24 -22 48 40）
  inner: function (x, r) { return withArt(x, function (id) { return medalInner(id, r || 10); }); },     // <svg>の中身だけ（中心0,0）
  rarityClass: function (rarity) { return RC[rarity] || 'C'; },                                         // 'C'・'R'・'E'・'L'
  motion: function (on) { MOTION = !!on; },                                                             // 光る動きを止める・つける
  shapes: ['丸', '星', '盾', '十字', '六角', '翼'],
  colors: ['銅', '銀', '金', '白金', '黒金', '虹'],
  icons: ['山', '羽', '星', '炎', '雪', '旗', '目', '鍵', '灯', '道', '本', '稲妻', '日', '宝', '冠'],
  rarities: ['コモン', 'レア', 'エピック', 'レジェンド'],
  metal: METAL, ribbon: RIBBON
};
})(window);
