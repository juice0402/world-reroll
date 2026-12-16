# いま見てほしいこと（Claude が PR を出すたびに書きかえる）

- 版：試作 12/17（main 578b53a ＋ この PR）
- PR：はじめから 鍛冶屋に 槍と 斧を 並べる（claude/first-stock）
- 試しのページ：https://claude.ai/artifact/Sgj4ZHrtCteicaLts5wmhM

## 今回やったこと
- しょーくん（12/17 6:54）「最初に 鍛冶屋で 買える 武器が ゼロなのは、目標の 損失に なりやすいから、斧とか 無難な 武器を 2種類ほど 並べて おこう」
- game/data/catalog.js：旅の鉄槍（ironSpear）と 斧（woodAxe）を ロール 1 の 入荷から はじめの 品ぞろえへ（はじめ 20品 → 22品・ぜんぶで 225品は 同じ）。性能・素材の 数は そのまま
- tools/catalogCheck.mjs を 合わせた（まだ 入荷して いない 品の 見本は 風の ケープ）

## 見てほしいこと
- はじめの 目標に する 武器は 槍と 斧で よいか（どちらも 素材 1〜2種類・18〜24こ）

## まだ
- 連携・新武器・手応えが 入った あとの 強さの はかり直し（buildLab・soloField.py boss）
