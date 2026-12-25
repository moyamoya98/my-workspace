// 카트: 시작, 조작, 완주와 세레모니, 트랙 화면
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { read, home, shot, fast }) => {
  await p.click('[data-play=kart]'); await p.waitForTimeout(6500); assert.notEqual(await p.textContent('#clock'), '0:00.0'); assert.equal(await p.$$eval('#dots circle', a => a.length), 6);
  const rt = await (await p.$('[data-turn="1"]')).boundingBox(); await p.mouse.move(rt.x + 40, rt.y + 40); await p.mouse.down(); await p.waitForTimeout(200); assert.ok(await p.$('.turn.on')); await shot('kart');
  await p.mouse.up(); assert.equal(await p.$('.turn.on'), null); assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.quit')).opacity), '1');
  await p.click('[data-act=mode]'); await p.waitForSelector('#stick'); await p.click('[data-act=mode]'); await p.waitForSelector('.turn'); await home();
  await fast(100); await p.click('[data-play=kart]'); await p.waitForSelector('.party'); assert.ok((await read()).clear.kart[1], '세레모니 전에 저장'); await p.waitForTimeout(150); await fast(16); await p.waitForTimeout(600); await shot('party');
  await p.waitForSelector('.win'); assert.match(await p.textContent('h1'), /등!/); await p.click('[data-stage="1"]'); await p.waitForSelector('#race'); await home();
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); for (let n = 1; n < 10; n++) s.clear.kart[n] = 2; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; });
  await p.reload(); await p.waitForSelector('.panel');
  for (const n of [3, 8, 10]) { await p.click('[data-list=kart]'); if (n === 3) { await p.click('[data-page="0"]').catch(() => {}); await shot('maps'); } await p.click(`[data-stage="${n}"]`); await p.waitForTimeout(4400); await shot(`t${n}`); await home(); }
}, '카트 테스트 통과: 오프라인 시작, 조작, 완주, 세레모니');
