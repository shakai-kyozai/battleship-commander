// バトルシップコマンダーの service worker（PWA：ホーム画面から開く・電波がなくても遊べる）。ページ側は src/pwa.js。
// ・はじめて開いたとき、files.json に書いたファイル全部（約35MB）と index.html・アイコンを、版（VERSION）ごとの入れもの bsc-<版> に保存する。
// ・ページを開くたびに VERSION を見て、新しい版があれば裏で全部を取りなおし、終わったらページに 'updated' を知らせる（次に開いたときから新しい版）。
// ・音楽（data/bgm/*.mp3）は大きいので、はじめは保存しない。鳴らした曲だけを bsc-bgm に保存し、「音楽もまとめて保存」で全部を保存する。
//   <audio> は Range（ファイルの一部）で読むので、保存した曲から 206 の返事を作る（iPhone の Safari はこれがないと鳴らない）。
// ・Google Fonts（BIZ UDPゴシック・明朝）は bsc-ext に保存する。Firebase・GAS などほかの通信はそのまま通す。
// ・アーティファクト・GAS の入口・ファイル1つの形（dist/battleship.html）では service worker を使えないので、ここは動かない（ゲームはそのまま遊べる）。
const PRE = 'bsc-v-', BGMC = 'bsc-bgm', EXT = 'bsc-ext', META = 'bsc-meta';
const SHELL = ['index.html', 'manifest.webmanifest', 'pwa/icon-192.png', 'pwa/icon-512.png', 'pwa/icon-maskable-512.png', 'pwa/apple-touch-icon.png', 'files.json'];
const FONT_HOSTS = { 'fonts.googleapis.com': 1, 'fonts.gstatic.com': 1 };
const abs = u => new URL(u, self.registration.scope).href;

async function netVer() { const r = await fetch(abs('VERSION'), { cache: 'no-store' }); if (!r.ok) throw new Error('VERSION'); return (await r.text()).trim(); }
async function curVer() { const m = await caches.open(META); const r = await m.match(abs('cur')); return r ? (await r.text()) : null; }
async function setCur(v) { const m = await caches.open(META); await m.put(abs('cur'), new Response(v)); }
async function curCache() { const v = await curVer(); return v && (await caches.has(PRE + v)) ? caches.open(PRE + v) : null; }

// 版 v のファイルを全部取って保存する（1つでも取れなければ、その版は使わない）
async function fill(v) {
  const name = PRE + v; await caches.delete(name); const c = await caches.open(name);
  const fl = await (await fetch(abs('files.json'), { cache: 'no-store' })).json();
  const list = [...SHELL, ...fl];
  let i = 0;
  const one = async () => { while (i < list.length) { const u = abs(list[i++]); const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u); await c.put(u, r); } };
  try { await Promise.all([one(), one(), one(), one()]); } catch (e) { await caches.delete(name); throw e; }
  await setCur(v);
  for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== name) await caches.delete(k);
}
async function tell(msg) { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg); }

let busy = null;
function update(manual) {
  if (busy) return busy;
  busy = (async () => {
    let v; try { v = await netVer(); } catch (e) { if (manual) tell({ t: 'offline' }); return; }
    const cur = await curVer();
    if (cur === v && (await caches.has(PRE + v))) { tell({ t: 'ready', v }); return; }
    tell({ t: 'saving', v });
    try { await fill(v); tell({ t: cur ? 'updated' : 'ready', v }); } catch (e) { tell({ t: 'fail', v }); }
  })().finally(() => { busy = null; });
  return busy;
}

self.addEventListener('install', e => { e.waitUntil(update().catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.t === 'check') e.waitUntil(update(d.manual));
  if (d.t === 'bgm') e.waitUntil(saveBgm(d.list || []));
  if (d.t === 'status') e.waitUntil(status(e.source));
  if (d.t === 'fonts') e.waitUntil(saveExt(d.list || []));
});

async function status(src) {
  const v = await curVer(), ok = !!(v && (await caches.has(PRE + v)));
  const b = await caches.open(BGMC); const n = (await b.keys()).length;
  if (src) src.postMessage({ t: 'status', v, ok, bgm: n });
}
// はじめて開いたときは service worker がまだ通信を見ていないので、ページが使った Google Fonts の CSS と字の形のファイルを、あとから保存する
async function saveExt(list) {
  const c = await caches.open(EXT);
  for (const u of list) { try { const h = new URL(u).hostname; if (!FONT_HOSTS[h] || (await c.match(u))) continue; const r = await fetch(u, { mode: 'cors' }); if (r.ok) await c.put(u, r); } catch (e) {} }
}
async function saveBgm(list) {
  const c = await caches.open(BGMC); let done = 0;
  for (const u of list) {
    const k = abs(u);
    if (!(await c.match(k))) { try { const r = await fetch(k); if (r.ok && r.status === 200) await c.put(k, r); } catch (e) {} }
    done++; tell({ t: 'bgmProg', done, all: list.length });
  }
}

// 音楽：保存した曲から返す。Range のときは一部を切り出して 206 で返す
async function bgm(req) {
  const u = new URL(req.url); u.search = ''; const k = u.href;
  const c = await caches.open(BGMC); let r = await c.match(k);
  if (!r) {
    let n; try { n = await fetch(k); } catch (e) { return Response.error(); }
    if (!(n.ok && n.status === 200)) return n;
    await c.put(k, n.clone()); r = n;
  }
  const rg = req.headers.get('range'); if (!rg) return r;
  const b = await r.blob(), sz = b.size, m = /bytes=(\d*)-(\d*)/.exec(rg);
  let s = 0, e = sz - 1;
  if (m) { if (m[1]) { s = +m[1]; if (m[2]) e = Math.min(+m[2], sz - 1); } else if (m[2]) { s = Math.max(0, sz - +m[2]); } }
  if (s >= sz) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + sz } });
  return new Response(b.slice(s, e + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${s}-${e}/${sz}`, 'Content-Length': String(e - s + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (FONT_HOSTS[u.hostname]) {
    e.respondWith(caches.open(EXT).then(async c => { const hit = await c.match(req); if (hit) return hit; const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }));
    return;
  }
  if (u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.endsWith('/sw.js') || u.pathname.endsWith('/VERSION')) return;
  if (u.pathname.includes('/data/bgm/')) { e.respondWith(bgm(req)); return; }
  e.respondWith((async () => {
    const c = await curCache();
    if (c) {
      const key = req.mode === 'navigate' ? abs('index.html') : (u.search = '', u.href);
      const hit = await c.match(key);
      if (hit) return hit;
    }
    return fetch(req);
  })());
});
