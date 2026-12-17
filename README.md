# Godot 試作（バトルシップコマンダーを Godot で作り直したときに学校の Chromebook で動くかを試す）

このブランチは試しだけのもので、main には入れません。

- `godot-test/project/` … Godot 4.8 のプロジェクト（GDScript・Compatibility レンダラー）。船の断面の18の区画・浸水・火災・水兵80人（4倍にできる）
- `godot-test/site/` … ウェブに書き出したもの。jsDelivr の「1ファイル20MBまで」に合わせ、エンジン（godot.wasm 約32MB）を gzip で約9.6MB にして置き、`index.html` がブラウザの中でほどく（DecompressionStream）。20MB をこえたら `parts.json` の順に分けたファイルをつなぐ
- `godot-test/tools/pack.sh` … Godot の書き出し（スレッドなし・release）から site/ を作る
- `godot-test/gas/Code.gs` … GAS のウェブアプリの入口（jsDelivr から index.html を読み、`<base>` をつける）
- フォント：BIZ UDPゴシック（SIL Open Font License）を使う字だけにしぼったもの

書き出し：`godot --headless --export-release Web ../out/index.html`（テンプレートは web_nothreads_release.zip）→ `tools/pack.sh ../out ../site`

## 艦内の図の移行の試し（2026-12-17）
- `godot-test/port-project/` … 今のゲームの整備の「艦内の図」（巡洋艦のひな型・水兵187人）を Godot に移した試し。部屋・船体・水兵・炎・さく裂の絵は今のゲームの絵をそのまま書き出して使う。計算（水・火・応急班の移動）は GDScript で簡単に書き直したもの
- `godot-test/port/` … その書き出し（jsDelivr で配る形）
- `godot-test/tools/capture_ship.js` … 今のゲームを playwright で動かし、艦内の図の絵・部屋・水兵を書き出す。`prep_assets.py` で Godot 用にまとめる
- `godot-test/fps.js` … 今の JavaScript 版にコマ数と1コマの処理時間を出す（GAS の入口で ?v=js のときに足す。ゲームの中身は変えない）
- GAS の入口（`godot-test/gas/Code.gs`）：何もつけない＝Godot 版、`?v=js`＝今の JavaScript 版、`?v=small`＝最初の小さな試作
