// 어드벤처 4편: 3편의 끝에서 이어지기, 시작 영상, 별이를 처음 보는 인사, 마지막 대장이 아이로 남기, 이름을 고르는 결말, 다 읽은 책장
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { read, shot }) => {
  const save = q => p.evaluate(q => { const s = JSON.parse(localStorage['mochi-save']); s.vol = 4; s.story = { book: 4, film: true, film2: true, film3: true, lv: 28, candy: 90, orbs: 0, pow: { fire: 2, bolt: 2, frost: 2, wind: 1, moon: 1 }, way: {}, slots: ['fire', 'frost', 'moon'], pack: { nectar: 2 }, tool: 'nectar', ...q, vol: 2, done: Object.fromEntries(Array.from({ length: q.n }, (_, i) => [i + 1, true])) }; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; }, q);
  const go = async () => { await p.reload(); await p.waitForSelector('.door'); await p.click('[data-go=story]'); await p.waitForSelector('.tome'); };
  const T = f => p.evaluate(`import('./js/game-story.js').then(m => { const r = m.default.test(); return (${f})(r); })`), wait = (f, why, ms = 9000) => p.waitForFunction(`import('./js/game-story.js').then(m => (${f})(m.default.test()))`, null, { timeout: ms }).catch(() => assert.fail(why));
  // 3편을 읽는 중이면 4편은 제목도 보이지 않는다
  await save({ n: 43, ch: 44, step: 0 }); await go(); assert.ok(await p.$('.t4:disabled:has-text("???")'), '4편은 잠겨 있다');
  // 4편이 없던 때에 3편을 끝낸 모찌: 레벨 그대로 46화부터, 영상을 보고 시작한다
  await save({ n: 45, ch: 45, step: 10 }); await go(); const q = (await read()).story; assert.deepEqual([q.ch, q.step, q.lv], [46, 0, 28]); await p.waitForFunction(() => [...document.querySelectorAll('.tome img')].every(i => i.complete && i.naturalWidth)); await shot('4-shelf');
  await p.click('.t4'); await p.waitForSelector('.film canvas.on'); await p.waitForFunction(() => document.querySelector('#line').textContent.includes('같은 무게만')); await shot('4-film'); await p.click('[data-go=skip]'); await p.waitForSelector('#curtain', { state: 'detached' });
  await wait(r => r.g.ch === 46 && r.g.mates.length === 2, '그믐과 치치가 곁에 있다'); await shot('4-start');
  for (let k = 0; k < 300 && await p.evaluate(() => { const t = document.querySelector('#talk:not([hidden])'); (t?.querySelector('[data-act=line]') ?? t?.querySelector('[data-act=answer]'))?.click(); return !!t; }); k++) await p.waitForTimeout(30);
  await p.click('#bag'); await p.click('#sheet [data-act=map]'); await p.waitForSelector('.arc.fallen .now[data-ch="46"]'); assert.equal(await p.$$eval('.arc [data-ch]', l => l.length), 15); await shot('4-map');
  await p.click('[data-act=film]'); await p.waitForFunction(() => document.querySelector('#line').textContent.includes('같은 무게만')); await p.click('[data-go=skip]'); await p.waitForSelector('.arc.fallen');
  // 마지막 이야기: 큰 달은 사라지고 아이가 남는다. 고른 이름이 이름칸에 뜬다
  await save({ n: 59, ch: 60, step: 10, film4: true }); await go(); await p.click('.t4'); await p.click('.arc [data-ch="60"]'); await p.waitForSelector('#curtain', { state: 'detached' });
  let kid = false, named = false, moons = false; for (const t0 = Date.now(); Date.now() - t0 < 60000 && !await p.$('.cliff');) { await p.waitForTimeout(20);
    await T(r => { const g = r.g, h = g.hero; if (!g.talk && !r.lines) { h.x = g.w.boss.x + .4; h.z = g.w.boss.z + 2; r.io.hit = !!g.near; } }); kid ||= await T(r => !!r.kid && r.pals.calm.visible);
    await p.evaluate(() => { const t = document.querySelector('#talk:not([hidden])'), b = t?.querySelector('[data-act=line]') ?? t?.querySelector('[data-act=answer]'); b?.click(); b?.isConnected && b.click(); }); named ||= await p.evaluate(() => document.querySelector('#talk b')?.textContent === '내일'); moons ||= !!await p.$('.cut .fullmoon'); }
  assert.ok(kid, '아이가 남는다'); assert.ok(named, '이름을 얻는다'); assert.ok(moons, '달이 둘이다'); await p.waitForSelector('.cliff .fin'); assert.ok((await read()).story.done[60]); await p.waitForTimeout(6000); await shot('4-end');
  await p.click('.cliff [data-act=shelf]'); await p.waitForSelector('.notice:has-text("네 편을 모두")'); assert.equal(await p.$$eval('.tome:not(:disabled)', l => l.length), 4); await p.click('.t4'); await p.waitForSelector('.arc.firstnight'); assert.equal(await p.$$eval('.arc [data-ch]:not(:disabled)', l => l.length), 15); await shot('4-done');
}, '어드벤처 4편 통과', { flat: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
