// 3D 카트: 출발 연출, 주행, 부스트, 등수 표시, 도착 세레모니
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { go, read, shot }) => {
  await p.waitForSelector('.door canvas.on'); await go('kart'); await p.waitForSelector('#grid.off', { state: 'attached', timeout: 40000 }); const T = f => p.evaluate(`import('./js/game-kart.js').then(m => { const r = m.testKart(); return (${f})(r); })`); assert.ok(await T(r => !!r.three));
  await shot('k-intro'); await T(r => { r.wait = 0; r.k.v = 6000; r.k.z = 9000; r.k.boost = 2; }); await p.waitForTimeout(1500); await shot('k-run'); assert.ok(await p.$eval('#place', e => getComputedStyle(e).opacity === '1' && /등/.test(e.textContent)), '등수가 보임'); assert.ok(await T(r => r.k.z > 9000));
  await T(r => { r.k.z = r.track.length * r.track.laps - 300; r.k.lap = r.track.laps; }); await p.waitForSelector('.party'); await p.waitForTimeout(1300); await shot('k-end'); assert.ok((await read()).clear.kart[1]);
}, '3D 카트 테스트 통과: 출발, 주행, 세레모니', { flat: false, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
