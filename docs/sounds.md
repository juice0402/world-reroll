# 音の 一覧（出どころ）

決まりは プロジェクトの 資料 claude/game-art-rule.md の「音」。AI で 作った 曲なので「人が 演奏した」と 書かない・言わない。クレジットの 義務は なし。
App Store に 出す 前に、【ios】が Gemini API の 追加の 利用規約を もう一度 読む。

## 効果音
- ぜんぶ コードで 作った 音（game/sound.js ほか・engine/audio.js の tone）＝ C

## 曲（BGM・assets/bgm/）
- ぜんぶ **koe-irai・Lyria:lyria-3.5（2026-12-21・12-22 に 作った・prompt は koe-irai の 依頼書）**・ジングル 2つだけ lyria-3-clip-preview。ゲームに 入って いるのは ループ版（96kbps・ステレオ）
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

## 曲の 2回目（2026-12-22 に 作った・23曲と ジングル 2つ）
- しょーくん「聞くの 大変だから、ぽぽちを 信じて 全部 一旦 OK と 言う ことに しよう・遊んでて 気に なったら 都度 言うね」→ 2本の うち、つなぎ目の 似て いる 度合いが 高い ほう（差が 0.05 より 小さければ ループが 長い ほう）を ぽぽちが えらんだ。耳では 聴けて いない
- 依頼書は koe-irai の requests/reroll/{boss2,field2,field3,special,jingle}.yml。ループは `tools/bgmLoop.py`（いちばん 短い 40秒）

| 曲 | 場面 | もとの 曲（koe-irai の out/reroll/） | 切った 所（秒） | 長さ（秒） | 似て いる 度合い | 重ね（秒） |
|---|---|---|---|---|---|---|
| boss-fennec | 界主：砂嵐の大フェネック | boss2/boss-fennec_2.mp3 | 21.107–87.107 | 66.00 | 0.813 | 0.2 |
| boss-flame | 界主：炎の大精霊 | boss2/boss-flame_2.mp3 | 10.031–112.431 | 102.40 | 0.842 | 0.05 |
| boss-sprout | 界主：森の主 | boss2/boss-sprout_2.mp3 | 38.731–115.531 | 76.80 | 0.782 | 0.2 |
| boss-prism | 界主：水晶の女王 | boss2/boss-prism.mp3 | 32.856–148.056 | 115.20 | 0.894 | 0.05 |
| king-a | 裏ボス（体力 半分まで） | boss2/king-a.mp3 | 22.059–131.641 | 109.58 | 0.866 | 0.05 |
| king-b | 裏ボス（体力 半分から） | boss2/king-b_2.mp3 | 22.175–135.116 | 112.94 | 0.682 | 0.341 |
| field2-a | フィールド（ロール 20〜39） | field2/field2-a_2.mp3 | 8.382–149.182 | 140.80 | 0.858 | 0.05 |
| field2-b | フィールド（ロール 20〜39） | field2/field2-b_2.mp3 | 18.53–151.917 | 133.39 | 0.688 | 0.366 |
| field2-c | フィールド（ロール 20〜39） | field2/field2-c_2.mp3 | 32.833–160.833 | 128.00 | 0.723 | 0.4 |
| field2-d | フィールド（ロール 20〜39） | field2/field2-d.mp3 | 26.958–124.673 | 97.71 | 0.86 | 0.05 |
| reso-a | 共鳴の 中ボス（草原・雪・森） | field2/reso-a_2.mp3 | 17.786–132.986 | 115.20 | 0.842 | 0.2 |
| reso-b | 共鳴の 中ボス（砂漠・火山・結晶） | field2/reso-b.mp3 | 20.875–123.275 | 102.40 | 0.851 | 0.05 |
| field3-a | フィールド（ロール 40〜） | field3/field3-a.mp3 | 28.352–139.978 | 111.63 | 0.752 | 0.2 |
| field3-b | フィールド（ロール 40〜） | field3/field3-b_2.mp3 | 36.525–116.436 | 79.91 | 0.855 | 0.05 |
| field3-c | フィールド（ロール 40〜） | field3/field3-c.mp3 | 51.804–171.804 | 120.00 | 0.839 | 0.2 |
| field3-d | フィールド（ロール 40〜） | field3/field3-d_2.mp3 | 52.663–148.663 | 96.00 | 0.789 | 0.2 |
| event | 突発イベントの 間 | field3/event.mp3 | 22.593–83.957 | 61.36 | 0.762 | 0.2 |
| sp-gold | 黄金郷 | special/sp-gold.mp3 | 45.256–154.667 | 109.41 | 0.881 | 0.05 |
| sp-gem | 宝石の楽園 | special/sp-gem.mp3 | 19.528–112.22 | 92.69 | 0.806 | 0.2 |
| sp-slime | スライム大発生 | special/sp-slime.mp3 | 33.46–135.86 | 102.40 | 0.774 | 0.2 |
| sp-awaken | 覚醒領域 | special/sp-awaken_2.mp3 | 11.331–146.331 | 135.00 | 0.809 | 0.2 |
| sp-sanct | 癒やしの聖域 | special/sp-sanct_2.mp3 | 35.248–127.555 | 92.31 | 0.637 | 0.577 |
| sp-star | 星降る世界 | special/sp-star_2.mp3 | 93.344–134.483 | 41.14 | 0.574 | 0.411 |
| jingle-win | 帰還成功の 画面で 1回 | jingle/jingle-win_2.mp3（Lyria:lyria-3-clip-preview） | 0–25.6（最後の 余韻で 切った） | 25.6 | — | — |
| jingle-lose | 冒険終了の 画面で 1回 | jingle/jingle-lose.mp3（Lyria:lyria-3-clip-preview） | 0–17.3（最後の 余韻で 切った） | 17.3 | — | — |
