フランキアの8隻（駆逐艦 A・D・H型、巡洋艦 B・D・G型、戦艦 A・F型）を ShipShaper の GLB からゲームに入れた道具（2026-12-19）
元の GLB はリポジトリに入れない（/mnt/project-files/lute_*.glb.gz）。ノード名に実在の艦名があるので、キー・画面・データに使わない。

1. isl.py        … 船体のメッシュを頂点のつながりで島に分ける（<src>_comp.npy・_P.npy・_C.npy）
2. lab.py        … 島にラベル（5 船体・1/2 艦橋の下/上・3 煙突）。煙突は暗い色で、主な煙突の横幅の中だけ
3. tpl.json      … ひな型ごとの数（src＝模型・deck＝甲板の高さ・keel・rows＝甲板から下の段・艦橋/煙突の z の範囲・主砲/対空のノード名・主砲と機関の型）
4. exp.js＋ssexp.html … playwright で部品の絵（主砲・艦橋・煙突・対空 16方向×無傷・損傷・大破）と船体の絵を書き出す（python3 -m http.server 8766 の上で）
5. pack.py       … data/ART_lute.js（ART・HULLFULL）と外形のマス・煙突の口
6. lay/lay.js    … 文字の図 lay/<キー>.txt → 配置の JSON（R 艦橋・T 主砲塔・A 対空・M 弾薬庫・m 小さい弾薬庫・E 機関室・K 燃料タンク・P ポンプ室・S 工作室・B 居住区・b 小さい居住区・c 通路・H 揚弾機・Y 医務室・Z 遺体安置所・G 発電機室・F 食堂・C 戦闘指揮所・D 応急班の詰所・X 換気室・a/d 対空の別の形。hatch 列,段）
7. sa.js＋sa.html … 照準器の敵艦の絵（9方向・長さ 300px・水線より上）→ data/SHIPART.js と SHIPMETA2
8. slim.mjs      … 照準器の3Dの模型（旗・UV・名前を消して meshopt）→ data/S3DM.js（dd＝駆逐艦A型・cr＝巡洋艦B型・bb＝戦艦A型）

アキツの9隻（2026-12-19）
- キー：駆逐艦 ddha ddhb ddhe ddhh（模型 hino_dd_A・B・E・H）、巡洋艦 crha crhb crhd（cl_A・B・D）、戦艦 bbhb bbhc（bb_B・C）。絵は data/ART_hino.js（NV=hino python3 pack.py）。
- exp.js は src が hino_ で始まると glb/<src>.glb を読む。tpl.json の主砲のノード名の「@」は実在の艦名の入った頭の文字で、NODEPFX=<頭の文字> SHIP=<キー> node exp.js のように渡す（リポジトリには書かない）。
- 巡洋艦D型 crhd は模型が連装砲5基だが、浮かべられる重さに合わせて主砲は3基。駆逐艦E・H型は機関室1つ（2×2）で、煙突の絵は2本・3本をまとめた1枚。
- どの海軍も：駆逐艦には Tripo の四連装の魚雷発射管（torp_tt4）を1基。艦首・艦尾の空き：駆逐艦は各段の両はし1マス、巡洋艦・戦艦は2マスを外す（'.'＝船体でない、'#'＝空いた船体のマス。'#' は浮かべられる重さを減らさない）。
- 巡洋艦・戦艦は出撃のときに隔壁（tplWalls）が自動で足されて重くなるので、lay.js の重さより軽くしておく。

ゲルマニア・サクソン・アングロサクソン・ソユーズの38隻（2026-12-19）
- キー＝艦種＋海軍の字（w wald・a albe・v vest・s volg）＋模型の型の字。例：wald_dd_C→ddwc、albe_cl_E→crae、volg_bb_G→bbsg。絵は data/ART_<海軍>.js（NV=wald python3 pack.py など）。
- 上部構造物：lab.py の SUP=1（はじめ）で、甲板より上の建物（艦橋・煙突の範囲と煙突の写しのぞく）をラベル4にし、船体の絵（hull_<キー>、labs [['hull',5,4]]）に残す。艦橋・煙突はユニットの絵。exp.js は船体の上下 out3/hull_<キー>.json を書き、pack.py が甲板の高さに使う。
- 配置は gen.py（部品の組み合わせ：前の主砲・艦橋・機関・居住区・後ろの主砲）で自動に作り、lay.js で出撃可になるまで機関・主砲を減らす。読むもの：/tmp の keys38.json（模型→キー）・auto38.json（甲板・段・主砲のノード名。ノード名に実在の艦名があるのでリポジトリに入れない）。volg_bb_A の主砲のノード名の頭は NODEPFX。
- 煙突の絵の下に空きがある（台が上部構造の上にのる）ときは、ay を絵の不透明な所の下に合わせ、煙突の口も直す（ART の funnel_ddwg・bbwg・bbaa・ddvc・bbsg）。
- 名前（tn）・解説（td）・段（DES.yard.tier）・ツリー（DES.yard.tree.<海軍>）は rules_sim.js、英語は data/i18n_en.js。tpl.json の「%」も実在の艦名の入った頭の文字（NODEPFX2）。
