// 실제 브라우저에서 한 판을 끝내고, 서버를 끈 뒤에도 열리는지 확인한다.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webmanifest: 'application/manifest+json' };
const srv = createServer(async (q, r) => {
  let p = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html';
  try { const b = await readFile(p); r.setHeader('content-type', types[p.split('.').pop()] || 'text/plain'); r.end(b); } catch { r.statusCode = 404; r.end(); }
});
await new Promise(f => srv.listen(0, f));
const url = `http://localhost:${srv.address().port}/`, shots = process.env.SHOTS;
const br = await chromium.launch();
try {
  const ctx = await br.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(url); await p.waitForSelector('html[data-offline=ready]');
  if (shots) await p.screenshot({ path: `${shots}/home.png` });
  await p.click('[data-level=easy]');
  await p.click('#board button:not(.given)');
  const read = () => p.evaluate(() => JSON.parse(localStorage['mochi-save']));
  let c = (await read()).current, i = c.puzzle.indexOf(0);
  await p.click(`[data-num="${c.solution[i] % 9 + 1}"]`); assert.equal((await read()).current.misses, 1);
  if (shots) await p.screenshot({ path: `${shots}/game.png` });
  await p.click('[data-act=undo]'); assert.equal((await read()).current.cells[i], 0);
  srv.close(); srv.closeAllConnections(); await ctx.setOffline(true);
  await p.reload(); await p.click('[data-go=resume]');
  for (let k = 0; k < 81; k++) if (!c.puzzle[k]) { await p.click(`[data-cell="${k}"]`); await p.click(`[data-num="${c.solution[k]}"]`); }
  await p.waitForSelector('.win'); if (shots) await p.screenshot({ path: `${shots}/win.png` });
  const s = await read(); assert.equal(s.xp, 30); assert.equal(s.wins.easy, 1); assert.equal(s.current, null);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(errors, []);
  console.log('브라우저 테스트 통과: 오프라인 새로고침, 이어하기, 완료');
} finally { await br.close(); srv.close(); }
