// 이야기책 고르기, 2편 시작 영상, 지도, 능력 나무. 1편 저장은 그대로 남는다
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { read, shot }) => {
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); s.story = { book: 2, film: true, lv: 11, ch: 5, step: 10, done: { 1: true, 2: true, 3: true, 4: true, 5: true }, pieces: 5, own: ['stick'], wear: { weapon: 'stick', coat: '', charm: '' }, up: {}, open: {}, kills: {}, bag: [], candy: 5, xp: 0, skill: 'nova', favors: 0, tower: 0 }; s.story2 = { vol: 2, ch: 9, step: 2, lv: 12, orbs: 3, pow: { fire: 3, bolt: 2, frost: 1, wind: 1 }, slots: ['fire', 'bolt', 'frost'], done: { 6: true, 7: true, 8: true } }; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; });
  await p.reload(); await p.waitForSelector('.door'); await p.click('[data-go=story]'); assert.ok(!(await read()).story2, '두 모찌가 하나로 합쳐진다'); assert.equal(await p.$$eval('.tome', l => l.length), 2); await p.waitForFunction(() => [...document.querySelectorAll('.tome img')].every(i => i.complete && i.naturalWidth)); await shot('b-shelf');
  // 새로 쓰기 전의 저장: 레벨과 힘은 그대로, 이야기는 1화부터, 2편은 잠긴다
  let q = (await read()).story; assert.deepEqual([q.lv, q.ch, q.step, q.vol, q.later.ch, q.pow.fire], [12, 1, 0, 1, 19, 3]); await p.waitForSelector('.notice'); await shot('b-new'); assert.ok(await p.$('.t2:disabled'));
  // 1편을 끝내면 하던 2편이 이어진다
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); for (let i = 1; i <= 15; i++) s.story.done[i] = true; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; }); await p.reload(); await p.waitForSelector('.door'); await p.click('[data-go=story]');
  await p.click('.t2'); await p.waitForSelector('.region.clock.now'); assert.equal(await p.$$eval('.region[data-ch]', l => l.length), 5); await shot('b-map');
  await p.click('.region.growth'); await p.click('[data-act=slot][data-i="2"]'); await p.click('[data-act=equip][data-id=wind]'); await p.click('[data-act=grow][data-id=wind]'); await p.click('[data-act=way][data-id=fire][data-w=b]'); await shot('b-tree');
  q = (await read()).story; assert.deepEqual([q.slots, q.pow.wind, q.orbs, q.way.fire], [['fire', 'bolt', 'wind'], 2, 2, 'b']); await p.click('[data-act=regrow]'); q = (await read()).story; assert.deepEqual([q.orbs, q.pow.fire], [2 + 2 + 1 + 1, 1], '힘구슬 돌려받기');
  await p.click('[data-act=map]'); await p.click('[data-act=film]'); await p.waitForSelector('.film canvas.on'); await p.waitForFunction(() => document.querySelector('#line').textContent.includes('달맞이 축제')); await shot('b-film'); await p.click('[data-go=skip]'); await p.waitForSelector('.region.maple');
  await p.click('[data-act=shelf]'); await p.click('.t1'); await p.waitForSelector('.region.tower'); assert.equal((await read()).story.lv, 12); await p.goBack(); await p.waitForSelector('.quest-door:has-text("꺼진 별")');
}, '이야기책 테스트 통과', { flat: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
