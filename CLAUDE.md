# world-reroll（WORLD REROLL・仮）

**作業の 前に docs/WORK.md を 読み、開いて いる PR の 一覧を 見る**（GPT との 共同の 作業場・code-rules の I。いまの リーダーと 決まりを 見る → 開いて いる PR の 題・本文の「さわるファイル」は さわらない → 始めたら 早めに PR を 出す〔とちゅうでも よい・本文に「さわるファイル」・終わったら「受けわたし」〕。docs/WORK.md には PR ごとに 書かない＝同時の PR が ぶつかって 自動の マージが 止まる。枝は claude/…）

**マージ（12/24〜）**：PR を 出すと 自動の 点検（Actions・check.yml）が main と 合わせた 形で 回る。GPT の ふつうの PR は 印（本文の「自動マージ：する」）で マージの 係が 入れる＝Claude を 通さない。**大事な 所（docs/GUARD.md）を さわった GPT の PR は Claude が 見る** → よければ その PR の 本文に「大事な所：見た（Claude）」を 足す。Claude の PR は 今までどおり「ここでマージして」で 手で（点検が 緑なのを 見てから）か、同じ 印で。点検は 手元でも `node tools/ci/run.mjs quick｜screen --only <名前>`。.js を 足したら `node tools/preload.mjs --write`、新しい 画面の 点検は tools/checks.txt に 1行

1〜2人の リアルタイム協力 ハクスラ（縦持ちの ボクセル・ペンギンの 冒険者）。左右に 分かれた フィールドの 片側だけが くずれて 作りかわる（ワールドリロール）。担当の チャットは【reroll】・記号は reroll。夜の 作業には 回さず、チャットで その場で 進める（12/15 しょーくん）。

## まず読む
- docs/MAP.md（地図）→ 検索 → その範囲だけ 読む → Edit で 変わる 所だけ 直す。大きい ファイルを 丸ごと 読まない・書き直さない
- 仕様と 決まりは、プロジェクトの 資料 claude/reroll-spec.md（仕様書 v0.1 の 写し）と claude/reroll-game-idea.md（いまの 状態・決まり・次）

## 作りの決まり
- 数字は game/data/tune.js の 表だけ。しょーくんは ?dev=1 の 調整パネルから「WORLD REROLL の調整 {…}」を 貼ってくる → その 数字を 表に 写す
- 中身（世界・敵・武器・装備・カスタム・スキル・ツリー・形）は game/data/ の 表に 1行 足して ふやす（効果の 書き方は game/build.js の いちばん上・名前は data/words.js）。ゲームの 直しで engine/ を 読まない
- 確かめは tools/shot.py（?scene=… の 場面を スマホの 大きさで 1枚に ならべる）と tools/perf.py。遊んで 待たない
- お店の 見た目（指南書 45 の 朝の 舞台・46 の 画面）を 広げる ときは docs/SHOPS.md の 手順・表は game/data/shops.js・点検は tools/shopcheck.py
- 1ファイル 400行まで。絵は コードだけ（箱を 積む）。base64 を 埋めこまない
- 出口は index.html＋assets/（three.js も assets/ に 置く・CDN に しない）
- たくさん 出る 物（敵・弾・落とし物・かけら）は engine/swarm.js の むれ描き。地面は 片側ごとに InstancedMesh 1つ（動く とき）・止まっている ときは game/ground.js の まとめた 形（かくれる 面なし・帯ごと）
- 仕様書の「確定方針」は 変えない（レベル・強化値・性能の 抽選は 入れない・ソロと ペアで 同じ 冒険）
- 公開の リポジトリなので、ほかの ゲームの 名前や「〇〇風」を、コード・コメント・issue・PR に 書かない

## GPT の 見る係（12/15〜・docs/review/）
- GPT は 読むだけ（コードを 直さない）。PR を 出すたびに docs/review/NOW.md を 書きかえる（版・PR・変えたこと・見てほしいこと・質問・スクショは docs/review/shots/ に 軽い webp）
- 決まりが ふえたら docs/review/RULES.md に 書きたす。GPT の 返事（FORMAT.md の 形）は しょーくんが 貼る → 1つずつ 確かめ・ねらいに 合わない 案を 外して 見せる → えらんだ 物だけ 直す
