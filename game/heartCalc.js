// ハートの 計算だけ（点検 tools/heartCheck.mjs）。おぼえるのは「まんたんに なる 時刻」1つ（full・0 は まんたん）
// へる：full を 1こぶん 先へ／回復：時計が 進むだけ／動画：full を 0 に。時計を もどしても 待つのは ぜんぶで max こぶんまで
import { HEART } from './data/heart.js';

const step = () => HEART.chargeMin * 60000;
export const tidy = (full, now) => !Number.isFinite(full) || full <= now ? 0 : Math.min(full, now + HEART.max * step());
export const count = (full, now) => { const f = tidy(full, now); return f ? Math.max(0, HEART.max - Math.ceil((f - now) / step())) : HEART.max; };
// 次の 1こまでの ミリ秒（まんたんなら 0）
export const nextIn = (full, now) => { const f = tidy(full, now); if (!f) return 0; const left = f - now; return left - (Math.ceil(left / step()) - 1) * step(); };
export const spend = (full, now) => Math.min((tidy(full, now) || now) + step(), now + HEART.max * step());
// 「12:34」の 形（切り上げ＝0:00 を 見せない）
export const clock = ms => { const s = Math.max(1, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
