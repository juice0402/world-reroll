# GPT（Codex）へ：WORLD REROLL（仮）（記号 reroll）
このリポジトリは Claude（ぽぽち）と GPT の共同の作業場。作るのはどちらでもよい。決めるのはしょーくん。
1. 作業の前に docs/WORK.md を読む。「いまのリーダー」と「持ち場」を見る
2. 自分の持ち場を WORK.md に1行書いてから始める（だれ・何・さわるファイル・枝・日時）。ほかの人の持ち場のファイルはさわらない（必要なら WORK.md の「受けわたし」に書いて止まる）
3. 枝は gpt/<話題>。始める前に最新の main から切る。main に直接 push しない・マージしない（マージはしょーくんが Claude のチャットで「ここでマージして」）
4. 終わったら PR を出し、WORK.md の自分の行を「PR #<番号>・受けわたし：<次に見てほしいこと>」にする
5. 守る決まり：docs/MAP.md（地図）→ 検索 → その範囲だけ読む・assets/three.*.js（自動で作るファイル）は読まない・セーブのキー（world-reroll.save.v1）と形を変えない・出口（index.html の場所・index.html＋assets/）を変えない・お金で運をまわす形を入れない
6. このゲームの作りの決まり（CLAUDE.md と同じ）：数字は game/data/tune.js の表だけ・中身は game/data/ の表に行を足す・1ファイル 400行まで・絵はコードの箱だけ（base64 を埋めこまない）・engine/ はさわらない・仕様書の「確定方針」を変えない（レベル・強化値・性能の抽選なし・ソロとペアで同じ冒険）・公開のリポジトリなので、ほかのゲームの名前や「〇〇風」を書かない
7. 確かめ：`node tools/check.mjs`（データの点検）・`python3 tools/shot.py <場面>`（スクショ・エラーなしを見る）・お店をさわったら `python3 tools/shopcheck.py`・重さは `python3 tools/perf.py start horde`
8. 企画の決まりは docs/review/RULES.md。見る係（読むだけ）のときは docs/review/GPT.md。迷ったら作らずに WORK.md の「しょーくんに聞くこと」に書く
