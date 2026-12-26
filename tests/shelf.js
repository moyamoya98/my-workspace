// 이야기책 고르기, 2편 시작 영상, 지도, 능력 나무. 1편 저장은 그대로 남는다
import assert from 'node:assert/strict';
import { offline } from './game.js';
await offline(async (p, { read, shot }) => {
  await p.evaluate(() => { const s = JSON.parse(localStorage['mochi-save']); s.story = { book: 2, film: true, lv: 11, ch: 5, step: 3, done: { 1: true, 2: true, 3: true, 4: true }, pieces: 4, own: ['stick'], wear: { weapon: 'stick', coat: '', charm: '' }, up: {}, open: {}, kills: {}, bag: [], candy: 5, xp: 0, skill: 'nova', favors: 0, tower: 0 }; s.story2 = { vol: 2, ch: 9, step: 2, lv: 12, orbs: 3, pow: { fire: 3, bolt: 2, frost: 1, wind: 1 }, slots: ['fire', 'bolt', 'frost'], done: { 6: true, 7: true, 8: true } }; localStorage['mochi-save'] = JSON.stringify(s); Storage.prototype.setItem = () => {}; });
  await p.reload(); await p.waitForSelector('.door'); await p.click('[data-go=story]'); assert.equal(await p.$$eval('.tome', l => l.length), 2); await p.waitForFunction(() => [...document.querySelectorAll('.tome img')].every(i => i.complete && i.naturalWidth)); await shot('b-shelf');
  await p.click('.t2'); await p.waitForSelector('.region.clock.now'); assert.equal(await p.$$eval('.region[data-ch]', l => l.length), 5); await shot('b-map');
  await p.click('.region.growth'); await p.click('[data-act=slot][data-i="2"]'); await p.click('[data-act=equip][data-id=wind]'); await p.click('[data-act=grow][data-id=wind]'); await p.click('[data-act=way][data-id=fire][data-w=b]'); await shot('b-tree');
  let q = (await read()).story2; assert.deepEqual([q.slots, q.pow.wind, q.orbs, q.way.fire], [['fire', 'bolt', 'wind'], 2, 2, 'b']); await p.click('[data-act=regrow]'); q = (await read()).story2; assert.deepEqual([q.orbs, q.pow.fire], [2 + 2 + 1 + 1, 1], '힘구슬 돌려받기');
  await p.click('[data-act=map]'); await p.click('[data-act=film]'); await p.waitForSelector('.film canvas.on'); await p.waitForFunction(() => document.querySelector('#line').textContent.includes('달맞이 축제')); await shot('b-film'); await p.click('[data-go=skip]'); await p.waitForSelector('.region.maple');
  await p.click('[data-act=shelf]'); await p.click('.t1'); await p.waitForSelector('.region.tower'); assert.equal((await read()).story.step, 3); await p.goBack(); await p.waitForSelector('.quest-door:has-text("별나무")');
}, '이야기책 테스트 통과', { flat: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
