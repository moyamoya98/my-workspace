// 어드벤처 3편: 2편의 끝에서 이어지기, 시작 영상, 일행과 함께 걷기, 할 말 줍기, 가게, 마지막 화 다음에 4편이 열림
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { read, shot }) => {
  const save = q => p.evaluate(q => { const s = JSON.parse(localStorage['mochi-save']); s.vol = q.vol; s.story = { book: 4, vol: 2, film: true, film2: true, lv: 20, candy: 90, orbs: 0, pow: { fire: 2, bolt: 2, frost: 2, wind: 1, moon: 1 }, way: {}, slots: ['fire', 'frost', 'moon'], pack: { nectar: 2 }, tool: 'nectar', ...q, vol: 2, done: Object.fromEntries(Array.from({ length: q.n }, (_, i) => [i + 1, true])) }; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; }, q);
  const go = async () => { await p.reload(); await p.waitForSelector('.door'); await p.click('[data-go=story]'); await p.waitForSelector('.tome'); };
  // 2편을 아직 읽는 중이면 3편은 제목도 보이지 않는다
  await save({ n: 28, ch: 29, step: 0, vol: 2 }); await go(); assert.ok(await p.$('.t3:disabled:has-text("???")'), '3편은 잠겨 있다');
  // 3편이 없던 때에 2편을 끝낸 모찌: 레벨 그대로 31화부터, 영상을 보고 시작한다
  await save({ n: 30, ch: 30, step: 9, vol: 2 }); await go(); let q = (await read()).story; assert.deepEqual([q.ch, q.step, q.lv], [31, 0, 20]); await p.waitForFunction(() => [...document.querySelectorAll('.tome img')].every(i => i.complete && i.naturalWidth)); await shot('3-shelf');
  await p.click('.t3'); await p.waitForSelector('.film canvas.on'); await p.waitForFunction(() => document.querySelector('#line').textContent.includes('뚜껑이 열리자')); await shot('3-film'); await p.click('[data-go=skip]'); await p.waitForSelector('#curtain', { state: 'detached' });
  const T = f => p.evaluate(`import('./js/game-story.js').then(m => { const r = m.default.test(); return (${f})(r); })`), wait = (f, why) => p.waitForFunction(`import('./js/game-story.js').then(m => (${f})(m.default.test()))`, null, { timeout: 9000 }).catch(() => assert.fail(why));
  await p.waitForSelector('#talk:not([hidden])'); assert.equal(await T(r => r.g.mates.length), 2, '그믐과 치치가 곁에 있다'); await shot('3-talk');
  for (let k = 0; k < 90 && !await p.$('[data-act=answer]'); k++) await p.click('[data-act=line]', { timeout: 1500 }).catch(() => {}); await p.click('[data-act=answer] >> nth=0'); for (let k = 0; k < 20 && await p.$('[data-act=line]:visible'); k++) await p.click('[data-act=line]', { timeout: 1500 }).catch(() => {});
  await wait(r => r.g.p.step === 1 && !r.lines, '첫 할 일'); assert.ok((await read()).story.mark.tellAll, '고른 말을 기억한다');
  // 일행은 걸음을 맞춰 따라온다
  await T(r => { r.g.hero.x = r.g.look.x; r.g.hero.z = r.g.look.z + 2; }); await wait(r => r.g.mates.every(m => Math.hypot(m.x - r.g.hero.x, m.z - r.g.hero.z) < 9), '일행이 따라온다'); await p.waitForSelector('#hit.chat');
  await p.click('#bag'); await p.click('#sheet [data-act=map]'); await p.waitForSelector('.arc.port .now[data-ch="31"]'); assert.equal(await p.$$eval('.arc [data-ch]', l => l.length), 15); await shot('3-map');
  await p.click('[data-act=film]'); await p.waitForFunction(() => document.querySelector('#line').textContent.includes('뚜껑이 열리자')); await p.click('[data-go=skip]'); await p.waitForSelector('.arc.port');
  // 3편까지 다 읽으면 4편이 열린다
  await save({ n: 45, ch: 45, step: 10, vol: 3, film3: true }); await go(); await p.waitForSelector('.t4:not(:disabled):has-text("첫 번째 달")'); await p.click('.t3'); await p.waitForSelector('.arc.city'); assert.equal(await p.$$eval('.arc [data-ch]:not(:disabled)', l => l.length), 15); await shot('3-end');
}, '어드벤처 3편 통과', { flat: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
