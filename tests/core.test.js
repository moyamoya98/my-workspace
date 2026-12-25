import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { STAGES, make, solve, logical, broken } from '../js/puzzle.js';
import { fresh, levelOf, load, save, reward, need } from '../js/state.js';
test('300개 스테이지: 해답이 하나이고 찍지 않아도 풀림', () => {
  for (let n = 1; n <= STAGES; n++) {
    const g = make(n), r = solve(g.puzzle, g.size);
    assert.equal(r.count, 1, `스테이지 ${n}`); assert.deepEqual(r.first, g.solution);
    if (!g.expert) assert.ok(logical(g.puzzle, g.size), `스테이지 ${n} 추리`);
    assert.ok(g.clues < g.size * g.size * .65, `스테이지 ${n} 빈칸 부족`);
  }
  assert.deepEqual(make(77), make(77));
});
test('줄을 완성하면 깨짐', () => {
  const g = make(1); assert.equal(broken(g.solution, g.solution, 4).size, 16);
  const c = Array(16).fill(0); g.solution.slice(0, 4).forEach((k, i) => { c[i] = k; });
  assert.deepEqual([...broken(c, g.solution, 4)], [0, 1, 2, 3]);
});
test('1판 저장의 레벨과 코인을 이어받음', () => {
  const s = load({ getItem: () => JSON.stringify({ v: 1, xp: 90, coins: 33, wins: { easy: 1 }, current: { level: 'easy' } }) });
  assert.equal(s.xp, 90); assert.equal(s.coins, 33); assert.equal(s.current, null); assert.deepEqual(s.stars, {});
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
