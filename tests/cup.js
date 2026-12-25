// 컵 대회, 타임어택, 차고
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { go, read, home, shot, fast }) => {
  await fast(100); await go('cup');
  for (let k = 0; k < 3; k++) { await p.waitForSelector('.table'); if (k === 1) await shot('cup'); await p.click('[data-act=race]'); await p.waitForSelector('#race'); await p.waitForSelector('.table, .win'); }
  await p.waitForSelector('.win'); assert.ok((await read()).clear.cup[1]); await home();
  await go('time'); await p.waitForSelector('.win'); const g = (await read()).ghosts[1]; assert.ok(Math.abs(g.trail.length - g.time * 10) < 5);
  await p.click('[data-stage="1"]'); await p.waitForSelector('#race'); await fast(16); await p.waitForTimeout(3000); await shot('time'); await home();
  await p.evaluate(() => scrollTo(0, 0)); await shot('home');
  await p.click('[data-go=karts]'); await p.click('[data-go=garage]'); const c = (await read()).coins; await p.click('[data-part=engine]'); const q = await read(); assert.equal(q.parts.engine, 1); assert.ok(q.coins < c); await shot('garage');
}, '컵·타임어택·차고 테스트 통과');
