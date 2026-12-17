# Godot 試作（バトルシップコマンダーを Godot で作り直したときに学校の Chromebook で動くかを試す）

このブランチは試しだけのもので、main には入れません。

- `godot-test/project/` … Godot 4.8 のプロジェクト（GDScript・Compatibility レンダラー）。船の断面の18の区画・浸水・火災・水兵80人（4倍にできる）
- `godot-test/site/` … ウェブに書き出したもの。jsDelivr の「1ファイル20MBまで」に合わせ、エンジン（godot.wasm 約32MB）を gzip で約9.6MB にして置き、`index.html` がブラウザの中でほどく（DecompressionStream）。20MB をこえたら `parts.json` の順に分けたファイルをつなぐ
- `godot-test/tools/pack.sh` … Godot の書き出し（スレッドなし・release）から site/ を作る
- `godot-test/gas/Code.gs` … GAS のウェブアプリの入口（jsDelivr から index.html を読み、`<base>` をつける）
- フォント：BIZ UDPゴシック（SIL Open Font License）を使う字だけにしぼったもの

書き出し：`godot --headless --export-release Web ../out/index.html`（テンプレートは web_nothreads_release.zip）→ `tools/pack.sh ../out ../site`
