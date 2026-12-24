# 作業板（Claude と GPT で共用・始める前に読む・書く）

決まりの本：プロジェクトの資料 claude/code-rules.md の I。GPT は AGENTS.md・Claude は CLAUDE.md から ここへ来る。

## いまのリーダー
- **Claude（Fable）**（12/16〜）← しょーくんが決める。リーダーが根幹（設計・中心のコード）を持つ。もう片方は持ち場をもらった所だけ作るか、見る係

## 持ち場（さわっている所）

マージが 済んだ 持ち場の 行は 消す（12/16 夜に #58 までの 行を 片づけた。受けわたしの メモは 下に 残して ある）。

| だれ | 何 | さわるファイル | 枝・PR | いつから |
|---|---|---|---|---|
| GPT | お店と装備の動線確認（4店・5経路と保存復旧OK。店主から癒やしの光を解放→つけにいく→装備すると空き2枠を残し衝撃波と交代。拠点まで戻る3回） | docs/WORK.mdのみ | gpt/shop-route-review・PR #152・受けわたし：店主からの空き枠優先と装備後の戻り先を検討。ゲーム変更なし | 12/23 |
| GPT | 曲の再読込・帰還保存・空室の招待・複数指の投票・検査安定化 | game/{bgmStore,browser,saveFix,guideRecord,build,signs,net/link}.js・server/src/{room,logic}.js・server/test・tools/{release*,bgmCheck,pairAudit,pairQr}・docs/WORK.md | gpt/release-fixes・PR #165・受けわたし：#159 と #164 込み。帰還の容量不足で再起動後も素材7個・帰還1回、本体／図鑑の拒否と再試行を1000回確認。再読込時の音源Blob再読込を廃止し、競合画面で曲取得を停止。旧QR終了はサーバーと画面の両方を反映。実機で複数指・中断復帰を要確認 | 12/24 |
| GPT | ダウン時の投票・相棒の顔・名札追従 | game/{partyMark,signs,rollLock,rareShow}.js・game/style.css・tools/downHud*・docs/WORK.md | gpt/down-hud・PR #158・受けわたし：両席のダウン投票・変更と名札207姿勢OK。帰還同時入場の試験は投票待ちが1回タイムアウト、単独再試験OK。iPad mini実機の端・持ち替えと再接続中の投票を確認してね | 12/23 |
| Claude | はじめて 出る ときの 止まりを へらす（シェーダーを 出撃の ときに 先に 作る・帰還の 門を 作り直さない） | game/{warm,adventure,crownDeath,festivalAura,main}.js・tools/warmCheck.py・docs/{MAP,WORK,review/NOW}.md | claude/first-warm | 12/23 15:40 |
| GPT | セーブ保護・ペア耐久・保存と位置補間の最適化 | game/{build,save*,guideRecord,browser,mate,net/smooth}.js・game/browser.css・tools/{save*,pair*}・docs/WORK.md | gpt/save-pair-check・PR #159・受けわたし：2画面の自動帰還・交代、保存再試行、仮想2時間の位置補間を確認。同一保存100回の追加書込0、変更前と15万フレームの位置・状態一致。iPad実機で長時間のペア移動とスリープ復帰を要確認 | 12/24 |
| GPT | 初回の背景分割・初描画・見出し演出 | game/{backdrop,base3d,uiMotion,ground}.js・tools/{firstFrames,uiMotion}.py・docs/WORK.md | gpt/first-frames・PR #163・受けわたし：背景分割・地形索引・隠れた見出しを改善。WebKit横とChromiumで途中出撃・縦横変更・連打防止後の帰還、56面の形状一致を確認。実機で初回のホーム待機・即出撃・初帰還を確認 | 12/24 |
| GPT | 初取得のアイコン停止対策と出撃から帰還の負荷測定 | game/{icons,adventure,backdrop}.js・game/icon*.js・assets/icons・tools/{iconFlow,bakeIcons,quickPlay,iconMenu}.py・docs/WORK.md | gpt/icon-flow・PR #156・受けわたし：初回選択→門→全回収で同期読出し0回。初戦のWebGL待ちをClaudeへ（下記） | 12/23 |
| GPT | 出撃・帰還の停止と通信復帰・長時間検査 | tools/deepCheck.py・docs/WORK.md | gpt/deep-check・PR #162・受けわたし：初回の背景生成と3D初描画を実機で計測。非表示のリザルト見出し演出は省略候補。WebKit戦闘30分相当・短縮300往復・通信20回復帰を検査 | 12/24 |
| GPT | 発売前の総合耐久検査 | tools/releaseSoak*・docs/WORK.md | gpt/release-soak・PR #164・受けわたし：Claudeへ、容量不足の帰還で図鑑だけ保存される。tools/releaseSoak.py --quota --interrupt で再現、両記録の一致と再試行時の重複防止を要確認 | 12/24 |
| Claude | 当たった 手ごたえ（敵が 一瞬 止まって つぶれる・火花・のこる ボクセル・ダメージの 数字。見た目だけ・戦闘の 時計と 計算は さわらない） | game/{hitFeel,dmgNum,impact,bits,warm}.js・game/data/feel.js・enemies.js の 描く 1行・player.js の 1行・proc.js の 1行・roll.js の 1行・basepages.js と words.js（設定の 1行）・tools/feelCheck.py | claude/hit-feel | 12/24 10:40 |
| GPT | 曲の再読込・帰還保存・空室の招待・複数指の投票・検査安定化 | game/{bgmStore,browser,saveFix,guideRecord,build,signs,net/link}.js・server/src/{room,logic}.js・server/test・tools/{release*,bgmCheck,pairAudit,pairQr}・docs/WORK.md | gpt/release-fixes・PR #165・受けわたし：#159 と #164 込み。帰還の容量不足で再起動後も素材7個・帰還1回、本体／図鑑の拒否と再試行を1000回確認。再読込時の音源Blob再読込を廃止し、競合画面で曲取得を停止。旧QR終了はサーバーと画面の両方を反映。実機で複数指・中断復帰を要確認 | 12/24 |
| GPT | ダウン時の投票・相棒の顔・名札追従 | game/{partyMark,signs,rollLock,rareShow}.js・game/style.css・tools/downHud*・docs/WORK.md | gpt/down-hud・PR #158・受けわたし：両席のダウン投票・変更と名札207姿勢OK。帰還同時入場の試験は投票待ちが1回タイムアウト、単独再試験OK。iPad mini実機の端・持ち替えと再接続中の投票を確認してね | 12/23 |
| GPT | 初回の背景分割・初描画・見出し演出 | game/{backdrop,base3d,uiMotion,ground}.js・tools/{firstFrames,uiMotion}.py・docs/WORK.md | gpt/first-frames・PR #163・受けわたし：背景分割・地形索引・隠れた見出しを改善。WebKit横とChromiumで途中出撃・縦横変更・連打防止後の帰還、56面の形状一致を確認。実機で初回のホーム待機・即出撃・初帰還を確認 | 12/24 |
| GPT | セーブ保護・ペア耐久・保存と位置補間の最適化 | game/{build,save*,guideRecord,browser,mate,net/smooth}.js・game/browser.css・tools/{save*,pair*}・docs/WORK.md | gpt/save-pair-check・PR #159・受けわたし：2画面の自動帰還・交代、保存再試行、仮想2時間の位置補間を確認。同一保存100回の追加書込0、変更前と15万フレームの位置・状態一致。iPad実機で長時間のペア移動とスリープ復帰を要確認 | 12/24 |
| GPT | 初取得のアイコン停止対策と出撃から帰還の負荷測定 | game/{icons,adventure,backdrop}.js・game/icon*.js・assets/icons・tools/{iconFlow,bakeIcons,quickPlay,iconMenu}.py・docs/WORK.md | gpt/icon-flow・PR #156・受けわたし：初回選択→門→全回収で同期読出し0回。初戦のWebGL待ちをClaudeへ（下記） | 12/23 |
| GPT | 発売前の総合耐久検査 | tools/releaseSoak*・docs/WORK.md | gpt/release-soak・PR #164・受けわたし：Claudeへ、容量不足の帰還で図鑑だけ保存される。tools/releaseSoak.py --quota --interrupt で再現、両記録の一致と再試行時の重複防止を要確認 | 12/24 |
| GPT | 出撃・帰還の停止と通信復帰・長時間検査 | tools/deepCheck.py・docs/WORK.md | gpt/deep-check・PR #162・受けわたし：初回の背景生成と3D初描画を実機で計測。非表示のリザルト見出し演出は省略候補。WebKit戦闘30分相当・短縮300往復・通信20回復帰を検査 | 12/24 |
| GPT | 組み合わせの数値・連鎖・混雑時負荷を検査 | tools/combo*・docs/WORK.md | gpt/star-tree・PR #155・受けわたし：27,300構成、140体で30構成を検査。初回のレア素材通知で一時停止あり（ソフト描画）。comboLoad.py --rare と --skip-rare で比較、実機で初取得時を要確認 | 12/23 |
| GPT | 初回ソロの移動・必殺・選択案内と横持ちの再出撃 | game/{tutorial*,starter,roll,player,enemies,hud,base,festival,proc,style,signs}.*・tools/tutorial*・docs/WORK.md | gpt/first-solo・PR #160・受けわたし：縦横初回・再出撃・招待リンク2画面を確認。実機で初回の操作感を確認 | 12/24 |
| GPT | 新ツリーの実効値・発動境界・重複検証 | game/{proc,combat,data/tree*,treePage}.js・tools/tree*・docs/WORK.md | gpt/star-tree・PR #155・受けわたし：断雷・攻速の重複・必殺短縮・反撃・斬波の成績を修正。treeStats、treeValues、ペアの黄金律を確認。実機高ロールで体感を確認 | 12/23 |
| GPT | ツリーの画面幅・文字量・タップの再検査 | game/{treePage.js,synergy.css,base.js}・tools/tree*・docs/WORK.md | gpt/star-tree・PR #155・受けわたし：横持ちの操作部と文字量を改善。Chromiumで11サイズ×120点、拡大・再入場・連打を検査。実機Safariの余白を確認 | 12/23 |
| GPT | 六系統の分岐ツリー・成長と戦闘・互換確認 | game/{data/tree*,data/words,build,preset,saveFix,base,pageshop,tree*,synergy,proc,chestGifts,drops}・tools・docs/WORK.md | gpt/star-tree・PR #155・受けわたし：#154の後。実機ペアで奥義と高ロールの成長速度を確認 | 12/23 |
| GPT | 3つのPRを合わせて最終検査 | tools/{final*,iconFlow.py}・docs/WORK.md | gpt/final-check・PR #161・受けわたし：#158〜160を合わせて初回・保存再試行・片方ずつダウン中の投票と再接続帰還を検査。単独のソフト描画で出撃時の描画プログラム確認に最大763ms、拠点復帰のフレーム処理に1825ms。Safari実機で初回出撃・帰還と回線切替を確認 | 12/24 |
| GPT | 店頭・装備・お気に入りの操作検証 | game/{base,shopKit,atelier,synergy,pagegear,basepages,report}・tools・docs/WORK.md | gpt/shop-audit・PR #154・受けわたし：#153の後。4店7サイズ・連打・別タブ・保存失敗を確認。Safari実機の横持ちを確認してね | 12/23 |
| GPT | 店の即装備・絞り込み・お気に入り・連携比較 | game/{base,basepages,pagegear,atelier,synergy,shopKit,results,report}・tools・docs/WORK.md | gpt/shop-kit・PR #153・受けわたし：#151の後。4店265品・空きと満枠・連携差分・★と帰還通知を確認。実機のタップ感を確認してね | 12/23 |
| GPT | お店と装備の動線確認（4店・5経路と保存復旧OK。店主から癒やしの光を解放→つけにいく→装備すると空き2枠を残し衝撃波と交代。拠点まで戻る3回） | docs/WORK.mdのみ | gpt/shop-route-review・PR #152・受けわたし：店主からの空き枠優先と装備後の戻り先を検討。ゲーム変更なし | 12/23 |
| GPT | 初取得のアイコン停止対策と出撃から帰還の負荷測定 | game/{icons,adventure,backdrop}.js・game/icon*.js・assets/icons・tools/{iconFlow,bakeIcons,quickPlay,iconMenu}.py・docs/WORK.md | gpt/icon-flow・PR #156・受けわたし：初回選択→門→全回収で同期読出し0回。初戦のWebGL待ちをClaudeへ（下記） | 12/23 |
| GPT | 必殺札撤去・頭上の名前とスキルの視認性 | game/{partyMark,hud,rare,rareShow,enemies,foeBatch,foeRig,skillSigns,skillStage,data/battle/tune}.js・game/{style,pair}.css・tools・docs/WORK.md | gpt/battle-clarity・PR #145・受けわたし：名前の余白23種×3姿勢、ペア帰還3通りを確認。実機で大ふくろうの頭上・連続発動時の見やすさと発熱を確認してね | 12/23 朝 |
| GPT | 宝箱5段階・12報酬と逃走・ペア同期 | game/{chest,chestGifts,festival,festivalHud,enemies,crownDeath,treasureView,net/foes}.js・game/data・tools・docs/{WORK,treasure}.md | gpt/chest-party・PR #146・受けわたし：抽選2万箱、ペア同時撃破・再接続・75件通過。両端を同じ版にして実機で逃走6秒と虹・伝説の強さを確認 | 12/23 朝 |
| GPT | 水晶スティックの透過と再描画の削減 | game/orb.js・game/style.css・tools・docs/WORK.md | gpt/portal-battle・PR #141・受けわたし：水晶の待機再描画30→0回/秒、指先の明滅・回転を停止。iPad Proのホスト歩行時に同じ条件で再計測を。Claudeの診断と入力は変更なし | 12/22 夜 |
| GPT | 自動スキルの演出刷新・軽量化 | game/skillSigns.js・skillStage.js・data/battle/tune.js・tools・docs/WORK.md | gpt/skill-show・PR #147・受けわたし：#145の後に取り込み。41種の演出・予兆を確認。実機で多重発動時の見やすさと発熱を確認してね | 12/23 朝 |
| GPT | 画質維持の3D描画・転送最適化 | game/{grass,grassView,walkView,ground,fx3d,crownDeath,skillStage,instanceUpload,foeBatch}.js・tools・docs/WORK.md | gpt/portal-battle・PR #141・受けわたし：3D画像14条件一致、横の通常戦闘でbufferSubData平均201617→97857バイト。iPad Pro実機で歩行中のfps・発熱と画面端の草を確認 | 12/22 夜 |
| GPT | 戦闘表示・通信の再計測と最適化 | game/{hud,partyMark,bits,net/world}.js・game/style.css・tools・docs/WORK.md | gpt/portal-battle・PR #141・受けわたし：HUD120回の属性変更840→240、帰還待ちの敵定期便10→4回/秒。iPad実機でゲージと発熱を確認 | 12/22 21時台 |
| GPT | 帰還と戦闘バランス・味方表示・撃破と必殺 | game/{adventure,roll,player,proc,foes,combat,hud,mate,revive,net/*,data/*,戦闘表示}・tools・docs/WORK.md | gpt/portal-battle・PR #141・受けわたし：p19で両者生存・同時・ダウン中の帰還をChromium/WebKitで確認。初期鉄剣ソロ8試行は中央値ROLL 6。実機ペアの全滅時期・門での回線断と描画負荷を確認 | 12/22 夜 |
| GPT | 必殺技18種の強化・負荷確認 | game/skillFinale.js・tools/finaleCheck.mjs・docs/WORK.md | gpt/finale-show・PR #148・受けわたし：18種と多段発動・#147との併用を確認。実機で敵予兆と重なる場面・発熱を確認してね | 12/23 朝 |
| Claude | iPad Pro（120Hz・横・広い 画面）で 戦闘が 毎秒 21〜23こま：原因さがしの 自動しんだん ?perf=2 | game/{perfLab,motionFrame,main,data/tune}.js・index.html・docs/{MAP,WORK,review/NOW}.md | claude/perf-lab | 12/22 16:40 |
| Claude | ペアで 相手が ダウン中、iPad Pro の こまが 45fps に 落ちる：蘇生の 札（#revive）を 自分だけの 層に | game/pair.css・docs/{WORK,review/NOW}.md | claude/revive-layer | 12/22 21:10 |
| GPT | ペア帰還の再接続・素材選択の必須化 | game/{net,data/net,data/words,base,basepages,build,results.css}・server/{src,test}・tools・docs/WORK.md | gpt/return-receipt・PR #149・受けわたし：p21。Workerとゲームを同時更新。両端再読込後に実機でダウン中の回線切替と帰還、素材の選択を確認してね | 12/23 朝 |
| GPT | #132〜134の統合・機能横断の不具合修正と軽量化 | 3件の変更箇所・game/{bgm,bgmStore,net/link}.js・tools/{integration*,pair*,bgm*}・docs/{WORK,MAP,integration}.md | gpt/final-integration・PR #135・受けわたし：両端末p18で実機回線切替、QR、発熱を確認 | 12/22 夕方 |
| GPT | 持ち帰り簡略化・解放通知と図鑑の表示 | game/basepages・results・guide・関連UI・tools・docs/WORK.md | gpt/result-compact・PR #150・受けわたし：#149の後に取り込み。図鑑87項目×4画面と選択・店舗・称号を確認。実機で説明欄のスクロールを確認してね | 12/23 朝 |
| GPT | BGM全曲・保存・通信の再点検 | docs/WORK.mdのみ | gpt/bgm-final-audit・PR #127・受けわたし：Claudeへ、WebKitの即時再読込と曲ごとの再試行を確認 | 12/22 昼 |
| GPT | リザルトと宝箱の分離・持ち帰りなしの帰還 | game/base・base3d・basepages・results.css・rewardChest・data/tune・tools・docs/WORK.md | gpt/reward-chest・PR #151・受けわたし：#149→#150の後。素材ゼロ直帰・全回収・救済再開・ペア再出撃を確認済み。実機で開封と縦画面の確認をお願いします | 12/23 朝 |
| GPT | ボス初撃の確定・復帰時の検証 | tools/pairFour.py・game/net/foes.js・tools/pairHit.mjs | gpt/boss-ack・PR #123・受けわたし：Chromiumで界主初撃16回・投票5通り・双方の離脱、WebKitで遅延重複10便と保存復帰を確認。実機の回線切替直後のHPを確認。BGMはClaudeへ | 12/22 7時台 |
| GPT | 通常曲の共通シャッフル・先読み負荷軽減 | game/{bgm,bgmStore,data/bgm}.js・tools/bgm*・docs/WORK.md | gpt/music-light・PR #128・受けわたし：通常18曲共通、確定後の専用曲と撃破後の3択を活用。#127の別曲待ちと即時再読込を対策。BGMは両ブラウザ、店舗再読込はWebKit連続3回とChromium通過。実機で退避から開戦までの音と発熱を確認 | 12/22 昼 |
| GPT | 拠点でペア継続・再出撃 | game/{basepages,base,pairPage,main,data/words}.js・game/base.css・tools/pairHome.py・docs/{MAP,WORK}.md | gpt/stay-paired・PR #136・受けわたし：実機で片方ずつ帰還→再出撃 | 12/22 夕方 |
| GPT | 図鑑の未発見時は場所と条件を残し、説明とボス・希少種の姿を伏せる | game/{guide.js,guide.css,data/guide.js}・tools/guideCheck.{mjs,py} | gpt/guide-discovery・PR #121・受けわたし：実機で初討伐前後の表示と一覧下端の切替を確認 | 12/22 6:52 |
| GPT | ペア通信のまとめ送り・重複の削減、送信数と遅れの比較 | game/{net/{link,smooth,wire},mate,data/net}.js・index.html・tools/pairTraffic*・docs/{MAP,pairTraffic}.md | gpt/outer-treasure・PR #119・受けわたし：両端p15で反転・急停止・相打ちと本番の受信数を確認 | 12/20 19:31 |
| GPT | 通信棚卸し・同梱・遅延比較 | game/net/{link,wire,foes}.js・tools/netBudget*・docs/{netBudget,WORK}.md | gpt/net-budget・PR #129・受けわたし：docs/netBudget.md 参照。3択・再取得を軽量化。両側の撃破と離脱、WebKitの復帰、別コピーで #126 の拾得を確認。実機で回線切替と停止位置、本番は受信数と本文量を別々に確認 | 12/22 昼 |
| GPT | 発売前の総点検（保存・救済・4店と入荷・ソロ・ペア・復帰・負荷）と再現した不具合の修正 | tools/{releaseCheck*,pairFour.py,iosFlow.py,shopRoute.py}・game/net/{foes,world}.js・tools/{legendSets,crownCheck}.mjs・docs/releaseCheck.md・game/{build,saveFix,browserSave,browser,guideRecord}.js・game/browser.css | gpt/release-debug・PR #122・追跡中：界主の初撃、救済と再読込、音声の切り分け（Claudeの持ち場は変更しない） | 12/22 7:06 |
| GPT | 合流・離脱・再接続の境界点検 | game/net/link.js・game/pairPage.js・server/src/{logic,room}.js・tools/roomEdges*・docs/{MAP,WORK}.md | gpt/room-edges・PR #137・受けわたし：実機の回線切替と再合流 | 12/22 夕方 |
| GPT | 同時撃破・全回収・投票と崩壊の境目・離脱と復帰の再検査 | game/{net/{world,settle,loot},data/net,main,festival}.js・index.html・tools/{pairRace*,pairResume.py}・docs/{pairRace,treasure,MAP}.md | gpt/outer-treasure・PR #119・受けわたし：両端p15で同時帰還・相打ち直後の保存と回線切替を実機確認 | 12/20 17:31 |
| GPT | 宝箱・強化の外周配置、宝箱の縁取りと光、ペアでの確認 | game/{outerTreasure,treasureView,festival,festivalModels,festivalView,adventure,enemies,foeBatch,net/foes,data/tune,data/net}.js・index.html・tools/treasure*・docs/{MAP,treasure}.md | gpt/outer-treasure・PR #119・受けわたし：実機で外周への寄り道・雪原の縁・ペアの全回収 | 12/20 16:19 |
| GPT | 3択の崩壊予告・退避の金矢印と安全到達の合図 | game/{field,signs,hud,escapeGuide,data/tune}.js・game/style.css・index.html・tools/escapeGuide.py・docs/MAP.md | gpt/roll-break・PR #116・受けわたし：両端p12、左右の色と退避方向、到達時の光を実機確認 | 12/20 14:35 |
| GPT | iPad ProのWebKit実測・レイヤー調査（ゲーム変更なし） | docs/WORK.mdのみ | gpt/ipad-layer-audit・PR #139・受けわたし：#138で実機の生rAFと描画を比較 | 12/22 夕方 |
| GPT | 3択の施錠・投票締切・退避前後で両画面の同期を再点検 | tools/{rollBreak,pairLock,pairEdge,pairResume}.py・tools/pairLock.mjs・game/{net/world,net/vote,net/foes,net/smooth,field,enemies,roll,signs,rollLock,main,mate,data/net}.js・docs/{MAP,pairLock}.md | gpt/roll-break・PR #116・受けわたし：両端p12で停止位置・境界の落下・復帰後の退避と次のロールを実機確認 | 12/20 13:21 |
| GPT | 3択中の薄暗転と金の鎖・施錠音・解除の演出 | game/{rollLock,lockModel,signs,hud,main,roll,sound,scenes,data/tune}.js・game/style.css・index.html・tools/{rollBreak,rollLock}.py・docs/MAP.md | gpt/roll-break・PR #116・受けわたし：両端で金の鎖の音量と解錠直後の移動を実機確認 | 12/20 11:54 |
| GPT | ゲスト移動直後の誤ポーズと3択中の戦闘停止・退避・同期 | game/{iosSession,main,roll,signs,hud,mate,scenes,combat,net/world,data/tune,data/net}.js・game/style.css・tools/{rollBreak.py,pairFour.py,pairEdge.py,pairSyncAudit.py,soloField.js}・docs/MAP.md | gpt/roll-break・PR #116・受けわたし：両端p12でゲストの歩き始めと選択後の退避を実機確認 | 12/20 11:24 |
| GPT | #114 の共有素材引き取り・回線と移動・過負荷・相打ち・締切の同期 | game/net/{link,smooth,loot,ledger,world,foes,vote}.js・game/{mate,drops,data/net,main}.js・server/{src/logic.js,test/logic.test.mjs}・tools/pair{Endurance*,Edge*,Loot.py,Audit.mjs,FourMotion.py}・docs/{MAP,pairEndurance,pairEdge}.md | gpt/pair-endurance・PR #115・受けわたし：部屋の判定と両端p10をそろえ、新しい部屋で実機確認 | 12/19 23:01〜12/20 |
| GPT | Safariの戦闘操作・全画面・ホーム画面起動・セーブの持ち運び | index.html・assets/{app.webmanifest,reroll-*.png}・game/{browser*,base,basepages,starter,main,build,guideRecord}.js・game/{browser,ios}.css・tools/browser*・docs/{MAP,browser}.md | gpt/browser-play・PR #118・受けわたし：Safariとホーム画面版で下への移動と引き継ぎを確認 | 12/20 14:55 |
| GPT | 通常ロールの自然充填を60秒に短縮・時間と退避の検査 | game/data/tune.js | gpt/one-minute-roll・PR #96・受けわたし：実戦の3択までの長さを確認 | 12/18 17:11 |
| GPT | 図鑑のコウモリの目と敵全種の面の重なり・戦闘での見え方 | game/data/{foeArt,foeRigShapes,foes,foes2,foes3,legendRig}.js・game/{guideArt,foeBatch,foeRig,foeRigPose}.js・tools/{zfight,foeFaces}.mjs・docs/MAP.md | gpt/guide-flicker・PR #117・受けわたし：図鑑で回した時の両目と大型の関節を実機確認 | 12/20 14:08 |
| GPT | 連携拡充・購入済みを右へ | game/{build,synergy,proc,mate,base,catalog,data/links/tune}.js・game/synergy.css・tools・docs/WORK.md | gpt/build-links・PR #143・受けわたし：54連携322通り・4店・2画面確認。#141（05bab7d）併用29件通過。実機で5マス境界・全滅ロール・三連携の火力を確認 | 12/22 夜 |

持ち場は 固定の 分担では ない（12/16 しょーくん「今 手が 空いてる 所に 当ててるだけ・四角四面に 横割りしない」）。いま だれが どの ファイルを さわって いるかを 書くだけ。

## 受けわたし（次の人へ）

### 12/24 Claude：当たった 手ごたえ（claude/hit-feel）
- **きっかけ**：しょーくん 12/24「友達に 斬撃感とか ヒット感が 薄いと 言われる」「ヒットストップは 前、重さの 原因に なってる 可能性を 危惧して 消した・描写の 方法だけで 軽量を 維持しつつ 戻せるか」「火花・ボクセルが 弾けて 残る・ダメージの 数字も」「軽量を 維持したまま できる 限り」
- **前からの 物（GPT の game/impact.js）は そのまま**：2D の 火花（小さな canvas 12枚まで）・連続撃破の 札・絵を 止める ヒットストップ（holdPicture）。**絵を 止める ほうは、歩いて いる 間は 動かない 作り**（main.js の `!ctx.P.moving`）＝ふだんは ほぼ 出て いなかった
- **足した 物（見た目だけ・戦闘の 時計と 計算と 乱数は さわらない・通信 p21 の まま）**
  - 敵ごとの ヒットストップ：当たった 敵を、その場に 一瞬 止めて 描いて から 本当の 位置へ 追いつかせる（計算の 上では もう はじかれて いる）＋つぶれて もどる＋小さな ふるえ。絵 ぜんたいは 止めないので、歩いて いても 出る・こま落ちには 見えない
  - 自分の 武器：当てたら ふりぬきを 少し 止める（P.swHold・見た目の P.swing だけ）
  - 火花：白い すじ 1本＋粒。前からの「かけら」の むれで 描く＝描く 回数は ふえない
  - のこる ボクセル：たおした ときの かけらの うち 5こが 地面に 4.5秒 のこる・会心や 重い 当たりで 1こ。上限 140（軽い とき 50）・くずれた 側は いっしょに 落ちる・島の 外に 落ちたら のこらない
  - 点検 tools/pairQr.py：使い終わった ページを 閉じる・待ち時間 30秒 → 60秒（6ページを 開いた ままだと、作業場の 2コアでは「ない 部屋」の 表示が 24〜26秒 かかり、main だけでも ときどき 30秒を こえて 落ちた。ゲームは 変えて いない）
  - ダメージの 数字：DOM を 使わず 1回の 描画。同じ 敵への 数字は 0.2秒 まとめる・上限 36（軽い とき 14）・会心は 金。設定で 消せる。**動きは「まっすぐ 上」では なく、横へ ポロっと とび出して 山なりに 落ちる**（12/24 11:09 しょーくん）。字と 色を 書くのは 出た ときと 変わった ときだけ・毎こま 送るのは 位置だけ
- **はかった こと（作業場の Chromium）**：1こまの 計算は あり 1.6ms・なし 1.6〜1.8ms（差は ぶれの 中）・描く 回数は ＋1（数字が 出て いる 間だけ）・出撃の あとの シェーダーは 0こ（warmCheck）。実機の 重さと、動いた ときの 手ざわりは まだ
- **気を つける こと**
  - かけらの 数は「混んで いる」（festivalBudget の load）に 入る。火花で かけらが ふえると、少し 早く「軽い ほう」に 切りかわる
  - **bits.js の scatter は、混んで いる ときに 出す 数が へる ぶん Math.random を 使う 回数も へる**（前から）。同じ 乱数で 2回 回しても 同じ 戦いに ならない わけの 1つ（もう 1つは ctx.rnd の たねが 時刻）。点検で「同じ 戦い」を くらべるのは むずかしいので、feelCheck は 手ごたえを じかに 呼んで「敵と 自分の 数が 変わらない・Math.random 0回」を 見て いる
  - 敵に 書く 欄は hx0・hz0・hT・hA・hD・hJ・hV・hQ・hL・fx・fz・fs・fq・num だけ。ここに 戦いの 数を 足さない
  - 界主（foeRig）と 宝箱は、止まりと つぶれを かけて いない（火花と 数字だけ）

### 12/23 Claude：はじめて 出る ときの 止まり（claude/first-warm）
- **はかった こと（作業場の Chromium・ソフト描画。数は シェーダーを 作った 回数＝端末に よらない。かかる 秒は 実機で まだ）**
  - three は「はじめて 描く とき」に シェーダーを 作る。main af75d1b＋#156 では、出撃で 7こ・その あと 戦闘の とちゅうで 10こ前後（はじめての 必殺 2・宝箱を あける 1・バリアの 光 1・くずれる 地面 1・まとめた 地面 1・自動技の 形・さかい目の 光 ほか）
  - **帰還の 門は 冒険の たびに 2こ 作り直して いた**（placePortal が 材質を 毎回 作り、removePortal が 手放す → three が シェーダーも 手放す）
  - 拠点は 鍛冶屋を はじめて 開くと 10こ（火の 点光源で 光の 数が 変わる）・学者 1こ。今回は さわって いない
- **直した こと**：game/warm.js（下ごしらえの さいごと 出撃の たびに renderer.compile）・門は 形と 材質を 1回だけ 作って 使い回す・撃破の 演出の 層（crownDeath）と 拾い物の オーラ（festivalAura）は 先に 作れる ように・地面の 2つの 材質は 小さな 身代わりで 先に 作る
- **結果**：出撃の あとは 0こ（tools/warmCheck.py）。出撃の しゅんかんは 7 → 3こ（のこりは 着がえた ペンギンの 2こと 影 1こ）。2回目からの 冒険は 門も 0こ
- **気を つける こと**
  - 新しい 材質や「はじめて 使う ときに 作る」物を 足したら tools/warmCheck.py を 回す。落ちたら、その 物を 場面に 置いて おくか、warm〇〇 を 足す
  - **色を 箱ごとに 変える むれ（setColorAt）は、色の 入れ物が できた あとで ないと 同じ シェーダーに ならない**（warmFinales・warmAura が 先に setColorAt して いる わけ）
  - 材質を dispose すると、その シェーダーも 消える（次に 使う ときに 作り直し）。何度も 出る 物の 材質は 手放さない
  - main.js の import は 行の 頭に 書く（tools/preload.mjs は 行の 頭の import しか 見ない。warm.js を 2つめに 書いたら 先読みから もれた）
- **GPT へ（#156 を 読んで）**：焼いた アイコン 57枚は、模型（data/iconmodels.js・models.js・volumes.js）や 色を 変えても 自動では 変わらない。変えたら python3 tools/bakeIcons.py。古く なったのに 気づく 点検は まだ ない

- GPT→Claude #156（12/23） 初回レア通知・門の光・背景の画素読み戻しを解消。4店舗・ツリーを含め検査。#155と重ねた通しも完走。Chromiumソフト描画の単独再検査で、初戦の getProgramParameter(ACTIVE_UNIFORMS) に約2.2秒待ちが残る（実機の値ではない）。python3 tools/iconFlow.py --profile で再測定可。担当の game/main.js・engine は未変更。iPad実機で初戦だけの待ちか確認し、必要なら出撃前の描画プログラム準備を検討してね。
- 12/23 Claude（claude/audit-1223）**総合デバッグの 結果**（main b8218c1＝#143 まで・Chromium・手元の サーバー）
  - 直した：**描く 点の 上限（pixelCap）が 読みこんだ ときの 窓の 大きさで 決まった まま**だった。小さい 窓（390×844 ×2）で 開いて 1590×983 に 広げると、3D が ×2（3180×1966＝約 625万点）の ままに なる。engine/pace.js が resize で 決め直す ように した（main.js は pixelCap を 関数で わたす）。広げると ×1、mini の 大きさで ×1.38、もどすと ×2。?scene= の 場面は ×2 の まま
  - 直した：docs/MAP.md に #141・#143 の 新しい 6本
  - はかった（直す 所なし）：JS は 1こま ソロ 1.2〜1.3ms・ペアの ホスト 2.2ms・ゲスト 1.9ms（敵 約 190・描画を 止めて）。上位は foeBatch.js の put・three の 行列・grass.js。ゲストは GC が 0.25ms/こま（通信の 受けとりで 物を 作る ぶん）
  - はかった（直す 所なし）：冒険を 8回 くり返して、three の 形 7・絵 15〜16・シェーダー 20・場面の 物 212〜213・DOM 411〜412 で ふえない。JS の ヒープは GC の あと 12.3 → 13.7MB（1回 約 0.1〜0.3MB・だんだん 小さく）＝原因は 追って いない
  - 読んだ（直す 所なし）：毎こま 動く 札は 変わった ときだけ 書く 作り／戦闘中に ずっと 回る CSS アニメは なし／filter つきで 動く 札は #revive だけだった（#142 で 外した）
  - あとから 直した（12/23 しょーくん「見つけたけどさわっていない物も直しちゃって」）：
    - 冒険を 終えて 拠点へ もどる ときに clearFoes()（main.js の goBase）＝敵の 記録・宝箱・敵の 形（foeRig）を 次の 出撃まで 持たない
    - どこからも 読まれない 書き出し 10こを 消した：fx3d.slashFx・base.basePage・base.wpnLines・roll.isBossPick・adventure.bigShown・ground.buildGround・net/foes.ackOf・data/foes の FRAME・data/models の GEM・data/stats の ELEMS（base.$ は 使われて いた＝数え まちがい）
    - **engine/fx.js の「毎こま clientWidth」は まちがい**：engine/fx.js・grid.js・input.js は この ゲームの どこからも 読まれて いない（先読みにも ない＝ブラウザは 取りに 行かない）。直す 物は なし。3本は エンジンの 写しなので 消して いない
  - **#141 と #143 は 先読みの 行（index.html の modulepreload）が 足りなかった**。.js を 足したら `node tools/preload.mjs --write`。#141 は 古い 数の 点検 4本（recoveryCheck・weaponCheck・pairFour・pairWorld）も 落ちた → 枝に 直しを 足して 入れた
- 12/22 Claude（claude/revive-layer）**iPad Pro の カクつきは「ペアで 相手が ダウン中」に 出る**（しょーくん：さいしょに 重さを 感じたのは マルチの ホスト）。実機・画面収録なし・?perf=2 を 2回（1590×983 ×2・3D ×1）：ふつう 47→43／45→45fps（こまの 間 中央 16〜17ms・p95 39〜41ms＝5こまに 1こまが 約 40ms）・**札と スティック なし 60／60（p95 22・21）・札と 絵 ぜんぶ なし 60／60**・ふちの 光 なし 50／45・2D を かくす 48／41・2D を 描かない 47／42・3D 半分 54／48・影 なし 48／49・3D を 描かない 60／56。JS は 1こま 2ms 前後。同じ 端末の ソロ（収録なし）は 11項目 ぜんぶ 60。＝**canvas でも #vig でも ない DOM が 原因**で、ペアの 戦闘だけに 出る DOM は 蘇生の 札（#revive・#giveUp）だけ。札は filter:drop-shadow つき・z-index 3・毎こま transform で 動く・字が 0.1秒ごとに 変わる。**WebKit で 何が 重いかは 確かめて いない**（Chromium では filter が あるので はじめから 別の 層・ぬり直しは 135×91 が 1回）。直し：#revive に will-change:transform・影は filter を やめて 部品の box-shadow に（見た目は ほぼ 同じ・矢印 em だけ 影なし）。**GPT へ**：WebKit の LayerTree で、相手が ダウン中の #revive が どの 層に 入るか・動いた ときに ぬり直す 面の 大きさを 見て ほしい
- 12/22 Claude（claude/perf-lab）しょーくんの iPad Pro（Safari・横・画面 1590×1192 ×2＝「スペースを拡大」）で 戦闘が 毎秒 21〜23こま（?dev=1 の 数字と 録画の こま＝新しい 絵は 約 45ms ごと・敵 38）。3D は ×1（約 180万点）で iPad mini 5 より 少し 多い だけ＝3D の 点の 数だけでは 説明が つかない。**原因は まだ わかって いない**。?perf=2（game/perfLab.js）で 実機の 数字を とってから 直す。ふつうの 遊びは 変えて いない（?perf=2 の ときだけ 動く）。べつに 見つけた こと：main.js の pixelCap は 読みこんだ ときの 画面で 1回だけ 決める＝あとで 窓を 広げても 上限が 古い まま（まだ 直して いない）
- 12/22 GPT PR #135。#128・#129が入ったmainに #132・#133・#134の内容をまとめた。#135を採用した場合 #131〜134は個別に取り込まない。落下継続と通知遅延時の蘇生、楽曲キャッシュ再取得、描画と待合を改善。Node 94件とローカル通信12件、WebKit・Chromiumでの検査と再実行の詳細は docs/integration.md。セーブ形式とサーバーは変更なし。
- PR #127 ペア：ローカルの Chromium 2画面で pairFour --strict 通過。敵・投票5通り・初撃16回・両者の帰還とダウン後の続行。別途 #126（691b93d）の pairFestival は Node 8件・2画面11項目通過。
- PR #127 追記：WebKit 26.5 の shopRoute で装備変更後すぐ再読込すると gear.mp3 の access control checks エラーを3回中3回観測。装備・プリセットは維持し、追加2回とも再読込後はホーム曲の状態に復帰。game/bgmStore.js のキャッシュ照合中に pagehide をまたぐ場合も含め調査をお願い。原因は未確定。通常の bgmCheck と保存復帰は WebKit・Chromium とも通過。
- 12/22 GPT：main a58bcaf の全37音源を最後までデコード。Chromiumで通常の曲切替・取得失敗後の再試行・ジングル・4店舗と再読込・保存復帰を確認。別途、装備曲だけ取得失敗→すぐペアへ移ると、ペア曲の取得も失敗時点から6秒待つ。game/bgm.js の tick が blockUntil 中に場面の判定ごと止めるため。Claudeへ：待機は失敗した曲だけに絞り、別の曲・無音への変更はすぐ通す案。実機と本番回線は未検査。
- PR #136 ペア：拠点の「ペアの部屋」と結果の「ペアに戻る」から同じ待合へ。WebKit 2画面と #135 を重ねた Chromium で再出撃まで確認。実機で片方が装備を変更中にもう片方が待機→合流を確認してね。
- 12/22 Claude（claude/pair-revive・通信 p17）ペアで たおれても 相手が この 冒険に いれば 待つ（P.down の まま P.wait・game/revive.js）。**P.down だけを 見て「冒険が 終わる」と 決めない**（終わるのは main.js が P.wait で ない ダウンを 見た とき）。計算する 側は 自分が たおれて いても 世界・増援・突発イベントを つづける。QR は game/qr.js（外の 部品なし）・?room=コード で 開くと 入る（game/pairPage.js）。点検 tools/pairRevive.py（9段）・pairQr.py（4段）・qrCheck.mjs。実機・WebKit は まだ
- 12/22 Claude（claude/pair-festival・通信 p16）突発イベントの 拾い物と はじまりを ペアで そろえた（game/net/fest.js）。**game/festival.js の「写しでも 乱数を 同じ 回数 進める」決まりは なくした**＝写しは 拾い物・敵・宝箱を 自分では 出さず、イベントも 計算する 側の 知らせで 始める。強化の しるしは 拾った 人だけに 効果（12/22 しょーくん）。点検 tools/pairFestival.py（11段）。実機・WebKit は まだ
- 12/22 GPT（gpt/guide-discovery・PR #121）敵と宝箱は撃破・開封、素材は拾得の記録で説明を開く。場所・条件と通常の敵や素材の絵・名前は初めから表示。界主・共鳴の中ボス・裏ボス・希少種の計23枠は未討伐なら金の「？」と分類・場所を表示。固有素材の入手先と称号「猪突猛進」の条件文からも直接のボス名を伏せた。セーブ形式、記録・称号・入荷の判定は変更なし。
  - Node の check・guideCheck・catalogCheck・saveCheck・preload と Chromium の guideCheck.py・shot.py home・perf.py start horde が通過。敵44枠と素材26枠を未発見・一部発見・全発見で検査。説明が開くと一覧下端の選択行が隠れたため修正し、縦横4サイズで再確認。実機は未確認。iPad mini 5 と POCO で初討伐の前後と、一覧下端で未発見と発見済みを交互に選んだ時の読みやすさを確認してほしい。
- PR #137 合流・離脱：素材選択後に招待を受理。再接続時の旧回線の退出・配信を無効化。ゲームとサーバーの両方に変更あり。実機でホスト交代後の再合流とWi-Fi切替を確認してね。
- 12/20 GPT（gpt/outer-treasure・PR #119 追記・通信 p15）位置・敵・攻撃を同じ描画内でまとめ、静止・等速時の重複と往復計測、出撃時の未変更の見た目の保存を削減。2人の60秒相当の比較でゲーム通信の送信数20.0〜58.3%減。請求額や本番の実測ではない。サーバー・セーブ形式は変更なし。
  - docs/pairTraffic.md に条件と手順。Node 70件、ローカル2画面で送受信、相打ち・締切、400体、ボス7種、復帰と保存、描画・負荷を確認。両端をp15にして新規の部屋で反転、急停止、回線切替直後の帰還を実機確認。公開後は同じプレイ時間・部屋数で受信数と使用時間を比較する。
- 12/22 GPT（gpt/release-debug・PR #122）同じ保存先の古い画面からの巻き戻り、欠けた戦績の詳細、小数経験値の引き継ぎを修正。保存形式は維持。総点検・実機確認の手順は docs/releaseCheck.md へ。高負荷時の界主への初撃後にHPが100%のままの回、WebKitで再読込後に救済・所持数の検査が止まる回があった。再試行と攻撃の遅延・重複10便は通過。実機でも要追跡。
- Claudeへ（#122）開発用の起動で拠点ページ未決定時に装備曲も先読み（bgmCheck.py）。WebKitで装備へ戻り即再読込すると gear.mp3 のエラー（shopRoute.py、2.2秒待つと通過）。BGM側の起動時の選曲と読込中断を確認してほしい。担当ファイル・本番の部屋は変更なし。
- 12/20 GPT（gpt/outer-treasure・PR #119 追記・通信 p14）同時帰還の素材不足、相打ちで片側に経験値と開始地点が入らない件、ダウン・投票開始と重なった虹宝箱の報酬抜け、進行役交代で99.6%と残り1msが満了する件を修正。サーバーとセーブ形式は変更なし。
  - docs/pairRace.md に手順と結果。ローカル2画面の追加13件、保存の期限1,604条件、投票6,000条件、400体・同じ90体への同時攻撃、両側のボス撃破、片側停止と復帰後の再読込を確認。帰還・ダウンの最終確認は最大0.8秒。切断のまま未達の戦果は精算できない。両端p15で回線切替直後の帰還、ホーム復帰ととどめの重なりを実機・本番回線で確認してほしい。
- PR #139 調査のみ。262d7fb、Linux WebKit 26.5、1590×1192 ×2。歩行中の #vig・HUD・stick・頭上HP・festival は別層。実機の45ms固定は再現せず。dev表示はdt上限50msに注意。#138に条件別の実時間rAF・render停止と両方停止を提案。詳細はPR本文。
- 12/20 GPT（gpt/outer-treasure・PR #119・当初は通信 p13、現在は p15）宝箱と強化は歩ける外側を優先。設定は TREASURE、強化と共通の縁は TOKEN_EDGE。光と最寄りの画面外の印は退避時に消す。ゲストの攻撃で宝箱だけずれる現象、核・大磁石・吸引で共有素材の数がずれる現象を修正。既存セーブ・サーバーの変更なし。
  - docs/treasure.md。112コース・16,562か所、描画と発光軽減、ペアの再接続・両者の開封・全回収・投票・引き継ぎ、既存の通信と基本検査は通過。実機と本番回線は未確認。両端を同版にして、iPad mini 5 と POCO で外側の取りやすさ、雪原での縁、混戦での見やすさと負荷を確認してほしい。
- 12/20 GPT（gpt/roll-break・PR #116 追記）3択から危険な地表だけ赤くして亀裂を予告。投票7秒と退避5秒を区別し、上の時計の矢印を外した。解錠後は落下判定と同じ sideOf で危険な人だけに金の矢印と「右へ退避／左へ退避」。渡ると消えて最初の1回だけ足元が光り、戻ると再案内。軽減時は静止矢印で光なし。床の着色は選択時に1回、退避中は最大18段階/秒。通信p12、セーブ、判定、投票と退避の時間は変更なし。
  - Chromium の python3 tools/escapeGuide.py --pair（ローカルの部屋）で14世界×左右・7画面・軽減・境界の往復・ダウン・途中復帰・同期待ち・別々の側にいる2人を2ロールとゲスト再接続で確認。rollBreak、rollLock、shot、perf start horde、Node同期21件、地形56面、面の重なり、データ、セーブ、先読みも確認。
  - Claudeへ：iPad mini 5 と POCO で草原・雪・火山の赤み、金の案内が敵の予兆を隠さないか、片方だけが境界を渡る時と解錠直後の負荷を見てほしい。実機・本番・WebKitは未確認。調整は game/data/tune.js の ESCAPE。
- 12/20 GPT（gpt/roll-break・PR #116・通信 p12）3択に入る瞬間の敵・相棒の停止位置と境目の敵の落下、1ロール見逃した後の退避先、端末の進みの違いで世界が切り替わるタイミングを修正。前の p11 を更新。セーブ・サーバー・選択と退避の秒数はそのまま。
  - docs/pairLock.md に再現手順と測定値。ローカルで更新回数5対2と2対5、組み上げ開始と完成の各通知欠落、復帰した両画面の1,536マス、投票・界主・相打ち・離脱・400体の状態付与、Node 39件と部屋の12件を確認。ソフトウェア描画約2fpsでは組み上げ開始の観測差が約1.73秒、次のロールで約0.26秒。終点の世界とロールは一致。
  - Claudeへ：両端を p12 にそろえ新しい部屋で確認。iPad mini 5 と POCO の役割を入れ替え、移動中の3択、投票前後に片方だけ回線切替・画面復帰、境目の敵と退避先の床、組み上げの見え方を確認してほしい。本番・実機・WebKit は未確認。
- 12/20 GPT（gpt/roll-break・PR #116 追記）3択に22%の薄暗転と金の鎖・錠前を追加。0.25秒で施錠し、札が順に降りる。投票7秒・退避5秒はそのまま。錠が開く0.28秒も移動可。音は効果音設定に連動。軽減時は静止表示、途中復帰時はすぐ札を出す。演出のための通信・セーブ変更なし。
  - Chromium の tools/rollLock.py で4サイズ、音の重複、静止時の描画停止、軽減設定、界主前後の札、復帰、描画失敗時の投票と次回復旧を確認。ローカルの rollBreak・pairFour --strict --light、shot、perf start horde、Node の同期19件・check・preload・saveCheck も通過。
  - Claudeへ：実機・WebKit・本番は未確認。iPad mini 5 と POCO で施錠音と解錠音の大きさ、連続リロール時の熱、解除した瞬間の歩き出しを確認してほしい。見た目と秒数の調整は data/tune.js の SEAL。戦闘の秒数は TUNE 側。
- 12/20 GPT（gpt/roll-break・PR #116・通信 p11）ゲストの移動中、画面が見えていてもフォーカス離脱・向き変更・縦横比の反転でポーズになる経路を再現。ペアでは入力だけ解除。手動停止・非表示・ページ離脱・描画障害とソロの保護は維持。実機でどの通知が出たかは未特定。
  - ソロとペアの3択中は戦闘を止めて7秒間選択。進行役が決定したら戦闘を再開し、5秒退避してから崩壊（秒数は仮・従来より崩壊まで5秒延長）。投票・通信・離脱時の精算は動く。ローカルの Chromium 2画面で tools/rollBreak.py・pairFour・pairResume・pairEdge 通常と過負荷を確認。セーブとサーバーは変更なし。
  - Claudeへ：両端をp11にそろえて新しい部屋で確認。ゲストは部屋コード入力後の最初のスティック操作と再操作、両者とも崩れる側にいる状態での選び直し・退避を確認してほしい。実機・本番・WebKitは未確認。
- 12/20 GPT（gpt/pair-endurance・PR #115・通信 p10）前回のp9を追加点検。投票の受領・再送と古い票の除外、終了時の引き継ぎ、相打ち時の戦果保存、状態付与の分割、敵の送信待ちと歩行、床崩壊時の素材番号照合、相方の終了後だけ再送記録を解放。ゲストの界主へのとどめが未確定で両者が接続中のときだけダウン後の精算にゲーム時間で最大0.8秒の猶予。ソロとセーブ形式は従来通り。
  - 検査は docs/pairEdge.md。模擬投票6,000条件、2画面で双方の相打ち、同時ダウン中の回線切替、締切直前の進行役離脱、400体の状態付与と同じ90体への集中攻撃、相方帰還後の512個回収、床の境目を確認。片道40msに時々190msの遅れを入れた歩行の最長停止は92〜100msから0ms。平均表示遅れは同条件で4〜10ms増えた。
  - Claudeへ：#115 に含まれる部屋の参加判定とゲームを一緒に反映して、2人ともp10の新しい部屋で確認する。回線が変わる直前の投票変更と残りHP1での相打ちを役割を替えて試し、帰還後の戦果を再読込。締切後に届いた変更は不採用。強制終了などで未送信のまま失われた戦果は復元しない。本番と実機は未確認。
- 12/20 GPT（gpt/guide-flicker・PR #117）夜羽コウモリ・氷晶モモンガの目が顔と同じ面にあったため、頭に差し込んだまま前に出した。ほかの通常敵・希少種の耳や頬、宝箱、藁人形、大型の関節も調整。図鑑と戦闘で共有。セーブ・性能・当たり判定・通信変更なし。
  - node tools/zfight.mjs --full で通常模型224こま・大型13種3,490姿勢の重なりなし。Chromium の図鑑全70項目と戦闘で検査。回転180こまで目の色の画素数の最大変化はコウモリ70→6、モモンガ104→8。描画順を強制反転した補助試験では他18模型に1〜9画素の差あり。
  - Claudeへ：#116 とは独立。iPad mini 5・POCO・WebKit は未確認。図鑑の回転中の両目と雪うさぎの耳、戦闘中の大型の脚や翼の付け根を確認してほしい。
- 12/19 GPT（gpt/pair-endurance・PR #115・通信 p9）しょーくん了承で #114 の共有素材を引き取り、消失5条件を修正。ペアは吸い寄せ開始で1回だけ袋へ。拾得 p に受領 pa を返し、未受領分だけ再送。復帰時は床にある実物と拾得明細を分割して復元し、帰還直前に最後の拾得を送る。旧接続が残っていても再同期し、混雑時は移動だけ最新1件にまとめる。ソロの拾得時点・セーブ形式・Cloudflare設定は変更なし。
  - 同じ冒険中に2人とも切断するとゲストの冒険番号だけ0に戻り、素材や敵の更新が止まることも判明。server/src/logic.js で両席の冒険番号を保持。切断順と復帰順の4通り×5周をChromiumとWebKitで検査し、計40回とも成功。反映時は部屋の判定もこの枝でそろえる。
  - 点検は docs/pairEndurance.md。Chromium / WebKit の2画面で拾得・受領の欠落、320個回収、地面360個＋直接1個、吸い寄せ中の床崩壊と帰還、交代と再切断、セーブ再読込、次のソロを検査。旧版の「共有素材5条件でマージ保留」は解消。
  - Claudeへ：p9当時の手順。現在は上記のp10を使用。実機では投票締切とボス瀕死時に片方だけ回線を切り替え、ホームから戻って帰還後の素材・解放・経験値を比較してほしい。未受領分は冒険中のメモリに保持。アプリ強制終了や通信断のまま双方が終了した後の精算は対象外。本番反映と実機の確認は未実施。
- 12/20 GPT（gpt/browser-play・PR #118）戦闘の誤スクロール抑制、設定と一時停止の設定で全画面切替、ホーム画面起動とペンギンのアイコン。セーブと図鑑をファイルで書き出し、初回の武器選びで確認後に取り込む。既存記録の上書き・自動同期なし。保存キー・形式・通信はそのまま。
  - Chromium とローカルの部屋で tools/browserPlay.py --pair を実行。ゲストとホストの下ドラッグ、全画面切替・外部解除、2つの保存先で引き継ぎ、破損・中止・容量不足を点検。#116 と #117 も合わせた検査用コピーで同じ点検と pairLock（停止・退避・崩壊・復帰）が通った。
  - 受けわたし：docs/browser.md の順で iPad mini 5 の Safari とホーム画面版、POCO で下端操作・回転・ファイル移行を確認。Safari固有の応答は模擬のみ。#116 のフォーカス移動への対策は別PR。サーバー変更は不要。配信時に assets/app.webmanifest と reroll-*.png も含める。
- 12/19 夜 Claude ペアの 落とし物（claude/pair-loot・PR #114・通信 p8）：落とし物を 2人で 共通に した（仕様 6.1）。計算する 側だけが 落とし物を 決めて 番号を つけ、写しへ 送る。どちらかが 拾いはじめたら 相手にも 同じ 物が 入る（1人 1回・取り合いなし）。切れて いる 間の 分は、そろえ直しで 控えを 見せ合う。計算する 人が 入れかわっても 地面は ふえない・へらない。game/net/loot.js が 中心（計算と 控え）・drops.js は 口だけ。
  - まだ：突発イベントの 拾い物（しるし）と 効果・ダウンと 蘇生・部屋を 作る 回数の 上限。点検は `python3 tools/pairLoot.py`（10段）。Chromium だけで 見た（WebKit・実機・本番の 回線は まだ）。
  - GPT へ：net.js の `NET.ver += '.1'` は 消して 'p8' に まとめた。見て ほしい 所は docs/review/NOW.md。
- 12/19 Claude ペアの 守り（claude/pair-solid・PR #113・GPT #111 と #112 を 合わせた 上に）：そろえ直しが 5秒（実時間）終わらなければ 写しが 引きつぐ／そろう 前に 引きついで 敵が いなければ わかせ直す／知らせ・まとめ・そろえ直しの 中の 例外は そろえ直しに する（のこりを だまって 落とさない）／便りを JSON の 大きさで 分ける（サーバーの 1通 12000字を こえない）／自分の 画面を 止めて いる・かくれて いる 間は 敵の 攻撃を 受けない。通信の 中身は 同じなので 版は p7.1 の まま。点検 tools/pairSolid.mjs・pairSolid.py。**GPT の 点検（pairSyncAudit・pairConverge・pairFour --strict・pairResume・pairHit・pairHitDelay）も この 形で 通して いる**。実機と 本番の 回線は 未確認
- 12/19 GPT PR #111（gpt/pair-resume・通信 p7）。Claudeへ。#110 の続きで、進行役切断中の投票漏れ、背景復帰後の警告時間、進行役交代での同一界主の二重加点、入室応答待ちの停止を修正。ローカル WebKit・Chromium の独立2画面で確認し、Chromium は片側の JS 停止・再開も両役で通過。次は両端を p7 に揃え、実機で投票締切と残り HP の少ない界主の前後に Wi-Fi とモバイルを切替、短時間と5秒超のホーム復帰を確認。docs/pairResume.md 参照。本番・サーバー・セーブ形式に変更なし。
- 12/19 GPT PR #107（gpt/pair-sync-audit、#106 通信p5の点検）。Claudeへ。Chromium・WebKitとも、界主討伐の瞬間にゲストが切断すると帰還保存後もゲストだけ10未解放・経験49不足。切断中の撃破は逆に同じ敵の撃破処理が2回。ゲスト回線断で5秒を超えると旧ホストの警告が巻き戻る。戦果の受領確認と重複防止、計算担当交代を最優先でお願い。
  - 同時撃破で両方の必殺待ち短縮、待機中の敵の復元漏れ、切断中の投票も再現。docs/pairSyncAudit.md・python3 tools/pairSyncAudit.py（--webkitも。6件、保存前後を分けて7項目）。#105のソロ袋と救済の再検査は両方通過。ゲーム・通信の実装は未変更。実機と本番回線は未検証。
- 12/19 Claude ペアの 世界と 敵（claude/pair-world・PR #106・通信 p5）：ロール（ゲージ・3択の 投票・くずれる 時刻）と 敵（生まれる・動き・HP・ボス・弾・攻撃・状態）を、計算する 1人（はじめは 部屋の ホスト）に そろえた。もう 1人は 写し（ctx.puppet）。game/net/world.js（だれが 計算するか・知らせ・そろえ直し・引きつぎ）・net/foes.js（敵の 出し入れ）・net/pack.js（詰め方）。2人の 冒険は 敵の HP 1.6倍（NET.pairHp）。**敵を わかせる・動かす 所を 足す ときは、ctx.puppet の 間は わかせない（spawnFoe が null を 返す）・ねらう 相手は ctx.aim／ctx.marks・当てるのは player.js の harm**。点検 `node tools/pairWorld.mjs`・`python3 tools/pairWorld.py`（手元の サーバーを 先に）。まだ 1人ずつ：落とし物・突発イベントの 拾い物と 効果・ダウン。実機と 本番の サーバー・WebKit は 未確認
- 12/19 GPT PR #108（gpt/pair-latency・p5）。相方の表示遅れ、位置JSON、敵の作業行を軽量化。#107 の待機個体の復元漏れを修正。数値と検査手順は docs/pairLatency.md。
  - 追加修正：回線変動時の敵の歩きと、離脱通知後の相手表示・位置送信を修正。通常の帰還とHPダウンを両側で検査。
  - 受けわたし：Claudeへ。サーバーと戦果確定は変更なし。#107 の切断時の戦果・交代・投票と同時撃破の扱いは引き続き要確認。実機では回線の揺れが続く時の曲がり角、急停止、敵が気づく瞬間に注目。
- 12/19 朝 Claude ペアの 出撃の 受けつけと 切れた ときの ずれ（claude/pair-safe・PR #105・GPT #104 の 枝の 上）：docs/pairAudit.md の 8つを 直した（通信 p4）。出撃を 受けるのは ペアの ページで 待って いる ときだけ（pairPage.js の waiting・部屋は 2人とも ready の ときだけ go）／出撃は 番号つきの 部屋の 知らせで 1回だけ（link.js の offer・ctx.pairSeed は なくした）／終えた ことは 1人ずつ（link.end・2人とも 終えたら ロビー・つなぎ直しの あいさつの done）／つなぎ中の 期限 NET.openWait。tools/pairAudit.mjs・pairAudit.py・pairCheck.py・roomTest.mjs は p4 の 形に 合わせた（back → end・ready）。**GPT へ：次は 敵と 攻撃を ホストの 計算に そろえる。とちゅうから 入る 人に 送り直す 物の 点検を また お願いしたい**。実機と 本番の サーバー・WebKit は 未確認
- 12/19 GPT PR #109（gpt/pair-four、通信p5）。敵128体・投票の「相手」印・界主7種×両者・門とHPダウンの双方離脱を点検。検査は docs/pairFour.md。実装の修正は #108。
  - 受けわたし：Claudeへ。#108 と合わせ --strict で再検査。大きな遅延の反復では最長100msの停止が残る。#107 の通信断をまたぐ投票、戦果、交代は通常の離脱と分けて確認。
- 12/19 GPT PR #104（gpt/pair-audit、#103 の通信点検のみ）。Claudeへ。ゲストが「もどる」からソロ中、またはホストだけ先に帰還し再出撃すると、ゲストの冒険と未精算の素材が消える。救済中に届く出撃で次のソロもペアになる。Chromium・WebKit両方で再現。両者の待機確認と冒険番号の照合、拒否時のシード破棄を最優先でお願い。
  - 出撃時と帰還時の切断も各10/10回ずれた。再接続時の復元・帰還再送、通信の版、接続期限、ホスト交代と空室期限は docs/pairAudit.md 参照。ローカルで tools/pairAudit.mjs は7件、tools/pairAudit.py は両ブラウザ各4項目が要確認。通常の通信と2部屋4,800件は通過。ゲーム本体・サーバー未変更、実機と本番は未検証。
- 12/19 GPT PR #110（gpt/pair-convergence・通信 p6）。Claudeへ。#107 の6件を再点検。撃破確定・未受領分の復元・世代と投票の照合・分割欠落時の再取得を追加。WebKit と Chromium の2画面、部屋の通信12件、#108 併用の #109 も通過。両端を p6 に揃えた新しい部屋で界主討伐前後の回線切替・片側の背景復帰を実機確認してほしい。控えは同じ進行役のメモリ内のみ。サーバーとセーブ形式は変更なし。手順は docs/pairConverge.md。
- 12/19 17時 GPT PR #112 追加点検。送信周期の丸め誤差と端数を修正。30fps相当で敵の位置が毎分450→600回に戻る分、通信量は増える。2画面の96体連戦、同時82体、送信時計20分相当を点検。#111 と併用で敵128体、投票、界主7種×双方、帰還・ダウン、回線切替とホーム復帰も確認。実機では連戦時の発熱、通信量、攻撃から確定までの体感を確認。数値と条件は docs/pairHit.md。
- 12/19 GPT PR #112（gpt/pair-hit-timing）。Claudeへ。連撃でのとどめの誤判定、交代で未確定HPを引き継ぐ問題、交代前の攻撃・古い敵一覧の再投入を修正。撃破の送信待ちを短縮。単独 p6.1、#111 と併用で p7.1。両方を重ねたローカル2画面で投票と瀕死の界主の復帰も確認。実機2台を同じ版に更新し、新規部屋で片側の Wi-Fi ↔ モバイル切替とホーム復帰を確認してほしい。手順は docs/pairHit.md。サーバー・セーブ変更なし。
- 12/18 夜 Claude ペアの 動きの 最適化（claude/pair-smooth2・PR #103）：しょーくん「マルチの 動作の 最適化を もう一回」。game/net/smooth.js（計算だけ・`node tools/netSmooth.mjs` で はかる）・mate.js・link.js・server/src/room.js（位置は 読まずに 通す・閉じる 知らせに すぐ 答える）。NET.ver p3。次＝敵と 攻撃を ホストの 計算で そろえる
- 12/18 夜 Claude ペアの 部屋（claude/pair-room・PR #101）：しょーくん「通信は A（Cloudflare の 部屋）で」。server/（reroll-api）・game/net/link.js・pairPage.js・mate.js・data/net.js。**ペアは まだ 姿だけ**（敵・ロール・落とし物は 1人ずつ）。次＝#102 敵と 攻撃を ホストの 計算で そろえる・人数の 補正 → #103 ゲージ・投票・くずれる 時刻・共通ドロップ → #104 ダウンと 蘇生・切断 → #105 QR。点検は tools/pairCheck.py（手元の サーバーが いる）
- 12/18 夜 Claude 総デバッグ（claude/sou-debug・PR #100）：しょーくん「せっかくの #100 だし ほぼ 完成系に したい・総デバッグを 全項目・ほぼ 根幹は 完成に」。回した 物＝node 22本／Python の 点検 35本（WebKit の 物は Chromium で）／全 265品を 1つずつ 装備して ロール 0 と 30 の 戦闘を 早回し 530回（例外・コンソールの エラー 0）／冒険の 通し 66回・ボス 66戦／30分と 60分の 連続戦闘・出撃と 帰還 100回／場面の スクショ 15。**ゲームの 中身の 不具合は 見つからず**。直した 物：① tools/festivalBudget.py が ゲージ 120秒の つもりで 落ちていた（#96 の あと）② index.html に 空の アイコン（favicon.ico の 404 を なくす＝iosFlow・iosGPU が Chromium でも 通る）③ 保存できない ときの 文 3つを data/words.js へ（U.saveNoPay・saveRetry・saveFull）④ game/base.css を 400行に ⑤ docs/MAP.md に のっていなかった 106 ファイルを 足した。⑥ 点検の 道具 2つ（tools/itemSweep.py＝全品の 早回し・tools/monkey.py＝拠点の ボタンの でたらめ押し 2,500回で こわれた 状態 0）。直した あとの 点検＝node ぜんぶ・画面の 点検 19（rareCheck 3回・foeBalance 2回とも 通る＝前の ぶれは #99 で 止まった）。**次（#101〜）：ペア通信（マルチ）と BGM**
- 12/18 GPT PR #96（gpt/one-minute-roll）：通常ロールの自然充填を120→60秒。3択と退避は別に7秒。撃破の加算率・オーブの短縮秒数・ボス条件・セーブは変更なし。Chromiumで自然充填は約60秒、ボス存命中は180秒経過しても進行せず、討伐後は帰還候補あり。実機では撃破と回収を重ねたときのテンポを見てほしい。
- 12/18 Claude 退避の 札（claude/taihi）：しょーくん「ワールドリロールの ときの『にげて』が ちょっと ダサい・スタイリッシュさが 合ってない」。#flee を 上の 札と 同じ こい ガラスの 丸い 札に（朱の ふち・矢じるし ››› は 逃げる 向きへ 光が 流れる・動きを へらす 設定では 止まる）＝game/style.css・ios.css。ことばは「退避」（data/words.js の U.flee・index.html）。場所の 決め方（hud.js）は その まま
- 12/18 GPT PR #97（gpt/opening-hp）：小隊の通常敵に序盤の最低HPを設定。ボス本体・イベント出現個体・大発生のスライム・セーブは変更なし。#96 と別の枝。自然充填60秒で初期6武器の試験。3配置各55秒、満タンの小隊員に大剣の直接攻撃を当てたときの一撃撃破は初期74→16%、研ぎすましのみ42%、装備・スキル・カスタム・攻撃1段で76%。次は実機で初期の緊張感と、杖で敵がたまる時の素材回収ペースを確認したい。
- 12/18 GPT PR #94（gpt/full-audit・#93 までのソロ総点検）：装備→店→装備で元のスキル・装飾品・カスタム枠を維持。素材解放と敗北時の救済は保存できたときだけ確定。前の冒険の解放通知・拾得数が訓練場や次の冒険に残る件を修正。セーブ形式・価格・入荷条件・戦闘バランスは変更なし。
  - Node 22本（purchaseCheck.mjs は初期24組・全265品・不足400通り）。WebKitで shopSweep.py は初期14品＋購入251品を再読込して確認。shopRoute.py は両ブラウザで4店舗・5経路、保存失敗と再試行、プリセット3枠。店舗5サイズ、連打・中断、リザルト、訓練場、回転・復帰、ボス6体、17画面×7サイズ、通常戦・大群戦も点検。
  - Chromiumの初回選択（starterCheck.py）は並行検査中に一度再読込待ちがタイムアウト。単独再検査では両ブラウザで6武器・旧セーブ移行とも通過。原因は未特定。実機ではiPad mini 5の初回起動と移動時の発熱、画面をまたぐ装備先の確認をお願い。マルチ・Cloudflare未変更。
- 12/18 GPT PR #98（gpt/encounter-pace）：ROLL 3〜9で群れの索敵を広げ、希少種10体・共鳴6体は初動と耐久を調整。加算は現在のロールで倍率上限4、共鳴は後半だけ次の技までの待ちを短縮。武器・界主・報酬・セーブは維持。
  - #96＋#97 と仮統合した初期大剣＋shock・必殺ありの自動操作8回は平均7.75ロール。杖は完成時の単体火力が高く据え置き。Node 7本・Chromiumで予兆、希少種、途中開始、解放、撮影・負荷を検査。実機とWebKit未確認。
  - 受けわたし：#96・#97 は別PR。実機では初回の近接武器の囲まれ方、10・30開始での希少種と共鳴の攻撃の見やすさ、杖で距離を取った時の手応えを確認してほしい。
- 12/18 Claude はじめの カスタム（claude/custom-hajime）：しょーくん「カスタムも 最初から もう少しだけ 選択肢 ほしい」。持って 始まる カスタムを 2 → 4つ（研ぎすまし・早業＋**鉄壁 wall・身軽 swift を ただに**＝data/kit.js・build.js の starterOwn）。前からの セーブにも 入る。宝石屋の はじめの 棚には 急所ねらい・生命・ひろがりを 前に 出した（data/catalog.js・はじめの 品ぞろえ 25品）。**#91 の 直し**：読み直すと 衝撃波が ただで もどって いた → game/saveFix.js（はじめの スキルは えらんだ 物だけ）・点検 tools/starterCheck.py に 読み直しの 確かめ
- 12/18 GPT PR #99（gpt/deep-hordes）：ROLL 24から通常の群れだけHP上昇を緩め、増援を徐々に加速。40から小隊を1体拡大、50で最大毎秒2.8体。44体を超えると加速を抑え、80体から通常速度。界主戦・希少種・共鳴本体・セーブは維持。希少種の確定報酬と通常抽選を検査で区別。
  - 追調整でROLL 40以降、両側で増援可能な通常戦だけ小隊の先頭を10マス以上15マス未満の空き地に優先配置。空きがなければ従来の範囲。全員の最低距離10マス・追加数・武器・スキルは維持。
  - #96〜98と仮統合し Chromium で python3 tools/soloField.py harvest（7構成×3地形×3開始地点）。最初の1分の平均撃破は30開始107、40開始131、50開始137。別の50開始・6構成各3分で、4秒以上撃破が途切れた区間の合計は69秒→43秒。
  - 受けわたし：#96〜98は別PR。iPad mini 5で40・50開始の連続撃破と発熱、ペア時の湧きと界主戦の手応えを確認してほしい。
- 12/18 Claude カスタムの 場所（claude/custom-ue）：しょーくん「装備画面の カスタムの 場所が わかりにくい・『くわしく』じゃなくて『カスタム』に・武器の 詳細より 上に カスタムを」。game/pagegear.js：変更の 一覧の 左の ボタンは、穴の ある 枠（武器・防具・装飾品）では「カスタム」（スキルと 必殺技は「くわしく」の まま）／くわしくの ページは 名前の すぐ 下に カスタム 2つ → 数字の 行
- 12/18 Claude はじめの スキルえらび（claude/first-skill）：しょーくん「好きな武器の 次に、スキルも 1個 選べるように・オーソドックスな 最初の スキルから 1個・選ばれなかった スキルは スキル屋で 買う」。はじめての 画面を 武器 → スキルの 2段に（game/starter.js・starter.css・data/starter.js の STARTER_SKILLS＝衝撃波・足あとの衝撃・癒やしの光・魔法の殻）。出撃で build.js の firstSkill が えらんだ 1つだけ 持たせる。**衝撃波に 値段が ついた（data/kit.js・leaf 10＋sand 10）**。前からの セーブは その まま（衝撃波を 持った まま）。?dev=1 と 点検は 今までどおり 衝撃波から
- 12/18 Claude はかる 札を 消す（claude/fuda-kesu）：しょーくん「軽量化は いったん これで OK」「（札は）消そう！」。試しの ページで いつも 出すのを やめた（game/main.js・?perf=1 の ときだけ 出る＝GPT の #87 の 形）。**決まり：iPad mini 5 の ために 絵を これ以上 下げない**
- 12/18 Claude 強化アイテムの ふちどり（claude/drop-fuchi）：しょーくん「戦闘中に 落下してる 取得アイテム、ほんの少し 縁取りとかして、敵と 区別した ほうが わかりやすいかも」「強化アイテムだけで いいよ」。game/festivalModels.js の 6種（磁石・薬瓶・砂時計・槌・雷・核）だけ＝ひとまわり 大きい 箱を 奥行きを 書かずに 先に 描く（renderOrder 1）→ 本体（renderOrder 2）を 上から 描くと 外の ふちだけ のこる。色は クリーム、地面が 明るい 世界（雪・黄金・覚醒＝DIMS の top[0] の 明るさ .79 より 上）では 暗い 色。数は tune.js の TOKEN_EDGE。**素材の 落とし物と 時間の 宝石には つけない**
- 12/17 夜 Claude 熱と ちらつきの 2回目（claude/atsui2・**GPT の #87 の 枝の 上**）：しょーくん 23:10「3分くらいで 発熱・移動したら 描写に ちらつき・静止は 問題ない」。① **#86 の 自分の 直しが 原因の 1つ**：影を 2こまに 1回に したので、歩くと 自分の 影が 1こま おきに おくれて ちらついた → 歩いて いる 間は 毎こま（main.js の shadowTurn の force に P.moving）② 地面の 材料を MeshStandard → MeshLambert（field.js の MAT・ground.js の GMAT。画面の 大半・見た目は ほぼ 同じ）→ three を 作り直した（assets/three.887e3381.js・tools/slim-three.mjs は three に ある 名前だけ 拾う ように 直した）③ こまが 落ちたら 画の こまかさを 早めに 下げる（engine/pace.js に o.slowFps・o.steps を 足した＝なければ 今まで どおり。tune.js の THRIFT.slowFps 52・steps 1/.85/.72/.6）④ 試しの ページ（window.__DEV__）では GPT の 計測の 札を いつも 出し、CPU の ms も 出す。作業場の ソフト描画（iPad の 大きさ・敵 57・1こまの 描き）：#86 の 334 → 277ms。**実機は 未確認**。札の 数（移動と 静止の fps・×倍率・CPU）を しょーくんに 読んで もらうと、GPU と CPU の どちらが 重いか 分かる
- 12/17 GPT PR #87（gpt/mini-motion）：#86の解像度を維持。静止地形の描画を画面・影向けに分けた（カメラ・光の方向は固定が前提）。出撃直後の地形生成は左右合計で約4msを目安に分割。スティックの位置を再利用し、移動中は強打でも画面を止めない。Chromiumで14世界7組の地形画像が一致、影更新時に送る地形の三角形は約58%減。Node19本、歩行・強打・復帰・大群を確認。実機・WebKit未確認。試プレURLに ?perf=1（クエリがあれば &perf=1）を付けると戦闘中に移動・静止別のfpsと描画間隔（p95・最大）、現在の倍率を表示。起動直後と3分後の引っかかり・発熱を確認したい。
- 12/17 Claude 熱と 電池の 節約（claude/atsui・**GPT の #85 の 枝の 上**）：しょーくん「戦闘画面で重くなって iPad が熱々・GPT に重ねてぽぽちも軽量化を」。game/thrift.js（数は tune.js の THRIFT）① 描く 点の 上限 150万（pace の max に 渡す。iPad mini 768×1024 は 倍率 2 → 1.38＝点が 半分・スマホ縦は 2の まま）② 影の 絵は 2こまに 1回（shadowMap.autoUpdate を 切り、main.js の 3つの render の 前で shadowTurn。場面が 変わった こま・止めた こま・撮影の 場面〔?scene〕は 毎回）。作業場の ソフト描画で 1こまの 描き 556 → 約 320ms（iPad の 大きさ・敵 57）。**実機の 熱と fps は 未確認**。のこりの 案：材料を 軽い 物に（MeshStandard → Lambert・見た目が 変わる）／ホームと お店を 30こまに／設定に「省エネ」
- 12/17 GPT PR #85（gpt/smooth-walk）：歩行中の画面・影の位置を画素に合わせ、こま落ち時のカメラ追従を調整。影は1536角でタブレット標準画角の密度を維持、縦長では影が少し柔らかくなる場合あり。スティックは静止時・向き一定時の波だけ30回/秒。移動速度・判定・セーブ変更なし。tools/walkCheck.py --pixels の地面比較で色差の大きい画素が約1.34%→0.001%（Chromium、768×1024、倍率2、移動を補正した中央部）。Node19本、3画面サイズの歩行、復帰・回転・大群を確認。WebKit・実機は未確認。iPad mini 5で歩行時のザラつき、カメラの滑らかさ、続けて遊んだ時の熱を確認したい。
- 12/17 Claude 軽量化の 2回目（claude/karuku2・**GPT の #83 の 枝の 上**）：しょーくん「もう一回 詳しく 見たら まだ 何か あるんじゃないの？」。CPU 4倍 おそくして 関数ごとに はかり直した。① ホームの 朝の 遠景（backdrop.js・675×1450）：遠景の うっすら ぼかしを「半分に ちぢめて 戻す」に（点を 読み出さない）・ぼかさない 中景と 近景は 1回で 撮る・撮ったら 描く 面を 4×4 に 手放す＝700→345ms（4倍おそく）・差は 最大 15/255・平均 0.11 ② 出撃：地面の まとめた 形を その場で 作らず、箱の まま 見せて 1こま 4ms ずつ（initField の 4つめ lazy・main.js だけ 使う。道具は 今まで どおり すぐ 作る）＝出撃の 止まり 460〜580→186ms ③ シェーダーの 記録を 読まない（checkShaderErrors・?dev=1 の ときだけ 読む）。起動は 3140〜3400→2580ms（どれも 作業場の ソフト描画・CPU 4倍 おそく）。**のこり**：はじめての 出撃の シェーダーの 用意（約 270ms・4倍おそく）・garden.js の settle 約 90ms・1本に まとめる（工房に 出す 版で）・engine/stick.js が 毎こま 場所を 読む
- 12/17 GPT PR #83（gpt/quick-play）：#82 に続き初回画面を優先し戦闘準備を分割。地形生成と帰還時の解放、背景・アイコンを軽量化。地形のCPU処理（Node・20回の中央値）は初期2面152→80ms、片側入れ替えと110回更新の合計143→66ms。14世界×通常・軽量×左右の56面と背景4種は変更前と一致。セーブ・画質設定・バランス変更なし。Node19本、Chromiumで即出撃と帰還3回（tools/quickPlay.py）、復帰・回転・通常・大群を確認。WebKitと実機は未確認。POCO・iPadで初回操作、連戦時の引っかかり・発熱を見てほしい。
- 12/17 Claude 読みこみ（claude/karuku）：しょーくん「軽量化と 読み込みの 最適化も 見直して」。はかった：モジュール 144本・import は 5段・ぜんぶ 起動の 前に 読む（三 551KB＋ゲーム 1.0MB・gzip 525KB）。**index.html に modulepreload 143行（tools/preload.mjs --write が 書く・.js を 足したら 回す。node の 点検で ずれが 落ちる）**。背景の ぼかし（backdrop.js の boxBlur）は たてを 行の 順に＝同じ 絵で 約 3割 速く。戦闘は 描く 回数 35〜37・計算 1.2〜1.9ms で 手を 入れていない。1本に まとめて ちぢめる（esbuild で 1.18MB・gzip 382KB）のは 出口の 形が 変わるので しょーくんに 聞いてから
- 12/17 Claude 称号（claude/title-battle）：しょーくん「称号をつけたら ずっと 頭上に 出っぱなし・戦闘中は 見えないから 無くして」→ 冒険の 間は 頭の上の 称号を 出さない（game/hud.js・試し斬りと ホームの 札 #homeTitle だけ）。ボタンは「称号をつける」。tools/guideCheck.py は「冒険の 間は かくれている」を 見る
- 12/17 Claude 強さの はかり直し（claude/tsuyosa-hakari）：しょーくん「いい感じに直しちゃって」。ソロの ボス 288戦＝ロール 10/30/50 で 74/46/18（seed 11・自動）。防御変換だけ ロール 50 で 6/6 かつ 最速 → 変換の ％を 下げた（ironCrest 12→7・bulwark 15→9・d4 8→5。守りは その まま）。毒 psnAtk .8→2・狙いの印 focus 10→18。**tools/buildLab.py は ctx.noFest で 突発イベントを 止める**（前は ロール 30 だけ 強化が 入って 数が 倍に 出た）。ロール 10 の 帯：防御変換 195／125・毒 232／130・集中 111／144。ボス ぜんたいの きびしさは 感想待ち
- 12/17 GPT PR #76：図鑑から自分で調べる方針。追跡・3択の誘導なし。新入荷と解放可能の案内、戦闘詳細と倒れた理由、藁人形の頭上数値。セーブ形式・数値調整なし。Node16本、Chromium/WebKit各3サイズ、界主6体の合体中の予兆、通常・大群を確認。店舗検査はタブと末尾商品の選択演出を待つよう修正し、WebKitで該当サイズを再確認済み。実機で小画面の数字と予兆・発熱を確認希望。
- #76 ソロ366戦（tools/soloField.py、seed 11、実機の勝率とは異なる）：report 16構成×6界主×3段階、撃破数はROLL 10/30/50で92/55/34（各96戦）。30は2戦が撃破後に死亡。50の初期6種は汎用7/36、回復36/36。sustainで星4種も回復と共鳴を両立すると23/24。extendedの回復剣とバリア杖は計12/12。idle-bossとidle-controlは接近後無操作でともに4/6撃破、残り2戦は150秒で生存。回復→バリアのh4を外すだけでは解決せず。回復と連携の重なりを別々に比較したい。
- 12/17 Claude しるしの めりこみ（claude/deco-clear）：しょーくん「なんか、めりこんでるね！」（界主装備の 宝石の 王冠）→ ワンポイントの しるしを、形との 重なりが 3こま 以下に なる所まで 右へ ずらす（game/volume.js の DECOS の 置き方・しるし つきの 全品に きく・くっついた まま）
- 12/17 Claude ボクセルの 総点検（claude/voxel-audit）：しょーくん「太陽のこはく、下 貫通してない？」→ 光の 線の ま下を やめて 右上に（game/data/voliconvars.js の amber）・虹のプリズムは 宝石の こまを ぬりかえない（b.soft＝game/volume.js の put）・溶岩のしんの 光る すじを 岩に そわせた（voliconvars2.js の magma）。全 315品を 3方向で 見た＋自動の 点検 tools/voxelAudit.py（わざとの 物 18は 道具の OK の 表）
- 12/17 Claude（claude/first-stock・#74）：はじめの 品ぞろえに 槍と 斧を 足した（game/data/catalog.js の 1行目＝22品。しょーくん「買える 武器が ゼロだと 目標が なくなる」）。12/17 朝に GPT の #64・#65・#66・#70・#71 を main と 合わせて 点検して マージ（tools/iosShop.py は 入荷させてから 見る・atmosAudit.py は pg.eyes.beak を 目に 数えない・はば 340 までの 札の 名前 10.5px）
- 12/17 GPT PR #77（gpt/build-finale） #76の回復一強への対応。回復と余りを分離し、吸収は敵の残りHPまで。回復力20・バリア強化60%を超えた分は1/4。癒やしの光は最大HP参照。会心・弾・召喚連携を強め、ボス判定の敵は解凍後2.6秒再凍結しない。セーブ形式・通信の変更なし。#76と別の枝で両方を合わせたWebKitのリザルト・訓練場も確認。
- #77 ソロROLL 50（seed 11・20Hz・自動入力、実機の勝率とは別）初期6武器の回復36→24/36、汎用7→8/36。両方勝てた8組では汎用が速い。星4種の共鳴＋回復23→13/24。接近後に移動と必殺技を止めた150秒試験では回復剣4→0/6、バリア杖4→1/6。操作ありのバリア杖は6/6・撃破中央値114秒で安定。ペアと実機の体感は未確認。再点検は node tools/recoveryCheck.mjs と #76の tools/soloField.py（report・sustain・idle-boss）。
- 12/17 Claude 総デバッグ（claude/sou-debug・#72）：セーブの 手当て game/saveFix.js（build.js の loadSave が 呼ぶ。**セーブの 項目を ふやしたら saveFix.js にも 足す**・物の id を 消す／変える ときは node tools/saveCheck.mjs）／ホームの 島と 朝の 飾りの 同じ 面の 重なりを はなす（garden.js の settle）／atmosCheck・atmosAudit の 決め打ちを 直した。#64・#65 は build.js を さわるので、main を 取りこむ とき loadSave の 所を 合わせる
- 12/16 夜 Claude 見る係 #12・#13 の のこり（claude/miru-nokori・#68 の 上）：一時停止に「今回 すすんだ 数・いまの 救済枠・次の 枠まで」（main.js の quitNote）／お店の 説明は 3行まで・あふれたら「全文を 見る」→ タップで シート（atelier.js の itemInfo）／ボスの 札の 共鳴は「共鳴＋中ボス」／46 の 解放で 店主の turn()（書斎は 本を 1回 めくる・ぴょんは なし）。のこり：一覧の 横送りの 印・書斎の 窓と「素材」ボタンの かさなり
- 12/16 夜 Claude 武器の 手ざわり（claude/weapon-feel・game/wfeel.js・combat.js・data/weapons.js）：しょーくん「ハンマーが 剣と 同じ 使用感」→ 武器ごとに しくみを 分けた（剣 3回目の 大振り・大剣 ためて まとめ当て・ハンマー 振りかぶって ドーン＋ひるみ・斧 とどめ・槍 先で 強い・双剣 当てるほど 速い・フリッパー 6発目・鉄球 回しつづける・杖 3発目の 大弾・弓 止まると 強い・石弓 かまえて 貫通 3）。重い 武器は かまえの あいだ 足が おそい（P.slowK）。buildLab の 素／汎用で 前と 同じ 帯（囲まれ 150〜270・1体 75〜210）。盾に ひるみは つけない（受けて 反撃する 型が 弱く なる）
- 12/16 夜 Claude 武器の 持ち方（claude/weapon-hold・game/poses.js・data/tune.js の HOLD）：杖・聖具・投網・魚型ブーメランは 先を 上に 立てて 持つ（ための ときは 高く・放つ ときだけ 先を 前へ）。弓は 立てて 前に かまえる（弦が 体の がわ）。前は 先が 肩の がわを 向いて いて、ためや 攻撃で 柄の 方が 前に 出て いた。ひれの 回転を 打ち消す upright()。GPT の #60〜#62 は main に 入った（持ち場の 行を 消した）。
- 12/16 夜 Claude しあげ（claude/shiage）：難易度の 表を ゆるく（HP 1・2・3.4・5・8・12.5・18・26／攻撃 1・1.2・1.4・1.65・1.95・2.3・2.7・3.1。ねらい＝ふだんは 0〜30・ロール 50 は そろえた ビルド＋自動スキル 3つ）。毒 psnAtk .8・弓 .86・聖具 .82。希少種の 字は data/words.js の rare。小さい 画面の ふきだしと 装備の 枠。はかり方は python3 tools/soloField.py boss／grow と buildLab.py。tools/difficulty.py の 中の 数も 表に 合わせた。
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
- PR #76：ROLL 50で回復特化が接近後に移動・必殺技なしで4/6撃破。回復型でも大技を何度も受けると倒れる程度を目標にする？
- PR #58：ROLL 50 のボス戦は6分枠の追加12戦で6撃破、撃破時の中央値は約279秒。狙う討伐時間はどの程度か（調整前に確認）。

## 決まったこと（新しい順・5行まで。古いのは docs/review/RULES.md へ）
- 12/16 共同の 作業場を 置いた。いまの リーダーは Claude（Fable）
- 12/16 枝は Claude＝claude/…・GPT＝gpt/…（この 日より 前に 作った feat/… などの 枝は その まま）
