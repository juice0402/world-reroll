# 音の 一覧（出どころ）

決まりは プロジェクトの 資料 claude/game-art-rule.md の「音」。AI で 作った 曲なので「人が 演奏した」と 書かない・言わない。クレジットの 義務は なし。
App Store に 出す 前に、【ios】が Gemini API の 追加の 利用規約を もう一度 読む。

## 効果音
- ぜんぶ コードで 作った 音（game/sound.js ほか・engine/audio.js の tone）＝ C

## 曲（BGM・assets/bgm/）
- ぜんぶ **koe-irai・Lyria:lyria-3.5（2026-12-21 に 作った・prompt は koe-irai の 依頼書）**。ゲームに 入って いるのは ループ版（96kbps・ステレオ）
- ループは koe-irai の ループ版では なく、もとの 曲から `tools/bgmLoop.py` で 切り直した（前後 4秒と 8秒を くらべて 曲の 中の くり返しで つなぐ・12/22 しょーくん「全部 新しい 方で、うまく いってるように 聞こえた」）

| ファイル | 場面 | もとの 曲（koe-irai の out/reroll/） | 依頼書 | 切った 所（秒） |
|---|---|---|---|---|
| home-asa.mp3 | ホーム（朝） | base/home-asa_2.mp3 | requests/reroll/base.yml | 109.529–141.527 |
| home-yu.mp3 | ホーム（夕方＝冒険終了の あと） | base/home-yu.mp3 | base.yml | 62.253–135.79 |
| pair.mp3 | ペアの 部屋 | base/pair.mp3 | base.yml | 50.573–148.073 |
| gear.mp3 | 装備・ツリー・図鑑・試し斬り | base/gear_2.mp3 | base.yml | 56.935–97.287 |
| shop-a.mp3 | 鍛冶屋・必殺技屋 | base/shop-a.mp3 | base.yml | 14.884–139.799 |
| shop-b.mp3 | スキル屋・宝石屋 | base/shop-b.mp3 | base.yml | 26.03–124.115 |
| field1-a〜d.mp3 | フィールド（ボスまでの 10ロールごとに 1曲） | battle1/field1-a.mp3・field1-b.mp3・field1-c_2.mp3・field1-d.mp3 | requests/reroll/battle1.yml | 下の 表 |
| boss-boar.mp3 | 界主（大角イノシシ ほか） | battle1/boss-boar.mp3 | battle1.yml | 下の 表 |
| boss-golem.mp3 | 界主（雪山の巨人 ほか） | battle1/boss-golem.mp3 | battle1.yml | 下の 表 |

| 曲 | 切った 所（秒） | 長さ（秒） | 似て いる 度合い（前後 4秒と 8秒） | 重ね（秒） |
|---|---|---|---|---|
| home-asa | 109.529–141.527 | 32.00 | 0.666 | 0.5 |
| home-yu | 62.253–135.79 | 73.54 | 0.845 | 0.2 |
| pair | 50.573–148.073 | 97.50 | 0.903 | 0.05 |
| gear | 56.935–97.287 | 40.35 | 0.843 | 0.05 |
| shop-a | 14.884–139.799 | 124.92 | 0.577 | 0.6 |
| shop-b | 26.03–124.115 | 98.09 | 0.892 | 0.05 |
| field1-a | 31.138–82.338 | 51.20 | 0.758 | 0.2 |
| field1-b | 44.907–116.907 | 72.00 | 0.86 | 0.05 |
| field1-c | 56.03–117.727 | 61.70 | 0.69 | 0.417 |
| field1-d | 17.461–105.463 | 88.00 | 0.468 | 0.385 |
| boss-boar | 48.878–140.879 | 92.00 | 0.754 | 0.2 |
| boss-golem | 66.293–129.062 | 62.77 | 0.669 | 0.435 |

- えらばなかった 曲・作りなおした 3曲（requests/reroll/redo1.yml＝home-asa-r・shop-a-r・field1-d-r）は koe-irai の out/reroll/ に のこって いる（ゲームには 入れて いない）
