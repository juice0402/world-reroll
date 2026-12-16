# 作業板（Claude と GPT で共用・始める前に読む・書く）

決まりの本：プロジェクトの資料 claude/code-rules.md の I。GPT は AGENTS.md・Claude は CLAUDE.md から ここへ来る。

## いまのリーダー
- **Claude（Fable）**（12/16〜）← しょーくんが決める。リーダーが根幹（設計・中心のコード）を持つ。もう片方は持ち場をもらった所だけ作るか、見る係

## 持ち場（さわっている所）
- GPT（12/16 17:39 JST）ソロ実戦・耐久・視認性の検査と記録・退避案内とHPの重なり対策（game/main.js（北端の表示範囲）・game/data/tune.js（北端の余白）・game/hud.js・game/ios.css・tools/soloField*・docs/soloField.md） gpt/solo-field-test・PR #58・受けわたし：docs/soloField.md のボス時間、回復型と横向きの表示を確認。
- GPT（12/16）PR #53 横断デバッグ（tools/atmosAudit.py・game/base.css・guide.css・ui46.css・results.css） gpt/dimension-results・PR #53・受けわたし：17画面×4幅とリロールの検査は tools/atmosAudit.py。
- GPT（12/16）PR #53 追加点検・閉じ目の側面と称号行（game/penguin.js・results.css・basepages.js・tools/atmosCheck.py） gpt/dimension-results・PR #53・受けわたし：18防具・4表情を点検済み。実機で喜びとまばたきを確認。
- GPT（12/16）世界の空気・リザルト・称号ヒント（game/fx3d.js・atmos*・data/atmos*・result*・basepages.js・guide.js・main.js・data/tune.js の AIR・index.html・tools/atmos*） gpt/dimension-results・PR #53・受けわたし：実機で環境演出と帰還時の見やすさを確認。
- GPT（12/16）拾い物の淡い光（game/festivalModels.js・game/data/tune.js・tools/festivalGlow.py） gpt/roll-festival・PR #51・受けわたし：実機で明るい地面の視認性を確認。
- GPT（12/16）PR #51 追加作業・混雑時の演出最適化と立体アイテム（game/festival*・bits.js・fx3d.js・main.js・sound.js・data/tune.js・tools/festival*） gpt/roll-festival・PR #51・受けわたし：実機で拾い物と予兆の見やすさを確認。
- GPT（12/16）突発イベント・オーブ・宝箱・カットイン（game/festival*・game/data/festival*・data/tune.js の FEST・main.js・roll.js・drops.js・player.js・combat.js・tools/festival*） gpt/roll-festival・PR #51・受けわたし：実機でROLL 02の回収と高ロールのテンポを確認。
- GPT（12/16）ホーム・画面遷移・操作のアニメーション（game/uiMotion.*・base・base3d・main・UI_MOTION・index.html・tools/uiMotion.py） gpt/ui-motion・PR #43・受けわたし：実機でホームの寄りと出撃のテンポを確認。

- GPT（12/16 19:54 JST）組合せの連鎖・装備での確認（game/build.js・base.js・index.html・synergy*・data/synergy*・data/tune.js・tools/synergy*） gpt/build-synergies・PR #64・受けわたし：装備→能力・連携で成立条件を確認。回復特化と3連携同時の火力・小画面表示は合同点検で。
- GPT（12/16）武器の連携一覧と#69の説明を両立（game/base.jsの#64追加部分） gpt/build-synergies・PR #64・受けわたし：連携とアイテム詳細の分岐を独立
- GPT（12/16）新武器4系統の接続（game/data/synergy.js・tools/synergyCheck.mjs） gpt/build-synergies・PR #64・受けわたし：武器種側のlinksで強化先を追加。
- GPT（12/16 21:35 JST）段階入荷に合わせて連携一覧を絞る（game/synergy.js・tools/synergyCheck.mjs） gpt/build-synergies・PR #64・受けわたし：入荷済みの品だけで成立できる連携とヒントを確認。

| だれ | 何 | さわるファイル | 枝・PR | いつから |
|---|---|---|---|---|
| GPT | 全体進行・連打・iOS復帰回転と表示点検 | game/main.js・base.js・atelier.js・ios*・style.css・sound.js・index.html・tools/ios* | gpt/ios-audit・PR #55・受けわたし：実機でホーム復帰、横向き、音声と発熱を確認 | 12/16 |
| GPT | 敵・素材図鑑と称号 | game/guide*・game/data/guide*・basepages.js・main.js・hud.js・index.html・tools/guide* | gpt/field-guide・PR #47・受けわたし：実機で図鑑と頭上表示を確認 | 12/16 |
| GPT | レア個体・希少世界・大型演出と効果音 | game/rare*・guideRecord.js・data/rare*・data/（tune・dims・foes・guide・battleCourse）・roll.js・adventure.js・main.js・signs.js・impact.js・tools/rare* | gpt/rare-encounters・PR #50・受けわたし：実機で出現頻度と界主SEの音量を確認 | 12/16 |
| GPT | （いま）敵と 戦闘：通常敵の 追加・造形・攻撃・召喚と 検証 | game/enemies.js・game/foe*.js・game/data/（foes*・tune の RAID）・tools/foe* | gpt/… | 12/16 |
| Claude | （いま）装備と スキルの のこり：射程・連続命中・防具 7・自動スキルと カスタム・武器 4系統（鉄球・投網・雪玉砲・魚型ブーメラン）・必殺技屋の 店主 | game/combat.js・proc.js・dojo.js・describe.js・poses.js・icons.js・enemies.js（slw の 1行だけ）・game/data/（gear・kit・weapons・stats・words・models・volumes・iconmodels） | claude/finish | 12/16 |
| GPT | 通常敵の描画とメモリの軽量化・計測 | game/enemies.js・game/foeBatch.js・tools/foePerf.py | gpt/battle-perf・PR #44・受けわたし：実機で初出撃と密集戦を確認 | 12/16 |
| GPT | 開始ロールの難易度・報酬と選択画面 | game/（base・basepages・base.css・main・roll・enemies・drops・adventure・hud・foecast・difficulty*・data/（bosses・tune・words））・tools/difficulty* | gpt/roll-difficulty・PR #42・受けわたし：仮倍率を装備追加後に実機検証 | 12/16 |

持ち場は 固定の 分担では ない（12/16 しょーくん「今 手が 空いてる 所に 当ててるだけ・四角四面に 横割りしない」）。いま だれが どの ファイルを さわって いるかを 書くだけ。
- GPT（12/16）戦闘の手応え・連続撃破・検証（game/impact.js・proc.js の dmgFoe・main.js・sound.js・data/tune.js の IMPACT・tools/impact.py）gpt/combat-impact・PR #46・受けわたし：実機で強打の間と密集時の視認性を確認。

## 受けわたし（次の人へ）
- 12/16 Claude 装備の 画面（claude/gear-tiles・game/pagegear.js・base.css）：スキルの 下の「えらんだ 枠」の 行を なくし、四すみの 枠に 枠の 名前・絵・品の 名前・カスタム 2つを 出す。.selrow・.chgb・.dots は 消した。浮き島の 下の 雲（game/base3d.js）は 丸い かたまりを 重ねた 箱に（光は 当てず 色で 立体に）。
- 12/16 Claude 見た目の 点検（claude/ui-tenken）：防具の タイルが 4px 下がる（調整パネルの .tr と 名前が かぶって いた）・お店の 説明の「あと ○個」が 切れる・板が すけて うしろの 字が うつる・せまい 画面の 折り返し・鉄のよろい／衛士の甲冑の 房が 浮く・盾と 杖が 体に めりこむ、を 直した。道具 tools/uiAudit.py・tools/wearSheet.py。石弓と 雪玉砲は 先を 前へ（penguin.js の wg の 向き）・ツリーの 説明の 同じ 字を 1回に。一時停止の「冒険を終了」の 幅は わざと。class 名 .tr は style.css の 調整パネルの 行と かぶるので 新しく 使わない。
- GPT（12/16）PR #53 追加：目の4箱を表情ごとに切替。称号・難易度・リロールの行と小画面のボタンを調整。Chromiumで検証。
- GPT（12/16）PR #53：全14世界の環境演出、帰還・冒険終了、既存の特殊称号5件のヒント。旅程（直近5世界）と討伐の見どころは今回のみ。再起動時の救済では省略。セーブ・成長・通信変更なし。
- 12/16 Claude 数の 調整（claude/build-balance）：変換を 弱く・バリアと 回復の 型が 動く・召喚 sumAtk .4・分裂の 2発目 splitSame .25・貫通 pierceUp・燃焼と 毒を 強く・反響撃と 会心の こだまは 一撃の ダメージから・盾を 強く・毒沼の指輪と 雷雲の飾り。heal の きっかけは あふれた 回復でも 動く・効果の of に bar（いまの バリア）。数を 変えたら python3 tools/buildLab.py。
- 12/16 Claude 品ごとの 専用アイコン（data/voliconvars.js の IVAR・新しい 形・こぺんの 小物）と 見本の ボタン。見本 ?scene=icons。
- 12/16 GPT PR #50 希少種10体・宵灯の庭・界主演出。game/data/tune.js の RARE は通常14%・組み合わせ32%・庭5%の仮値。札の確定時に R.rares を作るのでペア連携時は札と一緒に同期。node tools/rareCheck.mjs と python3 tools/rareCheck.py で確認。
- 12/16 Claude 装備と スキルの のこり（claude/finish）：武器 17系統・防具 16・射程 range・連続命中 focus・待ち短縮 haste。enemies.js は slw（網の 減速）の 1行だけ さわった。数は 仮＝実機で。
- 12/16 GPT PR #40 通常敵の出現・索敵を小隊化。python3 tools/foeBalance.py で配置と30秒の装備別戦闘を確認。調整は game/data/tune.js の squads・spawnGap。初期装備と育成後の撃破ペース、ボス前後の難易度を実機確認。
- 12/16 GPT PR #51 突発イベント24種・オーブ・次元の核。発生率と時間は game/data/tune.js の FEST。#50併用の作業用コピーでも両方のブラウザ検証OK。ペアでは抽選・撃破・拾得・ゲージを同期する。
- 12/16 GPT PR #51 追加。CLARITYで混雑時の表示量を制御。python3 tools/festivalBudget.pyで加算時刻と予兆を確認。雷の粒の仕様変更時はbits.jsと併せて確認。
- 12/16 GPT PR #51 拾い物6種とオーブに淡い光。LOOT_LIGHT で強さを調整。予兆・軽減・混雑時は明滅と上昇粒を停止。python3 tools/festivalGlow.py。
- 12/16 GPT PR #32 通常敵6種を マージ。見本 ?scene=foe4・ロール7以降の召喚頻度と火つぼの予告の見やすさを実機で確認。調整は game/data/tune.js の RAID。
- GPT PR #36 指南書48の大型12体。?scene=titan と ?scene=guardian。#34 併用時も大型は #36 を優先。直進の接地と戦闘生成・凍結・消去を点検。
- 12/16 GPT PR #43 ホーム・タップ・出撃と帰還。時間は game/data/tune.js の UI_MOTION。python3 tools/uiMotion.py で連続操作とOS・ゲーム内の動き軽減を確認。
- 12/16 GPT PR #37 戦闘UIとコース。ホームと戦闘の面・角・選択枠は ui46.css で共通化。?scene=walk・choose・loot・w_volcano_forest。通常6＋特殊6は目印にも当たりあり、帰還の地は道だけ。node tools/battleCheck.mjs で104通り確認。端末でカード選択と移動の同時操作、密集時の退路を見てほしい。
- 12/16 GPT PR #42 開始ロール＝難易度。game/data/tune.js の DIFFICULTY に仮倍率。python3 tools/difficulty.py で解放・帰還・報酬を確認。装備追加後にロール30以降のボス討伐時間、素材毎分とSP上限到達を見てほしい。
- 12/16 #27 ボス 6体・#28 武器 13系統・#29 この 作業場・#30 防具 6／装飾品 11／自動スキル 10・#31 ホームの ちらつき・#33 全画面の UI を 鍛冶屋の 部品に（game/ui46.css）を マージ
- 12/16 GPT PR #44 通常敵21種を一括描画。python3 tools/foePerf.py で旧方式との全コマ比較・召喚時の拡張を確認。実機で初出撃・大量召喚・再出撃のカクつきを確認。
- 12/16 #35 必殺技 13こ・#34 敵の 造形（GPT）を マージ。指南書の のこり：宝石屋と 必殺技屋の 45 の 舞台・47 の 立体の のこり（防具・自動スキル・装飾品）・48 の イノシシの 関節。BGM と ペア通信は あと
- 12/16 GPT PR #46 命中・連続撃破・大型撃破。game/data/tune.js の IMPACT で調整。python3 tools/impact.py で演出上限・軽減・時計・再出撃まで確認。実機で強打の間と敵の予告の見やすさを確認。
- 12/16 GPT PR #34 通常敵6種・ボスと中ボス全12体の造形。見本 ?scene=friends／lords／elites。#32 併用の戦闘点検済み。
- 12/16 GPT PR #47 冒険図鑑・称号。ホーム左上から開く。図鑑専用キーに保存。ペア通信対応時は game/guideRecord.js の equipped() のIDを送り、placeTitle(要素, ID, x, y, 非表示) で相手の頭上にも表示。実機で称号と警告の見やすさを確認。
- 12/16 GPT PR #55：退店時に解放をキャンセル。回転・裏移行で一時停止。tools/iosFlow.py（WebKit・--chrome）、iosLayout.py、iosShop.py、iosGPU.py で確認。OSから終了された戦闘の途中再開は対象外。

- 12/16 GPT PR #58：実戦1,069試行、耐久30分・60分、両ブラウザで帰還各100回・表示各70場面。北端で主人公が札に隠れる問題、崩落矢印、横画面、界主・共鳴HPを修正。buildLab.py の A召喚・X1・X2・X4 が13〜14点なので今回のみ別群で12点に揃えた。Claudeへ：既存の測定用構成と、ROLL 30〜50 の被弾・援軍と討伐時間の確認をお願い。戦闘の数値変更なし。

## しょーくんに聞くこと
- PR #58：ROLL 50 のボス戦は6分枠の追加12戦で6撃破、撃破時の中央値は約279秒。狙う討伐時間はどの程度か（調整前に確認）。

## 決まったこと（新しい順・5行まで。古いのは docs/review/RULES.md へ）
- 12/16 共同の 作業場を 置いた。いまの リーダーは Claude（Fable）
- 12/16 枝は Claude＝claude/…・GPT＝gpt/…（この 日より 前に 作った feat/… などの 枝は その まま）
