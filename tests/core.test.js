import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { STAGES, make, solve, logical, broken } from '../js/puzzle.js';
import { ICE_STAGES, makeIce, iceLogical } from '../js/ice.js';
import { JAR_STAGES, makeJars, solveJars, movable, pour, solved } from '../js/jars.js';
import { LEVELS } from '../js/push-levels.js';
import { parse, move, walks, pathTo, solvePush } from '../js/push.js';
import { BLOCK_STAGES, makeBlocks, place, stuck, left } from '../js/blocks.js';
import * as M from '../js/match.js';
import { ROAD_STAGES, makeRoad, finished, beside } from '../js/road.js';
import { daily, advance, award, BADGES } from '../js/quests.js';
import { rng } from '../js/puzzle.js';
import * as K from '../js/kart.js';
import * as R from '../js/race.js';
import * as P from '../js/mini.js';
import * as Q from '../js/rpg.js';
import { fresh, levelOf, load, save, reward, need, spare, pack, unpack } from '../js/state.js';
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
test('저장이 깨져도 예비 저장으로 이어지고, 파일로 옮길 수 있음', () => {
  const m = {}, store = { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }, s = { ...fresh(), xp: 5000, coins: 77 };
  save(s, store); assert.ok(spare(store)); m['mochi-save'] = '{"v":2,"xp":5'; assert.equal(load(store).coins, 77); assert.ok(!spare(store)); assert.equal(load(store).xp, 5000, '깨진 저장이 예비를 덮으면 안 됨');
  m['mochi-save'] = '{"v":2,"xp":"많이","badges":{},"clear":null,"coins":9}'; const odd = load(store); assert.equal(odd.xp, 0); assert.deepEqual(odd.badges, []); assert.equal(odd.coins, 9); assert.deepEqual(odd.clear, fresh().clear);
  assert.equal(unpack(pack(s)).coins, 77); for (const bad of ['', 'x', '{}', '[]', '{"app":"mochi"}', undefined]) assert.equal(unpack(bad), null);
});
test('오프라인 목록에 모든 파일이 있음', () => {
  const list = [...readFileSync('sw.js', 'utf8').match(/FILES = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const f of list) assert.ok(existsSync(f), f);
  const sw = readFileSync('sw.js', 'utf8'), art = new Function(sw.slice(sw.indexOf('const MOODS'), sw.indexOf('const FILES')) + 'return ART')();
  assert.deepEqual([...art].sort(), readdirSync('art').map(f => `art/${f}`).sort());
  for (const f of readdirSync('js')) assert.ok(f === 'vendor' || list.includes(`js/${f}`), f);
});
test('얼음 요정 200개: 줄 추리로 풀리고 모양이 겹치지 않음', () => {
  const seen = new Set();
  for (let n = 1; n <= ICE_STAGES; n++) { const g = makeIce(n); assert.ok(iceLogical(g.pic, g.size), `얼음 ${n}`); seen.add(g.pic.join('')); }
  assert.ok(seen.size >= ICE_STAGES - 2, `서로 다른 모양 ${seen.size}`);
});
test('유리병 300개: 끝까지 풀림', () => {
  for (let n = 1; n <= JAR_STAGES; n++) {
    let { jars } = makeJars(n); const path = solveJars(jars); assert.ok(path, `병 ${n}`);
    let open = jars.map(j => j.map(x => x > 10 ? x - 10 : x));
    // 가려진 친구는 드러난 뒤에 옮겨지므로, 보이는 판과 같아질 때까지 같은 이동을 반복한다
    for (const [a, b] of path) { open = pour(open, a, b); while (jars[a].length > open[a].length) { assert.ok(movable(jars, a, b), `병 ${n}`); jars = pour(jars, a, b); } }
    assert.ok(solved(jars), `병 ${n}`);
  }
});
test('가려진 친구까지 넷이 모이면 병이 깨짐', () => {
  assert.deepEqual(pour([[13, 13, 3], [3]], 1, 0)[0], [3, 3, 3, 3]);
});
test('구름 상자 150판: 풀이를 실제로 움직여 끝까지 깸', () => {
  assert.equal(new Set(LEVELS.map(l => l[0])).size, 150);
  LEVELS.forEach(([text, par], n) => {
    let b = parse(text); assert.equal(b.boxes.length, b.goals.length);
    const sol = solvePush(b); assert.equal(sol?.length, par, `상자 ${n + 1}`);
    for (const { box, dir } of sol) {
      const stand = [...walks(b).keys()].find(i => { const o = move({ ...b, me: i }, dir); return o?.pushed && o.me === box; });
      for (const d of pathTo(walks(b), stand)) b = move(b, d);
      b = move(b, dir); assert.ok(b.pushed);
    }
    assert.equal(b.boxes.length, 0);
  });
});
test('쿠키 블록: 시작 판과 줄 깨기', () => {
  for (let n = 1; n <= BLOCK_STAGES; n++) { const b = makeBlocks(n); assert.equal(left(b.grid), b.friends); assert.ok(!stuck(b)); }
  const g = Array(64).fill(0); for (let i = 0; i < 7; i++) g[i] = 1; g[2] = 25; g[3] = 34;
  const o = place(g, [0, 1], 0, 7);
  assert.equal(o.lines, 1); assert.deepEqual(o.freed, [5]); assert.equal(o.grid[3], 24); assert.equal(o.grid.filter(Boolean).length, 1);
});
test('친구 길 200개: 풀이가 있고 판을 모두 덮음', () => {
  for (let n = 1; n <= ROAD_STAGES; n++) { const r = makeRoad(n); assert.ok(finished(r.paths, r), `길 ${n}`); assert.equal(new Set(r.paths.flat()).size, r.size ** 2); for (const p of r.paths) for (let i = 1; i < p.length; i++) assert.ok(beside(p[i - 1], p[i], r.size)); }
});
test('젤리 팡 300개: 시작 판, 연쇄 뒤에도 판이 온전함', () => {
  for (let n = 1; n <= M.MATCH_STAGES; n++) {
    const m = M.makeMatch(n); assert.equal(M.matches(m.grid).hit.size, 0); assert.ok(M.options(m.grid).length); assert.equal(M.crumbs(m.base), m.cookies + m.thick);
    const rnd = rng(n); let { grid, base } = m;
    for (let k = 0; k < 6; k++) { const [a, b] = M.options(grid)[0], o = M.play(grid, base, a, b, m.kinds, rnd); assert.equal(M.matches(o.grid).hit.size, 0); assert.ok(o.grid.length === 56 && o.grid.every(v => v > 0) && M.options(o.grid).length); assert.ok(M.crumbs(o.base) <= M.crumbs(base)); grid = o.grid; base = o.base; }
  }
});
test('젤리 팡: 넷은 폭죽, 무지개는 같은 친구를 모두', () => {
  const m = M.makeMatch(1), g = Array.from({ length: 56 }, (_, i) => 1 + (i % 7 + Math.floor(i / 7) * 2) % 5);
  const f = g.slice(); f[0] = f[1] = f[3] = 6; f[2] = 1; f[9] = 6; const o = M.play(f, m.base, 2, 9, 5, rng(2));
  assert.equal(o.steps[0].pop.length, 4); assert.ok((o.steps[1]?.grid ?? o.grid).includes(16));
  const r = g.slice(); r[0] = M.RAINBOW; const k = r[1]; assert.equal(M.play(r, m.base, 0, 1, 5, rng(2)).steps[0].pop.length, r.filter(v => v === k).length + 1);
});
test('매일 도전과 업적은 한 번만 보상', () => {
  const games = { a: { name: 'a' }, b: { name: 'b' }, c: { name: 'c' } }, s = fresh(); s.daily = daily(20261225, games); assert.deepEqual(daily(20261225, games), s.daily);
  let paid = 0; for (let k = 0; k < 6; k++) for (const id of 'abc') if (advance(s, id, 3)) paid++;
  assert.equal(paid, 1); assert.equal(s.stamps, 1); assert.equal(s.coins, 80);
  for (let n = 1; n < 6; n++) s.stars[n] = 3;
  const c = s.coins, got = award(s); assert.ok(got.some(b => b.id === 'clear0')); assert.equal(s.coins, c + got.reduce((a, b) => a + b.coins, 0)); assert.equal(award(s).length, 0);
  assert.equal(new Set(BADGES.map(b => b.id)).size, BADGES.length);
});
test('카트: 잘 몰수록 빠르고, 가만히 있어도 완주함', () => {
  K.TRACKS.forEach((_, i) => {
    const t = K.buildTrack(i + 1), run = f => { const k = K.newKart(); while (!k.done && k.time < 400) K.stepKart(k, f(k), t); return k.time; };
    const best = run(k => K.autopilot(k, t, 1)), plain = run(k => K.autopilot(k, t, 0)), idle = run(() => ({ steer: 0 }));
    assert.ok(best < plain && plain < idle && idle < 380, `${best} ${plain} ${idle}`);
    if (i) assert.ok(t.speed > K.TRACKS[i - 1].speed, '뒤로 갈수록 빨라야 함');
  });
});
test('카트 경주: 실력대로 순위가 나오고 모두 끝까지 달림', () => {
  K.TRACKS.forEach((_, i) => {
    const t = K.buildTrack(i + 1); assert.ok(Math.abs(t.segs.at(-1).y) < 1500, '트랙 끝 높이');
    const go = (f, seed) => { const r = R.newRace(t, i + 1, rng(seed)), me = r.karts[0]; while (!me.done && me.time < 380) { R.stepRace(r, f(me)); if (me.item) R.useItem(r, me); } assert.ok(me.done); while (r.karts.some(k => !k.done) && r.karts[0].time < 500) R.stepRace(r, {}); assert.ok(r.karts.every(k => k.done)); assert.deepEqual(r.karts.map(k => k.place).sort(), [1, 2, 3, 4, 5, 6]); return me.place; };
    assert.ok(go(k => K.autopilot(k, t, 1), 3) < go(() => ({ steer: 0 }), 4));
  });
});
test('쉬운 조작: 길 밖으로 나가지 않고, 첫 트랙은 서툴러도 순위권', () => {
  // 한 박자 늦게, 가운데로만 돌아오려는 서툰 손. 운에 기대지 않게 스무 판을 달린다
  let low = 0; for (let q = 1; q <= 20; q++) {
    const r = R.newRace(K.buildTrack(1), 1, rng(q)), me = r.karts[0]; let n = 0, late = 0;
    while (!me.done && me.time < 200) { if (n++ % 30 === 0) late = Math.abs(me.x) > .35 ? -Math.sign(me.x) : 0; R.stepRace(r, { steer: late, easy: true }); assert.ok(Math.abs(me.x) <= 1.2); }
    if (me.place > 3) low++;
  }
  assert.ok(low <= 2, `4등 이하 ${low}/20`);
});
test('카트 아이템: 방울은 앞사람을 맞히고 보호막은 막음', () => {
  const t = K.buildTrack(1);
  for (const guard of [0, 7]) {
    const r = R.newRace(t, 1, rng(1)), [me, foe] = r.karts; r.karts.length = 2; me.z = 5000; foe.z = 6500; me.x = foe.x = 0; foe.shield = guard; me.item = 'bubble';
    assert.equal(R.useItem(r, me), 'bubble'); let hit = false; for (let k = 0; k < 120; k++) { R.stepRace(r, { steer: 0 }); hit ||= foe.spin > 0; }
    assert.equal(hit, !guard); assert.equal(r.shots.length, 0);
  }
});
test('카트 강화는 빨라지고, 컵은 모두 있는 트랙만 씀', () => {
  const t = K.buildTrack(2), go = up => { const r = R.newRace(t, 1, rng(1), { up, solo: true }), me = r.karts[0]; while (!me.done && me.time < 300) R.stepRace(r, { ...K.autopilot(me, t, .5), easy: true }); return me.time; };
  assert.ok(go({ engine: 5, turbo: 5, handle: 5 }) < go(null) - 2);
  for (let n = 1; n <= 15; n++) { const c = K.cupSpec(n); assert.ok(c.legs.every(x => K.TRACKS[x - 1]) && c.xp > 0); }
  K.TRACKS.forEach((_, i) => { const [a, b] = K.goalTimes(K.buildTrack(i + 1)); assert.ok(a < b); });
});
test('미니맵: 길이 이어지고 처음과 끝이 만남', () => {
  K.TRACKS.forEach((_, i) => { const m = K.mapPoints(i + 1); m.forEach((q, k) => { const o = m[(k + 1) % m.length]; assert.ok(Math.hypot(q[0] - o[0], q[1] - o[1]) < 2, `트랙 ${i + 1}`); assert.ok(q.every(v => v >= 7 && v <= 93)); }); });
});
test('쿠키: 10개면 무적 대시, 먹은 쿠키는 모두에게서 사라짐, 상대도 먹고 씀', () => {
  const t = K.buildTrack(1), r = R.newRace(t, 1, rng(4)), me = r.karts[0]; let used = 0; const items = new Set();
  while (!me.done && me.time < 200) { R.stepRace(r, { steer: 0, easy: true }); while (r.news.length) { used++; items.add(r.news.shift()[1]); } }
  const ate = r.karts.slice(1).map(k => k.cookies); assert.ok(ate.filter(c => c > 5).length >= 4 && ate.reduce((x, y) => x + y) >= 100, `상대 쿠키 ${ate}`); assert.ok(used >= 5 && items.has('dash'), `상대 사용 ${used} ${[...items]}`);
  const q = R.newRace(t, 1, rng(4)), [a, b] = q.karts; q.karts.length = 2; const i = t.items.findIndex(x => x.type === 'cookie'); a.z = b.z = t.items[i].seg * 200 - 50; a.x = b.x = t.items[i].x; a.v = b.v = 6000; a.fuel = 9;
  R.stepRace(q, { steer: 0 }); assert.ok(a.dash > 0); assert.equal(a.cookies + b.cookies, 1); assert.ok(b.spin > 0, '대시에 부딪힌 상대');
  a.x = 0; q.traps.push({ z: a.z + 60, x: 0, by: b }); R.stepRace(q, { steer: 0 }); assert.equal(a.spin, 0);
});
test('미니게임: 1단계는 서툴러도 순위권, 가만히 있으면 1등 못 함, 단계마다 끝남', () => {
  for (const id of Object.keys(P.MINIS)) for (let L = 1; L <= P.LEVELS; L++) {
    const run = (f, seed) => { const g = P.newMini(id, L, rng(seed)); let n = 0; while (!g.over && n++ < 60 * 80) { P.stepMini(g, f(g)); g.fx = []; } assert.ok(g.over, `${id} ${L}`); return P.miniPlace(g); };
    if (L === 1) for (let q = 1; q < 5; q++) assert.ok(run(g => P.MINIS[id].bot(g, 0), q) <= 2, id);
    if (L > 3) assert.ok(run(() => ({ x: null, taps: [], down: false }), L) >= 3, `${id} ${L} 가만히`);
  }
});
test('어드벤처: 가만히 있으면 쓰러지고 마을에서 깨어남, 보물은 한 번만', () => {
  const p = Q.freshHero(), g = Q.newQuest(p, 1, rng(3)), f = g.foes[0]; g.hero.x = f.x; g.hero.z = f.z + 1; const seen = new Set(); f.awake = true; for (let i = 0; i < 60 * 90; i++) { g.hero.atk = 9; Q.step(g, { x: 0, z: 0 }); g.out.forEach(e => seen.add(e.e)); g.out = []; } assert.ok(seen.has('faint') && seen.has('wake'));
  const c = g.w.chests[0], candy = p.candy; g.hero.x = c.x; g.hero.z = c.z + 1; Q.step(g, { x: 0, z: 0 }); assert.ok(p.candy > candy); const now = p.candy; for (let i = 0; i < 20; i++) Q.step(g, { x: 0, z: 0 }); assert.equal(p.candy, now);
});
test('별빛 탑: 강할수록 높이 오르고 언젠가는 끝남. 부탁과 기술, 예전 저장', () => {
  const run = (lv, rank, seed, skill = 'nova') => { const p = { ...Q.freshHero(), lv, skill }; for (const [id, [slot, , r]] of Object.entries(Q.GEAR)) if (r <= rank) p.wear[slot] = id; const g = Q.newTower(p, 1, rng(seed)); let n = 0, end = false; while (!end && n++ < 60 * 1500) { Q.step(g, Q.player(g, .6)); for (const e of g.out) { if (e.e === 'fall') end = true; if (e.e === 'floor') { assert.equal(g.pick.length, 3); Q.bless(g, g.pick[0]); Q.climb(g); } } g.out = []; } assert.ok(end, '끝나지 않는 탑'); return g.floor; };
  const low = run(3, 1, 5), high = run(20, 5, 5); assert.ok(low >= 5 && high > low, `${low} ${high}`); for (const k of Object.keys(Q.SKILLS)) assert.ok(run(12, 3, 9, k) >= 10, k);
  const p = { ...Q.freshHero(), lv: 6, ch: 2, done: { 1: true } }, g = Q.newQuest(p, 1, rng(2)); let n = 0; while (p.favors < 4 && n++ < 60 * 600) { Q.step(g, Q.player(g, .6)); if (g.talk) Q.answer(g); g.out = []; } assert.equal(p.favors, 4); assert.ok(Object.keys(p.kills).length > 1);
});
import * as W from '../js/power.js';
const duel = (ids, foes, way = {}, lv = 1) => { const p = { ...Q.freshHero2(), lv: 10 }; ids.forEach(id => { W.awaken(p, id); p.pow[id] = lv; }); p.way = way; const g = Q.newTower(p, 1, rng(3)); const f0 = g.foes[0]; g.foes = foes.map(([x, z, more], i) => ({ ...f0, id: 900 + i, x, z, hx: x, hz: z, hp: 9e5, max: 9e5, st: 'idle', awake: false, ...more })); g.hero.x = 0; g.hero.z = 0; g.hero.dir = 0; g.hero.atk = 99; return g; };
const run2 = (g, sec, io = {}) => { const all = []; for (let i = 0; i < sec * 60; i++) { g.hero.atk = 99; Q.step(g, { x: 0, z: 0, ...(i ? {} : io) }); all.push(...g.out); g.out = []; } return all; };
test('2편 힘: 다섯 가지가 저마다 다르게 작동하고 갈래가 바뀜', () => {
  const lost = f => f.max - f.hp, has = (o, e, k) => o.some(x => x.e === e && (!k || x.k === k));
  let g = duel(['fire'], [[0, 3], [0, 9]]); g.foes[0].atk = 999; const hp = g.hero.hp; run2(g, .5, { skill: 1 }); assert.ok(g.hero.z > 4 && lost(g.foes[0]) > 0 && g.foes[0].burn > 0 && g.hero.hp === hp, '구르기'); assert.ok(g.hero.cd.fire > 4);
  g = duel(['fire'], [[0, 3]], { fire: 'a' }, 3); run2(g, .3, { skill: 1 }); assert.ok(g.zones.some(z => z.kind === 'fire'));
  g = duel(['fire'], [[0, 3]], { fire: 'b' }, 3); run2(g, .7, { skill: 1 }); assert.ok(W.cast(g, 'fire', () => {}), '한 번 더'); run2(g, .7); assert.ok(!W.cast(g, 'fire', () => {}));
  const line = Array.from({ length: 7 }, (_, i) => [0, 3 + i * 2]); g = duel(['bolt'], line); run2(g, .1, { skill: 1 }); assert.equal(g.foes.filter(f => lost(f) > 0).length, 3); assert.ok(g.foes[0].stun > 0); g = duel(['bolt'], line, { bolt: 'a' }, 3); run2(g, .1, { skill: 1 }); assert.equal(g.foes.filter(f => lost(f) > 0).length, 6);
  g = duel(['frost'], [[0, 3], [0, -4]]); run2(g, .1, { skill: 1 }); assert.ok(g.foes[0].ice > 1 && !(g.foes[1].ice > 0)); g = duel(['frost'], [[0, 3], [0, -4]], { frost: 'b' }, 3); run2(g, .1, { skill: 1 }); assert.ok(g.foes[1].ice > 1); g = duel(['frost'], [[0, 3]], { frost: 'a' }, 3); run2(g, .1, { skill: 1 }); assert.equal(g.hero.guard, 1);
  g = duel(['wind'], [[2.5, 4], [-2.5, 4], [0, 3]]); const gap = Math.abs(g.foes[0].x - g.foes[1].x); run2(g, 1.5, { skill: 1 }); assert.ok(Math.abs(g.foes[0].x - g.foes[1].x) < gap * .6, '모으기');
  g = duel(['moon'], [[0, 4]]); assert.ok(has(run2(g, 1, { skill: 1 }), 'boom', 'moon')); g = duel(['moon'], [[0, 4]], { moon: 'b' }, 3); run2(g, 1, { skill: 1 }); assert.ok(g.hero.twin);
});
test('2편 힘 섞기, 약점, 맛 변신, 물건', () => {
  const has = (o, e, k) => o.some(x => x.e === e && (!k || x.k === k)), lost = f => f.max - f.hp;
  let g = duel(['frost', 'fire'], [[0, 2.5], [1.5, 3]]); run2(g, .1, { skill: 1 }); assert.ok(has(run2(g, .5, { skill: 2 }), 'mix', 'shatter')); g = duel(['wind', 'fire'], [[0, 3]]); run2(g, .3, { skill: 1 }); assert.ok(has(run2(g, .8, { skill: 2 }), 'mix', 'firestorm')); g = duel(['bolt', 'wind'], [[0, 3]]); run2(g, .1, { skill: 1 }); assert.ok(has(run2(g, .8, { skill: 2 }), 'mix', 'thunder'));
  const one = weak => { const g = duel(['bolt'], [[0, 3, { weak }]]); run2(g, .05, { skill: 1 }); return lost(g.foes[0]); }; assert.ok(one('bolt') > one('fire') * 1.3);
  g = duel(['fire'], [[0, 3]]); g.hero.star = 1; run2(g, .1, { star: true }); assert.equal(g.hero.form, 'fire'); run2(g, 8.2); assert.equal(g.hero.form, '');
  g = duel([], [[0, 3]]); g.p.pack = { bomb: 1, guard: 1, doze: 1, nectar: 1 }; g.p.tool = 'bomb'; assert.ok(has(run2(g, 1.2, { tool: true }), 'boom', 'bomb')); assert.equal(g.p.pack.bomb, 0); g.p.tool = 'doze'; run2(g, 1.1, { tool: true }); assert.ok(g.foes[0].doze > 0); g.p.tool = 'guard'; run2(g, 1.1, { tool: true }); assert.equal(g.hero.guard, 3); g.p.tool = 'nectar'; g.hero.hp = 10; run2(g, .1, { tool: true }); assert.ok(g.hero.hp > 40);
  const p = Q.freshHero2({ done: { 15: true } }); assert.equal(p.candy, 200); p.orbs = 3; assert.ok(!W.grow(p, 'fire')); for (const k of Object.keys(W.POWERS)) W.awaken(p, k); assert.deepEqual(p.slots, ['fire', 'bolt', 'frost']); assert.ok(W.grow(p, 'fire') && !W.choose(p, 'fire', 'a') && W.grow(p, 'fire') && W.choose(p, 'fire', 'a')); W.equip(p, 0, 'moon'); assert.deepEqual(p.slots, ['moon', 'bolt', 'frost']); W.equip(p, 2, 'moon'); assert.deepEqual(p.slots, ['frost', 'bolt', 'moon']); W.regrow(p); assert.equal(p.orbs, 3); assert.equal(W.stock(p, 'bomb', 9), 5);
});
test('2편: 처음부터 끝까지 깰 수 있고, 장마다 새 힘이 깨어나며 1편과 따로 자람', () => {
  for (const skill of [.2, 1]) { const p = Q.freshHero2();
    for (let ch = Q.first(2); ch <= Q.last(2); ch++) { const g = Q.newQuest(p, ch, rng(ch + skill)); let n = 0; while (!p.done[ch] && n++ < 60 * 900) { while (p.orbs > 0 && p.slots.some(id => W.grow(p, id))); Q.step(g, Q.player(g, skill)); if (g.talk) { const q = Q.stepOf(g); if (g.after === 'shop' && q.kind === 'buy') Q.buy(g, q.item); Q.answer(g); } g.out = []; assert.ok(g.w.field(g.hero.x, g.hero.z) > -1, '섬 밖'); } assert.ok(p.done[ch], `${ch}장 ${p.step}단계에서 막힘`); assert.ok(p.pow[Q.ALL[ch - 1].power]); }
    assert.ok(p.lv >= 10); assert.equal(Object.keys(p.pow).length, 5); assert.equal(p.ch, Q.last(2)); }
});
test('2편 이야기책: 말하는 이, 물건, 힘, 적이 모두 있고 싸움이 더 많음', () => {
  for (const c of Q.CHAPTERS2) { const n = k => c.steps.filter(q => q.kind === k).length; assert.ok(n('boss') === 1 && n('wake') === 1 && n('gate') === 1 && n('wave') >= 1 && n('talk') >= 4, c.name); assert.equal(c.zones.length, 6); assert.ok(c.steps.findIndex(q => q.kind === 'wake') < c.steps.findIndex(q => q.kind === 'gate'));
    for (const q of c.steps) { assert.ok(q.text); if (q.kind === 'talk' && q.who !== 'star') assert.ok(q.who in c.cast, q.text); if (q.kind === 'buy') assert.ok(c.goods.includes(q.item) && 'snail' in c.cast); if (q.gift) assert.ok(Q.GEAR[q.gift]); if (q.power) assert.equal(q.power, c.power); for (const [k] of q.waves ?? []) assert.ok(Q.FOES2[k]); if (q.foe) assert.ok(Q.FOES2[q.foe]); for (const l of q.lines ?? []) { const say = l.q ? [`${l.who}|${l.q}`, ...l.o.map(o => o[1])] : [l]; if (l.q) assert.ok(l.o.filter(o => o[2]).length <= 1 && l.o.length <= 3); for (const x of say) assert.ok(Q.NAMES[x.split('|')[0]], x); } }
    for (const k of c.goods) assert.ok(Q.priceOf(k) > 0, k); for (const k of Object.keys(c.cast)) assert.ok(c.chat[k], k); }
});
test('이야기 잇기: 1편을 끝내야 2편, 한 명의 모찌가 그대로 자람, 옛 저장도 합쳐짐', () => {
  const run = (p, ch, skill = .6) => { const g = Q.newQuest(p, ch, rng(ch + 3)); let n = 0, faint = 0; while (!p.done[ch] && n++ < 60 * 1500) { while (p.orbs > 0 && p.slots.some(id => W.grow(p, id))); Q.step(g, Q.player(g, skill)); if (g.talk) { const q = Q.stepOf(g); if (g.after === 'shop' && q.kind === 'buy') Q.buy(g, q.item); Q.answer(g); } faint += g.out.filter(e => e.e === 'faint').length; g.out = []; } assert.ok(p.done[ch], `${ch}장`); return faint; };
  const p = Q.freshHero(); let faint = 0; for (let ch = 1; ch <= Q.last(2); ch++) { assert.equal(p.ch, ch); const lv = p.lv; faint += run(p, ch); assert.ok(p.lv > lv, `${ch}장에서 자람`); } assert.ok(p.lv > 20 && Object.keys(p.pow).length === 5 && faint <= 3, `Lv${p.lv} 쓰러짐 ${faint}`);
  // 새로 쓰기 전의 저장들
  const a = { ...Q.freshHero(), book: 2, lv: 6, ch: 3, step: 2, done: { 1: true, 2: true }, own: ['stick', 'knit'] }, b = { ...Q.freshHero2(), book: 2, lv: 9, ch: 8, step: 4, done: { 6: true, 7: true }, pow: { fire: 2, bolt: 1 }, slots: ['fire', 'bolt'], own: ['stick', 'candy'] };
  const u = Q.retell(a, b); assert.deepEqual([u.lv, u.ch, u.step, u.wear.weapon, u.pow.fire, u.vol, u.renewed, u.book], [9, 1, 0, 'candy', 2, 1, true, 3]); assert.deepEqual(u.done, {}); Q.turnPage(u); assert.deepEqual([u.ch, u.step, u.done[17], u.vol], [18, 4, true, 2], '하던 2편은 1편 뒤에 이어진다');
  const w = Q.retell({ ...Q.freshHero(), ...Q.freshHero2(), book: 2, vol: 2, lv: 14, candy: 77, ch: 9, step: 2, up: { stick: 3 }, done: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map(k => [k, true])) }); assert.deepEqual([w.lv, w.candy, w.up.stick, w.vol, w.ch, w.later.ch, w.later.done], [14, 77, 3, 1, 1, 19, { 16: true, 17: true, 18: true }]);
  const n = Q.retell({ ...Q.freshHero(), book: 2, vol: 2, lv: 12, ch: 6, done: { 1: true, 2: true, 3: true, 4: true, 5: true } }); assert.ok(!n.later && n.renewed); assert.ok(!Q.retell({ ...Q.freshHero(), book: 2 }).renewed);
});
const script = eps => {
    const keys = {}; eps.forEach((c, i) => c.steps.forEach((q, k) => { if (q.key) { assert.ok(q.clue && !(q.key in keys), q.key); keys[q.key] = i * 100 + k; } })); const marks = new Set(eps.flatMap(c => c.steps.flatMap(q => (q.lines ?? []).flatMap(l => l.o ? l.o.map(o => o[3]) : [])).filter(Boolean)));
    eps.forEach((c, i) => { assert.ok(c.hook.length && c.steps.length >= 9 && c.zones.length === 6 && c.region, c.name); if (i % 3 === 2) assert.ok(c.steps.some(q => q.kind === 'boss'), c.name);
      c.steps.forEach((q, k) => { if (q.kind === 'talk' && q.who !== 'star') assert.ok(q.who in c.cast, q.text); if (q.kind === 'buy') assert.ok(c.goods.includes(q.item)); if (q.gift) assert.ok(Q.GEAR[q.gift]); for (const w in q.at) assert.ok(w in c.cast, `${c.name} ${w}`);
        const flat = (q.lines ?? []).flatMap(l => l.if ? [...l.a, ...(l.b ?? [])] : [l]); for (const l of q.lines ?? []) if (l.if) assert.ok(marks.has(l.if), l.if);
        for (const l of flat) { if (l.fx) continue; if (l.claim) assert.ok(keys[l.need] < i * 100 + k, `${c.name}: 아직 없는 단서 ${l.need}`); const say = typeof l === 'string' ? [l] : l.claim ? [`${l.who}|${l.claim}`, l.no, l.yes] : [`${l.who}|${l.q}`, ...l.o.map(o => o[1])]; for (const x of say) { const [w, ...rest] = x.split('|'); assert.ok(w.replace(/^[~=]/, '') in Q.NAMES && rest.join('').trim(), x); } } }); for (const w in c.cast) assert.ok(c.chat[w], w); });
};
test('연재: 화마다 끝까지 갈 수 있고, 숨어들기와 쫓기가 막히지 않고, 대본이 어긋나지 않음', () => {
    script(Q.ALL.slice(0, Q.last(1))); for (const skill of [0, .6]) { const p = Q.freshHero(); for (let ch = 1; ch <= Q.last(1); ch++) { const g = Q.newQuest(p, ch, rng(ch + 3)); let n = 0; while (!p.done[ch] && n++ < 60 * 600) { Q.step(g, Q.player(g, skill)); if (g.talk) { const q = Q.stepOf(g); if (g.after === 'shop' && q.kind === 'buy') Q.buy(g, q.item); Q.answer(g); } g.out = []; } assert.ok(p.done[ch], `${ch}화 ${p.step} ${Q.stepOf(g)?.kind}`); } assert.equal(p.vol, 2); assert.equal(p.pieces, 5); assert.ok(p.lv >= 15 && p.own.length >= 4); }
});
test('새로 쓰는 2편(아직 숨김): 1편에서 그대로 이어지고 화마다 끝까지 갈 수 있음', async () => {
  assert.equal(Q.DRAFT, false); assert.ok(!Q.isEp(Q.first(2))); // 다 될 때까지 예전 2편이 보인다
  globalThis.SAGA2 = 1; const D = await import('../js/rpg.js?draft'); delete globalThis.SAGA2; assert.ok(D.isEp(D.first(2)) && D.part(D.first(2)) === 1 && D.part(D.first(2) + 3) === 2); script(D.ALL);
  for (const c of D.EPISODES2) for (const q of c.steps) { if (q.power) assert.equal(q.power, c.power, q.text); for (const [k] of q.waves ?? []) assert.ok(D.KIND[k]); if (q.kind === 'gate') assert.ok(q.done); }
  for (const skill of [0, .6]) { const p = D.freshHero(); Object.assign(p, { lv: 20, ch: 15 }); for (let i = 1; i < D.first(2); i++) p.done[i] = true; D.turnPage(p); assert.equal(p.ch, D.first(2));
    for (let ch = D.first(2); ch <= D.last(2); ch++) { const g = D.newQuest(p, ch, rng(ch + 3)); let n = 0; while (!p.done[ch] && n++ < 60 * 600) { D.step(g, D.player(g, skill)); if (g.talk) { const q = D.stepOf(g); if (g.after === 'shop' && q.kind === 'buy') D.buy(g, q.item); D.answer(g); } g.out = []; } assert.ok(p.done[ch], `${ch}화 ${p.step} ${D.stepOf(g)?.kind}`); } assert.ok(p.pow.fire); }
});
test('가까이 가기만 해서는 말을 걸지 않고, 둘이 있으면 이야기할 친구가 먼저', () => {
  const p = Q.freshHero(), g = Q.newQuest(p, 1, rng(4)), q = Q.stepOf(g), a = g.w.pals[q.who], still = { x: 0, z: 0 }; g.foes = []; g.w.pals.bunny = { x: a.x + 1.2, z: a.z + 1.6 }; g.hero.x = a.x + 1; g.hero.z = a.z + 1.6;
  for (let i = 0; i < 30; i++) Q.step(g, { ...still }); assert.ok(!g.talk); assert.equal(g.near, q.who); Q.step(g, { ...still, hit: true }); assert.ok(g.talk); assert.equal(g.after, 'next');
});
