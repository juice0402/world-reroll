# 作業板（Claude と GPT で共用・始める前に読む・書く）

決まりの本：プロジェクトの資料 claude/code-rules.md の I。GPT は AGENTS.md・Claude は CLAUDE.md から ここへ来る。

## いまのリーダー
- **Claude（Fable）**（12/16〜）← しょーくんが決める。リーダーが根幹（設計・中心のコード）を持つ。もう片方は持ち場をもらった所だけ作るか、見る係

## 持ち場（さわっている所）
| だれ | 何 | さわるファイル | 枝・PR | いつから |
|---|---|---|---|---|
| GPT | ボス12体の関節と動作 | game/enemies.js・game/foeRig*.js・game/foelook.js・game/gallery.js・game/data/foeRig*.js・game/data/tune.js・tools/foerig* | gpt/boss-motion・PR #36・受けわたし：実機で旋回中の足元と負荷を確認 | 12/16 |
| GPT | 敵と 戦闘（通常敵の 追加・造形・攻撃・召喚と 検証）（12/16 しょーくん「GPT には 主に 敵とか 戦闘を 作って もらってる」） | game/enemies.js・game/foe*.js・game/data/（foes*・tune の RAID）・game/gallery.js・tools/foe* | gpt/… | 12/16 |
| Claude | 装備と スキル（必殺技・防具・装飾品・自動スキル・カスタム・ツリー・お店と 拠点の UI）（12/16 しょーくん「ぽぽちは 装備とか スキルに 進んで」） | game/data/（gear・kit・tree・models・iconmodels・words）・game/combat.js の 必殺技・game/proc.js・game/base*.js・page*.js・*.css | claude/… | 12/16 |

## 受けわたし（次の人へ）
- 12/16 GPT PR #32 通常敵6種を マージ。見本 ?scene=foe4・ロール7以降の召喚頻度と火つぼの予告の見やすさを実機で確認。調整は game/data/tune.js の RAID。
- GPT PR #36 指南書48の大型12体。?scene=titan と ?scene=guardian。#34 併用時も大型は #36 を優先。直進の接地と戦闘生成・凍結・消去を点検。
- 12/16 #27 ボス 6体・#28 武器 13系統・#29 この 作業場・#30 防具 6／装飾品 11／自動スキル 10・#31 ホームの ちらつき・#33 全画面の UI を 鍛冶屋の 部品に（game/ui46.css）を マージ
- 指南書（ドライブ 20〜48）とくらべた 未実装の のこり：必殺技（5／16）・宝石屋と必殺技屋の 45 の舞台・47 の アイコンの 立体・48 の 大角イノシシの 関節の 動き。BGM と ペア通信（Phase 4）は まだ 手を つけない

## しょーくんに聞くこと
- 

## 決まったこと（新しい順・5行まで。古いのは docs/review/RULES.md へ）
- 12/16 共同の 作業場を 置いた。いまの リーダーは Claude（Fable）
- 12/16 枝は Claude＝claude/…・GPT＝gpt/…（この 日より 前に 作った feat/… などの 枝は その まま）
