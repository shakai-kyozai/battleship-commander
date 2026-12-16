// GAS のウェブアプリの入口。中身は GitHub から jsDelivr で読む。
// 1) この内容を Apps Script に貼る 2)「デプロイ」→「ウェブアプリ」（実行するユーザー：自分、アクセス：全員 など）
// 版は GitHub の VERSION を見る（10分ごと）。決まった版にしたいときは PIN に番号を書く。
const REPO = 'shakai-kyozai/battleship-commander';
const PIN = '';   // 例 'a1b2c3d'。空なら VERSION の版
// 戦闘の記録を書くスプレッドシートの ID（URL の /d/ と /edit のあいだ）。空なら、はじめて記録するときに「バトルシップコマンダー 戦闘の記録」を自動で作る。
const SHEET_ID = '';
const REC_MAX_PER_DAY = 3000;   // 1日に書く行の上限（いたずらで大量に送られたときの守り）

function doGet() {
  const ver = PIN || getVersion_();
  const base = 'https://cdn.jsdelivr.net/gh/' + REPO + '@' + ver + '/';
  let html = UrlFetchApp.fetch(base + 'index.html').getContentText('UTF-8');
  html = html.replace('<head>', '<head><base href="' + base + '">');
  return HtmlService.createHtmlOutput(html)
    .setTitle('バトルシップコマンダー')
    .addMetaTag('viewport', 'width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no')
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

// ================= 戦闘の記録（勝率などをスプレッドシートに書く）=================
// ゲーム（src/stats.js）が、戦闘が1回終わるたびに1行を送ってくる。名前・メールアドレスは受けとらない（端末ごとのでたらめな番号だけ）。
// はじめに1回、エディタで setupRecord を実行して、スプレッドシートを使う許可を出す（実行ログに、できたシートの URL が出る）。
// 列：[ゲームが送る名前, 見出し, 種類]。項目を足すときは、src/stats.js の recBuild とここに同じ名前を足す（列は右に足す。途中に入れない）。
const REC_COLS = [
  ['pid', '端末の番号', 's'], ['mode', '遊び方', 's'], ['players', '人数', 'n'], ['roles', '人が受け持った役', 's'],
  ['mission', '目標', 's'], ['diff', '難しさ', 's'], ['navy', '海軍', 's'], ['foe', '敵の海軍', 's'], ['chap', '章', 's'], ['tide', '戦況', 'n'],
  ['cls', '艦', 's'], ['win', '勝ち(1)負け(0)', 'n'], ['end', '終わり方', 's'], ['sec', '時間(秒)', 'n'], ['score', '評価の点', 'n'], ['mark', '評価', 's'],
  ['crew', '乗員', 'n'], ['lost', '失った乗員', 'n'], ['dead', '戦死', 'n'], ['kills', '撃沈', 'n'], ['allyKills', '味方の撃沈', 'n'], ['planes', '撃墜', 'n'],
  ['shots', '撃った数', 'n'], ['hitsTaken', '受けた弾', 'n'], ['torpTaken', '受けた魚雷', 'n'], ['flood', '浸水', 'n'], ['crewK', '出撃時の乗員%', 'n'], ['dmgK', '出撃時の損傷%', 'n'],
  ['v', '記録の形', 'n'],
  ['dodge', '敵弾の回避', 'n']
];
const REC_SHEET = '記録', SUM_SHEET = '集計';
// ファイルの上のほうの設定（SHEET_ID・REC_MAX_PER_DAY・PIN）が貼られていなくても、記録だけは動くようにする
function recOpt_() {
  return {
    id: typeof SHEET_ID !== 'undefined' ? SHEET_ID : '',
    max: typeof REC_MAX_PER_DAY !== 'undefined' ? REC_MAX_PER_DAY : 3000,
    ver: (typeof PIN !== 'undefined' && PIN) || (typeof getVersion_ === 'function' ? recVer_() : '')
  };
}
function recVer_() { try { return getVersion_(); } catch (err) { return ''; } }

// ゲームから google.script.run で呼ばれる
function recBattle(o) { return recWrite_(o); }
// GAS の入口を通さずに開いたゲーム（ファイル1つの版など）からは、ここに JSON を送る
function doPost(e) {
  let r = 'ng';
  try { r = recWrite_(JSON.parse(e.postData.contents)); } catch (err) {}
  return ContentService.createTextOutput(r);
}

// 受けとった値をきれいにする（決めた項目だけ。文字は英数字と少しの記号だけ、40文字まで）
function recClean_(o) {
  if (!o || typeof o !== 'object') return null;
  const row = [];
  for (const [k, , t] of REC_COLS) {
    let v = o[k];
    if (t === 'n') { v = (v === '' || v == null) ? '' : Number(v); if (v !== '' && (!isFinite(v) || Math.abs(v) > 1e7)) v = ''; }
    else { v = (v == null ? '' : String(v)); if (!/^[A-Za-z0-9_ .:+]{0,40}$/.test(v)) v = ''; if (/^[+]/.test(v)) v = "'" + v; }
    row.push(v);
  }
  const g = k => o[k];
  if (!/^[0-9a-f]{12}$/.test(String(g('pid'))) || !g('mission') || (Number(g('win')) !== 0 && Number(g('win')) !== 1)) return null;
  return row;
}

function recWrite_(o) {
  const row = recClean_(o);
  if (!row) return 'ng';
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const P = PropertiesService.getScriptProperties(), tz = Session.getScriptTimeZone() || 'Asia/Tokyo';
    const day = Utilities.formatDate(new Date(), tz, 'yyyyMMdd');
    let c = (P.getProperty('recDay') === day) ? Number(P.getProperty('recN') || 0) : 0;
    const O = recOpt_();
    if (c >= O.max) return 'full';
    const sh = recSheet_();
    sh.appendRow([new Date(), O.ver].concat(row));
    P.setProperties({ recDay: day, recN: String(c + 1) });
    return 'ok';
  } finally { lock.releaseLock(); }
}

// 記録のスプレッドシート（なければ作る）
function recBook_() {
  const P = PropertiesService.getScriptProperties();
  const fixed = recOpt_().id;
  let id = fixed || P.getProperty('recSheetId');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (err) { if (fixed) throw err; } }
  const ss = SpreadsheetApp.create('バトルシップコマンダー 戦闘の記録');
  P.setProperty('recSheetId', ss.getId());
  return ss;
}
function recSheet_() {
  const ss = recBook_();
  let sh = ss.getSheetByName(REC_SHEET);
  if (!sh) {
    sh = ss.getSheets().length === 1 && ss.getSheets()[0].getLastRow() === 0 ? ss.getSheets()[0].setName(REC_SHEET) : ss.insertSheet(REC_SHEET);
  }
  const head = ['日時', '版'].concat(REC_COLS.map(c => c[1]));
  if (sh.getLastRow() === 0) { sh.appendRow(head); sh.setFrozenRows(1); }
  else if (sh.getLastColumn() < head.length) sh.getRange(1, 1, 1, head.length).setValues([head]);   // 項目を足したとき、見出しをのばす
  if (!ss.getSheetByName(SUM_SHEET)) recSummary_(ss);
  return sh;
}

// 「集計」のシート（勝率の表。記録がふえると自動で変わる）
function recSummary_(ss) {
  const sh = ss.insertSheet(SUM_SHEET);
  const L = k => { let n = REC_COLS.findIndex(c => c[0] === k) + 3, s = ''; while (n > 0) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
  const R = "'" + REC_SHEET + "'!A2:" + L('v');
  const q = (keys, names, where) => {
    const g = keys.map(L).join(','), w = L('win'), sc = L('score'), se = L('sec');
    return '=QUERY(' + R + ',"select ' + g + ',count(A),avg(' + w + '),avg(' + sc + '),avg(' + se + ') where A is not null' + (where || '') + ' group by ' + g + ' order by ' + g +
      ' label ' + keys.map((k, i) => L(k) + " '" + names[i] + "'").join(',') + ",count(A) '戦闘の数',avg(" + w + ") '勝率',avg(" + sc + ") '評価の点の平均',avg(" + se + ") '時間(秒)の平均'" + '",0)';
  };
  const blocks = [
    ['目標と難しさごと（すべての戦闘）', q(['mission', 'diff'], ['目標', '難しさ'])],
    ['マルチプレイだけ：目標・難しさ・人数ごと', q(['mission', 'diff', 'players'], ['目標', '難しさ', '人数'], " and " + L('mode') + " = 'multi'")],
    ['遊び方と人数ごと', q(['mode', 'players'], ['遊び方', '人数'])],
    ['艦ごと', q(['cls', 'diff'], ['艦', '難しさ'])],
    ['海軍ごと', q(['navy', 'diff'], ['海軍', '難しさ'], " and " + L('navy') + " is not null")]
  ];
  let col = 1;
  for (const [t, f] of blocks) {
    sh.getRange(1, col).setValue(t).setFontWeight('bold');
    sh.getRange(2, col).setFormula(f);
    col += 9;
  }
  sh.getRange('A:AZ').setNumberFormat('0.##');
  sh.setFrozenRows(2);
}

// はじめに1回、エディタで実行する（許可を出し、シートを作る）。実行ログにシートの URL が出る。
function setupRecord() {
  recSheet_();
  Logger.log('記録のスプレッドシート：' + recBook_().getUrl());
}
// 記録が書けるかの試し（1行、目標 test の行が入る。あとで消してよい）
function testRecord() {
  Logger.log(recWrite_({ v: 1, pid: '000000000000', mode: 'solo', players: 1, roles: 'helm', mission: 'test', diff: 'normal', cls: 'cr', win: 1, end: 'win', sec: 60, score: 80, mark: 'A', crew: 100 }));
}
