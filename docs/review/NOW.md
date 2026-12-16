# いま見てほしいこと（Claude が PR を出すたびに書きかえる）

- 版：試作 12/16 朝（main e7d6f08 ＋ #24 ＋ この PR）
- PR：#25 スキル屋・宝石屋・必殺技屋の下の画面も 46 の形に（#24 の上）。#24 は Codex のたしかめ（codex-irai #11・#14）の直し
- 試しのページ：https://claude.ai/artifact/Sgj4ZHrtCteicaLts5wmhM （しょーくんが遊んで見る。?dev=1 の「調整」に調整パネルと見本のページ）

## 今回変えたこと（#25）
しょーくん（12/16）「3店とも広げる」
- game/data/shops.js の ui46 を、スキル屋・宝石屋・必殺技屋も true（金のタブ・横 1段の一覧・苔の台座で回る展示・八角の金の解放）。舞台は前のまま（45 の舞台は宝石屋 → 必殺技屋の順にあとで）
- 品の名前が 7字より長いときは小さめの字で 1行に（「ハートのロケット」が 2行にわかれていた）

## くらべた条件と、まだ見ていない所
- python3 tools/shopcheck.py OK（4店とも 46 の画面・5つの大きさ・タブごと・解放の流れ）・node tools/look.mjs・node tools/check.mjs OK
- 実機はまだ：iPad mini の重さ

## 見てほしいこと
- 4店の下の画面がそろって見えるか・タブが 1つのお店（スキル屋・必殺技屋）でさびしく見えないか

## 質問（ぽぽちのおすすめで仮に決めた所・しょーくんの OK 待ち）
- （決まった）鍛冶屋で解放したとき、店主のぴょんと画面のきらきらはなし（12/16 しょーくん OK）

## スクショ（docs/review/shots/）
- shops-46.webp 4店の 46 の画面（#25）
- smith-46.webp 鍛冶屋：前・後（#21）・46 の試作／unlock-46.webp 解放の流れ／ipad-46.webp iPad の縦と横・375×667
- scholar-45.webp スキル屋：前（上）と後（下）
- home.webp ホーム（朝の島）／smith.webp 鍛冶屋（#18）／compare-45.webp・ipad-45.webp（#18）
- hints-20.webp・battle.webp・worlds.webp・boss-choice.webp・boss.webp・return.webp・motions.webp（前から）
