// 테스트용 서버. state.build를 바꾸면 새 버전이 나온 것처럼 보인다
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
export const state = { build: 0 };
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', webmanifest: 'application/manifest+json' };
export const srv = createServer(async (q, r) => {
  let p = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html';
  try { let b = await readFile(p); if (p === 'sw.js') b = b + `\n// ${state.build}`; r.setHeader('content-type', types[p.split('.').pop()] || 'text/plain'); r.end(b); } catch { r.statusCode = 404; r.end(); }
});
await new Promise(f => srv.listen(0, f));
