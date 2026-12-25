// 상자 밀기 규칙과 풀이. 상자가 목표에 닿으면 터져서 상자와 목표가 함께 사라진다.
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export function parse(text) {
  const rows = text.split('/'), w = rows[0].length, h = rows.length, all = rows.join('');
  const at = ch => [...all].flatMap((x, i) => x === ch ? [i] : []);
  return { w, h, walls: [...all].map(x => x === '#'), boxes: at('$'), goals: at('o'), me: at('@')[0] };
}
export function step(b, i, dir) {
  const [dx, dy] = DIRS[dir], x = i % b.w + dx, y = Math.floor(i / b.w) + dy;
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return -1;
  const j = y * b.w + x; return b.walls[j] ? -1 : j;
}
// 밀 수 없으면 null. 결과: { me, boxes, goals, pushed, popped }
export function move(b, dir) {
  const to = step(b, b.me, dir); if (to < 0) return null;
  if (!b.boxes.includes(to)) return { ...b, me: to, pushed: false, popped: -1 };
  const next = step(b, to, dir); if (next < 0 || b.boxes.includes(next)) return null;
  const pop = b.goals.includes(next), rest = b.boxes.filter(x => x !== to);
  return { ...b, me: to, boxes: pop ? rest : [...rest, next].sort((a, c) => a - c), goals: pop ? b.goals.filter(x => x !== next) : b.goals, pushed: true, popped: pop ? next : -1 };
}
// 지금 자리에서 걸어갈 수 있는 칸 → 거기까지의 방향 목록
export function walks(b) {
  const from = new Map([[b.me, null]]), q = [b.me];
  for (const i of q) for (const d in DIRS) { const j = step(b, i, d); if (j >= 0 && !from.has(j) && !b.boxes.includes(j)) { from.set(j, [i, d]); q.push(j); } }
  return from;
}
export function pathTo(from, i) { const p = []; while (from.get(i)) { const [k, d] = from.get(i); p.unshift(d); i = k; } return p; }
// 가장 적게 미는 풀이: [{ box, dir }...]. 풀 수 없으면 null, 너무 복잡하면 undefined
export function solvePush(b, limit = 60000) {
  // 목표까지 혼자서도 갈 수 없는 칸은 막다른 칸
  const live = new Set();
  for (const g of b.goals) { const q = [g], seen = new Set(q); for (const i of q) { live.add(i); for (const d in DIRS) { const a = back(b, i, d), p = a < 0 ? -1 : back(b, a, d); if (p >= 0 && !seen.has(a)) { seen.add(a); q.push(a); } } } }
  if (b.boxes.some(x => !live.has(x))) return null;
  const q = [{ b, prev: null, act: null }], seen = new Set();
  for (let n = 0; n < q.length; n++) {
    const cur = q[n];
    if (!cur.b.boxes.length) { const out = []; for (let c = cur; c.act; c = c.prev) out.unshift(c.act); return out; }
    if (seen.size > limit) return undefined;
    const area = walks(cur.b);
    for (const box of cur.b.boxes) for (const dir in DIRS) {
      const stand = back(cur.b, box, dir); if (stand < 0 || !area.has(stand)) continue;
      const nb = move({ ...cur.b, me: stand }, dir); if (!nb || nb.boxes.some(x => !live.has(x))) continue;
      const key = `${nb.boxes}|${nb.goals}|${Math.min(...walks(nb).keys())}`;
      if (!seen.has(key)) { seen.add(key); q.push({ b: nb, prev: cur, act: { box, dir } }); }
    }
  }
  return null;
}
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const back = (b, i, d) => step(b, i, OPP[d]);
