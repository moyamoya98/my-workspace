// 톡톡 쿠키 블록: 8×8 판. 0 빈칸, 1~7 블록, 21~29 갇힌 친구, 31~39 얼음까지 언 친구(두 번 깨야 함)
import { rng } from './puzzle.js';
export const N = 8, BLOCK_STAGES = 200;
const S = ['1', '11', '1/1', '111', '1/1/1', '11/11', '11/1', '11/01', '1/11', '01/11', '1111', '1/1/1/1', '111/1', '111/001', '1/1/11', '01/01/11', '111/010', '010/111', '110/011', '011/110', '111/111', '11/11/11', '111/111/111', '11111', '1/1/1/1/1', '111/100/100', '111/001/001'];
export const SHAPES = S.map(t => t.split('/').flatMap((row, r) => [...row].flatMap((x, c) => x === '1' ? [[r, c]] : [])));
const WEIGHT = SHAPES.map((s, i) => i === 0 ? 1 : i === 22 ? 1 : s.length === 5 ? 2 : 4);
export function blockSpec(n) {
  const gold = n % 10 === 0, friends = Math.min(8, 3 + Math.floor(n / 30)), filler = Math.min(8, Math.floor(n / 20)), m = gold ? 2 : 1;
  return { n, gold, friends, filler, par: Math.round(10 + friends * 1.8 + (gold ? 9 : 0)), xp: (18 + friends * 7) * m, coins: (8 + friends * 2) * m };
}
export function makeBlocks(n) {
  const sp = blockSpec(n), rnd = rng(n * 313), grid = Array(N * N).fill(0), rows = Array(N).fill(0), cols = Array(N).fill(0);
  for (let k = 0; k < sp.friends + sp.filler;) {
    const i = Math.floor(rnd() * N * N), r = Math.floor(i / N), c = i % N;
    if (grid[i] || rows[r] > 4 || cols[c] > 4) continue;
    grid[i] = k < sp.friends ? (sp.gold && k % 2 ? 30 : 20) + 1 + Math.floor(rnd() * 9) : 1 + Math.floor(rnd() * 7);
    rows[r]++; cols[c]++; k++;
  }
  return { ...sp, grid, tray: deal(grid, rnd) };
}
export const fits = (grid, shape, r, c) => SHAPES[shape].every(([y, x]) => r + y >= 0 && c + x >= 0 && r + y < N && c + x < N && !grid[(r + y) * N + c + x]);
export const anywhere = (grid, shape) => { for (let i = 0; i < N * N; i++) if (fits(grid, shape, Math.floor(i / N), i % N)) return true; return false; };
export const stuck = b => !b.tray.some(p => p && anywhere(b.grid, p[0]));
export function deal(grid, rnd = Math.random) {
  const total = WEIGHT.reduce((a, b) => a + b, 0);
  const draw = () => { let x = rnd() * total; return WEIGHT.findIndex(w => (x -= w) < 0); };
  const out = [0, 1, 2].map(() => [draw(), 1 + Math.floor(rnd() * 7)]);
  // 셋 모두 지금 판에 놓을 수 있는 조각으로 (순서에 따라 막힐 수는 있다)
  for (const p of out) { for (let t = 0; t < 40 && !anywhere(grid, p[0]); t++) p[0] = draw(); if (!anywhere(grid, p[0])) p[0] = 0; }
  return out;
}
// 결과: { grid, broken: 깨진 칸, freed: 풀려난 친구, lines }
export function place(grid, [shape, color], r, c) {
  const g = grid.slice(); SHAPES[shape].forEach(([y, x]) => { g[(r + y) * N + c + x] = color; });
  const hit = new Set(); let lines = 0;
  for (let k = 0; k < N; k++) for (const L of [Array.from({ length: N }, (_, i) => k * N + i), Array.from({ length: N }, (_, i) => i * N + k)]) if (L.every(i => g[i])) { lines++; L.forEach(i => hit.add(i)); }
  const freed = [];
  for (const i of hit) { if (g[i] > 30) g[i] -= 10; else { if (g[i] > 20) freed.push(g[i] - 20); g[i] = 0; } }
  return { grid: g, broken: [...hit], freed, lines };
}
export const left = grid => grid.filter(x => x > 20).length;
