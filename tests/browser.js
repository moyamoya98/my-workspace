// 실제 브라우저에서 한 판을 끝내고, 서버를 끈 뒤에도 열리는지 확인한다.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webmanifest: 'application/manifest+json' };
let build = 0;
const srv = createServer(async (q, r) => {
  let p = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html';
  try { let b = await readFile(p); if (p === 'sw.js') b = b + `\n// ${build}`; r.setHeader('content-type', types[p.split('.').pop()] || 'text/plain'); r.end(b); } catch { r.statusCode = 404; r.end(); }
});
await new Promise(f => srv.listen(0, f));
const url = `http://localhost:${srv.address().port}/`, shots = process.env.SHOTS;
const br = await chromium.launch();
try {
  const ctx = await br.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errors = [];
  p.setDefaultTimeout(8000); p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(url); await p.waitForSelector('html[data-offline=ready]');
  const read = () => p.evaluate(() => JSON.parse(localStorage['mochi-save']));
  const shot = async n => { if (shots) await p.screenshot({ path: `${shots}/${n}.png` }); };
  const fill = async (stop = Infinity) => { const c = (await read()).current; let k = 0; for (let i = 0; i < c.cells.length; i++) if (!c.cells[i] && k++ < stop) { await p.click(`[data-cell="${i}"]`); await p.click(`[data-num="${c.solution[i]}"]`); } };
  await p.click('[data-play=friends]');
  let c = (await read()).current, i = c.puzzle.indexOf(0);
  await p.click(`[data-cell="${i}"]`); await p.click(`[data-num="${c.solution[i] % 4 + 1}"]`); assert.equal((await read()).current.misses, 1);
  await p.click('[data-act=undo]'); assert.equal((await read()).current.cells[i], 0);
  // 자동 업데이트: 게임 중에는 기다렸다가 처음 화면에서 바뀐다
  await p.reload(); await p.waitForSelector('.panel');
  const update = () => { build++; return p.evaluate(async () => { window.oldPage = 1; await (await navigator.serviceWorker.ready).update(); }).catch(() => {}); };
  const renewed = () => p.waitForFunction(() => !window.oldPage && document.querySelector('.panel'));
  await update(); await renewed();
  await p.click('[data-play=friends]'); await update(); await p.waitForTimeout(1200);
  assert.ok(await p.evaluate(() => window.oldPage && !!document.querySelector('#board')), '게임 중에 끊김');
  await p.click('[data-go=home]'); await renewed(); assert.equal((await read()).current.n, 1);
  srv.close(); srv.closeAllConnections(); await ctx.setOffline(true);
  await p.reload(); await p.click('[data-play=friends]'); await fill();
  await p.waitForSelector('.win'); await shot('win');
  let s = await read(); assert.equal(s.xp, 20); assert.equal(s.stars[1], 2); assert.equal(s.current, null);
  await p.click('.main'); assert.equal((await read()).current.n, 2);
  await p.goBack(); await p.waitForSelector('.panel');
  // 큰 판과 상점: 199번까지 깬 저장으로 확인
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); s.current = null; s.coins = 500; for (let n = 1; n < 200; n++) s.stars[n] = 3; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; });
  await p.reload(); await p.click('[data-go=shop]'); await p.click('[data-hat=wizard]'); assert.equal((await read()).coins, 150); await shot('shop');
  await p.click('[data-hat=crown]'); assert.equal((await read()).coins, 150);
  await p.goBack(); await p.click('[data-list=friends]'); await shot('album'); await p.goBack(); await p.waitForSelector('.panel'); await shot('home');
  await p.click('[data-play=friends]'); assert.equal((await read()).current.size, 9);
  await fill(26); await p.click('[data-act=note]'); const e = (await read()).current.cells.indexOf(0); await p.click(`[data-cell="${e}"]`);
  for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9]) if (await p.isEnabled(`[data-num="${k}"]`)) await p.click(`[data-num="${k}"]`);
  await p.waitForTimeout(800); await shot('game');
  assert.ok(await p.evaluate(() => document.querySelector('.tools').getBoundingClientRect().bottom <= innerHeight), '버튼이 화면 밖');
  await p.click('[data-act=note]'); await fill(); await p.waitForSelector('.win');
  // 얼음과 유리병: 1단계를 끝까지, 큰 판은 화면에 들어오는지
  const { makeIce } = await import('../js/ice.js'), { solveJars } = await import('../js/jars.js');
  const fits = async n => assert.ok(await p.evaluate(() => document.querySelector('.tools').getBoundingClientRect().bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth), `${n} 화면 넘침`);
  const breakIce = async (n, stop) => { const { pic } = makeIce(n); for (let i = 0, k = 0; i < pic.length; i++) if (pic[i] && k++ < stop) await p.click(`[data-ice="${i}"]`); };
  const sort = async stop => { for (const m of solveJars((await read()).saves.jars.jars).slice(0, stop)) for (const j of m) await p.click(`[data-jar="${j}"]`); };
  await p.goBack(); await p.waitForSelector('.panel');
  await p.click('[data-play=ice]'); await breakIce(1, 99); await p.waitForSelector('.win'); assert.equal((await read()).clear.ice[1], 3); await shot('icewin'); await p.goBack();
  await p.click('[data-play=jars]'); await sort(); await p.waitForSelector('.win'); assert.equal((await read()).clear.jars[1], 3); await p.goBack(); await p.waitForSelector('.panel');
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); for (let n = 1; n < 210; n++) { if (n < 100) s.clear.ice[n] = 2; s.clear.jars[n] = 3; } localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; });
  await p.reload(); await p.waitForSelector('.panel'); await shot('home');
  await p.click('[data-list=ice]'); await shot('icelist'); await p.goBack(); await p.waitForSelector('.panel');
  await p.click('[data-play=ice]'); await breakIce(100, 30); await fits('얼음'); await p.waitForTimeout(800); await shot('ice'); await p.goBack(); await p.waitForSelector('.panel');
  await p.click('[data-play=jars]'); await sort(14); await p.click('[data-act=extra]'); await fits('유리병'); await p.waitForTimeout(800); await shot('jars');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(errors, []);
  console.log('브라우저 테스트 통과: 오프라인 새로고침, 이어하기, 완료');
} finally { await br.close(); srv.close(); }
