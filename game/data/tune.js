export const REWARD = { delay:.14, open:.44, shine:.32, end:1.25, stagger:48, appear:230 };
export const RESCUE = { extra: .5, max: 4.5, reset: 45, height: 4.8, flight: .66, bounce: .23, rise: .48, inset: 2.5 };
export const BALANCE = {
  thaw:2.6, healKnee:20, barrierKnee:60, excessRate:.25,
  smite:10, mendEdge:15, mend:12, wave:32, strike:20, strikeCd:2,
  h4:30, overflow:50, excessCd:1, thankBell:35, thankCd:6,
  twinShot:75, stream:115, shock:85, eye:12, fang:45, dawnHp:-10,
  shell:35, steadfast:10, tome:12,
  guardPlate:6, rampart:4, arcane:160, prism:100,
};
// 連携はスキル枠ごとに最大1つ。全候補を満たしても強化は1段だけ。powは参照値の％。強化時は通常の効果を置き換える。
const link = (ev, cd, normal, strong, act, cond={}) => ({
  normal, strong, fx:{t:'on',ev,cd,gen:2,...cond,act},
});
export const SYNERGY = {
  spark: link('crit',1.8,80,125,{do:'chain',n:3,r:4}),
  glacier: link('hit',2.6,70,115,{do:'chain',n:4,r:4},{need:'frz'}),
  spore: link('hit',3,50,85,{do:'boom',r:2.5,sec:3},{need:'psn'}),
  flare: link('hit',2.4,85,135,{do:'nova',r:2.7},{need:'brn'}),
  tide: link('overheal',3,92,140,{do:'smite',of:'heal',r:9}),
  bastion: link('barrierBreak',6,105,165,{do:'frost',r:3.2,sec:1.3}),
  flock: link('sumHit',2.4,65,105,{do:'boom',r:2,sec:2.5}),
  drift: link('move',2,60,95,{do:'strike',r:8,n:3},{every:9}),
  forge: link('blocked',2.5,85,130,{do:'blaze',r:2.7,sec:2}),
  orbit: link('attack',1.5,95,155,{do:'shot',pierce:3,range:10},{every:5}),
  meteor: link('hit',2.8,95,155,{do:'strike',n:2,r:10},{need:'still'}),
  harvest: link('kill',3,55,90,{do:'pull',r:4.5},{gen:1}),
  dawn: link('hpCross',18,8,14,{do:'aurora',of:'hp',bar:9}),
  twin: link('ultimate',5,70,110,{do:'multi',n:2,gap:.38,r:3.5}),
  thorn: link('hurt',3,80,125,{do:'nova',of:'def',r:3,at:'self'}),
  nest: link('sumHit',3,6,11,{do:'heal',of:'hp'}),
  shell: link('heal',4,24,40,{do:'barrier',of:'heal'}),
  thunder: link('status',3.2,55,90,{do:'chain',n:3,r:4}),
};
// 鎖の演出（秒）。投票と退避の時計は別。面積は端末ごとの描画上限。
export const SEAL = {
  shut:.25, settle:.68, release:.28, shine:2.6, sweep:.74, dim:.22, sparks:12,
  width:390, height:770, maxScale:1.48, pixels:1.15e6, litePixels:5e5, shineHz:24,
};
export const ESCAPE = { red:0xf43b42, fissure:0x351327, pitch:5, initial:.38, tint:.39, deepen:.21, paintHz:18, arrowSec:.86, glowSec:.52 };
// UI演出（ミリ秒）。入力受付・戦闘の時刻には使わない
export const UI_MOTION = {
  island: 760, logo: 520, row: 340, page: 240, panel: 290,
  step: 44, tap: 290, select: 230, gate: 410, shine: 4700,
};
// 数字は ぜんぶ ここ（仕様書の「仮の値」。実機で 調整パネル ?dev=1 から 決める・製品の 決まった値に しない）
export const SKILL_SHOW = {
  boxes:320, light:144, crowded:100, marks:12, quietMarks:4, specials:12,
  signLife:.44, signGap:.11, noteGap:.13, chordGap:.12, warningMargin:.24,
  poseTime:.6, blessRate:2,
};
// 戦場の影。タブレットの標準画角では従来の 2048 / 48 と同じ密度。
export const WALK_VIEW = { sun:[-7,16,9], map:1536, min:18, max:24, pad:3, followHz:60, orbHz:30 };
// 熱と 電池の 節約（game/thrift.js）：pixels＝描く 点の 上限（スマホ縦の 2倍 約 130万は その まま・iPad は 約 1.4倍に なる）・shadowEvery＝影を 撮りなおす こまの 間
// slowFps・steps＝こまが 落ちたら（平均 slowFps より 下が 3秒）画の こまかさを 1段ずつ 下げる（60こまを 保つ ほうを 先に する）
export const THRIFT = { slowFps: 52, steps: [1, .85, .72, .6], pixels: 1.5e6, shadowEvery: 2, baseFps: 30, baseBusy: 1.2, groundMs: 4, samples: 120, reportMs: 1000, labSec: 2.5, labWarm: .8 };   // lab…＝?perf=2 の 自動しんだん（1つの 止め方を はかる 秒・切りかえた あと 見ない 秒）
export const TUNE = {
  // フィールド（はば fieldW × たて fieldH の 中に 縦長の 楕円・左右に 半分ずつ）・岩山（片側に 何こ・1つ 何マスから 何マス）
  fieldW: 32, fieldH: 48, mounts: 2, mountMin: 3, mountMax: 5,
  courseRows: [.23, .38, .54, .72, .84],  // 道沿いの目印（北からの位置）
  // 左右の さかいの ずれ（まん中から 何マスまで・0 で まっすぐ）
  seam: 2, seamLine: 0,
  // ボクセルの こまかさ（1マスを res × res に わける・1／2／4）と 光（明るさ・遠くの もや）
  res: 3, expo: 1, haze: 1,
  // カメラ（横に 何マス 見えるか・高さの 角度・キャラを まん中より 何マス 下に〔マイナスで 上に〕）
  northMargin: .25, northMax: 184, // 北端の札に残す高さ（画面内の比率と上限px）
  viewTiles: 14, camEl: 45, camLead: -1, camK: 7,
  // うごき（1秒に 何マス・向き〔0 は 360度・8 は 8方向に そろえる〕・キャラの まわりの 点の数〔ここを タップで 必殺技・長押しの ときは あるかない〕・方向の ガイド〔長押しの とき〕）
  speed: 6, dirs: 0, dead: 44, guide: 1,
  // スティック（1 下の まん中に 固定・0 長押し〔キャラ → 指〕）・さわる 場所の 半径（点）・下からの 高さ（点）・ガラスの 玉（1 出す）・玉の 大きさ（さわる 場所の 何わり）・指の 所の 光（1 出す）
  stick: 1, stickR: 88, stickY: 88, stickOrb: 1, orbK: .82, orbA: .55, stickAura: 1,
  // 体力
  hp: 120, iframes: .5, regen: 2,
  // 撃破ゲージ（何もしなくても 満タンまで 何秒・1体 たおすと 何％）
  gaugeSec: 60, perKill: .45,
  // ロール（戦闘を止めて3択・再開して退避・落下・組み上がり）
  warnSec: 7, escapeSec: 5, fallSec: 1.8, buildSec: 1.8,
  // 敵（1秒に わく 数〔ならした 数〕・いっしょに いる 数まで・新しい 世界の 最初の 波・強さと 速さの 倍）
  spawnPerSec: 1.6, enemyMax: 140, waveBurst: 26, enemyHp: 1, enemySpd: 1, enemyDmg: 1,
  // 敵の編成（特殊な敵の抽選単位・小隊内の半径・小隊が気づく距離）
  packMin: 5, packMax: 9, packR: 2.8, aggro: 7,
  squads: [[7,3,5],[3,2,4],[0,2,3]],  // [開始ロール, 小隊の最小, 最大]。強敵抽選用の編成人数とは独立
  hunt: { from:24, hp:4, growth:.02, full:50, rate:.75, fade:44, stop:80, larger:40, extra:1, preferWithin:15 },
  spawnGap: 1.35, squadGap: 4, roamR: .85, waveFar: 8, trickleFar: 10,
  squadDelay: .12, delaySteps: 4,
  openingSight: [0,0,0,.3,.6,.9,1.2,1.5,1.5,1.5],  // 最初の界主まで。群れが気づく距離の加算
  // 自分の 攻撃（速さと 強さの 倍・ビルドの 計算の あとに かける）
  atkRate: 1, atkDmg: 1,
  // 効果の 連鎖（何段まで・1こまに 動く 数まで）・召喚の こぺん（攻撃力の 何倍・何秒に 1回 つつく）
  chainMax: 3, procBudget: 120, sumAtk: .4, sumRate: .7, splitSame: .25, pierceUp: 1.15, psnAtk: 2,   // splitSame：分裂の 2発目からが 同じ 敵に 当たった ときの 強さ・pierceUp：貫通する たびに 強く・psnAtk：毒の 1秒ぶん（攻撃力の 倍・0.5秒ごとに 半分ずつ。12/16 夜 .6 → .8）
  // ツリーの ポイント（はじめの spEasy 点は spExp 体で 1点・そのあとは spExp2 体で 1点・何点まで。12/16 あとの 点は ゆっくり）
  spExp: 60, spExp2: 90, spEasy: 4, spMax: 12,
  // 2度押しで 決める 所（冒険を終了・持ちかえる）：前の 押下から armGap 秒 あけた 押下だけ 決める（連打の あいだは 待ちが のびる）
  // 画面が かわって calmSec 秒は 拠点の タップを 受けない・そのあとも 前の タップから mashGap 秒 より 短い 連打は 受けない
  armGap: .4, calmSec: .45, mashGap: .25,
  // 草むら（風の 強さ・切れてから 生えなおす 秒）
  wind: 1, regrow: 7,
  // 落とし物（すいよせる 半径・落とす わりあい・めずらしい物の わりあい）
  magnet: 2.6, dropRate: .6, rareRate: .012,
  // 必殺技（待ちの 秒は data/kit.js の 技ごと。1体 たおすと 何秒 ちぢむ・1回の 待ちで ちぢむのは 待ちの 何わりまで）
  spPerKill: .3, spCutMax: .5,
  // 必殺技の ため（タップから 解放までの 秒・0 で すぐ）・敵の 予備動作の 長さ（倍・data/foes.js の atk.wind に かける）
  spWind: .22, foeWind: 1,
};
// お店の通常入荷。戦闘の開始地点や界主討伐の解放とは独立。
export const CATALOG_ROLLS = [0,1,3,5,7,10,13,16,20,25,30,35,40];
// 環境だけに使用。島ごとの上限と主人公の視認範囲。
export const AIR={butterflies:2,cap:88,low:8,pools:5,tint:.26,samples:490,width:10,depth:15,clear:1.85,life:4.6};
// 拾い物の光。足元はぼかし、予兆の輪と区別する。
export const LOOT_LIGHT={
  color:{magnet:0xff7057,rain:0x75ff93,rapid:0x6ed8ff,power:0xff983c,thunder:0xffe163,core:0xd391ff},
  cycle:3.2, size:2.05, fade:.46, opacity:.31, pulse:.035, core:1.22, dim:.56,
  orbSize:1.12, orbLight:[.08,.115,.15,.2], sparks:8, interval:2.9, rise:1.05,
};
// 見た目専用。判定・落下・吸引・加算の時計は変えない。
export const CLARITY={
  near:10, crowded:42, calm:25, hold:.65, particles:240, burst:3,
  trails:[32,8], waves:[8,3], shake:.3, bolt:[5,2],
  join:[.43,.86], spark:.75, tokenCap:20, labelRange:3.3,
};
// 突発イベント。追加枠は当選した場合のみ。上限ロール、当選、追加、祝福。
export const FEST_UI={pitch:36,height:42,slide:.085,fade:.22,life:1.2,interval:.4,line:24,lift:72,limit:9};
// 強化アイテムと宝箱の ふちどり（敵と 見分ける・game/festivalModels.js）：w＝太さ（箱の 外へ）・c＝色・dark＝地面が 明るい 世界（明るさ bright より 上＝雪・黄金・覚醒）の 色
export const TOKEN_EDGE={w:.03,c:0xfff6dc,dark:0x2a2433,bright:.79};
// 外側の抽選率。距離は左右の境目から、幅はその行の片側だけで測る。
export const TREASURE={
  outer:{rainbow:1,chest:.85,rapid:.75,power:.75,thunder:.75,rain:.6,magnet:.8},
  fraction:.54, seam:6, gap:2, pathExtra:5, maxSteps:16,
  light:0xffd36c, prism:0xb9fff7, height:2.35, width:.42, opacity:.39, reach:3, collectDelay:.25 };
export const FEST={
  odds:[[5,.35,0,.015],[10,.45,.05,.03],[20,.60,.15,.055],[30,.75,.25,.08],[50,.85,.35,.11],[Infinity,1,.5,.16]],
  delay:4, seconds:20, cut:2.35, firstPower:6, powerGap:24, bonusTime:10,
  instant:.25, secondsByRank:[.15,.5,1.5,5], threshold:[.66,.94,.995,1],
  orbMax:160, flights:32, magnet:1.8, collect:1.05, fly:.43, attract:20,
  waves:4, perWave:6, waveGap:2.1, magnetAt:7, spawnRadius:6,
  chestAt:16, chestRate:.42, chestCount:5, cap:32,
  harvest:3, lucky:5, fever:3, torrent:2, power:2, rapid:3, giant:1.6, sp:7,
  echoAtk:1.35, echoHeal:.025, regen:.06, revive:.6, ward:2, rainGap:1.25,
  thunderGap:.75, thunderDmg:2.8, twinGap:.9, twinDmg:.8, range:9,
  packs:{parade:9,thief:3,beast:3,kings:2}, weak:.35, weakDmg:.2, kingHp:.35,
  gems:4, coreSeconds:3, speed:3.6, bonusDrops:5,
};
// 命中・撃破（秒、半径は表示ピクセル）。通常・撃破・会心／必殺・大型撃破。
// 武器の構え・命中の強調。攻撃倍率と間隔は weapons.js のまま。
export const RHYTHM = {
  draw:.67, snap:.25, sweepStep:.34, netPull:3.6, relicPull:2.5,
  returnSpeed:1.26, guardPush:1.46, crowd:3, heavyStop:.045,
  trail:.054, rateLimit:.09, pitchCap:1.58, quiet:4, full:9,
  notes:{
    sword:[610,290], greatsword:[278,63], axe:[340,76], spear:[880,500],
    hammer:[150,38], ironball:[295,122], shield:[390,131], sled:[420,125],
    flipper:[316,205], twinblade:[784,390], staff:[590,988], relic:[880,1320],
    bow:[698,370], crossbow:[440,98], boomerang:[660,290], net:[320,440], cannon:[214,62],
  },
};
export const IMPACT = {
  limit: 12, size: 168, window: 2.4, steps: [3, 6, 10, 20],
  badgeY: .31, pop: .18, popTime: .16,
  victory: 1.45, stop: .038, stopBoss: .075, cooldown: .38, beat: .14,
  life: [0,.15,.23,.28,.42], radius: [0,21,32,47,72], rays: [0,4,6,9,14],
};
// ペンギンの道具。入荷は通常の操作を覚えてから1系統ずつ。
// ひれの先・道具の支点（胴の座標）と動作のタイミング
export const ROOK_HOLD = {
  tip:.385, front:.43, out:.24, round:.12, seam:.012, side:.62, bob:.018, start:.44, ready:.93, recover:.64,
  loop:.315, bellY:.52, bellZ:.21, raise:.27, forward:.12, ring:.84, sway:5, cheer:.54, hop:.05,
  lower:.26, putDown:.18, wall:7.5, boxY:.334, boxZ:.576, back:.12, drop:.09, squat:.055, bend:.14, hide:.42, show:.55,
  open:1.4, wide:.32, high:.2, lip:.24, jaw:.68, gap:.047, chest:.08, breath:.055, inhale:.12, recoil:.17,
  gemY:.32, gemZ:.23, core:.13, stone:.12, arc:.135, edge:.10, swallow:.78, flare:.65,
  voiceY:.34, voiceZ:.2, inletY:.107, inletZ:.25, grip:.064, handleY:.061, join:.42, liftSpeed:16,
  refill:.4, boxScale:.83, tilt:.17,
};
export const ROOK = {
  weapons:{
    gemspit:{kind:'bolt',model:'gemspit',links:['glacier','flare','thunder'],rate:1.35,mult:1.05,range:7,speed:16,knock:.25},
    choir:{kind:'call',model:'choir',links:['nest','flock','tide'],rate:1.2,mult:.4,range:8,knock:.1},
    voice:{kind:'arc',model:'voice',links:['twin','harvest','bastion'],rate:1.28,mult:1.18,reach:3.4,arc:360,knock:.35},
    nestbox:{kind:'bolt',model:'nestbox',links:['meteor','orbit','spore'],rate:1.65,mult:.91,range:7.5,speed:18,knock:.18},
  },
  stone:{chord:[523,659,784,1047,1319],targets:3,extra:1,wind:.055,jump:4.2,decay:.72,r:1.65,power:.46,sec:1.2,split:.18,life:1.55,max:16},
  voice:{reply:466,area:10,duration:.29,beat:3,echo:.64,delay:.35,outer:1.18,sec:1.1,pull:3.8},
  nest:{bass:230,max:2,life:13,spacing:2.3,build:.32,place:1.4,extra:1,bonus:35,chain:3,jump:4,sec:1.4,burst:4},
  choir:{note:988,cap:3,life:10,extra:12,boost:.26,stuck:.85,heal:35,bar:55,cd:3.5,reach:9,leash:11},
  stock:{
    riverGem:[5,{sand:14,leaf:10}],glacierGem:[13,{frost:22,core:1}],lavaGem:[25,{ember:22,magma:1}],
    starChime:[7,{leaf:16,wood:10}],dewChime:[16,{leaf:18,gleaf:1}],guardChime:[30,{starShard:1,frost:16}],
    brassVoice:[3,{sand:16}],windVoice:[13,{wood:20,amber:1}],snowVoice:[20,{frost:22,core:1}],
    pineNest:[10,{wood:22,sand:10}],thornNest:[16,{wood:18,gleaf:1}],boltNest:[35,{gemShard:20,prism:1}],
  },
};
// 調整パネルの 行：[名前, ラベル, 最小, 最大, きざみ]
export const TUNE_UI = [
  ['fieldW', 'フィールドの はば（作りなおすと 変わる）', 20, 48, 2],
  ['fieldH', 'フィールドの たて（作りなおすと 変わる）', 24, 72, 2],
  ['res', 'ボクセルの こまかさ（1・2・4・作りなおすと 変わる）', 1, 4, 1],
  ['expo', '明るさ', .6, 1.6, .05],
  ['haze', '遠くの もや（0 なし・1 ふつう）', 0, 2, .1],
  ['seam', '左右の さかいの ずれ（マス・作りなおすと 変わる）', 0, 4, 1],
  ['seamLine', 'さかいの 光る 線（0 けす・1 出す）', 0, 1, 1],
  ['mounts', '岩山の 数（片側・作りなおすと 変わる）', 0, 8, 1],
  ['mountMin', '岩山の 大きさ（小さい・マス）', 1, 8, 1],
  ['mountMax', '岩山の 大きさ（大きい・マス）', 1, 10, 1],
  ['viewTiles', 'カメラ 横に 見える マス', 10, 26, .5],
  ['camEl', 'カメラの 角度', 35, 80, 1],
  ['camLead', 'キャラを まん中より 下に（マイナスで 上に）', -6, 6, .25],
  ['speed', 'あるく 速さ（マス/秒）', 3, 10, .25],
  ['stick', 'スティック（1）・長押し（0）', 0, 1, 1],
  ['stickR', 'スティックの 大きさ（半径）', 36, 140, 2],
  ['stickY', 'スティックの 下からの 高さ', 16, 260, 2],
  ['stickOrb', 'スティックの 玉（1 出す・0 けす）', 0, 1, 1],
  ['orbK', '玉の 大きさ（さわる 場所の 何わり）', .3, 1, .02],
  ['orbA', '玉の こさ（0 すけすけ〜1 くっきり）', .1, 1, .05],
  ['stickAura', '指の 所の 光（1 出す・0 けす）', 0, 1, 1],
  ['dirs', '向き 360度（0）・8方向（8）', 0, 8, 8],
  ['dead', 'キャラの まわり（タップで 必殺技）', 20, 90, 2],
  ['guide', '方向の ガイド（長押しの とき・1 出す・0 けす）', 0, 1, 1],
  ['gaugeSec', 'ゲージが 自然に たまる 秒', 20, 240, 5],
  ['perKill', '1体で ゲージ ％', 0, 2, .05],
  ['warnSec', '3択で 戦闘を 止める 秒', 3, 12, .5],
  ['spawnPerSec', '敵が わく 速さ（体/秒）', 0, 12, .2],
  ['enemyMax', '敵の 数まで', 20, 400, 10],
  ['waveBurst', '新しい 世界の 最初の 波', 0, 80, 2],
  ['packMin', '編成の 人数（すくない）', 1, 20, 1],
  ['packMax', '編成の 人数（おおい）', 1, 30, 1],
  ['packR', '小隊の ちらばり', .5, 5, .25],
  ['aggro', '気づく 近さ（マス）', 2, 16, .5],
  ['enemyHp', '敵の かたさ（倍）', .3, 3, .1],
  ['enemySpd', '敵の 速さ（倍）', .4, 2, .05],
  ['enemyDmg', '敵の 強さ（倍）', 0, 3, .1],
  ['foeWind', '敵の 予備動作（倍）', .3, 2.5, .05],
  ['spWind', '必殺技の ため（秒）', 0, .6, .02],
  ['atkRate', '攻撃の 速さ（倍）', .3, 3, .1],
  ['atkDmg', '攻撃の 強さ（倍）', .3, 4, .1],
  ['wind', '草を ゆらす 風', 0, 3, .1],
  ['regrow', '草が 生えなおす 秒', 1, 30, 1],
  ['magnet', 'すいよせる 半径', .5, 8, .1],
  ['dropRate', '落とす わりあい', 0, 1, .05],
  ['spPerKill', '1体で 必殺技 何秒 ちぢむ', 0, 2, .05],
  ['spCutMax', '必殺技 ちぢむのは 待ちの 何わりまで', 0, 1, .05],
  ['chainMax', '効果の 連鎖 何段まで', 1, 6, 1],
  ['sumAtk', 'こぺんの 強さ（攻撃力の 倍）', .1, 2, .05],
  ['splitSame', '分裂：同じ 敵への 2発目から（倍）', .1, 1, .05],
  ['spExp', 'ツリー 1点に たおす 数', 10, 200, 5],
  ['spExp2', 'ツリー あとの 1点に たおす 数', 10, 300, 5],
  ['spEasy', 'ツリー はじめの 点の 数', 0, 12, 1],
  ['spMax', 'ツリーの ポイント 何点まで', 4, 25, 1],
];
// 通常世界の増援。ロールは開始地点を含む絶対値。各群れで通常枠を最大1つ置換。
export const RAID = {
  first: 3, chance: .65, batRoll: 5, batChance: .28, perKind: 5,
  necroRoll: 7, necroChance: .32, bones: 2, lifetimeBones: 4, radius: 1.65, safe: 1.25,
  retreat: .48, recovery: .45, minimumWind: .55,
  necro: { hp: 38, spd: 1.25, dmg: 5, area: .95, r: .45, range: 6, cd: 6, windup: 1.35 },
  bone: { hp: 9, spd: 2.6, dmg: 4, r: .29,
    atk: { kind: 'pinch', reach: .75, arc: 95, wind: .45, hitT: .16, rec: .45, cd: 1.3 } },
  bud: { hp: 26, spd: 1.75, dmg: 6, r: .43,
    atk: { kind: 'leap', reach: 2.6, wind: .58, hitT: .42, lunge: 6, hop: .85, rec: .65, cd: 2 } },
  kiln: { hp: 22, spd: 1.3, dmg: 7, r: .39, range: 6, cd: 3.8, windup: 1.12, area: 1.2 },
  prism: { hp: 16, spd: 1.6, dmg: 4, r: .36, range: 6, cd: 3.4, windup: .85, fan: 3, fanA: .36, shotSpd: 4.6 },
  bat: { hp: 13, spd: 2.4, dmg: 5, r: .31,
    atk: { kind: 'dive', reach: 2.7, wind: .5, hitT: .36, lunge: 10, rec: .55, cd: 1.8 } },
};
// 大型の敵専用。1ボクセルの幅と見本の縮尺、予備動作を見せる秒数
export const LEGEND = {
  period:20, cost:1, drops:1, xp:60,
  king:{ hp:1620, dmg:16, spd:1.85, r:1.05,
    atk:{ kind:'slam', wind:1.05, reach:3, area:3.5, hitT:.28, rec:.8, cd:1.65,
      alt:{ kind:'leap', wind:.85, reach:6, hitT:.55, lunge:9, hop:1.3, area:2.5, rec:1.05 } } },
  effects:[
    [{t:'on',ev:'move',every:5,act:{do:'nova',pow:110,r:2.8,look:'quake'}}],
    [{t:'on',ev:'attack',every:4,act:{do:'strike',n:3,pow:85,r:10}}],
    [{t:'add',s:'summon',v:1},{t:'on',ev:'kill',cd:5,act:{do:'summon',sec:12}}],
  ],
};
// 星装備：通常の効果と同じ待ち時間・世代上限を通す。3条件で別のきっかけが開く。
const on=(ev,cd,act,extra={})=>({t:'on',ev,cd,act,...extra});
const nth=(every,act)=>on('attack',.25,act,{every});
const add=(s,v)=>({t:'add',s,v});
const arc=(pow,n=3)=>({do:'chain',pow,n,r:4});
const stars=(pow,n=2)=>({do:'strike',pow,n,r:10});
const ice=(pow,r=3)=>({do:'frost',pow,r,sec:.8});
const fire=(pow,r=3)=>({do:'blaze',pow,r,sec:1.4});
const venom=pow=>({do:'boom',pow,r:2.2,sec:2});
const ripple=(pow,n=2)=>({do:'multi',pow,n,r:2.5,gap:.19});
const pierce=pow=>({do:'shot',pow,range:10,pierce:2});
const beam=pow=>({do:'smite',pow,r:12});
const heal=pow=>({do:'heal',of:'heal',pow});
const wave=pow=>({do:'wave',pow});
const step=(every,act)=>on('move',.45,act,{every});
const nova=(pow,r)=>({do:'nova',pow,r,look:'quake'});
export const STAR_STEP=1.18;
export const CROWN={
  tones:['ice','fire','bolt'],hues:[0x93edff,0xff974e,0xffed77],afflict:.85,
  fuse:3.4,rest:7,minimum:3,giant:2.7,force:1.17,
  relay:3,jump:2.6,falloff:.48,focus:1.22,forge:2,
  launch:7,lift:.78,flight:1.55,
};
export const STAR_POWER={
  prismSeed:[[nth(4,stars(60))],on('status',2,arc(60))],
  chorusBell:[[add('summon',ROOK.choir.cap),on('sumHit',2,nova(53,1.7))],on('sumHit',3.5,stars(70))],
  choirHorn:[[nth(3,ripple(35))],on('ultimate',3,ice(108,4))],
  binaryNest:[[nth(7,pierce(82))],on('hit',2.6,arc(64))],
  orbitBlade:[LEGEND.effects[0],on('crit',1.5,arc(64))],
  cometBow:[LEGEND.effects[1],nth(6,pierce(85))],
  dawnStaff:[LEGEND.effects[2],on('sumHit',1.7,stars(55))],
  cycloneEdge:[[nth(3,{do:'pull',r:4,pow:96})],on('kill',1.4,wave(72))],
  kilnEdge:[[nth(3,fire(146,4))],on('hit',1.6,nova(82,2.4),{need:'brn'})],
  prismPair:[[on('hit',1.15,arc(57,4))],on('crit',1.4,stars(51))],
  winterSpike:[[nth(3,pierce(104))],on('hit',1.2,arc(78),{need:'frz'})],
  duskReaper:[[on('kill',1.1,venom(125)),add('crit',5)],on('hit',1.6,beam(105),{need:'psn'})],
  faultMaul:[[nth(2,ripple(78,3))],nth(4,ice(108,4))],
  dawnWall:[[add('guard',14),on('blocked',1.4,{do:'nova',of:'def',pow:215,r:3,at:'self'})],on('barrierBreak',2,fire(128))],
  tideWing:[[nth(6,wave(112))],step(6,stars(61))],
  polarRun:[[step(6,ice(65,2.4))],step(10,ripple(48))],
  moonBell:[[add('heal',6),nth(5,heal(120))],on('overheal',1.5,beam(98))],
  starRail:[[nth(3,beam(196))],on('hit',1.8,stars(66),{need:'still'})],
  gravityOrb:[[nth(3,{do:'pull',r:5,pow:160})],on('kill',1.6,arc(80))],
  thornLace:[[on('hit',1.7,venom(91))],on('status',1.8,stars(53))],
  hailMortar:[[nth(3,stars(102,4))],on('status',1.5,arc(72,4))],
  sunFish:[[on('hit',1.1,nova(71,2.3))],on('ultimate',3,ripple(87,3))],
  emberBow:[[nth(4,arc(86,4))],on('status',1.6,beam(105))],
  duskWand:[[nth(5,venom(110))],on('status',2,pierce(80))],
  springBlade:[[on('heal',1.6,wave(78)),add('leech',3)],on('heal',2,{do:'barrier',pow:38})],
  denBell:[[add('summon',1),on('tick',.5,{do:'summon',sec:11},{every:7})],on('sumHit',1.3,venom(62))],
  sunMaul:[[nth(2,fire(175,3.6))],on('blocked',2,nova(115,3.2))],
  royalShield:[[add('guard',12),on('blocked',2,{do:'barrier',pow:68})],on('barrierBreak',1.8,ice(135))],
};
export const PRACTICE = { seed:11, hp:1e8, radius:.42, distance:1.6, floats:3, duration:.74, rise:37, gap:23, above:.45, column:51, digits:4 };
export const GESTURE = { home:12, smile:.7, victory:1, low:.25, nod:4.8 };
export const RIG = {
  aim: .4, recoil: .32, stride: 18, jointLength: 6.62, elbowLag: .05, tipLag: .1,
  // 本編、見本の順。攻撃と当たり判定には使わない
  scale: {
    bossBoar:[.063,.039], bossFennec:[.062,.038], snowHare:[.05,.031],
    starKing:[.079,.035], bossGolem:[.079,.035], bossSprout:[.074,.033], bossFlame:[.062,.031], bossPrism:[.060,.031],
    greatOwl:[.056,.032], queenBee:[.049,.033], giantScorp:[.054,.038], magmaBeetle:[.058,.042], prismCrab:[.056,.041],
  },
};
// 開始ロールと継続時で共通の仮調整。行はボス1区間ごと。
// 敵HP・攻撃・通常素材・レア抽選・固有素材・スキル経験値・特殊敵抽選の倍率
// 12/16 夜：HP と 攻撃の のびを ゆるく（前は 10ロールごとに HP 2倍＝ロール 50 の ボスは 約30倍で、そろえた ビルドでも 約 280秒）。ねらい＝ふだんは 0〜30 を 回す・ロール 50 の ボスは そろえた ビルド＋自動スキル 3つで 約 100秒
export const DIFFICULTY = {
  step: 10,
  packHp: { flat: 22, base: .5, growth: .1 },  // 通常の群れの最低HP。素のHPの差を残し、序盤の一撃撃破を抑える
  mixFrom: 20, mixChance: .25,  // 隣の通常世界の特殊敵が同じ枠に混ざる
  tiers: [
    [1,    1,    1,   1,    1,   1,   1],
    [2,    1.2,  1.5, 1.15, 1.5, 1.2, 1.05],
    [3.4,  1.4,  2,   1.3,  2,   1.4, 1.1],
    [5,    1.65, 3,   1.5,  2.5, 1.6, 1.15],
    [8,    1.95, 4,   1.7,  3,   1.8, 1.2],
    [12.5, 2.3,  5.5, 1.9,  3.5, 2,   1.25],
    [18,   2.7,  7,   2.1,  4,   2.2, 1.3],
    [26,   3.1,  9,   2.3,  4.5, 2.4, 1.35],
  ],
  // 表の先は敵の倍率を乗算、報酬は加算。上限は数値の破綻と確定レアを避けるため
  growth: [1.45,1.15], extra: [2,.2,.5,.2,.05],
  limits: [1e12,1e6,100,6,30,10,1.45],
};
// 1回の通常リロールで希少世界は最大1枚。個体は候補ごとに独立抽選、同時出現は片側1体。
export const RARE = {
  garden: .05, first: 2, native: .14, pair: .32,
  distance: 4.5, target: 6, hp: 2, floor: 32, speed: 1.09, scale: 1.18,
  queenScale:1.36, moth:{r:.56,dmg:5,spd:2.2,range:4,shotCd:2.3,shotSpd:5,fanA:.32},
  fan:3, guardianFan:5, reach:1.2, cooldown:.75, firstMelee:.55, firstShot:1.15,
  extraHp:[0,85,105,135], resoHp:130, scaleLimit:4, resoRush:.5, restRate:.7,
  echoHp: 95, guardianHp: 165, reward: [0,1,2,3],
  intro: 2.05, boundary: 1.4, pulse: 1.25, landing: .75,
};
// 界主の耐久だけを通常敵から分離。絶対ロールごとに補間し、深層では上限を設ける。
export const BOSS_TRIAL = {
  hp: [[0,1],[10,2.5],[30,5],[50,7],[100,10]],
  first: 3.2, reach: 10, rage: .5, interval: .8, recovery: .55, escort: 3,
  // gap は発動後の休み。wind は予告から着弾まで。power は本人の攻撃に対する倍率。
  moves: {
    bossBoar:   { gap: 5, wind: .95, radius: 3.3, power: 1.55, center: true },
    bossFennec: { gap: 4, wind: .68, radius: 2.35, power: 1.3, lead: 1.25 },
    bossGolem:  { gap: 5, wind: 1.1, radius: 3.8, power: 1.5, brittle: true },
    bossFlame:  { gap: 4, wind: .95, radius: 3.55, power: 1.7, center: true },
    bossSprout: { gap: 5, wind: .9, radius: 3, power: 1.5, kills: 2 },
    bossPrism:  { gap: 4, wind: .85, radius: 2.9, power: 1.5, burst: 125 },
  },
};
// 立てて 持つ 武器の かたむき（ラジアン）：杖を 放つ ときに 前へ たおす／ための とき 後ろへ ひく／弓の 前への かたむきと 体から はなす 長さ
export const HOLD = { staffAim: 1.15, staffBack: .25, bowLean: .1, bowOut: .16 };
// 界主の防具と装飾品。追加の攻撃は通常攻撃の命中として数えない。
export const BOSS_GIFTS={
  tuskMail:[add('def',14),step(7,{do:'barrier',of:'def',pow:58})],
  tuskSeal:[on('blocked',2.1,{do:'nova',of:'def',pow:142,r:2.8,at:'self'})],
  duneCape:[add('mspd',14),step(8,wave(89))],
  dunePin:[on('kill',4,{do:'tempo',v:27,sec:2.2})],
  bergCoat:[add('hp',65),on('hurt',4,{do:'barrier',of:'hp',pow:8})],
  bergStone:[on('barrierBreak',3,ice(108,3.4))],
  sunPlate:[add('guard',10),on('blocked',3,fire(98))],
  sunPulse:[on('hit',1.8,arc(82),{need:'brn'})],
  elderMantle:[add('summon',1),on('tick',1,{do:'summon',sec:12},{every:8})],
  elderBud:[on('sumHit',2,{do:'heal',of:'hp',pow:3})],
  irisRobe:[add('haste',10),on('ultimate',4,stars(112,4))],
  irisDrop:[on('crit',1.8,pierce(92))],
};
