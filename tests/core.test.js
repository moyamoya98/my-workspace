import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { LEVELS, generate, solve } from '../js/sudoku.js';
import { fresh, levelOf, load, save, reward, need } from '../js/state.js';
for (const k of Object.keys(LEVELS)) test(`스도쿠 ${k}: 해답이 하나`, () => {
  for (let n = 0; n < 25; n++) {
    const g = generate(k), r = solve(g.puzzle);
    assert.equal(r.count, 1); assert.deepEqual(r.first, g.solution);
    assert.ok(g.clues <= LEVELS[k].clues + 1, `단서 ${g.clues}`);
  }
});
test('레벨과 저장', () => {
  assert.equal(levelOf(need(1) - 1).level, 1); assert.equal(levelOf(need(1)).level, 2);
  const m = {}, store = { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }, s = fresh();
  assert.equal(reward(s, 60, 5), 1); save(s, store); assert.deepEqual(load(store), s);
  m['mochi-save'] = '깨짐'; assert.deepEqual(load(store), fresh());
});
test('오프라인 목록에 모든 파일이 있음', () => {
  const list = [...readFileSync('sw.js', 'utf8').match(/FILES = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const f of list) assert.ok(existsSync(f), f);
  for (const f of readdirSync('js')) assert.ok(list.includes(`js/${f}`), f);
});
