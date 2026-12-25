// 파티 섬: 미니게임 전부를 열어 실제로 누르며 진행하고, 하나는 끝까지 간다
import assert from 'node:assert/strict';
import { offline } from './game.js';
import { MINIS } from '../js/mini.js';
await offline(async (p, { read, home, shot, fast }) => {
  await p.click('[data-go=party]'); await shot('party-isle'); assert.equal(await p.$$eval('.mini', a => a.length), Object.keys(MINIS).length);
  for (const m of Object.keys(MINIS)) {
    await p.click(`[data-play=p_${m}]`); if (m === 'catch') await shot('how'); await p.click('[data-act=go]');
    const hold = m === 'freeze' || m === 'fly'; if (hold) { await p.mouse.move(180, 500); await p.mouse.down(); }
    for (let k = 0; k < 7; k++) { if (hold) await p.waitForTimeout(170); else { await p.mouse.click(60 + (k * 97) % 240, 330 + (k * 71) % 240); await p.waitForTimeout(300); } }
    await shot(`m-${m}`); if (hold) await p.mouse.up(); await home(); await p.click('[data-go=party]');
  }
  // 이름(id)이 겹쳐 표시가 밀려나던 버그와 큰 그림이 글을 덮던 버그 막기
  await home(); await p.click('[data-go=puzzles]'); assert.ok(await p.$$eval('.panel .icon', a => a.every(e => e.getBoundingClientRect().width < 70 && (e.firstElementChild?.getBoundingClientRect().width ?? 0) < 70)), '아이콘 크기'); await shot('l-isle');
  await p.click('[data-play=match]'); await p.waitForSelector('#hand'); await p.mouse.click(180, 100); assert.equal(await p.$('#hand'), null, '만지면 손가락 안내가 사라짐'); assert.equal(await p.$eval('#left', e => getComputedStyle(e).position), 'static'); await home(); await p.click('[data-go=party]');
  await fast(100); await p.click('[data-play=p_catch]'); await p.click('[data-act=go]'); await p.waitForSelector('.party'); assert.ok((await read()).clear.p_catch[1]); await p.waitForTimeout(120); await shot('m-end'); await p.waitForSelector('.win');
  await p.click('[data-stage="2"]'); await p.waitForSelector('#how'); await home(); await shot('home');
}, '파티 테스트 통과: 미니게임 전부 열기, 완료 보상');
