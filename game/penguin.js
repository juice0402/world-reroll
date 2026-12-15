// ペンギンの 形（戦いの 主人公と 拠点の 見本で 同じ）。装備が 見た目に 出る（武器・防具〔スカーフと 頭〕・装飾品〔胸〕）
import { T, bx } from '../engine/core.js';
import { PENGUIN, WEAPON_MODEL, ARMOR_LOOK, ACC_LOOK } from './data/models.js';
import { GEAR } from './data/gear.js';
import { WEAPONS } from './data/weapons.js';

const SCARF = 0x8a3b32;
export function buildPenguin(shadow = true) {
  const g = new T.Group(), body = new T.Group(), skin = new T.Group(); g.add(body); body.add(skin);
  const arm = (x) => { const a = new T.Group(); a.position.set(x, .72, 0); bx(a, ...PENGUIN.fl, null, shadow); body.add(a); return a; };
  const fr = arm(.35), fl = arm(-.35), wg = new T.Group(); wg.position.set(0, -.36, .05); fr.add(wg);
  const pg = { g, body, skin, fr, fl, wg, shadow, look: '' };
  return pg;
}

const clear = grp => { for (const c of [...grp.children]) grp.remove(c); };
// 装備の 見た目に する（gear：{ weapon, armor, acc:[a, b] }）。同じなら 作りなおさない
export function dress(pg, gear) {
  const key = [gear.weapon, gear.armor, ...(gear.acc || [])].join();
  if (pg.look === key) return; pg.look = key;
  const lk = ARMOR_LOOK[gear.armor] || ARMOR_LOOK.none;
  clear(pg.skin);
  for (const b of PENGUIN.body) bx(pg.skin, ...b.slice(0, 6), b[6] === SCARF ? lk.scarf : b[6], null, pg.shadow);
  for (const b of lk.add || []) bx(pg.skin, ...b, null, pg.shadow);
  (gear.acc || []).forEach((id, i) => { const a = id && ACC_LOOK[id]; if (a) bx(pg.skin, a[0], a[1], a[2], a[3] + i * .28, a[4], a[5], a[6], null, false); });
  const kind = GEAR[gear.weapon] ? GEAR[gear.weapon].kind : 'sword', W = WEAPONS[kind];
  clear(pg.wg); for (const b of WEAPON_MODEL[W.model]) bx(pg.wg, ...b, null, pg.shadow);
  pg.wg.rotation.set(W.kind === 'arc' && !W.bash ? Math.PI : 0, 0, 0);
  pg.kind = kind;
}
