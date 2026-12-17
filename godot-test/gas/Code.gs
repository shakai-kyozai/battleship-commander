// Godot 試作の入口（バトルシップコマンダーとは別の、新しい Apps Script のプロジェクトに貼る）
// 1) この内容を貼る 2)「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」（実行するユーザー：自分、アクセス：全員 など）
const BASE = 'https://cdn.jsdelivr.net/gh/shakai-kyozai/battleship-commander@__SHA__/godot-test/site/';

function doGet() {
  let html = UrlFetchApp.fetch(BASE + 'index.html').getContentText('UTF-8');
  html = html.replace('<head>', '<head><base href="' + BASE + '">');
  return HtmlService.createHtmlOutput(html)
    .setTitle('Godot 試作')
    .addMetaTag('viewport', 'width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
