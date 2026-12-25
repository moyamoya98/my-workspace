// 스도쿠 생성기: 해답이 하나뿐인 퍼즐만 만든다.
export const LEVELS = {
  easy: { name: '쉬움', clues: 42, xp: 30, coins: 15 },
  normal: { name: '보통', clues: 35, xp: 55, coins: 25 },
  hard: { name: '어려움', clues: 30, xp: 90, coins: 40 },
  expert: { name: '달인', clues: 26, xp: 140, coins: 65 },
};
const box = i => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// 최대 limit개의 해답을 센다. first는 처음 찾은 해답.
export function solve(grid, limit = 2, rnd = null) {
  const g = grid.slice(), R = Array(9).fill(0), C = Array(9).fill(0), B = Array(9).fill(0);
  for (let i = 0; i < 81; i++) if (g[i]) {
    const b = 1 << g[i], r = Math.floor(i / 9), c = i % 9, x = box(i);
    if ((R[r] | C[c] | B[x]) & b) return { count: 0, first: null };
    R[r] |= b; C[c] |= b; B[x] |= b;
  }
  let count = 0, first = null;
  const go = () => {
    let best = -1, opts = null;
    for (let i = 0; i < 81; i++) if (!g[i]) {
      const used = R[Math.floor(i / 9)] | C[i % 9] | B[box(i)], o = [];
      for (let n = 1; n < 10; n++) if (!(used & (1 << n))) o.push(n);
      if (!opts || o.length < opts.length) { best = i; opts = o; if (o.length < 2) break; }
    }
    if (best < 0) { count++; first ??= g.slice(); return; }
    if (rnd) shuffle(opts, rnd);
    const r = Math.floor(best / 9), c = best % 9, x = box(best);
    for (const n of opts) {
      const b = 1 << n;
      g[best] = n; R[r] |= b; C[c] |= b; B[x] |= b;
      go();
      g[best] = 0; R[r] &= ~b; C[c] &= ~b; B[x] &= ~b;
      if (count >= limit) return;
    }
  };
  go();
  return { count, first };
}
export function generate(level, rnd = Math.random) {
  const target = LEVELS[level].clues;
  let best = null;
  for (let t = 0; t < 8; t++) {
    const solution = solve(Array(81).fill(0), 1, rnd).first, puzzle = solution.slice();
    let clues = 81;
    for (const i of shuffle([...Array(81).keys()], rnd)) {
      if (clues <= target) break;
      const n = puzzle[i]; puzzle[i] = 0;
      if (solve(puzzle).count === 1) clues--; else puzzle[i] = n;
    }
    if (!best || clues < best.clues) best = { puzzle, solution, clues };
    if (clues <= target) break;
  }
  return best;
}
