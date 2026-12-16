# バトルシップコマンダー（試作）

架空の国の軍艦を設計し、操艦・機関・戦闘・整備の4つの役に分かれて1隻を動かす協力ゲームの試作です。

- 遊ぶ：`index.html` を開きます（ローカルでは `python3 -m http.server` などで開いてください）。
- スマホ・タブレット：GitHub Pages の URL（https://shakai-kyozai.github.io/battleship-commander/）を開き、メニューの「ホーム画面に入れる」から入れると、全画面・横向きで開き、電波がなくても遊べます（PWA）。
- 1つのファイルにまとめる：`python3 tools/build.py` → `dist/battleship.html`
- 使っているライブラリ：PixiJS（MIT）、pixi-filters（MIT）、three.js（MIT）、matter-js（MIT）、Firebase JS SDK（Apache-2.0）。
- 3D の船の模型の一部は ShipShaper で作ったもので、模型の中にその著作権の表示が入っています。
