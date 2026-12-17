// Godot の試しの入口（バトルシップコマンダーとは別の、新しい Apps Script のプロジェクトに貼る）
// 1) この内容を貼る 2)「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」（実行するユーザー：自分、アクセス：全員 など）
// 開く URL のうしろに ?v=js をつけると今の JavaScript 版（コマ数の表示つき）、?v=small で最初の小さな試作。何もつけないと Godot 版の艦内の図。
const REPO = 'shakai-kyozai/battleship-commander';
const G = 'https://cdn.jsdelivr.net/gh/' + REPO + '@e66ae51/godot-test/';

function doGet(e) {
  const v = (e && e.parameter && e.parameter.v) || 'port';
  const url = ScriptApp.getService().getUrl();
  let base, html;
  if (v === 'js') {
    base = 'https://cdn.jsdelivr.net/gh/' + REPO + '@' + mainVersion_() + '/';
    html = UrlFetchApp.fetch(base + 'index.html').getContentText('UTF-8');
    const fps = UrlFetchApp.fetch(G + 'fps.js').getContentText('UTF-8');
    html = atEnd_(html, '<script>' + fps + '</script>');
  } else {
    base = G + (v === 'small' ? 'site/' : 'port/');
    html = UrlFetchApp.fetch(base + 'index.html').getContentText('UTF-8');
  }
  html = html.replace('<head>', '<head><base href="' + base + '">');
  const a = (k, t) => (k === v ? '<b>' + t + '</b>' : '<a href="' + url + (k === 'port' ? '' : '?v=' + k) + '" target="_top" style="color:#9fd3ff">' + t + '</a>');
  html = atEnd_(html, '<div style="position:fixed;left:6px;bottom:4px;z-index:100000;font:12px sans-serif;color:#fff;background:rgba(0,0,0,.6);padding:2px 8px;border-radius:4px">くらべる：' +
    a('port', 'Godot 版') + '｜' + a('js', '今の JavaScript 版') + '｜' + a('small', '最初の試作') + '</div>');
  return HtmlService.createHtmlOutput(html)
    .setTitle('Godot の試し')
    .addMetaTag('viewport', 'width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function atEnd_(html, add) {
  const i = html.lastIndexOf('</body>');
  return i < 0 ? html + add : html.slice(0, i) + add + html.slice(i);
}

function mainVersion_() {
  const c = CacheService.getScriptCache();
  let ver = c.get('ver');
  if (!ver) {
    ver = UrlFetchApp.fetch('https://raw.githubusercontent.com/' + REPO + '/main/VERSION').getContentText().trim();
    c.put('ver', ver, 600);
  }
  return ver;
}
