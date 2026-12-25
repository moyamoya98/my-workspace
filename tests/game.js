// 브라우저 테스트 준비: 앱을 한 번 받은 뒤 서버를 끄고 비행기모드로 시작한다
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { srv } from './serve.js';
const { chromium } = createRequire(import.meta.url)('playwright');
export async function offline(work, label) {
  const shots = process.env.SHOTS, br = await chromium.launch();
  try {
    const ctx = await br.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errors = [];
    p.setDefaultTimeout(30000); p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForSelector('html[data-offline=ready]');
    srv.close(); srv.closeAllConnections(); await ctx.setOffline(true); await p.reload(); await p.waitForSelector('.panel');
    await work(p, {
      read: () => p.evaluate(() => JSON.parse(localStorage['mochi-save'])), home: async () => { await p.goBack(); await p.waitForSelector('.panel'); }, shot: async n => { if (shots) await p.screenshot({ path: `${shots}/${n}.png` }); },
      fast: ms => p.evaluate(ms => { let t = performance.now(); window.requestAnimationFrame = f => setTimeout(() => f(t += ms), 0); }, ms), // 경주 시간을 빨리 돌린다
    });
    await p.waitForTimeout(300); assert.deepEqual(errors, []); console.log(label);
  } finally { await br.close(); srv.close(); }
}
