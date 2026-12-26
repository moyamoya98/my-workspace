// 3D 화면: 인트로, 대장, 화 끝, 섬 지도
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { read, shot }) => {
  await p.click('[data-go=more]'); await p.click('[data-go=intro]'); await p.waitForSelector('.film canvas.on'); await p.waitForTimeout(1500); await shot('film'); await p.click('[data-go=skip]');
  await p.waitForSelector('.door canvas.on'); await p.click('[data-go=story]'); await p.click('.t1'); await p.waitForSelector('.film canvas.on'); await p.click('[data-go=skip]'); await p.waitForSelector('#curtain', { state: 'detached' });
  const T = f => p.evaluate(`import('./js/game-story.js').then(m => { const r = m.default.test(); return (${f})(r); })`);
  await T(r => { r.g.p.ch = 3; r.g.p.step = 0; for (const i of [1, 2]) r.g.p.done[i] = true; }); await p.goBack(); await p.waitForSelector('.door'); await p.click('[data-go=story]'); await p.click('.t1'); await p.click('[data-ch="3"]'); await p.waitForSelector('#curtain', { state: 'detached' });
  await T(r => { const g = r.g, q = g.w.boss; g.p.step = 6; g.foes.length = 0; g.lines = null; g.hero.x = q.x; g.hero.z = q.z + 7; r.cam.set(q.x, 9, q.z + 18); return import('./js/rpg.js').then(m => m.next(g)); }); await p.waitForSelector('#boss:not([hidden])'); await p.waitForTimeout(2600); await shot('s-boss');
  await T(r => { r.g.p.step = 8; r.g.foes.length = 0; r.g.marks = []; return import('./js/rpg.js').then(m => m.next(r.g)); }); await p.waitForSelector('.cliff'); await shot('s-end'); const s = await read(); assert.equal(s.story.ch, 4); assert.ok(s.story.done[3] && s.xp > 0); await p.click('.cliff [data-act=map]'); await p.waitForSelector('.arc .now'); await shot('s-map'); await p.goBack(); await p.waitForSelector('.door');
}, '대장 테스트 통과: 인트로, 대장, 화 끝, 지도', { flat: false, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
