# 作業板（Claude と GPT で共用・始める前に読む・書く）

決まりの本：プロジェクトの資料 claude/code-rules.md の I。GPT は AGENTS.md・Claude は CLAUDE.md から ここへ来る。

## いまのリーダー
- **Claude（Fable）**（12/16〜）← しょーくんが決める。リーダーが根幹（設計・中心のコード）を持つ。もう片方は持ち場をもらった所だけ作るか、見る係

## 持ち場（さわっている所）
| だれ | 何 | さわるファイル | 枝・PR | いつから |
|---|---|---|---|---|
| Claude | ボスを 6体に（指南書 39） | game/enemies.js・game/data/（bosses・foes・gear・words・iconmodels） | feat/boss6・PR #27 | 12/16 |
| Claude | 武器を 13系統に（指南書 40） | game/data/（weapons・models・gear・words・iconmodels）・game/combat.js・poses.js・icons.js・gallery.js | feat/weapons6・PR #28（#27 の上） | 12/16 |
| Claude（Opus のお手伝い） | 防具・装飾品・自動スキルを足す（指南書 41） | game/data/（gear・kit・models・words・iconmodels） | feat/parts41（#28 の上・PR は まだ） | 12/16 |

## 受けわたし（次の人へ）
- 指南書（ドライブ 20〜48）とくらべた 未実装の のこり：必殺技（5／16）・宝石屋と必殺技屋の 45 の舞台・47 の アイコンの 立体・48 の 大角イノシシの 関節の 動き。BGM と ペア通信（Phase 4）は まだ 手を つけない

## しょーくんに聞くこと
- 

## 決まったこと（新しい順・5行まで。古いのは docs/review/RULES.md へ）
- 12/16 共同の 作業場を 置いた。いまの リーダーは Claude（Fable）
- 12/16 枝は Claude＝claude/…・GPT＝gpt/…（この 日より 前に 作った feat/… などの 枝は その まま）
