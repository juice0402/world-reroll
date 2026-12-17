# 地図（world-reroll）

出口は index.html＋assets/（code-rules.md の D）。ビルドはなし（ES モジュールを そのまま 読む）。向きは game → engine だけ。

## 出口と外の部品
- AGENTS.md：GPT（Codex）が 自動で 読む 決まり・docs/WORK.md：Claude と GPT の 作業板（いまの リーダー・持ち場・受けわたし。作業の 前に 読む・書く）
- index.html：遊ぶ人が 開く ページ（場所と 名前は 変えない）。game/style.css・game/boot.js・game/main.js を 読む
- assets/three.<中身の印>.js：three.js r187 の 使っている 部品だけを 縮めた 1ファイル。tools/slim-three.mjs が 作る・手で 直さない・読まない。engine/core.js だけが import する・three.LICENSE

## engine/（ボクセルエンジン。ぺたぺたアイランド penguin-island の engine/ を 12/15 に 写した〔main 96e0480〕）
- core.js・voxbatch.js・camera.js・grid.js・fx.js・audio.js・input.js・pace.js・tunepanel.js：写した まま（中身は penguin-island の docs/MAP.md）
- hold.js（reroll で 足した）：長押しで あるく createHold（いまは TUNE.stick 0 の とき だけ）（キャラ → 指の 向き・360度〔dirs() が 8 なら 8方向に そろえる〕・キャラの 近くは あるかない・そこを みじかく おすと onTapChar・指 2本は あとの 指・キーボード WASD と スペース）
- stick.js（reroll で 足した・12/15）：見た目用の いまの ようす state()・下の まん中に 固定の スティック createStick（hold.js と 同じ 口 vec・clear。見えない 場所の まわり〔半径 × grab〕で おしはじめた 指が 動かす・向きは まん中 → 指・指の 所に 光〔--k たおした 強さ〕・半径の 14% より 内は あるかない・ほかの 所で キャラの 近くを みじかく おすと onTapChar・確かめ用 sim(x, y)・on() で 長押しと 切りかえ）
- swarm.js（reroll で 足した）：むれ描き createSwarm（同じ 形の 物を InstancedMesh 1つで。begin → put → end・色は 0x か 色の表の 名前・白く 光る fl・1行の 8つめは こま 0／1〔put の fr と ちがう 部品は 見せない〕・o.mask なら 8つめは こまの ビットの 和〔こま 3つ以上・見せる 部品だけ つめて 描く〕・o.order 'YXZ' で rx・rz が 体の 向きに そう・0体の ときは 描かない）
- 足した 3つは あとで【voxel】に 伝える（エンジンを 共有の リポジトリに 出すとき いっしょに）

## game/
- main.js：拠点 ⇔ 出撃（ctx.mode 'base'／'battle'・startRun(開始ロール) で ビルドを 計算 ctx.B・finishRun('ok' 帰還＝ぜんぶ／'lost' たおれた・終えた＝救済枠 SAVE.pend）・goBase）・拠点では base3d の 場面だけ 描く・光（日なた あたたかく・かげ 青み・TUNE.expo）と 見ている 所の 少し 奥からの もや（TUNE.haze）・空の グラデーション・ctx.paused（確かめ用：止めて 撮る）・つなぐ・1こまの 動き tick（ロール → 床 → 主人公 → 敵 → 攻撃 → 落とし物 → かけら → 空 → カメラ → 表示）・あるく 入力（TUNE.stick 1 スティック／0 長押し → ctx.hold.vec）・画面合わせ layout（スティックの 大きさと 高さ・お知らせと ヒントは スティックの 上 --sb）・もう一度 newRun・調整パネルの ボタン・設定を うつす applyOpt（音・スティックの 濃さ・エフェクト軽減 ctx.lite）・一時停止 setPause／pauseView（右上の ボタン・裏に 回ると 自動・戦闘に戻る／設定／冒険を終了は 2回 押す）・冒険の おわり endRun → res・?dev=1 の window.__ctx・__step(こま)
- state.js：ctx（P 主人公・R ロール・B ビルド〔build.js の calc〕・REP 成績・bag 素材・mode・onKill・onDot・onRare）
- build.js：セーブ（localStorage world-reroll.save.v1：素材・解放 own・装備 gear・カスタム 8つ・スキル 3つ・必殺技・ツリー・たおした数 exp・前回の 成績）と ステータスの 計算 calc（もと → add → mul → conv → 上限）。**いちばん上に 効果の 書き方**。解放 unlock・カスタムは 1か所だけ setCustom・試しの ビルド applyBuild・ツリーの ポイント（はじめの TUNE.spEasy 点は spExp ずつ・そのあと spExp2 ずつ・TUNE.spMax まで。取った 点が 総数を こえて いたら 読むときに 経験を おぎなう fixPts〔ただで 点は ふやさない〕・印 sp は 点の 数え方の 版）
- saveFix.js：セーブの 手当て fixSave（読んだ セーブの 形の こわれ・いまは ない 物の id を 直して かならず 開ける 形に・build.js の loadSave が 呼ぶ）。セーブの 項目を ふやしたら ここにも 足す・点検は tools/saveCheck.mjs
- proc.js：きっかけで 動く 効果（emit・doAct・指南書 42 の 共通イベント〔attack・hit・crit・sumHit・kill・hurt＝HP に とどいた とき・blocked・barrierBreak・heal・overheal・status・move・tick・lowhp・hpCross・ultimate〕・hit の タグ〔direct・secondary・summon・属性・crit・projectile・movement〕・効果の tags／notTags・perAtk〔攻撃ID ごと〕・gen〔世代〕・act.max〔何体まで〕）・当てる dmgFoe（会心・属性・HP吸収）・こおる freeze・毒 poison／dot・回復 healP（あふれは overheal）・バリア addBarrier・毎こま updProc（時間・歩いた・HPが 少ない・疾風・あとで 動く）・成績 ctx.REP。連鎖は TUNE.chainMax 段・1こま TUNE.procBudget まで
- describe.js：効果の データ → 説明の 文（data/words.js から）・条件が たりない 効果の ひとこと needNotes（弾が ない・召喚が ない）
- sled.js：ソリ（勢い P.mom・動いている あいだの 体あたり ram〔タグ movement〕・しぶき・ふつうの 攻撃の 勢いボーナス sledBonus）
- summon.js：召喚の こぺん（むれ描き 1つ・召喚数まで・つつく）
- penguin.js：ペンギンの 形（設定画 17：たまご型の ボクセルを InstancedMesh 1つ・表面の 箱だけ・φ と t で 色〔おなか・顔・頭の 黒の さかい・ほお〕・目は 体の ボクセルに 黒を ぬる〔出っぱらない・eyeCells〕と 平たい ハイライト・とじた 目〔白で おおって shut へ・blink ー・squint ＞＜〕・くちばし・ひれ・足・杖の 先の 光 pg.tip）・装着点 rig（指南書 44：pg.S の head_top・face・neck・torso_front・back・acc_1／acc_2・wing_R_grip／wing_L_grip・foot_R／foot_L・torso・head〔論理の 頭〕。数は data/models.js の PENGUIN.sock）・つける attach(pg, 装着点, fn)・確かめの 点 showSocketsと 装備の 見た目 dress（旅人 cloth＝赤い マフラーの 輪と なびく 尾・ななめがけの ベルト・留め具・腰の ポーチ／none＝素体）。必殺技の 準備の 金の ふち（体を 少し 大きく して 先に 描く hull）・きらめき・ダウンの 星。体の 表面の 点 surf(φ, t)
- poses.js：ポーズ posePenguin（指南書 38。下半身〔歩き・前かがみの ばね・曲がる 慣性〕と 上半身〔ひれ・武器・ひねり〕を 重ねる。待機の まばたき・首かしげ・持ち直しは 1羽ごとに ばらばら pg.L・呼吸・速さで 歩はば・武器ごとの ため ch〔剣 ひく・盾 胸へ・杖 先に 光 pg.tip・弓 ひく〕と 攻撃 sw・被弾 hurt〔目 ＞＜〕・盾で 受ける guard・必殺技の ため spW → 解放 spR・ダウン・起きる getup・すわる sit〔冒険終了〕・帰還 cheer・拠点で 武器を 前に hold）。部品の 回転と 大きさだけ。主人公・拠点・店主・アイコン・見本で 同じ
- tools/zfight.mjs：同じ 面に 重なる 箱（ちらつきの もと）を さがす（武器・アイコン・こぺん・防具の かざり）。形を 足したら 走らせる
- gallery.js：見本の ページ（調整パネルの「見本」・?scene=pose 動き／pose2 しぐさ／foe 敵の くりかえし／bosses ボスと 共鳴の 中ボス／foe3 新しい 敵／foe4 通常世界の増援と骨兵／foe2 予告〔予備動作で 止める〕／gear 武器／rig 装着点〔店主と 旅人に 色の 点〕。&gt=秒 で 時間を 止めて 撮る）。浮き島に 2列 × 3段。名前は #gal。下の ボタンは GAL_LABEL（名前の 表）から PAGES の ページ ぜんぶを 作る（横スクロール・もどるは 右に 固定）
- foelook.js：敵の 見た目の 動き foeMotion（こま 7つ〔data/foes.js の foeFrames〕・はずむ・飛ぶ・はねる・しぐさ・予備動作・攻撃・もどり・よろめき・たおれ方 roll／pop／flip／crumble。返す：こま・高さ・つぶれ・rx rz ry・前への ずれ oz）・むれ描きの 部品 foeParts（こまの ビット）・色 foePal・見本用の 1体 foeModel（くりかえし か 形で 止める）
- foecast.js・data/foes3.js：通常6世界の群れに1枠だけ追加の敵を混ぜる（data/tune.js の RAID）。詠唱で狙いを固定して三方向弾・地面攻撃・召喚。術者を倒したときに消える骨兵には撃破と報酬なし。点検は python3 tools/foetest.py。
- foeact.js：敵の 攻め方（walk → wind 予備動作 → hit → rec。tryAttack・stepAttack〔はさむ・刺すは 前の 扇・たたきつけは 地面の 予告 warnFx と まわり〔予告を 出した 中心 e.ax／e.az で 当てる・構えで 止まる〕・突っこむ／とびかかる／はねるは 攻撃の あいだに ぶつかったら〕・イノシシの 踏み鳴らし stomp・同じ 音を かさねない snd・近くだけ close）。当たるのは 攻撃の ときだけ
- base.js：拠点の ページの 行き来（UI.page・nav／back）・タップの ふりわけ・つけかえ put・解放 doUnlock（お店だけ・きらきら burst・店主が よろこぶ）・ツリーの 取得・下から 出る 板（ステータス・素材・前回の 成績）・お知らせ toast・2度押しで 決める arm2（前の 押下から TUNE.armGap 秒 あけた 2度目だけ・連打では 決まらない。冒険を終了・持ちかえる）・画面が かわって TUNE.calmSec 秒は タップを 受けない・そのあとも 連打〔TUNE.mashGap より 短い〕は 受けない calm／calmed・3D を どこに 描くか stageInfo（mode・ぼかし・置く 所・着せる 装備・ポーズ）・成績 summarize／repHtml。ページ：home ホーム／gear 装備／chg 変更の 一覧／det くわしく／cus カスタム／tree スキルツリー／shop お店／go 出撃／diff 開始難易度／set 設定／res 冒険の あと。素材で 解放するのは お店だけ（12/15）
- basepages.js：（開始難易度は SAVE.unlock まで・冒険の あとは 帰還成功／冒険終了と 救済枠の えらび）ホーム（ロゴ・ペンギン・装備／スキルツリー・出撃・右上の 歯車）・出撃（ソロ／ペア〔通信の あとで〕）・開始難易度（いまは 最初から だけ）・設定（効果音・スティックの 濃さ・エフェクト軽減・体色。一時停止の 中でも 同じ setPage(true)）・冒険の あと（冒険終了・到達ロール・撃破・獲得ポイント・持ち帰った 素材・戦闘詳細）
- pagegear.js：装備（四すみの 枠と カスタムの 点・スキル 3つと 必殺技・えらんだ 枠・店主 4人）・変更の 一覧（いま つけている 物・武器の 種類の タブ・一覧・えらんだ 物の 欄と 比べ）・くわしく（つけた 姿・数字の 行・装備時の 比較・カスタム 2つ）・カスタム（穴 2つ・共通カスタムの 一覧・発動効果）
- pageshop.js：お店（上に 舞台と 店主の ひとこと〔控えめな 1行の 字幕・入った とき／解放した ときだけ 数秒〕・2段 ちょうどの 一覧〔9こ 以上は 下を うすく〕・タブ・一覧・必要素材・解放）・スキルツリー（縦 5本・ひし形・道ごとの 色 PATH_C）
- starter.js：はじめての 画面（セーブが ない ときだけ・武器 6本 → スキル 4つの 2段。表は data/starter.js の STARTERS・STARTER_SKILLS。いまの えらび FIRST・見た目 starterShow・押した 物 starterTap〔段が かわった 直後の 2度押しは 受けない〕。出撃で build.js の firstSkill＝えらんだ スキルだけ 持つ・のこりは スキル屋で 買う。点検 tools/starterCheck.py）
- spfx.js：必殺技の 見た目（大地の衝撃・白銀の息吹・星降り・一点突破・無彩の奔流・極光の調べ・精霊大行進）。効果は proc.js の doAct（frost・strike・smite・multi・march・aurora）・表は data/kit.js の SPECIALS
- ui46.css：全画面 共通の 見た目（指南書 46 の 鍛冶屋を 広げた 物・base.css の あとに 読む）：すきま --gx／--gv・角 9 と わく・えらんだ 枠・金の 八角ボタン・下の 板。**どの 画面でも 同じに する 物は ここ**・画面ごとの 並びは base.css・お店の 画面は atelier.css
- atelier.js：指南書 46 の お店の 画面（どの お店かは data/shops.js の ui46・ATELIER は 表を その場で 見る）。上 36% に 工房（stageInfo の data-full）・金の タブ・横 1段の 一覧（5こ目からは 横に 送る・えらんだ 品は 見える 所に）・展示（べつの 小さな レンダラーで 苔の 台座と 回る 模型・指で 回す・canvas#aShow に 写す）・必要素材（タップで シート mat＝入手先と 所持）・八角の 金の 解放。解放は 表の beat の 打点（鍛冶屋は forge.js の CLOCK の 金づち 1.2秒・押してから 0.42秒 より 先・0 は 0.42秒 あと）を 予約・待つ 字は words.js の wait → 当たった こまで base.js の finishUnlock を 1回だけ → 0.78秒で 1回転・光・火花 24。画面を はなれたら 何も 使わずに やめる。updAtelier(dt) は main.js から
- atelier.css：46 の 見た目（タブと 解放の 金の 面・八角と 内がわの 線・選んだ 枠の 金の 光・高さの 比 10:20:42:24:14・720 以下は 34%）
- base3d.js：拠点の 3D（場所ごとの 光 LIGHT〔空・地面・環境光・主光源の 色と 強さと 向き。鍛冶屋は 涼しい 昼光を 右から〕・うしろは backdrop.js の ぼかした 景色・浮き島〔草・石レンガの ふちと 刻印・つた・花と ルピナス・段々に 細く なる 石〕と ペンギン・流れる 雲・まばたき・冒険の あとの ポーズ tired／cheer・お店の 舞台は shop3d.js）。view(w, h, cy, hh, cw, mode)・upd(dt, gear, pose)
- garden.js：ホームの 朝の 島の 飾り（石門・つた・花・木・光の 粒・ホームの ときだけ 見せる）。雲は base3d.js の 不透明な 箱・朝の 遠景は backdrop.js の morning
  - settle(箱の 並び)：色の ちがう 箱の 同じ 向きの 面が 同じ 平面で 重なって いたら、小さい ほうを 少し ちぢめる（乱数で 置く 物の たまたまの 重なり＝ちらつき）。gardenBlocks と base3d.js の island の 最後に 通す
- thrift.js：熱と 電池の 節約（描く 点の 上限 pixelCap・影を 2こまに 1回 createShadowTurn・数は tune.js の THRIFT）
- backdrop.js：うしろの 景色（遠くの 雪山・谷と 川・段々の 崖・浮き島と 滝・遺跡・大木と 石の 門・雲の 海を ボクセルで）。べつの 小さな レンダラーで 1回だけ 撮る：遠景／中景／近景の 3層を 遠いほど 強く ぼかして 重ねる（被写界深度・大気遠近）。level soft（ホーム・出撃）／deep（装備・お店）／dusk（冒険の あと）。画面の 大きさ ごとに おぼえる。朝（ホーム）の 大きい 絵は softDraw（半分に ちぢめて 戻す）・ぼかさない 層は まとめて 撮る・撮ったら 描く 面を 手放す（12/17）
- shop3d.js：お店の 舞台（data/shops.js の stage → MORNING の 朝の 舞台〔鍛冶屋 forge.js・スキル屋 study.js・宝石屋 gemshop.js・必殺技屋 dojo.js〕・stage が '' の お店は 店主だけ〔bare〕・shell＝お店の 外がわの 壁と 床を 画面の はしまで）。はじめて 開く ときに 作る。react は 舞台が 持って いれば それ（なければ ぴょん）
- study.js：スキル屋の 朝の 書斎（指南書 45：右の アーチ窓から 朝日〔base3d の LIGHT.scholar も 右から〕・床と 机に 日だまりを 焼く sunAt・窓辺の 紙は 明るく・左の 本棚は 一段 くらい・目地の 奥は 下地で ふさぐ・透明の 板なし）。店主は 本を めくる（本の 背を 軸に 0.7秒・終わりに 紙の 端が 一瞬 光る・3.2〜4.8秒 ごと）・日だまりの ほこり 14・地球儀。update(dt, t)・react()。カメラの わくは 鍛冶屋と 同じ
- forge.js：鍛冶屋の 朝の 工房（指南書 45：炉と 窓・床に 焼いた 接地の かげ・炉に 点の 光 1つ・炎と 火花も 不透明・店主の 金づちは 赤い 鉄の 上面 0.584 に 当たるよう 腕を 当たる 直前だけ 補正・当たった 瞬間だけ 火花）。update(dt, t) を 自分で 持つ
- gemshop.js：宝石屋の 朝の 店（指南書 45：左手前の 入口から 白い 昼の 光〔LIGHT.jeweler〕・紺の かべと くるみの 腰板・左右の 飾り棚〔カットした 石 gem／原石 crystal は 箱を 積む・稜線だけ 光る 色〕・赤い 布の 台・鏡・紫水晶の 台座・首かざり。床と かべは 12 の はば。店主が 石を みがく → 5秒 ごとに 持ちあげて きらり・棚の 石も ときどき きらり〔不透明な 十字〕・react＝台の 石が 一度 光る）
- dojo.js：必殺技屋の 朝の 稽古場（指南書 45：左上からの 朝日〔LIGHT.master〕・ふみ固めた 砂に 物の かげを 焼く SHADE・石垣と 瓦・舞台の 中の 空と 雲と 遠い 山〔光らない 色の 箱〕・垣の 向こうの 木・旗・武具の 棚・わらの 的〔細い 行で 丸〕・灯ろう・腰かけ。店主が 構えて 3.2秒 ごとに 踏みこんで 突く・砂けむり〔不透明な 粒〕・打ちこみ台が ゆれる・react＝すぐ 突く）
- keepers.js：店主ペン 4人（衣装は 装着点に attach：鍛冶屋 帽子 head_top・前掛け torso_front・えり neck・金づち wing_R_grip／スキル屋 フード・丸めがね face・ローブと 本 torso／宝石屋 ターバン・ブローチ・ベスト・宝石／必殺技屋 白い まゆと ひげ face・髪 head_top・道着 torso）・動き animKeeper・似顔絵 keeperPortrait（icons.js の keeper:〇〇）
- glyphs.js：ボタンの 線の しるし（もどる・歯車・一時停止・振り直し・かぎ・チェック など）。物の 絵は ボクセルの アイコン
- icons.js：ボクセルの アイコン（店主の 似顔絵 keeper:〇〇 も）（模型を 小さな べつの レンダラーで 撮る・とまる 物は 1まいの 絵を おぼえる・回る 物は canvas.live に 毎こま 描く updLiveIcons）。模型は data/iconmodels.js（武器は models.js・防具は ペンギンに 着せる・世界は 小さな 浮き島 world:〇〇＝3択の カードの 絵）・iconImg／iconSpin／iconURL。形の 品は id を iv として わたし、品ごとの 部品（data/voliconvars.js の IVAR）を 足す・こぺんは MINI に iconmodels の MINI_VAR の 小物を 足す
- volume.js：こまかい ボクセルの 立体（指南書 47）。レシピ（data/volumes.js）→ おもての 面だけの 形 1つ（かくれる 面なし・奥まった 面は 暗く・色の 微差は 座標から）。volMesh（アイコンと 展示）・weaponParts（手に 持つ 武器＝箱の 模型と 同じ 大きさ・握りに 合わせる。レシピが ない 物は 箱の まま）。アイコンの むきと 回し方は icons.js の volIcon／spinIcon。volCells は o.iv で 品ごとの アイコンの 部品（IVAR）を VARIANT の あと・かざりの 前に 足す
- seam.js：左右の さかいの 光る 金の 線（くずれる 警告で 赤み）
- base.css：拠点・一時停止・冒険の あとの 見た目（36 の 共通トークン：金の ボタン .gold・チャコールの ボタン .glass・カード .card・下の 板 .pnl・つまみ .rng・スイッチ .sw2）
- terrain.js：島の ふちは 石レンガ（段ごとに ずれる・dims.js の rim）と たれる つた（氷原は 雪）・石の アーチ（草原・柱 2マスは 通れない・あいだは くぐれる・dims.js の arch）・砂の ななめの さざ波（ripple）。片側の 並び buildSide（並びは はば W・さかいは split〔行ごと〕で 相手側は OTHER・1マスを TUNE.res × res の ボクセルに）。島は でこぼこの 楕円（ゆるい 波＋ノイズ＋ところどころ 欠ける・ふちの 外に 浮かぶ かけら）。コースの 表情：北に 小高い 山（K.HILL・dims.js の hill：草原 木の 丘・砂漠 台地・氷原 雪山）・南に 池（K.WATER）と 奈落へ 落ちる 滝（feats.falls）・岩山（K.MOUNT）。まん中から 行けない 地面は 山に する。地面の 色は ノイズの まだら・池の ほとりは しめった 色・岩山と 山の そばは かげ。blocked：0 歩ける・1 通れない・2 地面なし・3 水（弾は 通る）
- noise.js：なめらかな ノイズ・色を くらく dark・まぜる mix
- ground.js：地面の 止まっている ときの 形（12/16・見た目は 同じで 軽く）。小さな マスに そろった 箱どうしで かくれる 面を 描かない（回した・ずらした 箱は 6面）・12行の 帯ごとに Mesh（画面と 影の 外の 帯は 描かない）・頂点の 色。makeGround → stepGround(G, ms) で 少しずつ・buildGround は 一度に。three.js の 部品を ふやさない（Float32BufferAttribute と setIndex の 配列）
- field.js：左右の 世界（side 0 左・1 右）。さかいは まっすぐ ではない：F.split（行ごとの 列・makeSplit・TUNE.seam マスまで ずれる・シードで 決まる）・どちら側か sideOf(x, z)・その 行の さかい splitX(z)。片側ごとに terrain.js の 箱を InstancedMesh 1つ（makeSide・1つずつ ほんの 少し 明るさを ずらす）＝動く とき（警告・落ちる・組み上がる）。止まっている ok の ときは ground.js の まとめた 形（still・組み上がる あいだに 1こま 3ms ずつ 作る）。こまかさ F.res は 冒険の はじめに 決める（エフェクト軽減 ctx.lite なら 2）。state：ok → warn（点めつ・ひび・のこり 3秒で ブロックが ガタガタ）→ fall（ガタガタ → 外から ばらばらの 順に はじけて 落ちる）→ gone → build（積み木のように 組み上がる）→ ok。歩けるか walkCell/walkAt/free・弾が 通れるか flyAt（演出の 箱と べつ）・あいた マス randomSpot。通れないのは 岩山だけ（3〜5マスの かたまりを 片側 TUNE.mounts こ・ほかの 岩山と ふちと まん中の 2列の となりには 置かない＝かこまれない・左右を 行き来できる。形と 色は dims.js の mount）
- roll.js：撃破ゲージ → warn（3つの 世界・えらぶ choose）→ fall（その 側の 主人公・敵・落とし物も 落ちる）→ build → 新しい 波 wave。左右 かわりばんこ・警告は いつも 3秒 以上。10ロールめは ボスを 3つから → boss（ゲージは とまる・たおすと すすむ）→ 帰還の地が かならず 入る 3択（R.post）。開始難易度 R.start
- adventure.js：黄金郷の 宝箱 spawnChests・星降る世界の 星 updStars・いる 側の 力 zoneBuff（覚醒 攻撃と 速さ・聖域 回復と 軽減）・ボス spawnBoss・共鳴の 中ボス checkReso（左右が 同じ 世界に そろった とき 1回）・たおした onBigKill（固有の 素材・加点）・帰還ポータル placePortal／updAdventure（入ると ctx.onReturn）
- player.js：主人公（形は penguin.js・ポーズに 渡す：速さの 倍 spd・向きの 変わる 速さ turnV・盾で 受けた guardT〔盾に 光〕・必殺技の ため spW と 解放の あと spR）・ビルドを 体に うつす applyLook・あるく walk（移動速度・疾風）（hold の 向き → カメラで 世界の 向き・壁に そって すべる・正面で つまったら 向きを ずらして すり抜け）・よちよち・ひれの 振り・体力と 回復（回復力）・受ける hurt（ガード → 防御 → バリア → 体力・barrierBreak／hurt を 知らせる）・バリアの 泡・たおれる setDown（'hp' か 'fall'）・必殺技が 使えると 淡く 光る・足もとの 輪
- combat.js：自動の 攻撃（とどく 相手を 先に・その 中で いちばん 近い 敵〔ボス優先は ボス → かたい 敵〕・とどく 相手が いないときだけ 向きを あわせる pick。arc＝扇の 中を ぜんぶ〔剣・大剣・盾＝前へ 進む 面の 衝撃波 pushFx〕・bolt＝弾〔杖・弓・貫通と 分裂〕・大剣の 斬撃 spawnWave）・次の 一撃までの ため P.ch（ポーズ用）・攻撃 ごとに attack を 知らせる・必殺技 special（タップ → ため TUNE.spWind 秒〔光の つぶが 集まる・動ける〕→ 解放 release〔大爆発は 外へ とぶ かけら・ヒールは 上る 光〕。data/kit.js の 技・必殺技から 始まった たおしは 待ちを ちぢめない・1回の 待ちで ちぢむのは TUNE.spCutMax まで）。12/16：射程（range・弾は その まま・近接は 半分）・投げる 武器 lob（投網・雪玉砲＝山なりに 落ちて まわり ぜんぶ・land）・もどる 弾 back（魚型ブーメラン・comeBack）・効果の 追加の 弾 extraShot・鉄球の 輪 ball・tempo（少しの あいだ 攻撃が 速い）
- wfeel.js：武器ごとの 手ざわり（data/weapons.js の wind かまえで 足が おそい・stun ひるみ〔敵の e.stg〕・combo 何回目かの 大技・cleave まとめ当て・exec とどめ・tip 先で 強い・ramp 当てつづけると 速い・still 止まって 撃つ・shake）。combat.js の updCombat と slash から 呼ぶ。ハンマーの 振りかぶりは poses.js の W.quake
- enemies.js：敵（こおる frz＝止まる・毒 psn＝0.5秒ごとに ctx.onDot・色が かわる）（data/foes.js の act：chase〔atk が あれば foeact.js の 予備動作 → 攻撃〕・shoot〔撃つ 前に ぷくっ〕・shoot は fan〔扇に 何発〕と nova〔何回かに 1回 まわりへ 輪〕volley・call〔なかまを 呼ぶ callMates〕・charge〔踏み鳴らし → 突進・当たるのは 突進だけ・大きな 突進の おわりは その 場で 止まって 予告の 中心 e.ax／e.az に 踏み下ろす〕・見た目の 動きは foelook.js・こま 7つを 1つの むれ〔mask〕）・待機の しぐさ q・当たると よろめく st・たおれると dead 0→1 で たおれる 動き → 淡い つぶで 消える（そのあいだは foesNear に 出ない）・群れで わく pack（trickle は ためて 群れ 1つずつ・波 wave も 群れに わける）・群れは 気づくまで うろうろ（TUNE.aggro の 近さか 当てられたら 群れごと 向かってくる）・ならびの 表（1マス ごと）で 近くだけ 見る foesNear/nearest（敵の 半径も 足すので、マスの はんいは いちばん 大きい 半径 rmax ぶん 広げる）・当てる hitFoe・くずれた 側は 落ちる fallSide・敵の 弾。形ごとに むれ描き 1つ
- drops.js：落とし物（ぽんと 出る → すいよせ → ひろう・めずらしい 物だけ 1行）・くずれた 側は 落ちる fallDrops
- fx16.js：戦いの エフェクト（設定画 16）：無属性の 白い 細い 弧と かけら arcFx・炎（橙の 弧・火の粉・燃える 敵 burnFx・こげ跡 scorch。いまは こはくの 大剣と 大爆発）・回復の 緑の 二重の 輪と 十字と 葉 healFx・毒の もや・バリアの 六角の ドームと ひし形の 輪 makeBarrier（半球は 自分で 作る）
- fx3d.js：影と エフェクト（板の むれ描き decals・tex は fx16.js も 使う）。盾の 押し出し pushFx・敵の 大きな 攻撃の 地面の 予告 warnFx。砂と 雪の 足あと（dims.js の prints・5秒で うすれる）・足もとの まるい 影（主人公・敵・落とし物）・剣の 三日月 slashFx・輪 ring（必殺技の 衝撃・たおした とき）・めずらしい 素材の 光の 柱・空気の つぶ（草原 花粉・砂漠 砂・氷原 雪）・歩く 土けむり・ほこり dust（くずれる／組み上がる）・滝の しぶきと もや・池の きらめき・くずれる 側の ほこりと かけら
- grass.js：動く 草むら（dims.js の flora）。風で そよぐ・主人公と 敵が 通ると 押されて ゆれる・剣の 扇 cutArc と 大きな 衝撃 cutCircle で 切れて TUNE.regrow 秒で 生えなおす・衝撃 blast で 外へ たおれる・花は 花びらが 舞う。片側が 作りかわると 作りなおす（くずれる 側は 落ちる・組み上がる 側は あとから 生える）。見えている あたりだけ 描く（むれ描き 2つ・影なし）
- orb.js：スティックの 白い ガラスの 玉（キャンバス 1まい・押す 向きに 虹色の 光の 波が よって うねる・うすい 虹の 膜・こさは TUNE.orbA）
- bits.js：かけら（当たり・たおした・剣の すじ・必殺技）。むれ描き 1つ
- signs.js：3つから えらぶ カード（上に 挿絵つきの カード 3まいと のこり 秒・上から どんっと 落ちて はずむ・えらぶと 金に 光って ほかは うすく・くずれ はじめると 上へ）。札の ひとこと：のこる 側と そろって 中ボスが 出る 札に「共鳴」・特別な 世界と 帰還の地に WORDS.hint
- hud.js：左上の「ROLL 07」と 細い 金の ゲージ（右上は 一時停止・main.js）・カード（signs.js）・下の 帯 note(字, アイコン)・くずれる 側の 赤み・にげて・方向の ガイド（長押しの ときだけ・画面の はしに・360度なら おしている 向きに 1つ・8方向なら 8つ）・頭の 上の 小さな 体力（へったときだけ）・めずらしい 素材の 1行・たおれた・?dev=1 の こまの 速さ。帰還の 門が 画面の 外なら はしに 金の 矢印（portalArrow・札／ボスの 名前／ヒントの 下 topEdge・札が はずむ あいだは 出さない signsMoving・キャラが 札の うらでも 画面の 中）・はじめの ヒントは 上（3択の 間は かくす）
- scenes.js：?scene= の 場面（w_左_右 その 世界で はじめる〔例 w_volcano_forest・w_crystal_gold・w_slime_star〕・拠点 home base go diff set chg det cus tree res smith scholar jeweler master・戦闘 pause hurt・fx エフェクト〔バリア・回復・燃える・毒の もや・こげ跡〕・pose foe gear は 見本の ページ・drop signs〔札〕・拠点 base sheet stats tree go・ビルドで 戦う b_plain b_shield b_mage b_summon b_amber・start walk choose danger fall build horde staff drops dead）。icons は 品の アイコンの 見本（&p=0〜4 ページ・&s=画素・&only=id,id）
- sky.js：島の 下を 流れる 雲
- sound.js：コードの 短い 音（曲は まだ）
- style.css：画面の 見た目（#vig：まわりを 少し くらく・右上から ひだまり／#stick：見えない さわる 場所〔.ring で 丸〕と 指の 所の 光の オーラ）
- boot.js：よみこみの 見はり

## game/data/（中身は ここに 1行 足して ふやす）
- tune.js：数字 ぜんぶ（仕様書の 仮の 値）と 調整パネルの 行 TUNE_UI
- stats.js：基本の 8つと とくべつな 数（もとの 値・見せ方・上限）。12/16：range 射程・focus 連続命中（proc.js の dmgFoe・敵ごとに 5回ぶんまで）・haste 自動スキルの 待ち短縮（proc.js の h.k）
- gear.js：装備（武器 7〔革の フリッパー FP01・木の ソリ SL01 を 足した〕・防具 4・装飾品 11〔変換の D22 防御→攻撃・D23 攻撃→バリア・D24 HP→召喚獣・D25 回復→攻撃・D28 防御→回復・上限 cap つき〕）・kit.js：カスタム・自動スキル・必殺技・tree.js：5本の 道・builds.js：試しの ビルド 7つ（無属性・盾アタッカー・魔法タンク・召喚・こはくの 大剣・回復フリッパー・滑走ソリ）・kit.js の スキルに 指南書 41 の S01 反響撃・S05 氷結の印・S09 自動防壁・S14 癒しの閃光・S25 小精霊召喚。12/16：武器 51・防具 17（指南書 41 の 16＋旅人）・装飾品に 遠見の水晶・双影の留め具・穿つ晶片。kit.js：カスタム 38・自動スキル 41（効果 shot・tempo／条件 sum 召喚獣が いる・still 立ち止まって いる）
- iconmodels.js：アイコンの 模型（宝石・ハート・鈴・指輪・羽・牙・十字・星・雪の 結晶・波・足あと・しずく・泡・爆発・風・うず・山・剣・矢・わかれ矢・砂時計・くつ・盾・葉・石・かけら）と id → 模型・色（カスタム・素材・ツリーの 点も）・道の 色 PATH_C。MINI_VAR＝こぺんの 品ごとの 小物（笛・旗・盾・光の輪 など）
- volumes.js：立体の レシピ（武器 13・必殺技 12。はじめの 12こは 指南書 47 の 見本の 形）・VPAL 色・WICON（武器の アイコンの むき）・HAND（手に 持つ ときの 合わせ方）・VOL_OF（スキルの id → レシピ）・WLOOK（武器ごとの 色ちがい＝2本目・3本目）
- volvariants.js：武器の 2本目・3本目の 形の ちがい（きほんの 形に 足す 部品を 武器の id で 1つずつ）。色は volumes.js の WLOOK・べつの 形に する ときは WLOOK の vol（聖印・聖典）
- volshapes.js：共有の アイコンの 形 26こ（宝石・ハート・鈴・指輪・羽・牙・十字・星・雪の 結晶・波・足あと・しずく・泡・爆発・風・うず・山・剣・矢・わかれ矢・砂時計・くつ・盾・葉・石・かけら）の 立体の レシピ。色は 品ごと（C・L・D）・むきは SPOSE。どの 品が どの 形かは iconmodels.js の ICON_OF の まま。DECOS＝ワンポイントの かざり（品の 素材の 世界の しるし：芽・サボテン・炎・氷・きのこ・結晶・星・王冠。decoOf が 必要素材から 決める・右下の 手前に つく）。12/16 品ごとの 形 23こ（いなずま・炎・ろうそく・びん・どくろ・目・王冠・ティアラ・磁石・羅針盤・種・つの・甲ら・はさみ・蜜のびん・時計・鼓動・的・袋・首かざり・留め具・砂山・丸太）を 後半に
- voliconvars.js・voliconvars2.js：品ごとの アイコンの 部品 IVAR（共有の 形に 足す・けずる 部品を 品の id で 1つずつ・世界の しるしと ぶつからない 左・上に）。小さな 部品 P（しずく・炎・十字・ハート・光・精霊・どくろ・刃・いなずま・弧）は 2 に
- volarmor.js：防具の かざりの 立体（房・とんがり帽子・肩当て・芽・とげ・ケープ）。どの 防具に つけるかは models.js の ARMOR_LOOK の vol・布や 板の もようは wear の 5つめ（penguin.js の weave）
- words.js：ことばの 表（名前・ステータス・効果の 文の かた・拠点の 字）。言語ごとに ファイルを 足せる 形
- dims.js：世界（草原・砂漠・氷原・火山・森林・結晶洞窟＋特別な 世界 cat adv〔スライム大発生 burst・覚醒領域 buff・癒やしの聖域 buff〕／treasure〔黄金郷 chests・宝石の楽園 rareMul・星降る世界 stars〕＋帰還の地 home〔special・peace〕）・3択の 重み CHOICE_W・星のかけら SPECIAL_MATS。色・かざり・世界で 色を かえる 敵（いまは きのこ）・わく 敵の 重み（草原 ハチ・イノシシ／砂漠 フェネック・砂サソリ／氷原 雪うさぎ・氷ゴーレム＋きのこ 少し）・島の ふち rim・アーチ arch・さざ波 ripple・素材
- bosses.js：ボス 3（大角イノシシ・砂嵐の大フェネック・雪山の巨人）と 共鳴の 中ボス 6（溶岩の大甲虫・森の大ふくろう・水晶の大がに・ハチの女王・巨大砂蠍・雪の大うさぎ）の 世界・固有の 素材・加点、救済枠 rescueSlots、開始難易度 STARTS
- foes2.js：火山・森林・結晶洞窟の 敵（溶岩甲虫・火の精霊・若葉の精・フクロウ術師・結晶カニ・結晶の精）と スライム・宝箱（act idle・loot）
- foes.js：（foes2.js を まぜる・ボスと 中ボスは いちばん 下で もとの 敵を 大きく boss()）敵の 行動と 形（設定画 10：イノシシ 突進・ハチ 飛ぶ・砂サソリ かたい・フェネック 速い・雪うさぎ はねる・氷ゴーレム 大きく 遅い・きのこ 撃つ）。こま A／B（model・model2）と poses（wind 予備動作・hit 攻撃・quirk しぐさ・wind2／hit2）・攻め方 atk（指南書 38：ハチ 突っこむ・サソリ はさむ と 尾で 刺す〔1回おき〕・フェネック とびかかる・うさぎ はねて ぶつかる・ゴーレム たたきつける）・しぐさ quirk・たおれ方 die・色 pal・動き look。こまの 並び foeFrames
- weapons.js：武器の 種類（剣・大剣・杖・弓・盾・フリッパー twin〔左右 かわりばんこ〕・ソリ sled〔glide：勢いと 体あたりの 数〕の 動き・mult・形）。12/16：鉄球 ironball・投網 net・雪玉砲 snowcannon・魚型ブーメラン boomerang で 17系統 ぜんぶ
- models.js：かざり（ルピナス・石の 小片も）・ペンギンの 寸法と 色（PENGUIN）・武器（設定画 13：鉄の 剣・鉄の 盾・樫の 杖・木の 弓・こはくの 大剣）・防具と 装飾品の 見た目・こぺん・落とし物・かけら・弾・矢・斬撃の 形

## docs/review/（GPT の 見る係・読むだけ）
- GPT.md ChatGPT の プロジェクトの「指示」に 貼る 文・FORMAT.md 返事の 形・NOW.md いま 見てほしいこと（PR ごとに 書きかえる）・RULES.md いまの 決まり・shots/ スクショ（webp）

## tools/
- check.mjs：マスターデータの 点検（node tools/check.mjs：参照切れ・名前と アイコンと 入手先の ぬけ・負の 重み・手に はいらない 素材・知らない きっかけ・変換の 上限・試しの ビルド）
- saveCheck.mjs：セーブの 手当ての 点検（node tools/saveCheck.mjs：こわれた セーブ 19とおりが 開ける 形に なる・ふつうの セーブは 変わらない）
- buildLab.py：ビルドの 実測（17系統 × 16の 型を 本物の 戦闘で 早回し・囲まれ／1体／受けた量の 平均。数を 変えたら 回す・約 5分・--x で 強そうな 組み合わせ）
- look.mjs：見た目の 点検（node tools/look.mjs：石門が めりこまない・お店の 舞台は 1つだけ 見える・金づちが 金床に 当たる）
- shopcheck.py：お店の 点検（python3 tools/shopcheck.py・--try <お店> で 表を かえずに 46 の 画面で）。ズームが 鍛冶屋と 同じ・舞台の すきまから うしろが すけない（うしろを 赤紫に）・タブと 一覧と 素材の すきまと はしの そろい・半分 のぞく 品なし・最後の 品も 見える・はみ出し・解放の 字・展示・5段の 並び・連打で 1回・離れたら 使わない。決まりの 本は docs/SHOPS.md
- shot.py：場面の スクショを ならべる（python3 tools/shot.py start choose …）→ tools/out/shots.png
- uiAudit.py：UI の 見た目を 数で 点検（はみ出し・切れた 字・思わぬ 改行・中心の ずれ・行の ずれ。場面 × 4つの 画面の 大きさ・--shots で tools/out/ui/ に 2倍の スクショ・--click で 板を 開く）。mid と wrap は 目で 見て 決める（アイコンつきの 札は ひっかかりやすい）
- voxelAudit.py：ボクセルの アイコンの つきぬけ 点検（品ごとの 部品 IVAR・VARIANT が もとの 形を ぬりかえて 反対がわにも 出ている 所。わざとの 物は 道具の 中の OK の 表・直すときは 線を 短くするか b.soft = 1〔game/volume.js＝もとの こまを ぬりかえない〕）
- wearSheet.py：こぺんに 防具・武器を 1つずつ 着せて 大きく ならべる（python3 tools/wearSheet.py armor|weapon [--pose idle|atk|run|guard] [--only id,id]・id の 頭に @ で 武器の 側から）→ tools/out/wear_*.png。めりこみ・浮いた 飾りを 目で 見る
- preload.mjs：読みこみの 先読み（index.html の modulepreload の 行＝game/main.js から たどれる モジュール ぜんぶ。.js を 足した・消した・import を 変えたら `node tools/preload.mjs --write`。書かずに 回すと 点検だけ）
- perf.py：重さ（描く回数・三角・1こまの 計算）
- slim-three.mjs：three.js を 小さく（新しい T.〇〇 を 使ったら cd tools && npm i && node slim-three.mjs）
