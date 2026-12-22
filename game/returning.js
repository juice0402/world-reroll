import { ctx } from './state.js';
// 投票中の仮選択では発動しない。門の完成後も pick を保持する。
export const returning = () => ctx.R?.pick === 'home' && ctx.R.phase !== 'warn';
