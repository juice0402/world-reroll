# いま見てほしいこと（Claude が PR を出すたびに書きかえる）

- 版：試作 12/23（main b8218c1〔#143 まで〕＋ この PR・通信 p19 の まま）
- PR：総合デバッグ（claude/audit-1223）
- 2台で ためす ページ：https://reroll-api.juice-juice-0402.workers.dev

## 今回やったこと
- **描く 点の 上限を 窓の 大きさに 合わせ直す**：前は 読みこんだ ときの 窓で 1回だけ 決めて いた。小さい 窓で 開いて 広げると、広い 画面を ×2 の まま 描いて いた（1590×983 で 約 625万点）。engine/pace.js が resize で 決め直す（o.max に 関数を わたせる）・game/main.js は pixelCap を 関数で わたす
- docs/MAP.md に #141・#143 の 新しい 6本（partyMark・returning・grassView・instanceUpload・data/battle/tune・data/links/tune）
- 冒険を 終えて 拠点へ もどる ときに 敵の 記録と 形を 手放す（main.js の goBase で clearFoes）
- どこからも 読まれない 書き出し 10こを 消した（fx3d.slashFx・base.basePage・base.wpnLines・roll.isBossPick・adventure.bigShown・ground.buildGround・net/foes.ackOf・data の FRAME・GEM・ELEMS）
- はかった 数と 見つけた 物は docs/WORK.md の 受けわたし

## 確かめた こと
- Chromium：390×844 ×2 で 読みこみ → 1590×983 に 広げると ×1・768×1024 で ×1.38・もどすと ×2。?scene= は ×2 の まま
- node の 点検・画面の 点検（下の PR の 本文）

## 見てほしいこと
- WebKit（iPadOS の 窓の 大きさ変え・回転）で resize が 来て、上限が 変わるか
- ほかに「読みこみの ときに 1回だけ 決めて いる」数が のこって いないか
