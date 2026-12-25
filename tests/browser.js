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
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); s.current = null; s.coins = 500; s.badges = ['clear0','clear1','clear2','clear3','clear4','clear5','star0','star1','star2','star3','star4']; for (let n = 1; n < 200; n++) s.stars[n] = 3; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; });
  await p.reload(); await p.click('[data-go=shop]'); const cash = (await read()).coins; await p.click('[data-hat=wizard]'); assert.ok((await read()).coins < cash); assert.equal((await read()).wear, 'wizard'); await shot('shop');
  { const c = (await read()).coins; assert.ok(c < 600); await p.click('[data-hat=crown]'); assert.equal((await read()).coins, c); }
  await p.goBack(); await p.click('[data-list=friends]'); await shot('album'); await p.goBack(); await p.waitForSelector('.panel'); await shot('home');
  await p.click('[data-play=friends]'); assert.equal((await read()).current.size, 9);
  await fill(26); await p.click('[data-act=note]'); const e = (await read()).current.cells.indexOf(0); await p.click(`[data-cell="${e}"]`);
  for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9]) if (await p.isEnabled(`[data-num="${k}"]`)) await p.click(`[data-num="${k}"]`);
  await p.waitForTimeout(800); await shot('game');
  assert.ok(await p.evaluate(() => document.querySelector('.tools, .control').getBoundingClientRect().bottom <= innerHeight), '버튼이 화면 밖');
  await p.click('[data-act=note]'); await fill(); await p.waitForSelector('.win');
  // 얼음과 유리병: 1단계를 끝까지, 큰 판은 화면에 들어오는지
  const { makeIce } = await import('../js/ice.js'), { solveJars } = await import('../js/jars.js');
  const fits = async n => assert.ok(await p.evaluate(() => document.querySelector('.tools, .control').getBoundingClientRect().bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth), `${n} 화면 넘침`);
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
  // 구름 상자: 힌트를 따라 버튼으로 끝까지
  const { LEVELS } = await import('../js/push-levels.js'), P = await import('../js/push.js'), B = await import('../js/blocks.js');
  await p.goBack(); await p.waitForSelector('.panel'); await p.click('[data-play=push]');
  let b = P.parse(LEVELS[0][0]);
  for (const { box, dir } of P.solvePush(b)) {
    const w = P.walks(b), stand = [...w.keys()].find(i => { const o = P.move({ ...b, me: i }, dir); return o?.pushed && o.me === box; });
    for (const d of [...P.pathTo(w, stand), dir]) { await p.click(`[data-dir=${d}]`); b = P.move(b, d); }
  }
  await p.waitForSelector('.win'); await p.goBack(); await p.waitForSelector('.panel');
  // 쿠키 블록: 끌어 놓기
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); s.saves = {}; for (let n = 1; n < 150; n++) { s.clear.push[n] = 3; if (n < 130) (s.clear.blocks ??= {})[n] = 3; } localStorage['mochi-save'] = JSON.stringify(s); delete Storage.prototype.setItem; Storage.prototype.setItem = () => {}; });
  await p.reload(); await p.waitForSelector('.panel'); await p.evaluate(() => scrollTo(0, 0)); await shot('home');
  await p.click('[data-play=push]'); await fits('상자'); await p.click('[data-act=hint]'); await shot('push'); await p.goBack(); await p.waitForSelector('.panel');
  await p.click('[data-play=blocks]'); await fits('블록');
  const kinds = () => p.$$eval('#blocks button[class^=c]', a => a.length), before = await kinds();
  const made = B.makeBlocks(130), [shape] = made.tray[0], cell = [...Array(64).keys()].find(i => B.fits(made.grid, shape, i >> 3, i & 7));
  const from = await (await p.$('[data-piece="0"]')).boundingBox(), bd = await (await p.$('#blocks')).boundingBox(), u = bd.width / 8, sh = B.SHAPES[shape], h = Math.max(...sh.map(x => x[0])) + 1, w2 = Math.max(...sh.map(x => x[1])) + 1;
  await p.mouse.move(from.x + 40, from.y + 40); await p.mouse.down();
  await p.mouse.move(bd.x + (cell & 7) * u + w2 * u / 2, bd.y + (cell >> 3) * u + h * u + 34, { steps: 5 }); assert.equal(await p.$$eval('.aim', a => a.length), sh.length); await shot('blocks');
  await p.mouse.up(); await p.waitForTimeout(100); assert.equal(await kinds(), before + sh.length); assert.equal(await p.$('.ghost'), null);
  // 친구 길: 손가락으로 그어 끝까지. 젤리 팡: 봇이 1단계를 끝까지
  const { makeRoad } = await import('../js/road.js'), M = await import('../js/match.js');
  await p.goBack(); await p.waitForSelector('.panel');
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); s.saves = {}; s.clear.road = {}; for (let n = 1; n < 121; n++) s.clear.road[n] = 3; Object.getPrototypeOf(localStorage).setItem = window.realSet ?? Storage.prototype.setItem; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; });
  await p.reload(); await p.waitForSelector('.panel'); await p.click('[data-play=road]'); await fits('길');
  const road = makeRoad(121), rb = await (await p.$('#road')).boundingBox(), at = i => [rb.x + (i % road.size + .5) * rb.width / road.size, rb.y + (Math.floor(i / road.size) + .5) * rb.height / road.size];
  for (const [k, path] of road.paths.entries()) { await p.mouse.move(...at(path[0])); await p.mouse.down(); for (const i of path.slice(1)) await p.mouse.move(...at(i)); if (k === road.paths.length - 2) { await p.waitForTimeout(700); await shot('road'); } await p.mouse.up(); }
  await p.waitForSelector('.win'); assert.equal((await read()).clear.road[121], 3); await p.goBack(); await p.waitForSelector('.panel');
  await p.click('[data-play=match]'); await fits('젤리');
  for (let k = 0; k < 40; k++) {
    const c = (await read()).saves.match; if (!c) break;
    const [a, b] = M.options(c.grid).map(([a, b]) => [a, b, M.crumbs(M.play(c.grid, c.base, a, b, 4).steps[0].base)]).sort((x, y) => x[2] - y[2])[0];
    if (!c.moves) await p.click(c.extra ? '[data-act=again]' : '[data-act=more]');
    else { await p.click(`[data-j="${a}"]`); await p.click(`[data-j="${b}"]`); if (k === 2) { await p.waitForTimeout(120); await shot('match'); } await p.waitForFunction(() => !document.querySelector('#match')?.dataset.busy); }
  }
  await p.waitForSelector('.win'); assert.ok((await read()).clear.match[1]); await p.goBack(); await p.waitForSelector('.panel'); await p.evaluate(() => scrollTo(0, 0)); await shot('home');
  await p.click('[data-go=badges]'); await shot('badges');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(errors, []);
  console.log('브라우저 테스트 통과: 오프라인 새로고침, 이어하기, 완료');
} finally { await br.close(); srv.close(); }
