// 카트: 인터넷 없이 시작하고, 시간을 빨리 돌려 완주와 보상까지 확인한다.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { srv } from './serve.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.env.SHOTS, br = await chromium.launch();
try {
  const ctx = await br.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errors = [];
  p.setDefaultTimeout(30000); p.on('pageerror', e => errors.push(e.message));
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForSelector('html[data-offline=ready]');
  srv.close(); srv.closeAllConnections(); await ctx.setOffline(true); await p.reload();
  await p.click('[data-play=kart]'); await p.waitForTimeout(6500);
  assert.notEqual(await p.textContent('#clock'), '0:00.0');
  const rt = await (await p.$('[data-turn="1"]')).boundingBox(); await p.mouse.move(rt.x + 40, rt.y + 40); await p.mouse.down(); await p.waitForTimeout(200);
  assert.ok(await p.$('.turn.on'));
  if (shots) await p.screenshot({ path: `${shots}/kart.png` });
  await p.mouse.up(); assert.equal(await p.$('.turn.on'), null);
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.quit')).opacity), '1');
  await p.click('[data-act=mode]'); await p.waitForSelector('#stick'); await p.click('[data-act=mode]'); await p.waitForSelector('.turn');
  await p.goBack(); await p.waitForSelector('.panel'); await p.waitForTimeout(200);
  await p.evaluate(() => { let t = performance.now(); window.requestAnimationFrame = f => setTimeout(() => f(t += 100), 0); });
  await p.click('[data-play=kart]'); await p.waitForSelector('.win'); if (shots) await p.screenshot({ path: `${shots}/kartwin.png` });
  const s = await p.evaluate(() => JSON.parse(localStorage['mochi-save'])); assert.ok(s.clear.kart[1]); assert.match(await p.textContent('h1'), /등!/); assert.ok(s.kart[1] > 60); assert.ok(s.xp >= 90);
  await p.click('[data-stage="1"]'); await p.waitForSelector('#race');
  await p.goBack(); await p.waitForSelector('.panel');
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); for (let n = 1; n < 5; n++) s.clear.kart[n] = 2; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; });
  await p.reload(); await p.waitForSelector('.panel');
  for (const n of [2, 3, 4, 5]) { await p.click('[data-list=kart]'); await p.click(`[data-stage="${n}"]`); await p.waitForTimeout(4400); if (shots) await p.screenshot({ path: `${shots}/t${n}.png` }); await p.goBack(); await p.waitForSelector('.panel'); }
  await p.waitForTimeout(300); assert.deepEqual(errors, []); console.log('카트 테스트 통과: 오프라인 시작, 조작, 완주');
} finally { await br.close(); srv.close(); }
