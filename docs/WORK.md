# 作業板（Claude と GPT で共用・始める前に読む・書く）

決まりの本：プロジェクトの資料 claude/code-rules.md の I。GPT は AGENTS.md・Claude は CLAUDE.md から ここへ来る。

## いまのリーダー
- **Claude（Fable）**（12/16〜）← しょーくんが決める。リーダーが根幹（設計・中心のコード）を持つ。もう片方は持ち場をもらった所だけ作るか、見る係

## 持ち場（さわっている所）

| だれ | 何 | さわるファイル | 枝・PR | いつから |
|---|---|---|---|---|
| GPT | （いま）敵と 戦闘：通常敵の 追加・造形・攻撃・召喚と 検証 | game/enemies.js・game/foe*.js・game/data/（foes*・tune の RAID）・tools/foe* | gpt/… | 12/16 |
| GPT | 開始ロールの難易度・報酬と選択画面 | game/（base・basepages・base.css・main・roll・enemies・drops・adventure・hud・foecast・difficulty*・data/（bosses・tune・words））・tools/difficulty* | gpt/roll-difficulty・PR #42・受けわたし：仮倍率を装備追加後に実機検証 | 12/16 |
| Claude | （いま）装備と スキルの 見た目：指南書 47 の 立体（武器 13・必殺技 12・共有の 形 26）。つぎは 防具の 着た 形 | game/volume.js・game/data/（volumes・volshapes）・game/icons.js・game/penguin.js の 武器と 防具の 所 | claude/shapes47 | 12/16 |

持ち場は 固定の 分担では ない（12/16 しょーくん「今 手が 空いてる 所に 当ててるだけ・四角四面に 横割りしない」）。いま だれが どの ファイルを さわって いるかを 書くだけ。

## 受けわたし（次の人へ）
- 12/16 GPT PR #32 通常敵6種を マージ。見本 ?scene=foe4・ロール7以降の召喚頻度と火つぼの予告の見やすさを実機で確認。調整は game/data/tune.js の RAID。
- GPT PR #36 指南書48の大型12体。?scene=titan と ?scene=guardian。#34 併用時も大型は #36 を優先。直進の接地と戦闘生成・凍結・消去を点検。
- 12/16 GPT PR #37 戦闘UIとコース。ホームと戦闘の面・角・選択枠は ui46.css で共通化。?scene=walk・choose・loot・w_volcano_forest。通常6＋特殊6は目印にも当たりあり、帰還の地は道だけ。node tools/battleCheck.mjs で104通り確認。端末でカード選択と移動の同時操作、密集時の退路を見てほしい。
- 12/16 GPT PR #42 開始ロール＝難易度。game/data/tune.js の DIFFICULTY に仮倍率。python3 tools/difficulty.py で解放・帰還・報酬を確認。装備追加後にロール30以降のボス討伐時間、素材毎分とSP上限到達を見てほしい。
- 12/16 #27 ボス 6体・#28 武器 13系統・#29 この 作業場・#30 防具 6／装飾品 11／自動スキル 10・#31 ホームの ちらつき・#33 全画面の UI を 鍛冶屋の 部品に（game/ui46.css）を マージ
- 12/16 #35 必殺技 13こ・#34 敵の 造形（GPT）を マージ。指南書の のこり：宝石屋と 必殺技屋の 45 の 舞台・47 の 立体の のこり（防具・自動スキル・装飾品）・48 の イノシシの 関節。BGM と ペア通信は あと
- 12/16 GPT PR #34 通常敵6種・ボスと中ボス全12体の造形。見本 ?scene=friends／lords／elites。#32 併用の戦闘点検済み。

## しょーくんに聞くこと
- 

## 決まったこと（新しい順・5行まで。古いのは docs/review/RULES.md へ）
- 12/16 共同の 作業場を 置いた。いまの リーダーは Claude（Fable）
- 12/16 枝は Claude＝claude/…・GPT＝gpt/…（この 日より 前に 作った feat/… などの 枝は その まま）
