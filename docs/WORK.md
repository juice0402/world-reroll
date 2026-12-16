# 作業板（Claude と GPT で共用・始める前に読む・書く）

決まりの本：プロジェクトの資料 claude/code-rules.md の I。GPT は AGENTS.md・Claude は CLAUDE.md から ここへ来る。

## いまのリーダー
- **Claude（Fable）**（12/16〜）← しょーくんが決める。リーダーが根幹（設計・中心のコード）を持つ。もう片方は持ち場をもらった所だけ作るか、見る係

## 持ち場（さわっている所）
| だれ | 何 | さわるファイル | 枝・PR | いつから |
|---|---|---|---|---|
| Claude | ホームの つたと レンガの ちらつき（同じ 面の 重なり） | game/garden.js・game/base3d.js・tools/zfight.mjs | claude/flicker・PR #31 | 12/16 |
| GPT | 既存の敵とボスの造形・しぐさ | game/data/foes.js・game/data/foes2.js・game/data/foeArt.js・game/foelook.js・game/gallery.js・tools/foeart.mjs | gpt/foe-art・PR #34・受けわたし：実機でボスの輪郭と予告を確認 | 12/16 |

## 受けわたし（次の人へ）
- 12/16 #27 ボス 6体・#28 武器 13系統・#29 この 作業場・#30 防具 6／装飾品 11／自動スキル 10 を マージ（main 2b93b0c）
- 指南書（ドライブ 20〜48）とくらべた 未実装の のこり：必殺技（5／16）・宝石屋と必殺技屋の 45 の舞台・47 の アイコンの 立体・48 の 大角イノシシの 関節の 動き。BGM と ペア通信（Phase 4）は まだ 手を つけない
- 12/16 GPT PR #34 通常敵6種・ボスと中ボス全12体の造形。見本 ?scene=friends／lords／elites。#32 併用の戦闘点検済み。

## しょーくんに聞くこと
- 

## 決まったこと（新しい順・5行まで。古いのは docs/review/RULES.md へ）
- 12/16 共同の 作業場を 置いた。いまの リーダーは Claude（Fable）
- 12/16 枝は Claude＝claude/…・GPT＝gpt/…（この 日より 前に 作った feat/… などの 枝は その まま）
