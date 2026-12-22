# いま見てほしいこと（Claude が PR を出すたびに書きかえる）

- 版：試作 12/22 夜（main e5eb5b4〔#139 まで〕＋ この PR・通信 p18 の まま）
- PR：蘇生の 札を 自分だけの 層に（claude/revive-layer）
- 2台で ためす ページ：https://reroll-api.juice-juice-0402.workers.dev

## 今回やったこと
- game/pair.css だけ：#revive に `will-change:transform`、影は `filter:drop-shadow` を やめて 輪（i）と 札（b）の box-shadow に。矢印（em）だけ 影が なくなる。ほかの 見た目・動き・通信は 同じ

## なぜ
- iPad Pro（Safari・1590×983 ×2・3D ×1・画面収録なし）で、ペアの 相手が ダウン中に ふつう 43〜47fps（こまの 間 中央 16〜17ms・p95 39〜41ms）。2回 はかって 同じ
- 同じ 2回で「札と スティック なし」「札と 絵 ぜんぶ なし」は 60fps（p95 18〜22ms）。#vig なし・2D を かくす・2D を 描かない・影 なしは 効かない。JS は 1こま 2ms 前後
- 同じ 端末の ソロは ぜんぶ 60fps。ペアの 戦闘だけに 出る DOM は 蘇生の 札だけ

## わかって いないこと
- **WebKit で 札の 何が 重いかは 確かめて いない**（Chromium では 札は はじめから 別の 層で、ぬり直しは 小さい）。この 直しで 実機が 60 に もどるかは まだ

## 確かめた こと
- Chromium：札の 見た目を 前と ならべた（ほぼ 同じ）・will-change が ついて filter が ない
- tools/pairRevive.py・pairReviveEdge.py・integrationCheck.py・node tools/check.mjs・preload.mjs

## 見てほしいこと
- WebKit の LayerTree：相手が ダウン中の #revive が どの 層に 入るか、動いた ときと 字が 変わった ときに ぬり直す 面の 大きさ（直す 前と あと）
