// はじめて 出る ときの 止まりを へらす：戦闘の とちゅうで はじめて 出る 物（必殺・くずれる 地面・宝箱・撃破の 演出・帰還の 門…）の
// シェーダーを 先に 作って おく。three は「はじめて 描く とき」に シェーダーを 作るので、何も しないと その しゅんかんに 一瞬 止まる
// 呼ぶのは main.js：下ごしらえの さいご（拠点で 手が あいた とき）と、出撃の たび（その あとで できた 物の ぶん・2回目からは 数ms）
// ・場面（scene）に ある 物は、見えて いなくても renderer.compile が ぜんぶ 作る
// ・まだ 作られて いない 物は、ここで 先に 作って もらう（warm〇〇）。足したら tools/warmCheck.py で「出撃の あとに ふえない」ことを 見る
import { warmPortal } from './adventure.js';
import { warmFinales } from './crownDeath.js';
import { warmAura } from './festivalAura.js';
import { warmGround } from './ground.js';
import { warmField } from './field.js';
import { warmNums } from './dmgNum.js';

export function warmRun(stage) {
  warmFinales(); warmAura(); warmNums();
  const r = stage.renderer;
  r.compile(stage.scene, stage.cam);
  for (const o of [warmPortal(), warmGround(), warmField()]) r.compile(o, stage.cam, stage.scene);   // 場面に 置く 前の 物は、場面の 光で 作る
}
