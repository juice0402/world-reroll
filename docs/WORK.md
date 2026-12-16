# 作業板（Claude と GPT で共用・始める前に読む・書く）

決まりの本：プロジェクトの資料 claude/code-rules.md の I。GPT は AGENTS.md・Claude は CLAUDE.md から ここへ来る。

## いまのリーダー
- **Claude（Fable）**（12/16〜）← しょーくんが決める。リーダーが根幹（設計・中心のコード）を持つ。もう片方は持ち場をもらった所だけ作るか、見る係

## 持ち場（さわっている所）
| だれ | 何 | さわるファイル | 枝・PR | いつから |
|---|---|---|---|---|
| GPT | 戦闘UI・拾得・13世界の道 | game/（orb・signs・hud・drops・terrain・field・battle*・scenes・data/tune・data/battle*）・game/style.css・game/ui46.css・tools/battle* | gpt/battle-field・PR #37・受けわたし：実機で金の目盛りと通知の位置・退路を確認 | 12/16 |
| GPT | （いま）敵と 戦闘：通常敵の 追加・造形・攻撃・召喚と 検証 | game/enemies.js・game/foe*.js・game/data/（foes*・tune の RAID）・tools/foe* | gpt/… | 12/16 |
| Claude | （いま）装備と スキルの 作りこみ：必殺技を 13こに | game/data/（kit・words・iconmodels）・game/proc.js・game/spfx.js・game/summon.js・game/combat.js の 必殺技 | claude/specials・PR #35 | 12/16 |

持ち場は 固定の 分担では ない（12/16 しょーくん「今 手が 空いてる 所に 当ててるだけ・四角四面に 横割りしない」）。いま だれが どの ファイルを さわって いるかを 書くだけ。

## 受けわたし（次の人へ）
- 12/16 GPT PR #32 通常敵6種を マージ。見本 ?scene=foe4・ロール7以降の召喚頻度と火つぼの予告の見やすさを実機で確認。調整は game/data/tune.js の RAID。
- 12/16 GPT PR #37 戦闘UIとコース。ホームと戦闘の面・角・選択枠は ui46.css で共通化。?scene=walk・choose・loot・w_volcano_forest。通常6＋特殊6は目印にも当たりあり、帰還の地は道だけ。node tools/battleCheck.mjs で104通り確認。端末でカード選択と移動の同時操作、密集時の退路を見てほしい。
- 12/16 #27 ボス 6体・#28 武器 13系統・#29 この 作業場・#30 防具 6／装飾品 11／自動スキル 10・#31 ホームの ちらつき・#33 全画面の UI を 鍛冶屋の 部品に（game/ui46.css）を マージ
- 指南書（ドライブ 20〜48）とくらべた 未実装の のこり：必殺技（5／16）・宝石屋と必殺技屋の 45 の舞台・47 の アイコンの 立体・48 の 大角イノシシの 関節の 動き。BGM と ペア通信（Phase 4）は まだ 手を つけない

## しょーくんに聞くこと
- 

## 決まったこと（新しい順・5行まで。古いのは docs/review/RULES.md へ）
- 12/16 共同の 作業場を 置いた。いまの リーダーは Claude（Fable）
- 12/16 枝は Claude＝claude/…・GPT＝gpt/…（この 日より 前に 作った feat/… などの 枝は その まま）
