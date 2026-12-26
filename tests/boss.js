// 3D 화면: 인트로, 대장, 장 끝, 섬 지도
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { read, shot }) => {
  await p.click('[data-go=more]'); await p.click('[data-go=intro]'); await p.waitForSelector('.film canvas.on'); await p.waitForTimeout(1500); await shot('film'); await p.click('[data-go=skip]');
  await p.waitForSelector('.door canvas.on'); await p.click('[data-go=story]'); await p.click('.t1'); await p.waitForSelector('.film canvas.on'); await p.click('[data-go=skip]'); await p.waitForSelector('#curtain', { state: 'detached' });
  const T = f => p.evaluate(`import('./js/game-story.js').then(m => { const r = m.default.test(); return (${f})(r); })`);
  await T(r => { const g = r.g, q = g.w.boss; g.p.step = 7; g.foes.length = 0; g.lines = null; g.hero.x = q.x; g.hero.z = q.z + 7; r.cam.set(q.x, 9, q.z + 18); return import('./js/rpg.js').then(m => m.next(g)); }); await p.waitForSelector('#boss:not([hidden])'); await p.waitForTimeout(2600); await shot('s-boss');
  await T(r => { r.g.p.step = 9; r.g.foes.length = 0; r.g.marks = []; return import('./js/rpg.js').then(m => m.next(r.g)); }); await p.waitForSelector('.end'); await shot('s-end'); const s = await read(); assert.equal(s.story.ch, 2); assert.ok(s.story.done[1] && s.xp > 0); await p.click('[data-act=map]'); await p.waitForSelector('.region.now'); await shot('s-map'); await p.goBack(); await p.waitForSelector('.door');
}, '대장 테스트 통과: 인트로, 대장, 장 끝, 지도', { flat: false, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
