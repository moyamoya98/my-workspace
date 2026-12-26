// 어드벤처: 떠나는 이유 영상, 대화와 고르기, 단서, 가게, 수첩, 가방
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { read, shot }) => {
  await p.waitForSelector('.door canvas.on'); await p.waitForTimeout(700); await shot('door'); await p.click('[data-go=story]'); await p.click('.t1'); await p.waitForSelector('.film canvas.on'); await p.waitForTimeout(1500); await shot('s-film'); await p.click('[data-go=skip]'); await p.waitForSelector('#curtain', { state: 'detached' });
  const T = f => p.evaluate(`import('./js/game-story.js').then(m => { const r = m.default.test(); return (${f})(r); })`), near = who => T(`r => { const q = r.g.w.pals['${who}']; r.g.foes.length = 0; r.g.hero.x = q.x + 1.2; r.g.hero.z = q.z + 2; r.cam.set(q.x, 9, q.z + 13); }`);
  const tap = sel => p.evaluate(sel => { const e = [...document.querySelectorAll(sel)].find(e => e.offsetParent); e?.click(); return !!e; }, sel); // 화면 안에서 바로 눌러 기다림을 줄인다
  const talk = async (answers = []) => { for (let k = 0; k < 6 && !await p.$('#talk:not([hidden])'); k++) { await p.waitForSelector('#hit.chat'); await p.keyboard.press(' '); await p.waitForSelector('#talk:not([hidden])', { timeout: 3000 }).catch(() => {}); } await p.waitForSelector('#talk:not([hidden])'); for (let k = 0; k < 40; k++) { if (await p.$('[data-act=answer]')) { if (!answers.length) return; await tap(`[data-act=answer][data-i="${answers.shift()}"]`); } else if (!await tap('[data-act=line]')) return; await p.waitForTimeout(60); } assert.fail('끝나지 않는 대화'); };
  const z = await T(r => r.g.hero.z); await p.keyboard.down('ArrowUp'); await p.waitForTimeout(900); await p.keyboard.up('ArrowUp'); assert.ok(await T(r => r.g.hero.z) < z, '걷기'); await shot('s-town');
  await near('cat'); await talk(); await shot('s-ask'); await p.click('[data-act=answer]'); while (await tap('[data-act=line]')) await p.waitForTimeout(60); assert.equal((await read()).story.step, 1);
}, '어드벤처 테스트 통과: 영상, 걷기, 대화, 고르기', { flat: false, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
