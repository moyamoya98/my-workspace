// 어드벤처 2편: 숨은 힘 깨우기, 기술로 길 열기, 변신, 싸움 물건, 가게, 대장
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { shot }) => {
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); s.story2 = { vol: 2, film: true, ch: 6, step: 5, lv: 4, candy: 90 }; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; });
  await p.reload(); await p.waitForSelector('.door'); await p.click('[data-go=story]'); await p.click('.t2'); await p.click('[data-ch="6"]'); await p.waitForSelector('#curtain', { state: 'detached' });
  const T = f => p.evaluate(`import('./js/game-story.js').then(m => { const r = m.default.test(); return (${f})(r); })`), wait = (f, why) => p.waitForFunction(`import('./js/game-story.js').then(m => (${f})(m.default.test()))`, null, { timeout: 9000 }).catch(() => assert.fail(why));
  assert.equal(await p.$$eval('.skill', l => l.filter(b => !b.hidden).length), 0, '처음에는 기술이 없다');
  await T(r => { r.g.hero.x = r.g.look.x; r.g.hero.z = r.g.look.z + 2; }); await p.waitForSelector('#hit.chat'); await p.keyboard.press(' '); await p.waitForSelector('#talk:not([hidden])'); for (let k = 0; k < 12 && await p.$('[data-act=line]:visible'); k++) await p.click('[data-act=line]', { timeout: 2000 }).catch(() => {});
  await p.waitForSelector('.awake:has-text("불꽃 구르기")'); await p.waitForTimeout(750); await shot('2-awake'); await p.evaluate(() => document.querySelector('.awake')?.dispatchEvent(new Event('pointerdown'))); await p.waitForSelector('.awake', { state: 'detached' }); // 늦으면 저절로 닫힌다
  // 몰려오는 그림자: 진짜 단추로 구르기, 폭탄, 변신
  await T(r => { const g = r.g; g.hero.x = g.wave.x; g.hero.z = g.wave.z + 3; g.p.pack.bomb = 1; g.p.tool = 'bomb'; }); await wait(r => r.g.wave?.n === 0, '첫 무리'); await p.dispatchEvent('.skill.s0', 'pointerdown'); await wait(r => r.g.hero.cd.fire > 0, '불꽃 구르기'); await p.dispatchEvent('#tool', 'pointerdown'); await wait(r => r.g.p.pack.bomb === 0, '떡폭탄'); await p.waitForSelector('#tool[aria-label^="꿀물"]');
  await T(r => { r.g.hero.star = 1; }); await p.dispatchEvent('#nova', 'pointerdown'); await wait(r => r.g.hero.form === 'fire', '변신'); await p.waitForSelector('#tale.formed'); await shot('2-form');
  for (let k = 0; k < 40 && await T(r => !!r.g.wave); k++) { await T(r => { r.g.hero.inv = 1; for (const f of r.g.foes) if (f.wave && f.hp > 0) { f.hp = 1; f.x = r.g.hero.x; f.z = r.g.hero.z - 1; } }); await p.waitForTimeout(120); }
  // 닫힌 길은 못 지나가고, 기술을 쓰면 열린다
  await T(r => { const g = r.g; g.hero.x = g.gate.x; g.hero.z = g.gate.z + 1.2; g.hero.cd.fire = 0; }); await p.keyboard.down('ArrowUp'); await p.waitForTimeout(500); await p.keyboard.up('ArrowUp'); assert.ok(await T(r => r.g.hero.z > r.g.gate.z), '덩굴에 막힌다'); await p.waitForSelector('.skill.call'); await p.dispatchEvent('.skill.s0', 'pointerdown'); await wait(r => r.g.p.step === 8, '길 열기'); await p.waitForSelector('.banner:has-text("길이 열렸다")'); await shot('2-gate');
  // 가게에서 물건 사기, 가방에서 고르기
  await T(r => { const g = r.g, q = g.w.pals.snail; g.shut = []; g.hero.x = q.x + 1.2; g.hero.z = q.z + 2; }); await p.waitForSelector('#hit.chat'); await p.keyboard.press(' '); for (let k = 0; k < 6 && !await p.$('.shop'); k++) { await p.click('[data-act=line]', { timeout: 1500 }).catch(() => {}); } await p.click('.good [data-id=bomb]'); assert.equal(await T(r => r.g.p.pack.bomb), 1); await p.click('[data-act=bye]'); await p.click('#bag'); await p.click('[data-act=tool][data-id=bomb]'); assert.ok(await p.$('[data-id=bomb].picked')); await shot('2-bag'); await p.click('[data-act=close]');
  const info = await T(r => [r.st.r.info.render.calls, r.st.r.info.render.triangles]); console.log('그리기', info.join(' / ')); assert.ok(info[0] < 330, `그리기 횟수 ${info}`);
}, '어드벤처 2편 통과', { flat: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
