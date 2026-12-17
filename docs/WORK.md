# 作業板（Claude と GPT で共用・始める前に読む・書く）

決まりの本：プロジェクトの資料 claude/code-rules.md の I。GPT は AGENTS.md・Claude は CLAUDE.md から ここへ来る。

## いまのリーダー
- **Claude（Fable）**（12/16〜）← しょーくんが決める。リーダーが根幹（設計・中心のコード）を持つ。もう片方は持ち場をもらった所だけ作るか、見る係

## 持ち場（さわっている所）

マージが 済んだ 持ち場の 行は 消す（12/16 夜に #58 までの 行を 片づけた。受けわたしの メモは 下に 残して ある）。

| だれ | 何 | さわるファイル | 枝・PR | いつから |
|---|---|---|---|---|
| GPT | 起動・背景・地形とアイコンの軽量化、試プレ用計測 | index.html・game/{main,backdrop,ground,field,grass,seamBloom,icons}.js・tools/点検 | gpt/quick-play | 12/17 14:43 |

持ち場は 固定の 分担では ない（12/16 しょーくん「今 手が 空いてる 所に 当ててるだけ・四角四面に 横割りしない」）。いま だれが どの ファイルを さわって いるかを 書くだけ。

## 受けわたし（次の人へ）
- 12/17 Claude 読みこみ（claude/karuku）：しょーくん「軽量化と 読み込みの 最適化も 見直して」。はかった：モジュール 144本・import は 5段・ぜんぶ 起動の 前に 読む（三 551KB＋ゲーム 1.0MB・gzip 525KB）。**index.html に modulepreload 143行（tools/preload.mjs --write が 書く・.js を 足したら 回す。node の 点検で ずれが 落ちる）**。背景の ぼかし（backdrop.js の boxBlur）は たてを 行の 順に＝同じ 絵で 約 3割 速く。戦闘は 描く 回数 35〜37・計算 1.2〜1.9ms で 手を 入れていない。1本に まとめて ちぢめる（esbuild で 1.18MB・gzip 382KB）のは 出口の 形が 変わるので しょーくんに 聞いてから
- 12/17 Claude 称号（claude/title-battle）：しょーくん「称号をつけたら ずっと 頭上に 出っぱなし・戦闘中は 見えないから 無くして」→ 冒険の 間は 頭の上の 称号を 出さない（game/hud.js・試し斬りと ホームの 札 #homeTitle だけ）。ボタンは「称号をつける」。tools/guideCheck.py は「冒険の 間は かくれている」を 見る
- 12/17 Claude 強さの はかり直し（claude/tsuyosa-hakari）：しょーくん「いい感じに直しちゃって」。ソロの ボス 288戦＝ロール 10/30/50 で 74/46/18（seed 11・自動）。防御変換だけ ロール 50 で 6/6 かつ 最速 → 変換の ％を 下げた（ironCrest 12→7・bulwark 15→9・d4 8→5。守りは その まま）。毒 psnAtk .8→2・狙いの印 focus 10→18。**tools/buildLab.py は ctx.noFest で 突発イベントを 止める**（前は ロール 30 だけ 強化が 入って 数が 倍に 出た）。ロール 10 の 帯：防御変換 195／125・毒 232／130・集中 111／144。ボス ぜんたいの きびしさは 感想待ち
- 12/17 GPT PR #76：図鑑から自分で調べる方針。追跡・3択の誘導なし。新入荷と解放可能の案内、戦闘詳細と倒れた理由、藁人形の頭上数値。セーブ形式・数値調整なし。Node16本、Chromium/WebKit各3サイズ、界主6体の合体中の予兆、通常・大群を確認。店舗検査はタブと末尾商品の選択演出を待つよう修正し、WebKitで該当サイズを再確認済み。実機で小画面の数字と予兆・発熱を確認希望。
- #76 ソロ366戦（tools/soloField.py、seed 11、実機の勝率とは異なる）：report 16構成×6界主×3段階、撃破数はROLL 10/30/50で92/55/34（各96戦）。30は2戦が撃破後に死亡。50の初期6種は汎用7/36、回復36/36。sustainで星4種も回復と共鳴を両立すると23/24。extendedの回復剣とバリア杖は計12/12。idle-bossとidle-controlは接近後無操作でともに4/6撃破、残り2戦は150秒で生存。回復→バリアのh4を外すだけでは解決せず。回復と連携の重なりを別々に比較したい。
- 12/17 Claude しるしの めりこみ（claude/deco-clear）：しょーくん「なんか、めりこんでるね！」（界主装備の 宝石の 王冠）→ ワンポイントの しるしを、形との 重なりが 3こま 以下に なる所まで 右へ ずらす（game/volume.js の DECOS の 置き方・しるし つきの 全品に きく・くっついた まま）
- 12/17 Claude ボクセルの 総点検（claude/voxel-audit）：しょーくん「太陽のこはく、下 貫通してない？」→ 光の 線の ま下を やめて 右上に（game/data/voliconvars.js の amber）・虹のプリズムは 宝石の こまを ぬりかえない（b.soft＝game/volume.js の put）・溶岩のしんの 光る すじを 岩に そわせた（voliconvars2.js の magma）。全 315品を 3方向で 見た＋自動の 点検 tools/voxelAudit.py（わざとの 物 18は 道具の OK の 表）
- 12/17 Claude（claude/first-stock・#74）：はじめの 品ぞろえに 槍と 斧を 足した（game/data/catalog.js の 1行目＝22品。しょーくん「買える 武器が ゼロだと 目標が なくなる」）。12/17 朝に GPT の #64・#65・#66・#70・#71 を main と 合わせて 点検して マージ（tools/iosShop.py は 入荷させてから 見る・atmosAudit.py は pg.eyes.beak を 目に 数えない・はば 340 までの 札の 名前 10.5px）
- 12/17 GPT PR #77（gpt/build-finale） #76の回復一強への対応。回復と余りを分離し、吸収は敵の残りHPまで。回復力20・バリア強化60%を超えた分は1/4。癒やしの光は最大HP参照。会心・弾・召喚連携を強め、ボス判定の敵は解凍後2.6秒再凍結しない。セーブ形式・通信の変更なし。#76と別の枝で両方を合わせたWebKitのリザルト・訓練場も確認。
- #77 ソロROLL 50（seed 11・20Hz・自動入力、実機の勝率とは別）初期6武器の回復36→24/36、汎用7→8/36。両方勝てた8組では汎用が速い。星4種の共鳴＋回復23→13/24。接近後に移動と必殺技を止めた150秒試験では回復剣4→0/6、バリア杖4→1/6。操作ありのバリア杖は6/6・撃破中央値114秒で安定。ペアと実機の体感は未確認。再点検は node tools/recoveryCheck.mjs と #76の tools/soloField.py（report・sustain・idle-boss）。
- 12/17 Claude 総デバッグ（claude/sou-debug・#72）：セーブの 手当て game/saveFix.js（build.js の loadSave が 呼ぶ。**セーブの 項目を ふやしたら saveFix.js にも 足す**・物の id を 消す／変える ときは node tools/saveCheck.mjs）／ホームの 島と 朝の 飾りの 同じ 面の 重なりを はなす（garden.js の settle）／atmosCheck・atmosAudit の 決め打ちを 直した。#64・#65 は build.js を さわるので、main を 取りこむ とき loadSave の 所を 合わせる
- 12/16 夜 Claude 見る係 #12・#13 の のこり（claude/miru-nokori・#68 の 上）：一時停止に「今回 すすんだ 数・いまの 救済枠・次の 枠まで」（main.js の quitNote）／お店の 説明は 3行まで・あふれたら「全文を 見る」→ タップで シート（atelier.js の itemInfo）／ボスの 札の 共鳴は「共鳴＋中ボス」／46 の 解放で 店主の turn()（書斎は 本を 1回 めくる・ぴょんは なし）。のこり：一覧の 横送りの 印・書斎の 窓と「素材」ボタンの かさなり
- 12/16 夜 Claude 武器の 手ざわり（claude/weapon-feel・game/wfeel.js・combat.js・data/weapons.js）：しょーくん「ハンマーが 剣と 同じ 使用感」→ 武器ごとに しくみを 分けた（剣 3回目の 大振り・大剣 ためて まとめ当て・ハンマー 振りかぶって ドーン＋ひるみ・斧 とどめ・槍 先で 強い・双剣 当てるほど 速い・フリッパー 6発目・鉄球 回しつづける・杖 3発目の 大弾・弓 止まると 強い・石弓 かまえて 貫通 3）。重い 武器は かまえの あいだ 足が おそい（P.slowK）。buildLab の 素／汎用で 前と 同じ 帯（囲まれ 150〜270・1体 75〜210）。盾に ひるみは つけない（受けて 反撃する 型が 弱く なる）
- 12/16 夜 Claude 武器の 持ち方（claude/weapon-hold・game/poses.js・data/tune.js の HOLD）：杖・聖具・投網・魚型ブーメランは 先を 上に 立てて 持つ（ための ときは 高く・放つ ときだけ 先を 前へ）。弓は 立てて 前に かまえる（弦が 体の がわ）。前は 先が 肩の がわを 向いて いて、ためや 攻撃で 柄の 方が 前に 出て いた。ひれの 回転を 打ち消す upright()。GPT の #60〜#62 は main に 入った（持ち場の 行を 消した）。
- 12/16 夜 Claude しあげ（claude/shiage）：難易度の 表を ゆるく（HP 1・2・3.4・5・8・12.5・18・26／攻撃 1・1.2・1.4・1.65・1.95・2.3・2.7・3.1。ねらい＝ふだんは 0〜30・ロール 50 は そろえた ビルド＋自動スキル 3つ）。毒 psnAtk .8・弓 .86・聖具 .82。希少種の 字は data/words.js の rare。小さい 画面の ふきだしと 装備の 枠。はかり方は python3 tools/soloField.py boss／grow と buildLab.py。tools/difficulty.py の 中の 数も 表に 合わせた。
- 12/16 Claude 装備の 画面（claude/gear-tiles・game/pagegear.js・base.css）：スキルの 下の「えらんだ 枠」の 行を なくし、四すみの 枠に 枠の 名前・絵・品の 名前・カスタム 2つを 出す。.selrow・.chgb・.dots は 消した。浮き島の 下の 雲（game/base3d.js）は 丸い かたまりを 重ねた 箱に（光は 当てず 色で 立体に）。
- 12/16 Claude 見た目の 点検（claude/ui-tenken）：防具の タイルが 4px 下がる（調整パネルの .tr と 名前が かぶって いた）・お店の 説明の「あと ○個」が 切れる・板が すけて うしろの 字が うつる・せまい 画面の 折り返し・鉄のよろい／衛士の甲冑の 房が 浮く・盾と 杖が 体に めりこむ、を 直した。道具 tools/uiAudit.py・tools/wearSheet.py。石弓と 雪玉砲は 先を 前へ（penguin.js の wg の 向き）・ツリーの 説明の 同じ 字を 1回に。一時停止の「冒険を終了」の 幅は わざと。class 名 .tr は style.css の 調整パネルの 行と かぶるので 新しく 使わない。
- GPT（12/16）PR #53 追加：目の4箱を表情ごとに切替。称号・難易度・リロールの行と小画面のボタンを調整。Chromiumで検証。
- GPT（12/16）PR #53：全14世界の環境演出、帰還・冒険終了、既存の特殊称号5件のヒント。旅程（直近5世界）と討伐の見どころは今回のみ。再起動時の救済では省略。セーブ・成長・通信変更なし。
- 12/16 Claude 数の 調整（claude/build-balance）：変換を 弱く・バリアと 回復の 型が 動く・召喚 sumAtk .4・分裂の 2発目 splitSame .25・貫通 pierceUp・燃焼と 毒を 強く・反響撃と 会心の こだまは 一撃の ダメージから・盾を 強く・毒沼の指輪と 雷雲の飾り。heal の きっかけは あふれた 回復でも 動く・効果の of に bar（いまの バリア）。数を 変えたら python3 tools/buildLab.py。
- 12/16 Claude 品ごとの 専用アイコン（data/voliconvars.js の IVAR・新しい 形・こぺんの 小物）と 見本の ボタン。見本 ?scene=icons。
- 12/16 GPT PR #50 希少種10体・宵灯の庭・界主演出。game/data/tune.js の RARE は通常14%・組み合わせ32%・庭5%の仮値。札の確定時に R.rares を作るのでペア連携時は札と一緒に同期。node tools/rareCheck.mjs と python3 tools/rareCheck.py で確認。
- 12/16 Claude 装備と スキルの のこり（claude/finish）：武器 17系統・防具 16・射程 range・連続命中 focus・待ち短縮 haste。enemies.js は slw（網の 減速）の 1行だけ さわった。数は 仮＝実機で。
- 12/16 GPT PR #40 通常敵の出現・索敵を小隊化。python3 tools/foeBalance.py で配置と30秒の装備別戦闘を確認。調整は game/data/tune.js の squads・spawnGap。初期装備と育成後の撃破ペース、ボス前後の難易度を実機確認。
- 12/16 GPT PR #51 突発イベント24種・オーブ・次元の核。発生率と時間は game/data/tune.js の FEST。#50併用の作業用コピーでも両方のブラウザ検証OK。ペアでは抽選・撃破・拾得・ゲージを同期する。
- 12/16 GPT PR #51 追加。CLARITYで混雑時の表示量を制御。python3 tools/festivalBudget.pyで加算時刻と予兆を確認。雷の粒の仕様変更時はbits.jsと併せて確認。
- 12/16 GPT PR #51 拾い物6種とオーブに淡い光。LOOT_LIGHT で強さを調整。予兆・軽減・混雑時は明滅と上昇粒を停止。python3 tools/festivalGlow.py。
- 12/16 GPT PR #32 通常敵6種を マージ。見本 ?scene=foe4・ロール7以降の召喚頻度と火つぼの予告の見やすさを実機で確認。調整は game/data/tune.js の RAID。
- GPT PR #36 指南書48の大型12体。?scene=titan と ?scene=guardian。#34 併用時も大型は #36 を優先。直進の接地と戦闘生成・凍結・消去を点検。
- 12/16 GPT PR #43 ホーム・タップ・出撃と帰還。時間は game/data/tune.js の UI_MOTION。python3 tools/uiMotion.py で連続操作とOS・ゲーム内の動き軽減を確認。
- 12/16 GPT PR #37 戦闘UIとコース。ホームと戦闘の面・角・選択枠は ui46.css で共通化。?scene=walk・choose・loot・w_volcano_forest。通常6＋特殊6は目印にも当たりあり、帰還の地は道だけ。node tools/battleCheck.mjs で104通り確認。端末でカード選択と移動の同時操作、密集時の退路を見てほしい。
- 12/16 GPT PR #42 開始ロール＝難易度。game/data/tune.js の DIFFICULTY に仮倍率。python3 tools/difficulty.py で解放・帰還・報酬を確認。装備追加後にロール30以降のボス討伐時間、素材毎分とSP上限到達を見てほしい。
- 12/16 #27 ボス 6体・#28 武器 13系統・#29 この 作業場・#30 防具 6／装飾品 11／自動スキル 10・#31 ホームの ちらつき・#33 全画面の UI を 鍛冶屋の 部品に（game/ui46.css）を マージ
- 12/16 GPT PR #44 通常敵21種を一括描画。python3 tools/foePerf.py で旧方式との全コマ比較・召喚時の拡張を確認。実機で初出撃・大量召喚・再出撃のカクつきを確認。
- 12/16 #35 必殺技 13こ・#34 敵の 造形（GPT）を マージ。指南書の のこり：宝石屋と 必殺技屋の 45 の 舞台・47 の 立体の のこり（防具・自動スキル・装飾品）・48 の イノシシの 関節。BGM と ペア通信は あと
- 12/16 GPT PR #46 命中・連続撃破・大型撃破。game/data/tune.js の IMPACT で調整。python3 tools/impact.py で演出上限・軽減・時計・再出撃まで確認。実機で強打の間と敵の予告の見やすさを確認。
- 12/16 GPT PR #34 通常敵6種・ボスと中ボス全12体の造形。見本 ?scene=friends／lords／elites。#32 併用の戦闘点検済み。
- 12/16 GPT PR #47 冒険図鑑・称号。ホーム左上から開く。図鑑専用キーに保存。ペア通信対応時は game/guideRecord.js の equipped() のIDを送り、placeTitle(要素, ID, x, y, 非表示) で相手の頭上にも表示。実機で称号と警告の見やすさを確認。
- 12/16 GPT PR #55：退店時に解放をキャンセル。回転・裏移行で一時停止。tools/iosFlow.py（WebKit・--chrome）、iosLayout.py、iosShop.py、iosGPU.py で確認。OSから終了された戦闘の途中再開は対象外。

- 12/16 GPT PR #58：実戦1,069試行、耐久30分・60分、両ブラウザで帰還各100回・表示各70場面。北端で主人公が札に隠れる問題、崩落矢印、横画面、界主・共鳴HPを修正。buildLab.py の A召喚・X1・X2・X4 が13〜14点なので今回のみ別群で12点に揃えた。Claudeへ：既存の測定用構成と、ROLL 30〜50 の被弾・援軍と討伐時間の確認をお願い。戦闘の数値変更なし。

## しょーくんに聞くこと
- PR #76：ROLL 50で回復特化が接近後に移動・必殺技なしで4/6撃破。回復型でも大技を何度も受けると倒れる程度を目標にする？
- PR #58：ROLL 50 のボス戦は6分枠の追加12戦で6撃破、撃破時の中央値は約279秒。狙う討伐時間はどの程度か（調整前に確認）。

## 決まったこと（新しい順・5行まで。古いのは docs/review/RULES.md へ）
- 12/16 共同の 作業場を 置いた。いまの リーダーは Claude（Fable）
- 12/16 枝は Claude＝claude/…・GPT＝gpt/…（この 日より 前に 作った feat/… などの 枝は その まま）
