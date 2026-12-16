# バトルシップコマンダー（作業の決まり）

先生の個人企画の、協力して1隻の軍艦を動かすゲームの試作。架空の国の軍艦。既存ゲームの再現はしない。

## ファイル
- `src/page.html` … head・CSS・画面の HTML（script の前まで）
- `files.json` … 読む順。ここに書いた順に `<script>` で読む（classic script。グローバルを共有）
- `src/rules_sim.js` … 先生が書きかえる表 DES・DATA と計算（`//SIM-START`〜`//SIM-END` は node で取り出して自動対戦できる）
- `src/game.js` … 画面・描画・操作のすべて（もとは多くの部品を build.sh でつないだもの。部品の元ファイルはない）
- `src/net.js` … 通信の協力プレイ（Firebase Realtime Database、`?mock` で同じブラウザのタブどうしのまね）。ロビーでほかの人の役をおすと交換の依頼（`netSwapAsk`、`sw/<たのんだ人>`→答え `ans/<相手>/<たのんだ人>`→部屋を作った人の画面の `netSwapRun` だけが役を入れかえ、結果は `res/<人>`。時間は `NETSW.t`）
- `src/stats.js` … 戦闘の記録を1戦1行で GAS（`gas/Code.gs` の recBattle・doPost）へ送り、スプレッドシートに書く。表は `DATA.rec`。項目を足すときは recBuild と Code.gs の REC_COLS の両方に（列は右に足す）。名前・メールアドレスは送らない
- `src/yard.js` … 造船所（艦を名声ポイントで手に入れる・強化してマスを広げる画面）。表は `rules_sim.js` の `DES.yard`、保存は `fameLoad()` の `f.ships`・`f.dsg`。`yardSync` は navy.js（海軍ごとの保存）を読み終わってから呼ぶ（先に呼ぶと、読みなおしたときに買った艦・強化した艦の設計が最初の配置に書きかわる）
- `data/YARDPLAN.js` … 強化の段ごとに外すユニットを先に計算した表（`node tools/yard_plan.js` で作る）
- `src/navy_look.js` … 海軍ごとの見た目（士官・水兵の衣装の表 `NAVY_LOOK`）と水兵の名前の表（`NAVY_NAMES`）、メニューのキャラメイク。`game.js` の `caBake`・`rgDraw` が `nlLook` を呼ぶ
- `lib/avatar.js` … ソーシャルトレイルのキャラメイクの部品（先生の `TrailAvatar`。中は直さない。顔・髪型だけを士官の頭に使う）
- `src/navy.js` … 海軍をえらぶ画面と、海軍ごとの名声ポイントの保存（6つの海軍の表は `rules_sim.js` の `DATA.navy`）。物語（海図のキャンペーン：章・戦況・寄港地・続きの戦闘）の表は `DATA.navy.story`、進み具合は名声と同じ所の `camp.solo`／`camp.coop`。難しさの坂（部が進むほど敵が強い）は `story.slope`、補給なしの連戦（部の最後の3戦。寄港できず、損傷・乗員に加えて弾薬庫の弾と燃料を持ちこす。引き返す・沈むと、のこりは敗北）は `story.op`。出撃の名前（mid）の12番め＝補給（`'弾%~タンク1.タンク2'`、`'new'`＝連戦のはじめ）で、計算は `rules_sim.js` の `supplyApply`・`shipSupply`・`magTake`（`S.mag`＝弾薬庫の弾ののこり。null のときは数えない）
- `src/boss.js` … 宿敵の旗艦の画面（上のまん中のバー：名前・耐久・戦い方の段階・ねらう所のボタン、登場・部位の破壊・撃退・撃沈の札）。見た目と操作だけで、計算は `rules_sim.js` の `bossInit`・`foeDmg`・`bossK`・`act.bossAim`、数と旗艦の名前（架空）は `DATA.navy.story.boss`。部の最後の戦いに、その戦いの敵の海軍の旗艦が出る（敵に戦艦がいればその1隻が旗艦になる）。出撃の名前（mid）の13番め＝何回めか（0＝出ない）。会った回数と沈めた海軍は `camp.*.bm`・`bs`
- `src/fleet.js` … 味方の艦への命令（操艦の画面の海図の下の「艦隊」の札 `#fleetBar`：隊列にもどれ・ここへ移動（おしてから海図をおす。`fleetPick`）・目標を集中攻撃（指示した目標の敵艦）・前へ出て守れ。海図の印は `fleetMarks`）。見た目と操作だけで、計算は `rules_sim.js` の `act.allyOrder`・`allyGoal`（`S.fleetOrd`）、名前と数は `DATA.fleetOrd`。撤退・救援の目標（味方が自分で動く・止まっている）では出さない
- 敵の空母（`rules_sim.js` の `DATA.carrier`・`carrierInit`・`carrierK`、`e.cv`）：砲を撃たずに遠くにいて、沈めるまで航空機を出しつづける。物語の第2部からあとの、敵が空母を持つ海軍で、目標が撃滅・生還の戦いに出る（その戦いの敵機の編隊と置きかわる）。艦種は戦艦（`cls:'bb'`）のままで、絵と模型は先生の ShipShaper の空母（`game.js` の `ecls(e)`＝絵のキー `'cv'`。照準器の絵 `SHIPART.cv`・`SHIPMETA.cv`、3D の `S3DM.cv`、海図の四角い飛行甲板 `cvTop`、残がい・撃沈の印も `cv`）。敵艦の名前は `foeName`（旗艦・空母）
- 司令官の階級（`DATA.admiral`）：物語の戦いで経験（勝ち・負け・旗艦の撃退と撃沈）をつむと階級が上がり、味方の艦が強くなる・高い階級では味方が1隻ふえる。経験は海軍ごとの名声と同じ所の `f.adm`、出撃の名前（mid）の14番め＝階級の番号（`S.adm`）、画面は `navy.js` の `admRank`・`admText`
- `src/skill.js` … 役の腕前（スキルツリー）：機関・整備・戦闘・操艦に3段・5つの技（`#skill`。メニューの「準備する」・造船所・結果の画面から開く）。表と計算は `rules_sim.js` の `DATA.skill`（`tree`・`cost`・`gain`）・`skK`（効き目は `nvK` に掛けるので、海軍の長所と同じ項目＋`DATA.skill.fxN` の新しい項目）・`skGain`。ポイントは役ごとの経験（1戦ごとに4つの役に入る。働き＝`S.stats` の `fireOut`・`patch`・`gunHit`・`dodge`・`engRun`。人が担当した役は2倍）で、名声は使わない（先生の決定）。保存は名声と同じ所の `f.sk`、戦いでは `S.skN`。協力プレイでは `mem/<uid>/sk` を送り、役ごとに担当した人の技を使う（自動の役は部屋を作った人）。startBattle・showOver を包むので files.json で flag.js より前。自動対戦は `SKILL=all node tools/autoplay.js …`
- `src/flag.js` … 旗艦の乗り換え（自分の艦が沈んだとき、生きのこった味方の艦に司令官が移って戦いを続ける札 `#flagBox`。ひとりで遊ぶときだけ・1つの戦いで1回・誘爆の轟沈では出ない）。`showOver` を包む。計算は `rules_sim.js` の `flagCan`・`flagMove`（新しい艦で戦いを作りなおし、`FLAG_KEEP` の項目＝海の上のものを引きつぐ。S に海の上のものを足したら `FLAG_KEEP` にも足す）、数は `DATA.flagMove`。移る艦は、その艦種で自分が持っている艦の設計（`flagDesign`。なければひな型）
- `src/wfx.js` … 艦内に流れこむ水の絵（泡・しぶきの小さな絵を一度だけ作って貼る）
- `src/board.js` … 設計の画面の背景（製図板）
- `src/helmfx.js` … 操艦の画面の2つ並び。左＝「近くの海」の窓（自分の船のまわりの拡大・進む先の点線・落下点の赤／緑・「回避！」。水柱・爆発などのエフェクトはこちら）、右＝紙の海図（`HFX.chart`。`game.js` の `drawHelm` の線と印を `hfxInk` で紙の上のインクの色に直してかく。海図の中心 `MAP.cx`・`MAP.cy` もここで決める。操艦の海図は 3D モードを使わない。沈めた艦の位置は `S.graves` の×の印と艦種で残す）。見た目だけで、計算は `rules_sim.js` の `leadPos`・`shellHits`、数は `DATA.sea`（海の上の速さの倍率）・`DATA.evade`（当たる幅・敵が旋回を読む回数）
- 艦内の図の敵機（`game.js` の `drawAir`）は、船のいちばん高い所（外の部品の絵の上）より上の空だけを飛ぶ（先生の決定。下の限りは `airCeil`、数は `AIR.clear`・`AIR.strip`）。見た目だけで、当たりの計算は変えていない。火を噴いて落ちる機と爆弾だけが線より下へ落ちる
- `src/pcui.js` … 士官の操作の画面側：「M：持ち場につく」・兼任（交代を使いきった役の持ち場で M）・F の案内（計算は rules_sim.js の `pcOpts`・`act.interact`、数は `DATA.inter`、交代の回数は `DATA.pc.lives`）。装置の応急修理・区画の修理は、行き来するバーを緑の所で止めてゲージをためるミニゲーム（札は `pcuiMg`、計算は `act.mgHit`・`mgPos`、数は `DATA.inter.mg`。外すと士官がけがをする。「止める」のボタンと上の「F：〜」の札はタッチでおせる）
- `src/pchome.js` … 持ち場へ自動でもどる（迷子の助け）：H キー・下の帯の「▶ 持ち場へもどる（H）」・役の盤の「持ち場へもどる」（`pc:home`）。道は `rules_sim.js` の `pcRoute`（ダイクストラ。閉鎖した区画の扉・はしご口は通らず、火災・浸水・煙・蒸気・酸欠の区画は遠回りしてでもよける。数は `DATA.pcHome`）、押し方は `pcRouteMv`。歩かせ方はキーと同じ `p.mv`（`pcKeys` を包む）なので、物理の体・はしごもそのまま・マルチでも自分の士官だけ。WASD・矢印・タッチで手動にもどる、Shift で走る、`DATA.pcHome.stuck` 秒進めないとやめる。着くと操艦・戦闘は役の画面へ。道は水色に光る線・流れる矢印・持ち場の印（`pchDraw`）
- 閉鎖した区画（`S.seal`）：艦内の図に赤い警告灯と「閉鎖中　水密扉ロック」の札・扉の錠の印（`pcui.js` の `sealLamps`）。歩いて動かす士官は閉鎖した区画の扉とはしご口を通れない（`rules_sim.js` の `sealLock`・`pcMove`、物理の壁は `game.js` の `pcpTick` の `PCW.sw`）。水兵と、区画をおして行く移動は今までどおり通る。閉鎖した区画の中にいる士官は「解除」をおせない（`game.js` の `sealButtons`。外にいる士官がおす）
- F でできることの札は士官の頭のよこに出し、相手（装置・人・消火栓・区画）を光る枠でかこむ（`pcui.js` の `pcuiFNear`・`pcuiTarget`。`drawShip` を包んでかく。`pcOpts` に種類を足したら `pcuiTarget` にも相手の位置を足す）
- ホースの放水：ホースを持っている間、スペース（おしている間）で向いている方へ放水、Q で水の出方（棒状・霧状）を切りかえる。計算は `rules_sim.js` の `pcSprayStep`（`p.mv.spr`・`p.mv.fog`、数は `DATA.inter.spray`）、絵と札は `pcui.js` の `pcuiSprayDraw`・`pcuiHoseChip`。ホースがないときの Q は F の相手の切りかえ（`PCUI.sel`）。かかえた砲弾はどこでも F で下ろせる（`pcOpts` の `put`）
- 持ったものの行き先の案内：砲弾は砲塔へ、ホースは火災の区画（なければ消火栓）へ、黄色の点線と印で示す（`pcui.js` の `pcuiCarryGoal`・`pcuiCarryGuide`）。持てる物を足したらここにも足す。かかえた砲弾の絵は `pcuiCarryShell`
- `src/duty.js` … 役ごとの小さなゲームの画面：機関＝ボイラーの圧力（計器盤の右上。圧力計・水位計・燃料の弁と給水の弁のハンドル。両方を緑の帯に保つと出力が上がる）、整備＝被害の見張り盤（全体図の左。新しい火災・穴の知らせが消える前に応急班を送ると、その区画の広がりをおさえる）。見た目と操作だけで、計算は `rules_sim.js` の `boilerStep`・`watchStep`、数は `DATA.boiler`・`DATA.watch`。整備の盤（応急指揮所）は、紙の図面のかわりに艦内の様子を遠くからかく（`MV.real`、`drawPlan` を包む。区画の札 `mvMarks`＝損傷・浸水・負傷・戦死、左下の「被害のまとめ」`mvSummary` と「全員に報告する」`mvReportText`。「図面にする」で紙の図面にもどる＝localStorage `bsc_mv`）。現場で指揮：整備の士官が応急班の働く区画で立ち止まると作業が速い（`rules_sim.js` の `leadRoom`・`leadK`、数は `DATA.lead`、画面の札は `leadDraw`）
- 圧力調整弁（機関）：熱のメーターの右の小さなハンドルで、蒸気管の弁の開度（`S.ship.rv` 0〜100%）を決める。ひらくほど熱が早く下がり、その分だけ出力が減る（全速は約30%でつり合う）。計算は `rules_sim.js` の `act.relief`・`power`、数は `DATA.heat.rv`。画面は `duty.js` の `rvWheel`（ハンドル）・`rvPlan`（青い系統図の弁・開度の目盛り・ふき出す蒸気）・`rvSndFrame`（開度で変わる蒸気の音。素材を使わず、雑音をフィルターに通して作る）。非常出力・煙幕のスイッチは、時間が来ると自分で下がる
- 班のピクトグラム（全部の役の下の盤）：`duty.js` の `crewPic`（白＝持ち場にいる、応急班の色＝応援に出した、灰色＝負傷、赤い×＝戦死（名簿の札 `rstChip` も赤い×）。下のまん中の［行き先 ▸］＝`xd:班の種類` で行き先（応急・砲員・対空・機関・艦橋・同じ種類のほかの持ち場）をえらび、［＋］［−］＝`crew:班の種類:±1` で1人ずつ回す・もとの持ち場へもどす。計算は `act.xfer`・`act.xback`、数は `DATA.xfer`（慣れない持ち場の人は `k`＝0.6人分。`crewF` で数える）。ほかへ回した人は行き先の色、ほかから来た人はもとの色。整備の盤の応急班からも回せる。自動の役は回さない）。整備の下の盤の右（ピクトグラムの下）に艦内の図のズーム［－］［＋］［全体］（`mvZoomRow`、操作名 `mvz:in|out|all`。ホイール・図の右下のボタンと同じ `bZoom`、倍率 1〜5。士官が歩いて追うカメラの間は `pcLocked` でおせずうすく出る）。機関の出力は、上の計器盤の速力通信機の文字盤をおして変える（`telHits`。下の盤のレバーは外した。`engLever` は今は呼んでいない）。機関の下の盤は `engConsole2`（動力の配分・機関班）。非常出力・煙幕は、ボイラーの窓の右の大きなスイッチ `engSwitches`（残りの幅いっぱい）。操艦の艦内の小さな図は、操作盤の枠の内側（`mech.js` の `helmConsole`）
- 応急班の3つの班（人が整備のときだけ。自動の整備は今までどおり区画ごとに人数を決める）：消火班・防水班・修理班の人数を操作盤で決めると、班が自分で区画へ向かう。手のあいた班はほかの班を手伝う。図の区画（または見張り盤の知らせ・操作盤の一覧）をおすと★優先になり、先に・多めに向かう。計算は `rules_sim.js` の `dcGroupStep`・`dcgNeed`（`S.dc.grp`・`S.dc.pri`・`S.dc.asg`、`act.dcGroup`・`act.dcPri`・`act.dcManual`）、数は `DATA.dcg`。画面は `duty.js` の `grpMarks`（図の札と「出動！」）と `mechConsole`。区画ごとの［−］［＋］と丸いメニューは、この形では出さない（丸いメニューはバラストタンクだけ）。弾運び・担架係は、さわるまで准士官（自動の整備と同じ計算）が決める。区画の仕事の種類を足したら `dcgNeed` にも足す
- `src/guide.js` … チュートリアル（案内つきの練習）。練習の表は `GD_LESSONS`（10こ：画面の見かた・士官を動かす・操艦・機関・戦闘・整備・船を造る①設計の画面の見かた②ユニットの置き方③ユニットの働きとつながり・メニュー）。船を造る練習は、設計の画面の上の「チュートリアル」のボタン（#dguide）からも始められる。②③は練習用の船（`sample`）で行い、自分の設計は `bsc_tut_bak` にとっておいて終わるともどす。ユニットや隣接ボーナス（`DES.adj`）を足したら③の文も直す。操艦の練習は「近くの海」と紙の海図（`gdLens`・`gdChart`）、練習用の敵弾（`gdSalvo`）、撃沈の印（`gdGrave`）を使うので、`helmfx.js` の画面を変えたらここも直す。押す所を明るく残して吹き出しを出す。終わった練習は localStorage `bsc_tut`。もとの game.js の tutTick・startTut は、ここで置きかえている
- `src/dsave.js` … 設計の保存の知らせ（設計の画面の上のまん中の「保存する」と「✓ 自動で保存しています」の札 `#dsv`。保存は今までどおり `game.js` の `dSave`＝変えるたびに自動。保存できない画面では赤い札）と、出撃の画面の「乗る船」（`sailShipsHTML`：「あなたが設計した船」の小さな図 `dsgThumb` と「ひな型の船」を分け、下に「出撃する船：〜」を出す。シングルは `game.js` の `showMenu('sail')`、マルチは `net.js` の `netMulti` が呼ぶ）。設計した船がまだ出撃できないときは、だまってひな型の船にせず出撃のボタンをおせなくする（`sailCan`）。えらぶ船のはじめの値はいつも「設計した船」（`yard.js` の `yardPick`）
- `src/credits.js` … クレジット（素材の作者とライセンスの表 `CREDITS`、メニューの右下の「クレジット」）。素材を足したらここに行を足す
- `src/fitbox.js` … 窓の高さに合わせる：#app の外に重ねる画面（タイトル・メニュー・目標・結果・乗員を鍛える・造船所・海軍・キャラメイク・クレジット・Esc のメニュー・設定。body の直下の `position:fixed;inset:0`）を、窓が低いときに CSS の zoom で縮めて上下が切れないようにする。基本の倍率は 窓の高さ÷768、中身がはみ出すときは入るまで縮め、`FITBOX.min` より小さくはせずスクロールにする。新しく重ねる画面も body の直下に `inset:0` で作れば自動で入る。ゲームの本体（#app）は `game.js` の `fit()`
- `src/escmenu.js` … Esc のメニュー・設定の画面の 3D と音・メニュー画面の「出撃する／準備する」（ほかのファイルのカードを並べかえるので files.json の終わりのほう。そのあとは `bgm.js` だけ）
- `src/snd2.js` … 先生の効果音（Firefly で作った SE-1〜50。`data/SND2.js`＝`window.SND_B64` に足す mp3。`python3 tools/snd_pack.py <wav のフォルダ>` で作る。元の wav はリポジトリに入れない）を場面ごとに鳴らす。計算は変えず、毎こま `S.log` の文・`S.fx`・`S.salvos`・士官の位置などの変化を見て鳴らす（`sn2Frame`、`sndFrame` を包む）。音の名前と大きさは `SNDCFG.cue` に足し、くり返す音（浸水・火災・ホース・機関室・海・艦内・足音・港）は `SND2CFG.loops`（game.js の `Snd.loop`）。SE-8 の警報は1秒の音を4回くり返す（先生の決定、`Snd.seq`）。ボタンの音は `<button>` の文字で決定・もどる・ふつうを分ける。ゲームの記録の文を変えたら `SN2LOG` の正規表現も直す
- `src/bgm.js` … 先生の音楽（Flow Music で作った BGM-1〜11。`data/bgm/bgmNN.mp3`、同じ番号が2曲なら `bgmNNa`・`b`。`python3 tools/bgm_pack.py <曲のフォルダ>` で作る。元の曲はリポジトリに入れない）。1曲ずつ別のファイルを `<audio>` で読み、場面（`bgmScene`：メニューのはじめ・メニューの中・物語の海図の海の上／港・戦闘・旗艦・連戦・劣勢・練習・勝ち・負け）が変わると 1.5秒かさねて切りかえる。曲と大きさは `BGMCFG`。設定の画面に「音楽」の入/切と音量（`bsc_bgm`・`bsc_bgm_v`）。`setPanel` を包むので files.json の最後。アーティファクトで出すときは `dist/battleship.html` といっしょに `data/bgm/*.mp3` も同じ場所に置く
- `src/i18n.js`・`data/i18n_en.js`・`src/lang.js` … 英語版。言語はメニューのはじめの画面の右上「言語 / Language」でえらぶ（localStorage `bsc_lang`、URL の `?lang=en` でも）。コードの日本語の文は変えず、画面に出るときに訳す（DOM は MutationObserver、キャンバスは fillText を包む）。表 `I18N_EN` は「日本語の文 → 英語」で、文の中の数は `{0}{1}…` にして書く。表にない文は日本語のまま出る（英語でコンソールの `trMissing()` で一覧）。英語のとき `textContent` は日本語を返すので、日本語の文とくらべるコードはそのまま動く。文を切りつめるときは `trCut(s,n)`・折り返しは `trWrap(s,n)`（英語は訳してから切る）。英語の字は Barlow Semi Condensed。files.json のいちばん前（i18n）と bgm.js の前（lang.js）
- `src/pwa.js`・`sw.js`・`manifest.webmanifest`・`pwa/` … PWA（スマホ・タブレットのホーム画面から全画面・横向きで開く・電波がなくても遊べる）。`sw.js` は開くたびに `VERSION` を見て、版ごとの入れもの `bsc-v-<版>` に files.json の全部と index.html を保存する（新しい版は裏で保存して「開きなおす」の札）。音楽は鳴らした曲だけ `bsc-bgm` に保存（Range には 206 で返す）、Google Fonts は `bsc-ext`（ゲームの文に出る字を版ごとに1回読ませる `pwaGlyphs`）。メニューのはじめの画面の左下「ホーム画面に入れる」（`#mPwa`→`#pwaBox`）、縦向きの「横向きにしてください」（`#pwaRot`）。service worker はアーティファクト・GAS の入口・ファイル1つの形では動かない（`pwaCan`）。PWA として開く場所は GitHub Pages（`PWA.url`、リポジトリの Settings → Pages で main の / を公開）。アイコンは `python3 tools/pwa_icon.py pwa`。スマホで #app が縮んで見えないように viewport の倍率を1に固定している（page.html・gas/Code.gs）
- `src/b_models.js` … 巡洋艦B型・戦艦B型の模型の後始末
- `data/*.js` … 絵・音・3D の base64 だけの大きなデータ（`const NAME={...};` の1行）。コードより先に読む
- `data/ART_guns.js` … 対空砲・魚雷発射管の絵（元の3Dから書き出した 16方向×無傷・損傷・大破）。`fw`・`fh`・`ax`・`ay` は 1マス＝64 の単位のままで、絵は3倍の細かさを 4×4 にならべる（`cols`。こまの場所は `game.js` の `artCell`）。同じ模型を使う形（`aa_cr2`・`aa_dd7` など）は1つの絵を共有し、大きさは船の縮尺ではなく水兵の背（約0.4マス）に合わせてある。ほかの外の部品（主砲塔・艦橋・煙突・古い形の魚雷発射管 `torp_dd*`）は `data/ART.js`（1マス＝64 の絵）
- `data/MAPART.js` … 先生の物語の海図の絵（1440×800 の WebP）。`navy.js` の `mapSvg` が 720×400 の SVG の背景にする。港（`story.port.xy`）と戦いのしるし（`story.ch` の `xy`）は、絵の海の上（陸から少しはなれた所）に置く。絵を変えたら位置も直す
- `data/PLANEART.js` … 敵機の横からの絵（空母の模型の甲板の艦載機を写したもの。n＝ふつう・b＝燃えている、cy＝胴の中心の高さ）。艦内の図の敵機は `game.js` の `planeShape` がこの絵をかく（読めないときは前の形）
- `data/WSPL.js` … 先生の水しぶきの素材（10種の絵。背景をぬいた小さな WebP）。かくのは `helmfx.js` の `wsplDraw`（照準器のはずれ弾 `scopeSplash` と、艦の横の図の至近弾 `sideColumns`）。操艦の「近くの海」の水柱は、もとの `mapColumns` のまま（先生の決定）。`data/WCOL.js`（動画から切り出した水柱の連番32こま、`wcolDraw`）は今は読んでいない（使うときは files.json に足す）
- `data/SEATEX.js` … 先生の海の素材（つなぎ目のない海面の絵＝大洋 deep・南 south・北 north・浅い海 shallow・嵐 storm と、白波の絵4枚。512px の WebP。白波は黒い背景をぬいて、すき通る白い絵にしてある）。`python3 tools/sea_tex.py キー=元の絵… wave=白波…` で作る（同じキーは入れかえ・新しいキーは足す。元の絵はリポジトリに入れない）。かくのは `helmfx.js` の `hseaDraw`（操艦の「近くの海」。海面は海に固定してゆっくり流し、白波を別の向き・速さで重ねる。波の高さ `S.env.sea` で白波の濃さと絵が変わる。見た目だけ）。海域のえらび方（嵐 → 夕方 → 物語の場所の名前 `pl` → def）と数は `DATA.seaLook`。絵がまだない海域（夕方 dusk）は alt の絵に色を重ねて使う。確かめるときは `HSEA.force='south'` などで海域を決められる
- `data/GSMK.js` … 先生の砲煙の素材（動画から切り出した、発砲の火の玉が黒い煙に変わるまでの連番28こま。空の背景をぬいた WebP。艦は写していない）。かくのは `helmfx.js` の `gsmkDraw`（近くの海の `hfxGunSmoke` と、艦の横の図の `sideGuns`）
- `data/BLDS.js` … 先生の血痕の素材（体につく血：飛び散り sp・にじみ so・したたり dr・こすれ sm、あわせて36こ。白をぬいて色を血の色にそろえた 64px の WebP）。`python3 tools/blood_stamps.py 種類=元の絵…` で作る（元の絵はリポジトリに入れない）。かくのは `game.js` の `bldTex`（焼いた絵。キャラの絵の形で切りぬく）と `rgDraw`（近くで見た体。胴の形で切りぬく）、ならびは `bldLay`。血の濃さ `m.dirt.blood.a` を6段に分け、段ごとにスタンプが増える。
- `data/BLDW.js` … 先生の血痕の素材（床と壁：床の血だまり po・引きずった跡 dg・壁の飛び散り ws・壁をつたう跡 wd・手のあと hd、あわせて31こ。壁と床に「かけ合わせ」で重ねるので、体用より明るい赤）。`python3 tools/blood_stamps.py --wall 種類=元の絵…` で作る。かくのは `game.js` の `bmDraw`（`S.dead` の記録から倒れた所の壁と床に置く `bmScan`、部屋ごとに1枚に焼く `bmRender`。遺体が運ばれたあとも残る。担架の道すじにうすい引きずった跡。見た目だけ）。甲板の血だまり・引きずった跡は `bmPool`・`bmDrag`
- 負傷者の表情：倒れた負傷者・担架の上・医務室の患者は苦しい顔になる（`game.js` の `hurtFace`・`hurtBody`。顔の番号に 2×表情 を足して絵のキーにする。1 こらえる＝軽い傷・2 うめく＝もがく間とときどき・3 ぐったり＝重い傷。顔の絵は `navy_look.js` の `nlPain`。見た目だけ）
- 流血・欠損の表現（`GORE_ON`、localStorage `bsc_gore`）：はじめは入。切りかえは設定の画面と、メニューのはじめの画面の右下のボタン `#mGore`（`escmenu.js` の `goreBtn`。どちらも `goreSet`）
- `lib/` … PixiJS・three.js・matter-js・Firebase（esbuild でまとめた FBNET）
- `firebase/database.rules.json` … データベースのルール
- `gas/Code.gs` … GAS のウェブアプリの入口（jsDelivr から index.html を読み、`<base>` をつける）

## 組み立てと確かめ
- `python3 tools/build.py` → `index.html`（ファイルを読む形、コミットする）と `dist/battleship.html`（1つにまとめた形、コミットしない。アーティファクト・ファイルで配るとき用）
- チュートリアルの確かめ：メニュー → 出撃する → チュートリアル → 各練習を、見る手順は Enter、操作の手順は光っている枠をクリックして最後まで進むか見る（操作盤のボタンの名前や画面の配置を変えたら、`GD_LESSONS` の tg も直す）。
- 確かめは playwright で `index.html?notitle` を開き、`DSG=fresh('cr2');changed()` → `SAIL=fresh(k);goBattle('survive')` で戦闘を動かし、pageerror が0か見る。
- `DES.yard` の space・keep・order や艦の最初の配置を変えたら `node tools/yard_plan.js`（全艦が全部の段で「出撃可」か見る）。URL に `?all` を付けると全部の艦を最大の強化で使える（確かめ用）。`fresh(k)` は今までどおり最大の強化、段を指定するときは `yardFresh(k,段)`。
- 1つにまとめた HTML から分けなおすときは `tools/split_html.py <html> .`（fbnet・net.js の元のファイルの場所は中を見て直す）

## 決まり
- コミットは `shakai-kyozai <shakai-kyozai@users.noreply.github.com>`。内容のコミットのあと、VERSION にその短い番号を書いた「版の記録：<番号>」のコミット。
- 公開リポジトリ：生徒の名前、先生のメールアドレス、絵・模型の元のファイル名（作成サービスのユーザー名入り）、実在の艦名（模型の部品名）、パスワード・鍵を入れない。Firebase の設定（apiKey など）はページに書く値なので入れてよい。守りはルールで行う。
- 画面の文字は BIZ UDPゴシック／明朝。生徒向けの文は です・ます調。
- 学校の Chromebook（1366×768）で動くこと。画面は #app（1366×768）を fit() で拡大・縮小する形をくずさない。
