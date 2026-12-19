// 投票は最新の1枚。進行役だけが締切と結果を決め、写し側は確認が届くまで同じ番号で再送する。
// 世代・冒険は world.js で照合。投票の順番は役割が入れ替わるたびに振り直す。
import { NET } from '../data/net.js';

export function ballot(send) {
  let next = 0, seen = 0, pending = null, left = 0, lastChance = false;
  function submit(R) {
    if (!R.pick || R.phase !== 'warn') return;
    pending = ['v', R.pick, R.roll, R.seed, ++next];
    left = NET.syncGap; lastChance = false;
    send(pending);
  }
  return {
    submit,
    tick(R, dt) {
      if (!pending) return;
      if (R.phase !== 'warn' || R.pick !== pending[1] || R.roll !== pending[2] || R.seed !== pending[3]) {
        pending = null;
        return;
      }
      // 直前の変更票が消えたときは通常の再送時刻を待たず、締切前にもう一度だけ送る。
      const closing = R.warn - R.t <= NET.syncGap;
      if ((left -= dt) <= 0 || (closing && !lastChance)) {
        left = NET.syncGap; lastChance = closing; send(pending);
      }
    },
    accept(R, [, id, roll, seed, n]) {
      if (R.phase !== 'warn' || R.roll !== roll || R.seed !== seed || !R.cands.includes(id) ||
          !Number.isSafeInteger(n) || n < 1 || n < seen) return;
      seen = n;
      R.mate = id;
      return ['va', n];
    },
    confirm(n) { if (pending && pending[4] === n) pending = null; },
  };
}
