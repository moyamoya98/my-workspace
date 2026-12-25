// 3D 화면: 첫 실행 인트로, 대문, 어드벤처의 움직임·이야기·가방·장 끝
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { read, shot }) => {
  await p.waitForSelector('.door canvas.on'); await p.waitForTimeout(900); await shot('door'); await p.click('[data-go=story]'); await p.waitForSelector('#curtain', { state: 'detached' });
  const T = f => p.evaluate(`import('./js/game-story.js').then(m => { const r = m.default.test(); return (${f})(r); })`);
  const z = await T(r => r.g.hero.z); await p.keyboard.down('ArrowUp'); await p.waitForTimeout(1200); await p.keyboard.up('ArrowUp'); assert.ok(await T(r => r.g.hero.z) < z, '걷기'); await shot('s-town');
  await T(r => { r.g.hero.x = -1.5; r.g.hero.z = -.8; }); await p.waitForSelector('#hit.chat'); await p.keyboard.press(' '); await p.waitForSelector('[data-act=line]'); await p.waitForTimeout(1800); await shot('s-talk');
  for (let k = 0; k < 14 && await p.$('[data-act=line]:visible'); k++) { await p.click('[data-act=line]', { timeout: 3000 }).catch(() => {}); } await p.waitForFunction(() => document.querySelector('#quest').textContent.includes('0/5')); assert.equal((await read()).story.step, 1);
  await T(r => { const f = r.g.foes.filter(f => f.kind === 'jelly'); f.slice(0, 3).forEach((o, i) => { o.x = o.hx = f[0].x + (i - 1) * 1.7; o.z = o.hz = f[0].z - i % 2; }); r.g.hero.x = f[0].x; r.g.hero.z = f[0].z + 2.6; r.g.hero.star = 1; r.cam.set(f[0].x, 9, f[0].z + 13); }); await p.keyboard.down(' '); await p.waitForTimeout(1300); await shot('s-fight'); await p.keyboard.press('x'); await p.waitForTimeout(500); await shot('s-star'); await p.keyboard.up(' ');
  await T(r => { r.g.p.candy = 500; }); await p.click('#bag'); await p.click('[data-act=up]'); assert.equal((await read()).story.up.stick, 1); await shot('s-bag'); await p.click('[data-act=close]');
}, '어드벤처 테스트 통과: 대문, 이야기, 싸움, 가방', { flat: false, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
