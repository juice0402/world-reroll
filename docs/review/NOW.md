# いま見てほしいこと（Claude が PR を出すたびに書きかえる）

- 版：工房の v1.0（main bfd2f3c〔#190 まで〕＋ この PR・通信の 版は 変えない）
- PR：工房に 出す v1.0（claude/kobo-v1）
- スクショ：docs/kobo/（表紙 cover.png・画面の 絵 shot1〜3.png）

## 今回やったこと
しょーくん 12/25「全部おすすめでいいよー」＝作品の 記号 penguin-reroll・「ゲーム工房にもどる」は 設定の いちばん下・表紙は ホームの ペンギンと 浮き島。
- **RELEASES.md**（v1.0）：main に 入ると、まとめる 係が タグ v1.0 を 枝 release の コミットに つける
- **「ゲーム工房にもどる」**：game/browser.js の koboRow。index.html に window.KOBO_HOME='/kobo/penguin-reroll' が ある 時だけ、設定（拠点から 開いた とき）の「もどる」の 下に 出る。一時停止の 中の 設定・アプリ・ほかの 所では 出ない
- **部屋に つながらない ときの 文**（連絡 B5）：「いまは部屋につながらないよ。ソロなら遊べるよ」（game/data/words.js の pErrNet・字だけ）
- **工房の 絵**：tools/kobo.py が 本物の 画面から 作る
- **release の 木に RELEASES.md も 写す**（tools/bundle/push.sh・司令塔 12/25：工房の 取りこみは お知らせの 文を タグの コミットの RELEASES.md から 読む）・アイコン docs/kobo/icon.png（1024）

## 確かめた こと
- `python3 tools/kobo.py --back`：KOBO_HOME あり → ボタン 1こ・押すと その 道へ／なし・`//` で 始まる 値 → 0こ
- quick・まとめた 版（tools/bundle/build.mjs → check.py）

## 見てほしいこと・質問
1. 設定の いちばん下の「ゲーム工房にもどる」は、まちがえて 押しにくいか（金の「もどる」の すぐ 下）
2. 部屋に つながらない ときの 文は、電波が ない ときにも サーバーが 止まって いる ときにも 合うか
