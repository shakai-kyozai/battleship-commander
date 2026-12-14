// GAS のウェブアプリの入口。中身は GitHub から jsDelivr で読む。
// 1) この内容を Apps Script に貼る 2)「デプロイ」→「ウェブアプリ」（実行するユーザー：自分、アクセス：全員 など）
// 版は GitHub の VERSION を見る（10分ごと）。決まった版にしたいときは PIN に番号を書く。
const REPO = 'shakai-kyozai/battleship-commander';
const PIN = '';   // 例 'a1b2c3d'。空なら VERSION の版

function doGet() {
  const ver = PIN || getVersion_();
  const base = 'https://cdn.jsdelivr.net/gh/' + REPO + '@' + ver + '/';
  let html = UrlFetchApp.fetch(base + 'index.html').getContentText('UTF-8');
  html = html.replace('<head>', '<head><base href="' + base + '">');
  return HtmlService.createHtmlOutput(html)
    .setTitle('バトルシップコマンダー')
    .addMetaTag('viewport', 'width=device-width,initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getVersion_() {
  const c = CacheService.getScriptCache();
  let v = c.get('ver');
  if (!v) {
    v = UrlFetchApp.fetch('https://raw.githubusercontent.com/' + REPO + '/main/VERSION').getContentText().trim();
    c.put('ver', v, 600);
  }
  return v;
}
