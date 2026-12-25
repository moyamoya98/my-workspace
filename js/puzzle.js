// 그림 친구 퍼즐: 가로·세로·구역에 같은 친구가 한 번씩만 들어간다.
export const STAGES = 300;
export const SHAPES = { 4: [2, 2], 6: [3, 2], 8: [4, 2], 9: [3, 3] }; // 구역 너비, 높이
const PAY = { 4: [20, 10], 6: [40, 18], 8: [80, 32], 9: [110, 45] };
const lerp = (a, b, t) => Math.round(a + (b - a) * Math.min(1, Math.max(0, t)));
export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function spec(n) {
  const gold = n % 10 === 0;
  let size, clues;
  if (n <= 8) { size = 4; clues = lerp(9, 6, (n - 1) / 7); }
  else if (n <= 40 || (n <= 100 && n % 2)) { size = 6; clues = lerp(22, 12, (n - 9) / 50); }
  else if (n <= 100 || n % 3 === 0) { size = 8; clues = lerp(38, 25, (n - 41) / 120); }
  else { size = 9; clues = lerp(46, 28, (n - 101) / 150); }
  // expert: 단순한 추리만으로는 막히는 스테이지
  return { n, size, clues, gold, expert: n > 150 && gold, xp: PAY[size][0] * (gold ? 2 : 1), coins: PAY[size][1] * (gold ? 2 : 1) };
}
const cache = {};
export function units(size) {
  if (cache[size]) return cache[size];
  const [w, h] = SHAPES[size], list = Array.from({ length: size * 3 }, () => []), of = [];
  for (let i = 0; i < size * size; i++) {
    const r = Math.floor(i / size), c = i % size, b = Math.floor(r / h) * (size / w) + Math.floor(c / w);
    of[i] = [r, size + c, size * 2 + b]; of[i].forEach(u => list[u].push(i));
  }
  const peers = of.map((us, i) => [...new Set(us.flatMap(u => list[u]))].filter(j => j !== i));
  return cache[size] = { list, of, peers };
}
function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function options(g, i, size, peers) { let m = 0; for (const j of peers[i]) m |= 1 << g[j]; const o = []; for (let k = 1; k <= size; k++) if (!(m & (1 << k))) o.push(k); return o; }
export function solve(grid, size, limit = 2, rnd = null) {
  const g = grid.slice(), { peers } = units(size); let count = 0, first = null;
  if (g.some((x, i) => x && peers[i].some(j => g[j] === x))) return { count, first };
  const go = () => {
    let best = -1, opts = null;
    for (let i = 0; i < g.length; i++) if (!g[i]) { const o = options(g, i, size, peers); if (!opts || o.length < opts.length) { best = i; opts = o; if (o.length < 2) break; } }
    if (best < 0) { count++; first ??= g.slice(); return; }
    if (rnd) shuffle(opts, rnd);
    for (const k of opts) { g[best] = k; go(); if (count >= limit) break; }
    g[best] = 0;
  };
  go(); return { count, first };
}
// 찍지 않고 기본 추리(남은 후보 하나, 들어갈 자리 하나)만으로 풀리는가
export function logical(grid, size) {
  const g = grid.slice(), { peers, list } = units(size);
  for (let moved = true; moved;) {
    moved = false;
    const o = g.map((x, i) => x ? [] : options(g, i, size, peers));
    for (let i = 0; i < g.length && !moved; i++) if (!g[i]) { if (!o[i].length) return false; if (o[i].length === 1) { g[i] = o[i][0]; moved = true; } }
    for (const u of moved ? [] : list) {
      for (let k = 1; k <= size && !moved; k++) { const at = u.filter(i => o[i].includes(k)); if (at.length === 1) { g[at[0]] = k; moved = true; } }
      if (moved) break;
    }
  }
  return g.every(Boolean);
}
export function make(n) {
  const sp = spec(n), { size } = sp, rnd = rng(n);
  let best = null;
  for (let t = 0; t < 6; t++) {
    const solution = solve(Array(size * size).fill(0), size, 1, rnd).first, puzzle = solution.slice(); let clues = size * size;
    for (const i of shuffle([...puzzle.keys()], rnd)) {
      if (clues <= sp.clues) break;
      const k = puzzle[i]; puzzle[i] = 0;
      if (sp.expert ? solve(puzzle, size).count === 1 : logical(puzzle, size)) clues--; else puzzle[i] = k;
    }
    if (!best || clues < best.clues) best = { puzzle, solution, clues };
    if (clues <= sp.clues) break;
  }
  return { ...sp, ...best };
}
// 완성된 줄이나 구역에 속해 깨진 칸
export function broken(cells, solution, size) {
  const out = new Set();
  for (const u of units(size).list) if (u.every(i => cells[i] === solution[i])) u.forEach(i => out.add(i));
  return out;
}
export const starsFor = (misses, hints) => misses + hints === 0 ? 3 : misses + hints <= 3 ? 2 : 1;
