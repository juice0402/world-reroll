# いま見てほしいこと（Claude が PR を出すたびに書きかえる）

- 版：v1.1 の あと（main 30aaf15 ＋ この PR・通信の 版は 変えない・RELEASES.md は 足さない）
- PR：#193 アプリの 準備（claude/app-kobo）
- スクショ：`python3 tools/kobo.py --store` → tools/out/store-iphone.png・store-ipad.png（リポジトリには 置かない）

## 今回やったこと
App Store に 出す 準備（しょーくん 12/25「全部OKだよ！」＝スクショ 6枚・お店への 札・Game Center の 表）。遊び方は 同じ。
- **スクショの 場面**：`#shot=battle｜choose｜fall｜boss｜home｜gear`（game/shots.js）。game/boot.js が 自動の ためし（navigator.webdriver）の ときだけ 動かす。保存しない・サーバーに つながない・毎回 同じ 絵
- **アプリの 橋** game/appShell.js：アプリでは「引き継ぎ」（読みこみ）だけ・招待の QR は 工房の 住所・iPhone と iPad の ブラウザで ?room= つきで 開いた 人への 札（App Store の 住所が 空の 間は 出ない）・帰還の 結果で レビューの お願い
- **Game Center** game/gamecenter.js：ランキング（到達ロール）と 実績 13こ（数え方は 称号と 同じ）。docs/kobo/gamecenter.json・バッジ docs/kobo/achievements/（tools/badges.py）
- **docs/kobo/online.json**：ふたりで 遊ぶ ときの 利用規約と プライバシー

## 見てほしいこと
- 実績の 名前と 条件（docs/kobo/gamecenter.json）が ゲームの 言葉と 合って いるか
- お店への 札の 文（game/appShell.js の storeCard）

## 大事な所
- game/guideRecord.js：図鑑の 記録に pairs（ふたりで 帰還した 回数）を 1つ 足した。ない 記録は 0 として 読む・引き継ぎの ファイルの 形は 変えて いない
