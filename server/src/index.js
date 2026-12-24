// reroll-api：ペアの 部屋の 入口（Cloudflare Workers）。部屋の 中身は room.js・きまりは logic.js
import { makeCode, cleanCode, validCode } from './logic.js';
export { Room } from './room.js';

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...CORS } });
const stub = (env, code) => env.ROOM.get(env.ROOM.idFromName(code));
const LOCAL = /^(127\.|::1$|::ffff:127\.)/;   // 手元（wrangler dev・点検）は 数えない。数えたい ときは wrangler dev --var GATE_LOCAL:1
// 同じ 回線から 部屋を 作りすぎて いないか（きまりは logic.js の allowMake・LIMIT.makeShort／makeDay）。数えるのに 失敗したら 通す
async function gate(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || (env.GATE_LOCAL ? 'local' : '');
  if (!ip || (LOCAL.test(ip) && !env.GATE_LOCAL)) return null;
  try { const r = await stub(env, 'ip:' + ip).fetch('https://room/gate'); return r.status === 429 ? json(await r.json(), 429) : null; } catch { return null; }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (!p.startsWith('/v1/')) return env.ASSETS ? env.ASSETS.fetch(req) : json({ err: 'path' }, 404);   // ほかは 試しの ページ（ゲームの ファイル）
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (p === '/v1/health') return json({ ok: true, v: 1 });
    if (p === '/v1/rooms' && req.method === 'POST') {
      const many = await gate(req, env); if (many) return many;
      for (let i = 0; i < 6; i++) {   // あいている コードを さがす
        const code = makeCode();
        const r = await stub(env, code).fetch('https://room/make?code=' + code);
        if (r.ok) return json({ code });
      }
      return json({ err: 'busy' }, 503);
    }
    const m = p.match(/^\/v1\/rooms\/([A-Za-z0-9]{1,8})\/ws$/);
    if (m) {
      const code = cleanCode(m[1]); if (!validCode(code)) return json({ err: 'none' }, 404);
      return stub(env, code).fetch(new Request('https://room/ws', req));
    }
    return json({ err: 'path' }, 404);
  },
};
